/* 관리자 게이트·패널 — 비밀번호는 PBKDF2 해시로만 존재 */
import {
  stores, saveStores, settings, setCode, brnValid, fmtBrn, digits,
  log, getLogs, clearLogs, authState, authFail, authReset, MAX_FAILS, LOCK_MS,
  customTemplates, saveCustomTemplates, complaints, updateComplaint,
  read, write, K, getAdminTrust, setAdminTrust, clearAdminTrust, ADMIN_TRUST_DAYS,
  phoneDigits, fmtPhone, storePhone, storeRecord, donateState, setDonateLocal,
} from './store.js';
import { LAYOUT_KINDS, drawThumb } from './pop.js';
import { allTemplates, baseTemplates } from './registry.js';

const $ = (id) => document.getElementById(id);

/* PBKDF2-SHA256, 150,000회, 32바이트 — 평문 비밀번호는 어디에도 저장하지 않는다 */
const SALT_B64 = 'fzqcIdhLbgWqE/fJ4rSNYQ==';
const HASH_B64 = 'bzJ5bHaCbWqAufz/gQc0/8morO0jULdu6pj0tyUxDWk=';
const IDLE_MS = 15 * 60 * 1000;

let opts = {};
let unlocked = false;
let lastActivity = 0;
let tickTimer = null;
let gateTimer = null;
let tapCount = 0;
let tapAt = 0;
let tapLast = 0;
let tapCountedAt = 0;
let tapTouchAt = 0;
const TAP_WINDOW_MS = 6000;
const TAP_GAP_MS = 2500;
const TAP_DUP_MS = 150;
const TAP_TOUCH_CLICK_MS = 700;
let guardToken = '';
let observer = null;
let busy = false;

function b64ToBytes(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function constEq(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function pbkdf2(text, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(text), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, key, 256);
  return new Uint8Array(bits);
}

async function verifyPassword(pw) {
  if (!crypto || !crypto.subtle) throw new Error('이 브라우저는 보안 로그인(WebCrypto)을 지원하지 않습니다.');
  return constEq(await pbkdf2(pw, b64ToBytes(SALT_B64)), b64ToBytes(HASH_B64));
}

/* ── 3×3 패턴 자물쇠 ──
 * 패턴은 점 번호를 이은 문자열("0-1-2-5")로 만들어 PBKDF2-SHA256(16바이트 솔트, 15만 회)로만 저장한다.
 * 원본 패턴은 어디에도 남지 않고, 비교는 해시로만 한다. */
const PATTERN_MIN = 4;

function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}
function b64url(bytes) {
  return b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(str) {
  let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return b64ToBytes(s);
}
function randBytes(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

function getPattern() {
  const p = read(K.patternLock, null);
  return p && p.hash && p.salt ? p : null;
}
async function savePattern(seq) {
  const salt = randBytes(16);
  const hash = await pbkdf2(seq.join('-'), salt);
  write(K.patternLock, { salt: b64(salt), hash: b64(hash), dots: seq.length, at: new Date().toISOString() });
}
function clearPattern() {
  try { localStorage.removeItem(K.patternLock); } catch (e) {}
}
async function verifyPattern(seq) {
  const p = getPattern();
  if (!p) return false;
  return constEq(await pbkdf2(seq.join('-'), b64ToBytes(p.salt)), b64ToBytes(p.hash));
}

/* ── 지문·생체인증 (WebAuthn 플랫폼 인증기) ──
 * 서버 없는 HTTPS 사이트라 등록·인증은 모두 이 기기 안에서 끝난다(공개키는 기기 보안칩이 보관).
 * credential ID만 localStorage에 남기고, 인증은 항상 '사용자 확인 필수(userVerification: required)'로 요청한다. */
const RP_NAME = '마트팝 프로 POP 스튜디오';

function getBio() {
  const c = read(K.bioCred, null);
  return c && c.id ? c : null;
}
function clearBio() {
  try { localStorage.removeItem(K.bioCred); } catch (e) {}
}
async function bioAvailable() {
  try {
    if (!window.PublicKeyCredential) return false;
    if (!/^https:$/.test(location.protocol) && location.hostname !== 'localhost') return false;
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') return false;
    return !!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch (e) { return false; }
}
async function bioRegister() {
  if (!window.PublicKeyCredential || !navigator.credentials) throw new Error('이 브라우저는 지문 인증(WebAuthn)을 지원하지 않습니다.');
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: randBytes(32),
      rp: { name: RP_NAME, id: location.hostname },
      user: { id: randBytes(16), name: 'mart-union-admin', displayName: '마트팝 프로 관리자' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
        requireResidentKey: false,
      },
      timeout: 60000,
      attestation: 'none',
    },
  });
  if (!cred || !cred.rawId) throw new Error('지문 등록이 완료되지 않았습니다.');
  write(K.bioCred, { id: b64url(new Uint8Array(cred.rawId)), at: new Date().toISOString() });
  return true;
}
async function bioAssert() {
  const c = getBio();
  if (!c) throw new Error('이 기기에 등록된 지문이 없습니다.');
  const res = await navigator.credentials.get({
    publicKey: {
      challenge: randBytes(32),
      rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id: fromB64url(c.id) }],
      userVerification: 'required',
      timeout: 60000,
    },
  });
  return !!res;
}

/* 3×3 패턴 패드 (잠금 화면·설정 공용) */
function initPad(pad, canvas, onDone) {
  if (!pad || !canvas) return null;
  const dots = Array.from(pad.querySelectorAll('.pat-dot'));
  const ctx = canvas.getContext('2d');
  let rects = [];
  let seq = [];
  let drawing = false;
  let clearTimer = 0;

  function sizeCanvas() {
    const r = pad.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function cacheRects() {
    rects = dots.map((d) => {
      const r = d.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(14, r.width / 2) };
    });
  }
  function paint() {
    const r = pad.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    if (!seq.length) return;
    ctx.strokeStyle = 'rgba(225,29,46,.72)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    seq.forEach((i, k) => {
      const p = rects[i];
      if (!p) return;
      const x = p.x - r.left, y = p.y - r.top;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  function mark() {
    dots.forEach((d, i) => d.classList.toggle('on', seq.includes(i)));
  }
  function hit(x, y) {
    for (let i = 0; i < rects.length; i++) {
      const p = rects[i];
      const dx = x - p.x, dy = y - p.y;
      const reach = p.r * 2.2;
      if (dx * dx + dy * dy <= reach * reach) return i;
    }
    return -1;
  }
  function begin(e) {
    if (drawing) return;
    drawing = true;
    clearInterval(clearTimer);
    seq = [];
    sizeCanvas();
    cacheRects();
    mark();
    paint();
    try { pad.setPointerCapture(e.pointerId); } catch (_) {}
    add(e);
  }
  function add(e) {
    if (!drawing) return;
    const i = hit(e.clientX, e.clientY);
    if (i >= 0 && !seq.includes(i)) { seq.push(i); mark(); paint(); }
  }
  function finish(e) {
    if (!drawing) return;
    drawing = false;
    try { if (e && e.pointerId != null) pad.releasePointerCapture(e.pointerId); } catch (_) {}
    const out = seq.slice();
    clearTimer = setTimeout(() => { seq = []; mark(); paint(); }, 320);
    if (out.length) onDone(out);
  }

  pad.addEventListener('pointerdown', begin);
  pad.addEventListener('pointermove', add);
  pad.addEventListener('pointerup', finish);
  pad.addEventListener('pointercancel', finish);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('resize', () => { if (pad.offsetParent) { sizeCanvas(); cacheRects(); } });
  return {
    reset() { seq = []; drawing = false; mark(); paint(); },
    refresh() { if (pad.offsetParent) { sizeCanvas(); cacheRects(); } },
  };
}

/* ── 게이트 ── */
function gateMsg(text, kind = 'err') {
  const el = $('gateMsg');
  el.className = 'msg' + (text ? ' on ' + kind : '');
  el.innerHTML = text || '';
}

function fmtLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function adminTrusted() {
  const t = getAdminTrust();
  return !!(t && t.token);
}

function refreshGateLock() {
  const a = authState();
  const locked = a.lockUntil && a.lockUntil > Date.now();
  $('gateInput').disabled = !!locked;
  $('gateGo').disabled = !!locked;
  const patWrap = $('gatePatWrap');
  if (patWrap) patWrap.classList.toggle('locked', !!locked);
  if (locked) {
    gateMsg(`비밀번호를 5회 잘못 입력했습니다.<br>잠금 해제까지 <span class="lock-timer">${fmtLeft(a.lockUntil - Date.now())}</span>`, 'err');
  }
  return locked;
}

function openGate() {
  /* 이 기기에서 한 번 인증했으면(30일 기억) 비밀번호 창 없이 바로 관리자 화면 */
  if (adminTrusted()) {
    closeGate();
    log('UNLOCK', '기기 기억(30일)으로 관리자 잠금 해제 — 비밀번호 없이 진입');
    unlock(false);
    return;
  }
  $('adminGate').classList.add('on');
  $('gateInput').value = '';
  gateMsg('');
  refreshLockMethods();
  const locked = refreshGateLock();
  if (!locked) setTimeout(() => $('gateInput').focus(), 60);
  clearInterval(gateTimer);
  gateTimer = null;
  if (!locked) return;
  gateTimer = setInterval(() => {
    const a = authState();
    if (!a.lockUntil || a.lockUntil <= Date.now()) {
      clearInterval(gateTimer); gateTimer = null;
      $('gateInput').disabled = false; $('gateGo').disabled = false;
      gateMsg('잠금이 해제되었습니다. 비밀번호를 다시 입력하세요.', 'info');
      $('gateInput').focus();
    } else {
      refreshGateLock();
    }
  }, 1000);
}

function closeGate() {
  $('adminGate').classList.remove('on');
  $('gateInput').value = '';
  gateMsg('');
  clearInterval(gateTimer); gateTimer = null;
}

/* 지인 모드 — 지인 코드는 서버(/api/auth/passcode)가 검증한다. 관리자 화면은 절대 열지 않고
   팝 스튜디오만 지인 모드(무제한)로 연다. */
async function tryFriendCode(pw) {
  try {
    const E = window.CPT_ADMIN_ENTRY;
    if (!E || !E.passcode) return false;
    const r = await E.passcode(pw, 'mart-pop-studio');
    const j = (r && r.body) || {};
    if (!(r && r.status === 200 && j.ok && j.mode === 'friend')) return false;
    if (E.enterFriend) { try { E.enterFriend(j, { reload: false }); } catch (e) {} }
    try { localStorage.setItem('mps.friend.v1', '1'); } catch (e) {}
    if (window.__mpstudio && window.__mpstudio.enterFriend) {
      authReset();
      closeGate();
      /* 주소에 ?adm=1 이 남아 있으면 새로고침 때 관리자 잠금창이 다시 뜬다 — 지우고 지인 모드로 */
      try {
        const u = new URL(location.href);
        if (u.searchParams.get('adm') === '1') {
          u.searchParams.delete('adm');
          history.replaceState(null, '', u.pathname + (u.search || '') + (u.hash || ''));
        }
      } catch (e) {}
      await window.__mpstudio.enterFriend('');
      return true;
    }
    return false;
  } catch (e) { return false; }
}

async function tryUnlock() {
  if (busy) return;
  const a = authState();
  if (a.lockUntil && a.lockUntil > Date.now()) { refreshGateLock(); return; }
  const pw = $('gateInput').value.trim();
  if (!pw) { gateMsg('비밀번호를 입력해 주세요.', 'err'); return; }
  busy = true;
  $('gateGo').disabled = true;
  try {
    const ok = await verifyPassword(pw);
    if (ok) {
      authReset();
      closeGate();
      await serverAdminLogin(pw);   /* 2026-12-24 — 서버 관리자 토큰(2시간)으로 가입자·결제 조회 */
      unlock();
    } else if (await tryFriendCode(pw)) {
      return;                      /* 지인 모드로 열림 — 관리자 패널은 열지 않는다 */
    } else {
      const st = authFail();
      $('gateInput').value = '';
      if (st.lockUntil && st.lockUntil > Date.now()) {
        refreshGateLock();
        openGate(); // 잠금 타이머 시작
      } else {
        $('gateInput').focus();
        gateMsg(`비밀번호가 맞지 않습니다. <b>${MAX_FAILS - st.fails}회</b> 남았습니다.`, 'err');
      }
    }
  } catch (e) {
    gateMsg(e && e.message ? e.message : '확인 중 오류가 발생했습니다.', 'err');
  } finally {
    busy = false;
    const st = authState();
    $('gateGo').disabled = !!(st.lockUntil && st.lockUntil > Date.now());
  }
}

/* ── 2027-01-01 · 로그인·간편가입 모달의 비밀번호 칸에 관리자 PIN 을 넣었을 때 1회 입장 ──
 *   ① 서버 통합 입장 코드(/api/auth/passcode)로 관리자 확인 — 통과하면 관리자 토큰을 받아 저장
 *   ② 입장 코드가 잠겼거나(429)·서버오류·네트워크 끊김일 때만 서버 관리자 로그인(/api/admin/login)
 *   ③ 서버를 전혀 닿을 수 없을 때만 이 기기의 PBKDF2 해시로 최후 확인
 *   · PIN 원문은 코드·로그에 남기지 않는다.
 *   · 서버 실패 횟수는 authState(관리자 잠금창 5회/15분)와 섞지 않는다 —
 *     일반 로그인 오입력으로 관리자 잠금창이 잠기지 않게 하려는 것(서버가 따로 5회/15분으로 막는다). */
async function tryPinUnlock(raw) {
  const code = String(raw == null ? '' : raw).trim();
  if (!code || busy) return false;
  const a = authState();
  if (a.lockUntil && a.lockUntil > Date.now()) return false;
  busy = true;
  try {
    let serverOk = false, tok = '', ttl = 7200, passStatus = 0;
    try {
      const E = window.CPT_ADMIN_ENTRY;
      if (E && typeof E.passcode === 'function') {
        const r = await E.passcode(code, 'mart-pop-studio');
        const j = (r && r.body) || {};
        passStatus = (r && r.status) || 0;
        if (passStatus === 200 && j.ok && j.mode === 'admin' && j.token) {
          serverOk = true; tok = String(j.token); ttl = Number(j.expires_in) || 7200;
        }
      }
    } catch (e) { passStatus = 0; }
    if (serverOk) {
      try { sessionStorage.setItem(TOK_KEY, JSON.stringify({ token: tok, exp: Date.now() + ttl * 1000 })); } catch (e) {}
    } else if (passStatus === 0 || passStatus === 429 || passStatus >= 500) {
      /* 통합 입장 코드가 막혔을 때만 다른 경로(서버 관리자 로그인)로 한 번 더 확인 */
      try { if (await serverAdminLogin(code)) serverOk = true; } catch (e) {}
    }
    let localOk = false;
    if (!serverOk) { try { localOk = await verifyPassword(code); } catch (e) { localOk = false; } }
    if (!serverOk && !localOk) return false;
    authReset();
    closeGate();
    if (!serverOk) { try { sessionStorage.removeItem(TOK_KEY); } catch (e) {} }
    unlock();
    return true;
  } finally {
    busy = false;
  }
}

/* ── 세션 ── */
function unlock(remember) {
  if (remember !== false) setAdminTrust(); // 이 기기를 30일 기억
  unlocked = true;
  lastActivity = Date.now();
  guardToken = Math.random().toString(36).slice(2) + Date.now().toString(36);
  $('adminRoot').dataset.guard = guardToken;
  $('adminPanel').classList.add('on');
  $('adminPanel').setAttribute('aria-hidden', 'false');
  renderAll();
  refreshLockSettings();
  startTick();
  startGuard();
  log('UNLOCK', '관리자 잠금 해제 · 세션 시작 (자동 잠금 15분 · 기기 기억 30일)');
}

function lock(reason, silent, forget) {
  if (!unlocked) return;
  unlocked = false;
  try { sessionStorage.removeItem(TOK_KEY); } catch (e) {}   /* 서버 관리자 토큰도 같이 폐기 */
  if (forget) clearAdminTrust(); // 수동 잠금 = 이 기기 기억도 삭제
  stopTick();
  stopGuard();
  $('adminPanel').classList.remove('on');
  $('adminPanel').setAttribute('aria-hidden', 'true');
  document.body.classList.remove('admin-mode'); // 관리자 전용 도구(전단지·POS)도 함께 숨긴다
  if (typeof opts.onLock === 'function') opts.onLock();
  if (reason) log('SYS', `관리자 잠금 — ${reason}${forget ? ' (기기 기억 삭제)' : ''}`);
  if (!silent) toast(forget ? '관리자 화면을 잠갔습니다. 이 기기의 자동 기억도 지워졌습니다.' : '관리자 화면을 잠갔습니다.');
}

function startTick() {
  stopTick();
  tickTimer = setInterval(() => {
    if (!unlocked) return;
    const left = IDLE_MS - (Date.now() - lastActivity);
    $('adminTimer').textContent = fmtLeft(Math.max(0, left));
    if (left <= 0) lock('무동작 15분 자동 잠금');
  }, 1000);
  $('adminTimer').textContent = fmtLeft(IDLE_MS);
}
function stopTick() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }

function activity() {
  if (!unlocked) return;
  lastActivity = Date.now();
}

/* ── 변조 감시 ── */
function markTree(root) {
  root.querySelectorAll('*').forEach((el) => { el.dataset.mps = '1'; });
}
/* 노드 자신 + 자손 모두 변조 감시 표식 */
function markNode(n) {
  if (!n) return n;
  n.dataset.mps = '1';
  markTree(n);
  return n;
}

function startGuard() {
  stopGuard();
  const root = $('adminRoot');
  markTree(root);
  observer = new MutationObserver((muts) => {
    if (!unlocked) return;
    for (const m of muts) {
      /* 본문(body) 바로 아래 변화 — 다운로드 링크·토스트 같은 정상 요소가 붙고 빠진다.
       * 여기서는 관리자 패널이 통째로 빠지는 경우만 변조로 본다. */
      if (m.target === document.body) {
        for (const n of m.removedNodes) {
          if (n.nodeType === 1 && (n.id === 'adminPanel' || n.id === 'adminRoot')) return tamper('관리자 패널 제거');
        }
        continue;
      }
      if (m.type === 'childList') {
        for (const n of m.addedNodes) {
          if (n.nodeType === 1 && n.dataset.mps !== '1') return tamper('허가되지 않은 DOM 삽입');
        }
      } else if (m.type === 'attributes' && m.attributeName === 'data-mps') {
        // 우리가 붙인 보호 표식(data-mps="1")은 정상. 제거·변경만 변조로 본다.
        if (m.target && m.target.dataset && m.target.dataset.mps === '1') continue;
        return tamper('보호 표식 제거 시도');
      }
    }
  });
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-mps'] });
  // 패널 자체가 제거되거나 보호 토큰이 바뀌면 즉시 잠금
  observer.observe(document.body, { childList: true });
}

function stopGuard() {
  if (observer) { observer.disconnect(); observer = null; }
}

function tamper(why) {
  log('TAMPER', `관리자 화면 변조 감지 — ${why}`);
  lock('화면 변조 감지', true);
  toast('보안: 관리자 화면 변조가 감지되어 잠갔습니다.');
}

function integrityCheck() {
  if (!unlocked) return;
  const root = $('adminRoot');
  if (!document.body.contains($('adminPanel')) || !root || root.dataset.guard !== guardToken) {
    tamper('패널 무결성 검사 실패');
  }
}

/* ── 패널 렌더 ── */
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function renderAll() {
  renderStores();
  renderCode();
  renderLogs();
  renderTemplates();
  renderComplaints();
  renderDonateAdmin();
  renderSubs();
  renderVipRequests();
  if (adminServerToken()) { loadSubs(); loadVipRequests(); }
  markTree($('adminRoot'));
}

/* ──────────────────────────────────────────────────────────────────────────
 * 2026-12-24 · 관리자 '👥 가입자·결제' — 서버(martpop_accounts) 가입자 목록
 *   · 관리자 서명 토큰(X-Admin-Token, 2시간) 으로만 조회 · 무인증 403
 *   · 비밀번호·해시·솔트는 서버가 돌려주지 않는다. 실제 결제·청구 0건(2027-01-02 PG 오픈 예정).
 * ────────────────────────────────────────────────────────────────────────── */
const MP_API_BASE = 'https://donjul-api.onrender.com';
const TOK_KEY = 'cpt.adm.tok.v1';
let SUB_DATA = null;
let subsLoading = false;

async function serverAdminLogin(pw) {
  try {
    const r = await fetch(MP_API_BASE + '/api/admin/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ pin: String(pw || ''), app: 'martpop' }),
    });
    const j = await r.json().catch(() => ({}));
    if (j && j.ok && j.token) {
      const expMs = Number(j.exp) ? Number(j.exp) * 1000 : Date.now() + 7200000;
      try { sessionStorage.setItem(TOK_KEY, JSON.stringify({ token: j.token, exp: expMs })); } catch (e) {}
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function adminServerToken() {
  try {
    const raw = sessionStorage.getItem(TOK_KEY);
    if (!raw) return '';
    const o = JSON.parse(raw);
    if (o && o.token && (!o.exp || Number(o.exp) > Date.now() + 3000)) return String(o.token);
  } catch (e) {}
  return '';
}
function subsAuthHeaders() {
  const h = { 'Accept': 'application/json', 'Cache-Control': 'no-store' };
  const tok = adminServerToken();
  if (tok) h['X-Admin-Token'] = tok;
  return h;
}
function subsWon(n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR') + '원'; }
function subsDay(s) { return String(s || '').slice(0, 10) || '–'; }
function subsSetMsg(kind, text) {
  const m = $('subsMsg');
  if (!m) return;
  m.className = 'msg' + (text ? ' on ' + kind : '');
  m.textContent = text || '';
}
function renderSubsCards(sm) {
  const box = $('subsCards');
  if (!box) return;
  box.textContent = '';
  const pp = sm.planPrices || {};
  const mon = pp.monthly || 9900;
  const items = [
    ['전체 가입자', (sm.total || 0) + '명', '누적'],
    ['무료체험중', (sm.trial || 0) + '명', '만료임박 ' + (sm.expiring || 0) + '명 · 90일 무료'],
    ['결제예정(1/2 오픈)', (sm.scheduled || 0) + '명', '체험 종료·전환 대기'],
    ['유료결제', (sm.paid || 0) + '명', '수동 표시'],
    ['예상 MRR', subsWon(sm.mrrKrw || 0), '유료 기준 · 월 ' + Number(mon).toLocaleString('ko-KR') + '원'],
  ];
  items.forEach(([k, v, sub]) => {
    const c = el('div', 'subs-card');
    c.appendChild(el('em', '', k));
    c.appendChild(el('b', '', v));
    c.appendChild(el('small', '', sub));
    markNode(c);                 /* 변조 감시 표식 — 동적 노드도 data-mps="1" 필수 */
    box.appendChild(c);
  });
}
function showSubsReset(username, url, exp) {
  const box = $('subsResetBox');
  const inp = $('subsResetUrl');
  const who = $('subsResetWho');
  if (!box || !inp) return;
  inp.value = url;
  box.hidden = false;
  if (who) who.textContent = (username || '') + ' · 1회용 · 30분 만료 (' + String(exp || '').slice(0, 19).replace('T', ' ') + ') · 본인에게만 전달하세요';
  try { inp.focus(); inp.select(); } catch (e) {}
}
function subsEditCell(a) {
  const td = el('td');
  const wrap = el('div', 'subs-edit');
  const sel = document.createElement('select');
  sel.className = 'subs-sel';
  [['trial', '무료체험중'], ['scheduled', '결제예정(1/2)'], ['paid', '유료'], ['expired', '만료'], ['free', '평생무료']].forEach(([v, l]) => {
    const o = document.createElement('option'); o.value = v; o.textContent = l;
    if ((a.billing_state || 'trial') === v) o.selected = true;
    sel.appendChild(o);
  });
  const planSel = document.createElement('select');
  planSel.className = 'subs-sel';
  [['monthly', '월간 9,900'], ['annual', '연간 108,900'], ['store', '매장추가 9,900']].forEach(([v, l]) => {
    const o = document.createElement('option'); o.value = v; o.textContent = l;
    if ((a.billing_plan || 'monthly') === v) o.selected = true;
    planSel.appendChild(o);
  });
  const until = document.createElement('input');
  until.type = 'date'; until.className = 'subs-date'; until.value = a.paid_until || ''; until.title = '유료 이용 만료일(선택)';
  const btn = el('button', 'btn btn-sm', '저장'); btn.type = 'button';
  btn.addEventListener('click', async () => {
    if (!guardAlive()) return;
    btn.disabled = true;
    try {
      const r = await fetch(MP_API_BASE + '/api/martpop/admin/accounts/' + encodeURIComponent(a.id) + '/billing', {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, subsAuthHeaders()), cache: 'no-store',
        body: JSON.stringify({ status: sel.value, plan: planSel.value, paid_until: until.value || '', memo: '' }),
      });
      const j = await r.json().catch(() => ({}));
      if (j && j.ok) { toast(a.username + ' · ' + ((j.account && j.account.billing_label) || sel.value) + ' 로 저장'); loadSubs(); }
      else toast('저장 실패: ' + ((j && j.error) || ('HTTP ' + r.status)));
    } catch (e) { toast('서버에 연결하지 못했습니다.'); }
    btn.disabled = false;
  });
  wrap.appendChild(sel); wrap.appendChild(planSel); wrap.appendChild(until); wrap.appendChild(btn);
  /* 2026-12-27 — 고객 문의 시 1회용(30분) 비밀번호 재설정 링크 수동 발급 */
  const rlBtn = el('button', 'btn btn-sm', '재설정 링크 발급'); rlBtn.type = 'button';
  rlBtn.title = '1회용 30분 비밀번호 재설정 링크를 발급합니다(서버 기록에만 남음)';
  rlBtn.addEventListener('click', async () => {
    if (!guardAlive()) return;
    rlBtn.disabled = true;
    try {
      const r = await fetch(MP_API_BASE + '/api/martpop/admin/accounts/' + encodeURIComponent(a.id) + '/reset-link', {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, subsAuthHeaders()), cache: 'no-store', body: '{}',
      });
      const j = await r.json().catch(() => ({}));
      if (j && j.ok && j.url) { showSubsReset(a.username, j.url, j.expires_at); toast(a.username + ' · 재설정 링크 발급(30분 1회용)'); log('SUBS', a.username + ' 비밀번호 재설정 링크 발급'); }
      else toast('발급 실패: ' + ((j && j.error) || ('HTTP ' + r.status)));
    } catch (e) { toast('서버에 연결하지 못했습니다.'); }
    rlBtn.disabled = false;
  });
  wrap.appendChild(rlBtn);
  td.appendChild(wrap);
  markNode(td);                  /* 변조 감시 표식 */
  return td;
}
function guardAlive() { if (!unlocked) return false; activity(); return true; }
function renderSubs() {
  const tbody = $('subsRows');
  if (!tbody) return;
  const tok = adminServerToken();
  const pinBox = $('subsPinBox');
  if (!tok) {
    if (pinBox) pinBox.hidden = false;
    if ($('subsCards')) $('subsCards').textContent = '';
    if ($('subsCount')) $('subsCount').textContent = '';
    tbody.textContent = '';
    const tr = el('tr'); const td = el('td', 'empty', '관리자 PIN을 한 번 확인하면 서버 가입자 목록이 표시됩니다.');
    td.colSpan = 7; tr.appendChild(td); markNode(tr); tbody.appendChild(tr);
    return;
  }
  if (pinBox) pinBox.hidden = true;
  if (!SUB_DATA) return;
  renderSubsCards(SUB_DATA.summary || {});
  tbody.textContent = '';
  const list = SUB_DATA.accounts || [];
  if ($('subsCount')) $('subsCount').textContent = `· 조회 ${list.length}명 · ${SUB_DATA.asOf || ''} 기준 · 저장소 ${((SUB_DATA.store || {}).backend) || '–'}`;
  if (!list.length) {
    const tr = el('tr'); const td = el('td', 'empty', '아직 가입한 계정이 없습니다. (아이디·비번으로 자가 가입하면 여기에 바로 표시됩니다)');
    td.colSpan = 7; tr.appendChild(td); markNode(tr); tbody.appendChild(tr);
    return;
  }
  list.forEach((a) => {
    const tr = el('tr');
    tr.appendChild(el('td', 'mono', a.username || ''));
    tr.appendChild(el('td', 'mono', subsDay(a.created)));
    const utm = (a.utm && a.utm.utm_source && a.utm.utm_source !== a.signup_path) ? ' · ' + a.utm.utm_source : '';
    tr.appendChild(el('td', '', String(a.signup_path || 'direct') + utm));
    /* 이메일·복구 — 이메일은 마스킹만, 복구 코드 보유 여부 */
    const emTd = el('td', 'mono');
    emTd.textContent = a.has_email ? (a.email_masked || '등록') : '이메일 없음';
    emTd.appendChild(el('small', 'subs-plan', a.has_recovery_code ? ' · 복구코드 ✓' : ' · 복구코드 –'));
    tr.appendChild(emTd);
    const trTd = el('td', 'mono');
    if (a.billing_state === 'trial') trTd.textContent = 'D-' + a.trial_days_left + ' (' + subsDay(a.trial_ends) + '까지)';
    else if (a.trial_over) trTd.textContent = '종료 (' + subsDay(a.trial_ends) + ')';
    else trTd.textContent = subsDay(a.trial_ends);
    tr.appendChild(trTd);
    const stTd = el('td');
    const badge = el('span', 'subs-badge ' + (a.billing_state || 'trial'), a.billing_label || a.billing_state || '');
    stTd.appendChild(badge);
    if (a.billing_state === 'paid') stTd.appendChild(el('small', 'subs-plan', ' ' + (a.billing_plan === 'annual' ? '연간' : a.billing_plan === 'store' ? '매장 추가' : '월간') + (a.paid_until ? ' ~ ' + a.paid_until : '')));
    tr.appendChild(stTd);
    tr.appendChild(subsEditCell(a));
    markNode(tr);                  /* 변조 감시 표식 */
    tbody.appendChild(tr);
  });
}
async function loadSubs() {
  if (!adminServerToken()) { renderSubs(); return; }
  if (subsLoading) return;
  subsLoading = true;
  const q = (($('subsQuery') && $('subsQuery').value) || '').trim();
  subsSetMsg('info', '가입자 목록을 불러오는 중…');
  try {
    const r = await fetch(MP_API_BASE + '/api/martpop/admin/accounts' + (q ? '?q=' + encodeURIComponent(q) : ''), { headers: subsAuthHeaders(), cache: 'no-store' });
    if (r.status === 403 || r.status === 401) {
      try { sessionStorage.removeItem(TOK_KEY); } catch (e) {}
      SUB_DATA = null;
      subsSetMsg('err', '관리자 서버 인증이 필요합니다. PIN을 다시 확인해 주세요.');
      renderSubs();
      return;
    }
    const j = await r.json().catch(() => ({}));
    if (!j || j.ok !== true) throw new Error((j && j.error) || ('HTTP ' + r.status));
    SUB_DATA = j;
    subsSetMsg('ok', '가입자 ' + (((j.summary || {}).total) || 0) + '명 · ' + (j.asOf || '') + ' 기준' + (q ? ' (검색: ' + q + ')' : ''));
    renderSubs();
  } catch (e) {
    subsSetMsg('err', '가입자 목록을 불러오지 못했습니다: ' + (e && e.message ? e.message : e));
  } finally { subsLoading = false; }
}
async function subsPinGo() {
  const inp = $('subsPin'); const msg = $('subsPinMsg');
  const v = String((inp && inp.value) || '').trim();
  if (!v) { if (msg) msg.textContent = 'PIN을 입력해 주세요.'; return; }
  if (msg) msg.textContent = '확인 중…';
  const ok = await serverAdminLogin(v);
  if (inp) inp.value = '';
  if (ok) { if (msg) msg.textContent = ''; log('UNLOCK', '가입자·결제 서버 토큰(2시간) 발급'); loadSubs(); loadVipRequests(); }
  else { if (msg) msg.textContent = 'PIN이 맞지 않습니다.'; }
}


/* ──────────────────────────────────────────────────────────────────────────
 * v3.3 · 🏪 지인 승인 요청 (승인제 ?vip=1) — 서버 martpop_vip_requests
 *   GET  /api/martpop/admin/vip-requests?status=pending|approved|rejected|suspended|all
 *   POST /api/martpop/admin/vip-requests/<id>/decision  { action: approve|reject|suspend }
 *   · 기존 subsAuthHeaders()(X-Admin-Token · 2시간) 재사용 · 무인증 403
 *   · 연락처는 서버가 가림 표시만 돌려준다 · 모든 노드는 markNode() 로 변조 감시 표식
 * ────────────────────────────────────────────────────────────────────────── */
let VIP_STATUS = 'pending';
let VIP_DATA = null;
let vipLoading = false;

function vipSetMsg(kind, text) {
  const m = $('vipReqMsg');
  if (!m) return;
  m.className = 'msg' + (text ? ' on ' + kind : '');
  m.textContent = text || '';
}
function vipStatusLabel(st) {
  return { pending: '승인 대기', approved: '승인됨', rejected: '반려됨', suspended: '정지됨' }[st] || st || '';
}
function renderVipRequests() {
  const tbody = $('vipReqRows');
  if (!tbody) return;
  const tok = adminServerToken();
  if (!tok) {
    tbody.textContent = '';
    const tr = el('tr');
    const td = el('td', 'empty', '관리자 PIN을 한 번 확인하면 지인 승인 요청이 표시됩니다.');
    td.colSpan = 5; tr.appendChild(td); markNode(tr); tbody.appendChild(tr);
    if ($('vipReqCount')) $('vipReqCount').textContent = '';
    return;
  }
  if (!VIP_DATA) return;
  tbody.textContent = '';
  const list = VIP_DATA.items || [];
  if ($('vipReqCount')) $('vipReqCount').textContent = `· ${list.length}건 · ${VIP_DATA.asOf || ''} 기준 · 저장소 ${VIP_DATA.backend || '–'}`;
  if (!list.length) {
    const tr = el('tr');
    const td = el('td', 'empty', VIP_STATUS === 'pending' ? '대기 중인 지인 승인 요청이 없습니다.' : '해당 상태의 지인 승인 요청이 없습니다.');
    td.colSpan = 5; tr.appendChild(td); markNode(tr); tbody.appendChild(tr);
    return;
  }
  list.forEach((r) => {
    const tr = el('tr');
    tr.appendChild(el('td', '', r.mart_name || ''));
    tr.appendChild(el('td', 'mono', r.phone_masked || '—'));
    tr.appendChild(el('td', 'mono', String(r.requested_at || '').slice(0, 16).replace('T', ' ') || '—'));
    const stTd = el('td');
    stTd.appendChild(el('span', 'subs-badge vip-' + (r.status || 'pending'), vipStatusLabel(r.status)));
    tr.appendChild(stTd);
    const act = el('td');
    const wrap = el('div', 'act');
    const mk = (label, action, cls) => {
      const b = el('button', cls || '', label);
      b.type = 'button';
      b.dataset.vipAction = action;
      b.dataset.vipId = r.id || '';
      b.disabled = (action === 'approve' && r.status === 'approved') || (action === 'reject' && r.status === 'rejected') || (action === 'suspend' && r.status === 'suspended');
      b.addEventListener('click', () => vipDecide(r, action, b));
      wrap.appendChild(b);
    };
    mk('승인', 'approve', '');
    mk('반려', 'reject', 'warn');
    mk('정지', 'suspend', 'warn');
    act.appendChild(wrap); tr.appendChild(act);
    markNode(tr);
    tbody.appendChild(tr);
  });
}
async function vipDecide(row, action, btn) {
  if (!guardAlive()) return;
  if (btn) btn.disabled = true;
  const nextSt = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'suspended';
  try {
    const r = await fetch(MP_API_BASE + '/api/martpop/admin/vip-requests/' + encodeURIComponent(row.id) + '/decision', {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, subsAuthHeaders()),
      cache: 'no-store',
      body: JSON.stringify({ action }),
    });
    const j = await r.json().catch(() => ({}));
    if (j && j.ok) {
      toast((row.mart_name || '') + ' · ' + vipStatusLabel(nextSt) + ' 처리');
      log('VIP', (row.mart_name || row.id) + ' 지인 승인 요청 → ' + action);
      loadVipRequests();
    } else {
      vipSetMsg('err', '처리 실패: ' + ((j && j.error) || ('HTTP ' + r.status)));
      if (btn) btn.disabled = false;
    }
  } catch (e) {
    vipSetMsg('err', '서버에 연결하지 못했습니다.');
    if (btn) btn.disabled = false;
  }
}
async function loadVipRequests(status) {
  if (status) VIP_STATUS = status;
  if (!adminServerToken()) { VIP_DATA = null; renderVipRequests(); return; }
  if (vipLoading) return;
  vipLoading = true;
  vipSetMsg('info', '지인 승인 요청을 불러오는 중…');
  try {
    const r = await fetch(MP_API_BASE + '/api/martpop/admin/vip-requests?status=' + encodeURIComponent(VIP_STATUS), { headers: subsAuthHeaders(), cache: 'no-store' });
    if (r.status === 403 || r.status === 401) {
      try { sessionStorage.removeItem(TOK_KEY); } catch (e) { /* 무시 */ }
      VIP_DATA = null;
      vipSetMsg('err', '관리자 서버 인증이 필요합니다. PIN을 다시 확인해 주세요.');
      renderVipRequests();
      return;
    }
    const j = await r.json().catch(() => ({}));
    if (!j || j.ok !== true) throw new Error((j && j.error) || ('HTTP ' + r.status));
    VIP_DATA = j;
    vipSetMsg('ok', '지인 승인 요청 ' + (j.count != null ? j.count : (j.items || []).length) + '건 · ' + (j.asOf || '') + ' 기준');
    renderVipRequests();
  } catch (e) {
    vipSetMsg('err', '지인 승인 요청을 불러오지 못했습니다: ' + (e && e.message ? e.message : e));
  } finally { vipLoading = false; }
}

function renderStores() {
  const list = stores();
  const raw = list.slice();
  const order = { pending: 0, active: 1, suspended: 2 };
  list.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3));
  const body = $('storeRows');
  body.innerHTML = '';
  $('storeCount').textContent = `승인 마트 ${raw.filter((s) => s.status === 'active').length}곳 · 승인 대기 ${raw.filter((s) => s.status === 'pending').length}건 · 정지 ${raw.filter((s) => s.status !== 'active' && s.status !== 'pending').length}곳 · 전체 ${raw.length}건`;
  if (!list.length) {
    const tr = el('tr');
    const td = el('td', 'empty', '아직 가입 신청한 마트가 없습니다.');
    td.colSpan = 6;
    tr.appendChild(td); body.appendChild(tr);
    return;
  }
  list.forEach((s) => {
    const idx = raw.indexOf(s);
    const tr = el('tr');

    /* 마트이름 */
    const nameTd = el('td');
    const nm = el('b', '', s.name + (s.demo ? ' (예시)' : ''));
    nm.style.fontSize = '12.5px';
    nameTd.appendChild(nm);
    tr.appendChild(nameTd);

    /* 소속(선택) */
    tr.appendChild(el('td', 'clip', s.org || '—'));

    /* 전화번호 = 비밀번호 */
    const ph = storePhone(s);
    const phoneTd = el('td', 'mono store-phone', ph ? fmtPhone(ph) : '미등록');
    if (!ph) phoneTd.title = '전화번호가 없으면 마트 이름만으로 입장합니다. 전화번호를 넣고 다시 승인하면 비밀번호가 잠깁니다.';
    tr.appendChild(phoneTd);

    const stWrap = el('td');
    const stLabel = s.status === 'active' ? '승인' : s.status === 'pending' ? '승인 대기' : '정지';
    const st = el('span', 'state ' + (s.status === 'active' ? 'on' : s.status === 'pending' ? 'pending' : 'off'), stLabel);
    if (s.status === 'pending' && s.requested) st.title = `요청 ${String(s.requested).slice(0, 16).replace('T', ' ')}`;
    stWrap.appendChild(st);
    tr.appendChild(stWrap);

    tr.appendChild(el('td', 'mono', String(s.requested || s.created || '').slice(0, 10)));

    const act = el('td');
    const actWrap = el('div', 'act');
    const bToggle = el('button', s.status === 'active' ? 'warn' : '', s.status === 'active' ? '정지' : '승인');
    bToggle.type = 'button';
    bToggle.addEventListener('click', () => toggleStore(idx));
    actWrap.appendChild(bToggle);
    const bEdit = el('button', '', '번호');
    bEdit.type = 'button';
    bEdit.title = '이 마트의 소속·전화번호(비밀번호) 바꾸기';
    bEdit.addEventListener('click', () => editStore(idx));
    actWrap.appendChild(bEdit);
    const bDel = el('button', 'warn', '삭제');
    bDel.type = 'button';
    bDel.addEventListener('click', () => removeStore(idx));
    actWrap.appendChild(bDel);
    act.appendChild(actWrap);
    tr.appendChild(act);
    body.appendChild(tr);
  });
}

function toggleStore(idx) {
  const list = stores();
  const s = list[idx];
  if (!s) return;
  s.status = s.status === 'active' ? 'suspended' : 'active';
  saveStores(list);
  log('STORE', `${s.name} 상태 변경 → ${s.status === 'active' ? '승인' : '정지'}`);
  renderStores();
  markTree($('adminRoot'));
  toast(`${s.name} · ${s.status === 'active' ? '승인' : '정지'} 처리`);
}

function removeStore(idx) {
  const list = stores();
  const s = list[idx];
  if (!s) return;
  if (!window.confirm(`${s.name} 을(를) 승인 목록에서 삭제할까요?`)) return;
  list.splice(idx, 1);
  saveStores(list);
  log('STORE', `${s.name} 승인 목록에서 삭제`);
  renderStores();
  markTree($('adminRoot'));
  toast('삭제했습니다.');
}

function genStoreCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const wrong = stores().map((s) => String(s.code || '').toUpperCase());
  for (let tries = 0; tries < 50; tries++) {
    const r = new Uint32Array(6);
    crypto.getRandomValues(r);
    let out = '';
    for (let i = 0; i < 6; i++) out += A[r[i] % A.length];
    if (!wrong.includes(out) && out !== settings().code) return out;
  }
  return `M${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function issueCode(idx) {
  const list = stores();
  const s = list[idx];
  if (!s) return;
  const code = genStoreCode();
  if (s.code && !window.confirm(`${s.name} 의 기존 코드 ${s.code} 를 새 코드 ${code} 로 바꿀까요?\n이전 코드는 즉시 무효가 됩니다.`)) return;
  s.code = code;
  s.codeAt = new Date().toISOString();
  if (s.status !== 'active') s.status = 'active'; /* 매장 코드 발급 = 승인 (1년 자동 로그인 허용) */
  saveStores(list);
  log('CODE', `${s.name} 매장 코드 발급 → ${code}${s.status === 'active' ? ' · 승인' : ''}`);
  renderStores();
  markTree($('adminRoot'));
  toast(`${s.name} 가입 코드: ${code}`);
}

function addStore() {
  const name = String($('storeAddName').value || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  const org = String(($('storeAddOrg') || {}).value || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  const ph = phoneDigits(($('storeAddPhone') || {}).value || '');
  const msg = $('storeMsg');
  const say = (kind, t) => { msg.className = 'msg on ' + kind; msg.textContent = t; };
  if (name.length < 2) return say('err', '마트이름을 2자 이상 입력해 주세요.');
  if (!org) return say('err', '소속을 입력해 주세요. (예: 대경)');
  if (ph.length < 9) return say('err', '전화번호를 숫자로 9자리 이상 입력해 주세요. 이 번호가 비밀번호가 됩니다.');
  const list = stores();
  const i = list.findIndex((s) => s.name.replace(/\s+/g, ' ') === name);
  if (i >= 0) {
    /* 이미 신청해 둔 이름이면 그 자리에서 바로 승인 + 입력한 값으로 보정 */
    list[i].status = 'active';
    list[i].org = org;
    list[i].phone = ph;
    list[i].contact = fmtPhone(ph);
    saveStores(list);
    log('STORE', `${name} 승인 처리(기존 요청) · ${org} · ${fmtPhone(ph)}`);
    say('ok', `${name} 은(는) 이미 신청된 마트입니다. 바로 승인했습니다. 아이디=마트이름, 비밀번호=${fmtPhone(ph)}`);
    renderStores(); markTree($('adminRoot'));
    return;
  }
  list.push({ name, org, phone: ph, contact: fmtPhone(ph), status: 'active', plan: '정회원', requested: new Date().toISOString(), created: new Date().toISOString() });
  saveStores(list);
  log('STORE', `승인 마트 추가: ${name} · ${org} · ${fmtPhone(ph)}`);
  if ($('storeAddName')) $('storeAddName').value = '';
  if ($('storeAddOrg')) $('storeAddOrg').value = '';
  if ($('storeAddPhone')) $('storeAddPhone').value = '';
  say('ok', `${name} 을(를) 바로 승인했습니다. 이제 그 마트는 아이디=마트이름, 비밀번호=${fmtPhone(ph)} 로 입장합니다.`);
  renderStores();
  markTree($('adminRoot'));
}

/* 승인 매장의 소속·전화번호(비밀번호) 수정 */
function editStore(idx) {
  const list = stores();
  const s = list[idx];
  if (!s) return;
  const org = window.prompt(`${s.name} 의 소속`, s.org || '');
  if (org == null) return;
  const phv = window.prompt(`${s.name} 의 전화번호(비밀번호로 씀)`, storePhone(s) || '');
  if (phv == null) return;
  const ph = phoneDigits(phv);
  if (ph && ph.length < 9) return toast('전화번호는 숫자 9자리 이상으로 넣어 주세요.');
  s.org = String(org).trim().replace(/\s+/g, ' ').slice(0, 30);
  s.phone = ph;
  s.contact = fmtPhone(ph);
  saveStores(list);
  log('STORE', `${s.name} 정보 수정 · ${s.org || '소속 미기재'} · ${ph ? fmtPhone(ph) : '번호 삭제'}`);
  renderStores();
  markTree($('adminRoot'));
  toast(`${s.name} 의 소속·전화번호를 바꿨습니다.`);
}

/* ── 승인 목록 내보내기 · 불러오기 · JSON 복사 ── */
function storesJson() {
  const rows = stores().map((s) => {
    const r = storeRecord(s);
    return { name: r.name, org: r.org, phone: r.phone, status: r.status, plan: r.plan, demo: !!r.demo };
  });
  return JSON.stringify({ app: 'mart-pop-studio', kind: 'approved-stores', version: '1.5.7', updated: new Date().toISOString().slice(0, 10), stores: rows }, null, 2);
}

function storeIoMsg(kind, t) {
  const m = $('storeIoMsg');
  if (!m) return;
  m.className = 'msg on ' + kind;
  m.textContent = t;
}

function exportStores() {
  const blob = new Blob([storesJson()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mart-pop-approved-stores-${new Date().toISOString().slice(0, 10)}.json`;
  a.rel = 'noopener';
  a.click(); // body에 붙이지 않고 바로 내려받는다(관리자 화면 무결성 감시와 충돌 없게)
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  log('STORE', `승인 목록 JSON 내보내기 (${stores().length}건)`);
  storeIoMsg('ok', '내려받았습니다. 이 파일을 저장소의 data/approved-stores.json 으로 올리면 모든 기기에 반영됩니다.');
  markTree($('adminRoot'));
}

function importStoresFile(file) {
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const data = JSON.parse(String(rd.result || '[]'));
      const rows = Array.isArray(data) ? data : (data && data.stores) || [];
      if (!Array.isArray(rows) || !rows.length) throw new Error('승인 목록이 비어 있습니다.');
      const list = stores();
      let added = 0;
      let updated = 0;
      rows.forEach((r) => {
        const rec = storeRecord(r);
        if (rec.name.length < 2) return;
        const i = list.findIndex((s) => s.name.replace(/\s+/g, ' ').toLowerCase() === rec.name.toLowerCase());
        if (i < 0) { list.push(rec); added += 1; return; }
        list[i] = { ...list[i], ...rec };
        updated += 1;
      });
      saveStores(list);
      log('STORE', `승인 목록 불러오기 — 추가 ${added} · 갱신 ${updated}`);
      renderStores();
      markTree($('adminRoot'));
      storeIoMsg('ok', `불러왔습니다. 추가 ${added}건 · 갱신 ${updated}건.`);
    } catch (e) {
      storeIoMsg('err', `파일을 읽지 못했습니다. ${(e && e.message) || ''}`);
    }
  };
  rd.readAsText(file);
}

async function copyStoresJson() {
  const text = storesJson();
  try {
    await navigator.clipboard.writeText(text);
    storeIoMsg('ok', '승인 목록 JSON을 복사했습니다. data/approved-stores.json 에 붙여 넣어 주세요.');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); storeIoMsg('ok', '승인 목록 JSON을 복사했습니다.'); }
    catch (err) { storeIoMsg('err', '복사가 막혔습니다. [내보내기]로 파일을 받아 주세요.'); }
    ta.remove();
  }
}

/* ── 기부금 모음함 공개 전환 (기본: 잠금) ── */
function renderDonateAdmin() {
  const stateEl = $('donateAdminState');
  const btn = $('btnDonateToggle');
  if (!stateEl) return;
  const s = donateState();
  stateEl.innerHTML = '';
  const a = el('span', s.open ? 'on' : 'off', s.open ? '🔓 공개 중' : '🔒 잠김 — 오픈 준비 중');
  stateEl.appendChild(a);
  const where = el('span', '', s.serverOpen ? ' · 모든 기기 공개 (data/donation.json)' : s.localOpen ? ' · 이 기기에서 공개' : ' · 이 기기 잠금 (기본값)');
  where.style.cssText = 'font-weight:600;color:var(--muted)';
  stateEl.appendChild(where);
  if (btn) btn.textContent = s.open ? '🔒 기부금 모음함 다시 잠그기' : '🔓 기부금 모음함 열기';
}

function toggleDonate() {
  const s = donateState();
  if (s.serverOpen) {
    showDonateMsg('err', '지금은 data/donation.json 이 열림(true) 상태라 모든 기기에서 공개 중입니다. 닫으려면 그 파일을 false 로 바꿔 주세요.');
    return;
  }
  const next = !s.localOpen;
  setDonateLocal(next);
  log('DONATE', `기부금 모음함 ${next ? '공개' : '잠금'} (이 기기)`);
  renderDonateAdmin();
  markTree($('adminRoot'));
  toast(next ? '이 기기에서 기부금 모음함을 열었습니다.' : '이 기기에서 기부금 모음함을 잠갔습니다.');
  showDonateMsg('ok', next
    ? '화면 맨 아래 「선행·짤푼 기부금 모음함」이 이 기기에서 열렸습니다. 모든 마트에 공개하려면 [공개 상태 파일 복사]로 받은 내용을 data/donation.json 에 넣어 주세요.'
    : '이 기기에서 다시 잠갔습니다. 기본값(잠금)과 같습니다.');
}

function showDonateMsg(kind, t) {
  const m = $('donateMsg');
  if (!m) return;
  m.className = 'msg on ' + kind;
  m.textContent = t;
}

async function copyDonateJson() {
  const s = donateState();
  const text = JSON.stringify({ open: s.open, updated: new Date().toISOString().slice(0, 10) }, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    showDonateMsg('ok', `복사했습니다: ${text.replace(/\s+/g, ' ')} — data/donation.json 에 넣으면 모든 기기에 적용됩니다.`);
  } catch (e) {
    showDonateMsg('err', '복사가 막혔습니다. 내용: ' + text.replace(/\s+/g, ' '));
  }
}

function renderCode() {
  if ($('curCode')) $('curCode').textContent = settings().code;
}

function changeCode() {
  if (!$('newCode') || !$('codeMsg')) return;
  const v = String($('newCode').value || '').trim().toUpperCase();
  const msg = $('codeMsg');
  const say = (kind, t) => { msg.className = 'msg on ' + kind; msg.textContent = t; };
  if (!/^[A-Z0-9-]{4,20}$/.test(v)) return say('err', '코드는 영문·숫자 4~20자로 정해 주세요.');
  if (v === settings().code) return say('err', '지금과 같은 코드입니다.');
  if (stores().some((s) => String(s.code || '').toUpperCase() === v)) return say('err', '매장별 코드로 쓰이는 값입니다. 다른 코드를 정해 주세요.');
  setCode(v);
  $('newCode').value = '';
  renderCode();
  markTree($('adminRoot'));
  say('ok', `공용 가입 코드를 ${v} 로 바꿨습니다. 이전 코드는 즉시 무효입니다.`);
  toast('공용 가입 코드를 변경했습니다.');
}

function renderLogs() {
  const box = $('logList');
  box.innerHTML = '';
  const list = getLogs();
  if (!list.length) {
    const e = el('div', 'empty', '기록이 없습니다.');
    box.appendChild(e);
    return;
  }
  list.slice(0, 80).forEach((l) => {
    const row = el('div', 'log');
    const d = new Date(l.t);
    const time = `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    row.appendChild(el('span', 't', time));
    row.appendChild(el('span', 'k ' + l.k, l.k));
    row.appendChild(el('span', 'm', l.m));
    box.appendChild(row);
  });
}

function exportLogs() {
  const blob = new Blob([JSON.stringify(getLogs(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mart-union-security-log-${new Date().toISOString().slice(0, 10)}.json`;
  a.click(); // body에 붙이지 않고 내려받는다
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  log('SYS', '보안 로그 JSON 내보내기');
  renderLogs();
  markTree($('adminRoot'));
}

let admToastFadeT = 0, admToastGoneT = 0;
function toast(text) {
  const wrap = $('toastWrap');
  if (!wrap) return;
  /* v3.8.0 — 연속 알림도 토스트 1개만: 이전 문구를 지우고 최신 문구로 교체 */
  clearTimeout(admToastFadeT); clearTimeout(admToastGoneT);
  wrap.textContent = '';
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  wrap.appendChild(t);
  admToastFadeT = setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .25s'; }, 2300);
  admToastGoneT = setTimeout(() => { if (t.parentNode === wrap) t.remove(); }, 2600);
}

/* ── 탭 ── */
function setTab(name) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  document.querySelectorAll('.tabpane').forEach((p) => p.classList.toggle('on', p.dataset.pane === name));
  if (name === 'security') renderLogs();
  if (name === 'templates') renderTemplates();
  if (name === 'complaints') renderComplaints();
  if (name === 'subs') { renderSubs(); renderVipRequests(); if (adminServerToken() && !SUB_DATA) loadSubs(); if (adminServerToken() && !VIP_DATA) loadVipRequests(); }
  markTree($('adminRoot'));
}

/* ── POP 틀 관리 ── */
let editingId = '';

function mixHex(a, b, t) {
  const p = (h) => {
    const s = String(h).replace('#', '');
    const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  };
  const A = p(a), B = p(b);
  const m = A.map((v, i) => Math.round(v * (1 - t) + B[i] * t));
  return '#' + m.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

function kindMeta(kind) {
  return LAYOUT_KINDS.find((k) => k.kind === kind) || LAYOUT_KINDS[0];
}
function dimsFor(kind) {
  return kind === 'split' ? { w: 1600, h: 1200 } : { w: 1200, h: 1600 };
}

function buildKindOptions() {
  const sel = $('tplKind');
  if (sel.dataset.built === '1') return;
  sel.dataset.built = '1';
  sel.innerHTML = '';
  LAYOUT_KINDS.forEach((k) => {
    const o = document.createElement('option');
    o.value = k.kind; o.textContent = k.name;
    sel.appendChild(o);
  });
}

function renderTemplates() {
  buildKindOptions();
  const all = allTemplates();
  const baseN = baseTemplates().length;
  $('tplCount').textContent = `기본 ${baseN}종 · 추가 ${all.length - baseN}종 · 합계 ${all.length}종`;
  const body = $('tplRows');
  body.innerHTML = '';
  all.forEach((t) => {
    const tr = document.createElement('tr');
    tr.appendChild(el('td', '', t.name));
    tr.appendChild(el('td', '', kindMeta(t.kind).name.replace(/\s*\(.*\)/, '')));
    const sw = el('td');
    [t.accent, t.bg, t.ink].forEach((c) => {
      const d = document.createElement('span');
      d.style.cssText = `display:inline-block;width:14px;height:14px;border-radius:4px;margin-right:3px;border:1px solid rgba(0,0,0,.12);background:${c}`;
      sw.appendChild(d);
    });
    tr.appendChild(sw);
    tr.appendChild(el('td', '', t.custom ? '추가' : '기본'));
    const act = el('td');
    const wrap = el('div', 'act');
    if (t.custom) {
      const bE = el('button', '', '편집'); bE.type = 'button';
      bE.addEventListener('click', () => loadTemplateToForm(t));
      const bD = el('button', 'warn', '삭제'); bD.type = 'button';
      bD.addEventListener('click', () => deleteTemplate(t.id));
      wrap.appendChild(bE); wrap.appendChild(bD);
    } else {
      const bC = el('button', '', '복제'); bC.type = 'button';
      bC.addEventListener('click', () => duplicateTemplate(t));
      const bP = el('button', '', '미리보기'); bP.type = 'button';
      bP.addEventListener('click', () => previewTemplate(t));
      wrap.appendChild(bC); wrap.appendChild(bP);
    }
    act.appendChild(wrap);
    tr.appendChild(act);
    body.appendChild(tr);
  });
  if (all.length) previewTemplate(all[all.length - 1]);
}

function previewTemplate(t) {
  const cv = $('tplPreview');
  if (!cv) return;
  const sample = {
    template: t, mart: '행복마트', badge: '행복마트 특가세일!', item: '사과', spec: '국산 · 1.5kg',
    orig: 12900, sale: 8900, period: '12.10 ~ 12.12', note: '오늘만 이 가격', trial: false,
  };
  drawThumb(cv, sample, null, 150);
}

function loadTemplateToForm(t) {
  editingId = t.id;
  $('tplName').value = t.name;
  $('tplKind').value = t.kind;
  $('tplAccent').value = t.accent;
  $('tplBg').value = t.bg;
  $('tplInk').value = t.ink;
  const m = $('tplMsg');
  m.className = 'msg on info';
  m.textContent = `${t.name} 틀을 수정 중입니다. 저장을 누르면 업데이트됩니다.`;
  previewTemplate(t);
  $('tplName').focus();
}

function duplicateTemplate(t) {
  const custom = customTemplates();
  const copy = { ...t, id: 'c' + Date.now().toString(36), name: `${t.name} 복사본`, custom: true };
  delete copy.custom;
  custom.push(copy);
  saveCustomTemplates(custom);
  log('CODE', `POP 틀 복제: ${t.name} → ${copy.name}`);
  renderTemplates();
  markTree($('adminRoot'));
  loadTemplateToForm({ ...copy, custom: true });
  toast('추가 틀로 복제했습니다. 색을 바꿔 저장하세요.');
}

function saveTemplate() {
  const name = String($('tplName').value || '').trim().slice(0, 24);
  const kind = $('tplKind').value;
  const accent = $('tplAccent').value;
  const bg = $('tplBg').value;
  const ink = $('tplInk').value;
  const msg = $('tplMsg');
  const say = (k, t) => { msg.className = 'msg on ' + k; msg.textContent = t; };
  if (name.length < 2) return say('err', '틀 이름을 2자 이상 입력해 주세요.');
  const custom = customTemplates();
  const dims = dimsFor(kind);
  const soft = mixHex(bg, accent, 0.12);

  if (editingId) {
    const idx = custom.findIndex((c) => c.id === editingId);
    if (idx < 0) { editingId = ''; return say('err', '수정할 추가 틀을 찾지 못했습니다. 새로 저장해 주세요.'); }
    custom[idx] = { ...custom[idx], name, kind, accent, bg, ink, soft, ...dims, updated: new Date().toISOString() };
    saveCustomTemplates(custom);
    log('CODE', `POP 틀 업데이트: ${name} (${kind})`);
    say('ok', `${name} 틀을 업데이트했습니다. 스튜디오 목록에 바로 반영됩니다.`);
    editingId = '';
  } else {
    custom.push({ id: 'c' + Date.now().toString(36), name, kind, accent, bg, ink, soft, ...dims, created: new Date().toISOString() });
    saveCustomTemplates(custom);
    log('CODE', `POP 틀 추가: ${name} (${kind})`);
    say('ok', `${name} 틀을 추가했습니다. 스튜디오 틀 목록 맨 뒤에 붙습니다.`);
  }
  $('tplName').value = '';
  renderTemplates();
  markTree($('adminRoot'));
  toast('POP 틀 저장 완료');
}

function deleteTemplate(id) {
  const custom = customTemplates();
  const t = custom.find((c) => c.id === id);
  if (!t) return;
  if (!window.confirm(`${t.name} 틀을 삭제할까요?`)) return;
  saveCustomTemplates(custom.filter((c) => c.id !== id));
  log('CODE', `POP 틀 삭제: ${t.name}`);
  if (editingId === id) editingId = '';
  renderTemplates();
  markTree($('adminRoot'));
  toast('틀을 삭제했습니다.');
}

function restoreTemplates() {
  if (!window.confirm('추가한 POP 틀을 모두 지우고 기본 틀만 남길까요?')) return;
  saveCustomTemplates([]);
  editingId = '';
  log('CODE', 'POP 틀 추가분 전체 삭제 · 기본 틀 복원');
  renderTemplates();
  markTree($('adminRoot'));
  toast('기본 틀로 되돌렸습니다.');
}


/* ── 불편사항 ── */
function fmtTime(ts) {
  const d = new Date(ts);
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function complaintBody(c) {
  return `[POP 스튜디오 불편 접수 ${c.id}]\n· 마트: ${c.mart}\n· 유형: ${c.type}\n· 시각: ${new Date(c.at).toLocaleString('ko-KR')}\n· 화면: ${c.screen} / ${c.mode}\n· 내용:\n${c.text}\n\n(브라우저: ${c.ua || '-'})`;
}

function pickleIssueUrl(c, all) {
  const list = all ? complaints() : [c];
  const title = all
    ? `[POP 개선요청] 불편 접수 ${list.length}건 반영`
    : `[POP 개선요청] ${c.type} — ${c.mart} (${c.id})`;
  const body = [
    '## 요청', '관리자 화면에서 "피클에게 개선 반영 요청"으로 만든 개선 요청입니다.',
    '피클은 아래 접수 내용을 확인해 수정·배포하고, 결과를 평세님께 보고해 주세요.', '',
    '## 접수 내용', ...list.map((x) => '```\n' + complaintBody(x) + '\n```'), '',
    '## 사이트', 'https://wewinjps.github.io/mart-pop-studio/  ·  저장소 wewinjps/mart-pop-studio',
  ].join('\n');
  return `https://github.com/wewinjps/mart-pop-studio/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=improvement`;
}

function renderComplaints() {
  const box = $('complaintList');
  if (!box) return;
  box.innerHTML = '';
  const list = complaints();
  if (!list.length) {
    box.appendChild(el('p', 'empty', '아직 접수된 내용이 없습니다. 고객센터에서 들어온 불편사항이 여기에 쌓입니다.'));
    return;
  }
  list.forEach((c) => {
    const d = el('div', 'cmt');
    const top = el('div', 'top');
    top.appendChild(el('b', '', `${c.mart} · ${c.type}`));
    const st = el('span', 'state ' + (c.status === 'done' ? 'on' : 'off'),
      c.status === 'done' ? '반영 완료' : c.status === 'seen' ? '확인' : '신규');
    top.appendChild(st);
    top.appendChild(el('span', '', fmtTime(c.at)));
    top.appendChild(el('span', '', c.id));
    if (c.emailed) top.appendChild(el('span', '', '메일 전달 ✓'));
    d.appendChild(top);
    d.appendChild(el('p', '', c.text));

    const act = el('div', 'act');
    if (c.status !== 'seen') {
      const bSeen = el('button', '', '확인'); bSeen.type = 'button';
      bSeen.addEventListener('click', () => { updateComplaint(c.id, { status: 'seen' }); log('HELP', `${c.id} 확인 표시`); renderComplaints(); markTree($('adminRoot')); });
      act.appendChild(bSeen);
    }
    if (c.status !== 'done') {
      const bDone = el('button', '', '반영 완료'); bDone.type = 'button';
      bDone.addEventListener('click', () => { updateComplaint(c.id, { status: 'done' }); log('HELP', `${c.id} 반영 완료`); renderComplaints(); markTree($('adminRoot')); toast('반영 완료로 표시했습니다.'); });
      act.appendChild(bDone);
    }
    const bPickle = el('button', '', '🤖 피클에게 개선 반영 요청'); bPickle.type = 'button';
    bPickle.addEventListener('click', () => {
      window.open(pickleIssueUrl(c, false), '_blank', 'noopener');
      updateComplaint(c.id, { status: 'seen', requested: true });
      log('HELP', `${c.id} 피클 개선 요청 이슈 초안 열림`);
      toast('이슈 초안을 열었습니다. 등록하면 피클이 읽습니다.');
      renderComplaints(); markTree($('adminRoot'));
    });
    act.appendChild(bPickle);
    const bMail = el('button', '', '메일 초안'); bMail.type = 'button';
    bMail.addEventListener('click', () => {
      window.location.href = `mailto:wewinjps@gmail.com?subject=${encodeURIComponent(`[POP 스튜디오] ${c.type} — ${c.mart}`)}&body=${encodeURIComponent(complaintBody(c))}`;
    });
    act.appendChild(bMail);
    d.appendChild(act);
    box.appendChild(d);
  });
}

function exportComplaints() {
  const blob = new Blob([JSON.stringify(complaints(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pop-complaints-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  log('HELP', '불편사항 JSON 내보내기');
  renderComplaints(); markTree($('adminRoot'));
}

function mailAllComplaints() {
  const list = complaints();
  if (!list.length) return toast('접수된 내용이 없습니다.');
  const body = list.map(complaintBody).join('\n\n──────────\n\n');
  window.location.href = `mailto:wewinjps@gmail.com?subject=${encodeURIComponent(`[POP 스튜디오] 불편 접수 ${list.length}건`)}&body=${encodeURIComponent(body)}`;
}

function lockMsg(kind, t) {
  const m = $('lockMethodMsg');
  if (!m) return;
  m.className = 'msg on ' + kind;
  m.textContent = t;
}

/* ── 잠금 화면 구성(지문·패턴) ── */
let gatePadApi = null;

async function refreshLockMethods() {
  const hasPat = !!getPattern();
  const hasBio = !!getBio() && (await bioAvailable());
  const bioBtn = $('gateBio');
  const patWrap = $('gatePatWrap');
  const orEl = $('gateOr');
  const lead = $('gateLead');
  if (bioBtn) bioBtn.hidden = !hasBio;
  if (patWrap) {
    patWrap.hidden = !hasPat;
    if (hasPat && gatePadApi) setTimeout(() => gatePadApi.refresh(), 30);
  }
  if (orEl) orEl.hidden = !(hasPat || hasBio);
  if (lead) {
    lead.textContent = hasPat
      ? '비밀번호를 입력하거나, 아래 3×3 패드에 패턴을 그리세요.'
      : (hasBio ? '비밀번호를 입력하거나, 👆 지문으로 바로 열 수 있습니다.' : '마트팝 프로 운영자 전용입니다. 비밀번호를 입력하세요.');
  }
}

/* ── 보안 탭: 이 기기 인증 상태 ── */
async function refreshLockSettings() {
  const t = getAdminTrust();
  if ($('trustState')) {
    $('trustState').textContent = t ? `${Math.max(1, Math.ceil((t.exp - Date.now()) / 864e5))}일 남음` : '꺼짐';
    $('trustState').className = t ? 'ok' : 'off';
  }
  const pat = getPattern();
  if ($('patBadge')) {
    $('patBadge').textContent = pat ? `등록됨 · ${pat.dots}점` : '미등록';
    $('patBadge').className = pat ? 'ok' : 'off';
  }
  if ($('patHelp')) {
    $('patHelp').textContent = pat
      ? '잠금 화면 패드에 같은 패턴을 그리면 열립니다. 비밀번호와 같은 5회/15분 잠금이 적용됩니다.'
      : '등록하면 잠금 화면에 패드가 나오고, 비밀번호 대신 패턴으로 바로 열 수 있습니다. (최소 4점) ';
  }
  if ($('btnPatDel')) $('btnPatDel').hidden = !pat;
  if ($('btnPatReg')) $('btnPatReg').hidden = !!pat;

  const reg = getBio();
  const avail = await bioAvailable();
  if ($('bioBadge')) {
    $('bioBadge').textContent = reg ? '등록됨' : (avail ? '등록 가능' : '지원 안 됨');
    $('bioBadge').className = reg ? 'ok' : 'off';
  }
  if ($('bioHelp')) {
    $('bioHelp').textContent = !avail
      ? '이 브라우저·기기에서는 지문 인증을 쓸 수 없습니다. HTTPS·Chrome/Safari 최신버전에서 이 기기에 지문을 먼저 등록해 두세요.'
      : (reg
        ? '잠금 화면에서 👆 버튼을 누르고 지문을 인식하면 바로 열립니다.'
        : '이 기기의 지문·얼굴인식으로 관리자 잠금을 열 수 있습니다.');
  }
  if ($('btnBioReg')) $('btnBioReg').hidden = !avail || !!reg;
  if ($('btnBioDel')) $('btnBioDel').hidden = !reg;
}

/* ── 초기화 ── */
export function initAdmin(o) {
  opts = o || {};

  /* 로고 5탭 → 관리자 게이트.
   * 모바일 인앱 브라우저(카카오톡 웹뷰)·안드로이드 크롬에서는 더블탭 줌 때문에 click이 씹히고,
   * 손가락이 미세하게 움직이면 pointerup 대신 pointercancel만 와서 탭이 통째로 사라진다.
   * 그래서 touchend·pointerup·click을 모두 받아 세고, 한 번의 터치가 연달아 만드는
   * 이벤트(touchend → pointerup → click)는 TAP_DUP_MS(150ms) 안이면 같은 탭으로 보고 버린다.
   * 터치 뒤 조금 늦게 오는 click(웹뷰의 지연 click)도 같은 탭이므로 TAP_TOUCH_CLICK_MS까지 버린다.
   * 세는 여유는 6초 창·2.5초 간격이라 천천히 다섯 번 눌러도 열린다. */
  const brand = $('brandBtn');
  const brandMark = brand ? brand.querySelector('.brand-mark') : null;
  let pressTimer = 0;
  const brandPress = () => {
    if (!brandMark) return;
    brandMark.classList.add('tap-press');
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => brandMark.classList.remove('tap-press'), 140);
  };
  const brandTap = () => {
    const now = Date.now();
    if (now - tapCountedAt < TAP_DUP_MS) return; // 같은 터치의 중복 이벤트
    const fresh = !tapAt || (now - tapAt > TAP_WINDOW_MS && now - tapLast > TAP_GAP_MS);
    if (fresh) { tapAt = now; tapCount = 1; } else { tapCount += 1; }
    tapLast = now;
    tapCountedAt = now;
    brandPress();
    if (tapCount >= 5) {
      tapCount = 0; tapAt = 0; tapLast = 0;
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
      openGate();
    }
  };
  if (brand) {
    brand.addEventListener('touchend', (e) => {
      if (e.touches && e.touches.length > 1) return; // 손가락 여러 개는 세지 않음
      tapTouchAt = Date.now();
      brandTap();
    }, { passive: true });
    brand.addEventListener('pointerup', (e) => {
      if (e.button != null && e.button !== 0) return;
      if (e.pointerType === 'touch') tapTouchAt = Date.now();
      brandTap();
    });
    brand.addEventListener('click', (e) => {
      // 터치로 이미 센 탭이 뒤늦게 click으로 도착한 경우(웹뷰 지연 click)는 버린다.
      if (Date.now() - tapTouchAt < TAP_TOUCH_CLICK_MS) return;
      if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      brandTap(); // 키보드 Enter/Space 등
    });
    brand.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') brandPress(); });
    brand.addEventListener('contextmenu', (e) => e.preventDefault());
    brand.addEventListener('dragstart', (e) => e.preventDefault());
  }

  /* 상단 열쇠(🔑) 버튼 — 언제든 한 번 누르면 관리자 게이트.
   * 이 기기에서 30일 기억되어 있으면 openGate()가 곷바로 관리자 화면을 연다.
   * 관리자 비밀번호·등록된 패턴·지문 없이는 관리자 화면에 들어갈 수 없다. */
  const keyBtn = $('btnAdminKey');
  if (keyBtn) {
    let keyAt = 0;
    const keyOpen = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      const now = Date.now();
      if (now - keyAt < 120) return; // 한 번 누를 때 중복 이벤트 방지
      keyAt = now;
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }
      openGate();
    };
    keyBtn.addEventListener('click', keyOpen);
  }

  $('gateGo').addEventListener('click', tryUnlock);
  $('gateInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });
  $('gateCancel').addEventListener('click', closeGate);
  $('adminGate').addEventListener('click', (e) => { if (e.target === $('adminGate')) closeGate(); });

  /* 잠금 화면 — 3×3 패턴 패드 */
  const patSay = (id) => (t, k) => {
    const el = $(id);
    if (!el) return;
    el.textContent = t;
    el.className = 'pat-status' + (k ? ' ' + k : '');
  };
  const gatePatSay = patSay('gatePatStatus');
  gatePadApi = initPad($('gatePad'), $('gatePadCanvas'), async (seq) => {
    const a = authState();
    if (a.lockUntil && a.lockUntil > Date.now()) { refreshGateLock(); gatePatSay('오입력 5회 — 15분 뒤에 다시 해 주세요.', 'err'); return; }
    if (seq.length < PATTERN_MIN) { gatePatSay(`점 ${PATTERN_MIN}개 이상을 이어 그리세요. (지금 ${seq.length}개)`, 'err'); return; }
    gatePatSay('확인 중…');
    try {
      if (await verifyPattern(seq)) {
        authReset();
        closeGate();
        unlock();
        return;
      }
      const st = authFail();
      if (st.lockUntil && st.lockUntil > Date.now()) {
        refreshGateLock();
        gatePatSay('패턴 5회 오류 — 15분 잠금', 'err');
        openGate();
      } else {
        gatePatSay(`패턴이 맞지 않습니다. ${MAX_FAILS - st.fails}회 남았습니다.`, 'err');
      }
    } catch (e) {
      gatePatSay(e && e.message ? e.message : '확인 중 오류가 발생했습니다.', 'err');
    }
  });

  /* 잠금 화면 — 지문 */
  if ($('gateBio')) {
    $('gateBio').addEventListener('click', async () => {
      const a = authState();
      if (a.lockUntil && a.lockUntil > Date.now()) { refreshGateLock(); return; }
      const btn = $('gateBio');
      const old = btn.textContent;
      btn.disabled = true;
      btn.textContent = '👆 지문 확인 중…';
      try {
        if (await bioAssert()) { authReset(); closeGate(); unlock(); }
      } catch (e) {
        gateMsg(e && e.name === 'NotAllowedError'
          ? '지문 인식이 취소되었습니다. 다시 눌러 주세요.'
          : ((e && e.message) || '지문 인증에 실패했습니다.'), 'err');
      } finally {
        btn.disabled = false;
        btn.textContent = old;
      }
    });
  }

  /* 보안 탭 — 패턴·지문·기기 기억 설정 */
  let patFirst = null;
  const setPatSay = patSay('setPatStatus');
  initPad($('setPatPad'), $('setPatCanvas'), async (seq) => {
    if (seq.length < PATTERN_MIN) { patFirst = null; setPatSay(`점 ${PATTERN_MIN}개 이상을 이어 그리세요. (지금 ${seq.length}개)`, 'err'); return; }
    if (!patFirst) { patFirst = seq.slice(); setPatSay('한 번 더 같은 패턴을 그려 확인해 주세요.', 'info'); return; }
    if (patFirst.join('-') !== seq.join('-')) { patFirst = null; setPatSay('두 번 그린 패턴이 다릅니다. 처음부터 다시 그려 주세요.', 'err'); return; }
    patFirst = null;
    try {
      await savePattern(seq);
      $('setPatWrap').hidden = true;
      lockMsg('ok', '3×3 패턴을 등록했습니다. 잠금 화면에서 패턴으로 바로 열 수 있습니다.');
      log('PATTERN', `관리자 3×3 패턴 등록 (${seq.length}점)`);
    } catch (e) {
      lockMsg('err', '패턴 저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.');
    }
    refreshLockSettings();
    markTree($('adminRoot'));
  });
  $('btnPatReg').addEventListener('click', () => {
    patFirst = null;
    $('setPatWrap').hidden = false;
    setPatSay(`패턴을 그리세요 (최소 ${PATTERN_MIN}점) → 한 번 더 확인`, '');
    setTimeout(() => { const w = $('setPatWrap'); if (w.scrollIntoView) w.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30);
  });
  $('btnPatDel').addEventListener('click', () => {
    if (!window.confirm('3×3 패턴을 해제할까요? 비밀번호로만 열게 됩니다.')) return;
    clearPattern();
    patFirst = null;
    $('setPatWrap').hidden = true;
    lockMsg('ok', '3×3 패턴을 해제했습니다.');
    log('PATTERN', '관리자 3×3 패턴 해제');
    refreshLockSettings();
    markTree($('adminRoot'));
  });
  $('btnBioReg').addEventListener('click', async () => {
    const btn = $('btnBioReg');
    btn.disabled = true;
    try {
      await bioRegister();
      lockMsg('ok', '이 기기 지문을 등록했습니다. 잠금 화면에서 👆 지문으로 바로 열 수 있습니다.');
      log('BIO', '관리자 지문(WebAuthn) 등록');
    } catch (e) {
      const m = e && e.name === 'NotAllowedError'
        ? '지문 등록이 취소되었습니다. 다시 시도해 주세요.'
        : ((e && e.message) || '지문 등록에 실패했습니다.');
      lockMsg('err', m);
    } finally {
      btn.disabled = false;
      refreshLockSettings();
      markTree($('adminRoot'));
    }
  });
  $('btnBioDel').addEventListener('click', () => {
    if (!window.confirm('이 기기의 지문 인증을 해제할까요?')) return;
    clearBio();
    lockMsg('ok', '지문 인증을 해제했습니다.');
    log('BIO', '관리자 지문(WebAuthn) 해제');
    refreshLockSettings();
    markTree($('adminRoot'));
  });
  if ($('btnTrustDel')) {
    $('btnTrustDel').addEventListener('click', () => {
      if (!window.confirm('이 기기의 관리자 자동 기억(30일)을 지울까요? 다시 들어올 때 비밀번호·패턴·지문이 필요합니다.')) return;
      clearAdminTrust();
      lockMsg('ok', '이 기기의 관리자 자동 기억을 지웠습니다.');
      log('SYS', '관리자 기기 기억(30일) 삭제');
      refreshLockSettings();
    });
  }
  refreshLockSettings();

  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  /* 관리자 전용 도구(카톡 전단지·POS·고객관리) 열기 */
  document.querySelectorAll('.admin-tool').forEach((b) => b.addEventListener('click', () => {
    const panel = $('adminPanel');
    panel.classList.remove('on');
    panel.setAttribute('aria-hidden', 'true');
    if (typeof opts.onTool === 'function') opts.onTool(b.dataset.open);
  }));
  $('btnAddStore').addEventListener('click', addStore);
  $('btnStoresExport')?.addEventListener('click', exportStores);
  $('btnStoresCopy')?.addEventListener('click', copyStoresJson);
  $('btnStoresImport')?.addEventListener('click', () => $('storeImportFile') && $('storeImportFile').click());
  $('storeImportFile')?.addEventListener('change', (e) => {
    const f = e.target && e.target.files && e.target.files[0];
    if (f) importStoresFile(f);
    e.target.value = '';
  });
  $('btnDonateToggle')?.addEventListener('click', toggleDonate);
  $('btnDonateCopy')?.addEventListener('click', copyDonateJson);
  $('btnSetCode')?.addEventListener('click', changeCode);
  $('btnSaveTpl').addEventListener('click', saveTemplate);
  $('btnTplNew').addEventListener('click', () => {
    editingId = '';
    $('tplName').value = '';
    const m = $('tplMsg'); m.className = 'msg'; m.textContent = '';
    $('tplName').focus();
  });
  $('btnTplRestore').addEventListener('click', restoreTemplates);
  $('tplKind').addEventListener('change', () => {
    const d = dimsFor($('tplKind').value);
    $('tplPreview').style.width = d.w > d.h ? '190px' : '150px';
  });
  $('btnLogExport').addEventListener('click', exportLogs);
  $('btnSubsRefresh')?.addEventListener('click', () => loadSubs());
  $('btnVipReqRefresh')?.addEventListener('click', () => loadVipRequests());
  $('vipReqFilter')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-vipstatus]') : null;
    if (!b) return;
    document.querySelectorAll('#vipReqFilter .chip-item').forEach((x) => {
      const on = x === b;
      x.classList.toggle('on', on);
      x.setAttribute('aria-selected', String(on));
    });
    loadVipRequests(b.dataset.vipstatus);
  });
  $('btnSubsSearch')?.addEventListener('click', () => loadSubs());
  $('subsQuery')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); loadSubs(); } });
  $('btnSubsPin')?.addEventListener('click', () => subsPinGo());
  $('subsPin')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); subsPinGo(); } });
  $('btnSubsResetCopy')?.addEventListener('click', () => {
    const inp = $('subsResetUrl');
    const url = inp ? String(inp.value || '') : '';
    if (!url) return;
    try { inp.select(); const ok = document.execCommand('copy'); if (ok) toast('재설정 링크를 복사했습니다.'); } catch (e) { toast('복사하지 못했습니다. 링크를 직접 선택해 복사해 주세요.'); }
  });
  $('btnComplaintExport').addEventListener('click', exportComplaints);
  $('btnComplaintMailAll').addEventListener('click', mailAllComplaints);
  $('btnLogClear').addEventListener('click', () => {
    if (!window.confirm('보안 로그를 모두 지울까요? 되돌릴 수 없습니다.')) return;
    clearLogs(); renderLogs(); markTree($('adminRoot')); toast('로그를 비웠습니다.');
  });
  $('btnAdminLock').addEventListener('click', () => lock('운영자 수동 잠금', false, true));
  $('btnAdminStudio').addEventListener('click', () => {
    $('adminPanel').classList.remove('on');
    $('adminPanel').setAttribute('aria-hidden', 'true');
    activity();
    if (typeof opts.onStudio === 'function') opts.onStudio();
  });

  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'].forEach((ev) => {
    document.addEventListener(ev, () => { if (unlocked) activity(); }, { passive: true });
  });

  setInterval(integrityCheck, 2000);

  const api = {
    handleQuery() {
      const q = new URLSearchParams(location.search);
      if (q.get('adm') === '1') { openGate(); return; }
      /* v3.7.2 — 독립 admin.html 에서 /api/auth/passcode 인증을 마치고 넘어온 경우(#admin):
         세션에 저장된 서버 관리자 토큰(2시간)이나 이 기기 관리자 기억(30일)이 있으면
         PIN 을 다시 묻지 않고 바로 관리자 패널을 연다. 토큰이 없으면 평소처럼 PIN 게이트. */
      if (location.hash === '#admin' || q.get('admin') === '1') {
        if (adminServerToken() || adminTrusted()) { closeGate(); unlock(); }
        else openGate();
      }
    },
    tapBrand() { /* 실제 탭 처리는 위 이벤트에서 */ },
    openGate: () => openGate(),
    isUnlocked: () => unlocked,
    pinUnlock: (pw) => tryPinUnlock(pw),
    reopen() {
      if (!unlocked) return;
      $('adminPanel').classList.add('on');
      $('adminPanel').setAttribute('aria-hidden', 'false');
      renderAll();
      activity();
    },
  };
  window.__mpsAdmin = api;
  return api;
}
