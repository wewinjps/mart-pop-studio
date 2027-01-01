/* ============================================================
 * 마트팝 프로 — 10초 시네마틱 광고형 스플래시 인트로 (v3.1 · 2026-12-27)
 *
 *  · 앱 최초 실행 때 화면 전체(100dvh, z-index 최상단)를 덮고 정확히 약 10초(10,000ms)
 *    동안 TV/유튜브 광고처럼 4개 장면이 흐른 뒤 부드럽게 걷힌다.
 *      Scene 1 (0.0~2.4s)  딥 버건디·골드 빛줄기 + 로고 엠블럼 3D 리빌 + 「동네 마트의 특가 POP」
 *      Scene 2 (2.4~5.4s)  POP 카드 3장(노란 주간특가 · 레드카드 마감 · 신선 원산지) 스태거 등장 + 「1분이면 매대에 붙습니다」
 *      Scene 3 (5.4~8.2s)  카운터 롤업 103종 틀 · 14종 무지·외각틀 · 43종 스티커 · 100g당 단위가격 자동 → 「신규 가입 3개월(90일) 무료!」
 *      Scene 4 (8.2~10.0s) 최종 로고 락업 + 「지금 바로 시작하세요」 → 페이드아웃
 *
 *  · 순수 HTML/CSS + 자체 로고 이미지(icons/icon-512.png)만 사용 — 외부 영상·CDN·폰트 0, 무음(자동재생 차단 0)
 *  · 건너뛰기: 우측 상단 「건너뛰기 ›」 클릭/터치 또는 Esc · Space · Enter → 즉시 종료
 *  · 세션당 1회: sessionStorage('mps.intro.seen.v31') — 같은 탭 새로고침은 바로 앞페이지로.
 *    단 `?intro=1` 쿼리 또는 푸터의 「🎬 인트로 다시 보기」 버튼으로 언제든 다시 재생.
 *  · prefers-reduced-motion: reduce → 자동 재생은 즉시 건너뛰고, ?intro=1 로 강제한 경우만 짧은 정지 화면.
 *  · 끝나거나 건너뛴 뒤에는 DOM 에서 통째로 제거해 아래 버튼·스크롤·터치를 방해하지 않는다.
 *  · ?adm=1(관리자) · reset_token(비밀번호 재설정 링크) 진입은 가리지 않는다.
 * ============================================================ */

export const INTRO_DURATION = 10000;
export const INTRO_SEEN_KEY = 'mps.intro.seen.v31';
export const INTRO_SCENES = [
  { n: 1, start: 0, end: 2400 },
  { n: 2, start: 2400, end: 5400 },
  { n: 3, start: 5400, end: 8200 },
  { n: 4, start: 8200, end: 10000 }
];
const FADE_MS = 450;          /* 마지막 0.45s 페이드아웃(10.0s 정각에 DOM 제거) */
const COUNT_START = 5400;     /* Scene 3 카운터 롤업 5.4s → 6.6s */
const COUNT_MS = 1200;

const TEMPLATE = `
<div id="mpIntro" class="mpi" role="dialog" aria-modal="true" aria-label="마트팝 프로 인트로" data-scene="1">
  <div class="mpi-bg" aria-hidden="true">
    <i class="mpi-glow g1"></i><i class="mpi-glow g2"></i>
    <i class="mpi-beam b1"></i><i class="mpi-beam b2"></i><i class="mpi-beam b3"></i>
    <i class="mpi-sp sp1">✦</i><i class="mpi-sp sp2">✦</i><i class="mpi-sp sp3">✦</i>
    <i class="mpi-sp sp4">✦</i><i class="mpi-sp sp5">✦</i><i class="mpi-sp sp6">✦</i>
    <i class="mpi-vig"></i>
  </div>

  <!-- Scene 1 · 로고 엠블럼 리빌 -->
  <section class="mpi-scene mpi-s1" data-sc="1">
    <div class="mpi-emblem">
      <span class="mpi-halo"></span>
      <img class="mpi-emblem-img" src="icons/icon-512.png" alt="마트팝 프로 로고" draggable="false">
    </div>
    <div class="mpi-kicker">MARTPOP PRO · SMART POP STUDIO</div>
    <h1 class="mpi-title">동네 마트의 <em>특가 POP</em></h1>
    <p class="mpi-sub">마트 이름 · 품목 · 가격만 넣으면 매대에 붙일 가격표가 1분 만에</p>
  </section>

  <!-- Scene 2 · POP 카드 3장 -->
  <section class="mpi-scene mpi-s2" data-sc="2">
    <div class="mpi-cards">
      <article class="mpi-card mc-yellow">
        <div class="mc-bar"><span>주간특가</span><i>행복마트</i></div>
        <div class="mc-body">
          <div class="mc-item">제주 감귤</div>
          <div class="mc-spec">500g · 국내산</div>
          <div class="mc-price"><s>12,900</s><b>8,900</b><em>원</em></div>
          <div class="mc-row"><span class="mc-off">31% 할인</span><span class="mc-unit">100g당 1,780원</span></div>
        </div>
      </article>
      <article class="mpi-card mc-red">
        <div class="mc-ribbon">오늘만 이 가격</div>
        <div class="mc-body">
          <div class="mc-item">한우 등심</div>
          <div class="mc-spec">1등급 · 500g</div>
          <div class="mc-price"><b>29,900</b><em>원</em></div>
          <div class="mc-row"><span class="mc-off">마감 임박</span><span class="mc-unit">1+1</span></div>
        </div>
      </article>
      <article class="mpi-card mc-fresh">
        <div class="mc-bar"><span>신선 원산지</span><i>행복마트</i></div>
        <div class="mc-body">
          <div class="mc-item">대추방울토마토</div>
          <div class="mc-spec">500g · 국내산</div>
          <div class="mc-price"><b>5,900</b><em>원</em></div>
          <div class="mc-row"><span class="mc-chip">국내산</span><span class="mc-chip">1등급</span></div>
        </div>
      </article>
    </div>
    <h2 class="mpi-h2">1분이면 <em>매대에 붙습니다</em></h2>
    <p class="mpi-sub">초고화질 JPEG · A4 1·2·4·6·8분할 인쇄 · 1MB 이하 자동</p>
  </section>

  <!-- Scene 3 · 카운터 롤업 + 3개월 무료 -->
  <section class="mpi-scene mpi-s3" data-sc="3">
    <div class="mpi-kicker">MARTPOP PRO IN NUMBERS</div>
    <h2 class="mpi-h2">마트팝 프로의 <em>숫자</em></h2>
    <div class="mpi-stats">
      <div class="mpi-stat"><b><span class="mpi-num" data-to="103">0</span><small>종</small></b><span>POP 틀</span></div>
      <div class="mpi-stat"><b><span class="mpi-num" data-to="14">0</span><small>종</small></b><span>무지·외각틀</span></div>
      <div class="mpi-stat"><b><span class="mpi-num" data-to="43">0</span><small>종</small></b><span>꾸미기 스티커</span></div>
      <div class="mpi-stat mpi-stat-auto"><b><span class="mpi-txt">100g당</span></b><span>단위가격 자동</span></div>
    </div>
    <div class="mpi-free"><i>🎁</i> 신규 가입 <b>3개월(90일) 무료!</b></div>
  </section>

  <!-- Scene 4 · 최종 로고 락업 -->
  <section class="mpi-scene mpi-s4" data-sc="4">
    <div class="mpi-lockup">
      <img class="mpi-lock-logo" src="icons/icon-512.png" alt="" draggable="false">
      <div class="mpi-lock-txt"><b>마트팝 프로</b><i>MARTPOP PRO</i></div>
    </div>
    <h2 class="mpi-h2">지금 바로 시작하세요</h2>
    <p class="mpi-sub">동네 마트의 특가 POP, 1분이면 붙입니다</p>
    <div class="mpi-cta">3개월(90일) 무료로 시작하기 <span>→</span></div>
  </section>

  <button class="mpi-skip" id="mpiSkip" type="button" aria-label="인트로 건너뛰기">건너뛰기 <span>›</span></button>

  <div class="mpi-foot">
    <span class="mpi-idx"><b id="mpiNo">01</b> / 04</span>
    <div class="mpi-bar" role="progressbar" aria-label="인트로 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="mpiFill"></i></div>
    <span class="mpi-sec" id="mpiSec">0.0s</span>
  </div>
</div>`;

let root = null;
let rafId = 0;
let startAt = 0;
let activeScene = 0;
let lastSec = -1;
let keyHandler = null;
let reducedTimer = 0;
let reducedClose = 0;

const q = (sel) => (root ? root.querySelector(sel) : null);

function sessionSeen() {
  try { return sessionStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch (e) { return false; }
}
function markSeen() {
  try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch (e) { /* 무시 */ }
}
function prefersReduced() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function query() {
  try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); }
}

/* ── DOM 만들기 / 치우기 ─────────────────────────────────── */
function build() {
  if (document.getElementById('mpIntro')) return false;
  const host = document.createElement('div');
  host.innerHTML = TEMPLATE.trim();
  root = host.firstElementChild;
  document.body.appendChild(root);
  document.body.classList.add('mpi-open');

  const skip = q('#mpiSkip');
  if (skip) {
    skip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      skipIntro(true);
    });
  }
  keyHandler = (e) => {
    if (!root) return;
    if (e.key === 'Escape' || e.key === ' ' || e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      skipIntro(true);
    }
  };
  window.addEventListener('keydown', keyHandler, true);
  /* 인트로가 떠 있는 동안 아래 화면으로 포인터·스크롤이 새지 않게 */
  root.addEventListener('pointerdown', (e) => { e.stopPropagation(); }, true);
  root.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  root.addEventListener('wheel', (e) => { e.preventDefault(); }, { passive: false });
  return true;
}

function cleanup() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  if (reducedTimer) { clearTimeout(reducedTimer); reducedTimer = 0; }
  if (reducedClose) { clearTimeout(reducedClose); reducedClose = 0; }
  if (keyHandler) { window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
  if (root) { root.remove(); root = null; }
  document.body.classList.remove('mpi-open');
  activeScene = 0;
  lastSec = -1;
}

function endIntro(skipped) {
  if (!root) return;
  markSeen();
  cleanup();
  try {
    window.dispatchEvent(new CustomEvent('mps:intro-end', { detail: { skipped: !!skipped, duration: INTRO_DURATION } }));
  } catch (e) { /* 무시 */ }
  try {
    if (window.__mpIntroOnEnd) { const f = window.__mpIntroOnEnd; window.__mpIntroOnEnd = null; f(skipped); }
  } catch (e) { /* 무시 */ }
}

/* ── 장면 전환 ───────────────────────────────────────────── */
function setScene(n) {
  if (!root || activeScene === n) return;
  root.querySelectorAll('.mpi-scene').forEach((s) => {
    s.classList.toggle('is-on', Number(s.dataset.sc) === n);
  });
  const no = q('#mpiNo');
  if (no) no.textContent = '0' + n;
  root.dataset.scene = String(n);
  activeScene = n;
}

function paintProgress(t) {
  const p = Math.max(0, Math.min(1, t / INTRO_DURATION));
  const fill = q('#mpiFill');
  if (fill) fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  const bar = q('.mpi-bar');
  if (bar) bar.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  const secEl = q('#mpiSec');
  const tenths = Math.floor((Math.min(t, INTRO_DURATION) / 1000) * 10 + 0.0001);
  if (secEl && tenths !== lastSec) {
    lastSec = tenths;
    secEl.textContent = (tenths / 10).toFixed(1) + 's';
  }
}

function paintCounters(t) {
  const k = Math.max(0, Math.min(1, (t - COUNT_START) / COUNT_MS));
  const e = 1 - Math.pow(1 - k, 3);          /* ease-out cubic */
  root.querySelectorAll('.mpi-num').forEach((el) => {
    const to = Number(el.dataset.to) || 0;
    const v = Math.round(to * e);
    const txt = String(v);
    if (el.textContent !== txt) el.textContent = txt;
  });
}

function frame(now) {
  if (!root) return;
  const t = Math.max(0, Math.min(INTRO_DURATION, now - startAt));

  /* 현재 장면(마지막으로 시작된 장면) */
  let cur = 1;
  for (const sc of INTRO_SCENES) { if (t >= sc.start) cur = sc.n; }
  setScene(cur);

  paintProgress(t);
  if (cur === 3) paintCounters(t);

  if (t >= INTRO_DURATION - FADE_MS && !root.classList.contains('mpi-out')) root.classList.add('mpi-out');
  if (t >= INTRO_DURATION) { endIntro(false); return; }
  rafId = requestAnimationFrame(frame);
}

/* ── 재생 / 건너뛰기 ─────────────────────────────────────── */
function play(opts) {
  const o = opts || {};
  const forced = !!o.force;
  if (root) return true;                       /* 이미 재생 중 */
  if (!forced && sessionSeen()) return false;  /* 이 탭에서 이미 봤다 */
  if (!document.body) return false;

  /* 움직임 최소화 환경: 자동 재생은 즉시 건너뛰기, 강제 재생만 짧은 정지 화면 */
  if (prefersReduced()) {
    if (!forced) { markSeen(); return false; }
    if (!build()) return false;
    setScene(4);
    paintProgress(INTRO_DURATION);
    lastSec = 100;
    const secEl = q('#mpiSec');
    if (secEl) secEl.textContent = '10.0s';
    reducedTimer = setTimeout(() => {
      if (root) root.classList.add('mpi-out');
      reducedClose = setTimeout(() => { endIntro(false); }, 260);
    }, 650);
    return true;
  }

  if (!build()) return false;
  setScene(1);
  paintProgress(0);
  startAt = performance.now();
  rafId = requestAnimationFrame(frame);
  return true;
}

function skipIntro(byUser) {
  if (!root) return false;
  endIntro(byUser !== false);
  return true;
}

/* ── 푸터 「🎬 인트로 다시 보기」 버튼 ────────────────────── */
function bindReplay() {
  const btn = document.getElementById('btnReplayIntro');
  if (!btn || btn.dataset.introBound === '1') return;
  btn.dataset.introBound = '1';
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    play({ force: true });
  });
}

/* ── 공개 API (검수·자동화용) ────────────────────────────── */
try {
  window.__mpIntro = {
    duration: INTRO_DURATION,
    seenKey: INTRO_SEEN_KEY,
    scenes: INTRO_SCENES.map((s) => ({ n: s.n, start: s.start, end: s.end })),
    play: (opts) => play(Object.assign({ force: true }, opts || {})),
    skip: (byUser) => skipIntro(byUser !== false),
    isPlaying: () => !!root,
    elapsed: () => (root && startAt ? Math.round(performance.now() - startAt) : null),
    seen: () => sessionSeen(),
    reset: () => { try { sessionStorage.removeItem(INTRO_SEEN_KEY); } catch (e) { /* 무시 */ } },
    currentScene: () => activeScene
  };
} catch (e) { /* 무시 */ }

/* ── 자동 시작 ───────────────────────────────────────────── */
function autoBoot() {
  bindReplay();
  const p = query();
  const force = p.get('intro') === '1';
  if (p.get('adm') === '1' && !force) return;      /* 관리자(?adm=1) 진입은 가리지 않는다 */
  if (location.hash === '#admin' && !force) return; /* v3.7.2 — 독립 admin.html 인증 후 넘어온 관리자 패널(#admin)도 바로 연다 */
  if (p.get('vip') === '1' && !force) return;      /* v3.7.2 — 지인(VIP) 전용 링크(?vip=1)는 인트로 없이 바로 지인 화면 */
  if (p.get('reset_token') && !force) return;      /* 비밀번호 재설정 링크도 바로 */
  play({ force });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoBoot, { once: true });
else autoBoot();

export { play as playIntro, skipIntro };
