import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { participantCount, tagCounts, type Session } from "@/features/archive";
import { TagChip } from "./TagChip";

/** 세션 목록 표: 번호 · 제목 · 브랜드/주제 · 인원 · 날짜 · 태그 */
export async function ArchiveTable({ sessions }: { sessions: Session[] }) {
  const t = await getTranslations("archive");
  const tt = await getTranslations("topicType");
  const c = await getTranslations("common");
  if (!sessions.length) return <p className="muted">{t("empty")}</p>;
  return (
    <table className="table table-responsive">
      <thead>
        <tr><th>{t("no")}</th><th>{t("sessionTitle")}</th><th>{t("topic")}</th><th>{t("participants")}</th><th>{t("date")}</th><th>{t("tags")}</th></tr>
      </thead>
      <tbody>
        {sessions.map((s) => (
          <tr key={s.id}>
            <td className="mono">{s.archiveNo}</td>
            <td><Link href={`/sessions/${s.archiveNo}`}>{s.title}</Link>{s.isSample && <> <span className="tag">{c("sample")}</span></>}</td>
            <td><span className="meta">{tt(s.topic.topicType)}</span><br />{s.topic.name}</td>
            <td className="mono">{participantCount(s)}</td>
            <td className="mono">{s.heldOn}</td>
            <td><span className="row">{tagCounts(s, "aspect").slice(0, 3).map(([key]) => (
              <TagChip key={key} tag={{ axis: "aspect", key, status: "confirmed", score: null }} />
            ))}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
