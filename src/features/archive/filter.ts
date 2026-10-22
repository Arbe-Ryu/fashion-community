import type { ArchiveFilters, Session } from "./types";

const hasTag = (s: Session, axis: string, key?: string) =>
  !key || s.opinions.some((o) => o.tags.some((t) => t.axis === axis && t.key === key && t.status !== "rejected"));

/** 세션 목록 필터 (데모·Supabase 공통, 프로토타입은 메모리에서 필터) */
export function applyFilters(sessions: Session[], f: ArchiveFilters = {}): Session[] {
  const q = f.q?.trim().toLowerCase();
  return sessions.filter(
    (s) =>
      (!f.topicType || s.topic.topicType === f.topicType) &&
      (!f.topic || s.topic.slug === f.topic) &&
      (!f.source || s.format === f.source || s.opinions.some((o) => o.source === f.source)) &&
      hasTag(s, "aspect", f.aspect) &&
      hasTag(s, "reason", f.reason) &&
      hasTag(s, "season", f.season) &&
      (!q || s.title.toLowerCase().includes(q) || s.topic.name.toLowerCase().includes(q) ||
        s.opinions.some((o) => o.body.toLowerCase().includes(q))),
  );
}

/** 세션의 태그 빈도 (rejected 제외). confirmedOnly=true 면 확정 태그만 — 집계·캐러셀용 */
export function tagCounts(s: Session, axis: string, confirmedOnly = false) {
  const m = new Map<string, number>();
  for (const o of s.opinions)
    for (const t of o.tags)
      if (t.axis === axis && t.status !== "rejected" && (!confirmedOnly || t.status === "confirmed"))
        m.set(t.key, (m.get(t.key) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export const participantCount = (s: Session) => new Set(s.opinions.map((o) => o.authorPid)).size;
