/* ============================================================
 * 마트팝 프로 — 관리자 전용 독립 입장 (admin.html) · v3.7.2
 *
 *  ① 이 화면은 일반 상용화 앱(/), 지인(VIP) 전용(/?vip=1)과 완전히 분리된
 *     「관리자 전용」 입장 화면이다. 비밀번호 1칸 + 입장 버튼만 있다.
 *  ② 입력한 비밀번호를 서버 /api/auth/passcode (관리자 모드)로 확인한다.
 *     · 통과(200 · ok · mode:"admin" · token)하면 2시간 서버 관리자 토큰을
 *       sessionStorage['cpt.adm.tok.v1'] 에 저장하고 index.html#admin 으로 이동 —
 *       app.js/admin.js 의 handleQuery() 가 토큰을 확인해 관리자 패널을 바로 연다.
 *     · 지인(friend) 코드·일반 비밀번호는 이 화면으로 관리자 패널이 열리지 않는다.
 *  ③ PIN 원문·힌트는 코드·로그·화면 어디에도 남기지 않는다(서버 검증만).
 * ============================================================ */

const API_BASE = 'https://donjul-api.onrender.com';
const TOK_KEY = 'cpt.adm.tok.v1';
const DEV_KEY = 'cpt.device.id.v1';

const $ = (id) => document.getElementById(id);

function say(text, kind) {
  const m = $('admMsg');
  if (!m) return;
  m.className = 'adm-msg' + (text ? ' ' + (kind || 'err') : '');
  m.textContent = text || '';
}

function deviceId() {
  try {
    let v = localStorage.getItem(DEV_KEY);
    if (!v || v.length < 12) {
      v = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
      localStorage.setItem(DEV_KEY, v);
    }
    return v;
  } catch (e) {
    return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
}

/* 서버 통합 입장 코드 검증 — js/admin-entry.js 의 CPT_ADMIN_ENTRY.passcode 와 같은 호출 */
async function passcode(code) {
  const E = window.CPT_ADMIN_ENTRY;
  if (E && typeof E.passcode === 'function') {
    try {
      const r = await E.passcode(code, 'mart-pop-studio');
      if (r && typeof r.status === 'number') return r;
    } catch (e) { /* 아래 직접 호출로 폴백 */ }
  }
  try {
    const res = await fetch(API_BASE + '/api/auth/passcode', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ passcode: String(code || ''), device: deviceId(), app: 'mart-pop-studio' }),
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body: body || {} };
  } catch (e) {
    return { status: 0, body: {} };
  }
}

let busy = false;

async function go() {
  if (busy) return;
  const inp = $('admPw');
  const btn = $('admGo');
  const code = String((inp && inp.value) || '').trim();
  if (!code) { say('관리자 비밀번호를 입력해 주세요.', 'err'); if (inp) inp.focus(); return; }
  busy = true;
  if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }
  say('', '');
  try {
    const r = await passcode(code);
    const j = (r && r.body) || {};
    if (r.status === 200 && j.ok && j.mode === 'admin' && j.token) {
      const ttl = Number(j.expires_in) || 7200;
      try {
        sessionStorage.setItem(TOK_KEY, JSON.stringify({ token: String(j.token), exp: Date.now() + ttl * 1000 }));
      } catch (e) { /* 저장 실패해도 아래 이동은 시도 */ }
      if (inp) inp.value = '';
      say('관리자 인증 완료 — 관리자 패널을 엽니다…', 'ok');
      location.replace('index.html#admin');
      return;
    }
    if (r.status === 429 || j.code === 'passcode_locked') {
      const mins = Math.max(1, Math.round((Number(j.retry_s) || 900) / 60));
      say('시도가 너무 많아 잠시 잠겼습니다. ' + mins + '분 뒤 다시 시도해 주세요.', 'err');
    } else if (r.status === 200 && j.ok && j.mode === 'friend') {
      say('이 화면은 관리자 전용입니다. 지인(VIP)은 지인 전용 링크(?vip=1)에서 이용해 주세요.', 'err');
    } else if (r.status === 401) {
      say('관리자 비밀번호가 맞지 않습니다.' + (j.tries_left ? ' (남은 횟수 ' + j.tries_left + '회)' : ''), 'err');
    } else if (r.status === 0) {
      say('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'err');
    } else {
      say(j.error || '관리자 인증에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'err');
    }
  } catch (e) {
    say('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'err');
  } finally {
    busy = false;
    if (btn) { btn.disabled = false; btn.textContent = '입장'; }
  }
}

function boot() {
  const form = $('admForm');
  const inp = $('admPw');
  if (form) form.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  if (inp) {
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    setTimeout(() => { try { inp.focus(); } catch (e) {} }, 80);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
