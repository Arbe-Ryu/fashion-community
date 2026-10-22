import { getTranslations, setRequestLocale } from "next-intl/server";
import { BulkForm, ProxyForm, SessionForm, TagForm } from "@/components/admin/AdminForms";
import { TagChip } from "@/components/archive/TagChip";
import { decideTag, deprecateTag } from "@/features/admin/actions";
import { getRepo } from "@/features/archive";
import { getCurrentMember } from "@/features/auth/session";

export const dynamic = "force-dynamic";

// 화면 5 · 관리자: 세션 생성 · 운영자 대리 입력(종이 템플릿 동의) · 의견 일괄 입력 · 태그 제안 검수(확정/거절) · 태그 목록 편집
export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const repo = getRepo();
  const demo = repo.mode === "demo";
  const member = await getCurrentMember();
  if (!demo && member?.role !== "admin") return <p className="section">{t("forbidden")}</p>;

  const [sessions, topics, tags] = await Promise.all([repo.listSessions(), repo.listTopics(), repo.listTags()]);
  const pending = sessions.flatMap((s) => s.opinions.flatMap((o) =>
    o.tags.filter((tg) => tg.status === "suggested").map((tg) => ({ s, o, tg }))));

  return (
    <div className="stack" style={{ paddingBlock: "var(--space-8)" }}>
      <h1>{t("title")}</h1>
      {demo && <p className="notice">{t("demo")}</p>}
      <section className="section stack"><h2>{t("sessions")}</h2><SessionForm topics={topics} /></section>
      <section className="section stack"><h2>{t("proxy")}</h2>
        <ProxyForm sessions={sessions.map((s) => ({ id: s.id, label: `${s.archiveNo} · ${s.title}` }))} /></section>
      <section className="section stack"><h2>{t("bulk")}</h2>
        <BulkForm sessions={sessions.map((s) => ({ id: s.id, label: `${s.archiveNo} · ${s.title}` }))} /></section>
      <section className="section stack"><h2>{t("review")}</h2>
        {pending.length === 0 ? <p className="muted">{t("noSuggestions")}</p> : (
          <table className="table"><tbody>
            {pending.map(({ s, o, tg }) => (
              <tr key={`${o.id}-${tg.axis}-${tg.key}`}>
                <td className="mono">{s.archiveNo}</td>
                <td lang={o.lang}>{o.body}</td>
                <td><TagChip tag={tg} showScore /> <span className="meta">{tg.origin}</span></td>
                <td>{tg.tagId && (["confirmed", "rejected"] as const).map((st) => (
                  <form key={st} action={decideTag} style={{ display: "inline" }}>
                    <input type="hidden" name="opinionId" value={o.id} /><input type="hidden" name="tagId" value={tg.tagId} />
                    <input type="hidden" name="status" value={st} />
                    <button className="btn">{t(st === "confirmed" ? "confirm" : "reject")}</button>
                  </form>))}</td>
              </tr>))}
          </tbody></table>)}
      </section>
      <section className="section stack"><h2>{t("tagList")}</h2>
        <TagForm />
        <table className="table"><thead><tr><th>{t("axis")}</th><th>{t("key")}</th><th></th><th></th></tr></thead><tbody>
          {tags.map((tg) => (
            <tr key={`${tg.axis}:${tg.key}`}>
              <td className="mono">{tg.axis}</td><td className="mono">{tg.key}</td>
              <td><TagChip tag={{ axis: tg.axis, key: tg.key, status: "confirmed", score: null }} /></td>
              <td>{tg.deprecated ? <span className="meta">{t("deprecated")}</span> : tg.id && (
                <form action={deprecateTag}><input type="hidden" name="tagId" value={tg.id} /><button className="btn-link">{t("deprecate")}</button></form>)}</td>
            </tr>))}
        </tbody></table>
      </section>
    </div>
  );
}
