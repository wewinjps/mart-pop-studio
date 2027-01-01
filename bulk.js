/* 📊 엑셀 대량 POP 뽑기 — 엑셀(.xlsx/.xls)·CSV 파싱 · 정상가→할인가 자동 할인율 · 무제한 청크 렌더 · ZIP
 *
 *  · 100% 브라우저 클라이언트 사이드(서버 전송 0 · 유료 API 0)
 *  · 오프라인·PWA에서도 동작하도록 엑셀 엔진(SheetJS)과 ZIP(JSZip)을 vendor/ 로컬 번들에서만 불러온다
 *  · 셀 값은 순수 텍스트/숫자로만 읽고 수식은 실행하지 않는다(cellFormula:false). innerHTML에 넣지 않아 XSS 0.
 *  · 양식: 1행 제목 「상품명 · 규격 · 정상가 · 할인가」 (선택 5열 배지문구 · 6열 틀번호)
 *  · 할인율: pop.js 의 pctOff() 하나만 사용 — 정상가 > 0 && 0 <= 할인가 < 정상가일 때 1~99%(무료만 100%)
 */
import { ITEMS } from './data.js';
import { drawPop, encodeUnder1MB, kb, pctOff } from './pop.js';
import { templateById, allTemplates } from './registry.js';

export const TEMPLATE_HEADERS = ['상품명', '규격', '정상가', '할인가'];
/* 예전 이름(다른 모듈 호환) — 이제 같은 4열 양식을 가리킨다 */
export const CSV_COLUMNS = TEMPLATE_HEADERS;
export const SAMPLE_ROWS = [
  ['사과 1봉', '국산 · 1.5kg', 12900, 8900],
  ['삼겹살 600g', '국내산 냉장', 19900, 13900],
  ['생수 2L×6', '2L × 6병', 6000, 3900],
];
/* 사실상 무제한 — 브라우저 메모리를 지키기 위한 안전 상한만 둔다 */
export const MAX_ROWS = 10000;

/* ── 오프라인 벤더 (CDN 의존 0) ── */
const VENDOR = {
  xlsx: 'vendor/xlsx.full.min.js',
  jszip: 'vendor/jszip.min.js',
};
const loadedScripts = {};

export function loadScript(key) {
  if (key === 'xlsx' && typeof window !== 'undefined' && window.XLSX) return Promise.resolve(true);
  if (key === 'jszip' && typeof window !== 'undefined' && window.JSZip) return Promise.resolve(true);
  if (loadedScripts[key]) return loadedScripts[key];
  const src = VENDOR[key];
  if (!src) return Promise.reject(new Error('알 수 없는 라이브러리입니다.'));
  loadedScripts[key] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => {
      delete loadedScripts[key];
      reject(new Error('내장 엑셀 엔진을 불러오지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.'));
    };
    document.head.appendChild(s);
  });
  return loadedScripts[key];
}

/* ── 양식 내려받기 ── */
export function sampleCSV() {
  const rows = [TEMPLATE_HEADERS, ...SAMPLE_ROWS];
  return '\ufeff' + rows.map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(',')).join('\r\n') + '\r\n';
}

export function downloadSampleCSV() {
  const blob = new Blob([sampleCSV()], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, '마트팝_엑셀양식_상품명_규격_정상가_할인가.csv');
}

export async function downloadSampleXLSX() {
  await loadScript('xlsx');
  const rows = [TEMPLATE_HEADERS, ...SAMPLE_ROWS.map((r) => r.slice())];
  const ws = window.XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 20 }, { wch: 24 }, { wch: 12 }, { wch: 12 }];
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, 'POP목록');
  const guide = window.XLSX.utils.aoa_to_sheet([
    ['마트팝 프로 · 엑셀 대량 POP 양식 안내'],
    ['1. 「POP목록」 시트의 2행부터 상품을 적으면 한 행에 POP 한 장이 만들어집니다. 행 수 제한은 없습니다.'],
    ['2. 열 순서 — A: 상품명 / B: 규격 / C: 정상가 / D: 할인가'],
    ['3. 정상가와 할인가를 넣으면 할인율을 자동 계산해 POP 이미지 안에 크게 그려 줍니다. (정상가 10,000 → 할인가 7,000 = 30%)'],
    ['4. 할인가가 정상가와 같거나 높으면 할인율 배지는 자동으로 숨겨집니다.'],
    ['5. (선택) E열 배지문구 — 비우면 「마트명 특가세일!」 / F열 틀번호 — 1~52, 비우면 기본 틀'],
    ['6. 가격은 12,900 / 12,900원 / 12900 모두 인식합니다. 글자나 빈칸은 오류 행으로 표시됩니다.'],
  ]);
  guide['!cols'] = [{ wch: 110 }];
  window.XLSX.utils.book_append_sheet(wb, guide, '안내');
  const out = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerDownload(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), '마트팝_엑셀양식.xlsx');
}

/* ── CSV 파싱 ── */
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

/* ── 가격 파싱 · 할인율 검증 ── */
/* "12,900원" · "₩ 8,500" · 12900 · " 12900 " → 정수 원. 빈칸·글자·이상값은 null(오류 행으로 표시) */
export function parsePrice(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  let s = String(v).trim();
  if (!s) return null;
  s = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\u2212/g, '-');
  s = s.replace(/[\s,]/g, '').replace(/^[₩￦]/, '').replace(/원$/, '');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return isFinite(n) ? Math.round(n) : null;
}

export const discountRate = pctOff;

export function validateRow(r) {
  const errors = [], warns = [];
  if (!String(r.item || '').trim()) errors.push('상품명 없음');
  if (r.orig === null || r.orig === undefined) errors.push('정상가 누락/숫자 아님');
  else if (!(Number(r.orig) > 0)) errors.push('정상가 0 이하');
  if (r.sale === null || r.sale === undefined) errors.push('할인가 누락/숫자 아님');
  else if (Number(r.sale) < 0) errors.push('할인가 음수');
  if (!errors.length && r.sale >= r.orig) warns.push('할인가 ≥ 정상가 · 배지 숨김');
  r.errors = errors;
  r.warns = warns;
  r.rate = errors.length ? 0 : pctOff(r.orig, r.sale);
  r.status = errors.length ? 'error' : (warns.length ? 'warn' : 'ok');
  return r;
}

export function rowStatusInfo(r) {
  if (r.errors && r.errors.length) return { status: 'error', rate: 0, text: r.errors.join(' · ') };
  if (r.warns && r.warns.length) return { status: 'warn', rate: 0, text: '할인 없음 · 배지 숨김' };
  const rate = pctOff(r.orig, r.sale);
  return { status: 'ok', rate, text: rate === 100 ? '정상 · 무료(100%)' : `정상 · ${rate}% 자동` };
}

/* ── 헤더 자동 매핑 ── */
const ALIASES = {
  item: ['상품명', '품목명', '품명', '상품', '품목', '제품명', '메뉴명', 'item', 'name', 'product', 'productname'],
  spec: ['규격', '용량', '중량', '사이즈', '단위', '원산지', 'spec', 'size', 'weight', 'unit'],
  orig: ['정상가', '정상판매가', '정가', '원가', '소비자가', '시중가', '정상가격', '기존가', 'orig', 'origin', 'originalprice', 'list', 'listprice', 'regularprice', 'regular', 'msrp', 'before'],
  sale: ['할인가', '할인판매가', '판매가', '행사가', '세일가', '특가', '할인가격', '판매가격', '할인행사가', 'sale', 'saleprice', 'price', 'discount', 'discountprice', 'eventprice', 'now', 'special'],
  badge: ['배지문구', '배지', '문구', '행사명', '행사문구', 'badge', 'event'],
  tpl: ['틀번호', '틀', '템플릿', '템플릿번호', 'tpl', 'template', 'templateno'],
};

function normHeader(h) {
  return String(h || '').replace(/\s+/g, '').replace(/[()[\]{}<>]/g, '').replace(/[₩￦]/g, '').replace(/원$/, '').replace(/[:：]/g, '').toLowerCase();
}

/* ── v3.8.0 · 투게더포스 「특매상품리스트」 자동 감지 ─────────────────────────
 * 실제 매장 특매 엑셀(예: 「특매상품리스트_…(날짜).xlsx」 · 26열)에서
 * POP에 필요한 6열만 화이트리스트로 읽는다: 상품명 · 규격 · 정상판매 · 특매판매 · 단위 · 특매매입기간.
 * 매입가(정상매입·특매매입) · 이익율 · 수수료율 · 현재고 · 공급사 · 바코드 · 할인수/할인액 등
 * 원가·마진 열은 읽지도 않고, 행 객체·DOM·저장소 어디에도 남기지 않는다.
 *   · 단위 > 1 → 묶음 상품: 정가 = 정상판매 × 단위, 할인가 = 특매판매, 개당 = 할인가 ÷ 단위
 *   · 단위 0/1 → 단품·기존 세트: 정가 = 정상판매, 할인가 = 특매판매 그대로
 */
export const TOGETHER_FORMAT = 'together';
export const TOGETHER_KEEP = ['상품명', '규격', '정상판매', '특매판매', '단위', '특매매입기간'];

/* 헤더(정규화된 배열)가 투게더포스 특매표인가 — 상품명 + 정상판매 + 특매판매 + (단위 또는 특매매입기간) */
export function isTogetherHead(head) {
  const set = new Set(head || []);
  return set.has('상품명') && set.has('정상판매') && set.has('특매판매') && (set.has('단위') || set.has('특매매입기간'));
}

function tagFormat(arr, format) {
  try { Object.defineProperty(arr, 'format', { value: format, enumerable: false, configurable: true }); } catch (e) { /* 무시 */ }
  return arr;
}

/* 특매매입기간("2025-05-30 ~ 2027-05-30") → POP 판매기간 문구 */
function togetherPeriod(v) {
  const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (s.indexOf('~') >= 0) {
    const p = s.split('~').map((x) => x.trim()).filter(Boolean);
    if (p.length === 2) return `${p[0]} ~ ${p[1]}`.slice(0, 40);
    return s.slice(0, 40);
  }
  return /^\d{4}[-./]\d{1,2}/.test(s) ? s.slice(0, 40) : '';
}

export function rowsFromTogether(matrix, opts = {}) {
  const head = matrix[0].map(normHeader);
  const at = (name) => head.indexOf(name);
  const C = { item: at('상품명'), spec: at('규격'), orig: at('정상판매'), sale: at('특매판매'), unit: at('단위'), period: at('특매매입기간') };
  /* 화이트리스트 열만 꺼낸다 — 나머지 열(매입·이익율·수수료율·현재고·공급사·바코드 등)은 아예 만지지 않는다 */
  const pick = (r, i) => (i >= 0 && i < r.length ? r[i] : '');
  const out = [];
  matrix.slice(1).forEach((r, i) => {
    if (!Array.isArray(r)) return;
    const rawItem = String(pick(r, C.item) ?? '').trim();
    const rawSpec = String(pick(r, C.spec) ?? '').trim();
    const rawOrig = pick(r, C.orig);
    const rawSale = pick(r, C.sale);
    if (!rawItem && !rawSpec && String(rawOrig ?? '').trim() === '' && String(rawSale ?? '').trim() === '') return;
    const origUnit = parsePrice(rawOrig);
    const sale = parsePrice(rawSale);
    const unitRaw = parsePrice(pick(r, C.unit));
    const unit = unitRaw != null && unitRaw > 1 ? Math.min(999, unitRaw) : 1;
    const bundle = unit > 1;
    const orig = origUnit == null ? null : (bundle ? Math.round(origUnit * unit) : origUnit);
    const perUnit = bundle && sale != null && sale > 0 ? Math.round(sale / unit) : null;
    const baseSpec = rawSpec.slice(0, 40);
    const perTxt = perUnit != null ? `개당 ${perUnit.toLocaleString('ko-KR')}원` : '';
    const bundleNote = bundle ? [`${unit}개 묶음`, perTxt].filter(Boolean).join(' · ') : '';
    /* 묶음은 「500ml × 4개 묶음 · 개당 2,475원」처럼 × 로 적어 POP의 100g/100ml당 단위가격도 바르게 계산되게 한다 */
    const spec = bundle
      ? [baseSpec ? `${baseSpec} × ${unit}개 묶음` : `${unit}개 묶음`, perTxt].filter(Boolean).join(' · ').slice(0, 60)
      : baseSpec.slice(0, 60);
    const row = {
      rowNo: i + 2,
      item: rawItem.slice(0, 60),
      spec,
      orig: orig,
      sale: sale,
      origRaw: String(rawOrig ?? '').trim(),
      saleRaw: String(rawSale ?? '').trim(),
      badge: '', tpl: '',
      errors: [], warns: [], rate: 0, status: 'ok',
      /* v3.8.0 — 투게더포스 특매표: 묶음(단위)·개당가·판매기간만 추가로 남긴다 */
      unit, bundle, perUnit, bundleNote,
      period: togetherPeriod(pick(r, C.period)),
    };
    validateRow(row);
    out.push(row);
  });
  const list = (opts.includeInvalid ? out : out.filter((r) => !r.errors.length)).slice(0, MAX_ROWS);
  return tagFormat(list, TOGETHER_FORMAT);
}

/* 행렬(2차원 배열) → 검증된 행 목록.
 * opts.includeInvalid=true 면 오류 행도 표에 보여 주고, 기본은 오류 행을 뺀다(다른 모듈 호환). */
export function rowsFromMatrix(matrix, opts = {}) {
  if (!matrix || !matrix.length) return [];
  const head = matrix[0].map(normHeader);
  /* v3.8.0 — 투게더포스 특매표 헤더면 전용 파서로(원가·이익율 0% 통과) */
  if (isTogetherHead(head)) return rowsFromTogether(matrix, opts);
  const idx = {};
  Object.entries(ALIASES).forEach(([k, list]) => {
    idx[k] = head.findIndex((h) => list.some((a) => h === normHeader(a)));
  });
  const hasHeader = idx.item >= 0 || idx.orig >= 0 || idx.sale >= 0;
  const body = hasHeader ? matrix.slice(1) : matrix;
  const startRow = hasHeader ? 2 : 1;
  const out = [];
  body.forEach((r, i) => {
    if (!Array.isArray(r)) return;
    const col = (k, fallback) => (idx[k] >= 0 ? idx[k] : (hasHeader ? -1 : fallback));
    const get = (k, fallback) => { const c = col(k, fallback); return c >= 0 ? r[c] : ''; };
    const rawItem = String(get('item', 0) ?? '').trim();
    const rawSpec = String(get('spec', 1) ?? '').trim();
    const rawOrig = get('orig', 2);
    const rawSale = get('sale', 3);
    const badge = String(get('badge', 4) ?? '').trim();
    const tpl = String(get('tpl', 5) ?? '').trim();
    /* 완전히 빈 행은 건너뛴다 */
    if ([rawItem, rawSpec, rawOrig, rawSale, badge, tpl].every((v) => String(v ?? '').trim() === '')) return;
    const row = {
      rowNo: i + startRow,
      item: rawItem.slice(0, 60),
      spec: rawSpec.slice(0, 60),
      orig: parsePrice(rawOrig),
      sale: parsePrice(rawSale),
      origRaw: String(rawOrig ?? '').trim(),
      saleRaw: String(rawSale ?? '').trim(),
      badge: badge.slice(0, 40),
      tpl,
      errors: [], warns: [], rate: 0, status: 'ok',
    };
    validateRow(row);
    out.push(row);
  });
  const result = opts.includeInvalid ? out : out.filter((r) => !r.errors.length);
  return tagFormat(result.slice(0, MAX_ROWS), 'basic');
}

/* ── 텍스트 붙여넣기: 한 줄에 「상품명, 정상가, 판매가, (선택)규격」 ── */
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
    if (!name || /^(상품명|품목명|제품명|품목|품명)$/.test(name)) continue;
    const row = {
      rowNo: out.length + 1,
      item: name.slice(0, 60),
      spec: (cols[3] || '').slice(0, 60),
      orig: parsePrice(cols[1]),
      sale: parsePrice(cols[2]),
      origRaw: cols[1] || '',
      saleRaw: cols[2] || '',
      badge: '', tpl: '',
      errors: [], warns: [], rate: 0, status: 'ok',
    };
    validateRow(row);
    out.push(row);
    if (limit && out.length >= limit) break;
  }
  return out;
}

/* CSV는 UTF-8 우선, 실패하면 EUC-KR(한국 엑셀 기본 저장 형식)로 읽는다 */
function decodeText(buf) {
  const bytes = new Uint8Array(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch (e) {
    try { return new TextDecoder('euc-kr').decode(bytes); }
    catch (e2) { return new TextDecoder('utf-8').decode(bytes); }
  }
}

export async function parseFile(file, opts = {}) {
  const name = String((file && file.name) || '').toLowerCase();
  let matrix;
  if (name.endsWith('.csv')) {
    const buf = await file.arrayBuffer();
    matrix = parseCSV(decodeText(buf));
  } else {
    await loadScript('xlsx');
    const buf = await file.arrayBuffer();
    /* 수식은 실행하지 않고 저장된 값만 읽는다 */
    const wb = window.XLSX.read(new Uint8Array(buf), {
      type: 'array', cellFormula: false, cellHTML: false, cellStyles: false, bookVBA: false, cellDates: false,
    });
    const ws = wb.Sheets[wb.SheetNames[0]];
    if (!ws) return [];
    matrix = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: true });
  }
  return rowsFromMatrix(matrix, opts);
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

/* ── 한 행 POP 렌더 ── */
export async function renderOneRow(r, rowIndex, opts) {
  let tpl = resolveTemplate(r.tpl, opts.templateId);
  /* v3.4 — 메인 작업실(스튜디오)에서 고른 배색(palette)은 지금 고른 틀에만 적용 */
  if (opts.palette && tpl && tpl.id === opts.templateId) {
    const pal = opts.palette;
    tpl = { ...tpl, bg: pal.bg || tpl.bg, accent: pal.accent || tpl.accent, ink: pal.ink || tpl.ink, soft: pal.soft || tpl.soft };
  }
  let img = opts.fallbackImg || null;
  const src = photoFor(r.item);
  /* v3.6 — 무지·외각 틀(noPhoto)은 사진을 아예 쓰지 않는다 */
  if (!tpl.noPhoto && src && opts.imageLoader) {
    try { const im = await opts.imageLoader(src); if (im) img = im; } catch (e) { /* fallback */ }
  }
  const c = document.createElement('canvas');
  c.width = tpl.w; c.height = tpl.h;
  drawPop(c, {
    template: tpl,
    badge: r.badge || opts.badge || `${opts.mart} 특가세일!`,
    item: r.item, spec: r.spec, orig: r.orig, sale: r.sale,
    /* v3.8.0 — 투게더포스 특매표의 특매매입기간은 행마다 판매기간으로 우선 적용 */
    period: r.period || opts.period, note: opts.note || '', mart: opts.mart, trial: false,
    showPct: opts.showPct !== false,
    style: opts.style, event: opts.event,
    /* v3.4 — 메인 작업실 설정(스티커·무지틀 AI 배경·배경 모드)을 전체 행에 그대로 */
    stickers: opts.stickers || [],
    bgMode: !!opts.bgMode, bgStyle: opts.bgStyle || 'margin',
    /* v3.6 — 사진 칸 숨김(무지 글자 전용) · 손글씨 빈 용지 */
    photoOff: !!opts.photoOff, handwrite: !!opts.handwrite,
    blankBgImg: opts.blankBgImg || null, blankBgOpacity: opts.blankBgOpacity == null ? 0.7 : opts.blankBgOpacity,
  }, img);
  const enc = await encodeUnder1MB(c);
  c.width = 0; c.height = 0;
  return {
    name: r.item, rowNo: r.rowNo, rowIndex, template: tpl.name,
    rate: pctOff(r.orig, r.sale), orig: r.orig, sale: r.sale,
    blob: enc.blob, bytes: enc.blob ? enc.blob.size : 0,
  };
}

/* ── 일괄 렌더(비동기 청크 · 진행률 · 중지) ── */
export async function renderRows(rows, opts, onProgress) {
  const list = [];
  (rows || []).forEach((r, i) => { if (!(r.errors && r.errors.length)) list.push({ r, i }); });
  const out = [];
  out.cancelled = false;
  for (let k = 0; k < list.length; k++) {
    if (opts.isCancelled && opts.isCancelled()) { out.cancelled = true; break; }
    const { r, i } = list[k];
    const item = await renderOneRow(r, i, opts);
    out.push(item);
    if (onProgress) onProgress(k + 1, list.length, r.item);
    /* 한 장마다 브라우저에 제어권을 넘겨 300장+에서도 화면이 멈추지 않게 */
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
  /* JPEG는 재압축 효과가 없어 STORE로 묶는다 (CPU·메모리 절약) */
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
