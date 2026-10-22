/**
 * 사이트 설정 — 기능 코드를 건드리지 않고 바꾸는 곳.
 * - locales: 지원 언어. 추가 시 messages/<code>.json 도 추가
 * - landing: 랜딩 슬롯에 끼울 컴포넌트 키 (src/components/landing/registry.ts)
 * - nav: 상단 메뉴 (labelKey = messages 의 nav.*)
 * - channels: 아카이브 채널(주제 유형 묶음). 필터·랜딩 목록이 여기서 만들어짐
 * - thresholds: 화면 집계 최소 10명, 외부 제공 최소 30명 (docs/taxonomy.md §2)
 */
export const siteConfig = {
  name: "OPINION ARCHIVE",
  archivePrefix: "FC",
  locales: ["ko", "en"] as const,
  defaultLocale: "ko" as const,
  landing: "static" as const,
  nav: [
    { href: "/archive", labelKey: "archive" },
    { href: "/write", labelKey: "write" },
    { href: "/admin", labelKey: "admin", adminOnly: true },
  ],
  channels: [
    { key: "brand", topicType: "brand" },
    { key: "content", topicType: "content" },
    { key: "theme", topicType: "theme" },
  ],
  thresholds: { minDisplayAuthors: 10, minExportAuthors: 30 },
  rateLimit: { opinionsPerWindow: 5, windowMs: 60_000 },
  policyVersion: "v1-2026-10-22",
  commentMaxLength: 300,
} as const;

export type SiteConfig = typeof siteConfig;
