# T04 · 아카이브 목록 + 필터 (45분)
**Goal** 세션 표(번호·제목·브랜드/주제·인원·날짜·태그) + 왼쪽 필터(주제 유형·브랜드/주제·측면·이유·시즌·출처·검색). 별도 브랜드/주제 페이지 대신 이 필터로 대체.
**Files** `src/app/[locale]/archive/page.tsx`, `src/components/archive/{ArchiveTable,TagChip}.tsx`, `src/features/archive/{filter,supabase-repo}.ts`
**Done** 예시 세션 2개가 보이고 `?aspect=sustainability`, `?topicType=theme` 등 필터 동작 · 모바일(≤768px)에서 행이 카드 · 태그는 라벨 번역, suggested 는 점선.

## Status
- **여기까지 됨**: 표·필터(GET 쿼리)·데모/Supabase 공통 필터·반응형 카드. 데모에서 필터 검증 완료.
- **여기부터 Antigravity**: 열 **정렬** · 데이터가 많아지면 필터를 Supabase 쿼리로 이전(현재 최근 200세션 메모리 필터) · 페이지네이션 · 표 태그 열을 confirmed 기준으로 표시할지 결정.
