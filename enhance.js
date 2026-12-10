/* AI 스튜디오 보정 — 사진을 POP·전단지에 바로 쓸 수 있게 만든다.
 *  1) 고화질 리사이즈(절반씩 줄이는 계단 축소 + 인쇄용 업스케일)
 *  2) 자동 화이트밸런스(그레이월드, 약하게) + 자동 레벨(1%~99.5%) + 감마 밝기 보정
 *  3) 채도·대비 살짝 올려 '마트 POP' 톤으로
 *  4) 언샤프 마스크 선명화
 *  5) 스튜디오 느낌의 아주 옅은 비네트(가장자리 그림자)
 * 결과는 캔버스라서 POP/전단지 어디에나 그대로 그릴 수 있다.
 */

const PREF_KEY = 'mps.enhance.v1';

export function enhanceOn() {
  try {
    const v = localStorage.getItem(PREF_KEY);
    return v === null ? true : v === '1';
  } catch (e) { return true; }
}
export function setEnhanceOn(on) {
  try { localStorage.setItem(PREF_KEY, on ? '1' : '0'); } catch (e) { /* 무시 */ }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function resizeTo(src, w, h, smooth = true) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = smooth;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

/* 3탭 박스 블러 (RGB만) — 언샤프 마스크용 */
function boxBlur3(src, w, h) {
  const tmp = new Uint8ClampedArray(src.length);
  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      const i = row + x * 4;
      const l = x > 0 ? i - 4 : i;
      const r = x < w - 1 ? i + 4 : i;
      for (let k = 0; k < 3; k++) tmp[i + k] = (src[l + k] + src[i + k] * 2 + src[r + k]) >> 2;
      tmp[i + 3] = src[i + 3];
    }
  }
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    const up = y > 0 ? row - w * 4 : row;
    const dn = y < h - 1 ? row + w * 4 : row;
    for (let x = 0; x < w; x++) {
      const i = row + x * 4;
      for (let k = 0; k < 3; k++) out[i + k] = (tmp[up + x * 4 + k] + tmp[i + k] * 2 + tmp[dn + x * 4 + k]) >> 2;
      out[i + 3] = tmp[i + 3];
    }
  }
  return out;
}

function percentileFromHist(hist, total, frac) {
  const want = Math.max(1, total * frac);
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= want) return i;
  }
  return 255;
}

/**
 * 사진을 스튜디오 보정한 캔버스로 돌려준다.
 * @param {HTMLImageElement|HTMLCanvasElement|ImageBitmap} img
 */
export async function studioEnhance(img, opts = {}) {
  const iw = img.naturalWidth || img.width || 0;
  const ih = img.naturalHeight || img.height || 0;
  if (!iw || !ih) return null;

  const maxSide = opts.maxSide || 1800;
  const targetShort = opts.targetShort || 1100;
  const amount = opts.amount == null ? 0.55 : opts.amount;
  const short = Math.min(iw, ih);
  const long = Math.max(iw, ih);

  let scale = 1;
  if (short < targetShort) scale = Math.min(2.6, targetShort / short);
  if (long * scale > maxSide) scale = maxSide / long;
  const tw = clamp(Math.round(iw * scale), 1, maxSide);
  const th = clamp(Math.round(ih * scale), 1, maxSide);

  /* 계단 축소: 큰 사진은 절반씩 줄여야 계단현상이 없다 */
  let src = img;
  let cw = iw, ch = ih;
  let guard = 0;
  while ((cw > tw * 1.35 || ch > th * 1.35) && guard++ < 6) {
    cw = Math.max(tw, Math.round(cw / 2));
    ch = Math.max(th, Math.round(ch / 2));
    src = resizeTo(src, cw, ch);
  }

  const cv = makeCanvas(tw, th);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, tw, th);

  let frame;
  try { frame = ctx.getImageData(0, 0, tw, th); } catch (e) { return cv; } // CORS 오염 등 → 원본 리사이즈만
  const a = frame.data;

  /* 그레이월드 화이트밸런스 (샘플링) */
  let sr = 0, sg = 0, sb = 0, n = 0;
  const step = Math.max(4, Math.floor((tw * th) / 60000) * 4);
  for (let i = 0; i < a.length; i += step) {
    sr += a[i]; sg += a[i + 1]; sb += a[i + 2]; n++;
  }
  const gray = (sr + sg + sb) / (3 * n) || 128;
  const gains = [
    clamp(gray / (sr / n || 1), 0.90, 1.10),
    clamp(gray / (sg / n || 1), 0.90, 1.10),
    clamp(gray / (sb / n || 1), 0.90, 1.10),
  ];
  const wb = 0.7; // 과한 색 변형 방지
  const gR = 1 + (gains[0] - 1) * wb;
  const gG = 1 + (gains[1] - 1) * wb;
  const gB = 1 + (gains[2] - 1) * wb;

  /* 자동 레벨 — 휘도 히스토그램 1% / 99.5% */
  const hist = new Uint32Array(256);
  for (let i = 0; i < a.length; i += 4) {
    hist[(a[i] * 77 + a[i + 1] * 150 + a[i + 2] * 29) >> 8]++;
  }
  const total = tw * th;
  const lo = percentileFromHist(hist, total, 0.01);
  const hi = Math.max(lo + 24, percentileFromHist(hist, total, 0.995));
  const span = hi - lo;

  /* 밝기(감마) 목표: 평균 휘도 0.56 */
  let meanNorm = 0, acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; meanNorm += v * hist[v]; }
  meanNorm = (meanNorm / total - lo) / span;
  meanNorm = clamp(meanNorm, 0.05, 0.95);
  const gamma = clamp(Math.log(0.56) / Math.log(meanNorm), 0.82, 1.22);

  /* 채널별 LUT: WB → 레벨 스트레치 → 감마 */
  const luts = [gR, gG, gB].map((g) => {
    const lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) {
      let x = v * g;
      x = ((x - lo) / span) * 247 + 5;
      x = clamp(x, 0, 255);
      lut[v] = Math.pow(x / 255, gamma) * 255;
    }
    return lut;
  });

  const sat = 1.1;
  const cx = (tw - 1) / 2, cy = (th - 1) / 2;
  const maxR2 = cx * cx + cy * cy || 1;
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const i = (y * tw + x) * 4;
      let r = luts[0][a[i]], g = luts[1][a[i + 1]], b = luts[2][a[i + 2]];
      /* 채도 */
      const l = r * 0.299 + g * 0.587 + b * 0.114;
      r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
      /* 스튜디오 비네트(가장자리 그림자) — 최대 6% */
      const dx = x - cx, dy = y - cy;
      const vg = 1 - 0.06 * ((dx * dx + dy * dy) / maxR2);
      a[i] = r * vg; a[i + 1] = g * vg; a[i + 2] = b * vg;
    }
  }

  /* 언샤프 마스크 — 경계만 살짝 세운다 */
  if (amount > 0) {
    const blur = boxBlur3(a, tw, th);
    for (let i = 0; i < a.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        const d = a[i + k] - blur[i + k];
        if (d > 2 || d < -2) a[i + k] = a[i + k] + d * amount;
      }
    }
  }

  try { ctx.putImageData(frame, 0, 0); } catch (e) { /* 무시 */ }
  return cv;
}

/* 파일(Blob)에서 바로 보정 캔버스 만들기 */
export async function enhanceBlob(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('image'));
      i.src = url;
    });
    return await studioEnhance(img);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}
