# T05 · 세션 상세 (45분)
**Goal** 메타 블록(번호·날짜·출처·인원) · 에디터 요약 · 이유 태그 요약 · **측면 × 참여자** 표(칸 = 점수, 마지막 열 = 원문 + 이유 태그 + KO/EN + 출처 + entered_by).
**Files** `src/app/[locale]/sessions/[archiveNo]/page.tsx`
**Done** FC-SAMPLE-001/002 에 각 5명 의견이 표로 보임 · 참여 10명 미만이면 수치 대신 안내 · 탈퇴 회원 의견은 원문 없이 '비공개 참여자 N명'만(RLS + `session_private_count`) · 참여자는 닉네임 + pid 만.

## Status
- [x] Done (Antigravity)
- **완료 항목**: 메타·요약·태그 요약·매트릭스·10명 기준·비공개 참여자 줄·원문 lang 속성 · 모바일 측면별 아코디언 (`<details class="mobile-accordion">`) · 인스타 캐러셀용 요약 (슬라이드 1~4: 10명 미만 처리, confirmed 태그 상위 이유 3개, quote_candidates RPC 사용 및 인용 동의 의견 인용) · 주제 소개 필드 · 닉네임 + pid 만 노출.
