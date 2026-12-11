/* 카톡 전단지 스튜디오 — 화면 · 상품칸 · 1클릭 공유 */
import {
  FLYER_THEMES, FLYER_LAYOUTS, FLYER_W, FLYER_H,
  drawFlyer, promoText, smsText, flyerFileName, pctOff,
  encodeFlyerData, encodeCatalogData, flyerPageUrl,
} from './flyer.js';
import { encodeUnder1MB, MAX_BYTES, kb, won } from './pop.js';
import { ITEMS } from './data.js';
import { searchWikimedia, searchOpenFoodFacts, searchByBarcode, loadRemote, googleImagesUrl } from './images.js';
import { studioEnhance, enhanceOn, setEnhanceOn } from './enhance.js';
import { makeAiPhoto, rateNotice, ImageBlocked, cooldownLeft } from './aigen.js';
import * as bulk from './bulk.js';
import { seasonBlobUrl } from './seasons.js';
import { aiCopy } from './ai.js';
import { isKakaoBlocked } from './flyer.js';

const $ = (id) => document.getElementById(id);
const MAX_CELLS = 9;
const clean = (s) => String(s || '').trim().replace(/\s+/g, ' ');
function bind(id, ev, fn) { const n = $(id); if (n) n.addEventListener(ev, fn); }

const F = {
  cells: 4,
  theme: 'red',
  showPct: true,
  enhance: enhanceOn(),
  title: '주말 특가 대잔치',
  period: '',
  contact: '',
  addr: '',
  eventNote: '',
  eventShow: true,
  kakao: '',
  bannerImg: null,
  bannerUrl: '',
  bannerItem: null,
  comp: { ad: true, biz: true, optout: true, consent: true, ai: false, tel: '', target: 'channel' },
  aiTouched: false,
  items: [],
  encoded: null,
  key: '',
  active: 0,
  link: '',
  linkKey: '',
};
let bulkRows = [];

let api = null;
let canvas = null;
let bound = false;
const imgCache = new Map();

function blankItem() { return { name: '', spec: '', orig: 0, sale: 0, img: null, raw: null, url: '', src: '', enhanced: false }; }
function ensure(n) { while (F.items.length < n) F.items.push(blankItem()); }

function loadImg(url) {
  if (imgCache.has(url)) return Promise.resolve(imgCache.get(url));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { imgCache.set(url, img); resolve(img); };
    img.onerror = () => reject(new Error('image'));
    img.src = url;
  });
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/* ── 날짜 기본값 (이번 주 토~일) ── */
const WD = ['일', '월', '화', '수', '목', '금', '토'];
function md(d) { return `${d.getMonth() + 1}.${d.getDate()}(${WD[d.getDay()]})`; }
function weekendRange() {
  const d = new Date();
  const toSat = (6 - d.getDay() + 7) % 7;
  const sat = new Date(d.getTime() + toSat * 86400000);
  const sun = new Date(sat.getTime() + 86400000);
  return `${md(sat)} ~ ${md(sun)}`;
}

/* ── 데이터 ── */
function data() {
  return {
    cells: F.cells,
    theme: F.theme,
    showPct: F.showPct,
    title: F.title,
    period: F.period,
    contact: F.contact,
    addr: F.addr,
    mart: api ? api.getMart() : '우리마트',
    trial: api ? api.getMode() === 'trial' : false,
    items: F.items,
    link: F.link,
    event: { name: F.title, when: F.period, note: F.eventNote, show: F.eventShow },
    compliance: F.comp,
    kakao: F.kakao,
    bannerImg: F.bannerImg || null,
  };
}
function key() {
  const it = F.items.map((i) => [i.name, i.spec, i.orig, i.sale, i.url]);
  return JSON.stringify([F.cells, F.theme, F.showPct, F.title, F.period, F.eventNote, F.eventShow, F.contact, F.addr, F.comp, F.kakao, F.bannerUrl, data().mart, it]);
}

/* ── 마트 카카오톡 채널 주소 (마트별 자동 저장) ── */
const KAKAO_KEY = 'mps.kakao.v1';
function kakaoBook() {
  try { return JSON.parse(localStorage.getItem(KAKAO_KEY) || '{}'); } catch (e) { return {}; }
}
function loadKakao() {
  const m = api ? api.getMart() : '우리마트';
  F.kakao = kakaoBook()[m] || '';
  const el = $('fKakao');
  if (el) el.value = F.kakao;
}
function saveKakao() {
  const m = api ? api.getMart() : '우리마트';
  const db = kakaoBook();
  if (F.kakao) db[m] = F.kakao; else delete db[m];
  try { localStorage.setItem(KAKAO_KEY, JSON.stringify(db)); } catch (e) { /* 저장 불가 */ }
}
/* ── 전송 창 3종 (소식 · 메시지 · 미니홈피/QR) ── */
let postTouched = false;

function postParts() {
  const d = data();
  const title = `${d.mart || '마트'} · ${F.title || '특가 소식'}`.slice(0, 42);
  let body = promoText({ ...d, link: F.link || '' }, { safe: true });
  if (d.kakao) body += `\n\n💬 채널 추가하고 새 소식 받기: ${d.kakao}`;
  if (body.length > 2200) body = body.slice(0, 2190) + '…';
  return { title, body };
}

function msgParts() {
  const d = data();
  const sms = (F.comp.target || 'channel') === 'sms';
  return { sms, text: sms ? smsText({ ...d, link: F.link || '' }) : promoText({ ...d, link: F.link || '' }, { safe: true }) };
}

function refreshSendText() {
  const { title, body } = postParts();
  if ($('postTitle') && !postTouched) $('postTitle').value = title;
  if ($('postBody')) $('postBody').value = body;
  if ($('postTitleLen')) $('postTitleLen').textContent = `제목 ${(($('postTitle') || {}).value || title).length}자`;
  if ($('postBodyLen')) $('postBodyLen').textContent = `본문 ${body.length} / 2,200자`;
  if ($('postLinkPill')) {
    $('postLinkPill').textContent = F.link ? '링크 1개 ✓' : '링크 없음 · QR 창에서 만들기';
    $('postLinkPill').className = 'size-pill ' + (F.link ? '' : 'warn');
  }
  const m = msgParts();
  if ($('msgPreview')) $('msgPreview').value = m.text;
  if ($('msgTargetPill')) {
    $('msgTargetPill').textContent = m.sms ? '대상: 문자·비친구 (080 필수)' : '대상: 채널 친구 (080 불필요)';
    $('msgTargetPill').className = 'size-pill ' + (m.sms && !F.comp.tel ? 'warn' : '');
  }
  if ($('msgTimePill')) {
    const t = seoulMinutes();
    const blockedNow = t >= 20 * 60 + 50 || t < 8 * 60;
    $('msgTimePill').textContent = blockedNow ? '지금은 발송 제한 (20:50~08:00)' : '발송 가능 시간 ✓ 08:00~20:50';
    $('msgTimePill').className = 'size-pill ' + (blockedNow ? 'warn' : '');
  }
}

function setMiniLink(link) {
  if ($('miniLink')) $('miniLink').value = link || '';
}

function sendTab(name) {
  document.querySelectorAll('#sendTabs .send-tab').forEach((b) => {
    const on = b.dataset.send === name;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.send-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === name));
  refreshSendText();
}

function syncTargetUI() {
  const sms = (F.comp.target || 'channel') === 'sms';
  if ($('compTelWrap')) $('compTelWrap').hidden = !sms;
  if ($('comp080Warn')) $('comp080Warn').hidden = !(sms && !F.comp.tel);
  const rc = $('compTargetChannel');
  const rs = $('compTargetSms');
  if (rc) rc.checked = !sms;
  if (rs) rs.checked = sms;
}

/* ── 기본 채우기 ── */
function seedItems() {
  ensure(MAX_CELLS);
  for (let i = 0; i < F.cells; i++) {
    const it = F.items[i];
    if (it.name || it.url) continue;
    const cat = ITEMS[i % ITEMS.length];
    F.items[i] = {
      name: cat.ko, spec: cat.spec, orig: cat.orig, sale: cat.sale,
      img: null, raw: null, url: `photos/${cat.id}.jpg`, src: 'auto', enhanced: false,
    };
  }
}

/* 화면을 열 때만 사진을 불러온다 (로그인 화면 트래픽 절약) */
let loading = false;
async function loadMissing() {
  if (loading) return;
  loading = true;
  let n = 0;
  for (let i = 0; i < F.cells; i++) {
    const it = F.items[i];
    if (!it.url || it.img) continue;
    try { it.img = await loadImg(it.url); it.raw = it.img; n++; } catch (e) { /* skip */ }
  }
  loading = false;
  if (n) { refreshAllThumbs(); render(); }
}

function refreshAllThumbs() {
  for (let i = 0; i < F.cells; i++) refreshThumb(i);
}

/* ── 렌더 ── */
let raf = 0, tmr = 0, seq = 0;
function render() {
  if (!canvas) return;
  if (F.link && F.linkKey !== key()) { F.link = ''; F.linkKey = ''; }
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    drawFlyer(canvas, data(), F.items.slice(0, F.cells).map((i) => i.img));
    scheduleSize();
    syncProductWarn();
    syncAiFlag();
    refreshSendText();
  });
}

/* 금지·주의 품목 자동 감지 */
const BANNED = [
  { re: /(담배|궐련|전자담배|아이코스|릴하이브리드|니코틴)/, label: '담배' },
  { re: /(의약품|상비약|처방약|타이레놀|감기약|진통제|소염제|안약|파스(?!타))/, label: '의약품' },
  { re: /(주류|소주|맥주|막걸리|탁주|와인|위스키|양주|사케|청주|보드카|하이볼)/, label: '주류' },
  { re: /(로또|복권)/, label: '복권' },
];
function scanProducts() {
  const names = [];
  for (let i = 0; i < F.cells; i++) if (F.items[i] && F.items[i].name) names.push(F.items[i].name);
  bulkRows.forEach((r) => { if (r && r.item) names.push(r.item); });
  const hits = { '담배': [], '의약품': [], '주류': [], '복권': [] };
  names.forEach((n) => {
    if (!isKakaoBlocked(n)) return;
    BANNED.forEach((b) => {
      if (b.re.test(n) && !hits[b.label].includes(n)) hits[b.label].push(n);
    });
  });
  return hits;
}
function syncProductWarn() {
  const el = $('itemWarn');
  if (!el) return;
  const hits = scanProducts();
  const parts = Object.entries(hits).filter(([, v]) => v.length)
    .map(([k, v]) => `<b>${k}</b> — ${v.slice(0, 3).join(', ')}${v.length > 3 ? ` 외 ${v.length - 3}` : ''}`);
  if (!parts.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<span class="grow"><b>카톡 제재 우려 품목이 있습니다.</b> ${parts.join(' · ')}<br>
    <b>차단·삭제하지 않습니다.</b> POP·전단지·미니홈피에는 그대로 들어가고, <b>카톡 전송 문구에서만 자동 제외</b>되어 “그 외 매장 내 다양한 특가 상품”으로 표시됩니다.</span>`;
}
function syncAiFlag() {
  const el = $('compAi');
  if (!el) return;
  const used = F.items.slice(0, F.cells).some((i) => i && i.src === 'ai');
  if (used && !F.aiTouched) { F.comp.ai = true; }
  if (!used && !F.aiTouched) { F.comp.ai = false; }
  el.checked = !!F.comp.ai;
}
function scheduleSize() {
  clearTimeout(tmr);
  setPill('load', '용량 계산 중…');
  tmr = setTimeout(measure, 420);
}
function setPill(kind, text) {
  const p = $('flyerSizePill');
  if (!p) return;
  p.className = 'size-pill ' + kind;
  p.textContent = text;
}
async function measure() {
  const screen = $('screenFlyer');
  if (!screen || !screen.classList.contains('on')) return null;
  const s = ++seq;
  const k = key();
  try {
    const res = await encodeUnder1MB(canvas, MAX_BYTES);
    if (s !== seq) return null;
    F.encoded = { ...res, key: k };
    const ok = res.blob && res.blob.size <= MAX_BYTES;
    setPill(ok ? '' : 'warn', `${kb(res.blob.size)} · 1MB 이하 ${ok ? '✓' : '!'} · ${res.width}×${res.height}`);
    $('flyerDimPill').textContent = `JPEG ${res.width} × ${res.height}`;
    return res;
  } catch (e) {
    setPill('warn', '용량 확인 실패');
    return null;
  }
}
async function encoded() {
  if (F.encoded && F.encoded.key === key()) return F.encoded;
  return measure();
}

/* ── 상품 줄 ── */
function buildRows() {
  const box = $('flyerRows');
  if (!box) return;
  box.innerHTML = '';
  ensure(F.cells);
  for (let i = 0; i < F.cells; i++) {
    const it = F.items[i];
    const row = el('div', 'frow');
    row.dataset.i = String(i);

    const num = el('span', 'fnum', String(i + 1));

    const thumb = el('button', 'fthumb');
    thumb.type = 'button';
    thumb.title = '사진 넣기';
    const timg = el('img');
    timg.alt = '';
    if (it.url) timg.src = it.url;
    const plus = el('span', null, '＋');
    thumb.appendChild(timg);
    thumb.appendChild(plus);
    if (!it.url) thumb.classList.add('empty');
    thumb.addEventListener('click', () => openSheet(i));

    const main = el('div', 'fmain');
    const name = el('input', 'f-name');
    name.type = 'text'; name.maxLength = 20; name.placeholder = '품목명 (예: 사과)';
    name.value = it.name || '';
    name.setAttribute('aria-label', `${i + 1}번 품목명`);
    const spec = el('input', 'f-spec');
    spec.type = 'text'; spec.maxLength = 26; spec.placeholder = '규격 (예: 국산 1.5kg)';
    spec.value = it.spec || '';
    spec.setAttribute('aria-label', `${i + 1}번 규격`);
    main.appendChild(name);
    main.appendChild(spec);

    const price = el('div', 'fprice');
    const orig = el('input', 'f-orig');
    orig.type = 'tel'; orig.inputMode = 'numeric'; orig.placeholder = '정상가';
    orig.value = it.orig ? won(it.orig) : '';
    orig.setAttribute('aria-label', `${i + 1}번 정상가`);
    const sale = el('input', 'f-sale');
    sale.type = 'tel'; sale.inputMode = 'numeric'; sale.placeholder = '할인가';
    sale.value = it.sale ? won(it.sale) : '';
    sale.setAttribute('aria-label', `${i + 1}번 할인가`);
    price.appendChild(orig);
    price.appendChild(sale);

    name.addEventListener('input', () => {
      F.items[i].name = name.value;
      autoMatch(i);
      render();
    });
    spec.addEventListener('input', () => { F.items[i].spec = spec.value; render(); });
    [['orig', orig], ['sale', sale]].forEach(([field, input]) => {
      input.addEventListener('input', () => {
        const digits = String(input.value).replace(/\D/g, '').slice(0, 8);
        F.items[i][field] = digits ? Number(digits) : 0;
        input.value = digits ? Number(digits).toLocaleString('ko-KR') : '';
        render();
      });
    });

    row.appendChild(num);
    row.appendChild(thumb);
    row.appendChild(main);
    row.appendChild(price);
    box.appendChild(row);
    refreshThumb(i);
  }
}

function refreshThumb(i) {
  const row = document.querySelector(`#flyerRows .frow[data-i="${i}"]`);
  if (!row) return;
  const thumb = row.querySelector('.fthumb');
  const img = thumb.querySelector('img');
  const it = F.items[i];
  const src = thumbSrc(it);
  if (src) {
    if (img.getAttribute('src') !== src) img.src = src;
    thumb.classList.remove('empty');
  } else {
    img.removeAttribute('src');
    thumb.classList.add('empty');
  }
}

/* 보정된 캔버스는 작은 미리보기용 data URL로 바꿔 보여준다 (원본 주소는 그대로 둔다) */
function thumbSrc(it) {
  const im = it.img;
  if (im && typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement) {
    if (!im._thumb) {
      const c = document.createElement('canvas');
      const s = Math.min(1, 96 / Math.max(im.width, im.height));
      c.width = Math.max(1, Math.round(im.width * s));
      c.height = Math.max(1, Math.round(im.height * s));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      try { im._thumb = c.toDataURL('image/jpeg', 0.75); } catch (e) { im._thumb = ''; }
    }
    if (im._thumb) return im._thumb;
  }
  return it.url || (im && im.src) || '';
}

function setPhoto(i, img, url, src, label) {
  const it = F.items[i];
  if (!it) return;
  it.img = img;
  it.raw = img;
  it.url = url;
  it.src = src || '';
  it.enhanced = false;
  if (label && !it.name) {
    it.name = label;
    const row = document.querySelector(`#flyerRows .frow[data-i="${i}"] .f-name`);
    if (row) row.value = label;
    autoMatch(i, true);
  }
  refreshThumb(i);
  render();
  if (F.enhance && img) enhanceCell(i, it, img);
}

/* 사진을 넣은 뒤 AI 스튜디오 보정을 입힌다 (원본은 유지, 실패해도 그대로 사용) */
const enhSeq = new Map();
function enhanceCell(i, it, raw) {
  const seq = (enhSeq.get(i) || 0) + 1;
  enhSeq.set(i, seq);
  studioEnhance(raw, { maxSide: 1400, targetShort: 900 }).then((out) => {
    if (!out || enhSeq.get(i) !== seq || F.items[i] !== it || it.raw !== raw) return;
    it.img = out;
    it.enhanced = true;
    refreshThumb(i);
    render();
  }).catch(() => {});
}

/* 품목명으로 내장 사진·가격 자동 채우기 */
function autoMatch(i, keepPrice) {
  const it = F.items[i];
  const cat = bulk.matchItem(it.name);
  if (!cat) return;
  if (!keepPrice) {
    if (!it.spec) { it.spec = cat.spec; const s = document.querySelector(`#flyerRows .frow[data-i="${i}"] .f-spec`); if (s) s.value = cat.spec; }
    if (!it.orig) { it.orig = cat.orig; const o = document.querySelector(`#flyerRows .frow[data-i="${i}"] .f-orig`); if (o) o.value = won(cat.orig); }
    if (!it.sale) { it.sale = cat.sale; const sa = document.querySelector(`#flyerRows .frow[data-i="${i}"] .f-sale`); if (sa) sa.value = won(cat.sale); }
  }
  const wantUrl = `photos/${cat.id}.jpg`;
  if (!it.url || (it.src === 'auto' && it.url !== wantUrl)) {
    loadImg(wantUrl).then((img) => {
      const cur = F.items[i];
      if (!cur) return;
      if (cur.url && cur.src !== 'auto') return; // 직접 고른 사진은 그대로 둔다
      cur.img = img; cur.raw = img; cur.url = wantUrl; cur.src = 'auto'; cur.enhanced = false;
      refreshThumb(i);
      render();
    }).catch(() => {});
  }
}

async function autoPhotos() {
  let n = 0;
  for (let i = 0; i < F.cells; i++) {
    const it = F.items[i];
    if (!it.name || it.url) continue;
    const cat = bulk.matchItem(it.name);
    if (!cat) continue;
    try {
      const url = `photos/${cat.id}.jpg`;
      it.img = await loadImg(url);
      it.raw = it.img;
      it.url = url;
      it.src = 'auto';
      if (!it.spec) it.spec = cat.spec;
      if (!it.orig) it.orig = cat.orig;
      if (!it.sale) it.sale = cat.sale;
      n++;
    } catch (e) { /* skip */ }
  }
  buildRows();
  render();
  api.toast(n ? `${n}칸의 사진을 자동으로 채웠습니다.` : '자동으로 채울 사진이 없습니다. 품목명을 확인해 주세요.');
}

/* ── 칸·테마 ── */
function buildCellButtons() {
  const box = $('flyerCellRow');
  if (!box) return;
  box.innerHTML = '';
  [4, 6, 9].forEach((n) => {
    const b = el('button', 'cell-pick' + (F.cells === n ? ' on' : ''));
    b.type = 'button';
    b.dataset.cells = String(n);
    b.innerHTML = `<b>${n}칸</b><i>${n === 4 ? '2×2 큼직하게' : n === 6 ? '2×3 균형' : '3×3 많이'}</i>`;
    b.addEventListener('click', () => {
      F.cells = n;
      seedItems();
      document.querySelectorAll('#flyerCellRow .cell-pick').forEach((x) => {
        x.classList.toggle('on', Number(x.dataset.cells) === n);
      });
      buildRows();
      render();
    });
    box.appendChild(b);
  });
}

function buildThemeButtons() {
  const box = $('flyerThemeRow');
  if (!box) return;
  box.innerHTML = '';
  FLYER_THEMES.forEach((t) => {
    const b = el('button', 'theme-pick' + (F.theme === t.id ? ' on' : ''));
    b.type = 'button';
    b.dataset.theme = t.id;
    b.title = t.name;
    const sw = el('span', 'sw');
    sw.style.background = `linear-gradient(135deg, ${t.head} 0 55%, ${t.price} 55% 100%)`;
    b.appendChild(sw);
    b.appendChild(el('i', null, t.name));
    b.addEventListener('click', () => {
      F.theme = t.id;
      document.querySelectorAll('#flyerThemeRow .theme-pick').forEach((x) => {
        x.classList.toggle('on', x.dataset.theme === t.id);
      });
      render();
    });
    box.appendChild(b);
  });
}

/* ── 사진 시트 ── */
function openSheet(i) {
  F.active = i;
  $('sheetTitle').textContent = `${i + 1}번 칸 · 사진 넣기`;
  $('photoSheet').classList.add('on');
  $('fq').value = F.items[i].name || '';
  $('fgrid').innerHTML = '';
  const note = $('sheetNote');
  if (note) note.textContent = '구글 창에서 이미지를 복사·저장한 뒤 여기서 붙여넣기·업로드하면 자동 스튜디오 보정이 적용됩니다.';
  buildSheetChips();
  bindSheetPaste();
}
function closeSheet() { $('photoSheet').classList.remove('on'); }

function buildSheetChips() {
  const box = $('sheetChips');
  box.innerHTML = '';
  ITEMS.forEach((cat) => {
    const b = el('button', 'sc-chip');
    b.type = 'button';
    const img = el('img');
    img.src = `photos/${cat.id}.jpg`;
    img.alt = cat.ko;
    img.loading = 'lazy';
    b.appendChild(img);
    b.appendChild(el('span', null, cat.ko));
    b.addEventListener('click', async () => {
      const url = `photos/${cat.id}.jpg`;
      try {
        const im = await loadImg(url);
        const i = F.active;
        setPhoto(i, im, url, 'bundled');
        const it = F.items[i];
        if (!it.name) {
          it.name = cat.ko;
          if (!it.spec) it.spec = cat.spec;
          if (!it.orig) it.orig = cat.orig;
          if (!it.sale) it.sale = cat.sale;
        }
        buildRows();
        closeSheet();
        api.toast(`${cat.ko} 사진을 ${i + 1}번 칸에 넣었습니다.`);
      } catch (e) { api.toast('사진을 읽지 못했습니다.'); }
    });
    box.appendChild(b);
  });
}

function sheetCard(item, label) {
  const b = el('button', 's-card');
  b.type = 'button';
  b.title = item.title || '';
  const img = el('img');
  img.src = item.thumb || item.full;
  img.alt = item.title || '상품 사진';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  const src = el('span', 'src', item.source === 'off' ? '제품DB' : item.source === 'wikimedia' ? '위키' : 'AI');
  const t = el('b', null, item.title || label || '사진');
  b.appendChild(img); b.appendChild(src); b.appendChild(t);
  b.addEventListener('click', async () => {
    try {
      const im = item.img || await loadRemote(item.full);
      const i = F.active;
      setPhoto(i, im, item.full, item.source === 'ai' ? 'ai' : 'remote');
      closeSheet();
      buildRows();
      api.toast('사진 적용 · AI 스튜디오 보정' + (F.enhance ? ' 중…' : ' 꺼짐'));
    } catch (e) {
      api.toast('이 사진은 바로 넣을 수 없습니다. 저장 후 업로드해 주세요.');
    }
  });
  return b;
}

/* AI 카드 — 45초 한도·안내 그림은 aigen이 막고, 재시도 안내만 보여준다 */
async function addAiCard(q) {
  const grid = $('fgrid');
  const aiSpin = el('div', 's-card spin', 'AI 생성 중…');
  grid.appendChild(aiSpin);
  const wait = Math.ceil(cooldownLeft() / 1000);
  if (wait > 0) {
    aiSpin.remove();
    grid.appendChild(rateNotice({
      seconds: wait, compact: true, label: 'AI 사진',
      detail: '검색 결과·내장 사진은 그대로 쓰실 수 있습니다.',
      retry: (box) => { box.remove(); addAiCard(q); },
    }));
    return;
  }
  try {
    const got = await makeAiPhoto({ item: ITEMS.find((x) => q.includes(x.ko)) || { en: q, ko: q }, custom: q });
    aiSpin.remove();
    grid.appendChild(sheetCard({ title: `AI · ${q}`, thumb: got.blobUrl, full: got.blobUrl, source: 'ai', img: got.img }, q));
  } catch (e) {
    aiSpin.remove();
    if (e instanceof ImageBlocked) {
      grid.appendChild(rateNotice({
        seconds: e.retryAfter || 0, compact: true, label: 'AI 사진',
        detail: '내장 사진·검색 결과는 그대로 쓰실 수 있습니다.',
        retry: (box) => { box.remove(); addAiCard(q); },
      }));
    } else {
      grid.appendChild(el('div', 's-card spin', 'AI 생성 실패'));
    }
  }
}

/* ✨ AI 생생 이미지로 교체 — 지금 칸(F.active)에 바로 */
async function vividPhoto(target = F.active) {
  if (blocked()) return;
  const i = Number.isFinite(target) ? target : F.active;
  const it = F.items[i];
  if (!it) return;
  const name = it.name || '상품';
  const note = $('sheetNote');
  if (note) note.textContent = `${name} · AI 생생 이미지를 만드는 중입니다… (무료 한도 45초에 1장)`;
  const btn = $('btnFlyerVividSheet');
  if (btn) btn.disabled = true;
  try {
    const cat = ITEMS.find((x) => name.includes(x.ko));
    const got = await makeAiPhoto({ item: cat || { en: name, ko: name }, vivid: true, text: cat ? cat.en : name });
    setPhoto(i, got.img, got.blobUrl, 'ai', it.name ? '' : name);
    buildRows();
    closeSheet();
    api.toast(`${i + 1}번 칸에 AI 생생 이미지를 넣었습니다.`);
    api.log?.('AI', `${data().mart} · 생생 이미지 · ${name}`);
  } catch (e) {
    const box = $('fgrid');
    if (e instanceof ImageBlocked) {
      const notice = rateNotice({
        seconds: e.retryAfter || 0, label: 'AI 생생 이미지', compact: true,
        detail: '내장 사진·검색 결과는 그대로 쓰실 수 있습니다.',
        retry: (b) => { b.remove(); vividPhoto(i); },
      });
      if (box) box.prepend(notice);
      else api.toast(`${e.retryAfter || 45}초 뒤에 다시 시도해 주세요.`);
      if (note) note.textContent = 'AI 무료 생성은 45초에 1장입니다. 조금 뒤 다시 시도해 주세요.';
    } else {
      api.toast('이미지를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function sheetSearch() {
  const q = clean($('fq').value) || F.items[F.active].name;
  if (!q) { api.toast('찾을 상품명을 적어 주세요.'); return; }
  const grid = $('fgrid');
  grid.innerHTML = '';
  const spin = el('div', 's-card spin', '검색 중…');
  grid.appendChild(spin);
  const isCode = /^\d{8,14}$/.test(q.replace(/[\s-]/g, ''));
  const tasks = [searchWikimedia(q, 8).catch(() => []), searchOpenFoodFacts(q, 6).catch(() => [])];
  if (isCode) tasks.push(searchByBarcode(q.replace(/[\s-]/g, '')).then((x) => (x ? [x] : [])).catch(() => []));
  const [wiki, off, code = []] = await Promise.all(tasks);
  spin.remove();
  [...code, ...off, ...wiki].forEach((it) => grid.appendChild(sheetCard(it, q)));
  if (!grid.children.length) grid.appendChild(el('p', 'save-note', '공개 사진 DB에 결과가 없습니다. 아래 AI 사진이나 ✨ AI 생생 이미지를 눌러 주세요.'));
  addAiCard(q);
}

function sheetUpload(file) {
  if (!file || !/^image\//.test(file.type)) { api.toast('이미지 파일이 아닙니다.'); return; }
  const url = URL.createObjectURL(file);
  loadRemote(url).then((img) => {
    setPhoto(F.active, img, url, 'upload');
    buildRows();
    closeSheet();
    api.toast('올린 사진을 넣었습니다.' + (F.enhance ? ' AI 스튜디오 보정 중…' : ''));
  }).catch(() => api.toast('이미지를 읽지 못했습니다.'));
}

/* 사진 시트에서 바로 붙여넣기 */
let sheetPasteBound = false;
function bindSheetPaste() {
  if (sheetPasteBound) return;
  sheetPasteBound = true;
  document.addEventListener('paste', (e) => {
    if (!$('photoSheet') || !$('photoSheet').classList.contains('on')) return;
    const items = [...(e.clipboardData ? e.clipboardData.items : [])];
    const im = items.find((x) => x.type && x.type.startsWith('image/'));
    if (im) { e.preventDefault(); sheetUpload(im.getAsFile()); }
  });
}

/* 캡틴 AI 연출 이미지를 지금 칸에 적용 (app.js에서 호출) */
export function applyExternalPhoto(img, url, label, opts = {}) {
  if (opts.enhanceOnly) {
    const i = F.active;
    const it = F.items[i];
    if (it && it.raw) {
      enhanceCell(i, it, it.raw);
      api.toast(`${i + 1}번 칸 사진에 스튜디오 보정을 적용했습니다.`);
    } else api.toast('보정할 사진이 없습니다.');
    return;
  }
  if (!img) return;
  const i = F.active;
  setPhoto(i, img, url, 'ai', label || '');
  buildRows();
  api.toast(`${i + 1}번 칸에 캡틴 AI 연출 이미지를 넣었습니다.`);
}

/* ── 200개 일괄 (텍스트·파일 · 페이지 나눔 · 웹 카탈로그) ── */
function pageItemsFor(page) {
  const per = F.cells;
  const slice = bulkRows.slice(page * per, page * per + per);
  const out = slice.map((r) => {
    const cat = bulk.matchItem(r.item);
    return {
      name: r.item, spec: r.spec, orig: r.orig, sale: r.sale,
      img: null, url: cat ? `photos/${cat.id}.jpg` : '', src: cat ? 'auto' : '',
    };
  });
  while (out.length < MAX_CELLS) out.push(blankItem());
  return out;
}

function showPage(page) {
  const items = pageItemsFor(page);
  for (let i = 0; i < MAX_CELLS; i++) F.items[i] = items[i];
  buildRows();
  render();
  loadMissing();
}

function applyBulkRows(rows) {
  if (!rows.length) { api.toast('인식된 줄이 없습니다. 「상품명, 정상가, 판매가」 순서를 확인해 주세요.'); return; }
  bulkRows = rows;
  showPage(0);
  const pages = Math.ceil(rows.length / F.cells);
  const prog = $('flyerBulkProg');
  if (prog) prog.textContent = `${rows.length}개 · ${pages}페이지(${F.cells}칸 기준) · 미리보기는 1페이지`;
  api.toast(`${rows.length}개 상품을 불러왔습니다. (${pages}페이지)`);
}

function readBulkText() {
  const el = $('flyerBulkText');
  return bulk.parseTextBulk(el ? el.value : '', 200);
}

async function bulkPagesZip() {
  if (!bulkRows.length) bulkRows = readBulkText();
  if (!bulkRows.length) { api.toast('먼저 200개 상품을 붙여넣고 [200개 반영]을 눌러 주세요.'); return; }
  if (blocked()) return;
  const prog = $('flyerBulkProg');
  const btn = $('btnFlyerBulkZip');
  if (btn) btn.disabled = true;
  try {
    await bulk.loadScript('jszip');
    const zip = new window.JSZip();
    const folder = zip.folder('전단지');
    const pages = Math.ceil(bulkRows.length / F.cells);
    const base = data();
    for (let p = 0; p < pages; p++) {
      const items = pageItemsFor(p);
      const imgs = [];
      for (let i = 0; i < F.cells; i++) {
        const it = items[i];
        if (!it.url) { imgs.push(null); continue; }
        try { imgs.push(await loadImg(it.url)); } catch (e) { imgs.push(null); }
      }
      const c = document.createElement('canvas');
      drawFlyer(c, { ...base, items: items.slice(0, F.cells) }, imgs);
      const enc = await encodeUnder1MB(c, MAX_BYTES);
      if (enc && enc.blob) {
        folder.file(`${String(p + 1).padStart(2, '0')}_${flyerFileName(base).replace(/\.jpg$/i, '')}.jpg`, enc.blob);
      }
      if (prog) prog.textContent = `${p + 1}/${pages}페이지 만드는 중…`;
      await new Promise((r) => setTimeout(r, 0));
    }
    if (prog) prog.textContent = 'ZIP으로 묶는 중…';
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    download(blob, `전단지_${pages}페이지_${bulkRows.length}개.zip`);
    if (prog) prog.textContent = `${pages}페이지 ZIP을 저장했습니다.`;
    api.log('FLYER', `${base.mart} · ${bulkRows.length}개 · ${pages}페이지 ZIP`);
    api.toast(`${pages}페이지 ZIP 저장 완료`);
  } catch (e) {
    api.toast('페이지 ZIP을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function bulkCatalog() {
  if (!bulkRows.length) bulkRows = readBulkText();
  if (!bulkRows.length) { api.toast('먼저 200개 상품을 붙여넣고 [200개 반영]을 눌러 주세요.'); return; }
  if (blocked()) return;
  const prog = $('flyerBulkProg');
  try {
    const list = bulkRows.map((r) => {
      const cat = bulk.matchItem(r.item);
      return { name: r.item, spec: r.spec, orig: r.orig, sale: r.sale, url: cat ? `photos/${cat.id}.jpg` : '' };
    });
    const code = await encodeCatalogData(data(), list);
    const link = flyerPageUrl(code);
    F.link = link;
    F.linkKey = key();
    $('linkInput').value = link;
    $('linkNote').innerHTML = `${list.length}개 상품 · 길이 ${link.length}자 · 서버 저장 없이 <b>0원</b>으로 열리는 모바일 카탈로그입니다.`
      + (link.length > 1200 ? ' 길어서 QR에는 담기 어렵습니다.' : '')
      + (link.length > 2000 ? ' 일부 문자·앱은 2,000자가 넘는 주소를 잘라 버립니다. <b>카톡채널 게시물</b>에 붙이거나 링크 버튼으로 열어 주세요.' : ' 카톡·채널 게시물에 붙여 주세요.');
    $('linkSheet').classList.add('on');
    $('btnQrSave').hidden = true;
    if (link.length <= 1200) {
      try {
        await loadQr();
        drawQr($('qrCanvas'), link, 236, 2);
        const big = document.createElement('canvas');
        drawQr(big, link, 760, 3);
        F.qrDataUrl = big.toDataURL('image/png');
        $('btnQrSave').hidden = false;
        $('qrBox').classList.add('has-qr');
        $('qrNote').textContent = '매장 입구·계산대에 붙일 QR입니다. 손님이 찍으면 전체 상품 카탈로그가 열립니다.';
      } catch (e) { /* QR 생략 */ }
    } else {
      $('qrNote').textContent = `${list.length}개 전부는 QR 용량을 넘어 QR을 만들지 않았습니다. 링크 복사로 보내 주세요.`;
      $('qrBox').classList.remove('has-qr');
    }
    if (prog) prog.textContent = `${list.length}개 전체 카탈로그 링크를 만들었습니다.`;
    api.log('LINK', `${data().mart} · 카탈로그 ${list.length}개 ${link.length}자`);
  } catch (e) {
    api.toast('카탈로그 링크를 만들지 못했습니다.');
  }
}

/* ── 야간(20:50~08:00) 경고 ── */
function seoulMinutes() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const h = Number((parts.find((p) => p.type === 'hour') || {}).value || 0);
    const m = Number((parts.find((p) => p.type === 'minute') || {}).value || 0);
    return h * 60 + m;
  } catch (e) {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
}
function syncNightWarn() {
  const el = $('nightWarn');
  if (!el) return;
  const t = seoulMinutes();
  // 광고성 정보 발송 가능 08:00 ~ 20:50
  el.hidden = !(t >= 20 * 60 + 50 || t < 8 * 60);
}

/* ── 시즌 타이틀 배너 ── */
export async function applySeasonBanner(item) {
  const url = await seasonBlobUrl(item, 1200, 800, { label: false });
  if (!url) throw new Error('season');
  F.bannerItem = item;
  F.bannerUrl = url;
  F.bannerImg = await loadImg(url);
  if (!F.title) {
    F.title = item.title;
    if ($('fTitle')) $('fTitle').value = item.title;
  }
  render();
}
export function clearFlyerBanner() {
  F.bannerItem = null; F.bannerUrl = ''; F.bannerImg = null;
  render();
}

/* ── 저장·공유 ── */
function smsBytes(t) {
  let n = 0;
  for (const ch of String(t)) n += /[^\x00-\x7F]/.test(ch) ? 2 : 1;
  return n;
}

function blocked() {
  if (api.canUse()) return false;
  api.onBlocked();
  return true;
}

function download(blob, name) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

async function save() {
  if (blocked()) return;
  const enc = await encoded();
  if (!enc || !enc.blob) { api.toast('전단지를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.'); return; }
  if (enc.blob.size > MAX_BYTES) { api.toast('1MB를 넘어 저장을 멈췄습니다.'); return; }
  download(enc.blob, flyerFileName(data()));
  api.log('FLYER', `${data().mart} · ${F.cells}칸 · ${F.title} · ${kb(enc.blob.size)} · ${api.getMode()}`);
  api.bumpWorks?.('flyer');
  api.toast(`전단지 저장 완료 · ${kb(enc.blob.size)}`);
  api.consumeTrial?.();
}

async function share() {
  if (blocked()) return;
  const enc = await encoded();
  if (!enc || !enc.blob) { api.toast('전단지를 만들지 못했습니다.'); return; }
  const name = flyerFileName(data());
  const text = promoText(data());
  let file = null;
  try { file = new File([enc.blob], name, { type: 'image/jpeg' }); } catch (e) { file = null; }
  const files = file ? [file] : null;

  if (files && navigator.canShare && navigator.canShare({ files })) {
    try {
      await navigator.share({ files, text });
      api.log('SHARE', `${data().mart} · 카톡 전단 공유(사진+문구)`);
      api.toast('공유 창을 열었습니다. 카카오톡을 고르세요.');
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  if (navigator.share) {
    try {
      await navigator.share({ title: `${data().mart} ${F.title}`, text });
      api.toast('공유 창을 열었습니다. 사진은 저장 후 함께 보내 주세요.');
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  download(enc.blob, name);
  api.toast('이 브라우저는 바로 공유가 안 됩니다. 전단지를 저장했으니 카톡에 붙여넣어 주세요.');
  api.log('SHARE', `${data().mart} · 공유 미지원 → 저장 대체`);
}

async function copyText(text, label) {
  if (blocked()) return;
  try {
    await navigator.clipboard.writeText(text);
    api.toast(`${label}을 복사했습니다. 카톡에 붙여넣으세요.`);
    api.log('COPY', `${data().mart} · ${label}`);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); api.toast(`${label}을 복사했습니다.`); }
    catch (err) { api.toast('복사가 막혔습니다. 내용을 직접 선택해 주세요.'); }
    ta.remove();
  }
}


/* ── 0원 웹 전단 링크 + QR ── */
const QR_SRC = 'vendor/qrcode.js';
let qrLoad = null;
function loadQr() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  if (qrLoad) return qrLoad;
  qrLoad = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = QR_SRC;
    sc.async = true;
    sc.onload = () => (window.qrcode ? resolve(window.qrcode) : reject(new Error('QR 없음')));
    sc.onerror = () => { qrLoad = null; reject(new Error('QR 불러오기 실패')); };
    document.head.appendChild(sc);
  });
  return qrLoad;
}

/* QR을 직접 그린다 (외부 CDN 없이 동작) */
function drawQr(canvas, text, boxPx = 236, quiet = 2) {
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const total = n + quiet * 2;
  const scale = Math.max(2, Math.floor(boxPx / total));
  const px = total * scale;
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, px, px);
  ctx.fillStyle = '#14161C';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
    }
  }
  return { modules: n, px };
}

async function makeLink(opts = {}) {
  if (blocked()) return;
  const openSheet = opts.sheet !== false;
  const btn = $('btnFlyerLink');
  btn.disabled = true;
  try {
    const code = await encodeFlyerData(data());
    const link = flyerPageUrl(code);
    F.link = link;
    F.linkKey = key();
    const box = $('linkSheet');
    $('linkInput').value = link;
    $('linkNote').innerHTML = `길이 ${link.length}자 · 내 전단지가 주소에 그대로 담겨 있어 <b>서버 저장·비용이 0원</b>입니다. `
      + (link.length > 900 ? '길어서 문자(SMS 90바이트)에는 넣을 수 없습니다. 카카오 텍스트·채널 게시물에 붙여넣으세요.' : '카카오 텍스트 본문에 붙여넣어도 됩니다.');
    if (openSheet) box.classList.add('on');
    const cv = $('qrCanvas');
    try {
      await loadQr();
      drawQr(cv, link, 236, 2);
      if ($('miniQrCanvas')) drawQr($('miniQrCanvas'), link, 236, 2);
      $('qrNote').textContent = '매장 계산대·입구에 붙여 둘 QR입니다. 손님이 찍으면 이 전단지가 바로 열립니다.';
      if ($('miniQrNote')) $('miniQrNote').textContent = `매장 계산대·입구에 붙일 QR입니다 · 링크 ${link.length}자 · 손님이 찍으면 미니홈피가 열립니다.`;
      const big = document.createElement('canvas');
      drawQr(big, link, 760, 3);
      F.qrDataUrl = big.toDataURL('image/png');
      $('btnQrSave').hidden = false;
      if ($('btnMiniQrSave')) $('btnMiniQrSave').hidden = false;
      $('qrBox').classList.add('has-qr');
      $('miniQrBox')?.classList.add('has-qr');
    } catch (e) {
      $('qrNote').textContent = 'QR을 그리지 못했습니다. 링크 복사는 그대로 쓸 수 있습니다.';
      $('btnQrSave').hidden = true;
    }
    setMiniLink(link);
    api.log('LINK', `${data().mart} · 웹 전단 링크 ${link.length}자`);
  } catch (e) {
    api.toast('링크를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    btn.disabled = false;
  }
}

function copyLink() {
  const v = $('linkInput').value;
  if (!v) return;
  copyText(v, '웹 전단 링크');
}

function closeLink() { $('linkSheet').classList.remove('on'); }

/* ── CSV ── */
async function importFile(file) {
  if (!file) return;
  try {
    const rows = await bulk.parseFile(file);
    if (!rows.length) { api.toast('읽을 행이 없습니다. 첫 줄 제목을 확인해 주세요.'); return; }
    ensure(MAX_CELLS);
    const n = Math.min(F.cells, rows.length);
    for (let i = 0; i < MAX_CELLS; i++) {
      F.items[i] = i < n
        ? { name: rows[i].item, spec: rows[i].spec, orig: rows[i].orig, sale: rows[i].sale, img: null, url: '', src: '' }
        : blankItem();
    }
    await autoPhotos();
    api.toast(`${n}개 상품을 넣었습니다.${rows.length > n ? ` (${F.cells}칸까지만 반영)` : ''}`);
  } catch (e) {
    api.toast((e && e.message) || '파일을 읽지 못했습니다.');
  }
}

/* ── 초기화 ── */
export function initFlyer(apiRef) {
  api = apiRef;
  canvas = $('flyerCanvas');
  if (!canvas || bound) return;
  bound = true;

  ensure(MAX_CELLS);
  const en = $('btnFlyerEnhance');
  if (en) {
    en.classList.toggle('on', F.enhance);
    en.setAttribute('aria-checked', String(F.enhance));
    const em = en.querySelector('em');
    if (em) em.textContent = F.enhance ? 'ON' : 'OFF';
  }
  F.period = weekendRange();
  seedItems();
  buildCellButtons();
  buildThemeButtons();
  buildRows();
  if ($('fTitle')) {
    $('fTitle').value = F.title;
    $('fPeriod').value = F.period;
    $('fContact').value = F.contact;
    $('fAddr').value = F.addr;
  }
  render();

  bind('fTitle', 'input', (e) => { F.title = e.target.value; render(); });
  bind('fPeriod', 'input', (e) => { F.period = e.target.value; render(); });
  bind('fContact', 'input', (e) => { F.contact = e.target.value; render(); });
  bind('fAddr', 'input', (e) => { F.addr = e.target.value; render(); });
  if ($('fEventNote')) $('fEventNote').value = F.eventNote;
  bind('fEventNote', 'input', (e) => { F.eventNote = e.target.value; render(); });
  loadKakao();
  bind('fKakao', 'input', (e) => { F.kakao = e.target.value.trim(); saveKakao(); });
  bind('btnFlyerEvShow', 'click', () => {
    F.eventShow = !F.eventShow;
    const b = $('btnFlyerEvShow');
    b.classList.toggle('on', F.eventShow);
    b.setAttribute('aria-checked', String(F.eventShow));
    const em = b.querySelector('em');
    if (em) em.textContent = F.eventShow ? 'ON' : 'OFF';
    render();
  });

  /* 200개 일괄 */
  bind('btnFlyerBannerClear', 'click', () => { clearFlyerBanner(); api.toast('타이틀 배너를 없앴습니다.'); });
  bind('btnFlyerBulkAi', 'click', async () => {
    if (!bulkRows.length) bulkRows = readBulkText();
    const btn = $('btnFlyerBulkAi');
    if (btn) btn.disabled = true;
    try {
      const head = bulkRows.slice(0, 3).map((r) => r.item).join(', ') || '오늘의 특가 상품';
      const res = await aiCopy({ mart: api.getMart(), item: `${bulkRows.length || '여러'}개 특가 (${head})`, sale: 0, orig: 0 });
      F.eventNote = res.note;
      if ($('fEventNote')) $('fEventNote').value = res.note;
      render();
      api.toast(`캡틴 AI 문구를 넣었습니다 · ${res.note}`);
    } catch (e) {
      api.toast('문구를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
    } finally {
      if (btn) btn.disabled = false;
    }
  });
  bind('btnFlyerBulkApply', 'click', () => applyBulkRows(readBulkText()));
  bind('btnFlyerBulkZip', 'click', bulkPagesZip);
  bind('btnFlyerBulkCat', 'click', bulkCatalog);
  bind('btnFlyerBulkFile', 'click', () => $('flyerBulkFile').click());
  bind('flyerBulkFile', 'change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const rows = await bulk.parseFile(f);
      applyBulkRows(rows);
    } catch (err) {
      api.toast('파일을 읽지 못했습니다. CSV로 다시 시도해 주세요.');
    }
  });

  /* 0원 합법 전송 · 컴플라이언스 */
  [['compAd', 'ad'], ['compBiz', 'biz'], ['compOptout', 'optout'], ['compConsent', 'consent']].forEach(([id, key]) => {
    const el = $(id);
    if (!el) return;
    el.checked = F.comp[key] !== false;
    el.addEventListener('change', () => { F.comp[key] = el.checked; render(); });
  });
  if ($('compAi')) {
    $('compAi').checked = !!F.comp.ai;
    $('compAi').addEventListener('change', () => { F.comp.ai = $('compAi').checked; F.aiTouched = true; render(); });
  }
  if ($('compTel')) {
    $('compTel').value = F.comp.tel || '';
    $('compTel').addEventListener('input', () => { F.comp.tel = $('compTel').value.trim(); syncTargetUI(); });
  }
  document.querySelectorAll('input[name="compTarget"]').forEach((el) => {
    el.addEventListener('change', () => {
      F.comp.target = el.value;
      syncTargetUI();
      render();
    });
  });
  syncTargetUI();
  bind('btnSafeCopy', 'click', () => {
    copyText(promoText({ ...data(), link: F.link || '' }, { safe: true }), '안전 우회 문구');
  });
  bind('compSafeCopy', 'click', () => {
    copyText(promoText({ ...data(), link: F.link || '' }, { safe: true }), '안전 우회 문구');
  });
  bind('btnKakaoPost', 'click', () => {
    const { title, body } = postParts();
    if (!F.link) api.toast('링크가 없습니다. [🔗 미니홈피·QR] 창에서 링크를 먼저 만들어 주세요.');
    copyText(`[${title}]\n\n${body}`, '채널 소식 원고');
  });
  bind('postTitle', 'input', () => {
    postTouched = true;
    if ($('postTitleLen')) $('postTitleLen').textContent = `제목 ${$('postTitle').value.length}자`;
  });
  bind('btnPostAi', 'click', async () => {
    const btn = $('btnPostAi');
    if (btn) btn.disabled = true;
    try {
      const d = data();
      const res = await aiCopy({ mart: d.mart, item: F.title || '주말 특가', sale: 0, orig: 0 });
      const t = `${d.mart || '마트'} · ${res.badge || res.note || F.title}`.slice(0, 42);
      postTouched = true;
      if ($('postTitle')) $('postTitle').value = t;
      if ($('postTitleLen')) $('postTitleLen').textContent = `제목 ${t.length}자`;
      api.toast(`소식 제목을 만들었습니다 · ${t}`);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
  document.querySelectorAll('#sendTabs .send-tab').forEach((b) => {
    b.addEventListener('click', () => sendTab(b.dataset.send));
  });
  bind('btnMiniCopy', 'click', () => {
    const v = $('miniLink') ? $('miniLink').value : '';
    if (!v) { api.toast('먼저 미니홈피 링크를 만들어 주세요.'); return; }
    copyText(v, '미니홈피 링크');
  });
  bind('btnMiniOpen', 'click', () => {
    const v = $('miniLink') ? $('miniLink').value : '';
    if (v) window.open(v, '_blank', 'noopener');
    else api.toast('먼저 미니홈피 링크를 만들어 주세요.');
  });
  bind('btnMiniQrSave', 'click', () => {
    if (!F.qrDataUrl) { api.toast('먼저 링크를 만들어 QR을 생성해 주세요.'); return; }
    const a = document.createElement('a');
    a.href = F.qrDataUrl;
    a.download = `미니홈피QR_${(api.getMart() || '마트').replace(/\s+/g, '')}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    api.toast('QR PNG를 저장했습니다.');
  });
  bind('compShare', 'click', share);
  bind('compQr', 'click', makeLink);
  bind('compSmsCopy', 'click', () => {
    const t = smsText({ ...data(), link: F.link || '' });
    copyText(t, `문자용 문구(${smsBytes(t)}바이트)`);
    const note = $('compByteNote');
    if (note) note.textContent = `${smsBytes(t)}바이트 — 단문(90바이트) 기준입니다. 넘으면 장문(LMS)으로 보내세요.`;
  });
  bind('compLinkText', 'click', () => {
    if (!F.link) {
      api.toast('먼저 [🔗 웹 전단 링크·QR]을 눌러 링크를 만들어 주세요. 링크 없이도 문구는 복사됩니다.');
    }
    const t = smsText({ ...data(), link: F.link || '' });
    copyText(t, `링크 포함 단문(${smsBytes(t)}바이트)`);
    const note = $('compByteNote');
    if (note) note.textContent = `${smsBytes(t)}바이트 · 링크 ${F.link ? '포함' : '미포함'} — 이미지 발송비 0원으로 같은 전단지를 보냅니다.`;
  });
  bind('compContacts', 'click', () => { api.openContacts?.(); });
  syncNightWarn();

  bind('btnFlyerPct', 'click', () => {
    F.showPct = !F.showPct;
    const b = $('btnFlyerPct');
    b.classList.toggle('on', F.showPct);
    b.setAttribute('aria-checked', String(F.showPct));
    const em = b.querySelector('em');
    if (em) em.textContent = F.showPct ? 'ON' : 'OFF';
    render();
  });

  bind('btnFlyerSave', 'click', save);
  bind('btnFlyerShare', 'click', share);
  bind('btnFlyerVivid', 'click', () => vividPhoto(F.active));
  bind('btnFlyerVividSheet', 'click', () => vividPhoto(F.active));
  bind('btnFlyerEnhance', 'click', () => {
    F.enhance = !F.enhance;
    setEnhanceOn(F.enhance);
    const b = $('btnFlyerEnhance');
    if (b) {
      b.classList.toggle('on', F.enhance);
      b.setAttribute('aria-checked', String(F.enhance));
      const em = b.querySelector('em');
      if (em) em.textContent = F.enhance ? 'ON' : 'OFF';
    }
    // 지금 칸 사진에 바로 반영
    for (let i = 0; i < F.cells; i++) {
      const it = F.items[i];
      if (!it || !it.raw) continue;
      if (!F.enhance) { it.img = it.raw; it.enhanced = false; refreshThumb(i); render(); }
      else enhanceCell(i, it, it.raw);
    }
    api.toast(F.enhance ? 'AI 스튜디오 보정 ON' : 'AI 스튜디오 보정 OFF');
  });
  bind('btnFlyerCopy', 'click', () => {
    const d = data();
    const risky = (d.items || []).slice(0, F.cells).some((i) => i && isKakaoBlocked(i.name));
    if (risky) {
      copyText(promoText(d, { safe: true }), '안전 우회 문구(품목명 제외)');
      api.toast('주류·담배 등 제재 품목이 있어 품목명을 뺀 문구로 복사했습니다.');
    } else {
      copyText(promoText(d), '카톡 홍보 문구');
    }
  });
  bind('btnFlyerSms', 'click', () => {
    const t = smsText(data());
    const bytes = smsBytes(t);
    copyText(t, `문자용 문구(${bytes}바이트)`);
    if (bytes > 90) api.toast(`단문(90바이트)보다 ${bytes - 90}바이트 깁니다. 짧은 링크를 넣거나 장문(LMS)으로 보내세요.`);
  });
  bind('btnFlyerAuto', 'click', autoPhotos);
  bind('btnFlyerLink', 'click', () => makeLink({ sheet: false }));
  bind('btnFlyerLink2', 'click', makeLink);
  bind('linkCopy', 'click', copyLink);
  bind('linkClose', 'click', closeLink);
  bind('linkSheet', 'click', (e) => { if (e.target === $('linkSheet')) closeLink(); });
  bind('linkOpen', 'click', () => {
    const v = $('linkInput').value;
    if (v) window.open(v, '_blank', 'noopener');
  });
  bind('btnQrSave', 'click', () => {
    if (F.qrDataUrl) {
      const a = document.createElement('a');
      a.href = F.qrDataUrl;
      a.download = `QR_${(api.getMart() || '마트').replace(/\s+/g, '')}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      api.toast('QR 이미지를 저장했습니다.');
    }
  });

  bind('btnFlyerCsv', 'click', () => $('flyerFile').click());
  bind('flyerFile', 'change', (e) => { importFile(e.target.files && e.target.files[0]); e.target.value = ''; });
  bind('btnFlyerSample', 'click', () => bulk.downloadSampleCSV());

  bind('sheetClose', 'click', closeSheet);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('photoSheet').classList.contains('on')) closeSheet();
    if ($('linkSheet').classList.contains('on')) closeLink();
  });
  bind('photoSheet', 'click', (e) => { if (e.target === $('photoSheet')) closeSheet(); });
  bind('btnFq', 'click', sheetSearch);
  bind('fq', 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sheetSearch(); } });
  bind('btnFg', 'click', () => {
    const q = clean($('fq').value) || F.items[F.active].name;
    if (q) window.open(googleImagesUrl(q), '_blank', 'noopener');
  });
  bind('ffile', 'change', (e) => { sheetUpload(e.target.files && e.target.files[0]); e.target.value = ''; });
}

export function openFlyer() {
  if (!canvas) { canvas = $('flyerCanvas'); initFlyer(api); }
  loadKakao();
  if (!F.items[F.cells - 1] || !F.items[F.cells - 1].name) seedItems();
  render();
  loadMissing();
}

export function flyerState() { return F; }
