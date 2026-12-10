/* 🤖 캡틴 AI 이미지 연출 도우미 — 손으로 끌어 옮기는 작은 버튼 + 연출 시트
 *  · 버튼(44~48px)은 화면 어디로든 드래그해서 옮길 수 있고 위치를 기억한다.
 *  · 누르면 '캡틴 AI 이미지 연출' 시트가 열린다. 추천 연출칩 또는 자유 입력 →
 *    생생한 실사 이미지를 만들고, 버튼 한 번으로 지금 캔버스(POP/전단지)에 적용한다.
 *  · 45초 무료 한도·안내 그림 차단은 aigen.js가 담당한다.
 */
import { makeAiPhoto, rateNotice, ImageBlocked } from './aigen.js';

const POS_KEY = 'mps.captainFab.v1';
const FAB_SIZE = 48;

const CHIPS = [
  '싱싱한 물방울 딸기',
  '고급 정육 조명 한우',
  '추석 선물세트 배경',
  '아침 자연광 채소 진열',
  '제철 과일 클로즈업',
  '마트 매대 계산대 앞',
];

let api = {};
let built = false;
let dragging = false;
let dragMoved = false;
let pending = null; // { img, blobUrl, label }

const $ = (id) => document.getElementById(id);

/* ── 위치 ── */
function loadPos() {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    if (p && isFinite(p.x) && isFinite(p.y)) return p;
  } catch (e) { /* 무시 */ }
  return null;
}
function savePos(x, y) {
  try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(x), y: Math.round(y) })); } catch (e) { /* 무시 */ }
}
function clampPos(x, y) {
  const pad = 6;
  const maxX = Math.max(pad, window.innerWidth - FAB_SIZE - pad);
  const maxY = Math.max(pad, window.innerHeight - FAB_SIZE - pad);
  return { x: Math.min(maxX, Math.max(pad, x)), y: Math.min(maxY, Math.max(pad, y)) };
}
function placeFab(x, y) {
  const fab = $('captainFab');
  if (!fab) return;
  const p = clampPos(x, y);
  fab.style.left = `${p.x}px`;
  fab.style.top = `${p.y}px`;
  fab.style.right = 'auto';
  fab.style.bottom = 'auto';
}
function initPos() {
  const p = loadPos();
  if (p) { placeFab(p.x, p.y); return; }
  const fab = $('captainFab');
  if (!fab) return;
  placeFab(window.innerWidth - FAB_SIZE - 16, window.innerHeight - FAB_SIZE - 96);
}

/* ── 드래그 ── */
function bindDrag() {
  const fab = $('captainFab');
  if (!fab) return;
  let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, pid = null;

  fab.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    pid = e.pointerId;
    dragging = true;
    moved = false;
    const r = fab.getBoundingClientRect();
    sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
    try { fab.setPointerCapture(pid); } catch (err) { /* 무시 */ }
  });
  fab.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    moved = true;
    dragMoved = true;
    placeFab(ox + dx, oy + dy);
    e.preventDefault();
  });
  const end = (e) => {
    if (!dragging || (pid !== null && e.pointerId !== pid)) return;
    dragging = false;
    try { fab.releasePointerCapture(pid); } catch (err) { /* 무시 */ }
    pid = null;
    if (moved) {
      const r = fab.getBoundingClientRect();
      const p = clampPos(r.left, r.top);
      placeFab(p.x, p.y);
      savePos(p.x, p.y);
      setTimeout(() => { dragMoved = false; }, 320);
    }
  };
  fab.addEventListener('pointerup', end);
  fab.addEventListener('pointercancel', end);
  fab.addEventListener('click', (e) => {
    e.preventDefault();
    if (dragMoved) return; // 드래그 끝의 클릭은 무시
    open();
  });
  window.addEventListener('resize', () => {
    const r = fab.getBoundingClientRect();
    const p = clampPos(r.left, r.top);
    placeFab(p.x, p.y);
  });
}

/* ── 시트 ── */
function buildChips() {
  const box = $('captainChips');
  if (!box || box.dataset.built === '1') return;
  box.dataset.built = '1';
  CHIPS.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-item';
    b.textContent = t;
    b.addEventListener('click', () => {
      $('captainPrompt').value = t;
      box.querySelectorAll('.chip-item').forEach((x) => x.classList.toggle('on', x === b));
      $('captainPrompt').focus();
    });
    box.appendChild(b);
  });
}

function setStatus(kind, text) {
  const el = $('captainStatus');
  if (!el) return;
  el.className = 'msg' + (text ? ' on ' + kind : '');
  el.textContent = text || '';
}

function clearPreview() {
  const box = $('captainPreview');
  if (box) box.innerHTML = '';
  pending = null;
  const btn = $('btnCaptainApply');
  if (btn) btn.disabled = true;
}

async function generate() {
  const text = String($('captainPrompt').value || '').trim();
  if (!text) { setStatus('err', '어떤 연출로 만들지 한 줄 적어 주세요. (예: 싱싱한 물방울 딸기)'); $('captainPrompt').focus(); return; }

  const btn = $('btnCaptainGen');
  btn.disabled = true;
  setStatus('info', '캡틴 AI가 이미지를 연출하는 중입니다… (무료 한도 45초에 1장)');
  clearPreview();
  try {
    const got = await makeAiPhoto({ vivid: true, text });
    pending = { img: got.img, blobUrl: got.blobUrl, label: text };
    const box = $('captainPreview');
    const img = document.createElement('img');
    img.src = got.blobUrl;
    img.alt = text;
    img.referrerPolicy = 'no-referrer';
    const cap = document.createElement('b');
    cap.textContent = `🤖 ${text}`;
    box.appendChild(img);
    box.appendChild(cap);
    $('btnCaptainApply').disabled = false;
    setStatus('ok', '마음에 들면 아래 버튼으로 지금 캔버스에 바로 적용하세요.');
    if (api.log) api.log('AI', `캡틴 AI 연출 · ${text}`);
  } catch (e) {
    if (e instanceof ImageBlocked) {
      const box = $('captainPreview');
      box.innerHTML = '';
      box.appendChild(rateNotice({
        seconds: e.retryAfter || 0,
        label: '캡틴 AI 연출',
        detail: '내장 사진·검색 결과는 그대로 쓰실 수 있습니다.',
        retry: () => generate(),
      }));
      setStatus('', '');
    } else {
      setStatus('err', '이미지를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
    }
  } finally {
    btn.disabled = false;
  }
}

function apply() {
  if (!pending) return;
  api.applyImage?.(pending.img, pending.blobUrl, pending.label);
  setStatus('ok', `적용했습니다 · ${pending.label}`);
  close();
}

export function open(prefill = '') {
  buildChips();
  const sheet = $('captainSheet');
  if (!sheet) return;
  if (prefill) $('captainPrompt').value = prefill;
  else if (!$('captainPrompt').value) {
    const item = api.currentItem?.() || '';
    $('captainPrompt').value = item ? `${item} 생생한 실사` : '';
  }
  sheet.classList.add('on');
  setStatus('', '');
  setTimeout(() => $('captainPrompt')?.focus(), 80);
}

export function close() {
  $('captainSheet')?.classList.remove('on');
}

export function showFab(on) {
  const fab = $('captainFab');
  if (!fab) return;
  fab.hidden = !on;
}

export function initCaptain(apiRef) {
  api = apiRef || {};
  if (built) return;
  built = true;
  bindDrag();
  initPos();
  buildChips();
  $('btnCaptainGen')?.addEventListener('click', generate);
  $('btnCaptainApply')?.addEventListener('click', apply);
  $('captainClose')?.addEventListener('click', close);
  $('captainSheet')?.addEventListener('click', (e) => { if (e.target === $('captainSheet')) close(); });
  $('btnCaptainEnhance')?.addEventListener('click', () => {
    if (api.enhanceCurrent) { api.enhanceCurrent(); close(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('captainSheet')?.classList.contains('on')) close();
  });
}
