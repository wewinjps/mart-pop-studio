/* 실시간 상품 사진 검색 — Open Food Facts · Wikimedia Commons · Pollinations AI */
import { photoPrompt, customPhotoPrompt, pollinationsUrl } from './data.js';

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
