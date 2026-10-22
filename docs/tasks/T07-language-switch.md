# T07 · 한/영 전환 (30분)
**Goal** 상단 KO/EN 토글로 같은 경로에서 언어만 전환. UI 문구·태그 라벨은 messages, 원문은 번역 안 함.
**Files** `src/components/layout/LocaleSwitch.tsx`, `messages/{ko,en}.json`, `src/i18n/*`, `src/config/site.ts`
**Done** `/ko/...` ↔ `/en/...` 전환 · `<html lang>` 정확 · ko/en 메시지 키 동일(누락 0) · 의견 원문 옆 `KO/EN` 표시 · 새 언어 추가 절차 README 에 있음.

## Status
- **여기까지 됨**: next-intl 라우팅·토글·ko/en 메시지(키 일치 확인)·lang 속성·브랜드명 translate="no".
- **여기부터 Antigravity**: 메시지 키 누락 검사 스크립트(CI) · 언어 선택을 members.locale 에 저장 · 클라이언트로 보내는 메시지를 필요한 네임스페이스로 줄이기 · (나중) 원문 번역본 별도 필드.
