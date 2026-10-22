import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";
import { signOut } from "@/features/auth/actions";
import type { CurrentMember } from "@/features/auth/session";
import { LocaleSwitch } from "./LocaleSwitch";

/** 상단 바: 로고 · 메뉴(config/site.ts) · KO/EN · 로그인 */
export async function SiteHeader({ member, demo }: { member: CurrentMember | null; demo: boolean }) {
  const t = await getTranslations("nav");
  const d = await getTranslations("demo");
  const locale = await getLocale();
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
            {member ? (
              <form action={signOut} className="row">
                <span className="meta" translate="no">{member.nickname ?? member.pid}</span>
                <input type="hidden" name="locale" value={locale} />
                <button className="btn-link" type="submit">{t("logout")}</button>
              </form>
            ) : (
              <Link href="/login" className="small">{t("login")}</Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
