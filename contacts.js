/* 📱 POS 고객 연락처 추출 + 👥 고객관리공간
 *  · POS 내보내기 파일을 읽어 이름·휴대폰(010)·수신동의를 정리합니다.
 *  · 고객은 이 기기(localStorage)에 저장되고, 추가·수정·휴면(삭제)·부활·영구삭제가 됩니다.
 *  · 웹페이지는 매장 PC의 POS DB에 직접 접속할 수 없습니다(브라우저 보안 구조).
 *  · 개인정보는 이 기기 안에서만 처리되고 서버로 보내지 않습니다.
 */
import { parseCSV, loadScript, triggerDownload, MAX_ROWS } from './bulk.js';

const $ = (id) => document.getElementById(id);
const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const STORE_KEY = 'mps.customers.v1';

/* ── 헤더 자동 매칭 ── */
const ALIAS = {
  name: ['고객명', '성명', '이름', '회원명', '고객이름', 'name', 'customer', 'member'],
  phone: ['휴대폰', '휴대폰번호', '핸드폰', '핸드폰번호', '휴대전화', '연락처', '전화번호', '전화', 'mobile', 'phone', 'hp', 'tel', 'cell'],
  agree: ['수신동의', 'sms동의', '문자동의', '광고동의', '마케팅동의', '광고수신', 'sms수신', '수신', '동의', 'optin', 'agree', 'consent'],
};

function normHeader(h) {
  return String(h || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[\s_\-./]/g, '')
    .toLowerCase();
}
function pickColumn(headers, list) {
  const hs = headers.map(normHeader);
  for (const a of list) {
    const key = normHeader(a);
    const i = hs.findIndex((h) => h === key);
    if (i >= 0) return i;
  }
  for (const a of list) {
    const key = normHeader(a);
    const i = hs.findIndex((h) => h && (h.includes(key) || key.includes(h)));
    if (i >= 0) return i;
  }
  return -1;
}

/* ── 휴대폰 정규화 (010-XXXX-XXXX) ── */
export function normPhone(raw) {
  let d = String(raw == null ? '' : raw).replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0082')) d = d.slice(4);
  else if (d.startsWith('82') && d.length >= 11) d = '0' + d.slice(2);
  if (d.length === 10 && d.startsWith('10')) d = '0' + d;
  if (d.length === 11 && d.startsWith('010')) return `010-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10 && /^01[16789]/.test(d)) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return '';
}
function isMobile(raw) {
  const d = String(raw == null ? '' : raw).replace(/\D/g, '');
  return /^01[016789]\d{7,8}$/.test(d) || !!normPhone(raw);
}

/* ── 수신동의 값 해석 ── */
export function normAgree(raw) {
  const v = String(raw == null ? '' : raw).replace(/\s+/g, '').toLowerCase();
  if (!v) return null;
  if (/^(y|yes|o|1|true|동의|동의함|수신|수신동의|허용|참|체크)$/.test(v)) return true;
  if (/^(n|no|x|0|false|미동의|거부|수신거부|불허|비동의|아니오)$/.test(v)) return false;
  if (/동의|수신|허용/.test(v) && !/거부|미동의|비동의|불허/.test(v)) return true;
  if (/거부|미동의|비동의|불허|거절/.test(v)) return false;
  return null;
}

/* ── 행렬 → 고객 후보 ── */
export function rowsFromMatrix(matrix) {
  if (!matrix || !matrix.length) return { rows: [], cols: null };
  const headers = matrix[0].map((c) => String(c == null ? '' : c));
  let ci = {
    name: pickColumn(headers, ALIAS.name),
    phone: pickColumn(headers, ALIAS.phone),
    agree: pickColumn(headers, ALIAS.agree),
  };
  const hasHeader = ci.phone >= 0 || ci.name >= 0;
  const body = hasHeader ? matrix.slice(1) : matrix;
  if (!hasHeader) {
    const probe = headers.map((h) => (isMobile(h) ? 'phone' : ''));
    const p = probe.indexOf('phone');
    ci = { name: p > 0 ? 0 : -1, phone: p >= 0 ? p : 1, agree: -1 };
  }
  const rows = [];
  body.forEach((r) => {
    if (!r) return;
    const phoneRaw = ci.phone >= 0 ? r[ci.phone] : '';
    const phone = normPhone(phoneRaw);
    const name = ci.name >= 0 ? clean(r[ci.name]) : '';
    const agree = ci.agree >= 0 ? normAgree(r[ci.agree]) : null;
    if (!phone && !name) return;
    rows.push({ name: name.slice(0, 20), phone, agree, raw: clean(phoneRaw), from: 'file' });
  });
  return { rows, cols: { hasHeader, name: ci.name >= 0, phone: ci.phone >= 0, agree: ci.agree >= 0 } };
}

/* ── 수동 한 줄 파싱 ── */
export function parseManualLine(line) {
  const text = clean(line);
  if (!text) return null;
  let name = '', phoneRaw = '', agree = null;
  if (/[\t,]/.test(text)) {
    const c = text.split(/\s*[\t,]\s*/);
    name = c[0] || '';
    phoneRaw = c[1] || '';
    if (c[2]) agree = normAgree(c[2]);
  } else {
    const m = text.match(/(01[016789][-\s.]?\d{3,4}[-\s.]?\d{4})/);
    if (m) {
      phoneRaw = m[1];
      name = clean(text.replace(m[1], '').replace(/[,/|·-]+$/g, ''));
    } else {
      const m2 = text.match(/(\d{2,3}[-\s.]?\d{3,4}[-\s.]?\d{4})/);
      if (m2) { phoneRaw = m2[1]; name = clean(text.replace(m2[1], '')); }
      else { name = text; }
    }
    const tail = text.match(/\s(동의|미동의|수신|거부|수신거부)$/);
    if (tail) {
      agree = normAgree(tail[1]);
      name = clean(name.replace(tail[0], ''));
    }
  }
  const phone = normPhone(phoneRaw);
  if (!phone) return null;
  return { name: name.slice(0, 20), phone, agree, raw: phoneRaw, from: 'manual' };
}

/* ── 파일 파싱 ── */
export async function parseContactFile(file) {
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
  const first = text.split(/\r?\n/)[0] || '';
  const matrix = /\t/.test(first)
    ? text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t'))
    : parseCSV(text);
  return rowsFromMatrix(matrix);
}

/* ══ 고객 저장소 (localStorage) ══ */
let CUSTOMERS = [];
let editingId = null;
let view = 'active';

function uid() {
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function loadCustomers() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    CUSTOMERS = Array.isArray(raw) ? raw.filter((c) => c && c.phone) : [];
  } catch (e) { CUSTOMERS = []; }
}
function saveCustomers() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(CUSTOMERS)); } catch (e) { /* 용량 초과 */ }
}

/* 후보 행을 고객으로 저장 (같은 번호는 1명, 휴면이면 부활) */
export function upsertCustomers(rows, source) {
  let added = 0, updated = 0, revived = 0;
  rows.forEach((r) => {
    const phone = normPhone(r.phone);
    if (!phone) return;
    const now = Date.now();
    const hit = CUSTOMERS.find((c) => c.phone === phone);
    if (hit) {
      let changed = false;
      if (!hit.name && r.name) { hit.name = r.name; changed = true; }
      if (r.agree === true && hit.agree !== true) { hit.agree = true; changed = true; }
      else if (r.agree === false && hit.agree === null) { hit.agree = false; changed = true; }
      if (hit.status === 'dormant') { hit.status = 'active'; hit.dormantAt = null; revived++; changed = true; }
      if (changed) { hit.updated = now; updated++; }
    } else {
      CUSTOMERS.push({
        id: uid(), name: r.name || '', phone, agree: r.agree === true ? true : r.agree === false ? false : null,
        status: 'active', from: source || r.from || 'manual', created: now, updated: now, dormantAt: null,
      });
      added++;
    }
  });
  saveCustomers();
  return { added, updated, revived };
}

function updateCustomer(id, patch) {
  const c = CUSTOMERS.find((x) => x.id === id);
  if (!c) return false;
  Object.assign(c, patch, { updated: Date.now() });
  saveCustomers();
  return true;
}
function moveDormant(id) {
  const c = CUSTOMERS.find((x) => x.id === id);
  if (!c) return;
  c.status = 'dormant';
  c.dormantAt = Date.now();
  c.updated = Date.now();
  saveCustomers();
}
function reviveCustomer(id) {
  const c = CUSTOMERS.find((x) => x.id === id);
  if (!c) return;
  c.status = 'active';
  c.dormantAt = null;
  c.updated = Date.now();
  saveCustomers();
}
function purgeCustomer(id) {
  CUSTOMERS = CUSTOMERS.filter((x) => x.id !== id);
  saveCustomers();
}

function activeList() {
  let rows = CUSTOMERS.filter((c) => c.status !== 'dormant');
  if (S.opts.mobileOnly) rows = rows.filter((c) => normPhone(c.phone));
  if (S.opts.agreeOnly) rows = rows.filter((c) => c.agree === true);
  return rows;
}
function dormantList() { return CUSTOMERS.filter((c) => c.status === 'dormant'); }

/* ── POS별 안내 ── */
const GUIDES = {
  together: {
    title: '투게더스 · 투게더POS',
    steps: [
      'POS 관리자 모드 → [회원관리] → [회원조회/회원목록]',
      '조회 기간을 넓게(예: 전체) 잡고 [조회]',
      '상단 [엑셀저장]·[내보내기]·[인쇄] 중 엑셀저장을 누릅니다',
      '엑셀저장 버튼이 없으면 설치 대리점에 "회원 연락처 엑셀 요청"이 가장 빠릅니다',
    ],
    tip: '투게더스는 대리점(설치사)을 통해 회원 데이터를 받는 경우가 많습니다. POS 화면에 내보내기 메뉴가 없으면 대리점에 요청하세요.',
  },
  okpos: {
    title: 'OKPOS (오케이포스)',
    steps: [
      'POS 화면 [웹정보] 버튼 → 영업정보시스템(ASP) 로그인',
      '[회원관리] → [회원정보] → [회원정보조회]',
      '조회 조건을 넓게 잡고 [조회] → 목록에서 엑셀저장/출력',
      '문자 수신 여부는 같은 목록의 SMS 항목으로 확인 (회원정보일괄변경에서도 변경 가능)',
    ],
    tip: 'OKPOS 매뉴얼 기준 경로입니다. 엑셀저장은 엑셀이 설치된 PC에서 열어야 정상 동작하는 경우가 있습니다(ASP를 PC 브라우저로 접속).',
    link: 'https://okpos.gitbook.io/okpos/',
  },
  posbank: {
    title: '포스뱅크 (PAIPOS)',
    steps: [
      '가맹점 백오피스(PAIPOS) 접속 → [회원관리] → [회원목록]',
      '조회 후 [엑셀 다운로드]',
      '백오피스 계정이 없으면 설치 대리점에 계정·권한을 요청',
    ],
    tip: '포스뱅크는 하드웨어 중심이라 프로그램·백오피스가 대리점별로 다를 수 있습니다. 기술문의 1899-4812에서 사용 중인 프로그램명을 확인하세요.',
  },
  toss: {
    title: '토스플레이스 (토스포스)',
    steps: [
      '토스포스 앱 좌측 상단 ≡ → [포인트·스탬프] → [고객정보]',
      '고객 상세 화면에서 **** 를 눌러 사장님 비밀번호 입력 → 1시간 동안 전체 번호 확인',
      '고객 목록 엑셀 내보내기는 제공되지 않습니다(번호 마스킹)',
      '기존 POS에서 옮길 때는 [고객 정보 한 번에 등록] → 이관 양식 사용',
    ],
    tip: '토스플레이스는 고객 연락처 엑셀 다운로드 기능을 제공하지 않습니다. 이전 POS의 원본 엑셀이 있으면 그 파일을 여기서 읽으세요.',
    link: 'https://guide.tossplace.com/operate/customer-management',
  },
  kis: {
    title: 'KIS정보통신',
    steps: [
      'KIS 가맹점 포털(비즈포털) 로그인 → [회원/포인트 관리] → [회원목록]',
      '조회 후 [엑셀저장]',
      '포털 계정·메뉴는 계약 대리점에 문의',
    ],
    tip: 'KIS는 단말·결제 중심이라 회원관리는 사용하는 프로그램(포스)에 따라 다릅니다. 포털에 회원 메뉴가 없으면 설치 대리점에 요청하세요.',
  },
  easypos: {
    title: '이지포스 / NICE정보통신',
    steps: [
      '이지포스 백오피스(웹) 로그인 → [회원관리] → [회원목록]',
      '조회 후 [엑셀 다운로드]',
      '백오피스에 회원 메뉴가 없으면 NICE 대리점에 요청',
    ],
    tip: '프로그램 버전에 따라 메뉴명이 [고객관리]로 표시되기도 합니다. 회원목록 화면의 엑셀 아이콘을 찾으세요.',
  },
};

/* ── 상태 ── */
const S = { opts: { mobileOnly: true, agreeOnly: false } };
let api = { toast() {}, log() {} };
let bound = false;

/* ── 렌더 ── */
function pill(box, cls, text) {
  const s = document.createElement('span');
  s.className = 'size-pill ' + cls;
  s.textContent = text;
  box.appendChild(s);
}

function render() {
  const box = $('contactTableWrap');
  const sum = $('contactSummary');
  if (!box || !sum) return;
  const act = activeList();
  const dor = dormantList();
  const agree = act.filter((r) => r.agree === true).length;
  const noAgree = act.filter((r) => r.agree === false).length;
  const unknown = act.filter((r) => r.agree === null).length;
  const hasAgree = CUSTOMERS.some((c) => c.agree !== null);

  sum.innerHTML = '';
  pill(sum, act.length ? '' : 'load', `활성 고객 ${act.length}명`);
  pill(sum, 'load', `휴면 ${dor.length}명`);
  if (!hasAgree) pill(sum, 'warn', '수신동의 정보 없음 · 발송 전 확인 필요');
  else pill(sum, '', `수신동의 ${agree}명`);
  if (noAgree) pill(sum, 'warn', `거부 ${noAgree}명`);
  if (unknown) pill(sum, 'load', `미확인 ${unknown}명`);

  document.querySelectorAll('#custTabs [data-custtab]').forEach((b) => {
    b.classList.toggle('on', b.dataset.custtab === view);
  });
  const t1 = $('custTabActive');
  const t2 = $('custTabDormant');
  if (t1) t1.textContent = `활성 고객 ${act.length}`;
  if (t2) t2.textContent = `😴 휴면 회원 ${dor.length}`;

  box.innerHTML = '';
  const rows = view === 'active' ? act : dor;
  if (!rows.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = view === 'active'
      ? '아직 등록된 고객이 없습니다. POS 파일을 올리거나 아래에서 직접 추가하세요.'
      : '휴면 회원이 없습니다. 활성 고객에서 [삭제]를 누르면 이곳으로 옮겨집니다.';
    box.appendChild(p);
    return;
  }
  const table = document.createElement('table');
  table.className = 'ct-table';
  table.innerHTML = '<thead><tr><th>#</th><th>이름</th><th>휴대폰</th><th>수신동의</th><th>관리</th></tr></thead>';
  const tb = document.createElement('tbody');
  rows.slice(0, 300).forEach((r, i) => {
    const tr = document.createElement('tr');
    const cells = [String(i + 1), r.name || '-', r.phone];
    cells.forEach((c, k) => {
      const td = document.createElement('td');
      td.textContent = c;
      tr.appendChild(td);
    });
    const agreeTd = document.createElement('td');
    agreeTd.textContent = r.agree === true ? '동의' : r.agree === false ? '거부' : '미확인';
    agreeTd.className = 'agree-' + (r.agree === true ? 'y' : r.agree === false ? 'n' : 'u');
    tr.appendChild(agreeTd);

    const actTd = document.createElement('td');
    actTd.className = 'ct-act';
    if (view === 'active') {
      const edit = document.createElement('button');
      edit.type = 'button'; edit.textContent = '수정';
      edit.addEventListener('click', () => startEdit(r.id));
      const del = document.createElement('button');
      del.type = 'button'; del.textContent = '삭제'; del.className = 'warn';
      del.title = '휴면회원으로 이동 (복구 가능)';
      del.addEventListener('click', () => {
        moveDormant(r.id);
        render();
        api.toast(`${r.name || r.phone} → 휴면회원으로 이동했습니다. 휴면 탭에서 부활할 수 있습니다.`);
      });
      actTd.appendChild(edit);
      actTd.appendChild(del);
    } else {
      const rev = document.createElement('button');
      rev.type = 'button'; rev.textContent = '♻️ 부활';
      rev.className = 'revive';
      rev.addEventListener('click', () => {
        reviveCustomer(r.id);
        render();
        api.toast(`${r.name || r.phone} 님을 다시 활성 고객으로 복구했습니다.`);
      });
      const purge = document.createElement('button');
      purge.type = 'button'; purge.textContent = '영구삭제'; purge.className = 'warn';
      purge.addEventListener('click', () => {
        if (!window.confirm(`${r.name || r.phone} 님을 완전히 삭제할까요?\n이 작업은 되돌릴 수 없습니다.`)) return;
        purgeCustomer(r.id);
        render();
        api.toast('영구 삭제했습니다.');
      });
      actTd.appendChild(rev);
      actTd.appendChild(purge);
    }
    tr.appendChild(actTd);
    tb.appendChild(tr);
  });
  table.appendChild(tb);
  box.appendChild(table);
  if (rows.length > 300) {
    const p = document.createElement('p');
    p.className = 'save-note';
    p.textContent = `미리보기는 300명까지 표시합니다. 내려받기 파일에는 ${rows.length}명 전부 들어갑니다.`;
    box.appendChild(p);
  }
}

function startEdit(id) {
  const c = CUSTOMERS.find((x) => x.id === id);
  if (!c) return;
  editingId = id;
  $('cName').value = c.name || '';
  $('cPhone').value = c.phone;
  $('cAgree').checked = c.agree === true;
  $('btnAddOne').textContent = '💾 수정 저장';
  if ($('btnCancelEdit')) $('btnCancelEdit').hidden = false;
  $('cName').focus();
  document.querySelector('.panel #cPhone')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function endEdit() {
  editingId = null;
  $('cName').value = ''; $('cPhone').value = ''; $('cAgree').checked = false;
  $('btnAddOne').textContent = '＋ 한 명 추가';
  if ($('btnCancelEdit')) $('btnCancelEdit').hidden = true;
}

/* ── 내보내기 ── */
function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}
function exportRows() {
  return activeList().map((r) => ({
    name: r.name || '',
    phone: r.phone,
    agree: r.agree === true ? 'Y' : r.agree === false ? 'N' : '',
  }));
}
function toCSV(rows) {
  const head = ['이름', '휴대폰', '수신동의'];
  const body = rows.map((r) => [r.name, r.phone, r.agree]);
  return '\ufeff' + [head, ...body]
    .map((line) => line.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(','))
    .join('\r\n') + '\r\n';
}
export function downloadContactsCSV() {
  const rows = exportRows();
  if (!rows.length) { api.toast('내보낼 고객이 없습니다.'); return; }
  triggerDownload(new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' }), `고객연락처_${stamp()}.csv`);
  api.toast(`${rows.length}명 CSV를 저장했습니다.`);
  api.log?.('CONTACT', `연락처 CSV ${rows.length}명`);
}
export async function downloadContactsXLSX() {
  const rows = exportRows();
  if (!rows.length) { api.toast('내보낼 고객이 없습니다.'); return; }
  try {
    await loadScript('xlsx');
    const aoa = [['이름', '휴대폰', '수신동의'], ...rows.map((r) => [r.name, r.phone, r.agree])];
    const ws = window.XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 14 }, { wch: 16 }, { wch: 10 }];
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, '고객연락처');
    const out = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    triggerDownload(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `고객연락처_${stamp()}.xlsx`);
    api.toast(`${rows.length}명 엑셀을 저장했습니다.`);
  } catch (e) {
    api.toast('엑셀 저장에는 인터넷 연결이 필요합니다. CSV를 이용해 주세요.');
  }
}

export function sampleContactsCSV() {
  const rows = [
    ['고객명', '휴대폰', 'SMS동의'],
    ['홍길동', '010-1234-5678', 'Y'],
    ['김철수', '01012345678', 'N'],
    ['이영희', '010-9876-5432', 'Y'],
    ['홍길동', '010-1234-5678', 'Y'],
    ['박민수', '011-123-4567', ''],
    ['최가게', '053-555-1234', 'Y'],
    ['정수진', '+82 10-2222-3333', '동의'],
  ];
  const csv = '\ufeff' + rows.map((r) => r.join(',')).join('\r\n') + '\r\n';
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'POS_연락처_샘플.csv');
}

function showGuide(key) {
  const g = GUIDES[key];
  const box = $('posGuideBox');
  if (!g || !box) return;
  box.innerHTML = `<h4>${g.title}</h4><ol>${g.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`
    + `<p class="save-note">${g.tip}</p>`
    + (g.link ? `<p class="save-note"><a href="${g.link}" target="_blank" rel="noopener">공식 안내 열기 ↗</a></p>` : '');
  box.classList.add('on');
}

export function openContacts() { render(); }
export function contactStats() {
  return { active: activeList().length, dormant: dormantList().length, total: CUSTOMERS.length };
}

export function initContacts(apiRef) {
  api = apiRef || api;
  if (bound) return;
  bound = true;
  loadCustomers();

  const file = $('contactFile');
  $('btnContactPick')?.addEventListener('click', () => file && file.click());
  file?.addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const res = await parseContactFile(f);
      if (!res.rows.length) { api.toast('읽을 연락처가 없습니다. 첫 줄 제목을 확인해 주세요.'); return; }
      const r = upsertCustomers(res.rows, 'file');
      view = 'active';
      render();
      api.toast(`${f.name} · ${res.rows.length}건 읽음 → 새 고객 ${r.added}명, 갱신 ${r.updated}명${r.revived ? `, 부활 ${r.revived}명` : ''}`);
      api.log?.('CONTACT', `${f.name} · ${res.rows.length}건 → 추가 ${r.added} / 갱신 ${r.updated}`);
    } catch (err) {
      api.toast((err && err.message) || '파일을 읽지 못했습니다. CSV로 다시 시도해 주세요.');
    }
  });
  const drop = $('contactDrop');
  ['dragover', 'dragenter'].forEach((ev) => drop?.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop?.addEventListener(ev, () => drop.classList.remove('over')));
  drop?.addEventListener('drop', async (e) => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f || !file) return;
    const dt = new DataTransfer();
    dt.items.add(f);
    file.files = dt.files;
    file.dispatchEvent(new Event('change'));
  });

  $('btnAddOne')?.addEventListener('click', () => {
    const name = clean($('cName').value);
    const raw = clean($('cPhone').value);
    const agree = $('cAgree').checked;
    const phone = normPhone(raw);
    if (!phone) { api.toast('휴대폰 번호(010)를 확인해 주세요.'); return; }
    if (editingId) {
      updateCustomer(editingId, { name: name.slice(0, 20), phone, agree });
      const id = editingId;
      endEdit();
      render();
      api.toast('수정했습니다.');
      return id;
    }
    const r = upsertCustomers([{ name, phone, agree, from: 'manual' }], 'manual');
    $('cName').value = ''; $('cPhone').value = ''; $('cAgree').checked = false;
    view = 'active';
    render();
    api.toast(r.added ? `${name || '고객'} ${phone} 추가` : `${name || '고객'} 정보를 갱신했습니다.`);
    $('cPhone').focus();
  });

  $('btnCancelEdit')?.addEventListener('click', () => { endEdit(); api.toast('수정을 취소했습니다.'); });

  $('btnAddText')?.addEventListener('click', () => {
    const text = String($('cManualText').value || '');
    if (!text.trim()) { api.toast('붙여넣을 내용을 확인해 주세요.'); return; }
    let added = 0, skipped = 0;
    const rows = [];
    text.split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      const row = parseManualLine(line);
      if (row) { rows.push(row); added++; } else skipped++;
    });
    $('cManualText').value = '';
    if (rows.length) upsertCustomers(rows, 'manual');
    view = 'active';
    render();
    api.toast(`${added}명 반영${skipped ? ` · ${skipped}줄은 번호 형식이 아니어서 제외` : ''}`);
  });

  ['optMobile', 'optAgree'].forEach((id) => {
    $(id)?.addEventListener('change', () => {
      if (id === 'optMobile') S.opts.mobileOnly = $('optMobile').checked;
      if (id === 'optAgree') S.opts.agreeOnly = $('optAgree').checked;
      render();
    });
  });

  document.querySelectorAll('#custTabs [data-custtab]').forEach((b) => {
    b.addEventListener('click', () => {
      view = b.dataset.custtab;
      render();
    });
  });

  $('btnContactCsv')?.addEventListener('click', downloadContactsCSV);
  $('btnContactXlsx')?.addEventListener('click', downloadContactsXLSX);
  $('btnContactSample')?.addEventListener('click', sampleContactsCSV);
  $('btnContactCopy')?.addEventListener('click', async () => {
    const rows = exportRows();
    if (!rows.length) { api.toast('복사할 고객이 없습니다.'); return; }
    const text = rows.map((r) => `${r.name}\t${r.phone}\t${r.agree}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      api.toast(`${rows.length}명을 복사했습니다. 엑셀에 붙여넣으세요.`);
    } catch (e) {
      api.toast('복사가 막혔습니다. CSV로 내려받아 주세요.');
    }
  });

  document.querySelectorAll('#posGuideRow [data-pos]').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('#posGuideRow [data-pos]').forEach((x) => x.classList.toggle('on', x === b));
      showGuide(b.dataset.pos);
    });
  });

  if ($('optMobile')) $('optMobile').checked = S.opts.mobileOnly;
  if ($('optAgree')) $('optAgree').checked = S.opts.agreeOnly;
  render();
}
