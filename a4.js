/* A4 분할 출력 — 1·2·4·6·8칸 배치 · 재단선 · 바로 인쇄 · JPEG/ZIP 저장
 * POP는 원본 비율(1200×1600 등)을 유지한 채 A4 칸 안에 맞춰 넣는다.
 * 페이지 캔버스: 1240×1754px (A4 150dpi) → 장당 1MB 이하 JPEG 보장 */
import { drawPop, encodeUnder1MB, kb, isTextKind } from './pop.js';
import { templateById } from './registry.js';
import { loadScript, triggerDownload, parseTextBulk, photoFor, resolveTemplate } from './bulk.js';

export const PAGE_W = 1240;
export const PAGE_H = 1754;
/* v3.8.1 — A4 절반(A5) 출력: A4 세로 시트(1240×1754)에 A5 가로 2장(상·하) / A4 가로 시트(1754×1240)에 A5 세로 2장(좌·우) */
export function pageSize(land) { const l = land == null ? S.orient === 'landscape' : !!land; return l ? { w: PAGE_H, h: PAGE_W } : { w: PAGE_W, h: PAGE_H }; }
const MARGIN = 40;   // 페이지 바깥 여백(≈6.8mm)
const GUTTER = 18;   // 칸 사이 여백

export const SPLITS = [
  { n: 1, cols: 1, rows: 1, name: 'A4 1장', desc: '1칸' },
  { n: 2, cols: 1, rows: 2, name: 'A4 반틈', desc: '상·하 2칸' },
  { n: 4, cols: 2, rows: 2, name: 'A4 4분할', desc: '2×2 · 4칸' },
  { n: 6, cols: 2, rows: 3, name: 'A4 6분할', desc: '2×3 · 6칸' },
  { n: 8, cols: 2, rows: 4, name: 'A4 8분할', desc: '2×4 · 8칸' },
];
const splitByN = (n) => SPLITS.find((s) => s.n === Number(n)) || SPLITS[2];

/* v3.4 — A4 자유 숫자 분할: 1~48칸(가로 1~6 × 세로 1~8). N칸을 주면 A4 세로 비율(210:297)에 가장 가까운
   균형 격자 를 자동 계산한다 — 예: 3→1×3 · 9→3×3 · 10→2×5 · 12→3×4 · 16→4×4 · 20→4×5 · 24→4×6 · 36→6×6 */
export const SPLIT_COL_MAX = 6;
export const SPLIT_ROW_MAX = 8;
export const SPLIT_MAX = SPLIT_COL_MAX * SPLIT_ROW_MAX;

export function bestGrid(n) {
  const num = Math.max(1, Math.min(SPLIT_MAX, Math.round(Number(n) || 1)));
  let best = null;
  for (let cols = 1; cols <= SPLIT_COL_MAX; cols++) {
    for (let rows = 1; rows <= SPLIT_ROW_MAX; rows++) {
      if (cols * rows < num) continue;
      const extra = cols * rows - num;
      const ratio = (rows / cols) / (297 / 210);       /* A4 세로 비율에 가까울수록 균형 */
      const score = extra * 3 + Math.abs(Math.log(ratio)) * 2;
      if (!best || score < best.score - 1e-9) best = { cols, rows, score };
    }
  }
  return { cols: best.cols, rows: best.rows };
}

function gridSplit(cols, rows) {
  const n = cols * rows;
  return { n, cols, rows, name: `A4 ${n}분할`, desc: `${cols}×${rows} · ${n}칸` };
}

/* A4 도식 카드용 실측 치수(mm): a4.js 가 실제로 그리는 페이지(1240×1754px = 150dpi A4 210×297mm),
   바깥 여백 MARGIN(40px) · 칸 사이 GUTTER(18px) 를 그대로 반영한 「칸 한 개」 크기 */
export function splitMm(split) {
  let s;
  if (split && typeof split === 'object') s = split;
  else if (typeof split === 'number' && split === S.cols * S.rows) s = gridSplit(S.cols, S.rows);
  else s = splitByCount(split == null ? 4 : split);
  const ps = pageSize(split && typeof split === 'object' ? split.land : null);
  const wmm = ps.w === PAGE_H ? 297 : 210, hmm = ps.w === PAGE_H ? 210 : 297;
  const iw = ps.w - MARGIN * 2;
  const ih = ps.h - MARGIN * 2;
  const cw = (iw - GUTTER * (s.cols - 1)) / s.cols;
  const ch = (ih - GUTTER * (s.rows - 1)) / s.rows;
  return { w: Math.round(cw * wmm / ps.w), h: Math.round(ch * hmm / ps.h) };
}

const $ = (id) => document.getElementById(id);
const safeName = (s) => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '');
const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

const S = {
  split: 4,
  cols: 2, rows: 2,      /* v3.4 — 실제 격자(자유 분할). split = cols × rows */
  orient: 'portrait',    /* v3.8.1 — A4 절반(A5) 세로 2장은 A4 가로 시트(landscape)로 */
  fill: 'current',
  cut: true,
  pages: [],        // { blob, bytes, thumb }
  urls: [],
  busy: false,
  opts: null,
};

export function currentSplit() { return gridSplit(S.cols, S.rows); }
export function splitByCount(n) { const g = bestGrid(n); return gridSplit(g.cols, g.rows); }

const imgCache = new Map();
function loadPhoto(src) {
  if (!src) return Promise.resolve(null);
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imgCache.set(src, p);
  return p;
}

/* ── 칸 좌표 ── */
function cellRects(split) {
  const ps = pageSize();
  const iw = ps.w - MARGIN * 2;
  const ih = ps.h - MARGIN * 2;
  const cw = (iw - GUTTER * (split.cols - 1)) / split.cols;
  const ch = (ih - GUTTER * (split.rows - 1)) / split.rows;
  const out = [];
  for (let r = 0; r < split.rows; r++) {
    for (let c = 0; c < split.cols; c++) {
      out.push({ x: MARGIN + c * (cw + GUTTER), y: MARGIN + r * (ch + GUTTER), w: cw, h: ch });
    }
  }
  return out;
}

function drawCutMarks(ctx, split, used) {
  const ps = pageSize();
  const iw = ps.w - MARGIN * 2;
  const ih = ps.h - MARGIN * 2;
  const cw = (iw - GUTTER * (split.cols - 1)) / split.cols;
  const ch = (ih - GUTTER * (split.rows - 1)) / split.rows;
  const rowsUsed = Math.max(1, Math.ceil((used || split.n) / split.cols));
  const bottomY = MARGIN + (rowsUsed - 1) * (ch + GUTTER) + ch + 10;
  ctx.save();
  ctx.strokeStyle = '#8A909C';
  ctx.lineWidth = 2;
  ctx.setLineDash([11, 9]);
  for (let c = 1; c < split.cols; c++) {
    const x = MARGIN + c * (cw + GUTTER) - GUTTER / 2;
    ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, Math.min(bottomY, ps.h - 4)); ctx.stroke();
  }
  for (let r = 1; r < rowsUsed; r++) {
    const y = MARGIN + r * (ch + GUTTER) - GUTTER / 2;
    ctx.beginPath(); ctx.moveTo(4, y); ctx.lineTo(ps.w - 4, y); ctx.stroke();
  }
  ctx.setLineDash([]);
  /* A4 절반(A5) 재단선은 가운데 한 줄만 — 이미 grid 로 그려지므로 추가 표시 없음 */
  // 모서리 가위 표시
  ctx.strokeStyle = '#8A909C';
  ctx.lineWidth = 2.5;
  const tick = 26;
  [[4, 4, 1, 1], [ps.w - 4, 4, -1, 1], [4, ps.h - 4, 1, -1], [ps.w - 4, ps.h - 4, -1, -1]].forEach(([x, y, sx, sy]) => {
    ctx.beginPath(); ctx.moveTo(x, y + sy * tick); ctx.lineTo(x, y); ctx.lineTo(x + sx * tick, y); ctx.stroke();
  });
  ctx.restore();
}

/* ── 한 장 그리기 ── */
function renderPage(chunk, cells, cut = S.cut, split = null) {
  const ps = pageSize();
  const canvas = document.createElement('canvas');
  canvas.width = ps.w;
  canvas.height = ps.h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, ps.w, ps.h);
  ctx.imageSmoothingQuality = 'high';

  chunk.forEach((entry, i) => {
    const cell = cells[i];
    if (!cell) return;
    const t = entry.template;
    const w = t.w || 1200, h = t.h || 1600;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    drawPop(off, entry, entry.img || null);

    const sc = Math.min(cell.w / w, cell.h / h);
    const dw = w * sc, dh = h * sc;
    const dx = cell.x + (cell.w - dw) / 2;
    const dy = cell.y + (cell.h - dh) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.16)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();
    ctx.drawImage(off, dx, dy, dw, dh);
  });

  if (cut && cells.length > 1) drawCutMarks(ctx, split || splitByCount(cells.length), chunk.length);
  return canvas;
}

/* ── 미리보기 · 페이지 만들기 ── */
function thumbOf(canvas, w = 232) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round(w * ((canvas.height || PAGE_H) / (canvas.width || PAGE_W)));
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(canvas, 0, 0, c.width, c.height);
  return c;
}

function releasePages() {
  S.pages = [];
  S.urls.forEach((u) => URL.revokeObjectURL(u));
  S.urls = [];
}

function renderPreview() {
  const box = $('a4Preview');
  if (!box) return;
  box.innerHTML = '';
  S.pages.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'a4-page-card';
    card.appendChild(p.thumb);
    const b = document.createElement('b');
    b.textContent = `${i + 1}쪽 · ${S.cols * S.rows}칸(${S.cols}×${S.rows}) · ${kb(p.bytes)}`;
    card.appendChild(b);
    box.appendChild(card);
  });
}

function setProgress(text) {
  const el = $('a4Progress');
  if (el) el.textContent = text || '';
}

function baseEntry() {
  const base = S.opts.getPop();
  return { ...base, img: S.opts.getImage() };
}

function rowEntry(row, tpl, base) {
  return {
    template: tpl,
    badge: row.badge || base.badge || `${S.opts.getMart()} 특가세일!`,
    item: row.item,
    spec: row.spec,
    orig: row.orig,
    sale: row.sale,
    period: base.period,
    note: base.note || '',
    mart: S.opts.getMart(),
    trial: false,
    showPct: base.showPct,
    style: base.style,
    event: base.event,
    stickers: base.stickers || [],
    bgMode: !!base.bgMode, bgStyle: base.bgStyle || 'margin',
    photoOff: !!base.photoOff, handwrite: !!base.handwrite,
    blankBgImg: base.blankBgImg || null, blankBgOpacity: base.blankBgOpacity,
    img: null,
  };
}

async function buildPages(silent = false) {
  if (S.busy) return false;
  const o = S.opts;
  if (!o) return false;
  if (o.gate && o.gate()) { if (!silent) o.onBlocked && o.onBlocked(); return false; }

  const split = currentSplit();
  const cells = cellRects(split);
  const base = baseEntry();
  const tpl = base.template;

  let entries = [];
  if (S.fill === 'list') {
    const rows = parseTextBulk($('a4List') ? $('a4List').value : '', 200);
    if (!rows.length) {
      setProgress('목록이 비어 있습니다. 한 줄에 「상품명, 정상가, 판매가」로 넣어 주세요.');
      if (!silent) o.toast('목록을 먼저 넣어 주세요.');
      return false;
    }
    const needPhoto = !isTextKind(tpl.kind) && !tpl.noPhoto;
    setProgress(`사진·상품 준비 중… (${rows.length}개)`);
    for (const r of rows) {
      const e = rowEntry(r, tpl, base);
      if (needPhoto) {
        const src = photoFor(r.item);
        if (src) e.img = await loadPhoto(src);
      }
      entries.push(e);
    }
    if ($('a4ListNote')) $('a4ListNote').textContent = `${rows.length}개 상품 · A4 ${Math.ceil(rows.length / cells.length)}장으로 배치합니다.`;
  } else {
    for (let i = 0; i < cells.length; i++) entries.push(base);
  }

  S.busy = true;
  setBusy(true);
  S.key = o.getKey ? o.getKey() : '';
  releasePages();
  try {
    const total = Math.ceil(entries.length / cells.length);
    for (let p = 0; p < total; p++) {
      const chunk = entries.slice(p * cells.length, (p + 1) * cells.length);
      setProgress(`A4 ${total}장 중 ${p + 1}장 만드는 중…`);
      const canvas = renderPage(chunk, cells, S.cut, split);
      const enc = await encodeUnder1MB(canvas);
      S.pages.push({ blob: enc.blob, bytes: enc.blob ? enc.blob.size : 0, thumb: thumbOf(canvas) });
      canvas.width = 0; canvas.height = 0;
      await new Promise((r) => setTimeout(r, 0));
    }
    renderPreview();
    const bytes = S.pages.reduce((a, p) => a + p.bytes, 0);
    const over = S.pages.some((p) => p.bytes > 1024 * 1024);
    setProgress(`A4 ${S.pages.length}장 준비 완료 · 장당 평균 ${kb(Math.round(bytes / S.pages.length))}${over ? ' · 1MB 초과 장이 있습니다' : ' · 모두 1MB 이하 ✓'}`);
    o.log && o.log('A4', `${o.getMart()} · ${split.name} · ${S.fill === 'list' ? '목록' : '현재상품'} · ${entries.length}칸 · ${S.pages.length}장`);
    return true;
  } catch (err) {
    setProgress('A4 미리보기를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.');
    return false;
  } finally {
    S.busy = false;
    setBusy(false);
  }
}

function setBusy(on) {
  ['btnA4Build', 'btnA4Print', 'btnA4Save'].forEach((id) => {
    const b = $(id);
    if (b) b.disabled = on;
  });
}

/* 지금 상품·틀과 미리보기가 같은지 */
function isFresh() {
  if (!S.pages.length) return false;
  if (S.fill !== 'current') return true;
  const o = S.opts;
  return !o.getKey || S.key === o.getKey();
}

/* ── 인쇄 ── */
async function printBlobPages(pages) {
  if (!pages || !pages.length) return;
  const area = $('a4PrintArea');
  if (!area) return;
  area.innerHTML = '';
  S.urls.forEach((u) => URL.revokeObjectURL(u));
  S.urls = [];
  const imgs = pages.map((p) => {
    const page = document.createElement('div');
    page.className = 'a4-page';
    const img = document.createElement('img');
    const url = URL.createObjectURL(p.blob);
    S.urls.push(url);
    img.src = url;
    img.alt = '';
    page.appendChild(img);
    area.appendChild(page);
    return img;
  });
  await Promise.all(imgs.map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
  await new Promise((r) => setTimeout(r, 160));
  window.print();
}

async function printPages() {
  if (!isFresh()) {
    const ok = await buildPages();
    if (!ok || !S.pages.length) return;
  }
  await printBlobPages(S.pages);
}

/* ── 저장 ── */
/* pages([{blob,bytes}]) → 장당 JPEG 1장이면 바로 저장, 2장 이상이면 ZIP 한 파일 */
async function zipPagesDownload(pages, baseName, onProgress) {
  if (!pages || !pages.length) return 0;
  if (pages.length === 1) {
    triggerDownload(pages[0].blob, `${baseName}.jpg`);
    return pages[0].bytes || (pages[0].blob ? pages[0].blob.size : 0);
  }
  await loadScript('jszip');
  const zip = new window.JSZip();
  const folder = zip.folder('A4');
  pages.forEach((p, i) => {
    folder.file(`${baseName}_${String(i + 1).padStart(3, '0')}.jpg`, p.blob);
  });
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' },
    (m) => { if (onProgress) onProgress(m.percent); });
  triggerDownload(blob, `${baseName}_${pages.length}장.zip`);
  return blob.size;
}

async function savePages() {
  if (!isFresh()) {
    const ok = await buildPages();
    if (!ok || !S.pages.length) return;
  }
  const o = S.opts;
  if (o.gate && o.gate()) { o.onBlocked && o.onBlocked(); return; }
  const mart = safeName(o.getMart()) || '마트';
  const stamp = ymd(new Date());
  const split = currentSplit();

  if (S.pages.length === 1) {
    const name = `${mart}_A4${split.n}분할_${stamp}.jpg`;
    triggerDownload(S.pages[0].blob, name);
    o.toast && o.toast(`저장 완료 · ${name} · ${kb(S.pages[0].bytes)}`);
    return;
  }
  setProgress('ZIP으로 묶는 중…');
  try {
    const bytes = await zipPagesDownload(S.pages, `${mart}_A4${split.n}분할_${stamp}`);
    setProgress(`ZIP 저장 완료 · ${S.pages.length}장 · ${kb(bytes)}`);
    o.toast && o.toast(`A4 ${S.pages.length}장 ZIP 저장 완료`);
  } catch (err) {
    setProgress('ZIP 저장 실패 — 인터넷 연결을 확인하거나 장당 JPEG로 다시 시도해 주세요.');
  }
}

/* ── 엑셀 대량 목록 → A4 여러 장(연속 인쇄 · 페이지 ZIP) ──
 * ctx: { templateId, mart, period, showPct, style, event, fallbackImg, cut }
 * rows: bulk.js 행 객체 배열(오류 행은 건너뜀) */
export async function buildBulkA4Pages(rows, ctx, splitN, onProgress, isCancelled) {
  /* splitN: {cols, rows} 객체(현재 격자) 또는 숫자(→ 가장 균형 잡힌 격자 자동 계산) */
  const split = (splitN && typeof splitN === 'object' && splitN.cols && splitN.rows)
    ? gridSplit(Math.round(splitN.cols), Math.round(splitN.rows))
    : splitByCount(splitN == null ? 4 : splitN);
  const cells = cellRects(split);
  const valid = (rows || []).filter((r) => !(r.errors && r.errors.length));
  if (!valid.length) return { pages: [], total: 0, count: 0, cancelled: false };
  const entries = [];
  for (let i = 0; i < valid.length; i++) {
    if (isCancelled && isCancelled()) return { pages: [], total: 0, count: valid.length, cancelled: true };
    const r = valid[i];
    let tpl = resolveTemplate(r.tpl, ctx.templateId);
    if (ctx.palette && tpl && tpl.id === ctx.templateId) {
      const pal = ctx.palette;
      tpl = { ...tpl, bg: pal.bg || tpl.bg, accent: pal.accent || tpl.accent, ink: pal.ink || tpl.ink, soft: pal.soft || tpl.soft };
    }
    const e = {
      template: tpl,
      badge: r.badge || ctx.badge || `${ctx.mart || '우리마트'} 특가세일!`,
      item: r.item, spec: r.spec, orig: r.orig, sale: r.sale,
      /* v3.8.0 — 행 판매기간(투게더포스 특매매입기간)이 있으면 우선 적용 */
      period: r.period || ctx.period || '', note: ctx.note || '', mart: ctx.mart || '우리마트', trial: false,
      showPct: ctx.showPct !== false, style: ctx.style, event: ctx.event,
      /* v3.4 — 메인 작업실 설정(스티커·무지틀 AI 배경·배경 모드)도 A4 인쇄에 그대로 */
      stickers: ctx.stickers || [], bgMode: !!ctx.bgMode, bgStyle: ctx.bgStyle || 'margin',
      photoOff: !!ctx.photoOff, handwrite: !!ctx.handwrite,
      blankBgImg: ctx.blankBgImg || null, blankBgOpacity: ctx.blankBgOpacity == null ? 0.7 : ctx.blankBgOpacity,
      img: null,
    };
    if (!isTextKind(tpl.kind) && !tpl.noPhoto) {
      const src = photoFor(r.item);
      if (src) { const im = await loadPhoto(src); if (im) e.img = im; }
      if (!e.img) e.img = ctx.fallbackImg || null;
    }
    entries.push(e);
    if (onProgress && (i % 8 === 0 || i === valid.length - 1)) {
      onProgress('prep', i + 1, valid.length, r.item);
      await new Promise((res) => setTimeout(res, 0));
    }
  }
  const pages = [];
  const total = Math.ceil(entries.length / cells.length);
  const cut = ctx.cut !== false;
  for (let p = 0; p < total; p++) {
    if (isCancelled && isCancelled()) return { pages, total, count: entries.length, cancelled: true };
    if (onProgress) onProgress('page', p + 1, total, '');
    const canvas = renderPage(entries.slice(p * cells.length, (p + 1) * cells.length), cells, cut, split);
    const enc = await encodeUnder1MB(canvas);
    pages.push({ blob: enc.blob, bytes: enc.blob ? enc.blob.size : 0, thumb: thumbOf(canvas) });
    canvas.width = 0; canvas.height = 0;
    await new Promise((res) => setTimeout(res, 0));
  }
  return { pages, total, count: entries.length, cancelled: false };
}

export { printBlobPages, zipPagesDownload };

/* ── UI · v3.4 A4 분할 도식 카드 + 직접 숫자 분할(1~48칸 · 가로 1~6 × 세로 1~8) ── */
let splitTimer = 0;

function fillSheet(el, cols, rows) {
  el.style.setProperty('--c', String(cols));
  el.style.setProperty('--r', String(rows));
  while (el.firstChild) el.removeChild(el.firstChild);
  const n = cols * rows;
  for (let i = 0; i < n; i++) el.appendChild(document.createElement('i'));
}

function splitCard(s) {
  const mm = splitMm(s);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'a4-card' + (S.cols === s.cols && S.rows === s.rows ? ' on' : '');
  b.dataset.a4split = String(s.n);
  b.dataset.a4cols = String(s.cols);
  b.dataset.a4rows = String(s.rows);
  b.setAttribute('aria-pressed', String(S.cols === s.cols && S.rows === s.rows));
  b.setAttribute('aria-label', `A4 ${s.n}분할 · ${s.cols}×${s.rows} · ${s.n}칸 · 칸 ${mm.w}×${mm.h}mm`);
  b.title = `${s.name} · ${s.desc} · 칸 ${mm.w}×${mm.h}mm`;
  const sheet = document.createElement('span');
  sheet.className = 'a4-sheet';
  sheet.setAttribute('aria-hidden', 'true');
  fillSheet(sheet, s.cols, s.rows);
  b.appendChild(sheet);
  const t = document.createElement('b');
  t.textContent = `${s.n}분할`;
  const d = document.createElement('span');
  d.className = 'a4-desc';
  d.textContent = `${s.cols}×${s.rows} · ${s.n}칸`;
  const m = document.createElement('em');
  m.textContent = `칸 ${mm.w}×${mm.h}mm`;
  b.appendChild(t); b.appendChild(d); b.appendChild(m);
  return b;
}

function customBox() {
  const box = document.createElement('div');
  box.className = 'a4-custom';
  const row = (label) => {
    const r = document.createElement('div');
    r.className = 'a4c-row';
    const l = document.createElement('span');
    l.className = 'a4c-lbl';
    l.textContent = label;
    r.appendChild(l);
    return r;
  };
  const btn = (attr, text, aria) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'a4c-btn';
    b.setAttribute(attr, '1');
    b.setAttribute('aria-label', aria);
    b.textContent = text;
    return b;
  };
  const out = (attr, cls) => {
    const o = document.createElement('output');
    o.className = cls || 'a4c-num';
    o.setAttribute(attr, '1');
    o.textContent = '';
    return o;
  };

  /* ① 분할 수 − [N] + (1~48칸 · 균형 격자 자동) */
  const r1 = row('분할 수');
  r1.appendChild(btn('data-a4dec', '−', '분할 수 줄이기'));
  r1.appendChild(out('data-a4n', 'a4c-num'));
  r1.appendChild(btn('data-a4inc', '+', '분할 수 늘리기'));
  const u1 = document.createElement('span');
  u1.className = 'a4c-unit';
  u1.textContent = '칸 자동 (1~48)';
  r1.appendChild(u1);
  box.appendChild(r1);

  /* ② 가로 칸 × 세로 줄 직접 조절 */
  const r2 = row('가로 × 세로');
  r2.appendChild(btn('data-a4coldec', '−', '가로 칸 줄이기'));
  r2.appendChild(out('data-a4colout', 'a4c-num sm'));
  r2.appendChild(btn('data-a4colinc', '+', '가로 칸 늘리기'));
  const x = document.createElement('span');
  x.className = 'a4c-x';
  x.textContent = '×';
  r2.appendChild(x);
  r2.appendChild(btn('data-a4rowdec', '−', '세로 줄 줄이기'));
  r2.appendChild(out('data-a4rowout', 'a4c-num sm'));
  r2.appendChild(btn('data-a4rowinc', '+', '세로 줄 늘리기'));
  const u2 = document.createElement('span');
  u2.className = 'a4c-unit';
  u2.textContent = '칸 (가로 1~6 · 세로 1~8)';
  r2.appendChild(u2);
  box.appendChild(r2);

  /* ③ 실시간 미니 A4 도식 + 실제 칸 크기(mm) */
  const pv = document.createElement('div');
  pv.className = 'a4c-preview';
  const mini = document.createElement('span');
  mini.className = 'a4-sheet a4-sheet-lg';
  mini.setAttribute('data-a4mini', '1');
  mini.setAttribute('aria-hidden', 'true');
  pv.appendChild(mini);
  const meta = document.createElement('div');
  meta.className = 'a4c-meta';
  const ti = document.createElement('b');
  ti.setAttribute('data-a4title', '1');
  const sz = document.createElement('span');
  sz.className = 'a4c-size';
  sz.setAttribute('data-a4size', '1');
  const hint = document.createElement('span');
  hint.className = 'a4c-hint';
  hint.textContent = '세로 A4 210×297mm · 여백·간격까지 실제 인쇄와 같은 비율';
  meta.appendChild(ti); meta.appendChild(sz); meta.appendChild(hint);
  pv.appendChild(meta);
  box.appendChild(pv);
  return box;
}

function clientBoxes() { return [...document.querySelectorAll('.a4-split')]; }

function syncSplitUi() {
  const n = S.cols * S.rows;
  const mm = splitMm({ cols: S.cols, rows: S.rows, n, land: S.orient === 'landscape' });
  const a5land = S.orient === 'portrait' && S.cols === 1 && S.rows === 2;
  const a5port = S.orient === 'landscape' && S.cols === 2 && S.rows === 1;
  clientBoxes().forEach((box) => {
    box.querySelectorAll('[data-a5half]').forEach((x) => {
      const on = x.dataset.a5half === 'land' ? a5land : a5port;
      x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on));
    });
    box.querySelectorAll('button[data-a4split]').forEach((x) => {
      const on = Number(x.dataset.a4cols) === S.cols && Number(x.dataset.a4rows) === S.rows;
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', String(on));
    });
    box.querySelectorAll('[data-a4n]').forEach((x) => { x.textContent = String(n); });
    box.querySelectorAll('[data-a4colout]').forEach((x) => { x.textContent = String(S.cols); });
    box.querySelectorAll('[data-a4rowout]').forEach((x) => { x.textContent = String(S.rows); });
    box.querySelectorAll('[data-a4title]').forEach((x) => { x.textContent = `${n}분할 · ${S.cols}×${S.rows}`; });
    box.querySelectorAll('[data-a4size]').forEach((x) => { x.textContent = `칸 ${mm.w}×${mm.h}mm`; });
    box.querySelectorAll('[data-a4mini]').forEach((x) => fillSheet(x, S.cols, S.rows));
    box.querySelectorAll('[data-a4dec]').forEach((x) => { x.disabled = n <= 1; });
    box.querySelectorAll('[data-a4inc]').forEach((x) => { x.disabled = n >= SPLIT_MAX; });
    box.querySelectorAll('[data-a4coldec]').forEach((x) => { x.disabled = S.cols <= 1; });
    box.querySelectorAll('[data-a4colinc]').forEach((x) => { x.disabled = S.cols >= SPLIT_COL_MAX; });
    box.querySelectorAll('[data-a4rowdec]').forEach((x) => { x.disabled = S.rows <= 1; });
    box.querySelectorAll('[data-a4rowinc]').forEach((x) => { x.disabled = S.rows >= SPLIT_ROW_MAX; });
  });
}

function afterSplitChange() {
  const hadPages = S.pages.length > 0;
  S.split = S.cols * S.rows;
  syncSplitUi();
  releasePages();
  renderPreview();
  setProgress('');
  clearTimeout(splitTimer);
  if (hadPages && S.fill === 'current') splitTimer = setTimeout(() => { if (!S.busy) buildPages(true); }, 220);
}

function setSplitGrid(cols, rows, orient) {
  S.cols = Math.max(1, Math.min(SPLIT_COL_MAX, Math.round(Number(cols) || 1)));
  S.rows = Math.max(1, Math.min(SPLIT_ROW_MAX, Math.round(Number(rows) || 1)));
  S.orient = orient === 'landscape' ? 'landscape' : (orient === 'portrait' ? 'portrait' : 'portrait');
  afterSplitChange();
}

function onSplitBoxClick(e) {
  const t = e.target && e.target.closest ? e.target.closest('button') : null;
  if (!t) return;
  if (t.dataset && t.dataset.a5half) {
    if (t.dataset.a5half === 'port') setSplitGrid(2, 1, 'landscape');   /* A4 가로 시트에 A5 세로 2장 */
    else setSplitGrid(1, 2, 'portrait');                                /* A4 세로 시트에 A5 가로 2장 */
    return;
  }
  if (t.dataset && t.dataset.a4split) {
    const s = SPLITS.find((x) => x.n === Number(t.dataset.a4split));
    if (s) setSplitGrid(s.cols, s.rows, 'portrait');
    return;
  }
  if (t.hasAttribute('data-a4dec')) { const g = bestGrid(S.cols * S.rows - 1); setSplitGrid(g.cols, g.rows, 'portrait'); return; }
  if (t.hasAttribute('data-a4inc')) { const g = bestGrid(S.cols * S.rows + 1); setSplitGrid(g.cols, g.rows, 'portrait'); return; }
  if (t.hasAttribute('data-a4coldec')) { setSplitGrid(S.cols - 1, S.rows); return; }
  if (t.hasAttribute('data-a4colinc')) { setSplitGrid(S.cols + 1, S.rows); return; }
  if (t.hasAttribute('data-a4rowdec')) { setSplitGrid(S.cols, S.rows - 1); return; }
  if (t.hasAttribute('data-a4rowinc')) { setSplitGrid(S.cols, S.rows + 1); return; }
}

/* v3.8.1 — A4 절반(A5) 원탭 버튼: 가로(상·하 2칸) / 세로(좌·우 2칸, A4 가로 시트) */
function a5HalfRow() {
  const row = document.createElement('div');
  row.className = 'a4-a5-row';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'A4 절반 (A5) 출력');
  const mk = (mode, label, sub) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'a4-a5-btn'; b.dataset.a5half = mode;
    b.setAttribute('aria-pressed', 'false');
    b.title = `A4 절반 (A5) · ${sub}`;
    const t = document.createElement('b'); t.textContent = label;
    const s = document.createElement('span'); s.textContent = sub;
    b.appendChild(t); b.appendChild(s);
    return b;
  };
  const lb = document.createElement('span'); lb.className = 'a4-a5-lbl'; lb.textContent = '📐 A4 절반 (A5)';
  row.appendChild(lb);
  row.appendChild(mk('land', 'A4 절반 가로', 'A5 210×148 · 상·하 2칸'));
  row.appendChild(mk('port', 'A4 절반 세로', 'A5 148×210 · 좌·우 2칸'));
  return row;
}

function buildSplitButtons() {
  /* 패널 8(#a4SplitRow)과 엑셀 전체 출력 바(#bulkSplitRow) 두 곳에 같은 피커를 그리고 함께 동기화 */
  ['a4SplitRow', 'bulkSplitRow'].forEach((id) => {
    const box = $(id);
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(a5HalfRow());
    const cards = document.createElement('div');
    cards.className = 'a4-cards';
    SPLITS.forEach((s) => cards.appendChild(splitCard(s)));
    box.appendChild(cards);
    box.appendChild(customBox());
    if (box.dataset.a4bound !== '1') {
      box.dataset.a4bound = '1';
      box.addEventListener('click', onSplitBoxClick);
    }
  });
  syncSplitUi();
}

/* AI 에이전트 set_layout — A4 분할 수(1~48 정수 · 1|2|4|6|8|9|12|16…)를 바꾼다 → 균형 격자 자동 (v3.4) */
export function setA4Split(n) {
  const num = Math.round(Number(n));
  if (!isFinite(num) || num < 1 || num > SPLIT_MAX) return false;
  const g = bestGrid(num);
  setSplitGrid(g.cols, g.rows);
  return true;
}

/* 직접 격자 지정 (가로 cols 1~6 × 세로 rows 1~8) */
export function setA4Grid(cols, rows) {
  const c = Math.round(Number(cols)), r = Math.round(Number(rows));
  if (!isFinite(c) || !isFinite(r) || c < 1 || c > SPLIT_COL_MAX || r < 1 || r > SPLIT_ROW_MAX) return false;
  setSplitGrid(c, r);
  return true;
}
export function getA4SplitSpec() { return currentSplit(); }
export function getA4Split() { return S.split; }

export function initA4(opts) {
  S.opts = opts;
  buildSplitButtons();

  document.querySelectorAll('[data-a4fill]').forEach((b) => {
    b.addEventListener('click', () => {
      S.fill = b.dataset.a4fill === 'list' ? 'list' : 'current';
      document.querySelectorAll('[data-a4fill]').forEach((x) => x.classList.toggle('on', x === b));
      const wrap = $('a4ListWrap');
      if (wrap) wrap.hidden = S.fill !== 'list';
      if (S.fill === 'list') {
        const ta = $('a4List');
        if (ta && !ta.value && opts.getBulkText) ta.value = opts.getBulkText();
      }
      releasePages();
      renderPreview();
      setProgress('');
    });
  });

  const cutBtn = $('btnA4Cut');
  if (cutBtn) {
    cutBtn.addEventListener('click', () => {
      S.cut = !S.cut;
      cutBtn.classList.toggle('on', S.cut);
      cutBtn.setAttribute('aria-checked', String(S.cut));
      const em = cutBtn.querySelector('em');
      if (em) em.textContent = S.cut ? 'ON' : 'OFF';
      releasePages();
      renderPreview();
      setProgress('');
    });
  }

  $('btnA4Build')?.addEventListener('click', () => buildPages());
  $('btnA4Print')?.addEventListener('click', printPages);
  $('btnA4Save')?.addEventListener('click', savePages);

  /* 현재 상품·틀이 바뀌면 A4 미리보기를 조용히 다시 만든다 */
  let reTimer = 0;
  window.addEventListener('mps:pop-changed', () => {
    if (!S.pages.length) return;
    clearTimeout(reTimer);
    reTimer = setTimeout(() => { if (!S.busy) buildPages(true); }, 500);
  });
}

export function refreshA4() {
  releasePages();
  renderPreview();
  setProgress('');
}
