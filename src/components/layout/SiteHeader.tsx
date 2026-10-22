import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";
import { type CurrentMember, getCurrentConsents } from "@/features/auth/session";
import { LocaleSwitch } from "./LocaleSwitch";
import { AuthModal } from "@/components/auth/AuthModal";

/** 상단 바: 로고 · 메뉴(config/site.ts) · KO/EN · 로그인 (모달 연동) */
export async function SiteHeader({ member, demo }: { member: CurrentMember | null; demo: boolean }) {
  const t = await getTranslations("nav");
  const d = await getTranslations("demo");
  const locale = await getLocale();
  const consents = member ? await getCurrentConsents(member.pid) : {};

  return (
    <header>
      {demo && <div className="demo-banner"><div className="container">{d("banner")}</div></div>}
      <div className="site-header">
        <div className="container bar">
          <Link href="/" className="brand" translate="no">{siteConfig.name}</Link>
          <nav className="nav">
            {siteConfig.nav
              .filter((n) => !("adminOnly" in n && n.adminOnly) || demo || member?.role === "admin")
              .map((n) => <Link key={n.href} href={n.href}>{t(n.labelKey)}</Link>)}
          </nav>
          <div className="row">
            <LocaleSwitch />
            <AuthModal locale={locale} member={member} consents={consents} demo={demo} />
          </div>
        </div>
      </div>
    </header>
  );
}
