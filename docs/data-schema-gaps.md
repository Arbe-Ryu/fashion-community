# data-schema-gaps.md — `web/prisma/schema.prisma` vs 데이터사업 v1 (2026-10-22, 데이터 담당 → 풀스택)
> 기준: `../데이터사업.md` v1 §2·§3, `taxonomy.md` v3. 코드는 수정하지 않았음. 참고: `src/features/*/constants.ts`(스키마 주석의 zod 검증 위치)가 아직 없어 허용 값 검증 위치가 미구현 상태.

## 1. 필드 대조
| v1 필드 | 현재 prisma | 상태 | 최소 변경 |
|---|---|---|---|
| `opinion_id` | `Opinion.id` | ✅ | — |
| `topic_id` | `Opinion.subjectId` / `Subject.type` brand·topic·content | △ | 값 `topic`→`theme`로 통일(또는 매핑 상수). 라벨만 다르게 |
| `session_id` | `Opinion.meetupId` | ✅ | — |
| `source` | 없음 | ❌ | `Opinion.source String` (offline·video·web_member·admin_input) + `enteredById String?`(템플릿을 옮겨 적은 운영자 ID) |
| `author_pid` | `Opinion.authorId` → `User`(email·googleSub 같은 행) | ❌ **PII 미분리** | 아래 §2-1 |
| `body` / `lang` | ✅ | ✅ | — |
| `tags` (고정 목록) | `Tag.kind` brand·item·season·sentiment·theme·free | ❌ | `kind`를 taxonomy 축(category·aspect·reason·season·purchase_intent)으로 교체, `free` 제거(집계 제외), `Tag.active`/`deprecatedIn` 추가, 브랜드는 태그 말고 Subject로 |
| aspect 점수 1~5 | 없음 | ❌ | `OpinionTag.score Int?` (aspect일 때만) |
| `tag_status` | `OpinionTag.source` auto·manual만 | ❌ | `status`(suggested·confirmed·rejected), `confidence Float?`, `confirmedById`, `confirmedAt` 추가. 집계 쿼리는 `status='confirmed'`만 |
| 분류 버전 | `Opinion.classifier` | △ | `Opinion.taxonomyVersion String` 추가 |
| `quote_ok` | `Opinion.quoteConsent` | △ | `quoteConsentAt DateTime?` 추가(동의 시각) |
| `created_at` | ✅ | ✅ | — |
| 양식 필드 `overall`·`purchase_intent`·`changed`·`reason_other` | 없음 | ❌ | `overall Int`, `purchaseIntent String?`, `changed Boolean @default(false)`, `reasonOther String?`(30자) |
| `stance` / `sentiment` / `season` | ✅(season은 컬럼) | △ | 유지 가능. season은 태그 축과 중복 → 한쪽으로(권장: 태그) |
| 응답자 속성 age_band·occupation·전공 확인·country | 없음 | ❌ | 가명 프로필 테이블에(§2-1), `profile_attributes` 동의 시만 저장 |
| 샘플 데이터 | `isSample` | ✅ | 집계·export에서 `isSample=false` 강제 |

## 2. 구조 갭 (우선순위 순)
1. **신원·가명 분리 없음** — 의견이 `User`(email·googleSub·name·image)에 직접 연결. → `Member { pid @id, userId String? @unique (User 관계 onDelete: SetNull), nickname, withdrawnAt DateTime?, ageBand?, occupation?, majorCheck?, country? }` 신설, `Opinion.authorPid → Member.pid`. `User`/`Account`는 로그인 전용, 분석·API는 Member+Opinion만 조회. `User.nickname`은 Member로 이동. 구글 `name`·`image`는 저장하지 않게 Auth.js profile 콜백에서 제거 권장.
2. **동의 이력 없음** — `User`에 terms·age14·marketing 컬럼만, `profile_attributes`·`anonymized_aggregate_reporting`·`quote_consent`·`marketing_night` 없음, 철회·정책버전 이력 없음. → `ConsentEvent { id, memberPid, key, granted Boolean, policyVersion, method(web|paper_template), enteredById String?, signedOn DateTime?(템플릿 기재일), locale, createdAt }` append-only + 현재 상태는 최신 이벤트로 계산(또는 `ConsentState` 캐시). 기존 User 동의 컬럼은 이벤트로 이관 후 제거.
3. **계정 없는 오프라인 참가자 (대표 결정: PDF/지정 템플릿 → 운영자 입력)** — `authorId` 필수라 표현 불가. → User 없는 Member 허용(운영자가 pid 발급), 의견 `source`=offline/admin_input + `enteredById`, 템플릿의 동의 체크는 `ConsentEvent.method=paper_template`로 항목별 기록. 템플릿에 필수·선택 체크가 없으면 입력 불가로 막기.
4. **탈퇴 처리 (대표 결정)** — 지금은 `Opinion.author onDelete: Cascade`라 의견도 삭제됨. → `User`(+Account·Session) 즉시 삭제, `Member.userId` SetNull, `nickname`을 비우거나 `withdrawn_xxxx`로 교체, `withdrawnAt` 기록. 탈퇴 회원 의견은 인용·공개 쿼리에서 제외(`withdrawnAt IS NULL`), 집계에는 포함. **[법무 확인: 재식별 불가 수준 가명처리 요건]**
4-1. **인용 조건** — 인용·캐러셀 쿼리는 `quoteConsent=true AND Member.withdrawnAt IS NULL`일 때만, 닉네임 표기. 닉네임 입력란에 식별 정보 금지 안내 + 운영자 수정 권한.
5. **토큰 저장** — `Account`가 refresh/access/id_token 저장(Auth.js 기본). 본인 확인만 하므로 scope `openid email`, 토큰 미보관 또는 로그인 후 null 처리 권장.
6. **관리자 2단계 인증** — `role`만 있음. 스키마 외 과제: 관리자 구글 계정 2FA 필수 확인 또는 앱 내 TOTP.
7. **표본 기준** — `siteConfig.thresholds` 10/30 ✅. 외부 export는 추가로 `age_band` 미성년·null 제외, `anonymized_aggregate_reporting`=true만.
