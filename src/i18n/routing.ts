import { defineRouting } from "next-intl/routing";
import { siteConfig } from "@/config/site";

// 언어 추가: messages/<code>.json 을 만들고 config/site.ts 의 locales 에 코드 추가
export const routing = defineRouting({
  locales: siteConfig.locales,
  defaultLocale: siteConfig.defaultLocale,
});
export type Locale = (typeof routing.locales)[number];
