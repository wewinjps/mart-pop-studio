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

/* 2026-12-16 업그레이드 — 캡틴과 같은 최신 고속 게이트웨이(donjul-api)를 먼저 쓰고, 안 되면 기존 무키 경로로 물러선다. */
const AI_GATEWAY = 'https://donjul-api.onrender.com/api/v1/chat/completions';
const AI_GATEWAY_TOKEN = 'FklXY-saxtpIB4tanzAVCmU1';

function parseCopy(text) {
  const bm = String(text || '').match(/배지\s*[:：]\s*(.+)/);
  const nm = String(text || '').match(/문구\s*[:：]\s*(.+)/);
  return { badge: cleanLine(bm ? bm[1] : ''), note: cleanLine(nm ? nm[1] : '') };
}

async function gatewayCopy(prompt) {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 18000);
    const res = await fetch(AI_GATEWAY, {
      method: 'POST', signal: ctl.signal, mode: 'cors',
      headers: { 'Content-Type': 'application/json', 'X-Proxy-Token': AI_GATEWAY_TOKEN },
      body: JSON.stringify({ model: 'auto', mode: 'smart', max_tokens: 320, temperature: 0.7,
        messages: [{ role: 'user', content: prompt }] })
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const j = await res.json();
    return (((j.choices || [])[0] || {}).message || {}).content || '';
  } catch (e) { return ''; }
}

export async function aiCopy(ctx) {
  const mood = pick(AI_MOODS);
  const prompt = buildPrompt({ ...ctx, mood });
  const fb = localCopy(ctx);
  /* ① 최신 게이트웨이(무료 10키·멀티엔진) */
  try {
    const g = parseCopy(await gatewayCopy(prompt));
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
