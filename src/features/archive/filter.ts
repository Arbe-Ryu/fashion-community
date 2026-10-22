import type { ArchiveFilters, Session } from "./types";

const hasTag = (s: Session, axis: string, key?: string) =>
  !key || s.opinions.some((o) => o.tags.some((t) => t.axis === axis && t.key === key && t.status !== "rejected"));

/** 세션 목록 필터 및 정렬 (데모·Supabase 공통) */
export function applyFilters(sessions: Session[], f: ArchiveFilters = {}): Session[] {
  const q = f.q?.trim().toLowerCase();
  const filtered = sessions.filter(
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

  const sort = f.sort ?? "date";
  const order = f.order ?? (sort === "date" ? "desc" : "asc");

  return filtered.sort((a, b) => {
    let cmp = 0;
    if (sort === "date") cmp = a.heldOn.localeCompare(b.heldOn);
    else if (sort === "archiveNo") cmp = a.archiveNo.localeCompare(b.archiveNo);
    else if (sort === "title") cmp = a.title.localeCompare(b.title);
    else if (sort === "participants") cmp = participantCount(a) - participantCount(b);
    return order === "asc" ? cmp : -cmp;
  });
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

/** 아카이브 표 표시용: 확정 태그 우선, 없으면 제안 태그 점선 표시 */
export function displayTags(s: Session, axis: string): { key: string; status: "confirmed" | "suggested" }[] {
  const confirmed = tagCounts(s, axis, true);
  if (confirmed.length > 0) {
    return confirmed.slice(0, 3).map(([key]) => ({ key, status: "confirmed" }));
  }
  const all = tagCounts(s, axis, false);
  return all.slice(0, 3).map(([key]) => ({ key, status: "suggested" }));
}

export const participantCount = (s: Session) => new Set(s.opinions.map((o) => o.authorPid)).size;
