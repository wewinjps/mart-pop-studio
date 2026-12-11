/* 마트연합회 POP 스튜디오 — 카탈로그·문구 소재 */

export const BRAND = {
  union: '마트연합회',
  studio: 'POP 스튜디오',
  mark: 'MU',
  contact: 'wewinjps@gmail.com',
  version: '1.5.7',
};

/* 품목 카탈로그: 사진 파일은 photos/<id>.jpg (Pollinations 실사 생성·저장소 동봉) */
export const ITEMS = [
  { id: 'apple',          ko: '사과',            spec: '국산 · 1.5kg 봉지',    orig: 12900, sale: 8900,  en: 'fresh Korean apples, glossy red skin, water droplets' },
  { id: 'strawberry',     ko: '딸기',            spec: '국산 설향 · 500g',     orig: 15900, sale: 9900,  en: 'fresh Korean strawberries, water droplets, green leaves' },
  { id: 'shine-muscat',   ko: '샤인머스캣',       spec: '국산 · 1송이 500g',    orig: 19900, sale: 12900, en: 'Shine Muscat green grapes bunch, water droplets' },
  { id: 'watermelon',     ko: '수박',            spec: '국산 · 1통 6kg',       orig: 24900, sale: 16900, en: 'whole seedless watermelon, sliced piece, water droplets' },
  { id: 'tangerine',      ko: '감귤',            spec: '제주 · 1.5kg',         orig: 9900,  sale: 6900,  en: 'fresh Jeju tangerines mandarins with green leaves' },
  { id: 'banana',         ko: '바나나',          spec: '필리핀 · 1송이',        orig: 4980,  sale: 3480,  en: 'ripe yellow banana bunch, clean studio backdrop' },
  { id: 'cherry-tomato',  ko: '대추방울토마토',   spec: '국산 · 500g',          orig: 8900,  sale: 5900,  en: 'cherry tomatoes on the vine, water droplets' },
  { id: 'cucumber',       ko: '오이',            spec: '국산 · 5입',           orig: 3980,  sale: 2480,  en: 'fresh Korean cucumbers, water droplets, crisp' },
  { id: 'green-onion',    ko: '대파',            spec: '국산 · 1단',           orig: 3480,  sale: 2280,  en: 'fresh Korean green onions scallions, water droplets' },
  { id: 'potato',         ko: '감자',            spec: '국산 · 1kg',           orig: 6900,  sale: 4900,  en: 'fresh Korean potatoes, clean skin, studio light' },
  { id: 'onion',          ko: '양파',            spec: '국산 · 1.5kg',         orig: 5900,  sale: 3900,  en: 'fresh yellow onions, glossy skin, water droplets' },
  { id: 'zucchini',       ko: '애호박',          spec: '국산 · 2입',           orig: 3980,  sale: 2580,  en: 'fresh Korean zucchini, dark green, water droplets' },
  { id: 'beef',           ko: '한우 등심',        spec: '1++ · 300g',           orig: 39900, sale: 29900, en: 'premium Hanwoo Korean beef sirloin steak, marbled, on butcher paper' },
  { id: 'pork-belly',     ko: '삼겹살',          spec: '국산 · 500g',          orig: 16900, sale: 11900, en: 'fresh Korean pork belly slices, marbled, on wooden board' },
  { id: 'eggs',           ko: '계란',            spec: '대란 · 15구',          orig: 7980,  sale: 5980,  en: 'fresh brown eggs in a carton, clean studio light' },
  { id: 'mackerel',       ko: '고등어',          spec: '노르웨이 · 2손',        orig: 9900,  sale: 6900,  en: 'fresh whole mackerel fish on ice, glistening' },
];

/* 사진 프롬프트 조각 — 매번 다르게 조합 */
export const PHOTO_LOOKS = [
  'professional commercial grocery product photography',
  'high-end advertising food photography',
  'bright editorial supermarket campaign photo',
  'macro fresh produce photography for a printed flyer',
  'clean e-commerce hero shot',
];

export const PHOTO_LIGHTS = [
  'glistening water droplets, ultra fresh',
  'dewy mist on the skin, just-harvested look',
  'sparkling condensation, crisp and cold',
  'fine water spray, glistening highlights',
];

export const PHOTO_BACKS = [
  'pristine bright seamless studio backdrop, soft natural shadow',
  'clean matte white table, gentle top light, soft shadow',
  'minimal beige studio background, warm soft light',
  'pale grey seamless paper, studio softbox lighting',
];

export const PHOTO_TAIL = 'centered composition, hyper realistic, high detail, no text, no watermark, no people';

export function photoPrompt(item, look = 0, light = 0, back = 0) {
  return `${item.en}, ${PHOTO_LOOKS[look % PHOTO_LOOKS.length]}, ${PHOTO_LIGHTS[light % PHOTO_LIGHTS.length]}, ${PHOTO_BACKS[back % PHOTO_BACKS.length]}, ${PHOTO_TAIL}`;
}

export function customPhotoPrompt(text, look = 0, light = 0, back = 0) {
  return `${text}, ${PHOTO_LOOKS[look % PHOTO_LOOKS.length]}, ${PHOTO_LIGHTS[light % PHOTO_LIGHTS.length]}, ${PHOTO_BACKS[back % PHOTO_BACKS.length]}, ${PHOTO_TAIL}`;
}

export function pollinationsUrl(prompt, { width = 1024, height = 1024, seed = 7, model = 'flux' } = {}) {
  const q = new URLSearchParams({
    width: String(width), height: String(height), seed: String(seed),
    nologo: 'true', model, enhance: 'true',
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${q.toString()}`;
}

/* 로컬 카피 엔진(무키 폴백) — 조합이 계속 달라진다 */
export const BADGE_BANK = [
  '{mart} 특가세일!', '오늘만 이가격', '딱 오늘까지', '한정수량 특가', '제철맞이 특가',
  '회원님만 특별가', '이번 주 최저가', '마감임박 특가', '새벽에 들어왔습니다', '단 하루 특가',
  '수량 한정!', '오픈특가', '주말 특가전', '오늘의 장바구니', '지금이 제일 싸요',
];
export const NOTE_BANK = [
  '싱싱함 그대로, 오늘만 이 가격', '하나 사면 하나 더 든든하게', '장바구니가 가벼워집니다',
  '제철이라 더 맛있습니다', '우리 동네 마트가 준비했어요', '이 가격은 오늘까지만',
  '가족 먹거리 든든하게', '품질은 그대로, 가격은 아래로', '한 번 맛보면 다시 찾습니다',
  '오늘 들어온 신선함 그대로', '수량 준비했습니다, 서둘러 주세요', '계산대에서 깜짝 놀라실 가격',
  '우리 집 식탁에 딱', '이번 주 장보기는 여기서 끝', '신선함을 못 참겠습니다',
];
export const AI_MOODS = [
  '동네 마트 사장님이 직접 쓴 듯 따뜻하게', '짧고 굵게, 전단처럼 강하게',
  '정직하고 담백하게', '살짝 유머를 섞어 친근하게', '프리미엄 매장처럼 품위 있게',
  '급하게 오라고 재촉하는 느낌으로', '가족을 생각하는 마음으로',
];

export const PLANS = [
  {
    id: 'member', tag: '추천', name: '연합회 가입 마트',
    price: '0원', period: '평생 무료',
    lines: ['아이디=마트 이름 · 비밀번호=등록 전화번호로 로그인', 'POP 틀 15종(글자 전용 5종) 무제한 · 저장 무제한', '1MB 이하 JPEG · A4 1·2·4·6·8분할 인쇄', 'AI 문구·사진 생성 무제한 요청'],
  },
  {
    id: 'trial', name: '비회원 체험',
    price: '1회 무료', period: '체험 완료',
    lines: ['마트 이름만으로 1장 제작', '틀·화질·용량은 회원과 동일', '체험 후에는 이용권 안내'],
  },
  {
    id: 'paid', name: '비회원 이용권',
    price: '연합회 문의', period: '발급 후 이용',
    lines: ['POP 1장 단위 또는 월 단위', '가격·조건은 연합회에서 안내', '홈페이지에서 결제하지 않습니다'],
  },
];
