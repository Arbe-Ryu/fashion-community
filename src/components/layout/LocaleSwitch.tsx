"use client";
import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";
import { updateMemberLocale } from "@/features/auth/actions";

/** KO / EN 토글. 현재 경로를 유지한 채 언어만 바꿈 */
export function LocaleSwitch() {
  const locale = useLocale();
  const pathname = usePathname();

  const handleLocaleChange = (targetLocale: string) => {
    if (targetLocale !== locale) {
      updateMemberLocale(targetLocale).catch(() => {});
    }
  };

  return (
    <nav className="locale-switch" aria-label="language">
      {siteConfig.locales.map((l) => (
        <Link
          key={l}
          href={pathname}
          locale={l}
          aria-current={l === locale ? "true" : undefined}
          hrefLang={l}
          onClick={() => handleLocaleChange(l)}
        >
          {l.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
