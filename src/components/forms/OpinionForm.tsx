"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { createOpinion, type OpinionFormState } from "@/features/opinions/actions";
import { PURCHASE_INTENTS, STANCES, TAG_AXES } from "@/features/taxonomy/keys";
import { siteConfig } from "@/config/site";

interface Props {
  sessions: { id: string; archiveNo: string; title: string; topicId: string; format: string }[];
  topics: { id: string; name: string; topicType: string }[];
  locale: string;
}

function Row({ n, label, children }: { n: string; label: string; children: React.ReactNode }) {
  return <div className="form-row"><span className="num">{n}</span><div className="stack"><span className="label">{label}</span>{children}</div></div>;
}

/** 화면 4 · 의견 작성: 템플릿 11필드(번호 라벨 01~11). 선택지는 키 값으로 전송 */
export function OpinionForm({ sessions, topics, locale }: Props) {
  const t = useTranslations("form");
  const tg = useTranslations("tags");
  const st = useTranslations("stance");
  const ti = useTranslations("intent");
  const te = useTranslations("errors");
  const [state, action, pending] = useActionState<OpinionFormState, FormData>(createOpinion, {});
  return (
    <form action={action} className="stack">
      <Row n="01" label={t("f01")}>
        <select name="sessionId" className="field" defaultValue="">
          <option value="">{t("none")}</option>
          {sessions.map((s) => <option key={s.id} value={s.id}>{s.archiveNo} · {s.title}</option>)}
        </select>
        <input type="hidden" name="source" value="web_member" />
      </Row>
      <Row n="02" label={t("f02")}>
        <select name="topicId" className="field" required defaultValue={topics[0]?.id}>
          {topics.map((tp) => <option key={tp.id} value={tp.id}>{tp.name} ({tp.topicType})</option>)}
        </select>
      </Row>
      <Row n="03" label={t("f03")}>
        <div className="row">{[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="choice"><input type="radio" name="overall" value={n} required />{n}</label>))}</div>
      </Row>
      <Row n="04" label={t("f04")}>
        <div className="row">{STANCES.map((s) => (
          <label key={s} className="choice"><input type="radio" name="stance" value={s} required />{st(s)}</label>))}</div>
      </Row>
      <Row n="05" label={t("f05")}>
        <div className="stack">{TAG_AXES.aspect.map((a) => (
          <label key={a} className="row small"><span style={{ minWidth: "var(--space-12)" }} className="choice">{tg(`aspect.${a}`)}</span>
            <select name={`aspect_${a}`} className="field" defaultValue="" style={{ maxWidth: "calc(var(--space-12) * 2)" }}>
              <option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select></label>))}</div>
      </Row>
      <Row n="06" label={t("f06")}>
        <div className="row">{TAG_AXES.reason.map((r) => (
          <label key={r} className="choice"><input type="checkbox" name="reason" value={r} />{tg(`reason.${r}`)}</label>))}</div>
        <input name="reasonOther" maxLength={30} className="field" placeholder={t("f06other")} />
      </Row>
      <Row n="07" label={t("f07")}>
        <textarea name="body" required maxLength={siteConfig.commentMaxLength} rows={4} className="field" />
        <label className="row small"><span className="meta">{t("lang")}</span>
          <select name="lang" className="field" defaultValue={locale} style={{ maxWidth: "calc(var(--space-12) * 2)" }}>
            {siteConfig.locales.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
          </select></label>
      </Row>
      <Row n="08" label={t("f08")}>
        <div className="row">{PURCHASE_INTENTS.map((p) => (
          <label key={p} className="choice"><input type="radio" name="purchaseIntent" value={p} />{ti(p)}</label>))}</div>
      </Row>
      <Row n="09" label={t("f09")}><label className="choice"><input type="checkbox" name="changed" />{t("f09")}</label></Row>
      <Row n="10" label={t("f10")}><input type="file" disabled className="field" /></Row>
      <Row n="11" label={t("f11")}><label className="choice"><input type="checkbox" name="quoteConsent" />quote_consent</label></Row>
      <div><button className="btn btn-primary" type="submit" disabled={pending}>{t("submit")}</button></div>
      {state.error && <p className="notice notice-error" role="alert">{te(state.error as "invalid")}</p>}
      {state.ok && <p className="notice" role="status">{t(state.demo ? "demoSaved" : "saved", { tags: (state.suggestions ?? []).join(", ") || "—" })}</p>}
    </form>
  );
}
