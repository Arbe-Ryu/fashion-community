/** 규칙 기반 분류 키워드 (ko + en). 키는 taxonomy 키와 동일해야 함. 키워드만 추가하면 됨. */
export const KEYWORDS: Record<string, Record<string, string[]>> = {
  category: {
    outer: ["코트", "자켓", "재킷", "패딩", "아우터", "점퍼", "블레이저", "coat", "jacket", "parka", "outer", "blazer"],
    top: ["셔츠", "티셔츠", "니트", "후드", "맨투맨", "블라우스", "shirt", "tee", "knit", "hoodie", "sweater", "top"],
    bottom: ["팬츠", "바지", "청바지", "데님", "스커트", "슬랙스", "pants", "trousers", "jeans", "denim", "skirt"],
    dress: ["원피스", "드레스", "dress"],
    shoes: ["신발", "스니커즈", "부츠", "로퍼", "구두", "sneaker", "boots", "loafer", "shoes"],
    bag: ["가방", "백팩", "토트", "bag", "backpack", "tote"],
    accessory: ["모자", "목도리", "머플러", "벨트", "주얼리", "액세서리", "hat", "cap", "scarf", "belt", "jewelry"],
    beauty: ["화장", "메이크업", "향수", "makeup", "perfume", "beauty"],
  },
  aspect: {
    design: ["디자인", "예쁘", "멋", "형태", "design", "look", "shape"],
    fit: ["핏", "사이즈", "품", "기장", "fit", "size", "length"],
    material: ["소재", "원단", "울", "면", "마감", "안감", "퀄리티", "material", "fabric", "wool", "cotton", "lining", "quality"],
    price: ["가격", "비싸", "저렴", "부담", "price", "expensive", "cheap", "afford"],
    brand_image: ["브랜드 이미지", "이미지", "인상", "브랜드", "brand image", "brand"],
    store_experience: ["매장", "팝업", "직원", "store", "shop", "popup"],
    sustainability: ["지속가능", "친환경", "재생", "윤리", "sustainab", "eco", "recycled", "ethical"],
  },
  reason: {
    silhouette: ["실루엣", "라인", "어깨선", "silhouette", "line"],
    color: ["색", "컬러", "차콜", "블랙", "color", "colour", "charcoal"],
    detail: ["디테일", "단추", "스티치", "로고", "주머니", "detail", "button", "stitch", "logo", "pocket"],
    comfort: ["편해", "편하", "착용감", "편안", "comfortable", "comfort", "cozy"],
    value_for_price: ["가성비", "이 가격", "가격 대비", "value", "worth"],
    rarity: ["희소", "한정", "흔하", "흔한", "많이 보이", "rare", "limited", "common"],
    brand_story: ["스토리", "철학", "이야기", "story", "heritage", "philosophy"],
    everyday_use: ["데일리", "매일", "자주", "일상", "실용", "daily", "everyday", "practical"],
    trend_fit: ["유행", "트렌드", "요즘", "trend", "trendy"],
    easy_styling: ["코디", "매치", "어울리", "스타일링", "match", "styling", "goes with"],
    sustainability_reason: ["친환경이라", "재생 울", "지속가능해서", "eco-friendly", "because it's sustainable"],
    store_service: ["응대", "배송", "교환", "환불", "서비스", "delivery", "service", "refund", "exchange"],
  },
  season: {
    ss: ["ss", "봄여름", "s/s"],
    fw: ["fw", "가을겨울", "f/w", "aw"],
    spring: ["봄", "spring"],
    summer: ["여름", "summer"],
    fall: ["가을", "fall", "autumn"],
    winter: ["겨울", "winter"],
  },
};

export const POSITIVE = ["좋", "예쁘", "멋지", "편해", "추천", "마음에", "깔끔", "love", "great", "nice", "good", "like", "comfortable"];
export const NEGATIVE = ["별로", "아쉽", "부담", "싫", "불편", "떨어", "안 보", "bad", "poor", "dislike", "expensive", "uncomfortable", "not worth"];
