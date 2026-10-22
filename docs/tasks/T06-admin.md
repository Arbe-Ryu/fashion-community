# T06 · 관리자 (60분)
**Goal** 세션 생성 · **운영자 대리 입력**(구글 계정 없는 오프라인 참가자의 종이/PDF 템플릿: 닉네임 + 템플릿 동의 체크 `method=paper_template` + 의견, `entered_by`=운영자) · 의견 일괄 입력(CSV/시트) · 태그 제안 검수(확정/반려, 상태 표시) · 태그 목록 편집(추가·deprecate).
**Files** `src/app/[locale]/admin/page.tsx`, `src/components/admin/AdminForms.tsx`, `src/features/admin/actions.ts`, DB `admin_offline_member()`, `admin_record_paper_consents()`, `quote_candidates()`
**Done** 운영자가 세션 1개 + 의견 10건(대리 입력/CSV)을 넣으면 아카이브·상세에 태그별로 보임 · 필수 2개 체크 없는 템플릿은 저장 거부 · 동의는 항목별 7행(signed_on, entered_by) · 회원 계정 닉네임으로는 대리 입력 불가 · 확정 시 decided_by/at 기록 · 비관리자는 화면·액션·RLS 모두 차단.

## Status
- **여기까지 됨**: 4개 섹션 UI + 서버 액션 + zod, CSV 파서(헤더 `nickname,overall,stance,aspects,reasons,purchase_intent,quote_consent,comment,consents,signed_on`), DB 함수·정책·RLS 테스트(대리 입력·종이 동의·entered_by 포함) 통과.
- **여기부터 Antigravity**: 실제 Supabase 에서 E2E 확인 · 구글 시트 직접 가져오기(선택) · 검수 대기열 필터(confidence<0.7 우선) · 태그 **라벨** 편집(현재 messages 파일) · 주제(pending) 승인 화면 · 원본 템플릿 보관 기간(법무 확인 후).
