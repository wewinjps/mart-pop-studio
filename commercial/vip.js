/* ============================================================
 * 마트팝 프로 — 승인 마트 전용 입장 (?vip=1 · 구 ?legacy_union=1 도 같은 화면) · v3.3
 *
 *  ① 승인 요청 — 마트명 · 연락처 2칸 → POST /api/martpop/vip/request
 *     · 접수 후 상태 배지(승인 대기 중) + [상태 다시 확인] → GET /api/martpop/vip/status
 *     · 같은 기기에서는 마트명을 기억해 두었다가 다음 방문 때 채워 준다
 *  ② 승인 후 로그인 — 마트명(아이디) · 전화번호(비밀번호) 2칸 → POST /api/martpop/vip/login
 *     · 마트마다 자격이 다르다 — 신청 때 적은 마트명과 전화번호가 그 마트만의 로그인 키
 *     · 성공하면 localStorage['mps.token'] 에 저장 — 상용화 계정과 똑같은 세션으로 작업실 진입
 *     · 서버 /account/me 가 plan:"vip", vip:true, unlimited:true 를 돌려주므로
 *       D-90 체험·결제 안내는 account.js 가 숨긴다
 *
 *  · 공개 저장소·화면 어디에도 공통 아이디·비밀번호 값이나 힌트는 쓰지 않는다(서버 검증만).
 *  · 서버가 돌려준 문구는 textContent 로만 화면에 넣는다(XSS 0).
 *  · 상용화 기본 URL(/) 에서는 이 파일이 아무것도 주입하지 않는다.
 * ============================================================ */

const API = 'https://donjul-api.onrender.com';
const TOKEN_KEY = 'mps.token';
const MART_KEY = 'mps.vip.mart';

const STATUS_TEXT = {
  none: '아직 신청 전',
  pending: '⏳ 승인 대기 중 — 관리자 승인 절차를 거친 뒤 사용하실 수 있습니다',
  approved: '✅ 승인 완료 — 아래에서 마트이름·전화번호로 입장하세요',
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

/* v3.7.2 — 지인(VIP) 화면의 비밀번호 칸에 관리자 PIN 을 넣으면 서버 /api/auth/passcode 로 확인해
   app.js → admin.js pinUnlock() 으로 즉시 관리자 패널을 연다. PIN 원문·힌트는 코드에 없다. */
const looksLikeAdminCode = (s) => {
  const v = String(s == null ? '' : s).trim();
  return v.length >= 4 && v.length <= 12 && /^[0-9]+$/.test(v);
};
const isPhoneShape = (s) => {
  const raw = String(s == null ? '' : s).trim();
  if (!raw || !/^[0-9()+\-.\s]{9,20}$/.test(raw)) return false;
  const d = raw.replace(/\D/g, '');
  return d.length >= 9 && d.length <= 11;
};
async function tryAdminPin(pw) {
  const q = String(pw == null ? '' : pw).trim();
  if (!q) return false;
  const fn = window.__mpstudio && window.__mpstudio.adminPinUnlock;
  if (typeof fn !== 'function') return false;
  try { return !!(await fn(q)); } catch (e) { return false; }
}

/* v3.7.8 — 지인(VIP) 첫 화면 프리미엄 리디자인: 좌측 다크 쇼케이스(히어로 타이틀 + 핵심 3단계 공지 + 실제 완성 POP 3장 팬 연출 + 혜택 배지 5) · 우측 입장/승인 요청 카드 */
const VIP_SHOTS = [
  { src: 'assets/vip-showcase/pop-pork.webp', alt: '한돈 삼겹살 100g 1,980원 특가 POP 예시', cls: 'v1' },
  { src: 'assets/vip-showcase/pop-apple.webp', alt: '국내산 꿀사과 1.5kg 8,900원 특가 POP 예시', cls: 'v2' },
  { src: 'assets/vip-showcase/pop-hanwoo.webp', alt: '1++ 한우 등심 300g 29,900원 특가 POP 예시', cls: 'v3' },
];
const VIP_HTML = `
  <div class="vip-panel" id="vipPanel">
    <section class="vip-showcase" id="vipGuide" aria-label="지인(VIP) 무료 이용 안내와 POP 예시">
      <span class="vip-kicker">🤝 지인(VIP) 전용 초대 · 관리자 승인 후 전 기능 <b>100% 무료</b></span>
      <h1 class="vip-title">마트 이름과 전화번호만 있으면<br>오늘 바로 <em>POP</em>를 뽑아 씁니다</h1>
      <ol class="vip-notice">
        <li><span class="n n1">1</span><div class="t"><b>아이디 = <em>마트이름</em></b><span>한글·영문·숫자·기호 모두 자유 — 예: 그린마트</span></div></li>
        <li><span class="n n2">2</span><div class="t"><b>비밀번호 = <em>전화번호</em></b><span>010-1234-5678 또는 01012345678 숫자만 — 둘 다 OK</span></div></li>
        <li class="key"><span class="n n3">3</span><div class="t"><b>관리자 승인 후 <em>전 기능 100% 무료</em></b><span>승인 대기 중 → 승인되면 <strong>「② 바로 입장」</strong>에서 즉시 사용!</span></div></li>
      </ol>
      <div class="vip-fan" role="group" aria-label="마트팝 프로로 만든 실제 완성 POP 예시 3장">
        ${VIP_SHOTS.map((s) => `<img class="vip-fan-img ${s.cls}" src="${s.src}" alt="${s.alt}" width="660" height="880" loading="eager" decoding="async">`).join('')}
      </div>
      <p class="vip-fan-cap">실제 마트팝 프로로 10초 만에 만든 POP 예시예요</p>
      <ul class="vip-badges" aria-label="이용 가능한 기능">
        <li>🎨 POP 틀 <b>103종</b></li>
        <li>🏷️ 스티커 <b>97종</b></li>
        <li>🤖 AI 자동 제작</li>
        <li>📊 엑셀 대량</li>
        <li>🖨️ A4 분할 인쇄</li>
      </ul>
    </section>

    <div class="vip-side">
      <div class="vip-step vip-step-req" id="vipReqStep">
        <div class="vip-step-head">
          <span class="vip-step-n">1</span>
          <div class="vip-step-tt"><b>처음 오셨나요? <em>무료 승인 요청</em></b><small>마트명 · 연락처 2칸이면 끝나요</small></div>
        </div>
        <form id="vpReq" class="vip-form" autocomplete="off" novalidate>
          <div class="req-grid two">
            <div class="mini"><label for="vpReqMart">마트명</label><input id="vpReqMart" class="in" type="text" maxlength="40" placeholder="예: 그린마트" autocomplete="off"></div>
            <div class="mini"><label for="vpReqPhone">연락처 <i>(앞으로 비밀번호로 씁니다)</i></label><input id="vpReqPhone" class="in" type="tel" inputmode="tel" maxlength="20" placeholder="예: 010-1234-5678" autocomplete="off"></div>
          </div>
          <button class="btn btn-dark btn-block vip-go" id="vpReqBtn" type="submit">승인 요청 보내기</button>
        </form>
        <div class="vip-status-row">
          <span class="vip-badge" id="vpStatusBadge" data-status="none" role="status">아직 신청 전</span>
          <button class="btn btn-sm btn-ghost" id="vpStatusBtn" type="button">상태 다시 확인</button>
        </div>
        <div class="msg" id="vpReqMsg" role="status"></div>
      </div>

      <div class="vip-step vip-step-go" id="vipGoStep">
        <div class="vip-step-head">
          <span class="vip-step-n">2</span>
          <div class="vip-step-tt"><b>이미 승인되셨나요? <em>바로 입장</em></b><small>마트이름 · 전화번호 2칸으로 로그인</small></div>
          <span class="vip-go-pill">승인된 마트는 여기로 →</span>
        </div>
        <form id="vpGo" class="vip-form" autocomplete="off" novalidate>
          <div class="req-grid two">
            <div class="mini"><label for="vpMart">마트이름 (아이디)</label><input id="vpMart" class="in" type="text" maxlength="40" placeholder="예: 그린마트" autocomplete="off"></div>
            <div class="mini"><label for="vpPhone">전화번호 (비밀번호)</label><input id="vpPhone" class="in" type="password" inputmode="tel" maxlength="20" placeholder="예: 010-1234-5678" autocomplete="new-password"></div>
          </div>
          <button class="btn btn-primary btn-block vip-go" id="vpGoBtn" type="submit">입장</button>
        </form>
        <div class="msg" id="vpGoMsg" role="alert"></div>
      </div>

      <div class="vip-perks" aria-label="승인 후 이용 가능한 기능">
        <b class="vip-perks-t">🎁 승인되면 바로 이렇게 씁니다</b>
        <ul>
          <li><span class="ico">🎨</span><div><b>POP 틀 103종</b><span>청과·정육·수산·행사·명절·계절·무지틀까지 골라서</span></div></li>
          <li><span class="ico">🏷️</span><div><b>꾸미기 스티커 97종</b><span>할인·신선·코너·장식 스티커를 눌러서 바로 붙이기</span></div></li>
          <li><span class="ico">🤖</span><div><b>AI 자동 제작 · 엑셀 대량 · A4 1~48분할</b><span>말로 시키고, 수백 장을 한 번에 인쇄까지</span></div></li>
        </ul>
      </div>

      <div class="vip-footnote">
        <p class="vip-note">처음 요청할 때 적은 마트이름·전화번호로 로그인하세요. 마트마다 자격이 따로라 다른 마트 이름으로는 입장할 수 없습니다. 승인 후에는 상용화 버전과 똑같이 <b>POP 틀 103종 · 꾸미기 스티커 97종 · 엑셀 대량 POP · AI 에이전트 · 내 틀 저장함</b>을 <b>무제한</b>으로 무료 이용합니다.</p>
        <a class="vip-regular" href="./">일반 상용화 버전으로 이동 →</a>
      </div>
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
        if (st === 'pending') say('vpReqMsg', 'ok', '관리자 승인 절차를 거친 뒤 사용하실 수 있습니다. 승인되면 아래 ②에서 마트이름·전화번호로 입장하세요.');
        else if (st === 'approved') say('vpReqMsg', 'ok', '승인이 완료되었습니다. 아래 ②에서 마트이름·전화번호로 입장하세요.');
        else if (st === 'rejected') say('vpReqMsg', 'err', '신청이 반려되었습니다. 운영진에 문의해 주세요.');
        else if (st === 'suspended') say('vpReqMsg', 'err', '이용이 정지된 마트입니다. 운영진에 문의해 주세요.');
        else say('vpReqMsg', '', '아직 이 마트명으로 신청한 기록이 없습니다.');
      }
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

/* ② 승인 후 로그인 — 마트명(아이디) · 전화번호(비밀번호) 2칸 → 기존 상용화와 같은 세션(mps.token) */
async function submitLogin() {
  const name = clean($('vpMart') && $('vpMart').value);
  const rawPw = String(($('vpPhone') && $('vpPhone').value) || '').trim();
  const ph = digits(rawPw);
  const phoneShape = isPhoneShape(rawPw);
  const btn = $('vpGoBtn');

  /* ① 관리자 PIN — 전화번호 모양(9~11자리)이 아닌 숫자 4~12자리면 서버 확인 후 즉시 관리자 패널.
     (지인 전화번호 입력을 관리자 시도로 세지 않도록 전화번호 모양은 관리자 확인을 건너뛴다) */
  if (looksLikeAdminCode(rawPw) && !phoneShape) {
    if (btn) btn.disabled = true;
    say('vpGoMsg', '', '확인 중…');
    let okAdmin = false;
    try { okAdmin = await tryAdminPin(rawPw); } finally { if (btn) btn.disabled = false; }
    if (okAdmin) {
      if ($('vpPhone')) $('vpPhone').value = '';
      say('vpGoMsg', 'ok', '관리자 패널을 엽니다…');
      return;
    }
    if (name.length < 2) {
      say('vpGoMsg', 'err', '관리자 비밀번호(PIN)가 맞지 않습니다. 마트이름·전화번호로 입장하거나 다시 확인해 주세요.');
      return;
    }
  }

  if (name.length < 2) { say('vpGoMsg', 'err', '마트명을 입력해 주세요.'); if ($('vpMart')) $('vpMart').focus(); return; }
  if (ph.length < 9 || ph.length > 11) { say('vpGoMsg', 'err', '신청 때 적은 전화번호(숫자 9~11자리)를 입력해 주세요.'); if ($('vpPhone')) $('vpPhone').focus(); return; }
  if (btn) btn.disabled = true;
  say('vpGoMsg', '', '확인 중…');
  try {
    const r = await api('/api/martpop/vip/login', { method: 'POST', body: { mart_name: name, phone: ph } });
    if (r.status === 200 && r.data && r.data.ok && r.data.token) {
      if ($('vpPhone')) $('vpPhone').value = '';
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
      say('vpGoMsg', 'err', (r.data && r.data.error) || '마트명 또는 전화번호가 맞지 않습니다.');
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
  /* v3.7.2 — 폼 제출(submit)로 받는다: 모바일 브라우저에서 입력칸 Enter 를 누르면
     폼의 submit 버튼으로 암시적 제출이 일어나 submitLogin/submitRequest 가 실행된다.
     (버튼 클릭도 submit 을 타므로 click 핸들러를 따로 달지 않는다 — 중복 호출 0) */
  $('vpReq')?.addEventListener('submit', (e) => { e.preventDefault(); submitRequest(); });
  $('vpGo')?.addEventListener('submit', (e) => { e.preventDefault(); submitLogin(); });
  $('vpStatusBtn')?.addEventListener('click', () => checkStatus(($('vpReqMart') && $('vpReqMart').value) || recalledMart()));
  ['vpReqMart', 'vpReqPhone'].forEach((id) => $(id)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitRequest(); } }));
  ['vpMart', 'vpPhone'].forEach((id) => $(id)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitLogin(); } }));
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

  /* 상용화 앞페이지 문구(회원가입·3개월 무료)는 이 화면에서 숨기고 지인(VIP) 전용 안내로 바꾼다 */
  const card = document.querySelector('#screenLogin .form-card');
  if (card) {
    const h2 = card.querySelector('h2');
    if (h2) h2.textContent = '지인(VIP) 전용 입장';
    const sub = card.querySelector(':scope > .sub');
    if (sub) sub.textContent = '지인 전용 링크로 오셨습니다. 아래 안내대로 마트이름(아이디)·전화번호(비밀번호)로 입장하거나, 처음이면 승인 요청을 보내 주세요.';
  }

  wire();
  const prev = recalledMart();
  if (prev) {
    // v3.7 — 요청 칸에만 기억한 마트명을 채운다. 로그인 칸은 자동 채움 0(이상한 값 방지).
    if ($('vpReqMart') && !$('vpReqMart').value) $('vpReqMart').value = prev;
    checkStatus(prev, true);
  }
  return true;
}
