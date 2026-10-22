import { getTranslations, setRequestLocale } from "next-intl/server";
import { OnboardingForm } from "@/components/forms/OnboardingForm";
import { signInWithGoogle } from "@/features/auth/actions";
import { getCurrentMember } from "@/features/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

// 로그인: Google 버튼 → (첫 로그인) 닉네임·동의. PRD 는 모달이지만 프로토타입은 단일 화면 (T02 에서 모달화 가능)
export default async function LoginPage({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ error?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { error } = await searchParams;
  const t = await getTranslations("login");
  const to = await getTranslations("onboarding");
  const member = await getCurrentMember();
  return (
    <section className="stack" style={{ paddingBlock: "var(--space-8)", maxWidth: "calc(var(--container) / 2)" }}>
      <h1>{member && !member.onboarded ? to("title") : t("title")}</h1>
      {error && <p className="notice notice-error">{t("error")}</p>}
      {!isSupabaseConfigured() && <p className="notice">{t("demo")}</p>}
      {member?.onboarded && <p>{t("signedIn", { nickname: member.nickname ?? member.pid })}</p>}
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
