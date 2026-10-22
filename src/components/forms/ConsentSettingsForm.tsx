"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { updateConsents, type FormState } from "@/features/auth/actions";

interface Props {
  locale: string;
  initialConsents: Record<string, boolean>;
  role?: "member" | "admin";
}

export function ConsentSettingsForm({ locale, initialConsents, role }: Props) {
  const t = useTranslations("onboarding");
  const tm = useTranslations("myConsent");
  const te = useTranslations("errors");
  const [state, action, pending] = useActionState<FormState, FormData>(updateConsents, {});

  return (
    <form action={action} className="stack">
      <input type="hidden" name="locale" value={locale} />
      <p className="small muted">{tm("description")}</p>

      {role === "admin" && (
        <div className="notice" style={{ borderColor: "var(--accent)" }}>
          <span className="small meta">{tm("admin2faNotice")}</span>
        </div>
      )}

      <fieldset className="stack notice">
        <legend className="meta">{t("optional")}</legend>
        <label className="row">
          <input
            type="checkbox"
            name="profile"
            defaultChecked={Boolean(initialConsents.profile_attributes)}
          />
          {t("profile")}
        </label>
        <label className="row">
          <input
            type="checkbox"
            name="aggregate"
            defaultChecked={Boolean(initialConsents.anonymized_aggregate_reporting)}
          />
          {t("aggregate")}
        </label>
        <label className="row">
          <input
            type="checkbox"
            name="quote"
            defaultChecked={Boolean(initialConsents.quote_consent)}
          />
          {t("quote")}
        </label>
        <label className="row">
          <input
            type="checkbox"
            name="marketing"
            defaultChecked={Boolean(initialConsents.marketing)}
          />
          {t("marketing")}
        </label>
        <label className="row">
          <input
            type="checkbox"
            name="marketingNight"
            defaultChecked={Boolean(initialConsents.marketing_night)}
          />
          {t("marketingNight")}
        </label>
      </fieldset>

      <div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {tm("update")}
        </button>
      </div>

      {state.ok && <p className="notice notice-ok">{tm("saved")}</p>}
      {state.error && <p className="notice notice-error" role="alert">{te(state.error as "invalid")}</p>}
    </form>
  );
}
