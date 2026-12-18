/* ============================================================
 * 마트팝 프로 — 📥 POS 불러오기(상품·회원 파일) + 📤 회원 전번 안전 내보내기
 * 2026-12-17 · #46509 (카톡 공구 · POS 연동)
 *
 * 이 파일이 하는 일
 *   ① POS사별 프리셋(OKPOS·하나포스·투게더·자바포스·포스뱅크·토스·범용)로
 *      POS에서 내보낸 CSV/XLSX의 열(컬럼)을 자동으로 알아본다.
 *   ② 사용자가 열을 바꿀 수 있게 표로 보여 주고, 검증(가격·번호·중복·차단품목)한다.
 *   ③ 상품은 '공구 품목'으로 넘겨 준다(공구 스튜디오에서 사용).
 *   ④ 회원 전화번호는 동의자만·마스킹 기본·용도 필수·다운로드 기록으로 내보낸다.
 *
 * 안전 원칙
 *   - POS DB에 직접 접속하지 않는다. POS의 공식 '내보내기' 파일만 읽는다.
 *   - 읽은 개인정보는 이 기기(localStorage) 안에서만 쓰고 서버로 보내지 않는다.
 *   - 주민등록번호·카드번호·계좌번호는 읽지도 저장하지도 않는다.
 *   - 마스킹된 번호(****)는 실제 번호가 아니므로 발송·내보내기 대상에서 제외한다.
 * ============================================================ */
import { parseCSV, loadScript, triggerDownload } from '../bulk.js';
import { isKakaoBlocked } from '../flyer.js';

const $ = (id) => document.getElementById(id);
const clean = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const PRODUCT_KEY = 'mps.pos.products.v1';
const AUDIT_KEY = 'mps.audit.v1';
const CUSTOMER_KEY = 'mps.customers.v1';

/* ── POS사별 프리셋 ─────────────────────────────────────────
 * 헤더 후보는 대소문자·공백·괄호를 무시하고 비교한다.
 * POS 프로그램 버전·대리점에 따라 이름이 다를 수 있어 '후보 목록'으로 둔다.
 */
export const POS_PRESETS = [
  {
    id: 'okpos', label: 'OKPOS',
    note: 'ASP(웹 영업정보) > 기초관리 > 상품관리 > 상품엑셀업로드 에서 [양식다운로드]로 받은 파일이 가장 정확합니다. 검증성공 행만 저장됩니다.',
    enc: 'euc-kr 또는 UTF-8',
    product: { name: ['상품명', '품명', '상품'], spec: ['규격', '단위', '용량'], price: ['판매가', '판매단가', '소비자가', '정상가'], orig: ['소비자가', '정상가', '정가', '판매가'], code: ['상품코드', '바코드', '상품바코드', '코드'], qty: ['재고', '재고수량', '수량'], category: ['상품분류', '분류', '카테고리'] },
    member: { name: ['고객명', '회원명', '성명', '이름'], phone: ['휴대폰', '휴대폰번호', '핸드폰', '연락처', '전화번호'], agree: ['수신동의', '문자동의', '광고동의', 'sms동의'] },
  },
  {
    id: 'datapos', label: '하나포스(DATAPOS)',
    note: 'PC에 엑셀이 설치되어 있어야 엑셀 내보내기가 됩니다. 상품·재고·거래처·회원을 엑셀로 내려받을 수 있습니다.',
    enc: 'euc-kr',
    product: { name: ['상품명', '품명'], spec: ['규격', '단위'], price: ['판매가', '단가', '소비자가'], orig: ['소비자가', '정상가', '정가'], code: ['바코드', '상품코드', '코드'], qty: ['재고', '재고수량'], category: ['분류', '상품분류'] },
    member: { name: ['회원명', '고객명', '이름'], phone: ['휴대폰', '전화', '전화번호', '연락처'], agree: ['수신동의', '동의', '문자수신'] },
  },
  {
    id: 'together', label: '투게더포스',
    note: '관리 프로그램(MGR)에서 상품장·회원 내보내기를 찾으세요. 메뉴가 없으면 설치 대리점에 요청하는 것이 가장 빠릅니다.',
    enc: 'euc-kr',
    product: { name: ['상품명', '품명'], spec: ['규격', '단위'], price: ['판매가', '판매단가'], orig: ['정상가', '소비자가', '정가'], code: ['바코드', '상품코드'], qty: ['재고', '재고량'], category: ['분류', '상품분류'] },
    member: { name: ['회원명', '고객명', '이름'], phone: ['연락처', '휴대폰', '전화번호'], agree: ['수신동의', '동의'] },
  },
  {
    id: 'jabapos', label: '자바포스',
    note: '툴킷의 Import/Export를 씁니다. ⚠ 컬럼 순서가 고정이라 순서가 바뀌면 가격이 뒤바뀝니다. 아래 표에서 열 이름을 꼭 확인하세요.',
    enc: 'euc-kr',
    product: { name: ['상품명', '품명'], spec: ['규격'], price: ['판매가', '판매단가'], orig: ['정상가', '소비자가'], code: ['바코드', '상품코드'], qty: ['재고', '수량'], category: ['분류'] },
    member: { name: ['고객명', '성명', '이름'], phone: ['휴대폰', '전화번호', '연락처'], agree: ['수신동의', '동의'] },
  },
  {
    id: 'posbank', label: '포스뱅크(PAIPOS)',
    note: '하드웨어 중심이라 백오피스 프로그램이 대리점마다 다릅니다. 사용 중인 프로그램명을 확인한 뒤 그 프로그램의 엑셀저장을 쓰세요.',
    enc: 'euc-kr',
    product: { name: ['상품명', '품명'], spec: ['규격'], price: ['판매가', '단가'], orig: ['소비자가', '정상가'], code: ['바코드', '상품코드'], qty: ['재고'], category: ['분류'] },
    member: { name: ['회원명', '이름'], phone: ['휴대폰', '연락처'], agree: ['수신동의', '동의'] },
  },
  {
    id: 'toss', label: '토스플레이스',
    note: '고객 연락처는 기본이 마스킹(010-****-1234)입니다. 일부 POS사는 고객 엑셀 자체를 제공하지 않습니다. 그때는 공구 신청 화면에서 직접 받으세요.',
    enc: 'UTF-8',
    product: { name: ['상품명', '메뉴명', '품명'], spec: ['규격', '옵션'], price: ['판매가', '가격', '단가'], orig: ['정상가', '원가'], code: ['바코드', '상품코드'], qty: ['재고', '수량'], category: ['카테고리', '분류'] },
    member: { name: ['고객명', '이름'], phone: ['휴대폰', '연락처', '전화번호'], agree: ['수신동의', '마케팅동의'] },
  },
  {
    id: 'generic', label: '범용 CSV(직접)',
    note: '엑셀에서 "CSV UTF-8"로 저장한 파일. 첫 줄이 제목이면 열 이름을 자동으로 찾습니다.',
    enc: '자동',
    product: { name: ['상품명', '품명', 'name', 'item'], spec: ['규격', '단위', 'spec'], price: ['판매가', '가격', 'price', 'sale'], orig: ['정상가', '소비자가', '정가', 'orig', 'list'], code: ['바코드', '상품코드', 'code', 'barcode'], qty: ['재고', '수량', 'qty', 'stock'], category: ['분류', 'category'] },
    member: { name: ['고객명', '회원명', '이름', 'name'], phone: ['휴대폰', '휴대폰번호', '연락처', '전화번호', 'phone', 'mobile'], agree: ['수신동의', '동의', 'agree', 'consent'] },
  },
];

const normHeader = (h) => String(h || '').replace(/\([^)]*\)/g, '').replace(/[\s_\-./]/g, '').toLowerCase();

function pickColumn(headers, list) {
  const hs = headers.map(normHeader);
  for (const a of list) {
    const k = normHeader(a);
    const i = hs.findIndex((h) => h === k);
    if (i >= 0) return i;
  }
  for (const a of list) {
    const k = normHeader(a);
    if (!k) continue;
    const i = hs.findIndex((h) => h && (h.includes(k) || k.includes(h)));
    if (i >= 0) return i;
  }
  return -1;
}

/* ── 파일 읽기 (CSV/XLSX, CP949 자동) ─────────────────────── */
async function readTableFile(file) {
  const name = String(file.name || '').toLowerCase();
  const buf = await file.arrayBuffer();
  if (/\.(xlsx|xls)$/.test(name)) {
    await loadScript('xlsx');
    const wb = window.XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const matrix = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
    return { matrix: matrix.map((r) => (Array.isArray(r) ? r.map((c) => String(c == null ? '' : c)) : [])), enc: 'xlsx' };
  }
  let text = '';
  let enc = 'UTF-8';
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch (e) {
    try {
      text = new TextDecoder('euc-kr').decode(buf);
      enc = 'CP949(EUC-KR)';
    } catch (e2) {
      text = new TextDecoder('utf-8').decode(buf);
      enc = 'UTF-8(깨짐 가능)';
    }
  }
  return { matrix: parseCSV(text), enc };
}

/* ── 숫자·번호 정리 ───────────────────────────────────────── */
export function toPrice(v) {
  const n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : 0;
}
export function maskPhone(p) {
  const d = String(p || '').replace(/\D/g, '');
  if (d.length === 11) return `${d.slice(0, 3)}-****-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-***-${d.slice(6)}`;
  return String(p || '');
}
function hasMask(v) {
  return /\*/.test(String(v || '')) || /x{2,}/i.test(String(v || ''));
}

/* ── 매핑 ────────────────────────────────────────────────── */
export function autoMap(headers, presetId) {
  const p = POS_PRESETS.find((x) => x.id === presetId) || POS_PRESETS[POS_PRESETS.length - 1];
  const h = headers.map((x) => String(x == null ? '' : x));
  return {
    name: pickColumn(h, p.product.name),
    spec: pickColumn(h, p.product.spec),
    price: pickColumn(h, p.product.price),
    orig: pickColumn(h, p.product.orig),
    code: pickColumn(h, p.product.code),
    qty: pickColumn(h, p.product.qty),
    category: pickColumn(h, p.product.category),
    mName: pickColumn(h, p.member.name),
    mPhone: pickColumn(h, p.member.phone),
    mAgree: pickColumn(h, p.member.agree),
  };
}

/* ── 검증 ────────────────────────────────────────────────── */
export function analyzeProducts(matrix, map, startRow = 1) {
  const rows = [];
  const issues = [];
  const seen = new Set();
  const body = matrix.slice(startRow);
  body.forEach((r, i) => {
    if (!r || !r.some((c) => clean(c))) return;
    const name = clean(map.name >= 0 ? r[map.name] : '');
    if (!name) return;
    const price = toPrice(map.price >= 0 ? r[map.price] : 0);
    const orig = toPrice(map.orig >= 0 ? r[map.orig] : 0) || price;
    const code = clean(map.code >= 0 ? r[map.code] : '');
    const qty = toPrice(map.qty >= 0 ? r[map.qty] : 0);
    const category = clean(map.category >= 0 ? r[map.category] : '');
    const spec = clean(map.spec >= 0 ? r[map.spec] : '');
    const warn = [];
    if (!price) warn.push('가격 0원 — 공구가를 직접 넣어야 합니다');
    if (orig && price && orig < price) warn.push('정가가 공구가보다 낮습니다');
    if (name.length > 40) warn.push('품명 40자 초과 — 40자로 줄입니다');
    if (isKakaoBlocked(name)) warn.push('주류·담배 등 — 카톡 문구에서 자동 제외됩니다');
    const key = (code || name).toLowerCase();
    if (seen.has(key)) { warn.push('중복 행 — 첫 행만 사용합니다'); issues.push({ row: startRow + i + 1, name, why: warn[warn.length - 1] }); return; }
    seen.add(key);
    if (warn.length) issues.push({ row: startRow + i + 1, name, why: warn.join(' · ') });
    rows.push({ name: name.slice(0, 40), spec: spec.slice(0, 20), price, orig, code, qty, category, warn });
  });
  return { rows, issues };
}

export function analyzeMembers(matrix, map, startRow = 1) {
  const rows = [];
  const issues = [];
  const seen = new Set();
  matrix.slice(startRow).forEach((r, i) => {
    if (!r || !r.some((c) => clean(c))) return;
    const name = clean(map.mName >= 0 ? r[map.mName] : '').slice(0, 20);
    const rawPhone = clean(map.mPhone >= 0 ? r[map.mPhone] : '');
    let phone = String(rawPhone).replace(/[^\d]/g, '');
    if (phone.startsWith('82')) phone = '0' + phone.slice(2);
    if (phone.length === 10 && phone.startsWith('10')) phone = '0' + phone;
    const masked = hasMask(rawPhone);
    const ok = !masked && /^01[016789]\d{7,8}$/.test(phone);
    const agreeRaw = clean(map.mAgree >= 0 ? r[map.mAgree] : '');
    const agree = /^(y|yes|1|true|동의|동의함|수신|허용)$/i.test(agreeRaw) ? true
      : /^(n|no|0|false|거부|미동의|수신거부)$/i.test(agreeRaw) ? false : null;
    const warn = [];
    if (masked) warn.push('마스킹된 번호 — 실제 발송에 쓸 수 없습니다');
    else if (!ok) warn.push('휴대폰 번호 형식이 아닙니다');
    if (map.mAgree < 0) warn.push('수신동의 열이 없습니다 — 광고 발송 금지(정보성만)');
    if (agree === null && map.mAgree >= 0) warn.push('동의 값이 비어 있음 — 미확인 처리');
    const key = ok ? phone : (name + '|' + rawPhone);
    if (seen.has(key)) { issues.push({ row: startRow + i + 1, name, why: '중복' }); return; }
    seen.add(key);
    if (warn.length) issues.push({ row: startRow + i + 1, name, why: warn.join(' · ') });
    rows.push({ name, phone: ok ? phone : '', rawPhone, masked, agree, usable: ok, warn });
  });
  return { rows, issues };
}

/* ── 저장 ────────────────────────────────────────────────── */
export function savePosProducts(list) {
  try {
    localStorage.setItem(PRODUCT_KEY, JSON.stringify({ at: Date.now(), items: list.slice(0, 500) }));
  } catch (e) { /* 용량 초과 */ }
}
export function loadPosProducts() {
  try {
    const d = JSON.parse(localStorage.getItem(PRODUCT_KEY) || 'null');
    return d && Array.isArray(d.items) ? d : { at: 0, items: [] };
  } catch (e) { return { at: 0, items: [] }; }
}

function logAudit(entry) {
  try {
    const list = JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]');
    list.unshift({ ...entry, at: new Date().toISOString() });
    localStorage.setItem(AUDIT_KEY, JSON.stringify(list.slice(0, 200)));
  } catch (e) { /* 무시 */ }
}
export function loadAudit() {
  try { return JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]'); } catch (e) { return []; }
}

export function readCustomers() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOMER_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}

/* ── 공통 UI ─────────────────────────────────────────────── */
const CSS = `
.mpx-ov{position:fixed;inset:0;z-index:9800;background:rgba(12,14,18,.55);display:flex;align-items:flex-end;justify-content:center}
@media(min-width:760px){.mpx-ov{align-items:center}}
.mpx-sheet{background:#fff;width:100%;max-width:920px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.25)}
@media(min-width:760px){.mpx-sheet{border-radius:18px}}
.mpx-top{position:sticky;top:0;z-index:2;background:#14161C;color:#fff;display:flex;align-items:center;gap:10px;padding:12px 16px}
.mpx-top b{font-size:15px;flex:1}
.mpx-x{background:rgba(255,255,255,.14);border:0;color:#fff;width:30px;height:30px;border-radius:9px;font-size:15px;cursor:pointer}
.mpx-body{padding:16px}
.mpx-h{font-size:14px;font-weight:800;margin:16px 0 8px;color:#14161C}
.mpx-sub{font-size:12px;color:#6E7482;line-height:1.6;margin:0 0 10px}
.mpx-note{background:#FFF7E6;border:1px solid #F3D9A4;color:#6B4E00;font-size:12px;line-height:1.6;padding:10px 12px;border-radius:10px;margin:10px 0}
.mpx-ok{background:#EDF7F0;border:1px solid #B9E0C6;color:#135C33;font-size:12px;line-height:1.6;padding:10px 12px;border-radius:10px;margin:10px 0}
.mpx-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.mpx-f{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#4A5160;flex:1 1 150px}
.mpx-f input,.mpx-f select{border:1px solid #D9DEE7;border-radius:9px;padding:9px 10px;font-size:14px;background:#fff;color:#14161C}
.mpx-f input:focus,.mpx-f select:focus{outline:2px solid #E11D2E33;border-color:#E11D2E}
.mpx-t{width:100%;border-collapse:collapse;font-size:12px}
.mpx-t th,.mpx-t td{border-bottom:1px solid #EEF1F5;padding:6px 5px;text-align:left;vertical-align:top}
.mpx-t th{background:#F7F8FA;font-weight:700;color:#4A5160;white-space:nowrap}
.mpx-t td.num{text-align:right;font-variant-numeric:tabular-nums}
.mpx-t .warn{color:#B45309;font-size:11px}
.mpx-scroll{max-height:280px;overflow:auto;border:1px solid #EEF1F5;border-radius:10px}
.mpx-btn{border:1px solid #D9DEE7;background:#fff;color:#14161C;border-radius:10px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer}
.mpx-btn.pri{background:#E11D2E;border-color:#E11D2E;color:#fff}
.mpx-btn.gho{background:#F4F6F9}
.mpx-btn:disabled{opacity:.45;cursor:not-allowed}
.mpx-stat{display:flex;gap:8px;flex-wrap:wrap;font-size:12px;margin:8px 0}
.mpx-stat span{background:#F4F6F9;border-radius:20px;padding:5px 10px}
.mpx-tabs{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}
.mpx-tabs button{border:1px solid #D9DEE7;background:#fff;border-radius:20px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer}
.mpx-tabs button.on{background:#14161C;border-color:#14161C;color:#fff}
.mpx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}
`;

function ensureCss() {
  if (document.getElementById('mpxCss')) return;
  const s = document.createElement('style');
  s.id = 'mpxCss';
  s.textContent = CSS;
  document.head.appendChild(s);
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function sheet(title) {
  ensureCss();
  const ov = el('div', 'mpx-ov');
  const box = el('div', 'mpx-sheet');
  const top = el('div', 'mpx-top');
  top.appendChild(el('b', null, title));
  const x = el('button', 'mpx-x', '✕');
  x.type = 'button';
  x.setAttribute('aria-label', '닫기');
  x.onclick = () => ov.remove();
  top.appendChild(x);
  const body = el('div', 'mpx-body');
  box.appendChild(top); box.appendChild(body); ov.appendChild(box);
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
  return { ov, body, close: () => ov.remove() };
}

/* ── 📥 POS 불러오기 ─────────────────────────────────────── */
export function openPosImport(opts = {}) {
  const ui = sheet('📥 POS에서 불러오기');
  const b = ui.body;

  b.appendChild(el('p', 'mpx-sub', 'POS 프로그램의 [엑셀저장]·[내보내기]로 받은 파일을 그대로 넣으세요. 파일은 이 기기 안에서만 읽고, 서버로 보내지 않습니다.'));

  const presetRow = el('div', 'mpx-tabs');
  let presetId = 'okpos';
  POS_PRESETS.forEach((p, i) => {
    const btn = el('button', null, p.label);
    btn.type = 'button';
    if (i === 0) btn.classList.add('on');
    btn.onclick = () => {
      presetRow.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === btn));
      presetId = p.id;
      note.textContent = p.note + ` (인코딩 ${p.enc})`;
      if (state.headers.length) remap();
    };
    presetRow.appendChild(btn);
  });
  b.appendChild(presetRow);

  const note = el('div', 'mpx-note', POS_PRESETS[0].note + ` (인코딩 ${POS_PRESETS[0].enc})`);
  b.appendChild(note);

  const fileRow = el('div', 'mpx-row');
  const file = el('input');
  file.type = 'file';
  file.accept = '.csv,.txt,.xlsx,.xls';
  file.style.maxWidth = '260px';
  fileRow.appendChild(file);
  const kind = el('select');
  ['상품(품목·가격)', '회원(고객 연락처)'].forEach((t, i) => {
    const o = el('option', null, t); o.value = i ? 'member' : 'product'; kind.appendChild(o);
  });
  kind.className = '';
  fileRow.appendChild(kind);
  b.appendChild(fileRow);

  const state = { matrix: [], headers: [], startRow: 1, map: null, kind: 'product', file: null };
  const result = el('div');
  b.appendChild(result);

  function remap() {
    state.map = autoMap(state.headers, presetId);
    render();
  }

  function selectRow(sel) {
    // 첫 줄이 제목인지 판단: 값에 숫자·전화번호만 있고 이름 열 후보가 없으면 제목 아님
    return sel;
  }

  function render() {
    result.textContent = '';
    if (!state.matrix.length) return;

    b.querySelectorAll('.mpx-h').forEach(() => {});
    const h = el('div', 'mpx-h', `열 맞추기 — ${state.kind === 'product' ? '상품' : '회원'} (${state.headers.length}개 열)`);
    result.appendChild(h);
    result.appendChild(el('p', 'mpx-sub', '자동으로 찾은 열입니다. 틀리면 아래에서 바꾸세요. (빈칸 = 사용 안 함)'));

    const headers = state.headers;
    const fields = state.kind === 'product'
      ? [['name', '상품명'], ['spec', '규격'], ['price', '공구가(판매가)'], ['orig', '정가(소비자가)'], ['code', '바코드/코드'], ['qty', '재고'], ['category', '분류']]
      : [['mName', '이름'], ['mPhone', '휴대폰'], ['mAgree', '수신동의']];

    const grid = el('div', 'mpx-grid');
    fields.forEach(([key, label]) => {
      const f = el('label', 'mpx-f', label);
      const sel = el('select');
      const none = el('option', null, '— 사용 안 함 —'); none.value = '-1'; sel.appendChild(none);
      headers.forEach((hname, i) => {
        const o = el('option', null, `${i + 1}. ${hname || '(제목없음)'}`);
        o.value = String(i);
        sel.appendChild(o);
      });
      sel.value = String(state.map[key] == null ? -1 : state.map[key]);
      sel.onchange = () => { state.map[key] = Number(sel.value); render(); };
      f.appendChild(sel);
      grid.appendChild(f);
    });
    result.appendChild(grid);

    const head = el('label', 'mpx-f', '첫 데이터 줄');
    const hs = el('select');
    [1, 0].forEach((v) => {
      const o = el('option', null, v === 1 ? '2번째 줄부터 (1번째는 제목)' : '1번째 줄부터 (제목 없음)');
      o.value = String(v); hs.appendChild(o);
    });
    hs.value = String(state.startRow);
    hs.onchange = () => { state.startRow = Number(hs.value); render(); };
    head.appendChild(hs);
    result.appendChild(head);

    // 분석
    const out = state.kind === 'product'
      ? analyzeProducts(state.matrix, state.map, state.startRow)
      : analyzeMembers(state.matrix, state.map, state.startRow);

    const stat = el('div', 'mpx-stat');
    stat.appendChild(el('span', null, `읽음 ${state.matrix.length - state.startRow}행`));
    stat.appendChild(el('span', null, `사용 ${out.rows.length}건`));
    if (state.kind === 'member') {
      const okN = out.rows.filter((r) => r.usable).length;
      const adN = out.rows.filter((r) => r.usable && r.agree === true).length;
      stat.appendChild(el('span', null, `번호 정상 ${okN}건`));
      stat.appendChild(el('span', null, `광고 동의 ${adN}건`));
    }
    stat.appendChild(el('span', null, `확인할 것 ${out.issues.length}건`));
    result.appendChild(stat);

    if (out.issues.length) {
      const det = el('details');
      det.appendChild(el('summary', 'mpx-sub', `⚠ 확인할 행 보기 (${out.issues.length}건)`));
      const t = el('table', 'mpx-t');
      out.issues.slice(0, 100).forEach((is) => {
        const tr = el('tr');
        tr.appendChild(el('td', 'num', String(is.row)));
        tr.appendChild(el('td', null, is.name || ''));
        tr.appendChild(el('td', 'warn', is.why));
        t.appendChild(tr);
      });
      det.appendChild(t);
      result.appendChild(det);
    }

    const preview = el('div', 'mpx-scroll');
    const t = el('table', 'mpx-t');
    const hr = el('tr');
    const cols = state.kind === 'product' ? ['상품명', '규격', '공구가', '정가', '바코드', '재고'] : ['이름', '휴대폰', '동의', '쓸 수 있나'];
    cols.forEach((c) => hr.appendChild(el('th', null, c)));
    t.appendChild(hr);
    out.rows.slice(0, 60).forEach((r) => {
      const tr = el('tr');
      if (state.kind === 'product') {
        tr.appendChild(el('td', null, r.name));
        tr.appendChild(el('td', null, r.spec || '-'));
        tr.appendChild(el('td', 'num', r.price ? r.price.toLocaleString() : '0'));
        tr.appendChild(el('td', 'num', r.orig ? r.orig.toLocaleString() : '-'));
        tr.appendChild(el('td', null, r.code || '-'));
        tr.appendChild(el('td', 'num', r.qty ? String(r.qty) : '-'));
      } else {
        tr.appendChild(el('td', null, r.name || '(이름없음)'));
        tr.appendChild(el('td', null, r.usable ? maskPhone(r.phone) : (r.rawPhone || '-')));
        tr.appendChild(el('td', null, r.agree === true ? '동의' : r.agree === false ? '거부' : '미확인'));
        tr.appendChild(el('td', r.usable ? '' : 'warn', r.usable ? '사용 가능' : '제외'));
      }
      t.appendChild(tr);
    });
    preview.appendChild(t);
    result.appendChild(preview);

    const act = el('div', 'mpx-row');
    act.style.marginTop = '12px';
    if (state.kind === 'product') {
      const go = el('button', 'mpx-btn pri', `공구 품목으로 넣기 (${out.rows.length}개)`);
      go.type = 'button';
      go.disabled = !out.rows.length;
      go.onclick = () => {
        savePosProducts(out.rows);
        if (typeof opts.onProducts === 'function') opts.onProducts(out.rows);
        ui.close();
      };
      act.appendChild(go);
    } else {
      const go = el('button', 'mpx-btn pri', `고객 목록에 저장 (정상 번호 ${out.rows.filter((r) => r.usable).length}건)`);
      go.type = 'button';
      go.disabled = !out.rows.some((r) => r.usable);
      go.onclick = () => {
        saveMembersToContacts(out.rows.filter((r) => r.usable));
        logAudit({ act: 'import_members', count: out.rows.filter((r) => r.usable).length, by: 'pos_file' });
        if (typeof opts.onMembers === 'function') opts.onMembers();
        ui.close();
      };
      act.appendChild(go);
    }
    result.appendChild(act);
  }

  file.onchange = async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    result.textContent = '';
    const note2 = el('div', 'mpx-ok', '읽는 중…');
    result.appendChild(note2);
    try {
      const { matrix } = await readTableFile(f);
      if (!matrix.length) throw new Error('표가 비어 있습니다.');
      state.matrix = matrix;
      state.kind = kind.value;
      // 제목 줄 추정: 첫 줄에 '가격' 등 숫자가 없고 둘째 줄에 숫자가 있으면 제목
      state.headers = matrix[0].map((c) => clean(c));
      const m2 = autoMap(state.headers, presetId);
      const nameHit = state.kind === 'product' ? m2.name >= 0 : m2.mPhone >= 0 || m2.mName >= 0;
      state.startRow = nameHit ? 1 : (matrix.length > 1 ? 1 : 0);
      state.map = m2;
      result.textContent = '';
      render();
    } catch (e) {
      result.textContent = '';
      result.appendChild(el('div', 'mpx-note', `파일을 읽지 못했습니다: ${e && e.message ? e.message : '형식 확인 필요'}`));
    }
  };

  kind.onchange = () => { state.kind = kind.value; if (state.matrix.length) render(); };
  return ui;
}

function saveMembersToContacts(rows) {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(CUSTOMER_KEY) || '[]'); } catch (e) { list = []; }
  if (!Array.isArray(list)) list = [];
  const byPhone = new Map(list.map((c) => [String(c.phone || '').replace(/\D/g, ''), c]));
  rows.forEach((r) => {
    const key = String(r.phone).replace(/\D/g, '');
    const hit = byPhone.get(key);
    if (hit) {
      if (r.agree === true) hit.agree = true;
      else if (r.agree === false && hit.agree !== true) hit.agree = false;
      if (!hit.name && r.name) hit.name = r.name;
    } else {
      const rec = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: r.name || '', phone: r.phone, agree: r.agree, from: 'pos', at: new Date().toISOString() };
      list.push(rec);
      byPhone.set(key, rec);
    }
  });
  try { localStorage.setItem(CUSTOMER_KEY, JSON.stringify(list.slice(-5000))); } catch (e) { /* 용량 */ }
}

/* ── 📤 회원 전번 안전 내보내기 ──────────────────────────── */
export function openMemberExport(opts = {}) {
  const ui = sheet('📤 회원 연락처 내보내기');
  const b = ui.body;
  const customers = readCustomers();

  b.appendChild(el('p', 'mpx-sub', '개인정보입니다. 내보내는 순간부터 매장이 책임집니다. 아래 4가지를 확인해야 파일이 만들어집니다.'));

  const scopeRow = el('div', 'mpx-tabs');
  let scope = 'agree';
  [['agree', '동의 고객만(광고 가능)'], ['all', '전체(정보성 안내용)']].forEach(([v, t], i) => {
    const btn = el('button', v === scope ? 'on' : null, t);
    btn.type = 'button';
    btn.onclick = () => {
      scope = v;
      scopeRow.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === btn));
      refresh();
    };
    scopeRow.appendChild(btn);
  });
  b.appendChild(scopeRow);

  const maskRow = el('label', 'mpx-f', '번호 표시');
  const maskSel = el('select');
  [['mask', '마스킹 (010-****-5678) — 기본'], ['full', '전체 번호 (사유·재인증 필요)']].forEach(([v, t]) => {
    const o = el('option', null, t); o.value = v; maskSel.appendChild(o);
  });
  maskRow.appendChild(maskSel);
  b.appendChild(maskRow);

  const why = el('label', 'mpx-f', '사용 용도 (필수)');
  const whyIn = el('input');
  whyIn.type = 'text';
  whyIn.maxLength = 60;
  whyIn.placeholder = '예: 12월 감귤 공구 신청자 안내';
  why.appendChild(whyIn);
  b.appendChild(why);

  const agreeBox = el('div', 'mpx-note', '');
  b.appendChild(agreeBox);

  const stat = el('div', 'mpx-stat');
  b.appendChild(stat);

  const act = el('div', 'mpx-row');
  b.appendChild(act);

  const hist = el('div');
  hist.style.marginTop = '18px';
  b.appendChild(hist);

  function current() {
    const list = customers.filter((c) => c && c.phone);
    const rows = scope === 'agree' ? list.filter((c) => c.agree === true) : list;
    return rows.filter((c) => !/\*/.test(String(c.phone)) && String(c.phone).replace(/\D/g, '').length >= 10);
  }

  function refresh() {
    const rows = current();
    const total = customers.filter((c) => c && c.phone).length;
    const agreeN = customers.filter((c) => c && c.agree === true).length;
    stat.textContent = '';
    stat.appendChild(el('span', null, `기기 보관 고객 ${total}명`));
    stat.appendChild(el('span', null, `광고 동의 ${agreeN}명`));
    stat.appendChild(el('span', null, `내보낼 대상 ${rows.length}명`));
    agreeBox.textContent = scope === 'agree'
      ? '동의 고객만 내보냅니다. 동의 기록이 없는 고객은 광고 발송에 쓰면 안 되므로 제외했습니다.'
      : '전체를 내보냅니다. 이 명단은 "공구 신청 확인·수령 안내" 같은 정보성 안내에만 쓸 수 있고, 특가·공구 모집 광고에는 쓸 수 없습니다.';

    act.textContent = '';
    const dl = el('button', 'mpx-btn pri', `CSV 내려받기 (${rows.length}명)`);
    dl.type = 'button';
    dl.disabled = !rows.length || whyIn.value.trim().length < 2 || rows.length > 2000;
    dl.onclick = () => doExport(rows);
    act.appendChild(dl);
    if (rows.length > 2000) {
      act.appendChild(el('span', 'mpx-sub', '2,000명을 넘습니다. 동의자만 선택하거나 기간을 나눠 내보내세요.'));
    }
  }

  async function doExport(rows) {
    const full = maskSel.value === 'full';
    if (full) {
      const pin = window.prompt('전체 번호를 내보내려면 관리자 4자리 확인 코드를 넣으세요.\n(모르면 취소하고 마스킹으로 내보내세요)');
      if (pin == null) return;
      /* 확인 코드는 SHA-256 해시로만 대조한다(원문 하드코딩 0). */
      let okPin = false;
      try {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(pin).replace(/\s/g, '')));
        const hex = Array.from(new Uint8Array(buf)).map((b) => ('0' + b.toString(16)).slice(-2)).join('');
        okPin = hex === '9eb27379068c60194706ad321441a31c6d0a5afe36c8083fabe94a7ca0efa747';
      } catch (e) { okPin = false; }
      if (!okPin) {
        window.alert('확인 코드가 맞지 않습니다. 마스킹으로 내보내 주세요.');
        return;
      }
    }
    const when = new Date();
    const stamp = `${when.getFullYear()}${String(when.getMonth() + 1).padStart(2, '0')}${String(when.getDate()).padStart(2, '0')}`;
    const use = whyIn.value.trim();
    const head = [
      `# 마트팝 프로 — 회원 연락처 / 용도: ${use} / 발급: ${when.toLocaleString('ko-KR')} / ${full ? '전체번호' : '마스킹'}`,
      '# 이 파일은 개인정보입니다. 사용 후 즉시 삭제하고, 제3자에게 넘기지 마세요. 최대 보관 90일.',
      '# 광고성 문자·카톡 발송은 동의(Y) 고객에게만, 밤 9시~아침 8시는 별도 동의가 필요합니다.',
    ].join('\r\n');
    const cols = ['이름', '휴대폰', '수신동의', '동의일', '비고', '발급정보'];
    const body = rows.map((c) => [
      c.name || '',
      full ? c.phone : maskPhone(c.phone),
      c.agree === true ? 'Y' : c.agree === false ? 'N' : '',
      c.at ? String(c.at).slice(0, 10) : '',
      c.from === 'pos' ? 'POS파일' : c.from === 'manual' ? '직접입력' : '',
      `${stamp}/${full ? 'F' : 'M'}`,
    ]);
    const csv = [cols, ...body].map((r) => r.map((v) => (/[",\r\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\r\n') + '\r\n';
    // BOM은 파일 맨 앞에만 — 엑셀에서 한글이 깨지지 않게
    triggerDownload(new Blob(['\ufeff' + head + '\r\n' + csv], { type: 'text/csv;charset=utf-8' }), `회원연락처_${use.replace(/[\\/:*?"<>|\s]+/g, '').slice(0, 16)}_${stamp}.csv`);
    logAudit({ act: 'export_members', count: rows.length, use, masked: !full });
    window.alert(`내려받았습니다 (${rows.length}명 · ${full ? '전체번호' : '마스킹'}).\n\n· 이 파일은 매장 개인정보입니다. 사용 후 즉시 삭제하세요.\n· 다운로드 기록이 이 기기에 남습니다.`);
    refresh();
  }

  maskSel.onchange = refresh;
  whyIn.oninput = refresh;
  refresh();

  const logs = loadAudit().filter((l) => l.act === 'export_members' || l.act === 'import_members');
  if (logs.length) {
    hist.appendChild(el('div', 'mpx-h', '이 기기의 내보내기·불러오기 기록'));
    const t = el('table', 'mpx-t');
    const hr = el('tr');
    ['시각', '한 일', '건수', '비고'].forEach((c) => hr.appendChild(el('th', null, c)));
    t.appendChild(hr);
    logs.slice(0, 20).forEach((l) => {
      const tr = el('tr');
      tr.appendChild(el('td', null, new Date(l.at).toLocaleString('ko-KR')));
      tr.appendChild(el('td', null, l.act === 'export_members' ? '내보내기' : 'POS 불러오기'));
      tr.appendChild(el('td', 'num', String(l.count || '')));
      tr.appendChild(el('td', null, l.act === 'export_members' ? `${l.masked ? '마스킹' : '전체'} · ${l.use || ''}` : (l.by || '')));
      t.appendChild(tr);
    });
    hist.appendChild(t);
  }
  return ui;
}
