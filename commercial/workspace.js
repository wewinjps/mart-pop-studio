/* ============================================================
 * 마트팝 프로 — 내 작업실 서버 동기화 (2026-12-17 · #46432)
 *
 * 캡틴처럼 계정마다 자기 것만 서버에 남는다.
 *   · 마트명 · 내 품목 목록 · POP 설정(현재 작업) · 초안 · 최근 작업 내역
 *   · 저장 위치는 서버(donjul-api /api/martpop/workspace*)이고 계정 id 로만 나뉜다.
 *   · 브라우저에는 로그인 토큰만 둔다. POP 설정은 계정별로 서버에서 다시 불러온다.
 *
 * 지키는 선
 *   · 로그아웃·계정 전환 시 화면 상태를 즉시 비우고 새로 시작한다(남의 작업이 비치지 않게).
 *   · 다른 계정 토큰으로는 서버가 404/401 을 준다 — 화면은 그 응답을 그대로 따른다.
 *   · 입력이 멈추면 1.5초 뒤 저장, 저장 중에는 문구로 알린다.
 * ============================================================ */
/* 2026-12-30 임시 백엔드(Railway Trial·0원) — 2027-01-01 Render 복귀 시 원복: https://donjul-api.onrender.com */
const API = 'https://donjul-scanner-api-production-2cbc4933.up.railway.app';
const TOKEN_KEY = 'mps.token';
const SAVE_DELAY = 1500;
const TICK = 1800;

const qs = (s) => document.querySelector(s);
const token = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
const clearToken = () => { try { localStorage.removeItem(TOKEN_KEY); } catch {} };

let me = null;
let ws = null;              // 서버 작업실(마지막으로 받은 것)
let loadedFor = '';         // 이 화면이 어느 계정의 작업실을 열었는지
let lastJson = '';          // 마지막으로 서버에 보낸/받은 스냅샷
let saveTimer = 0;
let saving = false;
let tickTimer = 0;
let autosaveOn = false;

async function api(path, opt = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token()) headers.Authorization = 'Bearer ' + token();
  const res = await fetch(API + path, {
    method: opt.method || 'GET', headers, cache: 'no-store',
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch {}
  return { status: res.status, ok: res.ok && data && data.ok !== false, data };
}

const bridge = () => window.__mpstudio || null;
const signedIn = () => !!token();

function setStatus(text, kind = '') {
  const el = qs('#mpWsStatus');
  if (!el) return;
  el.textContent = text;
  el.dataset.kind = kind;
}

/* ── 계정 진입 ─────────────────────────────────────────── */
async function enterMyWorkspace(info) {
  const b = bridge();
  if (!b) return false;
  /* v3.3 — 승인 마트(vip) 여부까지 알아야 하므로 계정 정보가 부족하면 서버 /account/me 로 확인한다 */
  me = (info && info.username && info.plan) ? info : (await api('/api/martpop/account/me')).data;
  if (!me || !me.username) { signedIn() && setStatus('계정을 확인하지 못했습니다.', 'err'); return false; }
  const r = await api('/api/martpop/workspace');
  if (r.status === 401) { clearToken(); setStatus('로그인이 풀렸습니다. 다시 로그인해 주세요.', 'err'); return false; }
  ws = (r.data && r.data.workspace) ? r.data.workspace : {};
  loadedFor = me.username;
  await b.enterAccount({ username: me.username, workspace: ws, plan: me.plan || '',
    vip: !!(me.vip === true || me.unlimited === true || String(me.plan || '').toLowerCase() === 'vip'),
    vip_mart: me.vip_mart || me.mart_name || '' });
  lastJson = JSON.stringify(snapshotBody());
  renderWorkspaceUi();
  startAutosave();
  setStatus('서버에 연결됨 · ' + me.username + (ws && ws.updated ? ' · ' + String(ws.updated).slice(0, 16).replace('T', ' ') : ''), 'ok');
  return true;
}

/* ── 스냅샷/저장 ───────────────────────────────────────── */
function snapshotBody() {
  const b = bridge();
  const s = b && b.snapshot ? b.snapshot() : null;
  if (!s || !s.pop) return null;
  return {
    workspace: {
      mart: s.mart || '',
      items: s.items || [],
      pop: s.pop,
      photo: s.photo || {},
    },
  };
}

function scheduleSave(delay = SAVE_DELAY) {
  if (!autosaveOn || !signedIn()) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, delay);
}

async function saveNow() {
  const body = snapshotBody();
  if (!body || saving || !signedIn()) return;
  const json = JSON.stringify(body);
  if (json === lastJson) { setStatus('서버에 저장됨', 'ok'); return; }
  saving = true;
  setStatus('저장 중…');
  try {
    const r = await api('/api/martpop/workspace/save', { method: 'POST', body });
    if (r.ok) {
      lastJson = json;
      setStatus('서버에 저장됨 · ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }), 'ok');
    } else if (r.status === 401) {
      clearToken(); autosaveOn = false;
      setStatus('로그인이 풀려 저장을 멈췄습니다. 다시 로그인해 주세요.', 'err');
    } else {
      setStatus((r.data && r.data.error) || '저장하지 못했습니다. 잠시 뒤 다시 시도합니다.', 'err');
    }
  } catch (e) {
    setStatus('서버에 닿지 못했습니다. 연결되면 다시 저장합니다.', 'err');
  } finally {
    saving = false;
  }
}

function startAutosave() {
  if (autosaveOn) return;
  autosaveOn = true;
  clearInterval(tickTimer);
  tickTimer = setInterval(() => {
    const b = bridge();
    if (!b || !b.isStudio || !b.isStudio() || document.hidden) return;
    const body = snapshotBody();
    if (!body) return;
    const json = JSON.stringify(body);
    if (json !== lastJson) scheduleSave();
  }, TICK);
}

function stopAutosave() {
  autosaveOn = false;
  clearInterval(tickTimer);
  clearTimeout(saveTimer);
}

/* ── 내 품목 ───────────────────────────────────────────── */
function renderMyItems() {
  const box = qs('#mpMyItems');
  if (!box) return;
  box.textContent = '';
  const b = bridge();
  const list = (b && b.snapshot ? b.snapshot().items : []) || [];
  if (!signedIn()) {
    box.appendChild(note('로그인하면 내가 쓴 품목이 서버에 남습니다.'));
    return;
  }
  if (!list.length) { box.appendChild(note('아직 담은 품목이 없습니다. 품목 칩을 누르거나 AI 일괄 정리로 담아 보세요.')); return; }
  list.forEach((it) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'mp-item';
    const nm = document.createElement('b'); nm.textContent = it.name;
    const pr = document.createElement('span');
    pr.textContent = [it.spec, it.sale ? Number(it.sale).toLocaleString('ko-KR') + '원' : ''].filter(Boolean).join(' · ');
    row.appendChild(nm); row.appendChild(pr);
    row.addEventListener('click', async () => {
      if (b && b.applyItem) { await b.applyItem(it); scheduleSave(300); toastMain(it.name + '을(를) 작업실에 넣었습니다.'); }
    });
    box.appendChild(row);
  });
}

/* ── 초안(스냅샷) ──────────────────────────────────────── */
function renderDrafts() {
  const box = qs('#mpDrafts');
  if (!box) return;
  box.textContent = '';
  const drafts = (ws && Array.isArray(ws.drafts)) ? ws.drafts : [];
  const cnt = qs('#mpDraftCount');
  if (cnt) cnt.textContent = drafts.length + ' / 20';
  if (!signedIn()) { box.appendChild(note('로그인하면 초안을 서버에 보관합니다.')); return; }
  if (!drafts.length) { box.appendChild(note('아직 초안이 없습니다. 지금 POP를 초안으로 남겨 두면 다른 기기에서도 불러옵니다.')); return; }
  drafts.forEach((d) => {
    const card = document.createElement('div');
    card.className = 'mp-draft';
    const meta = document.createElement('div');
    meta.className = 'm';
    const nm = document.createElement('b'); nm.textContent = d.name || '초안';
    const dt = document.createElement('i');
    dt.textContent = [d.pop && d.pop.item, String(d.created || '').slice(0, 10)].filter(Boolean).join(' · ');
    meta.appendChild(nm); meta.appendChild(dt);
    card.appendChild(meta);
    const load = document.createElement('button'); load.type = 'button'; load.textContent = '불러오기';
    load.addEventListener('click', async () => {
      const b = bridge();
      if (b && b.applyPop && d.pop) {
        await b.applyPop(d.pop);
        scheduleSave(300);
        toastMain('초안을 불러왔습니다.');
      }
    });
    const del = document.createElement('button'); del.type = 'button'; del.textContent = '삭제';
    del.addEventListener('click', async () => {
      const r = await api('/api/martpop/workspace/draft/delete', { method: 'POST', body: { id: d.id } });
      if (r.ok) { ws = { ...(ws || {}), drafts: r.data.drafts || [] }; renderDrafts(); toastMain('초안을 지웠습니다.'); }
      else toastMain((r.data && r.data.error) || '지우지 못했습니다.');
    });
    card.appendChild(load); card.appendChild(del);
    box.appendChild(card);
  });
}

async function saveDraftNow() {
  const b = bridge();
  if (!b || !b.getPop) return;
  const pop = b.getPop();
  if (!pop) return;
  const name = (pop.item || 'POP') + ' ' + new Date().toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' });
  const r = await api('/api/martpop/workspace/draft', { method: 'POST', body: { name, pop } });
  if (r.ok) {
    ws = { ...(ws || {}), drafts: r.data.drafts || [] };
    renderDrafts();
    toastMain('초안으로 저장했습니다.');
    addHistory('draft', name + ' 초안 저장');
  } else {
    toastMain((r.data && r.data.error) || '초안을 저장하지 못했습니다.');
  }
}

/* ── 최근 작업 내역 ────────────────────────────────────── */
function renderRecents() {
  const box = qs('#mpRecents');
  if (!box) return;
  box.textContent = '';
  const rows = (ws && Array.isArray(ws.recents)) ? ws.recents : [];
  if (!signedIn()) { box.appendChild(note('로그인하면 최근 작업이 서버에 남습니다.')); return; }
  if (!rows.length) { box.appendChild(note('아직 기록이 없습니다. 저장할 때마다 여기에 쌓입니다.')); return; }
  rows.slice(0, 12).forEach((r) => {
    const li = document.createElement('div');
    li.className = 'mp-recent';
    const t = document.createElement('i');
    t.textContent = String(r.t || '').slice(5, 16).replace('T', ' ');
    const s = document.createElement('span');
    s.textContent = r.title || r.kind || '';
    li.appendChild(t); li.appendChild(s);
    box.appendChild(li);
  });
}

async function addHistory(kind, title) {
  if (!signedIn()) return;
  try {
    const r = await api('/api/martpop/workspace/history', { method: 'POST', body: { kind, title } });
    if (r.ok) { ws = { ...(ws || {}), recents: r.data.recents || [] }; renderRecents(); }
  } catch {}
}

/* ── 공통 ──────────────────────────────────────────────── */
function note(text) {
  const p = document.createElement('p');
  p.className = 'mp-ws-note';
  p.textContent = text;
  return p;
}

function toastMain(text) {
  const b = bridge();
  if (b && b.toast) b.toast(text);
}

function renderWorkspaceUi() {
  const panel = qs('#mpWorkspace');
  if (panel) panel.dataset.signed = signedIn() ? '1' : '0';
  const who = qs('#mpWsWho');
  if (who) {
    if (!me || !me.username) who.textContent = '로그인 전';
    else {
      const g = (window.__mpsGate && typeof window.__mpsGate.state === 'function') ? window.__mpsGate.state() : null;
      if (g && g.vip) who.textContent = (g.vipMart || me.vip_mart || me.mart_name || me.username) + ' · 승인 마트';
      else if (g && g.stage === 'active') who.textContent = me.username + ' · ' + (g.paid ? '유료 플랜' : '무료 플랜');
      else if (g && g.locked) who.textContent = me.username + ' · 무료 체험 종료';
      else who.textContent = me.username + ' · 체험 D-' + (me.trial_days_left != null ? me.trial_days_left : 90);
    }
  }
  renderMyItems(); renderDrafts(); renderRecents();
}

/* ── 로그아웃·계정 전환 ────────────────────────────────── */
function purgeAndLeave(message) {
  stopAutosave();
  clearToken();
  me = null; ws = null; loadedFor = ''; lastJson = '';
  try { sessionStorage.setItem('mps.notice', message || '로그아웃했습니다.'); } catch {}
  try { localStorage.removeItem('mps.ws.cache'); } catch {}
  location.reload();
}

async function signOut() {
  try { await api('/api/martpop/account/logout', { method: 'POST' }); } catch {}
  purgeAndLeave('로그아웃했습니다. 이 기기에서 내 작업실이 지워졌습니다.');
}

/* ── 시작 ──────────────────────────────────────────────── */
function wire() {
  const saveBtn = qs('#mpDraftSave');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    if (!signedIn()) return openSignup();
    saveDraftNow();
  });
  const loginBtn = qs('#mpWsLogin');
  if (loginBtn) loginBtn.addEventListener('click', () => openSignup());
  const flush = qs('#mpWsFlush');
  if (flush) flush.addEventListener('click', () => { saveNow(); toastMain('지금 저장했습니다.'); });

  window.addEventListener('mps:pop-saved', (e) => {
    const d = (e && e.detail) || {};
    addHistory('pop', d.title || 'POP 저장');
    scheduleSave(200);
  });
  window.addEventListener('mps:pop-changed', () => scheduleSave());
  window.addEventListener('mps:items-changed', () => { renderMyItems(); scheduleSave(); });
  window.addEventListener('mps:signout', () => signOut());
  window.addEventListener('mps:billing', () => renderWorkspaceUi());
  window.addEventListener('mps:auth', (e) => {
    const d = (e && e.detail) || {};
    if (d.username && loadedFor && d.username !== loadedFor) {
      // 다른 계정으로 로그인했다 — 이전 계정 화면을 완전히 버리고 새로 시작한다
      purgeAndLeave('다른 계정으로 로그인했습니다. 새 작업실을 엽니다.');
      return;
    }
    if (d.username) enterMyWorkspace({ username: d.username });
  });
  window.addEventListener('storage', (e) => {
    if (e && e.key === TOKEN_KEY) location.reload();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && signedIn()) scheduleSave(400); });
  window.addEventListener('pagehide', () => {
    const b = snapshotBody();
    if (!signedIn() || !b) return;
    try {
      fetch(API + '/api/martpop/workspace/save', {
        method: 'POST', keepalive: true, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
        body: JSON.stringify(b),
      });
    } catch {}
  });
  renderWorkspaceUi();
}

function openSignup() {
  if (typeof window.__mpOpenAuth === 'function') window.__mpOpenAuth('signup');
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}

function boot() {
  wire();
  let notice = '';
  try { notice = sessionStorage.getItem('mps.notice') || ''; sessionStorage.removeItem('mps.notice'); } catch {}
  if (notice) setTimeout(() => toastMain(notice), 700);
  // app.js 가 로그인/자동 입장을 끝낸 뒤에 계정 작업실을 연다
  if (!token()) return;
  const go = () => { if (token() && !loadedFor) enterMyWorkspace(); };
  window.addEventListener('mps:booted', go, { once: true });
  setTimeout(go, 2500);            // 이벤트가 오지 않아도 한 번은 시도
}

document.addEventListener('DOMContentLoaded', boot);

export { enterMyWorkspace, signOut, saveDraftNow };
