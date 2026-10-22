# T03 · 의견 저장 + 자동 태그 제안 (60분)
**Goal** content.md §2 템플릿 11필드(01~11 번호 라벨)로 의견 저장, 규칙 기반 분류가 태그를 **제안(suggested)**.
**Files** `src/features/opinions/{schema,actions}.ts`, `src/components/forms/OpinionForm.tsx`, `src/app/[locale]/write/page.tsx`, `src/features/classify/*`
**Done** 로그인 회원이 의견 1건 저장 → `opinions` 1행(author_pid=본인, source=web_member, taxonomy_version) + 작성자 선택 태그(aspect 점수 포함)와 자동 제안 태그가 모두 suggested · 300자·1~3개 제한 검증 · 1분 5건 rate limit · 데모 모드는 저장 없이 제안만 표시.

## Status
- **완료 (Done)**: 실제 Supabase 환경에서 11필드 폼 검증 연동 · 제출 전 세션 상세 한 칸 모양의 실시간 **미리보기** 컴포넌트 구현 완료 · 02번 주제 직접 입력(`custom` 선택 시 `status='pending'`, `created_by=author_pid`로 등록) 기능 연동 · 자동 태그 제안 시 `confidence < 0.7` 대상 [검토 대기] 배지 표시 구현 · `npm run typecheck && npm run build` 통과.
