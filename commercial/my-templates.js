/* ============================================================
 * 마트팝 프로 — 📁 내 틀 저장함 (2026-12-31 v3.7)
 *
 *   내가 쓰던 POP('틀' + 글자 크기·위치 + 스티커 + 배색 + 무지틀 설정) 통째로
 *   이름을 붙여 내 계정에 저장하고, 어느 기기에서든 다시 불러온다.
 *
 *   저장처: 서버 captain_docs 키 martpop:tpl:<account_id> (/api/martpop/templates*)
 *     GET    /api/martpop/templates        내 틀 목록(최대 30개)
 *     POST   /api/martpop/templates        새 틀 저장 {name, pop, thumb}
 *     PUT    /api/martpop/templates/<id>   기존 틀 덮어 저장 · 이름변경
 *     DELETE /api/martpop/templates/<id>   삭제
 *     · 계정(account_id)별로 완전히 격리 — 남의 틀은 목록 0건 · 남의 id 404
 *     · 로그인 토큰은 localStorage['mps.token'] (상용 회원·지인 승인 마트 공통)
 *     · 미로그인 시 로컬 폴백 없음 — 로그인 안내만 보여 준다
 *
 *   동작 규칙(v3.7 · #84284)
 *     · 현재 열린 틀이 이미 내 틀 저장함의 기존 틀(tpl_id)이면 [저장]을 눌렀을 때
 *       바로 덮어쓰지 않고 선택 창을 띄운다 —
 *       「기존 틀에 덮어 저장할까요? 아니면 다른 이름으로 저장할까요?」
 *       [덮어 저장] · [다른 이름으로 저장] · [취소]
 *     · 새 틀(저장 전)이거나 [다른 이름으로 저장]을 누르면 항상 새 이름을 입력받아
 *       새 tpl_id로 추가 저장한다(기존 틀 보존 → 두 개로 보관).
 *     · 삭제는 1회 확인 — 「이 틀을 삭제할까요?」 [삭제] · [취소]
 *
 *   안전: 서버가 준 문자열은 textContent 로만 넣는다(XSS 0). 썸네일은 지금 캔버스를
 *        112×149 JPEG 로 줄여 만든다(작은 base64 · 서버는 JPEG data URL 만 받는다).
 * ============================================================ */
const API = 'https://donjul-api.onrender.com';
const TOKEN_KEY = 'mps.token';
const MAX_TPL = 30;
const STRIP_MAX = 8;
const THUMB_MAX_CHARS = 24000;

const $ = (id) => document.getElementById(id);
const qs = (s) => document.querySelector(s);
const token = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
const bridge = () => window.__mpstudio || null;

let items = [];
let loaded = false;
let loading = false;
let currentTplId = null;      // 지금 편집 중인 '내 틀' id (불러왔거나 방금 저장한 틀)
let modalEl = null;
let modalMode = '';           // 'list' | 'choice' | 'name' | 'delete'
let modalMsg = '';
let nameCtx = null;           // { title, sub, value, onOk }
let choiceTpl = null;
let deleteTpl = null;

function toast(text) { const b = bridge(); if (b && b.toast) b.toast(text); }
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function fmtDate(iso) { return String(iso || '').slice(0, 10); }

async function api(path, opt = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token()) headers.Authorization = 'Bearer ' + token();
  const res = await fetch(API + path, {
    method: opt.method || 'GET', headers, cache: 'no-store',
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* 무시 */ }
  return { status: res.status, ok: res.ok && data && data.ok !== false, data };
}

function openLogin() {
  if (typeof window.__mpOpenAuth === 'function') { window.__mpOpenAuth('login'); return; }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── 썸네일 (지금 캔버스 → 112×149 JPEG) ─────────────────── */
function snapshotThumb() {
  try {
    const b = bridge();
    const cv = (b && b.canvas) ? b.canvas() : $('popCanvas');
    if (!cv || !cv.width || !cv.height) return '';
    const off = document.createElement('canvas');
    off.width = 112; off.height = 149;
    const x = off.getContext('2d');
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, off.width, off.height);
    x.drawImage(cv, 0, 0, off.width, off.height);
    let url = off.toDataURL('image/jpeg', 0.6);
    if (url.length > THUMB_MAX_CHARS) url = off.toDataURL('image/jpeg', 0.45);
    if (url.length > THUMB_MAX_CHARS) url = off.toDataURL('image/jpeg', 0.35);
    return url.length <= THUMB_MAX_CHARS ? url : '';
  } catch (e) { return ''; }
}

function thumbNode(t, w) {
  if (t && t.thumb) {
    const img = document.createElement('img');
    img.src = t.thumb; img.alt = ''; img.loading = 'lazy';
    return img;
  }
  const c = document.createElement('canvas');
  c.width = w || 112; c.height = Math.round((w || 112) * 149 / 112);
  try {
    const x = c.getContext('2d');
    x.fillStyle = '#F4F0E9'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#7A7268'; x.font = '800 ' + Math.round(c.width * 0.22) + 'px sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('POP', c.width / 2, c.height / 2);
  } catch (e) { /* 무시 */ }
  return c;
}

/* ── 목록 ─────────────────────────────────────────────────── */
async function loadList(quiet) {
  if (!token()) { items = []; loaded = false; renderStrip(); renderModal(); return false; }
  if (loading) return false;
  loading = true;
  try {
    const r = await api('/api/martpop/templates');
    if (r.status === 401) { items = []; loaded = false; }
    else if (r.ok && r.data) { items = Array.isArray(r.data.templates) ? r.data.templates : []; loaded = true; }
    else if (!quiet) toast((r.data && r.data.error) || '내 틀 목록을 불러오지 못했습니다.');
  } catch (e) {
    if (!quiet) toast('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally { loading = false; }
  renderStrip();
  renderModal();
  return loaded;
}

function currentTpl() { return currentTplId ? items.find((t) => t.id === currentTplId) || null : null; }

/* ── 틀 불러오기 ──────────────────────────────────────────── */
async function applyTemplate(t) {
  const b = bridge();
  if (!b || !b.applyPop) { toast('POP 스튜디오에서 불러올 수 있습니다.'); return false; }
  if (!t || !t.pop) { toast('이 틀에는 불러올 POP 설정이 없습니다.'); return false; }
  try {
    await b.applyPop(t.pop);
    currentTplId = t.id;
    closeModal();
    renderStrip();
    toast('「' + t.name + '」 내 틀을 불러왔습니다.');
    const paper = qs('.paper');
    if (paper) paper.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  } catch (e) { toast('틀을 불러오지 못했습니다.'); return false; }
}

/* ── 저장 흐름 ────────────────────────────────────────────── */
function defaultName(pop) {
  const b = bridge();
  let mart = '';
  try { mart = (b && b.snapshot ? (b.snapshot().mart || '') : '').trim(); } catch (e) { /* 무시 */ }
  const item = (pop && pop.item) ? String(pop.item) : 'POP';
  return cleanName(((mart ? mart + ' ' : '') + item + ' 틀').slice(0, 24));
}
function cleanName(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 24); }

function saveCurrent() {
  if (!token()) { toast('로그인하면 내 틀 저장함을 쓸 수 있습니다.'); openLogin(); return; }
  const b = bridge();
  const pop = b && b.getPop ? b.getPop() : null;
  if (!pop) { toast('먼저 POP 스튜디오에서 틀을 골라 주세요.'); return; }
  const cur = currentTpl();
  if (cur) { choiceTpl = cur; openChoiceModal(); return; }
  openNameModal({
    title: '📁 내 틀로 저장',
    sub: '새 틀 이름을 정하면 내 계정의 내 틀 저장함에 새로 보관합니다(최대 ' + MAX_TPL + '개).',
    value: defaultName(pop),
    onOk: (name) => createNew(name, pop),
  });
}

function saveAsNew() {
  if (!token()) { toast('로그인하면 내 틀 저장함을 쓸 수 있습니다.'); openLogin(); return; }
  const b = bridge();
  const pop = b && b.getPop ? b.getPop() : null;
  if (!pop) { toast('먼저 POP 스튜디오에서 틀을 골라 주세요.'); return; }
  const cur = currentTpl();
  let sug = cur ? cleanName(cur.name + ' (복사)') : defaultName(pop);
  if (cur && sug === cur.name) sug = cleanName(cur.name + ' 2');
  openNameModal({
    title: '📁 다른 이름으로 저장',
    sub: '새 이름으로 하나 더 보관합니다 — 기존 틀은 그대로 남습니다.',
    value: sug,
    onOk: (name) => createNew(name, pop),
  });
}

async function createNew(name, pop) {
  const thumb = snapshotThumb();
  const body = { name, pop, overwrite: false };
  if (thumb) body.thumb = thumb;
  const r = await api('/api/martpop/templates', { method: 'POST', body });
  if (r.status === 201 || (r.status === 200 && r.data && r.data.id)) {
    const t = r.data.template || { id: r.data.id, name, pop, thumb, updated: new Date().toISOString() };
    items = [t].concat(items.filter((x) => x.id !== t.id));
    currentTplId = t.id;
    closeModal();
    renderStrip();
    toast('📁 「' + t.name + '」 내 틀로 저장했습니다.');
    return true;
  }
  return { error: (r.data && r.data.error) || '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
}

async function overwriteCurrent() {
  const t = choiceTpl || currentTpl();
  const b = bridge();
  const pop = b && b.getPop ? b.getPop() : null;
  if (!t || !pop) { closeModal(); return; }
  const thumb = snapshotThumb();
  const body = { pop };
  if (thumb) body.thumb = thumb;
  const r = await api('/api/martpop/templates/' + encodeURIComponent(t.id), { method: 'PUT', body });
  if (r.ok && r.data) {
    const nt = r.data.template || Object.assign({}, t, body);
    items = items.map((x) => (x.id === t.id ? nt : x));
    currentTplId = t.id;
    closeModal();
    renderStrip();
    toast('📁 「' + t.name + '」 틀에 덮어 저장했습니다.');
    return;
  }
  if (r.status === 404) { items = items.filter((x) => x.id !== t.id); if (currentTplId === t.id) currentTplId = null; closeModal(); renderStrip(); toast('틀을 찾을 수 없습니다. 목록을 새로 불러옵니다.'); loadList(true); return; }
  modalMsg = (r.data && r.data.error) || '덮어 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.';
  renderModal();
}

/* ── 삭제 흐름 — 1회 확인 ─────────────────────────────────── */
function askDelete(t) {
  deleteTpl = t;
  modalMsg = '';
  openDeleteModal();
}

async function doDelete() {
  const t = deleteTpl;
  if (!t) { closeModal(); return; }
  const r = await api('/api/martpop/templates/' + encodeURIComponent(t.id), { method: 'DELETE' });
  if (r.ok || r.status === 404) {
    items = items.filter((x) => x.id !== t.id);
    if (currentTplId === t.id) currentTplId = null;
    closeModal();
    renderStrip();
    toast('📁 「' + t.name + '」 틀을 삭제했습니다.');
  } else {
    modalMsg = (r.data && r.data.error) || '삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    renderModal();
  }
}

/* ── 1면 진입 띠 (#tplPanel 상단) ────────────────────────── */
function renderStrip() {
  const box = $('myTplStrip');
  if (!box) return;
  box.textContent = '';
  const head = el('span', 'mtl');
  head.appendChild(document.createTextNode('📁 내 틀 저장함 '));
  const cnt = el('small', null, token() ? (loaded ? items.length + ' / ' + MAX_TPL : '…') : '로그인 후');
  head.appendChild(cnt);
  box.appendChild(head);

  if (!token()) {
    const msg = el('span', 'myTpl-empty', '로그인하면 내가 쓰던 틀(글자 위치·스티커·배색까지)을 계정에 보관하고 어느 기기에서도 그대로 불러옵니다.');
    box.appendChild(msg);
    const btn = el('button', 'btn btn-sm btn-ghost', '🔑 로그인');
    btn.type = 'button'; btn.id = 'myTplLogin';
    btn.onclick = openLogin;
    box.appendChild(btn);
    /* v3.7.5 — 로그인 전에도 「📁 지금 틀 저장」 자리를 항상 보여 준다 (누르면 로그인 안내) */
    const sbtn = el('button', 'btn btn-sm btn-dark myTpl-strip-save', '📁 지금 틀 저장');
    sbtn.type = 'button'; sbtn.id = 'myTplStripSave';
    sbtn.title = '로그인하면 지금 고른 틀을 내 틀 저장함에 저장';
    sbtn.onclick = saveCurrent;
    box.appendChild(sbtn);
    return;
  }
  if (!loaded && loading) {
    box.appendChild(el('span', 'myTpl-empty', '내 틀 목록을 불러오는 중…'));
    const sbtn0 = el('button', 'btn btn-sm btn-dark myTpl-strip-save', '📁 지금 틀 저장');
    sbtn0.type = 'button'; sbtn0.id = 'myTplStripSave';
    sbtn0.onclick = saveCurrent;
    box.appendChild(sbtn0);
    return;
  }
  if (!items.length) {
    const msg = el('span', 'myTpl-empty', '아직 저장한 틀이 없습니다. 지금 고른 틀을 내 틀로 저장해 보세요.');
    box.appendChild(msg);
    const btn = el('button', 'btn btn-sm btn-dark', '📁 지금 고른 틀 저장');
    btn.type = 'button'; btn.id = 'myTplStripSave';
    btn.onclick = saveCurrent;
    box.appendChild(btn);
    return;
  }
  const cards = el('div', 'myTpl-cards');
  items.slice(0, STRIP_MAX).forEach((t) => cards.appendChild(stripCard(t)));
  box.appendChild(cards);
  /* v3.7.5 — 이미 저장된 틀이 있어도 「📁 지금 틀 저장」 버튼을 항상 노출 (전체 보기 바로 옴) */
  const save = el('button', 'btn btn-sm btn-dark myTpl-strip-save', '📁 지금 틀 저장');
  save.type = 'button'; save.id = 'myTplStripSave';
  save.title = '지금 작업실의 틀·글자 위치·스티커·배색을 내 틀 저장함에 저장';
  save.onclick = saveCurrent;
  box.appendChild(save);
  const more = el('button', 'btn btn-sm btn-dark', '전체 보기 (' + items.length + ')');
  more.type = 'button'; more.id = 'myTplStripAll';
  more.onclick = openListModal;
  box.appendChild(more);
}

function stripCard(t) {
  const card = el('div', 'myTpl-card');
  card.dataset.tplId = t.id;
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.title = t.name + ' — 눌러서 불러오기';
  if (currentTplId === t.id) card.style.borderColor = '#E11D2E';
  card.appendChild(thumbNode(t, 112));
  card.appendChild(el('b', null, t.name));
  const x = el('button', 'x', '✕');
  x.type = 'button';
  x.title = '삭제';
  x.setAttribute('aria-label', t.name + ' 삭제');
  x.onclick = (e) => { e.stopPropagation(); askDelete(t); };
  card.appendChild(x);
  card.onclick = () => applyTemplate(t);
  card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); applyTemplate(t); } };
  return card;
}

/* ── 모달 ─────────────────────────────────────────────────── */
function ensureModal() {
  if (modalEl) return modalEl;
  const mask = el('div', 'myTpl-mask');
  mask.id = 'myTplModal';
  mask.setAttribute('role', 'dialog');
  mask.setAttribute('aria-modal', 'true');
  mask.setAttribute('aria-label', '내 틀 저장함');
  mask.addEventListener('click', (e) => {
    if (e.target === mask) { closeModal(); return; }
    const b = e.target.closest ? e.target.closest('[data-mtpl-act]') : null;
    if (!b) return;
    handleAct(b.getAttribute('data-mtpl-act'), b.getAttribute('data-tpl-id') || '');
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalEl) { e.preventDefault(); closeModal(); } });
  document.body.appendChild(mask);
  modalEl = mask;
  return modalEl;
}

function closeModal() {
  if (modalEl) { modalEl.remove(); modalEl = null; }
  document.body.style.overflow = '';
  modalMode = ''; modalMsg = ''; choiceTpl = null; deleteTpl = null; nameCtx = null;
}

function openListModal() { modalMode = 'list'; modalMsg = ''; renderModal(); if (token()) loadList(true); }
function openChoiceModal() { modalMode = 'choice'; modalMsg = ''; renderModal(); }
function openNameModal(ctx) { modalMode = 'name'; modalMsg = ''; nameCtx = ctx; renderModal(); }
function openDeleteModal() { modalMode = 'delete'; modalMsg = ''; renderModal(); }

function handleAct(act, id) {
  if (act === 'close') { closeModal(); return; }
  if (act === 'save-current') { closeModal(); saveCurrent(); return; }
  if (act === 'save-as-new') { closeModal(); saveAsNew(); return; }
  if (act === 'overwrite') { overwriteCurrent(); return; }
  if (act === 'delete-ok') { doDelete(); return; }
  const t = id ? items.find((x) => x.id === id) : null;
  if (act === 'apply') { if (t) applyTemplate(t); return; }
  if (act === 'delete') { if (t) askDelete(t); return; }
  if (act === 'rename') {
    if (!t) return;
    openNameModal({
      title: '✏️ 틀 이름 바꾸기',
      sub: '새 이름을 입력해 주세요(2~24자).',
      value: t.name,
      onOk: async (name) => {
        const r = await api('/api/martpop/templates/' + encodeURIComponent(t.id), { method: 'PUT', body: { name } });
        if (r.ok && r.data && r.data.template) {
          items = items.map((x) => (x.id === t.id ? r.data.template : x));
          closeModal(); renderStrip(); toast('틀 이름을 바꿨습니다.');
          return true;
        }
        return { error: (r.data && r.data.error) || '이름을 바꾸지 못했습니다.' };
      },
    });
    return;
  }
  if (act === 'name-ok') {
    const inp = modalEl ? modalEl.querySelector('#myTplNameIn') : null;
    const name = cleanName(inp ? inp.value : '');
    if (name.length < 2) { modalMsg = '틀 이름은 2~24자로 입력해 주세요.'; renderModal(); return; }
    if (!nameCtx) { closeModal(); return; }
    const ctx = nameCtx;
    modalMsg = '';
    Promise.resolve(ctx.onOk(name)).then((res) => {
      if (res === true) return;
      if (res && typeof res === 'object' && res.error) { modalMsg = res.error; renderModal(); }
    }).catch(() => { modalMsg = '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'; renderModal(); });
  }
}

function renderModal() {
  if (!modalMode) return;
  const mask = ensureModal();
  mask.textContent = '';
  const box = el('div', 'myTpl-box');
  mask.appendChild(box);
  const x = el('button', 'myTpl-close', '✕');
  x.type = 'button'; x.setAttribute('data-mtpl-act', 'close'); x.setAttribute('aria-label', '닫기');
  box.appendChild(x);

  if (modalMode === 'list') {
    box.appendChild(el('h2', null, '📁 내 틀 저장함'));
    box.appendChild(el('p', 'sub', '내가 저장한 틀 ' + items.length + ' / ' + MAX_TPL + ' · 누르면 작업실로 불러오고, 저장할 때마다 이 계정에만 보관됩니다.'));
    if (!items.length) {
      box.appendChild(el('p', 'sub', loaded ? '아직 저장한 틀이 없습니다. 지금 작업 중인 틀을 내 틀로 저장해 보세요.' : '불러오는 중…'));
    } else {
      const grid = el('div', 'myTpl-grid');
      items.forEach((t) => {
        const it = el('div', 'myTpl-item');
        it.dataset.tplId = t.id;
        it.appendChild(thumbNode(t, 220));
        it.appendChild(el('div', 'nm', t.name));
        it.appendChild(el('div', 'dt', fmtDate(t.updated || t.created)));
        const row = el('div', 'row');
        const a = el('button', 'pri', '불러오기'); a.type = 'button'; a.setAttribute('data-mtpl-act', 'apply'); a.setAttribute('data-tpl-id', t.id);
        const rn = el('button', null, '이름변경'); rn.type = 'button'; rn.setAttribute('data-mtpl-act', 'rename'); rn.setAttribute('data-tpl-id', t.id);
        const del = el('button', 'warn', '삭제'); del.type = 'button'; del.setAttribute('data-mtpl-act', 'delete'); del.setAttribute('data-tpl-id', t.id);
        row.appendChild(a); row.appendChild(rn); row.appendChild(del);
        it.appendChild(row);
        it.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) return; applyTemplate(t); });
        grid.appendChild(it);
      });
      box.appendChild(grid);
    }
    const act = el('div', 'act');
    const s1 = el('button', 'primary', '📁 현재 작업을 내 틀로 저장'); s1.type = 'button'; s1.id = 'myTplModalSave'; s1.setAttribute('data-mtpl-act', 'save-current');
    const s2 = el('button', null, '📁 다른 이름으로 저장'); s2.type = 'button'; s2.id = 'myTplModalSaveAs'; s2.setAttribute('data-mtpl-act', 'save-as-new');
    const c = el('button', null, '닫기'); c.type = 'button'; c.setAttribute('data-mtpl-act', 'close');
    act.appendChild(s1); act.appendChild(s2); act.appendChild(c);
    box.appendChild(act);
    if (modalMsg) box.appendChild(el('div', 'msg', modalMsg));
    return;
  }

  if (modalMode === 'choice') {
    const t = choiceTpl || currentTpl();
    box.appendChild(el('h2', null, '기존 틀에 덮어 저장할까요? 아니면 다른 이름으로 저장할까요?'));
    box.appendChild(el('p', 'sub', '지금 편집 중인 내 틀: 「' + (t ? t.name : '') + '」 — 덮어 저장하면 기존 틀이 최신 내용으로 바뀌고, 다른 이름으로 저장하면 새 틀을 하나 더 보관합니다.'));
    const act = el('div', 'act');
    const o = el('button', 'primary', '덮어 저장'); o.type = 'button'; o.id = 'myTplOverwrite'; o.setAttribute('data-mtpl-act', 'overwrite');
    const s = el('button', null, '다른 이름으로 저장'); s.type = 'button'; s.id = 'myTplSaveAsNew'; s.setAttribute('data-mtpl-act', 'save-as-new');
    const c = el('button', null, '취소'); c.type = 'button'; c.id = 'myTplCancel'; c.setAttribute('data-mtpl-act', 'close');
    act.appendChild(o); act.appendChild(s); act.appendChild(c);
    box.appendChild(act);
    if (modalMsg) box.appendChild(el('div', 'msg', modalMsg));
    return;
  }

  if (modalMode === 'name') {
    const ctx = nameCtx || { title: '내 틀로 저장', sub: '', value: '', onOk: () => true };
    box.appendChild(el('h2', null, ctx.title || '내 틀로 저장'));
    if (ctx.sub) box.appendChild(el('p', 'sub', ctx.sub));
    const lab = el('label', null, '틀 이름 (2~24자)');
    lab.setAttribute('for', 'myTplNameIn');
    lab.style.cssText = 'display:block;font-size:12.5px;font-weight:800;margin:8px 0 5px;color:#14161C';
    box.appendChild(lab);
    const inp = el('input', 'myTpl-nameIn');
    inp.type = 'text'; inp.id = 'myTplNameIn'; inp.maxLength = 24; inp.value = ctx.value || '';
    inp.placeholder = '예: 그린마트 삼겹살 특가 틀';
    inp.setAttribute('autocomplete', 'off');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleAct('name-ok', ''); } });
    box.appendChild(inp);
    const act = el('div', 'act');
    const ok = el('button', 'primary', '저장'); ok.type = 'button'; ok.id = 'myTplNameOk'; ok.setAttribute('data-mtpl-act', 'name-ok');
    const c = el('button', null, '취소'); c.type = 'button'; c.id = 'myTplNameCancel'; c.setAttribute('data-mtpl-act', 'close');
    act.appendChild(ok); act.appendChild(c);
    box.appendChild(act);
    if (modalMsg) box.appendChild(el('div', 'msg', modalMsg));
    setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { /* 무시 */ } }, 30);
    return;
  }

  if (modalMode === 'delete') {
    const t = deleteTpl || {};
    box.appendChild(el('h2', null, '이 틀을 삭제할까요?'));
    box.appendChild(el('p', 'sub', '「' + (t.name || '') + '」 — 삭제하면 이 계정의 내 틀 저장함에서 사라지고 되돌릴 수 없습니다.'));
    const act = el('div', 'act');
    const d = el('button', 'primary', '삭제'); d.type = 'button'; d.id = 'myTplDeleteOk'; d.setAttribute('data-mtpl-act', 'delete-ok');
    const c = el('button', null, '취소'); c.type = 'button'; c.id = 'myTplDeleteCancel'; c.setAttribute('data-mtpl-act', 'close');
    act.appendChild(d); act.appendChild(c);
    box.appendChild(act);
    if (modalMsg) box.appendChild(el('div', 'msg', modalMsg));
  }
}

/* ── 이벤트 연결 ─────────────────────────────────────────── */
let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  $('btnMyTemplates')?.addEventListener('click', () => { if (modalMode && modalMode !== 'list') closeModal(); openListModal(); });
  $('btnMyTplSave')?.addEventListener('click', saveCurrent);
  $('btnMyTplSave2')?.addEventListener('click', saveCurrent);

  window.addEventListener('mps:auth', (e) => { const d = (e && e.detail) || {}; if (d.username) loadList(true); });
  window.addEventListener('mps:account-entered', () => loadList(true));
  window.addEventListener('mps:signout', () => { items = []; loaded = false; currentTplId = null; closeModal(); renderStrip(); });
  window.addEventListener('storage', (e) => { if (e && e.key === TOKEN_KEY) { items = []; loaded = false; currentTplId = null; loadList(true); } });
  renderStrip();
}

function boot() {
  wire();
  if (token()) loadList(true);
  else renderStrip();
}

document.addEventListener('DOMContentLoaded', boot);

export { loadList, saveCurrent, saveAsNew, applyTemplate, askDelete, openListModal };
