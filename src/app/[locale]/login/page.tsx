import { getTranslations, setRequestLocale } from "next-intl/server";
import { OnboardingForm } from "@/components/forms/OnboardingForm";
import { ConsentSettingsForm } from "@/components/forms/ConsentSettingsForm";
import { signInWithGoogle } from "@/features/auth/actions";
import { getCurrentMember, getCurrentConsents } from "@/features/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

// 로그인 및 온보딩, 동의 설정 페이지 (상단바에서는 모달로도 지원)
export default async function LoginPage({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ error?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { error } = await searchParams;
  const t = await getTranslations("login");
  const to = await getTranslations("onboarding");
  const tm = await getTranslations("myConsent");
  const member = await getCurrentMember();
  const consents = member ? await getCurrentConsents(member.pid) : {};

  return (
    <section className="stack" style={{ paddingBlock: "var(--space-8)", maxWidth: "calc(var(--container) / 2)" }}>
      <h1>
        {!member ? t("title") : !member.onboarded ? to("title") : tm("title")}
      </h1>
      {error && <p className="notice notice-error">{t("error")}</p>}
      {!isSupabaseConfigured() && <p className="notice">{t("demo")}</p>}

      {member?.onboarded && (
        <div className="stack">
          <p>{t("signedIn", { nickname: member.nickname ?? member.pid })}</p>
          <div className="meta small muted">
            PID: {member.pid} · 역할: {member.role}
          </div>
          <ConsentSettingsForm locale={locale} initialConsents={consents} role={member.role} />
        </div>
      )}

      {member && !member.onboarded && <OnboardingForm locale={locale} />}

      {!member && (
        <>
          <p className="muted">{t("lead")}</p>
          <form action={signInWithGoogle}>
            <input type="hidden" name="locale" value={locale} />
            <button className="btn btn-primary" type="submit" disabled={!isSupabaseConfigured()}>{t("google")}</button>
          </form>
        </>
      )}
    </section>
  );
}
