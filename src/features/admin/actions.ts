"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/features/auth/session";
import { PURCHASE_INTENTS, STANCES, TAG_AXES, TAXONOMY_VERSION } from "@/features/taxonomy/keys";
import { getSupabase } from "@/lib/supabase/server";
import { siteConfig } from "@/config/site";

export type AdminState = { ok?: boolean; error?: string; message?: string };

async function adminClient() {
  const sb = await getSupabase();
  if (!sb) throw new Error("demo");
  await requireAdmin(); // 서버 확인 + RLS(is_admin) 이중 방어
  return sb;
}
const fail = (e: unknown): AdminState => ({ error: e instanceof Error && e.message === "demo" ? "demo" : "unauthorized" });

const sessionSchema = z.object({
  topicId: z.uuid(),
  title: z.string().trim().min(1).max(120),
  format: z.enum(["offline", "video"]),
  heldOn: z.iso.date(),
  location: z.string().trim().max(120).optional(),
  published: z.literal("on").optional(),
});

export async function createSession(_: AdminState, fd: FormData): Promise<AdminState> {
  const p = sessionSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "invalid" };
  try {
    const sb = await adminClient();
    const { error } = await sb.from("sessions").insert({
      topic_id: p.data.topicId, title: p.data.title, format: p.data.format, held_on: p.data.heldOn,
      location: p.data.location || null, published: p.data.published === "on",
    });
    if (error) return { error: "invalid", message: error.message };
    revalidatePath("/[locale]/admin", "page");
    return { ok: true };
  } catch (e) { return fail(e); }
}

const CONSENT_KEYS = ["terms_of_service", "age_14_plus", "profile_attributes", "anonymized_aggregate_reporting",
  "quote_consent", "marketing", "marketing_night"] as const;

/** 종이·PDF 템플릿 1장 = 참가자 1명의 의견 + 동의 체크 (docs/taxonomy.md §4) */
const proxySchema = z.object({
  nickname: z.string().trim().regex(/^[0-9A-Za-z가-힣_.-]{2,20}$/),
  signedOn: z.iso.date(),
  consents: z.array(z.enum(CONSENT_KEYS)),
  overall: z.coerce.number().int().min(1).max(5),
  stance: z.enum(STANCES),
  aspects: z.array(z.tuple([z.enum(TAG_AXES.aspect), z.coerce.number().int().min(1).max(5)])).min(1).max(3),
  reasons: z.array(z.enum(TAG_AXES.reason)).min(1).max(3),
  purchaseIntent: z.enum(PURCHASE_INTENTS).optional(),
  quoteConsent: z.boolean(),
  comment: z.string().trim().min(1).max(300),
});
type ProxyRow = z.infer<typeof proxySchema>;
type Sb = Awaited<ReturnType<typeof adminClient>>;

/** 가명 발급(재사용) → 템플릿 동의 기록(paper_template) → 의견 저장(entered_by=운영자, DB 트리거) → 태그 confirmed */
async function insertProxyOpinion(sb: Sb, session: { id: string; topic_id: string; format: string }, v: ProxyRow) {
  if (!v.consents.includes("terms_of_service") || !v.consents.includes("age_14_plus")) return "consent";
  const { data: pid, error: e1 } = await sb.rpc("admin_offline_member", { p_nickname: v.nickname });
  if (e1 || !pid) return e1?.message ?? "member";
  const has = (k: (typeof CONSENT_KEYS)[number]) => v.consents.includes(k);
  const { error: e2 } = await sb.rpc("admin_record_paper_consents", {
    p_pid: pid, p_signed_on: v.signedOn, p_terms: true, p_age_14_plus: true, p_profile: has("profile_attributes"),
    p_aggregate: has("anonymized_aggregate_reporting"), p_quote: has("quote_consent"),
    p_marketing: has("marketing"), p_marketing_night: has("marketing_night"), p_policy_version: siteConfig.policyVersion,
  });
  if (e2) return e2.message;
  const { data: op, error } = await sb.from("opinions").insert({
    topic_id: session.topic_id, session_id: session.id, source: session.format === "video" ? "video" : "offline",
    author_pid: pid, body: v.comment, lang: "ko", overall: v.overall, stance: v.stance,
    purchase_intent: v.purchaseIntent ?? null, quote_consent: v.quoteConsent && has("quote_consent"),
    taxonomy_version: TAXONOMY_VERSION, classifier: "operator",
  }).select("id").single();
  if (error || !op) return error?.message ?? "insert";
  const { data: tags } = await sb.from("tags").select("id, axis, key");
  const idOf = (a: string, k: string) => tags?.find((t) => t.axis === a && t.key === k)?.id;
  const rows = [
    ...v.aspects.map(([k, sc]) => ({ tag_id: idOf("aspect", k), score: sc })),
    ...v.reasons.map((k) => ({ tag_id: idOf("reason", k), score: null })),
    { tag_id: idOf("sentiment", v.stance), score: null },
  ].filter((t) => t.tag_id).map((t) => ({ ...t, opinion_id: op.id, origin: "operator" }));
  await sb.from("opinion_tags").insert(rows); // origin=operator → 트리거가 confirmed 처리
  return null;
}

async function loadSession(sb: Sb, id: unknown) {
  const sid = z.uuid().safeParse(id);
  if (!sid.success) return null;
  const { data } = await sb.from("sessions").select("id, topic_id, format").eq("id", sid.data).single();
  return data;
}

/** 운영자 대리 입력: 템플릿 1장 */
export async function proxyEntry(_: AdminState, fd: FormData): Promise<AdminState> {
  try {
    const sb = await adminClient();
    const session = await loadSession(sb, fd.get("sessionId"));
    if (!session) return { error: "invalid" };
    const aspects = TAG_AXES.aspect.filter((a) => fd.get(`aspect_${a}`)).map((a) => [a, String(fd.get(`aspect_${a}`))]);
    const p = proxySchema.safeParse({
      nickname: fd.get("nickname"), signedOn: fd.get("signedOn"), consents: fd.getAll("consent").map(String),
      overall: fd.get("overall"), stance: fd.get("stance"), aspects, reasons: fd.getAll("reason").map(String),
      purchaseIntent: fd.get("purchaseIntent") || undefined, quoteConsent: fd.get("quoteConsent") === "on",
      comment: fd.get("comment"),
    });
    if (!p.success) return { error: "invalid" };
    const err = await insertProxyOpinion(sb, session, p.data);
    if (err) return { error: "invalid", message: err };
    revalidatePath("/[locale]/admin", "page");
    return { ok: true };
  } catch (e) { return fail(e); }
}

function parseCsvLine(line: string): string[] {
  const out: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c;
  }
  out.push(cur);
  return out;
}

/**
 * 세션 의견 일괄 입력 (CSV/시트 붙여넣기). 헤더:
 * nickname,overall,stance,aspects,reasons,purchase_intent,quote_consent,comment,consents,signed_on
 * aspects=design:4|fit:3 · reasons=silhouette|color · consents=terms_of_service|age_14_plus|quote_consent
 */
export async function bulkUpload(_: AdminState, fd: FormData): Promise<AdminState> {
  const csv = String(fd.get("csv") ?? "").trim();
  if (!csv) return { error: "invalid" };
  try {
    const sb = await adminClient();
    const session = await loadSession(sb, fd.get("sessionId"));
    if (!session) return { error: "invalid" };
    const lines = csv.split(/\r?\n/).filter(Boolean);
    const header = parseCsvLine(lines[0]).map((h) => h.trim());
    let inserted = 0; const failed: number[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      const r: Record<string, string> = Object.fromEntries(header.map((h, j) => [h, (cells[j] ?? "").trim()]));
      const p = proxySchema.safeParse({
        nickname: r.nickname, signedOn: r.signed_on, overall: r.overall, stance: r.stance, comment: r.comment,
        consents: (r.consents ?? "").split("|").filter(Boolean),
        aspects: (r.aspects ?? "").split("|").filter(Boolean).map((x) => x.split(":")),
        reasons: (r.reasons ?? "").split("|").filter(Boolean),
        purchaseIntent: r.purchase_intent || undefined,
        quoteConsent: ["true", "1", "y", "yes"].includes((r.quote_consent ?? "").toLowerCase()),
      });
      if (!p.success || (await insertProxyOpinion(sb, session, p.data))) { failed.push(i + 1); continue; }
      inserted++;
    }
    revalidatePath("/[locale]/admin", "page");
    return { ok: true, message: `${inserted} rows${failed.length ? ` · failed lines: ${failed.join(", ")}` : ""}` };
  } catch (e) { return fail(e); }
}

const decideSchema = z.object({ opinionId: z.uuid(), tagId: z.uuid(), status: z.enum(["confirmed", "rejected"]) });
export async function decideTag(fd: FormData): Promise<void> {
  const p = decideSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return;
  try {
    const sb = await adminClient();
    await sb.from("opinion_tags").update({ status: p.data.status }).eq("opinion_id", p.data.opinionId).eq("tag_id", p.data.tagId);
    revalidatePath("/[locale]/admin", "page");
  } catch { /* 권한 없음/데모 */ }
}

const tagSchema = z.object({ axis: z.enum(Object.keys(TAG_AXES) as [keyof typeof TAG_AXES]), key: z.string().regex(/^[a-z0-9_]{1,40}$/) });
export async function addTag(_: AdminState, fd: FormData): Promise<AdminState> {
  const p = tagSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "invalid" };
  try {
    const sb = await adminClient();
    const { error } = await sb.from("tags").insert({ axis: p.data.axis, key: p.data.key, added_in: "1.1.0" });
    if (error) return { error: "invalid", message: error.message };
    revalidatePath("/[locale]/admin", "page");
    return { ok: true, message: "라벨은 messages/*.json 의 tags.<axis>.<key> 에 추가하세요 / add labels to messages" };
  } catch (e) { return fail(e); }
}

export async function deprecateTag(fd: FormData): Promise<void> {
  const id = z.uuid().safeParse(fd.get("tagId"));
  if (!id.success) return;
  try {
    const sb = await adminClient();
    await sb.from("tags").update({ deprecated_in: "1.1.0" }).eq("id", id.data); // 삭제하지 않음
    revalidatePath("/[locale]/admin", "page");
  } catch { /* noop */ }
}

const decideTopicSchema = z.object({
  topicId: z.uuid(),
  decision: z.enum(["approve", "reject"]),
});

export async function decideTopic(fd: FormData): Promise<void> {
  const p = decideTopicSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return;
  try {
    const sb = await adminClient();
    if (p.data.decision === "approve") {
      await sb.from("topics").update({ status: "approved" }).eq("id", p.data.topicId);
    } else {
      await sb.from("topics").delete().eq("id", p.data.topicId);
    }
    revalidatePath("/[locale]/admin", "page");
    revalidatePath("/[locale]/write", "page");
  } catch { /* noop */ }
}
