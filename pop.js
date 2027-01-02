/* POP 캔버스 렌더러 — 사진·글자·대형마트형·무지틀·프레임 틀 40종(무지·외각 포함 총 103종 틀) + 꾸미기 스티커 합성, 1MB 이하 JPEG 보장 (v3.6 · 2026-12-30) */

import { drawStickers } from './stickers.js';
import { paintFrame, fade } from './frames.js';

export const MAX_BYTES = 1024 * 1024;

/* ── 무료 상업용 한글 폰트 30종 (전부 SIL OFL / Apache 2.0 · jsDelivr @fontsource 배포) ──
   · cat: pop(굵은 POP) · round(둥근·친근) · hand(손글씨·붓) · serif(고급 명조)
   · 기본 4종(검은고딕·도현·주아·나눔명조)은 index.html <head>에서 즉시 로드, 나머지는 클릭/탭 열기 때 지연 로드 */
export const FONTS = [
  { id: 'pretendard', name: '프리텐다드 (기본)', cat: 'pop', family: '"Pretendard Variable", Pretendard', css: '' },
  { id: 'blackhan',   name: '검은고딕 · 초강조', cat: 'pop', family: '"Black Han Sans"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/black-han-sans/index.css' },
  { id: 'dohyeon',    name: '도현 · 굵은 광고체', cat: 'pop', family: '"Do Hyeon"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/do-hyeon/index.css' },
  { id: 'gasoekone',  name: '가석원 · 초대형 임팩트', cat: 'pop', family: '"Gasoek One"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gasoek-one/index.css' },
  { id: 'gothica1',   name: '고딕 A1 · 깔끔 굵은', cat: 'pop', family: '"Gothic A1"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gothic-a1/index.css' },
  { id: 'notosanskr', name: '노토 산스 KR · 정석 고딕', cat: 'pop', family: '"Noto Sans KR"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-kr/index.css' },
  { id: 'ibmplex',    name: 'IBM 플렉스 산스 KR · 모던', cat: 'pop', family: '"IBM Plex Sans KR"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-kr/index.css' },
  { id: 'orbit',      name: '오르빗 · 미래적', cat: 'pop', family: '"Orbit"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/orbit/index.css' },
  { id: 'gowundodum', name: '고운돋움 · 부드러움', cat: 'pop', family: '"Gowun Dodum"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gowun-dodum/index.css' },
  { id: 'nanumgothic', name: '나눔고딕 · 단정', cat: 'pop', family: '"Nanum Gothic"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/nanum-gothic/index.css' },
  { id: 'jua',        name: '주아 · 귀엽고 친근', cat: 'round', family: '"Jua"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/jua/index.css' },
  { id: 'bagelfat',   name: '베이글팻원 · 통통 굵은', cat: 'round', family: '"Bagel Fat One"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/bagel-fat-one/index.css' },
  { id: 'sunflower',  name: '해바라기 · 둥근 산세리프', cat: 'round', family: '"Sunflower"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/sunflower/index.css' },
  { id: 'cutefont',   name: '귀여운 폰트', cat: 'round', family: '"Cute Font"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/cute-font/index.css' },
  { id: 'dongle',     name: '동글 · 동글동글', cat: 'round', family: '"Dongle"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/dongle/index.css' },
  { id: 'gaegu',      name: '개구 · 손글씨 메모', cat: 'round', family: '"Gaegu"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gaegu/index.css' },
  { id: 'nanumpen',   name: '나눔손글씨 펜', cat: 'hand', family: '"Nanum Pen Script"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/nanum-pen-script/index.css' },
  { id: 'nanumbrush', name: '나눔손글씨 붓', cat: 'hand', family: '"Nanum Brush Script"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/nanum-brush-script/index.css' },
  { id: 'gamjaflower', name: '감자꽃', cat: 'hand', family: '"Gamja Flower"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gamja-flower/index.css' },
  { id: 'poorstory',  name: '서툰이야기', cat: 'hand', family: '"Poor Story"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/poor-story/index.css' },
  { id: 'stylish',    name: '스타일리시', cat: 'hand', family: '"Stylish"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/stylish/index.css' },
  { id: 'himelody',   name: '하이 멜로디', cat: 'hand', family: '"Hi Melody"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/hi-melody/index.css' },
  { id: 'singleday',  name: '싱글데이', cat: 'hand', family: '"Single Day"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/single-day/index.css' },
  { id: 'yeonsung',   name: '연성', cat: 'hand', family: '"Yeon Sung"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/yeon-sung/index.css' },
  { id: 'kirang',     name: '기랑해랑', cat: 'hand', family: '"Kirang Haerang"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/kirang-haerang/index.css' },
  { id: 'eastsea',    name: '동해독도 · 힘찬 붓글씨', cat: 'hand', family: '"East Sea Dokdo"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/east-sea-dokdo/index.css' },
  { id: 'nanummyeongjo', name: '나눔명조 · 품위', cat: 'serif', family: '"Nanum Myeongjo"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo/index.css' },
  { id: 'gowunbatang', name: '고운바탕 · 명조', cat: 'serif', family: '"Gowun Batang"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/gowun-batang/index.css' },
  { id: 'songmyung',  name: '송명 · 전통 명조', cat: 'serif', family: '"Song Myung"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/song-myung/index.css' },
  { id: 'hahmlet',    name: '함렛 · 고급 명조', cat: 'serif', family: '"Hahmlet"', css: 'https://cdn.jsdelivr.net/npm/@fontsource/hahmlet/index.css' },
];
/* 폰트 미리보기 그리드 분류 (탭 순서) */
export const FONT_CATS = [
  { id: 'all', name: '전체' },
  { id: 'pop', name: '굵은 POP' },
  { id: 'hand', name: '손글씨·붓' },
  { id: 'round', name: '둥근·친근' },
  { id: 'serif', name: '고급 명조' },
];

const FALLBACK = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';
const BASE_FONT = `"Pretendard Variable", Pretendard, ${FALLBACK}`;
const nf = new Intl.NumberFormat('ko-KR');

/* 사진 영역이 없는 글자 전용 틀 */
export const TEXT_KINDS = ['tred', 'tyellow', 'tink', 'tstrike', 'tbadge'];
export function isTextKind(kind) { return TEXT_KINDS.includes(kind); }

/* 글자 역할별 크기·위치 상태 (setFont가 현재 역할 배율을 곱한다) */
let CUR = { scale: 1, font: BASE_FONT, role: '' };
let BOUNDS = { w: 1200, h: 1600 };

/* ── v3.7.6 · 캔버스 직접 편집용 히트박스 기록 ──
   drawPop 이 그리는 동안 fillText/strokeText 를 감싸 실제 글자 외곽(변환·회전 포함)을 역할별로 모으고,
   withRole 밖에서 그려지는 마트명(brand)·판매기간(period)도 역할로 잡아 준다.
   · ACTIVE_META  : 지금 패스가 기록 중인 메타 { roles:{역할:{l,t,r,b}}, photos:[{x,y,w,h}], W, H, mart }
   · ROLE_PIVOTS  : 회전이 있는 역할의 피벗(중심) — 1차 패스에서 잰 중심, 기본 null(회전 없음)
   · POP_STYLE    : 지금 그리는 POP 의 스타일(역할 밖 글자에 역할 스타일을 직접 적용할 때 쓴다) */
let ACTIVE_META = null;
let ROLE_PIVOTS = null;
let POP_STYLE = null;

/* 회전(rot)이 하나라도 켜져 있는지 — 켜져 있으면 2패스로 그린다 */
export function roleHasRot(s) {
  const st = s && s.style;
  if (!st) return false;
  return ['brand', 'badge', 'item', 'spec', 'orig', 'sale', 'note', 'period', 'pct', 'unit', 'evname', 'evwhen', 'evnote', 'label'].some((k) => st[k] && Math.abs(Number(st[k].rot) || 0) > 0.01);
}

function fontPx(font) {
  const m = /(\d+(?:\.\d+)?)px/.exec(String(font || ''));
  return m ? Number(m[1]) : 24;
}

/* withRole 밖에서 그린 글자(마트명·판매기간·행사 배너·템플릿 전용 라벨)를 역할로 판별 — v3.7.9 전수 역할 */
function detectAutoRole(text, meta) {
  if (CUR && CUR.role) return '';
  const str = text == null ? '' : String(text);
  if (!str.trim()) return '';
  const raw = str.replace(/[…\s]+$/, '');
  if (/^(?:원|%|할인|\d+%?)$/.test(raw)) return '';
  const m = meta || {};
  const eq = (a) => a != null && String(a).trim() && (raw === String(a).trim() || str === String(a).trim());
  if (m.saleText && eq(m.saleText)) return 'sale';
  if (m.origText && eq(m.origText)) return 'orig';
  if (m.item && eq(m.item)) return 'item';
  if (m.badge && (eq(m.badge) || (String(m.badge).trim().length >= 2 && raw.indexOf(String(m.badge).trim()) >= 0))) return 'badge';
  if (m.note && eq(m.note)) return 'note';
  if (m.spec && (eq(m.spec) || (String(m.spec).trim().length >= 2 && raw.indexOf(String(m.spec).trim()) >= 0))) return 'spec';
  if (m.evName && eq(m.evName)) return 'evname';
  if (m.evWhen && eq(m.evWhen)) return 'evwhen';
  if (m.evNote && eq(m.evNote)) return 'evnote';
  if (m.mart && (eq(m.mart) || (raw.length >= 2 && String(m.mart).indexOf(raw) === 0))) return 'brand';
  if (/^(?:판매기간|기간\s|OPEN\s?TIME|행사\s?기간)/i.test(str)) return 'period';
  if (m.pct && /^\d+\s*%/.test(raw)) return 'pct';
  return 'label';
}

/* 글자 한 줄의 실제 캔버스 좌표 외곽(변환·회전 반영)을 잰다 */
function textExtent(ctx, text, x, y, maxW) {
  const str = text == null ? '' : String(text);
  const m = ctx.measureText(str);
  let w = m.width;
  if (maxW != null && isFinite(maxW) && maxW > 0 && w > maxW) w = maxW;
  const fs = fontPx(ctx.font);
  const asc = (isFinite(m.actualBoundingBoxAscent) && m.actualBoundingBoxAscent > 0) ? m.actualBoundingBoxAscent : fs * 0.82;
  const desc = (isFinite(m.actualBoundingBoxDescent) && m.actualBoundingBoxDescent > 0) ? m.actualBoundingBoxDescent : fs * 0.22;
  const align = ctx.textAlign || 'left';
  let x0 = x;
  if (align === 'center') x0 = x - w / 2; else if (align === 'right' || align === 'end') x0 = x - w;
  const base = ctx.textBaseline || 'alphabetic';
  let y0, y1;
  if (base === 'middle') { y0 = y - fs * 0.5; y1 = y + fs * 0.5; }
  else if (base === 'top' || base === 'hanging') { y0 = y; y1 = y + fs * 1.05; }
  else if (base === 'bottom' || base === 'ideographic') { y0 = y - fs * 1.05; y1 = y; }
  else { y0 = y - asc; y1 = y + desc; }
  const x1 = x0 + w;
  const tr = ctx.getTransform ? ctx.getTransform() : null;
  let l, t, r, b;
  if (tr) {
    const xs = [], ys = [];
    [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([px, py]) => {
      xs.push(tr.a * px + tr.c * py + tr.e); ys.push(tr.b * px + tr.d * py + tr.f);
    });
    l = Math.min.apply(null, xs); r = Math.max.apply(null, xs);
    t = Math.min.apply(null, ys); b = Math.max.apply(null, ys);
  } else { l = x0; t = y0; r = x1; b = y1; }
  return { l, t, r, b };
}

function recordRoleText(ctx, text, x, y, maxW, role) {
  const meta = ACTIVE_META;
  if (!meta || !role) return;
  const box = textExtent(ctx, text, x, y, maxW);
  /* v3.8.1 — 글자 1줄 단위 실측 기록(레이아웃 겹침 감사 도구 tools/pop-audit.html 전용 · 렌더에는 영향 0) */
  if (!meta.texts) meta.texts = [];
  if (meta.texts.length < 400) meta.texts.push({ role, text: String(text == null ? '' : text), l: box.l, t: box.t, r: box.r, b: box.b });
  const cur = meta.roles[role];
  if (!cur) meta.roles[role] = box;
  else {
    cur.l = Math.min(cur.l, box.l); cur.t = Math.min(cur.t, box.t);
    cur.r = Math.max(cur.r, box.r); cur.b = Math.max(cur.b, box.b);
  }
}

/* 메인 캔버스 ctx 의 fillText/strokeText 를 한 번만 감싼다 */
function installTextHook(ctx) {
  if (ctx.__mpTextHook) return;
  ctx.__mpTextHook = true;
  const origFill = ctx.fillText;
  const origStroke = ctx.strokeText;
  /* v3.8.1 — 글자 장식(외곽선 st.sc/st.sw · 형광펜 배경 st.hl) 로컬 좌표 상자 */
  const localBox = (text, x, y, maxW) => {
    const str = String(text == null ? '' : text);
    const m = ctx.measureText(str);
    let w = m.width;
    if (maxW != null && isFinite(maxW) && maxW > 0 && w > maxW) w = maxW;
    const fs = fontPx(ctx.font);
    const asc = (isFinite(m.actualBoundingBoxAscent) && m.actualBoundingBoxAscent > 0) ? m.actualBoundingBoxAscent : fs * 0.82;
    const desc = (isFinite(m.actualBoundingBoxDescent) && m.actualBoundingBoxDescent > 0) ? m.actualBoundingBoxDescent : fs * 0.22;
    const al = ctx.textAlign || 'left';
    let x0 = x;
    if (al === 'center') x0 = x - w / 2; else if (al === 'right' || al === 'end') x0 = x - w;
    const base = ctx.textBaseline || 'alphabetic';
    let y0, y1;
    if (base === 'middle') { y0 = y - fs * 0.5; y1 = y + fs * 0.5; }
    else if (base === 'top' || base === 'hanging') { y0 = y; y1 = y + fs * 1.05; }
    else if (base === 'bottom' || base === 'ideographic') { y0 = y - fs * 1.05; y1 = y; }
    else { y0 = y - asc; y1 = y + desc; }
    return { x0, x1: x0 + w, y0, y1, fs };
  };
  /* 장식: 배경 하이라이트(hl) → 외곽선(sc·sw) → 글자 채움 */
  const decorate = (role, text, x, y, maxW, fillFn) => {
    const st = (POP_STYLE && POP_STYLE[role]) || null;
    const hl = st && st.hl ? String(st.hl) : '';
    const sc = st && st.sc ? String(st.sc) : '';
    const sw = st && Number(st.sw) > 0 ? Number(st.sw) : 0;
    if (!hl && !(sc && sw > 0)) return fillFn();
    const b = localBox(text, x, y, maxW);
    if (hl) {
      const padX = b.fs * 0.14, padY = b.fs * 0.09;
      ctx.save();
      ctx.fillStyle = hl;
      roundRect(ctx, b.x0 - padX, b.y0 - padY, (b.x1 - b.x0) + padX * 2, (b.y1 - b.y0) + padY * 2, Math.max(4, b.fs * 0.18));
      ctx.fill();
      ctx.restore();
    }
    if (sc && sw > 0) {
      ctx.save();
      ctx.strokeStyle = sc; ctx.lineWidth = sw; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
      try { maxW === undefined ? origStroke.call(ctx, text, x, y) : origStroke.call(ctx, text, x, y, maxW); } catch (e) { /* 무시 */ }
      ctx.restore();
    }
    return fillFn();
  };
  const draw = (orig, args) => {
    const text = args[0];
    const x = Number(args[1]) || 0, y = Number(args[2]) || 0;
    const maxW = args.length > 3 ? args[3] : undefined;
    const meta = ACTIVE_META;
    const callOrig = (xx, mw) => (mw === undefined ? orig.call(ctx, text, xx, y) : orig.call(ctx, text, xx, y, mw));
    if (!meta) return callOrig(x, maxW);
    const isFill = orig === origFill;
    const inside = (CUR && CUR.role) || '';
    if (inside) {
      if (!isFill) { recordRoleText(ctx, text, x, y, maxW, inside); return callOrig(x, maxW); }
      const savedFill = ctx.fillStyle;
      const hasC = !!(CUR && CUR.color);
      if (hasC) ctx.fillStyle = CUR.color;
      recordRoleText(ctx, text, x, y, maxW, inside);
      try { return decorate(inside, text, x, y, maxW, () => callOrig(x, maxW)); }
      finally { if (hasC) ctx.fillStyle = savedFill; }
    }
    const auto = detectAutoRole(text, meta);
    if (!auto) return callOrig(x, maxW);
    /* withRole 밖에서 그린 마트명·판매기간·행사·라벨 — 역할 스타일(dx·dy·크기·회전·필체·색·장식)을 여기서 직접 적용 */
    const st = (POP_STYLE && POP_STYLE[auto]) || null;
    const dx = st && isFinite(st.dx) ? Number(st.dx) : 0;
    const dy = st && isFinite(st.dy) ? Number(st.dy) : 0;
    const sc = st && Number(st.size) > 0 ? Math.max(0.5, Math.min(2.2, Number(st.size))) : 1;
    const rot = st && isFinite(st.rot) ? Math.max(-180, Math.min(180, Number(st.rot))) : 0;
    const fontId = (st && st.font) || (POP_STYLE && POP_STYLE.font) || '';
    const useFont = fontId && fontId !== 'pretendard' ? fontStack(fontId) : null;
    const color = st && st.color ? st.color : null;
    const hasDeco = !!(st && ((st.hl && String(st.hl)) || (st.sc && Number(st.sw) > 0)));
    if (!dx && !dy && sc === 1 && !rot && !useFont && !color && !hasDeco) {
      recordRoleText(ctx, text, x, y, maxW, auto);
      return callOrig(x, maxW);
    }
    ctx.save();
    try {
      if (rot && ROLE_PIVOTS && ROLE_PIVOTS[auto]) {
        const p = ROLE_PIVOTS[auto];
        ctx.translate(p.x, p.y); ctx.rotate((rot * Math.PI) / 180); ctx.translate(-p.x, -p.y);
      }
      if (dx || dy) ctx.translate(dx * BOUNDS.w, dy * BOUNDS.h);
      let x2 = x, maxW2 = maxW;
      if (sc !== 1) {
        const f0 = String(ctx.font || '');
        const mp = /(\d+(?:\.\d+)?)px/.exec(f0);
        if (mp) {
          const w0 = ctx.measureText(String(text)).width;
          ctx.font = f0.replace(mp[0], (parseFloat(mp[1]) * sc) + 'px');
          const w1 = ctx.measureText(String(text)).width;
          const al = ctx.textAlign || 'left';
          if (al === 'center') x2 = x - (w1 - w0) / 2; else if (al === 'right' || al === 'end') x2 = x - (w1 - w0);
          if (maxW2 !== undefined && isFinite(maxW2)) maxW2 = maxW2 * sc;
        }
      }
      if (useFont) {
        const f0 = String(ctx.font || '');
        const mp = /(\d+(?:\.\d+)?)px/.exec(f0);
        const wt = /^(\d{3})\s/.exec(f0);
        if (mp) ctx.font = `${wt ? wt[1] : '700'} ${mp[1]}px ${useFont}`;
      }
      if (color && isFill) ctx.fillStyle = color;
      if (color && !isFill) ctx.strokeStyle = color;
      recordRoleText(ctx, text, x2, y, maxW2, auto);
      if (!isFill) return callOrig(x2, maxW2);
      const xf = x2, mwf = maxW2;
      return decorate(auto, text, xf, y, mwf, () => (mwf === undefined ? orig.call(ctx, text, xf, y) : orig.call(ctx, text, xf, y, mwf)));
    } finally { ctx.restore(); }
  };
  ctx.fillText = function () { return draw(origFill, arguments); };
  ctx.strokeText = function () { return draw(origStroke, arguments); };
}

export function fontStack(id) {
  const f = FONTS.find((x) => x.id === id);
  return f && f.id !== 'pretendard' && f.family ? `${f.family}, ${FALLBACK}` : BASE_FONT;
}
export function fontById(id) { return FONTS.find((x) => x.id === id) || FONTS[0]; }

/* 역할(role) 안에서만 글자 크기·필체·이동·회전·색을 적용한다 (v3.7.6 — 회전 rot · 역할 기록 / v3.7.9 — 개별 필체·색) */
export function withRole(ctx, s, role, fn) {
  const st = s && s.style;
  const r = (st && st[role]) || null;
  const fontId = (r && r.font) || (st && st.font) || '';
  const useFont = fontId && fontId !== 'pretendard' ? fontStack(fontId) : null;
  const scale = r && Number(r.size) > 0 ? Math.max(0.5, Math.min(2.2, Number(r.size))) : 1;
  const dx = r && isFinite(r.dx) ? Number(r.dx) : 0;
  const dy = r && isFinite(r.dy) ? Number(r.dy) : 0;
  const rot = r && isFinite(r.rot) ? Math.max(-180, Math.min(180, Number(r.rot))) : 0;
  const prev = CUR;
  CUR = { scale, font: useFont || BASE_FONT, role: role || '', color: (r && r.color) || null };
  const needTf = !!(useFont || scale !== 1 || dx || dy || rot);
  try {
    if (needTf) {
      ctx.save();
      if (rot && ROLE_PIVOTS && ROLE_PIVOTS[role]) {
        const p = ROLE_PIVOTS[role];
        ctx.translate(p.x, p.y); ctx.rotate((rot * Math.PI) / 180); ctx.translate(-p.x, -p.y);
      }
      if (dx || dy) ctx.translate(dx * BOUNDS.w, dy * BOUNDS.h);
    }
    fn();
  } finally {
    CUR = prev;
    if (needTf) ctx.restore();
  }
}

export function won(n) {
  const v = Number(n);
  if (!isFinite(v) || v <= 0) return '';
  return nf.format(Math.round(v));
}

/* ── 기본 사진 틀 8종 + 글자 전용 5종 ── */
export const TEMPLATES = [
  { id: "clean", name: "클린 스튜디오", kind: "clean", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#E11D2E", ink: "#14161C", soft: "#FFF3F3", note: "화이트·레드 기본형", cats: ["weekly"], badgeDefault: "특가세일!" },
  { id: "bigprice", name: "대문짝 가격", kind: "bigprice", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#E11D2E", ink: "#14161C", soft: "#FFF3F3", note: "글자 중심 · 마트명·품목명·판매가 초대형", cats: ["weekly"], badgeDefault: "오늘만 이 가격" },
  { id: "mart3", name: "마트명 3단", kind: "mart3", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#123C5A", ink: "#14161C", soft: "#EFFAF7", note: "마트명 띠 · 품목명 · 가격 밴드", cats: ["weekly"], badgeDefault: "오늘의 특가" },
  { id: "photoprice", name: "사진 + 대문짝 가격", kind: "photoprice", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#E11D2E", ink: "#14161C", soft: "#FFF3F3", note: "사진 1/3 + 품목명·판매가 크게", cats: ["weekly"] },
  { id: "plain", name: "무지 흰 종이", kind: "plain", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#111111", ink: "#111111", soft: "#F5F5F5", note: "배경색 0% · 검정 잉크만 · 색지 인쇄용", cats: ["blank"], badgeDefault: "오늘의 특가" },
  { id: "minimal", name: "미니멀 화이트", kind: "minimal", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#14161C", ink: "#14161C", soft: "#F5F6F8", note: "얇은 선 하나 · 큰 글씨만", cats: ["weekly"] },
  { id: "vivid", name: "원색 세련", kind: "vivid", w: 1200, h: 1600, bg: "#1741D1", accent: "#1741D1", ink: "#FFFFFF", soft: "#EDF1FF", note: "선명한 원색 면 + 넉넉한 여백", cats: ["weekly"] },
  { id: "timesale", name: "강렬 타임세일", kind: "timesale", w: 1200, h: 1600, bg: "#C2151F", accent: "#FFD400", ink: "#FFFFFF", soft: "#8E0D15", note: "레드 풀배너", cats: ["flash"] },
  { id: "flash", name: "초특가 번개세일", kind: "flash", w: 1200, h: 1600, bg: "#FFD400", accent: "#141414", ink: "#141414", soft: "#FFF0A8", note: "옐로우·블랙", cats: ["flash"] },
  { id: "fresh", name: "산지직송 신선관", kind: "fresh", w: 1200, h: 1600, bg: "#F7F3E6", accent: "#0B5D3B", ink: "#17352A", soft: "#E7F0E4", note: "딥그린·내추럴", cats: ["fresh"] },
  { id: "butcher", name: "정육·한우 프리미엄", kind: "butcher", w: 1200, h: 1600, bg: "#0E0E10", accent: "#C9A54B", ink: "#FFFFFF", soft: "#26231D", note: "블랙·골드", cats: ["industry", "fresh"] },
  { id: "seafood", name: "수산·활어 싱싱", kind: "seafood", w: 1200, h: 1600, bg: "#04263F", accent: "#57D8FF", ink: "#FFFFFF", soft: "#0B4168", note: "오션 블루", cats: ["industry", "fresh"] },
  { id: "bogo", name: "1+1 반값 더블", kind: "bogo", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#FF3B30", ink: "#14161C", soft: "#FFF0EE", note: "더블 배지", cats: ["bundle"] },
  { id: "split", name: "2단 카드형", kind: "split", w: 1600, h: 1200, bg: "#FFFFFF", accent: "#E11D2E", ink: "#14161C", soft: "#FFF3F3", note: "가로형", cats: ["weekly"] },
  { id: "bakery", name: "카페·베이커리", kind: "fresh", w: 1200, h: 1600, bg: "#FBF5EA", accent: "#7A4B22", ink: "#33241A", soft: "#F1E4D0", note: "브라운·베이크", cats: ["industry"] },
  { id: "daily", name: "생활용품 알뜰", kind: "split", w: 1600, h: 1200, bg: "#FFFFFF", accent: "#1F4E79", ink: "#14161C", soft: "#EDF3F9", note: "네이비·가로형", cats: ["industry"] },
  { id: "tred", name: "텍스트 초특가 레드", kind: "tred", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#E11D2E", ink: "#14161C", soft: "#FFF3F3", note: "글자 전용 · 사진 없음", cats: ["weekly"], text: true },
  { id: "tyellow", name: "텍스트 노랑 마트", kind: "tyellow", w: 1200, h: 1600, bg: "#FFD400", accent: "#141414", ink: "#141414", soft: "#FFF0A8", note: "글자 전용 · 전통 마트 POP", cats: ["weekly"], text: true },
  { id: "tink", name: "텍스트 잉크절약 흑백", kind: "tink", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#111111", ink: "#111111", soft: "#F2F2F2", note: "글자 전용 · 흑백 레이저", cats: ["weekly"], text: true },
  { id: "tstrike", name: "텍스트 가격대비 강조", kind: "tstrike", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#E11D2E", ink: "#14161C", soft: "#FFF3F3", note: "글자 전용 · 정상가 취소선", cats: ["weekly"], text: true },
  { id: "tbadge", name: "텍스트 행사·1+1 배지", kind: "tbadge", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#FF3B30", ink: "#14161C", soft: "#FFF0EE", note: "글자 전용 · 행사 배지", cats: ["bundle"], text: true },
  { id: "closing", name: "마감할인 특가", kind: "closing", w: 1200, h: 1600, bg: "#0B1B2B", accent: "#FF7A00", ink: "#FFFFFF", soft: "#12293D", note: "오늘 마감할인 · 영업 종료 전까지 · 오렌지·네이비", cats: ["flash"], badgeDefault: "오늘 마감할인" },
  { id: "bundle", name: "2+1 묶음 특가", kind: "bundle", w: 1200, h: 1600, bg: "#F4FBF7", accent: "#0E7C4A", ink: "#12312A", soft: "#DDF3E7", note: "2+1 대형 숫자 · 묶음 강조 · 민트·딥그린", cats: ["bundle"], badgeDefault: "묶음 특가" },
  { id: "origin", name: "원산지·신선 강조", kind: "origin", w: 1200, h: 1600, bg: "#FBF7EE", accent: "#14532D", ink: "#1B2E23", soft: "#E8F1E4", note: "원산지·당도·신선도 3박스 · 크림·포레스트", cats: ["fresh"], badgeDefault: "산지직송" },
  { id: "weekend", name: "주말 전단 메인", kind: "weekend", w: 1200, h: 1600, bg: "#FFFDF8", accent: "#D7261E", ink: "#17181C", soft: "#FDECE9", note: "주말 특가전 마스트헤드 · 전단 대문형", cats: ["weekly"], badgeDefault: "주말 특가" },
  { id: "blankwhite", name: "무지 화이트", kind: "blankwhite", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#1A1A1A", ink: "#14161C", soft: "#F4F4F4", note: "순백 클린 · 자유 배치 · 배경색 선택", cats: ["blank"], text: true },
  { id: "blankcream", name: "무지 크림", kind: "blankcream", w: 1200, h: 1600, bg: "#F8F1E3", accent: "#6B4E2E", ink: "#2B2218", soft: "#EFE4D0", note: "미색 · 고급 식품 · 자유 배치", cats: ["blank"], text: true },
  { id: "blankyellow", name: "무지 연노랑", kind: "blankyellow", w: 1200, h: 1600, bg: "#FFF6C4", accent: "#141414", ink: "#141414", soft: "#FFEFA0", note: "특가 메모지 · 눈에 띄는 노랑", cats: ["blank"], text: true },
  { id: "blankboard", name: "무지 블랙보드", kind: "blankboard", w: 1200, h: 1600, bg: "#1E2A25", accent: "#FFE066", ink: "#FFFFFF", soft: "#2A3833", note: "칠판 · 카페·베이커리·델리", cats: ["blank"], text: true },
  { id: "blankgrid", name: "무지 모눈", kind: "blankgrid", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#2B6CB0", ink: "#14161C", soft: "#EAF1FA", note: "모눈 격자 · 정렬 쉬운 자유 틀", cats: ["blank"], text: true },
  { id: "hm_yellow", name: "노란 주간특가", kind: "hm_yellow", w: 1200, h: 1600, bg: "#FFD400", accent: "#E11D2E", ink: "#141414", soft: "#FFE873", note: "고채도 옐로우 · 블랙/레드 초대형 숫자 · 상단 띠", cats: ["weekly"], badgeDefault: "주간특가" },
  { id: "hm_redcard", name: "레드카드 마감", kind: "hm_redcard", w: 1200, h: 1600, bg: "#FFFDF8", accent: "#C8102E", ink: "#1B1B1F", soft: "#FDE8E8", note: "딥레드 리본 · 카드 없이 즉시 · 원가 취소선", cats: ["weekly"], badgeDefault: "즉시할인" },
  { id: "hm_warehouse_navy", name: "창고형 벌크 네이비", kind: "hm_warehouse", w: 1200, h: 1600, bg: "#0F2742", accent: "#FFD400", ink: "#FFFFFF", soft: "#1A3A5C", note: "직선 그리드 · 좌측 거대 가격 · 100g/1개당 단가", cats: ["warehouse"], badgeDefault: "창고형 벌크" },
  { id: "hm_warehouse_red", name: "창고형 벌크 화이트", kind: "hm_whred", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#D0021B", ink: "#111111", soft: "#F3F4F6", note: "화이트·레드 표형 · 박스 단위 · 단위가격", cats: ["warehouse"], badgeDefault: "박스 특가" },
  { id: "hm_fresh_origin", name: "신선 원산지 크림", kind: "hm_fresh_origin", w: 1200, h: 1600, bg: "#FBF8EF", accent: "#145A32", ink: "#1F2A24", soft: "#E9F2E7", note: "규격·원산지·등급 크게 · 100g당 가격", cats: ["fresh"], badgeDefault: "산지직송" },
  { id: "hm_flash", name: "타임세일 플래시", kind: "hm_flash", w: 1200, h: 1600, bg: "#111111", accent: "#FFD400", ink: "#FFFFFF", soft: "#2A2A2A", note: "대각 스트라이프 · 번개 · 시각/수량 칩", cats: ["flash"], badgeDefault: "타임세일" },
  { id: "hm_bogo_split", name: "1+1 좌우분할", kind: "hm_bogo", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#E52521", ink: "#16181D", soft: "#FFECEA", note: "1+1 원형 스티커 · 개당 체감가 · 좌우 분할", cats: ["bundle"], badgeDefault: "1+1" },
  { id: "hm_compare", name: "가격 비교표", kind: "hm_compare", w: 1200, h: 1600, bg: "#FFFFFF", accent: "#1D4ED8", ink: "#14161C", soft: "#EEF2FF", note: "정상가 vs 우리 마트 · 절약액 막대 비교", cats: ["compare"], badgeDefault: "가격 비교" },
  { id: "hm_md", name: "MD 추천 카드", kind: "hm_md", w: 1200, h: 1600, bg: "#F7F5EF", accent: "#B45309", ink: "#1E1B16", soft: "#EFE7D6", note: "MD 추천 · 산지직송 · 오늘입고 카드", cats: ["compare", "fresh"], badgeDefault: "MD 추천" },
  { id: "hm_esl_land", name: "미니 쇼카드 가로", kind: "hm_esl", w: 1200, h: 800, bg: "#FFFFFF", accent: "#0B5D3B", ink: "#14161C", soft: "#E7F0E4", note: "매대 쇼카드 가로 · ESL풍 16:10", cats: ["industry", "warehouse"], badgeDefault: "오늘의 특가" },
  { id: "hm_esl_port", name: "미니 쇼카드 세로", kind: "hm_esl", w: 800, h: 1200, bg: "#FFFFFF", accent: "#C8102E", ink: "#14161C", soft: "#FDECEC", note: "매대 쇼카드 세로 · ESL풍 2:3", cats: ["industry"], badgeDefault: "오늘의 특가" },
  { id: "hm_endcap", name: "엔드캡 대형 가격표", kind: "hm_endcap", w: 1200, h: 1600, bg: "#E11D2E", accent: "#FFD400", ink: "#FFFFFF", soft: "#B31322", note: "매대 끝 대형 · 초대형 노란 가격", cats: ["warehouse", "weekly"], badgeDefault: "엔드캡 특가" },
  { id: "pick_today", name: "오늘의 추천 Pick", kind: "pick_today", w: 1200, h: 1600, bg: "#FFF7E8", accent: "#D97706", ink: "#1C1917", soft: "#FDEBC8", note: "점장 추천 카드 · 따뜻한 옐로·브라운", cats: ["compare"], badgeDefault: "오늘의 추천" },
  { id: "meat_grade", name: "정육 등급·부위", kind: "meat_grade", w: 1200, h: 1600, bg: "#FBF6F2", accent: "#9F1239", ink: "#1C1917", soft: "#F1E4DD", note: "1등급 방패 · 부위 강조 · 100g당", cats: ["industry"], badgeDefault: "오늘 손질" },
  { id: "fish_auction", name: "수산 당일경매", kind: "fish_auction", w: 1200, h: 1600, bg: "#ECFAF8", accent: "#0E7490", ink: "#0B2B33", soft: "#D3F0F3", note: "당일 경매 · 회·구이 · 100g당", cats: ["industry"], badgeDefault: "당일 경매" },
  { id: "fruit_brix", name: "청과 당도 브릭스", kind: "fruit_brix", w: 1200, h: 1600, bg: "#F4FBE8", accent: "#2E7D32", ink: "#17321A", soft: "#E0F1D2", note: "산지 · 당도 게이지 · 청과 특화", cats: ["industry", "fresh"], badgeDefault: "당도 선별" },
  { id: "bakery_deli", name: "베이커리 갓 구운", kind: "bakery_deli", w: 1200, h: 1600, bg: "#FBF3E4", accent: "#8B4513", ink: "#2E1F12", soft: "#F0E0C8", note: "갓 구운 · 굽는 시간 표기 · 델리", cats: ["industry"], badgeDefault: "갓 구운" },
  { id: "drink_box", name: "가공·음료 박스 묶음", kind: "drink_box", w: 1200, h: 1600, bg: "#EFF6FF", accent: "#1D4ED8", ink: "#172554", soft: "#DBEAFE", note: "박스·묶음 · 개당 체감가", cats: ["industry", "bundle"], badgeDefault: "박스 특가" },
  { id: "refill_large", name: "생활용품 대용량 리필", kind: "refill_large", w: 1200, h: 1600, bg: "#F0FDF4", accent: "#047857", ink: "#064E3B", soft: "#D1FAE5", note: "대용량 리필 · 단위가격 강조", cats: ["industry"], badgeDefault: "대용량 리필" },
  { id: "dusk_sticker", name: "마감 떨이 노란딱지", kind: "dusk_sticker", w: 1200, h: 1600, bg: "#1B2430", accent: "#FFD400", ink: "#FFFFFF", soft: "#2A3645", note: "해질녘 · 노란 딱지 · 떨이", cats: ["flash"], badgeDefault: "해질녘 떨이" },
  { id: "gift_premium", name: "명절 선물세트", kind: "gift_premium", w: 1200, h: 1600, bg: "#0B1B3A", accent: "#D4AF37", ink: "#FFFFFF", soft: "#13295A", note: "프리미엄 네이비·골드 · 선물세트", cats: ["industry"], badgeDefault: "선물세트" },
  { id: "open_clearance", name: "오픈·재고정리", kind: "open_clearance", w: 1200, h: 1600, bg: "#FFF8E1", accent: "#D92D20", ink: "#1A1A1A", soft: "#FFE9C7", note: "재고정리·오픈 · 줄무늬 · 한정", cats: ["weekly", "flash"], badgeDefault: "재고정리" },
  /* ── v3.5 프레임 틀 37종 (테두리 10 · 4계절 4 · 1~12월 기념일 23) — data/pop-templates.json 과 동일 ── */
  {"id": "bd_botanical", "name": "보태니컬 리프 프레임", "kind": "frame", "frame": "botanical", "w": 1200, "h": 1600, "bg": "#FDFCF7", "accent": "#2F5D45", "ink": "#1F2A22", "soft": "#EEF4EA", "band": "#DFEAD8", "band2": "#7C9A7F", "accent2": "#6E8F6B", "note": "세이지 그린 잎사귀 코너 + 가는 라인 · 테두리 프레임", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_market", "name": "프레시 마켓 코너 과채", "kind": "frame", "frame": "market", "w": 1200, "h": 1600, "bg": "#FFFDF8", "accent": "#1C6B43", "ink": "#1E2A22", "soft": "#EDF5E7", "band": "#EAF3DF", "band2": "#2F7D52", "accent2": "#2F7D52", "note": "신선 과채 라인 일러스트 모서리 포인트 · 청과·채소 코너", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_gold", "name": "프리미엄 골드 더블라인", "kind": "frame", "frame": "gold", "w": 1200, "h": 1600, "bg": "#FBF8F1", "accent": "#8A6A2F", "ink": "#1C1B19", "soft": "#F1EADB", "band": "#1E2126", "band2": "#C9A961", "accent2": "#C9A961", "note": "차콜 + 샴페인 골드 이중 라인 · 프리미엄", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_kraft", "name": "우드&크라프트 베이커리", "kind": "frame", "frame": "kraft", "w": 1200, "h": 1600, "bg": "#FFFBF1", "accent": "#7A4B22", "ink": "#33241A", "soft": "#F3E6D2", "band": "#D9BE95", "band2": "#8B6A42", "accent2": "#B98B52", "note": "크라프트 종이 질감 + 밀 이삭 라인 · 베이커리", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_ocean", "name": "오션 웨이브 수산 프레임", "kind": "frame", "frame": "ocean", "w": 1200, "h": 1600, "bg": "#FBFEFF", "accent": "#0B6D92", "ink": "#0B2B36", "soft": "#E4F4FA", "band": "#0E3A5E", "band2": "#6FC3D9", "accent2": "#66C4D8", "note": "네이비 + 아쿠아 물결 코너 라인 · 수산·신선 코너", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_butcher", "name": "정육 버처 스트라이프", "kind": "frame", "frame": "butcher", "w": 1200, "h": 1600, "bg": "#FFFBF4", "accent": "#8E1B25", "ink": "#2A1518", "soft": "#F7E9E4", "band": "#7B1E24", "band2": "#F7E9D7", "accent2": "#B08A5A", "note": "버건디·크림 미세 핀스트라이프 + 마블 코너 엠블럼 · 정육", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_daisy", "name": "데이지 미니멀 도트", "kind": "frame", "frame": "daisy", "w": 1200, "h": 1600, "bg": "#FFFDF6", "accent": "#B77A12", "ink": "#3A2E1A", "soft": "#FFF5DA", "band": "#FFF2CE", "band2": "#E9C25A", "accent2": "#E9C25A", "note": "파스텔 크림·옐로우 데이지 코너 화관 · 간식·유제품·디저트", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_arch", "name": "아치 윈도우 에디토리얼", "kind": "frame", "frame": "arch", "w": 1200, "h": 1600, "bg": "#FDFBF7", "accent": "#7A5C3E", "ink": "#2B2620", "soft": "#F1EBE1", "band": "#EDE6DA", "band2": "#8C8272", "accent2": "#B39C7C", "note": "백화점 매거진풍 얇은 아치 프레임 + 세리프 장식", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_scandi", "name": "스칸디 기하학 테라코타", "kind": "frame", "frame": "scandi", "w": 1200, "h": 1600, "bg": "#FFFBF4", "accent": "#B4532A", "ink": "#33261E", "soft": "#F7E8D8", "band": "#FFF6EA", "band2": "#C96F4A", "accent2": "#8A9A5B", "note": "북유럽풍 테라코타·올리브 기하학 블록 보더", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "bd_ink", "name": "깔끔 잉크 브러시 액자", "kind": "frame", "frame": "ink", "w": 1200, "h": 1600, "bg": "#FCFAF4", "accent": "#8C2F24", "ink": "#1E1F22", "soft": "#F1EFE8", "band": "#F4F1E8", "band2": "#22252A", "accent2": "#22252A", "note": "절제된 먹색 붓 액자 + 낙관 포인트 · 특산·선물세트", "cats": ["border"], "badgeDefault": "오늘의 특가"},
  {"id": "se_spring", "name": "봄 · 벚꽃 브리즈", "kind": "frame", "frame": "spring", "w": 1200, "h": 1600, "bg": "#FFFDFD", "accent": "#D6557E", "ink": "#3A2A30", "soft": "#FCE4EC", "band": "#FDE6EE", "band2": "#E7A6B8", "accent2": "#E7A6B8", "note": "연분홍 벚꽃 가지 코너 + 맑은 화이트 본문 · 봄", "cats": ["season"], "badgeDefault": "봄맞이 특가"},
  {"id": "se_summer", "name": "여름 · 시트러스 쿨", "kind": "frame", "frame": "summer", "w": 1200, "h": 1600, "bg": "#FFFFFC", "accent": "#0E8C8A", "ink": "#123B3A", "soft": "#E1F7F4", "band": "#CFF0EC", "band2": "#2E9E9A", "accent2": "#F2C230", "note": "레몬·라임·민트 잎 + 청량 아쿠아 테두리 · 여름", "cats": ["season"], "badgeDefault": "여름 상큼 특가"},
  {"id": "se_autumn", "name": "가을 · 어텀 메이플", "kind": "frame", "frame": "autumn", "w": 1200, "h": 1600, "bg": "#FFFCF5", "accent": "#A84A12", "ink": "#33261A", "soft": "#F8EAD4", "band": "#F7E6C8", "band2": "#B5651D", "accent2": "#D98E2B", "note": "따뜻한 단풍잎·도토리·코퍼 골드 코너 프레임 · 가을", "cats": ["season"], "badgeDefault": "가을 햇과일"},
  {"id": "se_winter", "name": "겨울 · 윈터 스노우", "kind": "frame", "frame": "winter", "w": 1200, "h": 1600, "bg": "#FCFDFF", "accent": "#2F6FA8", "ink": "#1E2C3A", "soft": "#E6F1FA", "band": "#E6F1FA", "band2": "#9BBBDD", "accent2": "#8FB3D9", "note": "은빛 눈꽃 결정·전나무 잎 미니멀 보더 · 겨울", "cats": ["season"], "badgeDefault": "겨울 특가"},
  {"id": "hl_newyear", "name": "신정 · 해돋이 골드 썬라이즈", "kind": "frame", "frame": "hl_newyear", "w": 1200, "h": 1600, "bg": "#FFFDF6", "accent": "#1D3F8A", "ink": "#1C2340", "soft": "#F3EEDC", "band": "#12204F", "band2": "#D4A13A", "accent2": "#D4A13A", "note": "1월 1일 신정 · 골드 해돋이와 광선", "cats": ["holiday"], "badgeDefault": "새해 복 많이 받으세요", "month": 1, "monthLabel": "1월"},
  {"id": "hl_seollal", "name": "설날 · 한지 단청 매화", "kind": "frame", "frame": "hl_seollal", "w": 1200, "h": 1600, "bg": "#FFFCF2", "accent": "#8E1B26", "ink": "#2B1A1A", "soft": "#F7EAD9", "band": "#7A1622", "band2": "#D9B45C", "accent2": "#D9B45C", "note": "설날 명절 · 한지·단청 라인 + 매화·복주머니", "cats": ["holiday"], "badgeDefault": "설 명절 대전", "month": 1, "monthLabel": "1월"},
  {"id": "hl_valentine", "name": "발렌타인데이 · 로즈버건디 리본", "kind": "frame", "frame": "hl_valentine", "w": 1200, "h": 1600, "bg": "#FFFAF9", "accent": "#B02A52", "ink": "#3A1B26", "soft": "#FBE4EC", "band": "#8B1E3E", "band2": "#E2B267", "accent2": "#E85D8A", "note": "2월 14일 발렌타인데이 · 로즈 버건디·리본 보더", "cats": ["holiday"], "badgeDefault": "달콤한 선물", "month": 2, "monthLabel": "2월"},
  {"id": "hl_daeboreum", "name": "정월대보름 · 보름달 한지", "kind": "frame", "frame": "hl_daeboreum", "w": 1200, "h": 1600, "bg": "#FFFBF0", "accent": "#A67C1E", "ink": "#1D2233", "soft": "#F5EDD5", "band": "#18213F", "band2": "#E5C15E", "accent2": "#E5C15E", "note": "정월대보름 · 보름달·오곡 한지 네이비·골드", "cats": ["holiday"], "badgeDefault": "정월대보름", "month": 2, "monthLabel": "2월"},
  {"id": "hl_samil", "name": "삼일절 · 태극 청홍 라인", "kind": "frame", "frame": "hl_samil", "w": 1200, "h": 1600, "bg": "#FCFBF7", "accent": "#2A4A8C", "ink": "#20242B", "soft": "#EEF0F5", "band": "#F0F0EB", "band2": "#2A4A8C", "accent2": "#C74756", "note": "3월 1일 삼일절 · 차분한 화이트&청홍 기하학 라인", "cats": ["holiday"], "badgeDefault": "삼일절 기념", "month": 3, "monthLabel": "3월"},
  {"id": "hl_whiteday", "name": "화이트데이 · 스카이 진주 리본", "kind": "frame", "frame": "hl_whiteday", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#3F8FD0", "ink": "#22313F", "soft": "#E6F3FC", "band": "#D6EBFA", "band2": "#8EC5E8", "accent2": "#BBD9EE", "note": "3월 14일 화이트데이 · 파스텔 스카이·화이트 리본·진주 도트", "cats": ["holiday"], "badgeDefault": "달콤한 화이트데이", "month": 3, "monthLabel": "3월"},
  {"id": "hl_arbor", "name": "식목일 · 봄맞이 새싹", "kind": "frame", "frame": "hl_arbor", "w": 1200, "h": 1600, "bg": "#FCFFF8", "accent": "#2F7D32", "ink": "#1F3020", "soft": "#EAF5E2", "band": "#E3F2D6", "band2": "#4E9A4E", "accent2": "#8BC34A", "note": "4월 식목일·봄맞이 · 프레시 그린 새싹 라인 프레임", "cats": ["holiday"], "badgeDefault": "봄맞이 새단장", "month": 4, "monthLabel": "4월"},
  {"id": "hl_children", "name": "어린이날 · 스카이 페넌트", "kind": "frame", "frame": "hl_children", "w": 1200, "h": 1600, "bg": "#FFFEF6", "accent": "#1E6FB8", "ink": "#27303B", "soft": "#FFF6D9", "band": "#FFE27A", "band2": "#4AA3E0", "accent2": "#FFC93C", "note": "5월 5일 어린이날 · 옐로우·스카이 페넌트·별 보더", "cats": ["holiday"], "badgeDefault": "어린이날 축하", "month": 5, "monthLabel": "5월"},
  {"id": "hl_parents", "name": "어버이날 · 카네이션 코랄", "kind": "frame", "frame": "hl_parents", "w": 1200, "h": 1600, "bg": "#FFF9F5", "accent": "#C93A45", "ink": "#3A2622", "soft": "#FBE8E3", "band": "#FBEADF", "band2": "#D97070", "accent2": "#E08A8A", "note": "5월 8일 어버이날 · 카네이션 코랄레드·크림 보태니컬", "cats": ["holiday"], "badgeDefault": "감사합니다", "month": 5, "monthLabel": "5월"},
  {"id": "hl_teacher", "name": "스승의날 · 딥그린 골드 리본", "kind": "frame", "frame": "hl_teacher", "w": 1200, "h": 1600, "bg": "#FDFBF4", "accent": "#1E5A43", "ink": "#1F2A24", "soft": "#F0EADB", "band": "#1F4D3A", "band2": "#C9A961", "accent2": "#C9A961", "note": "5월 15일 스승의날 · 딥그린·골드 감사 리본", "cats": ["holiday"], "badgeDefault": "스승의 은혜", "month": 5, "monthLabel": "5월"},
  {"id": "hl_memorial", "name": "현충일 · 슬레이트 무궁화 라인", "kind": "frame", "frame": "hl_memorial", "w": 1200, "h": 1600, "bg": "#FAFAF8", "accent": "#3E4750", "ink": "#262A2F", "soft": "#ECEEF0", "band": "#4A4F57", "band2": "#8A929C", "accent2": "#7C8591", "note": "6월 6일 현충일 · 절제된 슬레이트 그레이·무궁화 라인 (추모·단정)", "cats": ["holiday"], "badgeDefault": "현충일 추념", "month": 6, "monthLabel": "6월"},
  {"id": "hl_dano", "name": "단오 · 수창포 에메랄드 한지", "kind": "frame", "frame": "hl_dano", "w": 1200, "h": 1600, "bg": "#FBFFF8", "accent": "#1E6E54", "ink": "#1D2E28", "soft": "#E5F2EA", "band": "#1F6B52", "band2": "#C9B37A", "accent2": "#C9B37A", "note": "6월 단오·초여름 · 수창포·부채·에메랄드 한지 라인", "cats": ["holiday"], "badgeDefault": "단오 맞이", "month": 6, "monthLabel": "6월"},
  {"id": "hl_bok", "name": "초복·중복 · 보양 한옥 격자", "kind": "frame", "frame": "hl_bok", "w": 1200, "h": 1600, "bg": "#FFFBF0", "accent": "#9C3D1E", "ink": "#2E2115", "soft": "#F7EBD6", "band": "#F0E2C8", "band2": "#8B5E34", "accent2": "#8B5E34", "note": "7월 초복·중복 · 한옥 격자 + 부채·대나무 라인 · 삼계탕·보양식 코너", "cats": ["holiday"], "badgeDefault": "복날 보양식", "month": 7, "monthLabel": "7월"},
  {"id": "hl_liberation", "name": "광복절 · 태극 무궁화 미니멀", "kind": "frame", "frame": "hl_liberation", "w": 1200, "h": 1600, "bg": "#FDFDFB", "accent": "#1E4288", "ink": "#1E2530", "soft": "#EBF0F8", "band": "#EEF1F7", "band2": "#1E4288", "accent2": "#C63B4B", "note": "8월 15일 광복절 · 태극·무궁화 모던 미니멀 프레임", "cats": ["holiday"], "badgeDefault": "광복절 기념", "month": 8, "monthLabel": "8월"},
  {"id": "hl_vacance", "name": "말복·바캉스 · 썸머 야자", "kind": "frame", "frame": "hl_vacance", "w": 1200, "h": 1600, "bg": "#FCFFFF", "accent": "#0B7FA3", "ink": "#12343C", "soft": "#E0F5F8", "band": "#0F8FA6", "band2": "#6FD3C7", "accent2": "#F4C84B", "note": "8월 말복·바캉스 · 시원한 서머 야자·웨이브 코너", "cats": ["holiday"], "badgeDefault": "휴가철 특가", "month": 8, "monthLabel": "8월"},
  {"id": "hl_chuseok", "name": "추석 · 한가위 보름달 색동", "kind": "frame", "frame": "hl_chuseok", "w": 1200, "h": 1600, "bg": "#FFFCF3", "accent": "#A5761C", "ink": "#1C2030", "soft": "#F5ECD5", "band": "#16234E", "band2": "#E3C168", "accent2": "#E3C168", "note": "9월 추석 · 보름달·색동 포인트·감/국화 코너 · 고급 선물세트", "cats": ["holiday"], "badgeDefault": "풍성한 한가위", "month": 9, "monthLabel": "9월"},
  {"id": "hl_gaecheon", "name": "개천절 · 백두 산맥 라인", "kind": "frame", "frame": "hl_gaecheon", "w": 1200, "h": 1600, "bg": "#FCFCF9", "accent": "#27477A", "ink": "#1F2530", "soft": "#EDF0F4", "band": "#EEF0EC", "band2": "#27477A", "accent2": "#B08A3C", "note": "10월 3일 개천절 · 백두 산맥 라인 + 골드 해", "cats": ["holiday"], "badgeDefault": "개천절 기념", "month": 10, "monthLabel": "10월"},
  {"id": "hl_hangul", "name": "한글날 · 자모 타이포 패턴", "kind": "frame", "frame": "hl_hangul", "w": 1200, "h": 1600, "bg": "#FFFEFA", "accent": "#1F3A6E", "ink": "#1C1E24", "soft": "#F7F2E4", "band": "#F4EFE2", "band2": "#1F3A6E", "accent2": "#C0392B", "note": "10월 9일 한글날 · 자음·모음 타이포 패턴 얇은 모던 보더", "cats": ["holiday"], "badgeDefault": "한글날 기념", "month": 10, "monthLabel": "10월"},
  {"id": "hl_halloween", "name": "할로윈 · 매트 블랙 호박", "kind": "frame", "frame": "hl_halloween", "w": 1200, "h": 1600, "bg": "#FFFBF2", "accent": "#B5520F", "ink": "#231F20", "soft": "#FBEFD9", "band": "#1A161B", "band2": "#F08A24", "accent2": "#F08A24", "note": "10월 31일 할로윈 · 매트 블랙·호박 오렌지 미니멀 실루엣", "cats": ["holiday"], "badgeDefault": "할로윈 데이", "month": 10, "monthLabel": "10월"},
  {"id": "hl_pepero", "name": "빼빼로데이 · 초코 스틱 리본", "kind": "frame", "frame": "hl_pepero", "w": 1200, "h": 1600, "bg": "#FFFBF5", "accent": "#7A3B22", "ink": "#2E1D15", "soft": "#F7EBDD", "band": "#4A2A1C", "band2": "#E8C98E", "accent2": "#E8C98E", "note": "11월 11일 빼빼로데이 · 초코 브라운·크림·골드 스틱 리본", "cats": ["holiday"], "badgeDefault": "달콤한 선물", "month": 11, "monthLabel": "11월"},
  {"id": "hl_kimjang", "name": "김장철 · 배추 무 보태니컬", "kind": "frame", "frame": "hl_kimjang", "w": 1200, "h": 1600, "bg": "#FCFFF7", "accent": "#C0392B", "ink": "#26301F", "soft": "#F0F7E8", "band": "#C94A3C", "band2": "#7BA05B", "accent2": "#7BA05B", "note": "11월 김장철 · 코랄레드·배추/무 보태니컬 라인 프레임", "cats": ["holiday"], "badgeDefault": "김장 특가", "month": 11, "monthLabel": "11월"},
  {"id": "hl_xmas", "name": "크리스마스 · 홀리 딥그린", "kind": "frame", "frame": "hl_xmas", "w": 1200, "h": 1600, "bg": "#FFFCF5", "accent": "#A81E2C", "ink": "#1B2A22", "soft": "#F6EEDC", "band": "#123A2A", "band2": "#D4AF37", "accent2": "#D4AF37", "note": "12월 25일 크리스마스 · 딥그린·골드 홀리·전나무 미니멀 보더", "cats": ["holiday"], "badgeDefault": "메리 크리스마스", "month": 12, "monthLabel": "12월"},
  {"id": "hl_yearend", "name": "연말 감사·송년 · 골드 스타버스트", "kind": "frame", "frame": "hl_yearend", "w": 1200, "h": 1600, "bg": "#FFFCF4", "accent": "#9C7A2A", "ink": "#1C2032", "soft": "#F5EDD9", "band": "#171E3D", "band2": "#E2C277", "accent2": "#E2C277", "note": "12월 연말 감사·송년 · 샴페인 골드·네이비 스타버스트", "cats": ["holiday"], "badgeDefault": "한 해 감사합니다", "month": 12, "monthLabel": "12월"},
  /* ── v3.6 무지·외각 무지틀 14종 (사진 칸 없는 전용 세트 · cats: plain · noPhoto) — data/pop-templates.json 과 동일 ── */
  {"id": "pl_hairline", "name": "헤어라인 코너 무지틀", "kind": "frame", "frame": "pl_hairline", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#2B2F36", "ink": "#1B1D22", "soft": "#F4F5F7", "band": "#FFFFFF", "band2": "#B9BEC7", "accent2": "#8B919C", "note": "완전 백지 + 얇은 헤어라인 코너 · 잉크 절약 · 손글씨 최적", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_logoline", "name": "마트 로고 라인 무지틀", "kind": "frame", "frame": "pl_logoline", "w": 1200, "h": 1600, "bg": "#FEFDF9", "accent": "#365314", "ink": "#1F2A1A", "soft": "#F2F5EA", "band": "#FEFDF9", "band2": "#9AAA7C", "accent2": "#6B8E4E", "note": "완전 백지 + 미니멀 로고 라인 · 가게 이름만 살짝 · 손글씨 최적", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_botanical", "name": "보태니컬 리프·올리브 무지틀", "kind": "frame", "frame": "botanical", "w": 1200, "h": 1600, "bg": "#FDFCF7", "accent": "#2F5D45", "ink": "#1F2A22", "soft": "#EEF4EA", "band": "#DFEAD8", "band2": "#7C9A7F", "accent2": "#6E8F6B", "note": "보태니컬 리프·올리브 외각 무지틀 · 가운데 사진 칸 없음", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_market", "name": "신선 청과·채소 마켓 무지틀", "kind": "frame", "frame": "market", "w": 1200, "h": 1600, "bg": "#FFFDF8", "accent": "#1C6B43", "ink": "#1E2A22", "soft": "#EDF5E7", "band": "#EAF3DF", "band2": "#2F7D52", "accent2": "#2F7D52", "note": "신선 청과·채소 마켓 외각 무지틀 · 청과·채소 코너", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_butcher", "name": "정육 버처 무지틀", "kind": "frame", "frame": "butcher", "w": 1200, "h": 1600, "bg": "#FFFBF4", "accent": "#8E1B25", "ink": "#2A1518", "soft": "#F7E9E4", "band": "#7B1E24", "band2": "#F7E9D7", "accent2": "#B08A5A", "note": "정육 버처 외각 무지틀 · 정육·한우 코너", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_ocean", "name": "수산 오션 웨이브 무지틀", "kind": "frame", "frame": "ocean", "w": 1200, "h": 1600, "bg": "#FBFEFF", "accent": "#0B6D92", "ink": "#0B2B36", "soft": "#E4F4FA", "band": "#0E3A5E", "band2": "#6FC3D9", "accent2": "#66C4D8", "note": "수산 오션 웨이브 외각 무지틀 · 수산·활어 코너", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_kraft", "name": "베이커리 우드&크라프트 무지틀", "kind": "frame", "frame": "kraft", "w": 1200, "h": 1600, "bg": "#FFFBF1", "accent": "#7A4B22", "ink": "#33241A", "soft": "#F3E6D2", "band": "#D9BE95", "band2": "#8B6A42", "accent2": "#B98B52", "note": "베이커리 우드&크라프트 외각 무지틀 · 베이커리·델리", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_gold", "name": "프리미엄 골드 더블라인 무지틀", "kind": "frame", "frame": "gold", "w": 1200, "h": 1600, "bg": "#FBF8F1", "accent": "#8A6A2F", "ink": "#1C1B19", "soft": "#F1EADB", "band": "#1E2126", "band2": "#C9A961", "accent2": "#C9A961", "note": "프리미엄 골드 더블라인 외각 무지틀 · 선물·프리미엄", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_scandi", "name": "스칸디 기하학 테라코타 무지틀", "kind": "frame", "frame": "scandi", "w": 1200, "h": 1600, "bg": "#FFFBF4", "accent": "#B4532A", "ink": "#33261E", "soft": "#F7E8D8", "band": "#FFF6EA", "band2": "#C96F4A", "accent2": "#8A9A5B", "note": "스칸디 기하학·테라코타 외각 무지틀 · 모던 감성", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_arch", "name": "모던 아치·코너 포인트 무지틀", "kind": "frame", "frame": "pl_arch", "w": 1200, "h": 1600, "bg": "#FFFDF9", "accent": "#7A5C3E", "ink": "#2B2620", "soft": "#F1EBE1", "band": "#F7F1E7", "band2": "#8C8272", "accent2": "#B39C7C", "note": "모던 아치·코너 포인트 외각 무지틀 · 가운데 완전 무지", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "pl_spring", "name": "봄 · 벚꽃 무지틀", "kind": "frame", "frame": "spring", "w": 1200, "h": 1600, "bg": "#FFFDFD", "accent": "#D6557E", "ink": "#3A2A30", "soft": "#FCE4EC", "band": "#FDE6EE", "band2": "#E7A6B8", "accent2": "#E7A6B8", "note": "봄 벚꽃 외각 무지틀 · 가운데 무지·글자 전용", "cats": ["plain"], "badgeDefault": "봄맞이 특가", "noPhoto": true},
  {"id": "pl_summer", "name": "여름 · 시트러스 무지틀", "kind": "frame", "frame": "summer", "w": 1200, "h": 1600, "bg": "#FFFFFC", "accent": "#0E8C8A", "ink": "#123B3A", "soft": "#E1F7F4", "band": "#CFF0EC", "band2": "#2E9E9A", "accent2": "#F2C230", "note": "여름 시트러스 외각 무지틀 · 가운데 무지·글자 전용", "cats": ["plain"], "badgeDefault": "여름 상큼 특가", "noPhoto": true},
  {"id": "pl_autumn", "name": "가을 · 단풍 무지틀", "kind": "frame", "frame": "autumn", "w": 1200, "h": 1600, "bg": "#FFFCF5", "accent": "#A84A12", "ink": "#33261A", "soft": "#F8EAD4", "band": "#F7E6C8", "band2": "#B5651D", "accent2": "#D98E2B", "note": "가을 단풍 외각 무지틀 · 가운데 무지·글자 전용", "cats": ["plain"], "badgeDefault": "가을 햇과일", "noPhoto": true},
  {"id": "pl_winter", "name": "겨울 · 눈꽃 무지틀", "kind": "frame", "frame": "winter", "w": 1200, "h": 1600, "bg": "#FCFDFF", "accent": "#2F6FA8", "ink": "#1E2C3A", "soft": "#E6F1FA", "band": "#E6F1FA", "band2": "#9BBBDD", "accent2": "#8FB3D9", "note": "겨울 눈꽃 외각 무지틀 · 가운데 무지·글자 전용", "cats": ["plain"], "badgeDefault": "겨울 특가", "noPhoto": true},
  /* ── v3.7.9 정중앙 센터 무지틀 12종 (cats: plain · noPhoto · kind: center) — data/pop-templates.json 과 동일 ── */
  {"id": "ct_hyper", "name": "센터 초특가 초대형", "kind": "center", "center": "hyper", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#C8102E", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 품목명 → 초대형 가격 → 원가 취소선", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_minframe", "name": "센터 미니멀 프레임", "kind": "center", "center": "minframe", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 얇은 검정 테두리 1선 + 모든 텍스트 중앙", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_topband", "name": "센터 상단띠 볼드", "kind": "center", "center": "topband", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 상단 가는 검정 배지 1줄 + 중앙 품목·가격", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_twoline", "name": "센터 2줄 균형형", "kind": "center", "center": "twoline", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 품목·중량 2줄 크게 + 하단 대형 가격 중앙", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_origvs", "name": "센터 원가·할인가 대비", "kind": "center", "center": "origvs", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#C8102E", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 위 정상가 취소선 / 아래 압도적 할인가", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_card", "name": "센터 세로 정중앙 명함형", "kind": "center", "center": "card", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 위아래 넉넉한 여백 · 매장 소형 쇼카드용", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_double", "name": "센터 이중선 클래식", "kind": "center", "center": "double", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 얇은 이중 테두리 + 정통 마트 가격표", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_boxprice", "name": "센터 박스 가격 강조", "kind": "center", "center": "boxprice", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 품목 위 중앙 + 얇은 둥근 박스 안 대형 가격", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_pctcircle", "name": "센터 할인율 원배지", "kind": "center", "center": "pctcircle", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 품목·가격 + 가격 옆 얇은 할인율 원배지", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_bogo", "name": "센터 1+1 묶음 전용", "kind": "center", "center": "bogo", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#C8102E", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 1+1 굵은 라벨 + 품목 + 합계·개당가", "cats": ["plain"], "badgeDefault": "1+1", "noPhoto": true},
  {"id": "ct_unit", "name": "센터 단가 강조형", "kind": "center", "center": "unit", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#C8102E", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 품목 + 대형 판매가 + 100g당 / 개당 선명", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},
  {"id": "ct_wide", "name": "센터 여백 와이드형", "kind": "center", "center": "wide", "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#111111", "soft": "#F5F5F5", "note": "정중앙 · 초절전 흑백 잉크 · 시인성 최우선 대형", "cats": ["plain"], "badgeDefault": "오늘의 특가", "noPhoto": true},

  /* ── v3.8.1 상단 타이틀 클린틀 12 · 상단 무지틀 8 · 매장안내 7 · A4 절반(A5) 6 = 33종 (cats: header/plainheader/notice/a5 · noPhoto) ── */
  {"id": "th_popular", "name": "상단 타이틀 · 인기 특가상품", "kind": "titleHeader", "hd": "pop", "headerH": 420, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#E11D2E", "ink": "#14161C", "soft": "#FFF3F3", "hdr": "#E11D2E", "hdr2": "#FFD400", "hdrInk": "#FFFFFF", "titleDefault": "인기 특가상품", "note": "노랑·빨강 헤더 + 순백 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "인기 특가상품", "noPhoto": true, "preset": {"badge": "인기 특가상품"}},
  {"id": "th_flyer", "name": "상단 타이틀 · 전단 특가", "kind": "titleHeader", "hd": "ribbon", "headerH": 420, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#E11D2E", "ink": "#14161C", "soft": "#FFF3F3", "hdr": "#E11D2E", "hdr2": "#FFFFFF", "hdrInk": "#FFFFFF", "titleDefault": "전단 특가", "note": "레드·화이트 리본 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "전단 특가", "noPhoto": true, "preset": {"badge": "전단 특가"}},
  {"id": "th_fruit", "name": "상단 타이틀 · 과일 특가", "kind": "titleHeader", "hd": "fruit", "headerH": 410, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#1B7A3A", "ink": "#14241A", "soft": "#EEF7EA", "hdr": "#1B7A3A", "hdr2": "#FFD400", "hdrInk": "#FFD400", "titleDefault": "과일 특가", "note": "그린·옐로우 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "과일 특가", "noPhoto": true, "preset": {"badge": "과일 특가"}},
  {"id": "th_meat", "name": "상단 타이틀 · 정육 특가", "kind": "titleHeader", "hd": "meat", "headerH": 420, "w": 1200, "h": 1600, "bg": "#FFFBF4", "accent": "#9F1239", "ink": "#1C1917", "soft": "#F7E9E4", "hdr": "#7B1E24", "hdr2": "#C9A961", "hdrInk": "#FFFFFF", "titleDefault": "정육 특가", "note": "버건디·딥레드 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "정육 특가", "noPhoto": true, "preset": {"badge": "정육 특가"}},
  {"id": "th_seafood", "name": "상단 타이틀 · 수산·건어물", "kind": "titleHeader", "hd": "sea", "headerH": 420, "w": 1200, "h": 1600, "bg": "#FBFEFF", "accent": "#0B6D92", "ink": "#0B2B36", "soft": "#E4F4FA", "hdr": "#0E3A5E", "hdr2": "#66C4D8", "hdrInk": "#FFFFFF", "titleDefault": "수산·건어물", "note": "딥블루·시안 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "수산·건어물", "noPhoto": true, "preset": {"badge": "수산·건어물"}},
  {"id": "th_egg", "name": "상단 타이틀 · 계란·신선 코너", "kind": "titleHeader", "hd": "egg", "headerH": 380, "w": 1200, "h": 1600, "bg": "#FFFDF3", "accent": "#B45309", "ink": "#14161C", "soft": "#FFF3C4", "hdr": "#FFC400", "hdr2": "#FFC400", "hdrInk": "#141414", "titleDefault": "계란·신선 코너", "note": "옐로우 테두리 + 심플 상단 헤더", "cats": ["header", "plain"], "badgeDefault": "계란·신선 코너", "noPhoto": true, "preset": {"badge": "계란·신선 코너"}},
  {"id": "th_grain", "name": "상단 타이틀 · 양곡 코너", "kind": "titleHeader", "hd": "grain", "headerH": 410, "w": 1200, "h": 1600, "bg": "#FDFCF5", "accent": "#4B5D2A", "ink": "#1F2A1A", "soft": "#EEF0DC", "hdr": "#556B2F", "hdr2": "#D9C36A", "hdrInk": "#FFFFFF", "titleDefault": "양곡 코너", "note": "올리브그린 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "양곡 코너", "noPhoto": true, "preset": {"badge": "양곡 코너"}},
  {"id": "th_goods", "name": "상단 타이틀 · 공산품 세로대", "kind": "titleHeader", "hd": "goods", "headerH": 420, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#E65100", "ink": "#14161C", "soft": "#FFF3E0", "hdr": "#F57C00", "hdr2": "#FFD400", "hdrInk": "#FFFFFF", "titleDefault": "공산품 세로대", "note": "오렌지·옐로우 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "공산품 세로대", "noPhoto": true, "preset": {"badge": "공산품 세로대"}},
  {"id": "th_chilled", "name": "상단 타이틀 · 냉장·냉동 특가", "kind": "titleHeader", "hd": "chill", "headerH": 410, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#0E6A93", "ink": "#0B2B36", "soft": "#E8F7FF", "hdr": "#0B3B5A", "hdr2": "#FFFFFF", "hdrInk": "#0B3B5A", "titleDefault": "냉장·냉동 특가", "note": "아이스블루 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "냉장·냉동 특가", "noPhoto": true, "preset": {"badge": "냉장·냉동 특가"}},
  {"id": "th_today", "name": "상단 타이틀 · 오늘만 초특가", "kind": "titleHeader", "hd": "today", "headerH": 430, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#E11D2E", "ink": "#14161C", "soft": "#FFF3F3", "hdr": "#111111", "hdr2": "#FFD400", "hdrInk": "#FFD400", "titleDefault": "오늘만 초특가", "note": "블랙·옐로우 고대비 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "오늘만 초특가", "noPhoto": true, "preset": {"badge": "오늘만 초특가"}},
  {"id": "th_bogo", "name": "상단 타이틀 · 1+1·묶음할인", "kind": "titleHeader", "hd": "bogo", "headerH": 420, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#6A1B9A", "ink": "#14161C", "soft": "#F6EBFF", "hdr": "#6A1B9A", "hdr2": "#FF4F9A", "hdrInk": "#FFFFFF", "titleDefault": "1+1 · 묶음할인", "note": "퍼플·핑크 포인트 헤더 + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "1+1 · 묶음할인", "noPhoto": true, "preset": {"badge": "1+1 · 묶음할인"}},
  {"id": "th_support", "name": "상단 타이틀 · 농축산물 할인지원", "kind": "titleHeader", "hd": "support", "headerH": 400, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#1B7A3A", "ink": "#14241A", "soft": "#EDF7E8", "hdr": "#1B7A3A", "hdr2": "#A3D92B", "hdrInk": "#FFFFFF", "titleDefault": "농축산물 할인지원", "note": "그린·라임 텍스트 배너형(공식 로고 복제 0) + 클린 행사칸", "cats": ["header", "plain"], "badgeDefault": "농축산물 할인지원", "noPhoto": true, "preset": {"badge": "농축산물 할인지원"}},
  {"id": "ph_yellow", "name": "상단 무지틀 · 옐로우", "kind": "plainHeader", "hd": "box", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#141414", "ink": "#141414", "soft": "#FFF6C4", "hdr": "#FFD400", "hdrInk": "#141414", "titleDefault": "오늘의 특가", "note": "옐로우 헤더 띠 + 얇은 테두리 + 순백 바탕", "cats": ["plainheader", "plain"], "badgeDefault": "오늘의 특가", "noPhoto": true, "preset": {"badge": "오늘의 특가"}},
  {"id": "ph_red", "name": "상단 무지틀 · 레드", "kind": "plainHeader", "hd": "box", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#D91E18", "ink": "#14161C", "soft": "#FDECEC", "hdr": "#D91E18", "hdrInk": "#FFFFFF", "titleDefault": "특가 세일", "note": "레드 헤더 띠 + 얇은 테두리 + 순백 바탕", "cats": ["plainheader", "plain"], "badgeDefault": "특가 세일", "noPhoto": true, "preset": {"badge": "특가 세일"}},
  {"id": "ph_blue", "name": "상단 무지틀 · 로열블루", "kind": "plainHeader", "hd": "box", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#1D4ED8", "ink": "#14161C", "soft": "#EEF2FF", "hdr": "#1D4ED8", "hdrInk": "#FFFFFF", "titleDefault": "쇼핑안내", "note": "로열블루 헤더 띠 + 얇은 테두리 + 순백 바탕", "cats": ["plainheader", "plain"], "badgeDefault": "쇼핑안내", "noPhoto": true, "preset": {"badge": "쇼핑안내"}},
  {"id": "ph_green", "name": "상단 무지틀 · 포레스트그린", "kind": "plainHeader", "hd": "box", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFDF7", "accent": "#1B5E20", "ink": "#1F2A22", "soft": "#EAF3E6", "hdr": "#1B5E20", "hdrInk": "#FFFFFF", "titleDefault": "영업시간 안내", "note": "포레스트그린 헤더 띠 + 연미 바탕", "cats": ["plainheader", "plain"], "badgeDefault": "영업시간 안내", "noPhoto": true, "preset": {"badge": "영업시간 안내"}},
  {"id": "ph_orange", "name": "상단 무지틀 · 오렌지", "kind": "plainHeader", "hd": "box", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#E65100", "ink": "#14161C", "soft": "#FFF3E0", "hdr": "#F57C00", "hdrInk": "#FFFFFF", "titleDefault": "신상품 입고", "note": "오렌지 헤더 띠 + 얇은 테두리 + 순백 바탕", "cats": ["plainheader", "plain"], "badgeDefault": "신상품 입고", "noPhoto": true, "preset": {"badge": "신상품 입고"}},
  {"id": "ph_charcoal", "name": "상단 무지틀 · 차콜블랙", "kind": "plainHeader", "hd": "box", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#22262C", "ink": "#14161C", "soft": "#F2F3F5", "hdr": "#22262C", "hdrInk": "#FFD400", "titleDefault": "품절 안내", "note": "차콜블랙 헤더 띠 + 얇은 테두리 + 순백 바탕", "cats": ["plainheader", "plain"], "badgeDefault": "품절 안내", "noPhoto": true, "preset": {"badge": "품절 안내"}},
  {"id": "ph_lime", "name": "상단 무지틀 · 라임그린", "kind": "plainHeader", "hd": "box", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#558B2F", "ink": "#14161C", "soft": "#F1F8E9", "hdr": "#7CB342", "hdrInk": "#141414", "titleDefault": "계산대 안내", "note": "라임그린 헤더 띠 + 얇은 테두리 + 순백 바탕", "cats": ["plainheader", "plain"], "badgeDefault": "계산대 안내", "noPhoto": true, "preset": {"badge": "계산대 안내"}},
  {"id": "ph_line", "name": "상단 무지틀 · 미니멀 화이트라인", "kind": "plainHeader", "hd": "line", "headerH": 260, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#111111", "ink": "#14161C", "soft": "#F5F5F5", "hdr": "#FFFFFF", "hdrInk": "#14161C", "titleDefault": "매장 안내", "note": "잉크 절약형 — 얇은 먹선 두 줄 + 흑백 타이틀", "cats": ["plainheader", "plain"], "badgeDefault": "매장 안내", "noPhoto": true, "preset": {"badge": "매장 안내"}},
  {"id": "nt_shopping", "name": "매장안내 · 쇼핑안내", "kind": "notice", "variant": "shopping", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#B45309", "ink": "#14161C", "soft": "#FFF7D6", "hdr": "#FFD400", "hdrInk": "#141414", "titleDefault": "쇼핑안내", "note": "상단 노랑 헤더 + 1인 1판씩 한정 판매 문구", "cats": ["notice"], "badgeDefault": "쇼핑안내", "noPhoto": true, "preset": {"badge": "쇼핑안내", "item": "1인 1판씩 한정 판매", "spec": "", "note": "조기 품절될 수 있으니 양해 부탁드립니다"}},
  {"id": "nt_point", "name": "매장안내 · 포인트 적립", "kind": "notice", "variant": "point", "headerH": 280, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#1D4ED8", "ink": "#14161C", "soft": "#EEF2FF", "hdr": "#1D4ED8", "hdrInk": "#FFFFFF", "titleDefault": "포인트 적립", "note": "굵은 강조 박스형 포인트 적립 안내", "cats": ["notice"], "badgeDefault": "포인트 적립", "noPhoto": true, "preset": {"badge": "포인트 적립", "item": "결제 시 회원번호를 알려주세요", "spec": "1,000원당 10점 적립", "note": "적립 포인트는 다음 방문 시 사용할 수 있습니다"}},
  {"id": "nt_signup", "name": "매장안내 · 회원가입 안내", "kind": "notice", "variant": "signup", "headerH": 280, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#00838F", "ink": "#14161C", "soft": "#E0F4F6", "hdr": "#00838F", "hdrInk": "#FFFFFF", "titleDefault": "회원가입 안내", "note": "깔끔한 2단형 — 위 큰 문구 + 아래 자세한 안내", "cats": ["notice"], "badgeDefault": "회원가입 안내", "noPhoto": true, "preset": {"badge": "회원가입 안내", "item": "간편하게 가입하고 혜택 받아 가세요", "spec": "이름 · 휴대폰 번호만 입력", "note": "가입 즉시 포인트 적립 · 3초 완료"}},
  {"id": "nt_coupon_red", "name": "매장안내 · 지역화폐·쿠폰 (레드)", "kind": "notice", "variant": "coupon", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#D91E18", "ink": "#14161C", "soft": "#FDECEC", "hdr": "#D91E18", "hdrInk": "#FFFFFF", "titleDefault": "지역화폐 · 쿠폰 사용 가능", "note": "고대비 레드 — 굵은 테두리 + 큰 안내 문구", "cats": ["notice"], "badgeDefault": "지역화폐 · 쿠폰 사용 가능", "noPhoto": true, "preset": {"badge": "지역화폐 · 쿠폰 사용 가능", "item": "사용 가능 매장입니다", "spec": "", "note": "일부 상품 · 행사 품목은 제외됩니다"}},
  {"id": "nt_coupon_blue", "name": "매장안내 · 지역화폐·쿠폰 (블루)", "kind": "notice", "variant": "coupon", "headerH": 300, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#1565C0", "ink": "#14161C", "soft": "#E8F1FC", "hdr": "#1565C0", "hdrInk": "#FFFFFF", "titleDefault": "지역화폐 · 쿠폰 사용 가능", "note": "고대비 블루 — 굵은 테두리 + 큰 안내 문구", "cats": ["notice"], "badgeDefault": "지역화폐 · 쿠폰 사용 가능", "noPhoto": true, "preset": {"badge": "지역화폐 · 쿠폰 사용 가능", "item": "사용 가능 매장입니다", "spec": "", "note": "일부 상품 · 행사 품목은 제외됩니다"}},
  {"id": "nt_hours", "name": "매장안내 · 영업시간·휴무 안내", "kind": "notice", "variant": "hours", "headerH": 290, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#22262C", "ink": "#14161C", "soft": "#F2F3F5", "hdr": "#22262C", "hdrInk": "#FFD400", "titleDefault": "영업시간 안내", "note": "표준 공지형 — 영업시간 / 휴무일 줄 구조", "cats": ["notice"], "badgeDefault": "영업시간 안내", "noPhoto": true, "preset": {"badge": "영업시간 안내", "item": "매일 08:00 ~ 24:00", "spec": "설 · 추석 당일 휴무", "note": "매주 일요일 정상 영업"}},
  {"id": "nt_reserve", "name": "매장안내 · 주문·예약제 실시", "kind": "notice", "variant": "reserve", "headerH": 0, "w": 1200, "h": 1600, "bg": "#FFFFFF", "accent": "#1B7A3A", "ink": "#14161C", "soft": "#EAF3E6", "hdr": "#1B7A3A", "hdrInk": "#FFFFFF", "titleDefault": "주문 · 예약제 실시", "note": "깔끔한 외곽선형 주문·예약 안내", "cats": ["notice"], "badgeDefault": "주문 · 예약제 실시", "noPhoto": true, "preset": {"badge": "주문 · 예약제 실시", "item": "원하는 상품 미리 주문하세요", "spec": "", "note": "전화 또는 매장 직원에게 문의해 주세요"}},
  {"id": "a5_sale_land", "name": "A4 절반 · 상단 특가 (가로)", "kind": "a5", "variant": "sale", "w": 1419, "h": 1000, "bg": "#FFFFFF", "accent": "#E11D2E", "ink": "#14161C", "soft": "#FFF3F3", "hdr": "#E11D2E", "hdr2": "#FFD400", "hdrInk": "#FFFFFF", "titleDefault": "오늘의 특가", "note": "A5 가로 210×148mm · 상단 타이틀 특가", "cats": ["a5"], "badgeDefault": "오늘의 특가", "noPhoto": true, "preset": {"badge": "오늘의 특가"}},
  {"id": "a5_sale_port", "name": "A4 절반 · 상단 특가 (세로)", "kind": "a5", "variant": "sale", "w": 1000, "h": 1419, "bg": "#FFFFFF", "accent": "#E11D2E", "ink": "#14161C", "soft": "#FFF3F3", "hdr": "#E11D2E", "hdr2": "#FFD400", "hdrInk": "#FFFFFF", "titleDefault": "특가", "note": "A5 세로 148×210mm · 상단 타이틀 특가", "cats": ["a5"], "badgeDefault": "특가", "noPhoto": true, "preset": {"badge": "특가"}},
  {"id": "a5_plain_land", "name": "A4 절반 · 무지틀 (가로)", "kind": "a5", "variant": "plain", "w": 1419, "h": 1000, "bg": "#FFFFFF", "accent": "#1F4E79", "ink": "#14161C", "soft": "#EDF3F9", "hdr": "#1F4E79", "hdrInk": "#FFFFFF", "titleDefault": "무지틀", "note": "A5 가로 무지틀 — 상단 띠 + 빈 공간", "cats": ["a5"], "badgeDefault": "무지틀", "noPhoto": true, "preset": {"badge": "무지틀"}},
  {"id": "a5_plain_port", "name": "A4 절반 · 무지틀 (세로)", "kind": "a5", "variant": "plain", "w": 1000, "h": 1419, "bg": "#FFFFFF", "accent": "#1F4E79", "ink": "#14161C", "soft": "#EDF3F9", "hdr": "#1F4E79", "hdrInk": "#FFFFFF", "titleDefault": "무지틀", "note": "A5 세로 무지틀 — 상단 띠 + 빈 공간", "cats": ["a5", "plain"], "badgeDefault": "무지틀", "noPhoto": true, "preset": {"badge": "무지틀"}},
  {"id": "a5_meat_port", "name": "A4 절반 · 정육·신선 코너 (세로)", "kind": "a5", "variant": "meat", "w": 1000, "h": 1419, "bg": "#FFFBF4", "accent": "#9F1239", "ink": "#1C1917", "soft": "#F7E9E4", "hdr": "#7B1E24", "hdr2": "#C9A961", "hdrInk": "#FFFFFF", "titleDefault": "정육 · 신선 코너", "note": "A5 세로 정육·신선 코너", "cats": ["a5"], "badgeDefault": "정육 · 신선 코너", "noPhoto": true, "preset": {"badge": "정육 · 신선 코너"}},
  {"id": "a5_notice_land", "name": "A4 절반 · 쇼핑안내 (가로)", "kind": "a5", "variant": "notice", "w": 1419, "h": 1000, "bg": "#FFFFFF", "accent": "#B45309", "ink": "#14161C", "soft": "#FFF7D6", "hdr": "#FFD400", "hdrInk": "#141414", "titleDefault": "쇼핑안내", "note": "A5 가로 쇼핑안내", "cats": ["a5", "notice"], "badgeDefault": "쇼핑안내", "noPhoto": true, "preset": {"badge": "쇼핑안내", "item": "1인 1판씩 한정 판매", "note": "조기 품절될 수 있으니 양해 부탁드립니다"}},
];

export const LAYOUT_KINDS = [
  { kind: "frame", name: "프레임 틀 (테두리 · 4계절 · 기념일 · 무지·외각)" },
  { kind: "blankwhite", name: "무지 화이트 (자유 배치 · 배경색 선택)" },
  { kind: "blankcream", name: "무지 크림 (자유 배치 · 배경색 선택)" },
  { kind: "blankyellow", name: "무지 연노랑 (자유 배치 · 배경색 선택)" },
  { kind: "blankboard", name: "무지 블랙보드 (칠판 · 자유 배치)" },
  { kind: "blankgrid", name: "무지 모눈 (격자 · 자유 배치)" },
  { kind: "hm_yellow", name: "노란 주간특가 (옐로우 · 블랙/레드 초대형 숫자)" },
  { kind: "hm_redcard", name: "레드카드 마감 (딥레드 리본 · 즉시할인)" },
  { kind: "hm_warehouse", name: "창고형 벌크 네이비 (단위가격 강조)" },
  { kind: "hm_whred", name: "창고형 벌크 화이트·레드 (표형)" },
  { kind: "hm_fresh_origin", name: "신선 원산지 크림 (규격·원산지·등급)" },
  { kind: "hm_flash", name: "타임세일 플래시 (대각 스트라이프)" },
  { kind: "hm_bogo", name: "1+1 좌우분할 (개당 체감가)" },
  { kind: "hm_compare", name: "가격 비교표 (절약액 비교)" },
  { kind: "hm_md", name: "MD 추천 카드" },
  { kind: "hm_esl", name: "미니 쇼카드 (가로/세로 자동)" },
  { kind: "hm_endcap", name: "엔드캡 대형 가격표" },
  { kind: "pick_today", name: "오늘의 추천 Pick" },
  { kind: "meat_grade", name: "정육 등급·부위" },
  { kind: "fish_auction", name: "수산 당일경매" },
  { kind: "fruit_brix", name: "청과 당도 브릭스" },
  { kind: "bakery_deli", name: "베이커리 갓 구운" },
  { kind: "drink_box", name: "가공·음료 박스 묶음" },
  { kind: "refill_large", name: "생활용품 대용량 리필" },
  { kind: "dusk_sticker", name: "마감 떨이 노란딱지" },
  { kind: "gift_premium", name: "명절 선물세트" },
  { kind: "open_clearance", name: "오픈·재고정리" },
  { kind: "center", name: "정중앙 센터 무지틀 (12종 · 중앙 정렬)" },
  { kind: "tred", name: "텍스트 초특가 레드 (사진 없음)" },
  { kind: "tyellow", name: "텍스트 노랑 마트 (사진 없음)" },
  { kind: "tink", name: "텍스트 잉크절약 흑백 (사진 없음)" },
  { kind: "tstrike", name: "텍스트 가격대비 강조 (사진 없음)" },
  { kind: "tbadge", name: "텍스트 행사·1+1 배지 (사진 없음)" },
  { kind: "clean", name: "클린 (흰 바탕·리본)" },
  { kind: "timesale", name: "타임세일 (풀배너)" },
  { kind: "flash", name: "번개세일 (옐로우·블랙)" },
  { kind: "fresh", name: "신선관 (그린·내추럴)" },
  { kind: "butcher", name: "정육 프리미엄 (블랙·골드)" },
  { kind: "seafood", name: "수산 (오션 블루)" },
  { kind: "bogo", name: "1+1 더블배지" },
  { kind: "split", name: "2단 카드형 (가로)" },
  { kind: "bigprice", name: "대문짝 가격 (사진 없음 · 판매가 초대형)" },
  { kind: "mart3", name: "마트명 3단 (사진 없음)" },
  { kind: "photoprice", name: "사진 + 대문짝 가격" },
  { kind: "plain", name: "무지 흰 종이 (배경색 0%)" },
  { kind: "minimal", name: "미니멀 화이트" },
  { kind: "vivid", name: "원색 세련" },
  { kind: "closing", name: "마감할인 특가 (오렌지·네이비)" },
  { kind: "bundle", name: "2+1 묶음 특가 (민트·딥그린)" },
  { kind: "origin", name: "원산지·신선 강조 (크림·포레스트)" },
  { kind: "weekend", name: "주말 전단 메인 (레드 마스트헤드)" },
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
function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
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
  /* v3.7.9 — 사진 프레임(photoBox) 직접 이동·확대·축소·선굵기·둥글기 */
  let rad = r, bw = borderW;
  if (CURRENT_S) {
    const ao = applyShape(CURRENT_S, 'photoBox', { x, y, w, h, lineW: borderW || 1, radius: r });
    x = ao.x; y = ao.y; w = ao.w; h = ao.h;
    rad = ao.radius;
    bw = borderW > 0 ? Math.max(1, ao.lineW) : 0;
    if (!ACTIVE_META) { /* noop */ }
    if (ACTIVE_META && !CURRENT_S.photoOff) regShape('photoBox', 'photo', { x, y, w, h, lineW: bw, radius: rad }, { photo: true });
  }
  /* v3.7.6 — 사진 영역을 기록해 두면 캔버스에서 사진을 눌러 바로 교체 팝오버를 띄운다 */
  if (ACTIVE_META) {
    const dp = devRect(ctx, x, y, w, h);
    ACTIVE_META.photos.push({ x: dp.x, y: dp.y, w: dp.w, h: dp.h });
  }
  if (shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.20)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = borderColor || '#fff';
    roundRect(ctx, x, y, w, h, rad);
    ctx.fill();
    ctx.restore();
  }
  if (img) {
    drawCover(ctx, img, x, y, w, h, rad);
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(0,0,0,.06)');
    g.addColorStop(1, 'rgba(0,0,0,.12)');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, rad);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    setFont(ctx, 34, 700);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('사진 준비 중…', x + w / 2, y + h / 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  if (bw > 0) {
    ctx.save();
    roundRect(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(2, rad - bw / 2));
    ctx.strokeStyle = borderColor || '#fff';
    ctx.lineWidth = bw;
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
  /* 100%(무료)처럼 글자가 길어지면 원 밖으로 넘치지 않게 한 단계 줄인다 */
  setFont(ctx, r * (pct >= 100 ? 0.50 : 0.60), 800, -1);
  ctx.fillText(`${pct}%`, cx, cy - r * 0.12);
  setFont(ctx, r * 0.26, 800, 2);
  ctx.fillText('할인', cx, cy + r * 0.40);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
function showPct(s) {
  return s.showPct !== false && pctOff(s.orig, s.sale) > 0;
}
/*
 * 정상가 → 할인가 자동 할인율(정수 %) — POP 배지·엑셀 대량 목록·미리보기 표가 모두 이 함수 하나를 쓴다.
 *   · 정상가 > 0 && 0 <= 할인가 < 정상가 일 때만 계산, 그 외(할인가 없음/정상가 이상)는 0 = 배지 숨김
 *   · 0.5% 미만의 소액 할인도 0% 대신 최소 1%, 99.6% 같은 값은 100%로 오인되지 않게 최대 99%
 *   · 할인가 0원(무료)만 예외적으로 100%
 */
export function pctOff(orig, sale) {
  const blank = (v) => v === null || v === undefined || String(v).trim() === '';
  if (blank(orig) || blank(sale)) return 0;
  const o = Number(orig), s = Number(sale);
  if (!isFinite(o) || !isFinite(s) || !(o > 0) || !(s >= 0) || o <= s) return 0;
  if (s === 0) return 100;             /* 할인가 0원(무료)만 100% */
  const p = Math.round(((o - s) / o) * 100);
  return Math.min(99, Math.max(1, p));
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

const brand = (s) => (s.mart || '우리마트');
const itemText = (s) => (s.item || '오늘의 특가').trim();
const saleText = (s) => {
  const raw = s && s.sale;
  const hasSale = raw !== undefined && raw !== null && raw !== '' && isFinite(Number(raw));
  const n = hasSale ? Number(raw) : (Number(s && s.orig) || 0);
  if (n > 0) return won(n);
  if (hasSale && n === 0) return '0';   /* 무료(0원) — 100% 할인 */
  return '—';
};

/* ────────────────────────────────────────────────────────────
 * 대형마트 가격표 문법 — 단위가격·원산지·규격·등급 자동 해석
 *   · 100g당 / 100ml당 / 1개(입·구·롤)당 단위가격을 규격(spec)과 판매가로 계산
 *   · 규격 문자열에서 원산지·등급·용량을 나눠 신선/정육/수산 틀에 크게 배치
 *   · 값이 없으면 아무것도 그리지 않아 빈 자리가 깨지지 않는다
 * ──────────────────────────────────────────────────────────── */
function parseAmount(text) {
  const t = String(text || '').replace(/,/g, ' ');
  if (!t) return null;
  /* 묶음: "300g × 3", "205매 x 12롤", "500ml * 24입", "500ml×4개 묶음"
   * v3.8.0 — 용량·단위 글자가 숫자와 × 사이에 있어도 읽는다: "500ml*4개입" = 500ml × 4 = 2,000ml */
  const multM = t.match(/(\d+(?:\.\d+)?)\s*(?:[a-zA-Z가-힣]+)?\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(개입|개|입|구|매|롤|포|봉|팩|박스|캔|병|단|손|마리)?/);
  const mult = multM ? Math.max(1, Number(multM[2]) || 1) : 1;
  let grams = 0, ml = 0, count = 0, unitWord = '';
  const kg = t.match(/(\d+(?:\.\d+)?)\s*kg/i);
  const g = !kg ? t.match(/(\d+(?:\.\d+)?)\s*g(?![a-zA-Z])/i) : null;
  const l = t.match(/(\d+(?:\.\d+)?)\s*l(?![a-zA-Z])/i);
  const mlm = !l ? t.match(/(\d+(?:\.\d+)?)\s*ml/i) : null;
  const ea = t.match(/(\d+(?:\.\d+)?)\s*(개입|개|입|구|매|롤|포|봉|팩|박스|캔|병|단|손|마리)/);
  if (kg) grams = Number(kg[1]) * 1000 * mult;
  else if (g) grams = Number(g[1]) * mult;
  if (l) ml = Number(l[1]) * 1000 * mult;
  else if (mlm) ml = Number(mlm[1]) * mult;
  if (ea) {
    count = Number(ea[1]);
    const eaText = String(ea[0]).replace(/\s+/g, '');
    const multText = multM ? String(multM[0]).replace(/\s+/g, '') : '';
    if (mult > 1 && !(multText && multText.endsWith(eaText))) count = count * mult;
    unitWord = (ea[2] === '개입' ? '개' : ea[2]) || '개';
  }
  if (!grams && !ml && !count) return null;
  return { grams, ml, count, unitWord: unitWord || '개', mult };
}

/* 단위가격 계산 결과가 1원 미만(0원 반올림)이거나 NaN 이면 숫자가 빈칸으로 찍히던 버그(v3.3 수정) —
 * 조각을 생략하지 않고 '1원 미만'으로 정직하게 표시한다. ('100g당 원' 빈 숫자 절대 금지) */
function unitPrice(v, label, unitWord) {
  const n = Number(v);
  if (!isFinite(n) || Math.round(n) < 1) {
    return { label, value: 0, text: `${label} 1원 미만`, unit: unitWord, under: true };
  }
  const r = Math.round(n);
  return { label, value: r, text: `${label} ${won(r)}원`, unit: unitWord };
}
function unitInfo(s) {
  const raw = s && s.sale;
  const hasSale = raw !== undefined && raw !== null && raw !== '' && isFinite(Number(raw));
  const sale = hasSale ? Number(raw) : (Number(s && s.orig) || 0);
  if (!(sale > 0)) return null;
  const a = parseAmount((s && s.spec) || '');
  if (!a) return null;
  if (a.grams >= 100) return unitPrice((sale / a.grams) * 100, '100g당', 'g');
  if (a.ml >= 100) return unitPrice((sale / a.ml) * 100, '100ml당', 'ml');
  if (a.count >= 2) return unitPrice(sale / a.count, `1${a.unitWord}당`, a.unitWord);
  return null;
}

const ORIGIN_RE = /(국내산|국산|제주|완도|통영|여수|목포|포항|구룡포|노량진|울산|부산|경북|경남|전남|전북|경기|강원|충남|충북|전라|경상|강진|나주|성주|의성|영주|봉화|정선|평창|횡성|제천|서산|태안|신안|진도|해남|고흥|벌교|순천|하동|진주|사천|남해|고성|거제|수입산|미국|호주|뉴질랜드|노르웨이|칠레|중국|캐나다|일본|태국|베트남|필리핀|인도네시아|스페인|이탈리아|프랑스|독일|멕시코|페루|아르헨티나|브라질|노르웨이산)/;
const GRADE_RE = /(1\+\+|1\+|1등급|2등급|3등급|특등급|프리미엄|유기농|무농약|친환경)/;
function specParts(s) {
  const raw = String((s && s.spec) || '').trim();
  const out = { raw, size: '', origin: '', grade: '' };
  if (!raw) return out;
  const parts = raw.split(/\s*[·|,/ㆍ]\s*|\s{2,}/).map((x) => x.trim()).filter(Boolean);
  parts.forEach((p) => {
    if (!out.origin && ORIGIN_RE.test(p)) { out.origin = p; return; }
    if (!out.grade && GRADE_RE.test(p)) { out.grade = p; return; }
    if (!out.size) out.size = p;
  });
  return out;
}

/* 규격 줄에 단위가격을 자연스럽게 덧붙임 — 기존 틀 공통 리파인 */
function specLine(s) {
  const sp = String((s && s.spec) || '').trim();
  const u = unitInfo(s);
  return [sp, u ? u.text : ''].filter(Boolean).join('  ·  ');
}

/* 단위가격 강조 박스 — 대형마트형 공통 (라벨 작게 + 값 크게) */
function drawUnitBox(ctx, x, y, w, h, u, bg, fg, accent, r = 16) {
  if (!u) return false;
  ctx.fillStyle = bg; roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.fillStyle = accent; setFont(ctx, Math.max(18, Math.round(h * 0.24)), 800, 0.5);
  ctx.fillText(u.label, x + h * 0.24, y + h * 0.36);
  const vtxt = u.under ? '1원 미만' : (won(u.value) || '0') + '원';
  const vs = fitSize(ctx, vtxt, w - h * 0.5, h * 0.44, 22, 900, -1);
  setFont(ctx, vs, 900, -1); ctx.fillStyle = fg;
  ctx.fillText(vtxt, x + h * 0.24, y + h * 0.78);
  return true;
}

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
/* ── v3.7.9 · 도형/라인(사진 프레임·외곽 테두리·배너·가격 박스·할인 원배지·구분선) 직접 조절 ──
   state.pop.shapes[id] = { dx, dy, sx, sy, lineW, radius } (dx·dy 는 캔버스 대비 비율, sx·sy 는 기본 크기 배율) */
let CURRENT_S = null;
let ACTIVE_CTX = null;    /* v3.8.1 — 지금 그리는 ctx(행사 배너 자동 맞춤 스케일 중 실좌표 변환용) */
function shStyle(s, id) {
  const o = (s && s.shapes && s.shapes[id]) || {};
  return {
    dx: Number(o.dx) || 0, dy: Number(o.dy) || 0,
    sx: Number(o.sx) > 0 ? Number(o.sx) : 1,
    sy: Number(o.sy) > 0 ? Number(o.sy) : 1,
    lineW: Number(o.lineW) > 0 ? Number(o.lineW) : 1,
    radius: Number(o.radius) || 0,
  };
}
function applyShape(s, id, base) {
  const sh = shStyle(s, id);
  const ox = base.x + base.w / 2, oy = base.y + base.h / 2;
  const cx = ox + sh.dx * BOUNDS.w, cy = oy + sh.dy * BOUNDS.h;
  const w = Math.max(8, base.w * sh.sx), h = Math.max(4, base.h * sh.sy);
  return {
    x: cx - w / 2, y: cy - h / 2, w, h,
    lineW: (base.lineW || 1) * sh.lineW,
    radius: Math.max(0, (base.radius || 0) + sh.radius),
    sh,
  };
}
function regShape(id, kind, r, extra) {
  if (!ACTIVE_META) return;
  if (!ACTIVE_META.shapes) ACTIVE_META.shapes = {};
  /* v3.8.1 — 행사 배너 자동 맞춤(세로 스케일) 때도 히트박스가 캔버스 실좌표를 가리키게 변환 */
  const d = ACTIVE_CTX ? devRect(ACTIVE_CTX, r.x, r.y, r.w, r.h) : { x: r.x, y: r.y, w: r.w, h: r.h };
  ACTIVE_META.shapes[id] = Object.assign({ id, kind, l: d.x, t: d.y, r: d.x + d.w, b: d.y + d.h,
    lineW: r.lineW || 1, radius: r.radius || 0, base: !!(CURRENT_S && CURRENT_S.shapes && CURRENT_S.shapes[id]) }, extra || {});
}
/* 캔버스 현재 변환(스케일·이동)을 반영한 실좌표 사각형 */
function devRect(ctx, x, y, w, h) {
  const tr = ctx && ctx.getTransform ? ctx.getTransform() : null;
  if (!tr) return { x, y, w, h };
  const ident = Math.abs(tr.a - 1) < 1e-6 && Math.abs(tr.b) < 1e-6 && Math.abs(tr.c) < 1e-6 && Math.abs(tr.d - 1) < 1e-6 && Math.abs(tr.e) < 1e-6 && Math.abs(tr.f) < 1e-6;
  if (ident) return { x, y, w, h };
  const xs = [], ys = [];
  [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(([px, py]) => {
    xs.push(tr.a * px + tr.c * py + tr.e); ys.push(tr.b * px + tr.d * py + tr.f);
  });
  const l = Math.min.apply(null, xs), t = Math.min.apply(null, ys), r2 = Math.max.apply(null, xs), b2 = Math.max.apply(null, ys);
  return { x: l, y: t, w: r2 - l, h: b2 - t };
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

/* v3.8.1 — 품목명 상자 아래에 다음 줄(규격 등)을 겹치지 않게 놓는 기준선 */
function belowItem(it, gap, size, minY) {
  return Math.round(Math.max(minY == null ? 0 : minY, it.rect.b + it.size * 0.06 + gap + size * 0.92));
}
/* v3.8.1 — 가격 숫자 아래 줄(한 줄 문구 등) 기준선 */
function belowPrice(base, size, minY, gap, lineSize) {
  return Math.round(Math.max(minY == null ? 0 : minY, base + size * 0.2 + gap + lineSize * 0.92));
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
    setFont(ctx, r * (pct >= 100 ? 0.46 : 0.56), 800, -1); ctx.fillText(`${pct}%`, cx, cy - r * 0.10);
    setFont(ctx, r * 0.26, 800, 2); ctx.fillText('할인', cx, cy + r * 0.42);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  } else {
    discountCircle(ctx, cx, cy, r, pct, o.bg, o.fg);
  }
  ctx.restore();
  boxAdd('pct', cx - r + sh.dx, cy - r + sh.dy, cx + r + sh.dx, cy + r + sh.dy);
  return { cx, cy, r, rect: rectAt(cx + sh.dx, cy + sh.dy, r) };
}

/* 하단 한 줄 — 행사 이름을 적었고 하단 행사 배너를 끈 경우에만 그 이름이 보인다(안 적으면 아무것도 안 나온다). */
function footerNote(s) {
  const ev = s.event || {};
  const n = String(ev.name || '').trim();
  if (!n || hasEvent(ev)) return '';
  return n;
}
function drawFooterNote(ctx, s, x, y, size, color, align = 'right') {
  const n = footerNote(s);
  if (!n) return 0;
  let w = 0;
  withRole(ctx, s, 'evname', () => {
    const txt = clipTo(ctx, n, BOUNDS.w - 200, size, 700);
    setFont(ctx, size, 700, 0.2);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(txt, x, y);
    ctx.textAlign = 'left';
    w = ctx.measureText(txt).width;
  });
  return w;
}

/* ══ 1. 클린 스튜디오 — 마트명 · 품목명 · 판매가가 큰 기본형 ══ */
function L_clean(ctx, W, H, s, img, t) {
  const { accent, ink } = t;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 12);

  // 브랜드 줄 — 등록한 마트 이름을 그대로 크게 (고정 단체 문구 없음)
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

  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 46, 600, -0.5); ctx.fillStyle = '#6E7482'; ctx.fillText(clipTo(ctx, specLine(s), W - 140, 46, 600), 62, belowItem(it, 12, 46, it.base + 62) + shift); });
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
  // 행사 이름을 적었을 때만 보인다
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fillText(specLine(s), 62, 1216 + shift); });

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText('정상가', 60, 1272);
    origLine(ctx, 168, 1272, s.orig, 'rgba(255,255,255,.62)', 46);
  });
  ctx.fillStyle = accent; roundRect(ctx, 58, 1300, 112, 52, 8); ctx.fill();
  setFont(ctx, 28, 800, 0); ctx.fillStyle = '#1A1200';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('특가', 114, 1327);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let tsPsize = 180;
  withRole(ctx, s, 'sale', () => { const pr = bigPrice(ctx, 190, 1440, saleText(s), '#fff', W - 120 - 210, 180); tsPsize = pr.size; });

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = accent; ctx.fillText(s.note, 60, belowPrice(1440, tsPsize, 1512, 10, 36)); });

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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 600, 0); ctx.fillStyle = 'rgba(20,20,20,.62)'; ctx.fillText(specLine(s), 62, 1166 + shift); });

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
  let flPsize = 180;
  withRole(ctx, s, 'sale', () => { const pr = bigPrice(ctx, 128, 1448, saleText(s), '#FFD400', W - 200, 180); flPsize = pr.size; });

  // 하단
  ctx.fillStyle = ink; ctx.fillRect(0, 1530, W, 70);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.9)';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1574);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText('체험판 · 비회원', W - 60, 1574); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1574, 26, 'rgba(255,255,255,.82)');
  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 26, 700, 0); ctx.fillStyle = 'rgba(20,20,20,.72)';
    ctx.fillText(s.note, 60, belowPrice(1448, flPsize, 1512, 8, 26));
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
  // 신선 스탬프 (사진 위에서도 또렷하게 — 흰 원판 위에)
  ctx.save();
  ctx.translate(W - 158, 268); ctx.rotate(0.12);
  ctx.fillStyle = 'rgba(255,255,255,.88)';
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 600, 0); ctx.fillStyle = '#5A6B5F'; ctx.fillText(specLine(s), 62, 1072 + shift); });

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
  let frPsize = 176;
  withRole(ctx, s, 'sale', () => { const pr = bigPrice(ctx, 190, y + 176, saleText(s), accent, W - 260, 176); frPsize = pr.size; });

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(s.note, 60, belowPrice(y + 176, frPsize, 1480, 8, 36)); });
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 1); ctx.fillStyle = 'rgba(201,165,75,.85)'; ctx.fillText(specLine(s), 94, 1048 + shift); });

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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = 'rgba(191,233,255,.8)'; ctx.fillText(specLine(s), 62, 1044 + shift); });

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
  /* 할인율 자동 배지 — 헤드 오른쪽 빈 자리(사진 위쪽). 사진·품목명·가격과 겹치지 않는다 */
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 238, r: 84, bg: accent, fg: '#FFFFFF', guards: [], top: 110 });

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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(specLine(s), 68, 1170 + shift); });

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
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 210, 1452, saleText(s), accent, W - 300, 172));
  // 1+1 미니 태그 — 가격 오른쪽 아래 (숫자와 겹치지 않게 오른쪽 정렬)
  setFont(ctx, 22, 800, 2); ctx.fillStyle = '#8B919D';
  ctx.textAlign = 'right'; ctx.fillText('1개 가격으로 2개', W - 84, 1490); ctx.textAlign = 'left';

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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(specLine(s), x + 2, 374); });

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
    /* 100%·글자 확대(140%)에서도 알약 밖으로 넘치지 않게 크기를 맞춤 */
    let ps = 26;
    setFont(ctx, ps, 800, 0);
    while (ps > 14 && ctx.measureText(`${pct}% 할인`).width > 142) { ps -= 2; setFont(ctx, ps, 800, 0); }
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}% 할인`, x + 79, 789);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('pct', x, 764, x + 158, 812);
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 50, 700, -0.5); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, specLine(s), W - 120, 50, 700), 62, belowItem(it, 14, 50, 552));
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    const sp = clipTo(ctx, specLine(s), W - 240, 50, 700);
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

  if (showPct(s)) withRole(ctx, s, 'pct', () => {
    discountCircle(ctx, W - 190, 800, 104, pctOff(s.orig, s.sale), ink, bg);
    boxAdd('pct', W - 294, 696, W - 86, 904);
  });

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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    const sp = clipTo(ctx, specLine(s), W - 200, 50, 700);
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

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 160, min: 72, wantBase: 340, topFloor: 200 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -5); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 60, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 46, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, specLine(s), W - 120, 46, 700), 62, 414);
  });

  /* 정상가 크게 취소선 */
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 800, 6); ctx.fillStyle = '#9AA0AC';
    ctx.textAlign = 'center'; ctx.fillText('정 상 가', W / 2, 520); ctx.textAlign = 'left';
    centerStrike(ctx, won(s.orig) + '원', W / 2, 642, 104, '#9AA0AC');
  });

  /* 할인율 자동 배지 — 오른쪽 여백. 품목명 사각형을 피해서 배치 */
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 170, cy: 580, r: 86, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 430 });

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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 48, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, specLine(s), W - 120, 48, 700), 62, belowItem(it, 14, 48, 528));
  });
  ctx.fillStyle = '#EDE9E2'; ctx.fillRect(60, 584, W - 120, 2);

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

  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 54, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.textAlign = 'center'; ctx.fillText(clipTo(ctx, specLine(s), W - 200, 54, 700), W / 2, belowItem(it, 14, 54, it.base + 82)); ctx.textAlign = 'left';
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 50, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.textAlign = 'center'; ctx.fillText(clipTo(ctx, specLine(s), W - 200, 50, 700), W / 2, belowItem(it, 14, 50, it.base + 76)); ctx.textAlign = 'left';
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
    const size = centerPrice(ctx, saleText(s), W / 2, bandTop + 366, priceColor, pct ? W - 430 : W - 160, 330, 150);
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 46, 700, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, specLine(s), W - 140, 46, 700), 62, belowItem(it, 12, 46, it.base + 66));
  });

  let y = it.base + 160;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 0.5); ctx.fillStyle = '#9298A4'; ctx.fillText('정상가', 60, y);
    origLine(ctx, 180, y + 1, s.orig, '#9298A4', 50);
  });
  if (Number(s.orig) > 0) y += 74;

  const pct = showPct(s);
  let saleBox = null;
  let ppSize = 300;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 60, y + 240, saleText(s), accent, pct ? W - 430 : W - 140, 300, 120);
    ppSize = pr.size;
    saleBox = { l: 60, t: y + 240 - pr.size * 0.82, r: 60 + pr.w, b: y + 240 + pr.size * 0.2 + 6 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, { cx: W - 176, cy: y + 236, r: 104, bg: accent, fg: '#FFFFFF', guards: [it.rect, saleBox], top: pb + 200 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 40, 700, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 460, 40, 700), 60, belowPrice(y + 240, ppSize, 1456, 10, 40));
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 46, 600, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, specLine(s), maxW, 46, 600), L + 2, it.base + 74);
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, Math.round(44 * k), 600, 0); ctx.fillStyle = 'rgba(255,255,255,.78)';
    ctx.fillText(clipTo(ctx, specLine(s), W - 140, Math.round(44 * k), 600), 62, it.base + Math.round(64 * k));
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

  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 52, 600, 0); ctx.fillStyle = '#444444';
    ctx.fillText(clipTo(ctx, specLine(s), W - 160, 52, 600), 80, belowItem(it, 14, 52, it.base + 78));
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
  let plSize = 340;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 78, y + 250, saleText(s), ink, W - 156, 340, 150);
    plSize = pr.size;
    saleBox = { l: 78, t: y + 250 - pr.size * 0.82, r: 78 + pr.w, b: y + 250 + pr.size * 0.2 + 6 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });

  // 할인율은 원·배지 없이 글자로만 — 가격 아래(또는 사진이 없을 때는 가격 밑)에 겹치지 않게
  if (pct) withRole(ctx, s, 'pct', () => {
    const pctBase = belowPrice(y + 250, plSize, y + 360, 14, 62);
    setFont(ctx, 62, 800, 0); ctx.fillStyle = ink;
    ctx.fillText(`${pct}% 할인`, 80, pctBase);
    const w = ctx.measureText(`${pct}% 할인`).width;
    boxAdd('pct', 80, pctBase - 62 * 0.92, 80 + w, pctBase + 62 * 0.2);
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

  // 사진이 있으면 위쪽에 얇게, 없으면 여백으로 (v3 리파인 — 사진이 있어도 가격·문구가 캔버스 안에 들어오게 재배치)
  let pb = 200;
  if (img) { pb = 710; photo(ctx, img, 64, 190, W - 128, 520, 4, '#fff', 0, false); }

  const it = itemGuard(ctx, s, { x: 64, maxW: W - 128, start: 180, min: 80, wantBase: pb + 180, topFloor: pb + 70 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink;
    ctx.fillText(it.nm, 64, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 44, 600, 0); ctx.fillStyle = '#6E7482';
    ctx.fillText(clipTo(ctx, specLine(s), W - 140, 44, 600), 66, belowItem(it, 12, 44, it.base + 66));
  });

  ctx.fillStyle = '#E6E8EC'; ctx.fillRect(64, it.base + 122, W - 128, 2);
  let y = it.base + 176;
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 1); ctx.fillStyle = '#9AA0AC'; ctx.fillText('정상가', 64, y);
    origLine(ctx, 184, y + 1, s.orig, '#9AA0AC', 46);
  });
  if (Number(s.orig) > 0) y += 86;
  const pct = showPct(s);
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, 62, y + 206, saleText(s), accent, pct ? W - 400 : W - 140, 320, 130);
    saleBox = { l: 62, t: y + 206 - pr.size * 0.82, r: 62 + pr.w, b: y + 226 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
  });
  if (pct) pctBadge(ctx, s, t, { cx: W - 186, cy: y + 140, r: 86, style: 'ring', fg: accent, guards: [it.rect, saleBox], top: it.base + 120 });

  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 42, 700, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - 440, 42, 700), 64, 1478);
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 48, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.78)';
    ctx.fillText(clipTo(ctx, specLine(s), W - 160, 48, 600), 74, belowItem(it, 12, 48, it.base + 76));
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.68)'; ctx.fillText(clipTo(ctx, specLine(s), W - 140, 40, 600), 62, 1110 + shift); });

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

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1536); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.55)';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 60, 1578);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', W - 60, 1578); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1578, 26, 'rgba(255,255,255,.8)');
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#5D716B'; ctx.fillText(clipTo(ctx, specLine(s), W - 140, 40, 600), 64, 1150 + shift); });
  ctx.fillStyle = 'rgba(14,124,74,.18)'; ctx.fillRect(62, 1182, W - 124, 2);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#7F908A'; ctx.fillText('정상가', 62, 1234);
    origLine(ctx, 172, 1234, s.orig, '#7F908A', 46);
  });

  // 가격 박스
  ctx.fillStyle = t.soft; roundRect(ctx, 56, 1260, W - 112, 240, 22); ctx.fill();
  ctx.fillStyle = accent; roundRect(ctx, 84, 1276, 118, 50, 25); ctx.fill();
  setFont(ctx, 26, 800, 0); ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('묶음가', 143, 1302);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 100, 1462, saleText(s), accent, W - 220, 164));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 32, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 32, 700), 62, 1542); });
  setFont(ctx, 27, 700, 0); ctx.fillStyle = '#7F908A';
  if (s.period) ctx.fillText(`판매기간 ${s.period}`, 62, 1580);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#9AAAA4'; ctx.fillText('체험판 · 비회원', W - 62, 1580); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 62, 1580, 26, '#7C958C');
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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#4C6254'; ctx.fillText(clipTo(ctx, specLine(s), W - 140, 40, 600), 62, 916 + shift); });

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
  if (specLine(s)) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#5E626C'; ctx.fillText(clipTo(ctx, specLine(s), W - 140, 40, 600), 62, 1072 + shift); });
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

/* ══════════════════════════════════════════════════════════════════════
 * v3 신규 틀 27종 (2026-12-27) — 무지틀 5 · 대형마트 프로급 12 · 업종·시즌 9 · 추천 1
 *   · 모든 색·문구는 100% 자체 창작 — 실존 마트 로고·상표·문구 복제 0건
 *   · 대형마트 가격표 문법(단위가격·원산지·규격·등급·취소선·기간) 재해석
 *   · 값이 없는 항목은 아무것도 그리지 않아 빈 자리가 깨지지 않는다
 * ══════════════════════════════════════════════════════════════════════ */

/* ── 무지틀 맞춤 AI 배경 (v3.3) — 무지틀 5종에서만 사용. 글자·가격·할인율 배지보다 먼저 깔고
 *    반투명 화이트/다크 그라데이션 오버레이로 가독성을 보장한다. opacity 0(사진 그대로)~1(배경처럼 흐리게) */
let BLANK_BG = null;
function paintBlankBg(ctx, W, H, t, o = {}) {
  const bg = BLANK_BG;
  if (!bg || !bg.img) return false;
  const img = bg.img;
  const iw = img.naturalWidth || img.width || 0, ih = img.naturalHeight || img.height || 0;
  if (!(iw > 0) || !(ih > 0)) return false;
  const sc = Math.max(W / iw, H / ih);
  const sw = W / sc, sh = H / sc;
  try { ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, H); } catch (e) { return false; }
  const a = Math.min(1, Math.max(0, Number(bg.opacity)));
  if (o.dark) {
    ctx.fillStyle = `rgba(9,13,11,${(0.42 + 0.5 * a).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(255,255,255,${(0.28 + 0.6 * a).toFixed(3)})`);
    g.addColorStop(0.42, `rgba(255,255,255,${(0.4 + 0.56 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(255,255,255,${(0.52 + 0.46 * a).toFixed(3)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  return true;
}

/* ── 무지틀 공통 — 장식 프레임·강제 배지 없이 글자만 깔끔하게 ── */
function blankStack(ctx, W, H, s, t, o = {}) {
  const ink = t.ink || '#14161C';
  const accent = t.accent || ink;
  const m = 84;
  withRole(ctx, s, 'brand', () => {
    const ms = fitSize(ctx, brand(s), W - m * 2, 44, 24, 800, 1);
    setFont(ctx, ms, 800, 1); ctx.fillStyle = accent;
    ctx.fillText(clipTo(ctx, brand(s), W - m * 2, ms, 800), m, 116);
  });
  const it = itemGuard(ctx, s, { x: m, maxW: W - m * 2, start: 176, min: 76, wantBase: 360, topFloor: 172 });
  withRole(ctx, s, 'item', () => {
    setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink;
    ctx.fillText(it.nm, m, it.base);
  });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => {
    setFont(ctx, 40, 600, 0); ctx.fillStyle = o.sub || accent;
    ctx.fillText(clipTo(ctx, sp, W - m * 2, 40, 600), m, it.base + 76);
  });
  let y = Math.min(Math.max(it.base + 190, 600), 700);
  if (Number(s.orig) > 0) {
    withRole(ctx, s, 'orig', () => {
      setFont(ctx, 34, 700, 1); ctx.fillStyle = o.orig || 'rgba(120,120,120,.95)';
      ctx.fillText('정상가', m, y);
      origLine(ctx, m + 136, y, s.orig, o.orig || 'rgba(120,120,120,.95)', 54);
    });
    y += 130;
  }
  const pct = pctOff(s.orig, s.sale);
  withRole(ctx, s, 'sale', () => {
    const pr = bigPrice(ctx, m - 4, y + 310, saleText(s), o.price || accent, W - m * 2, 420, 160);
    boxAdd('sale', m, y + 310 - pr.size * 0.82, m + pr.w, y + 330);
  });
  if (showPct(s) && pct) withRole(ctx, s, 'pct', () => {
    /* v3.1: 대금액의 쉼표(,) 꼬리가 '31% 할인' 줄과 닿지 않도록 간격을 36px 넓혔다 */
    setFont(ctx, 56, 800, 0); ctx.fillStyle = o.price || accent;
    ctx.fillText(`${pct}% 할인`, m, y + 448);
    const pw = ctx.measureText(`${pct}% 할인`).width;
    boxAdd('pct', m, y + 448 - 56, Math.min(W - m, m + pw), y + 448 + 10);
  });
  if (s.note) withRole(ctx, s, 'note', () => {
    setFont(ctx, 44, 700, 0); ctx.fillStyle = ink;
    ctx.fillText(clipTo(ctx, s.note, W - m * 2, 44, 700), m, 1420);
  });
  if (s.period) { setFont(ctx, 30, 600, 0); ctx.fillStyle = o.period || accent; ctx.fillText(clipTo(ctx, '판매기간 ' + s.period, W - m * 2 - 180, 30, 600), m, 1546); }
  if (s.trial) { setFont(ctx, 24, 600, 0); ctx.textAlign = 'right'; ctx.fillStyle = o.period || accent; ctx.fillText('체험판 · 비회원', W - m, 1546); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - m, 1546, 26, o.period || accent);
}

function L_blankwhite(ctx, W, H, s, img, t) {
  if (!paintBlankBg(ctx, W, H, t, { dark: false })) { ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H); }
  blankStack(ctx, W, H, s, t, { price: t.accent, sub: t.accent });
}
function L_blankcream(ctx, W, H, s, img, t) {
  if (!paintBlankBg(ctx, W, H, t, { dark: false })) { ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H); }
  blankStack(ctx, W, H, s, t, { price: t.accent, sub: t.accent });
}
function L_blankyellow(ctx, W, H, s, img, t) {
  if (!paintBlankBg(ctx, W, H, t, { dark: false })) { ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H); }
  blankStack(ctx, W, H, s, t, { price: t.accent, sub: t.accent });
}
function L_blankboard(ctx, W, H, s, img, t) {
  if (!paintBlankBg(ctx, W, H, t, { dark: true })) { ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H); }
  /* 분필 가루 질감 (아주 옅게) */
  for (let i = 0; i < 140; i++) {
    const x = (i * 191.3) % W, y = (i * 337.7) % H;
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    ctx.beginPath(); ctx.arc(x, y, 1.8 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  blankStack(ctx, W, H, s, t, {
    price: t.accent, sub: 'rgba(255,255,255,.82)', orig: 'rgba(255,255,255,.55)', period: 'rgba(255,255,255,.66)'
  });
}
function L_blankgrid(ctx, W, H, s, img, t) {
  if (!paintBlankBg(ctx, W, H, t, { dark: false })) { ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H); }
  /* 모눈 격자 — 60px 잔선 · 300px 굵은 선 */
  ctx.save();
  for (let x = 0; x <= W; x += 60) {
    ctx.strokeStyle = x % 300 === 0 ? 'rgba(43,108,176,.22)' : 'rgba(43,108,176,.11)';
    ctx.lineWidth = x % 300 === 0 ? 3 : 1.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 60) {
    ctx.strokeStyle = y % 300 === 0 ? 'rgba(43,108,176,.22)' : 'rgba(43,108,176,.11)';
    ctx.lineWidth = y % 300 === 0 ? 3 : 1.5;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();
  blankStack(ctx, W, H, s, t, { price: t.accent, sub: t.accent });
}

/* ══ 대형마트 프로급 · 노란 주간특가 ══ */
function L_hm_yellow(ctx, W, H, s, img, t) {
  const ink = '#141414', red = t.accent;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ink; ctx.fillRect(0, 0, W, 150);
  ctx.fillStyle = t.bg; ctx.fillRect(0, 150, W, 8);
  setFont(ctx, 24, 800, 5); ctx.fillStyle = 'rgba(255,212,0,.82)'; ctx.fillText('WEEKLY  DEAL  ·  이번 주 특가', 60, 58);
  setFont(ctx, 66, 800, -2); ctx.fillStyle = '#FFFFFF'; ctx.fillText('주간특가', 60, 126);
  setFont(ctx, 34, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = '#FFD400';
  ctx.fillText(clipTo(ctx, brand(s), 420, 34, 800), W - 60, 112); ctx.textAlign = 'left';

  withRole(ctx, s, 'badge', () => badgePill(ctx, 60, 186, s.badge || '주간특가', red, '#FFFFFF', 30, 28, 58));
  setFont(ctx, 24, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = '#5A4D00';
  ctx.fillText('이번 주만 이 가격', W - 60, 224); ctx.textAlign = 'left';

  const pb = 852;
  photo(ctx, img, 60, 264, W - 120, pb - 264, 26, '#FFFFFF', 12);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 142, min: 56, wantBase: 980, photoBottom: pb, topFloor: pb + 36 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 360, r: 86, bg: red, fg: '#FFFFFF', guards: [it.rect], top: 270 });

  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 980, 26);
  const u = unitInfo(s);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 700, 0); ctx.fillStyle = '#3A3200'; ctx.fillText(clipTo(ctx, s.spec, u ? W - 480 : W - 140, 42, 700), 62, 1058 + shift); });
  if (u) { setFont(ctx, 44, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = red; ctx.fillText(clipTo(ctx, u.text, 400, 44, 800), W - 60, 1058 + shift); ctx.textAlign = 'left'; }
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 0.5); ctx.fillStyle = '#5A4D00'; ctx.fillText('정상가', 60, 1134);
    origLine(ctx, 176, 1134, s.orig, '#5A4D00', 48);
  });

  ctx.fillStyle = ink; roundRect(ctx, 52, 1168, W - 104, 296, 28); ctx.fill();
  ctx.fillStyle = red; roundRect(ctx, 84, 1194, 136, 54, 12); ctx.fill();
  setFont(ctx, 29, 800, 0); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('주간특가', 152, 1222); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 192, 1420, saleText(s), t.bg, W - 244, 200));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 36, 700), 60, 1514); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#5A4D00';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1568);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#7A6A10'; ctx.fillText('체험판 · 비회원', W - 60, 1568); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1568, 26, '#5A4D00');
}

/* ══ 대형마트 프로급 · 레드카드 마감 (카드 없이 즉시) ══ */
function L_hm_redcard(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  /* 딥레드 리본 (오른쪽 사선 컷) */
  ctx.fillStyle = accent;
  poly(ctx, [[0, 0], [W, 0], [W, 104], [W - 86, 128], [0, 128]]); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.14)'; poly(ctx, [[W - 86, 104], [W, 104], [W - 86, 128]]); ctx.fill();
  setFont(ctx, 22, 800, 5); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText('RED CARD DEAL  ·  카드 없이 즉시', 60, 46);
  setFont(ctx, 62, 800, -2); ctx.fillStyle = '#FFFFFF'; ctx.fillText('즉시할인', 60, 108);
  setFont(ctx, 30, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fillText(clipTo(ctx, brand(s), 420, 30, 800), W - 60, 100); ctx.textAlign = 'left';

  withRole(ctx, s, 'badge', () => badgePill(ctx, 60, 154, s.badge || '즉시할인', ink, '#FFFFFF', 28, 26, 54));
  setFont(ctx, 24, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = accent; ctx.fillText('오늘 마감까지', W - 60, 190); ctx.textAlign = 'left';

  const pb = 800;
  photo(ctx, img, 60, 228, W - 120, pb - 228, 18, '#FFFFFF', 8);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 136, min: 56, wantBase: 932, photoBottom: pb, topFloor: pb + 36 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 324, r: 84, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 240 });

  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 932, 24);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#6B6F7A'; ctx.fillText(clipTo(ctx, sp, W - 140, 40, 600), 62, 1006 + shift); });
  ctx.fillStyle = '#E9E5DD'; ctx.fillRect(60, 1040, W - 120, 2);
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 34, 700, 0.5); ctx.fillStyle = accent; ctx.fillText('정상가', 60, 1110);
    origLine(ctx, 178, 1110, s.orig, accent, 52);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, 1372, saleText(s), accent, W - 470, 210));

  /* 카드 없이 즉시 스탬프 */
  ctx.save();
  ctx.translate(W - 210, 1244); ctx.rotate(-0.09);
  ctx.fillStyle = accent; roundRect(ctx, -150, -66, 300, 132, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; roundRect(ctx, -138, -54, 276, 108, 12); ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]);
  setFont(ctx, 28, 800, 1); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('카드 없이', 0, -22); setFont(ctx, 44, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText('즉시할인', 0, 24);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 36, 700), 60, 1468); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#8A8F99';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1562);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#A6ACB8'; ctx.fillText('체험판 · 비회원', W - 60, 1562); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1562, 26, '#8A8F99');
}

/* ══ 대형마트 프로급 · 창고형 벌크 (네이비) ══ */
function L_hm_warehouse(ctx, W, H, s, img, t) {
  const ink = t.ink, accent = t.accent, navy = t.bg;
  ctx.fillStyle = navy; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 100) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 100) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  ctx.fillStyle = '#0A1C30'; ctx.fillRect(0, 0, W, 140);
  ctx.fillStyle = accent; ctx.fillRect(0, 140, W, 5);
  setFont(ctx, 22, 800, 5); ctx.fillStyle = accent; ctx.fillText('WHOLESALE  BULK  ·  창고형 대용량', 60, 54);
  setFont(ctx, 44, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText(clipTo(ctx, brand(s), 620, 44, 800), 60, 112);
  const bw = Math.min(400, (s.badge || '창고형 벌크').length * 26 + 62);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 46, s.badge || '창고형 벌크', accent, '#0F2742', 25, 24, 50));

  const pb = 690;
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(54, 174, W - 108, pb - 174 + 6);
  photo(ctx, img, 60, 180, W - 120, pb - 180, 0, '#FFFFFF', 0, false);
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 176, cy: 282, r: 84, bg: accent, fg: '#0F2742', guards: [], top: 190 });

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 132, min: 54, wantBase: 788, photoBottom: pb, topFloor: pb + 34 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 788, 22);
  const u = unitInfo(s);
  const parts = specParts(s);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 40, 600), 62, belowItem(it, 12, 40, 854)); });
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(60, 930, W - 120, 2);

  setFont(ctx, 24, 800, 3); ctx.fillStyle = accent; ctx.fillText('BULK  PRICE', 62, 966);
  let whPsize = 210;
  withRole(ctx, s, 'sale', () => { const pr = bigPrice(ctx, 58, 1226, saleText(s), accent, 640, 210); whPsize = pr.size; });
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillText(clipTo(ctx, s.note, 620, 34, 700), 62, belowPrice(1226, whPsize, 1300, 10, 34)); });

  /* 오른쪽 단가 패널 */
  const px = 742, py = 908, pw = W - 62 - px, ph = 316;
  ctx.fillStyle = t.soft; roundRect(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,212,0,.45)'; ctx.lineWidth = 3; roundRect(ctx, px, py, pw, ph, 18); ctx.stroke();
  if (u) {
    setFont(ctx, 26, 800, 2); ctx.fillStyle = accent; ctx.fillText('단위가격', px + 28, py + 52);
    setFont(ctx, 34, 800, 0); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(u.label, px + 28, py + 100);
    const vtxt = u.under ? '1원 미만' : (won(u.value) || '0') + '원';
    const vs = fitSize(ctx, vtxt, pw - 56, 82, 40, 800, -2);
    setFont(ctx, vs, 800, -2); ctx.fillStyle = '#FFFFFF'; ctx.fillText(vtxt, px + 28, py + 190);
  } else {
    setFont(ctx, 26, 800, 2); ctx.fillStyle = accent; ctx.fillText('구성', px + 28, py + 52);
    const ds = fitSize(ctx, parts.size || s.spec || '대용량', pw - 56, 54, 26, 800, -1);
    setFont(ctx, ds, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText(clipTo(ctx, parts.size || s.spec || '대용량', pw - 56, ds, 800), px + 28, py + 120);
  }
  if (Number(s.orig) > 0) {
    withRole(ctx, s, 'orig', () => {
      setFont(ctx, 28, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('정상가', px + 28, py + 258);
      origLine(ctx, px + 128, py + 258, s.orig, 'rgba(255,255,255,.75)', 38);
    });
  } else if (parts.origin) {
    setFont(ctx, 28, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('원산지', px + 28, py + 258);
    setFont(ctx, 32, 800, 0); ctx.fillStyle = '#FFFFFF'; ctx.fillText(clipTo(ctx, parts.origin, pw - 170, 32, 800), px + 128, py + 258);
  }

  /* 재고·단종임박 스타일 안내 띠 (자체 문구) */
  ctx.fillStyle = 'rgba(255,212,0,.14)'; roundRect(ctx, 60, 1352, W - 120, 78, 12); ctx.fill();
  ctx.fillStyle = accent; roundRect(ctx, 78, 1368, 46, 46, 8); ctx.fill();
  setFont(ctx, 32, 800, 0); ctx.fillStyle = '#0F2742'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 101, 1393);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  setFont(ctx, 32, 800, 0); ctx.fillStyle = accent; ctx.fillText('수량 한정', 140, 1398);
  setFont(ctx, 30, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillText(clipTo(ctx, '재고 소진 시 조기 마감될 수 있습니다', W - 470, 30, 700), 292, 1398);

  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(60, 1500, W - 120, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.66)';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1556);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillText('체험판 · 비회원', W - 60, 1556); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1556, 26, 'rgba(255,255,255,.7)');
}

/* ══ 대형마트 프로급 · 창고형 벌크 화이트·레드 (표형) ══ */
function L_hm_whred(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 112);
  setFont(ctx, 24, 800, 5); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText('WAREHOUSE  BULK  ·  박스 단위', 60, 44);
  setFont(ctx, 32, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clipTo(ctx, brand(s), 360, 32, 800), W - 60, 44); ctx.textAlign = 'left';
  setFont(ctx, 52, 800, -2); ctx.fillStyle = '#FFFFFF'; ctx.fillText('창고형 벌크 특가', 60, 98);
  const hbw = Math.min(400, (s.badge || '박스 특가').length * 26 + 58);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 60 - hbw, 54, s.badge || '박스 특가', '#FFFFFF', accent, 26, 24, 46));

  /* 표 테두리 */
  ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.strokeRect(46, 134, W - 92, 1376);

  const pb = 676;
  photo(ctx, img, 78, 170, W - 156, pb - 170, 0, ink, 4, false);
  /* 바코드풍 자체 벡터 장식 (실제 바코드 아님) */
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(W - 590, 188, 190, 52);
  ctx.fillStyle = ink;
  [4, 2, 6, 3, 2, 8, 3, 2, 5, 2, 7, 3, 4, 2, 6].forEach((wd, i) => {
    ctx.fillRect(W - 578 + i * 12, 196, wd, 36);
  });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 170, cy: 278, r: 80, bg: accent, fg: '#FFFFFF', guards: [], top: 180 });

  const it = itemGuard(ctx, s, { x: 78, maxW: W - 156, start: 124, min: 52, wantBase: 774, photoBottom: pb + 4, topFloor: 700 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 78, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 774, 22);
  const u = unitInfo(s);
  const parts = specParts(s);
  /* v3.1 여백 정리: 규격 ↔ 정상가 ↔ 구분선 간격을 넓혀 글자가 서로 닿지 않게 */
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 36, 600, 0); ctx.fillStyle = '#555A66'; ctx.fillText(clipTo(ctx, s.spec, W - 320, 36, 600), 80, belowItem(it, 10, 36, 834)); });
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 30, 700, 0.5); ctx.fillStyle = '#8A8F99'; ctx.fillText('정상가', 80, 912);
    origLine(ctx, 178, 912, s.orig, '#8A8F99', 42);
  });
  ctx.fillStyle = ink; ctx.fillRect(78, 940, W - 156, 3);

  withRole(ctx, s, 'sale', () => bigPrice(ctx, 76, 1154, saleText(s), accent, 640, 196));
  if (u) drawUnitBox(ctx, W - 400, 948, 310, 146, u, t.soft, accent, accent, 14);
  /* v3.1: 원산지 · 기간 줄이 오른쪽 표 테두리 밖으로 넘치지 않게 310px 안에서 두 줄로 줄바꿈 */
  setFont(ctx, 21, 800, 0.5); ctx.fillStyle = '#555A66';
  let subY = 1126;
  if (parts.origin) { ctx.fillText(clipTo(ctx, `원산지 ${parts.origin}`, 310, 21, 800), W - 400, subY); subY += 28; }
  if (s.period) { ctx.fillText(clipTo(ctx, `기간 ${s.period}`, 310, 21, 800), W - 400, subY); }
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 27, 700, 0.5); ctx.fillStyle = '#8A8F99';
    ctx.fillText(`정상가 ${won(Number(s.orig))}원 대비 ${won(Math.max(0, Number(s.orig) - Number(s.sale || s.orig)))}원 절약`, 80, 1228);
  });

  /* 하단 3칸 표 */
  const ty = 1266, th = 186, tw = (W - 156) / 3;
  ctx.strokeStyle = ink; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const x = 78 + i * tw;
    if (i > 0) { ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x, ty + th); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + tw, ty); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, ty + th); ctx.lineTo(x + tw, ty + th); ctx.stroke();
  }
  const cell = (i, label, value) => {
    const x = 78 + i * tw;
    setFont(ctx, 22, 800, 1); ctx.fillStyle = accent; ctx.fillText(label, x + 20, ty + 46);
    const vs = fitSize(ctx, value, tw - 40, 44, 20, 800, -0.5);
    setFont(ctx, vs, 800, -0.5); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, value, tw - 40, vs, 800), x + 20, ty + 116);
  };
  cell(0, '품목', s.item || '오늘의 특가');
  cell(1, '규격 · 원산지', parts.size || s.spec || '박스 단위');
  cell(2, '단위가격', u ? u.text : (parts.origin || '표시 확인'));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 156, 34, 700), 80, 1498); });
  setFont(ctx, 26, 700, 0); ctx.fillStyle = '#7A7F8A';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 26, 700), 80, 1562);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#9AA0AC'; ctx.fillText('체험판 · 비회원', W - 60, 1562); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1562, 26, '#7A7F8A');
}

/* ══ 대형마트 프로급 · 신선 원산지 크림 ══ */
function L_hm_fresh_origin(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 12);
  leaf(ctx, 64, 40, 24, accent, 0.35);
  setFont(ctx, 36, 800, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, brand(s), 540, 36, 800), 112, 78);
  const bw = Math.min(340, (s.badge || '산지직송').length * 25 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 40, s.badge || '산지직송', accent, '#FFFFFF', 26, 24, 52));

  const pb = 690;
  photo(ctx, img, 60, 112, W - 120, pb - 112, 20, '#FFFFFF', 10);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 124, min: 54, wantBase: 812, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 174, cy: pb - 88, r: 82, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 130 });

  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);

  const parts = specParts(s), u = unitInfo(s);
  let y = it.base + 40;
  const chips = [];
  if (parts.size) chips.push(['규격 · 용량', parts.size]);
  if (parts.origin) chips.push(['원산지', parts.origin]);
  if (parts.grade) chips.push(['등급', parts.grade]);
  if (!chips.length && s.spec) chips.push(['규격 · 원산지', s.spec]);
  if (chips.length) {
    const n = Math.min(3, chips.length);
    const gap = 14, cw = (W - 120 - gap * (n - 1)) / n, ch = 112;
    chips.slice(0, 3).forEach((c, i) => {
      const cx = 60 + i * (cw + gap);
      ctx.fillStyle = t.soft; roundRect(ctx, cx, y, cw, ch, 16); ctx.fill();
      setFont(ctx, 22, 800, 0.5); ctx.fillStyle = accent; ctx.fillText(c[0], cx + 22, y + 38);
      const vs = fitSize(ctx, c[1], cw - 44, 44, 22, 800, -0.5);
      setFont(ctx, vs, 800, -0.5); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, c[1], cw - 44, vs, 800), cx + 22, y + 86);
    });
    y += ch + 20;
  }
  if (u) {
    ctx.fillStyle = accent; roundRect(ctx, 60, y, W - 120, 88, 14); ctx.fill();
    setFont(ctx, 28, 800, 1); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText('단위가격', 88, y + 56);
    setFont(ctx, 48, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'right'; ctx.fillText(u.text, W - 88, y + 60); ctx.textAlign = 'left';
    y += 88 + 16;
  }
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#7E8C80'; ctx.fillText('정상가', 60, y + 46);
    origLine(ctx, 174, y + 46, s.orig, '#7E8C80', 46);
  });

  const base = Math.min(1380, y + 250);
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, base, saleText(s), accent, W - 140, 210));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 36, 700), 60, 1476); });
  ctx.fillStyle = 'rgba(20,83,45,.2)'; ctx.fillRect(60, 1508, W - 120, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6B7C6E';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1560);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#93A196'; ctx.fillText('체험판 · 비회원', W - 60, 1560); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1560, 26, '#829285');
}

/* ══ 대형마트 프로급 · 타임세일 플래시 ══ */
function L_hm_flash(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink, red = '#E11D2E';
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  /* 대각 스트라이프 상단 밴드 */
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 250); ctx.clip();
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 250);
  ctx.fillStyle = red;
  for (let i = -300; i < W + 300; i += 160) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 80, 0); ctx.lineTo(i + 80 - 250, 250); ctx.lineTo(i - 250, 250); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#111111';
  for (let i = -300; i < W + 300; i += 160) {
    ctx.beginPath(); ctx.moveTo(i + 40, 0); ctx.lineTo(i + 80, 0); ctx.lineTo(i + 80 - 250, 250); ctx.lineTo(i + 40 - 250, 250); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  /* 검정 타이틀 플레이트 */
  ctx.fillStyle = '#111111'; roundRect(ctx, 40, 54, W - 80, 142, 18); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4; roundRect(ctx, 40, 54, W - 80, 142, 18); ctx.stroke();
  bolt(ctx, 116, 125, 86, accent);
  setFont(ctx, 72, 800, -2); ctx.fillStyle = accent; ctx.fillText('타임세일', 176, 152);
  const tw = 176 + ctx.measureText('타임세일').width;
  setFont(ctx, 30, 800, 0); ctx.fillStyle = '#FFFFFF'; ctx.fillText(clipTo(ctx, brand(s), W - tw - 130, 30, 800), tw + 26, 126);
  if (s.period) { setFont(ctx, 26, 800, 0); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(clipTo(ctx, 'OPEN TIME  ' + s.period, W - tw - 130, 26, 800), tw + 26, 168); }

  const pb = 790;
  photo(ctx, img, 60, 290, W - 120, pb - 290, 14, accent, 6, false);
  withRole(ctx, s, 'badge', () => badgePill(ctx, 60, 210, s.badge || '타임세일', red, '#FFFFFF', 26, 24, 52));
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 132, min: 54, wantBase: 924, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 372, r: 82, bg: red, fg: '#FFFFFF', guards: [it.rect], top: 300 });

  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 924, 24);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText(clipTo(ctx, sp, W - 140, 40, 600), 62, 1000 + shift); });
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText('정상가', 60, 1068);
    origLine(ctx, 168, 1068, s.orig, 'rgba(255,255,255,.6)', 46);
  });

  ctx.fillStyle = '#1C1C1C'; roundRect(ctx, 50, 1100, W - 100, 290, 20); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; roundRect(ctx, 50, 1100, W - 100, 290, 20); ctx.stroke();
  ctx.fillStyle = red; roundRect(ctx, 82, 1124, 126, 50, 10); ctx.fill();
  setFont(ctx, 28, 800, 0); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('타임특가', 145, 1150); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 190, 1322, saleText(s), accent, W - 240, 206));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 36, 700), 60, 1452); });

  /* 하단 마퀴 스트라이프 */
  ctx.save(); ctx.beginPath(); ctx.rect(0, 1500, W, 26); ctx.clip();
  ctx.fillStyle = accent; ctx.fillRect(0, 1500, W, 26);
  ctx.fillStyle = '#111111';
  for (let i = -40; i < W + 40; i += 60) { ctx.beginPath(); ctx.moveTo(i, 1526); ctx.lineTo(i + 26, 1500); ctx.lineTo(i + 56, 1500); ctx.lineTo(i + 30, 1526); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  setFont(ctx, 26, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.62)';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 300, 26, 700), 60, 1566);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.42)'; ctx.fillText('체험판 · 비회원', W - 60, 1566); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1566, 26, 'rgba(255,255,255,.75)');
}

/* ══ 대형마트 프로급 · 1+1 좌우분할 ══ */
function L_hm_bogo(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, 16, H);
  setFont(ctx, 30, 800, 1); ctx.fillStyle = accent; ctx.fillText(clipTo(ctx, brand(s), 500, 30, 800), 64, 78);
  const bw = Math.min(300, (s.badge || '1+1').length * 28 + 64);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 64 - bw, 40, s.badge || '1+1', accent, '#FFFFFF', 30, 28, 58));

  const pb = 640;
  photo(ctx, img, 60, 124, W - 120, pb - 124, 24, '#FFFFFF', 8);

  /* 1+1 원형 스티커 */
  ctx.save();
  ctx.translate(162, pb - 46); ctx.rotate(-0.10);
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 94, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = accent; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(0, 0, 83, 0, Math.PI * 2); ctx.stroke();
  setFont(ctx, 66, 800, -4); ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('1+1', 0, -8);
  setFont(ctx, 22, 800, 1); ctx.fillText('하나 더', 0, 42);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 126, min: 54, wantBase: 772, photoBottom: pb, topFloor: 704 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 240, r: 82, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 130 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 772, 22);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(clipTo(ctx, sp, W - 140, 40, 600), 62, 848 + shift); });

  const sale = Number(s.sale) || 0;
  /* 왼쪽 — 개당 체감가 패널 */
  ctx.fillStyle = t.soft; roundRect(ctx, 60, 892, 560, 300, 24); ctx.fill();
  setFont(ctx, 30, 800, 1); ctx.fillStyle = accent; ctx.fillText('1개당 체감가', 90, 950);
  if (sale > 0) {
    const perTxt = won(Math.round(sale / 2)) + '원';
    const ps = fitSize(ctx, perTxt, 500, 118, 56, 800, -3);
    setFont(ctx, ps, 800, -3); ctx.fillStyle = accent; ctx.fillText(perTxt, 88, 1106);
  }
  setFont(ctx, 24, 700, 0); ctx.fillStyle = '#5E626C'; ctx.fillText('2개 함께 담으면 이 가격', 90, 1160);

  /* 오른쪽 — 정상가 취소선 + 판매가 */
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#8B919D'; ctx.fillText('정상가', 658, 980);
    origLine(ctx, 768, 980, s.orig, '#8B919D', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 660, 1166, saleText(s), accent, W - 700, 176));

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 36, 700), 60, 1300); });
  ctx.fillStyle = '#E9E5DD'; ctx.fillRect(60, 1500, W - 120, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6E7482';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1556);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#ABB0BB'; ctx.fillText('체험판 · 비회원', W - 60, 1556); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1556, 26, '#9AA0AC');
}

/* ══ 대형마트 프로급 · 가격 비교표 ══ */
function L_hm_compare(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(56, 52, 10, 116);
  setFont(ctx, 26, 800, 2); ctx.fillStyle = accent; ctx.fillText('PRICE  COMPARE', 86, 86);
  setFont(ctx, 58, 800, -2); ctx.fillStyle = ink; ctx.fillText('가격 비교', 86, 148);
  setFont(ctx, 32, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = '#5B6370';
  ctx.fillText(clipTo(ctx, brand(s), 440, 32, 800), W - 60, 144); ctx.textAlign = 'left';
  withRole(ctx, s, 'badge', () => badgePill(ctx, 86, 186, s.badge || '가격 비교', accent, '#FFFFFF', 26, 24, 52));

  photo(ctx, img, 60, 270, 440, 440, 26, '#FFFFFF', 6);
  const it = itemGuard(ctx, s, { x: 544, maxW: W - 604, start: 96, min: 44, wantBase: 420, topFloor: 300 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: 448, cy: 318, r: 76, bg: accent, fg: '#FFFFFF', guards: [], top: 190 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -2); ctx.fillStyle = ink; ctx.fillText(it.nm, 544, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(clipTo(ctx, sp, W - 604, 38, 600), 546, it.base + 68); });

  const orig = Number(s.orig) || 0, sale = Number(s.sale) || 0;
  const bx = 60, bw = W - 120;
  ctx.fillStyle = '#EEF0F3'; roundRect(ctx, bx, 760, bw, 124, 18); ctx.fill();
  setFont(ctx, 34, 800, 0); ctx.fillStyle = '#6B7280'; ctx.fillText('정상가', bx + 34, 838);
  if (orig > 0) {
    const txt = won(orig) + '원';
    const fs = fitSize(ctx, txt, 560, 74, 36, 800, -2);
    setFont(ctx, fs, 800, -2); ctx.fillStyle = '#6B7280';
    const tw = ctx.measureText(txt).width;
    ctx.textAlign = 'right'; ctx.fillText(txt, bx + bw - 36, 846); ctx.textAlign = 'left';
    ctx.strokeStyle = '#6B7280'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bx + bw - 36 - tw - 2, 846 - fs * 0.34); ctx.lineTo(bx + bw - 34, 846 - fs * 0.34); ctx.stroke();
  } else {
    setFont(ctx, 34, 700, 0); ctx.fillStyle = '#9AA0AC'; ctx.textAlign = 'right'; ctx.fillText('정상가 미입력', bx + bw - 36, 844); ctx.textAlign = 'left';
  }

  ctx.fillStyle = accent; roundRect(ctx, bx, 904, bw, 176, 20); ctx.fill();
  setFont(ctx, 36, 800, 0); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillText('우리 마트가', bx + 34, 1003);
  if (sale > 0) {
    const stxt = won(sale) + '원';
    const ss = fitSize(ctx, stxt, 600, 112, 52, 800, -4);
    setFont(ctx, ss, 800, -4); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'right'; ctx.fillText(stxt, bx + bw - 36, 1044); ctx.textAlign = 'left';
  }

  if (orig > sale && sale > 0) {
    const save = orig - sale, p = pctOff(orig, sale);
    ctx.fillStyle = '#0E7C4A'; roundRect(ctx, bx, 1108, 640, 78, 39); ctx.fill();
    setFont(ctx, 34, 800, 0); ctx.fillStyle = '#FFFFFF';
    ctx.fillText(clipTo(ctx, `정상가 대비 ${won(save)}원 절약 · ${p}% 할인`, 580, 34, 800), bx + 32, 1158);
  } else {
    ctx.fillStyle = t.soft; roundRect(ctx, bx, 1108, 640, 78, 39); ctx.fill();
    setFont(ctx, 32, 800, 0); ctx.fillStyle = accent; ctx.fillText('오늘의 판매가를 확인하세요', bx + 32, 1157);
  }

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 44, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, bw, 44, 700), bx, 1272); });
  const u = unitInfo(s);
  if (u) drawUnitBox(ctx, bx, 1320, bw, 124, u, t.soft, accent, accent, 18);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#8A8F99';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1556);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#A6ACB8'; ctx.fillText('체험판 · 비회원', W - 60, 1556); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1556, 26, '#8A8F99');
}

/* ══ 대형마트 프로급 · MD 추천 카드 ══ */
function L_hm_md(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.10)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF'; roundRect(ctx, 40, 40, W - 80, H - 160, 34); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(180,83,9,.24)'; ctx.lineWidth = 3; roundRect(ctx, 40, 40, W - 80, H - 160, 34); ctx.stroke();

  let cx = 84;
  const chip = (text, fill) => {
    setFont(ctx, 26, 800, 0.5); const tw = ctx.measureText(text).width + 46;
    if (fill) { ctx.fillStyle = fill; roundRect(ctx, cx, 76, tw, 50, 25); ctx.fill(); ctx.fillStyle = '#FFFFFF'; }
    else { ctx.strokeStyle = accent; ctx.lineWidth = 3; roundRect(ctx, cx, 76, tw, 50, 25); ctx.stroke(); ctx.fillStyle = accent; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx + tw / 2, 102); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    cx += tw + 10;
  };
  chip('MD 추천', accent);
  const bchip = s.badge && s.badge !== 'MD 추천' ? s.badge : '산지직송';
  chip(bchip, null);
  chip('오늘입고', null);
  setFont(ctx, 28, 800, 0); ctx.fillStyle = '#8A7B63'; ctx.textAlign = 'right'; ctx.fillText(clipTo(ctx, brand(s), 360, 28, 800), W - 84, 110); ctx.textAlign = 'left';

  const pb = 686;
  photo(ctx, img, 86, 152, W - 172, pb - 152, 24, '#FFFFFF', 10);
  const it = itemGuard(ctx, s, { x: 86, maxW: W - 172, start: 122, min: 52, wantBase: 792, photoBottom: pb, topFloor: pb + 30 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 176, cy: pb - 86, r: 80, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 170 });

  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 86, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  let y = it.base + 70;
  const u = unitInfo(s);
  const sp = s.spec || '';
  if (sp || u) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 0); ctx.fillStyle = '#6E6552'; ctx.fillText(clipTo(ctx, sp, u ? 560 : W - 180, 38, 600), 88, y); });
  if (u) {
    setFont(ctx, 34, 800, 0); ctx.fillStyle = accent; ctx.textAlign = 'right'; ctx.fillText(u.text, W - 86, y); ctx.textAlign = 'left';
  }
  y += 42;
  if (Number(s.orig) > 0) {
    withRole(ctx, s, 'orig', () => {
      setFont(ctx, 30, 700, 0.5); ctx.fillStyle = '#8F8878'; ctx.fillText('정상가', 86, y + 40);
      origLine(ctx, 180, y + 40, s.orig, '#8F8878', 42);
    });
    y += 58;
  }
  const base = Math.min(1310, Math.max(1200, y + 240));
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 84, base, saleText(s), accent, W - 300, 206));

  if (s.note) {
    ctx.fillStyle = t.soft; roundRect(ctx, 80, 1344, W - 160, 112, 18); ctx.fill();
    setFont(ctx, 22, 800, 1); ctx.fillStyle = accent; ctx.fillText('MD 한마디', 108, 1384);
    withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 230, 36, 700), 108, 1432); });
  }
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6E6552';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1548);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#9A9182'; ctx.fillText('체험판 · 비회원', W - 60, 1548); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1548, 26, '#8A8172');
}

/* ══ 대형마트 프로급 · 미니 쇼카드 (가로 1200×800 / 세로 800×1200) ══ */
function L_hm_esl(ctx, W, H, s, img, t) {
  const land = W > H;
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(20,22,28,.14)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);

  const hh = land ? 64 : 70;
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, hh);
  setFont(ctx, land ? 28 : 30, 800, 0); ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clipTo(ctx, brand(s), W * 0.55, land ? 28 : 30, 800), land ? 36 : 34, land ? 44 : 47);
  setFont(ctx, 22, 800, 2); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.86)';
  ctx.fillText('오늘의 특가 · SHELF CARD', W - (land ? 36 : 34), land ? 44 : 47); ctx.textAlign = 'left';

  const u = unitInfo(s);
  if (land) {
    photo(ctx, img, 760, 96, 400, 606, 20, '#FFFFFF', 4, false);
    if (showPct(s)) pctBadge(ctx, s, t, { cx: 1104, cy: 164, r: 64, bg: accent, fg: '#FFFFFF', guards: [], top: 96 });
    withRole(ctx, s, 'badge', () => badgePill(ctx, 40, 84, s.badge || '오늘의 특가', accent, '#FFFFFF', 24, 24, 48));
    const it = itemGuard(ctx, s, { x: 40, maxW: 690, start: 102, min: 46, wantBase: 252, topFloor: 150 });
    withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 40, it.base); });
    boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
    if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 34, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(clipTo(ctx, s.spec, u ? 440 : 680, 34, 600), 42, it.base + 62); });
    if (u) { setFont(ctx, 34, 800, 0); ctx.fillStyle = accent; ctx.textAlign = 'right'; ctx.fillText(u.text, 718, it.base + 62); ctx.textAlign = 'left'; }
    if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
      setFont(ctx, 28, 700, 0.5); ctx.fillStyle = '#8A8F99'; ctx.fillText('정상가', 40, 396);
      origLine(ctx, 136, 396, s.orig, '#8A8F99', 40);
    });
    withRole(ctx, s, 'sale', () => bigPrice(ctx, 36, 560, saleText(s), accent, 690, 170));
    if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 32, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, 680, 32, 700), 40, 646); });
    setFont(ctx, 24, 700, 0); ctx.fillStyle = '#7A808C';
    if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, 600, 24, 700), 40, 746);
    if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#9AA0AC'; ctx.fillText('체험판', W - 36, 746); ctx.textAlign = 'left'; }
    drawFooterNote(ctx, s, W - 36, 746, 22, '#7A808C');
    return;
  }

  /* 세로 800×1200 */
  withRole(ctx, s, 'badge', () => badgePill(ctx, 36, 86, s.badge || '오늘의 특가', accent, '#FFFFFF', 24, 24, 48));
  photo(ctx, img, 36, 148, W - 72, 480, 18, '#FFFFFF', 4, false);
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 96, cy: 206, r: 62, bg: accent, fg: '#FFFFFF', guards: [], top: 150 });
  const it = itemGuard(ctx, s, { x: 36, maxW: W - 72, start: 96, min: 44, wantBase: 744, photoBottom: 628, topFloor: 644 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 36, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 32, 600, 0); ctx.fillStyle = '#6E7482'; ctx.fillText(clipTo(ctx, s.spec, u ? 440 : W - 72, 32, 600), 38, it.base + 58); });
  if (u) {
    const uw = 240, ux = W - 36 - uw, uy = it.base + 14;
    ctx.fillStyle = t.soft; roundRect(ctx, ux, uy, uw, 52, 12); ctx.fill();
    setFont(ctx, 28, 800, 0); ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(clipTo(ctx, u.text, uw - 20, 28, 800), ux + uw / 2, uy + 27);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 28, 700, 0.5); ctx.fillStyle = '#8A8F99'; ctx.fillText('정상가', 38, it.base + 108);
    origLine(ctx, 136, it.base + 108, s.orig, '#8A8F99', 38);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 34, 1042, saleText(s), accent, W - 80, 176));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 30, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 80, 30, 700), 38, 1112); });
  setFont(ctx, 22, 700, 0); ctx.fillStyle = '#7A808C';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 200, 22, 700), 38, 1170);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#9AA0AC'; ctx.fillText('체험판', W - 36, 1170); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 36, 1170, 20, '#7A808C');
}

/* ══ 대형마트 프로급 · 엔드캡 대형 가격표 ══ */
function L_hm_endcap(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink, red = t.bg;
  ctx.fillStyle = red; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 92);
  setFont(ctx, 40, 800, 2); ctx.fillStyle = '#141414'; ctx.fillText('END CAP · 엔드캡 특가', 60, 62);
  setFont(ctx, 24, 800, 1); ctx.textAlign = 'right'; ctx.fillStyle = '#141414'; ctx.fillText('매대 끝 대형 가격표', W - 60, 60); ctx.textAlign = 'left';

  setFont(ctx, 40, 800, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, brand(s), 620, 40, 800), 60, 168);
  const bw = Math.min(360, (s.badge || '엔드캡 특가').length * 26 + 58);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 122, s.badge || '엔드캡 특가', accent, '#141414', 27, 26, 54));

  const pb = 800;
  photo(ctx, img, 60, 210, W - 120, pb - 210, 24, '#FFFFFF', 10);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 146, min: 58, wantBase: 946, photoBottom: pb, topFloor: pb + 36 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 306, r: 86, bg: accent, fg: '#141414', guards: [it.rect], top: 220 });

  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 946, 24);
  const u = unitInfo(s);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 42, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 42, 600), 62, belowItem(it, 12, 42, 1022) + shift); });
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText('정상가', 60, 1092);
    origLine(ctx, 172, 1092, s.orig, 'rgba(255,255,255,.8)', 46);
  });
  if (u) drawUnitBox(ctx, W - 400, 1044, 340, 88, u, accent, '#141414', 'rgba(20,20,20,.72)', 14);

  let ecPsize = 280;
  withRole(ctx, s, 'sale', () => { const pr = bigPrice(ctx, 58, 1400, saleText(s), accent, W - 120, 280); ecPsize = pr.size; });
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, belowPrice(1400, ecPsize, 1500, 8, 34)); });

  ctx.fillStyle = accent; ctx.fillRect(0, H - 76, W, 76);
  setFont(ctx, 28, 800, 0); ctx.fillStyle = '#141414';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 300, 28, 800), 60, H - 27);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#3A2A00'; ctx.fillText('체험판 · 비회원', W - 60, H - 27); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, H - 27, 26, '#141414');
}

/* ══ 추천 · 오늘의 추천 Pick ══ */
function L_pick_today(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.10)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF'; roundRect(ctx, 44, 44, W - 88, H - 88, 34); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(217,119,6,.35)'; ctx.lineWidth = 3; roundRect(ctx, 44, 44, W - 88, H - 88, 34); ctx.stroke();

  setFont(ctx, 24, 800, 5); ctx.fillStyle = accent; ctx.fillText("TODAY'S PICK", 90, 108);
  withRole(ctx, s, 'badge', () => badgePill(ctx, 88, 126, s.badge || '오늘의 추천', accent, '#FFFFFF', 30, 28, 58));
  setFont(ctx, 28, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = '#8A7B63';
  ctx.fillText(clipTo(ctx, brand(s), 400, 28, 800), W - 90, 160); ctx.textAlign = 'left';

  /* 엄지척 벡터 (자체 드로잉) */
  ctx.save(); ctx.translate(W - 116, 196); ctx.rotate(0.12);
  ctx.fillStyle = t.soft; ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  rr_s(ctx, -30, -4, 46, 36, 10); ctx.fill();
  rr_s(ctx, -34, -36, 18, 36, 9); ctx.fill();
  ctx.fillStyle = t.soft;
  rr_s(ctx, 4, -4, 16, 30, 4); ctx.fill();
  ctx.restore();

  const pb = 684;
  photo(ctx, img, 90, 212, W - 180, pb - 212, 26, '#FFFFFF', 10);
  const it = itemGuard(ctx, s, { x: 90, maxW: W - 180, start: 122, min: 52, wantBase: 794, photoBottom: pb, topFloor: pb + 30 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 176, cy: pb - 86, r: 80, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 230 });

  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 90, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const u = unitInfo(s);
  let y = it.base + 70;
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 0); ctx.fillStyle = '#6E6552'; ctx.fillText(clipTo(ctx, s.spec, W - 200, 38, 600), 92, y); });
  if (u) {
    y += 14;
    ctx.fillStyle = t.soft; roundRect(ctx, 90, y, 420, 60, 14); ctx.fill();
    setFont(ctx, 34, 800, 0); ctx.fillStyle = accent; ctx.fillText(u.text, 114, y + 42);
    y += 60;
  }
  if (Number(s.orig) > 0) {
    withRole(ctx, s, 'orig', () => {
      setFont(ctx, 30, 700, 0.5); ctx.fillStyle = '#8F8878'; ctx.fillText('정상가', 92, y + 52);
      origLine(ctx, 188, y + 52, s.orig, '#8F8878', 42);
    });
  }
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 88, 1310, saleText(s), accent, W - 300, 206));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 40, 700, 0); ctx.fillStyle = '#5B4D3A'; ctx.fillText(clipTo(ctx, s.note, W - 220, 40, 700), 92, 1400); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6E6552';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 90, 1524);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#9A9182'; ctx.fillText('체험판 · 비회원', W - 90, 1524); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 90, 1524, 26, '#8A8172');
}
/* 작은 라운드 사각형 (pick_today 아이콘용) */
function rr_s(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/* ══ 업종·시즌 · 정육 등급·부위 ══ */
function L_meat_grade(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 120);
  setFont(ctx, 22, 800, 5); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText('PREMIUM CUT  ·  정육', 60, 46);
  setFont(ctx, 36, 800, 0); ctx.fillStyle = '#FFFFFF'; ctx.fillText(clipTo(ctx, brand(s), 560, 36, 800), 60, 100);
  const bw = Math.min(340, (s.badge || '오늘 손질').length * 26 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 40, s.badge || '오늘 손질', '#FFFFFF', accent, 26, 24, 52));

  const pb = 700;
  photo(ctx, img, 60, 150, W - 120, pb - 150, 18, '#FFFFFF', 8);
  const parts = specParts(s), u = unitInfo(s);
  const grade = parts.grade || '엄선';

  /* 등급 방패 — 품목명을 가리지 않게 사진 안쪽 위로 */
  ctx.save(); ctx.translate(152, pb - 76);
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = accent;
  const sw = 140, sh = 168;
  ctx.beginPath();
  ctx.moveTo(0, -sh / 2); ctx.lineTo(sw / 2, -sh * 0.34); ctx.lineTo(sw / 2, sh * 0.10);
  ctx.quadraticCurveTo(sw * 0.46, sh * 0.38, 0, sh / 2); ctx.quadraticCurveTo(-sw * 0.46, sh * 0.38, -sw / 2, sh * 0.10);
  ctx.lineTo(-sw / 2, -sh * 0.34); ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  setFont(ctx, 16, 800, 2); ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillText('등급', 0, -40);
  const gs = fitSize(ctx, grade, sw - 26, 42, 18, 800, -1);
  setFont(ctx, gs, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText(grade, 0, 4);
  setFont(ctx, 13, 800, 2); ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillText('PREMIUM', 0, 48);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 128, min: 54, wantBase: 836, photoBottom: pb, topFloor: pb + 50 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 242, r: 84, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 160 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 836, 22);
  const sp = s.spec || [parts.grade, parts.origin, parts.size].filter(Boolean).join(' · ');
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#6B5A5E'; ctx.fillText(clipTo(ctx, sp, W - 140, 40, 600), 62, 898 + shift); });

  /* 단위가격 박스 + 냉장·당일손질 박스 */
  if (u) drawUnitBox(ctx, 60, 940, 540, 116, u, '#FFFFFF', accent, accent, 16);
  else {
    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, 60, 940, 540, 116, 16); ctx.fill();
    setFont(ctx, 24, 800, 1); ctx.fillStyle = accent; ctx.fillText('규격 · 원산지', 88, 986);
    setFont(ctx, 40, 800, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, parts.size || parts.origin || '정육', 480, 40, 800), 88, 1032);
  }
  ctx.fillStyle = t.soft; roundRect(ctx, 630, 940, 510, 116, 16); ctx.fill();
  setFont(ctx, 24, 800, 1); ctx.fillStyle = accent; ctx.fillText('보관 · 손질', 658, 986);
  setFont(ctx, 40, 800, 0); ctx.fillStyle = ink; ctx.fillText('냉장 · 당일손질', 658, 1032);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#8A7A7E'; ctx.fillText('정상가', 60, 1114);
    origLine(ctx, 172, 1114, s.orig, '#8A7A7E', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, 1408, saleText(s), accent, W - 140, 206));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1492); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#8A7A7E';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1560);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#A99A9D'; ctx.fillText('체험판 · 비회원', W - 60, 1560); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1560, 26, '#8A7A7E');
}

/* ══ 업종·시즌 · 수산 당일경매 ══ */
function L_fish_auction(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 118);
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    const yy = 80 + k * 20;
    ctx.moveTo(0, yy);
    for (let x = 0; x < W; x += 40) ctx.quadraticCurveTo(x + 20, yy - 12, x + 40, yy);
    ctx.stroke();
  }
  setFont(ctx, 22, 800, 5); ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillText('FRESH SEAFOOD  ·  당일 경매', 60, 46);
  setFont(ctx, 42, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText(clipTo(ctx, brand(s), 580, 42, 800), 60, 98);
  const bw = Math.min(300, (s.badge || '당일 경매').length * 26 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 34, s.badge || '당일 경매', '#FFFFFF', accent, 26, 24, 52));

  const pb = 720;
  photo(ctx, img, 60, 148, W - 120, pb - 148, 26, '#FFFFFF', 10);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 130, min: 54, wantBase: 830, photoBottom: pb, topFloor: pb + 34 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 244, r: 84, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 160 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 830, 24);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#4E6B72'; ctx.fillText(clipTo(ctx, sp, W - 140, 40, 600), 62, 900 + shift); });

  const chips = ['회', '구이', '탕'];
  chips.forEach((c, i) => {
    const cx = 112 + i * 128, cy = 1016;
    ctx.fillStyle = i === 0 ? accent : '#FFFFFF';
    ctx.beginPath(); ctx.arc(cx, cy, 50, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 50, 0, Math.PI * 2); ctx.stroke();
    setFont(ctx, 34, 800, 0); ctx.fillStyle = i === 0 ? '#FFFFFF' : accent;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c, cx, cy + 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  });

  const u = unitInfo(s);
  if (u) drawUnitBox(ctx, 660, 954, 480, 116, u, '#FFFFFF', accent, accent, 16);
  else {
    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, 660, 954, 480, 116, 16); ctx.fill();
    setFont(ctx, 24, 800, 1); ctx.fillStyle = accent; ctx.fillText('오늘 들어온', 688, 1000);
    setFont(ctx, 40, 800, 0); ctx.fillStyle = ink; ctx.fillText('신선 수산 · 선별', 688, 1046);
  }
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#5E7A80'; ctx.fillText('정상가', 60, 1126);
    origLine(ctx, 172, 1126, s.orig, '#5E7A80', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, 1416, saleText(s), accent, W - 140, 206));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1494); });
  ctx.fillStyle = 'rgba(14,116,144,.2)'; ctx.fillRect(60, 1520, W - 120, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#5E7A80';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1562);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#8FAAB0'; ctx.fillText('체험판 · 비회원', W - 60, 1562); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1562, 26, '#5E7A80');
}

/* ══ 업종·시즌 · 청과 당도 브릭스 ══ */
function L_fruit_brix(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 12);
  leaf(ctx, 62, 36, 24, accent, 0.35);
  setFont(ctx, 36, 800, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, brand(s), 520, 36, 800), 110, 76);
  const bw = Math.min(340, (s.badge || '당도 선별').length * 26 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 40, s.badge || '당도 선별', accent, '#FFFFFF', 26, 24, 52));
  setFont(ctx, 24, 800, 3); ctx.fillStyle = accent; ctx.fillText('산지 직송 · 제철 청과', 62, 112);

  const pb = 640;
  photo(ctx, img, 60, 132, W - 120, pb - 132, 24, '#FFFFFF', 10);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 126, min: 54, wantBase: 748, photoBottom: pb, topFloor: pb + 32 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 226, r: 82, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 146 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 748, 22);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#4E6B4A'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 40, 600), 62, 822 + shift); });

  /* 당도 게이지 */
  const parts = specParts(s), u = unitInfo(s);
  const noteTxt = String(s.note || '');
  const bm = (String(s.spec || '') + ' ' + noteTxt).match(/(\d+(?:\.\d+)?)\s*(?:°|도)?\s*(?:brix|브릭스)/i) || noteTxt.match(/당도\s*(\d+(?:\.\d+)?)/);
  const by = 874, bh = 118;
  ctx.fillStyle = t.soft; roundRect(ctx, 60, by, W - 120, bh, 18); ctx.fill();
  setFont(ctx, 30, 800, 0); ctx.fillStyle = accent; ctx.fillText('당도', 88, by + 68);
  const gx = 190, gw = 610, gy = by + 46, gh = 24;
  ctx.fillStyle = '#FFFFFF'; roundRect(ctx, gx, gy, gw, gh, 12); ctx.fill();
  const g = ctx.createLinearGradient(gx, 0, gx + gw, 0); g.addColorStop(0, '#A7F3D0'); g.addColorStop(0.6, '#34D399'); g.addColorStop(1, accent);
  ctx.fillStyle = g; roundRect(ctx, gx, gy, gw * 0.82, gh, 12); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(gx + gw * 0.82, gy + gh / 2, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(gx + gw * 0.82, gy + gh / 2, 17, 0, Math.PI * 2); ctx.stroke();
  setFont(ctx, 22, 800, 0); ctx.fillStyle = '#5E7A58'; ctx.fillText('0', gx, by + 106);
  ctx.textAlign = 'right'; ctx.fillText('16', gx + gw, by + 106); ctx.textAlign = 'left';
  setFont(ctx, 28, 800, 0); ctx.fillStyle = accent; ctx.textAlign = 'right';
  ctx.fillText(bm ? `당도 ${bm[1]}° Brix` : 'BRIX 선별', W - 88, by + 70); ctx.textAlign = 'left';

  let y = by + bh + 18;
  if (u) drawUnitBox(ctx, 60, y, 540, 106, u, '#FFFFFF', accent, accent, 16);
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    const ox = u ? 660 : 60;
    const oy = u ? y + 68 : y + 46;
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#7E8C7A'; ctx.fillText('정상가', ox, oy);
    origLine(ctx, ox + 112, oy, s.orig, '#7E8C7A', 44);
  });
  y += 124;
  const base = Math.min(1420, y + 250);
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, base, saleText(s), accent, W - 140, 210));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1486); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#7E8C7A';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1558);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#93A290'; ctx.fillText('체험판 · 비회원', W - 60, 1558); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1558, 26, '#7E8C7A');
}

/* ══ 업종·시즌 · 베이커리 갓 구운 ══ */
function L_bakery_deli(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFFAF0'; roundRect(ctx, 34, 34, W - 68, H - 68, 26); ctx.fill();
  ctx.strokeStyle = 'rgba(139,69,19,.35)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); roundRect(ctx, 52, 52, W - 104, H - 104, 18); ctx.stroke(); ctx.setLineDash([]);

  setFont(ctx, 36, 800, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, brand(s), 560, 36, 800), 88, 112);
  withRole(ctx, s, 'badge', () => badgePill(ctx, 86, 136, s.badge || '갓 구운', accent, '#FFFFFF', 26, 24, 52));

  /* JUST BAKED 스탬프 */
  ctx.save(); ctx.translate(W - 168, 156); ctx.rotate(0.12);
  ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  setFont(ctx, 19, 800, 2); ctx.fillStyle = accent; ctx.fillText('JUST BAKED', 0, -32);
  setFont(ctx, 30, 800, -0.5); ctx.fillText('갓 구운', 0, 4);
  setFont(ctx, 17, 800, 1); ctx.fillText('FRESH DAILY', 0, 40);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  const pb = 690;
  photo(ctx, img, 86, 216, W - 172, pb - 216, 22, '#FFFFFF', 8);
  const it = itemGuard(ctx, s, { x: 86, maxW: W - 172, start: 124, min: 54, wantBase: 800, photoBottom: pb, topFloor: pb + 30 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 176, cy: 290, r: 80, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 220 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 86, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 800, 20);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 0); ctx.fillStyle = '#6E5A44'; ctx.fillText(clipTo(ctx, sp, W - 180, 38, 600), 88, 876 + shift); });

  /* 오늘 구운 시간 */
  const ty = 910, th = 104;
  ctx.fillStyle = t.soft; roundRect(ctx, 86, ty, W - 172, th, 18); ctx.fill();
  const cx = 146, cy = ty + th / 2, r = 30;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#141414'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 16); ctx.moveTo(cx, cy); ctx.lineTo(cx + 12, cy + 7); ctx.stroke();
  setFont(ctx, 24, 800, 0); ctx.fillStyle = accent; ctx.fillText('오늘 구운 시간', 194, ty + 42);
  setFont(ctx, 36, 800, 0); ctx.fillStyle = ink;
  ctx.fillText(clipTo(ctx, s.period || '매일 2회 갓 구워냅니다', W - 320, 36, 800), 194, ty + 84);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#8A7A66'; ctx.fillText('정상가', 86, 1076);
    origLine(ctx, 198, 1076, s.orig, '#8A7A66', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 82, 1352, saleText(s), accent, W - 190, 206));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 180, 34, 700), 86, 1446); });
  ctx.fillStyle = 'rgba(139,69,19,.22)'; ctx.fillRect(86, 1492, W - 172, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#7A6A58';
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#A09484'; ctx.fillText('체험판 · 비회원', W - 86, 1540); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 86, 1540, 26, '#7A6A58');
  setFont(ctx, 26, 800, 1); ctx.fillStyle = accent; ctx.fillText('BAKERY · DELI', 86, 1540);
}

/* ══ 업종·시즌 · 가공·음료 박스 묶음 ══ */
function L_drink_box(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 12);
  setFont(ctx, 34, 800, 0); ctx.fillStyle = accent; ctx.fillText(clipTo(ctx, brand(s), 560, 34, 800), 60, 78);
  const bw = Math.min(340, (s.badge || '박스 특가').length * 26 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 40, s.badge || '박스 특가', accent, '#FFFFFF', 26, 24, 52));

  const pb = 640;
  photo(ctx, img, 60, 118, W - 120, pb - 118, 22, '#FFFFFF', 8);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 124, min: 54, wantBase: 744, photoBottom: pb, topFloor: pb + 30 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 216, r: 82, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 140 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 744, 22);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#4A5B82'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 40, 600), 62, belowItem(it, 12, 40, 818) + shift); });

  const a = parseAmount(s.spec || '');
  const sale = Number(s.sale) || 0;
  let count = 0;
  if (a) { count = a.count >= 2 ? a.count : (a.mult > 1 ? a.mult : 0); }

  /* 박스 구성 칸 */
  ctx.fillStyle = t.soft; roundRect(ctx, 60, 870, 540, 142, 20); ctx.fill();
  setFont(ctx, 24, 800, 0.5); ctx.fillStyle = accent; ctx.fillText('박스 · 묶음 구성', 88, 916);
  const boxTxt = s.spec || '박스 단위 묶음';
  const bs = fitSize(ctx, boxTxt, 484, 44, 24, 800, -0.5);
  setFont(ctx, bs, 800, -0.5); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, boxTxt, 484, bs, 800), 88, 978);

  /* 개당 체감가 칸 */
  ctx.fillStyle = accent; roundRect(ctx, 630, 870, 510, 142, 20); ctx.fill();
  setFont(ctx, 24, 800, 0.5); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText(count >= 2 ? '개당 체감가' : '묶음 판매가', 658, 916);
  const perTxt = count >= 2 && sale > 0 ? won(Math.round(sale / count)) + '원' : saleText(s) + '원';
  const ps = fitSize(ctx, perTxt, 454, 64, 28, 800, -2);
  setFont(ctx, ps, 800, -2); ctx.fillStyle = '#FFFFFF'; ctx.fillText(perTxt, 658, 986);

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#7A86A0'; ctx.fillText('정상가', 60, 1074);
    origLine(ctx, 172, 1074, s.orig, '#7A86A0', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, 1344, saleText(s), accent, W - 140, 206));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1440); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#7A86A0';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1556);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#94A0BA'; ctx.fillText('체험판 · 비회원', W - 60, 1556); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1556, 26, '#7A86A0');
}

/* ══ 업종·시즌 · 생활용품 대용량 리필 ══ */
function L_refill_large(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 116);
  setFont(ctx, 22, 800, 5); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText('REFILL  ·  BULK  SIZE', 60, 46);
  setFont(ctx, 44, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText('대용량 리필', 60, 98);
  setFont(ctx, 32, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clipTo(ctx, brand(s), 420, 32, 800), W - 60, 94); ctx.textAlign = 'left';
  const bw = Math.min(320, (s.badge || '대용량 리필').length * 24 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 64, s.badge || '대용량 리필', t.bg, accent, 22, 22, 46));

  const pb = 690;
  photo(ctx, img, 60, 146, W - 120, pb - 146, 22, '#FFFFFF', 10);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 124, min: 54, wantBase: 800, photoBottom: pb, topFloor: pb + 32 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 244, r: 82, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 160 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 800, 22);
  if (s.spec) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#3E6258'; ctx.fillText(clipTo(ctx, s.spec, W - 140, 40, 600), 62, belowItem(it, 12, 40, 876) + shift); });

  const u = unitInfo(s);
  const hy = 920, hh = 138;
  ctx.fillStyle = accent; roundRect(ctx, 60, hy, W - 120, hh, 20); ctx.fill();
  setFont(ctx, 28, 800, 1); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText('단위가격', 92, hy + 52);
  setFont(ctx, 62, 800, -2); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'right';
  ctx.fillText(clipTo(ctx, u ? u.text : (s.spec || '대용량 리필'), W - 190, 62, 800), W - 92, hy + 92); ctx.textAlign = 'left';

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#6A877D'; ctx.fillText('정상가', 60, 1126);
    origLine(ctx, 172, 1126, s.orig, '#6A877D', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, 1418, saleText(s), accent, W - 140, 206));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 34, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 34, 700), 60, 1494); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6A877D';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1560);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#8AA69D'; ctx.fillText('체험판 · 비회원', W - 60, 1560); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1560, 26, '#6A877D');
}

/* ══ 업종·시즌 · 마감 떨이 노란딱지 ══ */
function L_dusk_sticker(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, t.bg); g.addColorStop(0.68, t.bg); g.addColorStop(1, '#3B2A1C');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,190,80,.16)'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.88, 240, 0, Math.PI * 2); ctx.fill();

  setFont(ctx, 22, 800, 5); ctx.fillStyle = accent; ctx.fillText('DUSK  CLEARANCE', 60, 62);
  setFont(ctx, 48, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText('해질녘 마감특가', 60, 124);
  setFont(ctx, 28, 800, 0); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.72)';
  ctx.fillText(clipTo(ctx, brand(s), 360, 28, 800), W - 60, 120); ctx.textAlign = 'left';

  const pb = 690;
  photo(ctx, img, 60, 150, W - 120, pb - 150, 20, 'rgba(255,255,255,.25)', 4);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 124, min: 54, wantBase: 800, photoBottom: pb, topFloor: pb + 32 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 244, r: 82, bg: accent, fg: '#141414', guards: [it.rect], top: 160 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 800, 22);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 0); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(clipTo(ctx, sp, W - 140, 38, 600), 62, belowItem(it, 12, 38, 876) + shift); });

  /* 노란 딱지 */
  ctx.save();
  ctx.translate(W / 2, 1204); ctx.rotate(-0.045);
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  ctx.fillStyle = accent; roundRect(ctx, -426, -148, 852, 296, 16); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#141414'; ctx.lineWidth = 6; roundRect(ctx, -406, -128, 812, 256, 10); ctx.setLineDash([16, 12]); ctx.stroke(); ctx.setLineDash([]);
  /* 마스킹 테이프 */
  ctx.save(); ctx.translate(-352, -150); ctx.rotate(-0.32); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-68, -22, 136, 44); ctx.restore();

  setFont(ctx, 34, 800, 3); ctx.fillStyle = '#141414'; ctx.fillText('오늘 떨이', -382, -84);
  if (Number(s.orig) > 0) {
    const ot = '정상가 ' + won(s.orig) + '원';
    setFont(ctx, 30, 700, 0); const ow = ctx.measureText(ot).width;
    ctx.fillStyle = 'rgba(20,20,20,.62)'; ctx.textAlign = 'right'; ctx.fillText(ot, 382, -84); ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(20,20,20,.62)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(382 - ow - 2, -84 - 10); ctx.lineTo(384, -84 - 10); ctx.stroke();
  }
  withRole(ctx, s, 'sale', () => bigPrice(ctx, -384, 94, saleText(s), '#141414', 760, 200));
  ctx.fillStyle = '#E11D2E'; roundRect(ctx, 248, 30, 166, 56, 28); ctx.fill();
  setFont(ctx, 24, 800, 0); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('한정수량', 331, 59); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.restore();

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = '#FFFFFF'; ctx.fillText(clipTo(ctx, s.note, W - 140, 36, 700), 60, 1432); });
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(60, 1500, W - 120, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.68)';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1558);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillText('체험판 · 비회원', W - 60, 1558); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1558, 26, 'rgba(255,255,255,.75)');
}

/* ══ 업종·시즌 · 명절 선물세트 (네이비·골드) ══ */
function L_gift_premium(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink, navy = t.bg;
  ctx.fillStyle = navy; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, 420, 100, W / 2, 620, 1000);
  g.addColorStop(0, 'rgba(212,175,55,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(212,175,55,.75)'; ctx.lineWidth = 3; ctx.strokeRect(30.5, 30.5, W - 61, H - 61);
  ctx.strokeStyle = 'rgba(212,175,55,.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(46.5, 46.5, W - 93, H - 93);

  ctx.textAlign = 'center'; setFont(ctx, 22, 800, 7); ctx.fillStyle = accent; ctx.fillText('PREMIUM  GIFT  SET', W / 2, 100);
  setFont(ctx, 52, 800, -1); ctx.fillStyle = '#FFFFFF'; ctx.fillText('명절 선물세트', W / 2, 166); ctx.textAlign = 'left';

  setFont(ctx, 28, 800, 1); ctx.fillStyle = accent; ctx.fillText(clipTo(ctx, brand(s), 420, 28, 800), 70, 224);
  const bw = Math.min(320, (s.badge || '선물세트').length * 26 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 70 - bw, 190, s.badge || '선물세트', accent, navy, 26, 24, 52));

  const pb = 760;
  photo(ctx, img, 90, 240, W - 180, pb - 240, 8, accent, 5, false);
  /* 리본 보우 (자체 벡터) */
  ctx.save(); ctx.translate(W - 160, 282); ctx.rotate(-0.12);
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.ellipse(-38, 0, 42, 26, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(38, 0, 42, 26, 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8A6A10';
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  poly(ctx, [[-10, 12], [-44, 70], [-20, 60], [-8, 76], [4, 16]]); ctx.fill();
  poly(ctx, [[10, 12], [44, 70], [20, 60], [8, 76], [-4, 16]]); ctx.fill();
  ctx.restore();

  const it = itemGuard(ctx, s, { x: 90, maxW: W - 180, start: 126, min: 54, wantBase: 880, photoBottom: pb, topFloor: pb + 32 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 180, cy: pb - 80, r: 80, bg: accent, fg: '#0B1B3A', guards: [it.rect], top: 260 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 90, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 880, 22);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 38, 600, 0); ctx.fillStyle = 'rgba(212,175,55,.9)'; ctx.fillText(clipTo(ctx, sp, W - 180, 38, 600), 92, belowItem(it, 12, 38, 956) + shift); });

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText('정상가', 90, 1032);
    origLine(ctx, 202, 1032, s.orig, 'rgba(255,255,255,.6)', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 88, 1340, saleText(s), accent, W - 190, 210));
  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillText(clipTo(ctx, s.note, W - 180, 36, 700), 90, 1440); });

  ctx.fillStyle = 'rgba(212,175,55,.35)'; ctx.fillRect(90, 1494, W - 180, 2);
  setFont(ctx, 28, 700, 0); ctx.fillStyle = accent;
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 360, 28, 700), 90, 1546);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(212,175,55,.6)'; ctx.fillText('체험판 · 비회원', W - 90, 1546); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 90, 1546, 26, accent);
}

/* ══ 업종·시즌 · 오픈·재고정리 ══ */
function L_open_clearance(ctx, W, H, s, img, t) {
  const accent = t.accent, ink = t.ink;
  ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
  const hazard = (y, h) => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip();
    ctx.fillStyle = accent; ctx.fillRect(0, y, W, h);
    ctx.fillStyle = '#FFD400';
    for (let i = -h; i < W + h; i += 90) {
      ctx.beginPath(); ctx.moveTo(i, y + h); ctx.lineTo(i + h, y); ctx.lineTo(i + h + 40, y); ctx.lineTo(i + 40, y + h); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
  hazard(0, 68); hazard(H - 68, 68);

  setFont(ctx, 32, 800, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, brand(s), 560, 32, 800), 60, 140);
  const bw = Math.min(320, (s.badge || '재고정리').length * 26 + 60);
  withRole(ctx, s, 'badge', () => badgePill(ctx, W - 62 - bw, 100, s.badge || '재고정리', accent, '#FFFFFF', 26, 24, 52));
  const ts = fitSize(ctx, '재고정리 특가', W - 120, 96, 48, 800, -4);
  setFont(ctx, ts, 800, -4); ctx.fillStyle = accent; ctx.fillText('재고정리 특가', 60, 252);

  const pb = 760;
  photo(ctx, img, 60, 292, W - 120, pb - 292, 16, '#FFFFFF', 8);
  const it = itemGuard(ctx, s, { x: 60, maxW: W - 130, start: 126, min: 54, wantBase: 868, photoBottom: pb, topFloor: pb + 32 });
  if (showPct(s)) pctBadge(ctx, s, t, { cx: W - 172, cy: 380, r: 82, bg: accent, fg: '#FFFFFF', guards: [it.rect], top: 300 });
  withRole(ctx, s, 'item', () => { setFont(ctx, it.size, 800, -3); ctx.fillStyle = ink; ctx.fillText(it.nm, 60, it.base); });
  boxAdd('item', it.rect.l, it.rect.t, it.rect.r, it.rect.b);
  const shift = Math.min(it.base - 868, 22);
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => { setFont(ctx, 40, 600, 0); ctx.fillStyle = '#5A4A32'; ctx.fillText(clipTo(ctx, sp, W - 140, 40, 600), 62, 944 + shift); });

  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    setFont(ctx, 32, 700, 0.5); ctx.fillStyle = '#8A7A5A'; ctx.fillText('정상가', 60, 1020);
    origLine(ctx, 172, 1020, s.orig, '#8A7A5A', 46);
  });
  withRole(ctx, s, 'sale', () => bigPrice(ctx, 60, 1296, saleText(s), accent, W - 140, 214));
  ctx.fillStyle = ink; roundRect(ctx, 60, 1336, 540, 58, 29); ctx.fill();
  setFont(ctx, 28, 800, 0.5); ctx.fillStyle = '#FFD400'; ctx.fillText('수량 한정 · 조기 품절', 92, 1374);

  if (s.note) withRole(ctx, s, 'note', () => { setFont(ctx, 36, 700, 0); ctx.fillStyle = ink; ctx.fillText(clipTo(ctx, s.note, W - 140, 36, 700), 60, 1444); });
  setFont(ctx, 28, 700, 0); ctx.fillStyle = '#6E5E3E';
  if (s.period) ctx.fillText(clipTo(ctx, `판매기간 ${s.period}`, W - 340, 28, 700), 60, 1500);
  if (s.trial) { ctx.textAlign = 'right'; ctx.fillStyle = '#8A7A5A'; ctx.fillText('체험판 · 비회원', W - 60, 1500); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 60, 1500, 26, '#6E5E3E');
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
  /* v3.7.9 — 행사명(evname) · 시간(evwhen) · 안내(evnote) 각각 개별 역할로 기록·이동 */
  const y1 = top + (note ? 56 : 58);
  let x = 60;
  if (name) {
    withRole(ctx, s, 'evname', () => {
      const ns = fitSize(ctx, name, W - 120, 40, 22, 800, -0.5);
      setFont(ctx, ns, 800, -0.5);
      ctx.fillStyle = fg; ctx.textAlign = 'left';
      const disp = clipTo(ctx, name, W - 120, ns, 800);
      ctx.fillText(disp, 60, y1);
      x = 60 + ctx.measureText(disp).width;
    });
  }
  if (when) {
    const wx = name ? x + 30 : 60;
    if (name) {
      ctx.save(); ctx.fillStyle = fg; ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.arc(x + 15, y1 - 12, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    withRole(ctx, s, 'evwhen', () => {
      const ws = fitSize(ctx, when, Math.max(120, W - wx - 60), 30, 18, 700, 0);
      setFont(ctx, ws, 700, 0);
      ctx.fillStyle = fg; ctx.textAlign = 'left';
      ctx.fillText(clipTo(ctx, when, Math.max(120, W - wx - 60), ws, 700), wx, y1 - 4);
    });
  }
  if (note) {
    withRole(ctx, s, 'evnote', () => {
      setFont(ctx, 26, 700, 0);
      ctx.globalAlpha = 0.92; ctx.fillStyle = fg; ctx.textAlign = 'left';
      ctx.fillText(clipTo(ctx, note, W - 120, 26, 700), 60, top + 104);
      ctx.globalAlpha = 1;
    });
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

/* ══ v3.5 · 프레임 틀 — 테두리(테두리 10 · 계절 4 · 기념일 23), 중앙 안전 영역 70% × 68.75% ══
   안전 영역: 가로 180~1020 / 세로 250~1350 (1200×1600 기준). 글자·사진은 이 안에만 그린다. */
function framePriceMetrics(ctx, text, maxW, start, min) {
  let size = start;
  const fit = () => {
    setFont(ctx, size, 800, -6);
    const w = ctx.measureText(text).width;
    setFont(ctx, Math.round(size * 0.42), 800, -1);
    const uw = ctx.measureText('원').width;
    return { w, uw };
  };
  let m = fit();
  while (size > min && m.w + 12 + m.uw > maxW) { size -= 4; m = fit(); }
  return { size, total: m.w + 12 + m.uw };
}
function cutText(ctx, text, maxW) {
  let t = String(text || '');
  if (ctx.measureText(t).width <= maxW) return t;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

/* ══ v3.6 · 무지·외각(사진 칸 없음) 글자 전용 레이아웃 — L_frame 의 plain 분기 ══
 *  · 가운데 사진 액자·자리표시 박스(빈 회색/점선 박스)를 절대 그리지 않는다.
 *  · 글자를 더 크게(품목명 최대 156·판매가 최대 268) 안전 영역 안에서 세로 가운데 정렬.
 *  · 값이 빈 항목은 '오늘의 특가'·'—' 같은 대체 문구 없이 아예 그리지 않는다 → 손글씨 빈 용지.
 *  · s.handwrite = true 이면 외각만 남기고 아무 글자도 그리지 않는다. */
function plainLineBlock(ctx, s, o) {
  /* o: { kind, role, cx, text, size, min, weight, track, color, maxW, gap } */
  let M = null;
  const lim = o.maxW || 780;
  const measure = () => {
    withRole(ctx, s, o.role, () => {
      const ts = String(o.text || '');
      const size = fitSize(ctx, ts, lim, o.size, o.min, o.weight, o.track);
      setFont(ctx, size, o.weight, o.track);
      let disp = ts;
      if (ctx.measureText(disp).width > lim) disp = cutText(ctx, disp, lim);
      const m = ctx.measureText(disp);
      const asc = (m && Number(m.actualBoundingBoxAscent)) || size * 0.82;
      const desc = (m && Number(m.actualBoundingBoxDescent)) || size * 0.2;
      M = { size, disp, w: m.width, asc, desc, h: Math.max(asc + desc, size * 0.96) };
    });
    return M.h;
  };
  const draw = (top) => {
    withRole(ctx, s, o.role, () => {
      setFont(ctx, M.size, o.weight, o.track);
      ctx.fillStyle = o.color;
      ctx.textAlign = 'center';
      ctx.fillText(M.disp, o.cx, top + M.asc);
      ctx.textAlign = 'left';
      boxAdd(o.kind, o.cx - M.w / 2, top, o.cx + M.w / 2, top + M.asc + M.desc);
    });
  };
  return { h: measure(), gap: o.gap || 0, draw };
}

function framePlainStack(ctx, W, H, s, t) {
  const k = W / 1200, ky = H / 1600;
  const ink = t.ink || '#1F2421';
  const accent = t.accent || '#2F5D45';
  const accent2 = t.accent2 || accent;
  const cx = W / 2;
  const L = 212 * k, R = W - 212 * k, maxW = R - L;
  const TOP = 286 * ky, BOT = 1334 * ky, AREA = BOT - TOP;
  const muted = fade(ink, 0.58);

  const martRaw = String(s.mart || '').trim();
  const itemRaw = String(s.item || '').trim();
  const specRaw = specLine(s);
  const noteRaw = String(s.note || '').trim();
  const badgeRaw = String(s.badge || '').trim();
  const periodRaw = String(s.period || '').trim();
  const origN = Number(s.orig) || 0;
  const saleN = Number(s.sale) || 0;
  const priceOn = origN > 0 || saleN > 0;
  const pct = priceOn && showPct(s) ? pctOff(s.orig, s.sale) : 0;
  const fnote = footerNote(s);
  const trialOn = !!s.trial;

  const G_BRAND = 6 * ky, G_RULE = 16 * ky, G_PCT = 12 * ky, G_ITEM = 10 * ky,
        G_SPEC = 8 * ky, G_RULE2 = 16 * ky, G_ORIG = 14 * ky, G_PRICE = 8 * ky,
        G_NOTE = 12 * ky, G_FOOT = 22 * ky;
  const blocks = [];

  /* 1) 마트 이름 */
  if (martRaw) {
    blocks.push(plainLineBlock(ctx, s, { kind: 'mart', role: 'brand', cx, text: martRaw, size: 46 * ky, min: 26 * ky, weight: 800, track: 3, color: accent, maxW: maxW - 120, gap: 0 }));
  }
  const hasBody = !!(badgeRaw || pct || itemRaw || specRaw || priceOn || noteRaw);
  /* 2) 가는 괘선 + 다이아 */
  if (martRaw && hasBody) {
    blocks.push({ h: 26 * ky, gap: G_BRAND, draw: (top) => {
      const y = top + 13 * ky;
      ctx.save(); ctx.strokeStyle = accent2; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 110 * k, y); ctx.lineTo(cx - 16 * k, y); ctx.moveTo(cx + 16 * k, y); ctx.lineTo(cx + 110 * k, y); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = accent2; ctx.beginPath();
      ctx.moveTo(cx, y - 7 * ky); ctx.lineTo(cx + 7 * k, y); ctx.lineTo(cx, y + 7 * ky); ctx.lineTo(cx - 7 * k, y); ctx.closePath(); ctx.fill();
      ctx.restore();
    } });
  }
  /* 3) 배지 알약 */
  if (badgeRaw) {
    let M = null;
    const measure = () => {
      withRole(ctx, s, 'badge', () => {
        const bs = fitSize(ctx, badgeRaw, maxW - 80, 26 * ky, 15 * ky, 800, 0.2);
        setFont(ctx, bs, 800, 0.2);
        const tw = Math.min(ctx.measureText(badgeRaw).width, maxW - 80);
        M = { bs, tw, ph: 52 * ky };
      });
      return M.ph;
    };
    blocks.push({ h: measure(), gap: martRaw ? G_RULE : 0, draw: (top) => {
      withRole(ctx, s, 'badge', () => {
        setFont(ctx, M.bs, 800, 0.2);
        const bw = M.tw + 52 * k, bx = cx - bw / 2, by = top;
        ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, M.ph, M.ph / 2); ctx.fill();
        ctx.fillStyle = lightColor(accent) ? '#141414' : '#FFFFFF';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(badgeRaw, cx, by + M.ph / 2 + 1);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        boxAdd('badge', bx, by, bx + bw, by + M.ph);
      });
    } });
  }
  /* 4) 할인율 알약 */
  if (pct) {
    const txt = `${pct}% 할인`;
    let M = null;
    const measure = () => {
      withRole(ctx, s, 'pct', () => {
        const ps = fitSize(ctx, txt, maxW - 80, 30 * ky, 18 * ky, 800, 0.2);
        setFont(ctx, ps, 800, 0.2);
        M = { ps, tw: Math.min(ctx.measureText(txt).width, maxW - 80), ph: 56 * ky };
      });
      return M.ph;
    };
    blocks.push({ h: measure(), gap: (martRaw || badgeRaw) ? (badgeRaw ? G_PCT : G_RULE) : 0, draw: (top) => {
      withRole(ctx, s, 'pct', () => {
        setFont(ctx, M.ps, 800, 0.2);
        const bw = M.tw + 56 * k, bx = cx - bw / 2, by = top;
        ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, M.ph, M.ph / 2); ctx.fill();
        ctx.fillStyle = lightColor(accent) ? '#141414' : '#FFFFFF';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, cx, by + M.ph / 2 + 1);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        boxAdd('pct', bx, by, bx + bw, by + M.ph);
      });
    } });
  }
  /* 5) 품목명 */
  if (itemRaw) {
    const prev = !!(badgeRaw || pct);
    blocks.push(plainLineBlock(ctx, s, { kind: 'item', role: 'item', cx, text: itemRaw, size: 156 * ky, min: 68 * ky, weight: 800, track: -2, color: ink, maxW, gap: prev ? G_ITEM : (martRaw ? G_RULE : 0) }));
  }
  /* 6) 규격 · 원산지 · 단위가격 */
  if (specRaw) {
    const prev = !!(badgeRaw || pct || itemRaw);
    blocks.push(plainLineBlock(ctx, s, { kind: 'spec', role: 'spec', cx, text: specRaw, size: 40 * ky, min: 22 * ky, weight: 600, track: 0, color: muted, maxW: maxW - 16, gap: prev ? G_SPEC : (martRaw ? G_RULE : 0) }));
  }
  /* 7) 괘선 구분 */
  if (priceOn) {
    const above = !!(badgeRaw || pct || itemRaw || specRaw);
    blocks.push({ h: 26 * ky, gap: above ? G_RULE2 : (martRaw ? G_RULE : 0), draw: (top) => {
      const y = top + 13 * ky;
      ctx.save(); ctx.strokeStyle = accent2; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 170 * k, y); ctx.lineTo(cx - 16 * k, y); ctx.moveTo(cx + 16 * k, y); ctx.lineTo(cx + 170 * k, y); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = accent2; ctx.beginPath();
      ctx.moveTo(cx, y - 6 * ky); ctx.lineTo(cx + 6 * k, y); ctx.lineTo(cx, y + 6 * ky); ctx.lineTo(cx - 6 * k, y); ctx.closePath(); ctx.fill();
      ctx.restore();
    } });
  }
  /* 8) 정상가 (취소선) — 판매가가 더 낮을 때만 */
  if (priceOn && origN > 0 && saleN > 0 && origN > saleN) {
    let M = null;
    const os = 44 * ky, ls = 30 * ky;
    const measure = () => {
      withRole(ctx, s, 'orig', () => {
        setFont(ctx, ls, 700, 1); const lw = ctx.measureText('정상가').width;
        setFont(ctx, os, 700, -1); const m1 = ctx.measureText(won(origN) + '원');
        const asc = (m1 && Number(m1.actualBoundingBoxAscent)) || os * 0.82;
        M = { ls, os, lw, ow: m1.width, asc, total: lw + 14 * k + m1.width };
      });
      return M.asc + M.os * 0.24;
    };
    blocks.push({ h: measure(), gap: G_ORIG, draw: (top) => {
      withRole(ctx, s, 'orig', () => {
        const base = top + M.asc, x0 = cx - M.total / 2;
        setFont(ctx, M.ls, 700, 1); ctx.fillStyle = muted; ctx.fillText('정상가', x0, base - 2);
        origLine(ctx, x0 + M.lw + 14 * k, base, origN, muted, M.os);
        boxAdd('orig', x0, top, x0 + M.total, base + M.os * 0.22);
      });
    } });
  }
  /* 9) 판매가 — 더 크게, 가운데 */
  if (priceOn) {
    const startP = 268 * ky, minP = 96 * ky;
    let M = null;
    const measure = () => {
      withRole(ctx, s, 'sale', () => {
        const fit = (sz) => {
          setFont(ctx, sz, 800, -6);
          const m1 = ctx.measureText(saleText(s));
          setFont(ctx, Math.round(sz * 0.42), 800, -1);
          const mw = ctx.measureText('원');
          return { w: m1.width, uw: mw.width, asc: (m1 && Number(m1.actualBoundingBoxAscent)) || sz * 0.84, desc: (m1 && Number(m1.actualBoundingBoxDescent)) || sz * 0.2 };
        };
        let sz = startP, mm = fit(sz);
        while (sz > minP && mm.w + 12 + mm.uw > maxW) { sz -= 4; mm = fit(sz); }
        M = { sz, total: mm.w + 12 + mm.uw, asc: mm.asc, desc: Math.max(mm.desc, sz * 0.2) };
      });
      return M.asc + M.desc;
    };
    blocks.push({ h: measure(), gap: G_PRICE, draw: (top) => {
      withRole(ctx, s, 'sale', () => {
        const base = top + M.asc;
        bigPrice(ctx, cx - M.total / 2, base, saleText(s), accent, maxW, startP, minP);
        boxAdd('sale', cx - M.total / 2, top, cx + M.total / 2, base + M.desc);
      });
    } });
  }
  /* 10) 한 줄 문구 */
  if (noteRaw) {
    blocks.push(plainLineBlock(ctx, s, { kind: 'note', role: 'note', cx, text: noteRaw, size: 40 * ky, min: 22 * ky, weight: 700, track: 0, color: fade(ink, 0.86), maxW: maxW - 20, gap: G_NOTE }));
  }
  /* 11) 하단 — 판매기간 · 체험판 · 행사 한 줄 */
  if (periodRaw || trialOn || fnote) {
    const fs = 28 * ky;
    const fLim = fnote ? maxW * 0.48 : maxW * 0.62;
    let M = null;
    const measure = () => {
      setFont(ctx, fs, 600, 0);
      const pTxt = periodRaw ? cutText(ctx, `판매기간 ${periodRaw}`, fLim) : '';
      const pw = pTxt ? ctx.measureText(pTxt).width : 0;
      const tw = trialOn ? ctx.measureText('체험판 · 비회원').width : 0;
      const nTxt = fnote ? cutText(ctx, fnote, maxW * 0.5) : '';
      const nw = nTxt ? ctx.measureText(nTxt).width : 0;
      M = { fs, pTxt, pw, tw, nTxt, nw, asc: fs * 0.82, h: fs * 1.05 };
      return M.h;
    };
    blocks.push({ h: measure(), gap: G_FOOT, draw: (top) => {
      const base = top + M.asc;
      setFont(ctx, fs, 600, 0);
      let boxL = W, boxR = 0;
      if (M.pTxt) {
        ctx.fillStyle = fade(ink, 0.55); ctx.textAlign = 'left';
        ctx.fillText(M.pTxt, L, base);
        boxL = Math.min(boxL, L); boxR = Math.max(boxR, L + M.pw);
      }
      let rightX = R;
      if (trialOn) {
        setFont(ctx, fs, 600, 0); ctx.fillStyle = fade(ink, 0.5); ctx.textAlign = 'right';
        ctx.fillText('체험판 · 비회원', R, base);
        boxL = Math.min(boxL, R - M.tw); boxR = Math.max(boxR, R);
        rightX = R - M.tw - 16 * k;
      }
      if (M.nTxt) {
        setFont(ctx, fs, 600, 0); ctx.fillStyle = fade(ink, 0.62); ctx.textAlign = 'right';
        ctx.fillText(M.nTxt, rightX, base);
        boxL = Math.min(boxL, rightX - M.nw); boxR = Math.max(boxR, rightX);
      }
      ctx.textAlign = 'left';
      if (boxR > boxL) boxAdd('spec', boxL, top, boxR, top + M.h);
    } });
  }

  if (!blocks.length) return;
  /* 세로 배치 — 남는 공간은 간격에 골고루(최대 1.7배) 나눈 뒤 나머지는 위·아래로 반씩 가운데 정렬 */
  let contentH = 0;
  blocks.forEach((b, i) => { if (i > 0) contentH += b.gap; contentH += b.h; });
  const gapSum = blocks.slice(1).reduce((a, b) => a + b.gap, 0);
  let y = TOP;
  if (contentH < AREA) {
    const slack = AREA - contentH;
    const extra = gapSum > 0 ? Math.min(slack * 0.85, gapSum * 1.7) : 0;
    if (extra > 0) blocks.forEach((b, i) => { if (i > 0) b.gap += extra * (b.gap / gapSum); });
    y = TOP + Math.max(0, (AREA - (contentH + extra)) / 2);
  } else if (contentH > AREA && gapSum > 0) {
    const f = Math.max(0, 1 - (contentH - AREA) / gapSum);
    blocks.forEach((b, i) => { if (i > 0) b.gap *= f; });
  }
  blocks.forEach((b, i) => {
    if (i > 0) y += b.gap;
    b.draw(y);
    y += b.h;
  });
}

function L_frame(ctx, W, H, s, img, t) {
  /* v3.7.9 — 외곽 프레임/테두리(frameBox) 이동·확대·축소·선굵기 */
  const fsh = shStyle(s, 'frameBox');
  ctx.save();
  if (fsh.dx || fsh.dy || fsh.sx !== 1 || fsh.sy !== 1) {
    ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2 + fsh.dx * W, H / 2 + fsh.dy * H);
    ctx.scale(fsh.sx, fsh.sy);
    ctx.translate(-W / 2, -H / 2);
  }
  if (Math.abs(fsh.lineW - 1) > 0.01) {
    const oStroke = ctx.stroke;
    ctx.stroke = function () {
      const lw = ctx.lineWidth;
      try { ctx.lineWidth = Math.max(0.6, lw * fsh.lineW); return oStroke.apply(ctx, arguments); }
      finally { ctx.lineWidth = lw; }
    };
    paintFrame(ctx, W, H, t);
    ctx.stroke = oStroke;
  } else {
    paintFrame(ctx, W, H, t);
  }
  ctx.restore();
  {
    const k0 = W / 1200;
    const ao = applyShape(s, 'frameBox', { x: 30 * k0, y: 30 * k0, w: W - 60 * k0, h: H - 60 * k0, lineW: 1, radius: 0 });
    regShape('frameBox', 'frame', ao, { frame: t.frame || 'frame' });
  }
  /* v3.6 — 무지·외각 틀(t.noPhoto) 또는 「사진 칸 숨김」(s.photoOff): 사진 액자 없이 글자만 */
  if (t.noPhoto || s.photoOff) {
    if (!s.handwrite) framePlainStack(ctx, W, H, s, t);
    return;
  }
  const k = W / 1200, ky = H / 1600;
  const ink = t.ink || '#1F2421';
  const accent = t.accent || '#2F5D45';
  const accent2 = t.accent2 || accent;
  const cx = W / 2;
  const L = 212 * k, R = W - 212 * k, maxW = R - L;
  const TOP = 284 * ky, BOT = 1336 * ky;
  const muted = fade(ink, 0.58);
  let y = TOP;

  /* 1) 마트 이름 */
  const mname = brand(s);
  withRole(ctx, s, 'brand', () => {
    const bs = fitSize(ctx, mname, maxW - 180, 40 * ky, 24 * ky, 800, 3);
    setFont(ctx, bs, 800, 3); ctx.fillStyle = accent; ctx.textAlign = 'center';
    ctx.fillText(mname, cx, y + bs * 0.82);
    const mw = ctx.measureText(mname).width;
    boxAdd('mart', cx - mw / 2, y, cx + mw / 2, y + bs * 1.04);
    y += bs * 1.04 + 2 * ky;
  });
  ctx.textAlign = 'left';

  /* 2) 가는 장식 괘선 + 다이아 */
  ctx.save(); ctx.strokeStyle = accent2; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 92 * k, y + 12 * ky); ctx.lineTo(cx - 14 * k, y + 12 * ky);
  ctx.moveTo(cx + 14 * k, y + 12 * ky); ctx.lineTo(cx + 92 * k, y + 12 * ky); ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = accent2; ctx.beginPath();
  ctx.moveTo(cx, y + 5 * ky); ctx.lineTo(cx + 7 * k, y + 12 * ky); ctx.lineTo(cx, y + 19 * ky); ctx.lineTo(cx - 7 * k, y + 12 * ky); ctx.closePath(); ctx.fill();
  ctx.restore();
  y += 24 * ky;

  /* 3) 배지 (작은 알약) */
  const bd = String(s.badge || '').trim();
  if (bd) withRole(ctx, s, 'badge', () => {
    const bs = fitSize(ctx, bd, 460 * k, 25 * ky, 15 * ky, 800, 0.2);
    setFont(ctx, bs, 800, 0.2);
    const tw = Math.min(ctx.measureText(bd).width, 460 * k);
    const ph = 48 * ky, padX = 26 * k, bw = tw + padX * 2;
    const bx = cx - bw / 2, by = y + 4 * ky;
    ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = lightColor(accent) ? '#141414' : '#FFFFFF';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bd, cx, by + ph / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('badge', bx, by, bx + bw, by + ph);
    y = by + ph;
  });

  /* 4) 사진 — 안전 영역 안의 매트 액자 */
  const hasImg = !!(img && (img.naturalWidth || img.width));
  let pctCY = 0, pctCX = 0, pctR = 58 * ky, pctOnPhoto = false;
  if (hasImg) {
    const py = y + 24 * ky, ph = 330 * ky;
    const px = L + 16 * k, pw = maxW - 32 * k;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.16)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 9;
    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, px - 10, py - 10, pw + 20, ph + 20, 16); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = accent2; ctx.globalAlpha = 0.6; ctx.lineWidth = 2;
    roundRect(ctx, px - 10, py - 10, pw + 20, ph + 20, 16); ctx.stroke(); ctx.globalAlpha = 1;
    photo(ctx, img, px, py, pw, ph, 10, '#FFFFFF', 0, false);
    pctCX = px + pw - 30 * k; pctCY = py + 22 * ky; pctOnPhoto = true;
    y = py + ph + 10 + 20 * ky;
  } else {
    y += 50 * ky;
  }

  /* 5) 할인율 배지 — 사진이 있으면 모서리 원형, 없으면 배지 아래 알약 */
  const pct = showPct(s) ? pctOff(s.orig, s.sale) : 0;
  if (pct && pctOnPhoto) {
    discountCircle(ctx, pctCX, pctCY, pctR, pct, accent, lightColor(accent) ? '#141414' : '#FFFFFF');
    boxAdd('pct', pctCX - pctR, pctCY - pctR, pctCX + pctR, pctCY + pctR);
  } else if (pct) {
    const txt = `${pct}% 할인`;
    setFont(ctx, 27 * ky, 800, 0.2);
    const bw = ctx.measureText(txt).width + 52 * k, ph = 50 * ky;
    const bx = cx - bw / 2, by = y;
    ctx.fillStyle = accent; roundRect(ctx, bx, by, bw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = lightColor(accent) ? '#141414' : '#FFFFFF';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, by + ph / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxAdd('pct', bx, by, bx + bw, by + ph);
    y = by + ph + 8 * ky;
  }

  /* 6) 품목명 */
  withRole(ctx, s, 'item', () => {
    const nm = itemText(s);
    const size = fitSize(ctx, nm, maxW, (hasImg ? 126 : 150) * ky, 64 * ky, 800, -2);
    setFont(ctx, size, 800, -2);
    const m = ctx.measureText(nm);
    const asc = (m && Number(m.actualBoundingBoxAscent)) || size * 0.82;
    const base = y + asc + 8 * ky;
    ctx.fillStyle = ink; ctx.textAlign = 'center';
    ctx.fillText(nm, cx, base);
    ctx.textAlign = 'left';
    boxAdd('item', cx - m.width / 2 - 4, base - asc - 4, cx + m.width / 2 + 4, base + size * 0.2);
    y = base + size * 0.2 - 4 * ky;
  });

  /* 7) 규격 · 원산지 · 단위가격 */
  const sp = specLine(s);
  if (sp) withRole(ctx, s, 'spec', () => {
    const ss = fitSize(ctx, sp, maxW - 16, 39 * ky, 22 * ky, 600, 0);
    setFont(ctx, ss, 600, 0); ctx.fillStyle = muted; ctx.textAlign = 'center';
    ctx.fillText(cutText(ctx, sp, maxW - 16), cx, y + ss * 0.95);
    ctx.textAlign = 'left';
    y += ss * 1.02 + 10 * ky;
  });

  /* 8) 괘선 구분 */
  y += 12 * ky;
  ctx.save(); ctx.strokeStyle = accent2; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 150 * k, y); ctx.lineTo(cx - 16 * k, y); ctx.moveTo(cx + 16 * k, y); ctx.lineTo(cx + 150 * k, y); ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = accent2; ctx.beginPath();
  ctx.moveTo(cx, y - 6 * ky); ctx.lineTo(cx + 6 * k, y); ctx.lineTo(cx, y + 6 * ky); ctx.lineTo(cx - 6 * k, y); ctx.closePath(); ctx.fill();
  ctx.restore();
  y += 22 * ky;

  /* 9) 정상가 (취소선) */
  if (Number(s.orig) > 0) withRole(ctx, s, 'orig', () => {
    const ls = 29 * ky, os = 42 * ky;
    setFont(ctx, ls, 700, 1); const lw = ctx.measureText('정상가').width;
    setFont(ctx, os, 700, -1); const ow = ctx.measureText(won(s.orig) + '원').width;
    const gap = 14 * k, total = lw + gap + ow;
    const x0 = cx - total / 2, base = y + os * 0.84;
    setFont(ctx, ls, 700, 1); ctx.fillStyle = muted; ctx.fillText('정상가', x0, base - 2);
    origLine(ctx, x0 + lw + gap, base, s.orig, muted, os);
    boxAdd('orig', x0, base - os, x0 + total, base + 8);
    y = base + 14 * ky;
  });

  /* 10) 판매가 — 크게, 가운데 */
  let saleBox = null;
  withRole(ctx, s, 'sale', () => {
    const st = saleText(s);
    const start = (hasImg ? 212 : 246) * ky;
    const m = framePriceMetrics(ctx, st, maxW, start, 92 * ky);
    const asc = m.size * 0.84;
    const base = y + asc + 6 * ky;
    bigPrice(ctx, cx - m.total / 2, base, st, accent, maxW, start, 92 * ky);
    saleBox = { l: cx - m.total / 2, t: base - asc, r: cx + m.total / 2, b: base + m.size * 0.2 };
    boxAdd('sale', saleBox.l, saleBox.t, saleBox.r, saleBox.b);
    y = base + m.size * 0.2 + 6 * ky;
  });

  /* 11) 한 줄 문구 */
  if (s.note) withRole(ctx, s, 'note', () => {
    const ns = fitSize(ctx, s.note, maxW - 20, 35 * ky, 22 * ky, 700, 0);
    setFont(ctx, ns, 700, 0); ctx.fillStyle = fade(ink, 0.86); ctx.textAlign = 'center';
    ctx.fillText(cutText(ctx, s.note, maxW - 20), cx, y + ns * 0.95);
    ctx.textAlign = 'left';
    y += ns * 1.0 + 4 * ky;
  });

  /* 12) 하단 — 판매기간 · 체험판 · 행사 한 줄 */
  const fy = Math.min(Math.max(y + 22 * ky, BOT - 12 * ky), BOT);
  withRole(ctx, s, 'spec', () => {
    if (s.period) { setFont(ctx, 27 * ky, 600, 0); ctx.fillStyle = fade(ink, 0.55); ctx.fillText(cutText(ctx, `판매기간 ${s.period}`, maxW * 0.62), L, fy); }
  });
  if (s.trial) { setFont(ctx, 26 * ky, 600, 0); ctx.fillStyle = fade(ink, 0.5); ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', R, fy); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, R, fy, 26 * ky, fade(ink, 0.62));
}

/* ══════════ v3.7.9 · 정중앙 센터 무지틀 12종 — 모든 글자 textAlign='center' · 잉크 절약 ══════════ */
function cText(ctx, s, o) {
  return plainLineBlock(ctx, s, {
    kind: o.kind || (o.role === 'brand' ? 'mart' : o.role), role: o.role, cx: o.cx, text: o.text,
    size: o.size, min: o.min == null ? o.size * 0.5 : o.min, weight: o.weight || 800,
    track: o.track || 0, color: o.color, maxW: o.maxW, gap: o.gap || 0,
  });
}
function cPrice(ctx, s, o) {
  const txt = saleText(s);
  let M = null;
  const measure = () => {
    withRole(ctx, s, 'sale', () => {
      const fm = framePriceMetrics(ctx, txt, o.maxW, o.size, o.min);
      setFont(ctx, fm.size, 800, -6);
      const m1 = ctx.measureText(txt);
      const asc = (m1 && Number(m1.actualBoundingBoxAscent)) || fm.size * 0.84;
      const desc = (m1 && Number(m1.actualBoundingBoxDescent)) || fm.size * 0.2;
      M = { size: fm.size, total: fm.total, asc, desc: Math.max(desc, fm.size * 0.2) };
    });
    return M.asc + M.desc;
  };
  const draw = (top) => {
    withRole(ctx, s, 'sale', () => {
      const base = top + M.asc, x0 = o.cx - M.total / 2;
      bigPrice(ctx, x0, base, txt, o.color, o.maxW, o.size, o.min);
      boxAdd('sale', x0, top, x0 + M.total, base + M.desc);
    });
  };
  return { h: measure(), gap: o.gap || 0, draw, total: () => (M ? M.total : 0), size: () => (M ? M.size : 0) };
}
function cOrig(ctx, s, o) {
  const origN = Number(s.orig) || 0, saleN = Number(s.sale);
  if (!(origN > 0 && isFinite(saleN) && saleN >= 0 && origN > saleN)) return null;
  const label = '정상가', num = won(origN) + '원';
  let M = null;
  const measure = () => {
    withRole(ctx, s, 'orig', () => {
      const ls = Math.round(o.size * 0.58), ns = o.size;
      setFont(ctx, ls, 700, 1); const lw = ctx.measureText(label).width;
      setFont(ctx, ns, 700, -1); const m1 = ctx.measureText(num);
      const asc = (m1 && Number(m1.actualBoundingBoxAscent)) || ns * 0.82;
      M = { ls, ns, lw, asc, total: lw + 18 + m1.width };
    });
    return M.asc + M.ns * 0.24;
  };
  const draw = (top) => {
    withRole(ctx, s, 'orig', () => {
      const base = top + M.asc, x0 = o.cx - M.total / 2;
      setFont(ctx, M.ls, 700, 1); ctx.fillStyle = o.color; ctx.textAlign = 'left';
      ctx.fillText(label, x0, base - 2);
      origLine(ctx, x0 + M.lw + 18, base, origN, o.color, M.ns);
      boxAdd('orig', x0, top, x0 + M.total, base + M.ns * 0.24);
    });
  };
  return { h: measure(), gap: o.gap || 0, draw };
}
function cPill(ctx, s, o) {
  const text = String(o.text || '');
  let M = null;
  const measure = () => {
    withRole(ctx, s, o.role, () => {
      const bs = fitSize(ctx, text, o.maxW, o.size, o.size * 0.55, 800, 0.2);
      setFont(ctx, bs, 800, 0.2);
      M = { bs, tw: Math.min(ctx.measureText(text).width, o.maxW), h: o.h };
    });
    return M.h;
  };
  const draw = (top) => {
    withRole(ctx, s, o.role, () => {
      setFont(ctx, M.bs, 800, 0.2);
      const bw = M.tw + (o.padX || 44) * 2, bx = o.cx - bw / 2, by = top;
      ctx.fillStyle = o.bg; roundRect(ctx, bx, by, bw, M.h, o.radius == null ? M.h / 2 : o.radius); ctx.fill();
      ctx.fillStyle = o.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, o.cx, by + M.h / 2 + 1);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      boxAdd(o.role === 'badge' ? 'badge' : 'pct', bx, by, bx + bw, by + M.h);
    });
  };
  return { h: measure(), gap: o.gap || 0, draw };
}
function cSeqH(list) { let h = 0, n = 0; list.forEach((b) => { if (!b) return; if (n) h += b.gap || 0; h += b.h; n++; }); return h; }
function cSeqDraw(list, y) { let n = 0; list.forEach((b) => { if (!b) return; if (n) y += b.gap || 0; b.draw(y); y += b.h; n++; }); return y; }
function cStack(blocks, TOP, BOT, o) {
  o = o || {};
  const list = blocks.filter(Boolean);
  if (!list.length) return;
  const AREA = BOT - TOP;
  let contentH = 0;
  list.forEach((b, i) => { if (i > 0) contentH += b.gap || 0; contentH += b.h; });
  const gapSum = list.slice(1).reduce((a, b) => a + (b.gap || 0), 0);
  let extra = 0;
  if (contentH < AREA && !o.fixed) {
    const slack = AREA - contentH;
    extra = gapSum > 0 ? Math.min(slack * (o.fill || 0.85), gapSum * (o.grow || 1.7)) : 0;
  }
  let y = o.fixed ? TOP + Math.max(0, (AREA - contentH) / 2) : TOP + Math.max(0, (AREA - (contentH + extra)) / 2);
  list.forEach((b, i) => {
    if (i > 0) y += (b.gap || 0) + (extra && gapSum > 0 ? extra * ((b.gap || 0) / gapSum) : 0);
    b.draw(y); y += b.h;
  });
}
function cDivider(ctx, s, o) {
  // o: { cx, w, h, color, gap }
  const block = {
    h: o.h, gap: o.gap || 0,
    draw: (top) => {
      const base = { x: o.cx - o.w / 2, y: top, w: o.w, h: o.h, lineW: 1, radius: 0 };
      const ao = applyShape(s, 'divider', base);
      ctx.save(); ctx.fillStyle = o.color; ctx.fillRect(ao.x, ao.y, ao.w, Math.max(2, ao.h * ao.sh.lineW)); ctx.restore();
      regShape('divider', 'divider', ao, { label: '구분선' });
    },
  };
  return block;
}

function L_center(ctx, W, H, s, img, t) {
  const k = W / 1200, ky = H / 1600, cx = W / 2;
  const mode = (t && t.center) || 'hyper';
  const ink = (t && t.ink) || '#111111';
  const accent = (t && t.accent) || '#111111';
  const bg = (t && t.bg) || '#FFFFFF';
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  if (s.handwrite) {
    if (mode === 'minframe' || mode === 'double') {
      const ao = applyShape(s, 'frameBox', { x: 76 * k, y: 104 * ky, w: W - 152 * k, h: H - 208 * ky, lineW: 5 * k, radius: 0 });
      ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, ao.lineW);
      roundRect(ctx, ao.x, ao.y, ao.w, ao.h, ao.radius); ctx.stroke();
      if (mode === 'double' && ao.w > 120 * k && ao.h > 120 * k) { const in2 = 18 * k; ctx.lineWidth = Math.max(1, ao.lineW * 0.42); roundRect(ctx, ao.x + in2, ao.y + in2, ao.w - in2 * 2, ao.h - in2 * 2, ao.radius); ctx.stroke(); }
      ctx.restore(); regShape('frameBox', 'frame', ao, { frame: mode });
    }
    return;
  }
  let maxW = W - 240 * k;

  const martRaw = String(brand(s) || '').trim();
  const itemRaw = String(s.item || '').trim();
  const specRaw = String(s.spec || '').trim();
  const specFull = specLine(s);
  const noteRaw = String(s.note || '').trim();
  const badgeRaw = String(s.badge || '').trim();
  const periodRaw = String(s.period || '').trim();
  const priceOn = Number(s.orig) > 0 || saleText(s) !== '—';
  const pct = showPct(s) ? pctOff(s.orig, s.sale) : 0;
  const muted = fade(ink, 0.58);
  const fnote = footerNote(s);
  const evOn = hasEvent(s.event);
  const evH = evOn ? (String((s.event && s.event.note) || '').trim() ? 128 : 88) : 0;
  const TOP_B = 104 * ky, BOT_B = H - evH - 78 * ky;

  const bBrand = (size = 46, color = accent, gap = 0) => martRaw ? cText(ctx, s, { role: 'brand', cx, text: martRaw, size: size * ky, min: 24 * ky, weight: 800, track: 3, color, maxW: maxW - 80 * k, gap }) : null;
  const bBadge = (gap = 0, bgc = ink, fgc = '#FFFFFF', size = 24) => badgeRaw ? cPill(ctx, s, { role: 'badge', text: badgeRaw, cx, size: size * ky, maxW: maxW - 160 * k, bg: bgc, fg: fgc, padX: 34 * k, h: 58 * ky, gap }) : null;
  const bBadgeText = (gap = 0, color = ink) => badgeRaw ? cText(ctx, s, { role: 'badge', cx, text: badgeRaw, size: 50 * ky, min: 24 * ky, weight: 800, track: 5, color, maxW, gap }) : null;
  const bItem = (size = 156, gap = 0, color = ink) => itemRaw ? cText(ctx, s, { role: 'item', cx, text: itemRaw, size: size * ky, min: 68 * ky, weight: 800, track: -2, color, maxW, gap }) : null;
  const bSpec = (size = 40, gap = 0, color = muted, text) => { const tx = text != null ? text : specFull; return tx ? cText(ctx, s, { role: 'spec', cx, text: tx, size: size * ky, min: 22 * ky, weight: 600, track: 0, color, maxW: maxW - 10 * k, gap }) : null; };
  const bPrice = (size = 288, gap = 0, color = accent, lim) => priceOn ? cPrice(ctx, s, { cx, size: size * ky, min: 88 * ky, color, maxW: lim || maxW, gap }) : null;
  const bOrig = (size = 50, gap = 0, color = muted) => cOrig(ctx, s, { cx, size: size * ky, color, gap });
  const bNote = (size = 42, gap = 0, color = fade(ink, 0.86)) => noteRaw ? cText(ctx, s, { role: 'note', cx, text: noteRaw, size: size * ky, min: 22 * ky, weight: 700, track: 0, color, maxW: maxW - 20 * k, gap }) : null;
  const bPctText = (size = 40, gap = 0, color = accent) => pct ? cText(ctx, s, { role: 'pct', cx, text: `${pct}% 할인`, size: size * ky, min: 20 * ky, weight: 800, track: 1, color, maxW: maxW - 60 * k, gap }) : null;
  const bUnit = (size = 64, gap = 0, color = ink) => { const u = unitInfo(s); return u ? cText(ctx, s, { role: 'unit', kind: 'spec', cx, text: u.text, size: size * ky, min: 28 * ky, weight: 800, track: 0, color, maxW: maxW - 10 * k, gap }) : null; };
  const bFoot = (gap = 20 * ky) => {
    const lines = [];
    if (fnote) lines.push({ role: 'evname', kind: 'spec', text: fnote, size: 32 * ky, color: fade(ink, 0.72), weight: 700 });
    if (periodRaw) lines.push({ role: 'period', kind: 'spec', text: `판매기간 ${periodRaw}`, size: 30 * ky, color: muted, weight: 600 });
    if (s.trial) lines.push({ role: 'label', kind: 'note', text: '체험판 · 비회원', size: 28 * ky, color: fade(ink, 0.5), weight: 600 });
    if (!lines.length) return null;
    const bl = lines.map((ln) => cText(ctx, s, { role: ln.role, kind: ln.kind, cx, text: ln.text, size: ln.size, min: 18 * ky, weight: ln.weight, color: ln.color, maxW: maxW - 30 * k }));
    let h = 0; bl.forEach((b, i) => { if (i) h += 8 * ky; h += b.h; });
    return { h, gap, draw: (top) => { let y = top; bl.forEach((b, i) => { if (i) y += 8 * ky; b.draw(y); y += b.h; }); } };
  };

  /* 1. 센터 초특가 초대형 — 품목명 → 초대형 가격 → 원가 취소선 */
  if (mode === 'hyper') {
    cStack([bBrand(50, accent), bBadge(20 * ky, ink, '#FFFFFF', 24), bItem(214, 26 * ky), bPrice(340, 6 * ky, accent), bOrig(58, 14 * ky), bNote(46, 24 * ky), bFoot(18 * ky)], TOP_B, BOT_B, { fill: 0.92, grow: 1.6 });
    return;
  }
  /* 2. 센터 미니멀 프레임 — 얇은 검정 테두리 1선 + 모든 텍스트 완전 중앙 */
  if (mode === 'minframe') {
    const ao = applyShape(s, 'frameBox', { x: 76 * k, y: 104 * ky, w: W - 152 * k, h: H - 208 * ky, lineW: 5 * k, radius: 0 });
    ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, ao.lineW);
    roundRect(ctx, ao.x, ao.y, ao.w, ao.h, ao.radius); ctx.stroke(); ctx.restore();
    regShape('frameBox', 'frame', ao, { frame: 'minframe' });
    maxW = W - 152 * k - 150 * k;
    cStack([bBrand(48, accent), bBadge(18 * ky, ink, '#FFFFFF', 24), bItem(176, 20 * ky), bSpec(40, 12 * ky), cDivider(ctx, s, { cx, w: 220 * k, h: 4 * k, color: ink, gap: 16 * ky }), bPctText(40, 4 * ky), bPrice(300, 8 * ky, accent), bOrig(52, 12 * ky), bNote(42, 18 * ky), bFoot(16 * ky)], 226 * ky, H - 210 * ky, { fill: 0.9, grow: 1.5 });
    return;
  }
  /* 3. 센터 상단띠 볼드 — 상단 가는 검정 배지 1줄 + 중앙 품목·가격·한줄문구 */
  if (mode === 'topband') {
    const bandText = badgeRaw || (pct ? `${pct}% 할인` : '') || martRaw || '오늘의 특가';
    const bandRole = badgeRaw ? 'badge' : (pct ? 'pct' : (martRaw ? 'brand' : 'label'));
    const bo = applyShape(s, 'bannerBox', { x: 150 * k, y: 116 * ky, w: W - 300 * k, h: 92 * ky, lineW: 1, radius: 12 * k });
    ctx.save(); ctx.fillStyle = ink; roundRect(ctx, bo.x, bo.y, bo.w, bo.h, bo.radius); ctx.fill(); ctx.restore();
    regShape('bannerBox', 'banner', bo, { label: '상단띠' });
    let B = null;
    withRole(ctx, s, bandRole, () => {
      const bs = fitSize(ctx, bandText, Math.max(120, bo.w - 90 * k), 42 * ky, 20 * ky, 800, 2);
      setFont(ctx, bs, 800, 2);
      B = { bs, tw: Math.min(ctx.measureText(bandText).width, bo.w - 90 * k) };
    });
    withRole(ctx, s, bandRole, () => {
      setFont(ctx, B.bs, 800, 2); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(bandText, bo.x + bo.w / 2, bo.y + bo.h / 2 + 2);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      boxAdd(bandRole === 'badge' ? 'badge' : (bandRole === 'pct' ? 'pct' : (bandRole === 'brand' ? 'mart' : 'note')), bo.x, bo.y, bo.x + bo.w, bo.y + bo.h);
    });
    cStack([bItem(182, 26 * ky), bSpec(42, 10 * ky), bPrice(320, 8 * ky, accent), bOrig(54, 14 * ky), bNote(46, 22 * ky), bFoot(18 * ky)], bo.y + bo.h + 78 * ky, BOT_B, { fill: 0.92, grow: 1.6 });
    return;
  }
  /* 4. 센터 2줄 균형형 — 품목·중량 2줄 크게 중앙 + 하단 대형 가격 중앙 */
  if (mode === 'twoline') {
    cStack([bBrand(46, accent), bItem(198, 20 * ky), bSpec(72, 4 * ky, ink), bPctText(42, 18 * ky), bPrice(316, 12 * ky, accent), bOrig(54, 12 * ky), bNote(44, 20 * ky), bFoot(16 * ky)], TOP_B, BOT_B, { fill: 0.92, grow: 1.6 });
    return;
  }
  /* 5. 센터 원가·할인가 대비 — 위 정상가 취소선 / 아래 압도적 할인가 정중앙 */
  if (mode === 'origvs') {
    cStack([bBrand(48, accent), bItem(176, 20 * ky), bSpec(42, 10 * ky), bOrig(102, 24 * ky), bPctText(58, 2 * ky, accent), bPrice(330, 10 * ky, accent), bNote(44, 18 * ky), bFoot(16 * ky)], TOP_B, BOT_B, { fill: 0.92, grow: 1.6 });
    return;
  }
  /* 6. 센터 세로 정중앙 명함형 — 위아래 넉넉한 여백 + 정중앙 정렬 */
  if (mode === 'card') {
    maxW = 780 * k;
    cStack([bBrand(42, accent), bBadge(18 * ky, ink, '#FFFFFF', 22), bItem(148, 16 * ky), bSpec(38, 8 * ky), bPrice(256, 10 * ky, accent), bOrig(46, 10 * ky), bNote(38, 14 * ky), bFoot(12 * ky)], 300 * ky, H - 300 * ky, { fixed: true });
    return;
  }
  /* 7. 센터 이중선 클래식 — 얇은 이중 테두리 + 중앙 정통 마트 가격표 */
  if (mode === 'double') {
    const ao = applyShape(s, 'frameBox', { x: 70 * k, y: 98 * ky, w: W - 140 * k, h: H - 196 * ky, lineW: 6 * k, radius: 0 });
    ctx.save(); ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, ao.lineW); roundRect(ctx, ao.x, ao.y, ao.w, ao.h, ao.radius); ctx.stroke();
    const in2 = 18 * k;
    if (ao.w > in2 * 3 && ao.h > in2 * 3) { ctx.lineWidth = Math.max(1, ao.lineW * 0.42); roundRect(ctx, ao.x + in2, ao.y + in2, ao.w - in2 * 2, ao.h - in2 * 2, ao.radius); ctx.stroke(); }
    ctx.restore();
    regShape('frameBox', 'frame', ao, { frame: 'double' });
    maxW = W - 140 * k - 180 * k;
    cStack([bBrand(48, accent), bBadge(18 * ky, ink, '#FFFFFF', 24), bItem(176, 18 * ky), bSpec(40, 10 * ky), bOrig(52, 8 * ky), bPctText(40, 4 * ky), bPrice(300, 8 * ky, accent), bNote(42, 18 * ky), bFoot(14 * ky)], 232 * ky, H - 208 * ky, { fill: 0.9, grow: 1.5 });
    return;
  }
  /* 8. 센터 박스 가격 강조 — 품목 위 중앙 + 얇은 둥근 박스 안 대형 가격 중앙 */
  if (mode === 'boxprice') {
    const bo = applyShape(s, 'priceBox', { x: 170 * k, y: H / 2 - 196 * ky, w: W - 340 * k, h: 348 * ky, lineW: 7 * k, radius: 34 * k });
    ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, bo.lineW);
    roundRect(ctx, bo.x, bo.y, bo.w, bo.h, bo.radius); ctx.stroke(); ctx.restore();
    regShape('priceBox', 'box', bo, { label: '가격 박스' });
    const pb = bPrice(300, 0, accent, Math.min(maxW, bo.w - 80 * k));
    if (pb) pb.draw(bo.y + bo.h / 2 - pb.h / 2);
    const above = [bBrand(46, accent), bItem(166, 18 * ky), bSpec(40, 8 * ky)];
    const below = [bOrig(52, 8 * ky), bPctText(40, 4 * ky), bNote(42, 14 * ky), bFoot(14 * ky)];
    const yA = Math.max(TOP_B, bo.y - 54 * ky - cSeqH(above));
    cSeqDraw(above, yA);
    cSeqDraw(below, bo.y + bo.h + 44 * ky);
    return;
  }
  /* 9. 센터 할인율 원배지 — 중앙 품목·가격 + 가격 우측 얇은 % 원배지 */
  if (mode === 'pctcircle') {
    const above = [bBrand(46, accent), bBadge(18 * ky, ink, '#FFFFFF', 24), bItem(182, 20 * ky), bSpec(40, 8 * ky)];
    const badgeD = 210 * ky;
    const r0 = badgeD * 0.48;
    /* v3.7.9 · 가격이 길어도 원배지와 겹치지 않게 — 원배지는 오른쪽 여백에 고정하고 가격 폭을 그 왼쪽까지만 쓴다 */
    const circleLeft = W - 70 * k - r0 * 2;
    const pb = bPrice(300, 0, accent, pct ? Math.min(maxW, Math.max(280 * k, 2 * (circleLeft - 24 * k - cx))) : maxW);
    const priceRowH = Math.max(pb ? pb.h : 0, pct ? badgeD : 0);
    const priceRow = { h: priceRowH, gap: 12 * ky, draw: (top) => {
      const ph = pb ? pb.h : 0;
      if (pb) pb.draw(top + (priceRowH - ph) / 2);
      if (pct) {
        const bx = W - 70 * k - r0, cyRow = top + priceRowH / 2;
        const bo = applyShape(s, 'badgeBox', { x: bx - r0, y: cyRow - r0, w: r0 * 2, h: r0 * 2, lineW: 10 * k, radius: 0 });
        const rr = Math.max(22 * k, Math.min(bo.w, bo.h) / 2);
        const bxc = bo.x + bo.w / 2, byc = bo.y + bo.h / 2;
        ctx.save(); ctx.strokeStyle = accent; ctx.lineWidth = Math.max(1, bo.lineW);
        ctx.beginPath(); ctx.arc(bxc, byc, rr, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        withRole(ctx, s, 'pct', () => {
          setFont(ctx, rr * (pct >= 100 ? 0.5 : 0.62), 800, -1); ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${pct}%`, bxc, byc - rr * 0.10);
          setFont(ctx, rr * 0.26, 800, 2); ctx.fillText('할인', bxc, byc + rr * 0.42);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          boxAdd('pct', bxc - rr, byc - rr, bxc + rr, byc + rr);
        });
        regShape('badgeBox', 'circle', { x: bxc - rr, y: byc - rr, w: rr * 2, h: rr * 2, lineW: bo.lineW, radius: 0 }, { label: '할인 원배지' });
      }
    } };
    const below = [bOrig(52, 12 * ky), bNote(44, 16 * ky), bFoot(14 * ky)];
    cStack([...above, priceRow, ...below], TOP_B, BOT_B, { fill: 0.9, grow: 1.5 });
    return;
  }
  /* 10. 센터 1+1 / 묶음 전용 — 1+1 굵은 중앙 라벨 + 품목 + 합계·개당가 중앙 */
  if (mode === 'bogo') {
    cStack([bBrand(46, accent), cText(ctx, s, { role: 'label', kind: 'note', cx, text: '1+1', size: 250 * ky, min: 110 * ky, weight: 800, track: -4, color: accent, maxW }), bItem(188, 12 * ky), bSpec(42, 6 * ky), bPrice(280, 8 * ky, ink), bUnit(50, 4 * ky, accent), bPctText(44, 2 * ky, accent), bNote(42, 14 * ky), bFoot(14 * ky)], TOP_B, BOT_B, { fill: 0.92, grow: 1.55 });
    return;
  }
  /* 11. 센터 단가 강조형 — 품목 + 대형 판매가 + 100g당 / 개당 선명 중앙 */
  if (mode === 'unit') {
    const u = unitInfo(s);
    cStack([bBrand(46, accent), bItem(178, 18 * ky), bPrice(304, 8 * ky, accent), bUnit(68, 10 * ky, ink), bSpec(38, 6 * ky, muted, u ? specRaw : specFull), bOrig(50, 8 * ky), bPctText(40, 2 * ky), bNote(42, 14 * ky), bFoot(14 * ky)], TOP_B, BOT_B, { fill: 0.92, grow: 1.55 });
    return;
  }
  /* 12. 센터 여백 와이드형 — 초절전 흑백 잉크 3% 미만, 시인성 최우선 대형 중앙 */
  if (mode === 'wide') {
    cStack([bBrand(50, ink), bBadgeText(18 * ky, ink), bItem(204, 34 * ky, ink), bPrice(344, 14 * ky, ink), bOrig(54, 12 * ky, muted), bSpec(40, 10 * ky, muted), bPctText(44, 4 * ky, ink), bNote(50, 24 * ky, ink), bFoot(16 * ky)], 170 * ky, H - evH - 132 * ky, { fill: 0.95, grow: 1.8 });
    return;
  }
  /* 기본 폴백 = hyper */
  cStack([bBrand(50, accent), bBadge(20 * ky, ink, '#FFFFFF', 24), bItem(214, 26 * ky), bPrice(340, 6 * ky, accent), bOrig(58, 14 * ky), bNote(46, 24 * ky), bFoot(18 * ky)], TOP_B, BOT_B, { fill: 0.92, grow: 1.6 });
}

/* ════════════════════════════════════════════════════════════════════════
 *  E. v3.8.1 — 상단 타이틀 클린틀(12) · 상단 무지틀(8) · 매장안내(7) · A4 절반 A5(6)
 *     · 전부 자체 Canvas 2D 오리지널(외부 이미지 0 · 타사 로고/문구/디자인 복제 0).
 *     · 상단 타이틀 문구 = 「매장 배지(badge)」 역할 → 텍스트 편집·14개 역할 이동·필체·색 지정과 그대로 호환.
 *     · noPhoto:true (사진 칸 없음) · kind 로 분류(필터 칩: 상단 타이틀 / 상단 무지틀 / 매장안내 / A4 절반).
 * ════════════════════════════════════════════════════════════════════════ */

/* 한 줄 글자 블록 — 정렬(가운데/왼쪽) 지원 · 실제 글자 외곽을 boxAdd 로 기록 */
function cbLine(ctx, s, o) {
  let M = null;
  const al = o.align || 'center';
  const x = al === 'left' ? (o.x || 60) : (o.cx == null ? BOUNDS.w / 2 : o.cx);
  const weight = o.weight || 800, track = o.track || 0;
  const measure = () => {
    withRole(ctx, s, o.role, () => {
      const ts = String(o.text || '');
      const size = fitSize(ctx, ts, o.maxW, o.size, o.min, weight, track);
      setFont(ctx, size, weight, track);
      let disp = ts;
      if (ctx.measureText(disp).width > o.maxW) disp = cutText(ctx, disp, o.maxW);
      const m = ctx.measureText(disp);
      const asc = (m && Number(m.actualBoundingBoxAscent)) || size * 0.82;
      const desc = (m && Number(m.actualBoundingBoxDescent)) || size * 0.2;
      M = { size, disp, w: m.width, asc, desc, h: Math.max(asc + desc, size * 0.96) };
    });
    return M.h;
  };
  const draw = (top) => {
    withRole(ctx, s, o.role, () => {
      setFont(ctx, M.size, weight, track);
      ctx.fillStyle = o.color;
      ctx.textAlign = al;
      ctx.fillText(M.disp, x, top + M.asc);
      ctx.textAlign = 'left';
      const l = al === 'center' ? x - M.w / 2 : (al === 'right' ? x - M.w : x);
      boxAdd(o.kind || o.role, l, top, l + M.w, top + M.asc + M.desc);
    });
  };
  return { h: measure(), gap: o.gap || 0, draw, kind: o.kind || o.role };
}

/* 가운데 정렬 가격의 최종 글자 크기(폭 맞춤) — centerPrice 와 같은 규칙 */
function centerPriceSize(ctx, numText, maxW, start, min) {
  let size = start;
  const fit = () => {
    setFont(ctx, size, 800, -6);
    const w1 = ctx.measureText(numText).width;
    setFont(ctx, Math.round(size * 0.34), 800, -1);
    const w2 = ctx.measureText('원').width;
    return w1 + 16 + w2;
  };
  while (size > min && fit() > maxW) size -= 6;
  return size;
}

/* 블록 세로 스택 — 남는 공간은 간격에 골고루 나누고 나머지는 위·아래 가운데 정렬 */
function cbStack(blocks, TOP, BOT, opt) {
  const list = blocks.filter(Boolean);
  if (!list.length) return;
  const o = opt || {};
  const AREA = BOT - TOP;
  let contentH = 0;
  list.forEach((b, i) => { if (i > 0) contentH += b.gap || 0; contentH += b.h; });
  const gapSum = list.slice(1).reduce((a, b) => a + (b.gap || 0), 0);
  let extra = 0;
  if (contentH < AREA && gapSum > 0) extra = Math.min((AREA - contentH) * (o.fill == null ? 0.8 : o.fill), gapSum * (o.grow == null ? 1.6 : o.grow));
  let y = TOP + Math.max(0, (AREA - (contentH + extra)) / 2);
  if (contentH > AREA && gapSum > 0) {
    const f = Math.max(0, 1 - (contentH - AREA) / gapSum);
    list.forEach((b, i) => { if (i > 0) b.gap *= f; });
    y = TOP;
  }
  list.forEach((b, i) => {
    if (i > 0) y += (b.gap || 0) + (extra && gapSum > 0 ? extra * ((b.gap || 0) / gapSum) : 0);
    b.draw(y);
    y += b.h;
  });
}

/* 깔끔 본문 블록 — 품목명 · 규격 · 할인율 · 정상가 · 판매가 · 한 줄 문구 */
function cbBody(ctx, W, H, s, t, o) {
  const k = (o && o.scale) || 1;
  const ink = (o && o.ink) || t.ink || '#14161C';
  const accent = (o && o.accent) || t.accent || '#E11D2E';
  const muted = (o && o.muted) || fade(ink, 0.58);
  const align = (o && o.align) || 'center';
  const cx = W / 2;
  const x0 = (o && o.x) || Math.round(60 * k);
  const maxW = (o && o.maxW) || (W - x0 * 2);
  const g = (n) => Math.round(n * k);
  const blocks = [];
  const itemRaw = String(s.item || '').trim();
  const specRaw = (o && o.noSpec) ? '' : specLine(s);
  const noteRaw = String(s.note || '').trim();
  const martRaw = String(s.mart || '').trim();
  const origN = Number(s.orig) || 0, saleN = Number(s.sale) || 0;
  const saleOn = saleN > 0 || origN > 0;
  const priceOn = saleOn && !(o && o.noPrice);
  const pct = priceOn && !(o && o.noPct) && showPct(s) ? pctOff(s.orig, s.sale) : 0;

  if (o && o.mart !== false && martRaw) {
    blocks.push(cbLine(ctx, s, { kind: 'mart', role: 'brand', text: martRaw, size: g(38), min: g(22), weight: 800, track: 3, color: accent, maxW, cx, align, x: x0 }));
  }
  if (itemRaw) {
    blocks.push(cbLine(ctx, s, { kind: 'item', role: 'item', text: itemRaw, size: g((o && o.itemSize) || 116), min: g(50), weight: 800, track: -2, color: ink, maxW, cx, align, x: x0, gap: blocks.length ? g(16) : 0 }));
  }
  if (specRaw) {
    blocks.push(cbLine(ctx, s, { kind: 'spec', role: 'spec', text: specRaw, size: g(42), min: g(22), weight: 600, color: muted, maxW, cx, align, x: x0, gap: g(12) }));
  }
  if (pct) {
    const txt = `${pct}% 할인`;
    let M = null;
    const ph = g(56), padX = 30 * k;
    const measure = () => {
      withRole(ctx, s, 'pct', () => {
        const ps = fitSize(ctx, txt, maxW - padX * 2, g(30), g(18), 800, 0.2);
        setFont(ctx, ps, 800, 0.2);
        M = { ps, tw: Math.min(ctx.measureText(txt).width, maxW - padX * 2) };
      });
      return ph;
    };
    blocks.push({ h: measure(), gap: g(18), kind: 'pct', draw: (top) => {
      withRole(ctx, s, 'pct', () => {
        setFont(ctx, M.ps, 800, 0.2);
        const bw = M.tw + padX * 2;
        const bx = align === 'left' ? x0 : cx - bw / 2;
        ctx.fillStyle = accent; roundRect(ctx, bx, top, bw, ph, ph / 2); ctx.fill();
        ctx.fillStyle = lightColor(accent) ? '#141414' : '#FFFFFF';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, bx + bw / 2, top + ph / 2 + 1);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        boxAdd('pct', bx, top, bx + bw, top + ph);
      });
    } });
  }
  if (priceOn && origN > 0 && saleN > 0 && origN > saleN) {
    let M = null;
    const os = g(44), ls = g(30);
    const measure = () => {
      withRole(ctx, s, 'orig', () => {
        setFont(ctx, ls, 700, 1); const lw = ctx.measureText('정상가').width;
        setFont(ctx, os, 700, -1); const m1 = ctx.measureText(won(origN) + '원');
        const asc = (m1 && Number(m1.actualBoundingBoxAscent)) || os * 0.82;
        M = { ls, os, lw, ow: m1.width, asc, total: lw + 14 * k + m1.width };
      });
      return M.asc + M.os * 0.24;
    };
    blocks.push({ h: measure(), gap: g(saleN > 0 ? 16 : 6), kind: 'orig', draw: (top) => {
      withRole(ctx, s, 'orig', () => {
        const base = top + M.asc;
        const x0o = align === 'left' ? x0 : cx - M.total / 2;
        setFont(ctx, M.ls, 700, 1); ctx.fillStyle = muted; ctx.fillText('정상가', x0o, base - 2);
        origLine(ctx, x0o + M.lw + 14 * k, base, origN, muted, M.os);
        boxAdd('orig', x0o, top, x0o + M.total, base + M.os * 0.22);
      });
    } });
  }
  if (priceOn) {
    const startP = g(270), minP = g(96);
    let M = null;
    const measure = () => {
      withRole(ctx, s, 'sale', () => {
        const sz = centerPriceSize(ctx, saleText(s), maxW, startP, minP);
        setFont(ctx, sz, 800, -6);
        const m1 = ctx.measureText(saleText(s));
        setFont(ctx, Math.round(sz * 0.34), 800, -1);
        const w2 = ctx.measureText('원').width;
        const asc = (m1 && Number(m1.actualBoundingBoxAscent)) || sz * 0.84;
        const desc = (m1 && Number(m1.actualBoundingBoxDescent)) || sz * 0.2;
        M = { sz, total: m1.width + 16 + w2, asc, desc: Math.max(desc, sz * 0.2) };
      });
      return M.asc + M.desc;
    };
    blocks.push({ h: measure(), gap: g(8), kind: 'sale', draw: (top) => {
      withRole(ctx, s, 'sale', () => {
        const size = centerPrice(ctx, saleText(s), align === 'left' ? x0 + M.total / 2 : cx, top + M.asc, accent, maxW, M.sz, M.sz);
        boxAdd('sale', cx - M.total / 2, top, cx + M.total / 2, top + M.asc + M.desc);
        return size;
      });
    } });
  }
  if (noteRaw) {
    blocks.push(cbLine(ctx, s, { kind: 'note', role: 'note', text: noteRaw, size: g(44), min: g(24), weight: 700, color: fade(ink, 0.86), maxW, cx, align, x: x0, gap: g(16) }));
  }
  return blocks;
}

/* 상단 타이틀 문구 = 매장 배지(badge) 역할 — 자유 수정·이동·필체·색 그대로 */
function cbTitle(ctx, s, t, o) {
  const raw = String(s.badge || '').trim() || String(t.titleDefault || t.name || '').trim();
  const x = o.x == null ? BOUNDS.w / 2 : o.x;
  withRole(ctx, s, 'badge', () => {
    const size = fitSize(ctx, raw, o.maxW, o.size, o.min, 800, o.track == null ? -1 : o.track);
    setFont(ctx, size, 800, o.track == null ? -1 : o.track);
    ctx.fillStyle = o.color; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cutText(ctx, raw, o.maxW), x, o.cy);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const w = Math.min(ctx.measureText(raw).width, o.maxW);
    boxAdd('badge', (o.align === 'left' ? x : x - w / 2), o.cy - size / 2, (o.align === 'left' ? x : x - w / 2) + w, o.cy + size / 2);
  });
}

/* ── 상단 타이틀 헤더 아트 12종 ── */
function thHeader(ctx, W, s, t) {
  const hd = t.hd || 'pop';
  const hh = t.headerH || 420;
  const c1 = t.hdr || t.accent || '#E11D2E';
  const c2 = t.hdr2 || '#FFD400';
  const ci = t.hdrInk || '#FFFFFF';
  const T = (o) => cbTitle(ctx, s, t, Object.assign({ cy: o.cy, size: o.size || 96, min: 40, maxW: o.maxW || W - 200, color: o.color || ci }, o));
  if (hd === 'pop') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = c2; ctx.fillRect(0, 0, W, 26);
    ctx.fillStyle = c2; ctx.fillRect(0, hh - 30, W, 30);
    ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(0, 26, W, 6);
    /* 왼쪽 노란 태그 */
    ctx.fillStyle = c2; roundRect(ctx, 56, hh - 128, 168, 56, 28); ctx.fill();
    setFont(ctx, 28, 800, 0); ctx.fillStyle = '#141414'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('오늘의 특가', 140, hh - 99);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    T({ cy: (hh - 30) / 2 + 14, size: 104, maxW: W - 480, x: W / 2 + 40 });
    return hh;
  }
  if (hd === 'ribbon') {
    ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, hh);
    const top = 54, bh = hh - 118;
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(0, top + 26); ctx.lineTo(76, top + 26); ctx.lineTo(76, top); ctx.lineTo(W - 76, top); ctx.lineTo(W - 76, top + 26); ctx.lineTo(W, top + 26);
    ctx.lineTo(W, top + bh - 26); ctx.lineTo(W - 76, top + bh - 26); ctx.lineTo(W - 76, top + bh); ctx.lineTo(76, top + bh); ctx.lineTo(76, top + bh - 26); ctx.lineTo(0, top + bh - 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.moveTo(0, top + 26 + bh - 52); ctx.lineTo(76, top + bh - 52); ctx.lineTo(76, top + bh - 26); ctx.lineTo(0, top + bh - 26); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, top + 26 + bh - 52); ctx.lineTo(W - 76, top + bh - 52); ctx.lineTo(W - 76, top + bh - 26); ctx.lineTo(W, top + bh - 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2; ctx.fillRect(96, top + bh - 16, W - 192, 8);
    T({ cy: top + bh / 2 - 2, size: 100, color: '#FFFFFF' });
    return hh;
  }
  if (hd === 'fruit') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = c2; ctx.fillRect(0, hh - 34, W, 34);
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(90 + i * 168, 44, 16, 0, Math.PI * 2); ctx.fill(); }
    T({ cy: (hh - 34) / 2 + 10, size: 108, color: c2 });
    return hh;
  }
  if (hd === 'meat') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
    ctx.strokeStyle = c2 || '#C9A961'; ctx.lineWidth = 3; ctx.strokeRect(46.5, 46.5, W - 93, hh - 93);
    ctx.strokeStyle = 'rgba(201,169,97,.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(62.5, 62.5, W - 125, hh - 125);
    ctx.fillStyle = c2 || '#C9A961'; ctx.fillRect(W / 2 - 120, hh - 104, 240, 5);
    T({ cy: hh / 2 - 12, size: 104, color: '#FFFFFF' });
    return hh;
  }
  if (hd === 'sea') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = c2; ctx.fillRect(0, hh - 26, W, 26);
    /* 시안 물결 (자체 벡터) */
    ctx.strokeStyle = 'rgba(111,195,217,.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let r = 0; r < 2; r++) {
      const y = hh - 74 - r * 34;
      ctx.beginPath();
      for (let x = 40; x <= W - 40; x += 20) {
        const yy = y + Math.sin((x / 80) + r) * 12;
        x === 40 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    T({ cy: hh / 2 - 26, size: 104, color: '#FFFFFF' });
    return hh;
  }
  if (hd === 'egg') {
    ctx.fillStyle = t.bg || '#FFFDF3'; ctx.fillRect(0, 0, W, hh);
    ctx.strokeStyle = c2; ctx.lineWidth = 20; roundRect(ctx, 24, 24, W - 48, BOUNDS.h - 48, 40); ctx.stroke();
    ctx.fillStyle = c2; ctx.fillRect(24, hh - 26, W - 48, 26);
    ctx.fillStyle = 'rgba(20,20,20,.10)'; ctx.fillRect(24, hh, W - 48, 4);
    T({ cy: (hh - 26) / 2 + 10, size: 104, color: '#141414' });
    return hh;
  }
  if (hd === 'grain') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = c2 || '#D9C36A'; ctx.fillRect(0, hh - 22, W, 22);
    /* 밀 이삭 라인 장식 (자체 벡터) */
    ctx.save(); ctx.strokeStyle = 'rgba(217,195,106,.85)'; ctx.fillStyle = 'rgba(217,195,106,.85)';
    [[130, -1], [W - 130, 1]].forEach(([bx2, dir]) => {
      const cy = hh / 2 + 6;
      ctx.beginPath(); ctx.moveTo(bx2, cy - 62); ctx.lineTo(bx2, cy + 62); ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.ellipse(bx2 + dir * 16, cy + i * 22, 16, 7, dir * 0.5, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.restore();
    T({ cy: hh / 2 - 4, size: 104, color: '#FFFFFF' });
    return hh;
  }
  if (hd === 'goods') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = c2; ctx.fillRect(0, 0, W, 24);
    ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(0, hh - 12, W, 12);
    ctx.fillStyle = c2; roundRect(ctx, W / 2 - 170, hh - 84, 340, 16, 8); ctx.fill();
    T({ cy: hh / 2 - 8, size: 104, color: '#FFFFFF' });
    return hh;
  }
  if (hd === 'chill') {
    const gr = ctx.createLinearGradient(0, 0, 0, hh);
    gr.addColorStop(0, '#E8F7FF'); gr.addColorStop(1, '#9FD5F2');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 26; i++) { const x = 40 + ((i * 197) % (W - 80)), y = 30 + ((i * 83) % (hh - 60)); ctx.beginPath(); ctx.arc(x, y, 4 + (i % 3) * 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, hh - 18, W, 18);
    T({ cy: hh / 2 - 4, size: 104, color: c1 });
    return hh;
  }
  if (hd === 'today') {
    ctx.fillStyle = '#111111'; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = c2; ctx.fillRect(0, hh - 22, W, 22);
    ctx.fillStyle = '#E11D2E';
    ctx.beginPath(); ctx.moveTo(W - 300, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 92); ctx.closePath(); ctx.fill();
    T({ cy: hh / 2 - 12, size: 110, color: c2 });
    return hh;
  }
  if (hd === 'bogo') {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
    ctx.fillStyle = c2; ctx.fillRect(0, 0, W, 22);
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    [-120, W + 120].forEach((x) => { ctx.beginPath(); ctx.arc(x, hh - 30, 190, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = c2; roundRect(ctx, 56, hh - 118, 236, 62, 31); ctx.fill();
    setFont(ctx, 34, 800, 0); ctx.fillStyle = '#2A0B3D'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('1+1 · 묶음', 174, hh - 86);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    T({ cy: (hh - 22) / 2 + 10, size: 100, color: '#FFFFFF' });
    return hh;
  }
  /* support — 농축산물 할인지원형(텍스트 배너형 자체 디자인 · 공식 로고/마크 0) */
  ctx.fillStyle = c1; ctx.fillRect(0, 0, W, hh);
  ctx.fillStyle = c2; ctx.fillRect(0, hh - 30, W, 30);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; roundRect(ctx, 60, 46, W - 120, hh - 112, 26); ctx.fill();
  T({ cy: (hh - 30) / 2, size: 100, color: '#FFFFFF' });
  return hh;
}

/* kind: titleHeader — 상단 타이틀 헤더 + 하단 순백/연크림 클린 행사 공간 */
function L_titleHeader(ctx, W, H, s, img, t) {
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  const hh = thHeader(ctx, W, s, t);
  if (s.handwrite) return;
  cbStack(cbBody(ctx, W, H, s, t, { ink: t.ink, accent: t.accent }), hh + 56, H - 116, { fill: 0.82, grow: 1.55 });
  const periodRaw = String(s.period || '').trim();
  const fnote = footerNote(s);
  setFont(ctx, 30, 600, 0); ctx.fillStyle = fade(t.ink || '#14161C', 0.55); ctx.textAlign = 'center';
  if (periodRaw) ctx.fillText(cutText(ctx, `판매기간 ${periodRaw}`, W - 200), W / 2, H - 62);
  ctx.textAlign = 'left';
  if (s.trial) { setFont(ctx, 24, 600, 0); ctx.fillStyle = fade(t.ink || '#14161C', 0.45); ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', W - 56, H - 112); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 56, H - 62, 26, fade(t.ink || '#14161C', 0.5));
}

/* kind: plainHeader — 상단 컬러 헤더 띠 + 얇은 테두리 + 순백/연미 무지 공간 (패턴·그라데이션 0) */
function L_plainHeader(ctx, W, H, s, img, t) {
  const paper = t.bg || '#FFFFFF';
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
  const hh = t.headerH || 300;
  const line = t.hd === 'line';
  if (line) {
    ctx.strokeStyle = '#1B1D22'; ctx.lineWidth = 5; ctx.strokeRect(30, 30, W - 60, H - 60);
    ctx.strokeStyle = 'rgba(27,29,34,.28)'; ctx.lineWidth = 2; ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.fillStyle = '#1B1D22'; ctx.fillRect(60, hh - 3, W - 120, 5);
    cbTitle(ctx, s, t, { cy: hh / 2 - 4, size: 96, min: 40, maxW: W - 200, color: '#14161C' });
  } else {
    ctx.fillStyle = t.hdr || t.accent; ctx.fillRect(0, 0, W, hh);
    cbTitle(ctx, s, t, { cy: hh / 2, size: 96, min: 40, maxW: W - 200, color: t.hdrInk || '#FFFFFF' });
    /* 본문 둘레 얇은 라운드 테두리 (장식 없음) */
    ctx.strokeStyle = t.hdr || t.accent; ctx.lineWidth = 5;
    roundRect(ctx, 40, hh + 36, W - 80, H - hh - 76, 28); ctx.stroke();
  }
  if (s.handwrite) return;
  const top = hh + 84, bot = line ? H - 96 : H - 96;
  cbStack(cbBody(ctx, W, H, s, t, { ink: t.ink || '#14161C', accent: t.accent || '#111111' }), top, bot - 44, { fill: 0.78, grow: 1.5 });
  const periodRaw = String(s.period || '').trim();
  if (periodRaw) {
    setFont(ctx, 28, 600, 0); ctx.fillStyle = fade(t.ink || '#14161C', 0.55); ctx.textAlign = 'center';
    ctx.fillText(cutText(ctx, `판매기간 ${periodRaw}`, W - 220), W / 2, bot);
    ctx.textAlign = 'left';
  }
  if (s.trial) { setFont(ctx, 24, 600, 0); ctx.fillStyle = fade(t.ink || '#14161C', 0.45); ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', W - 76, H - 52); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - 76, bot, 26, fade(t.ink || '#14161C', 0.5));
}

/* kind: notice — 매장일반 안내판 프리셋 (모두 문구 자유 편집 · 일반 POP 에디터 호환)
 * v3.8.2 — 안내판 클린 기본값: 작은 마트명·판매기간을 기본 숨김(noticeExtra 를 켜면 표시). */
function L_notice(ctx, W, H, s, img, t) {
  const v = t.variant || 'shopping';
  const nx = !!s.noticeExtra;   /* v3.8.2 — 매장안내에 마트명·판매기간 표시(기본 OFF) */
  const hdr = t.hdr || t.accent || '#FFD400';
  const ink = t.ink || '#14161C';
  const paper = t.bg || '#FFFFFF';
  const hh = t.headerH || 300;
  const hdrInk = t.hdrInk || (lightColor(hdr) ? '#141414' : '#FFFFFF');
  ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);

  if (v === 'reserve') {
    /* 깔끔한 외곽선형 */
    ctx.strokeStyle = hdr; ctx.lineWidth = 10; ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.strokeStyle = fade(hdr, 0.35); ctx.lineWidth = 3; ctx.strokeRect(54, 54, W - 108, H - 108);
    cbTitle(ctx, s, t, { cy: 200, size: 108, min: 44, maxW: W - 220, color: hdr });
    ctx.fillStyle = hdr; ctx.fillRect(W / 2 - 130, 286, 260, 8);
    if (s.handwrite) return;
    cbStack(cbBody(ctx, W, H, s, t, { ink, accent: hdr, noPrice: true, mart: nx }), 350, H - 130, { fill: 0.8, grow: 1.5 });
    return;
  }

  /* 공통 상단 컬러 헤더 */
  ctx.fillStyle = hdr; ctx.fillRect(0, 0, W, hh);
  cbTitle(ctx, s, t, { cy: hh / 2, size: 104, min: 42, maxW: W - 200, color: hdrInk });

  if (v === 'point') {
    /* 굵은 강조 박스형 */
    ctx.fillStyle = t.soft || '#EEF2FF';
    roundRect(ctx, 56, hh + 48, W - 112, H - hh - 190, 34); ctx.fill();
    ctx.strokeStyle = hdr; ctx.lineWidth = 12;
    roundRect(ctx, 56, hh + 48, W - 112, H - hh - 190, 34); ctx.stroke();
    if (s.handwrite) return;
    cbStack(cbBody(ctx, W, H, s, t, { ink, accent: hdr, noPrice: true, itemSize: 106, mart: nx }), hh + 104, H - 200, { fill: 0.82, grow: 1.55 });
    return;
  }
  if (v === 'signup') {
    /* 깔끔한 2단형 — 위: 큰 안내 문구 / 아래: 자세한 안내 */
    const p1y = hh + 46, p1h = 300;
    ctx.fillStyle = t.soft || '#E6F7F8';
    roundRect(ctx, 60, p1y, W - 120, p1h, 28); ctx.fill();
    ctx.fillStyle = hdr; roundRect(ctx, 60, p1y, 18, p1h, 9); ctx.fill();
    if (s.handwrite) return;
    /* 위 패널: 품목명(안내 문구)만, 아래 패널: 규격·문구 */
    const head = cbLine(ctx, s, { kind: 'item', role: 'item', text: String(s.item || '').trim(), size: 94, min: 44, weight: 800, track: -1, color: ink, maxW: W - 220, cx: W / 2 });
    if (String(s.item || '').trim()) head.draw(p1y + (p1h - head.h) / 2);
    const p2y = p1y + p1h + 34, p2h = H - 170 - p2y;
    ctx.fillStyle = t.bg || '#FFFFFF'; roundRect(ctx, 60, p2y, W - 120, p2h, 28); ctx.fill();
    ctx.strokeStyle = fade(hdr, 0.55); ctx.lineWidth = 4; roundRect(ctx, 60, p2y, W - 120, p2h, 28); ctx.stroke();
    const sub = [];
    if (specLine(s)) sub.push(cbLine(ctx, s, { kind: 'spec', role: 'spec', text: specLine(s), size: 50, min: 26, weight: 700, color: hdr, maxW: W - 200, cx: W / 2 }));
    if (String(s.note || '').trim()) sub.push(cbLine(ctx, s, { kind: 'note', role: 'note', text: String(s.note || '').trim(), size: 46, min: 24, weight: 700, color: fade(ink, 0.82), maxW: W - 200, cx: W / 2, gap: 26 }));
    if (sub.length) cbStack(sub, p2y + 54, p2y + p2h - 54, { fill: 0.8, grow: 1.4 });
    return;
  }
  if (v === 'coupon') {
    /* 고대비 레드/블루 — 굵은 테두리 + 큰 안내 문구 */
    ctx.strokeStyle = hdr; ctx.lineWidth = 14; ctx.strokeRect(30, hh + 30, W - 60, H - hh - 60);
    if (s.handwrite) return;
    cbStack(cbBody(ctx, W, H, s, t, { ink, accent: hdr, noPrice: true, itemSize: 118, mart: nx }), hh + 96, H - 190, { fill: 0.84, grow: 1.55 });
    if (nx && String(s.period || '').trim()) { setFont(ctx, 30, 700, 0); ctx.fillStyle = fade(ink, 0.62); ctx.textAlign = 'center'; ctx.fillText(cutText(ctx, `판매기간 ${s.period}`, W - 200), W / 2, H - 96); ctx.textAlign = 'left'; }
    return;
  }
  if (v === 'hours') {
    /* 표준 공지형 — 영업시간 / 휴무일 줄 구조 */
    if (s.handwrite) return;
    const rows = [
      { label: '영업시간', text: String(s.item || '').trim(), size: 84, color: ink },
      { label: '휴무일', text: specLine(s) || String(s.note || '').trim(), size: 64, color: ink },
    ].filter((r) => r.text);
    const blocks = [];
    rows.forEach((r, i) => {
      blocks.push({ h: 44, gap: i ? 44 : 0, kind: 'label', draw: (top) => {
        withRole(ctx, s, 'label', () => { setFont(ctx, 30, 800, 3); ctx.fillStyle = hdr; ctx.textAlign = 'center'; ctx.fillText(r.label, W / 2, top + 34); ctx.textAlign = 'left'; });
        ctx.fillStyle = fade(hdr, 0.4); ctx.fillRect(W / 2 - 56, top + 42, 112, 4);
      } });
      blocks.push(cbLine(ctx, s, { kind: i ? 'spec' : 'item', role: i ? 'spec' : 'item', text: r.text, size: r.size, min: 34, weight: 800, track: -1, color: r.color, maxW: W - 200, cx: W / 2, gap: 18 }));
      if (i === 0 && String(s.note || '').trim() && specLine(s)) {
        blocks.push(cbLine(ctx, s, { kind: 'note', role: 'note', text: String(s.note || '').trim(), size: 44, min: 24, weight: 700, color: fade(ink, 0.72), maxW: W - 220, cx: W / 2, gap: 18 }));
      }
    });
    cbStack(blocks, hh + 80, H - 140, { fill: 0.84, grow: 1.7 });
    return;
  }
  /* shopping(기본) — 상단 노랑 헤더 + 큰 안내 문구 */
  if (s.handwrite) return;
  cbStack(cbBody(ctx, W, H, s, t, { ink, accent: hdr, noPrice: true, itemSize: 116, mart: nx }), hh + 86, H - 170, { fill: 0.84, grow: 1.55 });
  if (nx && String(s.period || '').trim()) { setFont(ctx, 30, 700, 0); ctx.fillStyle = fade(ink, 0.62); ctx.textAlign = 'center'; ctx.fillText(cutText(ctx, `판매기간 ${s.period}`, W - 200), W / 2, H - 92); ctx.textAlign = 'left'; }
}

/* kind: a5 — A4 절반(A5) 전용 비율 틀 6종 (세로 1000×1419 ≈ 148:210 · 가로 1419×1000 ≈ 210:148) */
function L_a5(ctx, W, H, s, img, t) {
  const land = W > H;
  const v = t.variant || 'sale';
  const k = Math.min(W, H) / 1200;                 /* 0.833 */
  const ink = t.ink || '#14161C', accent = t.accent || '#E11D2E';
  const hh = Math.round((land ? 0.27 : 0.245) * H);
  const g = (n) => Math.round(n * k);
  ctx.fillStyle = t.bg || '#FFFFFF'; ctx.fillRect(0, 0, W, H);

  if (v === 'plain') {
    ctx.fillStyle = t.hdr || accent; ctx.fillRect(0, 0, W, hh);
    cbTitle(ctx, s, t, { cy: hh / 2, size: g(112), min: g(46), maxW: W - g(220), color: t.hdrInk || '#FFFFFF' });
    ctx.strokeStyle = t.hdr || accent; ctx.lineWidth = 5; roundRect(ctx, g(40), hh + g(34), W - g(80), H - hh - g(74), 26); ctx.stroke();
    if (s.handwrite) return;
    cbStack(cbBody(ctx, W, H, s, t, { ink, accent, scale: k * 0.94 }), hh + g(86), H - g(126), { fill: 0.78, grow: 1.5 });
    return;
  }
  if (v === 'notice') {
    ctx.fillStyle = t.hdr || '#FFD400'; ctx.fillRect(0, 0, W, hh);
    cbTitle(ctx, s, t, { cy: hh / 2, size: g(120), min: g(48), maxW: W - g(200), color: t.hdrInk || '#141414' });
    if (s.handwrite) return;
    /* v3.8.2 — 매장안내(A5)도 작은 마트명·판매기간 기본 숨김(noticeExtra 켜면 표시) */
    cbStack(cbBody(ctx, W, H, s, t, { ink, accent, scale: k * 0.98, itemSize: 124, noPrice: true, mart: !!s.noticeExtra }), hh + g(70), H - g(130), { fill: 0.84, grow: 1.55 });
    return;
  }
  /* sale / meat — 상단 타이틀 밴드 + 클린 행사 본문 */
  const band = t.hdr || accent, band2 = t.hdr2 || '#FFD400', bandInk = t.hdrInk || '#FFFFFF';
  ctx.fillStyle = band; ctx.fillRect(0, 0, W, hh);
  if (v === 'meat') {
    ctx.strokeStyle = 'rgba(201,169,97,.9)'; ctx.lineWidth = 3; ctx.strokeRect(g(40.5), g(40.5), W - g(81), hh - g(81));
    ctx.fillStyle = band2; ctx.fillRect(W / 2 - g(110), hh - g(76), g(220), 5);
  } else {
    ctx.fillStyle = band2; ctx.fillRect(0, 0, W, g(20));
    ctx.fillStyle = band2; ctx.fillRect(0, hh - g(24), W, g(24));
  }
  cbTitle(ctx, s, t, { cy: v === 'meat' ? hh / 2 - g(6) : (hh - g(24)) / 2 + g(8), size: g(v === 'meat' ? 118 : 126), min: g(46), maxW: W - g(200), color: bandInk });
  if (s.handwrite) return;
  const bodyTop = hh + g(46), bodyBot = H - g(96);
  cbStack(cbBody(ctx, W, H, s, t, { ink, accent, scale: k * (land ? 0.94 : 0.98) }), bodyTop, bodyBot, { fill: 0.84, grow: 1.55 });
  const periodRaw = String(s.period || '').trim();
  setFont(ctx, g(30), 600, 0); ctx.fillStyle = fade(ink, 0.55); ctx.textAlign = 'center';
  if (periodRaw) ctx.fillText(cutText(ctx, `판매기간 ${periodRaw}`, W - g(220)), W / 2, H - g(50));
  ctx.textAlign = 'left';
  if (s.trial) { setFont(ctx, g(24), 600, 0); ctx.fillStyle = fade(ink, 0.45); ctx.textAlign = 'right'; ctx.fillText('체험판 · 비회원', W - g(50), H - g(90)); ctx.textAlign = 'left'; }
  drawFooterNote(ctx, s, W - g(50), H - g(50), g(26), fade(ink, 0.5));
}

const LAYOUTS = {
  frame: L_frame,
  titleHeader: L_titleHeader, plainHeader: L_plainHeader, notice: L_notice, a5: L_a5,
  clean: L_clean, timesale: L_timesale, flash: L_flash, fresh: L_fresh,
  butcher: L_butcher, seafood: L_seafood, bogo: L_bogo, split: L_split,
  tred: L_tred, tyellow: L_tyellow, tink: L_tink, tstrike: L_tstrike, tbadge: L_tbadge,
  bigprice: L_bigprice, mart3: L_mart3, photoprice: L_photoprice,
  plain: L_plain, minimal: L_minimal, vivid: L_vivid,
  closing: L_closing, bundle: L_bundle, origin: L_origin, weekend: L_weekend,
  bgbase: L_bgBase,
  /* v3 신규 27종 */
  blankwhite: L_blankwhite, blankcream: L_blankcream, blankyellow: L_blankyellow, blankboard: L_blankboard, blankgrid: L_blankgrid,
  hm_yellow: L_hm_yellow, hm_redcard: L_hm_redcard, hm_warehouse: L_hm_warehouse, hm_whred: L_hm_whred,
  hm_fresh_origin: L_hm_fresh_origin, hm_flash: L_hm_flash, hm_bogo: L_hm_bogo, hm_compare: L_hm_compare,
  hm_md: L_hm_md, hm_esl: L_hm_esl, hm_endcap: L_hm_endcap, pick_today: L_pick_today,
  meat_grade: L_meat_grade, fish_auction: L_fish_auction, fruit_brix: L_fruit_brix, bakery_deli: L_bakery_deli,
  open_clearance: L_open_clearance, center: L_center,
};

export function drawPop(canvas, s, img, opts) {
  const t = s.template || TEMPLATES[0];
  const W = t.w || 1200, H = t.h || 1600;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  BOUNDS = { w: W, h: H };
  const ctx = canvas.getContext('2d');
  const main = !!(opts && opts.main);
  installTextHook(ctx);   /* v3.8.1 — 메인 캔버스뿐 아니라 저장·A4·일괄 출력에도 글자 색·외곽선·배경 반영 */
  const newMeta = () => ({
    roles: {}, photos: [], shapes: {}, W, H, mart: String(s.mart || ''),
    item: String(s.item || '').trim(), spec: String(s.spec || '').trim(), specLine: specLine(s),
    note: String(s.note || '').trim(), badge: String(s.badge || '').trim(),
    saleText: saleText(s), origText: Number(s.orig) > 0 ? won(Number(s.orig)) + '원' : '',
    pct: String(showPct(s) ? (pctOff(s.orig, s.sale) || '') : ''),
    evName: String((s.event && s.event.name) || '').trim(),
    evWhen: String((s.event && s.event.when) || '').trim(),
    evNote: String((s.event && s.event.note) || '').trim(),
  });
  const paint = (meta) => {
    ACTIVE_META = meta;
    POP_STYLE = (s && s.style) || null;
    CURRENT_S = s || null;
    ACTIVE_CTX = ctx;
    CUR = { scale: 1, font: BASE_FONT, role: '' };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    boxReset();
    // 6번 일러스트를 '배경바탕'으로 전환한 경우 — 그림을 화면 전체에 깔고 글자를 그 위에 얹는다.
    const bgImg = s.bgMode ? (s.bgImg || img) : null;
    /* 무지틀 맞춤 AI 배경 — 무지틀 5종(blank*)에서만, 글자보다 먼저 깔린다 */
    const blankKind = /^blank/.test(String(t.kind || ''));
    BLANK_BG = (blankKind && s.blankBgImg && (s.blankBgImg.naturalWidth || s.blankBgImg.width))
      ? { img: s.blankBgImg, opacity: s.blankBgOpacity == null ? 0.7 : Number(s.blankBgOpacity) } : null;
    try {
      if (bgImg && bgImg.naturalWidth) {
        L_bgBase(ctx, W, H, s, bgImg, t);
      } else {
        const fn = LAYOUTS[t.kind] || L_clean;
        /* v3.8.1 — 하단 행사 배너가 켜지면 배너 높이만큼 레이아웃을 위로 맞춰 넣는다(배너가 글자를 덮지 않게).
           센터형(center)은 자체적으로 evH를 이미 예약하므로 제외. */
        const evOn = hasEvent(s.event);
        const evBH = evOn ? (String((s.event && s.event.note) || '').trim() ? 128 : 88) : 0;
        if (evBH > 0 && t.kind !== 'center') {
          ctx.save();
          ctx.scale(1, (H - evBH) / H);
          fn(ctx, W, H, s, img, t);
          ctx.restore();
        } else {
          fn(ctx, W, H, s, img, t);
        }
      }
      /* v3.7.9 — 행사 배너도 역할(evname·evwhen·evnote) 기록을 위해 try 안에서 그린다 */
      eventBanner(ctx, W, H, s, t);
      /* 꾸미기 스티커 — 캔버스 내보내기·인쇄에도 그대로 합성된다 */
      { const metaKeep = ACTIVE_META; ACTIVE_META = null; try { drawStickers(ctx, s.stickers, W, H); } finally { ACTIVE_META = metaKeep; } }
    } finally {
      BLANK_BG = null; ACTIVE_META = null; POP_STYLE = null; CURRENT_S = null; ACTIVE_CTX = null;
    }
  };
  let meta = newMeta();
  if (roleHasRot(s)) {
    /* 회전이 하나라도 있으면 2패스 — 1패스로 역할별 중심(피벗)을 잰 뒤 2패스에서 그 중심으로 회전 */
    ROLE_PIVOTS = null;
    const m1 = newMeta();
    paint(m1);
    const piv = {};
    Object.keys(m1.roles).forEach((k) => {
      const b = m1.roles[k];
      piv[k] = { x: (b.l + b.r) / 2, y: (b.t + b.b) / 2 };
    });
    ROLE_PIVOTS = piv;
    meta = newMeta();
    paint(meta);
    ROLE_PIVOTS = null;
  } else {
    ROLE_PIVOTS = null;
    paint(meta);
  }
  CUR = { scale: 1, font: BASE_FONT, role: '' };
  /* 작업실 미리보기(main)만 편집용 히트박스 메타를 남긴다 — 썸네일·A4·엑셀 출력은 건드리지 않는다 */
  if (main) { try { window.__POP_META = meta; } catch (e) { /* 무시 */ } }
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
