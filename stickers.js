/* ============================================================
 * 마트팝 프로 — POP 꾸미기 스티커 · 아이콘 팔레트 (100% 자체 Canvas 벡터)
 * 2026-12-27 · v3
 *
 * v3.7.7 — 97종 · 4분류(+전체)
 *   sale   (26) : 할인·특가 — 폭탄특가 · 초특가 · 오늘만 · 한정수량 · 1+1 · 2+1 · 3+1 · 마감임박 ·
 *                 BEST · NEW · 인기폭주 · 즉시할인 · 반값 · 타임세일 · 품절임박 · 균일가 +
 *                 추천 · 최저가 · 파격세일 · 덤증정 · 1인한정 · 주말특가 · SALE · 카운트다운 · 특가 · 재고정리
 *   fresh  (20) : 신선·산지 — 국내산 · 산지직송 · 당일입고 · 유기농 · 무농약 · 냉장 · 냉동 · 신선보장 · 1등급 · 제주산 +
 *                 당일수확 · 당도보장 · 저온보관 · 자연산 · 농장직거래 · 깨끗한 · 안전검사 · 프리미엄 · 산지수확 · 싱싱아삭
 *   market (20) : 업종·코너 — 정육 · 한우 · 돼지고기 · 닭고기 · 수산·활어 · 청과 · 채소 · 쌀·잡곡 · 빵·베이커리 ·
 *                 음료·유제품 · 델리·반찬 · 간편식 · 과자·간식 · 생활용품 · 커피 · 카드결제 · 지역화폐 · 쿠폰 · 반려동물 · 유아·아동
 *   deco   (31) : 장식·화살표 — 폭발선 · 별 · 번개 · 불꽃 · 왕관 · 엄지척 · 하트 · 아래/오른쪽/위/왼쪽 화살표 ·
 *                 쇼핑카트 · 장바구니 · 리본 띠 · 마스킹 테이프 · 말풍선 · 가격 태그 · 시계 · 가위·절취선 +
 *                 체크 · 스마일 · 해 · 눈꽃 · 단풍잎 · 꽃 · 반짝이 · 메달 · 선물 · 집 · 물방울 · 잎사귀
 *   ※ 기존 id(bomb·super·today …)는 그대로 보존해 저장된 POP의 stickers 배열이 100% 호환된다.
 *   ※ v3.7.7 이전 3탭(badge/fresh/deco)은 전체(all)·할인·특가(sale)·신선·산지(fresh)·업종·코너(market)·장식·화살표(deco) 5칩으로 확장.
 *
 * 저작권 0건: 외부 이미지·아이콘 폰트·타사 로고를 쓰지 않고 모든 도형과 글자를
 * 이 파일의 코드로 직접 그립니다. 실존 브랜드·상표·캐릭터를 닮은 요소는 없습니다.
 *
 * 저장 형식 (pop.stickers 배열의 한 항목)
 *   { iid: 's1', id: 'bomb', x: 0.8, y: 0.12, size: 220, rot: -10, color: '' }
 *   x·y = 캔버스 대비 0~1 정규화 중심 좌표 / size = 1200px 기준 크기 / rot = 도(°) / color = '' 이면 기본색
 *   v3.8.2 — QR·바코드 요소도 같은 stickers 배열에 { iid, id:'qr'|'barcode', fmt, text, … } 로 들어온다(qrbc.js 가 드로잉).
 * ============================================================ */

import { isCodeItem, drawCodeItem, codeBoxRatio } from './qrbc.js';

export const STICKER_TABS = [
  { id: 'all', name: '전체', hint: '모든 마트 스티커·아이콘' },
  { id: 'sale', name: '할인·특가', hint: '폭탄특가 · 초특가 · 1+1 · 타임세일 · 최저가' },
  { id: 'fresh', name: '신선·산지', hint: '국내산 · 산지직송 · 당일수확 · 1등급' },
  { id: 'market', name: '업종·코너', hint: '정육 · 수산 · 청과 · 베이커리 · 카드결제' },
  { id: 'deco', name: '장식·화살표', hint: '폭발선 · 별 · 화살표 · 리본 · 계절 아이콘' }
];

export const STICKER_COLORS = ['#E11D2E', '#FFD400', '#FF7A00', '#14161C', '#FFFFFF', '#1D4ED8', '#0E7C4A', '#EC4899'];

const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';

/* ── 작은 벡터 유틸 ─────────────────────────────────────── */
function sf(ctx, size, weight = 900, track = 0) {
  ctx.font = `${weight} ${Math.max(4, Math.round(size))}px ${FONT}`;
  try { ctx.letterSpacing = track ? `${track}px` : '0px'; } catch (e) { /* 구형 브라우저 */ }
}
function fitSize(ctx, text, maxW, start, min = 8, weight = 900, track = 0) {
  let z = start;
  while (z > min) {
    sf(ctx, z, weight, track);
    if (ctx.measureText(text).width <= maxW) break;
    z -= Math.max(1, z * 0.06);
  }
  sf(ctx, z, weight, track);
  return z;
}
function rr(ctx, x, y, w, h, r) {
  const k = Math.min(Math.abs(r), Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}
function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
function starPath(ctx, cx, cy, outR, inR, n = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outR : inR;
    const a = rot + (i * Math.PI) / n;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function burstPath(ctx, cx, cy, outR, inR, n = 24) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outR : inR;
    const a = (i * Math.PI) / n;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function hexLum(hex) {
  const s = String(hex || '').replace('#', '');
  if (s.length !== 6) return 0.5;
  const r = parseInt(s.slice(0, 2), 16) / 255, g = parseInt(s.slice(2, 4), 16) / 255, b = parseInt(s.slice(4, 6), 16) / 255;
  const f = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function inkOn(bg) { return hexLum(bg) > 0.5 ? '#141414' : '#FFFFFF'; }
function softShadow(ctx, s, k = 1) {
  ctx.shadowColor = `rgba(0,0,0,${0.30 * k})`;
  ctx.shadowBlur = s * 0.06;
  ctx.shadowOffsetY = s * 0.025;
}
function clearShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
function ctext(ctx, text, x, y, size, weight, color, maxW, track = -size * 0.03) {
  if (maxW) size = fitSize(ctx, text, maxW, size, 8, weight, track);
  else sf(ctx, size, weight, track);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + size * 0.03);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/* ════════════════════════════════════════════════════════
 * 1. 강조·할인 배지 16종
 * ════════════════════════════════════════════════════════ */

/* 폭탄특가 — 둥근 폭탄 + 심지 스파크 + 흰 글씨 */
function d_bomb(ctx, s, c) {
  const ink = inkOn(c);
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(-s * 0.03, s * 0.08, s * 0.36, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  /* 흰 하이라이트 */
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = s * 0.045;
  ctx.beginPath(); ctx.arc(-s * 0.03, s * 0.08, s * 0.27, Math.PI * 1.05, Math.PI * 1.42); ctx.stroke();
  /* 심지 */
  ctx.strokeStyle = '#141414'; ctx.lineWidth = s * 0.075; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s * 0.17, -s * 0.16); ctx.quadraticCurveTo(s * 0.34, -s * 0.30, s * 0.30, -s * 0.40); ctx.stroke();
  /* 스파크 */
  ctx.fillStyle = '#FFD400';
  starPath(ctx, s * 0.31, -s * 0.41, s * 0.14, s * 0.055, 8);
  ctx.fill();
  ctx.fillStyle = '#FF7A00';
  starPath(ctx, s * 0.31, -s * 0.41, s * 0.075, s * 0.03, 8);
  ctx.fill();
  /* 글자 */
  ctext(ctx, '폭탄특가', -s * 0.03, s * 0.08, s * 0.235, 900, ink, s * 0.58, -s * 0.01);
  /* 작은 별 장식 */
  ctx.fillStyle = ink;
  starPath(ctx, -s * 0.30, -s * 0.12, s * 0.05, s * 0.02, 5); ctx.fill();
  starPath(ctx, s * 0.20, -s * 0.02, s * 0.035, s * 0.014, 5); ctx.fill();
  ctx.restore();
}

/* 초특가 — 노랑·빨강 톱니 버스트 + 굵은 글씨 */
function d_super(ctx, s, c) {
  const ink = inkOn(c);
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  burstPath(ctx, 0, 0, s * 0.48, s * 0.36, 18);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#141414'; ctx.lineWidth = s * 0.045;
  burstPath(ctx, 0, 0, s * 0.48, s * 0.36, 18);
  ctx.stroke();
  /* 안쪽 점선 링 */
  ctx.strokeStyle = 'rgba(20,20,20,.28)'; ctx.lineWidth = s * 0.018;
  ctx.setLineDash([s * 0.04, s * 0.035]);
  ctx.beginPath(); ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctext(ctx, '초특가', 0, -s * 0.03, s * 0.27, 900, ink, s * 0.52, -s * 0.01);
  /* 작은 "최저가 도전" 대신 영문 라벨 */
  ctext(ctx, 'SUPER DEAL', 0, s * 0.21, s * 0.085, 800, ink, s * 0.42, s * 0.02);
  ctx.restore();
}

/* 오늘만 — 빨간 둥근 알약 */
function d_today(ctx, s, c) {
  const ink = inkOn(c);
  const w = s * 0.94, h = s * 0.44;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = s * 0.028;
  rr(ctx, -w / 2 + s * 0.045, -h / 2 + s * 0.045, w - s * 0.09, h - s * 0.09, h / 2); ctx.stroke();
  /* 시계 아이콘 */
  ctx.strokeStyle = ink; ctx.lineWidth = s * 0.032;
  ctx.beginPath(); ctx.arc(-w * 0.26, 0, s * 0.075, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-w * 0.26, 0); ctx.lineTo(-w * 0.26, -s * 0.05); ctx.moveTo(-w * 0.26, 0); ctx.lineTo(-w * 0.215, s * 0.018); ctx.stroke();
  ctext(ctx, '오늘만', w * 0.07, 0, h * 0.56, 900, ink, w * 0.60, -s * 0.012);
  ctx.restore();
}

/* 한정수량 — 티켓 모양 */
function d_limited(ctx, s, c) {
  const ink = inkOn(c);
  const w = s * 1.0, h = s * 0.46;
  const notch = h * 0.16;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + s * 0.04, -h / 2);
  ctx.lineTo(w / 2 - s * 0.04, -h / 2);
  ctx.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + s * 0.04);
  ctx.lineTo(w / 2, -notch);
  ctx.arc(w / 2, 0, notch, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(w / 2, h / 2 - s * 0.04);
  ctx.quadraticCurveTo(w / 2, h / 2, w / 2 - s * 0.04, h / 2);
  ctx.lineTo(-w / 2 + s * 0.04, h / 2);
  ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - s * 0.04);
  ctx.lineTo(-w / 2, notch);
  ctx.arc(-w / 2, 0, notch, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(-w / 2, -h / 2 + s * 0.04);
  ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + s * 0.04, -h / 2);
  ctx.closePath(); ctx.fill();
  clearShadow(ctx);
  /* 절취 점선 */
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = s * 0.02;
  ctx.setLineDash([s * 0.035, s * 0.03]);
  ctx.beginPath(); ctx.moveTo(-w * 0.28, -h * 0.38); ctx.lineTo(-w * 0.28, h * 0.38); ctx.stroke();
  ctx.setLineDash([]);
  ctext(ctx, '한정수량', w * 0.10, -s * 0.01, h * 0.42, 900, ink, w * 0.58, -s * 0.01);
  ctext(ctx, 'LIMITED  STOCK', w * 0.10, h * 0.24, s * 0.072, 800, ink, w * 0.50, s * 0.02);
  ctx.restore();
}

/* N+1 원형 배지 공통 */
function plusBadge(ctx, s, c, label, sub) {
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = c; ctx.lineWidth = s * 0.085;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,20,20,.12)'; ctx.lineWidth = s * 0.02;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2); ctx.stroke();
  ctext(ctx, label, 0, -s * 0.07, s * 0.42, 900, c, s * 0.62, -s * 0.035);
  ctext(ctx, sub, 0, s * 0.27, s * 0.10, 800, '#3B4250', s * 0.54, s * 0.01);
  ctx.restore();
}
function d_plus1(ctx, s, c) { plusBadge(ctx, s, c, '1+1', '하나 더'); }
function d_plus2(ctx, s, c) { plusBadge(ctx, s, c, '2+1', '묶음 특가'); }
function d_plus3(ctx, s, c) { plusBadge(ctx, s, c, '3+1', '더 담고 더'); }

/* 마감임박 — 시계 + 알약 */
function d_closing(ctx, s, c) {
  const ink = inkOn(c);
  const w = s * 1.08, h = s * 0.42;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  clearShadow(ctx);
  /* 시계 */
  const cx = -w * 0.29, cy = 0, r = s * 0.125;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#141414'; ctx.lineWidth = s * 0.026; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - r * 0.62); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.48, cy + r * 0.22); ctx.stroke();
  ctext(ctx, '마감임박', w * 0.09, 0, h * 0.56, 900, ink, w * 0.62, -s * 0.01);
  ctx.restore();
}

/* BEST — 금메달 리본 */
function d_best(ctx, s) {
  ctx.save();
  /* 리본 꼬리 */
  ctx.fillStyle = '#C8102E';
  poly(ctx, [[-s * 0.24, s * 0.24], [s * 0.24, s * 0.24], [s * 0.20, s * 0.50], [0, s * 0.40], [-s * 0.20, s * 0.50]]);
  ctx.fill();
  ctx.fillStyle = '#9F0E24';
  poly(ctx, [[-s * 0.24, s * 0.24], [-s * 0.08, s * 0.24], [-s * 0.10, s * 0.44], [-s * 0.20, s * 0.50]]); ctx.fill();
  /* 메달 원 */
  softShadow(ctx, s);
  const g = ctx.createRadialGradient(-s * 0.10, -s * 0.14, s * 0.03, 0, 0, s * 0.42);
  g.addColorStop(0, '#FFF3B0'); g.addColorStop(0.55, '#FFD700'); g.addColorStop(1, '#E59A00');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#8A5A00'; ctx.lineWidth = s * 0.035;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = s * 0.02;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2); ctx.stroke();
  ctext(ctx, 'BEST', 0, -s * 0.02, s * 0.26, 900, '#3A2500', s * 0.56, -s * 0.005);
  /* 작은 별 */
  ctx.fillStyle = '#3A2500';
  starPath(ctx, 0, -s * 0.24, s * 0.05, s * 0.02, 5); ctx.fill();
  ctx.restore();
}

/* NEW — 물결 원 */
function d_new(ctx, s, c) {
  const ink = inkOn(c);
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  burstPath(ctx, 0, 0, s * 0.46, s * 0.39, 14); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2); ctx.stroke();
  ctext(ctx, 'NEW', 0, 0, s * 0.27, 900, ink, s * 0.52, -s * 0.005);
  ctx.restore();
}

/* 인기폭주 — 불꽃 + 태그 */
function d_hot(ctx, s, c) {
  const ink = inkOn(c);
  const w = s * 1.0, h = s * 0.40;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  rr(ctx, -w / 2, -h / 2 + s * 0.06, w, h, h / 2); ctx.fill();
  clearShadow(ctx);
  /* 불꽃(위로 솟은) */
  const fx = -w * 0.28, fy = -s * 0.02;
  ctx.fillStyle = '#FF7A00';
  ctx.beginPath();
  ctx.moveTo(fx, fy - s * 0.22);
  ctx.bezierCurveTo(fx + s * 0.16, fy - s * 0.06, fx + s * 0.12, fy + s * 0.11, fx, fy + s * 0.11);
  ctx.bezierCurveTo(fx - s * 0.13, fy + s * 0.11, fx - s * 0.15, fy - s * 0.05, fx - s * 0.07, fy - s * 0.09);
  ctx.bezierCurveTo(fx - s * 0.02, fy - s * 0.04, fx + s * 0.02, fy - s * 0.06, fx, fy - s * 0.22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFD400';
  ctx.beginPath();
  ctx.moveTo(fx, fy - s * 0.05);
  ctx.bezierCurveTo(fx + s * 0.07, fy + s * 0.01, fx + s * 0.05, fy + s * 0.09, fx, fy + s * 0.09);
  ctx.bezierCurveTo(fx - s * 0.06, fy + s * 0.09, fx - s * 0.06, fy + s * 0.02, fx, fy - s * 0.05);
  ctx.closePath(); ctx.fill();
  ctext(ctx, '인기폭주', w * 0.10, s * 0.06, h * 0.56, 900, ink, w * 0.56, -s * 0.01);
  ctx.restore();
}

/* 즉시할인 — 리본 배너 */
function d_instant(ctx, s, c) {
  const ink = inkOn(c);
  const w = s * 1.02, h = s * 0.42;
  const cut = s * 0.12;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  poly(ctx, [[-w / 2, -h / 2], [w / 2 - cut, -h / 2], [w / 2, 0], [w / 2 - cut, h / 2], [-w / 2, h / 2], [-w / 2 + cut, 0]]);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = s * 0.022;
  poly(ctx, [[-w / 2 + s * 0.06, -h / 2 + s * 0.05], [w / 2 - cut - s * 0.04, -h / 2 + s * 0.05], [w / 2 - s * 0.09, 0], [w / 2 - cut - s * 0.04, h / 2 - s * 0.05], [-w / 2 + s * 0.06, h / 2 - s * 0.05]]);
  ctx.stroke();
  ctext(ctx, '즉시할인', -s * 0.03, -s * 0.005, h * 0.50, 900, ink, w * 0.66, -s * 0.01);
  ctext(ctx, '카드 없이 바로', -s * 0.03, h * 0.41, s * 0.072, 800, ink, w * 0.5, s * 0.005);
  ctx.restore();
}

/* 반값 — 동전 원형 */
function d_half(ctx, s, c) {
  const ink = inkOn(c);
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = ink; ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.36, 0, Math.PI * 2); ctx.setLineDash([s * 0.05, s * 0.04]); ctx.stroke();
  ctx.setLineDash([]);
  ctext(ctx, '50%', 0, -s * 0.13, s * 0.34, 900, ink, s * 0.56, -s * 0.02);
  ctext(ctx, '반값', 0, s * 0.20, s * 0.24, 900, ink, s * 0.42, -s * 0.01);
  ctx.restore();
}

/* 타임세일 — 검정 알약 + 번개 */
function d_timesale(ctx, s, c) {
  const w = s * 1.06, h = s * 0.42;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = '#141414';
  rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = c; ctx.lineWidth = s * 0.025;
  rr(ctx, -w / 2 + s * 0.04, -h / 2 + s * 0.04, w - s * 0.08, h - s * 0.08, h / 2); ctx.stroke();
  /* 번개 */
  const bx = -w * 0.30, by = 0, bh = s * 0.26;
  ctx.fillStyle = c;
  poly(ctx, [[bx + bh * 0.05, by - bh * 0.5], [bx - bh * 0.30, by + bh * 0.05], [bx - bh * 0.03, by + bh * 0.05], [bx - bh * 0.12, by + bh * 0.5], [bx + bh * 0.32, by - bh * 0.10], [bx + bh * 0.03, by - bh * 0.10]]);
  ctx.fill();
  ctext(ctx, '타임세일', w * 0.10, 0, h * 0.54, 900, c, w * 0.58, -s * 0.01);
  ctx.restore();
}

/* 품절임박 — 경고 삼각형 + 알약 */
function d_soldout(ctx, s) {
  ctx.save();
  softShadow(ctx, s);
  /* 삼각형 */
  ctx.fillStyle = '#FFD400';
  ctx.strokeStyle = '#141414'; ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  const R = s * 0.42;
  const pts = [[0, -R], [0, -R]];
  const tri = [[0, -R], [R * 0.92, R * 0.72], [-R * 0.92, R * 0.72]];
  ctx.moveTo(tri[0][0], tri[0][1]);
  ctx.arcTo(tri[1][0], tri[1][1], tri[2][0], tri[2][1], s * 0.08);
  ctx.arcTo(tri[2][0], tri[2][1], tri[0][0], tri[0][1], s * 0.08);
  ctx.arcTo(tri[0][0], tri[0][1], tri[1][0], tri[1][1], s * 0.08);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  clearShadow(ctx);
  ctext(ctx, '!', 0, -s * 0.10, s * 0.40, 900, '#141414', 0);
  /* 하단 빨간 알약 */
  ctx.fillStyle = '#E11D2E';
  rr(ctx, -s * 0.34, s * 0.26, s * 0.68, s * 0.26, s * 0.13); ctx.fill();
  ctext(ctx, '품절임박', 0, s * 0.395, s * 0.155, 900, '#FFFFFF', s * 0.58, -s * 0.005);
  ctx.restore();
}

/* 균일가 — 균일 가격 알약 */
function d_uniform(ctx, s, c) {
  const ink = inkOn(c);
  const w = s * 0.98, h = s * 0.46;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = c;
  rr(ctx, -w / 2, -h / 2, w, h, s * 0.12); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = 'rgba(255,255,255,.24)';
  rr(ctx, -w / 2 + s * 0.05, -h / 2 + s * 0.05, w - s * 0.10, h * 0.28, s * 0.06); ctx.fill();
  ctext(ctx, '균일가', 0, -s * 0.03, h * 0.52, 900, ink, w * 0.78, -s * 0.01);
  ctext(ctx, 'ALL  SAME  PRICE', 0, s * 0.27, s * 0.068, 800, ink, w * 0.7, s * 0.02);
  ctx.restore();
}

/* ════════════════════════════════════════════════════════
 * 2. 신선·원산지 마크 10종
 * ════════════════════════════════════════════════════════ */

function leafShape(ctx, x, y, k, rot, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(k * 0.9, -k * 0.7, k * 1.5, k * 0.2, 0, k);
  ctx.bezierCurveTo(-k * 1.5, k * 0.2, -k * 0.9, -k * 0.7, 0, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(1, k * 0.10);
  ctx.beginPath(); ctx.moveTo(0, k * 0.08); ctx.lineTo(0, k * 0.9); ctx.stroke();
  ctx.restore();
}

/* 국내산 — 흰 알약 + 초록 테두리 + 잎 */
function d_kr(ctx, s) {
  const w = s * 0.94, h = s * 0.42;
  ctx.save();
  softShadow(ctx, s, 0.7);
  ctx.fillStyle = '#FFFFFF'; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#0B6B40'; ctx.lineWidth = s * 0.035; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.stroke();
  leafShape(ctx, -w * 0.30, -s * 0.075, s * 0.105, -0.45, '#0B6B40');
  ctext(ctx, '국내산', w * 0.07, 0, h * 0.52, 900, '#0B6B40', w * 0.60, -s * 0.01);
  ctx.restore();
}

/* 산지직송 — 딥그린 리본 + 잎 + 점선 */
function d_direct(ctx, s) {
  const w = s * 1.06, h = s * 0.42;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = '#0B5D3B';
  rr(ctx, -w / 2, -h / 2, w, h, s * 0.09); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = s * 0.022;
  ctx.setLineDash([s * 0.045, s * 0.03]);
  rr(ctx, -w / 2 + s * 0.05, -h / 2 + s * 0.05, w - s * 0.10, h - s * 0.10, s * 0.06); ctx.stroke();
  ctx.setLineDash([]);
  leafShape(ctx, -w * 0.31, -s * 0.07, s * 0.10, -0.4, '#FFD400');
  ctext(ctx, '산지직송', w * 0.07, 0, h * 0.50, 900, '#FFFFFF', w * 0.60, -s * 0.01);
  ctx.restore();
}

/* 당일입고 — 오렌지 알약 + 해/상자 느낌 점 */
function d_todayin(ctx, s) {
  const w = s * 0.98, h = s * 0.42;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = '#FF7A00'; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  clearShadow(ctx);
  /* 해 아이콘 */
  const cx = -w * 0.29, cy = 0, r = s * 0.062;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.028; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 1.45, cy + Math.sin(a) * r * 1.45); ctx.lineTo(cx + Math.cos(a) * r * 2.05, cy + Math.sin(a) * r * 2.05); ctx.stroke();
  }
  ctext(ctx, '당일입고', w * 0.08, 0, h * 0.52, 900, '#FFFFFF', w * 0.62, -s * 0.01);
  ctx.restore();
}

/* 유기농 — 초록 원형 씰 */
function d_organic(ctx, s) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#15803D'; ctx.lineWidth = s * 0.055;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#15803D'; ctx.lineWidth = s * 0.018;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.33, 0, Math.PI * 2); ctx.setLineDash([s * 0.035, s * 0.025]); ctx.stroke(); ctx.setLineDash([]);
  leafShape(ctx, -s * 0.03, -s * 0.20, s * 0.085, 0.3, '#15803D');
  ctext(ctx, '유기농', 0, s * 0.05, s * 0.25, 900, '#15803D', s * 0.56, -s * 0.01);
  ctext(ctx, 'ORGANIC', 0, s * 0.23, s * 0.075, 800, '#15803D', s * 0.45, s * 0.02);
  ctx.restore();
}

/* 무농약 — 틸 방패 + 체크 */
function d_nopest(ctx, s) {
  const w = s * 0.80, h = s * 0.92;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = '#0F766E';
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.52);
  ctx.lineTo(w * 0.50, -h * 0.36);
  ctx.lineTo(w * 0.50, h * 0.08);
  ctx.quadraticCurveTo(w * 0.46, h * 0.40, 0, h * 0.54);
  ctx.quadraticCurveTo(-w * 0.46, h * 0.40, -w * 0.50, h * 0.08);
  ctx.lineTo(-w * 0.50, -h * 0.36);
  ctx.closePath(); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = s * 0.025;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.44); ctx.lineTo(w * 0.40, -h * 0.31); ctx.lineTo(w * 0.40, h * 0.06);
  ctx.quadraticCurveTo(w * 0.37, h * 0.31, 0, h * 0.43);
  ctx.quadraticCurveTo(-w * 0.37, h * 0.31, -w * 0.40, h * 0.06);
  ctx.lineTo(-w * 0.40, -h * 0.31); ctx.closePath(); ctx.stroke();
  /* 체크 */
  ctx.strokeStyle = '#FFD400'; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.14, -s * 0.10); ctx.lineTo(-s * 0.03, s * 0.02); ctx.lineTo(s * 0.16, -s * 0.18); ctx.stroke();
  ctext(ctx, '무농약', 0, s * 0.22, s * 0.19, 900, '#FFFFFF', s * 0.52, -s * 0.01);
  ctx.restore();
}

/* 냉장 — 파란 눈결정 + 알약 */
function d_cold(ctx, s) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = '#EAF3FF'; ctx.beginPath(); ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#1D4ED8'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, Math.PI * 2); ctx.stroke();
  /* 눈결정 6갈래 */
  const cx = 0, cy = -s * 0.09, r = s * 0.16;
  ctx.strokeStyle = '#1D4ED8'; ctx.lineWidth = s * 0.032; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.62 + Math.cos(a + 1.1) * r * 0.26, cy + Math.sin(a) * r * 0.62 + Math.sin(a + 1.1) * r * 0.26);
    ctx.lineTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62);
    ctx.lineTo(cx + Math.cos(a) * r * 0.62 + Math.cos(a - 1.1) * r * 0.26, cy + Math.sin(a) * r * 0.62 + Math.sin(a - 1.1) * r * 0.26);
    ctx.stroke();
  }
  ctext(ctx, '냉장', 0, s * 0.26, s * 0.22, 900, '#1D4ED8', s * 0.5, -s * 0.01);
  ctx.restore();
}

/* 냉동 — 청록 사각 서리 배지 */
function d_frozen(ctx, s) {
  const w = s * 0.82, h = s * 0.82;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = '#0891B2'; rr(ctx, -w / 2, -h / 2, w, h, s * 0.14); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = s * 0.028; rr(ctx, -w / 2 + s * 0.05, -h / 2 + s * 0.05, w - s * 0.10, h - s * 0.10, s * 0.10); ctx.stroke();
  /* 눈결정 작게 */
  const cy = -s * 0.11, r = s * 0.15;
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.03; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath(); ctx.moveTo(-Math.cos(a) * r, cy - Math.sin(a) * r); ctx.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
  }
  ctext(ctx, '냉동', 0, s * 0.23, s * 0.23, 900, '#FFFFFF', s * 0.52, -s * 0.01);
  ctx.restore();
}

/* 신선보장 — 초록 리본 씰 */
function d_freshok(ctx, s) {
  const w = s * 1.02, h = s * 0.42;
  ctx.save();
  softShadow(ctx, s);
  ctx.fillStyle = '#16A34A'; rr(ctx, -w / 2, -h / 2, w, h, s * 0.08); ctx.fill();
  clearShadow(ctx);
  /* 체크 원 */
  const cx = -w * 0.30, cy = 0, r = s * 0.115;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#16A34A'; ctx.lineWidth = s * 0.035; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy + r * 0.02); ctx.lineTo(cx - r * 0.1, cy + r * 0.38); ctx.lineTo(cx + r * 0.5, cy - r * 0.34); ctx.stroke();
  ctext(ctx, '신선보장', w * 0.09, 0, h * 0.52, 900, '#FFFFFF', w * 0.60, -s * 0.01);
  ctx.restore();
}

/* 1등급 — 금색 방패 */
function d_grade1(ctx, s) {
  const w = s * 0.80, h = s * 0.92;
  ctx.save();
  softShadow(ctx, s);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#FFE27A'); g.addColorStop(1, '#D99A00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.52);
  ctx.lineTo(w * 0.50, -h * 0.36);
  ctx.lineTo(w * 0.50, h * 0.08);
  ctx.quadraticCurveTo(w * 0.46, h * 0.40, 0, h * 0.54);
  ctx.quadraticCurveTo(-w * 0.46, h * 0.40, -w * 0.50, h * 0.08);
  ctx.lineTo(-w * 0.50, -h * 0.36);
  ctx.closePath(); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#7A4A00'; ctx.lineWidth = s * 0.04; ctx.stroke();
  ctext(ctx, '1', 0, -s * 0.12, s * 0.36, 900, '#3A2500', 0);
  ctext(ctx, '등급', 0, s * 0.18, s * 0.21, 900, '#3A2500', s * 0.44, -s * 0.005);
  ctx.fillStyle = '#7A4A00';
  starPath(ctx, -s * 0.22, -s * 0.28, s * 0.05, s * 0.02, 5); ctx.fill();
  starPath(ctx, s * 0.22, -s * 0.28, s * 0.05, s * 0.02, 5); ctx.fill();
  ctx.restore();
}

/* 제주산 — 귤 그림 + 오렌지 씰 */
function d_jeju(ctx, s) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = '#FFF3E0'; ctx.beginPath(); ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#F97316'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, Math.PI * 2); ctx.stroke();
  /* 귤 */
  ctx.fillStyle = '#FB923C'; ctx.beginPath(); ctx.arc(0, -s * 0.07, s * 0.155, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#EA580C'; ctx.lineWidth = s * 0.022; ctx.beginPath(); ctx.arc(0, -s * 0.07, s * 0.155, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#16A34A'; leafShape(ctx, s * 0.02, -s * 0.25, s * 0.07, 0.55, '#16A34A');
  ctext(ctx, '제주산', 0, s * 0.25, s * 0.21, 900, '#C2410C', s * 0.52, -s * 0.01);
  ctx.restore();
}

/* ════════════════════════════════════════════════════════
 * 3. 꾸미기 도형·심볼 17종 (대부분 색상 변경 지원)
 * ════════════════════════════════════════════════════════ */

/* 폭발선 (스파이크 버스트) */
function d_burst(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.7);
  ctx.fillStyle = c;
  burstPath(ctx, 0, 0, s * 0.48, s * 0.36, 24); ctx.fill();
  clearShadow(ctx);
  ctx.globalAlpha = 0.22; ctx.fillStyle = '#FFFFFF';
  burstPath(ctx, 0, 0, s * 0.40, s * 0.31, 24); ctx.fill();
  ctx.restore();
}

/* 별 */
function d_star(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  starPath(ctx, 0, 0, s * 0.47, s * 0.205, 5);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = s * 0.022; ctx.stroke();
  ctx.restore();
}

/* 번개 */
function d_bolt(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  poly(ctx, [
    [s * 0.10, -s * 0.48], [-s * 0.30, s * 0.05], [-s * 0.04, s * 0.05],
    [-s * 0.14, s * 0.48], [s * 0.32, -s * 0.12], [s * 0.04, -s * 0.12]
  ]);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = s * 0.025; ctx.stroke();
  ctx.restore();
}

/* 불꽃 */
function d_flame(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(s * 0.02, -s * 0.48);
  ctx.bezierCurveTo(s * 0.34, -s * 0.12, s * 0.36, s * 0.22, s * 0.18, s * 0.40);
  ctx.bezierCurveTo(s * 0.05, s * 0.52, -s * 0.18, s * 0.50, -s * 0.28, s * 0.32);
  ctx.bezierCurveTo(-s * 0.44, s * 0.02, -s * 0.16, -s * 0.14, -s * 0.12, -s * 0.34);
  ctx.bezierCurveTo(-s * 0.04, -s * 0.22, s * 0.02, -s * 0.22, s * 0.02, -s * 0.48);
  ctx.closePath(); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.08);
  ctx.bezierCurveTo(s * 0.14, s * 0.08, s * 0.14, s * 0.24, s * 0.04, s * 0.36);
  ctx.bezierCurveTo(-s * 0.08, s * 0.40, -s * 0.16, s * 0.26, -s * 0.06, s * 0.12);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* 왕관 */
function d_crown(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  const g = ctx.createLinearGradient(0, -s * 0.32, 0, s * 0.36);
  g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,.22)');
  ctx.fillStyle = c;
  poly(ctx, [
    [-s * 0.42, s * 0.28], [-s * 0.46, -s * 0.22], [-s * 0.22, s * 0.02],
    [0, -s * 0.40], [s * 0.22, s * 0.02], [s * 0.46, -s * 0.22], [s * 0.42, s * 0.28]
  ]);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = s * 0.03; ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  rr(ctx, -s * 0.42, s * 0.18, s * 0.84, s * 0.10, s * 0.03); ctx.fill();
  /* 보석 */
  const gem = (x, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, -s * 0.36, s * 0.045, 0, Math.PI * 2); ctx.fill(); };
  gem(-s * 0.46, '#FFFFFF'); gem(0, '#FFFFFF'); gem(s * 0.46, '#FFFFFF');
  ctx.fillStyle = '#E11D2E'; ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1D4ED8'; ctx.beginPath(); ctx.arc(-s * 0.24, s * 0.08, s * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0E7C4A'; ctx.beginPath(); ctx.arc(s * 0.24, s * 0.08, s * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* 엄지척 — v3.1 리드로잉: 높이 든 곡선 엄지 + 접힌 네 손가락 + 흰 소매 커프스 실루엣 (한눈에 귀엽고 명확하게) */
function d_thumb(ctx, s, c) {
  const dark = 'rgba(0,0,0,.24)';
  ctx.save();
  ctx.rotate(-0.08);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  softShadow(ctx, s, 0.85);
  ctx.fillStyle = c;
  /* ① 엄지 — 손바닥 왼쪽에서 위로 길게 뻗는 둥근 곡선 기둥 */
  ctx.beginPath();
  ctx.moveTo(-s * 0.29, s * 0.12);
  ctx.bezierCurveTo(-s * 0.33, -s * 0.06, -s * 0.31, -s * 0.28, -s * 0.22, -s * 0.39);
  ctx.bezierCurveTo(-s * 0.14, -s * 0.48, s * 0.01, -s * 0.48, s * 0.055, -s * 0.37);
  ctx.bezierCurveTo(s * 0.085, -s * 0.28, s * 0.045, -s * 0.14, s * 0.01, -s * 0.02);
  ctx.lineTo(s * 0.01, s * 0.16);
  ctx.closePath(); ctx.fill();
  /* ② 손바닥(주먹) — 둥글게 감기는 곡선 실루엣 */
  rr(ctx, -s * 0.24, s * 0.03, s * 0.62, s * 0.44, s * 0.16); ctx.fill();
  /* ③ 접힌 네 손가락 — 둥근 캡슐 4개를 나란히 */
  const w = s * 0.108, gap = s * 0.010, x0 = -s * 0.105;
  const tops = [0.035, -0.02, -0.015, 0.02];
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * (w + gap), top = tops[i] * s;
    rr(ctx, x, top, w, s * 0.40 - top, w / 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = s * 0.022;
    rr(ctx, x, top, w, s * 0.40 - top, w / 2); ctx.stroke();
    ctx.fillStyle = c;
  }
  /* 엄지 밑 굴곡선 */
  ctx.strokeStyle = dark; ctx.lineWidth = s * 0.026;
  ctx.beginPath(); ctx.moveTo(-s * 0.21, s * 0.13); ctx.quadraticCurveTo(-s * 0.10, s * 0.045, s * 0.02, s * 0.11); ctx.stroke();
  clearShadow(ctx);
  /* ④ 소매 커프스 — 흰 사각 + 단추 구멍 */
  ctx.save(); ctx.translate(s * 0.378, s * 0.25); ctx.rotate(0.03);
  ctx.fillStyle = '#FFFFFF';
  rr(ctx, -s * 0.05, -s * 0.21, s * 0.11, s * 0.42, s * 0.05); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = s * 0.026;
  rr(ctx, -s * 0.05, -s * 0.21, s * 0.11, s * 0.42, s * 0.05); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s * 0.008, -s * 0.13, s * 0.02, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  /* 엄지 하이라이트 */
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = s * 0.036;
  ctx.beginPath(); ctx.moveTo(-s * 0.235, -s * 0.27); ctx.quadraticCurveTo(-s * 0.235, -s * 0.36, -s * 0.16, -s * 0.40); ctx.stroke();
  ctx.restore();
}

/* 하트 */
function d_heart(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.40);
  ctx.bezierCurveTo(-s * 0.62, s * 0.02, -s * 0.44, -s * 0.44, 0, -s * 0.14);
  ctx.bezierCurveTo(s * 0.44, -s * 0.44, s * 0.62, s * 0.02, 0, s * 0.40);
  ctx.closePath(); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.beginPath(); ctx.ellipse(-s * 0.20, -s * 0.16, s * 0.09, s * 0.055, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* 아래 화살표 (가격 ↓) */
function d_arrowdown(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  poly(ctx, [
    [-s * 0.15, -s * 0.48], [s * 0.15, -s * 0.48], [s * 0.15, -s * 0.04],
    [s * 0.34, -s * 0.04], [0, s * 0.48], [-s * 0.34, -s * 0.04],
    [-s * 0.15, -s * 0.04]
  ]);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = s * 0.028; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

/* 오른쪽 화살표 (포인트 →) */
function d_arrowright(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  poly(ctx, [
    [-s * 0.48, -s * 0.15], [s * 0.04, -s * 0.15], [s * 0.04, -s * 0.34],
    [s * 0.48, 0], [s * 0.04, s * 0.34], [s * 0.04, s * 0.15], [-s * 0.48, s * 0.15]
  ]);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = s * 0.028; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

/* 쇼핑카트 */
function d_cart(ctx, s, c) {
  ctx.save();
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = s * 0.075; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  /* 손잡이 */
  ctx.beginPath(); ctx.moveTo(-s * 0.46, -s * 0.32); ctx.lineTo(-s * 0.32, -s * 0.32); ctx.lineTo(-s * 0.20, s * 0.16); ctx.stroke();
  /* 바구니 */
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, -s * 0.16); ctx.lineTo(s * 0.46, -s * 0.16);
  ctx.lineTo(s * 0.34, s * 0.20); ctx.lineTo(-s * 0.16, s * 0.20); ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,.20)'; ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = s * 0.045;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-s * 0.16 + i * s * 0.16, -s * 0.14); ctx.lineTo(-s * 0.10 + i * s * 0.15, s * 0.18); ctx.stroke();
  }
  /* 바퀴 */
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(-s * 0.08, s * 0.36, s * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.30, s * 0.36, s * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* 장바구니 */
function d_basket(ctx, s, c) {
  ctx.save();
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  /* 손잡이 아치 */
  ctx.beginPath(); ctx.arc(0, -s * 0.16, s * 0.24, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  /* 바구니 몸통 */
  poly(ctx, [[-s * 0.44, -s * 0.10], [s * 0.44, -s * 0.10], [s * 0.32, s * 0.36], [-s * 0.32, s * 0.36]]);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill(); ctx.stroke();
  ctx.lineWidth = s * 0.045;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(i * s * 0.16, -s * 0.08); ctx.lineTo(i * s * 0.12, s * 0.34); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.10); ctx.lineTo(s * 0.36, s * 0.10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.34, s * 0.23); ctx.lineTo(s * 0.34, s * 0.23); ctx.stroke();
  ctx.restore();
}

/* 리본 띠 (꾸밈용, 글자 없음) */
function d_ribbon(ctx, s, c) {
  const W = s * 1.32, H = s * 0.56;
  ctx.save();
  softShadow(ctx, s, 0.8);
  /* 왼쪽 꼬리 */
  ctx.fillStyle = c;
  ctx.globalAlpha = 0.82;
  poly(ctx, [[-W / 2, -H * 0.12], [-W * 0.30, -H * 0.12], [-W * 0.30, H * 0.46], [-W / 2, H * 0.34], [-W * 0.44, H * 0.11]]);
  ctx.fill();
  poly(ctx, [[W / 2, -H * 0.12], [W * 0.30, -H * 0.12], [W * 0.30, H * 0.46], [W / 2, H * 0.34], [W * 0.44, H * 0.11]]);
  ctx.fill();
  ctx.globalAlpha = 1;
  /* 가운데 띠 */
  ctx.fillStyle = c;
  rr(ctx, -W * 0.33, -H * 0.36, W * 0.66, H * 0.72, s * 0.045); ctx.fill();
  clearShadow(ctx);
  /* 접힘 그늘 */
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  poly(ctx, [[-W * 0.33, H * 0.36], [-W * 0.30, H * 0.44], [-W * 0.30, H * 0.36]]); ctx.fill();
  poly(ctx, [[W * 0.33, H * 0.36], [W * 0.30, H * 0.44], [W * 0.30, H * 0.36]]); ctx.fill();
  /* 흰 스티치 */
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = s * 0.018;
  ctx.setLineDash([s * 0.04, s * 0.03]);
  ctx.beginPath(); ctx.moveTo(-W * 0.30, -H * 0.27); ctx.lineTo(W * 0.30, -H * 0.27); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-W * 0.30, H * 0.27); ctx.lineTo(W * 0.30, H * 0.27); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/* 마스킹 테이프 */
function d_tape(ctx, s, c) {
  const W = s * 1.30, H = s * 0.36;
  ctx.save();
  ctx.rotate(-0.16);
  ctx.globalAlpha = 0.86;
  ctx.fillStyle = c;
  ctx.beginPath();
  const teeth = 7;
  ctx.moveTo(-W / 2, -H / 2);
  ctx.lineTo(W / 2, -H / 2);
  for (let i = 0; i <= teeth; i++) {
    const y = -H / 2 + (H * i) / teeth;
    ctx.lineTo(W / 2 + (i % 2 === 0 ? H * 0.12 : 0), y);
  }
  ctx.lineTo(-W / 2, H / 2);
  for (let i = teeth; i >= 0; i--) {
    const y = -H / 2 + (H * i) / teeth;
    ctx.lineTo(-W / 2 - (i % 2 === 0 ? H * 0.12 : 0), y);
  }
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(-W * 0.42 + i * W * 0.18, -H * 0.42, W * 0.035, H * 0.84);
  }
  ctx.restore();
}

/* 말풍선 */
function d_bubble(ctx, s, c) {
  const w = s * 0.94, h = s * 0.68;
  ctx.save();
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  rr(ctx, -w / 2, -h / 2, w, h, s * 0.16); ctx.fill();
  /* 꼬리 */
  poly(ctx, [[-w * 0.22, h * 0.42], [-w * 0.06, h * 0.42], [-w * 0.30, h * 0.66]]); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = s * 0.025;
  rr(ctx, -w / 2, -h / 2, w, h, s * 0.16); ctx.stroke();
  /* 반짝이 점 */
  const ink = inkOn(c);
  ctx.fillStyle = ink;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * s * 0.18, -h * 0.04, s * 0.04, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/* 가격 태그 */
function d_pricetag(ctx, s, c) {
  ctx.save();
  ctx.rotate(-0.28);
  softShadow(ctx, s, 0.8);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-s * 0.36, -s * 0.36);
  ctx.lineTo(s * 0.06, -s * 0.36);
  ctx.lineTo(s * 0.44, 0);
  ctx.lineTo(s * 0.06, s * 0.36);
  ctx.lineTo(-s * 0.36, s * 0.36);
  ctx.closePath(); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = s * 0.025; ctx.stroke();
  /* 구멍 */
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-s * 0.22, 0, s * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.arc(-s * 0.22, 0, s * 0.06, 0, Math.PI * 2); ctx.stroke();
  const ink = inkOn(c);
  ctext(ctx, '₩', s * 0.09, 0, s * 0.34, 900, ink, s * 0.4, 0);
  ctx.restore();
}

/* 시계 */
function d_clock(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.7);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = c; ctx.lineWidth = s * 0.075; ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, Math.PI * 2); ctx.stroke();
  /* 눈금 */
  ctx.strokeStyle = c; ctx.lineWidth = s * 0.03; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r1 = i % 3 === 0 ? s * 0.28 : s * 0.32;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * s * 0.35, Math.sin(a) * s * 0.35); ctx.stroke();
  }
  /* 바늘 */
  ctx.strokeStyle = '#141414'; ctx.lineWidth = s * 0.05;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.15, s * 0.08); ctx.stroke();
  ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(0, 0, s * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* 가위 · 절취선 */
function d_cut(ctx, s, c) {
  const W = s * 1.42, H = s * 0.42;
  ctx.save();
  const ink = inkOn(c) === '#141414' ? '#141414' : c;
  /* 절취 점선 */
  ctx.strokeStyle = ink; ctx.lineWidth = s * 0.035; ctx.setLineDash([s * 0.09, s * 0.07]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-W * 0.10, 0); ctx.lineTo(W * 0.48, 0); ctx.stroke();
  ctx.setLineDash([]);
  /* 가위: 두 고리 + 두 날 */
  ctx.strokeStyle = c !== '#FFFFFF' ? c : '#141414';
  ctx.lineWidth = s * 0.045;
  const ox = -W * 0.34;
  ctx.beginPath(); ctx.arc(ox - s * 0.10, -s * 0.11, s * 0.085, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(ox - s * 0.10, s * 0.11, s * 0.085, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  poly(ctx, [[ox - s * 0.02, -s * 0.04], [ox + s * 0.38, s * 0.10], [ox + s * 0.34, s * 0.17], [ox - s * 0.06, s * 0.03]]); ctx.fill();
  poly(ctx, [[ox - s * 0.02, s * 0.04], [ox + s * 0.38, -s * 0.10], [ox + s * 0.34, -s * 0.17], [ox - s * 0.06, -s * 0.03]]); ctx.fill();
  ctx.beginPath(); ctx.arc(ox + s * 0.01, 0, s * 0.025, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* ════════════════════════════════════════════════════════
 * 4. v3.7.7 추가 — 마트 현장 배지 · 업종 · 계절 아이콘 (자체 벡터 54종)
 *    · 모든 도형·글자를 코드로 직접 그림(외부 이미지·아이콘 폰트 0)
 * ════════════════════════════════════════════════════════ */

/* 공용: 둥근 리본 배지 (한 줄/두 줄) */
function badgePill(ctx, s, c, text, o = {}) {
  const w = s * (o.w || 1.24), h = s * (o.h || 0.5);
  ctx.save();
  softShadow(ctx, s, 0.65);
  ctx.fillStyle = c;
  rr(ctx, -w / 2, -h / 2, w, h, h * 0.30); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = o.border || 'rgba(255,255,255,.62)';
  ctx.lineWidth = Math.max(1, s * 0.028);
  rr(ctx, -w / 2 + s * 0.038, -h / 2 + s * 0.038, w - s * 0.076, h - s * 0.076, h * 0.22); ctx.stroke();
  ctext(ctx, text, 0, o.sub ? -h * 0.11 : 0, h * 0.54, 900, inkOn(c), w - s * 0.16, -h * 0.02);
  if (o.sub) ctext(ctx, o.sub, 0, h * 0.26, h * 0.21, 800, inkOn(c), w - s * 0.2, 0);
  ctx.restore();
}

/* 공용: 원형 스탬프 배지 (위/아래 두 줄) */
function badgeCircle(ctx, s, c, top, bottom) {
  ctx.save();
  softShadow(ctx, s, 0.7);
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  const ink = inkOn(c);
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.45; ctx.lineWidth = s * 0.025;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.395, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  if (bottom) {
    ctext(ctx, top, 0, -s * 0.11, s * 0.27, 900, ink, s * 0.66, -s * 0.01);
    ctext(ctx, bottom, 0, s * 0.16, s * 0.165, 800, ink, s * 0.60, 0);
  } else {
    ctext(ctx, top, 0, 0, s * 0.30, 900, ink, s * 0.68, -s * 0.01);
  }
  ctx.restore();
}

/* 공용: 모서리표 배지 (왼쪽 색띠 + 두 줄 글자) */
function badgeTag(ctx, s, c, text, sub, o = {}) {
  const w = s * (o.w || 1.20), h = s * (o.h || 0.52);
  ctx.save();
  softShadow(ctx, s, 0.6);
  ctx.fillStyle = '#FFFFFF';
  rr(ctx, -w / 2, -h / 2, w, h, s * 0.11); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = c; ctx.lineWidth = Math.max(1.2, s * 0.035);
  rr(ctx, -w / 2, -h / 2, w, h, s * 0.11); ctx.stroke();
  ctx.fillStyle = c;
  rr(ctx, -w / 2, -h / 2, s * 0.115, h, s * 0.08); ctx.fill();
  ctext(ctx, text, s * 0.07, sub ? -h * 0.13 : 0, h * 0.43, 900, '#14161C', w - s * 0.25, -s * 0.01);
  if (sub) ctext(ctx, sub, s * 0.07, h * 0.21, h * 0.175, 800, c, w - s * 0.28, 0);
  ctx.restore();
}

/* ── 할인·특가 추가 10종 ─────────────────────────────── */
function d_recommend(ctx, s, c) {
  ctx.save();
  softShadow(ctx, s, 0.6);
  ctx.fillStyle = '#FFD400'; starPath(ctx, 0, -s * 0.12, s * 0.35, s * 0.15, 5); ctx.fill();
  clearShadow(ctx);
  ctext(ctx, 'MD', 0, -s * 0.13, s * 0.16, 900, '#14161C', s * 0.36, 0);
  ctx.fillStyle = c || '#E11D2E';
  rr(ctx, -s * 0.42, s * 0.14, s * 0.84, s * 0.28, s * 0.09); ctx.fill();
  ctext(ctx, '추천', 0, s * 0.285, s * 0.20, 900, '#FFFFFF', s * 0.72, 0);
  ctx.restore();
}
function d_lowest(ctx, s, c) {
  badgePill(ctx, s, c || '#14161C', '최저가', { w: 1.30, h: 0.50 });
  ctx.save(); ctx.strokeStyle = '#FFD400'; ctx.lineWidth = s * 0.055; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.34, s * 0.42); ctx.lineTo(s * 0.34, s * 0.42); ctx.stroke();
  ctx.restore();
}
function d_shock(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.6);
  ctx.fillStyle = '#FFD400'; burstPath(ctx, 0, 0, s * 0.50, s * 0.40, 14); ctx.fill();
  ctx.fillStyle = c || '#E11D2E'; burstPath(ctx, 0, 0, s * 0.43, s * 0.34, 14); ctx.fill();
  clearShadow(ctx);
  ctext(ctx, '파격', 0, -s * 0.11, s * 0.26, 900, '#FFFFFF', s * 0.56, 0);
  ctext(ctx, '세일', 0, s * 0.13, s * 0.26, 900, '#FFD400', s * 0.56, 0);
  ctx.restore();
}
function d_bonus(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.6);
  ctx.fillStyle = c || '#FF7A00';
  rr(ctx, -s * 0.30, -s * 0.20, s * 0.60, s * 0.36, s * 0.07); ctx.fill();
  rr(ctx, -s * 0.34, -s * 0.31, s * 0.68, s * 0.15, s * 0.05); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#FFFFFF'; rr(ctx, -s * 0.055, -s * 0.31, s * 0.11, s * 0.47, s * 0.02); ctx.fill();
  ctx.fillStyle = '#FFD400'; rr(ctx, -s * 0.10, -s * 0.42, s * 0.20, s * 0.13, s * 0.05); ctx.fill();
  ctext(ctx, '덤증정', 0, s * 0.36, s * 0.21, 900, inkOn(c || '#FF7A00'), s * 0.80, 0);
  ctx.restore();
}
function d_perlimit(ctx, s, c) { badgeCircle(ctx, s, c || '#1D4ED8', '1인', '한정'); }
function d_weekend(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.6);
  ctx.fillStyle = '#FFFFFF'; rr(ctx, -s * 0.40, -s * 0.36, s * 0.80, s * 0.72, s * 0.10); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = c || '#E11D2E'; rr(ctx, -s * 0.40, -s * 0.36, s * 0.80, s * 0.23, s * 0.10); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  [-s * 0.22, 0, s * 0.22].forEach((x) => { rr(ctx, x - s * 0.025, -s * 0.43, s * 0.05, s * 0.13, s * 0.025); ctx.fill(); });
  ctext(ctx, '주말특가', 0, s * 0.15, s * 0.185, 900, '#14161C', s * 0.70, 0);
  ctx.restore();
}
function d_sale(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.6); ctx.rotate(-0.12);
  ctx.fillStyle = '#14161C'; burstPath(ctx, 0, 0, s * 0.48, s * 0.37, 16); ctx.fill();
  ctx.fillStyle = c || '#FFD400'; burstPath(ctx, 0, 0, s * 0.40, s * 0.31, 16); ctx.fill();
  clearShadow(ctx);
  ctext(ctx, 'SALE', 0, 0, s * 0.26, 900, '#14161C', s * 0.62, 0);
  ctx.restore();
}
function d_countdown(ctx, s, c) {
  const col = c || '#E11D2E';
  ctx.save(); softShadow(ctx, s, 0.6);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.052; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.19, s * 0.10); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, s * 0.042, 0, Math.PI * 2); ctx.fill();
  ctext(ctx, '카운트다운', 0, s * 0.32, s * 0.125, 900, '#FFFFFF', s * 0.72, 0);
  ctx.restore();
}
function d_special(ctx, s, c) { badgeCircle(ctx, s, c || '#FFD400', '특가', ''); }
function d_clearance(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.6);
  ctx.fillStyle = '#14161C'; rr(ctx, -s * 0.46, -s * 0.30, s * 0.92, s * 0.60, s * 0.08); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = c || '#FFD400';
  for (let i = -3; i <= 3; i++) {
    poly(ctx, [[i * s * 0.13 - s * 0.05, -s * 0.30], [i * s * 0.13 + s * 0.05, -s * 0.30], [i * s * 0.13 + s * 0.19, s * 0.30], [i * s * 0.13 + s * 0.09, s * 0.30]]); ctx.fill();
  }
  ctx.fillStyle = '#14161C'; rr(ctx, -s * 0.35, -s * 0.19, s * 0.70, s * 0.38, s * 0.05); ctx.fill();
  ctext(ctx, '재고정리', 0, 0, s * 0.20, 900, c || '#FFD400', s * 0.64, 0);
  ctx.restore();
}

/* ── 신선·산지 추가 10종 ─────────────────────────────── */
function d_harvest(ctx, s, c) { badgeTag(ctx, s, c || '#15803D', '당일수확', '싱싱 그대로', { w: 1.28 }); }
function d_sweet(ctx, s, c) { badgeCircle(ctx, s, c || '#F97316', '당도', '보장'); }
function d_coldchain(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = c || '#0891B2'; ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.048; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.24); ctx.stroke(); }
  ctext(ctx, '저온보관', 0, s * 0.33, s * 0.135, 900, '#FFFFFF', s * 0.74, 0);
  ctx.restore();
}
function d_natural(ctx, s, c) { badgeTag(ctx, s, c || '#0F766E', '자연산', '바다 그대로', { w: 1.20 }); }
function d_farmdirect(ctx, s, c) { badgePill(ctx, s, c || '#0E7C4A', '농장직거래', { w: 1.36, h: 0.5 }); }
function d_clean(ctx, s, c) { badgeCircle(ctx, s, c || '#0EA5E9', '깨끗한', '세척 완료'); }
function d_safecheck(ctx, s, c) { badgePill(ctx, s, c || '#1D4ED8', '안전검사', { w: 1.32, h: 0.52, sub: '통과' }); }
function d_premium(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.6);
  poly(ctx, [[0, -s * 0.43], [s * 0.40, -s * 0.02], [0, s * 0.43], [-s * 0.40, -s * 0.02]]);
  ctx.fillStyle = c || '#9A6B00'; ctx.fill(); clearShadow(ctx);
  ctx.strokeStyle = '#FFF3C4'; ctx.lineWidth = s * 0.03; ctx.stroke();
  ctext(ctx, '프리미엄', 0, 0, s * 0.16, 900, '#FFF8E1', s * 0.56, 0);
  ctx.restore();
}
function d_localfarm(ctx, s, c) { badgeTag(ctx, s, c || '#16A34A', '산지수확', '오늘 아침', { w: 1.24 }); }
function d_crispy(ctx, s, c) { badgePill(ctx, s, c || '#65A30D', '싱싱아삭', { w: 1.30, h: 0.5 }); }

/* ── 업종·코너 20종 ──────────────────────────────────── */
function d_meat(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = c || '#B91C1C'; ctx.beginPath(); ctx.ellipse(0, -s * 0.10, s * 0.40, s * 0.26, -0.15, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#FCA5A5'; ctx.lineWidth = s * 0.045;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.10, s * 0.30, s * 0.18, -0.15, 0.2, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; rr(ctx, -s * 0.36, s * 0.15, s * 0.72, s * 0.25, s * 0.08); ctx.fill();
  ctext(ctx, '정육', 0, s * 0.28, s * 0.19, 900, c || '#B91C1C', s * 0.60, 0);
  ctx.restore();
}
function d_hanwoo(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = '#14161C'; rr(ctx, -s * 0.42, -s * 0.36, s * 0.84, s * 0.72, s * 0.10); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#D4AF37'; ctx.lineWidth = s * 0.03; rr(ctx, -s * 0.37, -s * 0.31, s * 0.74, s * 0.62, s * 0.07); ctx.stroke();
  ctext(ctx, '한우', 0, -s * 0.07, s * 0.28, 900, '#F5D67B', s * 0.60, 0);
  ctext(ctx, '1++ · 국내산', 0, s * 0.22, s * 0.105, 800, '#E5E7EB', s * 0.66, 0);
  ctx.restore();
}
function d_pork(ctx, s, c) { badgeTag(ctx, s, c || '#DB2777', '돼지고기', '삼겹 · 목살', { w: 1.32 }); }
function d_chicken(ctx, s, c) { badgeTag(ctx, s, c || '#D97706', '닭고기', '국내산 · 신선', { w: 1.30 }); }
function d_fish(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = c || '#1D4ED8'; rr(ctx, -s * 0.46, -s * 0.30, s * 0.92, s * 0.62, s * 0.12); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(-s * 0.06, -s * 0.07, s * 0.24, s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  poly(ctx, [[s * 0.15, -s * 0.07], [s * 0.36, -s * 0.21], [s * 0.36, s * 0.07]]); ctx.fill();
  ctx.fillStyle = c || '#1D4ED8'; ctx.beginPath(); ctx.arc(-s * 0.20, -s * 0.09, s * 0.032, 0, Math.PI * 2); ctx.fill();
  ctext(ctx, '수산·활어', 0, s * 0.21, s * 0.155, 900, '#FFFFFF', s * 0.80, 0);
  ctx.restore();
}
function d_fruit(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = c || '#16A34A'; rr(ctx, -s * 0.44, -s * 0.26, s * 0.88, s * 0.64, s * 0.14); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#F87171'; ctx.beginPath(); ctx.arc(-s * 0.13, -s * 0.10, s * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(s * 0.13, -s * 0.08, s * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#15803D'; ctx.beginPath(); ctx.ellipse(-s * 0.02, -s * 0.25, s * 0.09, s * 0.045, -0.5, 0, Math.PI * 2); ctx.fill();
  ctext(ctx, '청과', 0, s * 0.22, s * 0.19, 900, '#FFFFFF', s * 0.70, 0);
  ctx.restore();
}
function d_veggie(ctx, s, c) { badgeTag(ctx, s, c || '#15803D', '채소', '국내산 · 산지', { w: 1.28 }); }
function d_rice(ctx, s, c) { badgeTag(ctx, s, c || '#A16207', '쌀·잡곡', '국내산', { w: 1.30 }); }
function d_bakery(ctx, s, c) { badgeTag(ctx, s, c || '#92400E', '빵·베이커리', '오늘 구운', { w: 1.42 }); }
function d_dairy(ctx, s, c) { badgeTag(ctx, s, c || '#0284C7', '음료·유제품', '냉장 신선', { w: 1.44 }); }
function d_deli(ctx, s, c) { badgeTag(ctx, s, c || '#EA580C', '델리·반찬', '오늘 만든', { w: 1.36 }); }
function d_easy(ctx, s, c) { badgeTag(ctx, s, c || '#7C3AED', '간편식', '데우면 끝', { w: 1.24 }); }
function d_snack(ctx, s, c) { badgeTag(ctx, s, c || '#DB2777', '과자·간식', '인기 간식', { w: 1.32 }); }
function d_living(ctx, s, c) { badgeTag(ctx, s, c || '#0D9488', '생활용품', '매일 쓰는', { w: 1.36 }); }
function d_coffee(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = c || '#6B3F1D'; rr(ctx, -s * 0.42, -s * 0.34, s * 0.84, s * 0.70, s * 0.14); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#FFFFFF';
  rr(ctx, -s * 0.16, -s * 0.20, s * 0.30, s * 0.28, s * 0.05); ctx.fill();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.045; ctx.beginPath(); ctx.arc(s * 0.17, -s * 0.06, s * 0.08, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctext(ctx, '커피', 0, s * 0.24, s * 0.18, 900, '#FFF7ED', s * 0.66, 0);
  ctx.restore();
}
function d_card(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = c || '#1E3A8A'; rr(ctx, -s * 0.46, -s * 0.28, s * 0.92, s * 0.66, s * 0.10); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#FFFFFF'; rr(ctx, -s * 0.46, -s * 0.16, s * 0.92, s * 0.12, 0); ctx.fill();
  ctx.fillStyle = '#FBBF24'; rr(ctx, -s * 0.34, -s * 0.02, s * 0.16, s * 0.11, s * 0.02); ctx.fill();
  ctext(ctx, '카드결제', 0, s * 0.15, s * 0.155, 900, '#FFFFFF', s * 0.78, 0);
  ctx.restore();
}
function d_localpay(ctx, s, c) { badgeTag(ctx, s, c || '#15803D', '지역화폐', '사랑상품권', { w: 1.38 }); }
function d_coupon(ctx, s, c) { badgeTag(ctx, s, c || '#DC2626', '쿠폰', '지금 쓰세요', { w: 1.28 }); }
function d_pet(ctx, s, c) { badgeTag(ctx, s, c || '#F97316', '반려동물', '용품 · 간식', { w: 1.34 }); }
function d_baby(ctx, s, c) { badgeTag(ctx, s, c || '#3B82F6', '유아·아동', '용품 · 완구', { w: 1.32 }); }

/* ── 장식·화살표 추가 14종 ───────────────────────────── */
function d_arrowup(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55); ctx.fillStyle = c || '#E11D2E';
  poly(ctx, [[0, -s * 0.42], [s * 0.34, -s * 0.06], [s * 0.14, -s * 0.06], [s * 0.14, s * 0.40], [-s * 0.14, s * 0.40], [-s * 0.14, -s * 0.06], [-s * 0.34, -s * 0.06]]);
  ctx.fill(); clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = s * 0.035; poly(ctx, [[0, -s * 0.34], [s * 0.25, -s * 0.08], [s * 0.09, -s * 0.08], [s * 0.09, s * 0.33], [-s * 0.09, s * 0.33], [-s * 0.09, -s * 0.08], [-s * 0.25, -s * 0.08]]); ctx.stroke();
  ctx.restore();
}
function d_arrowleft(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55); ctx.fillStyle = c || '#1D4ED8'; ctx.translate(s * 0.04, 0);
  poly(ctx, [[-s * 0.34, 0], [s * 0.06, -s * 0.34], [s * 0.06, -s * 0.14], [s * 0.36, -s * 0.14], [s * 0.36, s * 0.14], [s * 0.06, s * 0.14], [s * 0.06, s * 0.34]]);
  ctx.fill(); clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = s * 0.035; ctx.stroke();
  ctx.restore();
}
function d_check(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.6);
  ctx.fillStyle = c || '#16A34A'; ctx.beginPath(); ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * 0.11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.22, s * 0.01); ctx.lineTo(-s * 0.05, s * 0.18); ctx.lineTo(s * 0.24, -s * 0.16); ctx.stroke();
  ctx.restore();
}
function d_smile(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = c || '#FFD400'; ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#14161C';
  ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.10, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.15, -s * 0.10, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#14161C'; ctx.lineWidth = s * 0.055; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.24, 0.22 * Math.PI, 0.78 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,120,.55)';
  ctx.beginPath(); ctx.arc(-s * 0.28, s * 0.06, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.28, s * 0.06, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function d_sun(ctx, s, c) {
  const col = c || '#FB923C';
  ctx.save(); softShadow(ctx, s, 0.5);
  ctx.fillStyle = col;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.save(); ctx.rotate(a); rr(ctx, -s * 0.035, -s * 0.46, s * 0.07, s * 0.17, s * 0.035); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#14161C';
  ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.04, s * 0.035, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.09, -s * 0.04, s * 0.035, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#14161C'; ctx.lineWidth = s * 0.032; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, s * 0.01, s * 0.13, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  ctx.restore();
}
function d_snow(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.45);
  ctx.strokeStyle = c || '#0284C7'; ctx.lineWidth = s * 0.065; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3; ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.26); ctx.lineTo(-s * 0.10, -s * 0.35); ctx.moveTo(0, -s * 0.26); ctx.lineTo(s * 0.10, -s * 0.35); ctx.stroke();
    ctx.restore();
  }
  clearShadow(ctx);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, s * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function d_maple(ctx, s, c) {
  const col = c || '#EA580C';
  ctx.save(); softShadow(ctx, s, 0.5);
  ctx.fillStyle = col;
  ctx.beginPath();
  const pts = [[0, -0.44], [0.09, -0.24], [0.20, -0.30], [0.18, -0.10], [0.40, -0.12], [0.30, 0.06], [0.42, 0.20], [0.18, 0.22], [0.16, 0.36], [0, 0.28], [-0.16, 0.36], [-0.18, 0.22], [-0.42, 0.20], [-0.30, 0.06], [-0.40, -0.12], [-0.18, -0.10], [-0.20, -0.30], [-0.09, -0.24]];
  pts.forEach(([x, y], i) => { const fn = i ? 'lineTo' : 'moveTo'; ctx[fn](x * s, y * s); });
  ctx.closePath(); ctx.fill(); clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = s * 0.03; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, s * 0.26); ctx.lineTo(0, -s * 0.28); ctx.moveTo(0, s * 0.08); ctx.lineTo(s * 0.18, -s * 0.02); ctx.moveTo(0, s * 0.08); ctx.lineTo(-s * 0.18, -s * 0.02); ctx.stroke();
  ctx.restore();
}
function d_flower(ctx, s, c) {
  const col = c || '#F472B6';
  ctx.save(); softShadow(ctx, s, 0.45);
  ctx.fillStyle = col;
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.24, s * 0.19, s * 0.12, a, 0, Math.PI * 2); ctx.fill(); }
  clearShadow(ctx);
  ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(0, 0, s * 0.065, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function d_sparkle(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.4);
  const col = c || '#FFD400';
  ctx.fillStyle = col; starPath(ctx, -s * 0.08, -s * 0.06, s * 0.38, s * 0.09, 4); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; starPath(ctx, s * 0.27, -s * 0.27, s * 0.20, s * 0.05, 4); ctx.fill();
  ctx.fillStyle = col; starPath(ctx, s * 0.26, s * 0.24, s * 0.16, s * 0.04, 4); ctx.fill();
  clearShadow(ctx);
  ctx.restore();
}
function d_medal(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.5);
  ctx.fillStyle = '#1D4ED8'; poly(ctx, [[-s * 0.20, -s * 0.46], [-s * 0.04, -s * 0.46], [s * 0.06, -s * 0.08], [-s * 0.08, -s * 0.08]]); ctx.fill();
  ctx.fillStyle = '#DC2626'; poly(ctx, [[s * 0.20, -s * 0.46], [s * 0.04, -s * 0.46], [-s * 0.06, -s * 0.08], [s * 0.08, -s * 0.08]]); ctx.fill();
  ctx.fillStyle = c || '#FBBF24'; ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.27, 0, Math.PI * 2); ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = '#B45309'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.21, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#FFFBEB'; starPath(ctx, 0, s * 0.12, s * 0.13, s * 0.055, 5); ctx.fill();
  ctx.restore();
}
function d_gift(ctx, s, c) {
  const col = c || '#E11D2E';
  ctx.save(); softShadow(ctx, s, 0.55);
  ctx.fillStyle = col; rr(ctx, -s * 0.34, -s * 0.06, s * 0.68, s * 0.46, s * 0.07); ctx.fill();
  rr(ctx, -s * 0.40, -s * 0.20, s * 0.80, s * 0.17, s * 0.06); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#FFD400'; rr(ctx, -s * 0.065, -s * 0.20, s * 0.13, s * 0.60, s * 0.02); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-s * 0.16, -s * 0.30, s * 0.14, s * 0.085, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(s * 0.16, -s * 0.30, s * 0.14, s * 0.085, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function d_house(ctx, s, c) {
  ctx.save(); softShadow(ctx, s, 0.5);
  ctx.fillStyle = c || '#E11D2E'; poly(ctx, [[0, -s * 0.42], [s * 0.46, -s * 0.02], [-s * 0.46, -s * 0.02]]); ctx.fill();
  ctx.fillStyle = '#FFF7ED'; rr(ctx, -s * 0.34, -s * 0.02, s * 0.68, s * 0.42, s * 0.04); ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = '#B45309'; rr(ctx, -s * 0.09, s * 0.12, s * 0.18, s * 0.28, s * 0.02); ctx.fill();
  ctx.fillStyle = '#60A5FA'; rr(ctx, -s * 0.26, s * 0.08, s * 0.13, s * 0.13, s * 0.02); ctx.fill();
  rr(ctx, s * 0.13, s * 0.08, s * 0.13, s * 0.13, s * 0.02); ctx.fill();
  ctx.restore();
}
function d_drop(ctx, s, c) {
  const col = c || '#0EA5E9';
  ctx.save(); softShadow(ctx, s, 0.45);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, -s * 0.44);
  ctx.bezierCurveTo(s * 0.34, -s * 0.06, s * 0.38, s * 0.14, s * 0.32, s * 0.26);
  ctx.arc(0, s * 0.20, s * 0.32, 0.24 * Math.PI, 0.76 * Math.PI, false);
  ctx.bezierCurveTo(-s * 0.38, s * 0.14, -s * 0.34, -s * 0.06, 0, -s * 0.44);
  ctx.closePath(); ctx.fill(); clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = s * 0.05; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-s * 0.04, s * 0.16, s * 0.17, Math.PI * 0.9, Math.PI * 1.35); ctx.stroke();
  ctx.restore();
}
function d_leaf(ctx, s, c) {
  const col = c || '#16A34A';
  ctx.save(); softShadow(ctx, s, 0.45); ctx.rotate(-0.35);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.30);
  ctx.bezierCurveTo(-s * 0.42, -s * 0.20, -s * 0.05, -s * 0.42, s * 0.38, -s * 0.36);
  ctx.bezierCurveTo(s * 0.36, s * 0.06, s * 0.12, s * 0.38, -s * 0.36, s * 0.30);
  ctx.closePath(); ctx.fill(); clearShadow(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = s * 0.035; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.34, s * 0.28); ctx.lineTo(s * 0.28, -s * 0.26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.10, s * 0.04); ctx.lineTo(-s * 0.06, -s * 0.14); ctx.moveTo(s * 0.06, -s * 0.05); ctx.lineTo(s * 0.22, -s * 0.06); ctx.stroke();
  ctx.restore();
}

/* ════════════════════════════════════════════════════════
 * 카탈로그
 * ════════════════════════════════════════════════════════ */
export const STICKERS = [
  /* sale 16 (기존) */
  { id: 'bomb', name: '폭탄특가', tab: 'sale', colorable: true, color: '#E11D2E', box: [0.98, 0.96], draw: d_bomb, preview: 0.70 },
  { id: 'super', name: '초특가', tab: 'sale', colorable: true, color: '#FFD400', box: [0.98, 0.98], draw: d_super, preview: 0.80 },
  { id: 'today', name: '오늘만', tab: 'sale', colorable: true, color: '#E11D2E', box: [1.0, 0.48], draw: d_today, preview: 0.88 },
  { id: 'limited', name: '한정수량', tab: 'sale', colorable: true, color: '#14161C', box: [1.04, 0.50], draw: d_limited, preview: 0.90 },
  { id: 'plus1', name: '1+1', tab: 'sale', colorable: true, color: '#E11D2E', box: [0.95, 0.95], draw: d_plus1, preview: 0.80 },
  { id: 'plus2', name: '2+1', tab: 'sale', colorable: true, color: '#0E7C4A', box: [0.95, 0.95], draw: d_plus2, preview: 0.80 },
  { id: 'plus3', name: '3+1', tab: 'sale', colorable: true, color: '#1D4ED8', box: [0.95, 0.95], draw: d_plus3, preview: 0.80 },
  { id: 'closing', name: '마감임박', tab: 'sale', colorable: true, color: '#E11D2E', box: [1.10, 0.46], draw: d_closing, preview: 0.92 },
  { id: 'best', name: 'BEST', tab: 'sale', colorable: false, color: '#FFD700', box: [0.95, 1.08], draw: d_best, preview: 0.72 },
  { id: 'new', name: 'NEW', tab: 'sale', colorable: true, color: '#0E7C4A', box: [0.98, 0.98], draw: d_new, preview: 0.78 },
  { id: 'hot', name: '인기폭주', tab: 'sale', colorable: true, color: '#E11D2E', box: [1.0, 0.60], draw: d_hot, preview: 0.80 },
  { id: 'instant', name: '즉시할인', tab: 'sale', colorable: true, color: '#C8102E', box: [1.05, 0.50], draw: d_instant, preview: 0.86 },
  { id: 'half', name: '반값', tab: 'sale', colorable: true, color: '#FFD400', box: [0.92, 0.92], draw: d_half, preview: 0.80 },
  { id: 'timesale', name: '타임세일', tab: 'sale', colorable: true, color: '#FFD400', box: [1.08, 0.46], draw: d_timesale, preview: 0.86 },
  { id: 'soldout', name: '품절임박', tab: 'sale', colorable: false, color: '#FFD400', box: [0.94, 1.06], draw: d_soldout, preview: 0.70 },
  { id: 'uniform', name: '균일가', tab: 'sale', colorable: true, color: '#1D4ED8', box: [1.0, 0.50], draw: d_uniform, preview: 0.84 },

  /* fresh 10 (기존) */
  { id: 'kr', name: '국내산', tab: 'fresh', colorable: false, color: '#0B6B40', box: [0.98, 0.46], draw: d_kr, preview: 0.88 },
  { id: 'direct', name: '산지직송', tab: 'fresh', colorable: false, color: '#0B5D3B', box: [1.06, 0.46], draw: d_direct, preview: 0.86 },
  { id: 'todayin', name: '당일입고', tab: 'fresh', colorable: false, color: '#FF7A00', box: [1.0, 0.46], draw: d_todayin, preview: 0.86 },
  { id: 'organic', name: '유기농', tab: 'fresh', colorable: false, color: '#15803D', box: [0.92, 0.92], draw: d_organic, preview: 0.78 },
  { id: 'nopest', name: '무농약', tab: 'fresh', colorable: false, color: '#0F766E', box: [0.84, 0.96], draw: d_nopest, preview: 0.74 },
  { id: 'cold', name: '냉장', tab: 'fresh', colorable: false, color: '#1D4ED8', box: [0.92, 0.92], draw: d_cold, preview: 0.78 },
  { id: 'frozen', name: '냉동', tab: 'fresh', colorable: false, color: '#0891B2', box: [0.86, 0.86], draw: d_frozen, preview: 0.76 },
  { id: 'freshok', name: '신선보장', tab: 'fresh', colorable: false, color: '#16A34A', box: [1.04, 0.46], draw: d_freshok, preview: 0.88 },
  { id: 'grade1', name: '1등급', tab: 'fresh', colorable: false, color: '#FFD700', box: [0.84, 0.96], draw: d_grade1, preview: 0.72 },
  { id: 'jeju', name: '제주산', tab: 'fresh', colorable: false, color: '#F97316', box: [0.92, 0.92], draw: d_jeju, preview: 0.76 },

  /* deco 17 (기존) */
  { id: 'burst', name: '폭발선', tab: 'deco', colorable: true, color: '#FFD400', box: [0.98, 0.98], draw: d_burst, preview: 0.86 },
  { id: 'star', name: '별', tab: 'deco', colorable: true, color: '#FFD400', box: [0.96, 0.96], draw: d_star, preview: 0.84 },
  { id: 'bolt', name: '번개', tab: 'deco', colorable: true, color: '#FFD400', box: [0.72, 0.98], draw: d_bolt, preview: 0.76 },
  { id: 'flame', name: '불꽃', tab: 'deco', colorable: true, color: '#FF5A00', box: [0.86, 0.98], draw: d_flame, preview: 0.76 },
  { id: 'crown', name: '왕관', tab: 'deco', colorable: true, color: '#FFD400', box: [0.98, 0.82], draw: d_crown, preview: 0.84 },
  { id: 'thumb', name: '엄지척', tab: 'deco', colorable: true, color: '#FFC107', box: [0.88, 1.0], draw: d_thumb, preview: 0.72 },
  { id: 'heart', name: '하트', tab: 'deco', colorable: true, color: '#E11D2E', box: [0.90, 0.86], draw: d_heart, preview: 0.76 },
  { id: 'arrowdown', name: '아래 화살표', tab: 'deco', colorable: true, color: '#E11D2E', box: [0.72, 0.98], draw: d_arrowdown, preview: 0.72 },
  { id: 'arrowright', name: '오른쪽 화살표', tab: 'deco', colorable: true, color: '#1D4ED8', box: [0.98, 0.70], draw: d_arrowright, preview: 0.82 },
  { id: 'cart', name: '쇼핑카트', tab: 'deco', colorable: true, color: '#14161C', box: [0.98, 0.82], draw: d_cart, preview: 0.80 },
  { id: 'basket', name: '장바구니', tab: 'deco', colorable: true, color: '#0E7C4A', box: [0.92, 0.90], draw: d_basket, preview: 0.78 },
  { id: 'ribbon', name: '리본 띠', tab: 'deco', colorable: true, color: '#E11D2E', box: [1.32, 0.62], draw: d_ribbon, preview: 0.56 },
  { id: 'tape', name: '마스킹 테이프', tab: 'deco', colorable: true, color: '#FFE066', box: [1.36, 0.52], draw: d_tape, preview: 0.52 },
  { id: 'bubble', name: '말풍선', tab: 'deco', colorable: true, color: '#FFFFFF', box: [0.98, 0.96], draw: d_bubble, preview: 0.76 },
  { id: 'pricetag', name: '가격 태그', tab: 'deco', colorable: true, color: '#FFD400', box: [0.90, 0.94], draw: d_pricetag, preview: 0.72 },
  { id: 'clock', name: '시계', tab: 'deco', colorable: true, color: '#14161C', box: [0.90, 0.90], draw: d_clock, preview: 0.76 },
  { id: 'cut', name: '가위·절취선', tab: 'deco', colorable: true, color: '#14161C', box: [1.40, 0.50], draw: d_cut, preview: 0.54 },
  /* ── v3.7.7 추가: sale 10 ── */
  { id: 'recommend', name: '추천', tab: 'sale', colorable: true, color: '#E11D2E', box: [0.92, 0.98], draw: d_recommend, preview: 0.78 },
  { id: 'lowest', name: '최저가', tab: 'sale', colorable: true, color: '#14161C', box: [1.30, 0.62], draw: d_lowest, preview: 0.70 },
  { id: 'shock', name: '파격세일', tab: 'sale', colorable: true, color: '#E11D2E', box: [0.98, 0.98], draw: d_shock, preview: 0.78 },
  { id: 'bonus', name: '덤증정', tab: 'sale', colorable: true, color: '#FF7A00', box: [0.98, 0.98], draw: d_bonus, preview: 0.80 },
  { id: 'perlimit', name: '1인한정', tab: 'sale', colorable: true, color: '#1D4ED8', box: [0.95, 0.95], draw: d_perlimit, preview: 0.80 },
  { id: 'weekend', name: '주말특가', tab: 'sale', colorable: true, color: '#E11D2E', box: [0.92, 0.98], draw: d_weekend, preview: 0.78 },
  { id: 'sale', name: 'SALE', tab: 'sale', colorable: true, color: '#FFD400', box: [0.98, 0.98], draw: d_sale, preview: 0.80 },
  { id: 'countdown', name: '카운트다운', tab: 'sale', colorable: true, color: '#E11D2E', box: [0.95, 0.95], draw: d_countdown, preview: 0.80 },
  { id: 'special', name: '특가', tab: 'sale', colorable: true, color: '#FFD400', box: [0.95, 0.95], draw: d_special, preview: 0.80 },
  { id: 'clearance', name: '재고정리', tab: 'sale', colorable: true, color: '#FFD400', box: [1.0, 0.72], draw: d_clearance, preview: 0.76 },

  /* ── v3.7.7 추가: fresh 10 ── */
  { id: 'harvest', name: '당일수확', tab: 'fresh', colorable: true, color: '#15803D', box: [1.28, 0.56], draw: d_harvest, preview: 0.66 },
  { id: 'sweet', name: '당도보장', tab: 'fresh', colorable: true, color: '#F97316', box: [0.95, 0.95], draw: d_sweet, preview: 0.80 },
  { id: 'coldchain', name: '저온보관', tab: 'fresh', colorable: true, color: '#0891B2', box: [0.95, 0.95], draw: d_coldchain, preview: 0.80 },
  { id: 'natural', name: '자연산', tab: 'fresh', colorable: true, color: '#0F766E', box: [1.20, 0.56], draw: d_natural, preview: 0.68 },
  { id: 'farmdirect', name: '농장직거래', tab: 'fresh', colorable: true, color: '#0E7C4A', box: [1.36, 0.52], draw: d_farmdirect, preview: 0.64 },
  { id: 'clean', name: '깨끗한', tab: 'fresh', colorable: true, color: '#0EA5E9', box: [0.95, 0.95], draw: d_clean, preview: 0.80 },
  { id: 'safecheck', name: '안전검사', tab: 'fresh', colorable: true, color: '#1D4ED8', box: [1.32, 0.56], draw: d_safecheck, preview: 0.66 },
  { id: 'premium', name: '프리미엄', tab: 'fresh', colorable: true, color: '#9A6B00', box: [0.86, 0.90], draw: d_premium, preview: 0.82 },
  { id: 'localfarm', name: '산지수확', tab: 'fresh', colorable: true, color: '#16A34A', box: [1.24, 0.56], draw: d_localfarm, preview: 0.68 },
  { id: 'crispy', name: '싱싱아삭', tab: 'fresh', colorable: true, color: '#65A30D', box: [1.30, 0.52], draw: d_crispy, preview: 0.66 },

  /* ── v3.7.7 추가: market 20 ── */
  { id: 'meat', name: '정육', tab: 'market', colorable: true, color: '#B91C1C', box: [0.95, 0.86], draw: d_meat, preview: 0.78 },
  { id: 'hanwoo', name: '한우', tab: 'market', colorable: false, color: '#14161C', box: [0.95, 0.90], draw: d_hanwoo, preview: 0.80 },
  { id: 'pork', name: '돼지고기', tab: 'market', colorable: true, color: '#DB2777', box: [1.32, 0.56], draw: d_pork, preview: 0.66 },
  { id: 'chicken', name: '닭고기', tab: 'market', colorable: true, color: '#D97706', box: [1.30, 0.56], draw: d_chicken, preview: 0.66 },
  { id: 'fish', name: '수산·활어', tab: 'market', colorable: true, color: '#1D4ED8', box: [0.96, 0.70], draw: d_fish, preview: 0.80 },
  { id: 'fruit', name: '청과', tab: 'market', colorable: false, color: '#16A34A', box: [0.94, 0.86], draw: d_fruit, preview: 0.78 },
  { id: 'veggie', name: '채소', tab: 'market', colorable: true, color: '#15803D', box: [1.28, 0.56], draw: d_veggie, preview: 0.66 },
  { id: 'rice', name: '쌀·잡곡', tab: 'market', colorable: true, color: '#A16207', box: [1.30, 0.56], draw: d_rice, preview: 0.66 },
  { id: 'bakery', name: '빵·베이커리', tab: 'market', colorable: true, color: '#92400E', box: [1.42, 0.56], draw: d_bakery, preview: 0.62 },
  { id: 'dairy', name: '음료·유제품', tab: 'market', colorable: true, color: '#0284C7', box: [1.44, 0.56], draw: d_dairy, preview: 0.62 },
  { id: 'deli', name: '델리·반찬', tab: 'market', colorable: true, color: '#EA580C', box: [1.36, 0.56], draw: d_deli, preview: 0.64 },
  { id: 'easy', name: '간편식', tab: 'market', colorable: true, color: '#7C3AED', box: [1.24, 0.56], draw: d_easy, preview: 0.68 },
  { id: 'snack', name: '과자·간식', tab: 'market', colorable: true, color: '#DB2777', box: [1.32, 0.56], draw: d_snack, preview: 0.66 },
  { id: 'living', name: '생활용품', tab: 'market', colorable: true, color: '#0D9488', box: [1.36, 0.56], draw: d_living, preview: 0.64 },
  { id: 'coffee', name: '커피', tab: 'market', colorable: true, color: '#6B3F1D', box: [0.94, 0.88], draw: d_coffee, preview: 0.78 },
  { id: 'card', name: '카드결제', tab: 'market', colorable: true, color: '#1E3A8A', box: [0.96, 0.72], draw: d_card, preview: 0.80 },
  { id: 'localpay', name: '지역화폐', tab: 'market', colorable: true, color: '#15803D', box: [1.38, 0.56], draw: d_localpay, preview: 0.64 },
  { id: 'coupon', name: '쿠폰', tab: 'market', colorable: true, color: '#DC2626', box: [1.28, 0.56], draw: d_coupon, preview: 0.66 },
  { id: 'pet', name: '반려동물', tab: 'market', colorable: true, color: '#F97316', box: [1.34, 0.56], draw: d_pet, preview: 0.64 },
  { id: 'baby', name: '유아·아동', tab: 'market', colorable: true, color: '#3B82F6', box: [1.32, 0.56], draw: d_baby, preview: 0.66 },

  /* ── v3.7.7 추가: deco 14 ── */
  { id: 'arrowup', name: '위 화살표', tab: 'deco', colorable: true, color: '#E11D2E', box: [0.72, 0.98], draw: d_arrowup, preview: 0.76 },
  { id: 'arrowleft', name: '왼쪽 화살표', tab: 'deco', colorable: true, color: '#1D4ED8', box: [0.98, 0.72], draw: d_arrowleft, preview: 0.80 },
  { id: 'check', name: '체크', tab: 'deco', colorable: true, color: '#16A34A', box: [0.92, 0.92], draw: d_check, preview: 0.80 },
  { id: 'smile', name: '스마일', tab: 'deco', colorable: true, color: '#FFD400', box: [0.92, 0.92], draw: d_smile, preview: 0.80 },
  { id: 'sun', name: '해', tab: 'deco', colorable: true, color: '#FB923C', box: [0.98, 0.98], draw: d_sun, preview: 0.86 },
  { id: 'snow', name: '눈꽃', tab: 'deco', colorable: true, color: '#0284C7', box: [0.96, 0.96], draw: d_snow, preview: 0.84 },
  { id: 'maple', name: '단풍잎', tab: 'deco', colorable: true, color: '#EA580C', box: [0.94, 0.92], draw: d_maple, preview: 0.82 },
  { id: 'flower', name: '꽃', tab: 'deco', colorable: true, color: '#F472B6', box: [0.94, 0.94], draw: d_flower, preview: 0.82 },
  { id: 'sparkle', name: '반짝이', tab: 'deco', colorable: true, color: '#FFD400', box: [0.94, 0.92], draw: d_sparkle, preview: 0.82 },
  { id: 'medal', name: '메달', tab: 'deco', colorable: true, color: '#FBBF24', box: [0.80, 1.0], draw: d_medal, preview: 0.78 },
  { id: 'gift', name: '선물', tab: 'deco', colorable: true, color: '#E11D2E', box: [0.94, 0.90], draw: d_gift, preview: 0.80 },
  { id: 'house', name: '집', tab: 'deco', colorable: true, color: '#E11D2E', box: [0.94, 0.90], draw: d_house, preview: 0.80 },
  { id: 'drop', name: '물방울', tab: 'deco', colorable: true, color: '#0EA5E9', box: [0.80, 0.96], draw: d_drop, preview: 0.78 },
  { id: 'leaf', name: '잎사귀', tab: 'deco', colorable: true, color: '#16A34A', box: [0.94, 0.90], draw: d_leaf, preview: 0.82 }
];

export const STICKER_MAP = Object.fromEntries(STICKERS.map((x) => [x.id, x]));

/* 해당 탭의 스티커 목록 */
export function stickersByTab(tab) {
  return STICKERS.filter((x) => x.tab === tab);
}

/* 캔버스(내보내기 포함)에 스티커 하나 그리기 */
export function drawSticker(ctx, item, W, H) {
  const def = item && STICKER_MAP[item.id];
  if (!def) {
    /* v3.8.2 — QR 코드 · 바코드(EAN-13 / CODE128) 요소 */
    if (isCodeItem(item)) return drawCodeItem(ctx, item, W, H);
    return null;
  }
  const unit = Math.min(W, H) / 1200;
  const size = Math.max(28, Number(item.size) || 220) * unit;
  const cx = (Number(item.x) || 0.5) * W;
  const cy = (Number(item.y) || 0.5) * H;
  const rot = ((Number(item.rot) || 0) * Math.PI) / 180;
  const color = item.color || def.color;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  try { def.draw(ctx, size, color, item); } catch (e) { /* 그리기 실패는 건너뜀 */ }
  ctx.restore();
  return { cx, cy, size, box: def.box || [1, 1], color };
}

/* 여러 스티커를 순서대로 그리기 (pop.js drawPop에서 호출) */
export function drawStickers(ctx, stickers, W, H) {
  if (!Array.isArray(stickers) || !stickers.length) return;
  stickers.forEach((st) => drawSticker(ctx, st, W, H));
}

/* 팔레트 카드 미리보기 (작은 정사각 캔버스에 그리기) */
export function drawStickerPreview(canvas, id, px = 76) {
  const def = STICKER_MAP[id];
  if (!def || !canvas) return;
  const dpr = Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1);
  const W = Math.max(48, Math.round(px * dpr));
  canvas.width = W;
  canvas.height = W;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, W);
  ctx.save();
  ctx.translate(W / 2, W / 2);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  try { def.draw(ctx, W * (def.preview || 0.78), def.color); } catch (e) { /* 무시 */ }
  ctx.restore();
}

/* 스티커의 캔버스 픽셀 영역 (선택 테두리·히트테스트 공용) */
export function stickerBoxPx(item, W, H) {
  const def = (item && STICKER_MAP[item.id]) || null;
  const box = def ? (def.box || [1, 1]) : (isCodeItem(item) ? codeBoxRatio(item) : [1, 1]);
  const unit = Math.min(W, H) / 1200;
  const size = Math.max(28, Number(item.size) || 220) * unit;
  const bw = (box[0] || 1) * size;
  const bh = (box[1] || 1) * size;
  return {
    cx: (Number(item.x) || 0.5) * W,
    cy: (Number(item.y) || 0.5) * H,
    w: bw, h: bh,
    rot: ((Number(item.rot) || 0) * Math.PI) / 180
  };
}

/* 포인터 좌표(캔버스 픽셀)가 스티커 안인가 — 회전까지 따진다 */
export function stickerHit(item, px, py, W, H, pad = 10) {
  if (!item || (!STICKER_MAP[item.id] && !isCodeItem(item))) return false;
  const b = stickerBoxPx(item, W, H);
  const dx = px - b.cx, dy = py - b.cy;
  const cos = Math.cos(-b.rot), sin = Math.sin(-b.rot);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= b.w / 2 + pad && Math.abs(ly) <= b.h / 2 + pad;
}
