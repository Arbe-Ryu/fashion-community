import sample from "../../../supabase/seed/sample_data.json";
import { TAG_AXES, type TagAxis } from "@/features/taxonomy/keys";
import { applyFilters } from "@/features/archive/filter";
import type { ArchiveRepo, Opinion, Session, TagDef, Topic } from "@/features/archive/types";

/** 데모 모드: Supabase 키가 없을 때 supabase/seed/sample_data.json(예시 데이터)으로 읽기 전용 동작 */
type Raw = typeof sample;
const raw = sample as Raw;

function build(): Session[] {
  const topics = new Map<string, Topic>();
  return raw.sessions.map((s, i) => {
    let topic = topics.get(s.topic_name);
    if (!topic) {
      topic = {
        id: `demo-topic-${topics.size + 1}`,
        topicType: s.topic_type as Topic["topicType"],
        name: s.topic_name,
        slug: `sample-${s.session_id.toLowerCase()}-${s.topic_type}`,
        isSample: true,
      };
      topics.set(s.topic_name, topic);
    }
    const opinions: Opinion[] = raw.opinions
      .filter((o) => o.session_id === s.session_id)
      .map((o) => {
        const status = o.tag_status === "confirmed" ? "confirmed" : "suggested";
        return {
          id: o.opinion_id,
          sessionId: s.session_id,
          topicId: topic!.id,
          source: o.source as Opinion["source"],
          authorPid: `m_sample_${o.member_nickname}`,
          nickname: o.member_nickname,
          enteredBy: null,
          body: o.comment,
          lang: o.lang,
          overall: o.overall,
          stance: o.stance as Opinion["stance"],
          purchaseIntent: (o.purchase_intent ?? null) as Opinion["purchaseIntent"],
          changed: o.changed,
          quoteConsent: o.quote_consent,
          isSample: true,
          createdAt: s.date,
          tags: [
            ...Object.entries(o.aspects as unknown as Record<string, number>).map(([key, score]) => ({ axis: "aspect" as TagAxis, key, score, status, origin: "operator" })),
            ...o.reasons.map((key) => ({ axis: "reason" as TagAxis, key, score: null, status, origin: "operator" })),
            ...s.category.map((key) => ({ axis: "category" as TagAxis, key, score: null, status, origin: "operator" })),
            ...(s.season ? [{ axis: "season" as TagAxis, key: s.season, score: null, status, origin: "operator" }] : []),
            { axis: "sentiment" as TagAxis, key: o.stance, score: null, status, origin: "operator" },
          ] as Opinion["tags"],
        };
      });
    return {
      id: s.session_id,
      archiveNo: `FC-SAMPLE-${String(i + 1).padStart(3, "0")}`,
      title: s.title_ko,
      topic,
      format: s.source === "video" ? "video" : "offline",
      heldOn: s.date,
      summary: s.title_en,
      summaryLang: "en",
      isSample: true,
      opinions,
      privateCount: 0,
    } satisfies Session;
  });
}

const sessions = build();

export const demoRepo: ArchiveRepo = {
  mode: "demo",
  async listSessions(filters) {
    return applyFilters(sessions, filters).sort((a, b) => b.heldOn.localeCompare(a.heldOn));
  },
  async getSession(archiveNo) {
    return sessions.find((s) => s.archiveNo === archiveNo) ?? null;
  },
  async listTopics() {
    return [...new Map(sessions.map((s) => [s.topic.id, s.topic])).values()];
  },
  async listPendingTopics() {
    return [];
  },
  async listTags() {
    return Object.entries(TAG_AXES).flatMap(([axis, keys]) =>
      (keys as readonly string[]).map((key): TagDef => ({ axis: axis as TagAxis, key, deprecated: false })),
    );
  },
};
