/* 원격 이미지 안전 로더 — Pollinations 무료 한도(45초) 안내 그림을 앱에 들이지 않는다.
 *
 * 2026-12-11 확인한 실제 응답
 *  · 정상 생성 : 200, content-type image/jpeg, Exif(제조사 sana), 768×768
 *  · 무료 한도 : 402, content-type image/jpeg(안내 그림!) 또는 application/json,
 *                retry-after: 4x 헤더, 안내 그림은 83,870바이트 · 768×768 · Exif 없음
 * 그래서 (1) status/retry-after, (2) content-type, (3) 최소 용량, (4) 알려진 안내 그림 해시
 * 네 가지로 막는다. <img>는 상태코드를 못 보므로 반드시 fetch로 먼저 받아 검사한다.
 */
import { loadRemote } from './images.js';

const POLL_RE = /(^|\.)pollinations\.ai$/i;
/* 2026-12-16 업그레이드 — 캡틴과 같은 무료 이미지 게이트웨이(donjul-api)를 먼저 쓰고, 안 되면 기존 Pollinations 무키 경로로 물러선다. */
/* 2026-12-30 임시 백엔드(Railway Trial·0원) — 2027-01-01 Render 복귀 시 원복: https://donjul-api.onrender.com */
const AI_IMG_GATEWAY = 'https://donjul-scanner-api-production-2cbc4933.up.railway.app/api/image/generate';
const AI_IMG_TOKEN = 'FklXY-saxtpIB4tanzAVCmU1';

function promptFromUrl(url) {
  try {
    const m = String(url || '').match(/image\.pollinations\.ai\/prompt\/([^?]+)/i);
    return m ? decodeURIComponent(m[1]) : '';
  } catch (e) { return ''; }
}

async function gatewayImage(prompt) {
  if (!prompt) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 70000);
  try {
    const res = await fetch(AI_IMG_GATEWAY, {
      method: 'POST', signal: ctl.signal, mode: 'cors',
      headers: { 'Content-Type': 'application/json', 'X-Proxy-Token': AI_IMG_TOKEN, 'Cache-Control': 'no-store' },
      body: JSON.stringify({ prompt: prompt.slice(0, 900), width: 1024, height: 1024 })
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const type = String(res.headers.get('content-type') || '').toLowerCase();
    if (!type.startsWith('image/')) return null;      /* ok:false JSON → 기존 경로로 */
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 8 * 1024) return null;
    const blobUrl = URL.createObjectURL(new Blob([buf], { type: type || 'image/png' }));
    let size;
    try { size = await imageSize(blobUrl); } catch (e) { URL.revokeObjectURL(blobUrl); return null; }
    if (Math.min(size.width, size.height) < 200) { URL.revokeObjectURL(blobUrl); return null; }
    if (res.headers.get('x-image-watermark') === '1') {
      const clean = await trimWatermark(size.img);
      if (clean) {
        URL.revokeObjectURL(blobUrl);
        return { blobUrl: clean.url, img: clean.img, width: clean.width, height: clean.height, bytes: buf.byteLength, sha256: '' };
      }
    }
    return { blobUrl, img: size.img, width: size.width, height: size.height, bytes: buf.byteLength, sha256: '' };
  } catch (e) { clearTimeout(timer); return null; }
}

/* 무료 한도 안내 그림(비·45초 모래시계) 고정 자산 — sha256 */
const PLACEHOLDER_SHA = new Set([
  '5b0c323c4889eeb9809c928cba3606c897a36fb3a17b0dc6caf225913b72a82d',
]);
/* 안내 그림은 768×768·83,870바이트로 고정. 여유를 둬 80KB 이상이면 후보로 본다. */
const PLACEHOLDER_BYTES = 83870;

const CD_KEY = 'mps.aiCooldownUntil';
const LIMIT_SECONDS = 46; // 무료 1장 / 45초 (안전하게 1초 여유)

export class ImageBlocked extends Error {
  constructor(code, message, { retryAfter = 0 } = {}) {
    super(message || code);
    this.name = 'ImageBlocked';
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

function readCooldown() {
  try { return Math.max(0, Number(localStorage.getItem(CD_KEY)) || 0); } catch (e) { return 0; }
}
function writeCooldown(until) {
  try { localStorage.setItem(CD_KEY, String(Math.max(0, Math.round(until)))); } catch (e) { /* 저장 못 해도 동작 */ }
}

/* 남은 대기(ms). 0이면 지금 요청 가능 */
export function cooldownLeft() {
  return Math.max(0, readCooldown() - Date.now());
}
export function noteSuccess(waitSeconds = LIMIT_SECONDS) {
  writeCooldown(Date.now() + waitSeconds * 1000);
}
export function noteRateLimit(seconds) {
  const s = Math.max(1, Math.min(300, Math.ceil(Number(seconds) || 45)));
  const until = Date.now() + s * 1000;
  if (until > readCooldown()) writeCooldown(until);
  return s;
}

async function sha256Hex(buf) {
  if (!(typeof crypto !== 'undefined' && crypto.subtle)) return '';
  try {
    const d = await crypto.subtle.digest('SHA-256', buf);
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch (e) { return ''; }
}

function imageSize(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, img });
    img.onerror = () => reject(new ImageBlocked('decode', '이미지를 읽지 못했습니다.'));
    img.src = url;
  });
}

/* 원격 이미지를 받아 검사한 뒤 blob URL로 돌려준다. 실패는 ImageBlocked로 던진다. */
export async function fetchImageSafe(url, { timeout = 60000, minBytes = 8 * 1024, minSide = 200 } = {}) {
  let poll = false;
  try { poll = POLL_RE.test(new URL(url, location.href).hostname); } catch (e) { poll = false; }

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  let res;
  try {
    res = await fetch(url, { signal: ctl.signal, mode: 'cors', credentials: 'omit', cache: 'default' });
  } catch (e) {
    clearTimeout(timer);
    throw new ImageBlocked(ctl.signal.aborted ? 'timeout' : 'network',
      ctl.signal.aborted ? '이미지 생성이 오래 걸립니다.' : '이미지를 받아오지 못했습니다.');
  }
  clearTimeout(timer);

  const retryAfter = Math.max(0, Math.ceil(Number(res.headers.get('retry-after')) || 0));
  const type = String(res.headers.get('content-type') || '').toLowerCase();

  /* 1) 상태코드·retry-after — 한도 초과의 가장 확실한 신호 */
  if (res.status === 402 || res.status === 429 || retryAfter > 0) {
    let wait = retryAfter;
    if (!wait) {
      try {
        const j = await res.clone().json();
        const m = String((j && j.error && j.error.message) || '');
        const mm = m.match(/retry after (\d+)/i);
        if (mm) wait = Number(mm[1]);
      } catch (e) { /* JSON이 아니면 무시 */ }
    }
    const sec = noteRateLimit(wait || 45);
    throw new ImageBlocked('rate', 'AI 무료 생성 한도에 걸렸습니다.', { retryAfter: sec });
  }
  if (!res.ok) throw new ImageBlocked('http' + res.status, `이미지 서버 응답 ${res.status}`);
  if (!type.startsWith('image/')) throw new ImageBlocked('type', '이미지가 아닌 응답을 받았습니다.');

  const buf = await res.arrayBuffer();
  const bytes = buf.byteLength;
  if (bytes < minBytes) throw new ImageBlocked('small', '이미지 용량이 너무 작습니다.');

  /* 2) 알려진 안내 그림 해시 */
  const sha = await sha256Hex(buf);
  if (sha && PLACEHOLDER_SHA.has(sha)) throw new ImageBlocked('placeholder', '무료 한도 안내 그림이 왔습니다.');
  /* 3) 안내 그림의 고정 크기·용량 — 해시 함수가 없는 브라우저용 보조 판정 */
  if (poll && bytes === PLACEHOLDER_BYTES && !sha) throw new ImageBlocked('placeholder', '무료 한도 안내 그림이 왔습니다.');

  const blobUrl = URL.createObjectURL(new Blob([buf], { type: type || 'image/jpeg' }));
  let size;
  try {
    size = await imageSize(blobUrl);
  } catch (e) {
    URL.revokeObjectURL(blobUrl);
    throw e;
  }
  if (Math.min(size.width, size.height) < minSide) {
    URL.revokeObjectURL(blobUrl);
    throw new ImageBlocked('small', '이미지가 너무 작습니다.');
  }
  if (poll) {
    const clean = await trimWatermark(size.img);
    if (clean) {
      URL.revokeObjectURL(blobUrl);
      return { blobUrl: clean.url, img: clean.img, width: clean.width, height: clean.height, bytes, sha256: sha };
    }
  }
  return { blobUrl, img: size.img, width: size.width, height: size.height, bytes, sha256: sha };
}

/* Pollinations 무료 생성 이미지의 오른쪽 아래 워터마크(하단 약 5%)를 잘라낸다. */
async function trimWatermark(img) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return null;
  const cropH = Math.max(1, Math.round(h * 0.93));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = cropH;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, w, cropH, 0, 0, w, cropH);
  const blob = await new Promise((res) => cv.toBlob((b) => res(b), 'image/jpeg', 0.94));
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  try {
    const i2 = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('decode'));
      im.src = url;
    });
    return { url, img: i2, width: w, height: cropH };
  } catch (e) {
    URL.revokeObjectURL(url);
    return null;
  }
}

/* AI 사진 한 장 생성 — 한도·안내 그림·CORS 검사를 모두 거친 뒤에만 돌려준다. */
export async function generateAiPhoto(url) {
  const left = cooldownLeft();
  if (left > 0) {
    throw new ImageBlocked('cooldown', '무료 AI 생성은 45초에 1장입니다.', { retryAfter: Math.ceil(left / 1000) });
  }
  let got = null;
  try { got = await gatewayImage(promptFromUrl(url)); } catch (e) { got = null; }
  if (!got) got = await fetchImageSafe(url, { timeout: 70000 });
  noteSuccess();
  return got;
}

/* 실제 이미지 객체까지 필요할 때 (캔버스에 바로 그릴 용도) */
export async function generateAiImage(url) {
  const got = await generateAiPhoto(url);
  try {
    const img = got.img && got.img.naturalWidth ? got.img : await loadRemote(got.blobUrl);
    return { ...got, img };
  } catch (e) {
    URL.revokeObjectURL(got.blobUrl);
    throw new ImageBlocked('decode', '이미지를 읽지 못했습니다.');
  }
}
