"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { signInWithGoogle, signOut } from "@/features/auth/actions";
import { OnboardingForm } from "@/components/forms/OnboardingForm";
import { ConsentSettingsForm } from "@/components/forms/ConsentSettingsForm";
import type { CurrentMember } from "@/features/auth/session";

interface Props {
  locale: string;
  member: CurrentMember | null;
  consents: Record<string, boolean>;
  demo: boolean;
}

export function AuthModal({ locale, member, consents, demo }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const t = useTranslations("login");
  const tn = useTranslations("nav");
  const to = useTranslations("onboarding");
  const tm = useTranslations("myConsent");

  // 온보딩이 안 된 상태로 로그인되어 있으면 자동으로 모달 오픈
  useEffect(() => {
    if (member && !member.onboarded) {
      setIsOpen(true);
    }
  }, [member]);

  // URL 해시 #login 감지
  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash === "#login") {
        setIsOpen(true);
      }
    };
    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  const closeModal = () => {
    setIsOpen(false);
    if (window.location.hash === "#login") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  return (
    <>
      {member ? (
        <div className="row" style={{ alignItems: "center", gap: "var(--space-2)" }}>
          <button
            type="button"
            className="btn-link meta"
            onClick={() => setIsOpen(true)}
            style={{ cursor: "pointer", textDecoration: "underline" }}
            title="동의 설정 / 내 정보"
          >
            {member.nickname ?? member.pid}
          </button>
          <form action={signOut} className="row">
            <input type="hidden" name="locale" value={locale} />
            <button className="btn-link small" type="submit">
              {tn("logout")}
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          className="btn-link small"
          onClick={() => setIsOpen(true)}
          style={{ cursor: "pointer" }}
        >
          {tn("login")}
        </button>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "var(--space-4)",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            style={{
              backgroundColor: "var(--paper)",
              border: "1px solid var(--line)",
              padding: "var(--space-6)",
              maxWidth: "520px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "none",
              borderRadius: 0,
            }}
            className="stack"
          >
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>
                {!member
                  ? t("title")
                  : !member.onboarded
                  ? to("title")
                  : tm("title")}
              </h2>
              <button
                type="button"
                className="btn-link meta"
                onClick={closeModal}
                style={{ cursor: "pointer" }}
                aria-label={tm("close")}
              >
                [X]
              </button>
            </div>

            {demo && <p className="notice">{t("demo")}</p>}

            {!member && (
              <div className="stack">
                <p className="muted small">{t("lead")}</p>
                <form action={signInWithGoogle}>
                  <input type="hidden" name="locale" value={locale} />
                  <button
                    className="btn btn-primary"
                    type="submit"
                    disabled={demo}
                    style={{ width: "100%" }}
                  >
                    {t("google")}
                  </button>
                </form>
              </div>
            )}

            {member && !member.onboarded && (
              <div className="stack">
                <OnboardingForm locale={locale} />
              </div>
            )}

            {member && member.onboarded && (
              <div className="stack">
                <div className="meta small muted">
                  PID: {member.pid} · 닉네임: {member.nickname} · 역할: {member.role}
                </div>
                <ConsentSettingsForm
                  locale={locale}
                  initialConsents={consents}
                  role={member.role}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
