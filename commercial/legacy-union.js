/* ============================================================
 * 마트팝 프로 — 구버전 승인 마트 로그인 (숨은 레거시 훅) · v3.1
 *
 *  앞페이지(상용화 랜딩·로그인 카드)는 상용화 전용(아이디·비밀번호 가입/로그인)만 보여 준다.
 *  이 파일은 주소에 `?legacy_union=1` 이 있을 때만 app.js 가 불러서
 *  예전 승인 마트 로그인 폼(#loginForm: 마트 이름 + 전화번호)과
 *  가입 승인 요청 패널(#loginReqPanel · #regPanel)을 화면에 주입한다.
 *
 *  · 기본 앞페이지 DOM 에는 이 마크업이 전혀 들어가지 않는다(연합회 문구 노출 0).
 *  · admin.js · ?adm=1 · 백엔드 인증 API 는 이 파일과 무관하게 그대로 동작한다.
 * ============================================================ */

export const LEGACY_UNION_KEY = 'legacy_union';

export function isLegacyUnion() {
  try {
    return new URLSearchParams(location.search).get(LEGACY_UNION_KEY) === '1';
  } catch (e) {
    return false;
  }
}

const LOGIN_HTML = `
  <h3 class="legacy-title">기존 승인 마트 로그인</h3>
  <p class="sub">이전에 승인받은 마트는 <b>아이디 = 마트 이름</b>, <b>비밀번호 = 가입 때 적은 전화번호</b>로 열립니다. 이 기기에서는 <b>1년 자동 로그인</b>됩니다.</p>
  <form id="loginForm" autocomplete="off" novalidate>
    <div class="field">
      <label for="martName">마트 이름 <span>(아이디)</span></label>
      <input id="martName" name="martName" type="text" placeholder="예: OO마트" maxlength="20" autocomplete="username" enterkeyhint="next">
      <p class="hint">승인받은 마트 이름을 그대로 넣어 주세요.</p>
    </div>
    <div class="field">
      <label for="martPw">비밀번호 <span>(가입 때 적은 전화번호)</span></label>
      <input id="martPw" name="martPw" type="password" inputmode="numeric" placeholder="예: 01012345678" maxlength="20" autocomplete="current-password" enterkeyhint="go">
      <p class="hint">하이픈(-)은 있어도 없어도 됩니다. 숫자만 맞으면 됩니다.</p>
    </div>
    <div class="form-actions">
      <button class="btn btn-primary btn-block" id="btnLogin" type="submit">입장</button>
    </div>
  </form>
  <button class="link-btn findpw-link" id="btnFindPw" type="button">🔎 비밀번호가 기억나지 않나요? <b>무료로 찾기</b></button>

  <div class="pwfind" id="pwFindPanel" hidden>
    <h3>🔎 비밀번호 찾기 <em>무료</em></h3>
    <p class="sub">가입할 때 적은 <b>마트 이름</b>과 <b>소속 단체</b>가 맞으면, 등록된 전화번호의 <b>뒷자리</b>를 바로 보여 드립니다. 결제는 없습니다.</p>
    <div class="req-grid two">
      <div class="mini"><label for="findName">마트 이름</label><input id="findName" class="in" type="text" maxlength="20" placeholder="예: OO마트" autocomplete="organization"></div>
      <div class="mini"><label for="findOrg">소속 단체</label><input id="findOrg" class="in" type="text" maxlength="30" placeholder="예: ○○마트협회" autocomplete="organization"></div>
    </div>
    <div class="photo-row find-actions">
      <button class="btn btn-primary btn-sm" id="btnFindPwGo" type="button">무료로 찾기</button>
      <span class="lock-hint" id="findQuota">남은 조회 8회</span>
    </div>
    <div class="msg" id="findMsg" role="status"></div>
    <div class="find-result" id="findResult" hidden></div>
    <div class="find-help">
      <b>번호·단체가 기억나지 않을 때 (무료)</b>
      <p>관리자에게 확인을 요청하면 등록된 전화번호로 안내해 드립니다. 아래 버튼으로 요청 내용을 보내거나 복사해 두세요.</p>
      <div class="photo-row">
        <button class="btn btn-sm btn-ghost" id="btnFindMail" type="button">📧 확인 요청 메일</button>
        <button class="btn btn-sm btn-ghost" id="btnFindCopy" type="button">📋 요청 내용 복사</button>
        <button class="btn btn-sm btn-ghost" id="btnFindClose" type="button">닫기</button>
      </div>
    </div>
  </div>

  <button class="btn btn-dark btn-block" id="btnRegGuide" type="button">📝 가입 승인 요청</button>

  <div class="req-panel" id="loginReqPanel" hidden>
    <div class="req-example" id="reqExample">
      <b>이렇게 적어 주세요</b>
      <p>① 마트이름: OO마트<br>② 소속 단체: 한빛마트협회<br>③ 전화번호: 010-0000-0000</p>
      <button class="btn btn-sm btn-ghost" id="btnReqFill" type="button">예시 채우기</button>
    </div>
    <div class="req-grid">
      <div class="mini"><label for="reqName">① 마트이름</label><input id="reqName" class="in" type="text" maxlength="20" placeholder="예: OO마트" autocomplete="organization"></div>
      <div class="mini"><label for="reqOrg">② 소속 단체</label><input id="reqOrg" class="in" type="text" maxlength="30" placeholder="예: ○○마트협회" autocomplete="organization"></div>
      <div class="mini"><label for="reqPhone">③ 전화번호</label><input id="reqPhone" class="in" type="tel" inputmode="tel" maxlength="20" placeholder="예: 010-1234-5678" autocomplete="tel"></div>
    </div>
    <p class="hint">전화번호가 곧 비밀번호입니다. 승인 뒤에는 <b>마트 이름 + 이 번호</b>로 로그인합니다.</p>
    <button class="btn btn-primary btn-block" id="btnReqSubmit" type="button">승인 요청 보내기</button>
    <button class="btn btn-ghost btn-block" id="btnReqMail" type="button" style="margin-top:8px">📧 요청 내용을 메일로도 보내기</button>
    <div class="msg" id="reqMsg" role="status"></div>
  </div>
`;

const REG_PANEL_HTML = `
  <h3><span class="n">📝</span> 가입 승인 요청</h3>
  <p class="save-note" style="margin:0 0 10px">지금은 <b>임시 사용</b>입니다. <b>마트이름 · 소속 단체 · 전화번호</b> 세 가지만 적어 요청하면 관리자 <b>승인</b> 후 이 기기에서 <b>1년 자동 로그인</b>이 켜집니다. 그때부터 <b>아이디=마트 이름, 비밀번호=전화번호</b>로 로그인합니다.</p>
  <div class="req-grid">
    <div class="mini"><label for="regName">① 마트이름</label><input id="regName" class="in" type="text" maxlength="20" placeholder="예: OO마트" autocomplete="organization"></div>
    <div class="mini"><label for="regOrg">② 소속 단체</label><input id="regOrg" class="in" type="text" maxlength="30" placeholder="예: ○○마트협회" autocomplete="organization"></div>
    <div class="mini"><label for="regPhone">③ 전화번호</label><input id="regPhone" class="in" type="tel" inputmode="tel" maxlength="20" placeholder="예: 010-1234-5678" autocomplete="tel"></div>
  </div>
  <p class="hint" style="margin:6px 0 10px">전화번호는 비밀번호로 쓰이고, 찾기 기능에서 <b>뒷자리만</b> 보여 드립니다.</p>
  <div class="photo-row" style="align-items:center">
    <button class="btn btn-primary btn-sm" id="btnRegSubmit" type="button">승인 요청 보내기</button>
    <button class="btn btn-sm btn-ghost" id="btnRegMail" type="button">📧 메일로도 보내기</button>
    <span class="lock-hint" id="regStatus">아직 요청 전입니다.</span>
  </div>
`;

/* ?legacy_union=1 일 때만 호출된다 (app.js boot 시작). */
export function injectLegacyUnion() {
  const mount = document.getElementById('legacyUnionMount');
  if (mount && !document.getElementById('loginForm')) mount.innerHTML = LOGIN_HTML;
  const reg = document.getElementById('regPanel');
  if (reg && !reg.querySelector('#btnRegSubmit')) reg.innerHTML = REG_PANEL_HTML;
  return true;
}
