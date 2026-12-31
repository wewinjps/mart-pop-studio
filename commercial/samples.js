/* ============================================================
 * 마트팝 프로 — 샘플 POP 갤러리 (2026-12-17 · #46457)
 *
 * 왜 필요한가
 *   마트 사장님은 "빈 화면에서 만들기"보다 "잘 만든 것 하나를 골라 고치기"를 편해한다.
 *   그래서 코너(청과·정육·수산·공산품·델리)·행사(타임세일·1+1·폭탄세일·선물세트)·
 *   글로벌(영문·일문)·잉크절약까지 20종을 실제 POP로 그려 두고, 누르면 작업실로 들어온다.
 *
 * 지키는 선
 *   · 샘플의 마트명은 가상 예시만 쓴다(실제 매장 이름·개인정보 0건).
 *   · 클릭 한 번이면 틀·배색·폰트·배지·품목·가격이 내 작업실로 복사되고, 그 뒤로는
 *     내 마트명·품목·가격만 바꿔 바로 저장·인쇄하면 된다(계정 작업실에 자동 저장).
 * ============================================================ */
import { drawThumb } from '../pop.js';
import { templateById, loadTemplates } from '../registry.js';

const MART = '행복마트';

const STYLE0 = () => {
  const r = () => ({ size: 1, dx: 0, dy: 0 });
  return { font: 'pretendard', badge: r(), item: r(), spec: r(), orig: r(), sale: r(), pct: r(), note: r() };
};

/* 20종 — 코너 5 · 행사 7 · 글로벌 2 · 잉크절약/기본 6 */
export const SAMPLES = [
  /* ── 코너별 ── */
  { id: 's-fresh-green', name: '청과 · 제철과일 그린', cat: '청과', lang: 'ko', templateId: 'fresh', photo: 'apple',
    font: 'jua', palette: { bg: '#F3F8EC', accent: '#0E7A3C', ink: '#14331F', soft: '#E2F0D6' },
    badge: '제철 과일 특가', item: '사과', spec: '국산 · 1.5kg 봉지', orig: 12900, sale: 8900, note: '오늘 들어온 싱싱한 사과' },
  { id: 's-fresh-orange', name: '청과 · 감귤 오렌지', cat: '청과', lang: 'ko', templateId: 'bigprice', photo: 'tangerine',
    font: 'blackhan', palette: { bg: '#FFFFFF', accent: '#F26522', ink: '#2B1A0E', soft: '#FFF0E2' },
    badge: '제주 감귤 특가', item: '감귤', spec: '제주 · 1.5kg', orig: 9900, sale: 6900, note: '새콤달콤 제주 감귤' },
  { id: 's-fresh-straw', name: '청과 · 딸기 생딸기', cat: '청과', lang: 'ko', templateId: 'tred', photo: 'strawberry',
    font: 'dohyeon', palette: { bg: '#FFF7F8', accent: '#D81B45', ink: '#3B0A16', soft: '#FFE3EA' },
    badge: '설향 딸기 입고', item: '딸기', spec: '국산 설향 · 500g', orig: 15900, sale: 9900, note: '향 가득 설향 딸기' },
  { id: 's-meat-hanwoo', name: '정육 · 한우 블랙골드', cat: '정육', lang: 'ko', templateId: 'butcher', photo: 'beef',
    font: 'blackhan', palette: { bg: '#0E0E10', accent: '#C9A54B', ink: '#FFFFFF', soft: '#26231D', },
    badge: '1++ 한우 등심', item: '한우 등심', spec: '1++ · 300g', orig: 39900, sale: 29900, note: '구이용으로 딱 좋은 등심' },
  { id: 's-meat-red', name: '정육 · 삼겹살 레드', cat: '정육', lang: 'ko', templateId: 'timesale', photo: 'pork-belly',
    font: 'dohyeon', palette: { bg: '#B4121C', accent: '#FFD400', ink: '#FFFFFF', soft: '#7E0B12' },
    badge: '삼겹살 특가', item: '삼겹살', spec: '국산 · 500g', orig: 16900, sale: 11900, note: '캠핑 필수 삼겹살' },
  { id: 's-sea-blue', name: '수산 · 활어 딥블루', cat: '수산', lang: 'ko', templateId: 'seafood', photo: 'mackerel',
    font: 'blackhan', palette: { bg: '#04263F', accent: '#57D8FF', ink: '#FFFFFF', soft: '#0B4168' },
    badge: '오늘 들어온 생선', item: '고등어', spec: '노르웨이 · 2손', orig: 9900, sale: 6900, note: '기름 오른 고등어' },
  { id: 's-sea-aqua', name: '수산 · 회 아쿠아', cat: '수산', lang: 'ko', templateId: 'vivid', photo: 'mackerel',
    font: 'dohyeon', palette: { bg: '#0B7C8C', accent: '#CFF6FF', ink: '#FFFFFF', soft: '#0A6472' },
    badge: '회·초밥 특가', item: '고등어 회', spec: '국산 · 1팩', orig: 15900, sale: 11900, note: '손질해서 바로 드세요' },
  { id: 's-daily-navy', name: '공산품 · 생활용품 네이비', cat: '공산품', lang: 'ko', templateId: 'mart3',
    font: 'nanumgothic', palette: { bg: '#FFFFFF', accent: '#1B3A6B', ink: '#14161C', soft: '#E8EEF7' },
    badge: '생활용품 행사', item: '세제 2.5L', spec: '1+1 행사', orig: 12900, sale: 9900, note: '묶음 사면 더 이득' },
  { id: 's-daily-yellow', name: '공산품 · 주방옐로', cat: '공산품', lang: 'ko', templateId: 'tyellow',
    font: 'blackhan', palette: { bg: '#FFD400', accent: '#141414', ink: '#141414', soft: '#FFF0A8' },
    badge: '주방용품 특가', item: '주방 수세미', spec: '5입', orig: 3980, sale: 2480, note: '매일 쓰는 수세미' },
  { id: 's-bakery-cream', name: '델리 · 베이커리 크림', cat: '델리', lang: 'ko', templateId: 'clean', photo: 'eggs',
    font: 'gowundodum', palette: { bg: '#FFFBF3', accent: '#8A5326', ink: '#2A1D12', soft: '#F6EBDD' },
    badge: '오늘 구운 빵', item: '식빵', spec: '1斤 · 당일 생산', orig: 3980, sale: 2980, note: '아침에 구운 부드러운 식빵' },
  { id: 's-deli-brown', name: '델리 · 반찬 브라운', cat: '델리', lang: 'ko', templateId: 'split', photo: 'eggs',
    font: 'gowunbatang', palette: { bg: '#FBF5EC', accent: '#6B3F1D', ink: '#2E1E10', soft: '#EFE1CE' },
    badge: '반찬 코너 특가', item: '계란말이', spec: '1팩 · 250g', orig: 5900, sale: 4200, note: '오늘 만든 반찬' },

  /* ── 행사별 ── */
  { id: 's-flash', name: '행사 · 긴급 타임세일', cat: '행사', lang: 'ko', templateId: 'flash', photo: 'strawberry',
    font: 'blackhan', palette: { bg: '#FFD400', accent: '#141414', ink: '#141414', soft: '#FFF0A8' },
    badge: '⚡ 지금 1시간만', item: '딸기', spec: '국산 설향 · 500g', orig: 15900, sale: 7900, note: '이 시간만 이 가격',
    event: { name: '긴급 타임세일', when: '오늘 18:00~19:00', note: '선착순 수량 한정', show: true } },
  { id: 's-bogo', name: '행사 · 주말 1+1', cat: '행사', lang: 'ko', templateId: 'bogo', photo: 'onion',
    font: 'dohyeon', palette: { bg: '#FFFFFF', accent: '#FF3B30', ink: '#14161C', soft: '#FFF0EE' },
    badge: '1+1 · 2+1 골라담기', item: '양파', spec: '국산 · 1.5kg', orig: 5900, sale: 3900, note: '하나 사면 하나 더',
    event: { name: '주말 1+1 특가전', when: '토·일 이틀간', note: '품목별 1인 2개', show: true } },
  { id: 's-warehouse', name: '행사 · 창고대개방', cat: '행사', lang: 'ko', templateId: 'timesale', photo: 'potato',
    font: 'blackhan', palette: { bg: '#111318', accent: '#FF2D55', ink: '#FFFFFF', soft: '#2A2E36' },
    badge: '창고대개방 폭탄세일', item: '감자', spec: '국산 · 1kg', orig: 6900, sale: 3900, note: '재고 소진 시까지',
    event: { name: '창고대개방', when: '12.19~12.21', note: '전 품목 최대 50%', show: true } },
  { id: 's-open', name: '행사 · 오픈 기념 특가', cat: '행사', lang: 'ko', templateId: 'tbadge', photo: 'watermelon',
    font: 'jua', palette: { bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3' },
    badge: '오픈 기념 특가', item: '수박', spec: '국산 · 1통 6kg', orig: 24900, sale: 16900, note: '첫 주문 감사 가격',
    event: { name: '리뉴얼 오픈', when: '12.18~12.24', note: '오픈 기념 7일간', show: true } },
  { id: 's-gift', name: '행사 · 명절 선물세트', cat: '행사', lang: 'ko', templateId: 'minimal', photo: 'shine-muscat',
    font: 'gowunbatang', palette: { bg: '#FFFFFF', accent: '#9B1B30', ink: '#1E1A17', soft: '#F4EFE8' },
    badge: '설 선물세트', item: '샤인머스캣 세트', spec: '2송이 선물박스', orig: 39900, sale: 29900, note: '선물하기 좋은 구성',
    event: { name: '명절 선물 예약', when: '12.20~1.20', note: '예약 시 무료 포장', show: true } },
  { id: 's-multi', name: '행사 · 다품목 묶음 전단', cat: '행사', lang: 'ko', templateId: 'photoprice', photo: 'cherry-tomato',
    font: 'nanumgothic', palette: { bg: '#FFFFFF', accent: '#0E7C4A', ink: '#14161C', soft: '#EAF6EF' },
    badge: '오늘의 장바구니 5종', item: '대추방울토마토', spec: '국산 · 500g', orig: 8900, sale: 5900, note: '장보기 묶음 특가',
    event: { name: '주말 장보기 특가전', when: '토·일', note: '5종 이상 담으면 사은품', show: true } },
  { id: 's-king', name: '행사 · 초특가 대왕 1품목', cat: '행사', lang: 'ko', templateId: 'bigprice', photo: 'watermelon',
    font: 'blackhan', palette: { bg: '#FFFFFF', accent: '#D1111C', ink: '#101012', soft: '#FFE9EA' },
    badge: '초특가 대왕 수박', item: '수박', spec: '국산 · 1통 8kg', orig: 29900, sale: 19900, note: '한 통 통째로 이 가격' },

  /* ── 글로벌 ── */
  { id: 's-en-fresh', name: 'Global · Fresh Market (영문)', cat: '글로벌', lang: 'en', templateId: 'fresh', photo: 'apple',
    font: 'pretendard', palette: { bg: '#F4F8EE', accent: '#1E6B3A', ink: '#15311F', soft: '#E4EFD8' },
    badge: 'FRESH TODAY', item: 'Korean Apples', spec: '1.5kg bag', orig: 12900, sale: 8900, note: 'Picked this morning' },
  { id: 's-ja-toku', name: 'Global · 本日特売 (일문)', cat: '글로벌', lang: 'ja', templateId: 'timesale', photo: 'mackerel',
    font: 'blackhan', palette: { bg: '#C2151F', accent: '#FFD400', ink: '#FFFFFF', soft: '#8E0D15' },
    badge: '本日限りの特価', item: 'サバ', spec: 'ノルウェー産 · 2枚', orig: 9900, sale: 6900, note: '朝どれ新鮮' },

  /* ── 기본·잉크절약 ── */
  { id: 's-tink', name: '잉크절약 · 흑백 레이저', cat: '기본', lang: 'ko', templateId: 'tink', font: 'nanumgothic',
    palette: { bg: '#FFFFFF', accent: '#111111', ink: '#111111', soft: '#F2F2F2' },
    badge: '오늘의 특가', item: '대파', spec: '국산 · 1단', orig: 3480, sale: 2280, note: '흑백으로 뽑아도 잘 보입니다' },
  { id: 's-clean', name: '기본 · 클린 스튜디오', cat: '기본', lang: 'ko', templateId: 'clean', photo: 'green-onion',
    font: 'pretendard', palette: { bg: '#FFFFFF', accent: '#E11D2E', ink: '#14161C', soft: '#FFF3F3' },
    badge: '오늘만 이 가격', item: '대파', spec: '국산 · 1단', orig: 3480, sale: 2280, note: '국에 넣으면 향이 좋아요' },
  { id: 's-plain', name: '기본 · 무지 흰 종이', cat: '기본', lang: 'ko', templateId: 'plain', font: 'nanumgothic',
    palette: { bg: '#FFFFFF', accent: '#111111', ink: '#111111', soft: '#F5F5F5' },
    badge: '색지에 붙일 POP', item: '양파', spec: '국산 · 1.5kg', orig: 5900, sale: 3900, note: '배경 인쇄 없이 잉크 절약' },
];

const CATS = ['전체', '청과', '정육', '수산', '공산품', '델리', '행사', '글로벌', '기본'];
let curCat = '전체';
const photoCache = new Map();

function makePop(p) {
  const base = templateById(p.templateId);
  const style = STYLE0();
  style.font = p.font || 'pretendard';
  return {
    template: p.palette ? { ...base, ...p.palette } : base,
    badge: p.badge || '', item: p.item || '', spec: p.spec || '',
    orig: p.orig || 0, sale: p.sale || 0, period: '', note: p.note || '',
    mart: MART, showPct: true, bgMode: false, bgStyle: 'margin', style,
    event: p.event || { name: '', when: '', note: '', show: false },
  };
}

function loadPhoto(id) {
  if (!id) return Promise.resolve(null);
  const url = 'photos/' + id + '.jpg';
  if (photoCache.has(url)) return Promise.resolve(photoCache.get(url));
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { photoCache.set(url, img); resolve(img); };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function drawCard(card, p) {
  const cv = card.querySelector('canvas');
  if (!cv) return;
  const img = await loadPhoto(p.photo);
  try { drawThumb(cv, makePop(p), img, 168); } catch (e) { /* 캔버스 실패 시 이름만 */ }
  card.dataset.ready = '1';
}

function buildCard(p) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'sample-card';
  card.dataset.sample = p.id;
  card.title = p.name + ' — 눌러서 내 작업실로';
  const cv = document.createElement('canvas');
  cv.width = 168; cv.height = 224;
  card.appendChild(cv);
  const nm = document.createElement('b'); nm.textContent = p.name;
  const sub = document.createElement('i');
  sub.textContent = [p.badge, p.item].filter(Boolean).join(' · ');
  card.appendChild(nm); card.appendChild(sub);
  card.addEventListener('click', () => applySample(p, card));
  drawCard(card, p);
  return card;
}

function renderGrid() {
  const grid = document.querySelector('#sampleGrid');
  if (!grid) return;
  grid.textContent = '';
  const list = SAMPLES.filter((p) => curCat === '전체' || p.cat === curCat);
  const frag = document.createDocumentFragment();
  list.forEach((p) => frag.appendChild(buildCard(p)));
  grid.appendChild(frag);
  const cnt = document.querySelector('#sampleCount');
  if (cnt) cnt.textContent = SAMPLES.length + '종 (지금 ' + list.length + '종 보기)';
}

function renderChips() {
  const box = document.querySelector('#sampleCatChips');
  if (!box) return;
  box.textContent = '';
  CATS.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-item' + (c === curCat ? ' on' : '');
    b.textContent = c;
    b.addEventListener('click', () => {
      curCat = c;
      box.querySelectorAll('.chip-item').forEach((x) => x.classList.toggle('on', x === b));
      renderGrid();
    });
    box.appendChild(b);
  });
}

async function applySample(p, card) {
  const b = window.__mpstudio;
  if (!b || !b.applyPreset) return;
  const photoUrl = p.photo ? 'photos/' + p.photo + '.jpg' : '';
  await b.applyPreset({
    templateId: p.templateId, palette: p.palette, font: p.font,
    badge: p.badge, item: p.item, spec: p.spec, orig: p.orig, sale: p.sale, note: p.note,
    event: p.event || null, photo: photoUrl,
  });
  if (card) {
    document.querySelectorAll('.sample-card.on').forEach((x) => x.classList.remove('on'));
    card.classList.add('on');
  }
  b.toast('샘플을 내 작업실로 불러왔습니다 — 마트명·품목·가격만 바꾸세요.');
  window.dispatchEvent(new CustomEvent('mps:pop-changed'));
  // 작업실(캔버스)로 이동
  const paper = document.querySelector('.paper');
  if (paper) paper.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ── v3.7 1면(첫 화면) 실제 POP 미리보기 4장 — 외부 이미지 0, drawThumb 로 실시간 렌더 ── */
const HERO_PICKS = ['s-fresh-green', 's-meat-red', 's-flash', 's-sea-blue'];

function won(n) { return Number(n || 0).toLocaleString('ko-KR'); }

async function buildHeroCard(p) {
  const card = document.createElement('div');
  card.className = 'hero-shot';
  card.dataset.sample = p.id;
  const cv = document.createElement('canvas');
  cv.width = 300; cv.height = 400;
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', p.name + ' 샘플 POP 미리보기');
  card.appendChild(cv);
  const tag = document.createElement('span'); tag.className = 'tag';
  tag.textContent = p.cat + ' · ' + (p.badge || p.name);
  const b = document.createElement('b');
  b.textContent = p.item + ' ' + won(p.sale) + '원' + (p.orig ? ' (정상 ' + won(p.orig) + '원)' : '');
  const i = document.createElement('i');
  i.textContent = p.spec || '';
  card.appendChild(tag); card.appendChild(b); card.appendChild(i);
  const img = await loadPhoto(p.photo);
  try { drawThumb(cv, makePop(p), img, 300); } catch (e) { /* 캔버스 실패 시 글자만 */ }
  card.dataset.ready = '1';
  return card;
}

async function renderHeroGallery() {
  const grid = document.querySelector('#heroGalleryGrid');
  if (!grid) return;
  /* 동적 틀 목록(data/pop-templates.json)을 먼저 받아야 샘플마다 제 틀(fresh·timesale…)로 그려진다 */
  try { await loadTemplates(); } catch (e) { /* 무시 */ }
  grid.textContent = '';
  const picks = HERO_PICKS.map((id) => SAMPLES.find((s) => s.id === id)).filter(Boolean);
  const cards = await Promise.all(picks.map((p) => buildHeroCard(p)));
  cards.forEach((c) => grid.appendChild(c));
}

function boot() {
  renderHeroGallery();
  if (!document.querySelector('#sampleGrid')) return;
  renderChips();
  renderGrid();
}

document.addEventListener('DOMContentLoaded', boot);

export { applySample };
