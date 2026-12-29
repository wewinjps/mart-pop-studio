/* 마트팝 프로 (MARTPOP PRO) — 스마트 마트 가격표·POP 스튜디오 (화면·로그인·스튜디오) */
import { BRAND, ITEMS, PLANS } from './data.js';
import {
  digits, fmtBrn, brnValid, settings, stores, saveStores, findStore, findStoreByName, requestStore,
  log, trialState, trialConsume, marts, rememberMart, getSession, setSession, clearSession,
  complaints, addComplaint, updateComplaint,
  phoneDigits, fmtPhone, maskPhone, orgMatches, storePhone, phoneOk,
  works, bumpWorks, donateState, setDonateLocal, syncDonationState, syncPublishedStores,
  pwfindState, pwfindFail, pwfindReset,
} from './store.js';
import { drawPop, drawThumb, encodeUnder1MB, kb, MAX_BYTES, FONTS, fontById } from './pop.js';
import { loadTemplates, allTemplates, templateById, templateIndex } from './registry.js';
import { aiCopy, suggestTemplate, localCopy } from './ai.js';
import { searchWikimedia, searchOpenFoodFacts, searchByBarcode, loadRemote, googleImagesUrl } from './images.js';
import { studioEnhance, enhanceOn, setEnhanceOn } from './enhance.js';
import { makeAiPhoto, rateNotice, ImageBlocked, cooldownLeft } from './aigen.js';
import { initCaptain, showFab as showCaptainFab, open as openCaptain } from './captain.js';
import * as bulk from './bulk.js';
import { initAdmin } from './admin.js';
import { initFlyer, openFlyer, applyExternalPhoto as applyFlyerPhoto, applySeasonBanner as applyFlyerSeason } from './flyerui.js';
import { SEASONS, seasonsForMonth, seasonBlobUrl, seasonThumb } from './seasons.js';
import { initContacts, openContacts as openContactsScreen } from './contacts.js';
import { initA4, buildBulkA4Pages, printBlobPages, zipPagesDownload, SPLITS as A4_SPLITS } from './a4.js';
import { STICKERS, STICKER_MAP, STICKER_TABS, STICKER_COLORS, drawStickerPreview, stickerHit, stickerBoxPx } from './stickers.js';

const $ = (id) => document.getElementById(id);
const clean = (s) => String(s || '').trim().replace(/\s+/g, ' ');
const pad = (n) => String(n).padStart(2, '0');
const md = (d) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;

/* 구버전 승인 마트 로그인(마트 이름 + 전화번호)은 숨은 훅 `?legacy_union=1` 에서만 연다.
   앞페이지(상용화 랜딩·로그인 카드)에는 이 폼이 DOM 에도 들어가지 않는다. */
const LEGACY_UNION = (() => { try { return new URLSearchParams(location.search).get('legacy_union') === '1'; } catch (e) { return false; } })();


const state = {
  screen: 'login',
  mode: null,
  name: '',
  brn: '',
  lastScreen: 'studio',
  pop: null,
  photo: { img: null, raw: null, url: '', kind: 'bundled', label: '', enhanced: false },
  season: null, // 6번 대표이미지(일러스트) — 배경바탕 모드에서 쓴다
  encoded: null,
  loginCode: '',
  showPct: true,
  enhance: enhanceOn(),
  bulk: { rows: [], items: [], urls: [], running: false, cancelRequested: false, runOpts: null, a4Pages: [], a4Busy: false, editTimers: {}, editSeq: {} },
  items: [],   // 내가 작업한 품목 목록 — 계정 작업실에 함께 저장된다
};

const canvas = $('popCanvas');

/* ───────── 화면 ───────── */
const SCREENS = { login: 'screenLogin', studio: 'screenStudio', flyer: 'screenFlyer', upgrade: 'screenUpgrade', bulk: 'screenBulk', contacts: 'screenContacts', help: 'screenHelp' };
function showScreen(name) {
  if (name !== 'help') state.lastScreen = name;
  state.screen = name;
  Object.entries(SCREENS).forEach(([k, id]) => $(id).classList.toggle('on', k === name));
  showCaptainFab(name === 'studio' || name === 'flyer');
  window.scrollTo(0, 0);
  renderTopRight();
  renderDonateHub();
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
    chip.className = 'chip' + (state.mode === 'trial' || state.mode === 'guest' || state.mode === 'preview' ? ' trial' : '');
    const lbl = state.mode === 'member' ? `${state.name} · 정회원`
      : state.mode === 'account' ? `${state.name} · 마트팝 회원`
      : state.mode === 'admin' ? '관리자 모드'
      : state.mode === 'friend' ? `${state.name} · 지인 모드`
      : state.mode === 'preview' ? `${state.name} · 미리보기`
      : state.mode === 'guest' ? `${state.name} · 미등록` : `${state.name} · 체험`;
    chip.innerHTML = '<i class="dot"></i><span class="lbl"></span>';
    chip.querySelector('.lbl').textContent = lbl;
    el.appendChild(chip);
    if (state.mode === 'admin') {
      const b = document.createElement('button');
      b.className = 'btn btn-sm btn-dark';
      b.innerHTML = '<span class="adm-full">관리자 화면</span><span class="adm-short">관리자</span>';
      b.title = '관리자 화면 열기';
      b.addEventListener('click', () => admin.reopen());
      el.appendChild(b);
    }
  }
  /* 로그인 화면 상단 배지(회원 마트 0원)는 v3.1 에서 제거 — 우측 상용화 칩(#mpAcct 「3개월 무료 가입」)만 남긴다 */
}

/* ───────── 기본값 ───────── */
function defaultPeriod() {
  const a = new Date();
  const b = new Date(Date.now() + 2 * 86400000);
  return `${md(a)} ~ ${md(b)}`;
}
function defaultStyle() {
  const r = () => ({ size: 1, dx: 0, dy: 0 });
  return { font: 'pretendard', badge: r(), item: r(), spec: r(), orig: r(), sale: r(), pct: r(), note: r() };
}
function ensurePopParts() {
  if (!state.pop) return;
  if (!state.pop.style) state.pop.style = defaultStyle();
  if (!state.pop.event) state.pop.event = { name: '', when: '', note: '', show: true };
  if (typeof state.pop.bgMode !== 'boolean') state.pop.bgMode = false;
  if (!state.pop.bgStyle) state.pop.bgStyle = 'margin';
  if (!Array.isArray(state.pop.stickers)) state.pop.stickers = [];
}
function makeDefaultPop(name) {
  const it = ITEMS[0];
  return {
    templateId: 'clean',
    badge: `${name} 특가세일!`,
    item: it.ko, spec: it.spec,
    orig: it.orig, sale: it.sale,
    period: defaultPeriod(), note: '오늘만 이 가격',
    style: defaultStyle(),
    palette: null,
    bgMode: false, bgStyle: 'margin',
    stickers: [],
    event: { name: '', when: '', note: '', show: true },
  };
}

/* ───────── 트랙 이동 ───────── */
function modeChipText(mode) {
  if (mode === 'account') return '마트팝 회원 · 3개월 무료';
  if (mode === 'friend') return '지인 모드 · 무제한';
  if (mode === 'preview') return '미리보기 · 가입 후 이용';
  return mode === 'member' ? '회원 · 무료 이용'
    : mode === 'admin' ? '관리자 세션'
    : mode === 'guest' ? '미등록 · 미리보기' : '비회원 체험';
}

/* ───────── 상용화 게이트 (2026-12-27 v3) ─────────
 * · 회원(account)  : 서버 상태(__mpsGate) 기준 — 무료 체험 D-90~D-1 은 허용, D-0 만료는 유료 전환 안내
 * · 미리보기(preview) / 레거시 비회원(trial·guest) : 디자인 둘러보기만 허용, 저장·다운로드·인쇄·AI·고객관리는 가입 안내
 * · 구버전 승인 마트(member · ?legacy_union=1 전용) · 관리자(admin) · 지인(friend) : 무제한 — 그대로 통과
 */
function commercialGate(action) {
  const label = action || '이 기능';
  if (state.mode === 'account') {
    const g = window.__mpsGate;
    if (g && typeof g.check === 'function') return !!g.check(label);
    return true;
  }
  if (state.mode === 'preview' || state.mode === 'trial' || state.mode === 'guest') {
    if (typeof window.__mpOpenAuth === 'function') window.__mpOpenAuth('signup', { reason: label });
    else toast('3개월 무료 회원가입 후 이용할 수 있습니다.');
    return false;
  }
  return true;
}

function goFlyer() {
  if (!state.name) { toast('마트 이름을 먼저 등록해 주세요.'); showScreen('login'); return; }
  $('flyerMartLabel').textContent = state.name;
  const meta = $('flyerMeta');
  meta.innerHTML = '';
  const chip = document.createElement('span');
  chip.className = 'chip' + (state.mode === 'trial' || state.mode === 'guest' ? ' trial' : '');
  chip.innerHTML = '<i class="dot"></i>' + modeChipText(state.mode);
  meta.appendChild(chip);
  const note = $('flyerShareNote');
  if (state.mode === 'guest') {
    note.innerHTML = '<b>미등록 임시 사용 중</b> · 마트명·사업자번호를 등록하고 승인받으면 1년 자동 로그인으로 이어서 쓰실 수 있습니다.';
  } else if (state.mode === 'trial') {
    const t = trialState();
    note.innerHTML = t.used >= 1
      ? '<b>체험 1회를 사용했습니다.</b> 저장·공유를 누르면 이용권 안내로 이동합니다.'
      : '<b>미리보기 체험 중</b> · 저장·공유는 1회까지 가능합니다. 3개월 무료 회원가입 후에는 무제한입니다.';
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
  ensurePopParts();

  document.body.classList.toggle('admin-mode', mode === 'admin');
  document.body.classList.toggle('friend-mode', mode === 'friend');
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
      ? '체험 1회를 사용했습니다. 더 만들려면 📝 가입 승인 요청을 보내 승인받으시거나 이용권을 신청해 주세요.'
      : '비회원 체험 중입니다. 저장은 1회까지 가능하고, 가입 승인을 받은 매장은 무제한입니다.';
    $('trialNotice').classList.add('on');
    $('btnRegNotice').hidden = false;
    $('btnRegNotice').textContent = '📝 가입 승인 요청';
    $('btnTrialUpgrade').hidden = false;
  } else if (mode === 'preview') {
    $('trialNoticeText').textContent = '미리보기 모드입니다. 틀·디자인 둘러보기만 가능하고, 저장·다운로드·인쇄·AI 사진·고객관리는 3개월 무료 회원가입 후 이용하실 수 있습니다.';
    $('trialNotice').classList.add('on');
    if ($('btnRegNotice')) $('btnRegNotice').hidden = true;
    $('btnTrialUpgrade').hidden = false;
    $('btnTrialUpgrade').textContent = '🎁 3개월 무료 가입';
  } else if (mode === 'guest') {
    const st = findStoreByName(state.name);
    const pending = !!(st && st.status === 'pending');
    $('trialNoticeText').textContent = pending
      ? '승인 요청이 접수되어 있습니다. 관리자 승인 후 바로 이용하실 수 있고, 그때부터 이 기기에서 1년 자동 로그인됩니다.'
      : '임시 사용 중입니다. 📝 가입 승인 요청을 보내 승인받으면 마트 이름만으로 1년 자동 로그인됩니다.';
    $('trialNotice').classList.add('on');
    $('btnRegNotice').hidden = false;
    $('btnRegNotice').textContent = pending ? '📝 승인 진행 상황' : '📝 가입 승인 요청';
    $('btnTrialUpgrade').hidden = true;
  } else {
    $('trialNotice').classList.remove('on');
    $('btnTrialUpgrade').hidden = false;
    if ($('btnRegNotice')) $('btnRegNotice').hidden = true;
  }
  syncRegPanel();

  showScreen('studio');
  buildItemChips();
  buildTemplateCards();
  fillFields();
  syncFontAndRoles();
  await ensurePhoto(state.pop.item, true);
  renderPreview();
  refreshThumbs();
}

function fillFields() {
  const p = state.pop;
  ensurePopParts();
  $('fBadge').value = p.badge;
  $('fItem').value = p.item;
  $('fSpec').value = p.spec;
  $('fPeriod').value = p.period;
  $('fOrig').value = p.orig ? String(p.orig) : '';
  $('fSale').value = p.sale ? String(p.sale) : '';
  $('fNote').value = p.note || '';
  if ($('fEvName')) $('fEvName').value = p.event.name || '';
  if ($('fEvWhen')) $('fEvWhen').value = p.event.when || '';
  if ($('fEvNote')) $('fEvNote').value = p.event.note || '';
  const evBtn = $('btnEvShow');
  if (evBtn) {
    evBtn.classList.toggle('on', p.event.show !== false);
    evBtn.setAttribute('aria-checked', String(p.event.show !== false));
    const em = evBtn.querySelector('em');
    if (em) em.textContent = p.event.show !== false ? 'ON' : 'OFF';
  }
  document.querySelectorAll('#templateRow .tpl-card').forEach((b) => {
    b.classList.toggle('on', b.dataset.tpl === p.templateId);
  });
  syncBgBaseBtn();
  syncStockLinks();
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
  $('martLabel').addEventListener('click', renameMart);
  $('btnSearch').addEventListener('click', runSearch);
  $('btnVivid').addEventListener('click', runVivid);
  $('btnEnhance').addEventListener('click', toggleEnhance);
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
  $('btnBgBase')?.addEventListener('click', toggleBgBase);
  document.querySelectorAll('#bgStyleChips .chip-item').forEach((c) => {
    c.addEventListener('click', () => {
      ensurePopParts();
      state.pop.bgStyle = c.dataset.bgstyle;
      if (!state.pop.bgMode) state.pop.bgMode = true;
      syncBgBaseBtn();
      renderPreview();
      refreshThumbs();
      const name = { margin: '여백 프레임', corner: '모서리 포인트', brush: '붓터치 테두리', full: '전체 배경' }[state.pop.bgStyle] || '여백 프레임';
      toast(`배경 틀: ${name} — 가운데 글자는 그대로 잘 읽힙니다.`);
    });
  });
  $('btnCaptainAuto')?.addEventListener('click', captainAuto);
  $('btnCaptainEnhance')?.addEventListener('click', captainEnhance);
  document.querySelectorAll('#tplModeChips .chip-item').forEach((c) => {
    c.addEventListener('click', () => pickTplMode(c.dataset.tplmode));
  });
  document.querySelectorAll('#tplCatChips .chip-item').forEach((c) => {
    c.addEventListener('click', () => { setTplCat(c.dataset.tplcat); toast(`틀 분류 · ${TPL_CAT_LABELS[tplCat] || tplCat}`); });
  });
  $('btnJumpSticker')?.addEventListener('click', () => {
    const p = $('stickerPanel');
    if (p && p.scrollIntoView) p.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('captainItem')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); captainAuto(); } });
  $('fItem')?.addEventListener('input', syncStockLinks);
  $('btnAi').addEventListener('click', runAiCopy);
  $('btnTrialUpgrade').addEventListener('click', () => showUpgrade('blocked'));
  $('btnBulk').addEventListener('click', openBulk);
  $('btnBulkHero')?.addEventListener('click', openBulk);
  $('btnBulkBack').addEventListener('click', () => { showScreen('studio'); renderPreview(); });
  $('bulkFile').addEventListener('change', (e) => { bulkLoad(e.target.files && e.target.files[0]); e.target.value = ''; });
  ['dragover', 'dragenter'].forEach((ev) => $('bulkDrop').addEventListener(ev, (e) => { e.preventDefault(); $('bulkDrop').classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => $('bulkDrop').addEventListener(ev, () => { $('bulkDrop').classList.remove('over'); }));
  $('bulkDrop').addEventListener('drop', (e) => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) bulkLoad(f);
  });
  $('btnSampleCsv').addEventListener('click', () => bulk.downloadSampleCSV());
  $('btnSampleXlsx').addEventListener('click', () => bulk.downloadSampleXLSX().catch(() => toast('엑셀 양식을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.')));
  $('btnBulkRun').addEventListener('click', bulkRun);
  $('btnBulkCancel')?.addEventListener('click', cancelBulkRun);
  $('btnZip').addEventListener('click', bulkZip);
  $('btnBulkA4Print')?.addEventListener('click', () => bulkA4(true));
  $('btnBulkA4Save')?.addEventListener('click', () => bulkA4(false));
  $('bulkTableWrap')?.addEventListener('input', onBulkTableInput);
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
/* ───────── v3 · POP 틀 분류 탭 + 무지틀 배경색 스와치 ───────── */
let tplCat = 'all';
const TPL_CAT_LABELS = { all: '전체', blank: '무지틀', weekly: '주간특가', warehouse: '창고형', fresh: '신선·원산지', flash: '타임·한정', bundle: '묶음·증정', industry: '업종·시즌', compare: '비교·추천' };
function tplCatsOf(t) {
  if (t && Array.isArray(t.cats) && t.cats.length) return t.cats;
  if (t && t.cat) return [t.cat];
  const kind = t && t.kind;
  if (kind && /^blank/.test(kind)) return ['blank'];
  if (['tred', 'tyellow', 'tink', 'tstrike', 'tbadge', 'bigprice', 'mart3'].includes(kind)) return ['weekly'];
  return ['weekly'];
}
function tplInCat(t, cat) { return cat === 'all' || tplCatsOf(t).includes(cat); }
function isBlankTemplate(t) { return !!t && tplCatsOf(t).includes('blank'); }
const BLANK_SWATCHES = [
  { bg: '#FFFFFF', accent: '#1A1A1A', ink: '#14161C', soft: '#F4F4F4', name: '화이트' },
  { bg: '#F8F1E3', accent: '#6B4E2E', ink: '#2B2218', soft: '#EFE4D0', name: '크림' },
  { bg: '#FFF6C4', accent: '#141414', ink: '#141414', soft: '#FFEFA0', name: '연노랑' },
  { bg: '#E8F5EC', accent: '#15803D', ink: '#14301F', soft: '#D6EEDD', name: '민트' },
  { bg: '#E3F0FF', accent: '#1D4ED8', ink: '#16264A', soft: '#D2E4FB', name: '하늘' },
  { bg: '#FDE7E7', accent: '#C8102E', ink: '#3A1218', soft: '#F9D2D2', name: '핑크' },
  { bg: '#FFE9CC', accent: '#B45309', ink: '#3A2500', soft: '#FFDCB0', name: '살구' },
  { bg: '#1E2A25', accent: '#FFE066', ink: '#FFFFFF', soft: '#2A3833', name: '블랙보드' }
];
function syncBlankSwatches() {
  const row = $('blankSwatchRow');
  if (!row || !state.pop) return;
  const t = templateById(state.pop.templateId);
  const on = isBlankTemplate(t);
  row.hidden = !on;
  if (!on) return;
  const box = $('blankSwatches');
  if (!box) return;
  if (box.dataset.built !== '1') {
    box.dataset.built = '1';
    BLANK_SWATCHES.forEach((sw, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'swatch'; b.dataset.idx = String(i);
      b.style.background = sw.bg; b.title = '배경색 · ' + sw.name; b.setAttribute('aria-label', '무지틀 배경색 ' + sw.name);
      b.addEventListener('click', () => applyBlankSwatch(i));
      box.appendChild(b);
    });
  }
  const cur = state.pop.palette && state.pop.palette.bg ? String(state.pop.palette.bg).toUpperCase() : String(t.bg || '').toUpperCase();
  [...box.children].forEach((b) => {
    const sw = BLANK_SWATCHES[Number(b.dataset.idx)];
    b.classList.toggle('on', !!sw && sw.bg.toUpperCase() === cur);
  });
}
function applyBlankSwatch(i) {
  const sw = BLANK_SWATCHES[i];
  if (!sw || !state.pop) return;
  if (!isBlankTemplate(templateById(state.pop.templateId))) { toast('무지틀에서만 배경색을 바꿀 수 있습니다.'); return; }
  state.pop.palette = { bg: sw.bg, accent: sw.accent, ink: sw.ink, soft: sw.soft };
  syncBlankSwatches(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  toast(`무지틀 배경색: ${sw.name}`);
}
function setTplCat(cat) {
  tplCat = TPL_CAT_LABELS[cat] ? cat : 'all';
  buildTemplateCards(); refreshThumbs();
}

function buildTemplateCards() {
  if (!state.pop) return;
  const box = $('templateRow');
  box.innerHTML = '';
  const all = allTemplates();
  const list = all.filter((t) => tplInCat(t, tplCat));
  let sepDone = false;
  list.forEach((t) => {
    if (t.text && !sepDone && tplCat === 'all') {
      sepDone = true;
      const sep = document.createElement('div');
      sep.className = 'tpl-sep';
      sep.textContent = '글자 전용 · 사진 없이 가격만 크게';
      box.appendChild(sep);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tpl-card' + (state.pop.templateId === t.id ? ' on' : '');
    b.dataset.tpl = t.id;
    b.title = `${t.name} · ${t.note || ''}`;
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
  if (!list.length) {
    const em = document.createElement('p'); em.className = 'hint'; em.textContent = '이 분류에 틀을 준비 중입니다.';
    box.appendChild(em);
  }
  document.querySelectorAll('#tplCatChips .chip-item').forEach((b) => {
    const on = b.dataset.tplcat === tplCat;
    b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
  });
  const cnt = $('tplCatCount');
  if (cnt) cnt.textContent = `${list.length}종 · 전체 ${all.length}종`;
  syncBlankSwatches();
}

function selectTemplate(id) {
  state.pop.templateId = id;
  const t = templateById(id);
  if (t && !tplInCat(t, tplCat)) {
    tplCat = 'all';
    buildTemplateCards();
    refreshThumbs();
    drawStickerOverlay();
    renderPreview();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    return;
  }
  document.querySelectorAll('#templateRow .tpl-card').forEach((b) => {
    b.classList.toggle('on', b.dataset.tpl === id);
  });
  syncBlankSwatches();
  renderPreview();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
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
  rememberItem({ name: it.ko, spec: it.spec, orig: it.orig, sale: it.sale });
  markActiveItem();
  fillFields();
  await ensurePhoto(it.ko, true);
  renderPreview();
  refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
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
  state.photo = { img: cached || null, raw: cached || null, url, kind: 'bundled', label: itemKo, enhanced: false };
  if (!cached) {
    try {
      const img = await loadImage(url);
      photoCache.set(url, img);
      if (state.photo.url === url) { state.photo.img = img; state.photo.raw = img; renderPreview(); }
    } catch (e) { renderPreview(); }
  }
}

/* 캔버스에 사진을 바로 넣고, 이어서 AI 스튜디오 보정을 입힌다 (즉시 적용 → 자동 보정) */
let applySeq = 0;
async function applySource(img, url, label, kind) {
  if (!img) return;
  const seq = ++applySeq;
  state.photo = { img, raw: img, url, label, kind, enhanced: false };
  renderPreview();
  refreshThumbs();
  const note = $('photoNote');
  const name = label || '사진';
  if (!state.enhance || kind === 'bundled') {
    if (note) note.textContent = `${name}을(를) POP 사진으로 넣었습니다. 저장하면 그대로 들어갑니다.`;
    toast('사진 적용 완료');
    return;
  }
  if (note) note.textContent = `${name} 적용 · AI 스튜디오 보정하는 중…`;
  try {
    const out = await studioEnhance(img);
    if (seq !== applySeq || !out || state.photo.url !== url) return;
    state.photo.img = out;
    state.photo.enhanced = true;
    renderPreview();
    refreshThumbs();
    if (note) note.textContent = `적용: ${name} · AI 스튜디오 보정 완료. 저장하면 그대로 들어갑니다.`;
    toast('사진 적용 · 스튜디오 보정 완료');
  } catch (e) {
    if (note) note.textContent = `${name}을(를) 넣었습니다. (보정은 건너뛰었습니다)`;
  }
}

function applyBlob(file, label) {
  if (!file || !/^image\//.test(file.type)) { toast('이미지 파일이 아닙니다.'); return; }
  const url = URL.createObjectURL(file);
  loadRemote(url)
    .then((img) => applySource(img, url, label || '업로드 사진', 'upload'))
    .catch(() => toast('이미지를 읽지 못했습니다. 다른 파일로 시도해 주세요.'));
}

async function applyRemote(url, label, opts = {}) {
  try {
    const img = opts.img || await loadRemote(url);
    await applySource(img, url, label || '검색 사진', opts.kind || 'remote');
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
    // 이미 받아 둔 사진은 다시 요청하지 않는다 (45초 한도를 다시 쓰지 않도록)
    applyRemote(item.full, item.title || `${query} 사진`, {
      img: item.img || null,
      kind: item.source === 'ai' ? 'ai' : 'remote',
    });
  });
  grid.appendChild(b);
  return b;
}

/* AI 카드 한 장 — 실패하면 안내 그림 대신 깔끔한 재시도 안내만 띄운다 */
async function addAiCard(q, item) {
  const grid = $('searchGrid');
  const slot = document.createElement('div');
  slot.className = 's-card spin';
  slot.textContent = 'AI 생성 중…';
  grid.appendChild(slot);

  const wait = Math.ceil(cooldownLeft() / 1000);
  if (wait > 0) {
    slot.remove();
    grid.appendChild(rateNotice({
      seconds: wait, compact: true, label: 'AI 사진',
      detail: '지금은 검색 결과·내장 사진을 그대로 쓰실 수 있습니다.',
      retry: (box) => { box.remove(); addAiCard(q, item); },
    }));
    return;
  }
  try {
    const got = await makeAiPhoto({ item, custom: q });
    slot.remove();
    addSearchCard({ title: `AI · ${q}`, thumb: got.blobUrl, full: got.blobUrl, source: 'ai', img: got.img }, q);
  } catch (e) {
    slot.remove();
    if (e instanceof ImageBlocked) {
      grid.appendChild(rateNotice({
        seconds: e.retryAfter || 0, compact: true, label: 'AI 사진',
        detail: '내장 사진·검색 결과는 그대로 쓰실 수 있습니다.',
        retry: (box) => { box.remove(); addAiCard(q, item); },
      }));
    } else {
      const fail = document.createElement('div');
      fail.className = 's-card spin';
      fail.textContent = 'AI 생성 실패';
      grid.appendChild(fail);
    }
  }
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
    note.textContent = '공개 사진 DB에서 결과가 없습니다. 아래 AI 사진이나 ✨ AI 생생 이미지를 눌러 주세요.';
  } else {
    note.textContent = `${found.length}장 찾았습니다. 누르면 바로 POP 사진이 되고 자동 보정이 들어갑니다.`;
  }

  const item = ITEMS.find((x) => q.includes(x.ko) || x.ko.includes(q)) || { en: q, ko: q };
  addAiCard(q, item);
}

/* ✨ AI 생생 이미지로 교체 — 기본 사진이 마음에 안 들 때 한 번에 */
async function runVivid() {
  if (!commercialGate('AI 생생 이미지')) return;
  const btn = $('btnVivid');
  if (btn && btn.disabled) return;
  const notice = $('vividNotice');
  if (notice) notice.innerHTML = '';
  if (btn) { btn.disabled = true; btn.textContent = '✨ 연출 중…'; }
  const label = `${state.pop.item} ${state.pop.spec || ''}`.trim();
  try {
    const it = ITEMS.find((x) => x.ko === state.pop.item);
    const got = await makeAiPhoto({ item: it || { en: label, ko: label }, vivid: true, text: it ? it.en : label });
    await applySource(got.img, got.blobUrl, `AI 생생 · ${state.pop.item}`, 'ai');
    $('vividNote').textContent = 'AI 생생 이미지를 넣었습니다. 다시 누르면 다른 연출로 바뀝니다.';
    log('AI', `${state.name} · 생생 이미지 교체 · ${state.pop.item}`);
  } catch (e) {
    if (e instanceof ImageBlocked) {
      if (notice) {
        notice.appendChild(rateNotice({
          seconds: e.retryAfter || 0, label: 'AI 생생 이미지', compact: true,
          detail: '내장 사진·검색 결과는 그대로 쓰실 수 있습니다.',
          retry: () => { if (notice) notice.innerHTML = ''; runVivid(); },
        }));
      } else {
        $('vividNote').textContent = `${e.retryAfter || 45}초 뒤에 다시 시도해 주세요. (AI 무료 한도 45초에 1장)`;
      }
    } else {
      $('vividNote').textContent = '이미지를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✨ AI 생생 이미지로 교체'; }
  }
}

/* ───────── 6번 대표이미지 — 배경바탕 전환 ───────── */
function syncBgBaseBtn() {
  const b = $('btnBgBase');
  if (!b || !state.pop) return;
  const on = !!state.pop.bgMode;
  b.classList.toggle('on', on);
  b.setAttribute('aria-checked', String(on));
  const em = b.querySelector('em');
  if (em) em.textContent = on ? 'ON' : 'OFF';
  const chips = $('bgStyleChips');
  if (chips) {
    chips.hidden = !on;
    chips.querySelectorAll('.chip-item').forEach((c) => c.classList.toggle('on', c.dataset.bgstyle === (state.pop.bgStyle || 'margin')));
  }
  if ($('seasonNote')) {
    $('seasonNote').textContent = on
      ? '배경바탕 모드 — 고른 일러스트가 POP 전체 배경이 됩니다. 상품 사진은 그대로 남아 있고, 끄면 원래대로 돌아갑니다.'
      : '이미지를 누르면 POP 사진으로 들어가고, 행사명이 비어 있으면 함께 채워집니다.';
  }
}

function toggleBgBase() {
  if (!state.pop) return;
  ensurePopParts();
  state.pop.bgMode = !state.pop.bgMode;
  syncBgBaseBtn();
  renderPreview();
  refreshThumbs();
  toast(state.pop.bgMode
    ? '배경바탕으로 전환했습니다. 대표이미지를 고르면 POP 전체가 그 그림이 됩니다.'
    : '사진 배치로 되돌렸습니다.');
  log('POP', `${state.name} · 배경바탕 ${state.pop.bgMode ? 'ON' : 'OFF'}`);
}

/* ───────── 2번 · 캡틴 AI 자동 POP 제작 ───────── */
const TEXT_KIND_SET = ['tred', 'tyellow', 'tink', 'tstrike', 'tbadge', 'bigprice', 'mart3'];
function isTextTemplate(t) { return !!(t && (t.text || TEXT_KIND_SET.includes(t.kind))); }

function captainMode() {
  const chips = document.querySelectorAll('#tplModeChips .chip-item');
  let mode = 'text';
  chips.forEach((c) => { if (c.classList.contains('on')) mode = c.dataset.tplmode; });
  return mode;
}

function setCaptainMode(mode) {
  document.querySelectorAll('#tplModeChips .chip-item').forEach((c) => {
    c.classList.toggle('on', c.dataset.tplmode === mode);
  });
}

/* 1번 틀 빠른 선택 — 글자 중심(가격 대문짝) / 이미지+제품(실사 사진 + 큰 가격) */
function pickTplMode(mode) {
  if (!state.pop) return;
  setCaptainMode(mode);
  const cur = templateById(state.pop.templateId);
  const target = mode === 'text'
    ? 'bigprice'
    : (isTextTemplate(cur) ? (suggestTemplate(state.pop.item) === 'clean' ? 'clean' : suggestTemplate(state.pop.item)) : cur.id);
  selectTemplate(target);
  toast(mode === 'text'
    ? '글자 중심 틀 — 마트명·품목명·판매가가 가장 크게 나옵니다.'
    : '이미지+제품 틀 — 실사 사진 위에 품목명·판매가를 크게 얹습니다.');
}

async function captainAuto() {
  if (!state.pop) return;
  if (!commercialGate('캡틴 AI 자동 제작')) return;
  const btn = $('btnCaptainAuto');
  if (btn && btn.disabled) return;
  const note = $('captainNote');
  const typed = clean($('captainItem') ? $('captainItem').value : '');
  const itemName = typed || state.pop.item || '오늘의 특가';
  if (btn) { btn.disabled = true; btn.textContent = '🤖 만드는 중…'; }
  if (note) note.textContent = '캡틴 AI가 사진·문구·배치를 한 번에 만들고 있습니다…';

  // ① 품목명 반영 (규격·가격은 비어 있으면 채운다)
  state.pop.item = itemName.slice(0, 18);
  if ($('fItem')) $('fItem').value = state.pop.item;
  const preset = ITEMS.find((x) => x.ko === itemName) || ITEMS.find((x) => itemName.includes(x.ko));
  if (preset) {
    if (!Number(state.pop.orig)) { state.pop.orig = preset.orig; if ($('fOrig')) $('fOrig').value = Number(preset.orig).toLocaleString('ko-KR'); }
    if (!Number(state.pop.sale)) { state.pop.sale = preset.sale; if ($('fSale')) $('fSale').value = Number(preset.sale).toLocaleString('ko-KR'); }
    if (!state.pop.spec) { state.pop.spec = preset.spec; if ($('fSpec')) $('fSpec').value = preset.spec; }
  }
  state.showPct = true;
  const pctBtn = $('btnPct');
  if (pctBtn) { pctBtn.classList.add('on'); pctBtn.setAttribute('aria-checked', 'true'); const em = pctBtn.querySelector('em'); if (em) em.textContent = 'ON'; }

  let imgOk = false;
  try {
    // ② 초신선 실사 이미지 — 캡틴 AI(무료 생성) 실사 톤
    const it = ITEMS.find((x) => x.ko === state.pop.item);
    try {
      const got = await makeAiPhoto({ item: it || { en: itemName, ko: itemName }, vivid: true, text: it ? it.en : itemName });
      await applySource(got.img, got.blobUrl, `캡틴 AI · ${state.pop.item}`, 'ai');
      imgOk = true;
    } catch (e) {
      if (e instanceof ImageBlocked) {
        if (note) note.textContent = `사진은 ${e.retryAfter || 45}초 뒤에 다시 만들 수 있습니다. 문구·배치는 그대로 넣었습니다.`;
      } else if (note) note.textContent = 'AI 사진은 지금 만들 수 없어 문구·배치만 넣었습니다.';
    }

    // ③ 홍보 문구 — AI 카피(실패하면 내장 엔진)
    const res = await aiCopy({
      mart: state.name, item: state.pop.item, spec: state.pop.spec,
      sale: state.pop.sale, orig: state.pop.orig,
    });
    if (res && res.badge) { state.pop.badge = res.badge; if ($('fBadge')) $('fBadge').value = res.badge; }
    if (res && res.note) { state.pop.note = res.note; if ($('fNote')) $('fNote').value = res.note; }

    // ④ 틀 — 글자 중심이면 대문짝, 이미지+제품이면 실사에 맞는 틀
    const mode = captainMode();
    if (mode === 'text') selectTemplate('bigprice');
    else if (isTextTemplate(templateById(state.pop.templateId))) selectTemplate(imgOk ? 'photoprice' : suggestTemplate(state.pop.item));

    renderPreview();
    refreshThumbs();
    syncStockLinks();
    const shown = !isTextTemplate(templateById(state.pop.templateId));
    if (note) {
      if (imgOk && shown) note.textContent = '완성했습니다. 초신선 실사 사진 + 문구 + 마트명·품목명·판매가 배치를 한 번에 넣었습니다. 다시 누르면 다른 사진으로 바뀝니다.';
      else if (imgOk) note.textContent = '글자 중심 틀이라 사진은 배경에 쓰지 않고 마트명·품목명·판매가만 크게 넣었습니다. 사진까지 보려면 위 [🖼️ 2번 · 이미지+제품]을 누르세요.';
      else note.textContent = '문구·배치를 넣었습니다. 사진은 45초 뒤 [🤖 캡틴 AI 자동 제작]을 다시 누르거나, 아래 실사 링크에서 받아 올려 주세요.';
    }
    toast('캡틴 AI가 POP를 만들었습니다.');
    log('AI', `${state.name} · 캡틴 자동 제작 · ${state.pop.item}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🤖 캡틴 AI 자동 제작'; }
  }
}

/* ───────── 2번 · 실사 참고 링크 (지금 품목명으로 검색) ───────── */
function syncStockLinks() {
  if (!state.pop) return;
  const q = clean(state.pop.item || '') || 'fresh food';
  const set = (id, url) => { const a = $(id); if (a) a.href = url; };
  set('linkUnsplash', `https://unsplash.com/s/photos/${encodeURIComponent(q)}`);
  set('linkPexels', `https://www.pexels.com/ko-kr/search/${encodeURIComponent(q)}/`);
  set('linkPixabay', `https://pixabay.com/images/search/${encodeURIComponent(q)}/`);
}

/* ───────── 2번 · 올린 사진 캡틴 보강 ───────── */
async function captainEnhance() {
  if (!commercialGate('사진 캡틴 보강')) return;
  const btn = $('btnCaptainEnhance');
  if (btn && btn.disabled) return;
  const raw = (state.photo && (state.photo.raw || state.photo.img)) || null;
  if (!raw) { toast('먼저 사진을 올리거나 찾아 주세요.'); return; }
  const note = $('captainNote');
  if (btn) { btn.disabled = true; btn.textContent = '✨ 보강 중…'; }
  try {
    const out = await studioEnhance(raw);
    const img = out || raw;
    state.photo = {
      ...state.photo, img, raw, label: state.photo.label || '올린 사진',
      kind: 'ai', enhanced: true, noReenhance: true,
    };
    renderPreview();
    refreshThumbs();
    if (note) note.textContent = '올린 사진을 캡틴 AI가 보강해 POP에 넣었습니다. 마트명·품목명·판매가는 지금 틀 위치에 그대로 나옵니다.';
    toast('올린 사진을 캡틴 보강으로 다듬었습니다.');
    log('AI', `${state.name} · 올린 사진 보강 · ${state.photo.label}`);
  } catch (e) {
    if (note) note.textContent = '사진은 그대로 두었습니다. 밝기·대비만 다시 시도해 보세요.';
    toast('보강하지 못했습니다. 사진은 그대로 있습니다.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✨ 올린 사진 캡틴 보강 적용'; }
  }
}

/* 보정 토글 */
function syncEnhanceBtn() {
  const b = $('btnEnhance');
  if (!b) return;
  b.classList.toggle('on', state.enhance);
  b.setAttribute('aria-checked', String(state.enhance));
  const em = b.querySelector('em');
  if (em) em.textContent = state.enhance ? 'ON' : 'OFF';
}

async function applyEnhanceToCurrent() {
  const raw = state.photo.raw || state.photo.img;
  if (!raw) { toast('보정할 사진이 없습니다.'); return; }
  const out = await studioEnhance(raw);
  if (!out) return;
  state.photo.img = out;
  state.photo.enhanced = true;
  renderPreview();
  refreshThumbs();
}

function toggleEnhance() {
  state.enhance = !state.enhance;
  setEnhanceOn(state.enhance);
  syncEnhanceBtn();
  const p = state.photo;
  if (p && p.raw && p.kind !== 'bundled') {
    if (!state.enhance) {
      state.photo = { ...p, img: p.raw, enhanced: false };
      renderPreview();
      refreshThumbs();
    } else {
      applyEnhanceToCurrent();
    }
  }
  toast(state.enhance ? 'AI 스튜디오 보정 ON' : 'AI 스튜디오 보정 OFF');
}

function openGoogleImages() {
  const q = clean($('photoPrompt').value) || state.pop.item;
  window.open(googleImagesUrl(q), '_blank', 'noopener');
  $('photoNote').textContent = '새 창에서 이미지를 복사하거나 저장한 뒤, 이 앱에서 붙여넣기(Ctrl+V)·업로드하면 AI 스튜디오 보정이 자동으로 적용됩니다. (저작권은 사용자가 확인)';
}

/* ───────── AI 문구 ───────── */
async function runAiCopy() {
  if (!commercialGate('AI 문구')) return;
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

/* ───────── 시즌 대표이미지 ───────── */
async function renderSeasonGrid(gridEl, month, onPick) {
  if (!gridEl) return;
  const seq = (Number(gridEl.dataset.seq) || 0) + 1;
  gridEl.dataset.seq = String(seq);
  gridEl.innerHTML = '';
  const list = month === 'all' ? SEASONS : seasonsForMonth(month);
  for (const item of list) {
    if (String(seq) !== gridEl.dataset.seq) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'season-card';
    b.title = `${item.title} · ${item.sub}`;
    const cv = document.createElement('canvas');
    cv.width = 168; cv.height = 112;
    b.appendChild(cv);
    const cap = document.createElement('b');
    cap.textContent = item.title;
    const sub = document.createElement('i');
    sub.textContent = item.sub || '';
    b.appendChild(cap);
    b.appendChild(sub);
    b.addEventListener('click', () => onPick(item));
    gridEl.appendChild(b);
    seasonThumb(cv, item, 168).catch(() => {});
    await new Promise((r) => setTimeout(r, 0));
  }
}

function buildSeasonPicker(chipsId, gridId, onPick) {
  const chips = $(chipsId);
  if (!chips) return;
  const now = new Date().getMonth() + 1;
  if (chips.dataset.built !== '1') {
    chips.dataset.built = '1';
    const order = [now, ...Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => m !== now), 0, 'all'];
    order.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mon-chip' + (m === now ? ' on' : '');
      b.textContent = m === 'all' ? '전체' : m === 0 ? '상시' : m === now ? `${m}월 · 이번 달` : `${m}월`;
      b.addEventListener('click', () => {
        chips.querySelectorAll('.mon-chip').forEach((x) => x.classList.toggle('on', x === b));
        renderSeasonGrid($(gridId), m, onPick);
      });
      chips.appendChild(b);
    });
  }
  renderSeasonGrid($(gridId), now, onPick);
}

async function applySeasonPop(item) {
  try {
    const url = await seasonBlobUrl(item, 1200, 800, { label: false });
    if (!url) { toast('이미지를 만들지 못했습니다.'); return; }
    const img = await loadImage(url);
    ensurePopParts();
    state.season = { img, url, id: item.id, title: item.title };
    if (state.pop.bgMode) {
      // 배경바탕 모드 — 상품 사진은 그대로 두고, 이 일러스트를 화면 전체 배경으로 쓴다.
      renderPreview();
      refreshThumbs();
      toast(`${item.title} 일러스트를 배경바탕으로 깔았습니다.`);
      log('POP', `${state.name} · 배경바탕 ${item.id}`);
      return;
    }
    await applySource(img, url, `시즌 · ${item.title}`, 'bundled');
    if (!state.pop.event.name) {
      state.pop.event.name = item.title;
      if ($('fEvName')) $('fEvName').value = item.title;
    }
    renderPreview();
    toast(`${item.title} 대표이미지를 넣었습니다.`);
    log('POP', `${state.name} · 시즌 이미지 ${item.id}`);
  } catch (e) {
    toast('이미지를 적용하지 못했습니다. 다시 시도해 주세요.');
  }
}

async function applySeasonFlyer(item) {
  try {
    await applyFlyerSeason(item);
    toast(`${item.title} 타이틀 배너를 적용했습니다.`);
  } catch (e) {
    toast('배너를 적용하지 못했습니다.');
  }
}

/* ───────── 글자 · 폰트 · 위치 ───────── */
const ROLES = [
  { id: 'item', label: '상품명' },
  { id: 'sale', label: '할인가' },
  { id: 'orig', label: '정상가' },
  { id: 'pct', label: '할인율 배지' },
  { id: 'spec', label: '부제·단위' },
  { id: 'badge', label: '배지 문구' },
  { id: 'note', label: '한 줄 문구' },
];
let role = 'item';
let dragLock = true; /* 기본: 🔒 위치 고정 — 폰에서 캔버스를 스쳐도 글자가 움직이지 않는다 */
const fontLinks = new Set();

/* 캔버스 드래그 이동 잠금/해제 (모든 토글 버튼을 한 상태로 맞춘다) */
function syncDragLock() {
  canvas.classList.toggle('drag-on', !dragLock);
  document.querySelectorAll('[data-draglock]').forEach((b) => {
    b.classList.toggle('on', dragLock);
    b.setAttribute('aria-pressed', String(!dragLock));
    b.textContent = dragLock ? '🔒 위치 고정' : '🔓 드래그 이동 켜짐';
    b.title = dragLock
      ? '지금은 위치 고정입니다. 눌러서 끌어 옮기기를 켤 수 있습니다.'
      : '지금은 끌어서 옮길 수 있습니다. 다시 누르면 위치 고정으로 돌아갑니다.';
  });
  const hint = $('dragLockHint');
  if (hint) hint.textContent = dragLock
    ? '위치 고정 중 — 캔버스를 스쳐도 글자가 움직이지 않습니다. 글자 크기·폰트는 그대로 바꿀 수 있습니다.'
    : '드래그 이동 켜짐 — 캔버스를 끌면 선택한 항목이 움직입니다. 다 옮겼으면 다시 🔒 위치 고정을 눌러 주세요.';
}
function setDragLock(on) {
  dragLock = !!on;
  syncDragLock();
  toast(dragLock
    ? '위치 고정 — 이제 캔버스를 스쳐도 글자가 움직이지 않습니다.'
    : '드래그 이동 켜짐 — 캔버스를 끌어 선택한 항목을 옮길 수 있습니다.');
}

function roleStyle() {
  ensurePopParts();
  if (!state.pop.style[role]) state.pop.style[role] = { size: 1, dx: 0, dy: 0 };
  return state.pop.style[role];
}

async function loadFont(id) {
  const f = fontById(id);
  if (!f || !f.css) return;
  if (!fontLinks.has(id)) {
    fontLinks.add(id);
    // CSS가 실제로 적용된 뒤에 폰트를 요청해야 캔버스에 바로 반영된다
    await new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = f.css;
      link.id = `fontcss-${id}`;
      link.onload = () => resolve();
      link.onerror = () => resolve();
      document.head.appendChild(link);
      setTimeout(resolve, 2600);
    });
  } else {
    await new Promise((r) => setTimeout(r, 30));
  }
  try {
    await document.fonts.load(`400 64px ${f.family}`);
    await document.fonts.load(`700 64px ${f.family}`);
    await document.fonts.load(`800 64px ${f.family}`);
  } catch (e) { /* 폰트 서버 불통 → 기본 폴백 */ }
}

function buildFontPick() {
  const sel = $('fontPick');
  if (!sel || sel.dataset.built === '1') {
    if (sel && state.pop && state.pop.style) sel.value = state.pop.style.font || 'pretendard';
    return;
  }
  sel.dataset.built = '1';
  FONTS.forEach((f) => {
    const o = document.createElement('option');
    o.value = f.id;
    o.textContent = f.name;
    sel.appendChild(o);
  });
  sel.value = (state.pop && state.pop.style && state.pop.style.font) || 'pretendard';
}

function buildRoleChips() {
  const box = $('roleChips');
  if (!box || box.dataset.built === '1') return;
  box.dataset.built = '1';
  ROLES.forEach((r) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-item' + (r.id === role ? ' on' : '');
    b.dataset.role = r.id;
    b.textContent = r.label;
    b.addEventListener('click', () => {
      role = r.id;
      box.querySelectorAll('.chip-item').forEach((x) => x.classList.toggle('on', x.dataset.role === r.id));
      syncRoleControls();
    });
    box.appendChild(b);
  });
}

function syncRoleControls() {
  const st = roleStyle();
  const size = Math.round((st.size || 1) * 100);
  if ($('sizeRange')) $('sizeRange').value = String(Math.max(60, Math.min(180, size)));
  if ($('dxRange')) $('dxRange').value = String(Math.round((st.dx || 0) * 100));
  if ($('dyRange')) $('dyRange').value = String(Math.round((st.dy || 0) * 100));
  if ($('sizeVal')) $('sizeVal').textContent = `${size}%`;
  if ($('dxVal')) $('dxVal').textContent = String(Math.round((st.dx || 0) * 100));
  if ($('dyVal')) $('dyVal').textContent = String(Math.round((st.dy || 0) * 100));
  if ($('fontPick') && state.pop && state.pop.style) $('fontPick').value = state.pop.style.font || 'pretendard';
}

function syncFontAndRoles() {
  buildFontPick();
  buildRoleChips();
  syncRoleControls();
}

function bindLayoutTools() {
  const sel = $('fontPick');
  if (sel) {
    sel.addEventListener('change', async () => {
      ensurePopParts();
      state.pop.style.font = sel.value;
      const f = fontById(sel.value);
      toast(`${f.name} 폰트 적용 중…`);
      await loadFont(sel.value);
      renderPreview();
      refreshThumbs();
      log('POP', `${state.name} · 폰트 ${f.name}`);
      toast(`${f.name} 적용 완료`);
    });
  }
  $('sizeRange')?.addEventListener('input', (e) => {
    roleStyle().size = Number(e.target.value) / 100;
    $('sizeVal').textContent = `${e.target.value}%`;
    renderPreview();
  });
  $('dxRange')?.addEventListener('input', (e) => {
    roleStyle().dx = Number(e.target.value) / 100;
    $('dxVal').textContent = e.target.value;
    renderPreview();
  });
  $('dyRange')?.addEventListener('input', (e) => {
    roleStyle().dy = Number(e.target.value) / 100;
    $('dyVal').textContent = e.target.value;
    renderPreview();
  });
  document.querySelectorAll('[data-preset]').forEach((b) => {
    b.addEventListener('click', () => {
      const st = roleStyle();
      const p = b.dataset.preset;
      if (p === 'left') st.dx = -0.08;
      if (p === 'center') st.dx = 0;
      if (p === 'right') st.dx = 0.08;
      if (p === 'up') st.dy = -0.05;
      if (p === 'down') st.dy = 0.05;
      syncRoleControls();
      renderPreview();
    });
  });
  $('btnRoleReset')?.addEventListener('click', () => {
    state.pop.style[role] = { size: 1, dx: 0, dy: 0 };
    syncRoleControls();
    renderPreview();
    toast('이 항목을 기본값으로 되돌렸습니다.');
  });

  const evMap = { fEvName: 'name', fEvWhen: 'when', fEvNote: 'note' };
  Object.entries(evMap).forEach(([id, key]) => {
    $(id)?.addEventListener('input', (e) => {
      ensurePopParts();
      state.pop.event[key] = e.target.value;
      renderPreview();
    });
  });
  $('btnEvShow')?.addEventListener('click', () => {
    ensurePopParts();
    const on = state.pop.event.show === false;
    state.pop.event.show = on;
    const b = $('btnEvShow');
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
    const em = b.querySelector('em');
    if (em) em.textContent = on ? 'ON' : 'OFF';
    renderPreview();
  });

  // 캔버스 끌어서 선택 항목 위치 이동 (기본은 잠금 — 켰을 때만 동작)
  document.querySelectorAll('[data-draglock]').forEach((b) => {
    b.addEventListener('click', () => { drag = null; canvas.classList.remove('dragging'); setDragLock(!dragLock); });
  });
  syncDragLock();

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (dragLock) return; /* 위치 고정 중에는 포인터를 잡지 않아 페이지가 정상 스크롤된다 */
    if (state.screen !== 'studio' || !state.pop) return;
    const r = canvas.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, sx: roleStyle().dx || 0, sy: roleStyle().dy || 0, w: r.width || 1, h: r.height || 1 };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const st = roleStyle();
    st.dx = Math.max(-0.25, Math.min(0.25, drag.sx + (e.clientX - drag.x) / drag.w));
    st.dy = Math.max(-0.25, Math.min(0.25, drag.sy + (e.clientY - drag.y) / drag.h));
    syncRoleControls();
    renderPreview();
    e.preventDefault();
  });
  const endDrag = () => { drag = null; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  syncDragLock();

  $('btnContacts')?.addEventListener('click', () => {
    if (!commercialGate('POS 연락처·고객관리')) return;
    openContactsScreen();
    showScreen('contacts');
  });
  $('btnContactsBack')?.addEventListener('click', () => showScreen('studio'));

  $('btnBulkAiLocal')?.addEventListener('click', () => bulkAiCopy(true));
  $('btnBulkAiNet')?.addEventListener('click', () => bulkAiCopy(false));

  $('btnBulkTextApply')?.addEventListener('click', () => {
    if (state.mode === 'trial') { showUpgrade('blocked'); return; }
    if (!commercialGate('엑셀 대량 POP 뽑기')) return;
    const rows = bulk.parseTextBulk($('bulkText').value, bulk.MAX_ROWS);
    const note = $('bulkNote');
    if (!rows.length) { note.textContent = '인식된 줄이 없습니다. 「상품명, 정상가, 판매가」 순서인지 확인해 주세요.'; return; }
    state.bulk.rows = rows;
    state.bulk.a4Pages = [];
    renderBulkTable();
    $('btnBulkRun').disabled = false;
    updateBulkOutputButtons();
    $('bulkGalleryPanel').hidden = true;
    $('bulkA4Panel').hidden = true;
    showBulkProgress(false);
    $('bulkProgress').textContent = '';
    note.textContent = `텍스트 ${rows.length}줄을 반영했습니다. 아래 [⚡ 한 번에 POP 만들기]를 누르면 한 번에 뽑습니다.`;
  });
}

/* ───────── 렌더·용량 ───────── */
function popData() {
  const base = templateById(state.pop.templateId);
  ensurePopParts();
  /* 배색을 직접 고른 경우(샘플·AI 추천) 틀의 색만 바꿔 끼운다 — 레이아웃은 그대로 */
  const pal = state.pop.palette;
  const t = (pal && typeof pal === 'object')
    ? { ...base, bg: pal.bg || base.bg, accent: pal.accent || base.accent, ink: pal.ink || base.ink, soft: pal.soft || base.soft }
    : base;
  return {
    template: t,
    badge: state.pop.badge, item: state.pop.item, spec: state.pop.spec,
    orig: state.pop.orig, sale: state.pop.sale, period: state.pop.period, note: state.pop.note,
    mart: state.name, trial: state.mode === 'trial',
    showPct: state.showPct,
    bgMode: !!state.pop.bgMode,
    bgStyle: state.pop.bgStyle || 'margin',
    bgImg: state.season && state.season.img ? state.season.img : null,
    style: state.pop.style, event: state.pop.event,
    palette: state.pop.palette || null,
    stickers: Array.isArray(state.pop.stickers) ? state.pop.stickers.map((x) => ({ ...x })) : [],
  };
}

let renderRaf = 0, measureTimer = 0, measureSeq = 0;

function popKey() {
  const p = state.pop;
  return JSON.stringify([p.templateId, p.badge, p.item, p.spec, p.orig, p.sale, p.period, p.note,
    state.photo.url, state.photo.label, state.mode, state.name, state.showPct, p.style, p.event, p.palette, p.stickers]);
}

function renderPreview() {
  if (!state.pop) return;
  cancelAnimationFrame(renderRaf);
  renderRaf = requestAnimationFrame(() => {
    drawPop(canvas, popData(), state.photo.img);
    drawStickerOverlay();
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
  if (!commercialGate('POP 저장·다운로드')) return;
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
  bumpWorks('pop');
  window.dispatchEvent(new CustomEvent('mps:pop-saved', { detail: {
    item: state.pop.item, templateId: state.pop.templateId, bytes: enc.blob.size, mart: state.name,
    title: `${state.name} · ${state.pop.item} POP` } }));

  toast(`저장 완료 · ${kb(enc.blob.size)} · ${fname}`);
}

function resetPop() {
  const keep = state.photo;
  state.pop = makeDefaultPop(state.name);
  state.photo = keep;
  stkSel = null;
  window.dispatchEvent(new CustomEvent('mps:pop-reset'));
  syncStickerUi();
  fillFields();
  buildItemChips();
  renderPreview();
  toast('처음 상태로 되돌렸습니다.');
}

function logout() {
  if (state.mode === 'account') {
    /* 서버 계정 로그아웃 — 토큰 폐기·작업실 비우기는 계정 모듈이 맡는다 */
    state.pop = null; state.encoded = null;
    window.dispatchEvent(new CustomEvent('mps:signout'));
    return;
  }
  log('SYS', `${state.name || '체험'} 로그아웃`);
  clearSession();
  state.mode = null; state.name = ''; state.brn = ''; state.pop = null; state.loginCode = '';
  state.encoded = null;
  state.photo = { img: null, url: '', kind: 'bundled', label: '' };
  renderSavedMarts();
  document.body.classList.remove('admin-mode');
  showScreen('login');
  setMsg($('loginMsg'), 'ok', '로그아웃했습니다. 이 기기의 자동 로그인이 해제되어 다음 접속 때 다시 로그인합니다.');
}

/* 가입 코드가 지금도 유효한가 (공용 코드 또는 활성 매장 코드) */
function codeStillValid(code) {
  if (!code) return false;
  const c = String(code).toUpperCase();
  if (c === settings().code) return true;
  return stores().some((x) => String(x.code || '').toUpperCase() === c && x.status === 'active');
}

/* 이 기기에 저장된 로그인(기기 기억)을 검증해 돌려준다.
 * 정지된 가게나 무효가 된 코드는 기억을 지우고 로그인 화면으로 보낸다. */
function liveSession() {
  const s = getSession();
  if (!s || !s.name || (s.mode !== 'member' && s.mode !== 'trial' && s.mode !== 'guest' && s.mode !== 'friend')) return null;
  if (s.mode === 'friend') return { mode: 'friend', name: s.name, brn: '' };
  if (s.mode === 'member') {
    const st = (s.brn && findStore(s.name, s.brn)) || findStoreByName(s.name) || null;
    if (st) {
      if (st.status !== 'active') {
        log('SYS', `기기 기억 자동 로그인 해제: ${s.name} — 승인 정지`);
        clearSession();
        window.__mpsLoginNotice = `${s.name} 은(는) 승인이 정지된 마트입니다. 운영자에게 문의해 주세요.`;
        return null;
      }
      return { mode: 'member', name: st.name || s.name, brn: st.brn || s.brn || '', code: s.code || '' };
    }
    if (!codeStillValid(s.code)) {
      log('SYS', `기기 기억 자동 로그인 해제: ${s.name} — 가입 코드 무효`);
      clearSession();
      return null;
    }
    return { mode: 'member', name: s.name, brn: s.brn || '', code: s.code || '' };
  }
  if (s.mode === 'guest') {
    /* 임시 사용 중에 관리자가 승인했으면 자동으로 1년 자동 로그인으로 승격 */
    const st = (s.brn && findStore(s.name, s.brn)) || findStoreByName(s.name) || null;
    if (st && st.status === 'active') return { mode: 'member', name: st.name || s.name, brn: st.brn || s.brn || '', code: st.code || '' };
    /* v3: 비회원 임시 세션은 더 이상 자동 입장하지 않는다 — 로그인 화면에서 간편가입으로 */
    clearSession();
    return null;
  }
  /* v3: 옛 비회원 1회 체험 세션도 자동 입장하지 않는다 */
  clearSession();
  return null;
}

/* 마트 이름 바꾸기 — 작업실 제목의 마트 이름을 누르면 실행 */
function renameMart() {
  if (!state.name) return;
  const v = window.prompt('매장(마트) 이름을 적어 주세요. POP·전단지에 이 이름이 들어갑니다.', state.name);
  if (v == null) return;
  const nm = clean(v).slice(0, 20);
  if (nm.length < 2) return toast('마트 이름은 2자 이상이어야 합니다.');
  state.name = nm;
  if (state.mode === 'member' || state.mode === 'trial' || state.mode === 'guest' || state.mode === 'friend') {
    setSession({ mode: state.mode, name: nm, brn: state.brn || '', at: Date.now(), code: state.loginCode || '' }, state.mode === 'guest');
    rememberMart({ name: nm, brn: state.brn || '', mode: state.mode });
  }
  $('martLabel').textContent = nm;
  renderTopRight();
  log('SYS', `마트 이름 변경 → ${nm}`);
  toast(`마트 이름을 '${nm}' 로 바꿨습니다.`);
}

/* ───────── 로그인 (아이디 = 마트 이름 · 비밀번호 = 전화번호) ───────── */
function submitLogin(e) {
  if (e) e.preventDefault();
  loginClear();
  const name = clean($('martName').value);
  const pw = $('martPw') ? $('martPw').value : '';
  if (!name) {
    if ($('martPw')) $('martPw').value = '';
    return loginErr('마트 이름을 넣어 주세요.');
  }
  if (name.length < 2) {
    if ($('martPw')) $('martPw').value = '';
    return loginErr('마트 이름은 2자 이상이어야 합니다.');
  }

  const st = findStoreByName(name);

  /* 승인된 마트 — 아이디 + 비밀번호(전화번호) 확인 후 이 기기 1년 자동 로그인 */
  if (st && st.status === 'active') {
    if (!phoneOk(st, pw)) {
      log('LOGIN', `${st.name} 비밀번호 불일치`);
      if ($('martPw')) { $('martPw').value = ''; $('martPw').focus(); }
      return loginErr('비밀번호(가입 때 적은 전화번호)가 맞지 않습니다. 🔎 아래 「비밀번호 찾기(무료)」로 뒷자리를 확인해 보세요.');
    }
    if ($('martPw')) $('martPw').value = '';
    return memberIn(st.name, st.brn || '', '아이디·비밀번호 입장', st.code || '');
  }
  /* 승인 대기 — 요청은 접수된 상태, 승인 전에는 임시 사용 */
  if (st && st.status === 'pending') {
    if ($('martPw')) $('martPw').value = '';
    log('LOGIN', `${st.name} 승인 대기 중 입장(임시)`);
    return guestIn(st.name, st.brn || '', '승인 대기', true);
  }
  /* 승인 정지 */
  if (st && st.status !== 'active') {
    if ($('martPw')) $('martPw').value = '';
    log('LOGIN', `정지 마트 로그인 시도: ${st.name}`);
    return loginErr('승인이 정지된 마트입니다. 운영자에게 문의해 주세요.');
  }
  /* 아직 신청하지 않은 이름 — 승인 요청 폼을 그 자리에서 펼친다 */
  if ($('martPw')) $('martPw').value = '';
  openReqPanel(name);
  log('LOGIN', `미승인 마트 입장 시도: ${name}`);
  return loginErr(`'${name}' 은(는) 아직 승인된 마트가 아닙니다. 아래 📝 가입 승인 요청을 보내 주세요.`);
}

/* 가입 승인 요청 폼 펼치기 — 예시 안내가 바로 보인다 */
function openReqPanel(name) {
  const p = $('loginReqPanel');
  if (!p) return;
  p.hidden = false;
  if (name && $('reqName')) $('reqName').value = name;
  setTimeout(() => { if ($('reqOrg')) $('reqOrg').focus(); }, 80);
  if (p.scrollIntoView) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* 승인 요청 3칸 읽기 — ① 마트이름 ② 소속 단체 ③ 전화번호 */
function readReqFields(prefix) {
  const g = (k) => ($(prefix + k) ? clean($(prefix + k).value) : '');
  return { name: g('Name'), org: g('Org'), phone: g('Phone') };
}

function reqIssue(f) {
  if (f.name.length < 2) return { field: 'Name', msg: '마트이름을 2자 이상 적어 주세요.' };
  if (!f.org) return { field: 'Org', msg: '소속 단체를 적어 주세요. (예: 한빛마트협회)' };
  if (phoneDigits(f.phone).length < 9) return { field: 'Phone', msg: '전화번호를 숫자로 9자리 이상 적어 주세요. 이 번호가 비밀번호가 됩니다.' };
  return null;
}

function fillReqExample() {
  if ($('reqName')) $('reqName').value = clean($('martName')?.value) || 'OO마트';
  if ($('reqOrg')) $('reqOrg').value = '한빛마트협회';
  if ($('reqPhone')) $('reqPhone').value = '010-0000-0000';
  setMsg($('reqMsg'), 'ok', '예시를 채웠습니다. 마트이름·소속 단체·전화번호만 실제 내용으로 고쳐 주세요.');
}

/* 승인 요청 제출 → pending 저장 (마트이름·소속 단체·전화번호) */
function submitRequest() {
  const f = readReqFields('req');
  const m = $('reqMsg');
  const say = (kind, t) => { m.className = 'msg on ' + kind; m.textContent = t; };
  const bad = reqIssue(f);
  if (bad) { say('err', bad.msg); if ($('req' + bad.field)) $('req' + bad.field).focus(); return; }
  const ph = phoneDigits(f.phone);
  const st = requestStore(f.name, { org: f.org, phone: ph });
  if (st.status === 'suspended') { say('err', '이 마트는 승인이 정지된 상태입니다. 운영자에게 문의해 주세요.'); return; }
  log('STORE', `가입 승인 요청: ${f.name} · ${f.org} · ${maskPhone(ph)}`);
  say('ok', '승인 요청이 접수되었습니다. 관리자 승인 뒤에는 아이디=마트이름, 비밀번호=이 전화번호로 로그인됩니다.');
  toast('가입 승인 요청 접수 · 관리자 승인 대기');
  if ($('martName')) $('martName').value = f.name;
  if ($('martPw')) $('martPw').value = ph;
  renderSavedMarts();
}

/* 요청 내용을 메일 앱으로도 보내기 (다른 기기의 관리자에게 전달) */
function requestMailText(f, kind) {
  const ph = phoneDigits(f.phone);
  return [
    '[마트팝 프로] ' + (kind || '가입 승인 요청'),
    `· 마트이름: ${f.name || '-'}`,
    `· 소속 단체: ${f.org || '-'}`,
    `· 전화번호: ${ph ? fmtPhone(ph) : '-'}`,
    '',
    '(홈페이지 가입 승인 요청 화면에서 보냄)',
  ].join('\n');
}

function mailRequest() {
  const f = readReqFields('req');
  const m = $('reqMsg');
  const bad = reqIssue(f);
  if (bad) { m.className = 'msg on err'; m.textContent = bad.msg; if ($('req' + bad.field)) $('req' + bad.field).focus(); return; }
  const subj = `[POP 스튜디오] ${f.name} 가입 승인 요청`;
  window.location.href = `mailto:${BRAND.contact}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(requestMailText(f))}`;
  toast('메일 앱을 열었습니다. 내용 확인 후 보내 주세요.');
}

/* 승인 대기·임시 입장 — 기기에 1년 저장하지 않는다 */
function guestIn(name, brn, reason, requested) {
  state.mode = 'guest';
  state.name = name;
  state.brn = brn || '';
  state.loginCode = '';
  state.pop = makeDefaultPop(name);
  setSession({ mode: 'guest', name, brn: brn || '', at: Date.now(), code: '' }, true);
  rememberMart({ name, brn: brn || '', mode: 'guest' });
  log('LOGIN', `${name} 임시 입장 · ${reason}`);
  loginClear();
  setMsg($('loginMsg'), 'ok', requested
    ? '승인 요청이 접수되어 있습니다. 관리자 승인 후 바로 이용하실 수 있습니다. 승인 전에는 임시로 사용하실 수 있습니다.'
    : '임시로 입장했습니다. 가입 승인을 받으면 마트 이름만으로 1년 자동 로그인됩니다.');
  enterStudio('guest', name, brn || '');
  toast(requested ? '승인 대기 중 · 임시 사용' : '임시 입장 · 가입 승인 요청을 보내 주세요');
}

/* 등록 패널·상태 문구 동기화 (guest·trial 에서만 보인다) */
function syncRegPanel() {
  const p = $('regPanel');
  if (!p) return;
  const show = state.mode === 'guest' || state.mode === 'trial';
  p.hidden = !show;
  if (!show) return;
  const st = findStoreByName(state.name) || null;
  if ($('regName') && document.activeElement !== $('regName') && !$('regName').value) $('regName').value = state.name || '';
  if (st && $('regOrg') && document.activeElement !== $('regOrg') && !$('regOrg').value) $('regOrg').value = st.org || '';
  if (st && $('regPhone') && document.activeElement !== $('regPhone') && !$('regPhone').value) $('regPhone').value = fmtPhone(storePhone(st));
  const status = $('regStatus');
  if (status) {
    status.textContent = st && st.status === 'active' ? '✅ 승인 완료 — 1년 자동 로그인 사용 중입니다.'
      : st && st.status === 'pending' ? '⏳ 승인 대기 — 관리자 화면 [가입 매장]에서 승인하면 1년 자동 로그인이 켜집니다.'
      : st ? '⚠️ 이 마트는 승인이 정지된 상태입니다. 운영자에게 문의해 주세요.'
      : '아직 요청 전입니다. ① 마트이름 ② 소속 단체 ③ 전화번호를 적고 [승인 요청 보내기]를 누르세요.';
  }
  const b = $('btnRegSubmit');
  if (b) {
    b.textContent = st && st.status === 'pending' ? '승인 요청 다시 보내기' : '승인 요청 보내기';
    b.disabled = !!(st && st.status === 'active');
  }
}

/* 가입 승인 요청 → pending 저장 (마트이름·소속 단체·전화번호) */
function submitRegistration() {
  const f = readReqFields('reg');
  const name = f.name || state.name;
  const bad = reqIssue({ ...f, name });
  if (bad) { toast(bad.msg); if ($('reg' + bad.field)) $('reg' + bad.field).focus(); return; }
  const ph = phoneDigits(f.phone);
  const st = requestStore(name, { org: f.org, phone: ph });
  state.name = st.name || name;
  if (st.status === 'suspended') {
    syncRegPanel();
    toast('이 마트는 승인이 정지된 상태입니다. 운영자에게 문의해 주세요.');
    return;
  }
  if (state.mode === 'guest' || state.mode === 'trial') {
    state.mode = 'guest';
    setSession({ mode: 'guest', name: state.name, brn: state.brn || '', at: Date.now(), code: '' }, true);
    rememberMart({ name: state.name, brn: state.brn || '', mode: 'guest' });
  }
  $('martLabel').textContent = state.name;
  renderTopRight();
  if (st.status === 'active') { upgradeToMember(); return; }
  syncRegPanel();
  $('trialNoticeText').textContent = '승인 요청이 접수되었습니다. 관리자 승인 뒤에는 아이디=마트이름, 비밀번호=이 전화번호로 바로 로그인됩니다.';
  $('trialNotice').classList.add('on');
  $('btnRegNotice').hidden = false;
  $('btnRegNotice').textContent = '📝 승인 진행 상황';
  log('STORE', `${state.name} 가입 승인 요청 · ${f.org} · ${maskPhone(ph)}`);
  toast('승인 요청 접수 · 관리자 승인 후 바로 이용');
}

/* 관리자 승인 확인 → 1년 자동 로그인(정회원)으로 승격 */
function upgradeToMember() {
  if (state.mode !== 'guest' && state.mode !== 'trial') return false;
  const st = (state.brn && findStore(state.name, state.brn)) || findStoreByName(state.name) || null;
  if (!st || st.status !== 'active') return false;
  state.mode = 'member';
  state.name = st.name || state.name;
  state.brn = st.brn || state.brn;
  state.loginCode = st.code || state.loginCode || settings().code;
  setSession({ mode: 'member', name: state.name, brn: state.brn, at: Date.now(), code: state.loginCode });
  rememberMart({ name: state.name, brn: state.brn, mode: 'member' });
  log('LOGIN', `${state.name} 승인 완료 · 1년 자동 로그인`);
  toast(`${state.name} 승인 완료 — 1년 자동 로그인이 켜졌습니다.`);
  enterStudio('member', state.name, state.brn);
  return true;
}

function memberIn(name, brn, reason, code) {
  state.mode = 'member';
  state.name = name;
  state.brn = brn;
  state.loginCode = code || '';
  state.pop = makeDefaultPop(name);
  setSession({ mode: 'member', name, brn, at: Date.now(), code: state.loginCode });
  rememberMart({ name, brn, mode: 'member' });
  log('LOGIN', `${name} 회원 입장 · ${reason}`);
  loginClear();
  setMsg($('loginMsg'), 'ok', `${name} 님, 승인 회원으로 입장했습니다. POP 스튜디오를 사용하세요.`);
  enterStudio('member', name, brn);
  toast(`${name} · 정회원 무료 이용`);
}

/* v3: 비회원 무료 체험 1회 진입은 폐지 — 신규 사용자는 반드시 3개월 무료 간편가입으로 */
function startTrial() {
  loginClear();
  if (typeof window.__mpOpenAuth === 'function') {
    window.__mpOpenAuth('signup', { reason: '비회원 무료 체험은 종료되었습니다. 3개월 무료 회원가입 후 바로 이용하세요' });
  } else {
    toast('3개월 무료 회원가입 후 이용할 수 있습니다.');
  }
}

/* 가입 전 디자인 둘러보기(미리보기 전용) — 저장·다운로드·인쇄·AI·고객관리는 회원가입 필수 */
function startPreview() {
  loginClear();
  const name = clean($('martName')?.value) || '우리마트';
  state.mode = 'preview';
  state.name = name;
  state.brn = '';
  state.loginCode = '';
  state.pop = makeDefaultPop(name);
  log('PREVIEW', `미리보기 시작: ${name}`);
  enterStudio('preview', name, '');
  toast('미리보기 모드 · 저장·다운로드·인쇄는 3개월 무료 회원가입 후');
}

/* ───────── 비회원 안내 ───────── */
/* v3: 옛 '비회원 1회 체험' 화면 대신 —
 *   미리보기(preview) → 3개월 무료 간편가입 모달 · 만료 계정(account) → 유료 플랜 전환 안내 모달 · 구버전 승인 마트(member)·관리자 → 통과 */
function showUpgrade(kind) {
  if (state.mode === 'preview' || state.mode === 'trial' || state.mode === 'guest') {
    if (typeof window.__mpOpenAuth === 'function') return window.__mpOpenAuth('signup', { reason: '저장·다운로드·인쇄·AI' });
    return toast('3개월 무료 회원가입 후 이용할 수 있습니다.');
  }
  if (state.mode === 'account') {
    if (window.__mpsGate && typeof window.__mpsGate.openUpgrade === 'function') return window.__mpsGate.openUpgrade('');
    return;
  }
  /* 구버전 승인 마트(레거시) · 관리자 · 지인 — 제한 없음 */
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
  const plan = clean($('upPlan').value) || '마트팝 프로 이용 문의';
  const memo = clean($('upMemo').value) || '-';
  return `[마트팝 프로 문의]\n· 마트 이름: ${name}\n· 사업자등록번호: ${biz}\n· 연락처: ${tel}\n· 희망 플랜: ${plan}\n· 메모: ${memo}\n\n(홈페이지 비회원 안내 화면에서 보냄)`;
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
    b.textContent = m.mode === 'member' ? `${m.name} · 회원`
      : m.mode === 'guest' ? `${m.name} · 미등록` : `${m.name} · 체험`;
    b.addEventListener('click', () => {
      $('martName').value = m.name;
      $('btnLogin').focus();
    });
    wrap.appendChild(b);
  });
}

/* ───────── 무료 비밀번호 찾기 (마트이름 + 소속 단체) ───────── */
function openPwFind(open) {
  const p = $('pwFindPanel');
  if (!p) return;
  p.hidden = !open;
  if (!open) return;
  if ($('findName') && !$('findName').value) $('findName').value = clean($('martName').value);
  if ($('findOrg') && !$('findOrg').value) {
    const st = findStoreByName(clean($('findName').value));
    if (st && st.org) $('findOrg').value = st.org;
  }
  updateFindQuota();
  setTimeout(() => { if ($('findName')) $('findName').focus(); }, 60);
}

function updateFindQuota() {
  const q = $('findQuota');
  if (!q) return;
  const s = pwfindState();
  q.textContent = s.left > 0 ? `남은 조회 ${s.left}회` : '조회 한도 초과 — 10분 뒤 다시';
}

function findSay(kind, text) {
  const m = $('findMsg');
  if (m) { m.className = 'msg' + (text ? ' on ' + kind : ''); m.textContent = text || ''; }
}

function clearFindResult() {
  const box = $('findResult');
  if (!box) return;
  box.hidden = true;
  box.classList.remove('find-warn');
  box.innerHTML = '';
}

/* 결과 카드 — 전체 번호는 절대 그리지 않는다(가림 표시만) */
function renderFindResult(kind, st) {
  const box = $('findResult');
  if (!box) return;
  box.innerHTML = '';
  box.classList.toggle('find-warn', kind !== 'ok');
  const add = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    box.appendChild(e);
    return e;
  };
  if (kind === 'ok' && st) {
    const ph = storePhone(st);
    const p = add('p');
    p.append('비밀번호는 가입할 때 등록하신 ');
    const b = document.createElement('b');
    b.textContent = '전화번호';
    p.append(b, '입니다.');
    add('div', 'phone', maskPhone(ph));
    add('p', '', '보안을 위해 전체 번호는 가려 두었습니다. 뒤 4자리를 보고 기억나시면 그대로 입력해 주세요. 하이픈은 있어도 없어도 됩니다.');
    const btn = add('button', 'btn btn-primary btn-sm find-use', '이 마트로 로그인 화면 채우기');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      if ($('martName')) $('martName').value = st.name;
      openPwFind(false);
      if ($('martPw')) { $('martPw').value = ''; $('martPw').focus(); }
      setMsg($('loginMsg'), 'ok', `${st.name} · 비밀번호(전화번호)를 입력해 주세요.`);
    });
  } else {
    add('p', '', '이 마트는 아직 등록된 전화번호가 없습니다. 아래 무료 확인 요청을 보내 주시면 관리자가 등록해 드립니다.');
  }
  box.hidden = false;
}

function findPw() {
  clearFindResult();
  const name = clean($('findName') ? $('findName').value : '');
  const org = clean($('findOrg') ? $('findOrg').value : '');
  if (name.length < 2) { findSay('err', '마트 이름을 2자 이상 적어 주세요.'); if ($('findName')) $('findName').focus(); return; }
  if (!org) { findSay('err', '소속 단체를 적어 주세요. (예: 한빛마트협회)'); if ($('findOrg')) $('findOrg').focus(); return; }
  const q = pwfindState();
  updateFindQuota();
  if (q.left <= 0) {
    findSay('err', '무료 조회를 8회 모두 썼습니다. 10분 뒤에 다시 하시거나 아래 [📧 확인 요청 메일]을 이용해 주세요.');
    return;
  }
  const st = findStoreByName(name);
  if (!st || st.status === 'suspended') {
    pwfindFail();
    updateFindQuota();
    log('LOGIN', `비밀번호 찾기 실패(미등록·정지): ${name}`);
    findSay('err', `'${name}' 은(는) 등록된 마트가 아닙니다. 마트 이름을 확인하시거나 아래 무료 확인 요청을 이용해 주세요.`);
    return;
  }
  if (!orgMatches(st.org, org)) {
    pwfindFail();
    updateFindQuota();
    log('LOGIN', `비밀번호 찾기 실패(소속 불일치): ${name}`);
    findSay('err', '소속 단체가 등록된 내용과 다릅니다. 정확한 단체 이름을 넣어 주세요.');
    return;
  }
  pwfindReset();
  updateFindQuota();
  const ph = storePhone(st);
  if (!ph) {
    log('LOGIN', `${st.name} 비밀번호 찾기 — 등록 번호 없음`);
    findSay('warn', '마트는 확인되었지만 등록된 전화번호가 없습니다.');
    renderFindResult('nophone', st);
    return;
  }
  log('LOGIN', `${st.name} 비밀번호 찾기(무료) — ${maskPhone(ph)} 표시`);
  findSay('ok', `${st.name} 확인되었습니다. 아래 뒷자리를 보고 비밀번호를 입력해 주세요. (무료)`);
  renderFindResult('ok', st);
}

function findRequestText() {
  const name = clean($('findName') ? $('findName').value : '') || clean($('martName').value);
  const org = clean($('findOrg') ? $('findOrg').value : '');
  return [
    '[마트팝 프로] 비밀번호(전화번호) 확인 요청',
    `· 마트이름: ${name || '(미입력)'}`,
    `· 소속 단체: ${org || '(미입력)'}`,
    '· 요청: 가입할 때 등록한 전화번호(비밀번호)를 알려 주세요.',
    '',
    '(로그인 화면 「비밀번호 찾기(무료)」에서 보냄)',
  ].join('\n');
}

function findMail() {
  const name = clean($('findName') ? $('findName').value : '') || '마트';
  const subj = `[POP 스튜디오] ${name} 비밀번호(전화번호) 확인 요청`;
  window.location.href = `mailto:${BRAND.contact}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(findRequestText())}`;
  toast('메일 앱을 열었습니다. 내용 확인 후 보내 주세요.');
}

async function findCopy() {
  const text = findRequestText();
  try {
    await navigator.clipboard.writeText(text);
    findSay('ok', '확인 요청 내용을 복사했습니다. 캡틴(관리자)에게 붙여넣어 주세요.');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); findSay('ok', '확인 요청 내용을 복사했습니다.'); }
    catch (err) { findSay('err', '복사가 막혔습니다. 아래 요청 내용을 직접 적어 주세요: ' + text.replace(/\n/g, ' / ')); }
    ta.remove();
  }
}

/* ───────── 💝 선행·짤푼 기부금 모음함 (기본 잠금) ───────── */
function renderDonateHub() {
  const sec = $('donateHub');
  if (!sec) return;
  const s = donateState();
  const adminPreview = state.mode === 'admin';
  const open = s.open || adminPreview;
  sec.dataset.state = open ? 'open' : 'locked';
  if ($('dhubLocked')) $('dhubLocked').hidden = open;
  if ($('dhubOpen')) $('dhubOpen').hidden = !open;
  if (!open) return;
  const w = works();
  if ($('dhPop')) $('dhPop').textContent = String(w.pop);
  if ($('dhFlyer')) $('dhFlyer').textContent = String(w.flyer);
  if ($('dhPoint')) $('dhPoint').textContent = `${(w.pop + w.flyer) * 10} P`;
  if ($('dhMart')) $('dhMart').textContent = state.name || '—';
  if ($('dhubBadge')) $('dhubBadge').textContent = !s.open && adminPreview ? '관리자 미리보기' : '참여 현황';
}

function donateLockedTap() {
  toast('선행·짤푼 기부금 모음함은 오픈 준비 중입니다. 운영자가 공개하면 바로 열립니다.');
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

/* ───────── 📊 엑셀 대량 POP 뽑기 ───────── */
let bulkTplReady = false;
let bulkSplitReady = false;
const bulkImgCache = new Map();
function bulkLoadImage(src) {
  if (!src) return Promise.resolve(null);
  if (!bulkImgCache.has(src)) bulkImgCache.set(src, loadImage(src).catch(() => null));
  return bulkImgCache.get(src);
}

function updateBulkOutputButtons() {
  const rows = state.bulk && state.bulk.rows ? state.bulk.rows : [];
  const valid = rows.filter((r) => !(r.errors && r.errors.length)).length;
  const items = state.bulk && state.bulk.items ? state.bulk.items.length : 0;
  if ($('btnZip')) $('btnZip').disabled = !items;
  if ($('btnBulkA4Print')) $('btnBulkA4Print').disabled = !valid;
  if ($('btnBulkA4Save')) $('btnBulkA4Save').disabled = !valid;
}

function showBulkProgress(on) {
  const wrap = $('bulkProgWrap');
  if (wrap) wrap.hidden = !on;
  if (!on) {
    const fill = $('bulkProgFill');
    if (fill) fill.style.width = '0%';
    const c = $('btnBulkCancel');
    if (c) { c.hidden = true; c.disabled = false; c.textContent = '■ 중지'; }
  }
}

function setBulkProgress(done, total, label) {
  const fill = $('bulkProgFill');
  if (fill) fill.style.width = (total ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0) + '%';
  if ($('bulkProgress')) $('bulkProgress').textContent = label != null ? label : `${done} / ${total}장 렌더링 중…`;
  const c = $('btnBulkCancel');
  if (c && !c.hidden) c.disabled = state.bulk.cancelRequested;
}

function openBulk() {
  if (!state.pop) return;
  if (!commercialGate('엑셀 대량 POP 뽑기')) return;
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
  const sp = $('bulkA4Split');
  if (sp && !bulkSplitReady) {
    sp.innerHTML = '';
    A4_SPLITS.forEach((s) => {
      const o = document.createElement('option');
      o.value = String(s.n);
      o.textContent = `${s.name} · ${s.desc}`;
      sp.appendChild(o);
    });
    sp.value = '4';
    bulkSplitReady = true;
  }
  if (state.bulk.rows.length) renderBulkTable();
  showScreen('bulk');
}

async function bulkLoad(file) {
  const note = $('bulkNote');
  if (!file) return;
  if (state.bulk.running || state.bulk.a4Busy) { toast('지금 POP를 만드는 중입니다. 끝나거나 중지한 뒤 올려 주세요.'); return; }
  note.textContent = '파일을 읽는 중…';
  try {
    const rows = await bulk.parseFile(file, { includeInvalid: true });
    state.bulk.items.forEach((it) => { if (it.url) URL.revokeObjectURL(it.url); });
    state.bulk.items = [];
    state.bulk.a4Pages = [];
    state.bulk.runOpts = null;
    state.bulk.editTimers = {};
    state.bulk.editSeq = {};
    state.bulk.rows = rows;
    renderBulkTable();
    const errN = rows.filter((r) => r.errors.length).length;
    const okN = rows.length - errN;
    note.textContent = rows.length
      ? `${file.name} · ${rows.length}행을 읽었습니다${errN ? ` (오류 ${errN}행 — 표에서 바로 고칠 수 있어요)` : ' · 오류 0행'}`
      : `${file.name} 에서 읽을 행이 없습니다. 첫 줄이 제목인지 확인해 주세요.`;
    $('btnBulkRun').disabled = !rows.length;
    $('bulkGalleryPanel').hidden = true;
    $('bulkA4Panel').hidden = true;
    $('bulkGallery').innerHTML = '';
    $('bulkA4Preview').innerHTML = '';
    if ($('bulkA4Note')) $('bulkA4Note').textContent = '';
    showBulkProgress(false);
    $('bulkProgress').textContent = '';
    updateBulkOutputButtons();
    if (errN) toast(`오류 ${errN}행이 있습니다. 표의 빨간 행을 고쳐 주세요.`);
  } catch (e) {
    note.textContent = (e && e.message) ? e.message : '파일을 읽지 못했습니다. CSV로 다시 시도해 주세요.';
  }
}

const BULK_HEAD = '<tr><th>행</th><th>상품명</th><th>규격</th><th>정상가</th><th>할인가</th><th>할인율(자동)</th><th>상태</th><th>배지문구</th><th>틀번호</th></tr>';

function bulkSummaryText(rows) {
  const ok = rows.filter((r) => r.status === 'ok').length;
  const warn = rows.filter((r) => r.status === 'warn').length;
  const err = rows.filter((r) => r.status === 'error').length;
  return `정상 ${ok} · 할인없음 ${warn} · 오류 ${err} — 표의 숫자를 고치면 할인율과 POP가 바로 다시 계산됩니다.`;
}

function renderBulkTable() {
  const wrap = $('bulkTableWrap');
  wrap.innerHTML = '';
  const rows = state.bulk.rows;
  $('bulkCount').textContent = rows.length ? `${rows.length}행` : '';
  if ($('bulkSummary')) $('bulkSummary').textContent = rows.length ? bulkSummaryText(rows) : '';
  if (!rows.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = '아직 파일이 없습니다. 위에서 엑셀(.xlsx/.xls)이나 CSV를 올려 주세요.';
    wrap.appendChild(p);
    updateBulkOutputButtons();
    return;
  }
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML = BULK_HEAD;
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  const labels = { item: '상품명', spec: '규격', orig: '정상가', sale: '할인가', badge: '배지문구', tpl: '틀번호' };
  rows.forEach((r, i) => {
    const info = bulk.rowStatusInfo(r);
    const tr = document.createElement('tr');
    tr.dataset.row = String(i);
    tr.className = 'bt-row ' + info.status;
    const tdNo = document.createElement('td');
    tdNo.className = 'bt-no';
    tdNo.textContent = r.rowNo;
    tr.appendChild(tdNo);
    const addInput = (k, value, cls, extra) => {
      const td = document.createElement('td');
      const inp = document.createElement('input');
      inp.className = 'bt-in ' + (cls || '');
      inp.type = 'text';
      inp.dataset.k = k;
      inp.dataset.row = String(i);
      inp.value = value == null ? '' : String(value);
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      inp.setAttribute('aria-label', `${r.rowNo}행 ${labels[k] || k}`);
      if (extra) Object.entries(extra).forEach(([ek, ev]) => { inp[ek] = ev; });
      td.appendChild(inp);
      tr.appendChild(td);
    };
    addInput('item', r.item, 'bt-item');
    addInput('spec', r.spec, 'bt-spec');
    addInput('orig', r.orig == null ? (r.origRaw || '') : r.orig, 'bt-num', { inputMode: 'numeric' });
    addInput('sale', r.sale == null ? (r.saleRaw || '') : r.sale, 'bt-num', { inputMode: 'numeric' });
    const tdRate = document.createElement('td');
    tdRate.className = 'bt-rate ' + info.status;
    tdRate.textContent = info.rate > 0 ? `${info.rate}%` : '—';
    tr.appendChild(tdRate);
    const tdSt = document.createElement('td');
    tdSt.className = 'bt-status ' + info.status;
    tdSt.textContent = info.text;
    tr.appendChild(tdSt);
    addInput('badge', r.badge || '', 'bt-badge');
    addInput('tpl', r.tpl || '', 'bt-tpl');
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  updateBulkOutputButtons();
}

function refreshBulkRowCells(i) {
  const rows = state.bulk.rows;
  const r = rows[i];
  const tr = $('bulkTableWrap').querySelector(`tr[data-row="${i}"]`);
  if (!tr || !r) return;
  const info = bulk.rowStatusInfo(r);
  tr.className = 'bt-row ' + info.status;
  const rate = tr.querySelector('.bt-rate');
  if (rate) { rate.className = 'bt-rate ' + info.status; rate.textContent = info.rate > 0 ? `${info.rate}%` : '—'; }
  const st = tr.querySelector('.bt-status');
  if (st) { st.className = 'bt-status ' + info.status; st.textContent = info.text; }
  if ($('bulkSummary')) $('bulkSummary').textContent = bulkSummaryText(rows);
  updateBulkOutputButtons();
}

function onBulkTableInput(e) {
  const inp = e.target && e.target.closest ? e.target.closest('.bt-in') : null;
  if (!inp || !inp.dataset || inp.dataset.row == null) return;
  const i = Number(inp.dataset.row);
  const r = state.bulk.rows[i];
  if (!r) return;
  const k = inp.dataset.k;
  const v = inp.value;
  if (k === 'orig') { r.origRaw = v; r.orig = bulk.parsePrice(v); }
  else if (k === 'sale') { r.saleRaw = v; r.sale = bulk.parsePrice(v); }
  else r[k] = v;
  bulk.validateRow(r);
  refreshBulkRowCells(i);
  scheduleBulkRowRerender(i);
}

function scheduleBulkRowRerender(i) {
  if (!state.bulk.runOpts) return;   /* 아직 POP를 만든 적이 없으면 표 계산만 갱신 */
  const timers = state.bulk.editTimers;
  if (timers[i]) clearTimeout(timers[i]);
  timers[i] = setTimeout(() => { delete timers[i]; bulkRerenderRow(i); }, 350);
}

async function bulkRerenderRow(i) {
  const r = state.bulk.rows[i];
  const opts = state.bulk.runOpts;
  if (!r || !opts) return;
  const seq = (state.bulk.editSeq[i] = (state.bulk.editSeq[i] || 0) + 1);
  const pos = state.bulk.items.findIndex((it) => it.rowIndex === i);
  if (r.errors && r.errors.length) {
    if (pos >= 0) {
      const old = state.bulk.items[pos];
      if (old.url) URL.revokeObjectURL(old.url);
      state.bulk.items.splice(pos, 1);
      const card = $('bulkGallery').querySelector(`.bg-item[data-row="${i}"]`);
      if (card) card.remove();
      $('bulkGalleryCount').textContent = `${state.bulk.items.length}장`;
      updateBulkOutputButtons();
    }
    return;
  }
  try {
    const item = await bulk.renderOneRow(r, i, opts);
    if (state.bulk.editSeq[i] !== seq) return;
    if (pos >= 0) {
      const old = state.bulk.items[pos];
      if (old.url) URL.revokeObjectURL(old.url);
      old.name = item.name; old.rowNo = item.rowNo; old.template = item.template;
      old.rate = item.rate; old.orig = item.orig; old.sale = item.sale;
      old.blob = item.blob; old.bytes = item.bytes; old.url = '';
      updateBulkGalleryItem(old);
    } else {
      state.bulk.items.push(item);
      state.bulk.items.sort((a, b) => a.rowIndex - b.rowIndex);
      renderBulkGallery();
    }
    $('bulkGalleryPanel').hidden = false;
    updateBulkOutputButtons();
  } catch (e) { /* 한 행 갱신 실패는 다음 편집이나 다시 만들기로 복구 */ }
}

/* 전체 목록 캡틴 AI 문구 보정 (POP 배지) */
async function bulkAiCopy(localOnly) {
  const rows = state.bulk.rows;
  if (!rows.length) { toast('먼저 상품 목록을 불러오세요.'); return; }
  const prog = $('bulkAiProg');
  const netLimit = localOnly ? 0 : Math.min(8, rows.length);
  let done = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.errors && r.errors.length) continue;
    const ctx = { mart: state.name, item: r.item, spec: r.spec, orig: r.orig, sale: r.sale };
    let res = null;
    if (i < netLimit) {
      try { res = await aiCopy(ctx); } catch (e) { res = null; }
    }
    if (!res) res = localCopy(ctx);
    r.badge = res.badge;
    done++;
    if (prog && (i % 5 === 0 || i === rows.length - 1)) {
      prog.textContent = `${done}/${rows.length} 문구 보정 중…`;
      await new Promise((res2) => setTimeout(res2, 0));
    }
  }
  renderBulkTable();
  if (prog) prog.textContent = `${done}개 상품의 배지 문구를 채웠습니다${netLimit ? ` (AI ${netLimit}개 + 내장 ${done - netLimit}개)` : ' (내장 엔진)'}.`;
  if (state.bulk.runOpts && state.bulk.items.length) {
    state.bulk.items.forEach((it) => scheduleBulkRowRerender(it.rowIndex));
  }
  log('AI', `${state.name} · 일괄 문구 ${done}개`);
  toast(`${done}개 문구를 만들었습니다.`);
}

async function bulkRun() {
  if (state.bulk.running) return;
  const rows = state.bulk.rows;
  if (!rows.length) return;
  if (state.mode === 'trial') { showUpgrade('blocked'); return; }
  if (!commercialGate('엑셀 대량 POP 뽑기')) return;
  const validN = rows.filter((r) => !(r.errors && r.errors.length)).length;
  if (!validN) {
    showBulkProgress(true);
    setBulkProgress(0, 0, '만들 수 있는 행이 없습니다. 표의 빨간 오류 행을 먼저 고쳐 주세요.');
    const c0 = $('btnBulkCancel');
    if (c0) c0.hidden = true;
    return;
  }
  const btn = $('btnBulkRun');
  const prog = $('bulkProgress');
  btn.disabled = true;
  state.bulk.running = true;
  state.bulk.cancelRequested = false;
  state.bulk.items.forEach((it) => { if (it.url) URL.revokeObjectURL(it.url); });
  state.bulk.items = [];
  state.bulk.editSeq = {};
  $('bulkGallery').innerHTML = '';
  $('bulkGalleryPanel').hidden = true;
  updateBulkOutputButtons();
  showBulkProgress(true);
  const cancelBtn = $('btnBulkCancel');
  if (cancelBtn) { cancelBtn.hidden = false; cancelBtn.disabled = false; cancelBtn.textContent = '■ 중지'; }
  setBulkProgress(0, validN, `0 / ${validN}장 렌더링 중…`);
  const runOpts = {
    mart: state.name, templateId: $('bulkTpl').value,
    period: state.pop.period, showPct: state.showPct,
    style: state.pop.style, event: state.pop.event,
    fallbackImg: state.photo.img, imageLoader: bulkLoadImage,
  };
  state.bulk.runOpts = runOpts;
  try {
    const items = await bulk.renderRows(rows, { ...runOpts, isCancelled: () => state.bulk.cancelRequested }, (done, total, name) => {
      setBulkProgress(done, total, `${done} / ${total}장 렌더링 중…${name ? ' · ' + name : ''}`);
    });
    state.bulk.items = items;
    renderBulkGallery();
    const over = items.filter((i) => i.bytes > MAX_BYTES).length;
    if (items.cancelled) {
      setBulkProgress(items.length, validN, `중지됨 · ${items.length} / ${validN}장까지 완성 (여기까지 저장·인쇄할 수 있어요)`);
    } else {
      setBulkProgress(validN, validN, `${items.length}장 완성${over ? ` · ${over}장 용량 초과` : ' · 전부 1MB 이하'}`);
    }
    log('BULK', `${state.name} · ${items.length}장 일괄 생성${items.cancelled ? ' (중지)' : ''}`);
    toast(items.cancelled ? `${items.length}장을 만들고 멈췄습니다.` : `${items.length}장을 만들었습니다.`);
  } catch (e) {
    if (prog) prog.textContent = '만들지 못했습니다: ' + ((e && e.message) || e);
  } finally {
    state.bulk.running = false;
    state.bulk.cancelRequested = false;
    btn.disabled = false;
    if (cancelBtn) cancelBtn.hidden = true;
    updateBulkOutputButtons();
  }
}

function cancelBulkRun() {
  if (!state.bulk.running && !state.bulk.a4Busy) return;
  state.bulk.cancelRequested = true;
  const c = $('btnBulkCancel');
  if (c) { c.disabled = true; c.textContent = '중지하는 중…'; }
  if ($('bulkProgress')) $('bulkProgress').textContent = '중지하는 중…';
}

function bulkGalleryCard(it, i) {
  const card = document.createElement('div');
  card.className = 'bg-item';
  card.dataset.row = String(it.rowIndex != null ? it.rowIndex : i);
  const img = document.createElement('img');
  it.url = URL.createObjectURL(it.blob);
  img.src = it.url;
  img.alt = it.name;
  img.loading = 'lazy';
  img.decoding = 'async';
  const meta = document.createElement('div');
  meta.className = 'meta';
  const left = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = it.name;
  const sp = document.createElement('span');
  sp.textContent = ` · ${kb(it.bytes)}${it.rate ? ` · ${it.rate}%` : ''}`;
  left.appendChild(b); left.appendChild(sp);
  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = '저장';
  save.addEventListener('click', () => bulk.triggerDownload(it.blob, `${String(i + 1).padStart(3, '0')}_${it.name}.jpg`));
  meta.appendChild(left); meta.appendChild(save);
  card.appendChild(img); card.appendChild(meta);
  return card;
}

function renderBulkGallery() {
  const box = $('bulkGallery');
  box.innerHTML = '';
  $('bulkGalleryPanel').hidden = !state.bulk.items.length;
  $('bulkGalleryCount').textContent = `${state.bulk.items.length}장`;
  state.bulk.items.forEach((it, i) => box.appendChild(bulkGalleryCard(it, i)));
  updateBulkOutputButtons();
}

function updateBulkGalleryItem(item) {
  const card = $('bulkGallery').querySelector(`.bg-item[data-row="${item.rowIndex}"]`);
  if (!card) { renderBulkGallery(); return; }
  item.url = URL.createObjectURL(item.blob);
  const img = card.querySelector('img');
  if (img) { img.src = item.url; img.alt = item.name; }
  const b = card.querySelector('.meta b');
  if (b) b.textContent = item.name;
  const sp = card.querySelector('.meta span');
  if (sp) sp.textContent = ` · ${kb(item.bytes)}${item.rate ? ` · ${item.rate}%` : ''}`;
  $('bulkGalleryCount').textContent = `${state.bulk.items.length}장`;
}

async function bulkZip() {
  if (!state.bulk.items.length) return;
  if (!commercialGate('ZIP 저장')) return;
  const prog = $('bulkProgress');
  try {
    toast('ZIP을 만드는 중입니다…');
    showBulkProgress(true);
    if (prog) prog.textContent = 'ZIP 묶는 중… 0%';
    await bulk.zipAndDownload(state.bulk.items, `POP_일괄_${ymd(new Date())}.zip`,
      (pct) => { if (prog) prog.textContent = `ZIP 묶는 중… ${Math.round(pct)}%`; });
    toast('ZIP 다운로드를 시작했습니다.');
    if (prog) prog.textContent = `${state.bulk.items.length}장을 ZIP으로 묶었습니다.`;
  } catch (e) {
    toast('ZIP 생성 실패 — 개별 저장을 이용해 주세요.');
  }
}

function renderBulkA4Preview(pages) {
  const box = $('bulkA4Preview');
  const panel = $('bulkA4Panel');
  if (!box || !panel) return;
  box.innerHTML = '';
  panel.hidden = !pages.length;
  $('bulkA4Count').textContent = pages.length ? `${pages.length}장` : '';
  pages.slice(0, 12).forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'a4-page-card';
    card.appendChild(p.thumb);
    const b = document.createElement('b');
    b.textContent = `${i + 1}쪽 · ${kb(p.bytes)}`;
    card.appendChild(b);
    box.appendChild(card);
  });
  if (pages.length > 12) {
    const more = document.createElement('p');
    more.className = 'save-note';
    more.textContent = `…외 ${pages.length - 12}장 (인쇄·ZIP에는 전부 들어갑니다)`;
    box.appendChild(more);
  }
}

async function bulkA4(print) {
  if (state.bulk.a4Busy) return;
  const rows = state.bulk.rows;
  if (!rows.length) return;
  if (state.mode === 'trial') { showUpgrade('blocked'); return; }
  if (!commercialGate('A4 인쇄·저장')) return;
  const validN = rows.filter((r) => !(r.errors && r.errors.length)).length;
  if (!validN) { toast('만들 수 있는 행이 없습니다. 오류 행을 먼저 고쳐 주세요.'); return; }
  const splitSel = $('bulkA4Split');
  const splitN = Number(splitSel && splitSel.value) || 4;
  const split = A4_SPLITS.find((s) => s.n === splitN) || A4_SPLITS[2];
  state.bulk.a4Busy = true;
  state.bulk.cancelRequested = false;
  const btnP = $('btnBulkA4Print');
  const btnS = $('btnBulkA4Save');
  if (btnP) btnP.disabled = true;
  if (btnS) btnS.disabled = true;
  showBulkProgress(true);
  const cancelBtn = $('btnBulkCancel');
  if (cancelBtn) { cancelBtn.hidden = false; cancelBtn.disabled = false; cancelBtn.textContent = '■ 중지'; }
  setBulkProgress(0, validN, 'A4 페이지 준비 중…');
  try {
    const res = await buildBulkA4Pages(rows, {
      templateId: $('bulkTpl').value, mart: state.name,
      period: state.pop.period, showPct: state.showPct,
      style: state.pop.style, event: state.pop.event,
      fallbackImg: state.photo.img, cut: true,
    }, splitN, (phase, done, total, name) => {
      if (phase === 'prep') setBulkProgress(done, total, `사진 준비 ${done} / ${total}…${name ? ' ' + name : ''}`);
      else setBulkProgress(done, total, `A4 ${total}장 중 ${done}장 만드는 중…`);
    }, () => state.bulk.cancelRequested);
    state.bulk.a4Pages = res.pages || [];
    renderBulkA4Preview(state.bulk.a4Pages);
    if (res.cancelled) {
      setBulkProgress(res.pages.length, res.total || 1, `중지됨 · A4 ${res.pages.length}장까지 만듦`);
      return;
    }
    if ($('bulkA4Note')) $('bulkA4Note').textContent = `${res.count}개 상품 → ${split.name} ${res.pages.length}장으로 나눴습니다.`;
    if (print) {
      setBulkProgress(validN, validN, `A4 ${res.pages.length}장 인쇄 창을 여는 중…`);
      await printBlobPages(res.pages);
      setBulkProgress(validN, validN, `A4 ${res.pages.length}장 인쇄 준비 완료 — 인쇄 창에서 용지 A4 · 여백 없음을 고르세요`);
    } else {
      const base = `${state.name || '우리마트'}_POP_A4${split.n}분할_${ymd(new Date())}`;
      setBulkProgress(validN, validN, 'A4 페이지 ZIP 묶는 중… 0%');
      const bytes = await zipPagesDownload(res.pages, base, (pct) => setBulkProgress(validN, validN, `A4 페이지 ZIP 묶는 중… ${Math.round(pct)}%`));
      toast(`A4 ${res.pages.length}장을 저장했습니다 (${kb(bytes)}).`);
      setBulkProgress(validN, validN, `A4 ${res.pages.length}장 저장 완료 · ${kb(bytes)}`);
    }
  } catch (e) {
    if ($('bulkProgress')) $('bulkProgress').textContent = 'A4 페이지를 만들지 못했습니다: ' + ((e && e.message) || e);
  } finally {
    state.bulk.a4Busy = false;
    state.bulk.cancelRequested = false;
    if (cancelBtn) cancelBtn.hidden = true;
    updateBulkOutputButtons();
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
    if (!state.name) state.name = '마트팝 프로';
    if (!state.pop) state.pop = makeDefaultPop(state.name);
    enterStudio('admin', state.name, '');
  },
  /* 관리자 잠금 — 작업실 화면도 일반 모드로 돌아간다(관리자 칩·도구 숨김) */
  onLock() {
    if (state.mode !== 'admin') return;
    state.mode = 'member';
    renderTopRight();
    renderDonateHub();
  },
  /* 관리자 전용 도구 — 일반 사용자 화면에는 노출되지 않는다 */
  async onTool(kind) {
    state.mode = 'admin';
    if (!state.name) state.name = '마트팝 프로';
    if (!state.pop) state.pop = makeDefaultPop(state.name);
    await enterStudio('admin', state.name, state.brn || '');
    if (kind === 'flyer') goFlyer();
    else if (kind === 'contacts') { openContactsScreen(); showScreen('contacts'); }
  },
});

/* ───────── 부트 ───────── */
async function boot() {
  /* 구버전 승인 마트 로그인은 ?legacy_union=1 일 때만 주입 — 기본 앞페이지 DOM 에는 폼 자체가 없다 */
  if (LEGACY_UNION) {
    try { const legacy = await import('./commercial/legacy-union.js'); legacy.injectLegacyUnion(); } catch (e) { /* 무시 */ }
  }
  $('upBiz').addEventListener('input', (e) => {
    e.target.value = fmtBrn(digits(e.target.value));
  });
  if (LEGACY_UNION) {
    $('loginForm')?.addEventListener('submit', submitLogin);
    $('martPw')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitLogin(e); });
    $('btnFindPw')?.addEventListener('click', () => {
      const p = $('pwFindPanel');
      if (!p) return;
      openPwFind(p.hidden);
      if (!p.hidden) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('btnFindPwGo')?.addEventListener('click', findPw);
    $('btnFindMail')?.addEventListener('click', findMail);
    $('btnFindCopy')?.addEventListener('click', findCopy);
    $('btnFindClose')?.addEventListener('click', () => { openPwFind(false); clearFindResult(); findSay('', ''); });
    ['findName', 'findOrg'].forEach((id) => $(id)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); findPw(); } }));
    ['reqPhone', 'regPhone'].forEach((id) => $(id)?.addEventListener('blur', (e) => {
      const d = phoneDigits(e.target.value);
      if (d.length >= 9) e.target.value = fmtPhone(d);
    }));
    $('btnRegMail')?.addEventListener('click', () => {
      const f = readReqFields('reg');
      if (reqIssue({ ...f, name: f.name || state.name })) return toast('① 마트이름 ② 소속 단체 ③ 전화번호를 먼저 적어 주세요.');
      const subj = `[POP 스튜디오] ${f.name || state.name} 가입 승인 요청`;
      window.location.href = `mailto:${BRAND.contact}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(requestMailText(f))}`;
      toast('메일 앱을 열었습니다. 내용 확인 후 보내 주세요.');
    });
  }
  $('btnDhubLocked')?.addEventListener('click', donateLockedTap);
  window.addEventListener('mps:donate', renderDonateHub);
  window.addEventListener('mps:works', () => { if (!$('donateHub').hidden) renderDonateHub(); });
  renderDonateHub();
  $('btnTrial').addEventListener('click', startPreview);
  if (LEGACY_UNION) {
    $('btnRegGuide')?.addEventListener('click', () => {
      const p = $('loginReqPanel');
      if (!p) return;
      if (p.hidden) openReqPanel(clean($('martName').value));
      else { p.hidden = true; $('btnRegGuide').textContent = '📝 가입 승인 요청'; return; }
      $('btnRegGuide').textContent = '✕ 승인 요청 닫기';
    });
    $('btnReqFill')?.addEventListener('click', fillReqExample);
    $('btnReqSubmit')?.addEventListener('click', submitRequest);
    $('btnReqMail')?.addEventListener('click', mailRequest);
    $('btnRegSubmit')?.addEventListener('click', submitRegistration);
    $('btnRegNotice')?.addEventListener('click', () => {
      const p = $('regPanel');
      if (!p) return;
      p.hidden = false;
      p.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => { $('regName').focus(); }, 300);
    });
    /* 관리자 승인 감지 — 같은 기기에서 관리자가 승인하면 바로 승인 회원(1년 자동 로그인)으로 승격 */
    window.addEventListener('mps:stores', () => { if (state.screen === 'studio') syncRegPanel(); upgradeToMember(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) upgradeToMember(); });
  }
  $('btnBackLogin').addEventListener('click', () => showScreen('login'));
  $('btnBackStudio').addEventListener('click', () => {
    if (state.pop) { showScreen('studio'); renderPreview(); } else showScreen('login');
  });
  $('btnSendReq').addEventListener('click', sendRequest);
  $('btnCopyReq').addEventListener('click', copyRequest);

  bindOnce();
  bindLayoutTools();
  initStickerUi();
  buildSeasonPicker('monthChips', 'seasonGrid', applySeasonPop);
  buildSeasonPicker('monthChips2', 'seasonGrid2', applySeasonFlyer);
  initContacts({ toast, log, getMart: () => state.name || '우리마트' });
  renderSavedMarts();
  /* 승인 목록·기부금 모음함 공개 상태를 저장소에서 받아 로컬에 합치기 (실패해도 그대로 진행) */
  await Promise.all([
    syncPublishedStores().catch(() => {}),
    syncDonationState().catch(() => {}),
  ]);
  renderDonateHub();
  let hasAccount = false;
  try { hasAccount = !!localStorage.getItem('mps.token'); } catch (e) { hasAccount = false; }
  /* 기본 앞페이지는 상용화 계정(mps.token)만 자동 입장 — 구버전 승인 마트 기기 기억은 ?legacy_union=1 에서만 */
  const sess = (hasAccount || !LEGACY_UNION) ? null : liveSession();
  if (!sess && state.mode !== 'account') {
    showScreen('login');
    if (window.__mpsLoginNotice) { setMsg($('loginMsg'), 'err', window.__mpsLoginNotice); window.__mpsLoginNotice = ''; }
  } else {
    /* 기기 기억 로그인 — 틀 목록을 기다리지 않고 바로 작업실로 (로그인 화면이 스치지 않게) */
    state.mode = sess.mode; state.name = sess.name; state.brn = sess.brn || ''; state.loginCode = sess.code || '';
    state.pop = makeDefaultPop(sess.name);
    enterStudio(sess.mode, sess.name, sess.brn || '');
    if (sess.mode === 'member') toast(`${sess.name} · 기기 기억으로 자동 입장했습니다.`);
  }

  // 동적 POP 틀 목록 (data/pop-templates.json) — 늦게 도착하면 mps:templates 이벤트가 화면을 갱신한다
  await loadTemplates().catch(() => {});
  window.dispatchEvent(new CustomEvent('mps:templates'));

  admin.handleQuery();

  initFlyer({
    getMart: () => state.name || '우리마트',
    getMode: () => state.mode,
    canUse: () => commercialGate('전단지 저장·공유'),
    onBlocked: () => {},
    consumeTrial: () => {},
    toast,
    log,
    bumpWorks,
    openContacts: () => { if (!commercialGate('POS 연락처·고객관리')) return; openContactsScreen(); showScreen('contacts'); },
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (state.screen === 'flyer') openFlyer(); });
    if (document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', () => {
        if (state.screen === 'studio' && state.pop) { renderPreview(); refreshThumbs(); }
      });
    }
  }

  initA4({
    getPop: popData,
    getImage: () => state.photo.img,
    getKey: popKey,
    getMart: () => state.name || '우리마트',
    gate: () => !commercialGate('A4 인쇄·저장'),
    onBlocked: () => {},
    getBulkText: () => {
      const ta = $('bulkText');
      if (ta && ta.value.trim()) return ta.value;
      const rows = (state.bulk && state.bulk.rows) || [];
      return rows.map((r) => [r.item, r.orig, r.sale, r.spec].filter((v) => v !== '' && v != null).join(', ')).join('\n');
    },
    toast,
    log,
  });

  syncEnhanceBtn();
  initCaptain({
    currentItem: () => (state.pop && state.pop.item) || '',
    applyImage: (img, url, label) => {
      if (state.screen === 'flyer') { applyFlyerPhoto(img, url, label); return; }
      applySource(img, url, label || '캡틴 AI 연출', 'ai');
    },
    enhanceCurrent: () => {
      if (state.screen === 'flyer') applyFlyerPhoto(null, '', '', { enhanceOnly: true });
      else applyEnhanceToCurrent().then(() => toast('현재 사진에 스튜디오 보정을 적용했습니다.'));
    },
    log,
  });

  window.dispatchEvent(new CustomEvent('mps:booted'));

  if ('serviceWorker' in navigator) {
    const reg = () => navigator.serviceWorker.register('sw.js').catch(() => {});
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }
}


/* ═══════════════════════════════════════════════════════════════════════
 * 외부 모듈 연결 — 계정 작업실(commercial/workspace.js) · 샘플 갤러리
 * (commercial/samples.js) · AI(commercial/ai-studio.js) · 팩스(commercial/fax.js)
 * 이 파일의 state 는 모듈 안에 갇혀 있으므로, 필요한 동작만 여기서 연다.
 * ═══════════════════════════════════════════════════════════════════════ */
function rememberItem(entry) {
  if (!entry || !entry.name) return;
  const list = Array.isArray(state.items) ? state.items : [];
  const key = String(entry.name).replace(/\s+/g, '');
  const next = list.filter((x) => String(x.name).replace(/\s+/g, '') !== key);
  next.unshift({ name: String(entry.name).slice(0, 24), spec: String(entry.spec || '').slice(0, 26),
    orig: Number(entry.orig) || 0, sale: Number(entry.sale) || 0, at: Date.now() });
  state.items = next.slice(0, 60);
  window.dispatchEvent(new CustomEvent('mps:items-changed'));
}

async function applyItemToList(entry) {
  if (!state.pop || !entry) return false;
  state.pop.item = String(entry.name || state.pop.item).slice(0, 18);
  state.pop.spec = String(entry.spec || '').slice(0, 26);
  state.pop.orig = Number(entry.orig) || 0;
  state.pop.sale = Number(entry.sale) || 0;
  rememberItem(entry);
  markActiveItem(); fillFields();
  await ensurePhoto(state.pop.item, true);
  renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

/* 지인 모드 — 지인 코드로 들어온 사람(관리자 권한 0). 무제한으로 팝 스튜디오를 연다. */
async function enterFriend(name) {
  const nm = clean(name || state.name || '지인 마트').slice(0, 20) || '지인 마트';
  state.mode = 'friend';
  state.name = nm;
  state.brn = '';
  if (!state.pop) state.pop = makeDefaultPop(nm);
  ensurePopParts();
  setSession({ mode: 'friend', name: nm, brn: '', at: Date.now(), code: '' }, true);
  rememberMart({ name: nm, brn: '', mode: 'friend' });
  await enterStudio('friend', nm, '');
  toast('지인 모드로 열었습니다 — 무제한으로 사용할 수 있어요.');
  return true;
}

async function enterAccount(account) {
  const ws = (account && account.workspace && typeof account.workspace === 'object') ? account.workspace : {};
  state.mode = 'account';
  state.name = String(ws.mart || '우리마트').slice(0, 20) || '우리마트';
  state.brn = '';
  state.pop = makeDefaultPop(state.name);
  if (ws.pop && typeof ws.pop === 'object') {
    Object.assign(state.pop, ws.pop);
    if (ws.pop.style) state.pop.style = { ...defaultStyle(), ...ws.pop.style };
    state.pop.event = { name: '', when: '', note: '', show: true, ...(ws.pop.event || {}) };
  }
  if (Array.isArray(ws.items) && ws.items.length) state.items = ws.items.slice(0, 60);
  ensurePopParts();
  await enterStudio('account', state.name, '');
  if (ws.photo && ws.photo.url) {
    try { const img = await loadImage(ws.photo.url); await applySource(img, ws.photo.url, ws.photo.label || '내 사진', 'url'); } catch (e) { /* 사진 없이 진행 */ }
  }
  buildItemChips(); fillFields(); syncFontAndRoles(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:account-entered', { detail: { username: account && account.username, name: state.name } }));
  if (!ws.mart) toast('왼쪽 위 마트 이름을 눌러 매장명을 넣어 주세요. 그 이름이 POP에 크게 들어갑니다.');
  return true;
}

async function applyPreset(preset) {
  if (!state.pop || !preset) return false;
  if (preset.templateId) state.pop.templateId = preset.templateId;
  state.pop.palette = preset.palette ? { ...preset.palette } : null;
  if (preset.font) state.pop.style = { ...(state.pop.style || defaultStyle()), font: preset.font };
  ['badge', 'item', 'spec', 'note'].forEach((k) => {
    if (preset[k] != null) state.pop[k] = String(preset[k]).slice(0, k === 'badge' ? 24 : k === 'item' ? 18 : 30);
  });
  if (preset.orig != null) state.pop.orig = Number(preset.orig) || 0;
  if (preset.sale != null) state.pop.sale = Number(preset.sale) || 0;
  if (preset.event) state.pop.event = { ...state.pop.event, ...preset.event };
  rememberItem({ name: state.pop.item, spec: state.pop.spec, orig: state.pop.orig, sale: state.pop.sale });
  if (preset.photo) {
    try { const img = await loadImage(preset.photo); await applySource(img, preset.photo, '샘플 사진', 'bundled'); }
    catch (e) { await ensurePhoto(state.pop.item, true); }
  } else {
    await ensurePhoto(state.pop.item, true);
  }
  buildTemplateCards(); markActiveItem(); fillFields(); syncFontAndRoles(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

function applyAiCopy(copy) {
  if (!state.pop || !copy) return false;
  if (copy.badge) state.pop.badge = String(copy.badge).slice(0, 24);
  if (copy.sub || copy.note) state.pop.note = String(copy.sub || copy.note).slice(0, 30);
  fillFields(); renderPreview();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

function applyDesign(d) {
  if (!state.pop || !d) return false;
  if (d.template) state.pop.templateId = d.template;
  if (d.palette) state.pop.palette = { ...d.palette };
  if (d.font) state.pop.style = { ...(state.pop.style || defaultStyle()), font: d.font };
  if (d.badge) state.pop.badge = String(d.badge).slice(0, 24);
  buildTemplateCards(); fillFields(); syncFontAndRoles(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

async function applyPopObject(pop) {
  if (!state.pop || !pop || typeof pop !== 'object') return false;
  Object.assign(state.pop, pop);
  if (pop.style) state.pop.style = { ...defaultStyle(), ...pop.style };
  state.pop.event = { name: '', when: '', note: '', show: true, ...(pop.event || {}) };
  ensurePopParts();
  stkSel = null;
  syncStickerUi();
  buildTemplateCards(); markActiveItem(); fillFields(); syncFontAndRoles();
  await ensurePhoto(state.pop.item, true);
  renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

function studioSnapshot() {
  return {
    mart: state.name || '',
    pop: state.pop ? JSON.parse(JSON.stringify(state.pop)) : null,
    photo: { kind: state.photo.kind || '', url: state.photo.url && !String(state.photo.url).startsWith('blob:') ? state.photo.url : '', label: state.photo.label || '' },
    items: Array.isArray(state.items) ? state.items.slice(0, 60) : [],
    mode: state.mode || '',
    screen: state.screen,
  };
}


/* ═══════════════════════════════════════════════════════════════════════
 * 🎨 꾸미기 스티커 팔레트 (2026-12-27 v3) — 43종 자체 벡터
 *   · 팔레트 탭 → 캔버스에 바로 올라감 · 캔버스에서 직접 끌어 옮기기(마우스·터치)
 *   · 크기·회전 슬라이더 · 색(지원 도형) · 복제 · 가운데 · 맨 앞 · 삭제 · 전체 지우기
 *   · 저장 JPEG · A4 인쇄에도 drawPop 이 스티커를 합성한다
 * ═══════════════════════════════════════════════════════════════════════ */
let stkTab = 'badge';
let stkSel = null;

function popStickers() { return (state.pop && Array.isArray(state.pop.stickers)) ? state.pop.stickers : []; }
function selectedSticker() { return popStickers().find((x) => x.iid === stkSel) || null; }
function newStickerIid() {
  const max = popStickers().reduce((m, x) => Math.max(m, Number(String(x.iid || '').replace(/\D/g, '')) || 0), 0);
  state.stkSeq = Math.max(Number(state.stkSeq) || 0, max) + 1;
  return 's' + state.stkSeq;
}

function initStickerUi() {
  buildStickerGrid(stkTab);
  document.querySelectorAll('#stkTabs .chip-item').forEach((b) => {
    b.addEventListener('click', () => { buildStickerGrid(b.dataset.stktab); });
  });
  const size = $('stkSize');
  if (size) size.addEventListener('input', (e) => {
    const st = selectedSticker(); if (!st) return;
    st.size = Math.max(60, Math.min(600, Number(e.target.value) || 220));
    if ($('stkSizeVal')) $('stkSizeVal').textContent = String(st.size);
    renderPreview();
  });
  const rot = $('stkRot');
  if (rot) rot.addEventListener('input', (e) => {
    const st = selectedSticker(); if (!st) return;
    st.rot = Number(e.target.value) || 0;
    if ($('stkRotVal')) $('stkRotVal').textContent = `${st.rot}°`;
    renderPreview();
  });
  $('stkCopy')?.addEventListener('click', () => {
    const st = selectedSticker(); if (!st) return;
    const cp = { ...st, iid: newStickerIid(), x: Math.max(0.04, Math.min(0.96, st.x + 0.05)), y: Math.max(0.04, Math.min(0.96, st.y + 0.05)) };
    popStickers().push(cp); stkSel = cp.iid;
    syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast('스티커를 복제했습니다.');
  });
  $('stkCenter')?.addEventListener('click', () => {
    const st = selectedSticker(); if (!st) return;
    st.x = 0.5; st.y = 0.5;
    syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  });
  $('stkFront')?.addEventListener('click', () => {
    const st = selectedSticker(); if (!st) return;
    const list = popStickers(); const i = list.indexOf(st);
    if (i >= 0 && i < list.length - 1) { list.splice(i, 1); list.push(st); }
    syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast('스티커를 맨 앞으로 올렸습니다.');
  });
  $('stkDelete')?.addEventListener('click', () => {
    const st = selectedSticker(); if (!st) return;
    const i = popStickers().indexOf(st); if (i >= 0) popStickers().splice(i, 1);
    stkSel = null; syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast('스티커를 삭제했습니다.');
  });
  $('stkClear')?.addEventListener('click', () => {
    if (!state.pop) return;
    if (!popStickers().length) { toast('지울 스티커가 없습니다.'); return; }
    state.pop.stickers = []; stkSel = null;
    syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast('스티커를 모두 지웠습니다.');
  });
  bindStickerCanvas();
  syncStickerUi();
}

function buildStickerGrid(tab = 'badge') {
  stkTab = STICKER_TABS.some((x) => x.id === tab) ? tab : 'badge';
  document.querySelectorAll('#stkTabs .chip-item').forEach((b) => {
    const on = b.dataset.stktab === stkTab;
    b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
  });
  const grid = $('stkGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const list = STICKERS.filter((x) => x.tab === stkTab);
  list.forEach((def) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'stk-card'; b.dataset.stk = def.id;
    b.title = `${def.name} — 눌러서 POP에 추가`;
    b.setAttribute('aria-label', `${def.name} 스티커 추가`);
    const cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    b.appendChild(cv);
    const nm = document.createElement('b');
    nm.textContent = def.name;
    b.appendChild(nm);
    b.addEventListener('click', () => addSticker(def.id));
    grid.appendChild(b);
    try { drawStickerPreview(cv, def.id, 64); } catch (e) { /* 무시 */ }
  });
  const cnt = $('stickerCountHint');
  if (cnt) cnt.textContent = `${STICKERS.length}종 자체 벡터 · 3분류`;
}

function addSticker(id, opts = {}) {
  if (!state.pop) return null;
  const def = STICKER_MAP[id];
  if (!def) return null;
  ensurePopParts();
  const n = popStickers().length;
  const off = ((n % 7) - 3) * 0.045;
  const st = {
    iid: newStickerIid(),
    id,
    x: opts.x != null ? opts.x : Math.max(0.14, Math.min(0.86, 0.5 + off)),
    y: opts.y != null ? opts.y : Math.max(0.10, Math.min(0.90, 0.24 + (n % 6) * 0.10)),
    size: opts.size != null ? opts.size : (def.tab === 'deco' && def.box && def.box[0] > 1.2 ? 320 : 220),
    rot: opts.rot != null ? opts.rot : (n % 2 ? 7 : -7),
    color: opts.color != null ? opts.color : ''
  };
  popStickers().push(st);
  stkSel = st.iid;
  syncStickerUi();
  renderPreview();
  refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  if (!opts.silent) toast(`${def.name} 스티커를 올렸습니다. 캔버스에서 끌어 옮겨 보세요.`);
  return st;
}

function syncStickerUi() {
  const list = popStickers();
  const sel = selectedSticker();
  const ctl = $('stkControls');
  if (ctl) ctl.hidden = !sel;
  const pill = $('stkCountPill');
  if (pill) pill.textContent = list.length ? `${list.length}개 배치됨` : '0개 배치됨';
  if (canvas) canvas.classList.toggle('has-stk', list.length > 0);
  if (sel) {
    const def = STICKER_MAP[sel.id];
    if ($('stkSelName')) $('stkSelName').textContent = def ? def.name : sel.id;
    if ($('stkSelPos')) $('stkSelPos').textContent = `위치 ${Math.round(sel.x * 100)}% · ${Math.round(sel.y * 100)}%`;
    if ($('stkSize')) $('stkSize').value = String(sel.size || 220);
    if ($('stkSizeVal')) $('stkSizeVal').textContent = String(sel.size || 220);
    if ($('stkRot')) $('stkRot').value = String(sel.rot || 0);
    if ($('stkRotVal')) $('stkRotVal').textContent = `${sel.rot || 0}°`;
    const colBox = $('stkColors');
    if (colBox) {
      const show = !!(def && def.colorable);
      colBox.hidden = !show;
      if (show) {
        colBox.innerHTML = '';
        const lab = document.createElement('span'); lab.className = 'hint'; lab.textContent = '색'; colBox.appendChild(lab);
        const cur = String(sel.color || (def.color || '')).toUpperCase();
        STICKER_COLORS.forEach((c) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'stk-color' + (c.toUpperCase() === cur ? ' on' : '');
          b.style.background = c; b.title = '색 ' + c; b.setAttribute('aria-label', '스티커 색 ' + c);
          b.addEventListener('click', () => {
            sel.color = c.toUpperCase() === String(def.color || '').toUpperCase() ? '' : c;
            syncStickerUi(); renderPreview(); refreshThumbs();
            window.dispatchEvent(new CustomEvent('mps:pop-changed'));
          });
          colBox.appendChild(b);
        });
      }
    }
  }
  if (canvas) canvas.classList.toggle('stk-touch', !!sel);
  drawStickerOverlay();
}

function drawStickerOverlay() {
  const ov = $('stkOverlay');
  if (!ov || !canvas) return;
  const W = canvas.width || 1200, H = canvas.height || 1600;
  if (ov.width !== W) ov.width = W;
  if (ov.height !== H) ov.height = H;
  const ctx = ov.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const sel = selectedSticker();
  if (!sel) return;
  const b = stickerBoxPx(sel, W, H);
  ctx.save();
  ctx.translate(b.cx, b.cy); ctx.rotate(b.rot);
  ctx.strokeStyle = 'rgba(225,29,46,.95)';
  ctx.lineWidth = Math.max(4, W * 0.004);
  ctx.setLineDash([Math.max(12, W * 0.018), Math.max(8, W * 0.012)]);
  ctx.strokeRect(-b.w / 2 - 10, -b.h / 2 - 10, b.w + 20, b.h + 20);
  ctx.setLineDash([]);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E11D2E'; ctx.lineWidth = Math.max(3, W * 0.003);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx * (b.w / 2 + 10), sy * (b.h / 2 + 10), Math.max(8, W * 0.008), 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  });
  ctx.restore();
}

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / (r.width || 1)) * (canvas.width || 1),
    y: ((e.clientY - r.top) / (r.height || 1)) * (canvas.height || 1),
    rw: r.width || 1, rh: r.height || 1
  };
}
function hitStickerAt(px, py) {
  const list = popStickers();
  const W = canvas.width || 1200, H = canvas.height || 1600;
  for (let i = list.length - 1; i >= 0; i--) {
    if (stickerHit(list[i], px, py, W, H, 12)) return list[i];
  }
  return null;
}

let stkDrag = null;
function bindStickerCanvas() {
  if (!canvas || canvas.dataset.stkBound === '1') return;
  canvas.dataset.stkBound = '1';
  /* 터치: 스티커 위에서 시작한 손가락은 페이지 스크롤 대신 스티커를 옮긴다 (드래그 이동을 켠 상태 제외) */
  canvas.addEventListener('touchstart', (e) => {
    if (state.screen !== 'studio' || !state.pop || !dragLock) return;
    const t = e.touches && e.touches[0];
    if (!t) return;
    const p = canvasPoint(t);
    if (hitStickerAt(p.x, p.y)) { try { e.preventDefault(); } catch (err) { /* 무시 */ } }
  }, { passive: false });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.screen !== 'studio' || !state.pop) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = canvasPoint(e);
    const hit = hitStickerAt(p.x, p.y);
    if (!hit) {
      if (stkSel && dragLock) { stkSel = null; syncStickerUi(); }
      return;
    }
    e.stopImmediatePropagation();
    e.preventDefault();
    stkSel = hit.iid;
    stkDrag = { iid: hit.iid, sx: e.clientX, sy: e.clientY, ox: hit.x, oy: hit.y, rw: p.rw, rh: p.rh, moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    canvas.classList.add('dragging');
    syncStickerUi();
    renderPreview();
  }, true);

  canvas.addEventListener('pointermove', (e) => {
    if (!stkDrag) return;
    const st = popStickers().find((x) => x.iid === stkDrag.iid);
    if (!st) { stkDrag = null; return; }
    const dx = (e.clientX - stkDrag.sx) / (stkDrag.rw || 1);
    const dy = (e.clientY - stkDrag.sy) / (stkDrag.rh || 1);
    if (Math.abs(dx) + Math.abs(dy) > 0.002) stkDrag.moved = true;
    st.x = Math.max(0.02, Math.min(0.98, stkDrag.ox + dx));
    st.y = Math.max(0.02, Math.min(0.98, stkDrag.oy + dy));
    syncStickerUi();
    renderPreview();
    e.preventDefault();
  });
  const endStkDrag = () => {
    if (!stkDrag) return;
    const moved = stkDrag.moved;
    stkDrag = null;
    canvas.classList.remove('dragging');
    if (moved) { window.dispatchEvent(new CustomEvent('mps:pop-changed')); refreshThumbs(); }
  };
  canvas.addEventListener('pointerup', endStkDrag);
  canvas.addEventListener('pointercancel', endStkDrag);
}

window.__mpstudio = {
  version: '1.6.0',
  isStudio: () => state.screen === 'studio' && !!state.pop,
  mode: () => state.mode,
  enterAccount,
  enterFriend,
  isFriend: () => state.mode === 'friend',
  applyWorkspace: (ws) => enterAccount({ username: (ws && ws.username) || '', workspace: ws }),
  applyPreset,
  applyAiCopy,
  applyDesign,
  applyItem: applyItemToList,
  applyPop: applyPopObject,
  rememberItem,
  snapshot: studioSnapshot,
  getPop: () => (state.pop ? JSON.parse(JSON.stringify(state.pop)) : null),
  setMart: (name) => { const nm = clean(name).slice(0, 20); if (nm.length >= 2) { state.name = nm; state.pop = state.pop || makeDefaultPop(nm); $('martLabel').textContent = nm; renderTopRight(); fillFields(); renderPreview(); window.dispatchEvent(new CustomEvent('mps:pop-changed')); return true; } return false; },
  toast, log,
  openStudio: () => showScreen('studio'),
  render: () => { if (!state.pop) return; buildItemChips(); fillFields(); syncFontAndRoles(); renderPreview(); refreshThumbs(); },
  saveNow: () => { try { savePop(); } catch (e) { /* 무시 */ } },
  saveBytes: () => (state.encoded && state.encoded.blob ? state.encoded.blob.size : 0),
  canvas: () => $('popCanvas'),
  popData,
  /* v3 — 스티커 · 틀 분류 · 상용화 게이트 (검수·자동화용) */
  stickers: () => (state.pop && Array.isArray(state.pop.stickers) ? JSON.parse(JSON.stringify(state.pop.stickers)) : []),
  addSticker: (id, opts) => addSticker(id, Object.assign({ silent: true }, opts || {})),
  selectSticker: (iid) => { stkSel = iid || null; syncStickerUi(); renderPreview(); return true; },
  clearStickers: () => { if (state.pop) { state.pop.stickers = []; stkSel = null; syncStickerUi(); renderPreview(); refreshThumbs(); } return true; },
  setTemplate: (id) => { if (!state.pop) return false; selectTemplate(id); return true; },
  setTplCat: (cat) => { setTplCat(cat); return tplCat; },
  setBlankSwatch: (i) => { applyBlankSwatch(Number(i)); return true; },
  gate: (action) => commercialGate(action),
  startPreview,
  modeChipText,
};

document.addEventListener('DOMContentLoaded', boot);
