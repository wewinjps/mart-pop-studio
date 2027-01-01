/* ============================================================
 * 마트팝 프로 — 💬 카톡 제작소 (관리자 전용)
 *   ① 🛒 공동구매(공구)   ② 📰 자체 전단지   ③ 🏷 카톡 행사품목
 * 2026-12-17 · #46509 / #46529
 *
 * 이 파일이 하는 일
 *   · 마트가 카톡에 올릴 [품목 목록 + 문구 + 전단 이미지]를 한 화면에서 만든다.
 *   · 만들어 주기만 한다. 보내는 것은 사장 본인이다(자동 발송 0건).
 *   · 광고성 문구에는 (광고)·전송자 명칭/연락처·수신거부 안내를 자동으로 붙인다.
 *   · 밤 9시~아침 8시에는 광고성 문구를 경고하고 '정보성 전환'을 제안한다.
 *   · 주류·담배·의약품·복권 품목은 카톡 문구에서 자동으로 뺀다(전단 이미지에는 표시 가능).
 *
 * 절대 하지 않는 일
 *   · 카카오톡 자동 발송·스크래핑·매크로·비공식 봇 (0건)
 *   · 결제·청구 (0건)
 *   · 실제 매장·개인정보 수집 (예시는 모두 '행복마트' 가상 이름)
 * ============================================================ */
import { drawFlyer, FLYER_THEMES, isKakaoBlocked } from '../flyer.js';
import { ITEMS } from '../data.js';
import { encodeUnder1MB } from '../pop.js';
import { openPosImport, openMemberExport, loadPosProducts, maskPhone } from './poslink.js';
import { getAdminTrust } from '../store.js';

const $ = (id) => document.getElementById(id);
const clean = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const STORE = 'mps.kakao.v1';
const IDLE_MS = 15 * 60 * 1000;

/* ── 유형 정의 ───────────────────────────────────────────── */
const TYPES = {
  gonggu: {
    label: '🛒 공동구매(공구)',
    hint: '신청을 받아 정해진 날 픽업하는 공구입니다. 마감·정원·픽업 안내가 들어갑니다.',
    headline: (S) => `🛒 ${S.title || '이번 주 공동구매'}`,
    titlePlaceholder: '예: 제주 감귤 3kg 공동구매',
    showApplicants: true,
  },
  flyer: {
    label: '📰 자체 전단지',
    hint: '오늘의 전단·주말 대축제를 세로 카드(1080×1500)로 만들고 요약 문구를 함께 뽑습니다.',
    headline: (S) => `📰 ${S.title || '오늘의 전단'}`,
    titlePlaceholder: '예: 12월 셋째 주 특가 전단',
    showApplicants: false,
  },
  event: {
    label: '🏷 카톡 행사품목',
    hint: '오늘의 특가·타임세일·1+1/N+1·코너별 특가를 배지와 함께 올립니다.',
    headline: (S) => `${S.kindEmoji || '🏷'} ${S.title || '오늘의 특가'}`,
    titlePlaceholder: '예: 오늘만 이가격',
    showApplicants: false,
  },
};

const PRESETS = {
  gonggu: [
    { id: 'g1', label: '공구 1개(큰 사진)', title: '', cells: 1, theme: 'red', eventLabel: '공동구매', badge: '' },
    { id: 'g2', label: '공구 2개', title: '', cells: 2, theme: 'green', eventLabel: '공동구매', badge: '' },
    { id: 'g4', label: '공구 4칸', title: '', cells: 4, theme: 'red', eventLabel: '공동구매', badge: '' },
    { id: 'g6', label: '공구 6칸', title: '', cells: 6, theme: 'green', eventLabel: '공동구매', badge: '' },
  ],
  flyer: [
    { id: 'f_today', label: '오늘의 전단(4칸)', title: '오늘의 전단', cells: 4, theme: 'red', eventLabel: '오늘의 전단', badge: '오늘' },
    { id: 'f_week', label: '주말 대축제(6칸)', title: '주말 대축제', cells: 6, theme: 'yellow', eventLabel: '주말 대축제', badge: '주말' },
    { id: 'f_corner', label: '코너 모음(9칸)', title: '코너별 특가', cells: 9, theme: 'blue', eventLabel: '코너별 특가', badge: '' },
    { id: 'f_premium', label: '프리미엄(4칸)', title: '이번 주 특가', cells: 4, theme: 'dark', eventLabel: '특가', badge: '특가' },
  ],
  event: [
    { id: 'e_today', label: '오늘의 특가', title: '오늘만 이가격', cells: 4, theme: 'red', eventLabel: '오늘의 특가', badge: '오늘만', emoji: '🔥' },
    { id: 'e_time', label: '타임세일', title: '타임세일', cells: 4, theme: 'yellow', eventLabel: '타임세일', badge: '타임', emoji: '⏰' },
    { id: 'e_bogo', label: '1+1 / N+1', title: '1+1 행사', cells: 6, theme: 'green', eventLabel: '1+1 · N+1', badge: '1+1', emoji: '🎁' },
    { id: 'e_corner', label: '코너별 특가', title: '코너별 특가', cells: 9, theme: 'blue', eventLabel: '코너별 특가', badge: '', emoji: '🧺' },
  ],
};

/* ── 기본 상태 ───────────────────────────────────────────── */
function blankItem() {
  return { name: '', spec: '', orig: '', sale: '', badge: '', qty: '' };
}

function defaultState() {
  return {
    type: 'gonggu',
    // 매장
    mart: '',
    tel: '',
    optout: '',
    addr: '',
    link: '',
    // 내용
    title: '',
    period: '',
    note: '',
    eventWhen: '',
    eventNote: '',
    eventLabel: '공동구매',
    kindEmoji: '🛒',
    // 전단
    theme: 'red',
    cells: 4,
    autoFit: true,
    showPct: true,
    // 문구
    mode: 'ad',           // ad | info
    // 품목
    items: [blankItem(), blankItem(), blankItem(), blankItem()],
    // 공구
    closeAt: '',
    pickup: '',
    limit: '',
    applicants: [],
    // 발송 기록(규정: 같은 문구 주 2회 권장)
    sent: [],
  };
}

function loadState() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!d || typeof d !== 'object') return defaultState();
    const base = defaultState();
    const s = { ...base, ...d };
    s.items = Array.isArray(d.items) && d.items.length ? d.items.map((x) => ({ ...blankItem(), ...x })) : base.items;
    s.applicants = Array.isArray(d.applicants) ? d.applicants : [];
    s.sent = Array.isArray(d.sent) ? d.sent : [];
    return s;
  } catch (e) { return defaultState(); }
}
function saveState(S) {
  try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* 용량 초과 */ }
}

/* ── 사진 ────────────────────────────────────────────────── */
const photoCache = new Map();
const customPhotos = new Map();   // 품목 index → Image (이번 화면에서만)

function bundledUrl(name) {
  const n = clean(name);
  if (!n) return '';
  const hit = ITEMS.find((it) => it.ko && (n.includes(it.ko) || it.ko.includes(n)));
  return hit ? `photos/${hit.id}.jpg` : '';
}
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}
async function photoFor(S, i) {
  if (customPhotos.has(i)) return customPhotos.get(i);
  const url = bundledUrl(S.items[i] && S.items[i].name);
  if (!url) return null;
  if (photoCache.has(url)) return photoCache.get(url);
  try {
    const img = await loadImage(url);
    photoCache.set(url, img);
    return img;
  } catch (e) { return null; }
}

/* ── 카톡 규격·시간 ──────────────────────────────────────── */
const LIMITS = [
  { name: '텍스트형', chars: 1000, img: '' },
  { name: '이미지형', chars: 400, img: '이미지 1장 500KB 이하' },
  { name: '와이드 이미지형', chars: 76, img: '이미지 2MB 이하' },
];

function nowHHMM() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
/* 광고성 발송 제한: 법정 21:00~08:00 / 카카오 광고 정책 20:50 마감 */
function adWindow() {
  const m = nowHHMM();
  return { open: m >= 8 * 60 && m < 20 * 60 + 50, night: m >= 21 * 60 || m < 8 * 60 };
}

function won(n) {
  const v = Number(n) || 0;
  return v ? v.toLocaleString('ko-KR') : '';
}

/* ── 문구 만들기 ─────────────────────────────────────────── */
function buildText(S) {
  const t = TYPES[S.type] || TYPES.gonggu;
  const mart = clean(S.mart) || '우리마트';
  const ad = S.mode === 'ad';
  const out = [];

  out.push(`${ad ? '(광고) ' : ''}${mart}${clean(S.tel) ? ' ' + clean(S.tel) : ''}`);
  out.push(t.headline(S));
  if (clean(S.period)) out.push(`🗓 ${clean(S.period)}`);
  if (S.type === 'gonggu' && clean(S.pickup)) out.push(`📦 픽업 ${clean(S.pickup)}`);
  out.push('');

  const named = S.items.filter((it) => clean(it.name));
  const allowed = named.filter((it) => !isKakaoBlocked(it.name));
  const blocked = named.length - allowed.length;
  const shown = allowed.slice(0, 10);
  shown.forEach((it) => {
    const spec = clean(it.spec) ? ` (${clean(it.spec)})` : '';
    const badge = clean(it.badge) ? ` [${clean(it.badge)}]` : '';
    const price = won(it.sale) || won(it.orig);
    out.push(`▪ ${clean(it.name)}${spec}${badge}${price ? `  ${price}원` : ''}`);
  });
  if (shown.length < allowed.length) out.push(`▪ 그 외 ${allowed.length - shown.length}개 품목`);
  if (!named.length) out.push('▪ 오늘의 특가를 준비했습니다.');
  if (blocked) out.push(`▪ 그 외 매장 내 다양한 특가 상품`);
  out.push('');

  const note = clean(S.note) || (S.type === 'gonggu' ? clean(S.eventNote) : '');
  if (note) out.push(`📌 ${note}`);
  if (S.type === 'gonggu' && clean(S.limit)) out.push(`👥 한정 ${clean(S.limit)} · 선착순 마감`);
  if (clean(S.addr)) out.push(`📍 ${clean(S.addr)}`);
  if (clean(S.tel)) out.push(`☎ ${clean(S.tel)}`);
  out.push(`· 보낸곳: ${mart}${clean(S.tel) ? ' / ' + clean(S.tel) : ''}`);

  if (ad) {
    if (clean(S.optout)) out.push(`· 무료수신거부: ${clean(S.optout)} (문자 또는 전화, 로그인 불필요)`);
    else out.push('· 수신거부: 카톡채널 홈에서 [채널 차단]을 눌러 주세요');
  } else {
    out.push('· 이 안내는 신청·수령에 관한 안내입니다(광고 아님).');
  }
  return out.join('\n');
}

/* ── 전단 그리기 ─────────────────────────────────────────── */
/* 품목 수에 맞춰 칸 수를 고른다 (빈 '상품명' 칸이 남지 않게) */
export function fitCells(n) {
  const c = Number(n) || 0;
  if (c <= 1) return 1;
  if (c === 2) return 2;
  if (c <= 4) return 4;
  if (c <= 6) return 6;
  return 9;
}
function filledCount(S) {
  return S.items.filter((it) => clean(it.name)).length;
}

function flyerState(S) {
  const items = S.items.map((it) => ({
    name: clean(it.name),
    spec: clean(it.spec),
    orig: Number(String(it.orig).replace(/[^\d]/g, '')) || 0,
    sale: Number(String(it.sale).replace(/[^\d]/g, '')) || 0,
    badge: clean(it.badge),
  }));
  return {
    mart: clean(S.mart) || '우리마트',
    title: clean(S.title) || (S.type === 'gonggu' ? '공동구매' : '오늘의 특가'),
    period: clean(S.period) || (S.type === 'gonggu' && clean(S.closeAt) ? `신청 마감 ${S.closeAt.replace('T', ' ')}` : (S.type === 'gonggu' ? '선착순 마감' : '이번 주')),
    theme: S.theme,
    cells: S.autoFit === false ? (Number(S.cells) || 4) : fitCells(filledCount(S)),
    items,
    showPct: S.showPct !== false,
    addr: clean(S.addr),
    contact: clean(S.tel),
    link: clean(S.link),
    trial: false,
    event: {
      name: clean(S.eventLabel),
      when: clean(S.eventWhen) || (S.type === 'gonggu' ? clean(S.period) : ''),
      note: clean(S.eventNote) || (S.type === 'gonggu' ? [clean(S.pickup) && `픽업 ${clean(S.pickup)}`, clean(S.note)].filter(Boolean).join(' · ') : clean(S.note)),
      show: true,
    },
    compliance: { ad: S.mode === 'ad', biz: true, optout: true, tel: clean(S.optout) || clean(S.tel), target: 'channel', ai: false },
  };
}

/* ── 스타일 ──────────────────────────────────────────────── */
const CSS = `
.ks-ov{position:fixed;inset:0;z-index:9700;background:#F2F4F7;display:flex;flex-direction:column}
.ks-top{background:#14161C;color:#fff;display:flex;align-items:center;gap:10px;padding:12px 14px;flex:0 0 auto}
.ks-top b{font-size:15px;flex:1;letter-spacing:-.2px}
.ks-top .t{font-size:11px;color:#B9C0CC}
.ks-x{background:rgba(255,255,255,.14);border:0;color:#fff;width:32px;height:32px;border-radius:10px;font-size:15px;cursor:pointer}
.ks-main{flex:1 1 auto;overflow:auto;padding:14px clamp(14px, 2vw, 32px) 40px}
.ks-wrap{max-width:none;width:100%;margin:0 auto;display:grid;grid-template-columns:1fr;gap:14px}
@media(min-width:980px){.ks-wrap{grid-template-columns:minmax(0,1fr) minmax(0,420px);align-items:start}}
.ks-card{background:#fff;border:1px solid #E6EAF0;border-radius:14px;padding:14px}
.ks-card h3{margin:0 0 4px;font-size:14px;color:#14161C}
.ks-card .sub{margin:0 0 10px;font-size:12px;color:#6E7482;line-height:1.6}
.ks-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.ks-tabs button{border:1px solid #D9DEE7;background:#fff;color:#14161C;border-radius:22px;padding:9px 14px;font-size:13px;font-weight:800;cursor:pointer}
.ks-tabs button.on{background:#E11D2E;border-color:#E11D2E;color:#fff}
.ks-tabs.sm button{padding:7px 11px;font-size:12px;font-weight:700}
.ks-row{display:flex;gap:8px;flex-wrap:wrap}
.ks-f{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#4A5160;flex:1 1 160px}
.ks-f.w2{flex:1 1 320px}
.ks-f input,.ks-f select{border:1px solid #D9DEE7;border-radius:9px;padding:9px 10px;font-size:14px;background:#fff;color:#14161C;min-width:0}
.ks-f input:focus,.ks-f select:focus{outline:2px solid #E11D2E33;border-color:#E11D2E}
.ks-f small{color:#8A93A3;font-size:11px}
.ks-items{font-size:12px}
.ks-ihead{display:grid;grid-template-columns:1.5fr .9fr .8fr .8fr .8fr .7fr 34px 30px;gap:6px;padding:6px 4px;background:#F7F8FA;border-radius:8px 8px 0 0;font-size:11px;color:#4A5160;font-weight:700}
.ks-item{display:grid;grid-template-columns:1.5fr .9fr .8fr .8fr .8fr .7fr 34px 30px;gap:6px;align-items:center;padding:5px 4px;border-bottom:1px solid #EEF1F5}
.ks-item input{width:100%;border:1px solid #E2E7EE;border-radius:7px;padding:7px;font-size:12px;min-width:0}
.ks-item .del,.ks-items .del{border:0;background:#FDEBEC;color:#B91C1C;border-radius:7px;padding:7px 8px;cursor:pointer;font-weight:700}
.ks-item .cam,.ks-items .cam{border:1px solid #D9DEE7;background:#fff;border-radius:7px;padding:7px 7px;cursor:pointer}
@media(max-width:820px){
  .ks-ihead{display:none}
  .ks-item{grid-template-columns:repeat(4,1fr);gap:5px;padding:9px 0;border-bottom:1px dashed #E6EAF0}
  .ks-item .nm{grid-column:1/-1}
  .ks-item .sp{grid-column:1/3}
  .ks-item input{padding:9px 7px;font-size:13px}
}
.ks-btn{border:1px solid #D9DEE7;background:#fff;color:#14161C;border-radius:10px;padding:10px 13px;font-size:13px;font-weight:800;cursor:pointer}
.ks-btn.pri{background:#E11D2E;border-color:#E11D2E;color:#fff}
.ks-btn.dark{background:#14161C;border-color:#14161C;color:#fff}
.ks-btn.gho{background:#F4F6F9}
.ks-btn:disabled{opacity:.45;cursor:not-allowed}
.ks-pre{white-space:pre-wrap;word-break:break-word;font-size:12.5px;line-height:1.65;background:#FAFBFC;border:1px solid #E6EAF0;border-radius:10px;padding:12px;color:#14161C;min-height:120px;font-family:inherit}
.ks-warn{background:#FFF7E6;border:1px solid #F3D9A4;color:#6B4E00;font-size:12px;line-height:1.6;padding:10px 12px;border-radius:10px;margin:8px 0}
.ks-stop{background:#FDECEC;border:1px solid #F3B9B9;color:#8C1D1D;font-size:12px;line-height:1.6;padding:10px 12px;border-radius:10px;margin:8px 0}
.ks-ok{background:#EDF7F0;border:1px solid #B9E0C6;color:#135C33;font-size:12px;line-height:1.6;padding:10px 12px;border-radius:10px;margin:8px 0}
.ks-chk{list-style:none;margin:0;padding:0;font-size:12px}
.ks-chk li{padding:5px 0;border-bottom:1px dashed #EEF1F5;display:flex;gap:8px}
.ks-chk li b{flex:0 0 16px}
.ks-chk li .no{color:#B91C1C}
.ks-chk li .yes{color:#135C33}
.ks-cv{width:100%;height:auto;border-radius:12px;border:1px solid #E6EAF0;background:#fff;display:block}
.ks-cvbox{position:relative}
.ks-pill{display:inline-block;background:#F4F6F9;border-radius:20px;padding:5px 10px;font-size:11.5px;color:#4A5160;margin:0 4px 4px 0}
.ks-pill.bad{background:#FDECEC;color:#8C1D1D}
.ks-pill.good{background:#EDF7F0;color:#135C33}
.ks-app{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}
.ks-app th,.ks-app td{border-bottom:1px solid #EEF1F5;padding:6px 4px;text-align:left}
.ks-app th{background:#F7F8FA;font-size:11px;color:#4A5160}
.ks-foot{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.ks-mini{font-size:11px;color:#8A93A3;line-height:1.6}
.mpx-mini{font-size:11px;color:#8A93A3;line-height:1.6}
`;

function ensureCss() {
  if (document.getElementById('ksCss')) return;
  const s = document.createElement('style');
  s.id = 'ksCss';
  s.textContent = CSS;
  document.head.appendChild(s);
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/* ── 화면 ────────────────────────────────────────────────── */
let opened = null;

export function openKakaoStudio(opts) {
  if (opened) { opened.focus(); return; }
  const embed = !!(opts && opts.embed);
  const embedSrc = (opts && opts.src) || '';
  ensureCss();
  const S = loadState();
  let lastAct = Date.now();

  const ov = el('div', 'ks-ov');
  const top = el('div', 'ks-top');
  const tb = el('b', null, '💬 카톡 제작소');
  top.appendChild(tb);
  top.appendChild(el('span', 't', embed ? `POS 연동 · ${embedSrc || 'pos'}` : '공구 · 전단지 · 행사품목'));
  const x = el('button', 'ks-x', '✕');
  x.type = 'button';
  x.setAttribute('aria-label', '닫기');
  x.onclick = () => close();
  top.appendChild(x);

  const main = el('div', 'ks-main');
  const wrap = el('div', 'ks-wrap');
  const left = el('div');
  const right = el('div');
  wrap.appendChild(left); wrap.appendChild(right);
  main.appendChild(wrap);
  ov.appendChild(top); ov.appendChild(main);

  function close() {
    saveState(S);
    if (opened === ov) opened = null;
    ov.remove();
    // POS 임베드로 열렸으면 POS 쪽에 '다 끝났다'고 알린다 (POS가 원래 화면으로 돌아갈 수 있게)
    if (embed) {
      try {
        if (window.parent && window.parent !== window) window.parent.postMessage({ type: 'martpop:close' }, '*');
        if (window.opener) window.opener.postMessage({ type: 'martpop:close' }, '*');
      } catch (e) { /* 무시 */ }
    }
  }

  /* 자동 잠금: 관리자와 같은 15분 */
  const idleTimer = setInterval(() => {
    if (Date.now() - lastAct > IDLE_MS) {
      close();
      window.alert('15분 동안 조작이 없어 카톡 제작소를 닫았습니다. 다시 열려면 관리자 잠금을 풀어 주세요.');
    }
  }, 20000);
  ov.addEventListener('pointerdown', () => { lastAct = Date.now(); }, true);
  ov.addEventListener('keydown', () => { lastAct = Date.now(); }, true);

  /* ── 좌측: 편집 ── */
  function renderLeft() {
    left.textContent = '';
    const t = TYPES[S.type];

    /* 유형 선택 */
    const typeCard = el('div', 'ks-card');
    const tabs = el('div', 'ks-tabs');
    Object.entries(TYPES).forEach(([k, v]) => {
      const b = el('button', k === S.type ? 'on' : null, v.label);
      b.type = 'button';
      b.onclick = () => {
        if (k === S.type) return;
        // 유형이 바뀌면 이전 유형의 배지(1+1·타임 등)는 지운다 — 엉뚱한 배지가 남지 않게
        S.items.forEach((it) => { it.badge = ''; });
        S.title = '';
        S.presetId = '';
        S.type = k;
        applyPreset(PRESETS[k][0], true);
        renderAll();
      };
      tabs.appendChild(b);
    });
    typeCard.appendChild(tabs);
    typeCard.appendChild(el('p', 'sub', t.hint));
    left.appendChild(typeCard);

    /* 기본 정보 */
    const base = el('div', 'ks-card');
    base.appendChild(el('h3', null, '① 기본 정보'));
    base.appendChild(el('p', 'sub', '이 값이 전단과 문구에 그대로 들어갑니다. 매장명·연락처는 광고 표시 의무라 꼭 넣어 주세요.'));

    const r1 = el('div', 'ks-row');
    r1.appendChild(field('매장명', S.mart, (v) => { S.mart = v; renderAll(false); }, '예: 행복마트'));
    r1.appendChild(field('매장 연락처', S.tel, (v) => { S.tel = v; renderAll(false); }, '010-0000-0000'));
    r1.appendChild(field('무료수신거부(080)', S.optout, (v) => { S.optout = v; renderAll(false); }, '없으면 비워 두세요'));
    base.appendChild(r1);

    const r2 = el('div', 'ks-row');
    r2.appendChild(field('제목', S.title, (v) => { S.title = v; renderAll(false); }, t.titlePlaceholder, 'w2'));
    base.appendChild(r2);

    const r3 = el('div', 'ks-row');
    if (S.type === 'gonggu') {
      r3.appendChild(field('신청 마감', S.closeAt, (v) => { S.closeAt = v; renderAll(false); }, '', '', 'datetime-local'));
      r3.appendChild(field('픽업 일시·장소', S.pickup, (v) => { S.pickup = v; renderAll(false); }, '12/20(토) 10~16시 · 매장 앞'));
      r3.appendChild(field('한정 수량', S.limit, (v) => { S.limit = v; renderAll(false); }, '60박스'));
    } else {
      r3.appendChild(field('행사 기간·시간', S.period, (v) => { S.period = v; renderAll(false); }, S.type === 'event' ? '12/17(목) 14:00~16:00' : '12/17~12/21'));
      r3.appendChild(field('한 줄 안내(선택)', S.note, (v) => { S.note = v; renderAll(false); }, '예: 1인 2개까지'));
    }
    base.appendChild(r3);

    const r4 = el('div', 'ks-row');
    r4.appendChild(field('주소(선택)', S.addr, (v) => { S.addr = v; renderAll(false); }, '대구 서구 …'));
    r4.appendChild(field('링크(선택)', S.link, (v) => { S.link = v; renderAll(false); }, 'https://'));
    base.appendChild(r4);
    left.appendChild(base);

    /* 품목 */
    const items = el('div', 'ks-card');
    const ih = el('div', 'ks-row');
    ih.style.alignItems = 'center';
    ih.appendChild(el('h3', null, '② 품목'));
    ih.style.justifyContent = 'space-between';
    const posBtn = el('button', 'ks-btn gho', '📥 POS에서 불러오기');
    posBtn.type = 'button';
    posBtn.onclick = () => {
      openPosImport({
        onProducts: (rows) => {
          S.items = rows.slice(0, 9).map((r) => ({
            name: r.name, spec: r.spec, orig: r.orig || '', sale: r.price || '', badge: S.type === 'event' ? (PRESETS.event.find((p) => p.title === S.title) || {}).badge || '' : '', qty: r.qty || '',
          }));
          while (S.items.length < 4) S.items.push(blankItem());
          saveState(S); renderAll(true);
        },
      });
    };
    ih.appendChild(posBtn);
    items.appendChild(ih);
    const have = loadPosProducts();
    items.appendChild(el('p', 'sub', have.items.length ? `기기에 저장된 POS 상품 ${have.items.length}개 · 필요할 때 다시 불러오세요.` : 'POS 프로그램의 [엑셀저장] 파일을 그대로 넣으면 품목이 자동으로 채워집니다.'));

    const tbl = el('div', 'ks-items');
    const ihead = el('div', 'ks-ihead');
    ['품목명', '규격/코너', '정가', '판매가', '배지', '수량', '', ''].forEach((h) => ihead.appendChild(el('span', null, h)));
    tbl.appendChild(ihead);
    S.items.forEach((it, i) => {
      const row = el('div', 'ks-item');
      row.appendChild(itemField(it, 'name', '예: 제주 감귤', () => renderAll(false), 'nm'));
      row.appendChild(itemField(it, 'spec', '3kg', () => renderAll(false), 'sp'));
      row.appendChild(itemField(it, 'orig', '정가', () => renderAll(false)));
      row.appendChild(itemField(it, 'sale', '판매가', () => renderAll(false)));
      row.appendChild(itemField(it, 'badge', '배지', () => renderAll(false)));
      row.appendChild(itemField(it, 'qty', '수량', () => renderAll(false)));
      const cam = el('div');
      const cb = el('button', 'cam', '📷');
      cb.type = 'button';
      cb.title = '이 품목 사진 넣기';
      cb.setAttribute('aria-label', '이 품목 사진 넣기');
      cb.onclick = () => pickPhoto(i);
      cam.appendChild(cb);
      row.appendChild(cam);
      const del = el('div');
      const db = el('button', 'del', '✕');
      db.type = 'button';
      db.title = '행 삭제';
      db.setAttribute('aria-label', '행 삭제');
      db.onclick = () => { S.items.splice(i, 1); if (!S.items.length) S.items.push(blankItem()); renderAll(false); };
      del.appendChild(db);
      row.appendChild(del);
      tbl.appendChild(row);
    });
    items.appendChild(tbl);
    const addRow = el('button', 'ks-btn gho', '＋ 품목 추가');
    addRow.type = 'button';
    addRow.style.marginTop = '8px';
    addRow.onclick = () => { if (S.items.length >= 12) return; S.items.push(blankItem()); renderAll(false); };
    items.appendChild(addRow);
    items.appendChild(el('p', 'ks-mini', '사진은 품목명을 보고 매장 사진(사과·감귤 등)을 자동으로 붙입니다. 다른 사진은 📷 로 넣으세요(이 화면에서만 유지).'));
    left.appendChild(items);

    /* 전단 설정 */
    const design = el('div', 'ks-card');
    design.appendChild(el('h3', null, '③ 전단 이미지'));
    const pr = el('div', 'ks-tabs sm');
    PRESETS[S.type].forEach((p) => {
      const b = el('button', p.id === (S.presetId || PRESETS[S.type][0].id) ? 'on' : null, p.label);
      b.type = 'button';
      b.onclick = () => { applyPreset(p, false); renderAll(); };
      pr.appendChild(b);
    });
    design.appendChild(pr);

    const dr = el('div', 'ks-row');
    dr.appendChild(selectField('테마', FLYER_THEMES.map((x) => [x.id, x.name]), S.theme, (v) => { S.theme = v; renderAll(false); }));
    dr.appendChild(selectField('칸 수', [[1, '1칸 (큰 사진)'], [2, '2칸 (2×1)'], [4, '4칸 (2×2)'], [6, '6칸 (2×3)'], [9, '9칸 (3×3)']], String(S.cells), (v) => { S.cells = Number(v); S.autoFit = false; renderAll(false); }));
    dr.appendChild(field('배너 문구', S.eventLabel, (v) => { S.eventLabel = v; renderAll(false); }, '공동구매 · 오늘의 특가'));
    design.appendChild(dr);

    const dr2 = el('div', 'ks-row');
    dr2.appendChild(field('배너 기간', S.eventWhen, (v) => { S.eventWhen = v; renderAll(false); }, '12/19(금) 18시 마감'));
    dr2.appendChild(field('배너 안내', S.eventNote, (v) => { S.eventNote = v; renderAll(false); }, '픽업 12/20 10~16시'));
    design.appendChild(dr2);

    const fitLbl = el('label', 'ks-f');
    fitLbl.style.flexDirection = 'row';
    fitLbl.style.alignItems = 'center';
    fitLbl.style.gap = '8px';
    const fitCb = el('input');
    fitCb.type = 'checkbox';
    fitCb.checked = S.autoFit !== false;
    fitCb.onchange = () => { S.autoFit = fitCb.checked; renderAll(false); };
    fitLbl.appendChild(fitCb);
    fitLbl.appendChild(el('span', null, `품목 수에 맞춰 칸 자동 (지금 ${fitCells(filledCount(S))}칸)`));
    design.appendChild(fitLbl);

    const chk = el('label', 'ks-f');
    chk.style.flexDirection = 'row';
    chk.style.alignItems = 'center';
    chk.style.gap = '8px';
    const cb = el('input');
    cb.type = 'checkbox';
    cb.checked = S.showPct !== false;
    cb.onchange = () => { S.showPct = cb.checked; renderAll(false); };
    chk.appendChild(cb);
    chk.appendChild(el('span', null, '할인율(%) 배지 표시'));
    design.appendChild(chk);
    left.appendChild(design);

    /* 공구 신청자 */
    if (t.showApplicants) left.appendChild(applicantsCard());
  }

  function field(label, value, onInput, ph, wide, type) {
    const f = el('label', 'ks-f' + (wide ? ' ' + wide : ''), label);
    const i = el('input');
    i.type = type || 'text';
    i.value = value || '';
    if (ph) i.placeholder = ph;
    i.oninput = () => onInput(i.value);
    f.appendChild(i);
    return f;
  }
  function selectField(label, options, value, onChange) {
    const f = el('label', 'ks-f', label);
    const s = el('select');
    options.forEach(([v, t]) => {
      const o = el('option', null, t);
      o.value = String(v);
      s.appendChild(o);
    });
    s.value = String(value);
    s.onchange = () => onChange(s.value);
    f.appendChild(s);
    return f;
  }
  function itemField(it, key, ph, after, cls) {
    const box = el('div', cls || null);
    const i = el('input');
    i.value = it[key] == null ? '' : it[key];
    i.placeholder = ph;
    i.setAttribute('aria-label', ph);
    if (key === 'orig' || key === 'sale' || key === 'qty') { i.inputMode = 'numeric'; }
    i.oninput = () => { it[key] = i.value; after(); };
    box.appendChild(i);
    return box;
  }

  function pickPhoto(i) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      try {
        const img = await loadImage(url);
        customPhotos.set(i, img);
        renderRight();
      } catch (e) { /* 무시 */ }
    };
    inp.click();
  }

  function applyPreset(p, changeTitle) {
    const prev = PRESETS[S.type].find((x) => x.id === S.presetId);
    const untouched = !clean(S.title) || (prev && clean(S.title) === clean(prev.title));
    S.presetId = p.id;
    S.cells = p.cells;
    S.autoFit = false;
    S.theme = p.theme;
    if (changeTitle || untouched) S.title = p.title || S.title;
    S.eventLabel = p.eventLabel || S.eventLabel;
    if (p.emoji) S.kindEmoji = p.emoji;
    // 배지: 비어 있거나 '다른 프리셋의 기본 배지'일 때만 새 프리셋 배지로 바꾼다(직접 적은 배지는 유지)
    const known = new Set(PRESETS[S.type].map((x) => clean(x.badge)).filter(Boolean));
    S.items.forEach((it) => {
      const b = clean(it.badge);
      if (!b || known.has(b)) it.badge = p.badge || '';
    });
    saveState(S);
  }

  /* ── 신청자 카드 ── */
  function applicantsCard() {
    const card = el('div', 'ks-card');
    card.appendChild(el('h3', null, '④ 공구 신청자'));
    card.appendChild(el('p', 'sub', '공구 신청을 받은 사람을 적어 두면 정원 대비 잔여를 보여 줍니다. 번호는 이 기기에만 저장됩니다.'));

    const sum = S.applicants.reduce((n, a) => n + (Number(a.qty) || 1), 0);
    const limit = Number(String(S.limit).replace(/[^\d]/g, '')) || 0;
    const pills = el('div');
    pills.appendChild(el('span', 'ks-pill', `신청 ${sum}명`));
    if (limit) pills.appendChild(el('span', limit - sum > 0 ? 'ks-pill good' : 'ks-pill bad', `잔여 ${Math.max(0, limit - sum)}`));
    pills.appendChild(el('span', 'ks-pill', `광고 동의 ${S.applicants.filter((a) => a.agree).length}명`));
    card.appendChild(pills);

    const row = el('div', 'ks-row');
    const nIn = el('input'); nIn.placeholder = '이름';
    const pIn = el('input'); pIn.placeholder = '010-0000-0000'; pIn.inputMode = 'tel';
    const qIn = el('input'); qIn.placeholder = '수량'; qIn.inputMode = 'numeric'; qIn.style.maxWidth = '70px';
    const agree = el('input'); agree.type = 'checkbox';
    const agreeLbl = el('label', 'ks-f');
    agreeLbl.style.flexDirection = 'row'; agreeLbl.style.alignItems = 'center'; agreeLbl.style.gap = '6px'; agreeLbl.style.flex = '0 0 auto';
    agreeLbl.appendChild(agree); agreeLbl.appendChild(el('span', null, '광고 수신 동의'));
    const addB = el('button', 'ks-btn pri', '추가');
    addB.type = 'button';
    addB.onclick = () => {
      let phone = String(pIn.value).replace(/[^\d]/g, '');
      if (phone.startsWith('82')) phone = '0' + phone.slice(2);
      if (phone.length === 10 && phone.startsWith('10')) phone = '0' + phone;
      if (!/^01[0-9]\d{7,8}$/.test(phone)) { window.alert('휴대폰 번호를 확인해 주세요.'); return; }
      S.applicants.push({ name: clean(nIn.value).slice(0, 20), phone, qty: Number(qIn.value) || 1, agree: agree.checked, at: new Date().toISOString() });
      saveState(S);
      renderAll(false);
    };
    [nIn, pIn, qIn].forEach((x) => { const w = el('label', 'ks-f'); w.style.flex = '1 1 90px'; w.appendChild(x); row.appendChild(w); });
    row.appendChild(agreeLbl);
    row.appendChild(addB);
    card.appendChild(row);

    if (S.applicants.length) {
      const tb = el('table', 'ks-app');
      const hr = el('tr');
      ['이름', '휴대폰', '수량', '동의', ''].forEach((h) => hr.appendChild(el('th', null, h)));
      tb.appendChild(hr);
      S.applicants.forEach((a, i) => {
        const tr = el('tr');
        tr.appendChild(el('td', null, a.name || '-'));
        tr.appendChild(el('td', null, maskPhone(a.phone)));
        tr.appendChild(el('td', null, String(a.qty || 1)));
        tr.appendChild(el('td', null, a.agree ? '동의' : '미동의'));
        const td = el('td');
        const b = el('button', 'del', '✕');
        b.type = 'button';
        b.onclick = () => { S.applicants.splice(i, 1); saveState(S); renderAll(false); };
        td.appendChild(b);
        tr.appendChild(td);
        tb.appendChild(tr);
      });
      card.appendChild(tb);
    }

    const foot = el('div', 'ks-foot');
    const exp = el('button', 'ks-btn gho', '📤 신청자 명단 내보내기');
    exp.type = 'button';
    exp.onclick = () => openMemberExport();
    foot.appendChild(exp);
    card.appendChild(foot);
    return card;
  }

  /* ── 우측: 결과 ── */
  function renderRight() {
    right.textContent = '';

    /* 문구 */
    const textCard = el('div', 'ks-card');
    textCard.appendChild(el('h3', null, '⑤ 카톡 문구'));
    const modeTabs = el('div', 'ks-tabs sm');
    [['ad', '광고성(공구 모집·특가)'], ['info', '정보성(신청·수령 안내)']].forEach(([v, t]) => {
      const b = el('button', S.mode === v ? 'on' : null, t);
      b.type = 'button';
      b.onclick = () => {
        if (v === 'info' && S.type !== 'gonggu') {
          window.alert('전단지·행사품목은 성격상 광고성입니다. 정보성으로 표시하면 표시의무 위반이 될 수 있어 바꿀 수 없습니다.');
          return;
        }
        S.mode = v; renderAll(false);
      };
      modeTabs.appendChild(b);
    });
    textCard.appendChild(modeTabs);

    const text = buildText(S);
    const pre = el('div', 'ks-pre', text);
    textCard.appendChild(pre);

    const meta = el('div');
    const win = adWindow();
    meta.appendChild(el('span', `ks-pill${text.length > 1000 ? ' bad' : ''}`, `${text.length}자 / 1,000자(텍스트형)`));
    if (S.mode === 'ad') {
      meta.appendChild(el('span', win.open ? 'ks-pill good' : 'ks-pill bad', win.open ? '지금은 광고 발송 가능 시간(08:00~20:50)' : '지금은 광고 발송 제한 시간 — 아침 8시 이후'));
    }
    const blocked = S.items.filter((it) => clean(it.name) && isKakaoBlocked(it.name)).length;
    if (blocked) meta.appendChild(el('span', 'ks-pill bad', `문구에서 제외된 품목 ${blocked}개`));
    textCard.appendChild(meta);

    if (S.mode === 'ad' && win.night) {
      textCard.appendChild(el('div', 'ks-warn', '지금은 밤 9시~아침 8시입니다. 광고성 정보는 이 시간에 보내면 정보통신망법 위반(별도 사전 동의 필요)입니다.\n· 아침 8시 이후에 보내거나\n· 이 문구를 "정보성(신청 확인·수령 안내)"으로 바꿔 보내세요.'));
    }
    if (S.mode === 'ad' && !clean(S.optout)) {
      textCard.appendChild(el('div', 'ks-warn', '무료수신거부(080) 번호가 비어 있어 "채널 차단 안내"로 대신 넣었습니다. 카톡 채널 친구에게 보내는 경우에는 이 안내로도 되지만, 080 번호가 있으면 그쪽이 더 안전합니다.'));
    }

    const foot = el('div', 'ks-foot');
    const copy = el('button', 'ks-btn pri', '📋 문구 복사');
    copy.type = 'button';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        toast('문구를 복사했습니다. 카톡 대화방에 붙여넣으세요.');
      } catch (e) {
        window.prompt('복사가 막혔습니다. 아래 문구를 길게 눌러 직접 복사하세요.', text);
      }
    };
    foot.appendChild(copy);
    textCard.appendChild(foot);
    textCard.appendChild(el('p', 'ks-mini', '보내는 것은 사장님이 직접 합니다. 이 앱은 자동으로 보내지 않습니다(카카오 약관·정보통신망법 준수).'));
    right.appendChild(textCard);

    /* 이미지 */
    const imgCard = el('div', 'ks-card');
    imgCard.appendChild(el('h3', null, '⑥ 전단 이미지 (1080×1500)'));
    const cvbox = el('div', 'ks-cvbox');
    const cv = el('canvas', 'ks-cv');
    cv.width = 1080; cv.height = 1500;
    cvbox.appendChild(cv);
    imgCard.appendChild(cvbox);

    const ifoot = el('div', 'ks-foot');
    const saveBtn = el('button', 'ks-btn dark', '🖼 이미지 저장');
    saveBtn.type = 'button';
    saveBtn.onclick = async () => {
      const blob = await canvasBlob(cv);
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName(S, 'jpg');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('이미지를 저장했습니다. 카톡에서 사진으로 첨부하세요.');
    };
    ifoot.appendChild(saveBtn);

    const shareBtn = el('button', 'ks-btn pri', '📤 기기로 공유(카톡 선택)');
    shareBtn.type = 'button';
    shareBtn.onclick = async () => {
      const blob = await canvasBlob(cv);
      if (!blob) return;
      const file = new File([blob], fileName(S, 'jpg'), { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text });
          return;
        } catch (e) { /* 취소 */ }
      } else {
        window.alert('이 브라우저는 이미지 공유를 지원하지 않습니다. "이미지 저장" 후 카톡에서 사진으로 첨부해 주세요.');
      }
    };
    ifoot.appendChild(shareBtn);

    const kakaoBtn = el('button', 'ks-btn gho', '💬 카톡 공유(공식 SDK)');
    kakaoBtn.type = 'button';
    kakaoBtn.onclick = () => kakaoShare(S);
    ifoot.appendChild(kakaoBtn);
    imgCard.appendChild(ifoot);

    const fitN = S.autoFit === false ? (Number(S.cells) || 4) : fitCells(filledCount(S));
    if (filledCount(S) > fitN) {
      const over = el('div', 'ks-warn', `품목 ${filledCount(S)}개 중 ${fitN}개만 카드에 들어갑니다.`);
      const up = el('button', 'ks-btn gho', '칸 늘리기');
      up.type = 'button';
      up.style.marginTop = '8px';
      up.onclick = () => { S.autoFit = true; renderAll(); };
      over.appendChild(up);
      imgCard.appendChild(over);
    }

    imgCard.appendChild(el('p', 'ks-mini', '카톡 공식 공유는 카카오 JS 키를 등록했을 때만 동작합니다(로그인·비용 없음). 카톡 공유는 링크 카드로 나가므로, 전단 이미지를 그대로 보내려면 "이미지 저장" 또는 "기기로 공유"를 쓰세요.'));
    right.appendChild(imgCard);

    /* 준수 점검 */
    const chkCard = el('div', 'ks-card');
    chkCard.appendChild(el('h3', null, '⑦ 보내기 전 점검'));
    const ul = el('ul', 'ks-chk');
    const rowChk = (ok, text) => {
      const li = el('li');
      li.appendChild(el('b', ok ? 'yes' : 'no', ok ? '✓' : '!'));
      li.appendChild(el('span', null, text));
      ul.appendChild(li);
    };
    rowChk(S.mode !== 'ad' || text.startsWith('(광고)'), '문구 맨 앞에 (광고) 표시');
    rowChk(!!clean(S.mart) && !!clean(S.tel), '전송자(매장명·연락처) 표시');
    rowChk(S.mode !== 'ad' || !!clean(S.optout), '무료 수신거부(080) 안내');
    rowChk(!(S.mode === 'ad' && win.night), '광고 발송 가능 시간(08:00~20:50)');
    rowChk(blocked === 0, '주류·담배·의약품·복권 미포함');
    const sentThisWeek = S.sent.filter((x) => Date.now() - new Date(x.at).getTime() < 7 * 864e5).length;
    rowChk(sentThisWeek < 2, `이번 주 발송 ${sentThisWeek}회 (권장 2회 이하)`);
    chkCard.appendChild(ul);

    const sentBtn = el('button', 'ks-btn gho', '오늘 보냈어요 (기록)');
    sentBtn.type = 'button';
    sentBtn.style.marginTop = '10px';
    sentBtn.onclick = () => {
      S.sent.unshift({ at: new Date().toISOString(), type: S.type, title: clean(S.title) });
      S.sent = S.sent.slice(0, 50);
      saveState(S);
      renderRight();
      toast('발송 기록을 남겼습니다. 수신거부 요청이 오면 고객 목록에서 빼 주세요.');
    };
    chkCard.appendChild(sentBtn);
    right.appendChild(chkCard);

    /* 카톡 무료로 쓰는 방법 */
    const helpCard = el('div', 'ks-card');
    helpCard.appendChild(el('h3', null, '① 카톡에 올리는 방법'));
    helpCard.appendChild(el('p', 'sub', '가장 안전한 순서입니다. 자동 발송이 아니라 사장님이 직접 올립니다.'));
    const ol = el('ol');
    ol.style.cssText = 'font-size:12px;line-height:1.75;color:#4A5160;padding-left:18px;margin:0';
    [
      '문구 복사 → 매장 카톡방·단골방에 붙여넣기',
      '이미지 저장 → 카톡에서 사진 첨부',
      '폰에서는 "기기로 공유"로 카톡을 골라 바로 보내기',
      '카톡 채널을 운영하면 채널 소식에도 같은 이미지·문구 사용',
      '광고성을 밤 9시~아침 8시에 보내지 않기(별도 동의 없으면 위법)',
      '수신거부 요청이 오면 바로 명단에서 빼기',
    ].forEach((t) => ol.appendChild(el('li', null, t)));
    helpCard.appendChild(ol);
    helpCard.appendChild(el('p', 'ks-mini', '카톡 규격: 텍스트형 1,000자 · 이미지형 400자·이미지 500KB · 와이드 이미지형 76자·2MB. 전단은 1080×1500 세로 카드로 만듭니다.'));
    right.appendChild(helpCard);

    renderCanvas(cv);
  }

  /* 전단 그리기 */
  let renderSeq = 0;
  async function renderCanvas(cv) {
    const seq = ++renderSeq;
    const st = flyerState(S);
    const imgs = [];
    for (let i = 0; i < 9; i++) imgs.push(await photoFor(S, i));
    if (seq !== renderSeq) return;
    try {
      drawFlyer(cv, st, imgs);
    } catch (e) {
      // 그리기 실패해도 화면이 죽지 않게
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#B91C1C'; ctx.font = '700 34px sans-serif';
      ctx.fillText('전단 미리보기를 그리지 못했습니다. 품목·테마를 확인해 주세요.', 60, 120);
    }
  }

  async function canvasBlob(cv) {
    try {
      return await encodeUnder1MB(cv, 950 * 1024);
    } catch (e) {
      return await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.92));
    }
  }

  function fileName(S2, ext) {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const nm = clean(S2.title) || (S2.type === 'gonggu' ? '공구' : '카톡전단');
    return `${(clean(S2.mart) || '마트').replace(/[\\/:*?"<>|\s]+/g, '')}_${nm.replace(/[\\/:*?"<>|\s]+/g, '').slice(0, 20)}_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.${ext}`;
  }

  function toast(msg) {
    const t = el('div', null, msg);
    t.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#14161C;color:#fff;font-size:13px;padding:12px 16px;border-radius:12px;z-index:9900;max-width:90vw;line-height:1.5;box-shadow:0 10px 30px rgba(0,0,0,.28)';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  /* 전체 다시 그리기 */
  function renderAll(rebuildLeft = true) {
    saveState(S);
    if (rebuildLeft) renderLeft();
    renderRight();
  }

  renderLeft();
  renderRight();
  document.body.appendChild(ov);
  opened = ov;
}

/* ── 카카오 공식 공유(선택) ──────────────────────────────── */
function kakaoKey() {
  try { return localStorage.getItem('mps.kakao.jskey') || ''; } catch (e) { return ''; }
}
async function kakaoShare(S) {
  let key = kakaoKey();
  if (!key) {
    key = window.prompt('카카오디벨로퍼스의 JavaScript 키를 넣으면 카톡 공유 버튼이 동작합니다.\n(로그인·비용 없이 공식 공유만 가능. 키는 이 기기에만 저장됩니다.)');
    if (!key) return;
    try { localStorage.setItem('mps.kakao.jskey', key.trim()); } catch (e) { /* 무시 */ }
    key = key.trim();
  }
  try {
    if (!window.Kakao || !window.Kakao.Share) {
      await new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'https://t1.kakao.com/talk/sdk.js';
        s.onload = res;
        s.onerror = rej;
        document.head.appendChild(s);
      });
      if (window.Kakao && typeof window.Kakao.init === 'function') {
        try { window.Kakao.init(key); } catch (e) { /* 이미 초기화 */ }
      }
    }
    if (!window.Kakao || !window.Kakao.Share) throw new Error('SDK를 불러오지 못했습니다.');
    const title = clean(S.title) || '오늘의 특가';
    const desc = buildText(S).split('\n').filter((l) => l && !/^\(광고\)/.test(l)).slice(0, 3).join(' · ').slice(0, 90);
    window.Kakao.Share.sendDefault({
      objectType: 'feed',
      content: {
        title: `${clean(S.mart) || '우리마트'} — ${title}`.slice(0, 60),
        description: desc,
        imageUrl: 'https://wewinjps.github.io/mart-pop-studio/icons/icon-512.png',
        link: { mobileWebUrl: 'https://wewinjps.github.io/mart-pop-studio/', webUrl: 'https://wewinjps.github.io/mart-pop-studio/' },
      },
      buttons: [{ title: '마트팝 프로 열기', link: { mobileWebUrl: 'https://wewinjps.github.io/mart-pop-studio/', webUrl: 'https://wewinjps.github.io/mart-pop-studio/' } }],
    });
  } catch (e) {
    window.alert('카톡 공유를 열지 못했습니다. 문구 복사나 이미지 저장을 이용해 주세요.\n(카카오 개발자 앱에 JavaScript SDK 도메인 등록이 필요합니다)');
  }
}

/* ── 관리자 도구 버튼 연결 ────────────────────────────────
 * index.html의 관리자 도구 줄에 있는 [data-open="kakao"] 버튼을 잡는다.
 * capture 단계에서 잡아 '관리자 패널이 열려 있는 동안'에만 동작하게 한다.
 */
function bindEntry() {
  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('[data-open="kakao"]') : null;
    if (!btn) return;
    const panel = document.getElementById('adminPanel');
    const unlocked = !!(panel && panel.classList && panel.classList.contains('on'));
    if (!unlocked) return;
    e.preventDefault();
    e.stopPropagation();
    panel.classList.remove('on');
    panel.setAttribute('aria-hidden', 'true');
    openKakaoStudio();
  }, true);
}

/* ── POS 임베드 진입 (?embed=pos&src=okpos) ─────────────────
 * POS 화면의 '외부 프로그램 실행 / 웹정보' 버튼에 이 주소를 등록해 두면,
 * 그 PC에서 관리자 인증을 한 번 받은 뒤로는(기기 기억 30일) 곧바로 제작소가 열린다.
 * · 서버 없이도 동작하고, 비밀번호·토큰을 URL에 싣지 않는다.
 * · 기기 인증이 없으면 열지 않고 '인증 방법'만 안내한다(무단 접근 0건).
 */
function embedRequest() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('embed') !== 'pos') return null;
    return { src: (q.get('src') || 'pos').slice(0, 16) };
  } catch (e) { return null; }
}

function embedNotice(src) {
  ensureCss();
  if (document.getElementById('ksEmbedNote')) return;
  const box = el('div', 'ks-ov');
  box.id = 'ksEmbedNote';
  const top = el('div', 'ks-top');
  top.appendChild(el('b', null, '🛒 POS 연동 — 카톡 공구·전단'));
  const x = el('button', 'ks-x', '✕');
  x.type = 'button';
  x.setAttribute('aria-label', '닫기');
  x.onclick = () => box.remove();
  top.appendChild(x);
  const main = el('div', 'ks-main');
  const body = el('div', 'ks-card');
  body.style.cssText = 'max-width:560px;margin:18px auto';
  main.appendChild(body);
  box.appendChild(top); box.appendChild(main);
  body.appendChild(el('h3', null, '이 PC에서 한 번만 인증하면 됩니다'));
  body.appendChild(el('p', 'mpx-sub', `POS(${src})에서 넘어왔습니다. 이 PC에서는 아직 관리자 인증을 받지 않았습니다.`));
  const steps = el('ol');
  steps.style.cssText = 'font-size:13px;line-height:1.8;color:#33383F;padding-left:18px;margin:0 0 12px';
  ['아래 "관리자 인증"을 누릅니다.', '비밀번호를 넣고 "이 기기 기억"을 체크합니다(30일).', 'POS로 돌아가 같은 버튼을 다시 누르면 바로 열립니다.'].forEach((t) => steps.appendChild(el('li', null, t)));
  body.appendChild(steps);
  const go = el('button', 'ks-btn pri', '🔑 관리자 인증');
  go.type = 'button';
  go.onclick = () => { location.href = 'index.html?adm=1'; };
  body.appendChild(go);
  body.appendChild(el('p', 'ks-mini', '인증 없이는 이 화면이 열리지 않습니다. 매장 PC마다 한 번만 하면 됩니다.'));
  document.body.appendChild(box);
}

async function tryEmbed() {
  const req = embedRequest();
  if (!req) return false;
  let t = null;
  try { t = getAdminTrust(); } catch (e) { t = null; }
  if (t && t.exp && t.exp > Date.now()) {
    openKakaoStudio({ embed: true, src: req.src });
    return true;
  }
  embedNotice(req.src);
  return true;
}

function boot() {
  bindEntry();
  tryEmbed();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}

/* 다른 모듈에서 직접 열 수 있게 */
window.MartpopKakao = { open: openKakaoStudio };
