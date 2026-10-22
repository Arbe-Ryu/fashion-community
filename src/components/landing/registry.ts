import StaticHero from "./StaticHero";

/**
 * 랜딩 Hero 슬롯 레지스트리. config/site.ts 의 landing 키로 선택.
 * 교체: 새 컴포넌트(예: InteractiveHero.tsx)를 만들고 여기 등록 → site.ts 의 landing 값만 변경.
 * Hero 는 데이터·기능을 직접 다루지 않는다(아래 최근 세션·채널 목록은 페이지가 그림).
 */
export const landingRegistry = { static: StaticHero } as const;
export type LandingKey = keyof typeof landingRegistry;
