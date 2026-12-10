/* 마트연합회 POP 스튜디오 — 화면·로그인·스튜디오 */
import { BRAND, ITEMS, PLANS } from './data.js';
import {
  digits, fmtBrn, brnValid, settings, stores, saveStores, findStore, findStoreByName,
  log, trialState, trialConsume, marts, rememberMart, getSession, setSession, clearSession,
  complaints, addComplaint, updateComplaint,
} from './store.js';
import { drawPop, drawThumb, encodeUnder1MB, kb, MAX_BYTES } from './pop.js';
import { loadTemplates, allTemplates, templateById, templateIndex } from './registry.js';
import { aiCopy, suggestTemplate } from './ai.js';
import { searchWikimedia, searchOpenFoodFacts, searchByBarcode, aiImageUrl, loadRemote, googleImagesUrl } from './images.js';
import * as bulk from './bulk.js';
import { initAdmin } from './admin.js';
import { initFlyer, openFlyer } from './flyerui.js';

const $ = (id) => document.getElementById(id);
const clean = (s) => String(s || '').trim().replace(/\s+/g, ' ');
const pad = (n) => String(n).padStart(2, '0');
const md = (d) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;


const state = {
  screen: 'login',
  mode: null,
  name: '',
  brn: '',
  lastScreen: 'studio',
  pop: null,
  photo: { img: null, url: '', kind: 'bundled', label: '' },
  encoded: null,
  showPct: true,
  bulk: { rows: [], items: [], urls: [] },
};

const canvas = $('popCanvas');

/* ───────── 화면 ───────── */
const SCREENS = { login: 'screenLogin', studio: 'screenStudio', flyer: 'screenFlyer', upgrade: 'screenUpgrade', bulk: 'screenBulk', help: 'screenHelp' };
function showScreen(name) {
  if (name !== 'help') state.lastScreen = name;
  state.screen = name;
  Object.entries(SCREENS).forEach(([k, id]) => $(id).classList.toggle('on', k === name));
  window.scrollTo(0, 0);
  renderTopRight();
}

function toast(text, ms = 2600) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('toastWrap').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, ms - 260);
  setTimeout(() => el.remove(), ms);
}

function setMsg(el, kind, text) {
  el.className = 'msg' + (text ? ' on ' + kind : '');
  el.textContent = text || '';
}
const loginErr = (t) => setMsg($('loginMsg'), 'err', t);
const loginClear = () => setMsg($('loginMsg'), '', '');

/* ───────── 상단 우측 ───────── */
function renderTopRight() {
  const el = $('topRight');
  el.innerHTML = '';
  if (state.screen === 'studio' || state.screen === 'flyer') {
    const chip = document.createElement('span');
    chip.className = 'chip' + (state.mode === 'trial' ? ' trial' : '');
    chip.innerHTML = '<i class="dot"></i>' + (state.mode === 'member' ? `${state.name} · 정회원`
      : state.mode === 'admin' ? '관리자 모드' : `${state.name} · 체험`);
    el.appendChild(chip);
    if (state.mode === 'admin') {
      const b = document.createElement('button');
      b.className = 'btn btn-sm btn-dark';
      b.textContent = '관리자 화면';
      b.addEventListener('click', () => admin.reopen());
      el.appendChild(b);
    }
  } else if (state.screen === 'login') {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.innerHTML = '<i class="dot"></i>회원 마트 0원';
    el.appendChild(chip);
  }
}

/* ───────── 기본값 ───────── */
function defaultPeriod() {
  const a = new Date();
  const b = new Date(Date.now() + 2 * 86400000);
  return `${md(a)} ~ ${md(b)}`;
}
function makeDefaultPop(name) {
  const it = ITEMS[0];
  return {
    templateId: 'clean',
    badge: `${name} 특가세일!`,
    item: it.ko, spec: it.spec,
    orig: it.orig, sale: it.sale,
    period: defaultPeriod(), note: '오늘만 이 가격',
  };
}

/* ───────── 트랙 이동 ───────── */
function modeChipText(mode) {
  return mode === 'member' ? '연합회 정회원 · 평생 무료'
    : mode === 'admin' ? '관리자 세션' : '비회원 체험';
}

function goFlyer() {
  if (!state.name) { toast('마트 이름을 먼저 등록해 주세요.'); showScreen('login'); return; }
  $('flyerMartLabel').textContent = state.name;
  const meta = $('flyerMeta');
  meta.innerHTML = '';
  const chip = document.createElement('span');
  chip.className = 'chip' + (state.mode === 'trial' ? ' trial' : '');
  chip.innerHTML = '<i class="dot"></i>' + modeChipText(state.mode);
  meta.appendChild(chip);
  const note = $('flyerShareNote');
  if (state.mode === 'trial') {
    const t = trialState();
    note.innerHTML = t.used >= 1
      ? '<b>체험 1회를 사용했습니다.</b> 저장·공유를 누르면 이용권 안내로 이동합니다. 회원 마트는 계속 0원입니다.'
      : '<b>비회원 체험 중</b> · 저장·공유는 1회까지 가능합니다. 회원 마트는 무제한입니다.';
  } else {
    note.innerHTML = '휴대폰에서 <b>공유</b>를 누르면 카카오톡이 바로 열립니다. 컴퓨터에서는 공유 창이 없으니 저장한 뒤 카카오톡에 사진과 문구를 붙여넣으세요.';
  }
  showScreen('flyer');
  openFlyer();
}

function goPop() {
  showScreen('studio');
  if (state.pop) renderPreview();
}

/* ───────── 스튜디오 진입 ───────── */
async function enterStudio(mode, name, brn) {
  state.mode = mode;
  state.name = name || state.name;
  state.brn = brn || state.brn;
  if (!state.pop) state.pop = makeDefaultPop(state.name);

  $('martLabel').textContent = state.name;
  const meta = $('studioMeta');
  meta.innerHTML = '';
  const planChip = document.createElement('span');
  planChip.className = 'chip' + (mode === 'trial' ? ' trial' : '');
  planChip.innerHTML = '<i class="dot"></i>' + modeChipText(mode);
  meta.appendChild(planChip);

  if (mode === 'trial') {
    const t = trialState();
    $('trialNoticeText').textContent = t.used >= 1
      ? '체험 1회를 사용했습니다. 더 만들려면 연합회 가입 코드를 받으시거나 이용권을 신청해 주세요.'
      : '비회원 체험 중입니다. 저장은 1회까지 가능하고, 회원 마트는 무제한입니다.';
    $('trialNotice').classList.add('on');
  } else {
    $('trialNotice').classList.remove('on');
  }

  showScreen('studio');
  buildItemChips();
  buildTemplateCards();
  fillFields();
  await ensurePhoto(state.pop.item, true);
  renderPreview();
  refreshThumbs();
}

function fillFields() {
  const p = state.pop;
  $('fBadge').value = p.badge;
  $('fItem').value = p.item;
  $('fSpec').value = p.spec;
  $('fPeriod').value = p.period;
  $('fOrig').value = p.orig ? String(p.orig) : '';
  $('fSale').value = p.sale ? String(p.sale) : '';
  $('fNote').value = p.note || '';
  document.querySelectorAll('#templateRow .tpl-card').forEach((b) => {
    b.classList.toggle('on', b.dataset.tpl === p.templateId);
  });
}

/* ───────── 입력 바인딩 ───────── */
let bound = false;
function bindOnce() {
  if (bound) return;
  bound = true;
  const map = { fBadge: 'badge', fItem: 'item', fSpec: 'spec', fPeriod: 'period', fNote: 'note' };
  Object.entries(map).forEach(([id, key]) => {
    $(id).addEventListener('input', (e) => {
      state.pop[key] = e.target.value;
      renderPreview();
    });
  });
  ['fOrig', 'fSale'].forEach((id) => {
    $(id).addEventListener('input', (e) => {
      const key = id === 'fOrig' ? 'orig' : 'sale';
      const el = e.target;
      const before = digits(el.value.slice(0, el.selectionStart || 0)).length;
      const d = digits(el.value).slice(0, 8);
      state.pop[key] = d ? Number(d) : 0;
      const fmt = d ? Number(d).toLocaleString('ko-KR') : '';
      el.value = fmt;
      let pos = 0, seen = 0;
      while (pos < fmt.length && seen < before) { if (/\d/.test(fmt[pos])) seen++; pos++; }
      try { el.setSelectionRange(pos, pos); } catch (err) {}
      renderPreview();
    });
  });
  $('btnSave').addEventListener('click', savePop);
  $('btnReset').addEventListener('click', resetPop);
  $('btnLogout').addEventListener('click', logout);
  $('btnSearch').addEventListener('click', runSearch);
  $('btnGoogle').addEventListener('click', openGoogleImages);
  $('btnPasteHelp').addEventListener('click', () => {
    $('photoNote').innerHTML = '이미지를 복사한 뒤 이 화면에서 <b>Ctrl+V</b>(휴대폰은 길게 눌러 붙여넣기)를 누르면 바로 적용됩니다.';
    toast('Ctrl+V 로 사진을 붙여넣으세요.');
  });
  $('photoFile').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) applyBlob(f, f.name.replace(/\.[a-z]+$/i, ''));
    e.target.value = '';
  });
  $('btnPct').addEventListener('click', togglePct);
  $('btnAi').addEventListener('click', runAiCopy);
  $('btnTrialUpgrade').addEventListener('click', () => showUpgrade('blocked'));
  $('btnBulk').addEventListener('click', openBulk);
  $('btnBulkBack').addEventListener('click', () => { showScreen('studio'); renderPreview(); });
  $('bulkFile').addEventListener('change', (e) => { bulkLoad(e.target.files && e.target.files[0]); e.target.value = ''; });
  ['dragover', 'dragenter'].forEach((ev) => $('bulkDrop').addEventListener(ev, (e) => { e.preventDefault(); $('bulkDrop').style.borderColor = '#E9B9BD'; }));
  ['dragleave', 'drop'].forEach((ev) => $('bulkDrop').addEventListener(ev, () => { $('bulkDrop').style.borderColor = ''; }));
  $('bulkDrop').addEventListener('drop', (e) => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) bulkLoad(f);
  });
  $('btnSampleCsv').addEventListener('click', () => bulk.downloadSampleCSV());
  $('btnSampleXlsx').addEventListener('click', () => bulk.downloadSampleXLSX().catch(() => toast('XLSX 샘플은 인터넷 연결이 필요합니다.')));
  $('btnBulkRun').addEventListener('click', bulkRun);
  $('btnZip').addEventListener('click', bulkZip);
  $('btnHelpBack').addEventListener('click', () => showScreen(state.lastScreen || (state.pop ? 'studio' : 'login')));
  $('btnSubmitHelp').addEventListener('click', submitComplaint);
  $('btnHelpMail').addEventListener('click', helpMail);
  $('btnHelpIssue').addEventListener('click', helpIssue);
  $('btnHelpCopy').addEventListener('click', helpCopy);
  $('btnHelp').addEventListener('click', openHelp);
  $('btnFlyerHelp').addEventListener('click', openHelp);
  $('btnHelpFromLogin').addEventListener('click', openHelp);
  document.querySelectorAll('[data-track]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.track === 'pop') goPop();
      else goFlyer();
    });
  });

  window.addEventListener('mps:templates', () => {
    bulkTplReady = false;
    if (state.screen === 'studio') { buildTemplateCards(); refreshThumbs(); }
  });

  document.addEventListener('paste', (e) => {
    if (state.screen !== 'studio' || !state.pop) return;
    const items = [...(e.clipboardData ? e.clipboardData.items : [])];
    const img = items.find((i) => i.type && i.type.startsWith('image/'));
    if (img) {
      e.preventDefault();
      applyBlob(img.getAsFile(), '붙여넣은 사진');
    }
  });
}

/* ───────── 틀 ───────── */
function buildTemplateCards() {
  const box = $('templateRow');
  box.innerHTML = '';
  allTemplates().forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tpl-card' + (state.pop.templateId === t.id ? ' on' : '');
    b.dataset.tpl = t.id;
    const cv = document.createElement('canvas');
    cv.width = 120; cv.height = Math.round(120 * (t.h / t.w));
    b.appendChild(cv);
    const nm = document.createElement('b');
    nm.textContent = t.name;
    const sub = document.createElement('i');
    sub.textContent = t.custom ? '추가 틀' : (t.note || '기본 틀');
    b.appendChild(nm); b.appendChild(sub);
    b.addEventListener('click', () => selectTemplate(t.id));
    box.appendChild(b);
  });
}

function selectTemplate(id) {
  state.pop.templateId = id;
  document.querySelectorAll('#templateRow .tpl-card').forEach((b) => {
    b.classList.toggle('on', b.dataset.tpl === id);
  });
  renderPreview();
}

let thumbRaf = 0;
function refreshThumbs() {
  cancelAnimationFrame(thumbRaf);
  thumbRaf = requestAnimationFrame(() => {
    const cards = [...document.querySelectorAll('#templateRow .tpl-card')];
    cards.forEach((card) => {
      const t = templateById(card.dataset.tpl);
      const cv = card.querySelector('canvas');
      if (!cv) return;
      drawThumb(cv, { ...popData(), template: t }, state.photo.img, 132);
    });
  });
}

/* ───────── 품목 ───────── */
function buildItemChips() {
  const box = $('itemChips');
  box.innerHTML = '';
  ITEMS.forEach((it) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-item' + (it.ko === state.pop.item ? ' on' : '');
    b.dataset.item = it.id;
    b.textContent = it.ko;
    b.addEventListener('click', () => pickItem(it));
    box.appendChild(b);
  });
}
function markActiveItem() {
  const it = ITEMS.find((x) => x.ko === state.pop.item);
  document.querySelectorAll('#itemChips .chip-item').forEach((b) => {
    b.classList.toggle('on', it && b.dataset.item === it.id);
  });
}

async function pickItem(it) {
  if (state.mode === 'trial' && trialState().used >= 1) { showUpgrade('blocked'); return; }
  state.pop.item = it.ko;
  state.pop.spec = it.spec;
  state.pop.orig = it.orig;
  state.pop.sale = it.sale;
  markActiveItem();
  fillFields();
  await ensurePhoto(it.ko, true);
  renderPreview();
  refreshThumbs();
}

/* ───────── 사진 ───────── */
const photoCache = new Map();
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = url;
  });
}

async function ensurePhoto(itemKo, force) {
  if (!force && state.photo.label === itemKo) return;
  const it = ITEMS.find((x) => x.ko === itemKo) || ITEMS[0];
  const url = `photos/${it.id}.jpg`;
  const cached = photoCache.get(url);
  state.photo = { img: cached || null, url, kind: 'bundled', label: itemKo };
  if (!cached) {
    try {
      const img = await loadImage(url);
      photoCache.set(url, img);
      if (state.photo.url === url) { state.photo.img = img; renderPreview(); }
    } catch (e) { renderPreview(); }
  }
}

function setPhoto(img, url, label, kind) {
  state.photo = { img, url, label, kind };
  renderPreview();
  refreshThumbs();
}

function applyBlob(file, label) {
  if (!file || !/^image\//.test(file.type)) { toast('이미지 파일이 아닙니다.'); return; }
  const url = URL.createObjectURL(file);
  loadRemote(url)
    .then((img) => {
      setPhoto(img, url, label || '업로드 사진', 'upload');
      $('photoNote').textContent = '올린 사진을 POP에 적용했습니다. 저장하면 그대로 들어갑니다.';
      toast('사진 적용 완료');
    })
    .catch(() => toast('이미지를 읽지 못했습니다. 다른 파일로 시도해 주세요.'));
}

async function applyRemote(url, label) {
  try {
    const img = await loadRemote(url);
    setPhoto(img, url, label || '검색 사진', 'remote');
    $('photoNote').textContent = `적용: ${label || '검색 사진'} · 저장하면 POP에 들어갑니다.`;
    toast('사진 적용 완료');
  } catch (e) {
    $('photoNote').innerHTML = '이 사진은 사이트 보안(CORS) 설정 때문에 바로 넣을 수 없습니다. 사진을 길게 눌러 저장한 뒤 <b>📎 사진 업로드</b>로 올리거나, 이미지를 복사해 <b>Ctrl+V</b>로 붙여넣어 주세요.';
    toast('이 사진은 붙여넣기·업로드로 넣어 주세요.');
  }
}

const SRC_LABEL = { off: '제품DB', wikimedia: '위키', ai: 'AI' };

function addSearchCard(item, query) {
  const grid = $('searchGrid');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 's-card';
  b.title = item.title || '';
  const img = document.createElement('img');
  img.src = item.thumb || item.full;
  img.alt = item.title || '상품 사진';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  const src = document.createElement('span');
  src.className = 'src';
  src.textContent = SRC_LABEL[item.source] || '사진';
  const t = document.createElement('b');
  t.textContent = item.title || '사진';
  b.appendChild(img); b.appendChild(src); b.appendChild(t);
  b.addEventListener('click', () => {
    if (item.source === 'ai') applyRemote(item.full, `AI · ${query}`);
    else applyRemote(item.full, item.title);
  });
  grid.appendChild(b);
  return b;
}

async function runSearch() {
  if (state.mode === 'trial' && trialState().used >= 1) { showUpgrade('blocked'); return; }
  const q = clean($('photoPrompt').value) || state.pop.item;
  const grid = $('searchGrid');
  grid.innerHTML = '';
  const note = $('photoNote');
  note.textContent = `"${q}" 검색 중… 위키미디어 · Open Food Facts · AI를 함께 뒤집니다.`;

  const spin = document.createElement('div');
  spin.className = 's-card spin';
  spin.textContent = '검색 중…';
  grid.appendChild(spin);

  const isCode = /^\d{8,14}$/.test(q.replace(/[\s-]/g, ''));
  const tasks = [
    searchWikimedia(q, 8).catch(() => []),
    searchOpenFoodFacts(q, 6).catch(() => []),
  ];
  if (isCode) tasks.push(searchByBarcode(q.replace(/[\s-]/g, '')).then((x) => (x ? [x] : [])).catch(() => []));

  const [wiki, off, code = []] = await Promise.all(tasks);
  spin.remove();
  const found = [...code, ...off, ...wiki];
  found.forEach((it) => addSearchCard(it, q));

  if (!found.length) {
    note.textContent = '공개 사진 DB에서 결과가 없습니다. 아래 AI 사진이나 구글 이미지에서 정확한 제품을 찾아 업로드해 주세요.';
  } else {
    note.textContent = `${found.length}장 찾았습니다. 누르면 바로 POP 사진이 됩니다. 마음에 없으면 AI 사진도 확인하세요.`;
  }

  // AI 실사 생성 카드
  const aiCard = document.createElement('div');
  aiCard.className = 's-card spin';
  aiCard.textContent = 'AI 생성 중…';
  grid.appendChild(aiCard);
  const it = ITEMS.find((x) => q.includes(x.ko) || x.ko.includes(q)) || { en: q, ko: q };
  const aiUrl = aiImageUrl(it, { custom: q });
  try {
    await loadRemote(aiUrl);
    aiCard.remove();
    addSearchCard({ title: `AI · ${q}`, thumb: aiUrl, full: aiUrl, source: 'ai' }, q);
  } catch (e) {
    aiCard.textContent = 'AI 생성 실패';
  }
}

function openGoogleImages() {
  const q = clean($('photoPrompt').value) || state.pop.item;
  window.open(googleImagesUrl(q), '_blank', 'noopener');
  $('photoNote').textContent = '새 창에서 정확한 제품 사진을 찾아 길게 눌러 저장한 뒤 📎 사진 업로드로 올려 주세요. (저작권은 사용자가 확인)';
}

/* ───────── AI 문구 ───────── */
async function runAiCopy() {
  if (state.mode === 'trial' && trialState().used >= 1) { showUpgrade('blocked'); return; }
  const btn = $('btnAi');
  btn.disabled = true;
  $('aiNote').textContent = 'AI가 문구를 만드는 중입니다…';
  try {
    const res = await aiCopy({
      mart: state.name, item: state.pop.item, spec: state.pop.spec,
      sale: state.pop.sale, orig: state.pop.orig,
    });
    state.pop.badge = res.badge;
    state.pop.note = res.note;
    $('fBadge').value = res.badge;
    $('fNote').value = res.note;
    renderPreview();
    const sug = suggestTemplate(state.pop.item);
    const sugTpl = allTemplates().find((t) => t.id === sug);
    const base = res.source === 'ai'
      ? 'AI가 새 문구를 넣었습니다. 마음에 안 들면 다시 누르세요.'
      : 'AI 응답이 없어 내장 문구 엔진이 만들었습니다. 다시 누르면 또 달라집니다.';
    if (sugTpl && sugTpl.id !== state.pop.templateId) {
      $('aiNote').innerHTML = `${base} 어울리는 틀: <b>${sugTpl.name}</b> <button type="button" class="link-btn" id="btnApplyTpl">이 틀 적용</button>`;
      const ab = $('btnApplyTpl');
      if (ab) ab.addEventListener('click', () => { selectTemplate(sugTpl.id); toast(`${sugTpl.name} 틀을 적용했습니다.`); });
    } else {
      $('aiNote').textContent = base;
    }
  } finally {
    btn.disabled = false;
  }
}

/* ───────── 렌더·용량 ───────── */
function popData() {
  const t = templateById(state.pop.templateId);
  return {
    template: t,
    badge: state.pop.badge, item: state.pop.item, spec: state.pop.spec,
    orig: state.pop.orig, sale: state.pop.sale, period: state.pop.period, note: state.pop.note,
    mart: state.name, trial: state.mode === 'trial',
    showPct: state.showPct,
  };
}

let renderRaf = 0, measureTimer = 0, measureSeq = 0;

function popKey() {
  const p = state.pop;
  return JSON.stringify([p.templateId, p.badge, p.item, p.spec, p.orig, p.sale, p.period, p.note,
    state.photo.url, state.photo.label, state.mode, state.name, state.showPct]);
}

function renderPreview() {
  if (!state.pop) return;
  cancelAnimationFrame(renderRaf);
  renderRaf = requestAnimationFrame(() => {
    drawPop(canvas, popData(), state.photo.img);
    scheduleMeasure();
  });
}

function setSizePill(kind, text) {
  const el = $('sizePill');
  el.className = 'size-pill ' + kind;
  el.textContent = text;
}

function scheduleMeasure() {
  clearTimeout(measureTimer);
  setSizePill('load', '용량 계산 중…');
  measureTimer = setTimeout(measureNow, 380);
}

async function measureNow() {
  const seq = ++measureSeq;
  const key = popKey();
  try {
    const res = await encodeUnder1MB(canvas, MAX_BYTES);
    if (seq !== measureSeq) return null;
    state.encoded = { ...res, key };
    const ok = res.blob && res.blob.size <= MAX_BYTES;
    setSizePill(ok ? '' : 'warn', `${kb(res.blob.size)} · 1MB 이하 ${ok ? '✓' : '!'} · ${res.width}×${res.height}`);
    $('dimPill').textContent = `JPEG ${res.width} × ${res.height}`;
    return res;
  } catch (e) {
    setSizePill('warn', '용량 확인 실패');
    return null;
  }
}

/* ───────── 저장 ───────── */
async function savePop() {
  if (!state.pop) return;
  if (state.mode === 'trial' && trialState().used >= 1) { showUpgrade('blocked'); return; }
  let enc = state.encoded;
  if (!enc || enc.key !== popKey()) enc = await measureNow();
  if (!enc || !enc.blob) { toast('저장할 POP를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.'); return; }
  if (enc.blob.size > MAX_BYTES) { toast('1MB를 넘어 저장을 멈췄습니다.'); return; }

  const safe = (s) => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '');
  const fname = `${safe(state.name)}_${safe(state.pop.item)}_POP_${ymd(new Date())}.jpg`;
  const a = document.createElement('a');
  const objUrl = URL.createObjectURL(enc.blob);
  a.href = objUrl;
  a.download = fname;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objUrl), 8000);

  log('POP', `${state.name} · ${state.pop.item} · ${state.pop.templateId} · ${kb(enc.blob.size)} · ${state.mode}`);

  if (state.mode === 'trial') {
    trialConsume(state.name);
    rememberMart({ name: state.name, brn: '', mode: 'trial' });
    toast(`체험 POP 저장 완료 · ${kb(enc.blob.size)}`);
    setTimeout(() => showUpgrade('used'), 1200);
  } else {
    toast(`저장 완료 · ${kb(enc.blob.size)} · ${fname}`);
  }
}

function resetPop() {
  const keep = state.photo;
  state.pop = makeDefaultPop(state.name);
  state.photo = keep;
  fillFields();
  buildItemChips();
  renderPreview();
  toast('처음 상태로 되돌렸습니다.');
}

function logout() {
  log('SYS', `${state.name || '체험'} 로그아웃`);
  clearSession();
  state.mode = null; state.name = ''; state.brn = ''; state.pop = null;
  state.encoded = null;
  state.photo = { img: null, url: '', kind: 'bundled', label: '' };
  renderSavedMarts();
  showScreen('login');
}

/* ───────── 로그인 ───────── */
function submitLogin(e) {
  if (e) e.preventDefault();
  loginClear();
  const name = clean($('martName').value);
  const b = digits($('bizNo').value);
  const code = $('joinCode').value.trim().toUpperCase();

  if (!name) return loginErr('마트 이름(아이디)을 입력해 주세요.');
  if (name.length < 2) return loginErr('마트 이름은 2자 이상 입력해 주세요.');
  if (!b) return loginErr('사업자등록번호 10자리를 입력해 주세요.');
  if (b.length !== 10) return loginErr(`사업자등록번호는 숫자 10자리입니다. (지금 ${b.length}자리)`);
  if (!brnValid(b)) return loginErr('사업자등록번호 체크섬이 맞지 않습니다. 국세청 등록번호 10자리를 다시 확인해 주세요. (예시 형식 123-45-67891)');

  const approved = findStore(name, b);
  const sameName = findStoreByName(name);

  if (approved && approved.status === 'suspended') {
    log('LOGIN', `정지 마트 로그인 시도: ${name}`);
    return loginErr('연합회 승인이 정지된 마트입니다. 연합회로 문의해 주세요.');
  }
  if (!approved && sameName) {
    log('FAIL', `사업자번호 불일치 로그인 시도: ${name}`);
    return loginErr('승인된 마트 이름이지만 사업자등록번호가 일치하지 않습니다. 번호를 다시 확인해 주세요.');
  }

  const st = settings();
  if (approved) return memberIn(name, approved.brn, '승인 마트 입장');

  if (code && code === st.code) {
    saveStores([...stores(), { name, brn: b, status: 'active', plan: '연합회 정회원', created: new Date().toISOString() }]);
    log('STORE', `신규 가입 승인: ${name} (${fmtBrn(b)})`);
    return memberIn(name, b, '가입 코드 등록');
  }
  if (code && code !== st.code) {
    log('FAIL', `가입 코드 불일치: ${name}`);
    return loginErr('연합회 가입 코드가 맞지 않습니다. 연합회에서 안내받은 코드를 확인해 주세요.');
  }
  return loginErr('연합회 가입 코드를 입력해 주세요. 처음 등록하는 마트는 가입 코드가 필요합니다. (신규 데모 기본 코드 MART2026)');
}

function memberIn(name, brn, reason) {
  state.mode = 'member';
  state.name = name;
  state.brn = brn;
  state.pop = makeDefaultPop(name);
  setSession({ mode: 'member', name, brn, at: Date.now() });
  rememberMart({ name, brn, mode: 'member' });
  log('LOGIN', `${name} 회원 입장 · ${reason}`);
  loginClear();
  setMsg($('loginMsg'), 'ok', `${name} 님, 연합회 정회원으로 입장했습니다. POP 스튜디오를 무료로 사용하세요.`);
  enterStudio('member', name, brn);
  toast(`${name} · 정회원 무료 이용`);
}

function startTrial() {
  loginClear();
  const name = clean($('martName').value) || '우리마트';
  if (trialState().used >= 1) {
    state.name = name;
    return showUpgrade('used');
  }
  state.mode = 'trial';
  state.name = name;
  state.brn = '';
  state.pop = makeDefaultPop(name);
  setSession({ mode: 'trial', name, at: Date.now() });
  rememberMart({ name, mode: 'trial' });
  log('TRIAL', `비회원 체험 시작: ${name}`);
  enterStudio('trial', name, '');
  toast('비회원 체험 · 저장 1회 가능');
}

/* ───────── 비회원 안내 ───────── */
function showUpgrade(kind) {
  const h1 = $('screenUpgrade').querySelector('h1');
  if (kind === 'used') {
    h1.textContent = '무료 체험 1회를 모두 사용했습니다';
    $('upgradeLead').textContent = '만든 POP는 이미 저장되었습니다. 더 만들려면 마트연합회 가입 코드를 받으시거나 비회원 이용권을 신청해 주세요. 회원 마트는 계속 0원입니다.';
  } else {
    h1.textContent = '마트연합회 비회원입니다';
    $('upgradeLead').textContent = '체험 횟수를 모두 사용했습니다. 마트연합회 가입 코드를 받으면 지금 바로 무제한으로 이어서 만들 수 있습니다.';
  }
  if (!$('planList').dataset.built) buildPlans();
  $('upName').value = state.name || '';
  showScreen('upgrade');
}

function buildPlans() {
  const box = $('planList');
  box.dataset.built = '1';
  box.innerHTML = '';
  PLANS.forEach((p) => {
    const d = document.createElement('div');
    d.className = 'plan' + (p.id === 'member' ? ' rec' : '');
    d.innerHTML = `${p.tag ? `<span class="tag">${p.tag}</span>` : ''}
      <h3>${p.name}</h3>
      <div class="price">${p.price}</div>
      <div class="period">${p.period}</div>
      <ul>${p.lines.map((l) => `<li>${l}</li>`).join('')}</ul>`;
    box.appendChild(d);
  });
}

function requestText() {
  const name = clean($('upName').value) || '(미입력)';
  const biz = clean($('upBiz').value) || '(미입력)';
  const tel = clean($('upTel').value) || '(미입력)';
  const plan = clean($('upPlan').value) || '마트연합회 가입 문의';
  const memo = clean($('upMemo').value) || '-';
  return `[마트연합회 POP 스튜디오 문의]\n· 마트 이름: ${name}\n· 사업자등록번호: ${biz}\n· 연락처: ${tel}\n· 희망 플랜: ${plan}\n· 메모: ${memo}\n\n(홈페이지 비회원 안내 화면에서 보냄)`;
}

function sendRequest() {
  const name = clean($('upName').value);
  const tel = clean($('upTel').value);
  if (!name) { toast('마트 이름을 먼저 적어 주세요.'); $('upName').focus(); return; }
  if (!tel) { toast('연락처를 적어 주세요.'); $('upTel').focus(); return; }
  const body = encodeURIComponent(requestText());
  const subj = encodeURIComponent(`[POP 스튜디오] ${name} 이용 문의`);
  window.location.href = `mailto:${BRAND.contact}?subject=${subj}&body=${body}`;
  toast('메일 앱을 열었습니다. 내용 확인 후 보내 주세요.');
}

async function copyRequest() {
  const text = requestText();
  try {
    await navigator.clipboard.writeText(text);
    toast('문의 내용을 복사했습니다.');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('문의 내용을 복사했습니다.'); }
    catch (err) { toast('복사가 막혔습니다. 내용을 직접 선택해 주세요.'); }
    ta.remove();
  }
}

/* ───────── 이 기기의 마트 ───────── */
function renderSavedMarts() {
  const list = marts();
  const box = $('savedBox');
  if (!list.length) { box.hidden = true; return; }
  box.hidden = false;
  const wrap = $('savedList');
  wrap.innerHTML = '';
  list.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'saved-item';
    b.textContent = m.mode === 'member' ? `${m.name} · 회원` : `${m.name} · 체험`;
    b.addEventListener('click', () => {
      $('martName').value = m.name;
      if (m.brn) $('bizNo').value = fmtBrn(m.brn);
      $('joinCode').focus();
    });
    wrap.appendChild(b);
  });
}

/* ───────── 할인율 토글 ───────── */
function togglePct() {
  state.showPct = !state.showPct;
  const b = $('btnPct');
  b.classList.toggle('on', state.showPct);
  b.setAttribute('aria-checked', String(state.showPct));
  const em = b.querySelector('em');
  if (em) em.textContent = state.showPct ? 'ON' : 'OFF';
  renderPreview();
}

/* ───────── 엑셀·CSV 일괄 ───────── */
let bulkTplReady = false;
function openBulk() {
  if (!state.pop) return;
  if (state.mode === 'trial') { showUpgrade('blocked'); return; }
  $('bulkMart').textContent = state.name || '마트';
  const sel = $('bulkTpl');
  if (!bulkTplReady) {
    sel.innerHTML = '';
    allTemplates().forEach((t, i) => {
      const o = document.createElement('option');
      o.value = t.id;
      o.textContent = `${i + 1}. ${t.name}`;
      sel.appendChild(o);
    });
    bulkTplReady = true;
  }
  if (state.pop.templateId) sel.value = state.pop.templateId;
  showScreen('bulk');
}

async function bulkLoad(file) {
  const note = $('bulkNote');
  if (!file) return;
  note.textContent = '파일을 읽는 중…';
  try {
    const rows = await bulk.parseFile(file);
    state.bulk.rows = rows;
    note.textContent = rows.length
      ? `${file.name} · ${rows.length}행을 읽었습니다. (최대 40행)`
      : `${file.name} 에서 읽을 행이 없습니다. 첫 줄이 제목인지 확인해 주세요.`;
    renderBulkTable();
    $('btnBulkRun').disabled = !rows.length;
    $('bulkGalleryPanel').hidden = true;
    $('bulkProgress').textContent = '';
  } catch (e) {
    note.textContent = (e && e.message) ? e.message : '파일을 읽지 못했습니다. CSV로 다시 시도해 주세요.';
  }
}

function renderBulkTable() {
  const wrap = $('bulkTableWrap');
  wrap.innerHTML = '';
  const rows = state.bulk.rows;
  $('bulkCount').textContent = rows.length ? `${rows.length}행` : '';
  if (!rows.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = '아직 파일이 없습니다.';
    wrap.appendChild(p);
    return;
  }
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML = '<tr><th>#</th><th>품목명</th><th>규격</th><th>정상</th><th>할인</th><th>배지</th><th>틀</th></tr>';
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  rows.forEach((r) => {
    const tr = document.createElement('tr');
    const cells = [r.rowNo, r.item, r.spec, r.orig ? r.orig.toLocaleString('ko-KR') : '-', r.sale ? r.sale.toLocaleString('ko-KR') : '-', r.badge || '-', bulk.resolveTemplate(r.tpl, $('bulkTpl').value).name];
    cells.forEach((c, i) => {
      const td = document.createElement('td');
      td.textContent = c;
      if (i === 1 || i === 2 || i === 5) td.className = 'clip';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
}

async function bulkRun() {
  const rows = state.bulk.rows;
  if (!rows.length) return;
  if (state.mode === 'trial') { showUpgrade('blocked'); return; }
  const btn = $('btnBulkRun');
  const prog = $('bulkProgress');
  btn.disabled = true;
  try {
    prog.textContent = 'POP를 만드는 중…';
    const items = await bulk.renderRows(rows, {
      mart: state.name, templateId: $('bulkTpl').value,
      period: state.pop.period, showPct: state.showPct,
      fallbackImg: state.photo.img, imageLoader: loadImage,
    }, (done, total, name) => { prog.textContent = `${done}/${total} · ${name}`; });
    state.bulk.items.forEach((it) => { if (it.url) URL.revokeObjectURL(it.url); });
    state.bulk.items = items;
    renderBulkGallery();
    const over = items.filter((i) => i.bytes > MAX_BYTES).length;
    prog.textContent = `${items.length}장 완성${over ? ` · ${over}장 용량 초과` : ' · 전부 1MB 이하'}`;
    log('BULK', `${state.name} · ${items.length}장 일괄 생성`);
    toast(`${items.length}장을 만들었습니다.`);
  } catch (e) {
    prog.textContent = '만들지 못했습니다: ' + ((e && e.message) || e);
  } finally {
    btn.disabled = false;
  }
}

function renderBulkGallery() {
  const box = $('bulkGallery');
  box.innerHTML = '';
  $('bulkGalleryPanel').hidden = false;
  $('bulkGalleryCount').textContent = `${state.bulk.items.length}장`;
  state.bulk.items.forEach((it, i) => {
    const card = document.createElement('div');
    card.className = 'bg-item';
    const img = document.createElement('img');
    it.url = URL.createObjectURL(it.blob);
    img.src = it.url;
    img.alt = it.name;
    const meta = document.createElement('div');
    meta.className = 'meta';
    const left = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = it.name;
    const sp = document.createElement('span');
    sp.textContent = ` · ${kb(it.bytes)}`;
    left.appendChild(b); left.appendChild(sp);
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = '저장';
    save.addEventListener('click', () => bulk.triggerDownload(it.blob, `${String(i + 1).padStart(2, '0')}_${it.name}.jpg`));
    meta.appendChild(left); meta.appendChild(save);
    card.appendChild(img); card.appendChild(meta);
    box.appendChild(card);
  });
}

async function bulkZip() {
  if (!state.bulk.items.length) return;
  try {
    toast('ZIP을 만드는 중입니다…');
    await bulk.zipAndDownload(state.bulk.items, `POP_일괄_${ymd(new Date())}.zip`);
    toast('ZIP 다운로드를 시작했습니다.');
  } catch (e) {
    toast('ZIP 생성 실패 — 개별 저장을 이용해 주세요.');
  }
}

/* ───────── 고객센터 · 불편 접수 ───────── */
function openHelp() {
  if (state.pop) $('helpMart').value = state.name || '';
  showScreen('help');
}

function complaintText(c) {
  return `[POP 스튜디오 불편 접수 ${c.id}]\n· 마트: ${c.mart}\n· 유형: ${c.type}\n· 내용: ${c.text}\n· 시각: ${new Date(c.at).toLocaleString('ko-KR')}\n· 화면: ${c.screen} / ${c.mode}`;
}

function githubIssueUrl(c) {
  const title = `[POP 개선요청] ${c.type} — ${c.mart} (${c.id})`;
  const body = [
    '## 접수 내용', complaintText(c), '',
    '## 요청', '관리자가 "피클에게 개선 반영 요청"을 눌러 만든 개선 요청입니다.',
    '피클은 이 내용을 확인하고 수정·배포한 뒤 결과를 평세님께 보고해 주세요.',
  ].join('\n');
  return `https://github.com/wewinjps/mart-pop-studio/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=improvement`;
}

function complaintMailto(c) {
  const subj = encodeURIComponent(`[POP 스튜디오] ${c.type} 접수 — ${c.mart}`);
  return `mailto:${BRAND.contact}?subject=${subj}&body=${encodeURIComponent(complaintText(c))}`;
}

async function submitComplaint() {
  const mart = clean($('helpMart').value) || state.name || '비회원';
  const type = $('helpType').value;
  const text = String($('helpText').value || '').trim();
  const box = $('helpResult');
  const say = (kind, html) => { box.className = 'msg on ' + kind; box.innerHTML = html; };
  if (text.length < 5) { say('err', '불편한 점을 5자 이상 적어 주세요.'); return; }

  const c = {
    id: 'C' + Date.now().toString(36).slice(-5).toUpperCase(),
    mart, type, text,
    at: Date.now(),
    screen: state.screen,
    mode: state.mode || 'guest',
    ua: navigator.userAgent.slice(0, 160),
    status: 'new',
    triedEmail: false,
    emailed: false,
  };
  addComplaint(c);
  log('HELP', `${c.id} ${type} 접수 — ${mart}`);
  $('helpText').value = '';

  // 자동 메일 전달(formsubmit)은 Cloudflare 차단·CORS 불가로 확인되어 사용하지 않습니다.
  const emailed = false;
  updateComplaint(c.id, { triedEmail: true, emailed });
  c.emailed = emailed;

  if (emailed) {
    say('ok', `<b>접수 ${c.id}</b> · 평세님 메일로 전달했습니다.<br>보내주신 내용은 다음 보고 때 정리되어 개선안으로 올라갑니다.`);
  } else {
    say('ok', `<b>접수 ${c.id}</b> · 이 기기에 저장했습니다.<br>평세님께 확실히 닿도록 아래 <b>메일로 보내기</b>나 <b>GitHub 이슈</b>를 한 번만 눌러 주세요.`);
  }
  $('helpActions').hidden = false;
  $('helpActions').dataset.cid = c.id;

  // 관리자도 화면에서 바로 볼 수 있게 로그 갱신
  window.dispatchEvent(new CustomEvent('mps:complaints'));
}

function currentComplaint() {
  const id = $('helpActions').dataset.cid;
  return complaints().find((c) => c.id === id) || null;
}

function helpMail() {
  const c = currentComplaint();
  if (!c) return;
  window.location.href = complaintMailto(c);
  toast('메일 앱을 열었습니다. 보내기를 눌러 주세요.');
}

function helpIssue() {
  const c = currentComplaint();
  if (!c) return;
  window.open(githubIssueUrl(c), '_blank', 'noopener');
  toast('GitHub 이슈 작성 화면을 열었습니다.');
}

function helpCopy() {
  const c = currentComplaint();
  if (!c) return;
  navigator.clipboard.writeText(complaintText(c))
    .then(() => toast('접수 내용을 복사했습니다. 캡틴에게 붙여넣어 주세요.'))
    .catch(() => toast('복사가 막혔습니다.'));
}

/* ───────── 관리자 연결 ───────── */
const admin = initAdmin({
  onStudio() {
    state.mode = 'admin';
    if (!state.name) state.name = '마트연합회';
    if (!state.pop) state.pop = makeDefaultPop(state.name);
    enterStudio('admin', state.name, '');
  },
});

/* ───────── 부트 ───────── */
async function boot() {
  $('bizNo').addEventListener('input', (e) => {
    e.target.value = fmtBrn(digits(e.target.value));
    loginClear();
  });
  $('upBiz').addEventListener('input', (e) => {
    e.target.value = fmtBrn(digits(e.target.value));
  });
  $('loginForm').addEventListener('submit', submitLogin);
  $('btnTrial').addEventListener('click', startTrial);
  $('btnBackLogin').addEventListener('click', () => showScreen('login'));
  $('btnBackStudio').addEventListener('click', () => {
    if (state.pop) { showScreen('studio'); renderPreview(); } else showScreen('login');
  });
  $('btnSendReq').addEventListener('click', sendRequest);
  $('btnCopyReq').addEventListener('click', copyRequest);

  bindOnce();
  renderSavedMarts();
  showScreen('login');

  // 동적 POP 틀 목록 (data/pop-templates.json)
  await loadTemplates().catch(() => {});
  window.dispatchEvent(new CustomEvent('mps:templates'));

  const sess = getSession();
  if (sess && sess.name && (sess.mode === 'member' || sess.mode === 'trial')) {
    state.mode = sess.mode; state.name = sess.name; state.brn = sess.brn || '';
    state.pop = makeDefaultPop(sess.name);
    enterStudio(sess.mode, sess.name, sess.brn || '');
  }

  admin.handleQuery();

  initFlyer({
    getMart: () => state.name || '우리마트',
    getMode: () => state.mode,
    canUse: () => !(state.mode === 'trial' && trialState().used >= 1),
    onBlocked: () => showUpgrade('blocked'),
    consumeTrial: () => {
      if (state.mode !== 'trial') return;
      trialConsume(state.name);
      rememberMart({ name: state.name, brn: '', mode: 'trial' });
      setTimeout(() => showUpgrade('used'), 1400);
    },
    toast,
    log,
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (state.screen === 'flyer') openFlyer(); });
  }

  if ('serviceWorker' in navigator) {
    const reg = () => navigator.serviceWorker.register('sw.js').catch(() => {});
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }
}

document.addEventListener('DOMContentLoaded', boot);
