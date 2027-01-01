/* 실시간 상품 사진 검색 — Open Food Facts · Wikimedia Commons · Pollinations AI */
import { photoPrompt, customPhotoPrompt, pollinationsUrl, ITEMS } from './data.js';

const TIMEOUT = 12000;

async function getJSON(url, ms = TIMEOUT) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal, mode: 'cors', headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('http ' + res.status);
    return await res.json();
  } finally { clearTimeout(t); }
}

/* 과일·채소·식재료 실사진 (위키미디어 공용) */
export async function searchWikimedia(query, limit = 8) {
  const q = encodeURIComponent(`filetype:bitmap ${query}`);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search`
    + `&gsrsearch=${q}&gsrnamespace=6&gsrlimit=${limit * 2}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640`;
  const j = await getJSON(url);
  const pages = (j && j.query && j.query.pages) ? Object.values(j.query.pages) : [];
  return pages
    .map((p) => {
      const ii = p.imageinfo && p.imageinfo[0];
      if (!ii) return null;
      const full = ii.url || '';
      if (!/\.(jpe?g|png)$/i.test(full)) return null;
      return {
        title: String(p.title || '').replace(/^File:/, '').replace(/\.[a-z]+$/i, ''),
        thumb: ii.thumburl || full,
        full,
        page: ii.descriptionurl || '',
        source: 'wikimedia',
        license: (ii.extmetadata && ii.extmetadata.LicenseShortName && ii.extmetadata.LicenseShortName.value) || '위키미디어',
      };
    })
    .filter(Boolean)
    .slice(0, limit);
}

/* 공산품 바코드·제품명 실사진 (Open Food Facts) */
export async function searchOpenFoodFacts(query, limit = 8) {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}`
    + `&search_simple=1&action=process&json=1&page_size=${limit * 3}`
    + '&fields=code,product_name,product_name_ko,brands,image_front_url,image_url,quantity';
  const j = await getJSON(url, 15000);
  const list = (j && j.products) || [];
  return list
    .filter((p) => p.image_front_url || p.image_url)
    .slice(0, limit)
    .map((p) => ({
      title: [p.brands, p.product_name_ko || p.product_name].filter(Boolean).join(' · ') || p.code,
      thumb: p.image_front_url || p.image_url,
      full: p.image_front_url || p.image_url,
      page: `https://world.openfoodfacts.org/product/${p.code}`,
      source: 'off',
      license: 'Open Food Facts',
      quantity: p.quantity || '',
    }));
}

export async function searchByBarcode(code) {
  const j = await getJSON(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_ko,brands,image_front_url,quantity`, 12000);
  if (!j || j.status !== 1 || !j.product) return null;
  const p = j.product;
  const img = p.image_front_url;
  if (!img) return null;
  return {
    title: [p.brands, p.product_name_ko || p.product_name].filter(Boolean).join(' · ') || code,
    thumb: img, full: img, page: `https://world.openfoodfacts.org/product/${p.code}`,
    source: 'off', license: 'Open Food Facts', quantity: p.quantity || '',
  };
}

export function aiImageUrl(item, { custom = '', seed } = {}) {
  const r = () => Math.floor(Math.random() * 4);
  const prompt = custom ? customPhotoPrompt(custom, r(), r(), r()) : photoPrompt(item, r(), r(), r());
  return pollinationsUrl(prompt, { seed: seed || Math.floor(Math.random() * 900000) + 1000 });
}

/* 품목 카탈로그의 영문 묘사를 빌려 한국어 요청도 정확한 실사로 만든다 */
export function subjectEn(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  const hit = ITEMS.find((it) => t.includes(it.ko) || it.ko.includes(t));
  if (hit) return hit.en;
  return t;
}

/* ✨ AI 생생 이미지 — 물방울·자연광·마트 매대/스튜디오 촬영 톤의 실사 */
export const VIVID_TAIL = 'photorealistic commercial grocery photograph, glistening fresh water droplets, '
  + 'soft natural morning window light, clean bright supermarket display with wooden crate and linen cloth, '
  + 'shallow depth of field, 50mm lens, crisp sharp focus, rich natural color, high detail, '
  + 'no text, no watermark, no people';

/* 자유 입력(연출 도우미)이 한국어여도 결과가 살아나도록 영어 힌트를 붙인다 */
const GLOSSARY = [
  ['물방울', 'water droplets'], ['이슬', 'dew drops'], ['자연광', 'natural window light'],
  ['햇살', 'warm sunlight'], ['아침', 'morning light'], ['고급', 'premium luxury look'],
  ['프리미엄', 'premium'], ['정육', 'butcher shop meat counter'], ['한우', 'Hanwoo Korean beef'],
  ['삼겹살', 'pork belly slices'], ['수산', 'fresh seafood on ice'], ['생선', 'fresh fish'],
  ['선물세트', 'holiday gift set box with ribbon'], ['추석', 'Korean holiday gift'],
  ['진열', 'supermarket display'], ['매대', 'supermarket shelf'], ['계산대', 'checkout counter'],
  ['배경', 'clean background'], ['클로즈업', 'close-up macro'], ['채소', 'fresh vegetables'],
  ['과일', 'fresh fruit'], ['제철', 'seasonal'], ['신선', 'ultra fresh'],
  ['딸기', 'strawberries'], ['사과', 'apples'], ['포도', 'grapes'], ['수박', 'watermelon'],
  ['감귤', 'tangerines'], ['바나나', 'bananas'], ['토마토', 'cherry tomatoes'],
  ['오이', 'cucumbers'], ['대파', 'green onions'], ['감자', 'potatoes'], ['양파', 'onions'],
  ['계란', 'fresh eggs'], ['고등어', 'mackerel'], ['빵', 'bakery bread'], ['케이크', 'cake'],
];

export function koHints(text) {
  const t = String(text || '');
  if (!/[가-힣]/.test(t)) return '';
  return [...new Set(GLOSSARY.filter(([ko]) => t.includes(ko)).map(([, en]) => en))].join(', ');
}

export function vividImageUrl(text, { seed } = {}) {
  const hints = koHints(text);
  const subject = subjectEn(text);
  const head = [hints, /[가-힣]/.test(subject) ? '' : subject].filter(Boolean).join(', ');
  return pollinationsUrl(`${head || subject}, ${VIVID_TAIL}`, {
    width: 1024, height: 1024,
    seed: seed || Math.floor(Math.random() * 900000) + 1000,
  });
}

/* 외부 사진을 캔버스에 올릴 수 있는지 확인 (CORS) */
export function loadRemote(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('cors'));
    img.src = url;
  });
}

export function googleImagesUrl(q) {
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`;
}

/* ══════════════════════════════════════════════════════════════════════
 * v3.7.5 · 추천 후보 사진 (0원 · 키 불필요)
 *   · Wikimedia Commons REST 검색(access-control-allow-origin: *) → 진짜 실사 사진
 *   · 사진 주소는 Special:FilePath?width= — thumb.wikimedia.org 로 넘겨받아 CORS 통과
 *   · 죽은 URL 이 나오지 않도록 File: 네임스페이스의 jpg/png 파일만 고른다
 * ══════════════════════════════════════════════════════════════════════ */
const COMMONS_SEARCH = 'https://commons.wikimedia.org/w/rest.php/v1/search/page';

/* 품목 한글 이름 → 위키백과(영문) 검색어 — 한국어 검색 결과가 적을 때 한 번 더 */
const ITEM_QUERY_EN = {
  '사과': 'apple fruit', '딸기': 'strawberry', '샤인머스캣': 'shine muscat grapes', '수박': 'watermelon',
  '감귤': 'tangerine', '바나나': 'banana', '대추방울토마토': 'cherry tomato', '오이': 'cucumber',
  '대파': 'green onion', '감자': 'potato', '양파': 'onion', '애호박': 'zucchini',
  '한우 등심': 'beef sirloin', '삼겹살': 'pork belly', '계란': 'eggs', '고등어': 'mackerel',
  '우유': 'milk', '목살': 'pork neck', '닭고기': 'chicken', '돼지고기': 'pork', '소고기': 'beef',
  '쌀': 'rice grains', '배추': 'napa cabbage', '무': 'radish', '시금치': 'spinach', '상추': 'lettuce',
};

export function commonsPhotoUrl(fileName, width = 640) {
  const clean = String(fileName || '').replace(/^File:/i, '').replace(/ /g, '_');
  const w = Math.max(240, Math.min(1600, Number(width) || 640));
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(clean)}?width=${w}`;
}

/* 위키미디어 썸네일 주소(thumb.wikimedia.org)의 폭만 바꾼다 — 이 호스트가 CORS(ACAO *)를 보내
   crossOrigin 캔버스 반영(applyCandidate)까지 막힘 없이 된다.
   ※ 위키는 표준 폭 버킷(120·500·960·1280·1920…)만 바로 생성해 준다 → 500(썸네일) / 1280(적용) 사용 */
function thumbAt(thumbUrl, width) {
  if (!thumbUrl) return '';
  try {
    const u = new URL(thumbUrl);
    u.search = '';
    u.pathname = u.pathname.replace(/\/\d+px-/, `/${width}px-`);
    return u.toString();
  } catch (e) { return String(thumbUrl).split('?')[0]; }
}

function prettyFileTitle(t) {
  return String(t || '').replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ').trim().slice(0, 30);
}

/* 실사 후보 목록: [{title, thumb, url, source:'wikimedia', license}] */
export async function searchCommonsCandidates(query, limit = 6) {
  const q0 = String(query || '').trim();
  if (!q0) return [];
  const qs = [q0];
  const en = ITEM_QUERY_EN[q0] || ITEM_QUERY_EN[q0.replace(/\s+/g, '')];
  if (en) qs.push(en);
  const out = [];
  const seen = new Set();
  for (let qi = 0; qi < qs.length; qi++) {
    const q = qs[qi];
    /* 첫 쿼리(한글)는 절반만, 나머지는 영문 쿼리로 채워 — 삼겹살→'pork belly' 처럼 더 어울리는 실사가 섞이게 */
    const cap = (qi === 0 && qs.length > 1) ? Math.max(1, Math.ceil(limit / 2)) : limit;
    let j = null;
    try { j = await getJSON(`${COMMONS_SEARCH}?q=${encodeURIComponent(q)}&limit=${Math.max(8, limit * 2)}`, 9000); } catch (e) { continue; }
    const pages = (j && Array.isArray(j.pages)) ? j.pages : [];
    for (const p of pages) {
      if (out.length >= cap) break;
      const t = String((p && p.title) || '');
      if (!/^File:/i.test(t)) continue;
      if (!/\.(jpe?g|png)$/i.test(t)) continue;
      const name = t.replace(/^File:/i, '');
      if (seen.has(name)) continue;
      seen.add(name);
      const tu = (p && p.thumbnail && p.thumbnail.url) || '';
      out.push({
        title: prettyFileTitle(t),
        thumb: tu ? thumbAt(tu, 500) : commonsPhotoUrl(name, 500),
        url: tu ? thumbAt(tu, 1280) : commonsPhotoUrl(name, 1280),
        source: 'wikimedia',
        license: '위키미디어 공용',
      });
      if (out.length >= limit) break;
    }
    if (out.length >= limit) break;
  }
  return out;
}
