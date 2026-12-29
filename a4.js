/* A4 분할 출력 — 1·2·4·6·8칸 배치 · 재단선 · 바로 인쇄 · JPEG/ZIP 저장
 * POP는 원본 비율(1200×1600 등)을 유지한 채 A4 칸 안에 맞춰 넣는다.
 * 페이지 캔버스: 1240×1754px (A4 150dpi) → 장당 1MB 이하 JPEG 보장 */
import { drawPop, encodeUnder1MB, kb, isTextKind } from './pop.js';
import { templateById } from './registry.js';
import { loadScript, triggerDownload, parseTextBulk, photoFor, resolveTemplate } from './bulk.js';

export const PAGE_W = 1240;
export const PAGE_H = 1754;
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

const $ = (id) => document.getElementById(id);
const safeName = (s) => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '');
const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

const S = {
  split: 4,
  fill: 'current',
  cut: true,
  pages: [],        // { blob, bytes, thumb }
  urls: [],
  busy: false,
  opts: null,
};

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
  const iw = PAGE_W - MARGIN * 2;
  const ih = PAGE_H - MARGIN * 2;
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
  const iw = PAGE_W - MARGIN * 2;
  const ih = PAGE_H - MARGIN * 2;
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
    ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, Math.min(bottomY, PAGE_H - 4)); ctx.stroke();
  }
  for (let r = 1; r < rowsUsed; r++) {
    const y = MARGIN + r * (ch + GUTTER) - GUTTER / 2;
    ctx.beginPath(); ctx.moveTo(4, y); ctx.lineTo(PAGE_W - 4, y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // 모서리 가위 표시
  ctx.strokeStyle = '#8A909C';
  ctx.lineWidth = 2.5;
  const tick = 26;
  [[4, 4, 1, 1], [PAGE_W - 4, 4, -1, 1], [4, PAGE_H - 4, 1, -1], [PAGE_W - 4, PAGE_H - 4, -1, -1]].forEach(([x, y, sx, sy]) => {
    ctx.beginPath(); ctx.moveTo(x, y + sy * tick); ctx.lineTo(x, y); ctx.lineTo(x + sx * tick, y); ctx.stroke();
  });
  ctx.restore();
}

/* ── 한 장 그리기 ── */
function renderPage(chunk, cells, cut = S.cut) {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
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

  if (cut && cells.length > 1) drawCutMarks(ctx, splitByN(cells.length), chunk.length);
  return canvas;
}

/* ── 미리보기 · 페이지 만들기 ── */
function thumbOf(canvas, w = 232) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round(w * (PAGE_H / PAGE_W));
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
    b.textContent = `${i + 1}쪽 · ${S.split}칸 · ${kb(p.bytes)}`;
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
    badge: row.badge || `${S.opts.getMart()} 특가세일!`,
    item: row.item,
    spec: row.spec,
    orig: row.orig,
    sale: row.sale,
    period: base.period,
    note: '',
    mart: S.opts.getMart(),
    trial: false,
    showPct: base.showPct,
    style: base.style,
    event: base.event,
    img: null,
  };
}

async function buildPages(silent = false) {
  if (S.busy) return false;
  const o = S.opts;
  if (!o) return false;
  if (o.gate && o.gate()) { if (!silent) o.onBlocked && o.onBlocked(); return false; }

  const split = splitByN(S.split);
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
    const needPhoto = !isTextKind(tpl.kind);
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
      const canvas = renderPage(chunk, cells);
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
  const split = splitByN(S.split);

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
  const split = splitByN(splitN);
  const cells = cellRects(split);
  const valid = (rows || []).filter((r) => !(r.errors && r.errors.length));
  if (!valid.length) return { pages: [], total: 0, count: 0, cancelled: false };
  const entries = [];
  for (let i = 0; i < valid.length; i++) {
    if (isCancelled && isCancelled()) return { pages: [], total: 0, count: valid.length, cancelled: true };
    const r = valid[i];
    const tpl = resolveTemplate(r.tpl, ctx.templateId);
    const e = {
      template: tpl,
      badge: r.badge || `${ctx.mart || '우리마트'} 특가세일!`,
      item: r.item, spec: r.spec, orig: r.orig, sale: r.sale,
      period: ctx.period || '', note: '', mart: ctx.mart || '우리마트', trial: false,
      showPct: ctx.showPct !== false, style: ctx.style, event: ctx.event,
      img: null,
    };
    if (!isTextKind(tpl.kind)) {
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
    const canvas = renderPage(entries.slice(p * cells.length, (p + 1) * cells.length), cells, cut);
    const enc = await encodeUnder1MB(canvas);
    pages.push({ blob: enc.blob, bytes: enc.blob ? enc.blob.size : 0, thumb: thumbOf(canvas) });
    canvas.width = 0; canvas.height = 0;
    await new Promise((res) => setTimeout(res, 0));
  }
  return { pages, total, count: entries.length, cancelled: false };
}

export { printBlobPages, zipPagesDownload };

/* ── UI ── */
function buildSplitButtons() {
  const box = $('a4SplitRow');
  if (!box) return;
  box.innerHTML = '';
  SPLITS.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell-pick' + (S.split === s.n ? ' on' : '');
    b.dataset.a4split = String(s.n);
    const t = document.createElement('b');
    t.textContent = s.name;
    const i = document.createElement('i');
    i.textContent = s.desc;
    b.appendChild(t); b.appendChild(i);
    b.addEventListener('click', () => {
      S.split = s.n;
      document.querySelectorAll('#a4SplitRow .cell-pick').forEach((x) => {
        x.classList.toggle('on', Number(x.dataset.a4split) === s.n);
      });
      releasePages();
      renderPreview();
      setProgress('');
      if (S.fill === 'current') buildPages(true);
    });
    box.appendChild(b);
  });
}

/* AI 에이전트 set_layout — A4 분할 수(1|2|4|8)를 바꾼다 (v3.3) */
export function setA4Split(n) {
  const num = Number(n);
  if (!SPLITS.some((s) => s.n === num)) return false;
  S.split = num;
  document.querySelectorAll('#a4SplitRow .cell-pick').forEach((x) => {
    x.classList.toggle('on', Number(x.dataset.a4split) === num);
  });
  releasePages();
  renderPreview();
  setProgress('');
  if (S.fill === 'current') buildPages(true);
  return true;
}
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
