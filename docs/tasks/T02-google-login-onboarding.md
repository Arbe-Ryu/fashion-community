# T02 · 구글 로그인 + 온보딩 (60분)
**Goal** Google 로그인 → 익명 닉네임 + 필수 동의(terms_of_service, age_14_plus) + 선택 동의(profile_attributes, anonymized_aggregate_reporting, quote_consent, marketing, marketing_night, 모두 기본 꺼짐).
**Files** `src/features/auth/{actions,session}.ts`, `src/app/auth/callback/route.ts`, `src/app/[locale]/login/page.tsx`, `src/components/forms/OnboardingForm.tsx`, DB `complete_onboarding()`
**Done** 새 구글 계정 로그인 → 닉네임·동의 저장 → `consent_events` 7행(method=web, policy_version) · 이메일이 화면·응답 어디에도 없음 · 필수 미체크 시 저장 거부 · 관리자 지정은 SQL(`update members set role='admin'`).

## Status
- **여기까지 됨**: OAuth 시작/콜백(오픈 리다이렉트 방지), 온보딩 폼·서버 액션·zod, DB 트리거(members + private.identities), `complete_onboarding` RPC, 로그아웃.
- **여기부터 Antigravity**: Supabase 대시보드 Google provider 설정 후 실제 로그인 검증 · design.md 대로 **모달**로 전환(현재 /login 화면) · 닉네임 식별정보 금지 안내 강화 · 동의 철회 화면(마이페이지) · 관리자 계정 2FA 확인.
