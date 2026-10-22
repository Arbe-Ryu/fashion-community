# 패션 의견 아카이브 (Fashion Opinion Archive) — 프로토타입

모임(오프라인·화상)에서 브랜드·콘텐츠·테마 하나를 두고 나눈 의견을 모아, 관점별로 정리해 보관하는 웹 저장소입니다.
Next.js + Supabase + Vercel. **Supabase 키 없이도 데모 모드(예시 데이터, 읽기 전용)로 바로 실행됩니다.**

## 1. 바로 실행 (데모 모드)
```bash
npm i
npm run dev          # http://localhost:3000/ko , /en
```
상단에 "데모 모드" 띠가 보이면 정상입니다. 예시 세션 2개·의견 10건(`supabase/seed/sample_data.json`, [예시] 표시)이 나옵니다.

## 2. Antigravity 첫 명령 (복사해서 사용)
> `AGENTS.md`와 `docs/`를 모두 읽고, `docs/tasks/T01-project-scaffold.md`부터 시작해. 각 카드의 "여기부터 Antigravity"만 하고, Done 기준을 만족하면 카드 Status를 갱신한 뒤 다음 카드로 넘어가. 매 카드 끝에 `npm run typecheck && npm run build`를 통과시켜.

이후 순서: T01 → T02 → T03 → T06 → T04 → T05 → T07.

## 3. Supabase 연결
1. https://supabase.com 에서 새 프로젝트 생성 (리전: Northeast Asia (Seoul) 권장).
2. **SQL Editor** 에서 순서대로 실행: `supabase/migrations/0001_init.sql` → `supabase/seed.sql` (예시 데이터, 선택).
   Supabase CLI 를 쓰면: `supabase link --project-ref <ref>` → `supabase db push` (seed 는 `supabase db reset` 시 자동).
   ⚠️ `supabase/tests/00_local_auth_stub.sql` 은 로컬 검증 전용입니다. Supabase 에서 실행하지 마세요.
3. **Authentication → Providers → Google** 활성화 (아래 4번의 Client ID/Secret 입력).
4. **Authentication → URL Configuration**: Site URL = 배포 주소, Redirect URLs 에 `http://localhost:3000/auth/callback`, `https://<배포도메인>/auth/callback` 추가.
5. `.env.example` 를 `.env.local` 로 복사하고 **Project Settings → API** 의 URL·anon key 입력 → `npm run dev`.
6. 첫 로그인 후 관리자 지정(SQL Editor): `update public.members set role = 'admin' where nickname = '<내 닉네임>';`

## 4. Google 로그인 키 만들기
1. https://console.cloud.google.com → 프로젝트 선택/생성 → **APIs & Services → OAuth consent screen**: External, 앱 이름·지원 이메일, scope 는 `openid`, `email` 만.
2. **Credentials → Create credentials → OAuth client ID** → Web application.
   - Authorized redirect URI: `https://<supabase-project-ref>.supabase.co/auth/v1/callback` (Supabase Google provider 화면에 표시된 값)
3. 생성된 Client ID / Secret 을 Supabase Google provider 에 입력. (앱 env 에는 넣지 않습니다.)

## 5. Vercel 배포
1. GitHub 저장소를 Vercel 에 Import (Framework: Next.js, 기본 설정).
2. Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`(=배포 주소), `CLASSIFIER_PROVIDER=rules`. (`SUPABASE_SERVICE_ROLE_KEY` 는 현재 앱이 쓰지 않음, 넣더라도 Server 전용)
3. 배포 주소를 Supabase Redirect URLs 에 추가(3-4).

## 6. 어디를 바꾸면 되나 (기능 코드 안 건드림)
| 바꿀 것 | 파일 |
|---|---|
| 디자인 | `theme/theme.css` (디자이너 소유, CSS 변수만) |
| 랜딩 | `src/components/landing/` 에 새 Hero → `registry.ts` 등록 → `src/config/site.ts` 의 `landing` |
| 메뉴·채널·기준값 | `src/config/site.ts` |
| 언어 추가 | `messages/<code>.json` 복사·번역 → `site.ts` 의 `locales` 에 코드 추가 |
| 태그 | 관리자 화면(추가·사용 중지) + 라벨은 `messages/*.json` 의 `tags.<axis>.<key>` |
| 예시 데이터 | `supabase/seed/sample_data.json` 수정 → `npm run seed:gen` 으로 `seed.sql` 재생성 |

### 새 언어(로케일) 추가 절차
1. `messages/en.json` (또는 `ko.json`)을 복제하여 `messages/<신규코드>.json` (예: `ja.json`)을 생성하고 키에 맞추어 번역합니다.
2. `src/config/site.ts`의 `locales` 배열에 새 언어 코드를 추가합니다 (`locales: ["ko", "en", "ja"] as const`).
3. `npm run check:i18n` 스크립트를 실행하여 누락된 키가 없는지 검증합니다.
4. `npm run typecheck && npm run build`를 실행하여 컴파일 및 정적 라우트 생성을 확인합니다.

## 7. 보안 요약
- 모든 쓰기는 서버 액션 + zod 검증, DB 는 모든 테이블 RLS. 이메일·구글 ID 는 `private` 스키마(API 비노출), 화면엔 닉네임 + 가명 ID 만.
- 탈퇴 시 신원 삭제, 의견은 집계에만 남고 공개 화면·인용에서 제외. 인용은 `quote_consent` 인 의견만.
- 키는 `.env.local`/Vercel 에만. 커밋 금지(`.gitignore` 처리됨).

## 8. 검증
```bash
npm run typecheck && npm run build   # 키 없이 통과
npm run test:rls                     # 로컬 PostgreSQL 필요: 마이그레이션 + RLS 49개 검사 + seed
```
자세한 구조: `docs/architecture.md` · 작업 규칙: `AGENTS.md` · 작업 카드: `docs/tasks/`.
