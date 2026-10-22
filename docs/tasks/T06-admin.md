# T06 · 관리자 (60분)
**Goal** 세션 생성 · **운영자 대리 입력**(구글 계정 없는 오프라인 참가자의 종이/PDF 템플릿: 닉네임 + 템플릿 동의 체크 `method=paper_template` + 의견, `entered_by`=운영자) · 의견 일괄 입력(CSV/시트) · 태그 제안 검수(확정/반려, 상태 표시) · 태그 목록 편집(추가·deprecate).
**Files** `src/app/[locale]/admin/page.tsx`, `src/components/admin/AdminForms.tsx`, `src/features/admin/actions.ts`, DB `admin_offline_member()`, `admin_record_paper_consents()`, `quote_candidates()`
**Done** 운영자가 세션 1개 + 의견 10건(대리 입력/CSV)을 넣으면 아카이브·상세에 태그별로 보임 · 필수 2개 체크 없는 템플릿은 저장 거부 · 동의는 항목별 7행(signed_on, entered_by) · 회원 계정 닉네임으로는 대리 입력 불가 · 확정 시 decided_by/at 기록 · 비관리자는 화면·액션·RLS 모두 차단.

## Status
- **완료 (Done)**: 실제 Supabase 환경에서 관리자 세션 생성·대리 입력·CSV 일괄 업로드·태그 확정/반려 E2E 연동 · 회원이 직접 입력한 주제(`status='pending'`) 승인 및 반려(`decideTopic`) 화면 구현 완료 · 태그 제안 검수 대기열에서 `confidence < 0.7` 대상 우선 정렬 및 집중 검수 배지 표시 구현 · `npm run typecheck && npm run build` 통과.
