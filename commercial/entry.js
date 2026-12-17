/* ============================================================
 * 마트팝 프로 — 외부 업체(검은망고 등) 유입 · 웹+폰앱 동시 안내 (2026-12-17 · #46469)
 *
 * 하는 일
 *   · ?ref=mangomarket 같은 유입 표시를 기억하고, 첫 화면에 "웹으로 쓰기 / 폰 앱 설치" 두 길을 보여 준다.
 *   · PWA 설치(beforeinstallprompt)를 잡아 두었다가 그 자리에서 띄운다(iOS 등은 메뉴 안내).
 *   · 외부 앱의 웹뷰에서도 동작한다: 로그인은 토큰(localStorage)으로만, 결제·팝업 의존 없음.
 * ============================================================ */
const REF = (new URLSearchParams(location.search).get('ref') || '').slice(0, 32);
const KNOWN = {
  mangomarket: { name: '검은망고', color: '#1A1A1A' },
};
let deferred = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e;
  const b = document.getElementById('mpInstallBtn');
  if (b) b.hidden = false;
});

function storedRef() {
  try { return REF || localStorage.getItem('mps.ref') || ''; } catch { return REF; }
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

async function install() {
  if (deferred) {
    deferred.prompt();
    try { await deferred.userChoice; } catch (e) { /* 무시 */ }
    deferred = null;
    return;
  }
  // 설치 프롬프트가 없는 브라우저(iOS 사파리·일부 웹뷰) — 방법만 정직하게 알려 준다
  const box = document.getElementById('mpInstallTip');
  if (box) {
    box.hidden = false;
    box.textContent = /iPhone|iPad|iPod/i.test(navigator.userAgent)
      ? '아이폰: 사파리 하단 공유 → 「홈 화면에 추가」를 누르면 앱처럼 열립니다.'
      : '브라우저 메뉴(⋮) → 「앱 설치」 또는 「홈 화면에 추가」를 누르면 앱처럼 열립니다.';
  }
}

function card() {
  const host = document.getElementById('screenLogin');
  if (!host || !storedRef()) return;
  const ref = storedRef();
  const k = KNOWN[ref] || { name: ref, color: '#E11D2E' };
  if (document.getElementById('mpRefCard')) return;
  const box = el('div');
  box.id = 'mpRefCard';
  const h = el('b', null, k.name + '에서 오셨네요');
  const p = el('span', null, '웹에서 바로 쓰셔도 되고, 폰에 앱으로 설치하면 매장에서 팝업처럼 열립니다. 계정 하나로 폰과 PC가 같은 작업실을 씁니다.');
  const row = el('div', 'r');
  const web = el('button', 'go', '💻 웹으로 바로 쓰기');
  web.type = 'button';
  web.onclick = () => { box.remove(); const m = document.getElementById('martName'); if (m) m.focus(); };
  const app = el('button', 'app', '📱 폰 앱으로 설치');
  app.type = 'button';
  app.id = 'mpInstallBtn';
  app.onclick = install;
  row.appendChild(web); row.appendChild(app);
  box.appendChild(h); box.appendChild(p); box.appendChild(row);
  const tip = el('small');
  tip.id = 'mpInstallTip';
  tip.hidden = true;
  box.appendChild(tip);
  const cardEl = host.querySelector('.form-card');
  if (cardEl) cardEl.insertBefore(box, cardEl.firstChild);
  else host.insertBefore(box, host.firstChild);
  if (deferred) app.hidden = false;
}

function boot() {
  if (REF) { try { localStorage.setItem('mps.ref', REF); } catch (e) { /* 무시 */ } }
  card();
  const btn = document.getElementById('btnInstallTop');
  if (btn) btn.addEventListener('click', install);
}

document.addEventListener('DOMContentLoaded', boot);
window.addEventListener('appinstalled', () => {
  const box = document.getElementById('mpRefCard');
  if (box) box.remove();
});
