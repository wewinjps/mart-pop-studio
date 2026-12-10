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
  if ($('webCat')) $('webCat').hidden = true;
  $('webMart').textContent = '웹 전단지';
}

function won(n) {
  const v = Number(n);
  return v > 0 ? v.toLocaleString('ko-KR') + '원' : '';
}
function pctOff(o, s) {
  const a = Number(o), b = Number(s);
  if (!(a > 0) || !(b > 0) || a <= b) return 0;
  const p = Math.round((1 - b / a) * 100);
  return p >= 5 ? p : 0;
}

/* 200개 전체 카탈로그 (한 페이지 스크롤) */
function renderCatalog(st) {
  $('webPaper').hidden = true;
  $('webCat').hidden = false;
  $('webBar').hidden = true;
  $('webMart').textContent = st.mart || '웹 전단지';
  document.title = `${st.mart} ${st.title} — 전체 상품`;

  $('catTitle').textContent = `${st.mart || '우리마트'} · ${st.title || '특가 세일'}`;
  $('catSub').textContent = [st.period, `전체 ${st.items.length}개 상품`].filter(Boolean).join(' · ');

  const ev = st.event || {};
  const evText = [ev.name, ev.when, ev.note].filter((x) => String(x || '').trim()).join(' · ');
  if (evText) {
    $('catEvent').hidden = false;
    $('catEvent').textContent = evText;
  }

  const list = $('catList');
  list.innerHTML = '';
  st.items.forEach((it) => {
    const row = document.createElement('div');
    row.className = 'cat-item';
    if (it.imgId) {
      const img = document.createElement('img');
      img.src = `photos/${it.imgId}.jpg`;
      img.alt = it.name || '상품';
      img.loading = 'lazy';
      row.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'ph';
      ph.textContent = '사진';
      row.appendChild(ph);
    }
    const mid = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = it.name || '상품';
    const sp = document.createElement('span');
    sp.textContent = it.spec || '';
    mid.appendChild(b);
    if (it.spec) mid.appendChild(sp);
    row.appendChild(mid);

    const price = document.createElement('div');
    price.className = 'cat-price';
    if (Number(it.orig) > 0 && Number(it.sale) > 0) {
      const was = document.createElement('div');
      was.className = 'was';
      was.textContent = won(it.orig);
      price.appendChild(was);
    }
    const now = document.createElement('div');
    now.className = 'now';
    now.textContent = won(it.sale) || won(it.orig) || '-';
    price.appendChild(now);
    const p = pctOff(it.orig, it.sale);
    if (p) {
      const tag = document.createElement('span');
      tag.className = 'pct';
      tag.textContent = `${p}%`;
      price.appendChild(tag);
    }
    row.appendChild(price);
    list.appendChild(row);
  });

  $('catNote').textContent = [
    st.addr ? `📍 ${st.addr}` : '',
    st.contact ? `☎ ${st.contact}` : '',
    '가격·재고는 매장 사정에 따라 달라질 수 있습니다.',
  ].filter(Boolean).join(' · ');
}

function showKakao() {
  const el = $('webKakao');
  if (!el) return;
  const url = String(state && state.kakao || '').trim();
  if (!url) { el.hidden = true; return; }
  el.href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  el.hidden = false;
}

async function boot() {
  const code = codeOf();
  if (!code) return fail();
  try {
    state = await decodeFlyerData(code);
  } catch (e) {
    return fail();
  }
  showKakao();

  if (state.cat) {
    renderCatalog(state);
    return;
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
    event: state.event,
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
