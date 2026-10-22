"use client";

import { useActionState, useState } from "react";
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
  return (
    <div className="form-row">
      <span className="num">{n}</span>
      <div className="stack">
        <span className="label">{label}</span>
        {children}
      </div>
    </div>
  );
}

/** 화면 4 · 의견 작성: 템플릿 11필드(번호 라벨 01~11) + 주제 직접 입력 + 제출 전 미리보기 */
export function OpinionForm({ sessions, topics, locale }: Props) {
  const t = useTranslations("form");
  const tg = useTranslations("tags");
  const st = useTranslations("stance");
  const ti = useTranslations("intent");
  const te = useTranslations("errors");
  const [state, action, pending] = useActionState<OpinionFormState, FormData>(createOpinion, {});

  // 폼 입력 상태 (미리보기용)
  const [selectedTopicId, setSelectedTopicId] = useState<string>(topics[0]?.id ?? "");
  const [customTopicName, setCustomTopicName] = useState("");
  const [customTopicType, setCustomTopicType] = useState<"brand" | "content" | "theme">("brand");
  const [overall, setOverall] = useState<number>(4);
  const [stance, setStance] = useState<string>("positive");
  const [aspectScores, setAspectScores] = useState<Record<string, number>>({});
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [reasonOther, setReasonOther] = useState("");
  const [body, setBody] = useState("");
  const [lang, setLang] = useState<string>(locale);
  const [purchaseIntent, setPurchaseIntent] = useState<string>("");
  const [changed, setChanged] = useState(false);
  const [quoteConsent, setQuoteConsent] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const isCustomTopic = selectedTopicId === "custom";
  const displayTopicName = isCustomTopic
    ? customTopicName || t("f02Custom")
    : topics.find((tp) => tp.id === selectedTopicId)?.name ?? "—";

  return (
    <form action={action} className="stack">
      {/* 01 세션 */}
      <Row n="01" label={t("f01")}>
        <select name="sessionId" className="field" defaultValue="">
          <option value="">{t("none")}</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.archiveNo} · {s.title}
            </option>
          ))}
        </select>
        <input type="hidden" name="source" value="web_member" />
      </Row>

      {/* 02 주제 */}
      <Row n="02" label={t("f02")}>
        <select
          name="topicId"
          className="field"
          required
          value={selectedTopicId}
          onChange={(e) => setSelectedTopicId(e.target.value)}
        >
          {topics.map((tp) => (
            <option key={tp.id} value={tp.id}>
              {tp.name} ({tp.topicType})
            </option>
          ))}
          <option value="custom">{t("f02Custom")}</option>
        </select>

        {isCustomTopic && (
          <div className="stack notice" style={{ marginTop: "var(--space-2)" }}>
            <label className="stack small">
              <span className="meta">{t("f02CustomName")}</span>
              <input
                name="customTopicName"
                className="field"
                required
                maxLength={60}
                value={customTopicName}
                onChange={(e) => setCustomTopicName(e.target.value)}
                placeholder="예: BrandName, New Theme"
              />
            </label>
            <div className="row small">
              <span className="meta">{t("f02CustomType")}:</span>
              {(["brand", "content", "theme"] as const).map((type) => (
                <label key={type} className="choice">
                  <input
                    type="radio"
                    name="customTopicType"
                    value={type}
                    checked={customTopicType === type}
                    onChange={() => setCustomTopicType(type)}
                  />
                  {type}
                </label>
              ))}
            </div>
            <p className="small muted">{t("pendingTopicNotice")}</p>
          </div>
        )}
      </Row>

      {/* 03 전체 평가 */}
      <Row n="03" label={t("f03")}>
        <div className="row">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="choice">
              <input
                type="radio"
                name="overall"
                value={n}
                required
                checked={overall === n}
                onChange={() => setOverall(n)}
              />
              {n}
            </label>
          ))}
        </div>
      </Row>

      {/* 04 입장 */}
      <Row n="04" label={t("f04")}>
        <div className="row">
          {STANCES.map((s) => (
            <label key={s} className="choice">
              <input
                type="radio"
                name="stance"
                value={s}
                required
                checked={stance === s}
                onChange={() => setStance(s)}
              />
              {st(s)}
            </label>
          ))}
        </div>
      </Row>

      {/* 05 측면 점수 */}
      <Row n="05" label={t("f05")}>
        <div className="stack">
          {TAG_AXES.aspect.map((a) => (
            <label key={a} className="row small">
              <span style={{ minWidth: "var(--space-12)" }} className="choice">
                {tg(`aspect.${a}`)}
              </span>
              <select
                name={`aspect_${a}`}
                className="field"
                value={aspectScores[a] ?? ""}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : undefined;
                  setAspectScores((prev) => {
                    const next = { ...prev };
                    if (val) next[a] = val;
                    else delete next[a];
                    return next;
                  });
                }}
                style={{ maxWidth: "calc(var(--space-12) * 2)" }}
              >
                <option value="">—</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </Row>

      {/* 06 이유 태그 */}
      <Row n="06" label={t("f06")}>
        <div className="row">
          {TAG_AXES.reason.map((r) => (
            <label key={r} className="choice">
              <input
                type="checkbox"
                name="reason"
                value={r}
                checked={selectedReasons.includes(r)}
                onChange={(e) => {
                  setSelectedReasons((prev) =>
                    e.target.checked ? [...prev, r] : prev.filter((item) => item !== r)
                  );
                }}
              />
              {tg(`reason.${r}`)}
            </label>
          ))}
        </div>
        <input
          name="reasonOther"
          maxLength={30}
          className="field"
          placeholder={t("f06other")}
          value={reasonOther}
          onChange={(e) => setReasonOther(e.target.value)}
        />
      </Row>

      {/* 07 본문 */}
      <Row n="07" label={t("f07")}>
        <textarea
          name="body"
          required
          maxLength={siteConfig.commentMaxLength}
          rows={4}
          className="field"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <label className="row small">
          <span className="meta">{t("lang")}</span>
          <select
            name="lang"
            className="field"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            style={{ maxWidth: "calc(var(--space-12) * 2)" }}
          >
            {siteConfig.locales.map((l) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
      </Row>

      {/* 08 구매의향 */}
      <Row n="08" label={t("f08")}>
        <div className="row">
          {PURCHASE_INTENTS.map((p) => (
            <label key={p} className="choice">
              <input
                type="radio"
                name="purchaseIntent"
                value={p}
                checked={purchaseIntent === p}
                onChange={() => setPurchaseIntent(p)}
              />
              {ti(p)}
            </label>
          ))}
        </div>
      </Row>

      {/* 09 변화 여부 */}
      <Row n="09" label={t("f09")}>
        <label className="choice">
          <input
            type="checkbox"
            name="changed"
            checked={changed}
            onChange={(e) => setChanged(e.target.checked)}
          />
          {t("f09")}
        </label>
      </Row>

      {/* 10 사진 */}
      <Row n="10" label={t("f10")}>
        <input type="file" disabled className="field" />
      </Row>

      {/* 11 인용 동의 */}
      <Row n="11" label={t("f11")}>
        <label className="choice">
          <input
            type="checkbox"
            name="quoteConsent"
            checked={quoteConsent}
            onChange={(e) => setQuoteConsent(e.target.checked)}
          />
          {t("f11")}
        </label>
      </Row>

      {/* 미리보기 토글 버튼 */}
      <div style={{ marginTop: "var(--space-4)" }}>
        <button
          type="button"
          className="btn"
          onClick={() => setShowPreview((v) => !v)}
          style={{ cursor: "pointer" }}
        >
          {showPreview ? t("previewHide") : t("previewToggle")}
        </button>
      </div>

      {/* 세션 상세 한 칸 미리보기 */}
      {showPreview && (
        <div
          className="stack"
          style={{
            border: "1px solid var(--line)",
            padding: "var(--space-4)",
            backgroundColor: "var(--paper)",
          }}
        >
          <div className="meta small muted">{t("previewTitle")}</div>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <span className="strong" translate="no">{displayTopicName}</span>
            <span className="meta">
              <span className="tag-chip tag-lang" style={{ marginRight: "var(--space-2)" }}>{lang.toUpperCase()}</span>
              ★ {overall}/5 · <span className="tag-chip">{st(stance as "positive")}</span>
            </span>
          </div>

          {/* Aspect 점수들 */}
          {Object.keys(aspectScores).length > 0 && (
            <div className="row small" style={{ flexWrap: "wrap", gap: "var(--space-2)" }}>
              {Object.entries(aspectScores).map(([k, score]) => (
                <span key={k} className="tag-chip">
                  {tg(`aspect.${k}`)}: <b>{score}</b>
                </span>
              ))}
            </div>
          )}

          {/* 본문 */}
          <div style={{ padding: "var(--space-2) 0", borderTop: "1px dashed var(--line)", borderBottom: "1px dashed var(--line)" }}>
            <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>
              {body || <span className="muted">({t("f07")} 미리보기)</span>}
            </p>
          </div>

          {/* 이유 태그 및 메타 */}
          <div className="row small" style={{ flexWrap: "wrap", justifyContent: "space-between" }}>
            <div className="row" style={{ flexWrap: "wrap", gap: "var(--space-2)" }}>
              {selectedReasons.map((r) => (
                <span key={r} className="tag-chip">
                  {tg(`reason.${r}`)}
                </span>
              ))}
              {reasonOther && <span className="tag-chip meta">#{reasonOther}</span>}
            </div>
            <div className="meta muted">
              {purchaseIntent && <span>{ti(purchaseIntent as "would_buy")} · </span>}
              {changed && <span>{t("f09")} · </span>}
              {quoteConsent ? "인용 허용" : "인용 미동의"}
            </div>
          </div>
        </div>
      )}

      {/* 제출 버튼 및 결과 */}
      <div style={{ marginTop: "var(--space-6)" }}>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {t("submit")}
        </button>
      </div>

      {state.error && (
        <p className="notice notice-error" role="alert">
          {te(state.error as "invalid")}
        </p>
      )}

      {state.ok && (
        <div className="stack notice" role="status">
          <p>
            {t(state.demo ? "demoSaved" : "saved", {
              tags: (state.suggestions ?? []).join(", ") || "—",
            })}
          </p>

          {/* 제안 태그 상세 및 검토 대기(confidence < 0.7) 배지 */}
          {state.suggestionDetails && state.suggestionDetails.length > 0 && (
            <div className="row small" style={{ flexWrap: "wrap", gap: "var(--space-2)" }}>
              {state.suggestionDetails.map((s) => (
                <span
                  key={s.tag}
                  className="tag-chip"
                  style={{
                    borderStyle: s.pendingReview ? "dashed" : "solid",
                    borderColor: s.pendingReview ? "var(--accent)" : "var(--line)",
                  }}
                >
                  {s.tag} ({Math.round(s.confidence * 100)}%)
                  {s.pendingReview && (
                    <span
                      style={{
                        marginLeft: "var(--space-1)",
                        color: "var(--accent)",
                        fontWeight: "bold",
                      }}
                    >
                      [{t("pendingReview")}]
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}

          {state.pendingTopic && (
            <p className="small muted">{t("pendingTopicNotice")}</p>
          )}
        </div>
      )}
    </form>
  );
}
