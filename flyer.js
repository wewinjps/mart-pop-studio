/* 카톡 전단지 렌더러 — 1080×1500 · 4·6·9칸 다품목 세일 전단 · 1MB 이하 JPEG */
import { won } from './pop.js';

export const FLYER_W = 1080;
export const FLYER_H = 1500;

const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';

/* ── 테마 5종 ── */
export const FLYER_THEMES = [
  { id: 'red',    name: '레드 세일',      bg: '#FFFFFF', head: '#E11D2E', headInk: '#FFFFFF', accent: '#E11D2E', price: '#E11D2E', ink: '#14161C', sub: '#6E7482', card: '#FFFFFF', line: '#EFE7DE', soft: '#FFF1F1' },
  { id: 'yellow', name: '옐로우 마트',    bg: '#FFFBEF', head: '#141414', headInk: '#FFD400', accent: '#A8760A', price: '#D3202B', ink: '#141414', sub: '#6B6656', card: '#FFFFFF', line: '#EFE3C2', soft: '#FFF3C4' },
  { id: 'green',  name: '그린 신선',      bg: '#F8F6EE', head: '#0B5D3B', headInk: '#FFFFFF', accent: '#0B5D3B', price: '#0B5D3B', ink: '#17352A', sub: '#63746A', card: '#FFFFFF', line: '#E3E9DE', soft: '#EAF2E6' },
  { id: 'dark',   name: '블랙 프리미엄',  bg: '#0E0F11', head: '#0E0F11', headInk: '#C9A54B', accent: '#C9A54B', price: '#C9A54B', ink: '#FFFFFF', sub: '#9A958A', card: '#1A1B1E', line: 'rgba(255,255,255,.14)', soft: '#26231D' },
  { id: 'blue',   name: '마트 블루',      bg: '#FFFFFF', head: '#0B3C8C', headInk: '#FFFFFF', accent: '#0B3C8C', price: '#0B54C8', ink: '#14161C', sub: '#6C7789', card: '#FFFFFF', line: '#E1E7F0', soft: '#EFF4FF' },
];

/* ── 칸 구성 ── */
export const FLYER_LAYOUTS = {
  /* 1·2칸 — 공구처럼 품목이 적을 때 큰 사진으로 (2026-12-17 추가) */
  1: { id: 1, name: '1칸 (큰 사진)', cols: 1, gap: 0, textH: 300, pad: 18, r: 24, imgR: 18, nameS: 62, specS: 30, origS: 26, saleS: 86 },
  2: { id: 2, name: '2칸 (2×1)', cols: 2, gap: 16, textH: 210, pad: 15, r: 20, imgR: 15, nameS: 44, specS: 24, origS: 21, saleS: 60 },
  4: { id: 4, name: '4칸 (2×2)', cols: 2, gap: 16, textH: 183, pad: 14, r: 20, imgR: 14, nameS: 40, specS: 22, origS: 20, saleS: 54 },
  6: { id: 6, name: '6칸 (2×3)', cols: 2, gap: 14, textH: 138, pad: 12, r: 16, imgR: 12, nameS: 32, specS: 19, origS: 17, saleS: 40 },
  9: { id: 9, name: '9칸 (3×3)', cols: 3, gap: 12, textH: 128, pad: 10, r: 14, imgR: 10, nameS: 26, specS: 16, origS: 15, saleS: 34 },
};

/* 카카오 전송 문구에서 자동 제외하는 제재 키워드 (화면·전단지·미니홈피에는 그대로 표시) */
export const KAKAO_BLOCKED = /(담배|전자담배|궐련|니코틴|아이코스|릴하이브리드|주류|소주|맥주|막걸리|탁주|와인|위스키|양주|사케|청주|보드카|하이볼|의약품|상비약|감기약|진통제|소염제|파스(?!타)|안약|처방약|로또|복권)/;
export function isKakaoBlocked(name) {
  return KAKAO_BLOCKED.test(String(name || ''));
}

export function pctOff(orig, sale) {
  const o = Number(orig), s = Number(sale);
  if (!(o > 0) || !(s > 0) || o <= s) return 0;
  const p = Math.round((1 - s / o) * 100);
  return p >= 5 ? p : 0;
}
export function showPctOf(it, on) { return on !== false && pctOff(it.orig, it.sale) > 0; }

/* ── 그리기 유틸 ── */
function setFont(ctx, size, weight = 700, tracking = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  try { ctx.letterSpacing = tracking ? `${tracking}px` : '0px'; } catch (e) {}
}
function fitSize(ctx, text, maxW, start, min, weight = 800, tracking = 0) {
  let s = start;
  while (s > min) {
    setFont(ctx, s, weight, tracking);
    if (ctx.measureText(text).width <= maxW) break;
    s -= 2;
  }
  setFont(ctx, s, weight, tracking);
  return s;
}
function clipText(ctx, text, maxW, size, weight = 700, tracking = 0) {
  const t = String(text || '');
  setFont(ctx, size, weight, tracking);
  if (ctx.measureText(t).width <= maxW) return t;
  let out = t;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
  return out + '…';
}
function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
function hexToRgb(h) {
  const s = String(h || '').replace('#', '');
  if (s.length !== 6) return null;
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}
function mix(a, b, ratio) {
  const A = hexToRgb(a), B = hexToRgb(b);
  if (!A || !B) return a;
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * ratio));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function drawImageCover(ctx, img, x, y, w, h, r) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale, sh = h / scale;
  const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}
function strike(ctx, x, baseline, text, color, size) {
  setFont(ctx, size, 700, -0.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x, baseline);
  const w = ctx.measureText(text).width;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.075);
  ctx.beginPath();
  ctx.moveTo(x - 3, baseline - size * 0.30);
  ctx.lineTo(x + w + 3, baseline - size * 0.30);
  ctx.stroke();
}

/* ── 헤더 ── */
const BAND = 236;

function drawHeader(ctx, t, s, W) {
  if (s.bannerImg) {
    drawImageCover(ctx, s.bannerImg, 0, 0, W, BAND, 0);
    ctx.fillStyle = 'rgba(0,0,0,.46)';
    ctx.fillRect(0, 0, W, BAND);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = t.head;
    ctx.fillRect(0, 0, W, BAND);
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(0, 0, W * 0.75, BAND);
    g.addColorStop(0, t.head);
    g.addColorStop(1, mix(t.head, t.id === 'dark' ? '#1D1E22' : '#000000', t.id === 'dark' ? 0.35 : 0.22));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, BAND);
  }

  // 사선 무늬
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, BAND); ctx.clip();
  ctx.strokeStyle = t.id === 'dark' ? 'rgba(201,165,75,.10)' : 'rgba(255,255,255,.08)';
  ctx.lineWidth = 24;
  for (let x = -BAND; x < W + BAND; x += 68) {
    ctx.beginPath(); ctx.moveTo(x, BAND + 30); ctx.lineTo(x + BAND, -30); ctx.stroke();
  }
  ctx.restore();

  // 마트명
  const mart = String(s.mart || '우리마트');
  setFont(ctx, 40, 800, -0.5);
  const martTxt = clipText(ctx, mart, W * 0.58, 40, 800);
  ctx.fillStyle = t.headInk;
  ctx.fillText(martTxt, 48, 96);

  // 오른쪽 태그
  const tag = '카톡 전단';
  setFont(ctx, 22, 800, 1.2);
  const tw = ctx.measureText(tag).width + 34;
  ctx.strokeStyle = t.id === 'dark' ? 'rgba(201,165,75,.65)' : 'rgba(255,255,255,.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, W - 48 - tw, 60, tw, 48, 24);
  ctx.stroke();
  ctx.fillStyle = t.headInk;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(tag, W - 48 - tw / 2, 85);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

  // 행사 제목
  const title = String(s.title || '주말 특가 대잔치');
  fitSize(ctx, title, W - 96, 86, 40, 800, -2);
  ctx.fillStyle = t.headInk;
  ctx.fillText(title, 46, 198);

  if (t.id === 'dark') {
    ctx.fillStyle = 'rgba(201,165,75,.5)';
    ctx.fillRect(0, BAND - 2, W, 2);
  }
}

function drawInfo(ctx, t, s, W) {
  const label = '행사기간';
  setFont(ctx, 24, 800, 1.5);
  ctx.fillStyle = t.accent;
  ctx.fillText(label, 48, 300);
  const lw = ctx.measureText(label).width + 18;

  const period = String(s.period || '이번 주말');
  const rightW = s.contact ? 300 : 0;
  const pv = clipText(ctx, period, W - 96 - lw - rightW, 32, 700, -0.5);
  setFont(ctx, 32, 700, -0.5);
  ctx.fillStyle = t.ink;
  ctx.fillText(pv, 48 + lw, 302);

  if (s.contact) {
    setFont(ctx, 26, 700, 0);
    ctx.textAlign = 'right';
    ctx.fillStyle = t.ink;
    ctx.fillText(clipText(ctx, `문의 ${s.contact}`, 300, 26, 700), W - 48, 302);
    ctx.textAlign = 'left';
  }
  if (s.addr) {
    setFont(ctx, 23, 600, 0);
    ctx.fillStyle = t.sub;
    ctx.fillText(clipText(ctx, s.addr, W - 96, 23, 600), 48, 346);
  }
}

/* ── 상품 칸 ── */
function drawCell(ctx, t, L, x, y, cw, ch, it, img, showPct) {
  const cardR = L.r;
  // 카드
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.13)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = t.card;
  roundRect(ctx, x, y, cw, ch, cardR);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = t.line;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x + 0.75, y + 0.75, cw - 1.5, ch - 1.5, cardR);
  ctx.stroke();

  const pad = L.pad;
  const imgX = x + pad, imgY = y + pad;
  const imgW = cw - pad * 2;
  const imgH = ch - L.textH - pad;

  // 사진
  if (img) {
    drawImageCover(ctx, img, imgX, imgY, imgW, imgH, L.imgR);
  } else {
    ctx.fillStyle = t.soft;
    roundRect(ctx, imgX, imgY, imgW, imgH, L.imgR);
    ctx.fill();
    ctx.fillStyle = t.sub;
    setFont(ctx, Math.round(L.nameS * 0.62), 700, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('사진 넣기', imgX + imgW / 2, imgY + imgH / 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  // % 할인 배지
  const pct = pctOff(it.orig, it.sale);
  if (showPct !== false && pct > 0) {
    const compact = L.cols === 3 || L.nameS <= 32;
    const txt = compact ? `${pct}%` : `${pct}% 할인`;
    const fs = compact ? 26 : 28;
    setFont(ctx, fs, 800, 0.3);
    const bw = ctx.measureText(txt).width + (compact ? 26 : 34);
    const bh = compact ? 40 : 46;
    ctx.fillStyle = t.price;
    roundRect(ctx, imgX + imgW - bw - 10, imgY + 10, bw, bh, bh / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, imgX + imgW - bw / 2 - 10, imgY + 10 + bh / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  // 품목 배지 (1+1 · 타임세일 · 오늘의 특가 등) — 지정했을 때만 그린다
  const badge = String(it.badge || '').trim().slice(0, 12);
  if (badge) {
    const small = L.cols === 3 || L.nameS <= 32;
    const bfs = small ? 22 : 25;
    setFont(ctx, bfs, 800, 0.2);
    const bwB = Math.min(ctx.measureText(badge).width + (small ? 22 : 28), imgW - 20);
    const bhB = small ? 34 : 38;
    ctx.fillStyle = t.accent;
    roundRect(ctx, imgX + 10, imgY + 10, bwB, bhB, bhB / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(clipText(ctx, badge, bwB - 12, bfs, 800, 0.2), imgX + 10 + bwB / 2, imgY + 10 + bhB / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  // 글자
  const textTop = y + ch - L.textH;
  const bx = x + pad + 4;
  const bw2 = cw - (pad + 4) * 2;
  const saleB = y + ch - pad - 6;
  const origB = saleB - L.saleS * 0.92;

  const name = String(it.name || '상품명');
  const ns = fitSize(ctx, name, bw2, L.nameS, Math.round(L.nameS * 0.62), 800, -0.6);
  setFont(ctx, ns, 800, -0.6);
  ctx.fillStyle = t.ink;
  ctx.fillText(name, bx, textTop + L.nameS * 1.05);

  if (it.spec) {
    setFont(ctx, L.specS, 600, 0);
    ctx.fillStyle = t.sub;
    ctx.fillText(clipText(ctx, it.spec, bw2, L.specS, 600), bx, textTop + L.nameS * 1.05 + L.specS * 1.45);
  }

  if (Number(it.orig) > 0) strike(ctx, bx, origB, `${won(it.orig)}원`, t.sub, L.origS);

  // 할인가
  const saleTxt = Number(it.sale) > 0 ? won(it.sale) : (Number(it.orig) > 0 ? won(it.orig) : '—');
  let ss = L.saleS;
  setFont(ctx, ss, 800, -1.5);
  const maxPriceW = bw2 - L.saleS * 0.55;
  while (ss > 18 && ctx.measureText(saleTxt).width > maxPriceW) { ss -= 2; setFont(ctx, ss, 800, -1.5); }
  ctx.fillStyle = t.price;
  ctx.fillText(saleTxt, bx, saleB);
  const sw = ctx.measureText(saleTxt).width;
  setFont(ctx, Math.round(ss * 0.5), 800, 0);
  ctx.fillText('원', bx + sw + 8, saleB);
}

/* ── 전체 ── */
export function drawFlyer(canvas, s, imgs) {
  const W = FLYER_W, H = FLYER_H;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const t = FLYER_THEMES.find((x) => x.id === s.theme) || FLYER_THEMES[0];
  const L = FLYER_LAYOUTS[s.cells] || FLYER_LAYOUTS[4];
  const items = (s.items || []).slice(0, L.id);

  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);

  drawHeader(ctx, t, s, W);
  drawInfo(ctx, t, s, W);

  const PAD = 40;
  const GT = 380;
  const GB = 1400;
  const gridW = W - PAD * 2;
  const gridH = GB - GT;
  const cols = L.cols;
  const rows = Math.ceil(L.id / cols);
  const cw = (gridW - L.gap * (cols - 1)) / cols;
  const ch = (gridH - L.gap * (rows - 1)) / rows;

  for (let i = 0; i < L.id; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const x = PAD + c * (cw + L.gap);
    const y = GT + r * (ch + L.gap);
    const it = items[i] || { name: '', spec: '', orig: 0, sale: 0 };
    drawCell(ctx, t, L, x, y, cw, ch, it, (imgs || [])[i] || null, s.showPct);
  }

  // 하단 행사정보 배너 / 푸터
  const ev = s.event || {};
  const evName = String(ev.name || '').trim();
  const evWhen = String(ev.when || '').trim();
  const evNote = String(ev.note || '').trim();
  if ((evName || evWhen || evNote) && ev.show !== false) {
    const top = 1406, bh = H - top;
    ctx.fillStyle = t.head;
    ctx.fillRect(0, top, W, bh);
    ctx.fillStyle = 'rgba(0,0,0,.10)';
    ctx.fillRect(0, top, W, 3);
    const head = [evName, evWhen].filter(Boolean).join('   ·   ');
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = t.headInk;
    if (head) {
      const hs = fitSize(ctx, head, W - 88, 34, 20, 800, -0.3);
      setFont(ctx, hs, 800, -0.3);
      ctx.fillText(head, 44, top + (evNote ? 46 : 58));
    }
    if (evNote) {
      setFont(ctx, 23, 700, 0);
      ctx.globalAlpha = 0.9;
      ctx.fillText(clipText(ctx, evNote, W - 88, 23, 700), 44, top + 80);
      ctx.globalAlpha = 1;
    }
  } else {
    setFont(ctx, 20, 600, 0.2);
    ctx.fillStyle = t.sub;
    ctx.textAlign = 'center';
    ctx.fillText('※ 매장 사정에 따라 조기 품절·가격이 달라질 수 있습니다.', W / 2, 1452);
    ctx.textAlign = 'left';
    setFont(ctx, 18, 600, 0.5);
    ctx.fillStyle = t.sub;
    ctx.fillText('마트연합회 POP 스튜디오', PAD, 1488);
    ctx.textAlign = 'right';
    ctx.fillText(s.trial ? '체험판 · 마트연합회 비회원' : '마트연합회 회원 마트', W - PAD, 1488);
    ctx.textAlign = 'left';
  }

  // AI 제작 이미지 안내 (해당될 때만)
  if (s.compliance && s.compliance.ai) {
    setFont(ctx, 16, 600, 0.2);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(20,22,28,.55)';
    ctx.fillText('AI 제작 이미지 포함', W - 44, H - 10);
    ctx.textAlign = 'left';
  }
}

/* ── 썸네일 ── */
export function drawFlyerThumb(canvas, s, imgs, boxW = 150) {
  const off = document.createElement('canvas');
  drawFlyer(off, s, imgs);
  canvas.width = boxW;
  canvas.height = Math.round(boxW * (FLYER_H / FLYER_W));
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(off, 0, 0, canvas.width, canvas.height);
}

/* ── 홍보 문구·문자 ── */
function priceLine(it, showPct) {
  const o = Number(it.orig), s = Number(it.sale);
  if (o > 0 && s > 0) {
    const p = showPct !== false ? pctOff(o, s) : 0;
    return `${won(o)}원 → ${won(s)}원${p ? ` (${p}% 할인)` : ''}`;
  }
  if (s > 0) return `${won(s)}원`;
  if (o > 0) return `${won(o)}원`;
  return '';
}

export function promoText(s, opts = {}) {
  const L = (s.items || []).slice(0, s.cells).filter((i) => i && i.name);
  const comp = s.compliance || {};
  const mart = s.mart || '우리마트';
  const safe = opts.safe === true;
  const channel = (comp.target || 'channel') === 'channel';
  const out = [];
  // 정보통신망법: 맨 앞 (광고) + 전송자 명칭
  out.push(`${comp.ad === false ? '' : '(광고) '}${mart}`);
  out.push(`🛒 ${s.title || '특가 세일'}`);
  if (s.period) out.push(`🗓 ${s.period}`);
  const note = String((s.event && s.event.note) || '').trim();
  if (note) out.push(`📌 ${note}`);
  out.push('');
  if (safe) {
    // 품목명（주류·담배 등）을 본문에 넣지 않는 우회 문구
    out.push(`오늘의 ${s.title || '특가'} 전체 특가 확인하기 👇`);
    out.push(s.link || '[미니홈피 링크]');
  } else {
    // 전송 문구에는 제재 키워드 품목을 넣지 않는다 (전단지·미니홈피에는 그대로)
    const allowed = L.filter((it) => !isKakaoBlocked(it.name));
    const blocked = L.length - allowed.length;
    allowed.forEach((it) => {
      const p = priceLine(it, s.showPct);
      out.push(`▪ ${it.name}${it.spec ? ` (${it.spec})` : ''}${p ? `  ${p}` : ''}`);
    });
    if (!allowed.length) out.push('▪ 오늘의 특가를 준비했습니다.');
    if (blocked) out.push('▪ 그 외 매장 내 다양한 특가 상품');
    out.push('');
    if (s.link) out.push(`▶ 미니홈피 ${s.link}`);
    out.push('※ 조기 품절될 수 있으니 서둘러 주세요.');
  }
  if (s.addr) out.push(`📍 ${s.addr}`);
  if (s.contact) out.push(`☎ ${s.contact}`);
  if (comp.biz !== false) out.push(`· 보낸곳: ${mart}${s.contact ? ' / ' + s.contact : ''}${s.addr ? ' / ' + s.addr : ''}`);
  if (comp.optout !== false) {
    if (channel) out.push('· 수신거부: 카톡채널 홈에서 [채널 차단]을 눌러 주세요');
    else out.push(`· 무료수신거부: ${comp.tel || s.contact || '매장 대표번호'}에 '수신거부' 문자 (로그인 불필요)`);
  }
  if (comp.ai) out.push('· AI 제작 이미지 포함');
  return out.join('\n');
}

export function smsText(s) {
  const comp = s.compliance || {};
  const ad = comp.ad === false ? '' : '(광고)';
  const mart = String(s.mart || '마트').slice(0, 8);
  const title = String(s.title || '특가').slice(0, 14);
  const when = s.period ? ` ${String(s.period).replace(/\s+/g, '')}` : '';
  const link = s.link || '';
  const tail = comp.optout === false ? '' : ' 수신거부 ' + (comp.tel || s.contact || '080');
  // 단문: 품목명은 넣지 않는다 (주류·담배 노출 방지 + 링크 1줄 최소 과금)
  return `${ad}[${mart}] ${title}${when} 전체 특가 ▶ ${link || '미니홈피 링크'}${tail}`;
}
export function flyerFileName(s, date = new Date()) {
  const safe = (v) => String(v || '').replace(/[\\/:*?"<>|\s]+/g, '');
  const p = (n) => String(n).padStart(2, '0');
  return `${safe(s.mart || '마트')}_${safe(s.title || '카톡전단')}_${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}.jpg`;
}

/* ── 0원 웹 전단 링크 (데이터를 주소에 담아 전송) ── */
function packItems(list) {
  return (list || []).map((i) => [
    String(i.name || '').slice(0, 24), String(i.spec || '').slice(0, 24),
    Number(i.orig) || 0, Number(i.sale) || 0, bundledId(i.url),
  ]);
}
function packMeta(s) {
  const ev = s.event || {};
  const co = s.compliance || {};
  return {
    m: String(s.mart || ''), t: String(s.title || ''), p: String(s.period || ''),
    c: String(s.contact || ''), a: String(s.addr || ''),
    h: s.theme, x: s.showPct === false ? 0 : 1, k: String(s.kakao || ''),
    e: [String(ev.name || ''), String(ev.when || ''), String(ev.note || '')],
    co: [co.ad === false ? 0 : 1, co.biz === false ? 0 : 1, co.optout === false ? 0 : 1, co.ai ? 1 : 0],
    ct: String(co.tel || ''),
    tg: co.target === 'sms' ? 'sms' : 'channel',
  };
}
function packFlyer(s) {
  return { ...packMeta(s), n: s.cells, i: packItems((s.items || []).slice(0, s.cells)) };
}

/* 200개 전체 → 모바일 웹 카탈로그 (한 페이지 스크롤) */
function packCatalog(s, list) {
  return { ...packMeta(s), cat: 1, n: (list || []).length, i: packItems(list) };
}
export async function encodeCatalogData(s, list) {
  const raw = new TextEncoder().encode(JSON.stringify(packCatalog(s, list)));
  try {
    if (typeof CompressionStream === 'function') {
      const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      const buf = new Uint8Array(await new Response(stream).arrayBuffer());
      return 'z' + bytesToB64u(buf);
    }
  } catch (e) { /* 압축 실패 → 원본 */ }
  return 'r' + bytesToB64u(raw);
}

export function bundledId(url) {
  const m = /^photos\/([a-z0-9-]+)\.jpg$/i.exec(String(url || ''));
  return m ? m[1] : '';
}

export function unpackFlyer(p) {
  const items = (p.i || []).map((r) => ({
    name: r[0] || '', spec: r[1] || '', orig: Number(r[2]) || 0, sale: Number(r[3]) || 0,
    imgId: r[4] || '',
  }));
  const e = p.e || [];
  const co = p.co || [1, 1, 1];
  return {
    mart: p.m || '우리마트', title: p.t || '특가 세일', period: p.p || '', contact: p.c || '',
    addr: p.a || '', cells: p.cat === 1 ? 4 : (p.n || 4), theme: p.h || 'red', showPct: p.x !== 0,
    cat: p.cat === 1, count: p.cat === 1 ? (p.n || items.length) : items.length, kakao: p.k || '',
    event: { name: e[0] || '', when: e[1] || '', note: e[2] || '', show: true },
    compliance: { ad: co[0] !== 0, biz: co[1] !== 0, optout: co[2] !== 0, ai: co[3] === 1, tel: p.ct || '', target: p.tg === 'sms' ? 'sms' : 'channel' },
    items,
  };
}

function bytesToB64u(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64uToBytes(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encodeFlyerData(s) {
  const raw = new TextEncoder().encode(JSON.stringify(packFlyer(s)));
  try {
    if (typeof CompressionStream === 'function') {
      const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      const buf = new Uint8Array(await new Response(stream).arrayBuffer());
      return 'z' + bytesToB64u(buf);
    }
  } catch (e) { /* 압축 실패 → 원본 */ }
  return 'r' + bytesToB64u(raw);
}

export async function decodeFlyerData(code) {
  const kind = String(code || '').charAt(0);
  const body = String(code || '').slice(1);
  if (!body) throw new Error('empty');
  const bytes = b64uToBytes(body);
  if (kind === 'z') {
    if (typeof DecompressionStream !== 'function') throw new Error('unsupported');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    return unpackFlyer(JSON.parse(new TextDecoder().decode(buf)));
  }
  return unpackFlyer(JSON.parse(new TextDecoder().decode(bytes)));
}

export function flyerPageUrl(code) {
  const base = new URL('web.html', location.href).href;
  return `${base}#d=${code}`;
}
