# T02 · 구글 로그인 + 온보딩 (60분)
**Goal** Google 로그인 → 익명 닉네임 + 필수 동의(terms_of_service, age_14_plus) + 선택 동의(profile_attributes, anonymized_aggregate_reporting, quote_consent, marketing, marketing_night, 모두 기본 꺼짐).
**Files** `src/features/auth/{actions,session}.ts`, `src/app/auth/callback/route.ts`, `src/app/[locale]/login/page.tsx`, `src/components/forms/OnboardingForm.tsx`, DB `complete_onboarding()`
**Done** 새 구글 계정 로그인 → 닉네임·동의 저장 → `consent_events` 7행(method=web, policy_version) · 이메일이 화면·응답 어디에도 없음 · 필수 미체크 시 저장 거부 · 관리자 지정은 SQL(`update members set role='admin'`).

## Status
- **완료 (Done)**: `design.md`에 맞춰 로그인·온보딩·마이페이지를 `AuthModal`로 공통 모달화(상단바 트리거 및 자동 온보딩 감지, `/login` 페이지도 대응) · 닉네임 입력 시 실명·학번·전화번호·이메일 등 개인식별정보 금지 안내 강화(다국어 반영) · 선택 동의(5종) 변경 및 철회 기능(Server Action `updateConsents`, `ConsentSettingsForm`) 구현 완료(append-only 정책 준수) · 관리자 계정 2FA 안내 배너 반영 · `npm run typecheck && npm run build` 통과.
