/* ============================================================
 * 마트팝 프로 — 승인 마트 전용 입장 (?vip=1 · 구 ?legacy_union=1 도 같은 화면) · v3.3
 *
 *  ① 승인 요청 — 마트명 · 연락처 2칸 → POST /api/martpop/vip/request
 *     · 접수 후 상태 배지(승인 대기 중) + [상태 다시 확인] → GET /api/martpop/vip/status
 *     · 같은 기기에서는 마트명을 기억해 두었다가 다음 방문 때 채워 준다
 *  ② 승인 후 로그인 — 마트명 · 아이디 · 비밀번호 3칸 → POST /api/martpop/vip/login
 *     · 성공하면 localStorage['mps.token'] 에 저장 — 상용화 계정과 똑같은 세션으로 작업실 진입
 *     · 서버 /account/me 가 plan:"vip", vip:true, unlimited:true 를 돌려주므로
 *       D-90 체험·결제 안내는 account.js 가 숨긴다
 *
 *  · 공개 저장소·화면 어디에도 공통 아이디·비밀번호 값이나 힌트는 쓰지 않는다(서버 검증만).
 *  · 서버가 돌려준 문구는 textContent 로만 화면에 넣는다(XSS 0).
 *  · 상용화 기본 URL(/) 에서는 이 파일이 아무것도 주입하지 않는다.
 * ============================================================ */

/* 2026-12-30 임시 백엔드(Railway Trial·0원) — 2027-01-01 Render 복귀 시 원복: https://donjul-api.onrender.com */
const API = 'https://donjul-scanner-api-production-2cbc4933.up.railway.app';
const TOKEN_KEY = 'mps.token';
const MART_KEY = 'mps.vip.mart';

const STATUS_TEXT = {
  none: '아직 신청 전',
  pending: '⏳ 승인 대기 중',
  approved: '✅ 승인 완료 — 아래에서 로그인하세요',
  rejected: '❌ 반려됨 — 운영진에 문의해 주세요',
  suspended: '⛔ 이용 정지 — 운영진에 문의해 주세요',
};

export function isVipEntry() {
  try {
    const q = new URLSearchParams(location.search);
    return q.get('vip') === '1' || q.get('legacy_union') === '1';
  } catch (e) { return false; }
}

const $ = (id) => document.getElementById(id);
const clean = (s) => String(s || '').trim().replace(/\s+/g, ' ');
const digits = (s) => String(s || '').replace(/\D/g, '');

const VIP_HTML = `
  <div class="vip-panel" id="vipPanel">
    <div class="vip-head">
      <h3>🏪 승인 마트 전용 입장</h3>
      <p class="sub">관리자 <b>승인을 받은 마트</b>만 이용합니다. 승인 후에는 상용화 버전과 똑같이 <b>POP 틀 52종 · 무지틀 5종 · 엑셀 대량 POP · AI 에이전트</b>를 <b>무제한</b>으로 씁니다.</p>
    </div>

    <div class="vip-step" id="vipReqStep">
      <b class="vip-step-t">① 처음이신가요? <em>승인 요청</em> <small>마트명 · 연락처 2칸</small></b>
      <form id="vpReq" class="vip-form" autocomplete="off" novalidate>
        <div class="req-grid two">
          <div class="mini"><label for="vpReqMart">마트명</label><input id="vpReqMart" class="in" type="text" maxlength="40" placeholder="예: 그린마트" autocomplete="organization"></div>
          <div class="mini"><label for="vpReqPhone">연락처</label><input id="vpReqPhone" class="in" type="tel" inputmode="tel" maxlength="20" placeholder="예: 010-1234-5678" autocomplete="tel"></div>
        </div>
        <button class="btn btn-dark btn-block vip-go" id="vpReqBtn" type="button">승인 요청 보내기</button>
      </form>
      <div class="vip-status-row">
        <span class="vip-badge" id="vpStatusBadge" data-status="none" role="status">아직 신청 전</span>
        <button class="btn btn-sm btn-ghost" id="vpStatusBtn" type="button">상태 다시 확인</button>
      </div>
      <div class="msg" id="vpReqMsg" role="status"></div>
    </div>

    <div class="vip-step" id="vipGoStep">
      <b class="vip-step-t">② 승인된 마트 <em>로그인</em> <small>마트명 · 아이디 · 비밀번호 3칸</small></b>
      <form id="vpGo" class="vip-form" autocomplete="off" novalidate>
        <div class="mini"><label for="vpMart">마트명</label><input id="vpMart" class="in" type="text" maxlength="40" placeholder="마트명 입력" autocomplete="organization"></div>
        <div class="req-grid two">
          <div class="mini"><label for="vpId">아이디</label><input id="vpId" class="in" type="text" maxlength="40" placeholder="아이디 입력" autocomplete="off"></div>
          <div class="mini"><label for="vpPw">비밀번호</label><input id="vpPw" class="in" type="password" maxlength="128" placeholder="비밀번호 입력" autocomplete="off"></div>
        </div>
        <button class="btn btn-primary btn-block vip-go" id="vpGoBtn" type="button">입장</button>
      </form>
      <div class="msg" id="vpGoMsg" role="alert"></div>
    </div>
  </div>
`;

function say(id, kind, text) {
  const m = $(id);
  if (!m) return;
  m.className = 'msg' + (text ? ' on ' + kind : '');
  m.textContent = text || '';
}

function setBadge(status) {
  const b = $('vpStatusBadge');
  if (!b) return;
  const st = STATUS_TEXT[status] ? status : 'none';
  b.dataset.status = st;
  b.textContent = STATUS_TEXT[st];
}

function rememberMart(name) {
  try { if (name) localStorage.setItem(MART_KEY, String(name).slice(0, 40)); } catch (e) { /* 무시 */ }
}
function recalledMart() {
  try { return localStorage.getItem(MART_KEY) || ''; } catch (e) { return ''; }
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const tok = (() => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } })();
  if (tok) headers.Authorization = 'Bearer ' + tok;
  const res = await fetch(API + path, { method, headers, cache: 'no-store', body: body ? JSON.stringify(body) : undefined });
  let data = {};
  try { data = await res.json(); } catch (e) { /* 무시 */ }
  return { status: res.status, data };
}

/* 상태 조회 — 공개 응답(상태 문자열만). 연락처 등 개인정보 없음 */
async function checkStatus(martName, quiet) {
  const name = clean(martName);
  const badge = $('vpStatusBadge');
  if (!name || name.length < 2) {
    if (!quiet) say('vpReqMsg', 'err', '상태를 확인하려면 마트명을 먼저 입력해 주세요.');
    if (badge) setBadge('none');
    return 'none';
  }
  if (badge) { badge.dataset.status = 'loading'; badge.textContent = '확인 중…'; }
  try {
    const r = await api('/api/martpop/vip/status?mart_name=' + encodeURIComponent(name));
    if (r.status === 200 && r.data && r.data.ok) {
      const st = String(r.data.status || 'none');
      setBadge(st);
      if (!quiet) {
        if (st === 'pending') say('vpReqMsg', 'ok', '관리자 승인을 기다리고 있습니다. 승인되면 아래에서 로그인할 수 있습니다.');
        else if (st === 'approved') say('vpReqMsg', 'ok', '승인이 완료되었습니다. 아래 ②에서 마트명·아이디·비밀번호로 입장하세요.');
        else if (st === 'rejected') say('vpReqMsg', 'err', '신청이 반려되었습니다. 운영진에 문의해 주세요.');
        else if (st === 'suspended') say('vpReqMsg', 'err', '이용이 정지된 마트입니다. 운영진에 문의해 주세요.');
        else say('vpReqMsg', '', '아직 이 마트명으로 신청한 기록이 없습니다.');
      }
      if (st === 'approved' && $('vpMart') && !$('vpMart').value) $('vpMart').value = name;
      return st;
    }
    if (badge) setBadge('none');
    if (!quiet) say('vpReqMsg', 'err', (r.data && r.data.error) || '상태를 확인하지 못했습니다.');
  } catch (e) {
    if (badge) setBadge('none');
    if (!quiet) say('vpReqMsg', 'err', '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  return 'none';
}

/* ① 승인 요청 — 마트명 · 연락처 2칸 */
async function submitRequest() {
  const name = clean($('vpReqMart') && $('vpReqMart').value);
  const ph = digits($('vpReqPhone') && $('vpReqPhone').value);
  if (name.length < 2) { say('vpReqMsg', 'err', '마트명은 2자 이상 입력해 주세요.'); if ($('vpReqMart')) $('vpReqMart').focus(); return; }
  if (ph.length < 9 || ph.length > 11) { say('vpReqMsg', 'err', '연락처는 숫자 9~11자리로 입력해 주세요. 예: 010-1234-5678'); if ($('vpReqPhone')) $('vpReqPhone').focus(); return; }
  const btn = $('vpReqBtn');
  if (btn) btn.disabled = true;
  say('vpReqMsg', '', '신청을 보내는 중…');
  try {
    const r = await api('/api/martpop/vip/request', { method: 'POST', body: { mart_name: name, phone: ph } });
    if ((r.status === 200 || r.status === 201) && r.data && r.data.ok) {
      rememberMart(name);
      if ($('vpMart') && !$('vpMart').value) $('vpMart').value = name;
      setBadge(String(r.data.status || 'pending'));
      say('vpReqMsg', r.data.status === 'approved' ? 'ok' : 'warn', r.data.message || '승인 요청을 접수했습니다.');
    } else {
      say('vpReqMsg', 'err', (r.data && r.data.error) || '승인 요청을 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      if (r.status === 409) checkStatus(name, true);
    }
  } catch (e) {
    say('vpReqMsg', 'err', '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ② 승인 후 로그인 — 마트명 · 아이디 · 비밀번호 3칸 → 기존 상용화와 같은 세션(mps.token) */
async function submitLogin() {
  const name = clean($('vpMart') && $('vpMart').value);
  const user = String(($('vpId') && $('vpId').value) || '').trim();
  const pw = String(($('vpPw') && $('vpPw').value) || '');
  if (name.length < 2) { say('vpGoMsg', 'err', '마트명을 입력해 주세요.'); if ($('vpMart')) $('vpMart').focus(); return; }
  if (!user) { say('vpGoMsg', 'err', '아이디를 입력해 주세요.'); if ($('vpId')) $('vpId').focus(); return; }
  if (!pw) { say('vpGoMsg', 'err', '비밀번호를 입력해 주세요.'); if ($('vpPw')) $('vpPw').focus(); return; }
  const btn = $('vpGoBtn');
  if (btn) btn.disabled = true;
  say('vpGoMsg', '', '확인 중…');
  try {
    const r = await api('/api/martpop/vip/login', { method: 'POST', body: { mart_name: name, username: user, password: pw } });
    if (r.status === 200 && r.data && r.data.ok && r.data.token) {
      if ($('vpPw')) $('vpPw').value = '';
      rememberMart(r.data.mart_name || name);
      try { localStorage.setItem(TOKEN_KEY, r.data.token); } catch (e) { /* 무시 */ }
      say('vpGoMsg', 'ok', '승인되었습니다. 작업실로 이동합니다…');
      /* account.js 가 /account/me(vip:true) 를 다시 읽어 상용화 계정과 같은 세션으로 작업실을 연다 */
      if (window.__mpAccount && typeof window.__mpAccount.refresh === 'function') {
        await window.__mpAccount.refresh();
      } else {
        location.reload();
      }
      return;
    }
    if (r.status === 403) {
      const st = String((r.data && r.data.status) || 'none');
      setBadge(st);
      say('vpGoMsg', 'err', (r.data && r.data.error) || '아직 관리자 승인 전입니다.');
    } else if (r.status === 401) {
      say('vpGoMsg', 'err', (r.data && r.data.error) || '아이디 또는 비밀번호가 맞지 않습니다.');
    } else {
      say('vpGoMsg', 'err', (r.data && r.data.error) || '입장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  } catch (e) {
    say('vpGoMsg', 'err', '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  $('vpReqBtn')?.addEventListener('click', submitRequest);
  $('vpStatusBtn')?.addEventListener('click', () => checkStatus(($('vpReqMart') && $('vpReqMart').value) || recalledMart()));
  $('vpGoBtn')?.addEventListener('click', submitLogin);
  ['vpReqMart', 'vpReqPhone'].forEach((id) => $(id)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitRequest(); } }));
  ['vpMart', 'vpId', 'vpPw'].forEach((id) => $(id)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitLogin(); } }));
  /* 연락처 입력 도우미 — 숫자만 남기고 휴대폰 형식 010-1234-5678 로 보기 좋게 */
  $('vpReqPhone')?.addEventListener('blur', (e) => {
    const d = digits(e.target.value).slice(0, 11);
    if (d.length === 11) e.target.value = `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
    else if (d.length === 10) e.target.value = `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  });
}

/* ?vip=1 (또는 ?legacy_union=1) 일 때만 app.js 가 불러서 호출한다. */
export function injectVipEntry() {
  try { document.body.classList.add('vip-mode'); } catch (e) { /* 무시 */ }
  const mount = $('legacyUnionMount');
  if (mount && !$('vipPanel')) mount.innerHTML = VIP_HTML;

  /* 상용화 앞페이지 문구(회원가입·3개월 무료)는 이 화면에서 숨기고 승인 마트 전용 안내로 바꾼다 */
  const card = document.querySelector('#screenLogin .form-card');
  if (card) {
    const h2 = card.querySelector('h2');
    if (h2) h2.textContent = '승인 마트 전용 입장';
    const sub = card.querySelector(':scope > .sub');
    if (sub) sub.textContent = '관리자 승인을 받은 마트만 이용합니다. 처음이면 마트명·연락처로 승인 요청을 보내고, 승인 후 마트명·아이디·비밀번호로 입장하세요.';
  }

  wire();
  const prev = recalledMart();
  if (prev) {
    if ($('vpReqMart') && !$('vpReqMart').value) $('vpReqMart').value = prev;
    if ($('vpMart') && !$('vpMart').value) $('vpMart').value = prev;
    checkStatus(prev, true);
  }
  return true;
}
