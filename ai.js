/* AI 문구 엔진 — Pollinations 무료 텍스트 + 무키 로컬 폴백(무한 조합) */
import { BADGE_BANK, NOTE_BANK, AI_MOODS } from './data.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function cleanLine(s) {
  return String(s || '')
    .replace(/^["'“”‘’\-\s·•]+|["'“”‘’\s]+$/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .slice(0, 26)
    .trim();
}

/* 품목에 어울리는 틀 자동 제안 */
export function suggestTemplate(item) {
  const s = String(item || '');
  if (/한우|등심|삼겹|목살|소고기|돼지|닭|정육|스테이크/.test(s)) return 'butcher';
  if (/고등어|생선|조기|오징어|새우|활어|회|수산|갈치|연어|전복/.test(s)) return 'seafood';
  if (/과일|사과|딸기|포도|수박|감귤|바나나|토마토|채소|오이|대파|감자|양파|호박|상추|깻잎/.test(s)) return 'fresh';
  if (/세제|휴지|생활|샴푸|치약|주방|청소|수건/.test(s)) return 'daily';
  if (/1\+1|반값|덤|2개/.test(s)) return 'bogo';
  if (/빵|케이크|커피|베이커리|쿠키/.test(s)) return 'bakery';
  return 'clean';
}

export function localCopy({ mart, item, sale, orig }) {
  const badge = pick(BADGE_BANK).replace('{mart}', mart || '우리마트');
  const base = pick(NOTE_BANK);
  const priceHint = Number(sale) > 0 ? `${Number(sale).toLocaleString('ko-KR')}원` : '';
  const note = Math.random() < 0.3 && priceHint ? `${priceHint} · ${base}`.slice(0, 26) : base;
  return { badge: cleanLine(badge), note: cleanLine(note), source: 'local' };
}

function buildPrompt({ mart, item, spec, sale, orig, mood }) {
  const price = Number(sale) > 0 ? `${Number(sale).toLocaleString('ko-KR')}원` : '특가';
  return [
    '너는 한국 동네 마트 전단 카피라이터야. 아래 상품 POP에 들어갈 문구를 만들어줘.',
    `마트: ${mart || '우리마트'} / 품목: ${item}${spec ? ' (' + spec + ')' : ''} / 특가: ${price}${Number(orig) > 0 ? ` (정상가 ${Number(orig).toLocaleString('ko-KR')}원)` : ''}`,
    `톤: ${mood}`,
    '조건: 배지는 14자 이내, 문구는 20자 이내. 과장·허위 없이. 이모지 금지.',
    '출력 형식(설명 없이 두 줄만):',
    '배지: ...',
    '문구: ...',
  ].join('\n');
}

/* 2026-12-17 보안 보완 — 게이트 토큰을 공개 소스에 두지 않는다.
 * 앱은 계정 로그인 토큰으로 donjul-api 의 martpop AI 를 부르고(키는 서버에만),
 * 실패·비로그인은 내장 문구 엔진이 이어받는다. */
/* 2026-12-30 임시 백엔드(Railway Trial·0원) — 2027-01-01 Render 복귀 시 원복: https://donjul-api.onrender.com */
const MP_AI = 'https://donjul-scanner-api-production-2cbc4933.up.railway.app/api/martpop/ai/copy';
const mpToken = () => { try { return localStorage.getItem('mps.token') || ''; } catch { return ''; } };

function parseCopy(text) {
  return { badge: cleanLine(text), note: '' };
}

async function serverCopy(ctx, mood) {
  if (!mpToken()) return '';
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    const res = await fetch(MP_AI, {
      method: 'POST', signal: ctl.signal, mode: 'cors', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + mpToken() },
      body: JSON.stringify({ mart: ctx.mart || '', item: ctx.item, spec: ctx.spec, orig: ctx.orig,
        sale: ctx.sale, mood, lang: (document.documentElement.lang || 'ko').slice(0, 2), count: 2 })
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const j = await res.json();
    const v = ((j && j.variants) || [])[0] || {};
    return JSON.stringify({ badge: v.badge || '', note: v.sub || '' });
  } catch (e) { return ''; }
}

export async function aiCopy(ctx) {
  const mood = pick(AI_MOODS);
  const prompt = buildPrompt({ ...ctx, mood });
  const fb = localCopy(ctx);
  /* ① 서버 계정 AI (키는 서버에만) */
  try {
    const g = parseCopy(await serverCopy(ctx, mood));
    if (g.badge || g.note) {
      return { badge: g.badge || fb.badge, note: g.note || fb.note, source: 'ai' };
    }
  } catch (e) { /* 다음 경로 */ }
  /* ② 예전 Pollinations 무키 경로 (폴백) */
  const seed = Math.floor(Math.random() * 1e6);
  const url = `https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai&seed=${seed}`;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 18000);
    const res = await fetch(url, { signal: ctl.signal, mode: 'cors' });
    clearTimeout(timer);
    if (!res.ok) throw new Error('ai ' + res.status);
    const text = await res.text();
    const r = parseCopy(text);
    if (!r.badge && !r.note) throw new Error('empty');
    return {
      badge: r.badge || fb.badge,
      note: r.note || fb.note,
      source: 'ai',
    };
  } catch (e) {
    return localCopy(ctx);
  }
}
