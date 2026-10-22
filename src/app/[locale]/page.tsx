import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";
import { landingRegistry } from "@/components/landing/registry";
import { ArchiveTable } from "@/components/archive/ArchiveTable";
import { getRepo } from "@/features/archive";

export const dynamic = "force-dynamic";

// 화면 1 · 랜딩: Hero 슬롯 + 최근 세션 3개 + 채널 목록
export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("landing");
  const ch = await getTranslations("channel");
  const Hero = landingRegistry[siteConfig.landing];
  const sessions = (await getRepo().listSessions()).slice(0, 3);
  return (
    <>
      <Hero />
      <section className="section stack">
        <h2>{t("recent")}</h2>
        <ArchiveTable sessions={sessions} />
      </section>
      <section className="section stack">
        <h2>{t("channels")}</h2>
        <table className="table"><tbody>
          {siteConfig.channels.map((c) => (
            <tr key={c.key}><td><Link href={{ pathname: "/archive", query: { topicType: c.topicType } }}>{ch(c.key)}</Link></td><td className="mono">{c.topicType}</td></tr>
          ))}
        </tbody></table>
      </section>
    </>
  );
}
