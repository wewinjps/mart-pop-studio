/* ============================================================
 * 마트팝 프로 — AI 실무 도구 (2026-12-17 · #46445)
 *
 * ① AI POP 카피 — 품목·가격·분위기로 배지/제목/한 줄 문구 여러 안
 * ② AI 품목 파서 — 카톡·메모장 텍스트를 품목·규격·가격으로 쪼개기
 * ③ AI 디자인 — 품목 성격에 맞는 틀·배색·배지 추천
 *
 * 부르는 곳: donjul-api /api/martpop/ai/* (계정 로그인 필요·계정별 한도)
 *   키는 서버에만 있고, 서버가 무료 모델 사슬 → 규칙 폴백 순으로 답한다.
 *   응답의 engine 이 "rule" 이면 AI가 아니라 규칙 엔진이 만든 것이라고 화면에 밝힌다.
 * ============================================================ */
/* 2026-12-30 임시 백엔드(Railway Trial·0원) — 2027-01-01 Render 복귀 시 원복: https://donjul-api.onrender.com */
const API = 'https://donjul-scanner-api-production-2cbc4933.up.railway.app';
const token = () => { try { return localStorage.getItem('mps.token') || ''; } catch { return ''; } };
const qs = (s) => document.querySelector(s);
const toast = (m) => { const b = window.__mpstudio; if (b && b.toast) b.toast(m); };
const lang = () => { try { return (localStorage.getItem('mps.lang') || document.documentElement.lang || 'ko').slice(0, 2); } catch { return 'ko'; } };

async function api(path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token()) headers.Authorization = 'Bearer ' + token();
  const res = await fetch(API + path, { method: 'POST', headers, cache: 'no-store', body: JSON.stringify(body || {}) });
  let data = {};
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

function signInNote(text) {
  const box = document.createElement('div');
  box.className = 'ai-signin';
  box.appendChild(document.createTextNode(text + ' '));
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = '3개월 무료로 시작';
  b.addEventListener('click', () => {
    if (typeof window.__mpOpenAuth === 'function') window.__mpOpenAuth('signup');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  box.appendChild(b);
  return box;
}

function engineTag(data) {
  const i = document.createElement('i');
  const ai = data && data.engine === 'ai';
  i.className = 'ai-engine' + (ai ? ' ai' : '');
  i.textContent = ai ? ('AI · ' + (data.model || '무료 모델')) : '규칙 엔진(무료 키 한도 시)';
  return i;
}

function currentPop() {
  const b = window.__mpstudio;
  return b && b.getPop ? b.getPop() : null;
}

/* ── ① 카피 ─────────────────────────────────────────────── */
async function runCopy() {
  if (!gateCheck('AI 문구 추천')) return;
  const btn = qs('#btnAiVariants');
  const box = qs('#aiCopyResults');
  if (!box) return;
  if (!token()) { box.textContent = ''; box.appendChild(signInNote('AI 카피는 로그인한 계정에서 씁니다.')); return; }
  const pop = currentPop();
  if (!pop) { toast('작업실에서 품목을 먼저 골라 주세요.'); return; }
  const mood = (qs('#aiMood') && qs('#aiMood').value) || '짧고 굵게 전단처럼';
  if (btn) { btn.disabled = true; btn.textContent = 'AI가 쓰는 중…'; }
  box.textContent = '';
  const wait = document.createElement('p'); wait.className = 'save-note'; wait.textContent = '무료 AI가 여러 안을 만들고 있습니다…';
  box.appendChild(wait);
  try {
    const r = await api('/api/martpop/ai/copy', {
      mart: (window.__mpstudio.snapshot() || {}).mart || '행복마트',
      item: pop.item, spec: pop.spec, orig: pop.orig, sale: pop.sale, mood, lang: lang(), count: 4,
    });
    box.textContent = '';
    if (!r.data || !r.data.ok) {
      box.appendChild(document.createTextNode((r.data && r.data.error) || 'AI에 닿지 못했습니다. 잠시 뒤 다시 시도해 주세요.'));
      return;
    }
    box.appendChild(engineTag(r.data));
    (r.data.variants || []).forEach((v, idx) => {
      const card = document.createElement('div');
      card.className = 'ai-copy-card';
      const b = document.createElement('b'); b.textContent = v.badge || '특가';
      const t = document.createElement('div'); t.className = 'tt'; t.textContent = v.title || pop.item;
      const s = document.createElement('div'); s.className = 'sb'; s.textContent = v.sub || '';
      const meta = document.createElement('div'); meta.className = 'mt';
      meta.textContent = (v.tone ? v.tone + ' 각도' : '') + ' · ' + (idx + 1) + '안';
      const use = document.createElement('button'); use.type = 'button'; use.textContent = '이 문구 적용';
      use.addEventListener('click', () => {
        const b2 = window.__mpstudio;
        if (b2 && b2.applyAiCopy) { b2.applyAiCopy({ badge: v.badge, sub: v.sub }); b2.toast('문구를 적용했습니다.'); }
      });
      card.appendChild(b); card.appendChild(t); card.appendChild(s); card.appendChild(meta); card.appendChild(use);
      box.appendChild(card);
    });
  } catch (e) {
    box.textContent = '';
    box.appendChild(document.createTextNode('AI에 닿지 못했습니다. 네트워크를 확인해 주세요.'));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🤖 AI 카피 4안'; }
  }
}

/* ── ② 품목 파서 ───────────────────────────────────────── */
let parsed = [];

function renderParsed() {
  const box = qs('#aiParseResult');
  if (!box) return;
  box.textContent = '';
  if (!parsed.length) return;
  const bar = document.createElement('div');
  bar.className = 'ai-parse-bar';
  const all = document.createElement('button');
  all.type = 'button'; all.textContent = '내 품목에 모두 담기(' + parsed.length + ')';
  all.addEventListener('click', () => {
    const b = window.__mpstudio;
    parsed.forEach((it) => b && b.rememberItem && b.rememberItem(it));
    toast(parsed.length + '개 품목을 내 품목 목록에 담았습니다.');
  });
  bar.appendChild(all);
  box.appendChild(bar);

  const table = document.createElement('div');
  table.className = 'ai-parse-table';
  parsed.forEach((it) => {
    const row = document.createElement('div');
    row.className = 'ai-parse-row';
    const nm = document.createElement('b'); nm.textContent = it.name;
    const sp = document.createElement('span'); sp.textContent = [it.spec, it.category].filter(Boolean).join(' · ');
    const pr = document.createElement('em');
    pr.textContent = (it.orig ? Number(it.orig).toLocaleString('ko-KR') + '→' : '') + (it.sale ? Number(it.sale).toLocaleString('ko-KR') + '원' : '가격 없음');
    const use = document.createElement('button'); use.type = 'button'; use.textContent = '작업실로';
    use.addEventListener('click', async () => {
      const b = window.__mpstudio;
      if (b && b.applyItem) { await b.applyItem(it); b.toast(it.name + '을(를) 넣었습니다.'); }
    });
    row.appendChild(nm); row.appendChild(sp); row.appendChild(pr); row.appendChild(use);
    table.appendChild(row);
  });
  box.appendChild(table);
}

async function runParse() {
  if (!gateCheck('AI 품목 정리')) return;
  const ta = qs('#aiParseText');
  const box = qs('#aiParseResult');
  const btn = qs('#btnAiParse');
  if (!ta || !box) return;
  if (!token()) { box.textContent = ''; box.appendChild(signInNote('AI 품목 정리는 로그인한 계정에서 씁니다.')); return; }
  const text = ta.value.trim();
  if (!text) { toast('카톡·메모 내용을 붙여넣어 주세요.'); return; }
  if (btn) { btn.disabled = true; btn.textContent = 'AI가 나누는 중…'; }
  box.textContent = '';
  try {
    const r = await api('/api/martpop/ai/parse', { text, lang: lang() });
    box.textContent = '';
    if (!r.data || !r.data.ok) {
      box.appendChild(document.createTextNode((r.data && r.data.error) || '품목을 찾지 못했습니다.'));
      return;
    }
    parsed = r.data.items || [];
    box.appendChild(engineTag(r.data));
    renderParsed();
  } catch (e) {
    box.textContent = '';
    box.appendChild(document.createTextNode('AI에 닿지 못했습니다. 잠시 뒤 다시 시도해 주세요.'));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🤖 AI로 품목 쪼개기'; }
  }
}

/* ── ③ 디자인 추천 ─────────────────────────────────────── */
async function runDesign() {
  if (!gateCheck('AI 디자인 추천')) return;
  const box = qs('#aiDesignBox');
  const btn = qs('#btnAiDesign');
  if (!box) return;
  if (!token()) { box.textContent = ''; box.appendChild(signInNote('AI 디자인 추천은 로그인한 계정에서 씁니다.')); return; }
  const pop = currentPop();
  if (!pop) { toast('작업실에서 품목을 먼저 골라 주세요.'); return; }
  if (btn) { btn.disabled = true; btn.textContent = 'AI가 고르는 중…'; }
  box.textContent = '';
  try {
    const r = await api('/api/martpop/ai/design', { item: pop.item, category: '', mood: (qs('#aiMood') || {}).value || '', lang: lang() });
    box.textContent = '';
    if (!r.data || !r.data.ok) { box.appendChild(document.createTextNode((r.data && r.data.error) || '추천을 받지 못했습니다.')); return; }
    const d = r.data;
    box.appendChild(engineTag(d));
    const card = document.createElement('div');
    card.className = 'ai-design-card';
    const sw = document.createElement('div'); sw.className = 'sw';
    ['bg', 'accent', 'ink', 'soft'].forEach((k) => {
      const i = document.createElement('i'); i.style.background = (d.palette || {})[k] || '#ddd'; sw.appendChild(i);
    });
    const info = document.createElement('div'); info.className = 'in';
    const tt = document.createElement('b'); tt.textContent = '추천 틀: ' + d.template + ' · 배지: ' + (d.badge || '');
    const rs = document.createElement('span'); rs.textContent = d.reason || d.layout || '';
    info.appendChild(tt); info.appendChild(rs);
    const use = document.createElement('button'); use.type = 'button'; use.textContent = '이 디자인 적용';
    use.addEventListener('click', () => {
      const b = window.__mpstudio;
      if (b && b.applyDesign) { b.applyDesign(d); b.toast('추천 디자인을 적용했습니다.'); }
    });
    card.appendChild(sw); card.appendChild(info); card.appendChild(use);
    box.appendChild(card);
  } catch (e) {
    box.textContent = ''; box.appendChild(document.createTextNode('AI에 닿지 못했습니다.'));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🎨 AI 디자인 추천'; }
  }
}

function boot() {
  qs('#btnAiVariants') && qs('#btnAiVariants').addEventListener('click', runCopy);
  qs('#btnAiParse') && qs('#btnAiParse').addEventListener('click', runParse);
  qs('#btnAiDesign') && qs('#btnAiDesign').addEventListener('click', runDesign);
}

/* 상용화 게이트 — app.js 의 commercialGate(평생무료 회원·관리자 통과, 미리보기 → 가입 안내, 만료 → 유료 전환 안내)를 우선 사용 */
function gateCheck(action) {
  const b = window.__mpstudio;
  if (b && typeof b.gate === 'function') return b.gate(action);
  if (window.__mpsGate && typeof window.__mpsGate.check === 'function') return window.__mpsGate.check(action);
  return true;
}

document.addEventListener('DOMContentLoaded', boot);

export { runCopy, runParse, runDesign };
