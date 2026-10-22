# T03 · 의견 저장 + 자동 태그 제안 (60분)
**Goal** content.md §2 템플릿 11필드(01~11 번호 라벨)로 의견 저장, 규칙 기반 분류가 태그를 **제안(suggested)**.
**Files** `src/features/opinions/{schema,actions}.ts`, `src/components/forms/OpinionForm.tsx`, `src/app/[locale]/write/page.tsx`, `src/features/classify/*`
**Done** 로그인 회원이 의견 1건 저장 → `opinions` 1행(author_pid=본인, source=web_member, taxonomy_version) + 작성자 선택 태그(aspect 점수 포함)와 자동 제안 태그가 모두 suggested · 300자·1~3개 제한 검증 · 1분 5건 rate limit · 데모 모드는 저장 없이 제안만 표시.

## Status
- **여기까지 됨**: 11필드 폼·zod·서버 액션·태그 저장·rules 분류기(ko+en 키워드)·LLM 어댑터 스텁·메모리 rate limit.
- **여기부터 Antigravity**: 실제 Supabase 에서 저장 검증 · 제출 전 **미리보기**(세션 상세 한 칸 모양) · 10번 사진 업로드(얼굴 정책 결정 후, Supabase Storage + RLS) · 주제 직접 입력(pending topic 제안) · confidence<0.7 검토 대기 표시.
