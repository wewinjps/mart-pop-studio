/* ============================================================
 * 마트팝 프로 — 🤖 AI 에이전트 (말로 시키면 바로 실행) · v3.3
 *
 *  · POST /api/martpop/ai/agent  (계정/VIP 토큰 필수)
 *      body: { message, context:{ current_pop, bulk_count, mart, available_templates(52), available_stickers(43) }, history(최대 6턴) }
 *      resp: { ok, engine:"ai"|"rule", model, provider, reply, actions:[...] }
 *  · 서버가 allowlist 로 검증·정제한 16종 액션만 실행한다:
 *      set_pop · update_fields · set_template · add_sticker · remove_sticker · clear_stickers ·
 *      adjust_price · add_bulk_items · apply_bulk_discount · set_layout · trigger_export ·
 *      open_excel_upload · undo · reset_pop · ask_clarification · generate_blank_image
 *  · 실행 전 스냅샷을 저장하고 [되돌리기] 한 번으로 복원한다.
 *  · 응답·입력·액션 칩은 전부 textContent 로만 그린다(XSS 0).
 *  · 비로그인: 안내 카드 + 로그인/가입 유도(입력 잠금).
 * ============================================================ */
import { allTemplates } from '../registry.js';
import { STICKER_MAP } from '../stickers.js';
import { generateBlankImage } from './blank-ai.js';

/* 2026-12-30 임시 백엔드(Railway Trial·0원) — 2027-01-01 Render 복귀 시 원복: https://donjul-api.onrender.com */
const API = 'https://donjul-scanner-api-production-2cbc4933.up.railway.app';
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

function templateName(id) {
  const t = allTemplates().find((x) => x.id === id);
  return t ? t.name : id;
}
function stickerName(id) {
  return (STICKER_MAP[id] && STICKER_MAP[id].name) || id;
}

/* ── 로그인 상태 ─────────────────────────────────────────── */
function syncGate() {
  const has = !!token();
  const gate = $('aiAgentGate');
  const body = $('aiAgentBody');
  const who = $('aiAgentWho');
  if (gate) gate.hidden = has;
  if (body) body.hidden = !has;
  if (who) {
    if (!has) who.textContent = '로그인 필요';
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
  const badge = el('span', 'ai-agent-engine ' + (isAi ? 'ai' : 'rule'),
    isAi ? ('AI · ' + (model || provider || 'AI')) : '규칙 엔진');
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

async function send(raw) {
  const message = String(raw == null ? ($('aiAgentInput') ? $('aiAgentInput').value : '') : raw).trim().slice(0, 500);
  if (!message || sending) return;
  if (!token()) {
    syncGate();
    if (typeof window.__mpOpenAuth === 'function') window.__mpOpenAuth('login');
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
    if (input && token()) { input.value = b.dataset.q || ''; send(); }
    else { input.value = b.dataset.q || ''; send(); }
  });
  $('aiAgentLoginBtn')?.addEventListener('click', () => {
    if (typeof window.__mpOpenAuth === 'function') window.__mpOpenAuth('signup');
  });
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
  setTimeout(syncGate, 1200);
}
