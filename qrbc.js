/* v3.8.2 — QR 코드 · 바코드(EAN-13 / CODE128) 100% 브라우저 로컬 생성·드로잉
 *   · 외부 서버 전송 0 · 외부 CDN 0 (QR = vendor/qrcode.js 로컬 번들(MIT, Kazuhiko Arase) · 바코드 = 자체 인코더)
 *   · QR = UTF-8(한글 OK) · EAN-13 = 숫자 12자리(체크디지트 자동)/13자리(체크 검증) · CODE128 = Code Set B(ASCII 32~126)
 *   · 요소는 state.pop.stickers 안에 { iid, id:'qr'|'barcode', fmt, text, x, y, size, rot, locked } 로 저장되어
 *     저장 JPEG · A4 인쇄 · 엑셀 일괄 출력에 그대로 픽셀로 찍힌다.
 */

/* ── 코드 분류 라벨 ─────────────────────────────────────────────── */
export const BARCODE_FORMATS = [
  { id: 'ean13', name: 'EAN-13 · 상품 바코드 (숫자 12~13자리)' },
  { id: 'code128', name: 'CODE128 · 숫자·문자 자유 (ASCII)' },
];

export function isCodeItem(item) { return !!(item && (item.id === 'qr' || item.id === 'barcode')); }

export function codeFmtLabel(item) {
  if (!item) return '';
  if (item.id === 'qr') return 'QR 코드';
  return item.fmt === 'ean13' ? 'EAN-13 바코드' : 'CODE128 바코드';
}

export function codeLabel(item) { return `${item && item.id === 'qr' ? '🔳' : '▮'} ${codeFmtLabel(item)}`; }

/* ── QR 코드 (vendor/qrcode.js 로컬 번들) ─────────────────────────── */
export function qrMatrix(text) {
  const s = String(text == null ? '' : text).trim();
  if (!s) return { ok: false, error: 'QR에 넣을 내용을 입력해 주세요.' };
  if (s.length > 300) return { ok: false, error: 'QR 내용은 300자까지 넣을 수 있습니다.' };
  const Q = (typeof window !== 'undefined' && window.qrcode) ? window.qrcode : null;
  if (!Q) return { ok: false, error: 'QR 생성 모듈을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.' };
  try {
    if (Q.stringToBytesFuncs && Q.stringToBytesFuncs['UTF-8']) Q.stringToBytes = Q.stringToBytesFuncs['UTF-8'];
    const q = Q(0, 'M');            /* 0 = 내용에 맞춰 버전 자동 · M = 오류정정 ~15% */
    q.addData(s, 'Byte');
    q.make();
    const n = q.getModuleCount();
    const modules = [];
    for (let r = 0; r < n; r++) {
      const row = [];
      for (let c = 0; c < n; c++) row.push(q.isDark(r, c) ? 1 : 0);
      modules.push(row);
    }
    return { ok: true, count: n, modules };
  } catch (e) {
    return { ok: false, error: 'QR을 만들지 못했습니다. 내용을 조금 줄여 다시 시도해 주세요.' };
  }
}

/* ── EAN-13 ───────────────────────────────────────────────────────── */
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

export function ean13Check(d12) {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d12[i]) * (i % 2 === 0 ? 1 : 3);
  return String((10 - (sum % 10)) % 10);
}

export function validateEan13(raw) {
  const digits = String(raw == null ? '' : raw).replace(/[\s-]/g, '');
  if (!/^\d{12,13}$/.test(digits)) return { ok: false, error: 'EAN-13은 숫자 12자리(체크디지트 자동) 또는 13자리로 넣어 주세요.' };
  if (digits.length === 12) {
    return { ok: true, digits: digits + ean13Check(digits), auto: true };
  }
  const chk = ean13Check(digits.slice(0, 12));
  if (digits[12] !== chk) return { ok: false, error: `체크디지트가 맞지 않습니다 — 마지막 자리는 ${chk}여야 해요(12자리만 넣으면 자동 계산).`, expected: chk };
  return { ok: true, digits, auto: false };
}

export function ean13Modules(digits13) {
  const d = String(digits13).split('').map(Number);
  const par = EAN_PARITY[d[0]];
  let bits = '101';
  for (let i = 1; i <= 6; i++) bits += (par[i - 1] === 'L' ? EAN_L : EAN_G)[d[i]];
  bits += '01010';
  for (let i = 7; i <= 12; i++) bits += EAN_R[d[i]];
  bits += '101';
  return bits.split('').map((ch) => (ch === '1' ? 1 : 0));
}

/* ── CODE128 (Code Set B) — 107 패턴(폭 1~4 · 막대부터 번갈아) ────── */
const CODE128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222',
  '122213', '122312', '132212', '221213', '221312', '231212',
  '112232', '122132', '122231', '113222', '123122', '123221',
  '223211', '221132', '221231', '213212', '223112', '312131',
  '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321',
  '112313', '132113', '132311', '211313', '231113', '231311',
  '112133', '112331', '132131', '113123', '113321', '133121',
  '313121', '211331', '231131', '213113', '213311', '213131',
  '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124',
  '121421', '141122', '141221', '112214', '112412', '122114',
  '122411', '142112', '142211', '241211', '221114', '413111',
  '241112', '134111', '111242', '121142', '121241', '114212',
  '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113',
  '114311', '411113', '411311', '113141', '114131', '311141',
  '411131', '211412', '211214', '211232', '2331112',
];

export function validateCode128(raw) {
  const text = String(raw == null ? '' : raw);
  if (!text.length) return { ok: false, error: '바코드에 넣을 숫자·문자를 입력해 주세요.' };
  if (text.length > 48) return { ok: false, error: 'CODE128은 48자까지 넣을 수 있습니다.' };
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 32 || c > 126) return { ok: false, error: 'CODE128은 영문·숫자·기호만 넣을 수 있습니다. 한글은 QR 코드를 이용해 주세요.' };
  }
  return { ok: true, text };
}

export function code128Modules(text) {
  const vals = [104];                      /* Start B */
  for (let i = 0; i < text.length; i++) vals.push(text.charCodeAt(i) - 32);
  let sum = 104;
  for (let i = 1; i < vals.length; i++) sum += vals[i] * i;
  vals.push(sum % 103);                    /* 체크 */
  vals.push(106);                          /* Stop */
  let bits = '';
  for (const v of vals) {
    const pat = CODE128_PATTERNS[v];
    for (let i = 0; i < pat.length; i++) bits += (i % 2 === 0 ? '1' : '0').repeat(Number(pat[i]));
  }
  return bits.split('').map((ch) => (ch === '1' ? 1 : 0));
}

/* ── 공통: 요소 → 모듈/비율 ─────────────────────────────────────── */
export function buildCode(item) {
  if (!item) return { ok: false, error: '코드 정보가 없습니다.' };
  if (item.id === 'qr') {
    const m = qrMatrix(item.text);
    if (!m.ok) return m;
    return { ok: true, kind: 'qr', count: m.count, modules: m.modules, ratio: 1, text: String(item.text).trim() };
  }
  if (item.id === 'barcode') {
    if (item.fmt === 'ean13') {
      const v = validateEan13(item.text);
      if (!v.ok) return v;
      const bars = ean13Modules(v.digits);
      /* 좌 조용영역 11 + 95 + 우 조용영역 7 = 113 모듈 */
      const bits = new Array(11).fill(0).concat(bars, new Array(7).fill(0));
      return { ok: true, kind: 'barcode', fmt: 'ean13', bits, modules: bits.length, ratio: 113 / 76, human: v.digits, humanMain: `${v.digits[0]}  ${v.digits.slice(1, 7)}  ${v.digits.slice(7)}`, text: v.digits };
    }
    const v = validateCode128(item.text);
    if (!v.ok) return v;
    const bars = code128Modules(v.text);
    /* 좌우 조용영역 10 + start 11 + data 11N + check 11 + stop 13 = 55 + 11N */
    const bits = new Array(10).fill(0).concat(bars, new Array(10).fill(0));
    return { ok: true, kind: 'barcode', fmt: 'code128', bits, modules: bits.length, ratio: bits.length / 76, human: v.text, humanMain: v.text, text: v.text };
  }
  return { ok: false, error: '알 수 없는 코드 종류입니다.' };
}

/* 선택 테두리·히트테스트용 박스 비율 [가로/세로] — size 대비 (QR 1×1 · EAN-13 1.49×1 · CODE128 = 모듈/76) */
export function codeBoxRatio(item) {
  if (!item) return [1, 1];
  if (item.id === 'qr') return [1, 1];
  if (item.fmt === 'ean13') return [113 / 76, 1];
  const n = String(item.text || '').length;
  return [(55 + 11 * Math.max(0, Math.min(48, n))) / 76, 1];
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/* 실제 드로잉(px 단위) — cx, cy 중심 · size = 높이/한 변 */
function paintCode(ctx, built, cx, cy, size, rot, showText = true) {
  ctx.save();
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  if (built.kind === 'qr') {
    const n = built.count;
    const total = n + 8;                 /* 4 모듈 조용영역 */
    const side = Math.max(24, size);
    const cell = side / total;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-side / 2, -side / 2, side, side);
    ctx.fillStyle = '#000000';
    const x0 = -side / 2 + 4 * cell, y0 = -side / 2 + 4 * cell;
    for (let r = 0; r < n; r++) {
      const row = built.modules[r];
      for (let c = 0; c < n; c++) {
        if (!row[c]) continue;
        ctx.fillRect(x0 + c * cell, y0 + r * cell, cell + 0.45, cell + 0.45);
      }
    }
    /* 가는 흰 테두리(인쇄 시 이웃 색과 섞임 방지) */
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1, side * 0.012);
    ctx.strokeRect(-side / 2, -side / 2, side, side);
  } else {
    const ratio = built.ratio;
    const h = Math.max(20, size);
    const w = h * ratio;
    const pad = h * 0.035;
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, pad * 1.2);
    ctx.fill();
    const barH = showText ? h * 0.72 : h;
    const top = -h / 2;
    const mw = w / built.modules;
    ctx.fillStyle = '#000000';
    let i = 0;
    const bits = built.bits;
    while (i < bits.length) {
      if (!bits[i]) { i++; continue; }
      let j = i;
      while (j < bits.length && bits[j]) j++;
      ctx.fillRect(-w / 2 + i * mw, top, (j - i) * mw + 0.35, barH);
      i = j;
    }
    if (showText) {
      const txt = built.humanMain || built.human || '';
      const zoneTop = top + barH;
      const zoneH = h - barH;
      let fs = Math.round(Math.min(zoneH * 0.68, w * 0.16));
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.max(8, fs)}px "Helvetica Neue", Arial, "Pretendard Variable", sans-serif`;
      while (fs > 6 && ctx.measureText(txt).width > w * 0.98) { fs -= 1; ctx.font = `700 ${fs}px "Helvetica Neue", Arial, "Pretendard Variable", sans-serif`; }
      ctx.fillText(txt, 0, zoneTop + zoneH * 0.54);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
  }
  ctx.restore();
}

/* pop.js → stickers.js → drawSticker 가 호출하는 실제 캔버스 드로잉(저장·A4·일괄 포함) */
export function drawCodeItem(ctx, item, W, H) {
  const built = buildCode(item);
  if (!built.ok) return null;
  const unit = Math.min(W, H) / 1200;
  const size = Math.max(28, Number(item.size) || 220) * unit;
  const cx = (Number(item.x) || 0.5) * W;
  const cy = (Number(item.y) || 0.5) * H;
  const rot = ((Number(item.rot) || 0) * Math.PI) / 180;
  paintCode(ctx, built, cx, cy, size, rot, true);
  const ratio = built.kind === 'qr' ? 1 : built.ratio;
  return { cx, cy, size, box: [ratio, 1] };
}

/* 패널 미리보기 — 캔버스(가로×세로) 안에 꽉 차게 그린다. 결과 {ok,error} 반환 */
export function drawCodePreview(canvas, item) {
  if (!canvas) return { ok: false };
  const ctx = canvas.getContext('2d');
  const W = canvas.width || 640, H = canvas.height || 320;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  const built = buildCode(item);
  if (!built.ok) return built;
  if (built.kind === 'qr') {
    const side = Math.min(W, H) * 0.84;
    paintCode(ctx, built, W / 2, H / 2, side, 0, true);
  } else {
    const ratio = built.ratio;
    const h = Math.min(H * 0.78, (W * 0.92) / ratio);
    paintCode(ctx, built, W / 2, H / 2, h, 0, true);
  }
  return { ok: true, built };
}
