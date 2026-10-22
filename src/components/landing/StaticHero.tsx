import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** 랜딩 Hero 슬롯 기본 구현: 정적 텍스트, 효과 없음(--motion: 0ms). 인터랙티브 버전은 새 파일로 만들어 registry 에 등록 */
export default async function StaticHero() {
  const t = await getTranslations("landing");
  return (
    <section className="landing-hero">
      <p className="meta">{t("kicker")}</p>
      <h1>{t("title")}</h1>
      <p className="lead">{t("lead")}</p>
      <p style={{ marginTop: "var(--space-6)" }}><Link className="btn btn-primary" href="/archive">{t("cta")}</Link></p>
    </section>
  );
}
