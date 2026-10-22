/**
 * 태그·선택지 키 (docs/taxonomy.md v3, taxonomy_version 1.0.0).
 * DB 에는 이 영어 키만 저장. 라벨은 messages/<locale>.json 의 tags.<axis>.<key>.
 * 운영 중 목록은 DB public.tags 가 기준(관리자 화면에서 추가·deprecate). 이 파일은 폼 기본값·검증용 사본.
 */
export const TAXONOMY_VERSION = "1.0.0";

export const TOPIC_TYPES = ["brand", "content", "theme"] as const;
export const SOURCES = ["offline", "video", "web_member", "admin_input"] as const;
export const STANCES = ["positive", "neutral", "negative"] as const;
export const SENTIMENTS = ["positive", "neutral", "negative", "mixed"] as const;
export const PURCHASE_INTENTS = ["would_buy", "considering", "would_not_buy"] as const;

export const TAG_AXES = {
  category: ["outer", "top", "bottom", "dress", "shoes", "bag", "accessory", "beauty", "overall_style"],
  aspect: ["design", "fit", "material", "price", "brand_image", "store_experience", "sustainability"],
  reason: [
    "silhouette", "color", "detail", "comfort", "value_for_price", "rarity", "brand_story",
    "everyday_use", "trend_fit", "easy_styling", "sustainability_reason", "store_service",
  ],
  sentiment: [...SENTIMENTS],
  season: ["ss", "fw", "spring", "summer", "fall", "winter", "all_season"],
} as const;

export type TagAxis = keyof typeof TAG_AXES;
export type Aspect = (typeof TAG_AXES.aspect)[number];
export type Reason = (typeof TAG_AXES.reason)[number];
export type TopicType = (typeof TOPIC_TYPES)[number];
export type Source = (typeof SOURCES)[number];
export type Stance = (typeof STANCES)[number];
export type PurchaseIntent = (typeof PURCHASE_INTENTS)[number];
export type TagStatus = "suggested" | "confirmed" | "rejected";
