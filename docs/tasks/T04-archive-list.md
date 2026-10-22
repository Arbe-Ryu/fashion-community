# T04 · 아카이브 목록 + 필터 (45분)
**Goal** 세션 표(번호·제목·브랜드/주제·인원·날짜·태그) + 왼쪽 필터(주제 유형·브랜드/주제·측면·이유·시즌·출처·검색). 별도 브랜드/주제 페이지 대신 이 필터로 대체.
**Files** `src/app/[locale]/archive/page.tsx`, `src/components/archive/{ArchiveTable,TagChip}.tsx`, `src/features/archive/{filter,supabase-repo}.ts`
**Done** 예시 세션 2개가 보이고 `?aspect=sustainability`, `?topicType=theme` 등 필터 동작 · 모바일(≤768px)에서 행이 카드 · 태그는 라벨 번역, suggested 는 점선.

## Status
- **완료 (Done)**: 표 헤더 열(번호, 날짜, 인원, 제목) 클릭 정렬(오름차순/내림차순, 지시자 표시) 연동 · 페이지네이션(이전/다음, 페이지 번호 네비게이션) 구현 완료 · 표 태그 열에 `confirmed` 태그 우선 및 `suggested` 점선 구분 표시(`displayTags`) 반영 · `npm run typecheck && npm run build` 통과.
