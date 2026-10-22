# T01 · 프로젝트 골격 (30분)
**Goal** 저장소를 내려받아 데모 모드로 실행하고, Supabase 프로젝트·GitHub 연결까지 준비.
**Files** `package.json`, `next.config.ts`, `tsconfig.json`, `.env.example`, `src/config/site.ts`, `src/lib/supabase/*`, `src/middleware.ts`
**Done** `npm i && npm run build` 통과 · 키 없이 `npm run dev` → `/ko`, `/en` 200 · Supabase 프로젝트 생성 후 `supabase/migrations/0001_init.sql` → `supabase/seed.sql` 적용 · `.env.local` 에 키 넣고 아카이브에 예시 세션 2개가 Supabase 에서 보임.

## Status
- **여기까지 됨**: 골격·설정·데모 모드·Supabase 클라이언트(@supabase/ssr)·미들웨어(언어 + 세션 갱신)·보안 헤더. `npm run typecheck`·`npm run build` 통과(키 없이). 마이그레이션·시드·RLS 테스트 로컬 PG17 통과.
- **여기부터 Antigravity**: GitHub 저장소 생성·push, Supabase 프로젝트 생성·SQL 적용(README 3단계), `.env.local` 작성, Vercel 연결. ESLint 설정(선택).
