import { z } from "zod";
import { siteConfig } from "@/config/site";
import { PURCHASE_INTENTS, SOURCES, STANCES, TAG_AXES } from "@/features/taxonomy/keys";

/** 의견 템플릿 11필드 (docs/content.md §2). 선택지는 모두 키 값 */
export const opinionSchema = z.object({
  sessionId: z.uuid().optional().or(z.literal("").transform(() => undefined)),   // 01 session_id
  source: z.enum(SOURCES).exclude(["admin_input"]),                                // 01 source (자동: 세션 형식)
  topicId: z.string().min(1),                                                      // 02 subject (UUID 또는 'custom')
  customTopicName: z.string().trim().min(1).max(60).optional(),
  customTopicType: z.enum(["brand", "content", "theme"]).optional(),
  overall: z.coerce.number().int().min(1).max(5),                                  // 03 overall
  stance: z.enum(STANCES),                                                         // 04 stance
  aspects: z.record(z.enum(TAG_AXES.aspect), z.coerce.number().int().min(1).max(5))
    .refine((r) => Object.keys(r).length >= 1 && Object.keys(r).length <= 3),      // 05 aspects + 점수
  reasons: z.array(z.enum(TAG_AXES.reason)).min(1).max(3),                         // 06 reason_tags
  reasonOther: z.string().trim().max(30).optional(),
  body: z.string().trim().min(1).max(siteConfig.commentMaxLength),                 // 07 comment
  lang: z.string().regex(/^[a-z]{2}$/),
  purchaseIntent: z.enum(PURCHASE_INTENTS).optional(),                             // 08 purchase_intent
  changed: z.boolean(),                                                            // 09 changed
  // 10 photo: 얼굴 노출 정책 미정 → 업로드 미구현 (T03 TODO)
  quoteConsent: z.boolean(),                                                       // 11 quote_consent
});
export type OpinionInput = z.infer<typeof opinionSchema>;

/** FormData → 스키마 입력 (aspect_<key>=점수, reason=<key> 반복) */
export function fromFormData(fd: FormData) {
  const aspects: Record<string, string> = {};
  for (const k of TAG_AXES.aspect) {
    const v = fd.get(`aspect_${k}`);
    if (v) aspects[k] = String(v);
  }
  const str = (k: string) => {
    const v = fd.get(k);
    return v === null || v === "" ? undefined : String(v);
  };
  return {
    sessionId: str("sessionId") ?? "",
    source: str("source") ?? "web_member",
    topicId: str("topicId") ?? "",
    customTopicName: str("customTopicName"),
    customTopicType: str("customTopicType") as "brand" | "content" | "theme" | undefined,
    overall: str("overall"),
    stance: str("stance"),
    aspects,
    reasons: fd.getAll("reason").map(String),
    reasonOther: str("reasonOther"),
    body: str("body") ?? "",
    lang: str("lang") ?? "ko",
    purchaseIntent: str("purchaseIntent"),
    changed: fd.get("changed") === "on",
    quoteConsent: fd.get("quoteConsent") === "on",
  };
}
