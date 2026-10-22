import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArchiveTable } from "@/components/archive/ArchiveTable";
import { getRepo, type ArchiveFilters } from "@/features/archive";
import { SOURCES, TAG_AXES, TOPIC_TYPES } from "@/features/taxonomy/keys";

export const dynamic = "force-dynamic";

const pick = (v: string | string[] | undefined) => (typeof v === "string" && v.length < 80 ? v : undefined);

// 화면 2 · 아카이브: 왼쪽 필터(주제 유형·브랜드/주제·측면·이유·시즌·출처) + 오른쪽 세션 표
export default async function ArchivePage({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const sortVal = pick(sp.sort);
  const orderVal = pick(sp.order);
  const pageVal = Number(pick(sp.page));

  const filters: ArchiveFilters = {
    topicType: pick(sp.topicType),
    topic: pick(sp.topic),
    aspect: pick(sp.aspect),
    reason: pick(sp.reason),
    season: pick(sp.season),
    source: pick(sp.source),
    q: pick(sp.q),
    sort: sortVal === "archiveNo" || sortVal === "date" || sortVal === "participants" || sortVal === "title" ? sortVal : "date",
    order: orderVal === "asc" || orderVal === "desc" ? orderVal : undefined,
    page: Number.isInteger(pageVal) && pageVal > 0 ? pageVal : 1,
    pageSize: 10,
  };
  const repo = getRepo();
  const [sessions, topics] = await Promise.all([repo.listSessions(filters), repo.listTopics()]);
  const t = await getTranslations("archive");
  const tt = await getTranslations("topicType");
  const tg = await getTranslations("tags");
  const ts = await getTranslations("source");

  const select = (name: keyof ArchiveFilters, label: string, options: { value: string; label: string }[]) => (
    <div className="filter-group">
      <label className="label meta" htmlFor={`f-${name}`}>{label}</label>
      <select id={`f-${name}`} name={name} defaultValue={filters[name] ?? ""} className="field">
        <option value="">{t("all")}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );

  return (
    <div className="grid archive-layout" style={{ paddingBlock: "var(--space-8)" }}>
      <aside>
        <form className="stack" method="get">
          <h2>{t("filters")}</h2>
          <div className="filter-group">
            <label className="label meta" htmlFor="f-q">{t("search")}</label>
            <input id="f-q" name="q" defaultValue={filters.q} className="field" />
          </div>
          {select("topicType", t("topicType"), TOPIC_TYPES.map((v) => ({ value: v, label: tt(v) })))}
          {select("topic", t("topic"), topics.map((tp) => ({ value: tp.slug, label: tp.name })))}
          {select("aspect", t("aspect"), TAG_AXES.aspect.map((v) => ({ value: v, label: tg(`aspect.${v}`) })))}
          {select("reason", t("reason"), TAG_AXES.reason.map((v) => ({ value: v, label: tg(`reason.${v}`) })))}
          {select("season", t("season"), TAG_AXES.season.map((v) => ({ value: v, label: tg(`season.${v}`) })))}
          {select("source", t("source"), SOURCES.map((v) => ({ value: v, label: ts(v) })))}
          {filters.sort && <input type="hidden" name="sort" value={filters.sort} />}
          {filters.order && <input type="hidden" name="order" value={filters.order} />}
          <div className="row"><button className="btn btn-primary" type="submit">{t("apply")}</button><a className="small" href="?">{t("clear")}</a></div>
        </form>
      </aside>
      <section className="stack">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h1>{t("title")}</h1>
          <span className="meta">{t("count", { count: sessions.length })}</span>
        </div>
        <ArchiveTable sessions={sessions} filters={filters} />
      </section>
    </div>
  );
}
