/* POP 캔버스 렌더러 — 사진 틀 8종 + 글자 전용 5종 + 커스텀 틀, 1MB 이하 JPEG 보장 */

export const MAX_BYTES = 1024 * 1024;

/* ── 무료 상업용 한글 폰트 (SIL OFL · jsDelivr 배포) ── */
export const FONTS = [
  { id: 'pretendard', name: '프리텐다드 (기본)', family: '"Pretendard Variable", Pretendard', css: '' },
  { id: 'blackhan',   name: '검은고딕 · 초강조',  family: '"Black Han Sans"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/black-han-sans/index.css' },
  { id: 'jua',        name: '주아 · 귀엽고 친근', family: '"Jua"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/jua/index.css' },
  { id: 'dohyeon',    name: '도현 · 굵은 광고체', family: '"Do Hyeon"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/do-hyeon/index.css' },
  { id: 'gowunbatang', name: '고운바탕 · 명조',   family: '"Gowun Batang"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gowun-batang/index.css' },
  { id: 'gowundodum', name: '고운돋움 · 부드러움', family: '"Gowun Dodum"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gowun-dodum/index.css' },
  { id: 'nanumgothic', name: '나눔고딕 · 단정',   family: '"Nanum Gothic"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/nanum-gothic/index.css' },
  { id: 'nanummyeongjo', name: '나눔명조 · 품위', family: '"Nanum Myeongjo"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo/index.css' },
];

const FALLBACK = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';
const BASE_FONT = `"Pretendard Variable", Pretendard, ${FALLBACK}`;
const nf = new Intl.NumberFormat('ko-KR');

/* 사진 영역이 없는 글자 전용 틀 */
export const TEXT_KINDS = ['tred', 'tyellow', 'tink', 'tstrike', 'tbadge'];
export function isTextKind(kind) { return TEXT_KINDS.includes(kind); }

/* 글자 역할별 크기·위치 상태 (setFont가 현재 역할 배율을 곱한다) */
let CUR = { scale: 1, font: BASE_FONT };
let BOUNDS = { w: 1200, h: 1600 };

export function fontStack(id) {
  const f = FONTS.find((x) => x.id === id);
  return f && f.id !== 'pretendard' && f.family ? `${f.family}, ${FALLBACK}` : BASE_FONT;
}
export function fontById(id) { return FONTS.find((x) => x.id === id) || FONTS[0]; }

/* 역할(role) 안에서만 글자 크기·폰트·이동을 적용한다 */
export function withRole(ctx, s, role, fn) {
  const st = s && s.style;
  const r = (st && st[role]) || null;
  const useFont = st && st.font && st.font !== 'pretendard' ? fontStack(st.font) : null;
  const scale = r && Number(r.size) > 0 ? Math.max(0.5, Math.min(2.2, Number(r.size))) : 1;
  const dx = r && isFinite(r.dx) ? Number(r.dx) : 0;
  const dy = r && isFinite(r.dy) ? Number(r.dy) : 0;
  if (!useFont && scale === 1 && !dx && !dy) { fn(); return; }
  ctx.save();
  if (dx || dy) ctx.translate(dx * BOUNDS.w, dy * BOUNDS.h);
  const prev = CUR;
  CUR = { scale, font: useFont || BASE_FONT };
  try { fn(); } finally { CUR = prev; ctx.restore(); }
}

export function won(n) {
  const v = Number(n);
  if (!isFinite(v) || v <= 0) return '';
  return nf.format(Math.round(v));
}

/* ── 기본 사진 틀 8종 + 글자 전용 5종 ── */
export const TEMPLATES = [
  { id: 'clean',     name: '클린 스튜디오',    kind: 'clean',    w: 1200, h: 1600, bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3', note: '마트명·품목명·판매가 기본형' },
  /* ── 가격 대문짝 3종 — 마트 이름 · 제품 이름 · 판매가가 가장 크게 ── */
  { id: 'bigprice',  name: '대문짝 가격',      kind: 'bigprice', w: 1200, h: 1600, bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3', note: '글자 중심 · 판매가 초대형' },
  { id: 'mart3',     name: '마트명 3단',       kind: 'mart3',    w: 1200, h: 1600, bg: '#FFFFFF', accent: '#123C5A', ink: '#14161C', soft: '#EFFAF7', note: '마트명 띠 · 품목명 · 가격 밴드' },
  { id: 'photoprice', name: '사진 + 대문짝 가격', kind: 'photoprice', w: 1200, h: 1600, bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3', note: '사진 1/3 + 품목명·판매가 크게' },
  /* ── 깔끔한 기본 3종 — 무지 · 미니멀 · 원색 ── */
  { id: 'plain',     name: '무지 흰 종이',     kind: 'plain',    w: 1200, h: 1600, bg: '#FFFFFF', accent: '#111111', ink: '#111111', soft: '#F5F5F5', note: '배경색 0% · 검정 잉크만 · 색지 인쇄용' },
  { id: 'minimal',   name: '미니멀 화이트',    kind: 'minimal',  w: 1200, h: 1600, bg: '#FFFFFF', accent: '#14161C', ink: '#14161C', soft: '#F5F6F8', note: '얇은 선 하나 · 큰 글씨만' },
  { id: 'vivid',     name: '원색 세련',        kind: 'vivid',    w: 1200, h: 1600, bg: '#1741D1', accent: '#1741D1', ink: '#FFFFFF', soft: '#EDF1FF', note: '선명한 원색 면 + 넉넉한 여백' },
  { id: 'timesale',  name: '강렬 타임세일',    kind: 'timesale', w: 1200, h: 1600, bg: '#C2151F', accent: '#FFD400', ink: '#FFFFFF', soft: '#8E0D15', note: '레드 풀배너' },
  { id: 'flash',     name: '초특가 번개세일',  kind: 'flash',    w: 1200, h: 1600, bg: '#FFD400', accent: '#141414', ink: '#141414', soft: '#FFF0A8', note: '옐로우·블랙' },
  { id: 'fresh',     name: '산지직송 신선관',  kind: 'fresh',    w: 1200, h: 1600, bg: '#F7F3E6', accent: '#0B5D3B', ink: '#17352A', soft: '#E7F0E4', note: '딥그린·내추럴' },
  { id: 'butcher',   name: '정육·한우 프리미엄', kind: 'butcher', w: 1200, h: 1600, bg: '#0E0E10', accent: '#C9A54B', ink: '#FFFFFF', soft: '#26231D', note: '블랙·골드' },
  { id: 'seafood',   name: '수산·활어 싱싱',    kind: 'seafood',  w: 1200, h: 1600, bg: '#04263F', accent: '#57D8FF', ink: '#FFFFFF', soft: '#0B4168', note: '오션 블루' },
  { id: 'bogo',      name: '1+1 반값 더블',    kind: 'bogo',     w: 1200, h: 1600, bg: '#FFFFFF', accent: '#FF3B30', ink: '#14161C', soft: '#FFF0EE', note: '더블 배지' },
  { id: 'split',     name: '2단 카드형',       kind: 'split',    w: 1600, h: 1200, bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3', note: '가로형' },
  /* ── 텍스트 전용 5종 (사진 영역 없음 · 글자·가격만 크게) ── */
  { id: 'tred',      name: '텍스트 초특가 레드', kind: 'tred',   w: 1200, h: 1600, bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3', note: '글자 전용 · 사진 없음', text: true },
  { id: 'tyellow',   name: '텍스트 노랑 마트',  kind: 'tyellow', w: 1200, h: 1600, bg: '#FFD400', accent: '#141414', ink: '#141414', soft: '#FFF0A8', note: '글자 전용 · 전통 마트 POP', text: true },
  { id: 'tink',      name: '텍스트 잉크절약 흑백', kind: 'tink',  w: 1200, h: 1600, bg: '#FFFFFF', accent: '#111111', ink: '#111111', soft: '#F2F2F2', note: '글자 전용 · 흑백 레이저', text: true },
  { id: 'tstrike',   name: '텍스트 가격대비 강조', kind: 'tstrike', w: 1200, h: 1600, bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3', note: '글자 전용 · 정상가 취소선', text: true },
  { id: 'tbadge',    name: '텍스트 행사·1+1 배지', kind: 'tbadge', w: 1200, h: 1600, bg: '#FFFFFF', accent: '#FF3B30', ink: '#14161C', soft: '#FFF0EE', note: '글자 전용 · 행사 배지', text: true },
  /* ── 실전 보강 4종 (2026-12-24) — 마감할인 · 묶음 · 원산지신선 · 주말전단 ── */
  { id: 'closing',   name: '마감할인 특가',    kind: 'closing', w: 1200, h: 1600, bg: '#0B1B2B', accent: '#FF7A00', ink: '#FFFFFF', soft: '#12293D', note: '오늘 마감할인 · 영업 종료 전까지 · 오렌지·네이비', badgeDefault: '오늘 마감할인' },
  { id: 'bundle',    name: '2+1 묶음 특가',    kind: 'bundle',  w: 1200, h: 1600, bg: '#F4FBF7', accent: '#0E7C4A', ink: '#12312A', soft: '#DDF3E7', note: '2+1 대형 숫자 · 묶음 강조 · 민트·딥그린', badgeDefault: '묶음 특가' },
  { id: 'origin',    name: '원산지·신선 강조', kind: 'origin',  w: 1200, h: 1600, bg: '#FBF7EE', accent: '#14532D', ink: '#1B2E23', soft: '#E8F1E4', note: '원산지·당도·신선도 3박스 · 크림·포레스트', badgeDefault: '산지직송' },
  { id: 'weekend',   name: '주말 전단 메인',   kind: 'weekend', w: 1200, h: 1600, bg: '#FFFDF8', accent: '#D7261E', ink: '#17181C', soft: '#FDECE9', note: '주말 특가전 마스트헤드 · 전단 대문형', badgeDefault: '주말 특가' },
];

export const LAYOUT_KINDS = [
  { kind: 'tred', name: '텍스트 초특가 레드 (사진 없음)' },
  { kind: 'tyellow', name: '텍스트 노랑 마트 (사진 없음)' },
  { kind: 'tink', name: '텍스트 잉크절약 흑백 (사진 없음)' },
  { kind: 'tstrike', name: '텍스트 가격대비 강조 (사진 없음)' },
  { kind: 'tbadge', name: '텍스트 행사·1+1 배지 (사진 없음)' },
  { kind: 'clean', name: '클린 (흰 바탕·리본)' },
  { kind: 'timesale', name: '타임세일 (풀배너)' },
  { kind: 'flash', name: '번개세일 (옐로우·블랙)' },
  { kind: 'fresh', name: '신선관 (그린·내추럴)' },
  { kind: 'butcher', name: '정육 프리미엄 (블랙·골드)' },
  { kind: 'seafood', name: '수산 (오션 블루)' },
  { kind: 'bogo', name: '1+1 더블배지' },
  { kind: 'split', name: '2단 카드형 (가로)' },
  { kind: 'bigprice', name: '대문짝 가격 (사진 없음 · 판매가 초대형)' },
  { kind: 'mart3', name: '마트명 3단 (사진 없음)' },
  { kind: 'photoprice', name: '사진 + 대문짝 가격' },
  { kind: 'plain', name: '무지 흰 종이 (배경색 0%)' },
  { kind: 'minimal', name: '미니멀 화이트' },
  { kind: 'vivid', name: '원색 세련' },
  { kind: 'closing', name: '마감할인 특가 (오렌지·네이비)' },
  { kind: 'bundle', name: '2+1 묶음 특가 (민트·딥그린)' },
  { kind: 'origin', name: '원산지·신선 강조 (크림·포레스트)' },
  { kind: 'weekend', name: '주말 전단 메인 (레드 마스트헤드)' },
];

/* ── 텍스트 유틸 ── */
function setFont(ctx, size, weight = 700, tracking = 0) {
  const px = Math.max(6, Math.round(size * (CUR.scale || 1)));
  ctx.font = `${weight} ${px}px ${CUR.font || BASE_FONT}`;
  try { ctx.letterSpacing = tracking ? `${tracking}px` : '0px'; } catch (e) { /* 구형 브라우저 */ }
}
function fitSize(ctx, text, maxW, start, min, weight = 800, tracking = 0) {
  let s = start;
  while (s > min) {
    setFont(ctx, s, weight, tracking);
    if (ctx.measureText(text).width <= maxW) break;
    s -= 4;
  }
  setFont(ctx, s, weight, tracking);
  return s;
}
function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
function drawCover(ctx, img, x, y, w, h, r) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale, sh = h / scale;
  const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  const g = ctx.createLinearGradient(0, y, 0, y + h * 0.5);
  g.addColorStop(0, 'rgba(255,255,255,.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h * 0.5);
  ctx.restore();
}
function photo(ctx, img, x, y, w, h, r, borderColor, borderW = 0, shadow = true) {
  if (shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.20)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = borderColor || '#fff';
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();
  }
  if (img) {
    drawCover(ctx, img, x, y, w, h, r);
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(0,0,0,.06)');
    g.addColorStop(1, 'rgba(0,0,0,.12)');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    setFont(ctx, 34, 700);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('사진 준비 중…', x + w / 2, y + h / 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  if (borderW > 0) {
    ctx.save();
    roundRect(ctx, x + borderW / 2, y + borderW / 2, w - borderW, h - borderW, Math.max(2, r - borderW / 2));
    ctx.strokeStyle = borderColor || '#fff';
    ctx.lineWidth = borderW;
    ctx.stroke();
    ctx.restore();
  }
}
function origLine(ctx, x, y, orig, color, size = 48) {
  if (!(Number(orig) > 0)) return 0;
  const t = won(orig) + '원';
  setFont(ctx, size, 700, -1);
  const w = ctx.measureText(t).width;
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.075);
  ctx.beginPath();
  ctx.moveTo(x - 4, y - size * 0.30);
  ctx.lineTo(x + w + 4, y - size * 0.30);
  ctx.stroke();
  return w;
}
function bigPrice(ctx, x, baseline, text, color, maxW, start = 200, min = 84) {
  // 숫자 뒤에 붙는 '원'까지 폭에 넣어 크기를 정한다 — 오른쪽으로 넘쳐 잘리는 일이 없게.
  let size = start;
  const fitAll = () => {
    setFont(ctx, size, 800, -6);
    const w = ctx.measureText(text).width;
    setFont(ctx, Math.round(size * 0.42), 800, -1);
    const uw = ctx.measureText('원').width;
    return { w, uw };
  };
  let m = fitAll();
  // 캔버스 오른쪽 밖으로 '원'이 잘리지 않도록 두 가지를 함께 본다.
  while (size > min && (m.w + 12 + m.uw > maxW || x + m.w + 12 + m.uw > BOUNDS.w - 28)) { size -= 4; m = fitAll(); }
  setFont(ctx, size, 800, -6);
  ctx.fillStyle = color;
  ctx.fillText(text, x, baseline);
  setFont(ctx, Math.round(size * 0.42), 800, -1);
  ctx.fillStyle = color;
  ctx.fillText('원', x + m.w + 12, baseline);
  return { size, w: m.w + 12 + m.uw, numW: m.w };
}
function badgePill(ctx, x, y, text, bg, fg, size = 28, padX = 26, h = 54) {
  setFont(ctx, size, 800, 0.2);
  const w = ctx.measureText(text).width + padX * 2;
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  return w;
}
function discountCircle(ctx, cx, cy, r, pct, bg, fg) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.25)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r - 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  setFont(ctx, r * 0.60, 800, -1);
  ctx.fillText(`${pct}%`, cx, cy - r * 0.12);
  setFont(ctx, r * 0.26, 800, 2);
  ctx.fillText('할인', cx, cy + r * 0.40);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
function showPct(s) {
  return s.showPct !== false && pctOff(s.orig, s.sale) > 0;
}
function pctOff(orig, sale) {
  const o = Number(orig), s = Number(sale);
  if (!(o > 0) || !(s > 0) || o <= s) return 0;
  const p = Math.round((1 - s / o) * 100);
  return p >= 5 ? p : 0;
}
function bolt(ctx, cx, cy, h, color) {
  const w = h * 0.52;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(w * 0.10, -h / 2);
  ctx.lineTo(-w * 0.55, h * 0.10);
  ctx.lineTo(-w * 0.05, h * 0.10);
  ctx.lineTo(-w * 0.22, h / 2);
  ctx.lineTo(w * 0.58, -h * 0.16);
  ctx.lineTo(w * 0.04, -h * 0.16);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
function leaf(ctx, x, y, s, color, rot = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(s * 0.9, -s * 0.7, s * 1.5, s * 0.2, 0, s);
  ctx.bezierCurveTo(-s * 1.5, s * 0.2, -s * 0.9, -s * 0.7, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/* 상품명 기준선 — 사진 박스가 제목을 가리지 않도록 사진 하단 + 여백 아래에서 시작한다.
   글자 크기를 키운 경우에만 아래로 내려가고, 기본 크기에서는 기존 위치를 그대로 지킨다. */
function placeItem(ctx, text, size, wantBase, photoBottom, pad = 18) {
  const m = ctx.measureText(text);
  const asc = (m && Number(m.actualBoundingBoxAscent)) || size * 0.82;
  return Math.max(wantBase, Math.round(photoBottom + pad + asc));
}

const brand = (s) => (s.mart || '마트연합회');
const itemText = (s) => (s.item || '오늘의 특가').trim();
const saleText = (s) => {
  const n = Number(s.sale) || Number(s.orig) || 0;
  return n > 0 ? won(n) : '—';
};

/* ────────────────────────────────────────────────────────────────────
   박스 기록 · 겹침 방지
   · 그려진 주요 글자(품목명·가격·할인 배지)의 실제 좌표를 BOXES 에 남긴다.
     검증 스크립트가 이 좌표로 '할인율이 품목명을 가리는지'를 계산한다.
   · 할인 배지는 품목명 사각형과 절대 겹치지 않는 자리를 골라 놓는다.
   ──────────────────────────────────────────────────────────────────── */
let BOXES = [];
function boxReset() {
  BOXES = [];
  if (typeof window !== 'undefined') window.__POP_BOXES = BOXES;
}
function boxAdd(kind, l, t, r, b) {
  const o = { kind, l: Math.round(l), t: Math.round(t), r: Math.round(r), b: Math.round(b) };
  BOXES.push(o);
  return o;
}
function boxOverlap(a, b, gap = 0) {
  if (!a || !b) return false;
  return !(a.r + gap <= b.l || b.r + gap <= a.l || a.b + gap <= b.t || b.b + gap <= a.t);
}
function roleShift(s, role) {
  const r = (s && s.style && s.style[role]) || null;
  const dx = r && isFinite(r.dx) ? Number(r.dx) * BOUNDS.w : 0;
  const dy = r && isFinite(r.dy) ? Number(r.dy) * BOUNDS.h : 0;
  return { dx, dy };
}

/* 품목명 자리를 먼저 재 둔다 — 배지가 겹치지 않게 배치하려면 순서가 필요하다.
   o: { x, maxW, start, min, wantBase, photoBottom, pad, topFloor } */
function itemGuard(ctx, s, o) {
  const nm = itemText(s);
  let size = o.min, base = o.wantBase, asc = o.min * 0.82, w = 0;
  withRole(ctx, s, 'item', () => {
    size = fitSize(ctx, nm, o.maxW, o.start, o.min, 800, -3);
    setFont(ctx, size, 800, -3);
    const m = ctx.measureText(nm);
    asc = (m && Number(m.actualBoundingBoxAscent)) || size * 0.82;
    w = m.width;
    const want = placeItem(ctx, nm, size, o.wantBase, o.photoBottom || 0, o.pad == null ? 18 : o.pad);
    base = o.topFloor ? Math.max(want, Math.round(o.topFloor + asc)) : want;
  });
  const sh = roleShift(s, 'item');
  const l = o.x + sh.dx, t = base - asc + sh.dy;
  return {
    nm, size, base, asc, w,
    rect: { l: l - 4, t: t - 4, r: l + w + 4, b: base + size * 0.2 + sh.dy },
  };
}

/* 할인율 배지 — 품목명·가격과 겹치면 위·오른쪽·왼쪽 순서로 자리를 옮기고,
   자리가 없으면 반지름을 줄여서라도 겹침 0을 만든다. */
function pctBadge(ctx, s, t, o) {
  const pct = pctOff(s.orig, s.sale);
  if (!pct) return null;
  const pad = 26, gap = 24;
  const guards = (o.guards || []).filter(Boolean).map((g) => ({
    l: g.l - 10, t: g.t - 10, r: g.r + 10, b: g.b + 10,
  }));
  const maxX = BOUNDS.w - pad, maxY = BOUNDS.h - pad;
  const rectAt = (x, y, r) => ({ l: x - r, t: y - r, r: x + r, b: y + r });
  const ok = (x, y, r) => {
    const b = rectAt(x, y, r);
    if (b.l < pad || b.r > maxX || b.t < pad || b.b > maxY) return false;
    return !guards.some((g) => boxOverlap(b, g, gap));
  };
  const top = guards[0];
  const cands = [[o.cx, o.cy, o.r]];
  if (top) cands.push([o.cx, Math.min(o.cy, top.t - gap - o.r), o.r]);
  cands.push([maxX - o.r, o.cy, o.r]);
  cands.push([maxX - o.r, (o.top || 120) + o.r, o.r]);
  cands.push([pad + o.r, (o.top || 120) + o.r, o.r]);
  let pick = null;
  for (const c of cands) { if (ok(c[0], c[1], c[2])) { pick = c; break; } }
  if (!pick && top) {
    // 반지름을 줄여 품목명 바로 위에 — 바닥이 품목명 위쪽을 넘지 않게 고정
    for (let r = o.r - 8; r >= 34; r -= 6) {
      const y = top.t - gap - r;
      if (ok(o.cx, y, r)) { pick = [o.cx, y, r]; break; }
    }
  }
  if (!pick) {
    const r = Math.max(34, Math.round(o.r * 0.7));
    const y = Math.max(pad + r, (o.top || 120) + r);
    pick = [Math.min(maxX - r, Math.max(pad + r, o.cx)), y, r];
  }
  const [cx, cy, r] = pick;
  const sh = roleShift(s, 'pct');
  ctx.save();
  ctx.translate(sh.dx, sh.dy);
  if (o.style === 'ring') {
    ctx.strokeStyle = o.fg; ctx.lineWidth = Math.max(4, r * 0.06);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = o.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    setFont(ctx, r * 0.56, 800, -1); ctx.fillText(`${pct}%`, cx, cy - r * 0.10);
    setFont(ctx, r * 0.26, 800, 2); ctx.fillText('할인', cx, cy + r * 0.42);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  } else {
    discountCircle(ctx, cx, cy, r, pct, o.bg, o.fg);
  }
  ctx.restore();
  boxAdd('pct', cx - r + sh.dx, cy - r + sh.dy, cx + r + sh.dx, cy + r + sh.dy);
  return { cx, cy, r, rect: rectAt(cx + sh.dx, cy + sh.dy, r) };
}

/* 하단 한 줄 — 예전의 '마트연합회 회원' 문구 자리.
   행사 이름을 적었고 하단 행사 배너를 끈 경우에만 그 이름이 보인다(안 적으면 아무것도 안 나온다). */
function footerNote(s) {
  const ev = s.event || {};
  const n = String(ev.name || '').trim();
  if (!n || hasEvent(ev)) return '';
  return n;
}
function drawFooterNote(ctx, s, x, y, size, color, align = 'right') {
  const n = footerNote(s);
  if (!n) return 0;
  const txt = clipTo(ctx, n, BOUNDS.w - 200, size, 700);
  setFont(ctx, size, 700, 0.2);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(txt, x, y);
  ctx.textAlign = 'left';
  return ctx.measureText(txt).width;
}

/* ══ 1. 클린 스튜디오 — 마트명 · 품목명 · 판매가가 큰 기본형 ══ */
function L_clean(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 12);

  // 브랜드 줄 — 등록한 마트 이름을 그대로 크게 (마트연합회 고정 문구 없음)
  const bx = 60, by = 32;
  const mname = brand(s);
  ctx.fillStyle = accent; roundRect(ctx, bx, by, 54, 54, 15); ctx.fill();
  ctx.fillStyle = '#fff'; setFont(ctx, 22, 800, 1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('마트', bx + 27, by + 29);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const msz = fitSize(ctx, mname, W - 400, 46, 24, 800, -1);
  setFont(ctx, msz, 800, -1); ctx.fillStyle = ink;
  ctx.fillText(mname, bx + 70, by + 41);
  setFont(ctx, 19, 800, 3); ctx.textAlign = 'right'; ctx.fillStyle = accent;
  ctx.fillText('오늘의 특가', W - 60, by + 38);
  ctx.textAlign = 'left';

  // 리본 배지
  const ry = 106, rh = 92;
  ctx.fillStyle = accent; roundRect(ctx, 60, ry, W - 120, rh, 16); ctx.fill();
  const rg = ctx.createLinearGradient(0, ry, 0, ry + rh);
  rg.addColorStop(0, 'rgba(255,255,255,.16)'); rg.addColorStop(.6, 'rgba(255,255,255,0)');
  ctx.fillStyle = rg; roundRect(ctx, 60, ry, W - 120, rh, 16); ctx.fill();
  const badge = s.badge || (s.mart ? `${s.mart} 특가세일!` : '특가세일!');
  withRole(ctx, s, 'badge', () => {
    const bs = fitSize(ctx, badge, W - 240, 56, 28, 800, -0.5);
    setFont(ctx, bs, 800, -0.5); ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(badge, W / 2, ry + rh / 2 + 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  });

  // 사진 — 아래 글자 자리를 넓게 비워 둔다
  const pb = 812;
  photo(ctx, img, 60, 228, W - 120, pb - 228, 34, '#fff');

  // 품목명 자리를 먼저 재고 → 할인 배지가 절대 겹치지 않게 배치
  const it = itemGuard(ctx, s, {
    x: 60, maxW: W - 140, start: 156, min: 72,
    wantBase: pb + 216, photoBottom: pb, topFloor: pb + 56,
  });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 176, cy: pb - 104, r: 92, bg: accent, fg: '#fff', guards: [it.rect], top: 240 });

  // 품목명
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3);
    ctx.fillStyle = ink;
    ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - (pb + 216), 30);

  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 46, 600, -0.5); ctx.fillStyle = '#6E7482'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 46, 600), 62, it.base + 62 + shift); });
  ctx.fillStyle = '#E9E5DD'; ctx.fillRect(60, 1166, W - 120, 2);

  // 정상가 → 판매가 (판매가를 화면 폭 가득 크게)
  let y = 1222;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 36, 700, 0.5); ctx.fillStyle = '#9298A4'; ctx.fillText('정상가', 60, y);
    const ow = origLine(ctx, 180, y + 1, s.orig, '#9298A4', 52);
    boxAdd('orig', 180, y - 40, 180 + ow, y + 14);
  });
  if (Number(s.orig) > 0) y += 74;
  ctx.fillStyle = accent; roundRect(ctx, 58, y + 8, 116, 56, 12); ctx.fill();
  setFont(ctx, 30, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 116, y + 37);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const hasNote = !!s.note;
  const priceBase = hasNote ? 1416 : 1438;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 192, priceBase, saleText(s), accent, W - 132 - 214, hasNote ? 186 : 210, 108);
    boxAdd('sale', 192, priceBase - pr.size * 0.82, 192 + pr.w, priceBase + 26);
  });

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = '#3B4250'; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1492); });

  ctx.fillStyle = '#E9E5DD'; ctx.fillRect(60, 1524, W - 120, 2);
  setFont(ctx, 32, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 360, 32, 700), 60, 1568);
  // 예전 '마트연합회 회원' 자리 — 행사 이름을 적었을 때만 보인다
  drawFooterNote(ctx, s, W - 60, 1568, 28, '#9AA0AC');
}

/* ══ 2. 강렬 타임세일 ══ */
function L_timesale(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#D01824'); g.addColorStop(1, '#8E0D15');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // 상단 액센트 티커
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 78);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, 78); ctx.clip();
  setFont(ctx, 26, 800, 4); ctx.fillStyle = '#1A1200';
  const tick = 'TIME SALE  ·  마감임박  ·  TIME SALE  ·  오늘만  ·  ';
  let tx = -20;
  while (tx < W) { ctx.fillText(tick, tx, 51); tx += ctx.measureText(tick).width + 30; }
  ctx.restore();

  // 마트명
  setFont(ctx, 30, 800, 0.5); ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.fillText(brand(s), 64, 148);
  setFont(ctx, 20, 700, 6); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillText('MART UNION', W - 64, 146); ctx.textAlign = 'left';

  // TIME SALE
  setFont(ctx, 132, 800, -6); ctx.fillStyle = '#fff';
  ctx.fillText('TIME', 60, 300);
  const tw = ctx.measureText('TIME').width;
  ctx.fillStyle = accent;
  ctx.fillText('SALE', 60 + tw + 22, 300);
  const sw = ctx.measureText('SALE').width;
  // 밑줄
  ctx.fillStyle = accent; ctx.fillRect(60, 322, tw + 22 + sw, 8);

  // 사진
  const pb = 972;
  photo(ctx, img, 60, 372, W - 120, pb - 372, 18, '#fff', 10);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 132, min: 56, wantBase: 1128, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 168, cy: pb - 96, r: 86, bg: accent, fg: '#1A1200', guards: [it.rect], top: 380 });

  // 품목
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3);
    ctx.fillStyle = ink;
    ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 1128, 26);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fillText(s.spec, 62, 1216 + shift); });

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText('정상가', 60, 1272);
    origLine(ctx, 168, 1272, s.orig, 'rgba(255,255,255,.62)', 46);
  });
  ctx.fillStyle = accent; roundRect(ctx, 58, 1300, 112, 52, 8); ctx.fill();
  setFont(ctx, 28, 800, 0); ctx.fillStyle = '#1A1200';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 114, 1327);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 190, 1462, saleText(s), '#fff', W - 120 - 210, 200));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = accent; ctx.fillText(s.note, 60, 1512); });

  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(60, 1536, W - 120, 2);
  setFont(ctx, 30, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.65)';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1580);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', W - 60, 1580); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1580, 28, 'rgba(255,255,255,.78)');
}

/* ══ 3. 초특가 번개세일 ══ */
function L_flash(ctx, W, H, s, img, t) {
  const ink = '#141414';
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);

  // 상단 블랙 밴드
  ctx.fillStyle = ink; ctx.fillRect(0, 0, W, 116);
  setFont(ctx, 30, 800, 1); ctx.fillStyle = '#FFD400';
  ctx.fillText(brand(s), 60, 70);
  setFont(ctx, 22, 800, 3); ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.textAlign = 'right'; ctx.fillText('FLASH SALE', W - 60, 69); ctx.textAlign = 'left';
  bolt(ctx, W - 60 - 168, 58, 46, '#FFD400');

  // 큰 제목
  setFont(ctx, 40, 800, 8); ctx.fillStyle = ink;
  ctx.fillText('초특가', 60, 196);
  const cw = ctx.measureText('초특가').width;
  setFont(ctx, 92, 800, -3);
  ctx.fillText('번개세일', 60 + cw + 22, 200);

  // 사진 (블랙 카드)
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
  ctx.fillStyle = ink; roundRect(ctx, 52, 236, W - 104, 704, 26); ctx.fill();
  ctx.restore();
  photo(ctx, img, 68, 252, W - 136, 672, 18, '#FFD400', 6, false);

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 128, min: 54, wantBase: 1082, photoBottom: 924, pad: 14, topFloor: 946 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 178, cy: 966, r: 86, bg: '#141414', fg: '#FFD400', guards: [it.rect], top: 250 });

  // 품목
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3);
    ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 1082, 24);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 600, 0); ctx.fillStyle = 'rgba(20,20,20,.62)'; ctx.fillText(s.spec, 62, 1166 + shift); });

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = 'rgba(20,20,20,.5)'; ctx.fillText('정상가', 60, 1220);
    origLine(ctx, 168, 1220, s.orig, 'rgba(20,20,20,.55)', 46);
  });
  // 가격 밴드
  ctx.fillStyle = ink; roundRect(ctx, 52, 1248, W - 104, 248, 20); ctx.fill();
  ctx.fillStyle = '#FFD400'; roundRect(ctx, 80, 1280, 112, 48, 8); ctx.fill();
  setFont(ctx, 26, 800, 0); ctx.fillStyle = ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 136, 1305);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  setFont(ctx, 34, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.fillText('원', 84, 1470);
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 128, 1462, saleText(s), '#FFD400', W - 200, 196));

  // 하단
  ctx.fillStyle = ink; ctx.fillRect(0, 1530, W, 70);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.9)';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1574);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText('체험판 · 비회원', W - 60, 1574); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1574, 26, 'rgba(255,255,255,.82)');
  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 26, 700, 0); ctx.fillStyle = 'rgba(20,20,20,.72)';
    ctx.fillText(s.note, 60, 1512);
  });
}

/* ══ 4. 산지직송 신선관 ══ */
function L_fresh(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);

  // 종이 질감 점
  ctx.fillStyle = 'rgba(11,93,59,.05)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % W, y = (i * 263.7) % H;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  // 상단 그린 밴드
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 150);
  leaf(ctx, W - 120, 12, 54, 'rgba(255,255,255,.20)', -0.5);
  leaf(ctx, W - 60, 78, 40, 'rgba(255,255,255,.14)', 0.4);
  setFont(ctx, 24, 800, 5); ctx.fillStyle = 'rgba(255,255,255,.72)';
  ctx.fillText('FRESH  FROM  THE  FARM', 64, 62);
  setFont(ctx, 40, 800, -1); ctx.fillStyle = '#fff';
  ctx.fillText(brand(s), 64, 118);
  setFont(ctx, 20, 800, 2); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillText('산지직송', W - 64, 118); ctx.textAlign = 'left';

  // 사진
  const pb = 816;
  photo(ctx, img, 60, 196, W - 120, pb - 196, 24, '#fff', 12);
  // 신선 스탬프
  ctx.save();
  ctx.translate(W - 158, 268); ctx.rotate(0.12);
  ctx.strokeStyle = accent; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
  setFont(ctx, 24, 800, 1); ctx.fillStyle = accent;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('오늘', 0, -12); ctx.fillText('입고', 0, 20);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 128, min: 56, wantBase: 984, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 178, cy: pb - 104, r: 88, bg: accent, fg: '#fff', guards: [it.rect], top: 210 });

  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3);
    ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 984, 24);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 600, 0); ctx.fillStyle = '#5A6B5F'; ctx.fillText(s.spec, 62, 1072 + shift); });

  // 구분 잎 장식
  leaf(ctx, 72, 1096, 12, 'rgba(11,93,59,.35)', 0.5);
  ctx.fillStyle = 'rgba(11,93,59,.18)'; ctx.fillRect(96, 1104, W - 192, 2);

  let y = 1170;
  if (Number(s.orig) > 0) {
    withRole(ctx, s, 'orig', () => {
      setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#7C8A7F'; ctx.fillText('정상가', 60, y);
      origLine(ctx, 168, y, s.orig, '#7C8A7F', 46);
    });
    y += 66;
  }
  ctx.fillStyle = '#EBE3CC'; roundRect(ctx, 52, y - 46, W - 104, 300, 22); ctx.fill();
  ctx.fillStyle = accent; roundRect(ctx, 80, y - 22, 112, 50, 25); ctx.fill();
  setFont(ctx, 26, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 136, y + 3);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 190, y + 190, saleText(s), accent, W - 260, 190));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(s.note, 60, 1480); });
  ctx.fillStyle = 'rgba(11,93,59,.2)'; ctx.fillRect(60, 1502, W - 120, 2);
  setFont(ctx, 30, 700, 0); ctx.fillStyle = '#6A7A6E';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1548);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#93A196'; ctx.fillText('체험판 · 비회원', W - 60, 1548); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1548, 28, '#8A9A8E');
}

/* ══ 5. 정육·한우 프리미엄 ══ */
function L_butcher(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  const g = ctx.createRadialGradient(W / 2, 380, 120, W / 2, 700, 1100);
  g.addColorStop(0, '#1B1A17'); g.addColorStop(1, t.bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // 골드 얇은 프레임
  ctx.strokeStyle = 'rgba(201,165,75,.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(34.5, 34.5, W - 69, H - 69);

  setFont(ctx, 20, 700, 7); ctx.fillStyle = accent;
  ctx.fillText('PREMIUM  BUTCHER', 66, 92);
  setFont(ctx, 34, 800, 0); ctx.fillStyle = ink;
  ctx.fillText(brand(s), 66, 146);
  ctx.textAlign = 'right';
  setFont(ctx, 20, 700, 5); ctx.fillStyle = 'rgba(255,255,255,.42)';
  ctx.fillText('1++  한우', W - 66, 146);
  ctx.textAlign = 'left';

  // 사진
  const pb = 822;
  photo(ctx, img, 90, 206, W - 180, pb - 206, 6, accent, 2, false);

  // 1++ 배지
  ctx.save();
  ctx.translate(196, pb - 50);
  ctx.fillStyle = t.bg; ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
  setFont(ctx, 40, 800, -1); ctx.fillStyle = accent;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('1++', 0, -6);
  setFont(ctx, 17, 700, 2); ctx.fillText('HANWOO', 0, 30);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  const it = itemGuard(ctx, s, { x: 92, maxW: W - 190, start: 118, min: 54, wantBase: 968, photoBottom: pb, topFloor: pb + 30 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 158, cy: pb - 50, r: 62, bg: accent, fg: '#0E0E10', guards: [it.rect], top: 220 });

  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -2);
    ctx.fillStyle = '#fff';
    ctx.fillText(it.nm, 92, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 968, 22);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 1); ctx.fillStyle = 'rgba(201,165,75,.85)'; ctx.fillText(s.spec, 94, 1048 + shift); });

  ctx.fillStyle = 'rgba(201,165,75,.28)'; ctx.fillRect(92, 1080, W - 184, 1.5);

  let y = 1140;
  if (Number(s.orig) > 0) {
    withRole(ctx, s, 'orig', () => {
      setFont(ctx, 30, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillText('정상가', 92, y);
      origLine(ctx, 196, y, s.orig, 'rgba(255,255,255,.45)', 44);
    });
    y += 64;
  }
  setFont(ctx, 26, 800, 4); ctx.fillStyle = accent; ctx.fillText('SPECIAL  PRICE', 94, y + 6);
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 92, y + 196, saleText(s), accent, W - 260, 200));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(s.note, 94, 1476); });

  ctx.fillStyle = 'rgba(201,165,75,.28)'; ctx.fillRect(92, 1500, W - 184, 1.5);
  setFont(ctx, 28, 700, 1); ctx.fillStyle = 'rgba(255,255,255,.5)';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 92, 1546);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(201,165,75,.7)'; ctx.fillText('체험판 · 비회원', W - 92, 1546); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 92, 1546, 26, 'rgba(201,165,75,.85)');
}

/* ══ 6. 수산·활어 싱싱 ══ */
function L_seafood(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#052C4A'); g.addColorStop(.55, '#083F66'); g.addColorStop(1, '#021C30');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // 물결
  ctx.strokeStyle = 'rgba(87,216,255,.16)'; ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    const yy = 88 + k * 34;
    ctx.moveTo(-40, yy);
    for (let x = -40; x < W + 40; x += 40) {
      ctx.quadraticCurveTo(x + 20, yy - 16, x + 40, yy);
    }
    ctx.stroke();
  }

  setFont(ctx, 22, 800, 6); ctx.fillStyle = 'rgba(87,216,255,.8)';
  ctx.fillText('FRESH  SEAFOOD', 62, 70);
  setFont(ctx, 36, 800, -1); ctx.fillStyle = ink;
  ctx.fillText(brand(s), 62, 128);
  setFont(ctx, 20, 700, 3); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(191,233,255,.7)';
  ctx.fillText('오늘 들어온 활어', W - 62, 128); ctx.textAlign = 'left';

  const pb = 796;
  photo(ctx, img, 60, 176, W - 120, pb - 176, 40, 'rgba(87,216,255,.75)', 4, false);

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 126, min: 56, wantBase: 960, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 180, cy: pb - 64, r: 88, bg: '#57D8FF', fg: '#04263F', guards: [it.rect], top: 190 });

  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3);
    ctx.fillStyle = '#fff'; ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 960, 24);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = 'rgba(191,233,255,.8)'; ctx.fillText(s.spec, 62, 1044 + shift); });

  ctx.strokeStyle = 'rgba(87,216,255,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 1082); ctx.lineTo(W - 60, 1082); ctx.stroke();

  let y = 1134;
  if (Number(s.orig) > 0) {
    withRole(ctx, s, 'orig', () => {
      setFont(ctx, 30, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillText('정상가', 60, y);
      origLine(ctx, 168, y, s.orig, 'rgba(255,255,255,.5)', 46);
    });
    y += 64;
  }
  ctx.fillStyle = 'rgba(87,216,255,.16)'; roundRect(ctx, 52, y - 40, W - 104, 292, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(87,216,255,.4)'; ctx.lineWidth = 2; roundRect(ctx, 52, y - 40, W - 104, 292, 22); ctx.stroke();
  ctx.fillStyle = accent; roundRect(ctx, 80, y - 14, 112, 50, 12); ctx.fill();
  setFont(ctx, 26, 800, 0); ctx.fillStyle = '#04263F';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 136, y + 11);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 190, y + 188, saleText(s), accent, W - 260, 190));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 35, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText(s.note, 60, 1480); });
  ctx.strokeStyle = 'rgba(87,216,255,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 1504); ctx.lineTo(W - 60, 1504); ctx.stroke();
  setFont(ctx, 30, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.6)';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1552);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(191,233,255,.55)'; ctx.fillText('체험판 · 비회원', W - 60, 1552); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1552, 28, 'rgba(191,233,255,.8)');
}

/* ══ 7. 1+1 반값 더블 ══ */
function L_bogo(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, 26, H);

  setFont(ctx, 24, 800, 1); ctx.fillStyle = '#7B828F';
  ctx.fillText(brand(s), 66, 66);
  setFont(ctx, 20, 800, 4); ctx.fillStyle = '#B4B9C4';
  ctx.textAlign = 'right'; ctx.fillText('DOUBLE  EVENT', W - 60, 66); ctx.textAlign = 'left';

  // 1+1 헤드
  setFont(ctx, 150, 800, -8); ctx.fillStyle = accent;
  ctx.fillText('1+1', 62, 240);
  const w1 = ctx.measureText('1+1').width;
  setFont(ctx, 70, 800, -2); ctx.fillStyle = ink;
  ctx.fillText('반값 더블', 62 + w1 + 26, 238);
  setFont(ctx, 26, 700, 0.5); ctx.fillStyle = '#8B919D';
  ctx.fillText('같은 상품 하나 더, 가격은 그대로', 66, 292);
  ctx.fillStyle = ink; ctx.fillRect(66, 316, 156, 6);

  // 사진
  const pb = 932;
  photo(ctx, img, 66, 352, W - 132, pb - 352, 30, '#fff');
  // 더블 원 배지
  ctx.save();
  ctx.translate(212, pb - 66);
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(i * 74 - 37, 0, 78, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? '#fff' : accent;
    ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = i === 0 ? accent : t.bg; ctx.stroke();
  }
  ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  setFont(ctx, 54, 800, -3); ctx.fillText('1', -37, -4);
  ctx.fillStyle = '#fff'; setFont(ctx, 40, 800, -2); ctx.fillText('+1', 37, -4);
  setFont(ctx, 15, 800, 2); ctx.fillText('FREE', 37, 30);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  let shift = 0;
  withRole(ctx, s, 'item', () => {
    const nm = itemText(s);
    const ns = fitSize(ctx, nm, W - 132, 112, 54, 800, -3);
    setFont(ctx, ns, 800, -3);
    const base = placeItem(ctx, nm, ns, 1092, pb);
    shift = Math.min(base - 1092, 22);
    ctx.fillStyle = ink; ctx.fillText(nm, 66, base);
  });
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(s.spec, 68, 1170 + shift); });

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#9298A4'; ctx.fillText('정상가', 66, 1222);
    origLine(ctx, 176, 1222, s.orig, '#9298A4', 46);
  });
  // 특가 박스
  ctx.fillStyle = t.soft; roundRect(ctx, 60, 1260, W - 120, 250, 20); ctx.fill();
  ctx.fillStyle = accent; roundRect(ctx, 82, 1288, 106, 48, 24); ctx.fill();
  setFont(ctx, 25, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 135, 1312);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 210, 1470, saleText(s), accent, W - 300, 190));
  // 1+1 미니 태그
  setFont(ctx, 22, 800, 2); ctx.fillStyle = '#8B919D';
  ctx.fillText('1개 가격으로 2개', 84, 1500 - 12);

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(s.note, 66, 1556); });
  setFont(ctx, 26, 700, 0.5); ctx.fillStyle = '#ABB0BB';
  ctx.textAlign = 'right';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, W - 60, 1556);
  ctx.textAlign = 'left';
  drawFooterNote(ctx, s, W - 60, 1524, 26, '#A6ACB8');
  ctx.fillStyle = '#E9E5DD'; ctx.fillRect(66, 1572, W - 132, 2);
}

/* ══ 8. 2단 카드형 (가로) ══ */
function L_split(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);

  // 왼쪽 사진
  const pw = 760;
  if (img) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const scale = Math.max(pw / iw, H / ih);
    const sw = pw / scale, sh = H / scale;
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, pw, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, pw, H);
    g.addColorStop(0, '#EEE9E0'); g.addColorStop(1, '#DDD6C9');
    ctx.fillStyle = g; ctx.fillRect(0, 0, pw, H);
  }
  // 사진 위 그라데이션 (하단)
  const og = ctx.createLinearGradient(0, H - 380, 0, H);
  og.addColorStop(0, 'rgba(0,0,0,0)'); og.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = og; ctx.fillRect(0, H - 380, pw, 380);

  // 좌하단 — 등록한 마트 이름
  const mn = brand(s);
  setFont(ctx, 26, 800, 0);
  const mw = Math.min(420, ctx.measureText(mn).width + 48);
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  roundRect(ctx, 44, H - 116, mw, 64, 14); ctx.fill();
  ctx.fillStyle = accent;
  const msz = fitSize(ctx, mn, mw - 40, 26, 14, 800, 0);
  setFont(ctx, msz, 800, 0);
  ctx.fillText(mn, 66, H - 74);

  // 오른쪽 패널
  const x = pw + 62;
  const rightW = W - x - 62;

  withRole(ctx, s, 'badge', () => badgePill(ctx, x, 62, s.badge || `${brand(s)} 특가세일!`, accent, '#fff', 26, 28, 52));

  setFont(ctx, 24, 700, 0.5); ctx.fillStyle = '#9AA0AC';
  ctx.fillText(brand(s), x, 178);

  withRole(ctx, s, 'item', () => {
    const nm = itemText(s);
    const ns = fitSize(ctx, nm, rightW, 118, 58, 800, -3);
    setFont(ctx, ns, 800, -3); ctx.fillStyle = ink;
    ctx.fillText(nm, x, 300);
  });
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(s.spec, x + 2, 374); });

  ctx.fillStyle = '#E9E5DD'; ctx.fillRect(x, 410, rightW, 2);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 30, 700, 0.5); ctx.fillStyle = '#9298A4'; ctx.fillText('정상가', x, 476);
    origLine(ctx, x + 112, 476, s.orig, '#9298A4', 46);
  });
  ctx.fillStyle = accent; roundRect(ctx, x, 512, 108, 50, 12); ctx.fill();
  setFont(ctx, 27, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', x + 54, 538);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, x + 8, 730, saleText(s), accent, rightW - 24, 200));

  if (showPct(s)) withRole(ctx, s, 'pct', () => {
    const pct = pctOff(s.orig, s.sale);
    ctx.fillStyle = accent; roundRect(ctx, x, 764, 158, 48, 10); ctx.fill();
    setFont(ctx, 26, 800, 0); ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}% 할인`, x + 79, 789);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  });

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(s.note, x, 880); });

  ctx.fillStyle = '#E9E5DD'; ctx.fillRect(x, 1000, rightW, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, x, 1056);
  if (s.trial) { setFont(ctx, 22, 700, 0.5); ctx.fillStyle = '#ABB0BB'; ctx.fillText('체험판 · 비회원', x, 1102); }
  drawFooterNote(ctx, s, x, 1102, 22, '#A6ACB8', 'left');
}

/* ══════════════ 텍스트 전용 틀 5종 (사진 없음) ══════════════ */

function centerText(ctx, text, cx, baseline, size, weight = 800, tracking = 0, color = '#000') {
  setFont(ctx, size, weight, tracking);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, baseline);
  ctx.textAlign = 'left';
}
/* 가운데 정렬 가격 + 작은 「원」 */
function centerPrice(ctx, numText, cx, baseline, color, maxW, start = 300, min = 110) {
  let size = start;
  const fit = () => {
    setFont(ctx, size, 800, -6);
    const w1 = ctx.measureText(numText).width;
    setFont(ctx, Math.round(size * 0.34), 800, -1);
    const w2 = ctx.measureText('원').width;
    return { w1, w2 };
  };
  let m = fit();
  while (size > min && m.w1 + 16 + m.w2 > maxW) { size -= 6; m = fit(); }
  const total = m.w1 + 16 + m.w2;
  const x0 = Math.max(30, cx - total / 2);
  setFont(ctx, size, 800, -6); ctx.fillStyle = color;
  ctx.fillText(numText, x0, baseline);
  setFont(ctx, Math.round(size * 0.34), 800, -1);
  ctx.fillText('원', x0 + m.w1 + 16, baseline - size * 0.02);
  return size;
}
/* 가운데 정렬 취소선 가격 */
function centerStrike(ctx, text, cx, baseline, size, color) {
  setFont(ctx, size, 700, -1);
  const w = ctx.measureText(text).width;
  const x = cx - w / 2;
  ctx.fillStyle = color;
  ctx.fillText(text, x, baseline);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(x - 6, baseline - size * 0.30);
  ctx.lineTo(x + w + 6, baseline - size * 0.30);
  ctx.stroke();
}

/* ══ 9. 텍스트 초특가 레드 ══ */
function L_tred(ctx, W, H, s, img, t) {
  const accent = t.accent || '#E11D2E';
  const ink = t.ink || '#14161C';
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);

  // 상단 레드 띠
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 200);
  ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(0, 200, W, 6);
  setFont(ctx, 28, 800, 2); ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.fillText(brand(s), 62, 64);
  setFont(ctx, 19, 800, 7); ctx.fillStyle = 'rgba(255,255,255,.60)';
  ctx.textAlign = 'right'; ctx.fillText('TEXT  POP', W - 62, 62); ctx.textAlign = 'left';
  setFont(ctx, 104, 800, -6); ctx.fillStyle = '#FFFFFF';
  ctx.fillText('초특가', 58, 178);

  // 배지 알약 (띠 아래)
  withRole(ctx, s, 'badge', () => {
    const bd = String(s.badge || '오늘만 이가격').trim();
    const maxBW = W - 620;
    let bs = 40;
    setFont(ctx, bs, 800, -0.5);
    while (bs > 20 && ctx.measureText(bd).width > maxBW - 56) { bs -= 2; setFont(ctx, bs, 800, -0.5); }
    const bw = Math.min(ctx.measureText(bd).width + 56, maxBW);
    const bx = W - 62 - bw, by = 254, bh = 72;
    ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, bx + bw / 2, by + bh / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  });

  // 상품명 — 자리를 먼저 재 두고 할인 배지가 겹치지 않게 배치
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 196, min: 78, wantBase: 470, topFloor: 340 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -5); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 50, 700, -0.5); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, s.spec, W - 120, 50, 700), 62, 552);
  });
  ctx.fillStyle = '#EDE9E2'; ctx.fillRect(60, 600, W - 120, 2);

  // 가격 패널
  ctx.fillStyle = t.soft || '#FFF3F3'; roundRect(ctx, 48, 646, W - 96, 606, 26); ctx.fill();
  ctx.fillStyle = accent; roundRect(ctx, 48, 646, 14, 606, 7); ctx.fill();

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 36, 700, 0.5); ctx.fillStyle = '#9298A4';
    ctx.fillText('정상가', 104, 732);
    origLine(ctx, 220, 733, s.orig, '#9298A4', 56);
  });

  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 206, cy: 840, r: 106, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 690 });

  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 96, 1052, saleText(s), accent, showPct(s) ? W - 452 : W - 220, 300, 118);
    boxAdd('sale', 96, 1052 - pr.size * 0.82, 96 + pr.w, 1072);
  });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 54, 800, -1); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 120, 54, 800), 60, 1348);
  });
  ctx.fillStyle = '#EDE9E2'; ctx.fillRect(60, 1392, W - 120, 2);
  setFont(ctx, 40, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 40, 700), 60, 1462);
  if (s.trial) { setFont(ctx, 22, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = '#B4B9C4'; ctx.fillText('체험판 · 비회원', W - 60, 1458); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1458, 24, '#AEb3BE');
}

/* ══ 10. 텍스트 노랑 마트 (전통 POP · 가운데 정렬) ══ */
function L_tyellow(ctx, W, H, s, img, t) {
  const ink = '#141414';
  const bg = t.bg || '#FFD400';
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = ink; ctx.lineWidth = 18; ctx.strokeRect(9, 9, W - 18, H - 18);

  // 상단 검정 띠
  ctx.fillStyle = ink; ctx.fillRect(9, 9, W - 18, 148);
  setFont(ctx, 32, 800, 2); ctx.fillStyle = bg;
  ctx.fillText(brand(s), 64, 90);
  setFont(ctx, 22, 800, 5); ctx.fillStyle = 'rgba(255,255,255,.62)';
  ctx.textAlign = 'right'; ctx.fillText('오늘의 특가', W - 64, 88); ctx.textAlign = 'left';

  // 상품명 (가운데)
  withRole(ctx, s, 'item', () => {
    const nm = itemText(s);
    const ns = fitSize(ctx, nm, W - 200, 176, 70, 800, -5);
    centerText(ctx, nm, W / 2, 390, ns, 800, -5, ink);
  });
  if (s.spec) withRole(ctx, s, 'spec', () => {
    const sp = clipTo(ctx, s.spec, W - 240, 50, 700);
    centerText(ctx, sp, W / 2, 480, 50, 700, 0, 'rgba(20,20,20,.68)');
  });

  // 점선 구분
  ctx.save();
  ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.moveTo(110, 540); ctx.lineTo(W - 110, 540); ctx.stroke();
  ctx.restore();

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    centerStrike(ctx, won(s.orig) + '원', W / 2, 636, 64, 'rgba(20,20,20,.55)');
  });

  if (showPct(s)) withRole(ctx, s, 'pct', () => discountCircle(ctx, W - 190, 800, 104, pctOff(s.orig, s.sale), ink, bg));

  withRole(ctx, s, 'sale', () => {
    centerPrice(ctx, saleText(s), W / 2 + (showPct(s) ? -70 : 0), 980, ink, showPct(s) ? W - 520 : W - 200, 340, 118);
  });

  // 배지 알약
  withRole(ctx, s, 'badge', () => {
    const bd = String(s.badge || '오늘만 이가격').trim();
    let bs = 38;
    setFont(ctx, bs, 800, 0);
    while (bs > 20 && ctx.measureText(bd).width > W - 360) { bs -= 2; setFont(ctx, bs, 800, 0); }
    const bw = Math.min(ctx.measureText(bd).width + 64, W - 300), bh = 76;
    ctx.fillStyle = ink; roundRect(ctx, (W - bw) / 2, 1060, bw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, W / 2, 1060 + bh / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  });

  if (s.note) withRole(ctx, s, 'note', () => {
    centerText(ctx, clipTo(ctx, s.note, W - 240, 52, 800), W / 2, 1240, 52, 800, 0, ink);
  });

  setFont(ctx, 36, 700, 0); ctx.fillStyle = 'rgba(20,20,20,.68)';
  if (s.period) centerText(ctx, clipTo(ctx, `판매기간 ${s.period}`, W - 300, 36, 700), W / 2, 1340, 36, 700, 0, 'rgba(20,20,20,.68)');
  drawFooterNote(ctx, s, W / 2, 1416, 26, 'rgba(20,20,20,.55)', 'center');
  if (s.trial) { setFont(ctx, 22, 800, 3); centerText(ctx, '체험판 · 비회원', W / 2, s.event && String(s.event.name || '').trim() && !hasEvent(s.event) ? 1452 : 1416, 22, 800, 3, 'rgba(20,20,20,.45)'); }
}

/* ══ 11. 텍스트 잉크절약 흑백 ══ */
function L_tink(ctx, W, H, s, img, t) {
  const ink = '#111111';
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = ink; ctx.lineWidth = 10; ctx.strokeRect(28, 28, W - 56, H - 56);

  setFont(ctx, 30, 800, 2); ctx.fillStyle = ink;
  ctx.fillText(brand(s), 64, 92);
  setFont(ctx, 20, 700, 4); ctx.fillStyle = '#666666';
  ctx.textAlign = 'right'; ctx.fillText('잉크절약 · 흑백 POP', W - 64, 90); ctx.textAlign = 'left';
  ctx.fillStyle = ink; ctx.fillRect(64, 114, W - 128, 3);

  // 특가 외곽선 박스
  ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.strokeRect(66, 146, 172, 74);
  setFont(ctx, 42, 800, 3); ctx.fillStyle = ink; ctx.fillText('특가', 96, 199);

  withRole(ctx, s, 'item', () => {
    const nm = itemText(s);
    const ns = fitSize(ctx, nm, W - 160, 172, 70, 800, -5);
    centerText(ctx, nm, W / 2, 430, ns, 800, -5, ink);
  });
  if (s.spec) withRole(ctx, s, 'spec', () => {
    const sp = clipTo(ctx, s.spec, W - 200, 50, 700);
    centerText(ctx, sp, W / 2, 516, 50, 700, 0, '#444444');
  });
  ctx.fillStyle = ink; ctx.fillRect(90, 566, W - 180, 3);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    centerStrike(ctx, won(s.orig) + '원', W / 2, 660, 60, '#8A8A8A');
  });

  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 196, cy: 830, r: 96, style: 'ring', fg: '#111111', top: 640 });

  withRole(ctx, s, 'sale', () => {
    centerPrice(ctx, saleText(s), W / 2 + (showPct(s) ? -70 : 0), 980, ink, showPct(s) ? W - 520 : W - 200, 350, 118);
  });

  withRole(ctx, s, 'badge', () => {
    const bd = String(s.badge || '오늘만 이가격').trim();
    let bs = 34;
    setFont(ctx, bs, 700, 0);
    while (bs > 18 && ctx.measureText(bd).width > W - 400) { bs -= 2; setFont(ctx, bs, 700, 0); }
    const bw = Math.min(ctx.measureText(bd).width + 52, W - 320), bh = 62;
    ctx.strokeStyle = ink; ctx.lineWidth = 3;
    roundRect(ctx, (W - bw) / 2, 1030, bw, bh, 31); ctx.stroke();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, W / 2, 1030 + bh / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  });

  if (s.note) withRole(ctx, s, 'note', () => {
    const nt = clipTo(ctx, s.note, W - 200, 48, 700);
    centerText(ctx, nt, W / 2, 1200, 48, 700, 0, ink);
  });
  ctx.fillStyle = ink; ctx.fillRect(90, 1264, W - 180, 3);
  setFont(ctx, 34, 700, 0); ctx.fillStyle = '#333333';
  if (s.period) centerText(ctx, clipTo(ctx, `판매기간 ${s.period}`, W - 260, 34, 700), W / 2, 1336, 34, 700, 0, '#333333');
  drawFooterNote(ctx, s, W / 2, 1416, 24, '#666666', 'center');
  if (s.trial) { setFont(ctx, 21, 700, 2); centerText(ctx, '체험판 · 비회원', W / 2, 1452, 21, 700, 2, '#777777'); }
}

/* ══ 12. 텍스트 가격대비 강조 ══ */
function L_tstrike(ctx, W, H, s, img, t) {
  const accent = t.accent || '#E11D2E';
  const ink = t.ink || '#14161C';
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = ink; ctx.fillRect(0, 0, W, 158);
  setFont(ctx, 30, 800, 1); ctx.fillStyle = '#FFFFFF';
  ctx.fillText(brand(s), 62, 68);
  setFont(ctx, 20, 800, 6); ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.textAlign = 'right'; ctx.fillText('PRICE  DOWN', W - 62, 66); ctx.textAlign = 'left';
  setFont(ctx, 62, 800, -2); ctx.fillStyle = accent;
  ctx.fillText('가격 인하', 62, 142);

  withRole(ctx, s, 'item', () => {
    const nm = itemText(s);
    const ns = fitSize(ctx, nm, W - 120, 160, 72, 800, -5);
    setFont(ctx, ns, 800, -5); ctx.fillStyle = ink;
    ctx.fillText(nm, 60, 340);
  });
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 46, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, s.spec, W - 120, 46, 700), 62, 414);
  });

  // 정상가 크게 취소선
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 800, 6); ctx.fillStyle = '#9AA0AC';
    ctx.textAlign = 'center'; ctx.fillText('정 상 가', W / 2, 520); ctx.textAlign = 'left';
    centerStrike(ctx, won(s.orig) + '원', W / 2, 642, 104, '#9AA0AC');
  });

  // ▼ 화살표
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 92, 712);
  ctx.lineTo(W / 2 + 92, 712);
  ctx.lineTo(W / 2, 818);
  ctx.closePath(); ctx.fill();

  withRole(ctx, s, 'sale', () => {
    centerPrice(ctx, saleText(s), W / 2, 1130, accent, W - 160, 420, 140);
  });

  // 절약 금액 알약
  const diff = Number(s.orig) - Number(s.sale);
  if (diff > 0) {
    const label = `${won(diff)}원 절약`;
    const bw = Math.min(360, Math.max(220, label.length * 34));
    ctx.fillStyle = accent; roundRect(ctx, (W - bw) / 2, 1188, bw, 76, 38); ctx.fill();
    setFont(ctx, 40, 800, 0); ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, W / 2, 1188 + 39);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 50, 800, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 120, 50, 800), 60, 1338);
  });
  setFont(ctx, 32, 800, 1); ctx.fillStyle = '#8B919D';
  if (s.badge) ctx.fillText(clipTo(ctx, s.badge, W - 120, 32, 800), 60, 1400);
  ctx.fillStyle = '#EDE9E2'; ctx.fillRect(60, 1440, W - 120, 2);
  setFont(ctx, 32, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 32, 700), 60, 1494);
  ctx.textAlign = 'right'; ctx.fillStyle = '#B4B9C4';
  if (s.trial) ctx.fillText('체험판 · 비회원', W - 60, 1490);
  ctx.textAlign = 'left';
  drawFooterNote(ctx, s, W - 60, 1490, 24, '#A6ACB8');
}

/* ══ 13. 텍스트 행사·1+1 배지 ══ */
function L_tbadge(ctx, W, H, s, img, t) {
  const accent = t.accent || '#FF3B30';
  const ink = t.ink || '#14161C';
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);

  // 상단 강렬 배지 띠
  const bh = 292;
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, bh);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, bh); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 26;
  for (let x = -bh; x < W + bh; x += 86) {
    ctx.beginPath(); ctx.moveTo(x, bh); ctx.lineTo(x + bh, 0); ctx.stroke();
  }
  ctx.restore();

  const bd = String(s.badge || '행사 특가').trim();
  const plusOne = /1\s*\+\s*1|원\s*플러스\s*원|투\s*플러스/.test(bd);
  setFont(ctx, 26, 800, 1); ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillText(brand(s), 62, 62);
  setFont(ctx, 18, 800, 6); ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.textAlign = 'right'; ctx.fillText('EVENT  POP', W - 62, 60); ctx.textAlign = 'left';

  if (plusOne) {
    setFont(ctx, 200, 800, -12); ctx.fillStyle = '#FFFFFF';
    ctx.fillText('1+1', 56, 268);
    const w1 = ctx.measureText('1+1').width;
    let bs = 54;
    setFont(ctx, bs, 800, -0.5);
    while (bs > 22 && ctx.measureText(bd).width > W - w1 - 200) { bs -= 2; setFont(ctx, bs, 800, -0.5); }
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'right';
    ctx.fillText(bd, W - 62, 246);
    ctx.textAlign = 'left';
  } else {
    let bs = 120;
    setFont(ctx, bs, 800, -4);
    while (bs > 44 && ctx.measureText(bd).width > W - 180) { bs -= 4; setFont(ctx, bs, 800, -4); }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(bd, (W - ctx.measureText(bd).width) / 2, 238);
  }

  // 상품명 — 자리를 먼저 재고, 할인 배지와 겹치지 않게
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 186, min: 74, wantBase: 452, topFloor: 320 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -5); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 48, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, s.spec, W - 120, 48, 700), 62, 528);
  });
  ctx.fillStyle = '#EDE9E2'; ctx.fillRect(60, 574, W - 120, 2);

  // 가격 패널
  ctx.fillStyle = t.soft || '#FFF0EE'; roundRect(ctx, 48, 618, W - 96, 516, 26); ctx.fill();

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 0.5); ctx.fillStyle = '#9298A4';
    ctx.fillText('정상가', 100, 700);
    origLine(ctx, 208, 701, s.orig, '#9298A4', 52);
  });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 196, cy: 820, r: 96, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 620 });

  withRole(ctx, s, 'sale', () => {
    bigPrice(ctx, 96, 1012, saleText(s), accent, showPct(s) ? W - 440 : W - 220, 290, 112);
  });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 50, 800, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 120, 50, 800), 60, 1222);
  });

  ctx.fillStyle = ink; ctx.fillRect(0, 1290, W, 110);
  setFont(ctx, 34, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.92)';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 360, 34, 700), 60, 1356);
  setFont(ctx, 24, 800, 2); ctx.textAlign = 'right'; ctx.fillStyle = accent;
  if (s.trial) ctx.fillText('체험판', W - 60, 1354);
  ctx.textAlign = 'left';
  drawFooterNote(ctx, s, W - 60, 1354, 26, accent);
  setFont(ctx, 22, 700, 1); ctx.fillStyle = '#B4B9C4';
  ctx.fillText('가격·규격은 매장 사정에 따라 달라질 수 있습니다.', 60, 1462);
}

/* ══════════════ 대문짝 가격 틀 (마트명 · 품목명 · 판매가 강조) ══════════════ */

/* ══ 14. 대문짝 가격 (사진 없음 · 마트명/품목명/판매가 초대형) ══ */
function L_bigprice(ctx, W, H, s, img, t) {
  const accent = t.accent || '#E11D2E';
  const ink = t.ink || '#14161C';
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 18);

  // 마트 이름 — 위쪽에 가장 먼저 보이게
  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, W - 340, 92, 40, 800, -2);
    setFont(ctx, ms, 800, -2);
    const mw = ctx.measureText(mname).width;
    const ph = 130;
    ctx.fillStyle = accent;
    roundRect(ctx, 60, 58, mw + 84, ph, 18); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mname, 60 + (mw + 84) / 2, 58 + ph / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('mart', 60, 58, 60 + mw + 84, 58 + ph);
  });
  setFont(ctx, 24, 800, 5); ctx.fillStyle = '#9AA0AC'; ctx.textAlign = 'right';
  ctx.fillText('PRICE  POP', W - 60, 130); ctx.textAlign = 'left';

  // 배지 (행사 문구)
  const bd = String(s.badge || '오늘만 이 가격').trim();
  withRole(ctx, s, 'badge', () => {
    let bs = 54;
    setFont(ctx, bs, 800, 0.5);
    while (bs > 26 && ctx.measureText(bd).width > W-360) { bs -= 2; setFont(ctx, bs, 800, 0.5); }
    const bw = Math.min(ctx.measureText(bd).width + 80, W - 260), bh = 84;
    const bx = (W - bw) / 2, by = 220;
    ctx.fillStyle = ink; roundRect(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, W / 2, by + bh / 2 + 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('badge', bx, by, bx + bw, by + bh);
  });

  // 품목명 — 초대형
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 120, start: 250, min: 96, wantBase: 610, topFloor: 360 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -5); ctx.fillStyle = ink;
    ctx.textAlign = 'center'; ctx.fillText(it.nm, W / 2, it.base); ctx.textAlign = 'left';
  });
  boxAdd('item', W / 2 - it.w / 2, it.rect.t, W / 2 + it.w / 2, it.rect.b);

  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 54, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.textAlign = 'center'; ctx.fillText(clipTo(ctx, s.spec, W - 200, 54, 700), W / 2, it.base + 82); ctx.textAlign = 'left';
  });

  let y = it.base + 200;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    centerStrike(ctx, won(s.orig) + '원', W / 2, y, 68, '#9AA0AC');
    y += 106;
  });

  // 판매가 — 화면 폭을 거의 다 쓰는 대문짝
  const pct = showPct(s);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const size = centerPrice(ctx, saleText(s), W / 2, 1170, accent, pct ? W - 430 : W - 140, 520, 170);
    boxAdd('sale', 60, 1170 - size * 0.82, W - 60, 1190);
    saleBox = { l: 60, t: 1170 - size * 0.82, r: W - 60, b: 1190 };
  });
  if (pct) pctBadge(ctx, s, t, { cx: W - 168, cy: 1400, r: 104, bg: accent, fg: '#FFFFFF', guards: [it.rect, saleBox], top: 1150 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 52, 800, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 460, 52, 800), 60, 1338);
  });

  ctx.fillStyle = '#EDE9E2'; ctx.fillRect(60, 1470, W - 120, 2);
  setFont(ctx, 36, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 380, 36, 700), 60, 1546);
  if (s.trial) { setFont(ctx, 24, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = '#B4B9C4'; ctx.fillText('체험판 · 비회원', W - 60, 1544); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1544, 28, '#9AA0AC');
}

/* ══ 15. 마트명 3단 (상단 마트명 띠 · 중앙 품목명 · 하단 가격 밴드) ══ */
function L_mart3(ctx, W, H, s, img, t) {
  const accent = t.accent || '#E11D2E';
  const ink = t.ink || '#14161C';
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);

  // 1단 — 마트 이름
  const bh = 300;
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, bh);
  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, W - 160, 128, 52, 800, -2);
    setFont(ctx, ms, 800, -2); ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mname, W / 2, bh / 2 + 8);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const mw = ctx.measureText(mname).width;
    boxAdd('mart', W / 2 - mw / 2, bh / 2 - ms * 0.42, W / 2 + mw / 2, bh / 2 + ms * 0.5);
  });
  setFont(ctx, 24, 800, 6); ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.textAlign = 'center'; ctx.fillText('MART  ·  오늘의 특가', W / 2, 62); ctx.textAlign = 'left';

  // 배지
  const bd = String(s.badge || '오늘만 이 가격').trim();
  withRole(ctx, s, 'badge', () => {
    let bs = 44;
    setFont(ctx, bs, 800, 0.5);
    while (bs > 22 && ctx.measureText(bd).width > W - 400) { bs -= 2; setFont(ctx, bs, 800, 0.5); }
    const bw = Math.min(ctx.measureText(bd).width + 70, W - 300), ph = 70;
    const bx = (W - bw) / 2, by = 344;
    ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, W / 2, by + ph / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('badge', bx, by, bx + bw, by + ph);
  });

  // 2단 — 품목명
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 120, start: 230, min: 92, wantBase: 700, topFloor: 450 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -5); ctx.fillStyle = ink;
    ctx.textAlign = 'center'; ctx.fillText(it.nm, W / 2, it.base); ctx.textAlign = 'left';
  });
  boxAdd('item', W / 2 - it.w / 2, it.rect.t, W / 2 + it.w / 2, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 50, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.textAlign = 'center'; ctx.fillText(clipTo(ctx, s.spec, W - 200, 50, 700), W / 2, it.base + 76); ctx.textAlign = 'left';
  });

  let y0 = it.base + 186;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    centerStrike(ctx, won(s.orig) + '원', W / 2, y0, 60, '#9AA0AC');
  });

  // 3단 — 판매가 밴드
  const bandTop = 960;
  ctx.fillStyle = ink; ctx.fillRect(0, bandTop, W, 470);
  ctx.fillStyle = accent; ctx.fillRect(0, bandTop, W, 10);
  setFont(ctx, 34, 800, 6); ctx.fillStyle = 'rgba(255,255,255,.65)';
  ctx.fillText('판 매 가', 62, bandTop + 78);
  const pct = showPct(s);
  const priceColor = lightColor(accent) ? accent : '#FFFFFF';   // 어두운 밴드 위에서도 읽히게
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const size = centerPrice(ctx, saleText(s), W / 2, bandTop + 366, priceColor, pct ? W - 430 : W - 160, 460, 150);
    saleBox = { l: 60, t: bandTop + 366 - size * 0.82, r: W - 60, b: bandTop + 386 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, { cx: W - 170, cy: 1400, r: 96, bg: accent, fg: lightColor(accent) ? ink : '#FFFFFF', guards: [it.rect, saleBox], top: bandTop + 20 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 44, 800, 0); ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillText(clipTo(ctx, s.note, W - 400, 44, 800), 60, 1500);
  });

  setFont(ctx, 30, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 380, 30, 700), 60, 1568);
  if (s.trial) { setFont(ctx, 24, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = '#B4B9C4'; ctx.fillText('체험판 · 비회원', W - 60, 1566); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1566, 28, '#9AA0AC');
}

/* ══ 16. 사진 + 대문짝 가격 (사진은 위 1/3, 아래는 품목명·판매가) ══ */
function L_photoprice(ctx, W, H, s, img, t) {
  const accent = t.accent || '#E11D2E';
  const ink = t.ink || '#14161C';
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 14);

  // 마트 이름
  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, W - 320, 62, 30, 800, -1);
    setFont(ctx, ms, 800, -1); ctx.fillStyle = ink;
    ctx.fillText(mname, 60, 104);
    const mw = ctx.measureText(mname).width;
    boxAdd('mart', 60, 104 - ms * 0.82, 60 + mw, 104 + ms * 0.2);
  });
  setFont(ctx, 22, 800, 5); ctx.fillStyle = accent; ctx.textAlign = 'right';
  ctx.fillText('오늘의 특가', W - 60, 100); ctx.textAlign = 'left';

  // 사진 — 위쪽 1/3만, 나머지는 글자
  const pb = 640;
  photo(ctx, img, 60, 136, W - 120, pb - 136, 26, '#fff');

  const bd = String(s.badge || '').trim();
  if (bd) withRole(ctx, s, 'badge', () => {
    let bs = 38;
    setFont(ctx, bs, 800, 0);
    while (bs > 20 && ctx.measureText(bd).width > W - 420) { bs -= 2; setFont(ctx, bs, 800, 0); }
    const bw = Math.min(ctx.measureText(bd).width + 60, W - 320), ph = 64;
    const bx = 60, by = pb + 26;
    ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, bx + bw / 2, by + ph / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('badge', bx, by, bx + bw, by + ph);
  });

  // 품목명 — 대문짝
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 176, min: 80, wantBase: pb + 250, topFloor: pb + 130 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -4); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 46, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, s.spec, W - 140, 46, 700), 62, it.base + 66);
  });

  let y = it.base + 160;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 0.5); ctx.fillStyle = '#9298A4'; ctx.fillText('정상가', 60, y);
    origLine(ctx, 180, y + 1, s.orig, '#9298A4', 50);
  });
  if (Number(s.orig) > 0) y += 74;

  const pct = showPct(s);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 60, y + 250, saleText(s), accent, pct ? W - 430 : W - 140, 330, 130);
    saleBox = { l: 60, t: y + 250 - pr.size * 0.82, r: 60 + pr.w, b: y + 270 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, { cx: W - 176, cy: y + 236, r: 104, bg: accent, fg: '#FFFFFF', guards: [it.rect, saleBox], top: pb + 200 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 40, 700, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 460, 40, 700), 60, 1450);
  });
  ctx.fillStyle = '#EDE9E2'; ctx.fillRect(60, 1494, W - 120, 2);
  setFont(ctx, 32, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 380, 32, 700), 60, 1554);
  if (s.trial) { setFont(ctx, 24, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = '#B4B9C4'; ctx.fillText('체험판 · 비회원', W - 60, 1552); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1552, 28, '#9AA0AC');
}

/* ══════════════ 6번 일러스트 → 배경(여백 프레임) 모드 ══════════════
   ① 여백 프레임(기본) ② 모서리 포인트 ③ 붓터치 테두리 ④ 전체 배경
   — 가운데(마트명·품목명·판매가)는 항상 비워 두고, 그림은 가장자리에만 은은하게. */

export const BG_STYLES = [
  { id: 'margin', name: '여백 프레임', note: '사방 테두리에만 일러스트를 은은하게 — 가운데는 흰 여백' },
  { id: 'corner', name: '모서리 포인트', note: '네 모서리에만 그림 — 가운데 글자가 가장 잘 읽힘' },
  { id: 'brush', name: '붓터치 테두리', note: '번지는 붓 느낌 테두리 — 부드럽고 조용한 인상' },
  { id: 'full', name: '전체 배경', note: '그림을 화면 전체에 깔고 글자를 위에 얹음' },
];

/* 가장자리 띠에 그림을 은은하게 깔고 안쪽으로 흰색으로 빠지게 한다.
   — 둥근 액자 안쪽 띠에만 그리고, 살짝 번지게(blur) 해서 사진 티가 나지 않게. */
function frameStrip(ctx, W, H, img, band, alpha, fade) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const sc = Math.max(W / iw, H / ih) * 1.2;
  const sw = W / sc, sh = H / sc;
  const inset = 20, r = 34;
  const arm = inset + band;           // 테두리 두께(안쪽 여백 포함)

  // 둥근 액자 바깥으로만 클립하고, 그림은 네 변 띠에만 그린다(가운데는 비움)
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, r);
  ctx.clip();
  ctx.globalAlpha = alpha;
  try { ctx.filter = 'blur(14px)'; } catch (e) { /* 구형 브라우저 */ }
  const strips = [[0, 0, W, arm], [0, H - arm, W, arm], [0, 0, arm, H], [W - arm, 0, arm, H]];
  strips.forEach(([sx, sy, sw2, sh2]) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, sw2, sh2); ctx.clip();
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, H);
    ctx.restore();
  });
  ctx.filter = 'none';
  ctx.restore();

  // 안쪽으로 흰색 페이드 — 글자 자리를 확보한다
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, r);
  ctx.clip();
  const vg = ctx.createLinearGradient(0, inset, 0, inset + band + fade);
  vg.addColorStop(0, 'rgba(255,255,255,0)');
  vg.addColorStop(0.55, 'rgba(255,255,255,.55)');
  vg.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, inset + band + fade);
  const vg2 = ctx.createLinearGradient(0, H - inset, 0, H - inset - band - fade);
  vg2.addColorStop(0, 'rgba(255,255,255,0)');
  vg2.addColorStop(0.55, 'rgba(255,255,255,.55)');
  vg2.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = vg2; ctx.fillRect(0, H - inset - band - fade, W, band + fade + inset);
  const hg = ctx.createLinearGradient(inset, 0, inset + band + fade, 0);
  hg.addColorStop(0, 'rgba(255,255,255,0)');
  hg.addColorStop(0.55, 'rgba(255,255,255,.55)');
  hg.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = hg; ctx.fillRect(0, 0, inset + band + fade, H);
  const hg2 = ctx.createLinearGradient(W - inset, 0, W - inset - band - fade, 0);
  hg2.addColorStop(0, 'rgba(255,255,255,0)');
  hg2.addColorStop(0.55, 'rgba(255,255,255,.55)');
  hg2.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = hg2; ctx.fillRect(W - inset - band - fade, 0, band + fade + inset, H);
  ctx.restore();
}

function cornerArt(ctx, W, H, img, size, alpha) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const sc = Math.max(W / iw, H / ih);
  const sw = W / sc, sh = H / sc;
  const spots = [[0, 0], [W - size, 0], [0, H - size], [W - size, H - size]];
  spots.forEach(([x, y], i) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, size, size); ctx.clip();
    ctx.globalAlpha = alpha;
    // 모서리마다 그림의 다른 부분이 오게 살짝 밀어 준다
    const dx = (i % 2 ? -1 : 1) * size * 0.25;
    const dy = (i > 1 ? -1 : 1) * size * 0.25;
    ctx.drawImage(img, (iw - sw) / 2 + dx, (ih - sh) / 2 + dy, sw, sh, 0, 0, W, H);
    ctx.restore();
    const g = ctx.createRadialGradient(x + (i % 2 ? size : 0), y + (i > 1 ? size : 0), size * 0.15,
      x + (i % 2 ? size : 0), y + (i > 1 ? size : 0), size);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.96)');
    ctx.fillStyle = g; ctx.fillRect(x, y, size, size);
  });
}

function brushFrame(ctx, W, H, accent) {
  // 손으로 그은 듯한 이중 테두리 (완전한 직선 대신 살짝 어긋난 선)
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.30; ctx.lineWidth = 22; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(26, 34); ctx.lineTo(W - 30, 26); ctx.lineTo(W - 24, H - 30); ctx.lineTo(32, H - 24); ctx.closePath(); ctx.stroke();
  ctx.globalAlpha = 0.55; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(44, 50); ctx.lineTo(W - 48, 44); ctx.lineTo(W - 44, H - 48); ctx.lineTo(50, H - 44); ctx.closePath(); ctx.stroke();
  ctx.restore();
}

function L_bgBase(ctx, W, H, s, bgImg, t) {
  const accent = t.accent || '#E11D2E';
  const ink = t.ink || '#14161C';
  const style = s.bgStyle || 'margin';

  if (style === 'full') return bgFull(ctx, W, H, s, bgImg, t, accent);

  // ── 여백·모서리형: 바탕은 흰색, 그림은 가장자리에만 ──
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  if (style === 'corner') {
    cornerArt(ctx, W, H, bgImg, Math.round(W * 0.30), 0.46);
  } else if (style === 'brush') {
    frameStrip(ctx, W, H, bgImg, 92, 0.20, 120);
    brushFrame(ctx, W, H, accent);
  } else {
    frameStrip(ctx, W, H, bgImg, 132, 0.62, 168);
    // 안쪽 얇은 액자선 + 모서리 브래킷 — 여백에만 느낌을 준다
    ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.30;
    roundRect(ctx, 20.5, 20.5, W - 41, H - 41, 34); ctx.stroke();
    ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
    roundRect(ctx, 152.5, 152.5, W - 305, H - 305, 18); ctx.stroke();
    ctx.globalAlpha = 0.9; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const b = 92, m = 58;
    [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(x, y + sy * b); ctx.lineTo(x, y); ctx.lineTo(x + sx * b, y); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  const L = 110, R = W - 110;
  const maxW = R - L;

  // 마트 이름
  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, maxW, 70, 30, 800, -1);
    setFont(ctx, ms, 800, -1); ctx.fillStyle = accent;
    ctx.fillText(mname, L, 178);
    const mw = ctx.measureText(mname).width;
    ctx.fillStyle = accent; ctx.globalAlpha = 0.85;
    ctx.fillRect(L, 196, Math.min(mw, maxW), 6); ctx.globalAlpha = 1;
    boxAdd('mart', L, 178 - ms * 0.82, L + mw, 202);
  });
  setFont(ctx, 22, 800, 5); ctx.fillStyle = '#9AA0AC'; ctx.textAlign = 'right';
  ctx.fillText('SEASON  POP', R, 174); ctx.textAlign = 'left';

  // 품목명 — 가운데를 가장 크게
  const it = itemGuard(ctx, s, { x: L, maxW, start: 190, min: 84, wantBase: 626, topFloor: 250 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -4); ctx.fillStyle = ink;
    ctx.fillText(it.nm, L, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 46, 600, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, s.spec, maxW, 46, 600), L + 2, it.base + 74);
  });

  ctx.fillStyle = '#E7E4DD'; ctx.fillRect(L, it.base + 128, maxW, 2);

  // 정상가 → 판매가
  let y = it.base + 216;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 1); ctx.fillStyle = '#9298A4'; ctx.fillText('정상가', L, y);
    const ow = origLine(ctx, L + 122, y + 1, s.orig, '#9298A4', 52);
    boxAdd('orig', L + 122, y - 42, L + 122 + ow, y + 16);
    y += 112;
  });
  const pct = showPct(s);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, L - 2, y + 250, saleText(s), accent, pct ? maxW - 280 : maxW, 340, 140);
    saleBox = { l: L - 2, t: y + 250 - pr.size * 0.82, r: L + pr.w, b: y + 274 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, { cx: R - 130, cy: y + 178, r: 100, bg: accent, fg: '#FFFFFF', guards: [it.rect, saleBox], top: it.base + 170 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 42, 700, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, maxW - 260, 42, 700), L, y + 348);
  });

  ctx.fillStyle = '#EAE6DE'; ctx.fillRect(L, 1480, maxW, 2);
  setFont(ctx, 32, 600, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, maxW - 300, 32, 600), L, 1546);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#A5AAB5'; ctx.fillText('체험판 · 비회원', R, 1546); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, R, 1546, 30, '#8B919D');
}

/* 전체 배경형 — 그림 위에 글자(어두운 반투명 판) */
function bgFull(ctx, W, H, s, bgImg, t, accent) {
  const k = H / 1600;
  const iw = bgImg.naturalWidth || bgImg.width, ih = bgImg.naturalHeight || bgImg.height;
  const sc = Math.max(W / iw, H / ih);
  const sw = W / sc, sh = H / sc;
  ctx.drawImage(bgImg, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, H);

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(6,8,12,.46)');
  g.addColorStop(.34, 'rgba(6,8,12,.22)');
  g.addColorStop(.58, 'rgba(6,8,12,.62)');
  g.addColorStop(1, 'rgba(6,8,12,.90)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, W - 260, Math.round(74 * k), Math.round(30 * k), 800, -1);
    setFont(ctx, ms, 800, -1); ctx.fillStyle = '#fff';
    ctx.fillText(mname, 60, Math.round(132 * k));
    const mw = ctx.measureText(mname).width;
    ctx.fillStyle = accent; ctx.fillRect(60, Math.round(150 * k), Math.min(mw, W - 260), Math.round(8 * k));
    boxAdd('mart', 60, Math.round(132 * k) - ms * 0.82, 60 + mw, Math.round(156 * k));
  });

  const bd = String(s.badge || '').trim();
  if (bd) withRole(ctx, s, 'badge', () => {
    let bs = Math.round(34 * k);
    setFont(ctx, bs, 800, 0.5);
    while (bs > Math.round(18 * k) && ctx.measureText(bd).width > W - 420) { bs -= 2; setFont(ctx, bs, 800, 0.5); }
    const bw = Math.min(ctx.measureText(bd).width + 56 * k, W - 320), ph = Math.round(66 * k);
    const bx = W - 60 - bw, by = Math.round(104 * k);
    ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = lightColor(accent) ? '#141414' : '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, bx + bw / 2, by + ph / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('badge', bx, by, bx + bw, by + ph);
  });

  const panelTop = Math.round(880 * k);
  ctx.fillStyle = 'rgba(8,10,14,.52)';
  ctx.fillRect(0, panelTop, W, H - panelTop);
  ctx.fillStyle = accent; ctx.fillRect(0, panelTop, W, Math.round(8 * k));

  const it = itemGuard(ctx, s, {
    x: 60, maxW: W - 130, start: Math.round(140 * k), min: Math.round(64 * k),
    wantBase: Math.round(1000 * k), topFloor: panelTop + Math.round(86 * k),
  });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -4);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 24 * k; ctx.shadowOffsetY = 6 * k;
    ctx.fillStyle = '#fff'; ctx.fillText(it.nm, 60, it.base);
    ctx.restore();
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, Math.round(44 * k), 600, 0); ctx.fillStyle = 'rgba(255,255,255,.78)';
    ctx.fillText(clipTo(ctx, s.spec, W - 140, Math.round(44 * k), 600), 62, it.base + Math.round(64 * k));
  });

  let y = Math.round(1148 * k);
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, Math.round(32 * k), 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.62)';
    ctx.fillText('정상가', 60, y);
    origLine(ctx, 180, y + 1, s.orig, 'rgba(255,255,255,.62)', Math.round(48 * k));
  });

  const pct = showPct(s);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const color = lightColor(accent) ? accent : '#FFFFFF';
    const pr = bigPrice(ctx, 60, Math.round(1372 * k), saleText(s), color, pct ? W - 430 : W - 140, Math.round(196 * k), Math.round(96 * k));
    saleBox = { l: 60, t: Math.round(1372 * k) - pr.size * 0.82, r: 60 + pr.w, b: Math.round(1372 * k) + Math.round(30 * k) };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, {
    cx: W - Math.round(176 * k), cy: Math.round(1250 * k), r: Math.round(92 * k),
    bg: accent, fg: lightColor(accent) ? '#141414' : '#FFFFFF', guards: [it.rect, saleBox], top: panelTop + Math.round(60 * k),
  });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, Math.round(38 * k), 700, 0); ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillText(clipTo(ctx, s.note, W - 440, Math.round(38 * k), 700), 60, Math.round(1502 * k));
  });
  ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fillRect(60, Math.round(1528 * k), W - 120, 2);
  setFont(ctx, Math.round(30 * k), 700, 0); ctx.fillStyle = 'rgba(255,255,255,.72)';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 380, Math.round(30 * k), 700), 60, Math.round(1574 * k));
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', W - 60, Math.round(1572 * k)); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, Math.round(1572 * k), Math.round(28 * k), 'rgba(255,255,255,.85)');
}

/* ══════════════ 무지 · 미니멀 · 원색 틀 ══════════════ */

/* ══ 17. 무지 흰 종이 — 배경색·장식 0%, 검정 잉크만 (잉크 절약·색지 인쇄) ══ */
function L_plain(ctx, W, H, s, img, t) {
  const ink = '#111111';
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);

  // 마트 이름 — 위쪽 한 줄
  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, W - 200, 64, 30, 800, 1);
    setFont(ctx, ms, 800, 1); ctx.fillStyle = ink;
    ctx.fillText(mname, 78, 130);
    const mw = ctx.measureText(mname).width;
    boxAdd('mart', 78, 130 - ms * 0.82, 78 + mw, 130 + ms * 0.2);
  });
  ctx.fillStyle = ink; ctx.fillRect(78, 168, W - 156, 2);

  // 품목명 — 종이의 절반을 쓰는 크기
  const it = itemGuard(ctx, s, { x: 78, maxW: W - 156, start: 210, min: 92, wantBase: 600, topFloor: 250 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -4); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 78, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);

  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 52, 600, 0); ctx.fillStyle = '#444444';
    ctx.fillText(clipTo(ctx, s.spec, W - 160, 52, 600), 80, it.base + 78);
  });

  let y = it.base + 200;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 1); ctx.fillStyle = '#666666'; ctx.fillText('정상가', 80, y);
    const ow = origLine(ctx, 200, y + 1, s.orig, '#666666', 56);
    boxAdd('orig', 200, y - 44, 200 + ow, y + 16);
    y += 120;
  });

  // 판매가 — 검정 한 색으로 가장 크게
  const pct = pctOff(s.orig, s.sale);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 78, y + 250, saleText(s), ink, W - 156, 380, 150);
    saleBox = { l: 78, t: y + 250 - pr.size * 0.82, r: 78 + pr.w, b: y + 270 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });

  // 할인율은 원·배지 없이 글자로만 — 품목명·가격과 겹칠 일이 없다
  if (pct) withRole(ctx, s, 'pct', () => {
    setFont(ctx, 62, 800, 0); ctx.fillStyle = ink;
    ctx.fillText(`${pct}% 할인`, 80, y + 360);
    const w = ctx.measureText(`${pct}% 할인`).width;
    boxAdd('pct', 80, y + 310, 80 + w, y + 380);
  });

  // 행사 이름은 적었을 때만 — 아래 한 줄
  const evName = String((s.event && s.event.name) || '').trim();
  if (evName) {
    setFont(ctx, 58, 700, 0); ctx.fillStyle = ink;
    const txt = clipTo(ctx, evName, W - 300, 58, 700);
    ctx.textAlign = 'center'; ctx.fillText(txt, W / 2, 1490); ctx.textAlign = 'left';
  }
  setFont(ctx, 34, 600, 0); ctx.fillStyle = '#555555';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 260, 34, 600), 78, 1560);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#777777'; ctx.fillText('체험판 · 비회원', W - 78, 1560); ctx.textAlign = 'left'; }
}

/* ══ 18. 미니멀 — 흰 바탕 · 얇은 선 하나 · 큰 글씨만 ══ */
function L_minimal(ctx, W, H, s, img, t) {
  const ink = t.ink || '#14161C';
  const accent = t.accent || '#111111';
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(64, 96, 8, 76);

  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, W - 260, 62, 28, 800, 1.5);
    setFont(ctx, ms, 800, 1.5); ctx.fillStyle = accent;
    ctx.fillText(mname, 96, 150);
    const mw = ctx.measureText(mname).width;
    boxAdd('mart', 96, 150 - ms * 0.82, 96 + mw, 150 + ms * 0.2);
  });
  setFont(ctx, 22, 700, 6); ctx.fillStyle = '#A5AAB5'; ctx.textAlign = 'right';
  ctx.fillText('TODAY', W - 64, 148); ctx.textAlign = 'left';

  // 사진이 있으면 위쪽에 얇게, 없으면 여백으로
  let pb = 200;
  if (img) { pb = 820; photo(ctx, img, 64, 200, W - 128, 600, 4, '#fff', 0, false); }

  const it = itemGuard(ctx, s, { x: 64, maxW: W - 128, start: 190, min: 84, wantBase: pb + 250, topFloor: pb + 90 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 64, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 46, 600, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, s.spec, W - 140, 46, 600), 66, it.base + 70);
  });

  ctx.fillStyle = '#E6E8EC'; ctx.fillRect(64, it.base + 130, W - 128, 2);
  let y = it.base + 220;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 1); ctx.fillStyle = '#9AA0AC'; ctx.fillText('정상가', 64, y);
    origLine(ctx, 184, y + 1, s.orig, '#9AA0AC', 48);
    y += 96;
  });
  const pct = showPct(s);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 62, y + 240, saleText(s), accent, pct ? W - 420 : W - 140, 380, 140);
    saleBox = { l: 62, t: y + 240 - pr.size * 0.82, r: 62 + pr.w, b: y + 260 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, { cx: W - 190, cy: y + 190, r: 92, style: 'ring', fg: accent, guards: [it.rect, saleBox], top: it.base + 150 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 44, 700, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 440, 44, 700), 64, 1470);
  });
  setFont(ctx, 30, 600, 0); ctx.fillStyle = '#8B919D';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 30, 600), 64, 1552);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#A5AAB5'; ctx.fillText('체험판 · 비회원', W - 64, 1552); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 64, 1552, 28, '#8B919D');
}

/* ══ 19. 원색 세련 — 선명한 원색 면 + 넉넉한 여백 + 굵은 타이포 ══ */
function L_vivid(ctx, W, H, s, img, t) {
  const accent = t.accent || '#1741D1';
  const ink = '#FFFFFF';
  const blockH = 900;
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, blockH);

  // 마트 이름 — 원색 면 좌상단
  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, mname, W - 260, 66, 30, 800, 1);
    setFont(ctx, ms, 800, 1); ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.fillText(mname, 72, 132);
    const mw = ctx.measureText(mname).width;
    boxAdd('mart', 72, 132 - ms * 0.82, 72 + mw, 132 + ms * 0.2);
  });
  setFont(ctx, 22, 800, 5); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.72)';
  ctx.fillText('DAILY  SPECIAL', W - 72, 130); ctx.textAlign = 'left';

  // 품목명 — 원색 면 안에서 가장 크게
  const it = itemGuard(ctx, s, { x: 72, maxW: W - 144, start: 200, min: 86, wantBase: 470, topFloor: 230 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -4); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 72, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 48, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.78)';
    ctx.fillText(clipTo(ctx, s.spec, W - 160, 48, 600), 74, it.base + 76);
  });

  // 사진 — 원색 면 아래, 흰 면 위에 얹기
  if (img) photo(ctx, img, 72, it.base + 140, W - 144, blockH - (it.base + 190), 6, '#fff', 0, false);

  // 가격 — 흰 면에 원색으로
  let y = blockH + 130;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 1); ctx.fillStyle = '#9AA0AC'; ctx.fillText('정상가', 72, y);
    origLine(ctx, 192, y + 1, s.orig, '#9AA0AC', 52);
  });
  const pct = showPct(s);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 64, blockH + 400, saleText(s), accent, pct ? W - 430 : W - 140, 400, 150);
    saleBox = { l: 64, t: blockH + 400 - pr.size * 0.82, r: 64 + pr.w, b: blockH + 420 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, { cx: W - 188, cy: blockH + 300, r: 100, bg: accent, fg: '#FFFFFF', guards: [it.rect, saleBox], top: blockH + 60 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 42, 700, 0); ctx.fillStyle = '#14161C';
    ctx.fillText(clipTo(ctx, s.note, W - 440, 42, 700), 72, blockH + 500);
  });
  setFont(ctx, 30, 600, 0); ctx.fillStyle = '#8B919D';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 30, 600), 72, 1560);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#A5AAB5'; ctx.fillText('체험판 · 비회원', W - 72, 1560); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 72, 1560, 28, '#8B919D');
}

/* ══ 행사 정보 배너 (전 틀 공통 · 하단) ══ */
/* ══ 9. 마감할인 특가형 (2026-12-24) — 오늘 영업 종료 전까지, 오렌지·네이비 ── */
function L_closing(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);

  // 상단 오렌지 밴드
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 128);
  setFont(ctx, 22, 800, 5); ctx.fillStyle = 'rgba(20,12,0,.72)';
  ctx.fillText('TODAY  CLOSING  SALE', 62, 48);
  setFont(ctx, 58, 800, -2); ctx.fillStyle = '#1A0E00';
  ctx.fillText('오늘 마감할인', 62, 108);
  // 마감 시계 배지
  ctx.save();
  ctx.translate(W - 138, 64);
  ctx.fillStyle = '#1A0E00'; ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -25); ctx.moveTo(0, 0); ctx.lineTo(15, 10); ctx.stroke();
  ctx.restore();

  // 마트명 줄
  setFont(ctx, 34, 800, 0); ctx.fillStyle = ink;
  ctx.fillText(clipTo(ctx, brand(s), W - 400, 34, 800), 62, 190);
  setFont(ctx, 22, 700, 1); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.62)';
  ctx.fillText('영업시간 종료 전까지', W - 62, 188); ctx.textAlign = 'left';

  // 사진
  const pb = 892;
  photo(ctx, img, 60, 230, W - 120, pb - 230, 26, '#fff', 8);

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 118, min: 54, wantBase: 1030, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 176, cy: pb - 96, r: 88, bg: accent, fg: '#1A0E00', guards: [it.rect], top: 240 });

  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 1030, 24);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.68)'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 40, 600), 62, 1110 + shift); });

  // 가격 카드(흰 바탕)
  ctx.fillStyle = '#fff'; roundRect(ctx, 52, 1150, W - 104, 350, 26); ctx.fill();
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#8A8F99'; ctx.fillText('정상가', 88, 1218);
    origLine(ctx, 196, 1218, s.orig, '#8A8F99', 46);
  });
  ctx.fillStyle = accent; roundRect(ctx, 84, 1244, 126, 54, 12); ctx.fill();
  setFont(ctx, 29, 800, 0); ctx.fillStyle = '#1A0E00';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('마감가', 147, 1272);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 212, 1462, saleText(s), '#101820', W - 320, 178));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1544); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.55)';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1584);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', W - 60, 1584); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1584, 26, 'rgba(255,255,255,.8)');
}

/* ══ 10. 2+1 묶음 특가형 (2026-12-24) — 2+1 대형 숫자, 민트·딥그린 ── */
function L_bundle(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, 16, H);

  setFont(ctx, 24, 800, 1); ctx.fillStyle = '#6C7F79';
  ctx.fillText(clipTo(ctx, brand(s), 520, 24, 800), 62, 66);
  withRole(ctx, s, 'badge', () => badgePill(ctx, 62, 88, s.badge || '묶음 특가', accent, '#fff', 26, 26, 52));

  // 2+1 대형 숫자 (품목 글자 크기 조절과 무관하게 고정)
  setFont(ctx, 190, 800, -8); ctx.fillStyle = accent;
  ctx.fillText('2', 58, 302);
  const w2 = ctx.measureText('2').width;
  setFont(ctx, 124, 800, 0); ctx.fillStyle = ink;
  ctx.fillText('+', 58 + w2 + 12, 296);
  const wp = ctx.measureText('+').width;
  setFont(ctx, 190, 800, -8); ctx.fillStyle = accent;
  ctx.fillText('1', 58 + w2 + 12 + wp + 12, 302);

  setFont(ctx, 62, 800, -2); ctx.fillStyle = ink;
  ctx.fillText('묶음 특가', 490, 246);
  setFont(ctx, 30, 700, 0); ctx.fillStyle = '#5D716B';
  ctx.fillText(clipTo(ctx, '2개 담으면 1개 더!', W - 490 - 50, 30, 700), 492, 300);

  // 사진
  const pb = 940;
  photo(ctx, img, 62, 360, W - 124, pb - 360, 28, '#fff', 10);

  const it = itemGuard(ctx, s, { x: 62, maxW: W - 134, start: 116, min: 54, wantBase: 1070, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 180, cy: pb - 90, r: 86, bg: accent, fg: '#fff', guards: [it.rect], top: 380 });

  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 62, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 1070, 22);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#5D716B'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 40, 600), 64, 1150 + shift); });
  ctx.fillStyle = 'rgba(14,124,74,.18)'; ctx.fillRect(62, 1182, W - 124, 2);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#7F908A'; ctx.fillText('정상가', 62, 1234);
    origLine(ctx, 172, 1234, s.orig, '#7F908A', 46);
  });

  // 가격 박스
  ctx.fillStyle = t.soft; roundRect(ctx, 56, 1260, W - 112, 258, 22); ctx.fill();
  ctx.fillStyle = accent; roundRect(ctx, 84, 1276, 118, 50, 25); ctx.fill();
  setFont(ctx, 26, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('묶음가', 143, 1302);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 100, 1484, saleText(s), accent, W - 220, 176));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 62, 1552); });
  setFont(ctx, 27, 700, 0); ctx.fillStyle = '#7F908A';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 62, 1588);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#9AAAA4'; ctx.fillText('체험판 · 비회원', W - 62, 1588); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 62, 1588, 26, '#7C958C');
}

/* ══ 11. 원산지·신선 강조형 (2026-12-24) — 원산지·당도·신선도 3박스, 크림·포레스트 ── */
function L_origin(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 14);

  leaf(ctx, 64, 40, 26, accent, 0.35);
  setFont(ctx, 34, 800, 0); ctx.fillStyle = ink;
  ctx.fillText(clipTo(ctx, brand(s), 560, 34, 800), 112, 78);
  setFont(ctx, 22, 800, 2); ctx.textAlign = 'right'; ctx.fillStyle = accent;
  ctx.fillText('산지직송 · 신선 보장', W - 60, 76); ctx.textAlign = 'left';

  // 사진
  const pb = 700;
  photo(ctx, img, 60, 112, W - 120, pb - 112, 26, '#fff', 12);

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 122, min: 54, wantBase: 838, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 176, cy: pb - 92, r: 86, bg: accent, fg: '#fff', guards: [it.rect], top: 130 });

  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 838, 22);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#4C6254'; ctx.fillText(clipTo(ctx, '원산지 · ' + s.spec, W - 140, 40, 600), 62, 916 + shift); });

  // 신선 3박스 — 원산지 / 당도 / 신선도
  const chips = [['원산지', '표시 확인'], ['당도', '선별 보장'], ['신선도', '당일 입고']];
  const bw = (W - 120 - 24) / 3, by = 958, bh = 104;
  chips.forEach((c, i) => {
    const bx = 60 + i * (bw + 12);
    ctx.fillStyle = t.soft; roundRect(ctx, bx, by, bw, bh, 16); ctx.fill();
    ctx.fillStyle = accent; roundRect(ctx, bx + 18, by + 16, 8, 22, 4); ctx.fill();
    setFont(ctx, 24, 800, 0); ctx.fillStyle = accent; ctx.fillText(c[0], bx + 36, by + 36);
    setFont(ctx, 30, 800, -0.5); ctx.fillStyle = ink; ctx.fillText(c[1], bx + 20, by + 80);
  });

  // 가격
  ctx.fillStyle = 'rgba(20,83,45,.16)'; ctx.fillRect(60, 1096, W - 120, 2);
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#7E8C80'; ctx.fillText('정상가', 60, 1148);
    origLine(ctx, 168, 1148, s.orig, '#7E8C80', 46);
  });
  ctx.fillStyle = t.soft; roundRect(ctx, 56, 1168, W - 112, 286, 22); ctx.fill();
  ctx.fillStyle = accent; roundRect(ctx, 84, 1190, 112, 50, 12); ctx.fill();
  setFont(ctx, 26, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 140, 1216);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 190, 1404, saleText(s), accent, W - 260, 184));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1508); });
  ctx.fillStyle = 'rgba(20,83,45,.16)'; ctx.fillRect(60, 1530, W - 120, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6B7C6E';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1574);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#93A196'; ctx.fillText('체험판 · 비회원', W - 60, 1574); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1574, 26, '#829285');
}

/* ══ 12. 주말 전단 메인형 (2026-12-24) — 주말 특가전 마스트헤드, 전단 대문 ── */
function L_weekend(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);

  // 신문 전단 마스트헤드
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 136);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 136, W, 6);
  ctx.fillStyle = accent; ctx.fillRect(0, 146, W, 3);
  setFont(ctx, 22, 800, 6); ctx.fillStyle = 'rgba(255,255,255,.78)';
  ctx.fillText('WEEKEND  MAIN  FLYER', 62, 48);
  setFont(ctx, 64, 800, -2); ctx.fillStyle = '#fff';
  ctx.fillText('주말 특가전', 62, 118);
  setFont(ctx, 26, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fillText('토 · 일 이틀간', W - 62, 112); ctx.textAlign = 'left';

  // 마트명 줄
  setFont(ctx, 34, 800, 0); ctx.fillStyle = ink;
  ctx.fillText(clipTo(ctx, brand(s), 620, 34, 800), 62, 214);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - Math.min(360, (s.badge || '주말 특가').length * 24 + 56), 176, s.badge || '주말 특가', accent, '#fff', 24, 24, 48));

  // 사진
  const pb = 860;
  photo(ctx, img, 60, 244, W - 120, pb - 244, 22, '#fff', 10);

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 122, min: 54, wantBase: 992, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 176, cy: pb - 94, r: 86, bg: accent, fg: '#fff', guards: [it.rect], top: 250 });

  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 992, 24);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#5E626C'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 40, 600), 62, 1072 + shift); });
  ctx.fillStyle = '#17181C'; ctx.fillRect(60, 1104, W - 120, 4);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#8B8F99'; ctx.fillText('정상가', 60, 1162);
    origLine(ctx, 170, 1162, s.orig, '#8B8F99', 46);
  });
  ctx.fillStyle = accent; roundRect(ctx, 58, 1192, 152, 54, 8); ctx.fill();
  setFont(ctx, 28, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('주말 한정', 134, 1220);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 232, 1352, saleText(s), accent, W - 300, 200));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1452); });

  // 하단 전단 띠
  ctx.fillStyle = accent; ctx.fillRect(0, 1500, W, 6);
  setFont(ctx, 30, 800, 0.5); ctx.fillStyle = ink;
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1556);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#8B8F99'; ctx.fillText('체험판 · 비회원', W - 60, 1556); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1556, 26, '#8B8F99');
  ctx.fillStyle = '#E6E0D2'; ctx.fillRect(60, 1578, W - 120, 2);
}

export function hasEvent(ev) {
  if (!ev || ev.show === false) return false;
  return !!(String(ev.name || '').trim() || String(ev.when || '').trim() || String(ev.note || '').trim());
}
function lightColor(hex) {
  const s = String(hex || '').replace('#', '');
  if (s.length !== 6) return false;
  const r = parseInt(s.slice(0, 2), 16), g = parseInt(s.slice(2, 4), 16), b = parseInt(s.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
}
function eventBanner(ctx, W, H, s, t) {
  const ev = s.event;
  if (!hasEvent(ev)) return;
  const name = String(ev.name || '').trim();
  const when = String(ev.when || '').trim();
  const note = String(ev.note || '').trim();
  const bh = note ? 128 : 88;
  const top = H - bh;
  const bg = t.accent || '#E11D2E';
  const fg = lightColor(bg) ? '#141414' : '#FFFFFF';

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, top, W, bh);
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  ctx.fillRect(0, top, W, 3);

  const head = [name, when].filter(Boolean).join('  ·  ');
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = fg;
  if (head) {
    const hs = fitSize(ctx, head, W - 120, 40, 22, 800, -0.5);
    setFont(ctx, hs, 800, -0.5);
    ctx.fillText(head, 60, top + (note ? 56 : 58));
  }
  if (note) {
    setFont(ctx, 26, 700, 0);
    ctx.globalAlpha = 0.92;
    ctx.fillText(clipTo(ctx, note, W - 120, 26, 700), 60, top + 104);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function clipTo(ctx, text, maxW, size, weight) {
  let t = String(text || '');
  setFont(ctx, size, weight, 0);
  if (ctx.measureText(t).width <= maxW) return t;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

const LAYOUTS = {
  clean: L_clean, timesale: L_timesale, flash: L_flash, fresh: L_fresh,
  butcher: L_butcher, seafood: L_seafood, bogo: L_bogo, split: L_split,
  tred: L_tred, tyellow: L_tyellow, tink: L_tink, tstrike: L_tstrike, tbadge: L_tbadge,
  bigprice: L_bigprice, mart3: L_mart3, photoprice: L_photoprice,
  plain: L_plain, minimal: L_minimal, vivid: L_vivid,
  closing: L_closing, bundle: L_bundle, origin: L_origin, weekend: L_weekend,
  bgbase: L_bgBase,
};

export function drawPop(canvas, s, img) {
  const t = s.template || TEMPLATES[0];
  const W = t.w || 1200, H = t.h || 1600;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  BOUNDS = { w: W, h: H };
  CUR = { scale: 1, font: BASE_FONT };
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  boxReset();
  // 6번 일러스트를 '배경바탕'으로 전환한 경우 — 그림을 화면 전체에 깔고 글자를 그 위에 얹는다.
  const bgImg = s.bgMode ? (s.bgImg || img) : null;
  if (bgImg && bgImg.naturalWidth) {
    L_bgBase(ctx, W, H, s, bgImg, t);
  } else {
    const fn = LAYOUTS[t.kind] || L_clean;
    fn(ctx, W, H, s, img, t);
  }
  eventBanner(ctx, W, H, s, t);
}

/* 썸네일: 틀별 작은 미리보기 */
export function drawThumb(canvas, s, img, boxW = 132) {
  const t = s.template;
  const W = t.w || 1200, H = t.h || 1600;
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  drawPop(off, s, img);
  const ratio = H / W;
  canvas.width = boxW;
  canvas.height = Math.round(boxW * ratio);
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(off, 0, 0, canvas.width, canvas.height);
}

function toBlob(canvas, q) {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/jpeg', q));
}

/* 1MB 이하: 품질 우선 → 해상도 단계 축소 */
export async function encodeUnder1MB(canvas, maxBytes = MAX_BYTES) {
  const qualities = [0.94, 0.9, 0.86, 0.82, 0.78, 0.73, 0.68, 0.62, 0.56, 0.5];
  for (const q of qualities) {
    const b = await toBlob(canvas, q);
    if (b && b.size <= maxBytes) return { blob: b, quality: q, width: canvas.width, height: canvas.height };
  }
  const W = canvas.width, H = canvas.height;
  for (const sc of [0.92, 0.84, 0.76, 0.68, 0.6]) {
    const c2 = document.createElement('canvas');
    c2.width = Math.round(W * sc); c2.height = Math.round(H * sc);
    const x = c2.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(canvas, 0, 0, c2.width, c2.height);
    for (const q of qualities) {
      const b = await toBlob(c2, q);
      if (b && b.size <= maxBytes) return { blob: b, quality: q, width: c2.width, height: c2.height, scaled: true };
    }
  }
  const b = await toBlob(canvas, 0.42);
  return { blob: b, quality: 0.42, width: W, height: H, over: true };
}

export function kb(bytes) {
  const k = bytes / 1024;
  return k >= 1000 ? `${(k / 1024).toFixed(2)}MB` : `${Math.round(k)}KB`;
}
