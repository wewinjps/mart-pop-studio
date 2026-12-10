/* 엑셀·CSV 대량 제작 — 파싱 · 일괄 렌더 · ZIP */
import { ITEMS } from './data.js';
import { drawPop, encodeUnder1MB, kb } from './pop.js';
import { templateById, allTemplates } from './registry.js';

export const CSV_COLUMNS = ['품목명', '규격', '정상판매가', '할인판매가', '배지문구', '틀번호'];
export const MAX_ROWS = 200;

const CDN = {
  xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  jszip: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
};
const loadedScripts = {};

export function loadScript(key) {
  if (loadedScripts[key]) return loadedScripts[key];
  loadedScripts[key] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = CDN[key];
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => { delete loadedScripts[key]; reject(new Error('CDN 연결 실패 — 인터넷을 확인해 주세요.')); };
    document.head.appendChild(s);
  });
  return loadedScripts[key];
}

/* ── 샘플 ── */
export function sampleCSV() {
  const rows = [
    CSV_COLUMNS,
    ['사과', '국산 · 1.5kg 봉지', '12900', '8900', '그린마트 특가세일!', '1'],
    ['샤인머스캣', '국산 · 1송이 500g', '19900', '12900', '오늘만 이가격', '4'],
    ['한우 등심', '1++ · 300g', '39900', '29900', '한정수량 특가', '5'],
    ['대추방울토마토', '국산 · 500g', '8900', '5900', '제철맞이 특가', '3'],
  ];
  return '\ufeff' + rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n') + '\r\n';
}

export function downloadSampleCSV() {
  const blob = new Blob([sampleCSV()], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, 'POP_일괄_샘플양식.csv');
}

export async function downloadSampleXLSX() {
  await loadScript('xlsx');
  const rows = [
    CSV_COLUMNS,
    ['사과', '국산 · 1.5kg 봉지', 12900, 8900, '그린마트 특가세일!', 1],
    ['샤인머스캣', '국산 · 1송이 500g', 19900, 12900, '오늘만 이가격', 4],
    ['한우 등심', '1++ · 300g', 39900, 29900, '한정수량 특가', 5],
  ];
  const ws = window.XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 18 }, { wch: 22 }, { wch: 12 }, { wch: 12 }, { wch: 22 }, { wch: 8 }];
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, 'POP목록');
  const out = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerDownload(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'POP_일괄_샘플양식.xlsx');
}

/* ── 파싱 ── */
export function parseCSV(text) {
  const src = String(text || '').replace(/^\ufeff/, '');
  const rows = [];
  let row = [], cell = '', inQ = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQ) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') inQ = false;
      else cell += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c === '\r') { /* skip */ }
    else cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
}

const ALIASES = {
  item: ['품목명', '상품명', '품목', '제품명', 'item', 'name'],
  spec: ['규격', '원산지', '중량', 'spec', 'size'],
  orig: ['정상판매가', '정상가', '원가', 'orig', 'list'],
  sale: ['할인판매가', '할인가', '특가', '판매가', 'sale', 'price'],
  badge: ['배지문구', '배지', '문구', 'badge'],
  tpl: ['틀번호', '틀', '템플릿', 'tpl', 'template'],
};

function normHeader(h) { return String(h || '').replace(/\s+/g, '').toLowerCase(); }

export function rowsFromMatrix(matrix) {
  if (!matrix || !matrix.length) return [];
  const head = matrix[0].map(normHeader);
  const idx = {};
  Object.entries(ALIASES).forEach(([k, list]) => {
    idx[k] = head.findIndex((h) => list.some((a) => h === normHeader(a)));
  });
  // 헤더가 없으면 기본 순서로 간주
  const hasHeader = idx.item >= 0 || idx.sale >= 0;
  const body = hasHeader ? matrix.slice(1) : matrix;
  const out = [];
  body.forEach((r, i) => {
    const g = (k) => (idx[k] >= 0 ? String(r[idx[k]] ?? '').trim() : '');
    const item = hasHeader ? g('item') : String(r[0] ?? '').trim();
    if (!item) return;
    const num = (v) => Number(String(v).replace(/[^\d]/g, '')) || 0;
    out.push({
      rowNo: i + 1,
      item,
      spec: hasHeader ? g('spec') : String(r[1] ?? '').trim(),
      orig: num(hasHeader ? g('orig') : r[2]),
      sale: num(hasHeader ? g('sale') : r[3]),
      badge: hasHeader ? g('badge') : String(r[4] ?? '').trim(),
      tpl: hasHeader ? g('tpl') : String(r[5] ?? '').trim(),
    });
  });
  return out.slice(0, MAX_ROWS);
}

/* ── 텍스트 붙여넣기: 한 줄에 「상품명, 정상가, 판매가」 ── */
export function parseTextBulk(text, limit = MAX_ROWS) {
  const lines = String(text || '').split(/\r?\n/);
  const out = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^#/.test(line)) continue;
    let cols;
    if (/\t/.test(line)) cols = line.split('\t');
    else if (/[,/|]/.test(line)) cols = line.split(/\s*[,/|]\s*/);
    else {
      const m = line.match(/^(.*?)\s+([\d,]+)\s*(?:원)?\s+([\d,]+)\s*(?:원)?\s*(.*)$/);
      cols = m ? [m[1], m[2], m[3], m[4]] : [line];
    }
    cols = cols.map((c) => String(c == null ? '' : c).trim());
    const name = cols[0] || '';
    if (!name || /^(상품명|품목명|제품명|품목)$/.test(name)) continue;
    const num = (v) => Number(String(v || '').replace(/[^\d]/g, '')) || 0;
    out.push({
      rowNo: out.length + 1,
      item: name.slice(0, 24),
      spec: (cols[3] || '').slice(0, 26),
      orig: num(cols[1]),
      sale: num(cols[2]),
      badge: '',
      tpl: '',
    });
    if (out.length >= limit) break;
  }
  return out;
}

export async function parseFile(file) {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    await loadScript('xlsx');
    const buf = await file.arrayBuffer();
    const wb = window.XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const matrix = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
    return rowsFromMatrix(matrix);
  }
  const text = await file.text();
  return rowsFromMatrix(parseCSV(text));
}

/* ── 이미지 매칭 ── */
export function matchItem(name) {
  const n = String(name || '').replace(/\s+/g, '');
  if (!n) return null;
  return ITEMS.find((i) => {
    const k = i.ko.replace(/\s+/g, '');
    return n.includes(k) || k.includes(n) || (i.en && n.toLowerCase().includes(i.ko));
  }) || null;
}

export function resolveTemplate(tplCell, fallbackId) {
  const list = allTemplates();
  const raw = String(tplCell || '').trim();
  if (!raw) return templateById(fallbackId);
  const num = Number(raw.replace(/[^\d]/g, ''));
  if (num >= 1 && num <= list.length && /^[\d\s번]+$/.test(raw + '번')) return list[num - 1];
  const byName = list.find((t) => t.name === raw || t.id === raw.toLowerCase());
  return byName || templateById(fallbackId);
}

export function photoFor(name) {
  const it = matchItem(name);
  return it ? `photos/${it.id}.jpg` : null;
}

/* ── 일괄 렌더 ── */
export async function renderRows(rows, opts, onProgress) {
  const { mart, templateId, period, showPct, fallbackImg, imageLoader } = opts;
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const tpl = resolveTemplate(r.tpl, templateId);
    let img = fallbackImg || null;
    const src = photoFor(r.item);
    if (src && imageLoader) {
      try { img = await imageLoader(src); } catch (e) { /* fallback */ }
    }
    const c = document.createElement('canvas');
    c.width = tpl.w; c.height = tpl.h;
    drawPop(c, {
      template: tpl,
      badge: r.badge || `${mart} 특가세일!`,
      item: r.item, spec: r.spec, orig: r.orig, sale: r.sale,
      period, note: '', mart, trial: false, showPct,
      style: opts.style, event: opts.event,
    }, img);
    const enc = await encodeUnder1MB(c);
    out.push({
      name: r.item, rowNo: r.rowNo, template: tpl.name,
      blob: enc.blob, bytes: enc.blob ? enc.blob.size : 0,
    });
    if (onProgress) onProgress(i + 1, rows.length, r.item);
    await new Promise((res) => setTimeout(res, 0));
  }
  return out;
}

export async function zipAndDownload(items, filename, onProgress) {
  await loadScript('jszip');
  const zip = new window.JSZip();
  const folder = zip.folder('POP');
  const safe = (s) => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '');
  items.forEach((it, i) => {
    const name = `${String(i + 1).padStart(3, '0')}_${safe(it.name)}_${Math.round(it.bytes / 1024)}KB.jpg`;
    folder.file(name, it.blob);
  });
  // JPEG는 재압축 효과가 없어 STORE로 묶는다 (CPU·메모리 절약)
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' },
    (m) => { if (onProgress) onProgress(m.percent); });
  triggerDownload(blob, filename || `POP_일괄_${new Date().toISOString().slice(0, 10)}.zip`);
}

export function triggerDownload(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}

export { kb };
