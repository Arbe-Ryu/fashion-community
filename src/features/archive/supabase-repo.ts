import "server-only";
import { getSupabase } from "@/lib/supabase/server";
import { applyFilters } from "./filter";
import type { ArchiveRepo, Opinion, Session, TagDef, Topic } from "./types";

// 컬럼은 항상 명시 (members.user_id 등 비노출 컬럼은 권한상 조회 불가)
const SESSION_SELECT = `id, archive_no, title, format, held_on, summary, summary_lang, is_sample,
  topic:topics(id, topic_type, name, slug, is_sample),
  opinions(id, session_id, topic_id, source, author_pid, entered_by, body, lang, overall, stance, purchase_intent, changed,
    quote_consent, is_sample, created_at, member:members!author_pid(nickname),
    opinion_tags(tag_id, score, status, origin, confidence, tag:tags(axis, key)))`;

/* eslint-disable @typescript-eslint/no-explicit-any */
const toTopic = (t: any): Topic => ({ id: t.id, topicType: t.topic_type, name: t.name, slug: t.slug, status: t.status, isSample: t.is_sample });
const toOpinion = (o: any): Opinion => ({
  id: o.id, sessionId: o.session_id, topicId: o.topic_id, source: o.source, authorPid: o.author_pid,
  nickname: o.member?.nickname ?? null, enteredBy: o.entered_by ?? null, body: o.body, lang: o.lang, overall: o.overall, stance: o.stance,
  purchaseIntent: o.purchase_intent, changed: o.changed, quoteConsent: o.quote_consent, isSample: o.is_sample,
  createdAt: o.created_at,
  tags: (o.opinion_tags ?? []).map((t: any) => ({ tagId: t.tag_id, axis: t.tag.axis, key: t.tag.key, score: t.score, status: t.status, origin: t.origin, confidence: t.confidence ?? null })),
});
const toSession = (s: any): Session => ({
  id: s.id, archiveNo: s.archive_no, title: s.title, topic: toTopic(s.topic), format: s.format, heldOn: s.held_on,
  summary: s.summary, summaryLang: s.summary_lang, isSample: s.is_sample, opinions: (s.opinions ?? []).map(toOpinion), privateCount: 0,
});

export const supabaseRepo: ArchiveRepo = {
  mode: "supabase",
  async listSessions(filters) {
    const sb = (await getSupabase())!;
    const { data, error } = await sb.from("sessions").select(SESSION_SELECT).order("held_on", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return applyFilters((data ?? []).map(toSession), filters); // TODO(T04): 데이터가 늘면 서버 쿼리로 이전
  },
  async getSession(archiveNo) {
    const sb = (await getSupabase())!;
    const { data, error } = await sb.from("sessions").select(SESSION_SELECT).eq("archive_no", archiveNo).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const session = toSession(data);
    const { data: n } = await sb.rpc("session_private_count", { p_session: session.id });
    return { ...session, privateCount: typeof n === "number" ? n : 0 };
  },
  async listTopics() {
    const sb = (await getSupabase())!;
    const { data } = await sb.from("topics").select("id, topic_type, name, slug, status, is_sample").order("name");
    return (data ?? []).map(toTopic);
  },
  async listPendingTopics() {
    const sb = (await getSupabase())!;
    const { data } = await sb.from("topics").select("id, topic_type, name, slug, status, is_sample").eq("status", "pending").order("created_at", { ascending: false });
    return (data ?? []).map(toTopic);
  },
  async listTags() {
    const sb = (await getSupabase())!;
    const { data } = await sb.from("tags").select("id, axis, key, deprecated_in").order("axis").order("sort");
    return (data ?? []).map((t: any): TagDef => ({ id: t.id, axis: t.axis, key: t.key, deprecated: Boolean(t.deprecated_in) }));
  },
};
