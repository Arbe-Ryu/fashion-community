import { getTranslations, setRequestLocale } from "next-intl/server";
import { BulkForm, ProxyForm, SessionForm, TagForm } from "@/components/admin/AdminForms";
import { TagChip } from "@/components/archive/TagChip";
import { decideTag, decideTopic, deprecateTag } from "@/features/admin/actions";
import { getRepo } from "@/features/archive";
import { getCurrentMember } from "@/features/auth/session";

export const dynamic = "force-dynamic";

// 화면 5 · 관리자: 세션 생성 · 운영자 대리 입력(종이 템플릿 동의) · 의견 일괄 입력 · 태그 제안 검수(확정/거절) · 주제 승인 · 태그 목록 편집
export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const repo = getRepo();
  const demo = repo.mode === "demo";
  const member = await getCurrentMember();
  if (!demo && member?.role !== "admin") return <p className="section">{t("forbidden")}</p>;

  const [sessions, topics, tags, pendingTopics] = await Promise.all([
    repo.listSessions(),
    repo.listTopics(),
    repo.listTags(),
    repo.listPendingTopics ? repo.listPendingTopics() : Promise.resolve([]),
  ]);

  // 태그 제안 검수 목록: confidence < 0.7 우선 정렬
  const pending = sessions
    .flatMap((s) =>
      s.opinions.flatMap((o) =>
        o.tags
          .filter((tg) => tg.status === "suggested")
          .map((tg) => ({ s, o, tg }))
      )
    )
    .sort((a, b) => (a.tg.confidence ?? 1) - (b.tg.confidence ?? 1));

  return (
    <div className="stack" style={{ paddingBlock: "var(--space-8)" }}>
      <h1>{t("title")}</h1>
      {demo && <p className="notice">{t("demo")}</p>}

      {/* 1. 세션 생성 */}
      <section className="section stack">
        <h2>{t("sessions")}</h2>
        <SessionForm topics={topics} />
      </section>

      {/* 2. 주제(pending) 승인 대기열 */}
      <section className="section stack">
        <h2>{t("pendingTopics")}</h2>
        {pendingTopics.length === 0 ? (
          <p className="muted small">{t("noPendingTopics")}</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t("topicName")}</th>
                <th>{t("topicType")}</th>
                <th>Slug</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pendingTopics.map((pt) => (
                <tr key={pt.id}>
                  <td className="strong">{pt.name}</td>
                  <td><span className="tag-chip">{pt.topicType}</span></td>
                  <td className="mono small">{pt.slug}</td>
                  <td>
                    <div className="row" style={{ gap: "var(--space-2)" }}>
                      <form action={decideTopic}>
                        <input type="hidden" name="topicId" value={pt.id} />
                        <input type="hidden" name="decision" value="approve" />
                        <button className="btn btn-primary" type="submit">
                          {t("approve")}
                        </button>
                      </form>
                      <form action={decideTopic}>
                        <input type="hidden" name="topicId" value={pt.id} />
                        <input type="hidden" name="decision" value="reject" />
                        <button className="btn" type="submit">
                          {t("reject")}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* 3. 대리 입력 */}
      <section className="section stack">
        <h2>{t("proxy")}</h2>
        <ProxyForm sessions={sessions.map((s) => ({ id: s.id, label: `${s.archiveNo} · ${s.title}` }))} />
      </section>

      {/* 4. 일괄 입력 */}
      <section className="section stack">
        <h2>{t("bulk")}</h2>
        <BulkForm sessions={sessions.map((s) => ({ id: s.id, label: `${s.archiveNo} · ${s.title}` }))} />
      </section>

      {/* 5. 태그 제안 검수 (confidence < 0.7 우선) */}
      <section className="section stack">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <h2>{t("review")}</h2>
          <span className="small meta muted">{t("lowConfidenceOnly")}</span>
        </div>
        {pending.length === 0 ? (
          <p className="muted">{t("noSuggestions")}</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t("sessions")}</th>
                <th>{t("tagList")}</th>
                <th>{t("confidence")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pending.map(({ s, o, tg }) => {
                const isLowConfidence = tg.confidence != null && tg.confidence < 0.7;
                return (
                  <tr
                    key={`${o.id}-${tg.axis}-${tg.key}`}
                    style={isLowConfidence ? { backgroundColor: "rgba(255, 0, 0, 0.03)" } : undefined}
                  >
                    <td className="mono" style={{ width: "120px" }}>
                      {s.archiveNo}
                    </td>
                    <td>
                      <div className="stack" style={{ gap: "var(--space-1)" }}>
                        <div lang={o.lang} className="small">{o.body}</div>
                        <div className="row" style={{ alignItems: "center", gap: "var(--space-2)" }}>
                          <TagChip tag={tg} showScore />
                          <span className="meta small">{tg.origin}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="stack" style={{ gap: "2px" }}>
                        <span className="mono small">
                          {tg.confidence != null ? `${Math.round(tg.confidence * 100)}%` : "—"}
                        </span>
                        {isLowConfidence && (
                          <span
                            className="small meta"
                            style={{ color: "var(--accent)", fontWeight: "bold" }}
                          >
                            [{t("needsReview")}]
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {tg.tagId && (["confirmed", "rejected"] as const).map((st) => (
                        <form key={st} action={decideTag} style={{ display: "inline", marginRight: "var(--space-1)" }}>
                          <input type="hidden" name="opinionId" value={o.id} />
                          <input type="hidden" name="tagId" value={tg.tagId} />
                          <input type="hidden" name="status" value={st} />
                          <button className="btn" type="submit">
                            {t(st === "confirmed" ? "confirm" : "reject")}
                          </button>
                        </form>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* 6. 태그 목록 편집 */}
      <section className="section stack">
        <h2>{t("tagList")}</h2>
        <TagForm />
        <table className="table">
          <thead>
            <tr>
              <th>{t("axis")}</th>
              <th>{t("key")}</th>
              <th></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {tags.map((tg) => (
              <tr key={`${tg.axis}:${tg.key}`}>
                <td className="mono">{tg.axis}</td>
                <td className="mono">{tg.key}</td>
                <td>
                  <TagChip tag={{ axis: tg.axis, key: tg.key, status: "confirmed", score: null }} />
                </td>
                <td>
                  {tg.deprecated ? (
                    <span className="meta">{t("deprecated")}</span>
                  ) : (
                    tg.id && (
                      <form action={deprecateTag}>
                        <input type="hidden" name="tagId" value={tg.id} />
                        <button className="btn-link">{t("deprecate")}</button>
                      </form>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
