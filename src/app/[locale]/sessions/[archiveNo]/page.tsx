import { getTranslations, setRequestLocale } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { TagChip } from "@/components/archive/TagChip";
import { getRepo, participantCount, tagCounts } from "@/features/archive";
import { TAG_AXES } from "@/features/taxonomy/keys";

export const dynamic = "force-dynamic";

// 화면 3 · 세션 상세: 메타 블록 · 요약 · '측면 × 참여자' 표 + 모바일 측면별 아코디언 + 인스타 캐러셀 요약
export default async function SessionPage({
  params,
}: {
  params: Promise<{ locale: string; archiveNo: string }>;
}) {
  const { locale, archiveNo } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("session");
  const tt = await getTranslations("topicType");
  const ts = await getTranslations("source");
  const tg = await getTranslations("tags");
  const st = await getTranslations("stance");
  const c = await getTranslations("common");
  const session = /^[A-Z0-9-]{3,40}$/.test(archiveNo)
    ? await getRepo().getSession(archiveNo)
    : null;
  if (!session) return <p className="section">{t("notFound")}</p>;

  const people = participantCount(session) + session.privateCount;
  const aspects = TAG_AXES.aspect.filter((a) =>
    session.opinions.some((o) => o.tags.some((tg) => tg.axis === "aspect" && tg.key === a))
  );

  // 확정 이유 태그 우선 (집계/캐러셀용)
  const confirmedReasons = tagCounts(session, "reason", true);
  const allReasons = tagCounts(session, "reason", false);
  const topReasons = confirmedReasons.length > 0 ? confirmedReasons.slice(0, 3) : allReasons.slice(0, 3);

  // 캐러셀용 통계 계산
  const validOpinions = session.opinions;
  const avgScore =
    validOpinions.length > 0
      ? (validOpinions.reduce((acc, o) => acc + o.overall, 0) / validOpinions.length).toFixed(1)
      : null;

  const stanceCounts = { positive: 0, neutral: 0, negative: 0 };
  for (const o of validOpinions) {
    if (o.stance in stanceCounts) {
      stanceCounts[o.stance as keyof typeof stanceCounts]++;
    }
  }

  // 인용 동의된 대표 의견 (quote_consent = true)
  const quoteOpinions = validOpinions.filter((o) => o.quoteConsent);

  return (
    <article className="stack" style={{ paddingBlock: "var(--space-8)" }}>
      {/* 1. 상단 메타 블록 */}
      <p className="meta">
        {session.archiveNo}
        {session.isSample ? ` · ${c("sample")}` : ""}
      </p>
      <h1>{session.title}</h1>
      <div className="meta-block">
        <div>
          <p className="meta">{tt(session.topic.topicType)}</p>
          <p className="strong" translate="no">{session.topic.name}</p>
        </div>
        <div>
          <p className="meta">{t("format")}</p>
          <p>{ts(session.format)}</p>
        </div>
        <div>
          <p className="meta">{t("meta")}</p>
          <p className="mono">{session.heldOn}</p>
        </div>
        <div>
          <p className="meta">{t("participant")}</p>
          <p className="mono">{people}</p>
        </div>
      </div>

      {/* 2. 에디터 요약 */}
      {session.summary && (
        <section className="stack">
          <h2>{t("summary")}</h2>
          <p lang={session.summaryLang ?? undefined} style={{ fontSize: "1.05rem" }}>
            {session.summary}
          </p>
        </section>
      )}

      {/* 3. 이유 태그 요약 */}
      <section className="stack">
        <h2>{t("tagSummary")}</h2>
        <div className="row" style={{ flexWrap: "wrap", gap: "var(--space-2)" }}>
          {allReasons.map(([key, n]) => (
            <span key={key} className="row" style={{ alignItems: "center", gap: "var(--space-1)" }}>
              <TagChip tag={{ axis: "reason", key, status: "confirmed", score: null }} />
              {people >= siteConfig.thresholds.minDisplayAuthors && <span className="meta">{n}</span>}
            </span>
          ))}
        </div>
        {people < siteConfig.thresholds.minDisplayAuthors && (
          <p className="meta">
            {t("belowThreshold", {
              count: people,
              min: siteConfig.thresholds.minDisplayAuthors,
            })}
          </p>
        )}
      </section>

      {/* 4. 데스크톱 매트릭스 표 (측면 × 참여자) */}
      <section className="stack desktop-only" style={{ overflowX: "auto" }}>
        <h2>{t("matrix")}</h2>
        <table className="table">
          <thead>
            <tr>
              <th>{t("participant")}</th>
              <th>{t("overall")}</th>
              {aspects.map((a) => (
                <th key={a}>{tg(`aspect.${a}`)}</th>
              ))}
              <th>{t("comment")}</th>
            </tr>
          </thead>
          <tbody>
            {session.opinions.map((o) => (
              <tr key={o.id}>
                <td>
                  <span translate="no">{o.nickname ?? c("anonymous")}</span>
                  <br />
                  <span className="meta">{o.authorPid}</span>
                </td>
                <td className="mono">
                  {o.overall}/5
                  <br />
                  {st(o.stance)}
                </td>
                {aspects.map((a) => {
                  const tag = o.tags.find((x) => x.axis === "aspect" && x.key === a);
                  return (
                    <td key={a} className={tag ? "mono" : "cell-empty mono"}>
                      {tag?.score ?? "—"}
                    </td>
                  );
                })}
                <td>
                  <p lang={o.lang}>{o.body}</p>
                  <p className="row" style={{ marginTop: "var(--space-2)", flexWrap: "wrap", gap: "var(--space-2)" }}>
                    {o.tags
                      .filter((x) => x.axis === "reason")
                      .map((x) => (
                        <TagChip key={x.key} tag={x} />
                      ))}
                    {o.changed && <span className="meta">{t("changed")}</span>}
                    {o.quoteConsent && <span className="meta">{t("quoteOk")}</span>}
                    <span className="meta">
                      {o.lang.toUpperCase()} · {ts(o.source)}
                      {o.enteredBy ? ` · entered_by ${o.enteredBy}` : ""}
                    </span>
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {session.privateCount > 0 && (
          <p className="meta">{t("privateParticipants", { count: session.privateCount })}</p>
        )}
      </section>

      {/* 5. 모바일 측면별 아코디언 */}
      <section className="stack mobile-only">
        <h2>{t("aspectAccordion")}</h2>
        <div className="stack" style={{ gap: "var(--space-3)" }}>
          {aspects.map((a) => {
            const opinionsForAspect = session.opinions.filter((o) =>
              o.tags.some((tg) => tg.axis === "aspect" && tg.key === a)
            );
            return (
              <details
                key={a}
                style={{
                  border: "1px solid var(--line)",
                  padding: "var(--space-3)",
                  backgroundColor: "var(--paper)",
                }}
              >
                <summary style={{ cursor: "pointer", fontWeight: "bold" }}>
                  {tg(`aspect.${a}`)} ({opinionsForAspect.length})
                </summary>
                <div className="stack" style={{ marginTop: "var(--space-3)", gap: "var(--space-3)" }}>
                  {opinionsForAspect.map((o) => {
                    const tag = o.tags.find((x) => x.axis === "aspect" && x.key === a);
                    return (
                      <div
                        key={o.id}
                        style={{
                          borderBottom: "1px solid var(--line)",
                          paddingBottom: "var(--space-2)",
                        }}
                      >
                        <div className="row" style={{ justifyContent: "space-between" }}>
                          <span className="strong" translate="no">
                            {o.nickname ?? c("anonymous")}
                          </span>
                          <span className="mono">
                            {tg(`aspect.${a}`)}: {tag?.score ?? "—"}/5 · 전체 {o.overall}/5 ({st(o.stance)})
                          </span>
                        </div>
                        <p lang={o.lang} style={{ margin: "var(--space-2) 0" }}>
                          {o.body}
                        </p>
                        <div className="row small" style={{ flexWrap: "wrap", gap: "var(--space-1)" }}>
                          {o.tags
                            .filter((x) => x.axis === "reason")
                            .map((x) => (
                              <TagChip key={x.key} tag={x} />
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      {/* 6. 인스타그램 캐러셀 요약 (content.md §3) */}
      <section
        className="stack"
        style={{
          borderTop: "2px solid var(--ink)",
          paddingTop: "var(--space-6)",
          marginTop: "var(--space-8)",
        }}
      >
        <h2>{t("carouselSummary")}</h2>
        <div
          className="grid"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "var(--space-4)",
          }}
        >
          {/* 카드 1: 참여자 & 평균 점수 */}
          <div
            style={{
              border: "1px solid var(--line)",
              padding: "var(--space-4)",
              backgroundColor: "var(--paper)",
            }}
            className="stack"
          >
            <span className="meta small">Slide 01 · {t("participantsBreakdown")}</span>
            <h3 style={{ margin: 0 }}>
              {session.topic.name}
            </h3>
            <div className="row" style={{ alignItems: "baseline", gap: "var(--space-2)" }}>
              <span style={{ fontSize: "2rem", fontWeight: "bold" }}>★ {avgScore ?? "—"}</span>
              <span className="meta">/ 5.0</span>
            </div>
            <p className="small muted">
              총 {people}명 참여 ({ts(session.format)})
            </p>
          </div>

          {/* 카드 2: 입장 비율 */}
          <div
            style={{
              border: "1px solid var(--line)",
              padding: "var(--space-4)",
              backgroundColor: "var(--paper)",
            }}
            className="stack"
          >
            <span className="meta small">Slide 02 · {t("stanceRatio")}</span>
            <div className="stack" style={{ gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span>{st("positive")}:</span>
                <span className="mono bold">{stanceCounts.positive}명</span>
              </div>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span>{st("neutral")}:</span>
                <span className="mono bold">{stanceCounts.neutral}명</span>
              </div>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span>{st("negative")}:</span>
                <span className="mono bold">{stanceCounts.negative}명</span>
              </div>
            </div>
          </div>

          {/* 카드 3: 많이 나온 이유 TOP 3 */}
          <div
            style={{
              border: "1px solid var(--line)",
              padding: "var(--space-4)",
              backgroundColor: "var(--paper)",
            }}
            className="stack"
          >
            <span className="meta small">Slide 03 · {t("topReasons")}</span>
            <div className="stack" style={{ gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
              {topReasons.map(([key, count], idx) => (
                <div key={key} className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                  <span>
                    <b>#{idx + 1}</b> {tg(`reason.${key}`)}
                  </span>
                  <span className="meta">{count}회</span>
                </div>
              ))}
            </div>
          </div>

          {/* 카드 4: 대표 의견 인용 */}
          <div
            style={{
              border: "1px solid var(--line)",
              padding: "var(--space-4)",
              backgroundColor: "var(--paper)",
            }}
            className="stack"
          >
            <span className="meta small">Slide 04 · {t("featuredQuotes")}</span>
            {quoteOpinions.length === 0 ? (
              <p className="small muted">{t("noQuotes")}</p>
            ) : (
              <div className="stack" style={{ gap: "var(--space-3)" }}>
                {quoteOpinions.slice(0, 2).map((qo) => (
                  <div key={qo.id} style={{ borderLeft: "2px solid var(--ink)", paddingLeft: "var(--space-2)" }}>
                    <p className="small" style={{ margin: 0, fontStyle: "italic" }}>
                      &ldquo;{qo.body}&rdquo;
                    </p>
                    <span className="meta small" translate="no">
                      — {qo.nickname ?? c("anonymous")} ({st(qo.stance)})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </article>
  );
}
