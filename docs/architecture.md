# architecture.md — 패션 의견 아카이브 (1장, 2026-10-22)

**스택** Next.js 15 App Router + TypeScript · Supabase(Auth=Google, Postgres+RLS) · Vercel · next-intl(ko/en). Supabase 키가 없으면 데모 모드(예시 데이터, 읽기 전용).

## 폴더 지도
| 바꾸고 싶은 것 | 위치 (기능 코드 안 건드림) |
|---|---|
| 디자인(색·서체·간격·선) | `theme/theme.css` (CSS 변수만) · 레이아웃은 `src/styles/app.css` |
| 랜딩 | `src/components/landing/` Hero 슬롯 + `registry.ts`, 선택은 `site.ts` 의 `landing` |
| 메뉴·채널·기준값 | `src/config/site.ts` (nav, channels, thresholds, rateLimit) |
| 언어·문구·태그 라벨 | `messages/<locale>.json` + `site.ts` locales |
| 태그 목록 | DB `public.tags`(관리자 화면) · 기본값 `src/features/taxonomy/keys.ts` |
| 기능 | `src/features/{archive,opinions,admin,auth,classify,taxonomy,demo}` |
| 화면(5개) | `src/app/[locale]/{page, archive, sessions/[archiveNo], write, admin, login}` |
| DB | `supabase/migrations/0001_init.sql`, `supabase/seed.sql`, `supabase/tests/` |

## 데이터 흐름
- 페이지 → `getRepo()` (`supabaseRepo` | `demoRepo`) → 같은 타입(`src/features/archive/types.ts`).
- 쓰기 → Server Action(zod 검증 → 로그인/역할 확인 → 사용자 JWT 로 Supabase) → **RLS·트리거가 최종 방어**.

## 로그인 · 익명 · 보안
- Google OAuth(scope `openid email`) → `auth.users` 생성 시 트리거로 `public.members`(pid, 닉네임) + `private.identities`(이메일·google sub, API 비노출) 생성.
- 첫 로그인: 닉네임 + 필수 동의(terms_of_service, age_14_plus) + 선택 동의 5개(기본 꺼짐) → `consent_events`(append-only, method web|paper_template, policy_version).
- 의견은 `author_pid` 만 참조. 공개 화면에는 닉네임 + pid 만.
- RLS 요약: 익명은 공개 세션의 published 의견·승인 주제·태그만 읽기 / 회원은 본인 의견만 작성·수정(필수 동의 필요), 태그는 suggested 만 / 관리자만 주제·세션·태그 관리·확정·대리 입력 / 동의 이력은 본인·관리자만, 수정·삭제 불가.
- 탈퇴: 신원 삭제, members.user_id=null·닉네임 withdrawn_xxxx. 의견은 집계에만 남고 공개 조회·인용에서 RLS 로 제외(세션 상세는 '비공개 참여자 N명').
- 계정 없는 오프라인 참가자: 운영자가 종이/PDF 템플릿을 대리 입력(가명 발급 + paper_template 동의 + `entered_by`).

## 자동 분류
의견 저장 → `getClassifier()`(기본 `rules@1`, ko+en 키워드) → 고정 키 안에서 **suggested** + confidence 저장 → 관리자 검수표에서 confirmed/rejected → 집계는 confirmed 만. `CLASSIFIER_PROVIDER=llm` 은 어댑터 스텁(현재 rules 로 대체).

## i18n
UI 문구·태그 라벨만 번역(키 저장). 의견 원문은 원어 저장 + `lang`, 화면에 `KO/EN` 표시, `<html lang>`·요소별 `lang` 지정. 크롬 자동 번역은 보조 수단(데이터 값은 번역되지 않게 키 유지, 브랜드명 `translate="no"`).

## 스텁 / 미구현
사진 업로드(얼굴 정책 미정) · LLM 분류 · 로그인 모달화(현재 /login 화면) · 세션 상세 모바일 아코디언 · 아카이브 정렬 · 관리자 2FA 확인 · 대량 데이터용 서버 측 필터(현재 200건 메모리 필터) · rate limit 은 메모리(운영은 Upstash 등) · 태그 라벨 DB 편집(현재 messages 파일).
