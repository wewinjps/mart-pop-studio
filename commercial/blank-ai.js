/* ============================================================
 * 마트팝 프로 — 🎨 무지틀 맞춤 AI 배경·이미지 생성 (v3.3)
 *
 *  · 무지틀 5종(무지 화이트·크림·연노랑·블랙보드·모눈)을 고르면 작업실에 이 패널이 바로 보인다.
 *  · AI 에이전트가 generate_blank_image 를 실행해도 이 패널이 열리고 바로 만들기 시작한다.
 *  · 무료 0원 Pollinations 경로(aigen.js makeAiPhoto · 45초 쿨다운/재시도 안내 rateNotice) 재사용.
 *  · 한글 장면 설명 → subjectEn() + koHints() + 스타일 영어 꼬리말(실사/일러스트/배경만/미니멀).
 *  · 만든 그림은 무지틀 캔버스 맨 아래 배경으로 깔리고, 그 위에 반투명 화이트/다크 그라데이션
 *    오버레이(배경 밝기 0~100%)가 올라가 가격·할인율 글씨가 항상 선명하게 읽힌다.
 *  · 서버·유료 키 0원, 사용자 입력은 textContent 로만 표시(XSS 0).
 * ============================================================ */
import { makeAiPhoto, rateNotice, ImageBlocked } from '../aigen.js';
import { koHints, subjectEn } from '../images.js';

/* 무지틀 5종 — pop.js 의 L_blank* (kind 가 blank* 인 틀) */
export const BLANK_TEMPLATE_IDS = ['blankwhite', 'blankcream', 'blankyellow', 'blankboard', 'blankgrid'];

export const BLANK_STYLES = [
  { id: 'photo', ko: '실사', en: 'photorealistic photograph, natural warm light, shallow depth of field, 50mm lens, crisp sharp focus, rich natural color, high detail, no text, no watermark, no people' },
  { id: 'illustration', ko: '일러스트', en: 'soft watercolor illustration, warm pastel palette, hand-painted paper texture, gentle brush strokes, clean pleasant composition, no text, no watermark, no people' },
  { id: 'background', ko: '배경만', en: 'clean soft-focus background scene only, lots of empty space in the center, gentle bokeh, subtle soft gradient, calm mood, no text, no watermark, no people, no products in the center' },
  { id: 'minimal', ko: '미니멀', en: 'minimalist flat design background, very simple soft shapes, plenty of clean empty space, muted pastel colors, subtle paper grain, no text, no watermark, no people' },
];

const $ = (id) => document.getElementById(id);
const styleOf = (id) => BLANK_STYLES.find((s) => s.id === id) || BLANK_STYLES[0];

let lastPrompt = '';
let lastStyle = 'photo';
let busy = false;
let wired = false;

/* 한글/영어 장면 설명 → 무료 AI 영문 프롬프트 (subjectEn + 힌트 + 스타일 꼬리말) */
export function buildBlankPrompt(text, styleId) {
  const t = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 200);
  const st = styleOf(styleId);
  const hints = koHints(t);
  const subj = subjectEn(t);
  const head = [];
  if (hints) head.push(hints);
  if (subj && !/[가-힣]/.test(subj)) head.push(subj);
  if (/[가-힣]/.test(t)) head.push(t);
  const scene = head.join(', ') || 'fresh grocery market background';
  return `${scene}, ${st.en}`;
}

function setMsg(text, kind) {
  const m = $('blankAiNotice');
  if (!m) return;
  m.className = 'msg' + (text ? ' on ' + (kind || '') : '');
  m.textContent = text || '';
}

function clearRate() {
  const r = $('blankAiRate');
  if (r) r.textContent = '';
}

function syncStyleUi(styleId) {
  const id = styleOf(styleId).id;
  document.querySelectorAll('#blankAiStyles .chip-item').forEach((b) => {
    const on = b.dataset.bstyle === id;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
}

function syncButtons() {
  const has = !!(window.__mpstudio && window.__mpstudio.hasBlankBg && window.__mpstudio.hasBlankBg());
  const rep = $('blankAiReplaceBtn');
  const del = $('blankAiClearBtn');
  if (rep) rep.disabled = !has || busy;
  if (del) del.disabled = !has || busy;
  const op = $('blankAiOpacity');
  const opRow = $('blankAiOpacityRow');
  if (opRow) opRow.style.opacity = has ? '1' : '0.55';
  if (op) op.disabled = !has;
}

function isBlankNow() {
  try {
    const pop = window.__mpstudio && window.__mpstudio.getPop ? window.__mpstudio.getPop() : null;
    return !!(pop && BLANK_TEMPLATE_IDS.includes(pop.templateId));
  } catch (e) { return false; }
}

export function syncBlankAiPanel() {
  const panel = $('blankAiPanel');
  if (!panel) return;
  const show = isBlankNow();
  /* v3.7.5 — 캡틴 AI 통합 패널의 「무지틀 AI 배경」 탭일 때만 보인다 */
  const host = document.getElementById('aiAgentPanel');
  const tab = host && host.dataset && host.dataset.aiTab ? host.dataset.aiTab : '';
  panel.hidden = !(show && (!tab || tab === 'blank'));
  const hint = $('aiBlankHint');
  if (hint) hint.hidden = !(tab === 'blank' && !show);
  if (show) {
    syncButtons();
    const op = $('blankAiOpacity');
    const val = $('blankAiOpacityVal');
    if (op && val) val.textContent = String(Number(op.value) || 0) + '%';
    syncStyleUi(lastStyle);
  }
}

function showErrorNotice(err) {
  clearRate();
  const host = $('blankAiRate');
  if (!host) { setMsg((err && err.message) || 'AI 이미지를 만들지 못했습니다.', 'err'); return; }
  const blocked = err instanceof ImageBlocked || (err && typeof err.retryAfter !== 'undefined');
  if (blocked) {
    host.appendChild(rateNotice({
      seconds: Math.max(0, Math.ceil(Number(err.retryAfter) || 0)),
      label: '무지틀 AI 배경',
      detail: err.message || '무료 AI 생성 한도에 걸렸습니다.',
      compact: true,
      retry: () => { clearRate(); runGenerate(lastPrompt, lastStyle); },
    }));
    setMsg(err.message || '무료 AI 생성 한도에 걸렸습니다.', 'warn');
  } else {
    setMsg((err && err.message) || 'AI 이미지를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.', 'err');
  }
}

function applyResult(out) {
  const api = window.__mpstudio;
  if (!api || !api.setBlankBg) { setMsg('작업실에 배경을 적용하지 못했습니다.', 'err'); return false; }
  const ok = api.setBlankBg(out.img, out.blobUrl || '', { prompt: lastPrompt, style: lastStyle });
  const thumb = $('blankAiThumb');
  const thumbWrap = $('blankAiThumbWrap');
  if (thumb && thumbWrap) {
    thumb.src = out.blobUrl || '';
    thumbWrap.hidden = false;
  }
  syncButtons();
  return ok;
}

async function runGenerate(promptText, styleId) {
  if (busy) return null;
  const prompt = String(promptText || '').trim() || '따뜻한 나무 도마 위 신선한 사과';
  const st = styleOf(styleId);
  const inp = $('blankAiPrompt');
  if (inp && inp.value !== prompt) inp.value = prompt;
  lastPrompt = prompt;
  lastStyle = st.id;
  syncStyleUi(st.id);
  clearRate();
  busy = true;
  const btn = $('blankAiGenBtn');
  if (btn) btn.disabled = true;
  syncButtons();
  setMsg('무료 AI가 배경을 만드는 중… (보통 5~20초)', '');
  try {
    const en = buildBlankPrompt(prompt, st.id);
    const out = await makeAiPhoto({ prompt: en, width: 1024, height: 1536 });
    applyResult(out);
    setMsg(`‘${prompt}’ · ${st.ko} 배경을 적용했습니다. 아래 ‘배경 밝기’로 글자 가독성을 맞추세요.`, 'ok');
    return out;
  } catch (e) {
    showErrorNotice(e);
    return null;
  } finally {
    busy = false;
    if (btn) btn.disabled = false;
    syncButtons();
  }
}

/* AI 에이전트 generate_blank_image → 패널 열고 바로 생성 */
export function generateBlankImage(promptText, styleId) {
  const style = styleOf(styleId).id;
  showBlankAiPanel({ prompt: promptText, style, auto: true });
  return runGenerate(promptText, style);
}

export function showBlankAiPanel(opts = {}) {
  const api = window.__mpstudio;
  if (!isBlankNow() && api && api.setTemplate) api.setTemplate('blankwhite');
  /* v3.7.5 — 통합 패널 탭을 「무지틀 AI 배경」으로 전환 */
  try { if (window.__mpAiTabs && window.__mpAiTabs.set) window.__mpAiTabs.set('blank'); } catch (e) { /* 무시 */ }
  const panel = $('blankAiPanel');
  if (panel) panel.hidden = false;
  const inp = $('blankAiPrompt');
  if (opts.prompt && inp) inp.value = String(opts.prompt).slice(0, 120);
  if (opts.style) { lastStyle = styleOf(opts.style).id; syncStyleUi(lastStyle); }
  syncButtons();
  if (panel && panel.scrollIntoView) {
    try { panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* 무시 */ }
  }
  if (opts.auto) runGenerate(opts.prompt || (inp && inp.value) || '', opts.style || lastStyle);
}

function wire() {
  if (wired) return;
  wired = true;
  const inp = $('blankAiPrompt');
  document.querySelectorAll('#blankAiStyles .chip-item').forEach((b) => {
    b.addEventListener('click', () => { lastStyle = styleOf(b.dataset.bstyle).id; syncStyleUi(lastStyle); });
  });
  $('blankAiGenBtn')?.addEventListener('click', () => runGenerate(inp ? inp.value : '', lastStyle));
  inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runGenerate(inp.value, lastStyle); } });
  $('blankAiReplaceBtn')?.addEventListener('click', () => runGenerate(inp ? inp.value : '', lastStyle));
  $('blankAiClearBtn')?.addEventListener('click', () => {
    const api = window.__mpstudio;
    if (api && api.clearBlankBg) api.clearBlankBg();
    const thumbWrap = $('blankAiThumbWrap');
    if (thumbWrap) thumbWrap.hidden = true;
    clearRate();
    setMsg('배경을 지웠습니다. 무지틀 기본 배경색으로 돌아갑니다.', 'ok');
    syncButtons();
  });
  const op = $('blankAiOpacity');
  op?.addEventListener('input', () => {
    const v = Math.max(0, Math.min(100, Number(op.value) || 0));
    const val = $('blankAiOpacityVal');
    if (val) val.textContent = v + '%';
    const api = window.__mpstudio;
    if (api && api.setBlankBgOpacity) api.setBlankBgOpacity(v / 100);
  });
  window.addEventListener('mps:pop-changed', syncBlankAiPanel);
  window.addEventListener('mps:booted', syncBlankAiPanel);
  window.addEventListener('mps:account-entered', syncBlankAiPanel);
  window.addEventListener('mps:pop-reset', syncBlankAiPanel);
}

export function initBlankAi() {
  wire();
  syncBlankAiPanel();
}
