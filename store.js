/* 공용 저장소·검증 유틸 */
const P = 'mps.v1.';
export const K = {
  stores: P + 'stores',
  settings: P + 'settings',
  logs: P + 'logs',
  trial: P + 'trial',
  auth: P + 'auth',
  marts: P + 'marts',
  session: P + 'session',
  templates: P + 'templates',
  complaints: P + 'complaints',
  adminTrust: P + 'adminTrust',
  patternLock: P + 'patternLock',
  bioCred: P + 'bioCred',
  works: P + 'works',
  donate: P + 'donate',
  pwfind: P + 'pwfind',
};

export const DEFAULT_CODE = 'MART2026';

export function read(k, d) {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : d;
  } catch (e) { return d; }
}
export function write(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
}
function emit(name) { try { window.dispatchEvent(new CustomEvent(name)); } catch (e) {} }

/* ── 사업자등록번호 ── */
export const digits = (s) => String(s || '').replace(/\D/g, '');

export function fmtBrn(v) {
  const d = digits(v).slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 5) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
}

/* ── 전화번호 (아이디=마트이름 · 비밀번호=전화번호) ── */
export const phoneDigits = (v) => digits(v).slice(0, 11);

/* 화면 표시용: 010-1234-5678 / 02-123-4567 / 그 밖은 숫자 그대로 */
export function fmtPhone(v) {
  const d = phoneDigits(v);
  if (!d) return '';
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return d.startsWith('02') ? `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  if (d.length === 9) return d.startsWith('02') ? `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}` : `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return d;
}

/* 개인정보 보호용 가림 표시: 010-****-3262 */
export function maskPhone(v) {
  const d = phoneDigits(v);
  if (!d) return '';
  if (d.length >= 10) return `${d.slice(0, 3)}-****-${d.slice(-4)}`;
  if (d.length >= 7) return `${d.slice(0, 3)}-***-${d.slice(-3)}`;
  return '****';
}

/* 소속 연합회 비교용 키 — 띄어쓰기와 '연합회·연합·협의회' 같은 꼬리말을 떼고 비교한다 */
export function orgKey(v) {
  return String(v || '').toLowerCase().replace(/\s+/g, '').replace(/(마트)?(연합회|연합|협의회|조합|회)$/g, '');
}

export function orgMatches(a, b) {
  const x = orgKey(a);
  const y = orgKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return (x.length >= 2 && y.includes(x)) || (y.length >= 2 && x.includes(y));
}

/* 매장의 등록 전화번호(없으면 옛 방식의 contact에서 숫자만) */
export function storePhone(s) {
  if (!s) return '';
  return phoneDigits(s.phone || '')
    || phoneDigits(String(s.contact || '').match(/0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}/)?.[0] || '')
    || '';
}

/* 로그인 비밀번호 검사 — 하이픈·공백을 뺀 숫자 비교.
 * 아직 전화번호를 등록하지 않은 매장은 마트 이름만으로 입장한다(옛 승인 데이터 호환). */
export function phoneOk(s, input) {
  const saved = storePhone(s);
  if (!saved) return true;
  return saved === phoneDigits(input);
}

/* 국세청 사업자등록번호 체크섬 */
export function brnValid(v) {
  const b = digits(v);
  if (b.length !== 10) return false;
  const w = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += +b[i] * w[i];
  sum += Math.floor((+b[8] * 5) / 10);
  return (10 - (sum % 10)) % 10 === +b[9];
}

/* ── 설정 ── */
export function settings() {
  const s = read(K.settings, null);
  if (s && s.code) return s;
  const init = { code: DEFAULT_CODE, codeChangedAt: null };
  write(K.settings, init);
  return init;
}
export function setCode(code) {
  const s = settings();
  s.code = String(code).toUpperCase();
  s.codeChangedAt = new Date().toISOString();
  write(K.settings, s);
  log('CODE', `연합회 가입 코드 변경 → ${s.code}`);
  emit('mps:settings');
}

/* ── 승인 마트 ── */
export function stores() {
  const list = read(K.stores, null);
  if (Array.isArray(list)) return list;
  const seed = [
    { name: '예시마트', brn: '1234567891', org: '대경마트연합회', phone: '', status: 'active', plan: '연합회 정회원', created: '2026-12-01T00:00:00.000Z', demo: true },
    { name: '데모마트', brn: '2468135797', org: '대경마트연합회', phone: '', status: 'active', plan: '연합회 정회원', created: '2026-12-01T00:00:00.000Z', demo: true },
  ];
  write(K.stores, seed);
  return seed;
}
export function saveStores(list) { write(K.stores, list); emit('mps:stores'); }

/* 가입 승인 요청(pending) — ① 마트이름 ② 소속 연합회 ③ 전화번호 세 가지만 보관한다.
 * 관리자가 [가입 매장] 탭에서 승인하면 active 가 되고, 그 마트는
 * 아이디=마트이름 · 비밀번호=등록 전화번호로 입장한다(이 기기 1년 자동 로그인).
 * (2번째 인자는 예전 호출(saveStore(name, '사업자번호'))도 받아 준다) */
export function requestStore(name, opts) {
  const nm = String(name || '').trim().replace(/\s+/g, ' ');
  const o = (typeof opts === 'string' || typeof opts === 'number') ? { brn: opts } : (opts || {});
  const b = digits(o.brn);
  const ph = phoneDigits(o.phone || o.contact);
  const cut = (v, n) => String(v == null ? '' : v).trim().replace(/\s+/g, ' ').slice(0, n);
  const list = stores();
  const i = list.findIndex((s) => (b && digits(s.brn) === b) || (nm && String(s.name).replace(/\s+/g, ' ') === nm));
  if (i >= 0) {
    const s = list[i];
    if (s.status !== 'active') {
      s.requested = new Date().toISOString();
      s.status = s.status === 'suspended' ? 'suspended' : 'pending';
      s.brn = s.brn || b;
      if (o.org) s.org = cut(o.org, 30);
      if (ph) { s.phone = ph; s.contact = fmtPhone(ph); }
      s.reqCount = (s.reqCount || 0) + 1;
      saveStores(list);
      log('STORE', `가입 승인 요청 갱신(승인 대기): ${s.name} · ${s.org || '소속 미기재'} · ${maskPhone(ph) || '번호 미기재'}`);
    }
    return s;
  }
  const s = {
    name: nm, brn: b, org: cut(o.org, 30),
    phone: ph, contact: fmtPhone(ph),
    status: 'pending', plan: '연합회 정회원', reqCount: 1,
    requested: new Date().toISOString(), created: new Date().toISOString(),
  };
  list.push(s);
  saveStores(list);
  log('STORE', `가입 승인 요청: ${nm} · 소속 ${s.org || '미기재'} · ${maskPhone(ph) || '번호 미기재'}`);
  return s;
}

export function findStore(name, brn) {
  const n = String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const b = digits(brn);
  return stores().find((s) => String(s.name).replace(/\s+/g, ' ').toLowerCase() === n && digits(s.brn) === b) || null;
}
export function findStoreByName(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
  return stores().find((s) => String(s.name).replace(/\s+/g, ' ').toLowerCase() === n) || null;
}

/* ── 승인 목록 기기 간 공유 (정적 사이트 보완) ──
 * 관리자 화면에서 내보낸 승인 목록 JSON을 저장소의 data/approved-stores.json 으로 올리면
 * 모든 기기가 접속할 때 이 파일을 읽어 로컬 승인 목록에 합친다. (서버·DB 없이 0원 공유)
 * 관리자 화면의 [승인 목록 내보내기]가 이 형식 그대로 파일을 만든다. */
export const STORE_DB_URL = 'data/approved-stores.json';

export function storeRecord(r) {
  const nm = String((r && r.name) || '').trim().replace(/\s+/g, ' ');
  const ph = phoneDigits((r && (r.phone || r.contact)) || '');
  return {
    name: nm.slice(0, 20),
    org: String((r && r.org) || '').trim().replace(/\s+/g, ' ').slice(0, 30),
    phone: ph,
    contact: fmtPhone(ph),
    brn: digits(r && r.brn),
    status: r && r.status === 'suspended' ? 'suspended' : r && r.status === 'pending' ? 'pending' : 'active',
    plan: (r && r.plan) || '연합회 정회원',
    demo: !!(r && r.demo),
    code: (r && r.code) || '',
    requested: (r && r.requested) || null,
    created: (r && r.created) || new Date().toISOString(),
  };
}

/* 받은 승인 목록을 로컬에 합친다 — 같은 마트 이름은 서버(관리자 결정) 쪽으로 맞춘다 */
export function mergePublishedStores(rows) {
  const list = stores();
  let added = 0;
  let updated = 0;
  (Array.isArray(rows) ? rows : []).forEach((r) => {
    const rec = storeRecord(r);
    if (rec.name.length < 2) return;
    const i = list.findIndex((s) => String(s.name).replace(/\s+/g, ' ').toLowerCase() === rec.name.toLowerCase());
    if (i < 0) {
      list.push(rec);
      added += 1;
      return;
    }
    const s = list[i];
    let ch = false;
    if (rec.status && s.status !== rec.status) { s.status = rec.status; ch = true; }
    if (rec.phone && storePhone(s) !== rec.phone) { s.phone = rec.phone; s.contact = fmtPhone(rec.phone); ch = true; }
    if (rec.org && s.org !== rec.org) { s.org = rec.org; ch = true; }
    if (rec.code && !s.code) { s.code = rec.code; ch = true; }
    if (ch) { s.synced = new Date().toISOString(); updated += 1; }
  });
  if (added || updated) saveStores(list);
  return { ok: true, added, updated };
}

export async function syncPublishedStores(timeoutMs = 2500) {
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : 0;
    const res = await fetch(`${STORE_DB_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: ctl ? ctl.signal : undefined,
    });
    if (timer) clearTimeout(timer);
    if (!res || !res.ok) return { ok: false, added: 0, updated: 0 };
    const data = await res.json();
    const rows = Array.isArray(data) ? data : (data && data.stores) || [];
    return mergePublishedStores(rows);
  } catch (e) {
    return { ok: false, added: 0, updated: 0, error: String((e && e.message) || e) };
  }
}

/* ── 로그 ── */
export function log(kind, message) {
  const logs = read(K.logs, []);
  logs.unshift({ t: new Date().toISOString(), k: kind, m: String(message).slice(0, 300) });
  if (logs.length > 200) logs.length = 200;
  write(K.logs, logs);
  emit('mps:logs');
  return logs;
}
export function getLogs() { return read(K.logs, []); }
export function clearLogs() { write(K.logs, []); emit('mps:logs'); }

/* ── 관리자 인증 상태 ── */
export const LOCK_MS = 15 * 60 * 1000;
export const MAX_FAILS = 5;
export function authState() {
  const a = read(K.auth, { fails: 0, lockUntil: 0 });
  if (a.lockUntil && Date.now() >= a.lockUntil) {
    const reset = { fails: 0, lockUntil: 0 };
    write(K.auth, reset);
    return reset;
  }
  return a;
}
export function authFail() {
  const a = authState();
  a.fails = (a.fails || 0) + 1;
  if (a.fails >= MAX_FAILS) {
    a.lockUntil = Date.now() + LOCK_MS;
    log('LOCK', `관리자 비밀번호 ${MAX_FAILS}회 연속 오입력 — 15분 잠금`);
  } else {
    log('FAIL', `관리자 비밀번호 오입력 (${a.fails}/${MAX_FAILS})`);
  }
  write(K.auth, a);
  return a;
}
export function authReset() {
  write(K.auth, { fails: 0, lockUntil: 0 });
}

/* ── 체험 ── */
export function trialState() { return read(K.trial, { used: 0, name: '' }); }
export function trialConsume(name) {
  const t = trialState();
  t.used = (t.used || 0) + 1;
  t.name = name || t.name;
  t.at = new Date().toISOString();
  write(K.trial, t);
  return t;
}

/* ── 이 기기의 마트 목록 ── */
export function marts() { return read(K.marts, []); }
export function rememberMart(m) {
  const list = marts().filter((x) => !(x.name === m.name && digits(x.brn) === digits(m.brn)));
  list.unshift({ name: m.name, brn: m.brn || '', mode: m.mode, at: Date.now() });
  write(K.marts, list.slice(0, 5));
  emit('mps:marts');
}

/* ── 사용자 추가 POP 틀 ── */
export function customTemplates() {
  const list = read(K.templates, []);
  return Array.isArray(list) ? list : [];
}
export function saveCustomTemplates(list) {
  write(K.templates, list);
  emit('mps:templates');
}

/* ── 불편 접수 ── */
export function complaints() {
  const list = read(K.complaints, []);
  return Array.isArray(list) ? list : [];
}
export function addComplaint(c) {
  const list = complaints();
  list.unshift(c);
  write(K.complaints, list.slice(0, 300));
  emit('mps:complaints');
  return c;
}
export function updateComplaint(id, patch) {
  const list = complaints();
  const i = list.findIndex((c) => c.id === id);
  if (i < 0) return null;
  list[i] = { ...list[i], ...patch };
  write(K.complaints, list);
  emit('mps:complaints');
  return list[i];
}

/* ── 세션(기기 기억) ──
 * 예전에는 sessionStorage(탭 닫으면 사라짐)라서 새로 접속할 때마다 다시 로그인해야 했다.
 * 이제는 localStorage에 1년 만료로 저장하고, 쓸 때마다 만료를 다시 늘린다(슬라이딩).
 * 별도 로그아웃(clearSession)을 누르기 전까지는 로그인 화면을 건너뛴다.
 * 단, 공용 코드만으로 들어온 guest(미등록)는 임시 세션(12시간 · sessionStorage)만 쓴다. */
export const SESSION_DAYS = 365;
export const GUEST_HOURS = 12;

export function getSession() {
  const now = Date.now();
  let s = read(K.session, null);
  if (s && s.exp && s.exp <= now) { s = null; try { localStorage.removeItem(K.session); } catch (e) {} }
  if (!s) {
    // 이전 버전(sessionStorage 시절) 세션 이어받기
    try {
      const raw = sessionStorage.getItem(K.session);
      if (raw) s = JSON.parse(raw);
    } catch (e) {}
  }
  if (!s || !s.mode || !s.name) return null;
  if (s.exp && s.exp <= now) { try { sessionStorage.removeItem(K.session); } catch (e) {} return null; }
  const out = { mode: s.mode, name: s.name, brn: s.brn || '', code: s.code || '', at: s.at || now };
  // 미등록(guest)·체험(trial)은 기기에 남기지 않는다 — 1년 자동 로그인은 승인 매장(member)만
  if (out.mode !== 'member') return out;
  // 남은 기간이 30일보다 짧으면 다시 1년으로 연장해, 오래 쓰는 기기는 만료되지 않게 한다
  if (!s.exp || s.exp - now < 30 * 864e5) setSession(out);
  return out;
}

export function setSession(s, ephemeral) {
  const temp = ephemeral || s.mode !== 'member';
  const life = temp ? GUEST_HOURS * 3600e3 : SESSION_DAYS * 864e5;
  const data = { mode: s.mode, name: s.name || '', brn: s.brn || '', code: s.code || '', at: s.at || Date.now(), exp: Date.now() + life };
  try {
    if (temp) localStorage.removeItem(K.session);
    else localStorage.setItem(K.session, JSON.stringify(data));
  } catch (e) {}
  try { sessionStorage.setItem(K.session, JSON.stringify(data)); } catch (e) {}
}

export function clearSession() {
  try { localStorage.removeItem(K.session); } catch (e) {}
  try { sessionStorage.removeItem(K.session); } catch (e) {}
}

/* ── 관리자 기기 기억 (30일) ──
 * 비밀번호로 한 번 잠금 해제한 기기는 30일 동안 5탭·?adm=1 진입 때 비밀번호 없이 열린다.
 * '잠그기'(수동 잠금)를 누르면 이 기억을 지워 다음부터 비밀번호를 받는다. */
export const ADMIN_TRUST_DAYS = 30;

function randToken() {
  try {
    const b = new Uint8Array(16);
    (self.crypto || window.crypto).getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

export function getAdminTrust() {
  const t = read(K.adminTrust, null);
  if (!t || !t.token) return null;
  if (!t.exp || t.exp <= Date.now()) { clearAdminTrust(); return null; }
  return t;
}

export function setAdminTrust() {
  const t = { token: randToken(), at: Date.now(), exp: Date.now() + ADMIN_TRUST_DAYS * 864e5 };
  write(K.adminTrust, t);
  return t;
}

export function clearAdminTrust() {
  try { localStorage.removeItem(K.adminTrust); } catch (e) {}
}

/* ── 이 기기의 제작 기록 (기부금 모음함 '참여 현황' 표시용) ──
 * 돈·결제와 무관한 참여 카운터다. 브라우저 저장소에만 남고 서버로 보내지 않는다. */
export function works() {
  const w = read(K.works, null);
  if (w && typeof w === 'object') return { pop: w.pop || 0, flyer: w.flyer || 0, since: w.since || null };
  return { pop: 0, flyer: 0, since: null };
}
export function bumpWorks(kind) {
  const w = works();
  if (kind === 'flyer') w.flyer += 1;
  else w.pop += 1;
  if (!w.since) w.since = new Date().toISOString();
  write(K.works, w);
  emit('mps:works');
  return w;
}

/* ── 선행·짤푼 기부금 모음함 공개 상태 ──
 * 기본값은 '잠금(오픈 준비 중)'이다. 관리자 모드(100458)의 스위치로 이 기기에서 열 수 있고,
 * 저장소의 data/donation.json 에 { "open": true } 를 올리면 모든 기기에서 열린다. */
export const DONATION_DB_URL = 'data/donation.json';

export function donateState() {
  const local = read(K.donate, null) || {};
  const server = read(P + 'donateServer', null) || {};
  const serverOpen = server.open === true;
  const localOpen = local.open === true;
  return {
    open: serverOpen || localOpen,
    serverOpen,
    localOpen,
    byAdmin: localOpen && !!local.at,
    at: local.at || server.updated || null,
  };
}

export function setDonateLocal(open) {
  const v = { open: !!open, at: new Date().toISOString() };
  write(K.donate, v);
  emit('mps:donate');
  return v;
}

export async function syncDonationState(timeoutMs = 2000) {
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : 0;
    const res = await fetch(`${DONATION_DB_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: ctl ? ctl.signal : undefined,
    });
    if (timer) clearTimeout(timer);
    if (!res || !res.ok) return { ok: false, open: false };
    const data = await res.json();
    write(P + 'donateServer', data && typeof data === 'object' ? data : {});
    emit('mps:donate');
    return { ok: true, open: !!(data && data.open === true) };
  } catch (e) {
    return { ok: false, open: false, error: String((e && e.message) || e) };
  }
}

/* ── 무료 비밀번호 찾기 시도 제한 (마트 이름 대입 방지) ── */
export const PWFIND_MAX = 8;
export const PWFIND_WINDOW_MS = 10 * 60 * 1000;

export function pwfindState() {
  const s = read(K.pwfind, { n: 0, at: 0 });
  if (!s.at || Date.now() - s.at > PWFIND_WINDOW_MS) return { n: 0, at: 0, left: PWFIND_MAX };
  return { n: s.n || 0, at: s.at, left: Math.max(0, PWFIND_MAX - (s.n || 0)) };
}
export function pwfindFail() {
  const s = pwfindState();
  const next = { n: (s.n || 0) + 1, at: Date.now() };
  write(K.pwfind, next);
  return { n: next.n, at: next.at, left: Math.max(0, PWFIND_MAX - next.n) };
}
export function pwfindReset() { write(K.pwfind, { n: 0, at: 0 }); }
