/* 마트팝 프로 (MARTPOP PRO) — 스마트 마트 가격표·POP 스튜디오 (화면·로그인·스튜디오) */
import { BRAND, ITEMS, PLANS } from './data.js';
import {
  digits, fmtBrn, brnValid, settings, stores, saveStores, findStore, findStoreByName, requestStore,
  log, trialState, trialConsume, rememberMart, getSession, setSession, clearSession,
  complaints, addComplaint, updateComplaint,
  phoneDigits, fmtPhone, maskPhone, orgMatches, storePhone, phoneOk,
  works, bumpWorks, donateState, setDonateLocal, syncDonationState, syncPublishedStores,
  pwfindState, pwfindFail, pwfindReset,
} from './store.js';
import { drawPop, drawThumb, encodeUnder1MB, kb, MAX_BYTES, FONTS, FONT_CATS, fontById } from './pop.js';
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
import { initA4, buildBulkA4Pages, printBlobPages, zipPagesDownload, setA4Split, getA4Split, getA4SplitSpec, getPaper, openPaperSettings } from './a4.js';
import { isCodeItem, codeLabel, codeFmtLabel, buildCode, drawCodePreview, validateEan13, validateCode128 } from './qrbc.js';
import { STICKERS, STICKER_MAP, STICKER_TABS, STICKER_COLORS, drawStickerPreview, stickerHit, stickerBoxPx } from './stickers.js';
import { isVipEntry } from './commercial/vip.js';
import { initBlankAi } from './commercial/blank-ai.js';
import { initAiAgent, fetchSmartCandidates } from './commercial/ai-agent.js';

const $ = (id) => document.getElementById(id);
const clean = (s) => String(s || '').trim().replace(/\s+/g, ' ');
const pad = (n) => String(n).padStart(2, '0');
const md = (d) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;

/* v3.3 — 승인 마트 전용 화면(?vip=1 · ?legacy_union=1)에서만 승인 마트 입장 UI 를 주입한다.
   앞페이지(상용화 랜딩·로그인 카드)에는 승인 마트·구버전 어느 쪽 문구도 들어가지 않는다. */
const VIP_ENTRY = isVipEntry();
if (VIP_ENTRY) { try { document.body.classList.add('vip-mode'); } catch (e) { /* 무시 */ } }


const state = {
  screen: 'login',
  mode: null,
  name: '',
  brn: '',
  lastScreen: 'studio',
  pop: null,
  photo: { img: null, raw: null, url: '', kind: 'bundled', label: '', enhanced: false },
  vip: false,        /* v3.3 — 승인 마트(?vip=1) 세션 여부 */
  blankBg: null,     /* v3.3 — 무지틀 맞춤 AI 배경 { img, url, opacity, prompt, style } */
  season: null, // 6번 대표이미지(일러스트) — 배경바탕 모드에서 쓴다
  encoded: null,
  loginCode: '',
  showPct: true,
  enhance: enhanceOn(),
  bulk: { rows: [], items: [], urls: [], running: false, cancelRequested: false, runOpts: null, a4Pages: [], a4Busy: false, editTimers: {}, editSeq: {}, cursor: -1, sheetOpen: false, baseBadge: null, format: 'basic', basePeriod: null },
  items: [],   // 내가 작업한 품목 목록 — 계정 작업실에 함께 저장된다
};

const canvas = $('popCanvas');

/* ───────── 화면 ───────── */
const SCREENS = { login: 'screenLogin', studio: 'screenStudio', flyer: 'screenFlyer', upgrade: 'screenUpgrade', contacts: 'screenContacts', help: 'screenHelp' };
function showScreen(name) {
  if (name !== 'help') state.lastScreen = name;
  state.screen = name;
  Object.entries(SCREENS).forEach(([k, id]) => $(id).classList.toggle('on', k === name));
  document.body.classList.toggle('screen-studio', name === 'studio');
  syncStudioMetrics();
  showCaptainFab(name === 'studio' || name === 'flyer');
  window.scrollTo(0, 0);
  renderTopRight();
  renderDonateHub();
  try { syncMarginGuide(); } catch (e) { /* 무시 */ }
  try { syncSelToolBar(); } catch (e) { /* 무시 */ }
}

/* v3.7.9 — 상단 헤더(+요금 배너) 실제 높이를 --header-h 에 넣어 좌/우 패널을 딱 1뷰포트에 맞춘다 */
function syncStudioMetrics() {
  try {
    const hd = document.querySelector('.topbar');
    const bb = $('mpBillingBanners');
    const h = (hd ? hd.getBoundingClientRect().height : 64) + (bb && bb.offsetHeight ? bb.offsetHeight : 0);
    document.documentElement.style.setProperty('--header-h', Math.round(h) + 'px');
  } catch (e) { /* 무시 */ }
}

let toastFadeT = 0, toastGoneT = 0;
function toast(text, ms = 2600) {
  const wrap = $('toastWrap');
  if (!wrap) return;
  /* v3.8.0 — 필체를 빠르게 여러 번 눌러도 토스트는 항상 1개만: 이전 문구를 지우고 최신 문구로 교체(하단 스택 0) */
  clearTimeout(toastFadeT); clearTimeout(toastGoneT);
  wrap.textContent = '';
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  wrap.appendChild(el);
  toastFadeT = setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, Math.max(200, ms - 260));
  toastGoneT = setTimeout(() => { if (el.parentNode === wrap) el.remove(); }, ms);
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
      : state.mode === 'account' ? (state.vip ? `승인 마트 · ${state.name}` : `${state.name} · 마트팝 회원`)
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
  const r = () => ({ size: 1, dx: 0, dy: 0, rot: 0 });
  return { font: 'pretendard', badge: r(), item: r(), spec: r(), orig: r(), sale: r(), pct: r(), note: r() };
}
function ensurePopParts() {
  if (!state.pop) return;
  if (!state.pop.style) state.pop.style = defaultStyle();
  if (!state.pop.event) state.pop.event = { name: '', when: '', note: '', show: true };
  if (typeof state.pop.bgMode !== 'boolean') state.pop.bgMode = false;
  if (!state.pop.bgStyle) state.pop.bgStyle = 'margin';
  if (!Array.isArray(state.pop.stickers)) state.pop.stickers = [];
  /* v3.6 — 무지·외각(사진 칸 숨김 · 글자 전용) / 손글씨 빈 용지 */
  if (typeof state.pop.photoOff !== 'boolean') state.pop.photoOff = false;
  if (typeof state.pop.handwrite !== 'boolean') state.pop.handwrite = false;
  /* v3.7.9 — 도형/라인(사진 프레임·외곽 테두리·배너·박스·원배지·구분선) 직접 조절 값 */
  if (!state.pop.shapes || typeof state.pop.shapes !== 'object') state.pop.shapes = {};
  /* v3.8.2 — 매장안내(notice)에 마트명·판매기간 표시(기본 false = 깔끔) */
  if (typeof state.pop.noticeExtra !== 'boolean') state.pop.noticeExtra = false;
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
    photoOff: false, handwrite: false,
    noticeExtra: false,
  };
}

/* ───────── 트랙 이동 ───────── */
function modeChipText(mode) {
  if (mode === 'account') return state.vip ? `승인 마트 · ${state.name}` : '마트팝 회원 · 3개월 무료';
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
    $('btnTrialUpgrade').hidden = (mode === 'account' && state.vip) ? true : false;
    if ($('btnRegNotice')) $('btnRegNotice').hidden = true;
  }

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
  if ($('fBrand')) $('fBrand').value = state.name || '';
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
  syncFramePlainUi();
  /* v3.8.2 — 매장안내(notice) 프리셋일 때만 「마트명·판매기간 표시」 토글 노출 */
  try {
    const tt = templateById(p.templateId);
    const nRow = $('noticeExtraRow');
    if (nRow) nRow.hidden = !(tt && tt.kind === 'notice');
    const nb = $('btnNoticeExtra');
    if (nb) {
      nb.classList.toggle('on', !!p.noticeExtra);
      nb.setAttribute('aria-checked', String(!!p.noticeExtra));
      const em = nb.querySelector('em');
      if (em) em.textContent = p.noticeExtra ? 'ON' : 'OFF';
    }
  } catch (e) { /* 무시 */ }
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
      syncStudioEditToRow(key);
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
      syncStudioEditToRow(key);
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
    if (f) { closePhotoPopover(); applyBlob(f, f.name.replace(/\.[a-z]+$/i, '')); }
    e.target.value = '';
  });
  /* v3.7.5 — 이미지 URL 1줄 붙여넣기 → 적용 / 드래그 앤 드롭 존 */
  $('photoUrlApply')?.addEventListener('click', () => {
    const inp = $('photoUrlInput');
    applyPhotoUrl(inp ? inp.value : '').then((ok) => { if (ok && inp) inp.value = ''; });
  });
  $('photoUrlInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); $('photoUrlApply')?.click(); }
  });
  const dropZone = $('photoDrop');
  if (dropZone) {
    dropZone.addEventListener('click', () => { const pf = $('photoFile'); if (pf) pf.click(); });
    dropZone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const pf = $('photoFile'); if (pf) pf.click(); } });
  }
  /* 작업실 아무 곳이나 사진 파일·이미지 주소를 끌어다 놓으면 POP 사진으로 (엑셀 바는 엑셀 전용으로 그대로 둔다) */
  document.addEventListener('dragover', (e) => {
    if (state.screen !== 'studio' || !state.pop) return;
    if (e.target && e.target.closest && e.target.closest('#excelBar')) return;
    const dt = e.dataTransfer; if (!dt) return;
    const types = [...(dt.types || [])];
    if (!(types.includes('Files') || types.includes('text/uri-list') || types.includes('text/plain'))) return;
    e.preventDefault();
    if (e.target && e.target.closest && e.target.closest('#photoDrop')) dropZone && dropZone.classList.add('over');
  });
  document.addEventListener('dragleave', (e) => {
    if (dropZone && e.target && e.target.closest && e.target.closest('#photoDrop')) dropZone.classList.remove('over');
  });
  document.addEventListener('drop', (e) => {
    if (dropZone) dropZone.classList.remove('over');
    if (e.defaultPrevented) return;                    /* excelBar 등 다른 처리 우선 */
    if (state.screen !== 'studio' || !state.pop) return;
    if (e.target && e.target.closest && e.target.closest('#excelBar')) return;
    const dt = e.dataTransfer; if (!dt) return;
    const f = dt.files && dt.files[0];
    if (f) {
      if (/^image\//.test(f.type)) { e.preventDefault(); applyBlob(f, f.name.replace(/\.[a-z]+$/i, '')); }
      return;                                           /* 엑셀 파일은 엑셀 바로만 */
    }
    const rawTxt = String(dt.getData('text/uri-list') || dt.getData('text/plain') || '');
    const txt = (rawTxt.split(/\r?\n/).find((x) => x && !x.startsWith('#')) || '').trim();
    if (txt && /^(https?:\/\/|data:image\/)/i.test(txt) && txt.length <= 700) {
      e.preventDefault();
      applyPhotoUrl(txt);
    }
  });
  $('btnPct').addEventListener('click', togglePct);
  /* v3.7.6 — 마트명 입력칸(패널 3)과 POP 안 마트명 더블클릭 편집을 같은 함수로 연결 */
  $('fBrand')?.addEventListener('input', (e) => {
    const raw = clean(e.target.value).slice(0, 20);
    if (raw.length < 2 || raw === state.name) return;
    setMartName(raw, { from: 'field' });
  });
  $('fBrand')?.addEventListener('blur', (e) => { const v = $('fBrand'); if (v && clean(v.value).length < 2) v.value = state.name || ''; });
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
  document.querySelectorAll('#tplMonthChips .chip-item').forEach((c) => {
    c.addEventListener('click', () => { setTplMonth(c.dataset.tplmonth); toast(`기념일 월 · ${tplMonth === 'all' ? '전체' : tplMonth + '월'}`); });
  });
  $('btnPhotoOff')?.addEventListener('click', togglePhotoOff);
  $('btnHandwrite')?.addEventListener('click', toggleHandwrite);
  $('btnJumpSticker')?.addEventListener('click', () => {
    /* v3.7.7 — 스티커 카드를 집중 모드로 펼쳐 바로 보여 준다 */
    if (typeof fcFocusCard === 'function') fcFocusCard('stickerPanel', 'sticker');
    else { const p = $('stickerPanel'); if (p && p.scrollIntoView) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  $('captainItem')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); captainAuto(); } });
  $('fItem')?.addEventListener('input', syncStockLinks);
  $('btnAi').addEventListener('click', runAiCopy);
  $('btnTrialUpgrade').addEventListener('click', () => showUpgrade('blocked'));
  $('btnBulk').addEventListener('click', openBulk);
  $('bulkPickBtn')?.addEventListener('click', () => { if (commercialGate('엑셀 대량 POP 뽑기')) $('bulkFile').click(); });
  $('bulkFile').addEventListener('change', (e) => { bulkLoad(e.target.files && e.target.files[0]); e.target.value = ''; });
  const excelBar = $('excelBar');
  if (excelBar) {
    ['dragover', 'dragenter'].forEach((ev) => excelBar.addEventListener(ev, (e) => { e.preventDefault(); excelBar.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => excelBar.addEventListener(ev, () => excelBar.classList.remove('over')));
    excelBar.addEventListener('drop', (e) => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) bulkLoad(f);
    });
  }
  $('btnBulkTextToggle')?.addEventListener('click', () => {
    const wrap = $('bulkTextWrap');
    if (!wrap) return;
    wrap.hidden = !wrap.hidden;
    $('btnBulkTextToggle').setAttribute('aria-expanded', String(!wrap.hidden));
    if (!wrap.hidden) { try { $('bulkText').focus(); } catch (e) { /* 무시 */ } }
  });
  $('btnSampleCsv').addEventListener('click', () => bulk.downloadSampleCSV());
  $('btnSampleXlsx').addEventListener('click', () => bulk.downloadSampleXLSX().catch(() => toast('엑셀 양식을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.')));
  $('btnBulkRun').addEventListener('click', bulkRun);
  $('btnBulkCancel')?.addEventListener('click', cancelBulkRun);
  $('btnZip').addEventListener('click', bulkZip);
  $('btnBulkA4Print')?.addEventListener('click', () => bulkA4(true));
  $('btnBulkA4Save')?.addEventListener('click', () => bulkA4(false));
  $('bulkTableWrap')?.addEventListener('input', onBulkTableInput);
  $('bulkTableWrap')?.addEventListener('click', onBulkTableClick);
  $('bulkTableWrap')?.addEventListener('focusin', onBulkTableFocus);
  $('bulkPrev')?.addEventListener('click', () => bulkMoveCursor(-1));
  $('bulkNext')?.addEventListener('click', () => bulkMoveCursor(1));
  $('bulkSheetToggle')?.addEventListener('click', () => toggleBulkSheet());
  $('bulkSheetClose')?.addEventListener('click', () => toggleBulkSheet(false));
  $('bulkClose')?.addEventListener('click', bulkClose);
  window.addEventListener('mps:pop-changed', () => { if (state.bulk && state.bulk.rows.length) updateBulkQueueUi(); });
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
    if (state.screen === 'studio') { buildTemplateCards(); refreshThumbs(); }
    updateBulkQueueUi();
  });

  document.addEventListener('paste', (e) => {
    if (state.screen !== 'studio' || !state.pop) return;
    const items = [...(e.clipboardData ? e.clipboardData.items : [])];
    const img = items.find((i) => i.type && i.type.startsWith('image/'));
    if (img) {
      e.preventDefault();
      applyBlob(img.getAsFile(), '붙여넣은 사진');
      return;
    }
    /* v3.7.5 — 이미지 주소를 복사해 작업실 아무 데서나 Ctrl+V → 그 주소로 바로 적용 (글자 입력 중이면 가만히) */
    const ae = document.activeElement;
    const typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable);
    const txt = String(e.clipboardData ? e.clipboardData.getData('text/plain') : '').trim();
    if (!typing && txt && txt.length <= 700 && /^(https?:\/\/\S+|data:image\/\S+)$/i.test(txt)) {
      e.preventDefault();
      applyPhotoUrl(txt);
    }
  });
}

/* ───────── 틀 ───────── */
/* ───────── v3 · POP 틀 분류 탭 + 무지틀 배경색 스와치 ───────── */
let tplCat = 'all';
let tplMonth = 'all';
const TPL_CAT_LABELS = { all: '전체', blank: '무지틀', weekly: '주간특가', warehouse: '창고형', fresh: '신선·원산지', flash: '타임·한정', bundle: '묶음·증정', industry: '업종·시즌', compare: '비교·추천', border: '테두리', season: '계절', holiday: '명절·기념일', plain: '무지·외각틀', header: '상단 타이틀', plainheader: '상단 무지틀', notice: '매장안내', a5: 'A4 절반' };
const TPL_GROUP_SEP = { border: '🎀 테두리 프레임 10종 — 이미지를 A4 테두리로 세련되게', season: '🍃 4계절 감성 4종 — 봄·여름·가을·겨울', holiday: '🎉 1~12월 국경일·명절·기념일 23종 — 월별 필터로 골라 보세요', plain: '📝 무지·외각틀 46종 — 가운데 사진 칸 없이 글자·손글씨 전용 · 정중앙 센터 12종 포함', header: '🏷️ 상단 타이틀 클린틀 12종 — 상단에 타이틀, 아래는 깔끔한 행사 공간', plainheader: '🗒️ 상단 무지틀 8종 — 컬러 헤더 띠 + 얇은 테두리 + 순백 무지 공간', notice: '📌 매장안내 프리셋 7종 — 쇼핑안내 · 포인트 · 회원가입 · 쿠폰 · 영업시간 · 주문예약', a5: '📐 A4 절반(A5) 6종 — 가로 210×148mm · 세로 148×210mm' };
function tplInMonth(t, m) { return m === 'all' || (tplCatsOf(t).includes('holiday') && Number(t.month) === Number(m)); }
function tplCatsOf(t) {
  if (t && Array.isArray(t.cats) && t.cats.length) return t.cats;
  if (t && t.cat) return [t.cat];
  const kind = t && t.kind;
  if (kind && /^blank/.test(kind)) return ['blank'];
  if (['tred', 'tyellow', 'tink', 'tstrike', 'tbadge', 'bigprice', 'mart3'].includes(kind)) return ['weekly'];
  return ['weekly'];
}
function tplInCat(t, cat) {
  if (cat === 'all') return true;
  const cats = tplCatsOf(t);
  /* v3.7.9 — 「무지틀」 칩은 자유배치 무지(blank) + 무지·외각·정중앙 센터(plain)를 함께 모아 보여 준다 */
  if (cat === 'blank') return cats.includes('blank') || cats.includes('plain');
  return cats.includes(cat);
}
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
  if (tplCat !== 'holiday') tplMonth = 'all';
  buildTemplateCards(); refreshThumbs();
}
function setTplMonth(m) {
  tplMonth = (m === 'all' || (Number(m) >= 1 && Number(m) <= 12)) ? String(m) : 'all';
  buildTemplateCards(); refreshThumbs();
}

function buildTemplateCards() {
  if (!state.pop) return;
  const box = $('templateRow');
  box.innerHTML = '';
  const all = allTemplates();
  const list = all.filter((t) => tplInCat(t, tplCat) && (tplCat === 'holiday' ? tplInMonth(t, tplMonth) : true));
  let sepDone = false;
  const groupDone = {};
  list.forEach((t) => {
    if (t.text && !sepDone && tplCat === 'all') {
      sepDone = true;
      const sep = document.createElement('div');
      sep.className = 'tpl-sep';
      sep.textContent = '글자 전용 · 사진 없이 가격만 크게';
      box.appendChild(sep);
    }
    if (tplCat === 'all' && Array.isArray(t.cats)) {
      for (const gcat of ['border', 'season', 'holiday', 'header', 'plainheader', 'plain', 'notice', 'a5']) {
        if (t.cats.includes(gcat) && !groupDone[gcat]) {
          groupDone[gcat] = true;
          const sep = document.createElement('div');
          sep.className = 'tpl-sep';
          sep.textContent = TPL_GROUP_SEP[gcat] || gcat;
          box.appendChild(sep);
        }
      }
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tpl-card' + (state.pop.templateId === t.id ? ' on' : '');
    b.dataset.tpl = t.id;
    b.title = `${t.name} · ${t.note || ''}`;
    const cv = document.createElement('canvas');
    cv.width = 120; cv.height = Math.round(120 * (t.h / t.w));
    b.appendChild(cv);
    if (t.monthLabel) {
      const mo = document.createElement('em');
      mo.className = 'tpl-month';
      mo.textContent = t.monthLabel;
      b.appendChild(mo);
    }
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
  const mrow = $('tplMonthChips');
  if (mrow) {
    mrow.hidden = tplCat !== 'holiday';
    mrow.querySelectorAll('.chip-item').forEach((b) => {
      const on = b.dataset.tplmonth === tplMonth;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
    });
  }
  const cnt = $('tplCatCount');
  if (cnt) cnt.textContent = `${list.length}종 · 전체 ${all.length}종`;
  syncBlankSwatches();
  syncFramePlainUi();
}

/* ───────── v3.6 · 무지·외각(사진 칸 숨김) · 손글씨 빈 용지 ───────── */
const FRAME_PLAIN_CATS = ['border', 'season', 'holiday', 'plain'];
function isFrameTemplate(t) {
  if (!t) return false;
  if (t.kind === 'frame') return true;
  return FRAME_PLAIN_CATS.some((c) => tplCatsOf(t).includes(c));
}
function framePlainOn(t) {
  return !!(t && (t.noPhoto || (state.pop && state.pop.photoOff)));
}
function syncFramePlainUi() {
  const bar = $('framePlainBar');
  if (!bar || !state.pop) return;
  const t = templateById(state.pop.templateId);
  const frame = isFrameTemplate(t);
  bar.hidden = !frame;
  if (!frame) return;
  const noPhotoTpl = !!(t && t.noPhoto);
  const off = framePlainOn(t);
  const b1 = $('btnPhotoOff'), b2 = $('btnHandwrite'), hint = $('framePlainHint');
  if (b1) {
    b1.classList.toggle('on', off);
    b1.setAttribute('aria-checked', String(off));
    b1.disabled = noPhotoTpl;
    b1.textContent = noPhotoTpl ? '📝 사진 칸 없음 · 무지 외각 틀' : '📝 사진 칸 숨김 · 무지 글자 전용';
  }
  const hw = off && !!state.pop.handwrite;
  if (b2) { b2.hidden = !off; b2.classList.toggle('on', hw); b2.setAttribute('aria-checked', String(hw)); }
  if (hint) {
    hint.textContent = noPhotoTpl
      ? '이 틀은 가운데 사진 칸이 없습니다. 글자를 크게 채우거나 [🖊️ 손글씨 빈 용지]로 외각만 남겨 인쇄하세요.'
      : off ? '가운데 사진 없이 글자만 크게 — 사진을 바꿔도 이 틀은 사진을 그리지 않습니다.'
      : '사진을 넣어 출력하거나, 한 번 눌러 사진 칸을 숨기고 글자만 크게 채울 수 있습니다.';
  }
}
function togglePhotoOff() {
  if (!state.pop) return;
  const t = templateById(state.pop.templateId);
  if (!isFrameTemplate(t)) return;
  if (t && t.noPhoto) { toast('이 틀은 사진 칸이 없는 무지·외각 틀입니다.'); return; }
  state.pop.photoOff = !state.pop.photoOff;
  if (!state.pop.photoOff) state.pop.handwrite = false;
  syncFramePlainUi(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  toast(state.pop.photoOff ? '사진 칸을 숨겼습니다 — 가운데 글자만 크게 채웁니다.' : '사진 칸을 다시 보여 줍니다.');
}
function toggleHandwrite() {
  if (!state.pop) return;
  const t = templateById(state.pop.templateId);
  if (!isFrameTemplate(t)) return;
  if (!framePlainOn(t)) { toast('먼저 [📝 사진 칸 숨김 · 무지 글자 전용]을 켜 주세요.'); return; }
  state.pop.handwrite = !state.pop.handwrite;
  syncFramePlainUi(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  toast(state.pop.handwrite ? '손글씨 빈 용지 — 외각 이미지만 남깁니다.' : '글자·가격을 다시 표시합니다.');
}

/* v3.8.1 — 상단 타이틀·무지틀·매장안내·A4 절반 프리셋: 아직 손대지 않은 기본값이면 프리셋 문구로 자동으로 채운다 */
function applyTemplateDefaults(prevT, t) {
  if (!state.pop || !t) return false;
  const P = t.preset || (t.titleDefault ? { badge: t.titleDefault } : null);
  if (!P) return false;
  const pP = (prevT && prevT.preset) || {};
  const dIt = ITEMS[0] || { ko: '', spec: '' };
  let changed = false;
  const autoBadge = !state.pop.badge || state.pop.badge === `${state.name} 특가세일!` || (prevT && prevT.titleDefault && state.pop.badge === prevT.titleDefault) || (pP.badge && state.pop.badge === pP.badge);
  if (P.badge && autoBadge) { state.pop.badge = P.badge; changed = true; }
  const autoItem = !state.pop.item || state.pop.item === dIt.ko || (pP.item && state.pop.item === pP.item);
  if (P.item != null && P.item !== '' && autoItem) { state.pop.item = P.item; changed = true; }
  const autoSpec = state.pop.spec === '' || state.pop.spec === dIt.spec || (pP.spec != null && state.pop.spec === pP.spec);
  if (P.spec != null && autoSpec) { state.pop.spec = P.spec; changed = true; }
  const autoNote = !state.pop.note || state.pop.note === '오늘만 이 가격' || (pP.note != null && state.pop.note === pP.note);
  if (P.note != null && autoNote) { state.pop.note = P.note; changed = true; }
  if (changed) { try { fillFields(); } catch (e) { /* 무시 */ } }
  return changed;
}

function selectTemplate(id) {
  const prevT = state.pop ? templateById(state.pop.templateId) : null;
  state.pop.templateId = id;
  closePhotoPopover();
  closeInlineEditor(false);
  const t = templateById(id);
  try { applyTemplateDefaults(prevT, t); } catch (e) { /* 무시 */ }
  try { fillFields(); } catch (e) { /* 무시 */ }
  if (t && !isFrameTemplate(t)) { state.pop.photoOff = false; state.pop.handwrite = false; }
  /* 사진 칸 숨김이 꺼진 일반 프레임으로 갈 때는 손글씨 빈 용지도 함께 해제 */
  if (t && isFrameTemplate(t) && !t.noPhoto && !state.pop.photoOff) state.pop.handwrite = false;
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
  syncFramePlainUi();
  renderPreview();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
}

/* v3.7.5 — 첫 화면(보이는 카드·앞 16종)은 즉시, 나머지 103종 썸네일은 requestAnimationFrame 청크로 나눠 그린다.
   (한 프레임에 103장을 그려 작업실 첫 진입이 버벅이던 문제 완화 — 전부 렌더되는 것은 그대로) */
let thumbRaf = 0, thumbSeq = 0;
function refreshThumbs() {
  cancelAnimationFrame(thumbRaf);
  const seq = ++thumbSeq;
  thumbRaf = requestAnimationFrame(() => {
    const box = $('templateRow');
    const cards = box ? [...box.querySelectorAll('.tpl-card')] : [];
    if (!cards.length) return;
    const drawn = new Set();
    const drawOne = (card) => {
      if (drawn.has(card)) return;
      drawn.add(card);
      const t = templateById(card.dataset.tpl);
      const cv = card.querySelector('canvas');
      if (!cv) return;
      try {
        /* v3.8.1 — 상단 타이틀·매장안내 틀 썸네일은 그 틀의 프리셋 문구로 미리 보여 준다 */
        const ts = { ...popData(), template: t };
        if (t.titleDefault) ts.badge = t.titleDefault;
        if (t.preset) {
          if (t.preset.badge) ts.badge = t.preset.badge;
          if (t.preset.item) ts.item = t.preset.item;
          if (t.preset.spec != null) ts.spec = t.preset.spec;
          if (t.preset.note != null) ts.note = t.preset.note;
        }
        drawThumb(cv, ts, state.photo.img, 132);
      } catch (e) { /* 무시 */ }
      if (box) box.dataset.thumbs = `${drawn.size}/${cards.length}`;
    };
    /* ① 지금 화면에 보이는 카드 우선 → 최소 앞 16종은 첫 프레임에 바로 */
    const vh = window.innerHeight || 900;
    const visible = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 0 && r.bottom > -160 && r.top < vh + 200; });
    const order = visible.length >= 12 ? [...visible, ...cards.filter((c) => !visible.includes(c))]
      : [...cards.slice(0, Math.min(16, cards.length)), ...cards.slice(Math.min(16, cards.length))];
    const head = order.slice(0, 16);
    const tail = order.slice(16);
    head.forEach(drawOne);
    if (!tail.length) {
      if (box) box.dataset.thumbsDone = '1';
      window.dispatchEvent(new CustomEvent('mps:thumbs-ready', { detail: { total: cards.length } }));
      return;
    }
    let idx = 0;
    const nowMs = () => (window.performance && performance.now) ? performance.now() : Date.now();
    const step = () => {
      if (seq !== thumbSeq) return;
      const t0 = nowMs();
      let n = 0;
      while (idx < tail.length && n < 6) {
        drawOne(tail[idx++]); n++;
        if (nowMs() - t0 > 12) break;   /* 프레임 예산 12ms — 화면을 막지 않고 다음 프레임에 이어서 */
      }
      if (idx < tail.length) thumbRaf = requestAnimationFrame(step);
      else {
        if (box) box.dataset.thumbsDone = '1';
        window.dispatchEvent(new CustomEvent('mps:thumbs-ready', { detail: { total: cards.length } }));
      }
    };
    thumbRaf = requestAnimationFrame(step);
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

/* v3.7.5 — 외부 사진을 캔버스에 올릴 수 있게 CORS 안전 프록시(wsrv.nl, 무료·키 0)까지 한 번 더 시도.
   직접 로드가 막힌 주소(구글 이미지 주소 등)도 프록시로 통과하면 그대로 POP 사진이 된다. */
const PHOTO_PROXY = (u) => 'https://wsrv.nl/?url=' + encodeURIComponent(u) + '&w=1200&output=jpg&q=88';
async function loadRemoteSmart(url) {
  const tries = [url];
  if (/^https?:\/\//i.test(url)) tries.push(PHOTO_PROXY(url));
  let lastErr = null;
  for (const u of tries) {
    try { const img = await loadRemote(u); return { img, url: u }; } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('cors');
}

async function applyRemote(url, label, opts = {}) {
  try {
    let img = opts.img || null;
    let usedUrl = url;
    if (!img) { const got = await loadRemoteSmart(url); img = got.img; usedUrl = got.url; }
    await applySource(img, usedUrl, label || '검색 사진', opts.kind || 'remote');
    return true;
  } catch (e) {
    $('photoNote').innerHTML = '이 사진은 사이트 보안(CORS) 설정 때문에 바로 넣을 수 없습니다. 사진을 길게 눌러 저장한 뒤 <b>📎 사진 업로드</b>로 올리거나, 이미지를 복사해 <b>Ctrl+V</b>로 붙여넣어 주세요.';
    toast('이 사진은 붙여넣기·업로드로 넣어 주세요.');
    return false;
  }
}

/* v3.7.5 — 이미지 URL 한 줄 → POP 사진 적용 (직접 로드 실패 시 프록시) */
async function applyPhotoUrl(urlRaw) {
  const url = String(urlRaw || '').trim();
  if (!url) { toast('이미지 주소(URL)를 붙여넣어 주세요.'); return false; }
  if (!/^(https?:\/\/|data:image\/)/i.test(url)) { toast('http(s):// 로 시작하는 이미지 주소를 넣어 주세요.'); return false; }
  const note = $('photoNote');
  if (note) note.textContent = '이미지 주소에서 사진을 불러오는 중…';
  return applyRemote(url, 'URL 사진', { kind: 'remote' });
}

/* v3.7.5 — 추천 사진 후보 카드 1클릭 적용 (ai-agent.js 가 넘긴 {url, title, source}) */
async function applyCandidate(c) {
  if (!c || !c.url) return false;
  const kind = c.source === 'bundled' ? 'bundled' : (c.source === 'ai' ? 'ai' : 'remote');
  return applyRemote(c.url, c.title || '추천 사진', { kind });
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
  { id: 'brand', label: '마트명' },
  { id: 'badge', label: '매장 배지' },
  { id: 'item', label: '상품명' },
  { id: 'spec', label: '규격·원산지' },
  { id: 'unit', label: '단위가격' },
  { id: 'orig', label: '정상가' },
  { id: 'sale', label: '할인가' },
  { id: 'pct', label: '할인율' },
  { id: 'note', label: '한 줄 문구' },
  { id: 'period', label: '판매 기간' },
  { id: 'evname', label: '행사명' },
  { id: 'evwhen', label: '행사 시간' },
  { id: 'evnote', label: '행사 안내' },
  { id: 'label', label: '기타 라벨' },
];
let role = 'item';
let fontTarget = 'all';    /* v3.7.9 — 필체 적용 대상: all(전체) 또는 역할 id(개별) */
let fontCat = 'all';       /* 폰트 그리드 분류 */
let fontLazyDone = false;
let dragLock = true; /* 기본: 🔒 위치 고정 — 폰에서 캔버스를 스쳐도 글자가 움직이지 않는다 */
const fontLinks = new Set();

/* 캔버스 드래그 이동 잠금/해제 (모든 토글 버튼을 한 상태로 맞춘다) */
function syncDragLock() {
  canvas.classList.toggle('drag-on', !dragLock);
  document.querySelectorAll('[data-draglock]').forEach((b) => {
    b.classList.toggle('on', dragLock);
    b.setAttribute('aria-pressed', String(!dragLock));
    /* v3.8.0 — 모바일에서는 짧은 문구(고정/이동)로 줄여 헤더가 잘리지 않게 */
    b.innerHTML = dragLock
      ? '<span class="hdr-ic">🔒</span><span class="hdr-lbl-full"> 위치 고정</span><span class="hdr-lbl-short" aria-hidden="true"> 고정</span>'
      : '<span class="hdr-ic">🔓</span><span class="hdr-lbl-full"> 이동</span><span class="hdr-lbl-short" aria-hidden="true"> 이동</span>';
    b.setAttribute('aria-label', dragLock ? '위치 고정' : '드래그 이동');
    b.title = dragLock
      ? '지금은 위치 고정입니다. 눌러서 글자·프레임 이동을 켤 수 있습니다.'
      : '지금은 끌어서 옮길 수 있습니다. 다시 누르면 위치 고정으로 돌아갑니다.';
  });
  document.body.classList.toggle('drag-free', !dragLock);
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
  if (!state.pop.style[role]) state.pop.style[role] = { size: 1, dx: 0, dy: 0, rot: 0 };
  if (typeof state.pop.style[role].rot !== 'number') state.pop.style[role].rot = 0;
  return state.pop.style[role];
}

const fontCssState = new Map();   /* id → 'loading' | 'ok' | 'fail' */
/* index.html <head>에서 즉시 로드하는 기본 4종 */
['blackhan', 'dohyeon', 'jua', 'nanummyeongjo'].forEach((id) => fontCssState.set(id, 'ok'));
let fontObserver = null;
const fontCssWaiters = new Map();  /* id → [resolve, ...] */
const fontCssQueue = [];
let fontCssActive = 0;
function pumpFontCssQueue() {
  while (fontCssActive < 2 && fontCssQueue.length) {
    const id = fontCssQueue.shift();
    const f = fontById(id);
    if (!f || !f.css || fontCssState.get(id) === 'ok' || fontCssState.get(id) === 'loading') {
      const ws = fontCssWaiters.get(id) || []; fontCssWaiters.delete(id);
      ws.forEach((r) => r(true));
      continue;
    }
    fontCssActive++;
    fontCssState.set(id, 'loading');
    const finish = (ok) => {
      fontCssState.set(id, ok ? 'ok' : 'fail');
      const ws = fontCssWaiters.get(id) || []; fontCssWaiters.delete(id);
      ws.forEach((r) => r(ok));
      fontCssActive = Math.max(0, fontCssActive - 1);
      setTimeout(pumpFontCssQueue, 40);
    };
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = f.css;
    link.id = `fontcss-${id}`;
    let done = false;
    link.onload = () => { if (!done) { done = true; finish(true); } };
    link.onerror = () => { if (!done) { done = true; finish(false); } };
    document.head.appendChild(link);
    setTimeout(() => { if (!done) { done = true; finish(fontCssState.get(id) === 'ok'); } }, 6500);
  }
}
function ensureFontCss(id, urgent) {
  const f = fontById(id);
  if (!f || !f.css) return Promise.resolve(true);
  if (fontCssState.get(id) === 'ok') return Promise.resolve(true);
  return new Promise((resolve) => {
    if (!fontCssWaiters.has(id)) fontCssWaiters.set(id, []);
    fontCssWaiters.get(id).push(resolve);
    if (fontCssState.get(id) !== 'loading' && fontCssQueue.indexOf(id) < 0) {
      if (urgent) fontCssQueue.unshift(id); else fontCssQueue.push(id);
    }
    pumpFontCssQueue();
  });
}

async function loadFont(id) {
  const f = fontById(id);
  if (!f) return false;
  if (f.css) await ensureFontCss(id, true);
  if (f.id === 'pretendard') return true;
  try {
    await document.fonts.load(`400 64px ${f.family}`, '특가 1,980원');
    await document.fonts.load(`700 64px ${f.family}`, '특가 1,980원');
    await document.fonts.load(`800 64px ${f.family}`, '특가 1,980원');
    return true;
  } catch (e) { return false; }
}

/* 폰트 탭을 열 때 화면에 보이는 카드만 지연 로드 (IntersectionObserver — 첫 화면 속도 유지 + 과도한 동시 요청 방지) */
function loadAllFontCss() {
  if (fontLazyDone) return;
  fontLazyDone = true;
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

/* ── v3.7.9 · 시각적 폰트 그리드 (분류 필터 + 실제 필체 미리보기 + 적용 대상별 개별 필체) ── */
function roleLabelOf(rid) { const r = ROLES.find((x) => x.id === rid); return r ? r.label : rid; }
function fontFamilyCss(id) {
  const f = fontById(id);
  if (!f || f.id === 'pretendard') return 'var(--ui)';
  return `${f.family}, "Pretendard Variable", Pretendard, sans-serif`;
}
function buildFontTarget() {
  const sel = $('fontTarget');
  if (!sel || sel.dataset.built === '1') return;
  sel.dataset.built = '1';
  const o0 = document.createElement('option'); o0.value = 'all'; o0.textContent = '🎯 전체 글자에 적용'; sel.appendChild(o0);
  ROLES.forEach((r) => {
    const o = document.createElement('option'); o.value = r.id; o.textContent = `${r.label}에만 적용`; sel.appendChild(o);
  });
  sel.value = 'all';
}
function buildFontCatChips() {
  const box = $('fontCatChips');
  if (!box || box.dataset.built === '1') return;
  box.dataset.built = '1';
  FONT_CATS.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip-item' + (c.id === fontCat ? ' on' : '');
    b.dataset.fontcat = c.id; b.textContent = c.name;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(c.id === fontCat));
    b.addEventListener('click', () => {
      fontCat = c.id;
      box.querySelectorAll('.chip-item').forEach((x) => { const on = x.dataset.fontcat === fontCat; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); });
      rebuildFontGrid();
    });
    box.appendChild(b);
  });
}
function currentFontForTarget() {
  if (!state.pop || !state.pop.style) return 'pretendard';
  const st = state.pop.style;
  if (fontTarget === 'all') return st.font || 'pretendard';
  return (st[fontTarget] && st[fontTarget].font) || '';
}
function rebuildFontGrid() {
  const box = $('fontGrid');
  if (!box) return;
  box.innerHTML = '';
  const list = FONTS.filter((f) => fontCat === 'all' || f.cat === fontCat);
  const cur = currentFontForTarget();
  list.forEach((f) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'font-card' + (f.id === cur ? ' on' : '');
    b.dataset.font = f.id;
    b.title = `${f.name} — 눌러서 ${fontTarget === 'all' ? '전체 글자' : roleLabelOf(fontTarget) + '에만'} 적용`;
    const smp = document.createElement('span');
    smp.className = 'fc-smp';
    smp.style.fontFamily = fontFamilyCss(f.id);
    smp.textContent = '특가 1,980원';
    const nm = document.createElement('b');
    nm.className = 'fc-nm'; nm.textContent = f.name;
    const ck = document.createElement('i');
    ck.className = 'fc-ck'; ck.textContent = '✓ 적용 중';
    b.appendChild(smp); b.appendChild(nm); b.appendChild(ck);
    b.addEventListener('click', () => { applyFontChoice(f.id); });
    box.appendChild(b);
    if (fontCssState.get(f.id) !== 'ok') {
      if ('IntersectionObserver' in window) {
        if (!fontObserver || fontObserver.__root !== box) {
          try { if (fontObserver) fontObserver.disconnect(); } catch (e) { /* 무시 */ }
          fontObserver = new IntersectionObserver((ents) => {
            const bx = box.getBoundingClientRect();
            if (!box.offsetParent || bx.width < 10 || bx.height < 10) return;   /* 숨은 탭에서는 로드하지 않음 */
            ents.forEach((en) => {
              if (!en.isIntersecting) return;
              const id = en.target.dataset.font;
              try { fontObserver.unobserve(en.target); } catch (e) { /* 무시 */ }
              ensureFontCss(id);
            });
          }, { root: box, rootMargin: '0px' });
          fontObserver.__root = box;
        }
        fontObserver.observe(b);
      }
    }
  });
  box.dataset.count = String(list.length);
}
function syncFontPickerUi() {
  buildFontTarget(); buildFontCatChips();
  const selT = $('fontTarget');
  if (selT) selT.value = fontTarget;
  const st = (state.pop && state.pop.style) || {};
  const cur = currentFontForTarget();
  const box = $('fontGrid');
  if (box) {
    if (!box.children.length) rebuildFontGrid();
    box.querySelectorAll('.font-card').forEach((b) => b.classList.toggle('on', b.dataset.font === cur));
  }
  const info = $('fontPickInfo');
  if (info) {
    const f = cur ? fontById(cur) : null;
    info.textContent = fontTarget === 'all'
      ? `지금 전체 필체: ${f ? f.name : '프리텐다드 (기본)'}`
      : `지금 ${roleLabelOf(fontTarget)} 필체: ${f ? f.name + ' (개별)' : '전체 필체를 따름'}`;
  }
  document.querySelectorAll('#roleChips .chip-item').forEach((b) => {
    const rid = b.dataset.role;
    const rf = st[rid] && st[rid].font ? fontById(st[rid].font) : null;
    b.classList.toggle('has-font', !!rf);
    const em = b.querySelector('em.rc-font');
    if (em) em.textContent = rf ? rf.name.split(' · ')[0] : '';
    b.title = rf ? `${roleLabelOf(rid)} · 개별 필체: ${rf.name}` : `${roleLabelOf(rid)} · 전체 필체를 따름`;
  });
}
async function applyFontChoice(id) {
  if (!state.pop) return false;
  ensurePopParts();
  const st = state.pop.style;
  const f = fontById(id);
  if (fontTarget === 'all') {
    st.font = id;
    ROLES.forEach((r) => { if (st[r.id]) delete st[r.id].font; });
  } else {
    if (!st[fontTarget]) st[fontTarget] = { size: 1, dx: 0, dy: 0, rot: 0 };
    st[fontTarget].font = id;
  }
  if ($('fontPick')) $('fontPick').value = st.font || 'pretendard';
  syncFontPickerUi();
  toast(`${f.name} 폰트 적용 중…`);
  const okLoad = await loadFont(id);
  renderPreview(); refreshThumbs(); syncFontPickerUi(); syncEditOverlay();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  log('POP', `${state.name} · 필체 ${f.name} · ${fontTarget === 'all' ? '전체' : roleLabelOf(fontTarget) + ' 개별'}`);
  toast(`${f.name} 적용 완료${fontTarget === 'all' ? '' : ' · ' + roleLabelOf(fontTarget)}${okLoad === false ? ' (폰트 로드 확인 필요)' : ''}`);
  return true;
}
function resetFontChoice() {
  if (!state.pop) return false;
  ensurePopParts();
  const st = state.pop.style;
  if (fontTarget === 'all') {
    st.font = 'pretendard';
    ROLES.forEach((r) => { if (st[r.id]) delete st[r.id].font; });
  } else if (st[fontTarget]) {
    delete st[fontTarget].font;
  }
  if ($('fontPick')) $('fontPick').value = st.font || 'pretendard';
  renderPreview(); refreshThumbs(); syncFontPickerUi(); syncEditOverlay();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  toast(fontTarget === 'all' ? '전체 필체를 기본(프리텐다드)으로 되돌렸습니다.' : `${roleLabelOf(fontTarget)} 필체를 기본으로 되돌렸습니다.`);
  return true;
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
    const sp = document.createElement('span'); sp.textContent = r.label;
    const em = document.createElement('em'); em.className = 'rc-font';
    b.appendChild(sp); b.appendChild(em);
    b.addEventListener('click', () => {
      role = r.id;
      fontTarget = r.id;
      box.querySelectorAll('.chip-item').forEach((x) => x.classList.toggle('on', x.dataset.role === r.id));
      syncRoleControls();
      syncFontPickerUi();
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
  const rot = Math.round(Number(st.rot) || 0);
  if ($('rotRange')) $('rotRange').value = String(Math.max(-180, Math.min(180, rot)));
  if ($('rotVal')) $('rotVal').textContent = `${rot}°`;
  if ($('fontPick') && state.pop && state.pop.style) $('fontPick').value = state.pop.style.font || 'pretendard';
  try { syncTextColorTool(); } catch (e) { /* 무시 */ }
}

/* ══════════ v3.8.1 · 글자 색 전용 툴 + 글자 클릭 미니 플로팅 바(#quickTextBar) ══════════ */
const TCT_SWATCHES = [
  { c: '#D91E18', n: '레드' }, { c: '#8B0000', n: '딥레드' }, { c: '#E91E63', n: '핫핑크' }, { c: '#F57C00', n: '오렌지' },
  { c: '#FFB300', n: '앰버' }, { c: '#FFEA00', n: '옐로우' }, { c: '#7CB342', n: '라임' }, { c: '#1B5E20', n: '포레스트그린' },
  { c: '#00838F', n: '시안' }, { c: '#1565C0', n: '로열블루' }, { c: '#0D2340', n: '네이비' }, { c: '#6A1B9A', n: '퍼플' },
  { c: '#111111', n: '블랙' }, { c: '#374151', n: '차콜' }, { c: '#6B7280', n: '그레이' }, { c: '#FFFFFF', n: '화이트' },
];
const QT_QUICK_COLORS = ['#D91E18', '#F57C00', '#FFB300', '#1B5E20', '#1565C0', '#6A1B9A', '#111111', '#FFFFFF'];
const TCT_STROKES = [{ c: '', n: '없음' }, { c: '#FFFFFF', n: '화이트' }, { c: '#111111', n: '블랙' }, { c: '#FFEA00', n: '옐로우' }];
const TCT_HLS = [{ c: '', n: '없음' }, { c: '#FFEA00', n: '노랑' }, { c: '#FFCDD2', n: '연핑크' }, { c: '#C8E6C9', n: '연초록' }, { c: '#B3E5FC', n: '연하늘' }];

function roleColorState() { ensurePopParts(); return roleStyle(); }
function normHex(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (/^#?[0-9a-fA-F]{6}$/.test(s)) return ('#' + s.replace('#', '')).toUpperCase();
  if (/^#?[0-9a-fA-F]{3}$/.test(s)) { const h = s.replace('#', ''); return ('#' + h[0] + h[0] + h[1] + h[1] + h[2] + h[2]).toUpperCase(); }
  return null;
}
function applyTextStyleChange(msg) {
  if (!state.pop) return;
  syncTextColorTool(); syncQuickBar();
  renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  if (msg && typeof toast === 'function') toast(msg);
}
function setRoleColor(color, silent) {
  if (!state.pop) return false;
  const st = roleColorState(); const hx = normHex(color);
  if (hx === null) return false;
  if (hx) st.color = hx; else delete st.color;
  applyTextStyleChange(silent ? '' : `${roleLabelOf(role)} 글자색 ${hx || '기본'}`);
  return true;
}
function setRoleStroke(color, width) {
  if (!state.pop) return false;
  const st = roleColorState(); const hx = normHex(color);
  if (hx === null) return false;
  if (hx) { st.sc = hx; if (width != null) st.sw = Math.max(1, Math.min(20, Number(width) || 6)); else if (!st.sw) st.sw = 6; }
  else { delete st.sc; delete st.sw; }
  applyTextStyleChange(`${roleLabelOf(role)} 외곽선 ${hx || '없음'}`);
  return true;
}
function setRoleStrokeWidth(w) {
  const st = roleColorState();
  const v = Math.max(1, Math.min(20, Math.round(Number(w) || 6)));
  if (st.sc) { st.sw = v; applyTextStyleChange(''); }
  return v;
}
function setRoleHl(color) {
  if (!state.pop) return false;
  const st = roleColorState(); const hx = normHex(color);
  if (hx === null) return false;
  if (hx) st.hl = hx; else delete st.hl;
  applyTextStyleChange(`${roleLabelOf(role)} 글자 배경 ${hx || '없음'}`);
  return true;
}
function resetRoleColor() {
  const st = roleColorState();
  delete st.color; delete st.sc; delete st.sw; delete st.hl;
  applyTextStyleChange(`${roleLabelOf(role)} 글자 색을 기본으로 되돌렸습니다.`);
}
function resetAllTextColors() {
  if (!state.pop || !state.pop.style) return;
  ROLES.forEach((r) => { const st = state.pop.style[r.id]; if (st) { delete st.color; delete st.sc; delete st.sw; delete st.hl; } });
  applyTextStyleChange('모든 글자 색·외곽선·배경을 기본으로 되돌렸습니다.');
}
function buildTextColorTool() {
  const sw = $('tctSwatches');
  if (sw && sw.dataset.built !== '1') {
    sw.dataset.built = '1';
    TCT_SWATCHES.forEach((c) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tct-sw'; b.dataset.color = c.c;
      b.style.background = c.c; b.title = `글자색 ${c.n} ${c.c}`; b.setAttribute('aria-label', `글자색 ${c.n}`);
      b.addEventListener('click', () => setRoleColor(c.c)); sw.appendChild(b);
    });
  }
  const sb = $('tctStrokeChips');
  if (sb && sb.dataset.built !== '1') {
    sb.dataset.built = '1';
    TCT_STROKES.forEach((s) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip-item tct-stroke'; b.dataset.stroke = s.c || '';
      if (s.c) b.style.borderColor = s.c;
      b.textContent = s.n; b.title = `외곽선 ${s.n}`;
      b.addEventListener('click', () => setRoleStroke(s.c, s.c ? 6 : 0)); sb.appendChild(b);
    });
  }
  const hb = $('tctHlChips');
  if (hb && hb.dataset.built !== '1') {
    hb.dataset.built = '1';
    TCT_HLS.forEach((h) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip-item tct-hl'; b.dataset.hl = h.c || '';
      if (h.c) b.style.background = h.c;
      b.textContent = h.n; b.title = `글자 배경 ${h.n}`;
      b.addEventListener('click', () => setRoleHl(h.c)); hb.appendChild(b);
    });
  }
  const qc = $('qtbColors');
  if (qc && qc.dataset.built !== '1') {
    qc.dataset.built = '1';
    QT_QUICK_COLORS.forEach((c) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'qtb-c'; b.dataset.color = c;
      b.style.background = c; b.title = `글자색 ${c}`; b.setAttribute('aria-label', `글자색 ${c}`);
      b.addEventListener('click', () => setRoleColor(c)); qc.appendChild(b);
    });
  }
  const qf = $('qtbFont');
  if (qf && qf.dataset.built !== '1') {
    qf.dataset.built = '1';
    const o0 = document.createElement('option'); o0.value = ''; o0.textContent = '필체'; qf.appendChild(o0);
    FONTS.forEach((f) => { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name.split(' · ')[0].split(' (')[0]; qf.appendChild(o); });
  }
}
function syncTextColorTool() {
  const box = $('textColorTool'); if (!box || !state.pop) return;
  buildTextColorTool();
  const st = (state.pop.style && state.pop.style[role]) || {};
  if ($('tctRoleName')) $('tctRoleName').textContent = `선택한 글자: ${roleLabelOf(role)}`;
  box.querySelectorAll('.tct-sw').forEach((b) => b.classList.toggle('on', String(b.dataset.color).toUpperCase() === String(st.color || '').toUpperCase()));
  if ($('tctColorPick')) $('tctColorPick').value = normHex(st.color) || '#111111';
  if ($('tctHex')) $('tctHex').value = st.color || '';
  box.querySelectorAll('.tct-stroke').forEach((b) => b.classList.toggle('on', String(b.dataset.stroke).toUpperCase() === String(st.sc || '').toUpperCase()));
  if ($('tctStrokePick')) $('tctStrokePick').value = normHex(st.sc) || '#FFFFFF';
  if ($('tctStrokeW')) $('tctStrokeW').value = String(st.sw || 6);
  box.querySelectorAll('.tct-hl').forEach((b) => b.classList.toggle('on', String(b.dataset.hl).toUpperCase() === String(st.hl || '').toUpperCase()));
  if ($('tctHlPick')) $('tctHlPick').value = normHex(st.hl) || '#FFEA00';
}
function syncQuickBar() {
  const bar = $('quickTextBar'); if (!bar) return;
  const on = !!(state.screen === 'studio' && state.pop && editSel && editSel.kind === 'role' && !editDrag && !editInline);
  if (!on) { bar.hidden = true; return; }
  const m = popMeta(); const b = m && m.roles ? m.roles[editSel.role] : null;
  if (!b || !canvas) { bar.hidden = true; return; }
  buildTextColorTool();
  const r = editSel.role;
  if (role !== r) { role = r; }
  const st = (state.pop.style && state.pop.style[r]) || {};
  if ($('qtbRole')) $('qtbRole').textContent = roleLabelOf(r);
  bar.dataset.role = r;
  bar.querySelectorAll('.qtb-c').forEach((x) => x.classList.toggle('on', String(x.dataset.color).toUpperCase() === String(st.color || '').toUpperCase()));
  if ($('qtbPick')) $('qtbPick').value = normHex(st.color) || '#111111';
  const sIss = String(st.sc || '').toUpperCase();
  bar.querySelectorAll('.qtb-s').forEach((x) => x.classList.toggle('on', String(x.dataset.stroke || '').toUpperCase() === sIss));
  if ($('qtbFont')) $('qtbFont').value = (st.font || (state.pop.style && state.pop.style.font) || 'pretendard');
  if ($('qtbSize')) $('qtbSize').textContent = `${Math.round((Number(st.size) || 1) * 100)}%`;
  bar.hidden = false;
  bar.classList.toggle('dock', window.innerWidth <= 640);
  const cr = canvas.getBoundingClientRect(); const W = canvas.width || 1200, H = canvas.height || 1600;
  const cl = cr.left + (b.l / W) * cr.width, crr = cr.left + (b.r / W) * cr.width;
  const ct = cr.top + (b.t / H) * cr.height, cb2 = cr.top + (b.b / H) * cr.height;
  const vw = window.innerWidth, vh = window.innerHeight;
  const bw = bar.offsetWidth || 320, bh = bar.offsetHeight || 48;
  let left = Math.round((cl + crr) / 2 - bw / 2);
  left = Math.max(6, Math.min(vw - bw - 6, left));
  let top;
  if (vw <= 640) { top = Math.round(vh - bh - 12); }
  else {
    /* v3.8.2 — 선택 테두리 위의 ✏️수정 배지·↻ 손잡이까지 피해서 위/아래 자동 반전(글자 자체를 가리지 않음) */
    const CLEAR = 36, GAPV = 10;
    const aboveTop = Math.round(ct - CLEAR - bh - GAPV);
    const belowTop = Math.round(cb2 + CLEAR + GAPV);
    const fitsAbove = aboveTop >= 8;
    const fitsBelow = belowTop + bh <= vh - 8;
    if (fitsAbove && fitsBelow) top = (ct >= vh - cb2) ? aboveTop : belowTop;
    else if (fitsAbove) top = aboveTop;
    else if (fitsBelow) top = belowTop;
    else top = Math.max(8, Math.min(vh - bh - 8, (ct > vh - cb2) ? aboveTop : belowTop));
    /* 어떤 이유로든 바가 글자 상자를 가리면(겹치면) 반대쪽으로 */
    const overlapY = !(top + bh <= ct - 4 || top >= cb2 + 4);
    if (overlapY) {
      const alt = top <= ct ? belowTop : aboveTop;
      if (alt >= 8 && alt + bh <= vh - 8) top = alt;
    }
  }
  bar.style.left = `${left}px`; bar.style.top = `${top}px`;
  bar.dataset.side = (top <= ct) ? 'above' : 'below';
}
function changeRoleSizeBy(delta) {
  const st = roleStyle();
  const cur = Number(st.size) || 1;
  st.size = Math.max(0.6, Math.min(1.8, Math.round((cur + delta) * 20) / 20));
  syncRoleControls();
  applyTextStyleChange('');
}
function initTextColorTools() {
  buildTextColorTool();
  $('tctColorPick')?.addEventListener('input', (e) => setRoleColor(e.target.value, true));
  $('tctColorPick')?.addEventListener('change', (e) => setRoleColor(e.target.value));
  $('tctHex')?.addEventListener('change', (e) => { if (!setRoleColor(e.target.value)) { toast('HEX 색상 코드는 #RRGGBB 형식으로 넣어 주세요.'); syncTextColorTool(); } });
  $('tctStrokePick')?.addEventListener('change', (e) => setRoleStroke(e.target.value, Number($('tctStrokeW')?.value) || 6));
  $('tctStrokeW')?.addEventListener('change', (e) => { const st = roleColorState(); if (!st.sc) setRoleStroke('#FFFFFF', Number(e.target.value)); else setRoleStrokeWidth(e.target.value); syncTextColorTool(); });
  $('tctHlPick')?.addEventListener('change', (e) => setRoleHl(e.target.value));
  $('tctReset')?.addEventListener('click', resetRoleColor);
  $('tctResetAll')?.addEventListener('click', resetAllTextColors);
  $('qtbPick')?.addEventListener('input', (e) => setRoleColor(e.target.value, true));
  $('qtbPick')?.addEventListener('change', (e) => setRoleColor(e.target.value));
  document.querySelectorAll('#qtbStroke .qtb-s').forEach((b) => b.addEventListener('click', () => setRoleStroke(b.dataset.stroke || '', b.dataset.stroke ? 6 : 0)));
  $('qtbMinus')?.addEventListener('click', () => changeRoleSizeBy(-0.1));
  $('qtbPlus')?.addEventListener('click', () => changeRoleSizeBy(0.1));
  $('qtbFont')?.addEventListener('change', async (e) => {
    if (!state.pop || !editSel || editSel.kind !== 'role') return;
    const st = roleStyle();
    if (e.target.value === '') delete st.font; else { st.font = e.target.value; await loadFont(e.target.value); }
    applyTextStyleChange('');
  });
  $('qtbReset')?.addEventListener('click', resetRoleColor);
  $('qtbClose')?.addEventListener('click', () => { setEditSel(null); });
  window.addEventListener('resize', () => syncQuickBar());
  window.addEventListener('scroll', () => { if (!editDrag) syncQuickBar(); }, { passive: true, capture: true });
}

function syncFontAndRoles() {
  buildFontPick();
  buildRoleChips();
  syncRoleControls();
  syncFontPickerUi();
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
      syncFontPickerUi();
      log('POP', `${state.name} · 폰트 ${f.name}`);
      toast(`${f.name} 적용 완료`);
    });
  }
  /* v3.7.9 — 필체 적용 대상(전체/개별 역할) · 분류 칩 · 기본 필체로 되돌리기 */
  const fontTargetSel = $('fontTarget');
  if (fontTargetSel) {
    fontTargetSel.addEventListener('change', () => {
      fontTarget = fontTargetSel.value || 'all';
      if (fontTarget !== 'all') {
        role = fontTarget;
        document.querySelectorAll('#roleChips .chip-item').forEach((x) => x.classList.toggle('on', x.dataset.role === role));
        syncRoleControls();
      }
      syncFontPickerUi();
    });
  }
  $('fontResetBtn')?.addEventListener('click', () => resetFontChoice());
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
  $('rotRange')?.addEventListener('input', (e) => {
    const st = roleStyle();
    st.rot = Number(e.target.value) || 0;
    if ($('rotVal')) $('rotVal').textContent = `${st.rot}°`;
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
    state.pop.style[role] = { size: 1, dx: 0, dy: 0, rot: 0 };
    syncRoleControls();
    syncFontPickerUi();
    renderPreview();
    toast('이 항목을 기본값(크기·위치·필체)으로 되돌렸습니다.');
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
  /* v3.8.2 — 매장안내 프리셋: 작은 마트명·판매기간 표시 토글(기본 OFF = 깔끔) */
  $('btnNoticeExtra')?.addEventListener('click', () => {
    if (!state.pop) return;
    ensurePopParts();
    state.pop.noticeExtra = !state.pop.noticeExtra;
    fillFields();
    renderPreview();
    refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast(state.pop.noticeExtra ? '매장안내에 마트명·판매기간을 표시합니다.' : '매장안내를 깔끔하게 — 마트명·판매기간을 숨겼습니다.');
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
    if (roleStyle().locked) return;   /* v3.8.2 — 개별 이동 잠금(🔒) 글자는 끌지 않는다 */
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
    applyBulkRows(rows, `텍스트 ${rows.length}줄을 반영했습니다 — ◀ ▶로 넘겨 보며 틀을 고르고 [⚡ 전체 ${rows.length}장 만들기]를 누르세요.`);
    toast(`${rows.length}개 상품을 반영했습니다.`);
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
    shapes: state.pop.shapes || {},
    palette: state.pop.palette || null,
    stickers: Array.isArray(state.pop.stickers) ? state.pop.stickers.map((x) => ({ ...x })) : [],
    /* v3.6 — 무지·외각(사진 칸 숨김 · 글자 전용) / 손글씨 빈 용지 */
    photoOff: !!state.pop.photoOff, handwrite: !!state.pop.handwrite,
    /* v3.8.2 — 매장안내에 마트명·판매기간 표시(기본 false) */
    noticeExtra: !!state.pop.noticeExtra,
    /* v3.3 — 무지틀 맞춤 AI 배경(런타임 전용, 서버 작업실 JSON 에는 안 들어감) */
    blankBgImg: (state.blankBg && state.blankBg.img) || null,
    blankBgOpacity: state.blankBg ? state.blankBg.opacity : 0.7,
  };
}

let renderRaf = 0, measureTimer = 0, measureSeq = 0;

function popKey() {
  const p = state.pop;
  return JSON.stringify([p.templateId, p.badge, p.item, p.spec, p.orig, p.sale, p.period, p.note,
    state.photo.url, state.photo.label, state.mode, state.name, state.showPct, p.style, p.event, p.palette, p.stickers, p.shapes || null,
    !!p.photoOff, !!p.handwrite, !!p.noticeExtra,
    state.blankBg ? [state.blankBg.url, state.blankBg.opacity, state.blankBg.img ? state.blankBg.img.src : ''] : null]);
}

function renderPreview() {
  if (!state.pop) return;
  cancelAnimationFrame(renderRaf);
  renderRaf = requestAnimationFrame(() => {
    drawPop(canvas, popData(), state.photo.img, { main: true });
    drawStickerOverlay();
    syncEditOverlay();
    try { syncMarginGuide(); } catch (e) { /* 무시 */ }
    scheduleMeasure();
    if (state.bulk && state.bulk.rows.length) updateBulkQueueUi();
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
  editSel = null;
  closePhotoPopover();
  closeInlineEditor(false);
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

/* v3.3 — v3 게이트: 미리보기(preview)/체험(trial)/guest → 3개월 무료 간편가입 모달, 만료 계정 → 유료 전환 안내 모달 */
function showUpgrade(kind) {
  if (state.mode === 'preview' || state.mode === 'trial' || state.mode === 'guest') {
    if (typeof window.__mpOpenAuth === 'function') return window.__mpOpenAuth('signup', { reason: '저장·다운로드·인쇄·AI' });
    return toast('3개월 무료 회원가입 후 이용할 수 있습니다.');
  }
  if (state.mode === 'account') {
    if (window.__mpsGate && typeof window.__mpsGate.openUpgrade === 'function') return window.__mpsGate.openUpgrade('');
    return;
  }
  /* 관리자 · 지인 — 제한 없음 */
}

function requestText() {
  const name = clean($('upName').value) || '(미입력)';
  const biz = clean($('upBiz').value) || '(미입력)';
  const tel = clean($('upTel').value) || '(미입력)';
  const plan = clean($('upPlan').value) || '마트팝 프로 이용 문의';
  const memo = clean($('upMemo').value) || '-';
  return `[마트팝 프로 문의]\n· 마트 이름: ${name}\n· 사업자등록번호: ${biz}\n· 연락처: ${tel}\n· 희망 플랜: ${plan}\n· 메모: ${memo}\n\n(홈페이지 문의 화면에서 보냄)`;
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

/* v3.7.3 — 「이 기기에서 이용한 마트」 칩 목록(#savedBox·#savedList)은 첫 화면에서 완전 제거.
   예전에는 renderSavedMarts() 가 localStorage 의 이전 마트 목록을 첫 화면에 칩으로 그렸다.
   저장된 데이터(localStorage · marts() · rememberMart())는 지우지 않고 그대로 둔다. */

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

/* 마트 이름 바꾸기 — 작업실 제목의 마트 이름을 누르면 실행 */
function renameMart() {
  if (!state.name) return;
  const v = window.prompt('매장(마트) 이름을 적어 주세요. POP·전단지에 이 이름이 들어갑니다.', state.name);
  if (v == null) return;
  const nm = clean(v).slice(0, 20);
  if (nm.length < 2) return toast('마트 이름은 2자 이상이어야 합니다.');
  setMartName(nm);
  log('SYS', `마트 이름 변경 → ${nm}`);
  toast(`마트 이름을 '${nm}' 로 바꿨습니다.`);
}

/* v3.7.6 — 마트명 반영 공통 함수 (제목 클릭 · #fBrand 입력 · POP 안 마트명 더블클릭 공용) */
function setMartName(name, opts = {}) {
  const nm = clean(name).slice(0, 20);
  if (nm.length < 2 || nm === state.name) {
    if (nm === state.name && $('fBrand') && opts.from !== 'field') $('fBrand').value = nm;
    return false;
  }
  state.name = nm;
  if (state.mode === 'member' || state.mode === 'trial' || state.mode === 'guest' || state.mode === 'friend') {
    setSession({ mode: state.mode, name: nm, brn: state.brn || '', at: Date.now(), code: state.loginCode || '' }, state.mode === 'guest');
    rememberMart({ name: nm, brn: state.brn || '', mode: state.mode });
  }
  $('martLabel').textContent = nm;
  if ($('fBrand') && opts.from !== 'field') $('fBrand').value = nm;
  renderTopRight();
  renderDonateHub();
  if (state.pop) { renderPreview(); refreshThumbs(); }
  return true;
}

/* v3.3 — 구 승인 마트 로그인·비밀번호 찾기·가입 승인 요청 UI 는 삭제됐다. 승인 마트 입장은 commercial/vip.js (?vip=1) 하나로 통일. */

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

/* ───────── 📊 엑셀 대량 POP 뽑기 (v3.4 · 메인 작업실 통합 — 별도 화면 없음) ───────── */
const bulkImgCache = new Map();
function bulkLoadImage(src) {
  if (!src) return Promise.resolve(null);
  if (!bulkImgCache.has(src)) bulkImgCache.set(src, loadImage(src).catch(() => null));
  return bulkImgCache.get(src);
}

function bulkRowValid(r) { return !!r && !(r.errors && r.errors.length); }
function bulkValidRows() { return (state.bulk.rows || []).filter(bulkRowValid); }

/* 메인 작업실 디자인 서명 — 바뀌면 「다시 만들기」 안내 */
function bulkDesignSig() {
  const p = state.pop || {};
  const basePeriod = (state.bulk && state.bulk.basePeriod != null) ? state.bulk.basePeriod : (p.period || '');
  return JSON.stringify([
    p.templateId, p.style || null, p.stickers || [], basePeriod, p.note || '',
    !!state.showPct, p.event || null, state.name || '', p.bgMode ? 1 : 0, p.bgStyle || 'margin', p.palette || null,
    p.photoOff ? 1 : 0, p.handwrite ? 1 : 0,
    state.blankBg ? [state.blankBg.url || '', state.blankBg.opacity] : null,
  ]);
}

/* 메인 작업실 설정(틀·글자 배율·스티커·무지틀 AI 배경·기간·행사) 그대로 — 엑셀 전체 행 렌더 옵션 */
function bulkStudioOpts() {
  const p = state.pop || {};
  const basePeriod = (state.bulk && state.bulk.basePeriod != null) ? state.bulk.basePeriod : (p.period || '');
  return {
    mart: state.name || '우리마트',
    templateId: p.templateId,
    badge: state.bulk.baseBadge || p.badge || `${state.name || '우리마트'} 특가세일!`,
    note: p.note || '',
    palette: p.palette || null,
    period: basePeriod,
    showPct: !!state.showPct,
    style: p.style, event: p.event,
    stickers: Array.isArray(p.stickers) ? p.stickers.map((x) => ({ ...x })) : [],
    bgMode: !!p.bgMode, bgStyle: p.bgStyle || 'margin',
    photoOff: !!p.photoOff, handwrite: !!p.handwrite,
    noticeExtra: !!p.noticeExtra,
    blankBgImg: state.blankBg ? state.blankBg.img : null,
    blankBgOpacity: state.blankBg ? state.blankBg.opacity : 0.7,
    fallbackImg: state.photo.img,
    imageLoader: bulkLoadImage,
    sig: bulkDesignSig(),
  };
}

function updateBulkOutputButtons() {
  const rows = state.bulk && state.bulk.rows ? state.bulk.rows : [];
  const valid = rows.filter((r) => !(r.errors && r.errors.length)).length;
  const items = state.bulk && state.bulk.items ? state.bulk.items.length : 0;
  const busy = state.bulk.running || state.bulk.a4Busy;
  if ($('btnZip')) $('btnZip').disabled = !items || busy;
  if ($('btnBulkA4Print')) $('btnBulkA4Print').disabled = !valid || busy;
  if ($('btnBulkA4Save')) $('btnBulkA4Save').disabled = !valid || busy;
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

/* 상단 헤더 「📊 엑셀 일괄 넣기」 — 별도 화면 대신 메인 작업실 안 엑셀 바 위치로 스크롤 + 파일 선택 강조 */
function openBulk() {
  if (!state.pop) return false;
  if (!commercialGate('엑셀 대량 POP 뽑기')) return false;
  if (state.screen !== 'studio') showScreen('studio');
  /* v3.7.7 — 상단 통합 카드의 📊 엑셀 드로어를 펼쳐 집중 모드로 보여 준다 */
  if (typeof fcOpenDock === 'function') fcOpenDock('excel');
  const bar = $('excelBar');
  if (bar) {
    bar.classList.remove('flash');
    void bar.offsetWidth;
    bar.classList.add('flash');
    clearTimeout(openBulk._t);
    openBulk._t = setTimeout(() => bar.classList.remove('flash'), 2400);
  }
  const pick = $('bulkPickBtn');
  if (pick) { try { pick.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } }
  toast(state.bulk.rows.length
    ? '엑셀 바 — 새 파일을 올리면 목록을 새로 읽습니다.'
    : '엑셀 파일을 올리면 지금 고른 틀·설정 그대로 전체 POP를 만듭니다.');
  return true;
}

/* 엑셀/텍스트로 읽은 행을 메인 작업실 안에서 시작한다 — 화면 전환 없음 */
function applyBulkRows(rows, noteText) {
  const list = Array.isArray(rows) ? rows : [];
  state.bulk.items.forEach((it) => { if (it.url) URL.revokeObjectURL(it.url); });
  Object.values(state.bulk.editTimers || {}).forEach((t) => clearTimeout(t));
  state.bulk.items = [];
  state.bulk.a4Pages = [];
  state.bulk.runOpts = null;
  state.bulk.editTimers = {};
  state.bulk.editSeq = {};
  state.bulk.rows = list;
  /* v3.8.0 — 엑셀 형식(투게더포스 특매표 자동 감지) · 판매기간 기본값 */
  state.bulk.format = list.format || 'basic';
  state.bulk.basePeriod = state.pop ? (state.pop.period || '') : '';
  state.bulk.cursor = -1;
  state.bulk.baseBadge = state.pop ? (state.pop.badge || '') : '';
  const errN = list.filter((r) => r.errors && r.errors.length).length;
  state.bulk.sheetOpen = errN > 0;      /* 오류 행이 있으면 목록을 바로 펼친다 */
  renderBulkTable();
  $('bulkGalleryPanel').hidden = true;
  $('bulkA4Panel').hidden = true;
  $('bulkGallery').innerHTML = '';
  $('bulkA4Preview').innerHTML = '';
  if ($('bulkA4Note')) $('bulkA4Note').textContent = '';
  if ($('bulkStaleNote')) $('bulkStaleNote').textContent = '';
  if ($('bulkAiProg')) $('bulkAiProg').textContent = '';
  showBulkProgress(false);
  if ($('bulkProgress')) $('bulkProgress').textContent = '';
  if ($('bulkNote') && noteText != null) $('bulkNote').textContent = noteText;
  syncBulkDetectBadge();
  const valid = bulkValidRows();
  if (valid.length) selectBulkRow(list.indexOf(valid[0]));
  updateBulkQueueUi();
}

/* v3.8.0 — 투게더포스 특매표 자동 감지 배지(원가/이익율 자동 제외 안내) */
function syncBulkDetectBadge() {
  const b = $('bulkDetectBadge');
  if (!b) return;
  const on = !!(state.bulk && state.bulk.format === 'together' && (state.bulk.rows || []).length);
  b.hidden = !on;
  b.setAttribute('aria-hidden', String(!on));
}

async function bulkLoad(file) {
  const note = $('bulkNote');
  if (!file) return;
  if (state.bulk.running || state.bulk.a4Busy) { toast('지금 POP를 만드는 중입니다. 끝나거나 중지한 뒤 올려 주세요.'); return; }
  if (!commercialGate('엑셀 대량 POP 뽑기')) return;
  if (state.screen !== 'studio') showScreen('studio');
  note.textContent = '파일을 읽는 중…';
  try {
    const rows = await bulk.parseFile(file, { includeInvalid: true });
    const errN = rows.filter((r) => r.errors && r.errors.length).length;
    const okN = rows.length - errN;
    const tg = rows.format === 'together';
    const todayTag = tg ? ' · 투게더포스 특매표 자동 변환(원가·이익율 제외)' : '';
    const msg = rows.length
      ? `${file.name} · ${rows.length}행을 읽었습니다${todayTag}${errN ? ` (오류 ${errN}행 — 목록에서 바로 고칠 수 있어요)` : ' · 오류 0행'}`
      : `${file.name} 에서 읽을 행이 없습니다. 첫 줄이 제목인지 확인해 주세요.`;
    applyBulkRows(rows, msg);
    if (!rows.length) toast('읽을 행이 없습니다. 양식(상품명 · 규격 · 정상가 · 할인가)을 확인해 주세요.');
    else if (errN) toast(`${okN}개 상품 준비 완료 · 오류 ${errN}행은 목록에서 고쳐 주세요.`);
    else toast(`${okN}개 상품을 불러왔습니다 — ◀ ▶로 넘겨 보며 틀을 골라 보세요.`);
  } catch (e) {
    note.textContent = (e && e.message) ? e.message : '파일을 읽지 못했습니다. CSV로 다시 시도해 주세요.';
  }
}

/* ── 큐 네비게이터 · 행 선택 ── */
function applyRowToPop(r) {
  if (!state.pop || !r) return;
  if (state.bulk.baseBadge == null) state.bulk.baseBadge = state.pop.badge || '';
  state.pop.item = r.item || '';
  state.pop.spec = r.spec || '';
  state.pop.orig = r.orig == null ? 0 : r.orig;
  state.pop.sale = r.sale == null ? 0 : r.sale;
  state.pop.badge = r.badge || state.bulk.baseBadge || `${state.name || '우리마트'} 특가세일!`;
  /* v3.8.0 — 투게더포스 특매매입기간: 행 기간이 있으면 그 행의 기간, 없으면 기본 기간 */
  state.pop.period = r.period || state.bulk.basePeriod || '';
}

function loadRowPhoto(r, rowIndex) {
  const src = bulk.photoFor(r.item);
  if (!src) return;
  bulkLoadImage(src).then((img) => {
    if (!img || state.bulk.cursor !== rowIndex) return;
    if (state.bulk.rows[rowIndex] !== r) return;
    if (state.photo.url === src && state.photo.img === img) return;
    state.photo = { img, raw: img, url: src, kind: 'bundled', label: r.item, enhanced: false };
    renderPreview(); refreshThumbs();
  });
}

function markBulkRowCurrent() {
  const wrap = $('bulkTableWrap');
  if (!wrap) return;
  wrap.querySelectorAll('tbody tr.bt-row').forEach((tr) => {
    tr.classList.toggle('cur', Number(tr.dataset.row) === state.bulk.cursor);
  });
}

function selectBulkRow(rowIndex) {
  const rows = state.bulk.rows || [];
  const r = rows[rowIndex];
  if (!r) return;
  state.bulk.cursor = rowIndex;
  applyRowToPop(r);
  fillFields();
  loadRowPhoto(r, rowIndex);
  renderPreview();
  markBulkRowCurrent();
  updateBulkQueueUi();
}

function bulkMoveCursor(dir) {
  const rows = state.bulk.rows || [];
  const valid = bulkValidRows();
  if (!valid.length) return;
  let pos = valid.indexOf(rows[state.bulk.cursor]);
  if (pos < 0) pos = dir > 0 ? -1 : 0;
  const next = (pos + dir + valid.length) % valid.length;
  selectBulkRow(rows.indexOf(valid[next]));
}

function toggleBulkSheet(force) {
  state.bulk.sheetOpen = (force == null) ? !state.bulk.sheetOpen : !!force;
  updateBulkQueueUi();
}

function bulkClose() {
  if (state.bulk.running || state.bulk.a4Busy) { toast('만드는 중에는 닫을 수 없습니다. 중지한 뒤 닫아 주세요.'); return; }
  state.bulk.items.forEach((it) => { if (it.url) URL.revokeObjectURL(it.url); });
  Object.values(state.bulk.editTimers || {}).forEach((t) => clearTimeout(t));
  state.bulk.rows = []; state.bulk.items = []; state.bulk.a4Pages = []; state.bulk.runOpts = null;
  state.bulk.cursor = -1; state.bulk.sheetOpen = false; state.bulk.baseBadge = null;
  state.bulk.format = 'basic'; state.bulk.basePeriod = null;
  syncBulkDetectBadge();
  state.bulk.editTimers = {}; state.bulk.editSeq = {};
  $('bulkGalleryPanel').hidden = true; $('bulkGallery').innerHTML = '';
  $('bulkA4Panel').hidden = true; $('bulkA4Preview').innerHTML = '';
  $('bulkTableWrap').innerHTML = '<p class="empty">아직 파일이 없습니다.</p>';
  if ($('bulkA4Note')) $('bulkA4Note').textContent = '';
  if ($('bulkStaleNote')) $('bulkStaleNote').textContent = '';
  if ($('bulkNote')) $('bulkNote').textContent = '행 수 제한 없음 · 파일은 브라우저 안에서만 처리됩니다(서버 전송 0) · 이 곳으로 파일을 끌어다 놓아도 됩니다';
  showBulkProgress(false);
  if ($('bulkProgress')) $('bulkProgress').textContent = '';
  updateBulkQueueUi();
  renderPreview();
  toast('엑셀 목록을 닫았습니다. 지금 미리보기는 그대로 남아 있어요.');
}

function updateBulkQueueUi() {
  const rows = (state.bulk && state.bulk.rows) || [];
  const valid = bulkValidRows();
  const errN = rows.length - valid.length;
  const has = rows.length > 0;
  const q = $('bulkQueue'), out = $('bulkOutbar'), sheet = $('bulkSheetPanel');
  if (q) q.hidden = !has;
  if (out) out.hidden = !has;
  if (sheet) sheet.hidden = !(has && state.bulk.sheetOpen);
  if ($('bulkCount')) $('bulkCount').textContent = has ? `${rows.length}행` : '';
  if (!has) {
    if ($('bulkQueueCount')) $('bulkQueueCount').textContent = '총 0개 로드됨';
    if ($('bulkQueuePos')) $('bulkQueuePos').textContent = '0 / 0';
    if ($('bulkQueueItem')) $('bulkQueueItem').textContent = '—';
    if ($('bulkQueueRate')) $('bulkQueueRate').textContent = '';
    if ($('btnBulkRun')) { $('btnBulkRun').textContent = '⚡ 전체 POP 만들기'; $('btnBulkRun').disabled = true; }
    if ($('bulkStaleNote')) $('bulkStaleNote').textContent = '';
    updateBulkOutputButtons();
    return;
  }
  const pos = valid.indexOf(rows[state.bulk.cursor]);
  const r = pos >= 0 ? valid[pos] : null;
  if ($('bulkQueueCount')) $('bulkQueueCount').textContent = `총 ${valid.length}개 로드됨${errN ? ` · 오류 ${errN}행 제외` : ''}`;
  if ($('bulkQueuePos')) $('bulkQueuePos').textContent = valid.length ? `${pos >= 0 ? pos + 1 : '–'} / ${valid.length}` : '0 / 0';
  if ($('bulkQueueItem')) $('bulkQueueItem').textContent = r ? r.item : (valid.length ? '◀ ▶ 로 상품을 골라 보세요' : '고칠 수 있는 행이 없습니다');
  if ($('bulkQueueRate')) {
    const bits = [];
    if (r) {
      const won = (v) => Number(v).toLocaleString('ko-KR');
      if (r.orig != null && r.sale != null && Number(r.orig) > Number(r.sale)) bits.push(`${won(r.orig)}원 → ${won(r.sale)}원`);
      else if (r.sale != null) bits.push(`${won(r.sale)}원`);
      if (r.rate > 0) bits.push(`${r.rate}% 할인`);
      /* v3.8.0 — 투게더포스 묶음(단위>1): 「4개 묶음 · 개당 2,475원」 */
      if (r.bundleNote) bits.push(r.bundleNote);
      else if (r.spec) bits.push(r.spec);
      if (r.period) bits.push(`기간 ${r.period}`);
    }
    $('bulkQueueRate').textContent = bits.join(' · ');
  }
  if ($('bulkPrev')) $('bulkPrev').disabled = valid.length < 2;
  if ($('bulkNext')) $('bulkNext').disabled = valid.length < 2;
  if ($('btnBulkRun')) {
    $('btnBulkRun').textContent = `⚡ 전체 ${valid.length}장 만들기`;
    $('btnBulkRun').disabled = !valid.length || state.bulk.running || state.bulk.a4Busy;
  }
  if ($('bulkSheetToggle')) {
    $('bulkSheetToggle').setAttribute('aria-expanded', String(!!state.bulk.sheetOpen));
    $('bulkSheetToggle').textContent = state.bulk.sheetOpen ? '📋 목록 접기' : '📋 목록·수정';
  }
  if ($('bulkStaleNote')) {
    const stale = !!(state.bulk.items.length && state.bulk.runOpts && state.bulk.runOpts.sig && state.bulk.runOpts.sig !== bulkDesignSig());
    $('bulkStaleNote').textContent = stale
      ? `🎨 디자인이 바뀌었습니다 — [⚡ 전체 ${valid.length}장 만들기]를 다시 누르면 바뀐 틀·글자·스티커·A4가 전체에 반영됩니다.`
      : '';
  }
  updateBulkOutputButtons();
}

/* 메인 작업실 입력칸을 고치면 현재 엑셀 행도 함께 수정 */
function syncStudioEditToRow(key) {
  const i = state.bulk.cursor;
  if (i == null || i < 0 || !state.pop) return;
  const r = (state.bulk.rows || [])[i];
  if (!r) return;
  if (key === 'item') r.item = String(state.pop.item || '').slice(0, 60);
  else if (key === 'spec') r.spec = String(state.pop.spec || '').slice(0, 60);
  else if (key === 'orig') { r.orig = state.pop.orig ? state.pop.orig : null; r.origRaw = r.orig == null ? '' : String(r.orig); }
  else if (key === 'sale') { r.sale = state.pop.sale == null ? null : state.pop.sale; r.saleRaw = r.sale == null ? '' : String(r.sale); }
  else if (key === 'badge') { r.badge = ''; state.bulk.baseBadge = state.pop.badge || ''; }
  else if (key === 'period') { r.period = String(state.pop.period || '').slice(0, 40); state.bulk.basePeriod = state.pop.period || ''; }
  else return;      /* 한 줄 문구는 전체 디자인 설정 */
  bulk.validateRow(r);
  refreshBulkRowCells(i);
  syncBulkRowInputs(i);
  updateBulkQueueUi();
  scheduleBulkRowRerender(i);
}

function syncBulkRowInputs(i) {
  const r = (state.bulk.rows || [])[i];
  const tr = $('bulkTableWrap') && $('bulkTableWrap').querySelector(`tr[data-row="${i}"]`);
  if (!r || !tr) return;
  const inp = (k) => tr.querySelector(`.bt-in[data-k="${k}"]`);
  if (inp('item')) inp('item').value = r.item || '';
  if (inp('spec')) inp('spec').value = r.spec || '';
  if (inp('orig')) inp('orig').value = r.orig == null ? (r.origRaw || '') : r.orig;
  if (inp('sale')) inp('sale').value = r.sale == null ? (r.saleRaw || '') : r.sale;
  if (inp('badge')) inp('badge').value = r.badge || '';
  if (inp('tpl')) inp('tpl').value = r.tpl || '';
}

function onBulkTableClick(e) {
  if (e.target && e.target.closest && e.target.closest('input,button,a,select,textarea')) return;
  const tr = e.target && e.target.closest ? e.target.closest('tr[data-row]') : null;
  if (tr) selectBulkRow(Number(tr.dataset.row));
}

function onBulkTableFocus(e) {
  const tr = e.target && e.target.closest ? e.target.closest('tr[data-row]') : null;
  if (tr && Number(tr.dataset.row) !== state.bulk.cursor) selectBulkRow(Number(tr.dataset.row));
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
    p.textContent = '아직 파일이 없습니다. 위 📊 엑셀 일괄 넣기 바에서 엑셀(.xlsx/.xls)이나 CSV를 올려 주세요.';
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
    tr.className = 'bt-row ' + info.status + (state.bulk.cursor === i ? ' cur' : '');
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
  markBulkRowCurrent();
  updateBulkOutputButtons();
}

function refreshBulkRowCells(i) {
  const rows = state.bulk.rows;
  const r = rows[i];
  const tr = $('bulkTableWrap').querySelector(`tr[data-row="${i}"]`);
  if (!tr || !r) return;
  const info = bulk.rowStatusInfo(r);
  tr.className = 'bt-row ' + info.status + (state.bulk.cursor === i ? ' cur' : '');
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
  if (state.bulk.cursor === i) {
    applyRowToPop(r);
    fillFields();
    loadRowPhoto(r, i);
    renderPreview();
  }
  updateBulkQueueUi();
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
  /* v3.4 — 별도 화면이 아니라 지금 메인 작업실 설정(틀·글자·스티커·무지틀 배경·기간·행사)을 그대로 사용 */
  const runOpts = bulkStudioOpts();
  state.bulk.runOpts = runOpts;
  updateBulkQueueUi();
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
    updateBulkQueueUi();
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
  /* v3.4 — 메인 작업실 A4 피커의 현재 격자(프리셋 또는 직접 숫자 분할)를 그대로 사용 */
  const split = getA4SplitSpec();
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
    const ctx = bulkStudioOpts();
    ctx.cut = true;
    const res = await buildBulkA4Pages(rows, ctx, split, (phase, done, total, name) => {
      if (phase === 'prep') setBulkProgress(done, total, `사진 준비 ${done} / ${total}…${name ? ' ' + name : ''}`);
      else setBulkProgress(done, total, `A4 ${total}장 중 ${done}장 만드는 중…`);
    }, () => state.bulk.cancelRequested);
    state.bulk.a4Pages = res.pages || [];
    renderBulkA4Preview(state.bulk.a4Pages);
    if (res.cancelled) {
      setBulkProgress(res.pages.length, res.total || 1, `중지됨 · A4 ${res.pages.length}장까지 만듦`);
      return;
    }
    if ($('bulkA4Note')) $('bulkA4Note').textContent = `${res.count}개 상품 → A4 ${split.n}분할(${split.cols}×${split.rows}) ${res.pages.length}장으로 나눴습니다.`;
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
    updateBulkQueueUi();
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

/* ═══════════════════════════════════════════════════════════════════════
 * v3.7.7 · 초압축 원스크린 포커스 아코디언 + 내부 탭
 *   · 상단 통합 카드(#topDock) = ★ 저장 | 🖨️ A4 | 📊 엑셀 (드로어 탭)
 *   · POP 틀 고르기(#tplPanel) = 틀 | 샘플 POP 갤러리 | 시즌·명절·기념일 이미지
 *   · 4·5 통합 편집(#editPanel) = 내용·가격·행사 | 글자·위치·색상
 *   · 어떤 기능이든 펼치면(클릭) 그 카드만 크게 확장 + 데이터 집중 테두리,
 *     다른 카드는 자동으로 헤더만 남기고 접힌다(단일 포커스).
 *   · ✕ 접기(현재 카드만 접기) / 전체 보기(모든 카드 기본 크기로 복귀)
 * ═══════════════════════════════════════════════════════════════════════ */
let fcFocus = null;        /* { card, sub } | null — 하위 호환용 */
let fcWired = false;
let dockTab = 'save';
let tplTab = 'templates';
let editTab = 'content';
let studioTab = 'tpl';     /* v3.7.9 — 오른쪽 대형 5탭 (기본: 2. 틀·샘플) */

/* ═══════════════════════════════════════════════════════════════════════
 * v3.7.9 · 오른쪽 대형 5탭 스튜디오 (얇은 2열 폐지)
 *   1. AI·사진 (#aiAgentPanel)  2. 틀·샘플 (#tplPanel)  3. 내용·글자 (#editPanel)
 *   4. 스티커 (#stickerPanel)   5. 저장·인쇄·엑셀 (#topDock)
 *   · 누른 탭 딱 1개만 오른쪽 전체 폭으로 펼침, 탭 바는 상단 고정(sticky)
 *   · 하위 호환: fcFocusCard/fcOpenDock/fcShowAll/__mpFocus 는 모두 이 5탭 제어로 연결
 * ═══════════════════════════════════════════════════════════════════════ */
const STAB_PANELS = { ai: 'aiAgentPanel', tpl: 'tplPanel', edit: 'editPanel', sticker: 'stickerPanel', dock: 'topDock' };
const CARD_STAB = { aiAgentPanel: 'ai', tplPanel: 'tpl', editPanel: 'edit', stickerPanel: 'sticker', topDock: 'dock' };

function dockSelect(tab) {
  const t = ['save', 'a4', 'excel'].includes(tab) ? tab : 'save';
  dockTab = t;
  const panes = { save: 'savePanel', a4: 'a4Panel', excel: 'excelBar' };
  Object.keys(panes).forEach((k) => { const p = $(panes[k]); if (p) p.hidden = k !== t; });
  document.querySelectorAll('#dockTabs [data-docktab]').forEach((b) => {
    const on = b.dataset.docktab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
  });
  const host = $('topDock'); if (host) host.dataset.dock = t;
}

function tplSelect(tab) {
  const t = ['templates', 'samples', 'seasons'].includes(tab) ? tab : 'templates';
  tplTab = t;
  const panes = { templates: 'tplPaneTemplates', samples: 'samplePanel', seasons: 'tplPaneSeasons' };
  Object.keys(panes).forEach((k) => { const p = $(panes[k]); if (p) p.hidden = k !== t; });
  document.querySelectorAll('#tplTabs [data-tplt]').forEach((b) => {
    const on = b.dataset.tplt === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
  });
  const host = $('tplPanel'); if (host) host.dataset.tplTab = t;
}

function editSelect(tab) {
  const t = ['content', 'style'].includes(tab) ? tab : 'content';
  editTab = t;
  const panes = { content: 'editPaneContent', style: 'editPaneStyle' };
  Object.keys(panes).forEach((k) => { const p = $(panes[k]); if (p) p.hidden = k !== t; });
  document.querySelectorAll('#editTabs [data-edittab]').forEach((b) => {
    const on = b.dataset.edittab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
  });
  const host = $('editPanel'); if (host) host.dataset.editTab = t;
  if (t === 'style') {
    try { rebuildFontGrid(); } catch (e) { /* 무시 */ }
    try { syncFontPickerUi(); } catch (e) { /* 무시 */ }
  }
}

function aiSelect(tab) {
  try { if (window.__mpAiTabs && window.__mpAiTabs.set) window.__mpAiTabs.set(tab); } catch (e) { /* 무시 */ }
  const host = $('aiAgentPanel'); if (host) host.dataset.aiTab = tab;
}

function fcSubOf(cardId) {
  if (cardId === 'topDock') return dockTab;
  if (cardId === 'tplPanel') return tplTab;
  if (cardId === 'editPanel') return editTab;
  if (cardId === 'aiAgentPanel') return ($('aiAgentPanel') && $('aiAgentPanel').dataset.aiTab) || 'line';
  return null;
}
function stabSubOf(tab) {
  if (tab === 'dock') return dockTab;
  if (tab === 'tpl') return tplTab;
  if (tab === 'edit') return editTab;
  if (tab === 'ai') return ($('aiAgentPanel') && $('aiAgentPanel').dataset.aiTab) || 'line';
  return null;
}

/* v3.7.9 — 1. AI·사진 탭 첫 진입: 무료 내장 추천 사진 6장을 바로 보여 준다 (네트워크 0 · 1클릭 교체) */
function seedAiQuickPhotos() {
  const box = $('aiPhotoCands'), grid = $('aiPhotoCandsGrid');
  if (!box || !grid || grid.children.length) return;
  const list = [
    { ko: '사과', id: 'apple' }, { ko: '딸기', id: 'strawberry' }, { ko: '샤인머스캣', id: 'shine-muscat' },
    { ko: '삼겹살', id: 'pork-belly' }, { ko: '한우', id: 'beef' }, { ko: '계란', id: 'eggs' },
  ];
  box.hidden = false;
  if ($('aiPhotoCandsTitle')) $('aiPhotoCandsTitle').textContent = '추천 사진 6장 (무료 · 1클릭 교체)';
  if ($('aiPhotoCandsHint')) $('aiPhotoCandsHint').textContent = '눌러서 바로 POP 사진으로 교체 — 검색·업로드로 더 찾을 수 있어요';
  list.forEach((it, idx) => {
    const url = `photos/${it.id}.jpg`;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'apc-card'; b.dataset.idx = String(idx); b.dataset.src = 'bundled';
    b.title = `${it.ko} — 눌러서 POP 사진으로`;
    const im = document.createElement('img'); im.src = url; im.alt = it.ko; im.loading = 'eager';
    const sp = document.createElement('span'); sp.className = 'src bundled'; sp.textContent = '내장 실사';
    const nm = document.createElement('b'); nm.textContent = it.ko;
    b.appendChild(im); b.appendChild(sp); b.appendChild(nm);
    b.addEventListener('click', async () => {
      const ok = await applyCandidate({ title: it.ko, url, thumb: url, source: 'bundled' });
      if (ok) { grid.querySelectorAll('.apc-card').forEach((x) => x.classList.toggle('on', x === b)); toast(`사진 적용 · ${it.ko}`); }
    });
    grid.appendChild(b);
  });
}

function stabSelect(tab, sub) {
  const t = STAB_PANELS[tab] ? tab : 'tpl';
  studioTab = t;
  Object.keys(STAB_PANELS).forEach((k) => {
    const el = $(STAB_PANELS[k]);
    if (!el) return;
    const on = k === t;
    el.hidden = !on;
    el.classList.toggle('stab-on', on);
    el.setAttribute('aria-hidden', String(!on));
  });
  const ws = $('mpWorkspace'); if (ws) ws.hidden = t !== 'dock';
  document.querySelectorAll('#studioTabs [data-stab]').forEach((b) => {
    const on = b.dataset.stab === t;
    b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
  });
  const host = document.querySelector('#screenStudio .tools-col');
  if (host) host.scrollTop = 0;
  if (sub) {
    if (t === 'dock') dockSelect(sub);
    else if (t === 'tpl') tplSelect(sub);
    else if (t === 'edit') editSelect(sub);
    else if (t === 'ai') aiSelect(sub);
    else if (t === 'sticker') { try { stkModeSelect(sub === 'code' ? 'code' : 'stk'); } catch (e) { /* 무시 */ } }
  }
  if (t === 'edit' && editTab === 'style') { try { loadAllFontCss(); } catch (e) { /* 무시 */ } }
  if (t === 'ai') { try { seedAiQuickPhotos(); } catch (e) { /* 무시 */ } }
  const bar = $('studioTabs'); if (bar) bar.dataset.active = t;
  window.dispatchEvent(new CustomEvent('mps:studio-tab', { detail: { tab: t, sub: sub || stabSubOf(t) } }));
  return t;
}

function fcFocusCard(cardId, sub) {
  const tab = CARD_STAB[cardId] || 'tpl';
  stabSelect(tab, sub || null);
  fcFocus = { card: cardId, sub: sub || stabSubOf(tab) };
  return fcFocus;
}
function fcOpenDock(tab) { return fcFocusCard('topDock', tab || 'save'); }
function fcCloseFocused() { return fcFocus; }
function fcShowAll() { stabSelect(studioTab); return null; }
function fcToggleCard(cardId) { return fcFocusCard(cardId, null); }
function fcSetCollapsed() { /* 5탭에서는 접힘 없음 */ }
function fcSyncGlobal() { const btn = $('fcAllBtn'); if (btn) btn.hidden = true; document.body.classList.remove('fc-has-focus'); }
function fcCards() { return Object.values(STAB_PANELS).map((id) => $(id)).filter(Boolean); }

function initFocusUi() {
  if (fcWired) return;
  fcWired = true;
  dockSelect(dockTab); tplSelect(tplTab); editSelect(editTab);
  $('studioTabs')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-stab]') : null;
    if (b) stabSelect(b.dataset.stab);
  });
  $('dockTabs')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-docktab]') : null;
    if (b) fcFocusCard('topDock', b.dataset.docktab);
  });
  $('tplTabs')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-tplt]') : null;
    if (b) fcFocusCard('tplPanel', b.dataset.tplt);
  });
  $('editTabs')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-edittab]') : null;
    if (b) fcFocusCard('editPanel', b.dataset.edittab);
  });
  $('aiTabs')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-aitab]') : null;
    if (b) fcFocusCard('aiAgentPanel', b.dataset.aitab);
  });
  $('stkTabs')?.addEventListener('click', () => { stabSelect('sticker'); });
  /* 내 작업실(#mpWorkspace) — 5번 탭 아래에서 접기/펼치기 */
  const ws = $('mpWorkspace');
  if (ws) {
    const head = ws.querySelector('.fc-head');
    const toggleWs = () => { const col = ws.dataset.collapsed === 'true'; ws.dataset.collapsed = col ? 'false' : 'true'; };
    if (head) head.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('button')) return; toggleWs(); });
    ws.querySelectorAll('[data-fc-toggle]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); toggleWs(); }));
    ws.querySelectorAll('[data-fc-close]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); ws.dataset.collapsed = 'true'; }));
    ws.querySelectorAll('[data-fc-all]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); ws.dataset.collapsed = 'true'; }));
  }
  window.__mpFocus = {
    card: fcFocusCard, openDock: fcOpenDock, close: fcCloseFocused, showAll: fcShowAll,
    dock: dockSelect, tpl: tplSelect, edit: editSelect, tab: stabSelect,
    state: () => (fcFocus ? { card: fcFocus.card, sub: fcFocus.sub, tab: studioTab } : { card: null, sub: null, tab: studioTab }),
  };
  stabSelect('tpl');   /* 첫 진입 기본 활성 탭 = 2. 틀·샘플 */
}

async function boot() {
  /* v3.7.5 · 속도 — 백엔드(donjul-api) 연결 예열: 첫 저장·AI 호출 전에 조용히 health 1회 핑 (실패는 무시) */
  try { fetch('https://donjul-api.onrender.com/api/martpop/health', { mode: 'cors', cache: 'no-store' }).catch(() => {}); } catch (e) { /* 무시 */ }
  /* v3.3 — 승인 마트 전용 화면(?vip=1 · ?legacy_union=1)만 commercial/vip.js 를 주입한다. 기본 앞페이지 DOM 에는 아무것도 넣지 않는다 */
  if (VIP_ENTRY) {
    try { const vip = await import('./commercial/vip.js'); vip.injectVipEntry(); } catch (e) { /* 무시 */ }
  }
  $('upBiz').addEventListener('input', (e) => {
    e.target.value = fmtBrn(digits(e.target.value));
  });
  $('btnDhubLocked')?.addEventListener('click', donateLockedTap);
  window.addEventListener('mps:donate', renderDonateHub);
  window.addEventListener('mps:works', () => { if (!$('donateHub').hidden) renderDonateHub(); });
  renderDonateHub();
  $('btnTrial').addEventListener('click', startPreview);
  /* v3.7.7 — 푸터의 조용한 「📲 앱 설치 안내」 링크: 설치 배너 없이도 필요할 때만 안내 모달 */
  $('installGuideLink')?.addEventListener('click', () => {
    try { if (window.__newIcon && typeof window.__newIcon.guide === 'function') window.__newIcon.guide(); } catch (e) { /* 무시 */ }
  });
  $('btnBackLogin').addEventListener('click', () => showScreen('login'));
  $('btnBackStudio').addEventListener('click', () => {
    if (state.pop) { showScreen('studio'); renderPreview(); } else showScreen('login');
  });
  $('btnSendReq').addEventListener('click', sendRequest);
  $('btnCopyReq').addEventListener('click', copyRequest);

  bindOnce();
  /* v3.7.9 — 엑셀 큐/전체출력은 5번 탭(저장·인쇄·엑셀) 안으로, 미리보기 안내는 좌측 독립 스크롤 안으로 이동 */
  try {
    const dockBody = $('topDock') && $('topDock').querySelector('.fc-body');
    if (dockBody) { const bq = $('bulkQueue'), bo = $('bulkOutbar'); if (bq) dockBody.appendChild(bq); if (bo) dockBody.appendChild(bo); }
    const pv = document.querySelector('#screenStudio .preview-pane');
    if (pv && $('trialNotice')) pv.insertBefore($('trialNotice'), pv.firstChild);
  } catch (e) { /* 무시 */ }
  bindLayoutTools();
  initCanvasEdit();   /* v3.7.6 — 캔버스 직접 편집(선택·이동·크기·회전·인라인 수정·사진 팝오버). 스티커 핸들러보다 먼저 등록 */
  initStickerUi();
  try { initAlignLock(); } catch (e) { /* 무시 */ }
  try { initCodeUi(); } catch (e) { /* 무시 */ }
  initFocusUi();      /* v3.7.9 — 오른쪽 대형 5탭 스튜디오 (기본 2. 틀·샘플) */
  syncStudioMetrics();
  window.addEventListener('resize', syncStudioMetrics);
  try {
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(syncStudioMetrics);
      const hd = document.querySelector('.topbar'); if (hd) ro.observe(hd);
      const bb = $('mpBillingBanners'); if (bb) ro.observe(bb);
    }
  } catch (e) { /* 무시 */ }
  buildSeasonPicker('monthChips', 'seasonGrid', applySeasonPop);
  buildSeasonPicker('monthChips2', 'seasonGrid2', applySeasonFlyer);
  initContacts({ toast, log, getMart: () => state.name || '우리마트' });
  /* 승인 목록·기부금 모음함 공개 상태를 저장소에서 받아 로컬에 합치기 (실패해도 그대로 진행) */
  await Promise.all([
    syncPublishedStores().catch(() => {}),
    syncDonationState().catch(() => {}),
  ]);
  renderDonateHub();
  let hasAccount = false;
  try { hasAccount = !!localStorage.getItem('mps.token'); } catch (e) { hasAccount = false; }
  /* 기본 앞페이지는 상용화 계정(mps.token)만 자동 입장 — 구버전 승인 마트 기기 기억은 ?legacy_union=1 에서만 */
  const sess = null;   /* v3.3 — 앞페이지 자동 입장은 서버 계정(mps.token) 하나만 */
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

  /* v3.3 — 무지틀 맞춤 AI 배경 패널 · 🤖 AI 에이전트 패널 */
  try { initBlankAi(); } catch (e) { /* 무시 */ }
  try { initAiAgent(); } catch (e) { /* 무시 */ }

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
  window.addEventListener('mps:paper-changed', () => { try { syncMarginGuide(); } catch (e) { /* 무시 */ } });
  try { syncMarginGuide(); } catch (e) { /* 무시 */ }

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
  const vip = !!(account && account.vip);
  state.vip = vip;
  state.mode = 'account';
  /* v3.3 — 승인 마트(?vip=1)는 헤더에 '승인 마트 · {마트명}' 을 보여 주고, 마트명은 서버가 돌려준 승인 마트명을 쓴다 */
  const vipMart = vip ? String((account && (account.vip_mart || account.mart_name)) || '').trim().slice(0, 40) : '';
  state.name = vipMart || String(ws.mart || '우리마트').slice(0, 20) || '우리마트';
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
  window.dispatchEvent(new CustomEvent('mps:account-entered', { detail: { username: account && account.username, name: state.name, vip: vip } }));
  if (!ws.mart && !vip) toast('왼쪽 위 마트 이름을 눌러 매장명을 넣어 주세요. 그 이름이 POP에 크게 들어갑니다.');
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
  state.pop.shapes = (pop.shapes && typeof pop.shapes === 'object') ? JSON.parse(JSON.stringify(pop.shapes)) : {};
  state.pop.event = { name: '', when: '', note: '', show: true, ...(pop.event || {}) };
  if (typeof pop.noticeExtra !== 'boolean') state.pop.noticeExtra = false;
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
let stkTab = 'all';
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
  /* v3.7.5 — ↺ 0°: 선택한 스티커를 즉시 정위치(회전 0°)로 */
  $('stkRot0')?.addEventListener('click', () => {
    const st = selectedSticker(); if (!st) { toast('먼저 POP 위의 스티커를 눌러 선택해 주세요.'); return; }
    st.rot = 0;
    if ($('stkRot')) $('stkRot').value = '0';
    if ($('stkRotVal')) $('stkRotVal').textContent = '0°';
    syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast('스티커 회전을 0° 정위치로 되돌렸습니다.');
  });
  $('stkCopy')?.addEventListener('click', () => {
    const st = selectedSticker(); if (!st) return;
    const cp = { ...st, iid: newStickerIid(), x: Math.max(0.04, Math.min(0.96, st.x + 0.05)), y: Math.max(0.04, Math.min(0.96, st.y + 0.05)) };
    popStickers().push(cp); stkSel = cp.iid; editSel = { kind: 'sticker', iid: cp.iid };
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
    stkSel = null; editSel = null; syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast('스티커를 삭제했습니다.');
  });
  $('stkClear')?.addEventListener('click', () => {
    if (!state.pop) return;
    if (!popStickers().length) { toast('지울 스티커가 없습니다.'); return; }
    state.pop.stickers = []; stkSel = null; editSel = null;
    syncStickerUi(); renderPreview(); refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
    toast('스티커를 모두 지웠습니다.');
  });
  bindStickerCanvas();
  syncStickerUi();
}

function buildStickerGrid(tab = 'all') {
  stkTab = STICKER_TABS.some((x) => x.id === tab) ? tab : 'all';
  document.querySelectorAll('#stkTabs .chip-item').forEach((b) => {
    const on = b.dataset.stktab === stkTab;
    b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
  });
  const grid = $('stkGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const list = stkTab === 'all' ? STICKERS.slice() : STICKERS.filter((x) => x.tab === stkTab);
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
  if (cnt) cnt.textContent = `${STICKERS.length}종 자체 벡터 · ${list.length}종 보기`;
  grid.dataset.stkTab = stkTab;
  grid.dataset.stkVisible = String(list.length);
  grid.dataset.stkTotal = String(STICKERS.length);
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
    rot: opts.rot != null ? opts.rot : 0,   /* v3.7.5 — 새 스티커 기본 회전은 항상 0° (기울임 없음) */
    color: opts.color != null ? opts.color : ''
  };
  popStickers().push(st);
  stkSel = st.iid;
  editSel = { kind: 'sticker', iid: st.iid };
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
    const isCode = isCodeItem(sel);
    if ($('stkSelName')) $('stkSelName').textContent = isCode ? codeLabel(sel) : (def ? def.name : sel.id);
    if ($('stkSelPos')) $('stkSelPos').textContent = `위치 ${Math.round(sel.x * 100)}% · ${Math.round(sel.y * 100)}%${sel.locked ? ' · 🔒 잠금' : ''}`;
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
  try { syncSelToolBar(); } catch (e) { /* 무시 */ }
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
  /* v3.7.6 — 선택 테두리·손잡이는 투명 DOM 오버레이(#popEditOverlay)가 그린다.
     이 캔버스에는 아무것도 그리지 않는다 (저장 이미지·A4 인쇄에 섞일 여지 0). */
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
      if (stkSel && dragLock) { stkSel = null; if (editSel && editSel.kind === 'sticker') editSel = null; syncStickerUi(); }
      return;
    }
    e.stopImmediatePropagation();
    e.preventDefault();
    stkSel = hit.iid;
    editSel = { kind: 'sticker', iid: hit.iid };
    /* v3.8.2 — 개별 이동 잠금(🔒) 요소는 선택만 되고 끌어지지 않는다 */
    if (hit.locked) { syncStickerUi(); syncEditOverlay(); return; }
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
    if (moved) { window.dispatchEvent(new CustomEvent('mps:pop-changed')); refreshThumbs(); syncEditOverlay(); }
  };
  canvas.addEventListener('pointerup', endStkDrag);
  canvas.addEventListener('pointercancel', endStkDrag);
}

/* ══════════════════════════════════════════════════════════════════════
 * v3.7.6 · 캔버스 직접 편집 (캔바급) — 선택 테두리 · 이동 · 크기(↘) · 회전(↻) · 인라인 수정
 *   · 캔버스(#popCanvas)에는 저장·A4용 그림만 그리고, 선택 테두리·손잡이는 그 위에 겹친
 *     투명 DOM 오버레이(#popEditOverlay)로만 그린다 → 저장 JPEG·A4 인쇄에 절대 찍히지 않는다.
 *   · PC(mouse): 🔒 위치 고정과 무관하게 바로 클릭 선택 + 본체 드래그.
 *   · 모바일(touch): 손가락 스크롤 보호 유지 — 탭으로 선택, 선택 후 손잡이(↘·↻) 드래그 가능.
 *   · 글자 더블클릭 또는 ✏️ 수정 버튼 → 그 글자 위 인라인 입력창(Enter 반영 · Esc 취소).
 *   · 상품 사진 클릭 → ✨ AI 추천 사진 즉시 교체 팝오버(#popPhotoPopover).
 * ══════════════════════════════════════════════════════════════════════ */
const EDIT_ROLE_LABEL = { brand: '마트명', badge: '매장 배지', item: '상품명', spec: '규격·원산지', orig: '정상가', sale: '할인가', note: '한 줄 문구', period: '판매 기간', evname: '행사명', evwhen: '행사 시간', evnote: '행사 안내' };
const EDIT_ROLE_MAX = { brand: 20, badge: 24, item: 18, spec: 26, orig: 8, sale: 8, note: 30, period: 24, evname: 26, evwhen: 30, evnote: 40 };
/* v3.7.9 — 도형·라인(사진 프레임·외곽 테두리·배너·가격 박스·할인 원배지·구분선) */
const SHAPE_LABEL = { photoBox: '사진 프레임', frameBox: '외곽 테두리·프레임', bannerBox: '상단 배지·배너', priceBox: '가격 박스', badgeBox: '할인 원배지', divider: '구분선' };
function popShapesMeta() { const m = popMeta(); return (m && m.shapes) || {}; }
function hitShapeAtPt(px, py) {
  const shapes = popShapesMeta();
  let best = '', bestArea = Infinity;
  Object.keys(shapes).forEach((id) => {
    const b = shapes[id]; if (!b) return;
    if (px < b.l - 8 || px > b.r + 8 || py < b.t - 8 || py > b.b + 8) return;
    const area = Math.max(1, (b.r - b.l) * (b.b - b.t));
    if (area < bestArea) { bestArea = area; best = id; }
  });
  return best;
}
function ensureShapeStyle(id) {
  ensurePopParts();
  const all = state.pop.shapes = state.pop.shapes || {};
  if (!all[id]) all[id] = { dx: 0, dy: 0, sx: 1, sy: 1, lineW: 1, radius: 0 };
  const st = all[id];
  if (!isFinite(st.dx)) st.dx = 0; if (!isFinite(st.dy)) st.dy = 0;
  if (!(Number(st.sx) > 0)) st.sx = 1; if (!(Number(st.sy) > 0)) st.sy = 1;
  if (!(Number(st.lineW) > 0)) st.lineW = 1; if (!isFinite(st.radius)) st.radius = 0;
  return st;
}
function syncShapeBar() {
  const bar = $('shapeBar');
  if (!bar) return;
  const isShape = !!(editSel && editSel.kind === 'shape');
  bar.hidden = !isShape;
  if (!isShape) return;
  const id = editSel.shape;
  const meta = popShapesMeta()[id] || null;
  const st = (state.pop && state.pop.shapes && state.pop.shapes[id]) || {};
  if ($('shapeName')) $('shapeName').textContent = `✏️ ${SHAPE_LABEL[id] || id}`;
  if ($('shapeLineW')) $('shapeLineW').value = String(Math.round((Number(st.lineW) || 1) * 100));
  if ($('shapeLineWVal')) $('shapeLineWVal').textContent = `${Math.round((Number(st.lineW) || 1) * 100)}%`;
  if ($('shapeRadius')) $('shapeRadius').value = String(Math.round(Number(st.radius) || 0));
  if ($('shapeRadiusVal')) $('shapeRadiusVal').textContent = `${Math.round(Number(st.radius) || 0)}px`;
  const hasRadius = ['photoBox', 'priceBox', 'bannerBox', 'frameBox'].includes(id);
  const hasLine = ['photoBox', 'frameBox', 'priceBox', 'badgeBox'].includes(id);
  if ($('shapeRadiusWrap')) $('shapeRadiusWrap').hidden = !hasRadius;
  if ($('shapeLineWWrap')) $('shapeLineWWrap').hidden = !hasLine;
  if ($('shapeReset')) $('shapeReset').disabled = !(meta && meta.base);
}
let editSel = null;      /* null | { kind:'sticker', iid } | { kind:'role', role } */
let editDrag = null;     /* { type:'move'|'size'|'rotate', ... } */
let editDown = null;     /* 캔버스 pointerdown 기록 — 드래그 뒤 click 오해 방지 */
let editInline = null;   /* { role, prev, done } */
let ppOpen = false;      /* 사진 교체 팝오버 열림 */
let ppSeq = 0;           /* 후보 요청 순번 */
let ppAnchor = null;     /* 팝오버가 붙은 사진 사각형(캔버스 좌표) */

function popMeta() {
  try { const m = window.__POP_META; return (m && m.roles) ? m : null; } catch (e) { return null; }
}

function hitRoleAtPt(px, py) {
  const m = popMeta();
  if (!m) return '';
  let best = '', bestArea = Infinity;
  Object.keys(m.roles).forEach((r) => {
    const b = m.roles[r];
    if (!b) return;
    const pad = 10;
    if (px < b.l - pad || px > b.r + pad || py < b.t - pad || py > b.b + pad) return;
    const area = Math.max(1, (b.r - b.l) * (b.b - b.t));
    if (area < bestArea) { bestArea = area; best = r; }
  });
  return best;
}

function hitPhotoRect(px, py) {
  const m = popMeta();
  if (!m || !Array.isArray(m.photos)) return null;
  for (let i = m.photos.length - 1; i >= 0; i--) {
    const p = m.photos[i];
    if (p && px >= p.x && px <= p.x + p.w && py >= p.y && py <= p.y + p.h) return p;
  }
  return null;
}

function canvasPtAt(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const W = canvas.width || 1200, H = canvas.height || 1600;
  return { x: ((clientX - r.left) / (r.width || 1)) * W, y: ((clientY - r.top) / (r.height || 1)) * H, r: r, W: W, H: H };
}

function selectRoleForStyle(r) {
  role = r;
  fontTarget = r;   /* v3.7.9 — 캔버스에서 글자를 클릭하면 해당 칩·개별 필체 대상으로 자동 선택 */
  document.querySelectorAll('#roleChips .chip-item').forEach((x) => x.classList.toggle('on', x.dataset.role === r));
  syncRoleControls();
  try { syncFontPickerUi(); } catch (e) { /* 무시 */ }
  try { syncSelToolBar(); } catch (e) { /* 무시 */ }
}

function setEditSel(sel) {
  editSel = sel || null;
  if (editSel && editSel.kind === 'sticker') {
    if (stkSel !== editSel.iid) { stkSel = editSel.iid; syncStickerUi(); }
  } else if (editSel && editSel.kind === 'role') {
    if (stkSel) { stkSel = null; syncStickerUi(); }
    selectRoleForStyle(editSel.role);
  } else if (stkSel) {
    stkSel = null; syncStickerUi();
  }
  syncEditOverlay();
}

/* 선택 테두리·손잡이를 선택 대상 위에 1:1로 배치 (DOM 오버레이 · 캔버스에 안 그림) */
function syncEditOverlay() {
  const ov = $('popEditOverlay');
  const box = $('popSelBox');
  if (!ov || !box || !canvas) return;
  const W = canvas.width || 1200, H = canvas.height || 1600;
  ov.style.aspectRatio = `${W} / ${H}`;
  if (state.screen !== 'studio' || !state.pop || !editSel) { box.hidden = true; syncShapeBar(); try { syncQuickBar(); } catch (e) { /* 무시 */ } try { syncSelToolBar(); } catch (e) { /* 무시 */ } return; }
  let l = 0, t = 0, w = 0, h = 0, rotDeg = 0;
  if (editSel.kind === 'sticker') {
    const st = popStickers().find((x) => x.iid === editSel.iid);
    if (!st) { editSel = null; box.hidden = true; syncShapeBar(); return; }
    const b = stickerBoxPx(st, W, H);
    const pd = 12;
    l = b.cx - b.w / 2 - pd; t = b.cy - b.h / 2 - pd;
    w = b.w + pd * 2; h = b.h + pd * 2;
    rotDeg = Number(st.rot) || 0;
    const def = STICKER_MAP[st.id];
    const nmSt = isCodeItem(st) ? codeLabel(st) : `🎨 ${def ? def.name : st.id}`;
    if ($('peSelTag')) $('peSelTag').textContent = `${st.locked ? '🔒 ' : ''}${nmSt} · ${Math.round(rotDeg)}°`;
  } else if (editSel.kind === 'shape') {
    const m = popShapesMeta();
    const b = m[editSel.shape];
    if (!b) { box.hidden = true; syncShapeBar(); return; }
    const pd = 4;
    l = b.l - pd; t = b.t - pd; w = (b.r - b.l) + pd * 2; h = (b.b - b.t) + pd * 2;
    if ($('peSelTag')) $('peSelTag').textContent = `🧩 ${SHAPE_LABEL[editSel.shape] || editSel.shape}`;
  } else {
    const m = popMeta();
    const b = m && m.roles ? m.roles[editSel.role] : null;
    if (!b) { box.hidden = true; syncShapeBar(); return; }
    const pd = 8;
    l = b.l - pd; t = b.t - pd; w = (b.r - b.l) + pd * 2; h = (b.b - b.t) + pd * 2;
    if ($('peEditBtn')) $('peEditBtn').textContent = EDIT_ROLE_LABEL[editSel.role] ? `✏️ ${EDIT_ROLE_LABEL[editSel.role]} 수정` : '✏️ 글자 수정';
    const stR = state.pop.style && state.pop.style[editSel.role];
    if ($('peSelTag')) $('peSelTag').textContent = `${stR && stR.locked ? '🔒 ' : ''}${ROLE_LABEL_SEL(editSel.role)}`;
  }
  w = Math.max(w, W * 0.04); h = Math.max(h, H * 0.03);
  box.hidden = false;
  box.classList.toggle('role', editSel.kind === 'role');
  box.classList.toggle('sticker', editSel.kind === 'sticker');
  box.classList.toggle('shape', editSel.kind === 'shape');
  box.classList.remove('narrow', 'rot-bottom');
  box.style.left = `${(l / W) * 100}%`;
  box.style.top = `${(t / H) * 100}%`;
  box.style.width = `${(w / W) * 100}%`;
  box.style.height = `${(h / H) * 100}%`;
  box.style.transform = rotDeg ? `rotate(${rotDeg}deg)` : '';
  /* 좁은 글자 선택 시 ↻ 회전 손잡이와 ✏️ 수정 배지가 겹치지 않게 배치 */
  if (editSel.kind === 'role') {
    try {
      const cw = canvas.clientWidth || 1;
      const boxPxW = (w / W) * cw;
      const eb = $('peEditBtn');
      const ebw = eb ? (eb.offsetWidth || 92) : 92;
      if (boxPxW < ebw * 2 + 36) {
        box.classList.add('narrow');
        const cr = canvas.getBoundingClientRect();
        const boxBottomPx = cr.top + ((t + h) / H) * cr.height;
        if (cr.bottom - boxBottomPx < 34) box.classList.add('rot-bottom');
      }
    } catch (e) { /* 무시 */ }
  }
  box.classList.toggle('locked', isSelLocked());
  syncShapeBar();
  try { syncQuickBar(); } catch (e) { /* 무시 */ }
  try { syncSelToolBar(); } catch (e) { /* 무시 */ }
}
const ROLE_LABEL_SEL = (r) => { const x = ROLES.find((y) => y.id === r); return x ? x.label : r; };

/* ════════════ v3.8.2 · 6방향 원탭 정렬 + 개별 요소 이동 잠금(🔒) ════════════ */
function isSelLocked() {
  if (!state.pop || !editSel) return false;
  if (editSel.kind === 'role') { const st = state.pop.style && state.pop.style[editSel.role]; return !!(st && st.locked); }
  if (editSel.kind === 'sticker') { const it = popStickers().find((x) => x.iid === editSel.iid); return !!(it && it.locked); }
  return false;
}
function alignTarget() {
  if (editSel && editSel.kind === 'role') return { kind: 'role', role: editSel.role };
  if (editSel && editSel.kind === 'sticker') return { kind: 'sticker', iid: editSel.iid };
  if (editSel) return null;
  if (role) return { kind: 'role', role };
  return null;
}
function targetLabelOf(t) {
  if (!t) return '';
  if (t.kind === 'role') return roleLabelOf(t.role);
  const it = popStickers().find((x) => x.iid === t.iid);
  if (!it) return '';
  return isCodeItem(it) ? codeLabel(it) : ((STICKER_MAP[it.id] || {}).name || it.id);
}
function syncSelToolBar() {
  const bar = $('selToolBar');
  if (!bar) return;
  const t = alignTarget();
  const show = !!(state.screen === 'studio' && state.pop && editSel && t);
  bar.hidden = !show;
  let label = '', locked = false;
  if (t) {
    label = targetLabelOf(t);
    if (t.kind === 'role') { const st = state.pop.style && state.pop.style[t.role]; locked = !!(st && st.locked); }
    else { const it = popStickers().find((x) => x.iid === t.iid); locked = !!(it && it.locked); }
  }
  if ($('selToolName')) $('selToolName').textContent = t ? `${locked ? '🔒 ' : ''}${label}` : '선택한 요소';
  if ($('alignTargetName')) $('alignTargetName').textContent = t ? `대상: ${label}${locked ? ' (🔒 이동 잠금)' : ''}` : '대상: 캔버스에서 글자·스티커·QR·바코드를 클릭'; 
  [['btnSelLock', '🔒 이동 잠금'], ['btnSelLock2', '🔒 이 요소 이동 잠금'], ['stkLock', '🔒 잠금']].forEach(([id, base]) => {
    const b = $(id); if (!b) return;
    b.setAttribute('aria-pressed', String(locked));
    b.classList.toggle('on', locked);
    b.textContent = locked ? '🔓 잠금 해제' : base;
    b.disabled = !t;
  });
  document.querySelectorAll('.sel-tool-bar [data-align], .align-tool [data-align]').forEach((b) => { b.disabled = !t; });
}
function toggleSelLock() {
  if (!state.pop) return false;
  const t = alignTarget();
  if (!t) { toast('먼저 POP에서 글자·스티커·QR·바코드를 선택해 주세요.'); return false; }
  ensurePopParts();
  let nm = '', now = false;
  if (t.kind === 'role') {
    const st = state.pop.style[t.role] || (state.pop.style[t.role] = { size: 1, dx: 0, dy: 0, rot: 0 });
    st.locked = !st.locked; now = !!st.locked; nm = roleLabelOf(t.role);
  } else {
    const it = popStickers().find((x) => x.iid === t.iid); if (!it) return false;
    it.locked = !it.locked; now = !!it.locked; nm = isCodeItem(it) ? codeLabel(it) : ((STICKER_MAP[it.id] || {}).name || it.id);
  }
  if (editDrag) editDrag = null;
  syncEditOverlay(); syncStickerUi(); syncSelToolBar();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  toast(now ? `🔒 ${nm} 이동 잠금 — 이 요소는 따로 움직이지 않습니다. (해제: 같은 버튼)` : `🔓 ${nm} 이동 잠금을 풀었습니다.`);
  return now;
}
function applyAlign(which) {
  if (!state.pop || !canvas) return false;
  const t = alignTarget();
  if (!t) { toast('정렬할 글자·스티커·QR·바코드를 먼저 선택해 주세요.'); return false; }
  const W = canvas.width || 1200, H = canvas.height || 1600;
  const NAMES = { left: '좌', hcenter: '가로중앙', right: '우', top: '상', vcenter: '세로중앙', bottom: '하' };
  let nm = '';
  if (t.kind === 'role') {
    ensurePopParts();
    const st = state.pop.style[t.role] || (state.pop.style[t.role] = { size: 1, dx: 0, dy: 0, rot: 0 });
    if (st.locked) { toast('🔒 이동 잠금 중인 글자입니다. 먼저 잠금을 풀어 주세요.'); return false; }
    nm = roleLabelOf(t.role);
    for (let k = 0; k < 5; k++) {
      try { drawPop(canvas, popData(), state.photo.img, { main: true }); } catch (e) { break; }
      const m = window.__POP_META; const b = m && m.roles ? m.roles[t.role] : null;
      if (!b) { toast('이 글자는 지금 틀에 없어 정렬할 수 없습니다.'); return false; }
      let ddx = 0, ddy = 0;
      if (which === 'left') ddx = (0 - b.l) / W;
      else if (which === 'right') ddx = (W - b.r) / W;
      else if (which === 'hcenter') ddx = (W / 2 - (b.l + b.r) / 2) / W;
      else if (which === 'top') ddy = (0 - b.t) / H;
      else if (which === 'bottom') ddy = (H - b.b) / H;
      else if (which === 'vcenter') ddy = (H / 2 - (b.t + b.b) / 2) / H;
      if (Math.abs(ddx) * W < 0.5 && Math.abs(ddy) * H < 0.5) break;
      st.dx = Math.max(-1.5, Math.min(1.5, (Number(st.dx) || 0) + ddx));
      st.dy = Math.max(-1.5, Math.min(1.5, (Number(st.dy) || 0) + ddy));
    }
    syncRoleControls();
  } else {
    const it = popStickers().find((x) => x.iid === t.iid); if (!it) return false;
    if (it.locked) { toast('🔒 이동 잠금 중인 요소입니다. 먼저 잠금을 풀어 주세요.'); return false; }
    nm = isCodeItem(it) ? codeLabel(it) : ((STICKER_MAP[it.id] || {}).name || it.id);
    const b = stickerBoxPx(it, W, H);
    const c = Math.abs(Math.cos(b.rot || 0)), s = Math.abs(Math.sin(b.rot || 0));
    const hw = (b.w / 2) * c + (b.h / 2) * s, hh = (b.w / 2) * s + (b.h / 2) * c;
    if (which === 'left') it.x = hw / W;
    else if (which === 'right') it.x = 1 - hw / W;
    else if (which === 'hcenter') it.x = 0.5;
    else if (which === 'top') it.y = hh / H;
    else if (which === 'bottom') it.y = 1 - hh / H;
    else if (which === 'vcenter') it.y = 0.5;
    it.x = Math.max(0, Math.min(1, it.x)); it.y = Math.max(0, Math.min(1, it.y));
    syncStickerUi();
  }
  renderPreview(); refreshThumbs(); syncEditOverlay(); syncSelToolBar();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  toast(`${nm} · ${NAMES[which] || which} 정렬`);
  return true;
}
function initAlignLock() {
  document.querySelectorAll('.sel-tool-bar [data-align], .align-tool [data-align]').forEach((b) => {
    if (b.dataset.alignBound === '1') return;
    b.dataset.alignBound = '1';
    b.addEventListener('click', () => applyAlign(b.dataset.align));
  });
  ['btnSelLock', 'btnSelLock2', 'stkLock'].forEach((id) => {
    const b = $(id); if (!b || b.dataset.lockBound === '1') return;
    b.dataset.lockBound = '1';
    b.addEventListener('click', toggleSelLock);
  });
  syncSelToolBar();
}

/* ════════════ v3.8.2 · QR 코드 · 바코드 패널 (100% 로컬 생성 · 외부 전송 0) ════════════ */
let stkMode = 'stk';
let codeType = 'qr';
function stkModeSelect(mode) {
  stkMode = mode === 'code' ? 'code' : 'stk';
  const host = $('stickerPanel'); if (host) host.dataset.stkMode = stkMode;
  document.querySelectorAll('#stkModeTabs [data-stkmode]').forEach((b) => { const on = b.dataset.stkmode === stkMode; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  const ps = $('stkPaneStk'), pc = $('stkPaneCode');
  if (ps) ps.hidden = stkMode !== 'stk';
  if (pc) pc.hidden = stkMode !== 'code';
  if (stkMode === 'code') { try { codeTypeSelect(codeType); } catch (e) { /* 무시 */ } }
  return stkMode;
}
function codeTypeSelect(t) {
  codeType = t === 'barcode' ? 'barcode' : 'qr';
  document.querySelectorAll('#codeTypeTabs [data-codetype]').forEach((b) => { const on = b.dataset.codetype === codeType; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  const pq = $('codePaneQr'), pb = $('codePaneBarcode');
  if (pq) pq.hidden = codeType !== 'qr';
  if (pb) pb.hidden = codeType !== 'barcode';
  updateCodePreview();
}
function currentCodeDraft() {
  if (codeType === 'qr') return { id: 'qr', kind: 'qr', text: ($('qrText') && $('qrText').value) || '' };
  return { id: 'barcode', kind: 'barcode', fmt: ($('bcFormat') && $('bcFormat').value) || 'ean13', text: ($('bcText') && $('bcText').value) || '' };
}
function updateCodePreview() {
  const cv = $('codePreview'), st = $('codeStatus'), add = $('btnAddCode');
  if (!cv || !st) return null;
  const draft = currentCodeDraft();
  const raw = String(draft.text || '').trim();
  if (!raw) {
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#F8FAFC'; ctx.fillRect(0, 0, cv.width, cv.height);
    st.className = 'code-status';
    st.textContent = codeType === 'qr' ? 'QR에 넣을 주소·전화·안내문을 입력하세요.' : '바코드 숫자·문자를 입력하세요.';
    if (add) add.disabled = true;
    return { ok: false };
  }
  const r = drawCodePreview(cv, draft);
  if (!r.ok) {
    st.className = 'code-status err';
    st.textContent = '⚠ ' + (r.error || '내용을 확인해 주세요.');
    if (add) add.disabled = true;
    return r;
  }
  st.className = 'code-status ok';
  if (draft.id === 'qr') st.textContent = `✓ QR 코드 · ${r.built.count}×${r.built.count} 모듈 · UTF-8(한글 OK) · 아래 버튼으로 POP에 넣습니다.`;
  else if (draft.fmt === 'ean13') {
    const v = validateEan13(draft.text);
    st.textContent = v.ok ? `✓ ${codeFmtLabel(draft)} · ${v.digits} · 체크디지트 ${v.auto ? '자동 계산' : '확인됨'}` : '';
  } else {
    const v = validateCode128(draft.text);
    st.textContent = v.ok ? `✓ CODE128 바코드 · ${v.text.length}자 · ASCII` : '';
  }
  if (add) add.disabled = false;
  return r;
}
function addCodeFromPanel() {
  if (!state.pop) return null;
  ensurePopParts();
  const draft = currentCodeDraft();
  const raw = String(draft.text || '').trim();
  if (!raw) { toast(codeType === 'qr' ? 'QR에 넣을 내용을 입력해 주세요.' : '바코드 값을 입력해 주세요.'); return null; }
  let item = null;
  if (draft.id === 'qr') {
    const b = buildCode({ id: 'qr', text: raw });
    if (!b.ok) { toast(b.error); updateCodePreview(); return null; }
    item = { iid: newStickerIid(), id: 'qr', kind: 'qr', fmt: 'qr', text: raw, x: 0.5, y: 0.5, size: 230, rot: 0, color: '' };
  } else if (draft.fmt === 'ean13') {
    const v = validateEan13(raw);
    if (!v.ok) { toast(v.error); updateCodePreview(); return null; }
    item = { iid: newStickerIid(), id: 'barcode', kind: 'barcode', fmt: 'ean13', text: v.digits, x: 0.5, y: 0.5, size: 190, rot: 0, color: '' };
  } else {
    const v = validateCode128(raw);
    if (!v.ok) { toast(v.error); updateCodePreview(); return null; }
    item = { iid: newStickerIid(), id: 'barcode', kind: 'barcode', fmt: 'code128', text: v.text, x: 0.5, y: 0.5, size: 170, rot: 0, color: '' };
  }
  /* 캔버스 밖으로 넘치지 않게 폭 제한(최대 캔버스 폭의 78%) + 기본 위치 계단식 */
  const W = canvas.width || 1200;
  const ratio = item.id === 'qr' ? 1 : (item.fmt === 'ean13' ? 113 / 76 : (55 + 11 * item.text.length) / 76);
  const maxW = W * 0.78;
  if (ratio * item.size > maxW) item.size = Math.max(80, Math.round(maxW / ratio));
  const n = popStickers().length;
  item.x = 0.5 + (((n % 3) - 1) * 0.06);
  item.y = Math.max(0.2, Math.min(0.82, 0.4 + (((n % 4) - 1.5) * 0.07)));
  popStickers().push(item);
  stkSel = item.iid; editSel = { kind: 'sticker', iid: item.iid };
  syncStickerUi(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  toast(`${codeLabel(item)}를 POP에 넣었습니다. 캔버스에서 끌어 옮기고 크기·삭제를 조절하세요.`);
  return item;
}
function initCodeUi() {
  const tabs = $('stkModeTabs');
  if (tabs && tabs.dataset.bound !== '1') {
    tabs.dataset.bound = '1';
    tabs.addEventListener('click', (e) => { const b = e.target && e.target.closest ? e.target.closest('[data-stkmode]') : null; if (b) stkModeSelect(b.dataset.stkmode); });
  }
  const ct = $('codeTypeTabs');
  if (ct && ct.dataset.bound !== '1') {
    ct.dataset.bound = '1';
    ct.addEventListener('click', (e) => { const b = e.target && e.target.closest ? e.target.closest('[data-codetype]') : null; if (b) codeTypeSelect(b.dataset.codetype); });
  }
  let tmr = 0;
  const live = () => { clearTimeout(tmr); tmr = setTimeout(() => { try { updateCodePreview(); } catch (e) { /* 무시 */ } }, 110); };
  $('qrText')?.addEventListener('input', live);
  $('bcText')?.addEventListener('input', live);
  $('bcFormat')?.addEventListener('change', () => { const inp = $('bcText'); if (inp) inp.setAttribute('inputmode', $('bcFormat').value === 'ean13' ? 'numeric' : 'text'); updateCodePreview(); });
  $('btnAddCode')?.addEventListener('click', addCodeFromPanel);
  $('qrText')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addCodeFromPanel(); } });
  $('bcText')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addCodeFromPanel(); } });
  document.querySelectorAll('#qrQuickChips [data-qrquick]').forEach((b) => b.addEventListener('click', () => {
    const inp = $('qrText'); if (!inp) return;
    const pre = b.dataset.qrquick || '';
    if (!inp.value.startsWith(pre)) inp.value = pre + inp.value.replace(/^(https?:\/\/|tel:)/i, '');
    try { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) { /* 무시 */ }
    updateCodePreview();
  }));
  $('btnJumpCode')?.addEventListener('click', () => { try { stabSelect('sticker', 'code'); } catch (e) { /* 무시 */ } });
  stkModeSelect('stk');
  updateCodePreview();
}
function syncMarginGuide() {
  const ov = $('marginGuideOverlay'), box = $('mgBox'), lbl = $('mgLbl');
  if (!ov || !box) return;
  let p = null;
  try { p = getPaper(); } catch (e) { p = null; }
  const show = !!(p && p.guides && state.screen === 'studio');
  ov.hidden = !show;
  if (!show) return;
  box.style.left = `${(p.ml / p.w) * 100}%`;
  box.style.top = `${(p.mt / p.h) * 100}%`;
  box.style.right = `${(p.mr / p.w) * 100}%`;
  box.style.bottom = `${(p.mb / p.h) * 100}%`;
  const same = Math.abs(p.mt - p.mr) < 0.05 && Math.abs(p.mt - p.mb) < 0.05 && Math.abs(p.mt - p.ml) < 0.05;
  if (lbl) lbl.textContent = same ? `여백 ${p.mt}mm` : `여백 상${p.mt}·하${p.mb}·좌${p.ml}·우${p.mr}mm`;
  ov.dataset.guides = 'on';
  ov.dataset.margin = String(p.mt);
}

function roleValue(r) {
  if (r === 'brand') return state.name || '';
  if (r === 'orig' || r === 'sale') { const v = Number(state.pop[r]) || 0; return v ? String(v) : ''; }
  if (r === 'evname') return (state.pop.event && state.pop.event.name) || '';
  if (r === 'evwhen') return (state.pop.event && state.pop.event.when) || '';
  if (r === 'evnote') return (state.pop.event && state.pop.event.note) || '';
  return state.pop[r] || '';
}

/* 인라인 직접 수정 — 그 글자 위에 입력창을 띄운다 */
function openInlineEditor(r) {
  if (!state.pop || !EDIT_ROLE_LABEL[r]) return;
  const ed = $('popInlineEditor'), inp = $('popInlineInput');
  if (!ed || !inp) return;
  closePhotoPopover();
  const m = popMeta();
  const b = m && m.roles ? m.roles[r] : null;
  const cr = canvas.getBoundingClientRect();
  const W = canvas.width || 1200, H = canvas.height || 1600;
  let left = cr.left + 12, top = cr.top + 12, width = 240, height = 42;
  if (b) {
    left = cr.left + (b.l / W) * cr.width;
    top = cr.top + (b.t / H) * cr.height;
    width = Math.max(170, ((b.r - b.l) / W) * cr.width + 30);
    height = Math.max(36, Math.min(74, ((b.b - b.t) / H) * cr.height + 14));
  }
  width = Math.min(width, window.innerWidth - 16);
  left = Math.max(8, Math.min(window.innerWidth - width - 8, left));
  top = Math.max(8, Math.min(window.innerHeight - height - 46, top));
  ed.style.left = `${Math.round(left)}px`;
  ed.style.top = `${Math.round(top)}px`;
  ed.style.width = `${Math.round(width)}px`;
  inp.style.height = `${Math.round(height)}px`;
  inp.style.fontSize = `${Math.max(15, Math.min(34, Math.round(height * 0.5)))}px`;
  inp.maxLength = EDIT_ROLE_MAX[r] || 24;
  inp.value = roleValue(r);
  editInline = { role: r, prev: inp.value, done: false };
  ed.classList.add('on');
  try { inp.focus(); inp.select(); } catch (e) { /* 무시 */ }
}

function applyInlineValue(r, val) {
  if (!state.pop) return;
  const v = String(val == null ? '' : val);
  if (r === 'brand') {
    const nm = clean(v).slice(0, 20);
    if (nm.length < 2) { toast('마트 이름은 2자 이상이어야 합니다.'); return; }
    if (setMartName(nm)) { fillFields(); renderPreview(); refreshThumbs(); window.dispatchEvent(new CustomEvent('mps:pop-changed')); }
    return;
  }
  if (r === 'orig' || r === 'sale') {
    const d = digits(v).slice(0, 8);
    state.pop[r] = d ? Number(d) : 0;
  } else if (r === 'evname' || r === 'evwhen' || r === 'evnote') {
    ensurePopParts();
    const key = r === 'evname' ? 'name' : (r === 'evwhen' ? 'when' : 'note');
    state.pop.event[key] = v.replace(/\s+/g, ' ').trim().slice(0, EDIT_ROLE_MAX[r] || 26);
    fillFields();
  } else {
    state.pop[r] = v.replace(/\s+/g, ' ').trim().slice(0, EDIT_ROLE_MAX[r] || 24);
  }
  rememberItem({ name: state.pop.item, spec: state.pop.spec, orig: state.pop.orig, sale: state.pop.sale });
  syncStudioEditToRow(r);
  fillFields();
  renderPreview();
  refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
}

function closeInlineEditor(commit) {
  if (!editInline) return;
  const cur = editInline;
  editInline = null;
  const ed = $('popInlineEditor'), inp = $('popInlineInput');
  const val = inp ? inp.value : '';
  if (ed) ed.classList.remove('on');
  try { if (inp && document.activeElement === inp) inp.blur(); } catch (e) { /* 무시 */ }
  if (commit && !cur.done) { cur.done = true; applyInlineValue(cur.role, val); }
}

/* ── 사진 교체 팝오버 ── */
function pppPosition(anchor) {
  const pop = $('popPhotoPopover');
  if (!pop || pop.hidden) return;
  const cr = canvas.getBoundingClientRect();
  const W = canvas.width || 1200, H = canvas.height || 1600;
  const pr = anchor || (popMeta() && popMeta().photos && popMeta().photos[0]) || null;
  const vw = window.innerWidth, vh = window.innerHeight;
  const pw = pop.offsetWidth || 340, ph = pop.offsetHeight || 230;
  let left = vw - pw - 16, top = 110;
  if (pr) {
    const l = cr.left + (pr.x / W) * cr.width;
    const r = cr.left + ((pr.x + pr.w) / W) * cr.width;
    const t = cr.top + (pr.y / H) * cr.height;
    const b = cr.top + ((pr.y + pr.h) / H) * cr.height;
    if (r + 12 + pw <= vw - 8) { left = r + 12; top = Math.max(8, Math.min(vh - ph - 8, t + 8)); }
    else if (l - 12 - pw >= 8) { left = l - 12 - pw; top = Math.max(8, Math.min(vh - ph - 8, t + 8)); }
    else { left = Math.max(8, Math.min(vw - pw - 8, l)); top = (b + 12 + ph <= vh - 8) ? b + 12 : Math.max(8, t - 12 - ph); }
  }
  left = Math.max(8, Math.min(vw - pw - 8, left));
  top = Math.max(8, Math.min(vh - ph - 8, top));
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
}

function closePhotoPopover() {
  if (!ppOpen) return;
  ppOpen = false; ppSeq++;
  const pop = $('popPhotoPopover');
  if (pop) pop.hidden = true;
}

function renderPopCandidates(list) {
  const grid = $('pppGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const SRC = { bundled: '내장 실사', wikimedia: '위키미디어', ai: 'AI 생성' };
  list.forEach((c, idx) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ppp-card'; b.dataset.idx = String(idx); b.dataset.src = c.source || '';
    b.title = `${c.title || '사진'} — 눌러서 POP 사진으로`;
    const im = document.createElement('img');
    im.src = c.thumb || c.url; im.alt = c.title || '추천 사진'; im.loading = 'eager'; im.referrerPolicy = 'no-referrer';
    im.addEventListener('error', () => {
      if (!im.parentNode) return;
      const ph = document.createElement('div'); ph.className = 'ppp-ph'; ph.textContent = '⚠ 불러오기 실패';
      im.parentNode.replaceChild(ph, im);
    });
    b.appendChild(im);
    const sp = document.createElement('span'); sp.className = 'src ' + (c.source || ''); sp.textContent = SRC[c.source] || '사진';
    b.appendChild(sp);
    const t = document.createElement('b'); t.textContent = c.title || '사진';
    b.appendChild(t);
    b.addEventListener('click', async () => {
      const ok = await applyCandidate(c);
      if (!ok) return;
      grid.querySelectorAll('.ppp-card').forEach((x) => x.classList.toggle('on', x === b));
      if ($('pppStatus')) $('pppStatus').textContent = `✔ 적용됨 · ${c.title || '사진'}`;
    });
    grid.appendChild(b);
  });
}

async function fetchPopCandidates() {
  if (!state.pop) return;
  const seq = ++ppSeq;
  const grid = $('pppGrid'), status = $('pppStatus');
  const q = clean(state.pop.item) || '상품';
  if (grid) grid.innerHTML = '';
  if ($('pppItem')) $('pppItem').textContent = q;
  if ($('pppGoogleLink')) $('pppGoogleLink').href = googleImagesUrl(q);
  if (status) status.textContent = `「${q}」 사진을 찾는 중…`;
  let list = [];
  try { list = await fetchSmartCandidates(q); } catch (e) { list = []; }
  if (seq !== ppSeq || !ppOpen) return;
  if (!list.length) {
    if (status) status.textContent = '추천 사진을 찾지 못했습니다. 📁 내 사진 올리기 · 📋 Ctrl+V · 🔎 구글 더 찾기를 써 보세요.';
    pppPosition(ppAnchor);
    return;
  }
  renderPopCandidates(list);
  if (status) status.textContent = `${list.length}장 · 누르면 바로 POP 사진으로 교체됩니다.`;
  pppPosition(ppAnchor);
}

function openPhotoPopover(rect) {
  const pop = $('popPhotoPopover');
  if (!pop || !state.pop) return;
  ppAnchor = rect || null;
  ppOpen = true;
  pop.hidden = false;
  pppPosition(ppAnchor);
  fetchPopCandidates();
}

/* ── 캔버스 포인터 — 선택·이동·크기·회전 ── */
function onCanvasPointerDownCapture(e) {
  if (state.screen !== 'studio' || !state.pop) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const p = canvasPtAt(e.clientX, e.clientY);
  /* 1) 스티커 — 기존 스티커 핸들러(bindStickerCanvas)가 이어서 선택·드래그를 맡는다 */
  const stk = hitStickerAt(p.x, p.y);
  if (stk) {
    editDown = { x: e.clientX, y: e.clientY, t: Date.now() };
    closePhotoPopover();
    if (!(editSel && editSel.kind === 'sticker' && editSel.iid === stk.iid)) {
      editSel = { kind: 'sticker', iid: stk.iid };
      syncEditOverlay();
    }
    return;   /* stopPropagation 안 함 — 스티커 핸들러가 선택·드래그를 이어받는다 */
  }
  /* 2) 글자 역할 — 클릭 선택(항상). 끌어 옮기기는 🔒 위치 고정 해제(🔓 이동)일 때만 */
  let rh = hitRoleAtPt(p.x, p.y);
  /* v3.7.9 · 사진 프레임 위를 넓게 덮는 장식용 큰 라벨(2+1 큰 숫자 등)은 🔓 이동 중에 사진 프레임 선택을 방해하지 않도록 양보 */
  if (rh && !dragLock) {
    const sh0 = hitShapeAtPt(p.x, p.y);
    if (sh0 && rh === 'label') {
      const m0 = popMeta();
      const rb = m0 && m0.roles && m0.roles[rh], sb = m0 && m0.shapes && m0.shapes[sh0];
      if (rb && sb) {
        const rArea = Math.max(1, (rb.r - rb.l) * (rb.b - rb.t));
        const sArea = Math.max(1, (sb.r - sb.l) * (sb.b - sb.t));
        if (rArea > sArea * 1.5 && rArea > 0.25 * (p.W || 1200) * (p.H || 1600)) rh = '';
      }
    }
  }
  if (rh) {
    editDown = { x: e.clientX, y: e.clientY, t: Date.now(), role: rh };
    closePhotoPopover();
    if (!editSel || editSel.kind !== 'role' || editSel.role !== rh) setEditSel({ kind: 'role', role: rh });
    else selectRoleForStyle(rh);
    if (!dragLock) {
      const st = roleStyle();
      /* v3.8.2 — 개별 이동 잠금(🔒)이 걸린 글자는 끌어도 움직이지 않는다 */
      if (st.locked) { toast('🔒 이동 잠금 중인 글자입니다. [🔓 잠금 해제]를 누르면 옮길 수 있습니다.'); return; }
      editDrag = { type: 'move', kind: 'role', role: rh, sx: e.clientX, sy: e.clientY, sdx: st.dx || 0, sdy: st.dy || 0,
                   w: p.r.width || 1, h: p.r.height || 1, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      canvas.classList.add('dragging');
      e.stopImmediatePropagation();
      if (e.cancelable) e.preventDefault();
    }
    /* 🔒 위치 고정 중에는 드래그를 시작하지 않는다 — 실수로 스쳐도 글자가 움직이지 않음 */
    return;
  }
  /* 3) 도형·라인(사진 프레임·외곽 테두리·배너·가격 박스·할인 원배지·구분선) — 🔓 이동일 때만 선택·이동 */
  if (!dragLock) {
    const sh = hitShapeAtPt(p.x, p.y);
    if (sh) {
      editDown = { x: e.clientX, y: e.clientY, t: Date.now(), shape: sh };
      closePhotoPopover();
      if (!editSel || editSel.kind !== 'shape' || editSel.shape !== sh) setEditSel({ kind: 'shape', shape: sh });
      const st = ensureShapeStyle(sh);
      editDrag = { type: 'move', kind: 'shape', shape: sh, sx: e.clientX, sy: e.clientY, sdx: st.dx || 0, sdy: st.dy || 0,
                   w: p.r.width || 1, h: p.r.height || 1, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      canvas.classList.add('dragging');
      e.stopImmediatePropagation();
      if (e.cancelable) e.preventDefault();
      return;
    }
  }
  /* 4) 사진·빈 배경 — click 핸들러에서 판단 */
  editDown = { x: e.clientX, y: e.clientY, t: Date.now() };
}

function onCanvasClick(e) {
  if (state.screen !== 'studio' || !state.pop) return;
  if (editDown && (Math.abs(e.clientX - editDown.x) > 6 || Math.abs(e.clientY - editDown.y) > 6)) return; /* 드래그 뒤 click 무시 */
  const p = canvasPtAt(e.clientX, e.clientY);
  if (hitStickerAt(p.x, p.y)) return;
  if (hitRoleAtPt(p.x, p.y)) return;   /* 글자 클릭은 선택만 (더블클릭은 dblclick 이 인라인 편집) */
  if (!dragLock && hitShapeAtPt(p.x, p.y)) return;   /* 도형 선택 유지 */
  const ph = hitPhotoRect(p.x, p.y);
  if (ph) {
    if (editSel || stkSel) setEditSel(null);
    openPhotoPopover(ph);
    return;
  }
  closePhotoPopover();
  if (editSel || stkSel) setEditSel(null);
}

function onCanvasDblClick(e) {
  if (state.screen !== 'studio' || !state.pop) return;
  const p = canvasPtAt(e.clientX, e.clientY);
  if (hitStickerAt(p.x, p.y)) return;
  const rh = hitRoleAtPt(p.x, p.y);
  if (!rh) return;
  e.preventDefault();
  if (!editSel || editSel.kind !== 'role' || editSel.role !== rh) setEditSel({ kind: 'role', role: rh });
  openInlineEditor(rh);
}

function editCenterClient() {
  const W = canvas.width || 1200, H = canvas.height || 1600;
  const cr = canvas.getBoundingClientRect();
  if (editDrag && editDrag.kind === 'sticker') {
    const st = popStickers().find((x) => x.iid === editDrag.iid);
    if (!st) return null;
    const b = stickerBoxPx(st, W, H);
    return { x: cr.left + (b.cx / W) * cr.width, y: cr.top + (b.cy / H) * cr.height };
  }
  const m = popMeta();
  const b = m && m.roles ? m.roles[editDrag.role] : null;
  if (!b) return null;
  return { x: cr.left + (((b.l + b.r) / 2) / W) * cr.width, y: cr.top + (((b.t + b.b) / 2) / H) * cr.height };
}

function onEditPointerMove(e) {
  if (editDrag) { const qb = $('quickTextBar'); if (qb && !qb.hidden) qb.hidden = true; }
  if (!editDrag) {
    if (e.pointerType === 'mouse' && e.target === canvas) updateEditHoverCursor(e);
    return;
  }
  if (e.cancelable) e.preventDefault();
  if (Math.abs(e.clientX - editDrag.sx) + Math.abs(e.clientY - editDrag.sy) > 2) editDrag.moved = true;
  if (editDrag.type === 'move') {
    if (editDrag.kind === 'role') {
      const st = (state.pop.style[editDrag.role] || (state.pop.style[editDrag.role] = { size: 1, dx: 0, dy: 0, rot: 0 }));
      st.dx = Math.max(-0.25, Math.min(0.25, editDrag.sdx + (e.clientX - editDrag.sx) / (editDrag.w || 1)));
      st.dy = Math.max(-0.25, Math.min(0.25, editDrag.sdy + (e.clientY - editDrag.sy) / (editDrag.h || 1)));
      syncRoleControls();
      renderPreview();
    } else if (editDrag.kind === 'shape') {
      const st = ensureShapeStyle(editDrag.shape);
      st.dx = Math.max(-0.5, Math.min(0.5, editDrag.sdx + (e.clientX - editDrag.sx) / (editDrag.w || 1)));
      st.dy = Math.max(-0.5, Math.min(0.5, editDrag.sdy + (e.clientY - editDrag.sy) / (editDrag.h || 1)));
      renderPreview();
    }
  } else if (editDrag.type === 'resize' && editDrag.kind === 'shape') {
    const st = ensureShapeStyle(editDrag.shape);
    const dxN = (e.clientX - editDrag.sx) / (editDrag.w || 1), dyN = (e.clientY - editDrag.sy) / (editDrag.h || 1);
    const H = editDrag.handles || 'se';
    let l = editDrag.r0.l, t = editDrag.r0.t, r = editDrag.r0.r, b = editDrag.r0.b;
    if (H.indexOf('w') >= 0) l += dxN * editDrag.W;
    if (H.indexOf('e') >= 0) r += dxN * editDrag.W;
    if (H.indexOf('n') >= 0) t += dyN * editDrag.H;
    if (H.indexOf('s') >= 0) b += dyN * editDrag.H;
    const minW = editDrag.W * 0.03, minH = editDrag.H * 0.02;
    if (r - l < minW) { if (H.indexOf('w') >= 0) l = r - minW; else r = l + minW; }
    if (b - t < minH) { if (H.indexOf('n') >= 0) t = b - minH; else b = t + minH; }
    const cx1 = (l + r) / 2, cy1 = (t + b) / 2, w1 = r - l, h1 = b - t;
    st.sx = Math.max(0.15, Math.min(3.2, w1 / editDrag.baseW));
    st.sy = Math.max(0.15, Math.min(3.2, h1 / editDrag.baseH));
    st.dx = Math.max(-0.5, Math.min(0.5, (cx1 - editDrag.baseCx) / editDrag.W));
    st.dy = Math.max(-0.5, Math.min(0.5, (cy1 - editDrag.baseCy) / editDrag.H));
    renderPreview();
  } else if (editDrag.type === 'size') {
    const c = editCenterClient();
    if (!c) return;
    const d = Math.max(8, Math.hypot(e.clientX - c.x, e.clientY - c.y));
    const ratio = d / (editDrag.d0 || 1);
    if (editDrag.kind === 'sticker') {
      const st = popStickers().find((x) => x.iid === editDrag.iid); if (!st) return;
      st.size = Math.max(80, Math.min(520, Math.round((editDrag.startSize * ratio) / 10) * 10));
      if ($('stkSize')) $('stkSize').value = String(st.size);
      if ($('stkSizeVal')) $('stkSizeVal').textContent = String(st.size);
      renderPreview();
    } else {
      const st = (state.pop.style[editDrag.role] || (state.pop.style[editDrag.role] = { size: 1, dx: 0, dy: 0, rot: 0 }));
      st.size = Math.max(0.6, Math.min(1.8, Math.round(editDrag.startSize * ratio * 20) / 20));
      syncRoleControls();
      renderPreview();
    }
  } else if (editDrag.type === 'rotate') {
    const ang = Math.atan2(e.clientY - editDrag.cy, e.clientX - editDrag.cx) * 180 / Math.PI;
    let r = editDrag.startRot + (ang - editDrag.a0);
    while (r > 180) r -= 360;
    while (r < -180) r += 360;
    if (Math.abs(r) <= 3) r = 0;   /* ±3° 이내는 0° 자석 스냅 */
    r = Math.round(r);
    if (editDrag.kind === 'sticker') {
      const st = popStickers().find((x) => x.iid === editDrag.iid); if (!st) return;
      st.rot = r;
      if ($('stkRot')) $('stkRot').value = String(r);
      if ($('stkRotVal')) $('stkRotVal').textContent = `${r}°`;
      renderPreview();
    } else {
      const st = (state.pop.style[editDrag.role] || (state.pop.style[editDrag.role] = { size: 1, dx: 0, dy: 0, rot: 0 }));
      st.rot = r;
      if ($('rotRange')) $('rotRange').value = String(r);
      if ($('rotVal')) $('rotVal').textContent = `${r}°`;
      renderPreview();
    }
  }
}

function onEditPointerUp(e) {
  if (!editDrag) return;
  const d = editDrag;
  editDrag = null;
  canvas.classList.remove('dragging');
  try { if (canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
  if (d.moved) {
    refreshThumbs();
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  }
  syncEditOverlay();
  if (d.moved) editDown = null;   /* 드래그 직후 click 오해 방지 */
}

function updateEditHoverCursor(e) {
  if (!canvas) return;
  const p = canvasPtAt(e.clientX, e.clientY);
  const hot = !!(hitStickerAt(p.x, p.y) || hitRoleAtPt(p.x, p.y) || hitPhotoRect(p.x, p.y));
  canvas.classList.toggle('edit-pointer', hot);
}

function bindEditHandles() {
  const startHandle = (el, type) => {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      if (!editSel || state.screen !== 'studio' || !state.pop) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      closePhotoPopover();
      const W = canvas.width || 1200, H = canvas.height || 1600;
      const cr = canvas.getBoundingClientRect();
      let cx, cy, startSize, startRot;
      if (editSel.kind === 'sticker') {
        const st = popStickers().find((x) => x.iid === editSel.iid); if (!st) return;
        if (st.locked) { toast('🔒 이동 잠금 중인 요소입니다. 잠금을 풀어야 크기·회전을 바꿀 수 있습니다.'); return; }
        const b = stickerBoxPx(st, W, H);
        cx = cr.left + (b.cx / W) * cr.width; cy = cr.top + (b.cy / H) * cr.height;
        startSize = Number(st.size) || 220; startRot = Number(st.rot) || 0;
      } else {
        const st = (state.pop.style[editSel.role] || (state.pop.style[editSel.role] = { size: 1, dx: 0, dy: 0, rot: 0 }));
        if (st.locked) { toast('🔒 이동 잠금 중인 글자입니다. 잠금을 풀어야 크기·회전을 바꿀 수 있습니다.'); return; }
        const m = popMeta(); const b = m && m.roles ? m.roles[editSel.role] : null; if (!b) return;
        cx = cr.left + (((b.l + b.r) / 2) / W) * cr.width; cy = cr.top + (((b.t + b.b) / 2) / H) * cr.height;
        startSize = Number(st.size) || 1; startRot = Number(st.rot) || 0;
      }
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const d0 = Math.max(10, Math.hypot(dx, dy));
      const a0 = Math.atan2(dy, dx) * 180 / Math.PI;
      editDrag = { type: type, kind: editSel.kind, role: editSel.kind === 'role' ? editSel.role : '', iid: editSel.kind === 'sticker' ? editSel.iid : '',
                   cx: cx, cy: cy, d0: d0, a0: a0, startSize: startSize, startRot: startRot, sx: e.clientX, sy: e.clientY, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    });
  };
  startHandle($('peRotHandle'), 'rotate');
  startHandle($('peSizeHandle'), 'size');
  /* v3.7.9 — 도형 8방향(4변+4모서리) 핸들 드래그로 크기·여백 조절 */
  document.querySelectorAll('#popSelBox [data-shape-handle]').forEach((el) => {
    el.addEventListener('pointerdown', (e) => {
      if (!editSel || editSel.kind !== 'shape' || state.screen !== 'studio' || !state.pop) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      closePhotoPopover();
      const meta = popShapesMeta()[editSel.shape]; if (!meta) return;
      const st = ensureShapeStyle(editSel.shape);
      const W = canvas.width || 1200, H = canvas.height || 1600;
      const cr = canvas.getBoundingClientRect();
      const curCx = (meta.l + meta.r) / 2, curCy = (meta.t + meta.b) / 2;
      const curW = Math.max(4, meta.r - meta.l), curH = Math.max(4, meta.b - meta.t);
      const baseW = curW / (Number(st.sx) || 1), baseH = curH / (Number(st.sy) || 1);
      const baseCx = curCx - (Number(st.dx) || 0) * W, baseCy = curCy - (Number(st.dy) || 0) * H;
      editDrag = { type: 'resize', kind: 'shape', shape: editSel.shape, handles: el.dataset.shapeHandle || 'se',
        sx: e.clientX, sy: e.clientY, w: cr.width || 1, h: cr.height || 1, W, H,
        r0: { l: meta.l, t: meta.t, r: meta.r, b: meta.b }, baseW, baseH, baseCx, baseCy, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    });
  });
  $('shapeLineW')?.addEventListener('input', (e) => {
    if (!editSel || editSel.kind !== 'shape' || !state.pop) return;
    const st = ensureShapeStyle(editSel.shape);
    st.lineW = Math.max(0.2, Math.min(4, Number(e.target.value) / 100));
    if ($('shapeLineWVal')) $('shapeLineWVal').textContent = `${Math.round(st.lineW * 100)}%`;
    renderPreview();
  });
  $('shapeRadius')?.addEventListener('input', (e) => {
    if (!editSel || editSel.kind !== 'shape' || !state.pop) return;
    const st = ensureShapeStyle(editSel.shape);
    st.radius = Math.max(-60, Math.min(120, Number(e.target.value) || 0));
    if ($('shapeRadiusVal')) $('shapeRadiusVal').textContent = `${Math.round(st.radius)}px`;
    renderPreview();
  });
  $('shapeReset')?.addEventListener('click', () => {
    if (!editSel || editSel.kind !== 'shape' || !state.pop) return;
    if (state.pop.shapes) delete state.pop.shapes[editSel.shape];
    renderPreview(); refreshThumbs();
    toast(`${SHAPE_LABEL[editSel.shape] || '요소'}를 기본 모양으로 복원했습니다.`);
    window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  });
  $('peEditBtn')?.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (editSel && editSel.kind === 'role') openInlineEditor(editSel.role);
  });
}

function onEditGlobalKeydown(e) {
  if (state.screen !== 'studio' || !state.pop) return;
  const ae = document.activeElement;
  const tag = ae ? ae.tagName : '';
  const itype = ae ? String(ae.type || '') : '';
  const typing = !!(ae && (tag === 'TEXTAREA' || tag === 'SELECT' || ae.isContentEditable || (tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'file', 'submit'].includes(itype))));
  if (typing) return;
  if (e.key === 'Escape') {
    if (editInline) { closeInlineEditor(false); return; }
    if (ppOpen) { closePhotoPopover(); return; }
    if (editSel || stkSel) { setEditSel(null); e.preventDefault(); }
    return;
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (editSel && editSel.kind === 'sticker') {
      const st = popStickers().find((x) => x.iid === editSel.iid);
      if (!st) return;
      e.preventDefault();
      const i = popStickers().indexOf(st); if (i >= 0) popStickers().splice(i, 1);
      stkSel = null; editSel = null;
      syncStickerUi(); renderPreview(); refreshThumbs();
      window.dispatchEvent(new CustomEvent('mps:pop-changed'));
      toast('스티커를 삭제했습니다.');
    }
  }
}

function onDocPointerDownOutside(e) {
  if (state.screen !== 'studio') return;
  const tgt = e.target;
  const inside = (sel) => !!(tgt && tgt.closest && tgt.closest(sel));
  if (editInline && !inside('#popInlineEditor') && !inside('#peEditBtn')) closeInlineEditor(true);
  if (ppOpen && !inside('#popPhotoPopover') && tgt !== canvas) closePhotoPopover();
  const qb = $('quickTextBar');
  if (qb && !qb.hidden && !inside('#quickTextBar') && tgt !== canvas && !inside('#popInlineEditor') && !inside('#peEditBtn')
      && !inside('#selToolBar') && !inside('#alignTool') && !inside('#stkControls') && !inside('#stkPaneCode') && !inside('#paperSettingsModal')) {
    if (editSel && editSel.kind === 'role') setEditSel(null);
  }
}

function initCanvasEdit() {
  if (!canvas) return;
  canvas.addEventListener('pointerdown', onCanvasPointerDownCapture, true);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('dblclick', onCanvasDblClick);
  window.addEventListener('pointermove', onEditPointerMove, { passive: false });
  window.addEventListener('pointerup', onEditPointerUp);
  window.addEventListener('pointercancel', onEditPointerUp);
  document.addEventListener('keydown', onEditGlobalKeydown);
  document.addEventListener('pointerdown', onDocPointerDownOutside, true);
  bindEditHandles();
  try { initTextColorTools(); } catch (e) { /* 무시 */ }
  const inp = $('popInlineInput');
  if (inp) {
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); closeInlineEditor(true); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeInlineEditor(false); }
      else if (e.key === 'Tab') { e.preventDefault(); closeInlineEditor(true); }
      e.stopPropagation();
    });
    inp.addEventListener('blur', () => { if (editInline) closeInlineEditor(true); });
  }
  $('pppClose')?.addEventListener('click', (e) => { e.preventDefault(); closePhotoPopover(); });
  $('pppAiBtn')?.addEventListener('click', () => { fetchPopCandidates(); });
  $('pppUploadBtn')?.addEventListener('click', () => { const pf = $('photoFile'); if (pf) pf.click(); });
  $('pppPasteBtn')?.addEventListener('click', () => {
    const s = $('pppStatus');
    if (s) s.textContent = '이미지를 복사한 뒤 이 화면에서 Ctrl+V(휴대폰은 길게 눌러 붙여넣기)를 누르면 바로 POP 사진이 됩니다.';
    toast('Ctrl+V 로 사진을 붙여넣으세요.');
  });
  window.addEventListener('scroll', () => { if (ppOpen) pppPosition(ppAnchor); }, { passive: true, capture: true });
  window.addEventListener('resize', () => { if (ppOpen) pppPosition(ppAnchor); syncEditOverlay(); });
}

/* ═══════════════════════════════════════════════════════════════════════
 * v3.3 · 🤖 AI 에이전트 실행기 + 🎨 무지틀 맞춤 AI 배경
 *   commercial/ai-agent.js · commercial/blank-ai.js 가 window.__mpstudio 를 통해 호출한다.
 * ═══════════════════════════════════════════════════════════════════════ */
const ORIGIN_PART_RE = /(국내산|국산|수입산|제주산?|완도|통영|여수|목포|포항|울산|부산|경북|경남|전남|전북|경기|강원|충남|충북|미국산?|호주산?|뉴질랜드산?|노르웨이산?|칠레산?|중국산?|일본산?|태국산?|베트남산?|필리핀산?|인도네시아산?|스페인산?|이탈리아산?|프랑스산?|독일산?|멕시코산?|페루산?|아르헨티나산?|브라질산?|하동|진주|사천|남해|고성|거제)/;
function specWithOrigin(spec, origin) {
  const o = String(origin || '').trim().slice(0, 20);
  if (!o) return String(spec || '').slice(0, 26);
  const parts = String(spec || '').split(/\s*[·|,/ㆍ]\s*|\s{2,}/).map((x) => x.trim()).filter(Boolean);
  const idx = parts.findIndex((x) => ORIGIN_PART_RE.test(x));
  if (idx >= 0) parts[idx] = o; else parts.unshift(o);
  return parts.join(' · ').slice(0, 26);
}

/* set_pop / update_fields — 상품명·규격·정상가·할인가·배지·문구·원산지 반영 + 캔버스 즉시 재렌더 */
async function agentPatchPop(patch) {
  if (!state.pop || !patch || typeof patch !== 'object') return false;
  ensurePopParts();
  const p = patch;
  let changed = false;
  if (p.item != null && String(p.item).trim()) {
    const nm = String(p.item).trim().slice(0, 18);
    if (nm !== state.pop.item) { state.pop.item = nm; changed = true; }
  }
  if (p.spec != null) { state.pop.spec = String(p.spec).slice(0, 26); changed = true; }
  if (p.origin) { state.pop.spec = specWithOrigin(state.pop.spec, p.origin); changed = true; }
  if (p.orig != null && isFinite(Number(p.orig))) { state.pop.orig = Math.max(0, Math.round(Number(p.orig))); changed = true; }
  if (p.sale != null && isFinite(Number(p.sale))) { state.pop.sale = Math.max(0, Math.round(Number(p.sale))); changed = true; }
  if (p.badge != null && String(p.badge).trim()) { state.pop.badge = String(p.badge).trim().slice(0, 24); changed = true; }
  if (p.note != null && String(p.note).trim()) { state.pop.note = String(p.note).trim().slice(0, 30); changed = true; }
  if (!changed) return false;
  rememberItem({ name: state.pop.item, spec: state.pop.spec, orig: state.pop.orig, sale: state.pop.sale });
  if (state.photo.kind === 'bundled' && state.photo.label !== state.pop.item) {
    try { await ensurePhoto(state.pop.item, true); } catch (e) { /* 사진 없이 진행 */ }
  }
  buildItemChips(); markActiveItem(); fillFields(); syncFontAndRoles();
  renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

/* adjust_price — percent_off(1~99) / delta(±원) → 할인율 자동 재계산 */
function agentAdjustPrice(mode, value) {
  if (!state.pop) return false;
  const v = Number(value);
  const cur = Number(state.pop.sale) || Number(state.pop.orig) || 0;
  if (!(cur > 0) || !isFinite(v)) return false;
  let next = cur;
  if (mode === 'percent_off') {
    if (!(v >= 1 && v <= 99)) return false;
    next = Math.round(cur * (1 - v / 100));
  } else if (mode === 'delta') {
    if (!v) return false;
    next = Math.round(cur + v);
  } else return false;
  next = Math.max(0, Math.min(99999999, next));
  if (!(Number(state.pop.orig) > next)) state.pop.orig = cur;   /* 할인율 자동 재계산 기준(정상가) 확보 */
  state.pop.sale = next;
  rememberItem({ name: state.pop.item, spec: state.pop.spec, orig: state.pop.orig, sale: state.pop.sale });
  fillFields(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

/* remove_sticker — 같은 id 스티커 중 마지막(맨 위) 하나 제거 */
function agentRemoveSticker(id) {
  if (!state.pop) return false;
  ensurePopParts();
  const list = popStickers();
  let idx = -1;
  for (let i = list.length - 1; i >= 0; i--) { if (list[i].id === id) { idx = i; break; } }
  if (idx < 0) return false;
  const [removed] = list.splice(idx, 1);
  if (stkSel === removed.iid) { stkSel = null; if (editSel && editSel.kind === 'sticker') editSel = null; }
  syncStickerUi(); renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

/* 대량 목록 — AI 에이전트 add_bulk_items / apply_bulk_discount */
function makeBulkRowFromAgent(it) {
  const item = String((it && (it.item || it.name)) || '').trim().slice(0, 60);
  const specRaw = String((it && it.spec) || '').trim().slice(0, 60);
  const origin = String((it && it.origin) || '').trim().slice(0, 20);
  const spec = origin ? specWithOrigin(specRaw, origin) : specRaw;
  const orig = it && it.orig != null && String(it.orig) !== '' ? bulk.parsePrice(it.orig) : null;
  const sale = it && it.sale != null && String(it.sale) !== '' ? bulk.parsePrice(it.sale) : null;
  const row = {
    rowNo: 0, item, spec, orig, sale,
    origRaw: orig == null ? '' : String(orig), saleRaw: sale == null ? '' : String(sale),
    badge: '', tpl: '', errors: [], warns: [], rate: 0, status: 'ok',
  };
  bulk.validateRow(row);
  return row;
}
async function agentAddBulkItems(items) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return 0;
  let added = 0;
  list.forEach((it) => {
    if ((state.bulk.rows || []).length >= bulk.MAX_ROWS) return;
    const row = makeBulkRowFromAgent(it);
    if (!row.item) return;
    state.bulk.rows.push(row);
    added += 1;
  });
  if (!added) return 0;
  state.bulk.rows.forEach((r, i) => { r.rowNo = i + 1; });
  if (state.bulk.baseBadge == null) state.bulk.baseBadge = (state.pop && state.pop.badge) || '';
  renderBulkTable();
  const hadPreview = (state.bulk.items || []).length > 0 || !!state.bulk.runOpts;
  const valid = bulkValidRows();
  if (valid.length && state.bulk.cursor < 0) selectBulkRow(state.bulk.rows.indexOf(valid[0]));
  updateBulkQueueUi();
  if ($('bulkNote')) $('bulkNote').textContent = `AI 에이전트가 ${added}개 상품을 목록에 추가했습니다 — 메인 작업실 미리보기에서 ◀ ▶로 넘겨 보세요. [⚡ 전체 ${valid.length}장 만들기]로 이어서 만들 수 있습니다.`;
  if (hadPreview && !state.bulk.running) { try { await bulkRun(); } catch (e) { /* 무시 */ } }
  return added;
}
async function agentApplyBulkDiscount(percent) {
  const p = Math.max(1, Math.min(99, Math.round(Number(percent) || 0)));
  if (!p) return 0;
  const rows = state.bulk.rows || [];
  let n = 0;
  rows.forEach((r) => {
    if (r.errors && r.errors.length) return;
    const cur = Number(r.sale) || Number(r.orig) || 0;
    if (!(cur > 0)) return;
    const next = Math.max(0, Math.round(cur * (1 - p / 100)));
    if (!(Number(r.orig) > next)) r.orig = cur;       /* 할인율 재계산 기준(정상가) 확보 */
    r.sale = next;
    r.origRaw = r.orig == null ? '' : String(r.orig);
    r.saleRaw = String(next);
    bulk.validateRow(r);
    n += 1;
  });
  if (!n) return 0;
  renderBulkTable();
  Object.values(state.bulk.editTimers || {}).forEach((t) => clearTimeout(t));
  state.bulk.editTimers = {};
  if (state.bulk.cursor >= 0 && state.bulk.rows[state.bulk.cursor]) selectBulkRow(state.bulk.cursor);
  updateBulkQueueUi();
  if (((state.bulk.items || []).length > 0 || !!state.bulk.runOpts) && !state.bulk.running) { try { await bulkRun(); } catch (e) { /* 무시 */ } }
  return n;
}

/* set_layout — A4 분할 수(1~48 정수 · 1/2/4/6/8/9/12/16… → 가장 균형 잡힌 격자 자동 · 시각 피커 즉시 동기화) */
function agentSetLayout(split) {
  const n = Math.round(Number(split));
  if (!isFinite(n) || n < 1 || n > 48) return false;
  const ok = setA4Split(n);
  if (ok) {
    const sp = getA4SplitSpec();
    toast(`A4 ${sp.n}분할(${sp.cols}×${sp.rows})로 바꿨습니다.`);
  }
  return ok;
}

/* trigger_export — png(현재 POP 저장) · a4(인쇄) · zip(대량 ZIP 또는 A4 ZIP) */
async function agentTriggerExport(kind) {
  if (!state.pop) return false;
  const k = String(kind || '').toLowerCase();
  if (k === 'png') { await savePop(); return true; }
  if (k === 'a4') {
    if ((state.bulk.rows || []).length) { await bulkA4(true); return true; }
    const b = $('btnA4Print');
    if (b) { showScreen('studio'); b.click(); return true; }
    return false;
  }
  if (k === 'zip') {
    if (!(state.bulk.items || []).length && (state.bulk.rows || []).length) { try { await bulkRun(); } catch (e) { /* 무시 */ } }
    if ((state.bulk.items || []).length) { await bulkZip(); return true; }
    const b = $('btnA4Save');
    if (b) { showScreen('studio'); b.click(); return true; }
    return false;
  }
  return false;
}
function agentOpenExcel() {
  openBulk();
  return !!state.pop;
}
function agentResetPop() {
  if (!state.pop) return false;
  resetPop();
  return true;
}

/* 스냅샷 · 되돌리기 — 실행 전 상태를 통째로 보관한다 */
const agentUndoStack = [];
function agentSnapshot() {
  return {
    pop: state.pop ? JSON.parse(JSON.stringify(state.pop)) : null,
    photo: { url: state.photo.url || '', label: state.photo.label || '', kind: state.photo.kind || '' },
    bulkRows: JSON.parse(JSON.stringify(state.bulk.rows || [])),
    a4Split: getA4Split(),
    screen: state.screen,
  };
}
function agentPushUndo(snap) {
  if (!snap) return;
  agentUndoStack.push(snap);
  if (agentUndoStack.length > 20) agentUndoStack.shift();
}
async function agentUndo() {
  const snap = agentUndoStack.pop();
  if (!snap) return false;
  return agentRestore(snap);
}
async function agentRestore(snap) {
  if (!snap || !snap.pop) return false;
  state.pop = JSON.parse(JSON.stringify(snap.pop));
  ensurePopParts(); stkSel = null; editSel = null; syncStickerUi();
  if (Array.isArray(snap.bulkRows)) {
    const hadItems = (state.bulk.items || []).length > 0 || !!state.bulk.runOpts;
    state.bulk.rows = JSON.parse(JSON.stringify(snap.bulkRows));
    state.bulk.rows.forEach((r, i) => { r.rowNo = i + 1; bulk.validateRow(r); });
    state.bulk.cursor = -1;
    renderBulkTable();
    const valid = bulkValidRows();
    if (valid.length) selectBulkRow(state.bulk.rows.indexOf(valid[0]));
    updateBulkQueueUi();
    if (hadItems && state.bulk.rows.length && !state.bulk.running) { try { await bulkRun(); } catch (e) { /* 무시 */ } }
  }
  if (snap.a4Split) setA4Split(snap.a4Split);
  const ph = snap.photo || {};
  if (ph.url && ph.url !== state.photo.url) {
    try { const img = await loadImage(ph.url); state.photo = { img, raw: img, url: ph.url, label: ph.label || '', kind: ph.kind || 'bundled', enhanced: false }; } catch (e) { /* 무시 */ }
  } else if (ph.kind === 'bundled' && state.photo.label !== state.pop.item) {
    try { await ensurePhoto(state.pop.item, true); } catch (e) { /* 무시 */ }
  }
  buildItemChips(); markActiveItem(); buildTemplateCards(); fillFields(); syncFontAndRoles();
  renderPreview(); refreshThumbs();
  if (snap.screen && SCREENS[snap.screen]) showScreen(snap.screen);
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}

/* 🎨 무지틀 맞춤 AI 배경 */
function setBlankBg(img, url, meta) {
  if (!img) return false;
  if (state.blankBg && state.blankBg.url && state.blankBg.url !== url) { try { URL.revokeObjectURL(state.blankBg.url); } catch (e) { /* 무시 */ } }
  const prevOpacity = state.blankBg && typeof state.blankBg.opacity === 'number' ? state.blankBg.opacity : 0.7;
  state.blankBg = { img, url: url || '', opacity: prevOpacity, prompt: (meta && meta.prompt) || '', style: (meta && meta.style) || 'photo' };
  renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}
function clearBlankBg() {
  if (state.blankBg && state.blankBg.url) { try { URL.revokeObjectURL(state.blankBg.url); } catch (e) { /* 무시 */ } }
  state.blankBg = null;
  renderPreview(); refreshThumbs();
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  return true;
}
function setBlankBgOpacity(a) {
  const v = Math.min(1, Math.max(0, Number(a)));
  if (!isFinite(v) || !state.blankBg) return false;
  state.blankBg.opacity = v;
  renderPreview(); refreshThumbs();
  return true;
}
function hasBlankBg() { return !!(state.blankBg && state.blankBg.img); }

window.__mpstudio = {
  version: '1.6.0',
  isStudio: () => state.screen === 'studio' && !!state.pop,
  mode: () => state.mode,
  enterAccount,
  enterFriend,
  /* 2027-01-01 — 로그인·간편가입 모달 비밀번호 칸의 관리자 PIN 을 서버 확인 후 관리자 패널로 연결 */
  adminPinUnlock: (pw) => (admin && typeof admin.pinUnlock === 'function') ? admin.pinUnlock(pw) : Promise.resolve(false),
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
  selectSticker: (iid) => { stkSel = iid || null; editSel = iid ? { kind: 'sticker', iid: iid } : null; syncStickerUi(); renderPreview(); return true; },
  clearStickers: () => { if (state.pop) { state.pop.stickers = []; stkSel = null; editSel = null; syncStickerUi(); renderPreview(); refreshThumbs(); } return true; },
  setTemplate: (id) => { if (!state.pop) return false; selectTemplate(id); return true; },
  setTplCat: (cat) => { setTplCat(cat); return tplCat; },
  setTplMonth: (m) => { setTplMonth(m); return tplMonth; },
  /* v3.6 — 무지·외각(사진 칸 숨김) / 손글씨 빈 용지 (검수·자동화용) */
  setPhotoOff: (v) => { if (!state.pop) return false; const t = templateById(state.pop.templateId); if (!isFrameTemplate(t)) return false; const on = !!v; if (t && t.noPhoto && !on) return false; state.pop.photoOff = on; if (!on) state.pop.handwrite = false; buildTemplateCards(); renderPreview(); refreshThumbs(); window.dispatchEvent(new CustomEvent('mps:pop-changed')); return state.pop.photoOff; },
  setHandwrite: (v) => { if (!state.pop) return false; const t = templateById(state.pop.templateId); if (!isFrameTemplate(t) || !framePlainOn(t)) return false; state.pop.handwrite = !!v; syncFramePlainUi(); renderPreview(); refreshThumbs(); window.dispatchEvent(new CustomEvent('mps:pop-changed')); return state.pop.handwrite; },
  isFrameTemplate: (id) => isFrameTemplate(id ? templateById(id) : templateById(state.pop && state.pop.templateId)),
  setBlankSwatch: (i) => { applyBlankSwatch(Number(i)); return true; },
  gate: (action) => commercialGate(action),
  /* v3.4 — 엑셀 일괄·A4 분할 검수용 읽기 전용 조회 */
  bulkInfo: () => ({
    rows: (state.bulk.rows || []).length, valid: bulkValidRows().length, cursor: state.bulk.cursor,
    items: (state.bulk.items || []).length,
    maxBytes: (state.bulk.items || []).reduce((m, it) => Math.max(m, it.bytes || 0), 0),
    runTemplate: state.bulk.runOpts ? state.bulk.runOpts.templateId : null,
    runStickers: state.bulk.runOpts && state.bulk.runOpts.stickers ? state.bulk.runOpts.stickers.length : 0,
    runShowPct: state.bulk.runOpts ? !!state.bulk.runOpts.showPct : null,
    a4Pages: (state.bulk.a4Pages || []).length,
    /* v3.8.0 — 엑셀 형식(투게더포스 특매표 자동 감지) · 기본 판매기간 */
    format: state.bulk.format || 'basic', basePeriod: state.bulk.basePeriod || '',
  }),
  /* v3.8.0 — 화이트리스트만 통과한 불러온 행(검수용 읽기 전용) */
  bulkRows: () => JSON.parse(JSON.stringify(state.bulk.rows || [])),
  a4Split: () => getA4SplitSpec(),
  /* v3.8.2 — 용지 설정 · QR·바코드 · 6방향 정렬 · 개별 이동 잠금 검수용 */
  paper: () => getPaper(),
  openPaper: () => openPaperSettings(),
  align: (which) => applyAlign(which),
  toggleLock: () => toggleSelLock(),
  lockInfo: () => {
    const t = alignTarget();
    let locked = false;
    if (t && t.kind === 'role') locked = !!(state.pop && state.pop.style && state.pop.style[t.role] && state.pop.style[t.role].locked);
    else if (t && t.kind === 'sticker') locked = !!(popStickers().find((x) => x.iid === t.iid) || {}).locked;
    return { target: t, locked, label: targetLabelOf(t) };
  },
  codeInfo: () => ({ mode: stkMode, type: codeType, items: popStickers().filter(isCodeItem).map((x) => ({ ...x, label: codeLabel(x) })) }),
  setCodeDraft: (d) => {
    if (!d) return false;
    if (d.id === 'qr') { codeTypeSelect('qr'); const q = $('qrText'); if (q) q.value = d.text || ''; }
    else { codeTypeSelect('barcode'); const f = $('bcFormat'); if (f) f.value = d.fmt || 'ean13'; const b = $('bcText'); if (b) b.value = d.text || ''; }
    updateCodePreview();
    return true;
  },
  addCode: (d) => { if (d) window.__mpstudio.setCodeDraft(d); return addCodeFromPanel(); },
  setCodeMode: (m) => stkModeSelect(m),
  startPreview,
  modeChipText,
  /* v3.3 · 🤖 AI 에이전트 실행기 — commercial/ai-agent.js 가 호출 */
  agentSnapshot,
  agentRestore,
  agentPushUndo,
  agentUndo,
  /* v3.7.5 — AI 에이전트·상품 사진 통합: 후보 사진 1클릭 적용 · URL 적용 · 현재 사진 정보 */
  applyPhotoUrl,
  applyCandidate,
  photoInfo: () => ({ url: state.photo.url || '', label: state.photo.label || '', kind: state.photo.kind || '' }),
  /* v3.7.6 — 캔버스 직접 편집 검수용 읽기 전용 조회 (v3.7.9 — 도형·개별 필체 확장) */
  editInfo: () => ({
    sel: editSel ? { kind: editSel.kind, role: editSel.role || '', iid: editSel.iid || '', shape: editSel.shape || '' } : null,
    inline: editInline ? { role: editInline.role } : null,
    popover: ppOpen,
    dragLock: !!dragLock,
    fontTarget: fontTarget,
    shapes: (state.pop && state.pop.shapes) ? JSON.parse(JSON.stringify(state.pop.shapes)) : {},
    meta: (function () { try { return JSON.parse(JSON.stringify(window.__POP_META || null)); } catch (e) { return null; } })(),
  }),
  studioTab: () => studioTab,
  setStudioTab: (t, sub) => { stabSelect(t, sub); return studioTab; },
  fonts: () => FONTS.map((f) => ({ id: f.id, name: f.name, cat: f.cat, css: f.css })),
  fontCssState: () => { const o = {}; fontCssState.forEach((v, k) => { o[k] = v; }); return o; },
  setFontTarget: (t) => { fontTarget = (t === 'all' || ROLES.some((r) => r.id === t)) ? t : 'all'; if (fontTarget !== 'all') { role = fontTarget; document.querySelectorAll('#roleChips .chip-item').forEach((x) => x.classList.toggle('on', x.dataset.role === role)); syncRoleControls(); } syncFontPickerUi(); return fontTarget; },
  applyFont: (id) => applyFontChoice(id),
  resetFont: () => resetFontChoice(),
  roleStyleOf: (r) => (state.pop && state.pop.style && state.pop.style[r]) ? JSON.parse(JSON.stringify(state.pop.style[r])) : null,
  shapeStyleOf: (id) => (state.pop && state.pop.shapes && state.pop.shapes[id]) ? JSON.parse(JSON.stringify(state.pop.shapes[id])) : null,
  setDragLock: (on) => { setDragLock(!!on); return dragLock; },
  hitAt: (x, y) => ({ role: hitRoleAtPt(x, y), shape: hitShapeAtPt(x, y), meta: popMeta() ? Object.keys(popMeta().shapes || {}) : [] }),
  isVip: () => !!state.vip,
  agent: {
    patchPop: agentPatchPop,
    adjustPrice: agentAdjustPrice,
    removeSticker: agentRemoveSticker,
    addBulkItems: agentAddBulkItems,
    applyBulkDiscount: agentApplyBulkDiscount,
    bulkCount: () => (state.bulk && state.bulk.rows ? state.bulk.rows.length : 0),
    setLayout: agentSetLayout,
    triggerExport: agentTriggerExport,
    openExcel: agentOpenExcel,
    resetPop: agentResetPop,
    undo: agentUndo,
  },
  /* v3.3 · 🎨 무지틀 맞춤 AI 배경 — commercial/blank-ai.js 가 호출 */
  setBlankBg,
  clearBlankBg,
  setBlankBgOpacity,
  hasBlankBg,
  /* v3.7.7 — 포커스 아코디언·내부 탭·스티커 분류 검수용 */
  focus: (card, sub) => (typeof fcFocusCard === 'function' ? fcFocusCard(card, sub || fcSubOf(card)) : null),
  showAllCards: () => { if (typeof fcShowAll === 'function') fcShowAll(); return true; },
  setDockTab: (t) => { if (typeof dockSelect === 'function') dockSelect(t); return dockTab; },
  setTplTab: (t) => { if (typeof tplSelect === 'function') tplSelect(t); return tplTab; },
  setEditTab: (t) => { if (typeof editSelect === 'function') editSelect(t); return editTab; },
  stickerUi: () => ({ tab: stkTab, visible: document.querySelectorAll('#stkGrid .stk-card').length, total: STICKERS.length, tabs: STICKER_TABS.map((x) => x.id) }),
  stickerTabs: () => STICKER_TABS.map((x) => ({ id: x.id, name: x.name })),
};

document.addEventListener('DOMContentLoaded', boot);
