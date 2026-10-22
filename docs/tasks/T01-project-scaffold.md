# T01 · 프로젝트 골격 (30분)
**Goal** 저장소를 내려받아 데모 모드로 실행하고, Supabase 프로젝트·GitHub 연결까지 준비.
**Files** `package.json`, `next.config.ts`, `tsconfig.json`, `.env.example`, `src/config/site.ts`, `src/lib/supabase/*`, `src/middleware.ts`
**Done** `npm i && npm run build` 통과 · 키 없이 `npm run dev` → `/ko`, `/en` 200 · Supabase 프로젝트 생성 후 `supabase/migrations/0001_init.sql` → `supabase/seed.sql` 적용 · `.env.local` 에 키 넣고 아카이브에 예시 세션 2개가 Supabase 에서 보임.

## Status
- **완료 (Done)**: `npm i && npm run build` 통과 · 키 없이 `npm run dev` 200 통과 · Supabase 프로젝트(`fashion-community`, `kwvdpgxkksrkyhpggkvd`) 생성 및 `0001_init.sql` + `seed.sql` 적용 완료 · `.env.local` 작성 완료 및 Supabase 데이터로 아카이브 세션 2개 렌더링 확인 · 로컬 git commit 생성 완료 (GitHub push는 사용자 요청에 따라 태스크 완료 후 일괄 진행).
