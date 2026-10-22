# taxonomy.md — 태그 체계 · 판매 단위 · 동의 (v3, 2026-10-22, 데이터 담당 소유)
> 단일 기준 문서. 레코드 필드는 `../데이터사업.md` v1 §2를 따름. **[가정]** = 미검증, 법률 자문 아님. 이전판: `taxonomy_prev.md`. 스키마 차이: `data-schema-gaps.md`.

## 1. 고정 태그 체계 (`taxonomy_version: 1.0.0`)
DB에는 **영어 키만** 저장하고, 화면 라벨(ko/en/추가 언어)은 `messages/*.json` 또는 `taxonomy.json`에서 번역. 자동 분류는 아래 목록 안에서만 **제안**함.

| 축 (개수) | 키 → ko / en |
|---|---|
| `topic_type` (1) | brand 브랜드/Brand · content 콘텐츠(컬렉션·캠페인·영상)/Content · theme 테마(트렌드·아이템 주제)/Theme |
| `category` (0~2) | outer 아우터 · top 상의 · bottom 하의 · dress 원피스 · shoes 신발 · bag 가방 · accessory 액세서리 · beauty 뷰티 · overall_style 전체 스타일 |
| `aspect` (1~3, 각 1~5점) | 아래 표 A (7개) |
| `reason` (1~3) | 아래 표 B (12개) |
| `stance` (1, 작성자) / `sentiment` (1, 자동) | positive 긍정 · neutral 중립 · negative 부정 · mixed 복합(자동·운영자만) |
| `purchase_intent` (0~1) | would_buy 산다 · considering 고민 · would_not_buy 안 산다 |
| `season` (0~1) | ss · fw · spring · summer · fall · winter · all_season |

**A. 측면 `aspect`: 무엇을 평가했나 (점수 대상)**
| 키 | ko / en | 정의 |
|---|---|---|
| design | 디자인 / Design | 형태·컬러·디테일 등 전반적 외관 |
| fit | 핏 / Fit | 몸에 맞는 정도, 사이즈·실루엣 착용 결과 |
| material | 소재 / Material | 원단·마감 등 소재와 만듦새 |
| price | 가격 / Price | 가격 수준 자체에 대한 평가 |
| brand_image | 브랜드 이미지 / Brand image | 브랜드가 주는 인상·평판 |
| store_experience | 매장 경험 / Store experience | 오프라인·온라인 매장에서의 구매·체험 |
| sustainability | 지속가능성 / Sustainability | 브랜드·제품의 환경·윤리 수준 자체 |

**B. 이유 태그 `reason`: 왜 그렇게 평가했나 (근거)**
| 키 | ko / en | 정의 |
|---|---|---|
| silhouette | 실루엣 / Silhouette | 전체 형태·라인이 판단 근거 |
| color | 컬러 / Color | 색상·배색이 판단 근거 |
| detail | 디테일 / Detail | 단추·스티치·로고 등 세부 요소 |
| comfort | 착용감 / Comfort | 입었을 때 편안함·움직임 |
| value_for_price | 품질 대비 가격 / Value for price | 품질에 비해 가격이 적절한지 |
| rarity | 희소성 / Rarity | 흔하지 않음·한정성 |
| brand_story | 브랜드 스토리 / Brand story | 브랜드의 역사·철학·메시지 |
| everyday_use | 일상 활용도 / Everyday use | 평소에 자주 입고 쓸 수 있는지 |
| trend_fit | 트렌드 적합 / Trend fit | 지금 유행과 맞는지 |
| easy_styling | 스타일링 쉬움 / Easy to style | 다른 옷과 쉽게 매치되는지 |
| sustainability_reason | 지속가능성 / Sustainability | 친환경·윤리성이 호불호의 이유 |
| store_service | 매장·서비스 / Store & service | 응대·배송·교환 등 서비스가 이유 |

- 중복 규칙: 브랜드·제품의 지속가능성 **수준을 점수로 평가**하면 aspect `sustainability`, 지속가능성 때문에 **좋다/싫다고 말하면** reason `sustainability_reason`(둘 다 해당하면 둘 다 태그). 매장 경험(aspect `store_experience`)과 매장·서비스(reason `store_service`), 가격(aspect `price`)과 품질 대비 가격(reason `value_for_price`)도 같은 규칙을 따름.

- 평가 수치(태그 아님): `overall` 1~5, aspect별 점수 1~5, `changed`(토론 후 변화).
- 브랜드는 태그가 아니라 `topic_id`(주제 사전)로 정규화. 의견 속 타 브랜드 언급은 `mentioned_topic_ids`(경쟁 비교용).
- 목록 밖 표현은 `reason_other`(30자) → 운영자가 기존 키로 매핑하거나 다음 버전 후보로 등록. **자유 태그는 집계·판매에 쓰지 않음.**
- 이전판 대비 변경: aspect 9→7(콘텐츠 리드 공식 목록과 통일; color·trend_fit은 reason으로 이동), `reason` 12개 = 콘텐츠 리드 공식 목록, `price_perception`·`style_keyword` 보류(가격 aspect 점수로 대체 / 트렌드 리포트 시점에 추가), `season` 축 편입(앱에 이미 있음).

**확정 규칙**: 자동 분류 출력 = 축별 키 + `confidence` + `classifier`·`taxonomy_version`. 상태 `suggested → confirmed | rejected`(운영자 ID·시각 기록). 운영자가 직접 단 태그는 바로 confirmed. confidence < 0.7 **[가정]** 은 검토 대기열. **집계·리포트·캐러셀 수치는 confirmed만.**
**버전 규칙**: 키는 바꾸거나 지우지 않고 `deprecated` 처리(과거 데이터 보존). 키 추가 = minor(1.1.0), 의미 변경·통합 = major(2.0.0, 매핑표 첨부). 의견마다 분류 당시 `taxonomy_version` 저장.

## 2. 판매 데이터 단위
- **판매 = 주제별 익명 집계 + 요약 리포트만.** 개인 의견·원문 전체·닉네임·구글 계정·학교명은 판매하지 않음.
- 상품: A 브랜드 리포트(aspect별 점수·감정 비율, reason TOP, 구매 의향, 경쟁 언급) / B 카테고리·시즌 추이 / C 세그먼트 비교(연령대·직군·국가, 2차원까지).
- 기준: 외부 셀 **30명 미만 비공개 [가정: 법무 검토]**, 화면 표시 **최소 10명**. 미성년(14~18)·연령 미상은 외부 제외. `anonymized_aggregate_reporting` 미동의자·샘플 데이터 제외.
- 4~5명 패널·모임 의견은 **콘텐츠**(웹·캐러셀)용. 판매 집계는 주제별 누적 응답이 기준을 넘은 뒤부터.
- 인용은 `quote_consent`=true일 때만, **닉네임을 붙여** 운영자 검수 후 사용. 미동의 의견은 집계에만. 탈퇴 회원 의견은 인용·공개 화면에서 빼고 집계에만 유지.

## 3. 동의 항목 (구글 로그인 직후 1화면 · 계정 없는 오프라인 참가자는 지정 템플릿(PDF/종이)에 동일 항목)
| 구분 | 키 | 기본값 | 열리는 데이터 활용 |
|---|---|---|---|
| 필수 | `terms_of_service` | — | 서비스 이용, 의견 저장 |
| 필수 | `age_14_plus` | — | 가입 가능 |
| 선택 | `profile_attributes` | 해제 | 연령대·직군(전공 확인 self/referred/verified)·국가 수집 → 세그먼트 집계 |
| 선택 | `anonymized_aggregate_reporting` | 해제 | 내 의견을 외부 판매 익명 집계에 포함 |
| 선택 | `quote_consent` | 해제 | 의견 원문을 **닉네임과 함께** 인용(웹 요약·리포트·인스타 캐러셀). 의견별 체크도 가능. 미동의 시 인용 불가 |
| 선택 | `marketing` | 해제 | 소식·이벤트 수신 |
| 선택 | `marketing_night` | 해제 | 21~08시 광고 수신(`marketing` 켜져 있을 때만, 철회 시 함께 철회) |
- **고지(동의 아님)**: 처리방침 — 구글 계정·닉네임·의견 저장, 국외 위탁(Google 로그인·**Google Forms**·Supabase·Vercel 등).
- **기록**: 항목마다 부여/철회 이벤트를 누적 저장(키, 값, 시각, `policy_version`, `method`: web | paper_template, 언어, 템플릿이면 입력 운영자 `entered_by`). 철회 시 이후 집계·게시에서 제외.
- **처리방침·동의 문구에 명시**: 탈퇴 시 신원 정보는 즉시 삭제하고, 가명 의견은 집계용으로 보존함 **[법무 확인: 재식별 불가 수준 가명처리 요건]**.

## 4. 결정 사항 (2026-10-22, 대표)
- **탈퇴**: 신원 정보(User: 구글 계정·이메일)는 즉시 삭제. 가명 의견(Member+의견)은 집계용으로 보존하고 닉네임은 지우거나 `withdrawn_xxxx`로 바꿈. 인용·공개 화면에서는 제외.
- **계정 없는 오프라인 참가자**: 대표가 PDF/지정 템플릿을 주고 작성하게 함 → 운영자가 로그인 없이 웹에 입력(`source`=offline/admin_input, `entered_by`=운영자 ID). 원본 보관 기간은 **[법무 확인]**.
- **인용 표시**: `quote_consent`가 있으면 닉네임과 함께 인용. 닉네임은 본인이 정하되 실명·연락처·학번 등 식별 정보 금지(입력란 안내), 운영자가 검토·변경 요청 가능.

**템플릿에 들어갈 동의·속성 항목 (콘텐츠 리드용)**
1. 날짜, 세션명·주제, 닉네임(식별 정보 금지 안내), 정책 버전 표기
2. 필수 체크: 이용약관 동의, 만 14세 이상 확인
3. 선택 체크(모두 빈칸이 기본): 속성 수집, 익명 집계 활용, 인용(`quote_consent`, 닉네임 표기), 마케팅, 야간 마케팅
4. 속성(속성 수집 체크 시만): 연령대, 직군·전공 여부, 국가
5. 안내 문구: 탈퇴·철회 시 처리(신원 삭제·가명 의견 집계 보존), 국외 위탁 고지
