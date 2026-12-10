/* 웹 전단지 — 주소에 담긴 전단지를 그려서 보여준다 (서버·비용 0원) */
import { drawFlyer, decodeFlyerData } from './flyer.js';
import { encodeUnder1MB, MAX_BYTES, kb } from './pop.js';

const $ = (id) => document.getElementById(id);
const canvas = $('webCanvas');
let state = null;

function loadImg(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = url;
  });
}

function codeOf() {
  const hash = location.hash || '';
  const m = /(?:^#|&)d=([^&]+)/.exec(hash);
  if (m) return decodeURIComponent(m[1]);
  const q = new URLSearchParams(location.search);
  return q.get('d') || '';
}

function fail() {
  $('webErr').hidden = false;
  $('webPaper').hidden = true;
  $('webBar').hidden = true;
  $('webMart').textContent = '웹 전단지';
}

async function boot() {
  const code = codeOf();
  if (!code) return fail();
  try {
    state = await decodeFlyerData(code);
  } catch (e) {
    return fail();
  }
  $('webMart').textContent = state.mart || '웹 전단지';
  document.title = `${state.mart} ${state.title} — 웹 전단지`;

  const imgs = [];
  for (let i = 0; i < state.cells; i++) {
    const it = state.items[i];
    if (!it || !it.imgId) { imgs.push(null); continue; }
    try { imgs.push(await loadImg(`photos/${it.imgId}.jpg`)); } catch (e) { imgs.push(null); }
  }
  drawFlyer(canvas, {
    ...state,
    mart: state.mart, title: state.title, period: state.period,
    contact: state.contact, addr: state.addr, cells: state.cells, theme: state.theme,
    showPct: state.showPct, trial: false,
    items: state.items.map((it) => ({ name: it.name, spec: it.spec, orig: it.orig, sale: it.sale })),
  }, imgs);

  $('webPaper').hidden = false;
  $('webBar').hidden = false;

  $('webSave').addEventListener('click', async () => {
    const enc = await encodeUnder1MB(canvas, MAX_BYTES);
    if (!enc || !enc.blob) return;
    const a = document.createElement('a');
    const url = URL.createObjectURL(enc.blob);
    a.href = url;
    a.download = `${String(state.mart || '마트').replace(/\s+/g, '')}_전단지.jpg`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
    $('webNote').textContent = `전단지를 저장했습니다 (${kb(enc.blob.size)}). 카톡에 붙여넣어 보내세요.`;
  });

  $('webShare').addEventListener('click', async () => {
    const enc = await encodeUnder1MB(canvas, MAX_BYTES);
    if (!enc || !enc.blob) return;
    const file = new File([enc.blob], `${String(state.mart || '마트').replace(/\s+/g, '')}_전단지.jpg`, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: `${state.mart} ${state.title}` });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    if (navigator.share) {
      try { await navigator.share({ title: `${state.mart} ${state.title}`, url: location.href }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    $('webNote').textContent = '이 브라우저는 바로 공유가 안 됩니다. 전단지를 저장해 카톡에 붙여넣어 주세요.';
  });
}

document.addEventListener('DOMContentLoaded', boot);
