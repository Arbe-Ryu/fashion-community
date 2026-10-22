"use server";
import { revalidatePath } from "next/cache";
import { siteConfig } from "@/config/site";
import { getClassifier } from "@/features/classify";
import { getCurrentMember } from "@/features/auth/session";
import { TAXONOMY_VERSION } from "@/features/taxonomy/keys";
import { getSupabase } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { fromFormData, opinionSchema } from "./schema";

export type SuggestionDetail = { tag: string; confidence: number; pendingReview: boolean };

export type OpinionFormState = {
  ok?: boolean;
  error?: string;
  suggestions?: string[];
  suggestionDetails?: SuggestionDetail[];
  demo?: boolean;
  pendingTopic?: boolean;
};

/** 의견 저장: 검증 → 권한 → 저장(작성자 태그 suggested) → 자동 분류 제안 추가. 확정은 운영자(T06). */
export async function createOpinion(_: OpinionFormState, fd: FormData): Promise<OpinionFormState> {
  const parsed = opinionSchema.safeParse(fromFormData(fd));
  if (!parsed.success) return { error: "invalid" };
  const v = parsed.data;
  const result = await getClassifier().classify({ body: v.body, lang: v.lang });
  const suggestionDetails: SuggestionDetail[] = result.suggestions.map((s) => ({
    tag: `${s.axis}:${s.key}`,
    confidence: s.confidence,
    pendingReview: s.confidence < 0.7,
  }));
  const suggestions = suggestionDetails.map((s) => s.tag);

  const sb = await getSupabase();
  if (!sb) return { ok: true, demo: true, suggestions, suggestionDetails }; // 데모: 저장하지 않고 제안만 보여 줌

  const me = await getCurrentMember();
  if (!me?.onboarded) return { error: "unauthorized" };
  const { opinionsPerWindow, windowMs } = siteConfig.rateLimit;
  if (!rateLimit(`op:${me.pid}`, opinionsPerWindow, windowMs)) return { error: "rateLimited" };

  let finalTopicId = v.topicId;
  let isPendingTopic = false;

  // 02 주제 직접 입력 지원 (status='pending', created_by=author_pid)
  if (v.topicId === "custom" && v.customTopicName) {
    const slug = `pnd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const topicType = v.customTopicType ?? "brand";
    const { data: newTopic, error: topicErr } = await sb
      .from("topics")
      .insert({
        name: v.customTopicName,
        topic_type: topicType,
        slug,
        status: "pending",
        created_by: me.pid,
      })
      .select("id")
      .single();

    if (topicErr || !newTopic) return { error: "invalid" };
    finalTopicId = newTopic.id;
    isPendingTopic = true;
  }

  // author_pid 는 DB 트리거가 본인 pid 로 강제
  const { data: op, error } = await sb
    .from("opinions")
    .insert({
      topic_id: finalTopicId, session_id: v.sessionId ?? null, source: v.source, body: v.body, lang: v.lang,
      overall: v.overall, stance: v.stance, purchase_intent: v.purchaseIntent ?? null, changed: v.changed,
      reason_other: v.reasonOther ?? null, quote_consent: v.quoteConsent,
      taxonomy_version: TAXONOMY_VERSION, classifier: result.classifier,
    })
    .select("id")
    .single();
  if (error || !op) return { error: "invalid" };

  const { data: tags } = await sb.from("tags").select("id, axis, key").is("deprecated_in", null);
  const idOf = (axis: string, key: string) => tags?.find((t) => t.axis === axis && t.key === key)?.id;
  const rows = new Map<string, Record<string, unknown>>();
  for (const [key, score] of Object.entries(v.aspects)) {
    const id = idOf("aspect", key);
    if (id) rows.set(id, { opinion_id: op.id, tag_id: id, score, origin: "author" });
  }
  for (const key of v.reasons) {
    const id = idOf("reason", key);
    if (id) rows.set(id, { opinion_id: op.id, tag_id: id, origin: "author" });
  }
  for (const s of result.suggestions) {
    const id = idOf(s.axis, s.key);
    if (id && !rows.has(id)) rows.set(id, { opinion_id: op.id, tag_id: id, origin: "auto", confidence: s.confidence });
  }
  if (rows.size) await sb.from("opinion_tags").insert([...rows.values()]); // status 는 트리거가 suggested 로 강제
  revalidatePath("/[locale]/archive", "page");
  return { ok: true, suggestions, suggestionDetails, pendingTopic: isPendingTopic };
}
