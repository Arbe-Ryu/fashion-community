import "../../../theme/theme.css"; // 단일 테마 파일 (디자이너 소유)
import "@/styles/app.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentMember } from "@/features/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("title"), description: t("description") };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const member = await getCurrentMember();
  const t = await getTranslations("footer");

  // Client components only receive the namespaces they actively require
  const allMessages = await getMessages();
  const clientNamespaces = [
    "admin",
    "errors",
    "source",
    "tags",
    "stance",
    "intent",
    "login",
    "nav",
    "onboarding",
    "myConsent",
    "form",
  ] as const;

  const clientMessages = Object.fromEntries(
    Object.entries(allMessages).filter(([key]) => (clientNamespaces as readonly string[]).includes(key))
  );

  return (
    // lang 속성: 크롬 자동 번역이 언어를 정확히 인식하도록. 의견 원문은 각 요소에 lang={원문 언어}
    <html lang={locale}>
      <body>
        <NextIntlClientProvider messages={clientMessages}>
          <SiteHeader member={member} demo={!isSupabaseConfigured()} />
          <main className="container">{children}</main>
          <footer className="site-footer">
            <div className="container stack small muted">
              <p className="meta">{t("note")}</p>
              <p>{t("translate")}</p>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
