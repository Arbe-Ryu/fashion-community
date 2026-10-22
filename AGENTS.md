# AGENTS.md — Antigravity 작업 규칙 (Working rules)

> 이 저장소는 프로토타입이 이미 돌아가는 상태입니다. **새로 만들지 말고 이어서** 작업하세요.

## 0. 작업 방식 (Workflow)
1. 작업 전에 `docs/`를 읽습니다: `architecture.md` → `prd.md`(화면 5개 = 기준) → `taxonomy.md`(태그·동의 = 기준) → `design.md` → `content.md` → `data-business.md`.
2. `docs/tasks/T0X-*.md` 카드를 **한 번에 하나씩** 처리합니다. 카드의 `Status → 여기부터 Antigravity`만 하고, `Done` 기준을 모두 만족하면 카드의 Status를 갱신합니다.
3. 끝낼 때마다 `npm run typecheck && npm run build` 통과, DB를 바꿨다면 `npm run test:rls` 통과.
4. 문서와 코드가 다르면 **문서가 기준**입니다. 애매하면 추측하지 말고 카드에 질문을 남깁니다.

## 1. Stack (고정)
- Next.js 15 App Router + TypeScript (strict) · Supabase (Auth: **Google** provider, Postgres + **RLS**) · Vercel 배포.
- i18n: `next-intl`, 로케일 `ko`, `en` (`messages/<locale>.json`). 다른 언어는 파일 + `src/config/site.ts` locales 추가.
- Supabase 키가 없으면 **Demo mode**(예시 데이터 `supabase/seed/sample_data.json`, 읽기 전용)로 동작해야 합니다. 이 동작을 깨지 마세요.

## 2. 데이터 규칙 (Data)
- 선택지·태그는 **English key** 로만 저장(`src/features/taxonomy/keys.ts` = `docs/taxonomy.md` 사본). 화면 **label 만 번역**.
- 사용자 원문(opinion body, summary)은 **original language** 그대로 저장 + `lang` 코드. 자동 번역해서 저장하지 않습니다.
- 태그 키는 삭제·변경 금지 → `deprecated_in` 처리, 의견마다 `taxonomy_version` 저장.
- **Auto-classification = suggestion only**: 규칙 기반(`src/features/classify/rules.ts`)이 `suggested` 로 넣고, 운영자가 `confirmed | rejected`. 집계·리포트·캐러셀 수치는 **confirmed 만**. LLM 은 `src/features/classify/llm.ts` 어댑터로 나중에 붙입니다(출력은 고정 키 목록만).
- 화면 집계 최소 10명, 외부 제공 최소 30명, 샘플(`is_sample`)·미동의자·미성년/연령 미상 제외.

## 3. 보안 규칙 (Security)
- **모든 쓰기는 server-side** (Server Actions / Route Handlers). 클라이언트에서 Supabase 쓰기 금지.
- **RLS on every table.** 새 테이블은 같은 마이그레이션에서 RLS + policy + `supabase/tests/rls_test.sql` 테스트를 함께 추가.
- 입력은 **zod** 로 검증 (`src/features/*/schema.ts` 또는 action 내부).
- **Email / Google ID 노출 금지**: 신원은 `private.identities`(API 비노출). 화면·API·분석에는 `nickname` + `pid`(pseudonymous ID)만. 탈퇴 회원 의견은 공개 조회에서 RLS 로 제외(집계만 포함).
- 인용은 `quote_consent = true` 인 의견만, 본인이 정한 닉네임으로.
- Secrets 는 env 로만(`.env.local`, Vercel env). `SUPABASE_SERVICE_ROLE_KEY` 는 서버 전용, `NEXT_PUBLIC_` 금지. 키를 커밋하지 마세요.
- `dangerouslySetInnerHTML` 금지. `select('*')` 대신 컬럼 명시(일부 컬럼은 권한상 조회 불가).

## 4. 디자인 규칙 (Design)
- 스타일은 **`theme/theme.css` 의 CSS variables 만** 사용 (`var(--ink)`, `var(--space-4)` …). 색·서체·크기·간격 하드코딩 금지. `theme/` 는 디자이너 소유 — 수정하지 마세요.
- 레이아웃 CSS 는 `src/styles/app.css` (변수만 참조). 컴포넌트는 의미 이름(`ArchiveTable`, `TagChip`, `MetaLine`…).
- **Landing = isolated slot**: `src/components/landing/` 의 Hero 하나만 교체(`registry.ts` + `site.ts` 의 `landing`). 지금은 효과 없음(`--motion: 0ms`). 인터랙티브 효과는 대표 결정 후.
- 1px 선, radius 0, 그림자·그라데이션·애니메이션 없음. 메타데이터(번호·날짜·태그 키)는 `--font-mono`.

## 5. 구조 규칙 (Structure)
- 페이지·메뉴·채널은 **`src/config/site.ts`** 에서 추가·삭제 (하드코딩 금지).
- 기능 로직은 `src/features/*` (archive, opinions, admin, auth, classify, taxonomy, demo), UI 는 `src/components/*`, 라우트는 `src/app/[locale]/*`. 페이지는 `getRepo()`(데이터 인터페이스)만 사용.
- DB 변경은 새 파일 `supabase/migrations/000N_*.sql` 로 (기존 마이그레이션 수정 금지, 배포 후).
