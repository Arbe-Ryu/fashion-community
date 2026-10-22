# 예시 데이터 (실제 응답 아님)

> 모든 행 `is_sample=true`, 집계·판매 제외. 브랜드 'Northline'은 가상. 원본 JSON: `sample_data.json`.

## 세션
| session_id | 제목 | topic_type | category | season | source | 날짜 | 인원 |
|---|---|---|---|---|---|---|---|
| S-0001 | [예시] 가상 브랜드 '노스라인' 26FW 아우터 | brand | outer | fw | offline | 2026-11-05 | 5 |
| S-0002 | [예시] 테마: 캠퍼스 데일리룩의 와이드 팬츠 | theme | bottom | fall | video | 2026-11-12 | 5 |

## 의견
| opinion_id | session | 닉네임 | overall | stance | aspects | reasons | purchase_intent | changed | quote_consent | comment |
|---|---|---|---|---|---|---|---|---|---|---|
| O-0001 | S-0001 | 잿빛코트 | 4 | positive | design:5, material:4 | silhouette, color | considering | False | True | 어깨선이 떨어지는 실루엣이 깔끔하고 차콜 색이 겨울 내내 입기 좋아 보여요. |
| O-0002 | S-0001 | 실밥 | 3 | neutral | material:3, price:2 | value_for_price, detail | would_not_buy | True | True | 처음엔 좋았는데 안감 마감을 보고 나니 이 가격은 좀 부담돼요. |
| O-0003 | S-0001 | 오버핏러 | 5 | positive | fit:5, design:4 | comfort, easy_styling | would_buy | False | False | 후드티 위에 걸쳐도 품이 넉넉해서 데일리로 손이 갈 것 같아요. |
| O-0004 | S-0001 | 패턴노트 | 2 | negative | design:2, brand_image:3 | trend_fit, rarity | would_not_buy | False | True | 요즘 많이 보이는 형태라 이 브랜드만의 이유가 잘 안 보여요. |
| O-0005 | S-0001 | 그린스티치 | 4 | positive | sustainability:4, brand_image:4 | sustainability_reason, brand_story | considering | True | True | 재생 울을 쓴다는 설명을 듣고 생각이 바뀌었어요. 브랜드 이야기가 설득력 있어요. |
| O-0006 | S-0002 | 캠퍼스러너 | 4 | positive | fit:4, design:4 | comfort, everyday_use | would_buy | False | True | 강의실 의자에 오래 앉아 있어도 편해서 일주일에 세 번은 입어요. |
| O-0007 | S-0002 | 미니멀K | 3 | neutral | fit:3, design:3 | silhouette, easy_styling | considering | False | False | 상의 길이를 잘 맞춰야 해서 아무 옷이랑 어울리진 않아요. |
| O-0008 | S-0002 | 데님일기 | 5 | positive | design:5 | trend_fit, silhouette | would_buy | False | True | 요즘 캠퍼스에서 가장 많이 보이는 실루엣이고, 스니커즈랑 잘 맞아요. |
| O-0009 | S-0002 | 가을바람 | 2 | negative | fit:2, material:3 | comfort, everyday_use | would_not_buy | True | True | 비 오는 날 밑단이 젖어서 처음 생각보다 실용성이 떨어진다고 느꼈어요. |
| O-0010 | S-0002 | 스케치북 | 4 | positive | price:4, design:4 | value_for_price, color | considering | False | True | 저렴한 브랜드에도 좋은 색이 많아서 학생한테 부담이 적어요. |
