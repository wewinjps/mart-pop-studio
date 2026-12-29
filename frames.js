/* 마트팝 프로 — 프레임 틀(테두리 · 4계절 · 12개월 기념일) 벡터 아트 37종 + v3.6 무지·외각 전용 아트 3종 = 40종 (2026-12-30)
 *   · 외부 이미지 0% — Canvas 2D 벡터만으로 그립니다. 0원 · 저작권 위험 0% · 인쇄 선명도 100%.
 *   · 모든 틀 1200×1600 세로(A4 비율). 테두리 밴드는 6~10.5%(72~168px).
 *   · 중앙 안전 영역 = 가로 70%(180~1020) × 세로 68.75%(250~1350) — 글자·사진은 이 안에만 들어갑니다.
 *   · pop.js 의 L_frame 이 paintFrame() 으로 테두리를 먼저 그리고, 안전 영역 안에 글자를 얹습니다.
 *   · v3.6: pl_hairline · pl_logoline · pl_arch — 가운데 100% 무지(종이)인 외각 전용 아트(장식은 밴드 168px 이내).
 */

export const SAFE = { l: 180, t: 250, r: 1020, b: 1350, w: 840, h: 1100 };
export const SAFE_PCT = { x: 0.15, y: 0.15625, w: 0.70, h: 0.6875 };

const TAU = Math.PI * 2;
const SANS = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

/* ───────── 색·기본 유틸 ───────── */
export function fade(hex, a) {
  let h = String(hex || '#000000').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${isFinite(r) ? r : 0},${isFinite(g) ? g : 0},${isFinite(b) ? b : 0},${Math.max(0, Math.min(1, a))})`;
}
function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}
function fillPage(ctx, W, H, color) { ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); }
function panel(ctx, W, H, paper, inset = 112, r = 26, stroke = null, lw = 2.5) {
  ctx.fillStyle = paper;
  rr(ctx, inset, inset, W - inset * 2, H - inset * 2, r);
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; rr(ctx, inset, inset, W - inset * 2, H - inset * 2, r); ctx.stroke(); }
}
function lineRect(ctx, x, y, w, h, r, color, lw) {
  ctx.strokeStyle = color; ctx.lineWidth = lw; rr(ctx, x, y, w, h, r); ctx.stroke();
}
function corners(ctx, W, H, fn) {
  [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(([x, y, sx, sy], i) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); fn(ctx, i); ctx.restore();
  });
}
function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/* ───────── 도형 프리미티브 ───────── */
function dot(ctx, cx, cy, r, color, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); ctx.restore();
}
function leafAt(ctx, x, y, len, wid, rot, fill, vein) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.22, -wid, len * 0.72, -wid, len, 0);
  ctx.bezierCurveTo(len * 0.72, wid, len * 0.22, wid, 0, 0);
  ctx.fillStyle = fill; ctx.fill();
  if (vein) {
    ctx.strokeStyle = vein; ctx.lineWidth = Math.max(1.4, len * 0.028); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(len * 0.06, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
  }
  ctx.restore();
}
function blossom(ctx, cx, cy, R, petal, center, rot = 0, n = 5, shape = 'round') {
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot + (i * TAU) / n);
    ctx.beginPath();
    if (shape === 'narrow') ctx.ellipse(R * 0.64, 0, R * 0.50, R * 0.20, 0, 0, TAU);
    else ctx.ellipse(R * 0.60, 0, R * 0.46, R * 0.32, 0, 0, TAU);
    ctx.fillStyle = petal; ctx.fill();
    ctx.restore();
  }
  if (center) dot(ctx, cx, cy, R * 0.26, center);
}
function star(ctx, cx, cy, R, r, n, rot, fill) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rad = i % 2 ? r : R;
    const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function sparkle(ctx, cx, cy, r, color, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 ? r * 0.22 : r;
    const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function heart(ctx, cx, cy, r, fill, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(r / 20, r / 20);
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-30, -8, -16, -26, 0, -10);
  ctx.bezierCurveTo(16, -26, 30, -8, 0, 12); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
}
function snowflake(ctx, cx, cy, R, color, lw) {
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R); ctx.stroke();
    for (const [d, ln] of [[0.46, 0.30], [0.72, 0.20]]) {
      const by = -R * d;
      for (const s of [-1, 1]) {
        const ang = -Math.PI / 2 + s * 0.62;
        ctx.beginPath(); ctx.moveTo(0, by);
        ctx.lineTo(Math.cos(ang) * R * ln, by + Math.sin(ang) * R * ln + R * ln * 0.55); ctx.stroke();
      }
    }
    ctx.restore();
  }
  dot(ctx, cx, cy, Math.max(1.6, lw * 0.6), color);
  ctx.restore();
}
function waveLine(ctx, x0, x1, y, amp, len, color, lw, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 4) {
    const yy = y + Math.sin((x / len) * TAU) * amp;
    x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
  }
  ctx.stroke(); ctx.restore();
}
function wheatEar(ctx, x, y, len, rot, color, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, len * 0.026); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.10, len, -len * 0.22); ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const t = 0.40 + i * 0.10;
    const px = len * t, py = -len * 0.22 * t * t * 1.6;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(px, py); ctx.rotate(s * 0.52 - 0.16);
      ctx.beginPath(); ctx.ellipse(len * 0.055, 0, len * 0.075, len * 0.028, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
function firSprig(ctx, x, y, len, rot, color, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, len * 0.024); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  ctx.lineWidth = Math.max(1.6, len * 0.018);
  for (let i = 1; i <= 9; i++) {
    const t = i / 10, px = len * t, l = len * 0.30 * (1.1 - t * 0.55);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px + l * 0.55, s * l); ctx.stroke();
    }
  }
  ctx.restore();
}
function palmFrond(ctx, x, y, len, rot, color, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(2.5, len * 0.03); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.22, len, -len * 0.06); ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 1; i <= 11; i++) {
    const t = i / 12;
    const px = len * t, py = -len * 0.22 * 2 * t * (1 - t) * 0.7;
    const l = len * 0.34 * (1 - t * 0.55);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(px, py); ctx.rotate(s * 0.95); ctx.beginPath();
      ctx.ellipse(0, s * l * 0.5, l * 0.5, l * 0.12, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}
function ribbonBow(ctx, x, y, s, fill, dark, stroke) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = dark;
  for (const sg of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sg * 2 * s, 8 * s);
    ctx.lineTo(sg * 26 * s, 68 * s); ctx.lineTo(sg * 12 * s, 58 * s);
    ctx.lineTo(sg * 4 * s, 70 * s); ctx.lineTo(sg * 1 * s, 14 * s); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = fill; ctx.strokeStyle = stroke || dark; ctx.lineWidth = Math.max(1.5, 2 * s);
  for (const sg of [-1, 1]) {
    ctx.save(); ctx.rotate(sg * 0.55); ctx.beginPath();
    ctx.ellipse(sg * 25 * s, 0, 25 * s, 13 * s, 0, 0, TAU); ctx.fill(); if (stroke) ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 8.5 * s, 0, TAU); ctx.fillStyle = dark; ctx.fill();
  ctx.restore();
}
function archPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, Math.PI * 1.5, Math.PI * 2);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}
function hLine(ctx, x1, x2, y, color, lw, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.restore();
}
function ornamentRule(ctx, cx, y, hw, color, a = 0.8) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - hw, y); ctx.lineTo(cx - 18, y); ctx.moveTo(cx + 18, y); ctx.lineTo(cx + hw, y); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(cx, y - 7); ctx.lineTo(cx + 7, y); ctx.lineTo(cx, y + 7); ctx.lineTo(cx - 7, y); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function topOrnament(ctx, W, y, color, a = 0.85) {
  ornamentRule(ctx, W / 2, y, 70, color, a);
}
/* 한글 자모 패턴(한글날) */
function jamoPattern(ctx, W, H, colorA, colorB, alphaA, alphaB) {
  const chars = ['ㅎ', 'ㄱ', 'ㄴ', 'ㄷ', 'ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅁ', 'ㅅ', 'ㅇ', 'ㄹ', 'ㅂ', 'ㅈ'];
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 34px ${SANS}`;
  let n = 0;
  for (let y = 26; y < H; y += 66) {
    for (let x = 26; x < W; x += 72) {
      ctx.globalAlpha = n % 5 === 0 ? alphaB : alphaA;
      ctx.fillStyle = n % 5 === 0 ? colorB : colorA;
      ctx.fillText(chars[n % chars.length], x + ((Math.floor(y / 66) % 2) * 36), y);
      n++;
    }
  }
  ctx.restore();
}

/* ════════════════════════════════════════════════════════════════════
 *  A. 세련된 A4 이미지 테두리 연출 틀 10종  (frame key: botanical … ink)
 * ════════════════════════════════════════════════════════════════════ */

function fBotanical(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 베이지 린넨 결
  ctx.save(); ctx.globalAlpha = 0.16; ctx.strokeStyle = p.band2; ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  panel(ctx, W, H, p.paper, 112, 28, fade(p.band2, 0.85), 2.5);
  lineRect(ctx, 132, 132, W - 264, H - 264, 16, fade(p.band2, 0.5), 1.5);
  corners(ctx, W, H, (c) => {
    c.strokeStyle = p.band2; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(14, 236); c.quadraticCurveTo(34, 132, 178, 26); c.stroke();
    leafAt(c, 30, 206, 104, 34, -0.58, '#8FAE8B', fade('#4E6B52', 0.85));
    leafAt(c, 82, 166, 108, 34, -1.04, '#6E9070', fade('#3F5C46', 0.85));
    leafAt(c, 52, 142, 92, 30, 0.30, '#A9C2A4', fade('#5E7A60', 0.8));
    leafAt(c, 118, 108, 96, 30, -0.44, '#7F9E7C', fade('#4E6B52', 0.85));
    leafAt(c, 140, 62, 88, 28, 0.06, '#B7CDB0', fade('#5E7A60', 0.8));
    leafAt(c, 30, 96, 78, 24, -1.22, '#93B190', fade('#4E6B52', 0.8));
    dot(c, 150, 92, 7, '#C9B27C'); dot(c, 166, 112, 5, '#C9B27C'); dot(c, 126, 132, 5, '#C9B27C');
  });
  topOrnament(ctx, W, 62, p.band2, 0.7);
}

function fMarket(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  panel(ctx, W, H, p.paper, 112, 28, p.band2, 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 18, fade(p.band2, 0.45), 1.5);
  corners(ctx, W, H, (c) => {
    c.lineJoin = 'round'; c.lineCap = 'round';
    // 토마토 라인
    c.beginPath(); c.arc(88, 88, 42, 0, TAU); c.fillStyle = '#F7D4C8'; c.fill(); c.strokeStyle = p.band2; c.lineWidth = 5; c.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55;
      leafAt(c, 88, 50, 26, 8, a, p.band2, null);
    }
    c.beginPath(); c.moveTo(88, 46); c.lineTo(90, 26); c.stroke();
    c.beginPath(); c.arc(72, 76, 16, Math.PI * 1.05, Math.PI * 1.55); c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.stroke();
    // 당근 라인
    c.save(); c.translate(134, 128); c.rotate(0.58);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(92, -17); c.quadraticCurveTo(110, 0, 92, 17); c.closePath();
    c.fillStyle = '#F8C08F'; c.fill(); c.strokeStyle = p.band2; c.lineWidth = 5; c.stroke();
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(26, -12); c.lineTo(30, 2); c.moveTo(50, -14); c.lineTo(54, 0); c.stroke();
    for (let i = 0; i < 3; i++) leafAt(c, 0, 0, 34, 9, -0.5 + i * 0.5 + Math.PI, '#8FBF8F', null);
    c.restore();
    leafAt(c, 26, 176, 86, 26, -0.82, '#9CC79C', p.band2);
    leafAt(c, 42, 206, 70, 22, -0.35, '#7FB47F', p.band2);
    dot(c, 168, 42, 5, p.band2, 0.5); dot(c, 190, 64, 4, p.band2, 0.45);
  });
  topOrnament(ctx, W, 58, p.band2, 0.75);
}

function fGold(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  const gold = p.band2;
  // 샴페인 골드 이중 라인 (밴드 안)
  lineRect(ctx, 26, 26, W - 52, H - 52, 10, fade(gold, 0.95), 2.5);
  lineRect(ctx, 42, 42, W - 84, H - 84, 6, fade(gold, 0.7), 1.2);
  panel(ctx, W, H, p.paper, 118, 20, fade(gold, 0.9), 2.5);
  lineRect(ctx, 136, 136, W - 272, H - 272, 10, fade(gold, 0.65), 1.2);
  corners(ctx, W, H, (c) => {
    c.strokeStyle = gold; c.lineWidth = 3; c.lineJoin = 'miter';
    c.beginPath(); c.moveTo(26, 208); c.lineTo(26, 74); c.lineTo(74, 26); c.lineTo(208, 26); c.stroke();
    c.lineWidth = 1.4; c.beginPath(); c.moveTo(42, 196); c.lineTo(42, 80); c.lineTo(80, 42); c.lineTo(196, 42); c.stroke();
    // 코너 다이아몬드
    c.fillStyle = gold; c.beginPath(); c.moveTo(58, 46); c.lineTo(70, 58); c.lineTo(58, 70); c.lineTo(46, 58); c.closePath(); c.fill();
    c.fillStyle = p.band; c.beginPath(); c.moveTo(58, 52); c.lineTo(64, 58); c.lineTo(58, 64); c.lineTo(52, 58); c.closePath(); c.fill();
  });
  // 상·하단 중앙 골드 장식
  topOrnament(ctx, W, 28, gold, 0.9);
  ornamentRule(ctx, W / 2, H - 28, 70, gold, 0.9);
}

function fKraft(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 크라프트 종이 결(잔점)
  const rnd = lcg(20261230);
  ctx.save();
  for (let i = 0; i < 420; i++) {
    ctx.globalAlpha = 0.16 + rnd() * 0.2;
    ctx.fillStyle = rnd() > 0.5 ? '#A9855B' : '#F3E3C8';
    const x = rnd() * W, y = rnd() * H, r = 1 + rnd() * 2.4;
    ctx.fillRect(x, y, r, r * (1 + rnd() * 2));
  }
  ctx.restore();
  panel(ctx, W, H, p.paper, 112, 24, p.band2, 2.5);
  ctx.save(); ctx.setLineDash([11, 9]); lineRect(ctx, 132, 132, W - 264, H - 264, 14, fade(p.band2, 0.85), 2.5); ctx.restore();
  corners(ctx, W, H, (c) => {
    wheatEar(c, 26, 236, 206, -1.05, '#7A5A34', 0.95);
    wheatEar(c, 58, 244, 176, -1.28, '#A9855B', 0.9);
    wheatEar(c, 20, 176, 132, -0.78, '#8B6A42', 0.85);
    dot(c, 124, 68, 4.5, '#7A5A34', 0.8); dot(c, 146, 40, 4.5, '#7A5A34', 0.8);
  });
  topOrnament(ctx, W, 60, p.band2, 0.8);
}

function fOcean(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 상·하단 아쿠아 물결
  for (let i = 0; i < 3; i++) {
    waveLine(ctx, -20, W + 20, 34 + i * 27, 11, 120, ['#2E86AB', '#6FC3D9', '#BFE8F2'][i], 5 - i, [0.95, 0.75, 0.5][i]);
    waveLine(ctx, -20, W + 20, H - 34 - i * 27, 11, 120, ['#2E86AB', '#6FC3D9', '#BFE8F2'][i], 5 - i, [0.95, 0.75, 0.5][i]);
  }
  panel(ctx, W, H, p.paper, 118, 30, p.band2, 3);
  lineRect(ctx, 136, 136, W - 272, H - 272, 20, fade(p.band2, 0.45), 1.5);
  corners(ctx, W, H, (c) => {
    // 물풍선(버블) 코너
    [[74, 74, 26], [118, 44, 14], [44, 122, 12], [104, 102, 8], [150, 80, 6]].forEach(([x, y, r]) => {
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = fade('#9FE0EE', 0.92); c.lineWidth = 3.5; c.stroke();
      c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, TAU); c.fillStyle = '#E6FAFF'; c.fill();
    });
    // 파도 컬
    c.strokeStyle = '#9FE0EE'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(20, 168); c.bezierCurveTo(60, 150, 96, 168, 92, 196); c.bezierCurveTo(88, 216, 60, 220, 54, 202); c.stroke();
  });
  ornamentRule(ctx, W / 2, H - 138, 54, fade(p.band2, 0.9), 0.9);
}

function fButcher(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 크림 미세 핀스트라이프
  ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = '#F7E9D7';
  for (let x = 0; x < W; x += 18) ctx.fillRect(x, 0, 4, H);
  ctx.restore();
  panel(ctx, W, H, p.paper, 110, 14, p.band, 3);
  lineRect(ctx, 126, 126, W - 252, H - 252, 8, fade(p.accent2, 0.85), 1.5);
  corners(ctx, W, H, (c) => {
    // 마블 코너 엠블럼 — 이중 링 + 다이아
    c.strokeStyle = '#F7E9D7'; c.lineWidth = 4;
    c.beginPath(); c.arc(92, 92, 58, 0, TAU); c.stroke();
    c.strokeStyle = p.accent2; c.lineWidth = 2.2;
    c.beginPath(); c.arc(92, 92, 44, 0, TAU); c.stroke();
    c.fillStyle = '#F7E9D7'; c.beginPath(); c.moveTo(92, 68); c.lineTo(116, 92); c.lineTo(92, 116); c.lineTo(68, 92); c.closePath(); c.fill();
    c.fillStyle = p.band; c.beginPath(); c.moveTo(92, 80); c.lineTo(104, 92); c.lineTo(92, 104); c.lineTo(80, 92); c.closePath(); c.fill();
    c.strokeStyle = '#F7E9D7'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(164, 82); c.lineTo(184, 82); c.moveTo(174, 72); c.lineTo(174, 92); c.stroke();
  });
  // 상·하단 중앙 엠블럼
  [56, H - 56].forEach((cy) => {
    ctx.strokeStyle = '#F7E9D7'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(W / 2, cy, 22, 0, TAU); ctx.stroke();
    ctx.fillStyle = p.accent2; ctx.beginPath(); ctx.moveTo(W / 2, cy - 10); ctx.lineTo(W / 2 + 10, cy); ctx.lineTo(W / 2, cy + 10); ctx.lineTo(W / 2 - 10, cy); ctx.closePath(); ctx.fill();
  });
}

function fDaisy(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 도트 테두리 (밴드 안쪽)
  ctx.save(); ctx.fillStyle = fade('#E0A93A', 0.65);
  for (let x = 22; x < W; x += 28) { dot(ctx, x, 88, 2.6, '#E0A93A', 0.6); dot(ctx, x, H - 88, 2.6, '#E0A93A', 0.6); }
  for (let y = 22; y < H; y += 28) { dot(ctx, 88, y, 2.6, '#E0A93A', 0.6); dot(ctx, W - 88, y, 2.6, '#E0A93A', 0.6); }
  ctx.restore();
  panel(ctx, W, H, p.paper, 112, 30, fade('#E9C25A', 0.95), 2.5);
  corners(ctx, W, H, (c) => {
    const daisy = (cx, cy, R) => {
      for (let i = 0; i < 12; i++) {
        c.save(); c.translate(cx, cy); c.rotate((i * TAU) / 12);
        c.beginPath(); c.ellipse(R * 0.62, 0, R * 0.40, R * 0.15, 0, 0, TAU);
        c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = fade('#E3B54C', 0.8); c.lineWidth = 1.4; c.stroke(); c.restore();
      }
      dot(c, cx, cy, R * 0.27, '#F4C34F');
      for (let i = 0; i < 6; i++) dot(c, cx + Math.cos(i * 1.05) * R * 0.13, cy + Math.sin(i * 1.05) * R * 0.13, 1.6, '#B8821F');
    };
    daisy(86, 92, 54); daisy(152, 42, 28);
    leafAt(c, 22, 160, 74, 22, -0.75, '#A8C39A', '#7FA372');
    leafAt(c, 96, 150, 62, 18, -0.25, '#BCD3AE', '#7FA372');
    dot(c, 140, 118, 4, '#E9C25A'); dot(c, 162, 138, 3, '#E9C25A');
  });
  topOrnament(ctx, W, 58, '#E2B44A', 0.85);
}

function fArch(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 아치 윈도우 — 얇은 이중 아치 라인
  archPath(ctx, 62, 54, W - 124, H - 112, 314);
  ctx.fillStyle = p.paper; ctx.fill();
  ctx.strokeStyle = p.band2; ctx.lineWidth = 3; ctx.stroke();
  archPath(ctx, 80, 72, W - 160, H - 148, 298);
  ctx.strokeStyle = fade(p.band2, 0.55); ctx.lineWidth = 1.4; ctx.stroke();
  // 바닥 기준선
  hLine(ctx, 62, W - 62, H - 58, p.band2, 2.5, 0.9);
  hLine(ctx, 40, W - 40, H - 42, fade(p.band2, 0.5), 1.2, 0.8);
  // 아치 꼭대기 다이아 + 좌우 세리프 점
  sparkle(ctx, W / 2, 96, 15, p.band2, 0.95);
  dot(ctx, W / 2 - 26, 96, 3, p.band2, 0.8); dot(ctx, W / 2 + 26, 96, 3, p.band2, 0.8);
  // 세로 변 장식 눈금
  for (let y = 620; y <= 980; y += 40) { dot(ctx, 52, y, 2.2, fade(p.band2, 0.6)); dot(ctx, W - 52, y, 2.2, fade(p.band2, 0.6)); }
  hLine(ctx, 110, 230, 124, p.band2, 1.5, 0.6);
  hLine(ctx, W - 230, W - 110, 124, p.band2, 1.5, 0.6);
  ornamentRule(ctx, W / 2, H - 98, 90, p.band2, 0.7);
}

function fScandi(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 기하학 블록 보더 — 반원 아치 패턴 (top/bottom) + 사이드 블록
  const cols = ['#C96F4A', '#E8CFAE', '#8A9A5B', '#FFF6E8'];
  for (let i = 0; i < 10; i++) {
    const cx = 60 + i * 120, c = cols[i % 4];
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, 0, 96, 0, Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, H, 96, Math.PI, TAU); ctx.fill();
  }
  for (let i = 0; i < 13; i++) {
    const cy = 60 + i * 120, c = cols[(i + 1) % 4];
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, cy, 96, -Math.PI / 2, Math.PI / 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W, cy, 96, Math.PI / 2, Math.PI * 1.5); ctx.fill();
  }
  panel(ctx, W, H, p.paper, 112, 36, p.band, 3.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 26, fade(p.accent2, 0.55), 1.6);
  corners(ctx, W, H, (c) => {
    c.fillStyle = '#C96F4A'; c.beginPath(); c.arc(0, 0, 104, 0, Math.PI / 2); c.fill();
    c.fillStyle = '#FFF6E8'; c.beginPath(); c.arc(0, 0, 62, 0, Math.PI / 2); c.fill();
    c.fillStyle = '#8A9A5B'; c.beginPath(); c.arc(0, 0, 32, 0, Math.PI / 2); c.fill();
    dot(c, 150, 44, 7, '#C96F4A', 0.9); dot(c, 44, 150, 7, '#8A9A5B', 0.9); dot(c, 150, 150, 5, '#E3B063', 0.9);
  });
}

function fInk(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 먹색 붓터치 사각 액자 — 손으로 그은 듯 살짝 어긋난 2겹 스트로크
  const ink = '#22252A';
  const side = (x1, y1, x2, y2, bx, by, lw, a) => {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + bx, (y1 + y2) / 2 + by, x2, y2); ctx.stroke();
    ctx.restore();
  };
  side(46, 52, W - 44, 42, 0, -7, 15, 0.9);
  side(30, 66, 40, H - 58, -6, 0, 13, 0.86);
  side(52, H - 40, W - 50, H - 48, 0, 6, 15, 0.9);
  side(W - 38, 58, W - 46, H - 56, 6, 0, 13, 0.86);
  side(72, 76, W - 72, 68, 0, -4, 3.5, 0.7);
  side(60, 84, 66, H - 80, -3, 0, 3.5, 0.7);
  side(78, H - 68, W - 74, H - 74, 0, 4, 3.5, 0.7);
  side(W - 62, 82, W - 68, H - 80, 3, 0, 3.5, 0.7);
  // 종이 패널(액자 안쪽은 그대로 밝게)
  panel(ctx, W, H, p.paper, 104, 10, fade(p.accent2, 0.25), 1.2);
  // 우하단 낙관(붉은 인장)
  const sx = W - 172, sy = H - 176;
  ctx.fillStyle = '#B23A2C'; rr(ctx, sx, sy, 92, 92, 10); ctx.fill();
  ctx.strokeStyle = '#FCFAF4'; ctx.lineWidth = 4; rr(ctx, sx + 12, sy + 12, 68, 68, 4); ctx.stroke();
  ctx.fillStyle = '#FCFAF4'; ctx.fillRect(sx + 42, sy + 24, 8, 22); ctx.fillRect(sx + 26, sy + 50, 40, 8); ctx.fillRect(sx + 42, sy + 62, 8, 12);
  // 좌상단 먹 잎 한 가지
  corners(ctx, W, H, (c, i) => {
    if (i !== 0) return;
    c.strokeStyle = ink; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(96, 210); c.quadraticCurveTo(130, 150, 196, 106); c.stroke();
    leafAt(c, 128, 164, 60, 18, -0.75, fade(ink, 0.88), '#FCFAF4');
    leafAt(c, 164, 130, 54, 16, -0.34, fade(ink, 0.72), '#FCFAF4');
  });
}

/* ════════════════════════════════════════════════════════════════════
 *  B. 4계절 감성 틀 4종 (frame key: spring / summer / autumn / winter)
 * ════════════════════════════════════════════════════════════════════ */

function fSpring(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#FDE6EE'); g.addColorStop(0.5, '#FFF3F7'); g.addColorStop(1, '#FCE9F0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  panel(ctx, W, H, p.paper, 110, 32, fade('#E7A6B8', 0.9), 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 22, fade('#E7A6B8', 0.5), 1.4);
  corners(ctx, W, H, (c) => {
    c.strokeStyle = '#8A5A4A'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(6, 236); c.quadraticCurveTo(60, 104, 196, 36); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(58, 170); c.quadraticCurveTo(104, 132, 112, 84); c.stroke();
    const bl = (x, y, R, r) => {
      for (let i = 0; i < 5; i++) {
        c.save(); c.translate(x, y); c.rotate(r + i * 1.2566);
        c.beginPath(); c.ellipse(R * 0.58, 0, R * 0.46, R * 0.34, 0, 0, TAU);
        c.fillStyle = '#F7C3D1'; c.fill();
        c.beginPath(); c.ellipse(R * 0.62, 0, R * 0.28, R * 0.20, 0, 0, TAU); c.fillStyle = '#FDDFE7'; c.fill();
        c.restore();
      }
      dot(c, x, y, R * 0.20, '#E8849E');
    };
    bl(88, 92, 34, 0.3); bl(162, 54, 24, 0.8); bl(48, 166, 26, 1.2); bl(146, 120, 20, 0.1);
    dot(c, 118, 64, 6, '#F4A9BC'); dot(c, 26, 118, 5, '#F4A9BC'); dot(c, 186, 96, 5, '#FBD3DD');
    // 흩날리는 꽃잎
    [[150, 200, 0.5], [96, 232, -0.4], [200, 162, 0.9]].forEach(([x, y, r]) => {
      c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.ellipse(0, 0, 9, 4.5, 0, 0, TAU); c.fillStyle = '#F9C7D4'; c.fill(); c.restore();
    });
  });
  // 상단 꽃잎 산들바람
  waveLine(ctx, 320, 880, 42, 8, 140, '#F2B7C8', 3, 0.8);
  for (let i = 0; i < 7; i++) {
    const x = 350 + i * 78, y = 44 + (i % 2 ? 12 : -4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.5 + i); ctx.beginPath(); ctx.ellipse(0, 0, 8, 4, 0, 0, TAU); ctx.fillStyle = '#F7C3D1'; ctx.fill(); ctx.restore();
  }
}

function fSummer(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#C9F0EC'); g.addColorStop(0.5, '#E7FAF8'); g.addColorStop(1, '#CFF1EE');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2; i++) {
    waveLine(ctx, -20, W + 20, 30 + i * 30, 10, 130, i ? '#7FCBC4' : '#2E9E9A', i ? 4 : 5, i ? 0.75 : 0.9);
    waveLine(ctx, -20, W + 20, H - 30 - i * 30, 10, 130, i ? '#7FCBC4' : '#2E9E9A', i ? 4 : 5, i ? 0.75 : 0.9);
  }
  panel(ctx, W, H, p.paper, 112, 32, '#2E9E9A', 3);
  lineRect(ctx, 132, 132, W - 264, H - 264, 22, fade('#2E9E9A', 0.45), 1.4);
  const citrus = (c, cx, cy, R, rind, flesh, seg) => {
    dot(c, cx, cy, R, rind);
    dot(c, cx, cy, R * 0.82, '#FFFDF0');
    dot(c, cx, cy, R * 0.74, flesh);
    c.save(); c.translate(cx, cy); c.strokeStyle = '#FFFDF0'; c.lineWidth = 3;
    for (let i = 0; i < seg; i++) {
      const a = (i * TAU) / seg;
      c.beginPath(); c.moveTo(Math.cos(a) * R * 0.16, Math.sin(a) * R * 0.16); c.lineTo(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72); c.stroke();
    }
    c.restore(); dot(c, cx, cy, R * 0.13, '#FFFDF0');
  };
  corners(ctx, W, H, (c) => {
    citrus(c, 84, 86, 50, '#F2C230', '#FBE79B', 8);
    citrus(c, 152, 44, 28, '#8FCB54', '#DCEFAC', 7);
    leafAt(c, 22, 158, 78, 24, -0.8, '#5FB38A', '#2E8B66');
    leafAt(c, 62, 152, 66, 20, -0.35, '#8FD0AE', '#2E8B66');
    dot(c, 130, 130, 5, '#7FCBC4', 0.9); dot(c, 160, 110, 3.5, '#7FCBC4', 0.8); dot(c, 180, 150, 4, '#7FCBC4', 0.7);
  });
  ornamentRule(ctx, W / 2, 60, 60, '#2E9E9A', 0.8);
}

function fAutumn(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 밴드 옅은 결
  ctx.save(); ctx.globalAlpha = 0.14; ctx.strokeStyle = '#B5651D'; ctx.lineWidth = 1.2;
  for (let x = 0; x < W; x += 22) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 60, H); ctx.stroke(); }
  ctx.restore();
  panel(ctx, W, H, p.paper, 112, 28, '#B5651D', 2.5);
  lineRect(ctx, 132, 132, W - 264, H - 264, 18, fade('#B5651D', 0.45), 1.4);
  const maple = (c, cx, cy, R, rot, fill) => {
    c.save(); c.translate(cx, cy); c.rotate(rot);
    star(c, 0, 0, R, R * 0.46, 5, -Math.PI / 2, fill);
    c.strokeStyle = '#6B3A12'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, R * 0.4); c.lineTo(0, R * 1.15); c.stroke();
    c.restore();
  };
  corners(ctx, W, H, (c) => {
    maple(c, 86, 92, 58, 0.35, '#C1440E');
    maple(c, 152, 44, 30, -0.5, '#E8A33D');
    maple(c, 42, 168, 30, 1.1, '#D97B29');
    // 도토리
    c.save(); c.translate(118, 154); c.rotate(0.5);
    c.beginPath(); c.ellipse(0, 12, 16, 22, 0, 0, TAU); c.fillStyle = '#A9713C'; c.fill();
    c.beginPath(); c.ellipse(0, -4, 19, 11, 0, 0, TAU); c.fillStyle = '#7A5230'; c.fill();
    c.strokeStyle = '#6B3A12'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -14); c.lineTo(2, -26); c.stroke();
    c.restore();
    dot(c, 178, 96, 4.5, '#B5651D', 0.8); dot(c, 152, 126, 3.5, '#B5651D', 0.7);
  });
  ornamentRule(ctx, W / 2, 58, 62, '#B5651D', 0.8);
}

function fWinter(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#E6F1FA'); g.addColorStop(0.55, '#F5FAFF'); g.addColorStop(1, '#E4EFF9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rnd = lcg(1225);
  for (let i = 0; i < 60; i++) dot(ctx, rnd() * W, rnd() * H, 1.5 + rnd() * 3, '#FFFFFF', 0.7);
  panel(ctx, W, H, p.paper, 112, 30, '#9BBBDD', 2.5);
  lineRect(ctx, 132, 132, W - 264, H - 264, 20, fade('#9BBBDD', 0.45), 1.4);
  corners(ctx, W, H, (c) => {
    snowflake(c, 84, 88, 50, '#7FA9D4', 4.5);
    snowflake(c, 154, 46, 26, '#9FC0E0', 3.2);
    snowflake(c, 40, 166, 22, '#AFCBE6', 3);
    firSprig(c, 10, 238, 160, -1.12, '#6F95B8', 0.9);
    dot(c, 132, 132, 4, '#FFFFFF'); dot(c, 180, 86, 3, '#9FC0E0');
  });
  snowflake(ctx, W / 2, 58, 24, '#8FB3D9', 3);
}

/* ════════════════════════════════════════════════════════════════════
 *  C. 1~12월 대한민국 국경일 · 명절 · 대표 기념일 23종  (frame key: hl_*)
 * ════════════════════════════════════════════════════════════════════ */

/* 1월 — 신정 : 해돋이 골드 썬라이즈 */
function fNewyear(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0E1B45'); g.addColorStop(0.22, '#1B3573'); g.addColorStop(0.8, '#1B3573'); g.addColorStop(1, '#0E1B45');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 상단 해돋이 — 반원 태양 + 골드 광선
  ctx.save();
  ctx.strokeStyle = '#F0CF7A'; ctx.lineCap = 'round';
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI + (i / 20) * Math.PI;
    const r1 = 84, r2 = i % 2 ? 104 : 118;
    ctx.globalAlpha = i % 2 ? 0.55 : 0.9; ctx.lineWidth = i % 2 ? 3 : 5;
    ctx.beginPath(); ctx.moveTo(600 + Math.cos(a) * r1, 126 + Math.sin(a) * r1);
    ctx.lineTo(600 + Math.cos(a) * r2, 126 + Math.sin(a) * r2); ctx.stroke();
  }
  ctx.globalAlpha = 0.45; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(600, 126, 130, Math.PI, TAU); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(600, 126, 76, Math.PI, TAU); ctx.closePath();
  ctx.fillStyle = '#E8B84B'; ctx.fill();
  ctx.beginPath(); ctx.arc(600, 126, 58, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = '#F6D782'; ctx.fill();
  ctx.restore();
  // 하단 지평선 골드 아크
  for (let i = 0; i < 3; i++) waveLine(ctx, -20, W + 20, H - 84 + i * 26, 5, 200, '#D4A13A', 3, 0.55);
  panel(ctx, W, H, p.paper, 112, 26, '#D4A13A', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 18, fade('#D4A13A', 0.45), 1.4);
  corners(ctx, W, H, (c) => {
    sparkle(c, 74, 78, 26, '#F0CF7A'); sparkle(c, 138, 44, 13, '#F0CF7A', 0.9); sparkle(c, 40, 152, 11, '#E8B84B', 0.85);
    dot(c, 112, 56, 3, '#FFF3D0', 0.8); dot(c, 170, 96, 2.5, '#FFF3D0', 0.7);
  });
}

/* 1월 — 설날 : 전통 한지·단청 라인 + 매화·복주머니 */
function fSeollal(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 단청 라인 (골드·청·녹·연황)
  const cols = ['#D9B45C', '#3E7BA6', '#4F8A5B', '#E9D8A6'];
  for (let i = 0; i < 4; i++) {
    hLine(ctx, 0, W, 62 + i * 11, cols[i], 5, 0.9);
    hLine(ctx, 0, W, H - 62 - i * 11, cols[i], 5, 0.9);
    ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = cols[i]; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(62 + i * 11, 112); ctx.lineTo(62 + i * 11, H - 112); ctx.moveTo(W - 62 - i * 11, 112); ctx.lineTo(W - 62 - i * 11, H - 112); ctx.stroke(); ctx.restore();
  }
  panel(ctx, W, H, p.paper, 112, 18, '#D9B45C', 3);
  lineRect(ctx, 128, 128, W - 256, H - 256, 10, fade('#D9B45C', 0.6), 1.5);
  corners(ctx, W, H, (c) => {
    // 매화 가지
    c.strokeStyle = '#5A3A2A'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(4, 232); c.quadraticCurveTo(64, 118, 190, 34); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(74, 148); c.quadraticCurveTo(110, 120, 118, 74); c.stroke();
    blossom(c, 88, 92, 26, '#F8E9EC', '#B8323F', 0.2); blossom(c, 152, 52, 20, '#F3C4CE', '#B8323F', 0.6); blossom(c, 44, 158, 20, '#F8E9EC', '#B8323F', 1.1);
    dot(c, 122, 64, 5, '#C63B4B'); dot(c, 26, 110, 4.5, '#C63B4B'); dot(c, 178, 88, 3.5, '#E7C9CF');
    // 복주머니
    c.save(); c.translate(104, 150);
    c.fillStyle = '#B8323F'; c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(34, -30, 40, 10, 22, 32); c.bezierCurveTo(8, 46, -8, 46, -22, 32); c.bezierCurveTo(-40, 10, -34, -30, 0, -30); c.fill();
    c.fillStyle = '#D9B45C'; c.fillRect(-18, -36, 36, 9);
    dot(c, 0, 6, 9, '#D9B45C');
    c.strokeStyle = '#D9B45C'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -27); c.lineTo(-8, -44); c.moveTo(0, -27); c.lineTo(8, -44); c.stroke();
    c.restore();
  });
  topOrnament(ctx, W, 30, '#D9B45C', 0.95);
}

/* 2월 — 발렌타인데이 */
function fValentine(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  const rnd = lcg(214);
  for (let i = 0; i < 30; i++) heart(ctx, rnd() * W, rnd() * H, 8 + rnd() * 14, i % 2 ? '#E85D8A' : '#E2B267', 0.22);
  lineRect(ctx, 44, 44, W - 88, H - 88, 12, fade('#E2B267', 0.8), 2);
  panel(ctx, W, H, p.paper, 112, 28, '#E2B267', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 20, fade('#B02A52', 0.35), 1.4);
  corners(ctx, W, H, (c) => {
    ribbonBow(c, 92, 86, 1.35, '#E85D8A', '#B02A52', null);
    heart(c, 158, 42, 14, '#E2B267'); heart(c, 44, 160, 11, '#E85D8A');
    dot(c, 150, 130, 4.5, '#E2B267'); dot(c, 122, 162, 3.5, '#E2B267');
  });
  topOrnament(ctx, W, 56, '#E2B267', 0.9);
}

/* 2월 — 정월대보름 : 보름달·오곡 */
function fDaeboreum(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  const rnd = lcg(215);
  for (let i = 0; i < 46; i++) dot(ctx, rnd() * W, rnd() * H, 1 + rnd() * 2, '#F7E8B8', 0.35 + rnd() * 0.4);
  // 상단 보름달
  ctx.save();
  ctx.strokeStyle = '#E5C15E'; ctx.globalAlpha = 0.32; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(600, 62, 76, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(600, 62, 62, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = '#F2D48A'; ctx.beginPath(); ctx.arc(600, 62, 48, 0, TAU); ctx.fill();
  dot(ctx, 586, 52, 9, '#E2BD6B', 0.5); dot(ctx, 614, 74, 7, '#E2BD6B', 0.45); dot(ctx, 604, 44, 4, '#E2BD6B', 0.4);
  ctx.restore();
  waveLine(ctx, 120, 470, 106, 6, 140, '#E5C15E', 3, 0.5);
  waveLine(ctx, 730, 1080, 106, 6, 140, '#E5C15E', 3, 0.5);
  panel(ctx, W, H, p.paper, 112, 22, '#E5C15E', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 14, fade('#E5C15E', 0.55), 1.4);
  corners(ctx, W, H, (c) => {
    // 부럼(땅콩·호두) 라인 + 등불 점
    c.strokeStyle = '#D9A93C'; c.lineWidth = 4; c.fillStyle = 'rgba(229,193,94,0.18)';
    c.beginPath(); c.arc(74, 86, 22, 0, TAU); c.arc(104, 100, 24, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(96, 86, 5, 0, TAU); c.stroke();
    c.beginPath(); c.arc(70, 176, 26, 0, TAU); c.fill(); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(54, 176); c.quadraticCurveTo(70, 154, 86, 176); c.quadraticCurveTo(70, 198, 54, 176); c.stroke();
    dot(c, 160, 54, 5, '#E5C15E'); dot(c, 176, 82, 4, '#E5C15E'); dot(c, 140, 154, 4, '#E5C15E');
  });
  sparkle(ctx, 430, 60, 10, '#F2D48A', 0.9); sparkle(ctx, 770, 60, 10, '#F2D48A', 0.9);
}

/* 3월 — 삼일절 : 차분한 화이트 & 청홍 기하학 */
function fSamil(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  hLine(ctx, 0, W, 46, '#2A4A8C', 3, 0.85); hLine(ctx, 0, W, H - 46, '#2A4A8C', 3, 0.85);
  hLine(ctx, 0, W, 58, '#C74756', 2, 0.7); hLine(ctx, 0, W, H - 58, '#C74756', 2, 0.7);
  ctx.save(); ctx.strokeStyle = '#2A4A8C'; ctx.globalAlpha = 0.7; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(46, H); ctx.moveTo(W - 46, 0); ctx.lineTo(W - 46, H); ctx.stroke();
  ctx.strokeStyle = '#C74756'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(58, H); ctx.moveTo(W - 58, 0); ctx.lineTo(W - 58, H); ctx.stroke();
  ctx.restore();
  panel(ctx, W, H, p.paper, 112, 20, '#2A4A8C', 2.5);
  lineRect(ctx, 128, 128, W - 256, H - 256, 12, fade('#C74756', 0.55), 1.5);
  // 상단 태극 (작고 단정하게)
  const tx = 600, ty = 56, R = 30;
  ctx.save();
  ctx.beginPath(); ctx.arc(tx, ty, R, 0, TAU); ctx.fillStyle = '#C74756'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(tx, ty, R, 0, TAU); ctx.clip();
  ctx.fillStyle = '#23407A'; ctx.fillRect(tx - R, ty, R * 2, R);
  ctx.beginPath(); ctx.arc(tx - R / 2, ty, R / 2, 0, TAU); ctx.fillStyle = '#23407A'; ctx.fill();
  ctx.beginPath(); ctx.arc(tx + R / 2, ty, R / 2, 0, TAU); ctx.fillStyle = '#C74756'; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#2A4A8C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tx, ty, R + 6, 0, TAU); ctx.stroke();
  ctx.restore();
  // 사괘 — 네 모서리에 단정한 막대 3개씩 (건·곤·감·리)
  const trigram = (c, x, y, bars) => {
    c.save(); c.translate(x, y); c.rotate(-Math.PI / 4);
    bars.forEach((b, i) => {
      c.fillStyle = '#2A4A8C'; c.globalAlpha = 0.88;
      const yy = i * 14;
      if (b === 1) c.fillRect(-34, yy, 68, 8);
      else { c.fillRect(-34, yy, 27, 8); c.fillRect(7, yy, 27, 8); }
    });
    c.restore();
  };
  corners(ctx, W, H, (c, i) => {
    const sets = [[1, 1, 1], [0, 0, 0], [0, 1, 0], [1, 0, 1]];
    trigram(c, 128, 128, sets[i]);
    dot(c, 174, 128, 4, '#C74756', 0.8); dot(c, 128, 174, 4, '#C74756', 0.8);
  });
}

/* 3월 — 화이트데이 : 파스텔 스카이·화이트 리본·진주 도트 */
function fWhiteday(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#D6EBFA'); g.addColorStop(0.5, '#F3FAFF'); g.addColorStop(1, '#DCEFFC');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 진주 도트 테두리
  for (let x = 20; x < W; x += 24) { dot(ctx, x, 88, 3.2, '#FFFFFF', 0.95); dot(ctx, x, 88, 3.2, '#BBD9EE', 0.45); dot(ctx, x, H - 88, 3.2, '#FFFFFF', 0.95); }
  for (let y = 20; y < H; y += 24) { dot(ctx, 88, y, 3.2, '#FFFFFF', 0.95); dot(ctx, W - 88, y, 3.2, '#FFFFFF', 0.95); }
  panel(ctx, W, H, p.paper, 112, 32, '#8EC5E8', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 22, fade('#8EC5E8', 0.5), 1.4);
  corners(ctx, W, H, (c) => {
    ribbonBow(c, 92, 88, 1.35, '#FFFFFF', '#D6E9F7', '#8EC5E8');
    // 진주 목걸이
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = 30 + t * 140, y = 190 - Math.sin(t * Math.PI) * 46 - t * 40;
      dot(c, x, y, 7.5, '#BBD9EE'); dot(c, x - 1.5, y - 2, 5.5, '#FFFFFF');
    }
    sparkle(c, 160, 140, 6, '#BBD9EE'); sparkle(c, 40, 132, 5, '#BBD9EE');
  });
  for (let i = 0; i < 5; i++) { dot(ctx, 540 + i * 30, 56, 6 + (i === 2 ? 2 : 0), '#FFFFFF'); dot(ctx, 540 + i * 30, 57, 6, '#8EC5E8', 0.25); }
  sparkle(ctx, 470, 56, 8, '#FFFFFF', 0.95); sparkle(ctx, 730, 56, 8, '#FFFFFF', 0.95);
}

/* 4월 — 식목일·봄맞이 : 프레시 그린 새싹 라인 */
function fArbor(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  hLine(ctx, 0, W, 54, '#4E9A4E', 2.5, 0.6); hLine(ctx, 0, W, H - 54, '#4E9A4E', 2.5, 0.6);
  panel(ctx, W, H, p.paper, 112, 30, '#4E9A4E', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 22, fade('#4E9A4E', 0.45), 1.4);
  corners(ctx, W, H, (c) => {
    // 흙 둔덕
    c.fillStyle = '#C6D9AE'; c.beginPath(); c.ellipse(40, 196, 62, 20, -0.25, 0, TAU); c.fill();
    // 새싹 줄기
    c.strokeStyle = '#3F8A3F'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(40, 186); c.quadraticCurveTo(60, 130, 96, 96); c.stroke();
    leafAt(c, 62, 132, 62, 20, -1.05, '#5FAE55', '#2F7D32');
    leafAt(c, 82, 110, 56, 18, -0.25, '#8CC56A', '#2F7D32');
    leafAt(c, 30, 168, 46, 15, 0.9, '#9BD27A', '#2F7D32');
    // 빗방울
    [[148, 44, 8], [172, 84, 6], [126, 88, 6]].forEach(([x, y, r]) => {
      c.beginPath(); c.moveTo(x, y - r * 1.5); c.quadraticCurveTo(x + r, y, x, y + r); c.quadraticCurveTo(x - r, y, x, y - r * 1.5); c.fillStyle = '#7FC1E0'; c.fill();
    });
    // 작은 나무 라인
    c.strokeStyle = '#4E8A3E'; c.lineWidth = 3.5;
    c.beginPath(); c.arc(164, 148, 22, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(164, 170); c.lineTo(164, 196); c.stroke();
    dot(c, 60, 62, 4, '#8CC56A'); dot(c, 100, 44, 3.2, '#8CC56A');
  });
  ornamentRule(ctx, W / 2, 58, 56, '#4E9A4E', 0.8);
}

/* 5월 — 어린이날 : 옐로우·스카이 페넌트·별 */
function fChildren(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 페넌트 가랜드 (상·하단)
  const cols = ['#7FC4F0', '#FF8A7A', '#FFFFFF', '#FFC93C'];
  for (let i = 0; i < 15; i++) {
    for (const yy of [0, H]) {
      const sg = yy === 0 ? 1 : -1;
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath();
      ctx.moveTo(i * 84 - 8, yy); ctx.lineTo(i * 84 + 82, yy); ctx.lineTo(i * 84 + 37, yy + sg * 96); ctx.closePath(); ctx.fill();
    }
  }
  hLine(ctx, 0, W, 3, '#FFFFFF', 6, 0.9);
  // 사이드 별·도트
  const rnd = lcg(505);
  for (let i = 0; i < 26; i++) {
    const y = 130 + rnd() * (H - 260);
    for (const x of [40 + rnd() * 44, W - 40 - rnd() * 44]) {
      if (i % 3 === 0) star(ctx, x, y, 9, 4, 5, -Math.PI / 2, '#7FC4F0');
      else if (i % 3 === 1) dot(ctx, x, y, 4, '#FF8A7A', 0.85);
      else dot(ctx, x, y, 3.5, '#FFFFFF', 0.95);
    }
  }
  panel(ctx, W, H, p.paper, 112, 32, '#4AA3E0', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 22, fade('#4AA3E0', 0.42), 1.4);
  corners(ctx, W, H, (c) => {
    star(c, 86, 90, 50, 21, 5, -Math.PI / 2, '#FFC93C');
    star(c, 86, 90, 34, 14, 5, -Math.PI / 2, '#FFF2B0');
    star(c, 152, 46, 22, 9, 5, 0.4, '#FF8A7A');
    star(c, 44, 160, 18, 8, 5, 0.9, '#7FC4F0');
    dot(c, 126, 148, 6, '#FF8A7A'); dot(c, 174, 104, 5, '#7FC4F0'); dot(c, 142, 174, 4, '#FFC93C');
  });
  topOrnament(ctx, W, 58, '#4AA3E0', 0.8);
}

/* 5월 — 어버이날 : 카네이션 코랄레드·크림 보태니컬 */
function fParents(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  panel(ctx, W, H, p.paper, 112, 30, '#D97070', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 22, fade('#D97070', 0.45), 1.4);
  const carnation = (c, cx, cy, R) => {
    const tones = ['#D94852', '#E4575F', '#EE7B80', '#F59B9E'];
    for (let ring = 0; ring < 3; ring++) {
      const rr2 = R * (1 - ring * 0.28);
      for (let i = 0; i < 7; i++) {
        c.save(); c.translate(cx, cy); c.rotate((i * TAU) / 7 + ring * 0.45);
        c.beginPath(); c.ellipse(rr2 * 0.58, 0, rr2 * 0.48, rr2 * 0.34, 0, 0, TAU);
        c.fillStyle = tones[ring]; c.fill();
        c.restore();
      }
    }
    dot(c, cx, cy, R * 0.2, '#B8343C');
  };
  corners(ctx, W, H, (c) => {
    leafAt(c, 30, 150, 78, 22, -0.9, '#7FA87A', '#557C52');
    leafAt(c, 86, 150, 70, 20, -0.25, '#98BC90', '#557C52');
    leafAt(c, 116, 40, 54, 16, -0.6, '#7FA87A', '#557C52');
    carnation(c, 88, 96, 50); carnation(c, 152, 44, 28);
    dot(c, 160, 122, 4.5, '#E08A8A'); dot(c, 40, 198, 4, '#E08A8A');
  });
  topOrnament(ctx, W, 58, '#C93A45', 0.8);
}

/* 5월 — 스승의날 : 딥그린·골드 감사 리본 */
function fTeacher(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  lineRect(ctx, 30, 30, W - 60, H - 60, 10, fade('#C9A961', 0.85), 2.2);
  lineRect(ctx, 46, 46, W - 92, H - 92, 6, fade('#C9A961', 0.55), 1.2);
  panel(ctx, W, H, p.paper, 112, 22, '#C9A961', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 14, fade('#1F4D3A', 0.4), 1.4);
  corners(ctx, W, H, (c) => {
    ribbonBow(c, 90, 86, 1.3, '#C9A961', '#A5854A', '#7A6230');
    // 금빛 카네이션 라인
    c.strokeStyle = '#C9A961'; c.lineWidth = 3.2;
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9;
      c.beginPath(); c.ellipse(148 + Math.cos(a) * 17, 96 + Math.sin(a) * 17, 12, 6, a, 0, TAU); c.stroke();
    }
    dot(c, 148, 96, 6, '#C9A961');
    leafAt(c, 96, 158, 62, 18, -0.5, '#3E6E56', '#C9A961');
    sparkle(c, 160, 152, 12, '#C9A961'); sparkle(c, 46, 158, 8, '#E6D19A');
  });
  topOrnament(ctx, W, 56, '#C9A961', 0.95);
  ornamentRule(ctx, W / 2, H - 56, 60, '#C9A961', 0.9);
}

/* 6월 — 현충일 : 슬레이트 그레이·무궁화 라인 (엄숙·단정) */
function fMemorial(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  hLine(ctx, 0, W, 44, '#D9DCE1', 2, 0.6); hLine(ctx, 0, W, H - 44, '#D9DCE1', 2, 0.6);
  panel(ctx, W, H, p.paper, 112, 8, '#6A7078', 2);
  lineRect(ctx, 128, 128, W - 256, H - 256, 4, fade('#6A7078', 0.45), 1.2);
  // 상단 추모 리본 (검정)
  ctx.save();
  ctx.strokeStyle = '#3A3F46'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(566, 36); ctx.quadraticCurveTo(600, 62, 634, 36); ctx.stroke();
  ctx.fillStyle = '#3A3F46'; ctx.beginPath(); ctx.moveTo(600, 50); ctx.lineTo(586, 102); ctx.lineTo(600, 90); ctx.lineTo(614, 102); ctx.closePath(); ctx.fill();
  ctx.restore();
  corners(ctx, W, H, (c) => {
    // 무궁화 라인 (엷은 남회색)
    const hib = (cx, cy, R, rot) => {
      c.save(); c.translate(cx, cy); c.rotate(rot);
      c.strokeStyle = '#7C8591'; c.lineWidth = 3.6;
      for (let i = 0; i < 5; i++) {
        c.save(); c.rotate((i * TAU) / 5);
        c.beginPath(); c.moveTo(0, 0);
        c.bezierCurveTo(R * 0.55, -R * 0.62, R * 1.12, -R * 0.36, R, 0);
        c.bezierCurveTo(R * 1.12, R * 0.36, R * 0.55, R * 0.62, 0, 0);
        c.stroke(); c.restore();
      }
      c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(R * 0.5, 0); c.stroke();
      dot(c, R * 0.56, 0, 4, '#7C8591');
      c.restore();
    };
    hib(90, 92, 50, -0.2); hib(156, 44, 24, 0.5);
    dot(c, 152, 150, 3.5, '#8A929C'); dot(c, 42, 166, 3.5, '#8A929C');
  });
}

/* 6월 — 단오·초여름 : 수창포·에메랄드 한지 */
function fDano(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  ctx.save(); ctx.globalAlpha = 0.12; ctx.strokeStyle = '#9CC7A8'; ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  hLine(ctx, 0, W, 44, '#C9B37A', 2.5, 0.7); hLine(ctx, 0, W, H - 44, '#C9B37A', 2.5, 0.7);
  panel(ctx, W, H, p.paper, 112, 22, '#C9B37A', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 14, fade('#1F6B52', 0.4), 1.4);
  corners(ctx, W, H, (c) => {
    // 창포 잎 (칼 모양)
    const blade = (x, y, len, ang, col) => {
      c.save(); c.translate(x, y); c.rotate(ang);
      c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(len * 0.5, -14, len, 0); c.quadraticCurveTo(len * 0.5, 8, 0, 6); c.closePath();
      c.fillStyle = col; c.fill(); c.restore();
    };
    blade(30, 190, 150, -1.05, '#6BA98C'); blade(46, 200, 136, -0.82, '#8FBFA5'); blade(26, 170, 120, -1.28, '#4E8E72'); blade(70, 200, 100, -0.55, '#A6CFB9');
    // 붓꽃 한 송이
    c.save(); c.translate(128, 92);
    for (let i = 0; i < 3; i++) {
      c.save(); c.rotate((i * TAU) / 3 + 0.4);
      c.beginPath(); c.ellipse(0, -22, 11, 22, 0, 0, TAU); c.fillStyle = '#9B7FB5'; c.fill(); c.restore();
      c.save(); c.rotate((i * TAU) / 3 - 0.2); c.beginPath(); c.ellipse(14, 10, 7, 16, 0.8, 0, TAU); c.fillStyle = '#C3A6D8'; c.fill(); c.restore();
    }
    dot(c, 0, 0, 5, '#E9D8A6'); c.restore();
    // 부채
    c.save(); c.translate(150, 158); c.rotate(0.5);
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 46, -0.9, 0.9); c.closePath(); c.fillStyle = '#E9D8A6'; c.fill(); c.strokeStyle = '#1F6B52'; c.lineWidth = 3; c.stroke();
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * 0.36) * 44, Math.sin(i * 0.36) * 44); c.stroke(); }
    c.restore();
    dot(c, 60, 44, 4, '#C9B37A'); dot(c, 176, 50, 3.5, '#C9B37A');
  });
}

/* 7월 — 초복·중복 보양 : 한옥 격자 + 대나무·부채 */
function fBok(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 한옥 창살 격자
  ctx.save(); ctx.strokeStyle = '#8B5E34'; ctx.globalAlpha = 0.5; ctx.lineWidth = 3;
  for (let x = 0; x <= W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 112); ctx.moveTo(x, H - 112); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= 112; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(112, y); ctx.moveTo(W - 112, y); ctx.lineTo(W, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, H - y); ctx.lineTo(112, H - y); ctx.moveTo(W - 112, H - y); ctx.lineTo(W, H - y); ctx.stroke(); }
  for (let y = 112; y <= H - 112; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(112, y); ctx.moveTo(W - 112, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  panel(ctx, W, H, p.paper, 112, 14, '#8B5E34', 3);
  lineRect(ctx, 128, 128, W - 256, H - 256, 8, fade('#8B5E34', 0.5), 1.4);
  corners(ctx, W, H, (c) => {
    // 대나무 줄기
    const stalk = (x, col) => {
      c.fillStyle = col; c.fillRect(x, 0, 18, 236);
      c.strokeStyle = '#3E6B34'; c.lineWidth = 3;
      [54, 112, 170, 228].forEach((y) => { c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x + 20, y); c.stroke(); });
    };
    stalk(26, '#6E9B4E'); stalk(56, '#8AB867');
    leafAt(c, 44, 94, 70, 16, -0.5, '#4E7D3E', null); leafAt(c, 66, 64, 62, 14, -0.75, '#5F9048', null); leafAt(c, 74, 122, 56, 13, -0.15, '#4E7D3E', null);
    // 부채
    c.save(); c.translate(132, 132); c.rotate(-0.55);
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 52, -0.95, 0.95); c.closePath(); c.fillStyle = '#E8B05A'; c.fill(); c.strokeStyle = '#8B5E34'; c.lineWidth = 3; c.stroke();
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * 0.38) * 50, Math.sin(i * 0.38) * 50); c.stroke(); }
    c.restore();
    dot(c, 150, 44, 5, '#E8B05A'); dot(c, 176, 78, 4, '#8B5E34', 0.8);
  });
  topOrnament(ctx, W, 56, '#8B5E34', 0.85);
}

/* 8월 — 광복절 : 태극·무궁화 모던 미니멀 */
function fLiberation(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  hLine(ctx, 0, W, 46, '#1E4288', 3, 0.85); hLine(ctx, 0, W, H - 46, '#1E4288', 3, 0.85);
  hLine(ctx, 0, W, 60, '#C63B4B', 2, 0.65); hLine(ctx, 0, W, H - 60, '#C63B4B', 2, 0.65);
  panel(ctx, W, H, p.paper, 112, 20, '#1E4288', 2.5);
  lineRect(ctx, 128, 128, W - 256, H - 256, 12, fade('#C63B4B', 0.5), 1.5);
  // 상단 태극
  const tx = 600, ty = 58, R = 32;
  ctx.save();
  ctx.beginPath(); ctx.arc(tx, ty, R, 0, TAU); ctx.fillStyle = '#C63B4B'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(tx, ty, R, 0, TAU); ctx.clip();
  ctx.fillStyle = '#1E4288'; ctx.fillRect(tx - R, ty, R * 2, R);
  ctx.beginPath(); ctx.arc(tx - R / 2, ty, R / 2, 0, TAU); ctx.fillStyle = '#1E4288'; ctx.fill();
  ctx.beginPath(); ctx.arc(tx + R / 2, ty, R / 2, 0, TAU); ctx.fillStyle = '#C63B4B'; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#1E4288'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(tx, ty, R + 7, 0, TAU); ctx.stroke();
  ctx.restore();
  corners(ctx, W, H, (c) => {
    // 무궁화 모던 라인
    const hib = (cx, cy, R, rot, col) => {
      c.save(); c.translate(cx, cy); c.rotate(rot); c.strokeStyle = col; c.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        c.save(); c.rotate((i * TAU) / 5);
        c.beginPath(); c.ellipse(R * 0.6, 0, R * 0.48, R * 0.30, 0, 0, TAU); c.stroke(); c.restore();
      }
      dot(c, 0, 0, R * 0.16, col); c.restore();
    };
    hib(88, 90, 48, 0.2, '#1E4288'); hib(154, 44, 24, 0.9, '#C63B4B');
    // 태극 사괘 미니멀 막대
    c.save(); c.translate(140, 148); c.rotate(-Math.PI / 4); c.fillStyle = '#1E4288'; c.globalAlpha = 0.85;
    [0, 1, 2].forEach((i) => { if (i === 1) { c.fillRect(-30, i * 13, 24, 7); c.fillRect(6, i * 13, 24, 7); } else c.fillRect(-30, i * 13, 60, 7); });
    c.restore();
  });
}

/* 8월 — 말복·바캉스 : 시원한 서머 야자·웨이브 */
function fVacance(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0E90A8'); g.addColorStop(0.5, '#0C7A90'); g.addColorStop(1, '#0E90A8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2; i++) {
    waveLine(ctx, -20, W + 20, 52 + i * 30, 9, 150, i ? '#6FD3C7' : '#FFFFFF', i ? 4 : 4.5, i ? 0.8 : 0.55);
    waveLine(ctx, -20, W + 20, H - 52 - i * 30, 9, 150, i ? '#6FD3C7' : '#FFFFFF', i ? 4 : 4.5, i ? 0.8 : 0.55);
  }
  panel(ctx, W, H, p.paper, 112, 30, '#6FD3C7', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 20, fade('#0F8FA6', 0.35), 1.4);
  corners(ctx, W, H, (c) => {
    // 야자 잎 + 해
    palmFrond(c, 16, 196, 200, -1.18, '#0B5E70', 0.95);
    palmFrond(c, 14, 150, 176, -0.72, '#0E7D93', 0.9);
    palmFrond(c, 30, 216, 160, -1.42, '#148AA0', 0.9);
    dot(c, 132, 58, 30, '#F4C84B'); dot(c, 132, 58, 20, '#FBE08A');
    [[168, 112, 5], [60, 60, 4], [182, 60, 3.5]].forEach(([x, y, r]) => dot(c, x, y, r, '#FFFFFF', 0.9));
  });
  ornamentRule(ctx, W / 2, 58, 56, '#FFFFFF', 0.75);
}

/* 9월 — 추석 : 한가위 보름달·색동 포인트·감/국화 (고급 선물세트) */
function fChuseok(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 색동 포인트 (좌우 밴드 중앙)
  const saek = ['#C9453F', '#E3B23C', '#4E8A5B', '#3E6BA6', '#D98FA0'];
  [0, 1].forEach((side) => {
    saek.forEach((c, i) => {
      const x = side ? W - 86 : 22, y = 688 + i * 46;
      ctx.fillStyle = c; rr(ctx, x, y, 64, 34, 6); ctx.fill();
    });
  });
  // 상단 보름달
  ctx.save();
  ctx.strokeStyle = '#E3C168'; ctx.globalAlpha = 0.35; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(600, 94, 96, Math.PI, TAU); ctx.stroke();
  ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(600, 94, 78, Math.PI, TAU); ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = '#F0D284'; ctx.beginPath(); ctx.arc(600, 94, 58, Math.PI, TAU); ctx.closePath(); ctx.fill();
  dot(ctx, 584, 66, 10, '#E2BD6B', 0.5); dot(ctx, 612, 78, 8, '#E2BD6B', 0.4);
  ctx.restore();
  waveLine(ctx, 60, 320, 88, 6, 130, '#E3C168', 3, 0.55); waveLine(ctx, 880, 1140, 88, 6, 130, '#E3C168', 3, 0.55);
  panel(ctx, W, H, p.paper, 112, 20, '#E3C168', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 12, fade('#E3C168', 0.55), 1.4);
  corners(ctx, W, H, (c) => {
    // 감 가지
    c.strokeStyle = '#6B4A2A'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(4, 220); c.quadraticCurveTo(54, 124, 190, 46); c.stroke();
    const persimmon = (x, y, r) => {
      dot(c, x, y, r, '#E8873A'); dot(c, x - r * 0.25, y - r * 0.28, r * 0.45, '#F5A95C', 0.7);
      for (let i = 0; i < 4; i++) leafAt(c, x, y - r * 0.86, r * 0.65, r * 0.22, -Math.PI / 2 + (i - 1.5) * 0.55, '#7A5A34', null);
      dot(c, x, y - r * 0.95, r * 0.16, '#5A3E22');
    };
    persimmon(96, 84, 30); persimmon(158, 46, 20); persimmon(52, 142, 20);
    // 국화 골드 라인
    c.save(); c.translate(148, 138);
    c.strokeStyle = '#E3C168'; c.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16; c.beginPath(); c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); c.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); c.stroke(); }
    dot(c, 0, 0, 6, '#E3C168'); c.restore();
  });
  sparkle(ctx, 430, 70, 10, '#F0D284', 0.9); sparkle(ctx, 770, 70, 10, '#F0D284', 0.9);
}

/* 10월 — 개천절 : 백두 산맥 라인 + 골드 해 */
function fGaecheon(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 상단 산맥 라인
  const ridge = (pts, col, lw, a) => {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
  };
  ridge([[60, 100], [150, 74], [240, 96], [370, 40], [500, 92], [600, 58], [700, 94], [830, 36], [960, 96], [1050, 68], [1140, 100]], '#27477A', 4.5, 0.9);
  ridge([[100, 104], [220, 86], [330, 98], [450, 68], [600, 98], [750, 66], [870, 98], [1000, 82], [1100, 104]], '#8FA3C2', 2.5, 0.75);
  dot(ctx, 640, 34, 15, '#B08A3C'); dot(ctx, 636, 30, 5, '#E6D19A', 0.8);
  panel(ctx, W, H, p.paper, 112, 18, '#27477A', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 12, fade('#B08A3C', 0.55), 1.4);
  corners(ctx, W, H, (c) => {
    // 소나무 가지 라인
    c.strokeStyle = '#27477A'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(4, 226); c.quadraticCurveTo(70, 150, 170, 60); c.stroke();
    firSprig(c, 30, 188, 96, -0.95, '#2F5D4A', 0.95);
    firSprig(c, 78, 142, 84, -0.85, '#2F5D4A', 0.95);
    firSprig(c, 116, 106, 72, -0.75, '#2F5D4A', 0.9);
    sparkle(c, 166, 44, 12, '#B08A3C'); dot(c, 152, 122, 4, '#B08A3C');
  });
}

/* 10월 — 한글날 : 자음·모음 타이포 패턴 보더 */
function fHangul(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  jamoPattern(ctx, W, H, '#2B3550', '#C0392B', 0.24, 0.2);
  panel(ctx, W, H, p.paper, 112, 24, '#1F3A6E', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 14, fade('#C0392B', 0.5), 1.5);
  corners(ctx, W, H, (c) => {
    // 큰 ㅎ 기하 자모
    c.save(); c.translate(86, 96);
    c.strokeStyle = '#1F3A6E'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-26, -34); c.lineTo(26, -34); c.stroke();
    c.beginPath(); c.moveTo(-10, -34); c.lineTo(-10, -14); c.moveTo(10, -34); c.lineTo(10, -14); c.stroke();
    c.beginPath(); c.arc(0, 6, 24, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(-32, 44); c.lineTo(32, 44); c.stroke();
    c.restore();
    // 붉은 인장 네모에 ㅏ
    c.save(); c.translate(152, 44);
    c.fillStyle = '#C0392B'; rr(c, -20, -20, 40, 40, 6); c.fill();
    c.strokeStyle = '#FFFEFA'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-4, -12); c.lineTo(-4, 12); c.moveTo(-4, 0); c.lineTo(8, 0); c.stroke();
    c.restore();
    // 작은 ㅗ · ㅁ
    c.save(); c.translate(148, 144); c.strokeStyle = '#1F3A6E'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 0); c.moveTo(-18, 2); c.lineTo(18, 2); c.stroke();
    c.strokeRect(-16, 12, 32, 24);
    c.restore();
    dot(c, 46, 162, 4, '#C0392B', 0.85);
  });
  // 상단 ㅎ·ㅏ·ㄴ 장식
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 40px ${SANS}`; ctx.fillStyle = '#1F3A6E';
  ctx.fillText('ㅎ', 560, 56); ctx.fillStyle = '#C0392B'; ctx.fillText('ㅏ', 600, 56); ctx.fillStyle = '#1F3A6E'; ctx.fillText('ㄴ', 640, 56);
  ctx.restore();
}

/* 10월 — 할로윈 : 매트 블랙·호박 오렌지·미니멀 실루엣 */
function fHalloween(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  hLine(ctx, 0, W, 42, '#F08A24', 2.5, 0.8); hLine(ctx, 0, W, H - 42, '#F08A24', 2.5, 0.8);
  panel(ctx, W, H, p.paper, 112, 28, '#F08A24', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 20, fade('#F08A24', 0.45), 1.4);
  // 거미줄 (좌상단 밴드)
  ctx.save(); ctx.strokeStyle = '#6A6470'; ctx.globalAlpha = 0.75; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { const a = (i * Math.PI) / 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); ctx.stroke(); }
  for (const r of [46, 86, 126]) { ctx.beginPath(); ctx.arc(0, 0, r, 0.05, Math.PI / 2 - 0.05); ctx.stroke(); }
  ctx.restore();
  corners(ctx, W, H, (c) => {
    // 미니멀 호박 실루엣
    c.save(); c.translate(96, 100);
    c.fillStyle = '#E8781E';
    c.beginPath(); c.ellipse(-22, 0, 28, 36, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(22, 0, 28, 36, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0, 0, 34, 40, 0, 0, TAU); c.fill();
    c.fillStyle = '#4E7A3A'; c.fillRect(-6, -50, 12, 16);
    c.fillStyle = '#1A161B';
    c.beginPath(); c.moveTo(-26, -4); c.lineTo(-12, -4); c.lineTo(-19, -16); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(12, -4); c.lineTo(26, -4); c.lineTo(19, -16); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-22, 12); c.quadraticCurveTo(0, 30, 22, 12); c.quadraticCurveTo(0, 22, -22, 12); c.fill();
    c.restore();
    // 박쥐 실루엣
    c.save(); c.translate(154, 54); c.fillStyle = '#F08A24'; c.globalAlpha = 0.9;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-14, -16, -28, -6); c.quadraticCurveTo(-18, -2, -20, 8); c.quadraticCurveTo(-8, 2, 0, 10);
    c.quadraticCurveTo(8, 2, 20, 8); c.quadraticCurveTo(18, -2, 28, -6); c.quadraticCurveTo(14, -16, 0, 0); c.fill(); c.restore();
    c.save(); c.translate(46, 176); c.fillStyle = '#5A4A72'; c.globalAlpha = 0.9;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-10, -12, -22, -4); c.quadraticCurveTo(-14, -1, -15, 7); c.quadraticCurveTo(-6, 2, 0, 8);
    c.quadraticCurveTo(6, 2, 15, 7); c.quadraticCurveTo(14, -1, 22, -4); c.quadraticCurveTo(10, -12, 0, 0); c.fill(); c.restore();
  });
  ornamentRule(ctx, W / 2, 56, 40, '#F08A24', 0.85);
}

/* 11월 — 빼빼로데이 : 초코 브라운·크림·골드 스틱 */
function fPepero(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  // 상·하단 사선 스틱 줄무늬
  const bandStripes = (y0, y1) => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, y1 - y0); ctx.clip();
    ctx.translate(0, y0); ctx.rotate(-0.45);
    for (let x = -200; x < W + 400; x += 58) {
      ctx.fillStyle = '#F6E3C2'; ctx.globalAlpha = 0.85; rr(ctx, x, -160, 20, 420, 10); ctx.fill();
      ctx.fillStyle = '#C99B62'; ctx.globalAlpha = 0.8; rr(ctx, x + 26, -160, 10, 120, 5); ctx.fill();
    }
    ctx.restore();
  };
  bandStripes(0, 112); bandStripes(H - 112, H);
  panel(ctx, W, H, p.paper, 112, 28, '#E8C98E', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 20, fade('#7A3B22', 0.4), 1.4);
  corners(ctx, W, H, (c) => {
    ribbonBow(c, 92, 88, 1.3, '#E8C98E', '#C99B62', '#8A6A38');
    // 스틱 한 쌍
    c.save(); c.translate(132, 128); c.rotate(-0.7);
    c.fillStyle = '#F7E7CB'; rr(c, 0, -11, 108, 22, 11); c.fill(); c.strokeStyle = '#C99B62'; c.lineWidth = 2.5; rr(c, 0, -11, 108, 22, 11); c.stroke();
    c.fillStyle = '#7A4A2A'; rr(c, 78, -11, 30, 22, 11); c.fill();
    c.restore();
    dot(c, 158, 44, 4.5, '#E8C98E'); dot(c, 44, 164, 4, '#F6E3C2');
  });
  ornamentRule(ctx, W / 2, 56, 44, '#E8C98E', 0.9);
  ornamentRule(ctx, W / 2, H - 56, 44, '#E8C98E', 0.9);
}

/* 11월 — 김장철 : 코랄레드·배추/무 보태니컬 */
function fKimjang(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  hLine(ctx, 0, W, 44, '#FCFFF7', 2.5, 0.65); hLine(ctx, 0, W, H - 44, '#FCFFF7', 2.5, 0.65);
  panel(ctx, W, H, p.paper, 112, 28, '#C94A3C', 2.5);
  lineRect(ctx, 130, 130, W - 260, H - 260, 18, fade('#C94A3C', 0.42), 1.4);
  corners(ctx, W, H, (c) => {
    // 배추 라인
    c.save(); c.translate(70, 96); c.rotate(-0.32);
    const leaf = (dy, w, h, col) => {
      c.beginPath(); c.moveTo(0, -h * 0.5); c.bezierCurveTo(w, -h * 0.4, w, h * 0.35, 0, h * 0.5); c.bezierCurveTo(-w, h * 0.35, -w, -h * 0.4, 0, -h * 0.5); c.closePath();
      c.fillStyle = col; c.fill(); c.strokeStyle = '#7BA05B'; c.lineWidth = 4; c.stroke();
    };
    leaf(-22, 26, 70, '#CFE3B0'); leaf(22, 26, 70, '#CFE3B0'); leaf(0, 30, 86, '#E3EFC9');
    c.strokeStyle = '#7BA05B'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 38); c.stroke();
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, i * 14); c.lineTo(-14, i * 14 - 8); c.moveTo(0, i * 14); c.lineTo(14, i * 14 - 8); c.stroke(); }
    c.restore();
    // 무
    c.save(); c.translate(148, 72); c.rotate(0.5);
    c.beginPath(); c.ellipse(0, 0, 18, 34, 0, 0, TAU); c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = '#7BA05B'; c.lineWidth = 4; c.stroke();
    leafAt(c, -2, -30, 34, 10, -1.4, '#8FBF6F', null); leafAt(c, 2, -32, 32, 9, -0.9, '#7BA05B', null);
    c.restore();
    // 고추
    c.save(); c.translate(140, 140); c.rotate(0.9);
    c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(34, -16, 54, 6); c.quadraticCurveTo(32, 12, 0, 4); c.closePath(); c.fillStyle = '#E04B3A'; c.fill();
    c.strokeStyle = '#4E7A3A'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(-12, -8); c.stroke();
    c.restore();
    dot(c, 40, 172, 4.5, '#C94A3C', 0.85); dot(c, 168, 116, 4, '#7BA05B', 0.9);
  });
  ornamentRule(ctx, W / 2, 58, 50, '#C94A3C', 0.85);
}

/* 12월 — 크리스마스 : 딥그린·골드 홀리·전나무 */
function fXmas(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  lineRect(ctx, 30, 30, W - 60, H - 60, 10, fade('#D4AF37', 0.9), 2.5);
  lineRect(ctx, 46, 46, W - 92, H - 92, 6, fade('#D4AF37', 0.6), 1.2);
  // 상단 별
  star(ctx, 600, 56, 30, 12, 5, -Math.PI / 2, '#E6C865');
  sparkle(ctx, 526, 54, 8, '#E6C865', 0.9); sparkle(ctx, 674, 54, 8, '#E6C865', 0.9);
  panel(ctx, W, H, p.paper, 112, 24, '#D4AF37', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 16, fade('#D4AF37', 0.5), 1.4);
  corners(ctx, W, H, (c) => {
    // 전나무 가지
    firSprig(c, 10, 232, 190, -1.1, '#2F6B4A', 0.95);
    firSprig(c, 30, 214, 150, -0.78, '#3E7D5A', 0.9);
    // 홀리 잎 3장 + 빨간 열매
    const holly = (x, y, len, ang, col) => {
      c.save(); c.translate(x, y); c.rotate(ang);
      c.beginPath(); c.moveTo(0, 0);
      c.bezierCurveTo(len * 0.25, -len * 0.34, len * 0.62, -len * 0.30, len, 0);
      c.bezierCurveTo(len * 0.62, len * 0.30, len * 0.25, len * 0.34, 0, 0);
      c.fillStyle = col; c.fill(); c.strokeStyle = '#0C2A1E'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = '#8FB89E'; c.lineWidth = 2; c.beginPath(); c.moveTo(len * 0.08, 0); c.lineTo(len * 0.88, 0); c.stroke();
      c.restore();
    };
    holly(58, 70, 82, -1.15, '#1F5C3F'); holly(58, 70, 82, 0.25, '#1F5C3F'); holly(58, 70, 68, -0.45, '#2A6B4A');
    dot(c, 82, 94, 10, '#C62828'); dot(c, 102, 84, 8, '#D93636'); dot(c, 96, 108, 7, '#B32222');
    dot(c, 96, 87, 3, '#FF9E9E', 0.7);
  });
  ornamentRule(ctx, W / 2, H - 56, 52, '#D4AF37', 0.9);
}

/* 12월 — 연말 감사·송년 : 샴페인 골드·네이비 스타버스트 */
function fYearend(ctx, W, H, p) {
  fillPage(ctx, W, H, p.band);
  lineRect(ctx, 30, 30, W - 60, H - 60, 10, fade('#E2C277', 0.9), 2.5);
  lineRect(ctx, 46, 46, W - 92, H - 92, 6, fade('#E2C277', 0.6), 1.2);
  sparkle(ctx, 600, 56, 34, '#E2C277'); sparkle(ctx, 520, 56, 10, '#E2C277', 0.9); sparkle(ctx, 680, 56, 10, '#E2C277', 0.9);
  panel(ctx, W, H, p.paper, 112, 24, '#E2C277', 3);
  lineRect(ctx, 130, 130, W - 260, H - 260, 16, fade('#E2C277', 0.5), 1.4);
  corners(ctx, W, H, (c) => {
    sparkle(c, 78, 84, 44, '#E2C277'); sparkle(c, 78, 84, 20, '#FFF3CF');
    sparkle(c, 148, 46, 20, '#E2C277', 0.95); sparkle(c, 42, 152, 16, '#E2C277', 0.85);
    // 샴페인 버블
    [[130, 110, 10], [154, 82, 6], [112, 150, 7], [166, 132, 4.5], [64, 196, 6], [186, 66, 4]].forEach(([x, y, r]) => {
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = fade('#E2C277', 0.9); c.lineWidth = 2.5; c.stroke();
      dot(c, x - r * 0.3, y - r * 0.3, r * 0.25, '#FFF3CF', 0.9);
    });
    c.strokeStyle = '#E2C277'; c.lineWidth = 2; c.globalAlpha = 0.6;
    c.beginPath(); c.arc(40, 40, 120, 0.1, 0.9); c.stroke();
  });
  ornamentRule(ctx, W / 2, H - 56, 52, '#E2C277', 0.9);
}

/* ════════════════════════════════════════════════════════════════════
 *  D. v3.6 — 무지·외각 무지틀 전용 아트 3종 (frame key: pl_hairline · pl_logoline · pl_arch)
 *     · 가운데는 100% 무지(종이) — 장식은 가장자리 밴드(≤ 168px)에만 그린다.
 *     · 사진 액자·자리표시 박스 0. 글자(또는 손글씨)만 가운데에 크게 들어간다.
 * ════════════════════════════════════════════════════════════════════ */

/* 순수 깔끔 무지 — 완전 백지 + 얇은 헤어라인 코너 */
function fPlHairline(ctx, W, H, p) {
  fillPage(ctx, W, H, p.paper);
  const ln = p.accent, a2 = p.accent2 || p.accent;
  /* 아주 얇은 헤어라인 사각 테두리 */
  lineRect(ctx, 64, 64, W - 128, H - 128, 2, fade(ln, 0.20), 1.4);
  /* 코너 헤어라인 브래킷 (L자) */
  corners(ctx, W, H, (c) => {
    c.strokeStyle = ln; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(64, 176); c.lineTo(64, 64); c.lineTo(176, 64); c.stroke();
    c.strokeStyle = fade(a2, 0.85); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(84, 150); c.lineTo(84, 84); c.lineTo(150, 84); c.stroke();
    dot(c, 84, 84, 4.5, ln, 0.9);
    dot(c, 104, 104, 2.4, a2, 0.75);
  });
  /* 상·하단 중앙 짧은 헤어라인 + 다이아 */
  ornamentRule(ctx, W / 2, 64, 60, fade(ln, 0.8), 0.85);
  ornamentRule(ctx, W / 2, H - 64, 60, fade(ln, 0.8), 0.85);
  /* 좌우 중앙 미세 눈금 */
  for (let i = -2; i <= 2; i++) {
    const yy = H / 2 + i * 26;
    hLine(ctx, 52, 76, yy, fade(ln, 0.55), 1.6, 0.9);
    hLine(ctx, W - 76, W - 52, yy, fade(ln, 0.55), 1.6, 0.9);
  }
}

/* 순수 깔끔 무지 — 완전 백지 + 미니멀 마트 로고 라인 */
function fPlLogoline(ctx, W, H, p) {
  fillPage(ctx, W, H, p.paper);
  const ln = p.accent, a2 = p.accent2 || p.accent;
  /* 상단 — 가는 라인 + 왼쪽 작은 잎 엠블럼 + 오른쪽 점 3개 */
  hLine(ctx, 128, W - 128, 96, fade(ln, 0.8), 2.2, 0.95);
  ctx.save();
  ctx.strokeStyle = ln; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(96, 96, 24, 0, TAU); ctx.stroke();
  leafAt(ctx, 84, 108, 26, 9, -0.78, a2, fade(ln, 0.9));
  ctx.restore();
  for (let i = 0; i < 3; i++) dot(ctx, W - 96 - i * 20, 96, 4 - i * 0.6, fade(ln, 0.8));
  /* 하단 — 얇은 라인 + 미니 바코드풍 눈금 */
  hLine(ctx, 128, W - 128, H - 96, fade(ln, 0.8), 2.2, 0.95);
  ctx.save(); ctx.strokeStyle = fade(ln, 0.75); ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = W / 2 - 66 + i * 12;
    ctx.beginPath(); ctx.moveTo(x, H - 118); ctx.lineTo(x, H - 102); ctx.stroke();
  }
  ctx.restore();
  /* 좌우 가장자리 가는 세로 헤어라인 */
  ctx.save(); ctx.strokeStyle = fade(a2, 0.42); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, H - 128); ctx.moveTo(W - 128, 128); ctx.lineTo(W - 128, H - 128); ctx.stroke();
  ctx.restore();
  /* 하단 양 모서리 작은 사각 점 */
  [[64, H - 64, 1, -1], [W - 64, H - 64, -1, -1]].forEach(([x, y, sx, sy]) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.strokeStyle = fade(ln, 0.7); ctx.lineWidth = 2; ctx.strokeRect(14, 14, 26, 26);
    ctx.restore();
  });
}

/* 모던 아치·코너 포인트 무지틀 */
function fPlArch(ctx, W, H, p) {
  fillPage(ctx, W, H, p.paper);
  const ln = p.accent, a2 = p.accent2 || p.accent;
  /* 네 모서리에서 휘어지는 이중 분기 아치 라인 */
  corners(ctx, W, H, (c) => {
    c.strokeStyle = ln; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, 168, 0, Math.PI / 2); c.stroke();
    c.strokeStyle = fade(a2, 0.9); c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 132, 0, Math.PI / 2); c.stroke();
    c.strokeStyle = fade(ln, 0.55); c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 92, 0, Math.PI / 2); c.stroke();
    dot(c, 66, 66, 6, a2, 0.95);
    dot(c, 132, 22, 3.2, ln, 0.8); dot(c, 22, 132, 3.2, ln, 0.8);
  });
  /* 상·하단 중앙 얇은 아치 캡 */
  ctx.save();
  ctx.strokeStyle = fade(ln, 0.75); ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(W / 2, 112, 54, Math.PI, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, H - 112, 54, 0, Math.PI); ctx.stroke();
  ctx.strokeStyle = fade(a2, 0.7); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(W / 2, 112, 36, Math.PI, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, H - 112, 36, 0, Math.PI); ctx.stroke();
  ctx.restore();
}

/* ════════════════════════════════════════════════════════════════════
 *  레지스트리 — frame key → 그리기 함수
 * ════════════════════════════════════════════════════════════════════ */
export const ART = {
  /* A. 테두리 10 */
  botanical: fBotanical, market: fMarket, gold: fGold, kraft: fKraft, ocean: fOcean,
  butcher: fButcher, daisy: fDaisy, arch: fArch, scandi: fScandi, ink: fInk,
  /* B. 계절 4 */
  spring: fSpring, summer: fSummer, autumn: fAutumn, winter: fWinter,
  /* C. 기념일 23 */
  hl_newyear: fNewyear, hl_seollal: fSeollal, hl_valentine: fValentine, hl_daeboreum: fDaeboreum,
  hl_samil: fSamil, hl_whiteday: fWhiteday, hl_arbor: fArbor, hl_children: fChildren,
  hl_parents: fParents, hl_teacher: fTeacher, hl_memorial: fMemorial, hl_dano: fDano,
  hl_bok: fBok, hl_liberation: fLiberation, hl_vacance: fVacance, hl_chuseok: fChuseok,
  hl_gaecheon: fGaecheon, hl_hangul: fHangul, hl_halloween: fHalloween, hl_pepero: fPepero,
  hl_kimjang: fKimjang, hl_xmas: fXmas, hl_yearend: fYearend,
  /* D. v3.6 무지·외각 전용 아트 3 */
  pl_hairline: fPlHairline, pl_logoline: fPlLogoline, pl_arch: fPlArch,
};

export const FRAME_KEYS = Object.keys(ART);

function paletteOf(t) {
  return {
    paper: t.bg || '#FFFFFF',
    ink: t.ink || '#1F2421',
    accent: t.accent || '#2F5D45',
    accent2: t.accent2 || t.accent || '#B08D57',
    soft: t.soft || '#F1EFE7',
    band: t.band || '#E8E4D8',
    band2: t.band2 || t.accent2 || '#8C8474',
  };
}

/* 테두리 그리기 — pop.js 의 L_frame 이 글자를 얹기 전에 호출 */
export function paintFrame(ctx, W, H, t) {
  const fn = (t && ART[t.frame]) || ART.botanical;
  ctx.save();
  try { fn(ctx, W, H, paletteOf(t || {})); } catch (e) { /* 프레임 장식 실패해도 글자는 그대로 */ }
  ctx.restore();
}
