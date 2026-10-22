"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { addTag, bulkUpload, createSession, proxyEntry, type AdminState } from "@/features/admin/actions";
import { PURCHASE_INTENTS, STANCES, TAG_AXES } from "@/features/taxonomy/keys";

function Result({ state }: { state: AdminState }) {
  const t = useTranslations("admin");
  const te = useTranslations("errors");
  if (state.error) return <p className="notice notice-error" role="alert">{te(state.error as "invalid")}{state.message ? ` · ${state.message}` : ""}</p>;
  if (state.ok) return <p className="notice" role="status">{t("done")}{state.message ? ` · ${state.message}` : ""}</p>;
  return null;
}

export function SessionForm({ topics }: { topics: { id: string; name: string }[] }) {
  const t = useTranslations("admin");
  const ts = useTranslations("source");
  const [state, action, pending] = useActionState<AdminState, FormData>(createSession, {});
  return (
    <form action={action} className="stack">
      <label><span className="label meta">{t("topic")}</span>
        <select name="topicId" className="field" required>{topics.map((tp) => <option key={tp.id} value={tp.id}>{tp.name}</option>)}</select></label>
      <label><span className="label meta">{t("sessionTitle")}</span><input name="title" required maxLength={120} className="field" /></label>
      <div className="row">
        <label><span className="label meta">{t("format")}</span>
          <select name="format" className="field"><option value="offline">{ts("offline")}</option><option value="video">{ts("video")}</option></select></label>
        <label><span className="label meta">{t("date")}</span><input type="date" name="heldOn" required className="field" /></label>
        <label><span className="label meta">{t("location")}</span><input name="location" maxLength={120} className="field" /></label>
        <label className="choice"><input type="checkbox" name="published" />{t("published")}</label>
      </div>
      <div><button className="btn btn-primary" disabled={pending}>{t("create")}</button></div>
      <Result state={state} />
    </form>
  );
}

export function BulkForm({ sessions }: { sessions: { id: string; label: string }[] }) {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<AdminState, FormData>(bulkUpload, {});
  return (
    <form action={action} className="stack">
      <select name="sessionId" className="field" required>{sessions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      <textarea name="csv" rows={6} className="field" placeholder={"nickname,overall,stance,aspects,reasons,purchase_intent,quote_consent,comment,consents,signed_on\n잿빛코트,4,positive,design:5|material:4,silhouette|color,considering,true,\"...\",terms_of_service|age_14_plus|quote_consent,2026-11-05"} />
      <p className="small muted">{t("bulkHint")}</p>
      <div><button className="btn btn-primary" disabled={pending}>{t("upload")}</button></div>
      <Result state={state} />
    </form>
  );
}

export function TagForm() {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<AdminState, FormData>(addTag, {});
  return (
    <form action={action} className="row">
      <select name="axis" className="field" style={{ maxWidth: "calc(var(--space-12) * 4)" }}>
        {Object.keys(TAG_AXES).map((a) => <option key={a} value={a}>{a}</option>)}</select>
      <input name="key" pattern="[a-z0-9_]{1,40}" placeholder="new_key" required className="field" style={{ maxWidth: "calc(var(--space-12) * 4)" }} />
      <button className="btn" disabled={pending}>{t("addTag")}</button>
      <Result state={state} />
    </form>
  );
}

const CONSENTS = [
  ["terms_of_service", true], ["age_14_plus", true], ["profile_attributes", false], ["anonymized_aggregate_reporting", false],
  ["quote_consent", false], ["marketing", false], ["marketing_night", false],
] as const;

/** 운영자 대리 입력: 종이·PDF 템플릿 1장(닉네임 + 동의 체크 + 의견) */
export function ProxyForm({ sessions }: { sessions: { id: string; label: string }[] }) {
  const t = useTranslations("admin");
  const tg = useTranslations("tags");
  const st = useTranslations("stance");
  const ti = useTranslations("intent");
  const [state, action, pending] = useActionState<AdminState, FormData>(proxyEntry, {});
  return (
    <form action={action} className="stack">
      <p className="small muted">{t("proxyHint")}</p>
      <select name="sessionId" className="field" required>{sessions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      <div className="row">
        <label><span className="label meta">{t("nickname")}</span><input name="nickname" required pattern="[0-9A-Za-z가-힣_.\-]{2,20}" className="field" /></label>
        <label><span className="label meta">{t("signedOn")}</span><input type="date" name="signedOn" required className="field" /></label>
      </div>
      <fieldset className="notice row"><legend className="meta">{t("paperConsents")}</legend>
        {CONSENTS.map(([k, req]) => <label key={k} className="choice"><input type="checkbox" name="consent" value={k} required={req} />{k}{req ? " *" : ""}</label>)}
      </fieldset>
      <div className="row">{[1, 2, 3, 4, 5].map((n) => <label key={n} className="choice"><input type="radio" name="overall" value={n} required />{n}</label>)}</div>
      <div className="row">{STANCES.map((s) => <label key={s} className="choice"><input type="radio" name="stance" value={s} required />{st(s)}</label>)}</div>
      <div className="row">{TAG_AXES.aspect.map((a) => (
        <label key={a} className="choice">{tg(`aspect.${a}`)}
          <select name={`aspect_${a}`} defaultValue=""><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>))}</div>
      <div className="row">{TAG_AXES.reason.map((r) => <label key={r} className="choice"><input type="checkbox" name="reason" value={r} />{tg(`reason.${r}`)}</label>)}</div>
      <div className="row">{PURCHASE_INTENTS.map((p) => <label key={p} className="choice"><input type="radio" name="purchaseIntent" value={p} />{ti(p)}</label>)}</div>
      <textarea name="comment" required maxLength={300} rows={3} className="field" />
      <label className="choice"><input type="checkbox" name="quoteConsent" />quote_consent</label>
      <div><button className="btn btn-primary" disabled={pending}>{t("save")}</button></div>
      <Result state={state} />
    </form>
  );
}
