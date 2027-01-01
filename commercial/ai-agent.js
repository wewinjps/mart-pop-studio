/* ============================================================
 * 마트팝 프로 — 🤖 AI 에이전트 · 상품 사진 (v3.7.5 통합)
 *
 *  ① 한 줄 초간편 입력 (0원 · 로그인 없이도 로컬 동작)
 *      "삼겹살100g 2990원>1980원"  →  품목 삼겹살 · 규격 100g · 정상가 2,990 · 판매가 1,980 · 할인율 34%
 *      "사과 1봉 8900원 -> 5900원" · "한우등심 100g 15900 11900" · "딸기 500g 6900원 특가" · "우유 1L 2980원 1+1"
 *      → 품목명으로 내장 실사 · 위키미디어 · (부족하면) AI 사진을 자동으로 찾아 1순위를 바로 POP에 반영하고,
 *        [품목] 추천 사진 4~6장을 그리드로 띄워 1클릭 교체.
 *  ② 말로 시키는 AI 명령 (로그인 후 · POST /api/martpop/ai/agent)
 *      서버가 allowlist 로 검증·정제한 16종 액션만 실행한다:
 *      set_pop · update_fields · set_template · add_sticker · remove_sticker · clear_stickers ·
 *      adjust_price · add_bulk_items · apply_bulk_discount · set_layout · trigger_export ·
 *      open_excel_upload · undo · reset_pop · ask_clarification · generate_blank_image
 *      실행 전 스냅샷을 저장하고 [되돌리기] 한 번으로 복원한다.
 *  · 응답·입력·액션 칩은 전부 textContent 로만 그린다(XSS 0).
 *  · 로그인 전에도 한 줄 가격 입력·추천 사진은 동작하고, 말 명령만 로그인 안내를 띄운다.
 * ============================================================ */
import { ITEMS } from '../data.js';
import { allTemplates } from '../registry.js';
import { STICKER_MAP } from '../stickers.js';
import { generateBlankImage, syncBlankAiPanel } from './blank-ai.js';
import { searchCommonsCandidates, vividImageUrl } from '../images.js';

const API = 'https://donjul-api.onrender.com';
const TOKEN_KEY = 'mps.token';
const HISTORY_TURNS = 6;

const $ = (id) => document.getElementById(id);
const token = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } };

let history = [];      // [{role:'user'|'assistant', content}]
let sending = false;
let wired = false;

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const fmtWon = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';

function templateName(id) {
  const t = allTemplates().find((x) => x.id === id);
  return t ? t.name : id;
}
function stickerName(id) {
  return (STICKER_MAP[id] && STICKER_MAP[id].name) || id;
}

/* ══════════════════════════════════════════════════════════════════════
 * v3.7.5 · 한 줄 자연어 가격 입력 파서 (프런트 100% · 0원)
 *   "삼겹살100g 2990원>1980원" → { item:'삼겹살', spec:'100g', orig:2990, sale:1980, pct:34 }
 * ==================================================================== */
const PROMO_NUM = /\d\s*\+\s*\d/g;                 /* 1+1 · 2+1 같은 행사 문구 */
const PROMO_WORDS = ['초특가', '특가', '세일', '할인', '행사', '한정수량', '한정', '오늘만', '단하루', '마감임박', '마감', '덤', '급처', '떨이', '제철', '신상'];
const SPEC_RE = /(\d+(?:\.\d+)?)\s*(kg|g|ml|l|리터|봉지|봉|단|입|개|팩|박스|통|송이|포기|포|묶음|줄|컵|장|판|층)/i;
const ARROW_RE = /(?:->|=>|→|➔|➡|⟶|▶|에서|~|∼|>)/;

/* 품목 이름을 내장 카탈로그(ITEMS) 이름에 맞춘다 — "한우등심" → "한우 등심" */
function canonicalItem(name) {
  const raw = String(name || '').trim();
  const c = raw.replace(/\s+/g, '');
  if (!c) return '';
  const exact = ITEMS.find((it) => it.ko.replace(/\s+/g, '') === c);
  if (exact) return exact.ko;
  const inc = ITEMS.find((it) => { const k = it.ko.replace(/\s+/g, ''); return c.includes(k) || (c.length >= 2 && k.includes(c)); });
  if (inc) return inc.ko;
  return raw.slice(0, 18);
}

export function parseSmartLine(raw) {
  const src = String(raw == null ? '' : raw)
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/\u00A0/g, ' ')
    .trim();
  if (!src || src.length > 160) return null;

  let work = src;
  /* ① 1+1 같은 행사 문구 */
  const plus = work.match(PROMO_NUM);
  const plusPromo = plus ? plus[0].replace(/\s/g, '') : '';
  work = work.replace(PROMO_NUM, ' ');
  /* ② 특가·세일 같은 낱말 (가격 계산에는 쓰지 않는다) */
  for (const w of PROMO_WORDS) {
    if (work.includes(w)) work = work.split(w).join(' ');
  }
  /* ③ 규격/단위 — "100g" "1봉" "500g" "1L" "2단" … */
  let spec = '';
  const sm = work.match(SPEC_RE);
  if (sm) {
    spec = sm[0].replace(/\s+/g, '');
    work = work.replace(sm[0], ' ');
  }
  /* ④ 가격 숫자 — '원'이 붙었거나 3자리 이상(콤마 포함)만 가격으로 본다 */
  const prices = [];
  const pr = /(\d{1,3}(?:,\d{3})+|\d+)\s*원?/g;
  let m;
  while ((m = pr.exec(work))) {
    const numStr = m[1];
    const won = /원/.test(m[0]);
    const after = work.slice(m.index + m[0].length);
    if (/^\s*%/.test(after)) continue;               /* 10% 같은 할인율은 가격이 아니다 */
    if (!won && numStr.replace(/\D/g, '').length < 3) continue;   /* 원 없는 한·두자리 숫자는 가격이 아니다 */
    const val = Number(numStr.replace(/,/g, ''));
    if (!isFinite(val) || val <= 0 || val > 99999999) continue;
    prices.push({ val, index: m.index, end: m.index + m[0].length, won });
  }
  if (!prices.length) return null;

  /* ⑤ 품목명 = 첫 가격 앞의 글자 (규격·행사문구는 이미 빠진 상태) */
  const prefix = work.slice(0, prices[0].index);
  const itemRaw = prefix.replace(/^[\s,·\/\-–—:;]+/, '').replace(/[\s,·\/\-–—:;>→]+$/, '').replace(/\s+/g, ' ').trim();
  if (!itemRaw) return null;

  /* ⑥ 정상가 / 판매가 — 화살표(>, ->, →, 에서)가 있으면 왼쪽=정상가, 오른쪽=판매가. 없으면 큰 수가 정상가 */
  let orig = 0, sale = 0;
  if (prices.length >= 2) {
    const between = work.slice(prices[0].end, prices[1].index);
    if (ARROW_RE.test(between)) { orig = prices[0].val; sale = prices[1].val; }
    else if (prices[0].val >= prices[1].val) { orig = prices[0].val; sale = prices[1].val; }
    else { orig = prices[1].val; sale = prices[0].val; }
  } else {
    sale = prices[0].val; orig = 0;
  }
  if (orig === sale) orig = 0;   /* 같은 값이면 할인 아님 */
  const pct = (orig > sale && sale > 0) ? Math.max(1, Math.min(100, Math.round(((orig - sale) / orig) * 100))) : 0;

  const item = canonicalItem(itemRaw);
  if (!item) return null;
  return { item, spec, orig, sale, pct, note: plusPromo || '' };
}

/* ══════════════════════════════════════════════════════════════════════
 * v3.7.5 · 추천 후보 사진 (내장 실사 → 위키미디어 → 부족하면 AI 생성)
 * ==================================================================== */
let candSeq = 0;
let candList = [];
const SRC_TXT = { bundled: '내장 실사', wikimedia: '위키미디어', ai: 'AI 생성' };

function bundledCandidate(itemKo) {
  const c = String(itemKo || '').replace(/\s+/g, '');
  if (!c) return null;
  const it = ITEMS.find((x) => x.ko.replace(/\s+/g, '') === c)
    || ITEMS.find((x) => { const k = x.ko.replace(/\s+/g, ''); return c.includes(k) || (c.length >= 2 && k.includes(c)); });
  if (!it) return null;
  const url = `photos/${it.id}.jpg`;
  return { title: it.ko, url, thumb: url, source: 'bundled' };
}

function aiCandidate(itemKo) {
  try {
    const url = vividImageUrl(itemKo, { seed: Math.floor(Math.random() * 900000) + 1000 });
    return { title: `AI 생성 · ${itemKo}`, url, thumb: url, source: 'ai' };
  } catch (e) { return null; }
}

function markCandOn(index) {
  const grid = $('aiPhotoCandsGrid');
  if (!grid) return;
  grid.querySelectorAll('.apc-card').forEach((b) => b.classList.toggle('on', b.dataset.idx === String(index)));
}

async function applyCand(c, btn) {
  const api = window.__mpstudio;
  if (!api || typeof api.applyCandidate !== 'function') return false;
  const ok = await api.applyCandidate(c);
  if (ok) {
    const i = candList.indexOf(c);
    if (i >= 0) markCandOn(i);
    if (api.toast) api.toast(`사진 적용 · ${c.title || '추천 사진'}`);
  }
  return ok;
}

function renderCandCard(c, idx) {
  const grid = $('aiPhotoCandsGrid');
  if (!grid) return null;
  const b = el('button', 'apc-card');
  b.type = 'button';
  b.dataset.idx = String(idx);
  b.dataset.src = c.source || '';
  b.title = `${c.title || '사진'} — 눌러서 POP 사진으로`;
  const im = document.createElement('img');
  im.src = c.thumb || c.url;
  im.alt = c.title || '추천 사진';
  im.loading = 'eager';   /* 후보는 4~6장뿐 — 화면 밖이어도 미리 받아 두어 누를 때 바로 적용 */
  im.referrerPolicy = 'no-referrer';
  im.addEventListener('error', () => {
    if (!im.parentNode) return;
    const ph = el('div', 'apc-ph', '⚠ 불러오기 실패');
    im.parentNode.replaceChild(ph, im);
  });
  b.appendChild(im);
  b.appendChild(el('span', 'src ' + (c.source || ''), SRC_TXT[c.source] || '사진'));
  b.appendChild(el('b', '', c.title || '사진'));
  b.addEventListener('click', () => { applyCand(c, b); });
  grid.appendChild(b);
  return b;
}

/* [품목] 추천 사진 4~6장 — auto:true 면 1순위를 POP 사진으로 자동 반영 */
async function refreshCandidates(itemKo, opts = {}) {
  const seq = ++candSeq;
  const box = $('aiPhotoCands');
  const grid = $('aiPhotoCandsGrid');
  const title = $('aiPhotoCandsTitle');
  const hint = $('aiPhotoCandsHint');
  if (!box || !grid) return [];
  candList = [];
  grid.innerHTML = '';
  box.hidden = false;
  if (title) title.textContent = `[${itemKo}] 추천 사진`;
  if (hint) hint.textContent = '사진을 찾는 중…';

  const add = (c) => {
    if (!c || seq !== candSeq) return;
    const i = candList.length;
    candList.push(c);
    renderCandCard(c, i);
    if (hint) hint.textContent = `${candList.length}장 · 눌러서 바로 POP 사진으로 교체`;
  };

  /* ① 내장 실사(있으면) 바로 */
  const b = bundledCandidate(itemKo);
  if (b) add(b);

  /* ② 위키미디어 실사 (실제 네트워크 · CORS 통과) */
  let wiki = [];
  try { wiki = await searchCommonsCandidates(itemKo, Math.max(2, 6 - candList.length)); } catch (e) { wiki = []; }
  if (seq !== candSeq) return candList;
  wiki.forEach(add);

  /* ③ 자동 적용 — 1순위(내장 실사 우선, 없으면 위키 첫 장) */
  if (opts.auto && candList.length) {
    const first = candList[0];
    const api = window.__mpstudio;
    const cur = (api && api.photoInfo) ? api.photoInfo() : null;
    const sameUrl = cur && (String(cur.url || '') === String(first.url || '') || String(cur.url || '').endsWith('photos/' + (first.url || '').split('/').pop()));
    const sameLabel = cur && cur.label === (first.title || '');
    if (!sameUrl && !sameLabel) await applyCand(first, null);
    else markCandOn(0);
  }

  /* ④ 4장이 안 되면 Pollinations AI(무료 · 키 0)로 채운다 */
  if (seq === candSeq && candList.length < 4) {
    const need = Math.min(2, 4 - candList.length);
    for (let k = 0; k < need; k++) add(aiCandidate(itemKo));
  }
  if (hint && seq === candSeq) {
    hint.textContent = candList.length >= 4
      ? `${candList.length}장 · 눌러서 바로 POP 사진으로 교체`
      : (candList.length ? `${candList.length}장 찾음 · 눌러서 바로 POP 사진으로 교체` : '사진을 찾지 못했습니다. 아래 🔍 실시간 상품 찾기 · 📎 사진 업로드 · Ctrl+V 를 써 보세요.');
  }
  return candList;
}

/* ══════════════════════════════════════════════════════════════════════
 * v3.7.6 · POP 안 사진 클릭 → 플로팅 「AI 추천 사진」 팝오버용 후보 4~6장
 *   v3.7.5 refreshCandidates 와 같은 로직(① 내장 실사 → ② 위키미디어 Commons REST CORS * → ④ 부족하면 AI 2장)을
 *   화면 패널과 무관하게 목록으로 돌려준다. 서버 0 · 키 0.
 * ==================================================================== */
export async function fetchSmartCandidates(itemKo) {
  const q = String(itemKo || '').trim() || '상품';
  const list = [];
  const seen = new Set();
  const push = (c) => {
    if (!c || !c.url) return;
    if (seen.has(c.url)) return;
    seen.add(c.url);
    list.push(c);
  };
  /* ① 내장 실사(있으면) 바로 */
  push(bundledCandidate(q));
  /* ② 위키미디어 실사 */
  let wiki = [];
  try { wiki = await searchCommonsCandidates(q, Math.max(2, 6 - list.length)); } catch (e) { wiki = []; }
  wiki.forEach(push);
  /* ③ 4장이 안 되면 Pollinations AI(무료 · 키 0)로 채운다 */
  if (list.length < 4) {
    const need = Math.min(2, 4 - list.length);
    for (let k = 0; k < need; k++) push(aiCandidate(q));
  }
  return list;
}

/* ══════════════════════════════════════════════════════════════════════
 * v3.7.5 · 캡틴 AI 통합 탭 3개
 *   line  = 💬 한 줄 제작 · 사진 찾기 (기본)
 *   blank = 🎨 무지틀 AI 배경 (commercial/blank-ai.js — 무지틀 고르면 자동으로 이 탭)
 *   parse = 📋 AI 일괄 정리 (commercial/ai-studio.js)
 * ==================================================================== */
const AI_TABS = ['line', 'blank', 'parse'];
const BLANK_IDS = ['blankwhite', 'blankcream', 'blankyellow', 'blankboard', 'blankgrid'];
let aiTab = 'line';

function isBlankTemplateNow() {
  try {
    const p = window.__mpstudio && window.__mpstudio.getPop ? window.__mpstudio.getPop() : null;
    return !!(p && BLANK_IDS.includes(p.templateId));
  } catch (e) { return false; }
}

export function setAiTab(tab) {
  aiTab = AI_TABS.includes(tab) ? tab : 'line';
  const host = $('aiAgentPanel');
  if (host) host.dataset.aiTab = aiTab;
  document.querySelectorAll('#aiTabs .ai-tab').forEach((b) => {
    const on = b.dataset.aitab === aiTab;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
  const line = $('aiPaneLine');
  const parse = $('aiParsePanel');
  const hint = $('aiBlankHint');
  if (line) line.hidden = aiTab !== 'line';
  if (parse) parse.hidden = aiTab !== 'parse';
  if (hint) hint.hidden = !(aiTab === 'blank' && !isBlankTemplateNow());
  try { syncBlankAiPanel(); } catch (e) { /* 무시 */ }
  return aiTab;
}

/* 무지틀 템플릿을 고르면 「무지틀 AI 배경」 탭을 저절로 열고, 일반 틀을 고르면 「한 줄 제작」으로 돌아온다 */
function syncTabToTemplate() {
  if (!wired) return;
  const blank = isBlankTemplateNow();
  if (blank && aiTab !== 'blank') setAiTab('blank');
  else if (!blank && aiTab === 'blank') setAiTab('line');
}

/* ── 로그인 상태 ─────────────────────────────────────────── */
function syncGate() {
  const has = !!token();
  const gate = $('aiAgentGate');
  const body = $('aiAgentBody');
  const who = $('aiAgentWho');
  if (gate) gate.hidden = has;
  /* v3.7.5 — 한 줄 가격 입력·추천 사진은 로그인 없이도 0원 로컬 동작하므로 입력칸은 항상 보인다 */
  if (body) body.hidden = false;
  if (who) {
    if (!has) who.textContent = '한 줄 입력 · 무료';
    else {
      const s = (window.__mpstudio && window.__mpstudio.snapshot) ? window.__mpstudio.snapshot() : null;
      const g = (window.__mpsGate && window.__mpsGate.state) ? window.__mpsGate.state() : null;
      who.textContent = (s && s.mart) ? (s.mart + (g && g.vip ? ' · 승인 마트' : '')) : (g && g.vip ? '승인 마트' : '');
    }
  }
}

/* ── 화면에 한 줄 추가 ───────────────────────────────────── */
function appendUser(text) {
  const log = $('aiAgentLog');
  if (!log) return;
  const row = el('div', 'ai-agent-item user');
  row.appendChild(el('span', 'ai-agent-role', '나'));
  row.appendChild(el('div', 'ai-agent-bubble', text));
  log.appendChild(row);
  log.scrollTop = log.scrollHeight;
}

function appendPending() {
  const log = $('aiAgentLog');
  if (!log) return null;
  const row = el('div', 'ai-agent-item bot pending');
  row.appendChild(el('span', 'ai-agent-role', '🤖'));
  row.appendChild(el('div', 'ai-agent-bubble', '생각 중…'));
  log.appendChild(row);
  log.scrollTop = log.scrollHeight;
  return row;
}

function appendBot({ reply, engine, model, provider, chips, snapshot, note }) {
  const log = $('aiAgentLog');
  if (!log) return;
  const row = el('div', 'ai-agent-item bot');
  row.appendChild(el('span', 'ai-agent-role', '🤖'));

  const col = el('div', 'ai-agent-col');
  const meta = el('div', 'ai-agent-meta');
  const isAi = engine === 'ai';
  const isLocal = engine === 'local';
  const badge = el('span', 'ai-agent-engine ' + (isAi ? 'ai' : (isLocal ? 'local' : 'rule')),
    isAi ? ('AI · ' + (model || provider || 'AI')) : (isLocal ? '⚡ 한 줄 파싱' : '규칙 엔진'));
  meta.appendChild(badge);
  col.appendChild(meta);

  if (reply) col.appendChild(el('div', 'ai-agent-bubble', reply));
  if (note) col.appendChild(el('div', 'ai-agent-note', note));

  if (chips && chips.length) {
    const box = el('div', 'ai-agent-chips');
    chips.forEach((c) => {
      const chip = el('span', 'ai-agent-chip' + (c.ok === false ? ' fail' : ''), c.label);
      if (c.detail) chip.title = c.detail;
      box.appendChild(chip);
    });
    col.appendChild(box);
  }

  if (snapshot) {
    const undo = el('button', 'btn btn-sm btn-ghost ai-agent-undo', '↩ 되돌리기');
    undo.type = 'button';
    undo.dataset.undo = '1';
    undo.addEventListener('click', async () => {
      undo.disabled = true;
      const api = window.__mpstudio;
      if (api && api.agentRestore) {
        await api.agentRestore(snapshot);
        undo.textContent = '↩ 되돌렸습니다';
        const n = el('div', 'ai-agent-note', '실행 전 상태로 되돌렸습니다.');
        col.appendChild(n);
        if (api.toast) api.toast('AI 에이전트 실행 전 상태로 되돌렸습니다.');
      }
    });
    col.appendChild(undo);
  }
  row.appendChild(col);
  log.appendChild(row);
  log.scrollTop = log.scrollHeight;
}

/* ── 액션 실행기 ─────────────────────────────────────────── */
function patchFromAction(a) {
  const p = {};
  ['item', 'spec', 'badge'].forEach((k) => { if (a[k] != null && a[k] !== '') p[k] = String(a[k]); });
  if (a.sub != null && a.sub !== '') p.note = String(a.sub);
  if (a.origin != null && a.origin !== '') p.origin = String(a.origin);
  if (a.orig != null && Number(a.orig) > 0) p.orig = Number(a.orig);
  if (a.sale != null && Number(a.sale) >= 0) p.sale = Number(a.sale);
  return p;
}

async function execAction(a) {
  const api = window.__mpstudio;
  const type = a && a.type;
  if (!api || !api.agent) return { label: type + ' (실행기 없음)', ok: false };
  switch (type) {
    case 'set_pop': {
      const patch = patchFromAction(a);
      const ok = await api.agent.patchPop(patch);
      const bits = [patch.item, patch.spec, patch.sale != null ? Number(patch.sale).toLocaleString('ko-KR') + '원' : '', patch.badge].filter(Boolean).join(' · ');
      return { label: '팝 반영' + (bits ? ' · ' + bits : ''), ok };
    }
    case 'update_fields': {
      const f = (a.fields && typeof a.fields === 'object') ? a.fields : {};
      let ok = true;
      if (f.template) ok = api.setTemplate(f.template) && ok;
      const patch = patchFromAction(f);
      if (Object.keys(patch).length) ok = (await api.agent.patchPop(patch)) && ok;
      const names = Object.keys(f).map((k) => ({ item: '상품명', spec: '규격', orig: '정상가', sale: '할인가', badge: '배지', sub: '문구', origin: '원산지', template: '틀' }[k] || k));
      return { label: '필드 수정 · ' + names.join(', '), ok };
    }
    case 'set_template': {
      const ok = api.setTemplate(a.template);
      return { label: '틀 변경 · ' + templateName(a.template), ok };
    }
    case 'add_sticker': {
      const st = api.addSticker(a.sticker);
      return { label: '스티커 추가 · ' + stickerName(a.sticker), ok: !!st };
    }
    case 'remove_sticker': {
      const ok = api.agent.removeSticker(a.sticker);
      return { label: '스티커 삭제 · ' + stickerName(a.sticker), ok };
    }
    case 'clear_stickers': {
      api.clearStickers();
      return { label: '스티커 전체 지우기', ok: true };
    }
    case 'adjust_price': {
      const ok = api.agent.adjustPrice(a.mode, a.value);
      const what = a.mode === 'percent_off' ? (String(a.value) + '% 할인') : ((a.value > 0 ? '+' : '') + String(a.value) + '원');
      return { label: '가격 조정 · ' + what, ok };
    }
    case 'add_bulk_items': {
      const items = Array.isArray(a.items) ? a.items : [];
      const n = await api.agent.addBulkItems(items);
      return { label: '대량 목록 ' + (n || items.length) + '개 추가', ok: (n || 0) > 0 };
    }
    case 'apply_bulk_discount': {
      const n = await api.agent.applyBulkDiscount(a.percent);
      return { label: '대량 전체 ' + String(a.percent) + '% 추가 할인' + (n ? ' · ' + n + '개' : ''), ok: n > 0 };
    }
    case 'set_layout': {
      const ok = api.agent.setLayout(a.split);
      return { label: 'A4 ' + String(a.split) + '분할', ok };
    }
    case 'trigger_export': {
      const k = String(a.kind || 'png');
      const ok = await api.agent.triggerExport(k);
      return { label: '내보내기 · ' + k.toUpperCase(), ok };
    }
    case 'open_excel_upload': {
      const ok = api.agent.openExcel();
      return { label: '엑셀 업로드 화면 열기', ok };
    }
    case 'undo': {
      const ok = await api.agent.undo();
      return { label: '직전 상태로 되돌리기', ok };
    }
    case 'reset_pop': {
      const ok = api.agent.resetPop();
      return { label: '처음 상태로', ok };
    }
    case 'ask_clarification': {
      return { label: '확인 질문', ok: true };
    }
    case 'generate_blank_image': {
      const stName = { photo: '실사', illustration: '일러스트', background: '배경만', minimal: '미니멀' }[a.style] || '일러스트';
      generateBlankImage(a.prompt || '', a.style || 'illustration');
      return { label: '무지틀 AI 이미지 생성 · ' + stName + (a.prompt ? ' · ' + String(a.prompt).slice(0, 30) : ''), ok: true };
    }
    default:
      return { label: String(type), ok: false };
  }
}

function buildContext() {
  const api = window.__mpstudio;
  let pop = null;
  try { pop = api && api.getPop ? api.getPop() : null; } catch (e) { pop = null; }
  const cur = pop ? {
    template: pop.templateId, item: pop.item, spec: pop.spec, orig: pop.orig, sale: pop.sale,
    badge: pop.badge, note: pop.note, stickers: Array.isArray(pop.stickers) ? pop.stickers.map((s) => s.id) : [],
  } : null;
  let mart = '';
  try { mart = (api.snapshot && api.snapshot().mart) || ''; } catch (e) { mart = ''; }
  let bulk_count = 0;
  try { bulk_count = (api.agent && api.agent.bulkCount) ? api.agent.bulkCount() : 0; } catch (e) { bulk_count = 0; }
  return {
    current_pop: cur,
    bulk_count,
    mart,
    available_templates: allTemplates().map((t) => ({ id: t.id, name: t.name })),
    available_stickers: Object.values(STICKER_MAP).map((s) => ({ id: s.id, name: s.name })),
  };
}

/* v3.7.5 · 한 줄 입력 로컬 실행 — 품목·규격·가격 반영 + 추천 사진 자동 매칭 (서버 0 · 로그인 0) */
async function runLocalLine(message, parsed) {
  const api = window.__mpstudio;
  const input = $('aiAgentInput');
  const btn = $('aiAgentSend');
  sending = true;
  if (btn) btn.disabled = true;
  if (input) input.value = '';
  appendUser(message);
  let snap = null;
  try { snap = api && api.agentSnapshot ? api.agentSnapshot() : null; } catch (e) { snap = null; }
  try {
    const preset = ITEMS.find((x) => x.ko === parsed.item);
    const spec = parsed.spec || (preset ? preset.spec : '');
    const patch = { item: parsed.item, spec, orig: parsed.orig, sale: parsed.sale };
    if (parsed.note) patch.note = parsed.note;
    if (snap && api.agentPushUndo) api.agentPushUndo(snap);
    const ok = await api.agent.patchPop(patch);
    const chips = [
      { label: '품목 · ' + parsed.item, ok: true },
      { label: '규격 · ' + (spec || '—'), ok: true },
      { label: '정상가 · ' + (parsed.orig ? fmtWon(parsed.orig) : '—'), ok: !!parsed.orig },
      { label: '판매가 · ' + fmtWon(parsed.sale), ok: true },
      { label: '할인율 · ' + (parsed.pct ? parsed.pct + '%' : '—'), ok: !!parsed.pct },
    ];
    if (parsed.note) chips.push({ label: '한 줄 문구 · ' + parsed.note, ok: true });
    appendBot({
      reply: `“${message}” → 품목·규격·가격을 POP에 바로 넣었습니다. 아래 [${parsed.item}] 추천 사진에서 눌러 사진을 바꿀 수 있어요.`,
      engine: 'local', chips, snapshot: ok ? snap : null,
    });
    await refreshCandidates(parsed.item, { auto: true });
  } catch (e) {
    appendBot({ reply: '한 줄 입력을 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.', engine: 'rule', model: '', provider: '' });
  } finally {
    sending = false;
    if (btn) btn.disabled = false;
  }
}

async function send(raw) {
  const message = String(raw == null ? ($('aiAgentInput') ? $('aiAgentInput').value : '') : raw).trim().slice(0, 500);
  if (!message || sending) return;
  const has = !!token();
  const parsed = parseSmartLine(message);
  /* 틀·배지·스티커 같은 말 명령은 로그인 후 서버 AI 로. 그 밖의 한 줄 가격 입력은 로그인 없이 로컬로 바로 */
  const agentVerb = /(틀|배지|스티커|분할|뽑아|지워|지우|삭제|초특가|추가\s*할인|할인율|바꿔|변경|글자|폰트|배경|리셋|처음부터|되돌|취소|늘려|줄여)/.test(message);
  if (parsed && !(has && agentVerb)) {
    await runLocalLine(message, parsed);
    return;
  }
  if (!has) {
    const input = $('aiAgentInput');
    if (input) input.value = '';
    appendUser(message);
    appendBot({
      reply: '한 줄 가격 입력은 지금도 됩니다. 예: “삼겹살100g 2990원>1980원” · “사과 1봉 8900원 -> 5900원”. 틀 변경·스티커·할인 같은 말 명령은 로그인 후에 쓸 수 있어요.',
      engine: 'rule', model: '', provider: '',
    });
    syncGate();
    return;
  }
  const input = $('aiAgentInput');
  const btn = $('aiAgentSend');
  sending = true;
  if (btn) btn.disabled = true;
  if (input) input.value = '';
  appendUser(message);
  const pending = appendPending();

  const api = window.__mpstudio;
  let snap = null;
  try { snap = api && api.agentSnapshot ? api.agentSnapshot() : null; } catch (e) { snap = null; }

  try {
    const res = await fetch(API + '/api/martpop/ai/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
      cache: 'no-store',
      body: JSON.stringify({ message, context: buildContext(), history: history.slice(-HISTORY_TURNS * 2) }),
    });
    let data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (pending && pending.parentNode) pending.remove();

    if (res.status === 401) {
      appendBot({ reply: '로그인이 풀렸습니다. 다시 로그인한 뒤 AI 에이전트를 사용해 주세요.', engine: 'rule', model: '', provider: '' });
      syncGate();
      return;
    }
    if (!res.ok || !data || data.ok !== true) {
      appendBot({ reply: (data && data.error) || '명령을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.', engine: 'rule', model: '', provider: '' });
      return;
    }

    const actions = Array.isArray(data.actions) ? data.actions : [];
    const chips = [];
    let changed = false;
    /* 되돌리기(undo)만 있는 명령은 이번 턴 스냅샷을 쌓지 않는다 — 직전 턴 스냅샷을 꺼내 복원한다 */
    const onlyUndo = actions.length === 1 && actions[0] && actions[0].type === 'undo';
    if (snap && api.agentPushUndo && !onlyUndo) api.agentPushUndo(snap);
    for (const a of actions) {
      try {
        const r = await execAction(a);
        chips.push(r);
        if (a && a.type !== 'ask_clarification' && r.ok !== false) changed = true;
      } catch (e) {
        chips.push({ label: (a && a.type ? a.type : '액션') + ' 실패', ok: false, detail: (e && e.message) || String(e) });
      }
    }

    appendBot({
      reply: String(data.reply || '').slice(0, 600),
      engine: String(data.engine || 'rule'),
      model: String(data.model || ''),
      provider: String(data.provider || ''),
      chips,
      snapshot: (changed && !onlyUndo) ? snap : null,
      note: actions.length === 0 && data.reply ? '' : '',
    });

    history.push({ role: 'user', content: message });
    history.push({ role: 'assistant', content: (String(data.reply || '') + ' ' + chips.map((c) => c.label).join(', ')).trim().slice(0, 600) });
    if (history.length > HISTORY_TURNS * 2) history = history.slice(-HISTORY_TURNS * 2);
  } catch (e) {
    if (pending && pending.parentNode) pending.remove();
    appendBot({ reply: '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', engine: 'rule', model: '', provider: '' });
  } finally {
    sending = false;
    if (btn) btn.disabled = false;
    if (input) input.focus();
  }
}

function wire() {
  if (wired) return;
  wired = true;
  $('aiAgentSend')?.addEventListener('click', () => send());
  $('aiAgentInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  $('aiAgentQuick')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-q]') : null;
    if (!b) return;
    const input = $('aiAgentInput');
    if (input) input.value = b.dataset.q || '';
    send();
  });
  $('aiAgentLoginBtn')?.addEventListener('click', () => {
    if (typeof window.__mpOpenAuth === 'function') window.__mpOpenAuth('signup');
  });
  /* v3.7.5 — 통합 탭 3개 전환 */
  $('aiTabs')?.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-aitab]') : null;
    if (b) setAiTab(b.dataset.aitab);
  });
  $('aiBlankPickBtn')?.addEventListener('click', () => {
    const api = window.__mpstudio;
    if (api && api.setTemplate) api.setTemplate('blankwhite');
    setAiTab('blank');
  });
  window.addEventListener('mps:pop-changed', syncTabToTemplate);
  window.__mpAiTabs = { set: setAiTab, get: () => aiTab };
  ['mps:booted', 'mps:auth', 'mps:account-entered'].forEach((ev) => window.addEventListener(ev, () => setTimeout(syncGate, 60)));
  window.addEventListener('mps:signout', () => {
    history = [];
    const log = $('aiAgentLog');
    if (log) log.textContent = '';
    syncGate();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncGate(); });
}

export function initAiAgent() {
  wire();
  syncGate();
  setAiTab('line');
  setTimeout(syncGate, 1200);
}

/* 검수·자동화용 (E2E 에서 파서 단독 확인) */
export const __smartLine = { parse: parseSmartLine, candidates: refreshCandidates };
