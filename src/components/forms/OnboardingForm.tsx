"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { completeOnboarding, type FormState } from "@/features/auth/actions";

/** 로그인 직후 1화면: 닉네임 + 필수 2개 + 선택 동의(기본 꺼짐). 이력은 DB consent_events 에 누적 */
export function OnboardingForm({ locale }: { locale: string }) {
  const t = useTranslations("onboarding");
  const te = useTranslations("errors");
  const [state, action, pending] = useActionState<FormState, FormData>(completeOnboarding, {});
  return (
    <form action={action} className="stack">
      <input type="hidden" name="locale" value={locale} />
      <label><span className="label meta">{t("nickname")}</span>
        <input name="nickname" required pattern="[0-9A-Za-z가-힣_.\-]{2,20}" className="field" />
        <span className="small muted">{t("nicknameHint")}</span></label>
      <fieldset className="stack notice"><legend className="meta">{t("required")}</legend>
        <label className="row"><input type="checkbox" name="terms" required />{t("terms")}</label>
        <label className="row"><input type="checkbox" name="age14" required />{t("age14")}</label>
      </fieldset>
      <fieldset className="stack notice"><legend className="meta">{t("optional")}</legend>
        <label className="row"><input type="checkbox" name="profile" />{t("profile")}</label>
        <label className="row"><input type="checkbox" name="aggregate" />{t("aggregate")}</label>
        <label className="row"><input type="checkbox" name="quote" />{t("quote")}</label>
        <label className="row"><input type="checkbox" name="marketing" />{t("marketing")}</label>
        <label className="row"><input type="checkbox" name="marketingNight" />{t("marketingNight")}</label>
      </fieldset>
      <p className="small muted">{t("notice")}</p>
      <div><button className="btn btn-primary" disabled={pending}>{t("submit")}</button></div>
      {state.error && <p className="notice notice-error" role="alert">{te(state.error as "invalid")}</p>}
    </form>
  );
}
