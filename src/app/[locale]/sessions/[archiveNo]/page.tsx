import { getTranslations, setRequestLocale } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { TagChip } from "@/components/archive/TagChip";
import { getRepo, participantCount, tagCounts } from "@/features/archive";
import { TAG_AXES } from "@/features/taxonomy/keys";

export const dynamic = "force-dynamic";

// 화면 3 · 세션 상세: 메타 블록 · 요약 · '측면 × 참여자' 표 (각 칸 = 점수 + 원문 + 이유 태그)
export default async function SessionPage({ params }: { params: Promise<{ locale: string; archiveNo: string }> }) {
  const { locale, archiveNo } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("session");
  const tt = await getTranslations("topicType");
  const ts = await getTranslations("source");
  const tg = await getTranslations("tags");
  const st = await getTranslations("stance");
  const c = await getTranslations("common");
  const session = /^[A-Z0-9-]{3,40}$/.test(archiveNo) ? await getRepo().getSession(archiveNo) : null;
  if (!session) return <p className="section">{t("notFound")}</p>;

  const people = participantCount(session) + session.privateCount; // 탈퇴 참여자는 인원(집계)에만 포함
  const aspects = TAG_AXES.aspect.filter((a) => session.opinions.some((o) => o.tags.some((tg) => tg.axis === "aspect" && tg.key === a)));
  const reasons = tagCounts(session, "reason");

  return (
    <article className="stack" style={{ paddingBlock: "var(--space-8)" }}>
      <p className="meta">{session.archiveNo}{session.isSample ? ` · ${c("sample")}` : ""}</p>
      <h1>{session.title}</h1>
      <div className="meta-block">
        <div><p className="meta">{tt(session.topic.topicType)}</p><p>{session.topic.name}</p></div>
        <div><p className="meta">{t("format")}</p><p>{ts(session.format)}</p></div>
        <div><p className="meta">{t("meta")}</p><p className="mono">{session.heldOn}</p></div>
        <div><p className="meta">{t("participant")}</p><p className="mono">{people}</p></div>
      </div>
      {session.summary && (
        <section className="stack"><h2>{t("summary")}</h2><p lang={session.summaryLang ?? undefined}>{session.summary}</p></section>
      )}
      <section className="stack">
        <h2>{t("tagSummary")}</h2>
        <div className="row">
          {reasons.map(([key, n]) => (
            <span key={key} className="row"><TagChip tag={{ axis: "reason", key, status: "confirmed", score: null }} />
              {people >= siteConfig.thresholds.minDisplayAuthors && <span className="meta">{n}</span>}</span>
          ))}
        </div>
        {people < siteConfig.thresholds.minDisplayAuthors && (
          <p className="meta">{t("belowThreshold", { count: people, min: siteConfig.thresholds.minDisplayAuthors })}</p>
        )}
      </section>
      <section className="stack">
        <h2>{t("matrix")}</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>{t("participant")}</th><th>{t("overall")}</th>
                {aspects.map((a) => <th key={a}>{tg(`aspect.${a}`)}</th>)}
                <th>{t("comment")}</th>
              </tr>
            </thead>
            <tbody>
              {session.opinions.map((o) => (
                <tr key={o.id}>
                  <td><span translate="no">{o.nickname ?? c("anonymous")}</span><br /><span className="meta">{o.authorPid}</span></td>
                  <td className="mono">{o.overall}/5<br />{st(o.stance)}</td>
                  {aspects.map((a) => {
                    const tag = o.tags.find((x) => x.axis === "aspect" && x.key === a);
                    return <td key={a} className={tag ? "mono" : "cell-empty mono"}>{tag?.score ?? "—"}</td>;
                  })}
                  <td>
                    <p lang={o.lang}>{o.body}</p>
                    <p className="row" style={{ marginTop: "var(--space-2)" }}>
                      {o.tags.filter((x) => x.axis === "reason").map((x) => <TagChip key={x.key} tag={x} />)}
                      {o.changed && <span className="meta">{t("changed")}</span>}
                      {o.quoteConsent && <span className="meta">{t("quoteOk")}</span>}
                      <span className="meta">{o.lang.toUpperCase()} · {ts(o.source)}{o.enteredBy ? ` · entered_by ${o.enteredBy}` : ""}</span>
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {session.privateCount > 0 && <p className="meta">{t("privateParticipants", { count: session.privateCount })}</p>}
      </section>
    </article>
  );
}
