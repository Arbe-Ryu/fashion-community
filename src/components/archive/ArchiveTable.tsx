import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { displayTags, participantCount, type ArchiveFilters, type Session } from "@/features/archive";
import { TagChip } from "./TagChip";

interface Props {
  sessions: Session[];
  filters?: ArchiveFilters;
}

/** 세션 목록 표: 번호 · 제목 · 브랜드/주제 · 인원 · 날짜 · 태그 + 열 정렬 + 페이지네이션 */
export async function ArchiveTable({ sessions, filters = {} }: Props) {
  const t = await getTranslations("archive");
  const tt = await getTranslations("topicType");
  const c = await getTranslations("common");

  if (!sessions.length) return <p className="muted">{t("empty")}</p>;

  const currentSort = filters.sort ?? "date";
  const currentOrder = filters.order ?? (currentSort === "date" ? "desc" : "asc");
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 10;
  const totalCount = sessions.length;
  const totalPages = Math.ceil(totalCount / pageSize);

  // 현재 페이지 데이터 슬라이싱
  const pagedSessions = sessions.slice((page - 1) * pageSize, page * pageSize);

  // 쿼리 스트링 헬퍼
  const makeSortHref = (col: "archiveNo" | "date" | "participants" | "title") => {
    const nextOrder = currentSort === col && currentOrder === "asc" ? "desc" : "asc";
    const params = new URLSearchParams();
    if (filters.topicType) params.set("topicType", filters.topicType);
    if (filters.topic) params.set("topic", filters.topic);
    if (filters.aspect) params.set("aspect", filters.aspect);
    if (filters.reason) params.set("reason", filters.reason);
    if (filters.season) params.set("season", filters.season);
    if (filters.source) params.set("source", filters.source);
    if (filters.q) params.set("q", filters.q);
    params.set("sort", col);
    params.set("order", nextOrder);
    params.set("page", "1");
    return `?${params.toString()}`;
  };

  const makePageHref = (p: number) => {
    const params = new URLSearchParams();
    if (filters.topicType) params.set("topicType", filters.topicType);
    if (filters.topic) params.set("topic", filters.topic);
    if (filters.aspect) params.set("aspect", filters.aspect);
    if (filters.reason) params.set("reason", filters.reason);
    if (filters.season) params.set("season", filters.season);
    if (filters.source) params.set("source", filters.source);
    if (filters.q) params.set("q", filters.q);
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.order) params.set("order", filters.order);
    params.set("page", String(p));
    return `?${params.toString()}`;
  };

  const sortIndicator = (col: string) => {
    if (currentSort !== col) return "";
    return currentOrder === "asc" ? " ▲" : " ▼";
  };

  return (
    <div className="stack">
      <table className="table table-responsive">
        <thead>
          <tr>
            <th>
              <Link href={makeSortHref("archiveNo")} className="btn-link">
                {t("no")}{sortIndicator("archiveNo")}
              </Link>
            </th>
            <th>
              <Link href={makeSortHref("title")} className="btn-link">
                {t("sessionTitle")}{sortIndicator("title")}
              </Link>
            </th>
            <th>{t("topic")}</th>
            <th>
              <Link href={makeSortHref("participants")} className="btn-link">
                {t("participants")}{sortIndicator("participants")}
              </Link>
            </th>
            <th>
              <Link href={makeSortHref("date")} className="btn-link">
                {t("date")}{sortIndicator("date")}
              </Link>
            </th>
            <th>{t("tags")}</th>
          </tr>
        </thead>
        <tbody>
          {pagedSessions.map((s) => (
            <tr key={s.id}>
              <td className="mono">{s.archiveNo}</td>
              <td>
                <Link href={`/sessions/${s.archiveNo}`}>{s.title}</Link>
                {s.isSample && (
                  <> <span className="tag">{c("sample")}</span></>
                )}
              </td>
              <td>
                <span className="meta">{tt(s.topic.topicType)}</span>
                <br />
                {s.topic.name}
              </td>
              <td className="mono">{participantCount(s)}</td>
              <td className="mono">{s.heldOn}</td>
              <td>
                <span className="row" style={{ flexWrap: "wrap", gap: "var(--space-1)" }}>
                  {displayTags(s, "aspect").map(({ key, status }) => (
                    <TagChip
                      key={key}
                      tag={{ axis: "aspect", key, status, score: null }}
                    />
                  ))}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* 페이지네이션 네비게이션 */}
      {totalPages > 1 && (
        <div
          className="row"
          style={{
            justifyContent: "center",
            alignItems: "center",
            gap: "var(--space-2)",
            marginTop: "var(--space-4)",
          }}
        >
          {page > 1 ? (
            <Link href={makePageHref(page - 1)} className="btn small">
              ←
            </Link>
          ) : (
            <span className="btn small muted" style={{ opacity: 0.5, cursor: "not-allowed" }}>
              ←
            </span>
          )}

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={makePageHref(p)}
              className={`btn small ${p === page ? "btn-primary" : ""}`}
              style={{ minWidth: "2rem", textAlign: "center" }}
            >
              {p}
            </Link>
          ))}

          {page < totalPages ? (
            <Link href={makePageHref(page + 1)} className="btn small">
              →
            </Link>
          ) : (
            <span className="btn small muted" style={{ opacity: 0.5, cursor: "not-allowed" }}>
              →
            </span>
          )}
        </div>
      )}
    </div>
  );
}
