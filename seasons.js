/* 📅 1년 12달 시즌·이벤트 대표이미지 — 자체 제작 SVG → 캔버스 렌더 (0원 · 생성 한도 없음)
 *  · 외부 이미지를 가져오지 않고 코드로 그립니다. 저작권 걱정 없이 매장 POP·전단지에 씁니다.
 *  · 달(1~12월) + 상시(0) 로 묶여 있고, 12월이면 12월이 먼저 보입니다.
 */

const FONTS = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';

/* ── 목록 ── */
export const SEASONS = [
  { id: 'jan-newyear', month: 1, title: '새해 복 많이 받으세요', sub: '신정 · 새해 특가', motif: 'fireworks', pal: ['#101C4A', '#24408F', '#FFD24A', '#FF6B6B'] },
  { id: 'jan-first', month: 1, title: '새해 첫 특가', sub: '1월 한정', motif: 'rays', pal: ['#B3121F', '#E11D2E', '#FFD24A', '#FFF3D0'] },

  { id: 'feb-seollal', month: 2, title: '설날 명절 대전', sub: '세배 · 선물세트', motif: 'lantern', pal: ['#7C0F1B', '#C2151F', '#FFD24A', '#FFE9A8'] },
  { id: 'feb-valentine', month: 2, title: '밸런타인데이', sub: '초콜릿 · 달콤 특가', motif: 'hearts', pal: ['#7A1230', '#D6336C', '#FF9EC4', '#FFE3EE'] },
  { id: 'feb-daeboreum', month: 2, title: '정월대보름', sub: '보름달 · 부럼', motif: 'moon', pal: ['#1B1B2F', '#3A3A5E', '#FFE1A3', '#FFB86B'] },

  { id: 'mar-samil', month: 3, title: '삼일절 기념', sub: '겨레의 봄', motif: 'flag', pal: ['#F4F1EA', '#DCE3EF', '#CD2E3A', '#0047A0'] },
  { id: 'mar-samgyeop', month: 3, title: '삼겹살데이 3·3', sub: '오늘은 고기다', motif: 'grill', pal: ['#2A1208', '#5A2A12', '#FF8A3D', '#FFD24A'] },
  { id: 'mar-white', month: 3, title: '화이트데이', sub: '달콤한 사탕', motif: 'candy', pal: ['#F7E9F3', '#F2C6DE', '#E85D8A', '#FFFFFF'] },
  { id: 'mar-spring', month: 3, title: '봄맞이 새단장', sub: '봄 신상 · 봄나물', motif: 'blossom', pal: ['#FDF2F5', '#F7D3DE', '#E86A8C', '#8FB98A'] },

  { id: 'apr-tree', month: 4, title: '식목일 · 새싹', sub: '봄 채소 · 묘목', motif: 'leaves', pal: ['#EAF4E4', '#CEE7C2', '#2E7D32', '#8BC34A'] },
  { id: 'apr-picnic', month: 4, title: '봄 피크닉', sub: '도시락 · 과일', motif: 'blossom', pal: ['#EAF6F2', '#BFE3D6', '#3FA37C', '#F6C1D0'] },

  { id: 'may-kids', month: 5, title: '어린이날 축하', sub: '아이 간식 · 선물', motif: 'balloons', pal: ['#EAF3FF', '#BFD9FF', '#FF6B6B', '#FFD24A'] },
  { id: 'may-parents', month: 5, title: '어버이날 감사', sub: '카네이션 · 효도', motif: 'blossom', pal: ['#FFF3F1', '#FFD9D2', '#D64550', '#7FA87A'] },
  { id: 'may-family', month: 5, title: '가정의 달', sub: '온 가족 장보기', motif: 'hearts', pal: ['#FFF6EC', '#FFE0C7', '#E1701A', '#F7B267'] },

  { id: 'jun-memorial', month: 6, title: '현충일 추념', sub: '감사의 마음', motif: 'ribbon', pal: ['#F2F3F5', '#D8DBE0', '#33363D', '#7C828C'] },
  { id: 'jun-summer', month: 6, title: '초여름 상큼', sub: '수박 · 냉면 · 음료', motif: 'sun', pal: ['#E6F7FB', '#BEE8F2', '#0E8FA8', '#FFD24A'] },

  { id: 'jul-bok', month: 7, title: '초복·중복 보양식', sub: '삼계탕 · 장어', motif: 'flame', pal: ['#2B0B06', '#6B1A0B', '#FF6B2C', '#FFD24A'] },
  { id: 'jul-vacance', month: 7, title: '휴가철 특가', sub: '여행 · 캠핑', motif: 'waves', pal: ['#06334F', '#0C6C93', '#57D8FF', '#FFE9A8'] },

  { id: 'aug-malbok', month: 8, title: '말복 보양 특가', sub: '더위 먹보', motif: 'flame', pal: ['#301005', '#7A2A0C', '#FF9F45', '#FFE08A'] },
  { id: 'aug-liberation', month: 8, title: '광복절', sub: '감사와 기쁨', motif: 'flag', pal: ['#F4F1EA', '#E6ECF7', '#CD2E3A', '#0047A0'] },

  { id: 'sep-chuseok', month: 9, title: '추석 명절 선물', sub: '선물세트 · 한우', motif: 'gift', pal: ['#12224E', '#2A4380', '#D9B25C', '#F4E9C9'] },
  { id: 'sep-autumn', month: 9, title: '가을 햇과일', sub: '사과 · 배 · 샤인', motif: 'leaves', pal: ['#FDF3E3', '#F5DDB6', '#B4611B', '#D9A441'] },

  { id: 'oct-hangul', month: 10, title: '한글날 기념', sub: '우리말 우리먹거리', motif: 'confetti', pal: ['#F7F4EC', '#E7E1D2', '#1B3A6B', '#C0392B'] },
  { id: 'oct-halloween', month: 10, title: '할로윈 데이', sub: '호박 · 달콤간식', motif: 'pumpkin', pal: ['#1B0E2A', '#3D1B57', '#FF8A1E', '#B6E36B'] },

  { id: 'nov-ppeppero', month: 11, title: '빼빼로데이', sub: '달콤한 선물', motif: 'sticks', pal: ['#2A1018', '#6B1E33', '#E85D8A', '#FFE08A'] },
  { id: 'nov-kimjang', month: 11, title: '김장철', sub: '배추 · 무 · 젓갈', motif: 'leaves', pal: ['#F2F7EC', '#DCEBCB', '#3E7A34', '#C0392B'] },

  { id: 'dec-xmas', month: 12, title: '메리 크리스마스', sub: '연말 선물 · 케이크', motif: 'snow', pal: ['#0B1F3A', '#14406B', '#E11D2E', '#F4E9C9'] },
  { id: 'dec-yearend', month: 12, title: '연말결산 · 송년세일', sub: '한 해 마무리 특가', motif: 'confetti', pal: ['#14163A', '#2B2F63', '#D9B25C', '#FF6B6B'] },

  { id: 'always-weekend', month: 0, title: '주말 특가 대잔치', sub: '금·토·일 한정', motif: 'rays', pal: ['#B3121F', '#E11D2E', '#FFD24A', '#FFFFFF'] },
  { id: 'always-flash', month: 0, title: '반짝 타임세일', sub: '오늘만 이 가격', motif: 'rays', pal: ['#141414', '#2B2B2B', '#FFD400', '#FFFFFF'] },
  { id: 'always-open', month: 0, title: '창립 · 개업 기념', sub: '감사 기념 특가', motif: 'confetti', pal: ['#12224E', '#2A4380', '#E11D2E', '#FFD24A'] },
];

export const MONTH_LABEL = ['상시', '1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
export function seasonById(id) { return SEASONS.find((s) => s.id === id) || null; }
export function seasonsForMonth(m) { return SEASONS.filter((s) => s.month === Number(m)); }

/* ── 유틸 ── */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const f = (n) => Math.round(n * 100) / 100;

/* ── 모티프 ── */
const MOTIFS = {
  rays(W, H, p) {
    const cx = W * 0.78, cy = H * 0.32, R = Math.max(W, H) * 1.5;
    let out = '';
    for (let i = 0; i < 18; i++) {
      const a1 = (i / 18) * Math.PI * 2, a2 = a1 + 0.13;
      out += `<path d="M${cx} ${cy} L${f(cx + Math.cos(a1) * R)} ${f(cy + Math.sin(a1) * R)} L${f(cx + Math.cos(a2) * R)} ${f(cy + Math.sin(a2) * R)} Z" fill="${p[3]}" opacity="${i % 2 ? 0.10 : 0.18}"/>`;
    }
    out += `<circle cx="${cx}" cy="${cy}" r="${H * 0.26}" fill="${p[3]}" opacity="0.28"/>`;
    return out;
  },
  confetti(W, H, p) {
    const r = rng(hash(p.join('')));
    let out = '';
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * H, w = 10 + r() * 42, h = 6 + r() * 14, rot = r() * 360;
      out += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="3" fill="${[p[2], p[3], '#FFFFFF'][i % 3]}" opacity="${f(0.25 + r() * 0.5)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})"/>`;
    }
    for (let i = 0; i < 7; i++) {
      const x = r() * W, y = r() * H;
      out += `<path d="M${f(x)} ${f(y)} q 60 -40 120 10 t 120 -20" stroke="${p[3]}" stroke-width="5" fill="none" opacity="0.3"/>`;
    }
    return out;
  },
  fireworks(W, H, p) {
    const r = rng(hash('fw' + p.join('')));
    let out = '';
    for (let b = 0; b < 4; b++) {
      const cx = W * (0.16 + b * 0.24), cy = H * (0.22 + (b % 2) * 0.2), R = H * (0.16 + r() * 0.12);
      const col = [p[2], p[3], '#FFFFFF'][b % 3];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        out += `<line x1="${f(cx)}" y1="${f(cy)}" x2="${f(cx + Math.cos(a) * R)}" y2="${f(cy + Math.sin(a) * R)}" stroke="${col}" stroke-width="${f(H * 0.012)}" opacity="0.75" stroke-linecap="round"/>`;
        out += `<circle cx="${f(cx + Math.cos(a) * R * 1.08)}" cy="${f(cy + Math.sin(a) * R * 1.08)}" r="${f(H * 0.012)}" fill="${col}" opacity="0.85"/>`;
      }
      out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(H * 0.03)}" fill="#FFFFFF" opacity="0.9"/>`;
    }
    return out;
  },
  lantern(W, H, p) {
    let out = '';
    for (let i = 0; i < 5; i++) {
      const cx = W * (0.12 + i * 0.19), cy = H * (0.28 + (i % 2) * 0.12), rx = H * 0.09, ry = H * 0.12;
      out += `<line x1="${f(cx)}" y1="0" x2="${f(cx)}" y2="${f(cy - ry)}" stroke="${p[3]}" stroke-width="3" opacity="0.5"/>`;
      out += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${p[3]}" opacity="0.92"/>`;
      out += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx * 0.62)}" ry="${f(ry * 0.9)}" fill="${p[2]}" opacity="0.55"/>`;
      out += `<rect x="${f(cx - rx * 0.7)}" y="${f(cy - ry - 8)}" width="${f(rx * 1.4)}" height="10" rx="4" fill="${p[2]}"/>`;
      out += `<rect x="${f(cx - rx * 0.5)}" y="${f(cy + ry - 2)}" width="${f(rx)}" height="8" rx="3" fill="${p[2]}"/>`;
    }
    return out;
  },
  hearts(W, H, p) {
    const r = rng(hash('ht'));
    let out = '';
    for (let i = 0; i < 22; i++) {
      const x = r() * W, y = r() * H, s = H * (0.04 + r() * 0.09), rot = -25 + r() * 50;
      out += `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s / 20)})" d="M0 6 C -14 -6 -22 6 0 24 C 22 6 14 -6 0 6 Z" fill="${[p[2], p[3], '#FFFFFF'][i % 3]}" opacity="${f(0.3 + r() * 0.55)}"/>`;
    }
    return out;
  },
  moon(W, H, p) {
    return `
      <circle cx="${W * 0.74}" cy="${H * 0.32}" r="${H * 0.30}" fill="${p[3]}" opacity="0.18"/>
      <circle cx="${W * 0.74}" cy="${H * 0.32}" r="${H * 0.23}" fill="${p[2]}" opacity="0.95"/>
      <circle cx="${W * 0.70}" cy="${H * 0.28}" r="${H * 0.05}" fill="#E9C27A" opacity="0.35"/>
      <circle cx="${W * 0.79}" cy="${H * 0.38}" r="${H * 0.035}" fill="#E9C27A" opacity="0.3"/>
      <path d="M0 ${H * 0.74} q ${W * 0.18} ${-H * 0.06} ${W * 0.36} 0 t ${W * 0.36} 0 t ${W * 0.36} 0 V${H} H0 Z" fill="#0E0E1A" opacity="0.55"/>
      <path d="M0 ${H * 0.84} q ${W * 0.2} ${-H * 0.05} ${W * 0.4} 0 t ${W * 0.4} 0 t ${W * 0.4} 0 V${H} H0 Z" fill="#07070F" opacity="0.6"/>`;
  },
  flag(W, H, p) {
    return `
      <rect width="${W}" height="${H}" fill="${p[0]}"/>
      <circle cx="${W * 0.5}" cy="${H * 0.5}" r="${H * 0.26}" fill="${p[3]}"/>
      <path d="M${W * 0.5} ${H * 0.24} a ${H * 0.13} ${H * 0.13} 0 0 1 0 ${H * 0.26} a ${H * 0.13} ${H * 0.13} 0 0 0 0 ${H * 0.26} a ${H * 0.26} ${H * 0.26} 0 0 0 0 -${H * 0.52} Z" fill="${p[2]}"/>
      <circle cx="${W * 0.5}" cy="${H * 0.37}" r="${H * 0.13}" fill="${p[2]}"/>
      ${[0, 1, 2].map((i) => `<rect x="${W * 0.18}" y="${H * (0.26 + i * 0.05)}" width="${W * 0.12}" height="${H * 0.024}" fill="#1B1B1B" opacity="0.85"/>`).join('')}
      ${[0, 1, 2].map((i) => `<rect x="${W * 0.70}" y="${H * (0.68 + i * 0.05)}" width="${W * 0.12}" height="${H * 0.024}" fill="#1B1B1B" opacity="0.85"/>`).join('')}`;
  },
  grill(W, H, p) {
    let out = `<rect y="${H * 0.62}" width="${W}" height="${H * 0.38}" fill="#1A0C06" opacity="0.8"/>`;
    for (let i = 0; i < 9; i++) {
      out += `<line x1="0" y1="${f(H * 0.66 + i * H * 0.04)}" x2="${W}" y2="${f(H * 0.66 + i * H * 0.04)}" stroke="${p[2]}" stroke-width="3" opacity="0.25"/>`;
    }
    for (let i = 0; i < 4; i++) {
      const cx = W * (0.2 + i * 0.2), cy = H * 0.7;
      out += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(H * 0.14)}" ry="${f(H * 0.06)}" fill="${p[2]}" opacity="0.9"/>`;
      out += `<ellipse cx="${f(cx - H * 0.03)}" cy="${f(cy - H * 0.02)}" rx="${f(H * 0.07)}" ry="${f(H * 0.025)}" fill="#FFF1DC" opacity="0.35"/>`;
    }
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.3 + i * 0.2);
      out += `<path d="M${f(cx)} ${H * 0.55} q ${f(H * 0.06)} ${-H * 0.12} 0 ${-H * 0.2} q ${-f(H * 0.06)} ${-H * 0.1} ${f(H * 0.02)} ${-H * 0.16}" stroke="${p[3]}" stroke-width="${f(H * 0.02)}" fill="none" opacity="0.5" stroke-linecap="round"/>`;
    }
    return out;
  },
  candy(W, H, p) {
    let out = '';
    for (let i = 0; i < 6; i++) {
      const cx = W * (0.1 + i * 0.17), cy = H * (0.35 + (i % 2) * 0.28), R = H * (0.1 + (i % 3) * 0.03);
      out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="#FFFFFF" opacity="0.95"/>`;
      for (let k = 0; k < 8; k++) {
        const a1 = (k / 8) * Math.PI * 2, a2 = a1 + Math.PI / 8;
        out += `<path d="M${f(cx)} ${f(cy)} L${f(cx + Math.cos(a1) * R)} ${f(cy + Math.sin(a1) * R)} A ${f(R)} ${f(R)} 0 0 1 ${f(cx + Math.cos(a2) * R)} ${f(cy + Math.sin(a2) * R)} Z" fill="${p[2]}" opacity="0.85"/>`;
      }
    }
    return out;
  },
  blossom(W, H, p) {
    const r = rng(hash('bl'));
    let out = `<path d="M0 ${H * 0.9} q ${W * 0.3} ${-H * 0.35} ${W * 0.62} ${-H * 0.5}" stroke="#6B4B2A" stroke-width="${f(H * 0.02)}" fill="none" opacity="0.65"/>`;
    for (let i = 0; i < 26; i++) {
      const cx = r() * W, cy = r() * H * 0.85, R = H * (0.03 + r() * 0.05);
      const col = i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? p[2] : p[3];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        out += `<circle cx="${f(cx + Math.cos(a) * R)}" cy="${f(cy + Math.sin(a) * R)}" r="${f(R * 0.9)}" fill="${col}" opacity="${f(0.5 + r() * 0.4)}"/>`;
      }
      out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.5)}" fill="${p[2]}" opacity="0.6"/>`;
    }
    return out;
  },
  balloons(W, H, p) {
    let out = '';
    for (let i = 0; i < 7; i++) {
      const cx = W * (0.1 + i * 0.13), cy = H * (0.24 + (i % 3) * 0.12), R = H * (0.08 + (i % 2) * 0.03);
      const col = [p[2], p[3], '#7FB3FF', '#FFFFFF'][i % 4];
      out += `<line x1="${f(cx)}" y1="${f(cy + R)}" x2="${f(cx + (i % 2 ? 14 : -14))}" y2="${H * 0.92}" stroke="#B9C4D6" stroke-width="2" opacity="0.7"/>`;
      out += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(R * 0.85)}" ry="${f(R)}" fill="${col}" opacity="0.95"/>`;
      out += `<ellipse cx="${f(cx - R * 0.3)}" cy="${f(cy - R * 0.35)}" rx="${f(R * 0.22)}" ry="${f(R * 0.3)}" fill="#FFFFFF" opacity="0.55"/>`;
      out += `<path d="M${f(cx)} ${f(cy + R)} l -8 12 l 16 0 Z" fill="${col}"/>`;
    }
    return out;
  },
  ribbon(W, H, p) {
    return `
      <rect width="${W}" height="${H}" fill="${p[0]}"/>
      <path d="M${-W * 0.1} ${H} L${W * 0.42} ${-H * 0.1} L${W * 0.52} ${-H * 0.1} L${W * 0.02} ${H} Z" fill="${p[2]}" opacity="0.85"/>
      <path d="M${W * 0.62} ${H} L${W * 0.92} ${H * 0.45} L${W * 0.99} ${H * 0.45} L${W * 0.70} ${H} Z" fill="${p[2]}" opacity="0.7"/>
      <circle cx="${W * 0.66}" cy="${H * 0.3}" r="${H * 0.035}" fill="#FFFFFF" opacity="0.9"/>
      <circle cx="${W * 0.7}" cy="${H * 0.26}" r="${H * 0.025}" fill="#FFFFFF" opacity="0.8"/>`;
  },
  sun(W, H, p) {
    let out = `<circle cx="${W * 0.8}" cy="${H * 0.24}" r="${H * 0.19}" fill="${p[3]}" opacity="0.95"/>`;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      out += `<line x1="${f(W * 0.8 + Math.cos(a) * H * 0.21)}" y1="${f(H * 0.24 + Math.sin(a) * H * 0.21)}" x2="${f(W * 0.8 + Math.cos(a) * H * 0.3)}" y2="${f(H * 0.24 + Math.sin(a) * H * 0.3)}" stroke="${p[3]}" stroke-width="${f(H * 0.014)}" stroke-linecap="round" opacity="0.8"/>`;
    }
    out += `<circle cx="${W * 0.24}" cy="${H * 0.7}" r="${H * 0.22}" fill="${p[2]}" opacity="0.85"/>`;
    out += `<path d="M${W * 0.24 - H * 0.22} ${H * 0.7} a ${H * 0.22} ${H * 0.22} 0 0 1 ${H * 0.44} 0" fill="${p[3]}" opacity="0.4"/>`;
    for (let i = 0; i < 5; i++) {
      out += `<ellipse cx="${f(W * (0.2 + i * 0.06))}" cy="${f(H * 0.74)}" rx="4" ry="6" fill="#2A1A12" opacity="0.75"/>`;
    }
    return out;
  },
  flame(W, H, p) {
    let out = `<ellipse cx="${W * 0.5}" cy="${H * 0.92}" rx="${W * 0.5}" ry="${H * 0.2}" fill="${p[2]}" opacity="0.25"/>`;
    for (let i = 0; i < 7; i++) {
      const cx = W * (0.14 + i * 0.12), h = H * (0.3 + (i % 3) * 0.12);
      out += `<path d="M${f(cx)} ${H * 0.95} q ${f(-h * 0.35)} ${f(-h * 0.5)} 0 ${f(-h)} q ${f(h * 0.35)} ${f(h * 0.5)} ${f(h * 0.18)} ${f(h * 0.1)} q ${f(h * 0.3)} ${f(-h * 0.35)} ${f(h * 0.1)} ${f(-h * 0.55)} q ${f(h * 0.4)} ${f(h * 0.6)} 0 ${f(h)} Z" fill="${i % 2 ? p[3] : p[2]}" opacity="0.8"/>`;
    }
    return out;
  },
  waves(W, H, p) {
    let out = `<circle cx="${W * 0.78}" cy="${H * 0.24}" r="${H * 0.13}" fill="${p[3]}" opacity="0.9"/>`;
    for (let k = 0; k < 4; k++) {
      const y = H * (0.55 + k * 0.12);
      out += `<path d="M0 ${f(y)} q ${W * 0.12} ${-H * 0.07} ${W * 0.25} 0 t ${W * 0.25} 0 t ${W * 0.25} 0 t ${W * 0.25} 0 V${H} H0 Z" fill="${k % 2 ? p[2] : '#FFFFFF'}" opacity="${0.16 + k * 0.09}"/>`;
    }
    return out;
  },
  leaves(W, H, p) {
    const r = rng(hash('lv'));
    let out = '';
    for (let i = 0; i < 20; i++) {
      const x = r() * W, y = r() * H, s = H * (0.05 + r() * 0.08), rot = r() * 360;
      out += `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s / 30)})" d="M0 0 C 30 -20 60 -6 0 36 C -60 -6 -30 -20 0 0 Z" fill="${[p[2], p[3], '#FFFFFF'][i % 3]}" opacity="${f(0.35 + r() * 0.5)}"/>`;
    }
    return out;
  },
  pumpkin(W, H, p) {
    let out = `<circle cx="${W * 0.82}" cy="${H * 0.2}" r="${H * 0.1}" fill="${p[3]}" opacity="0.85"/>`;
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.28 + i * 0.26), cy = H * (0.66 + (i % 2) * 0.06), rx = H * (0.15 - i * 0.02), ry = H * (0.12 - i * 0.015);
      out += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${p[2]}" opacity="0.95"/>`;
      out += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx * 0.6)}" ry="${f(ry)}" fill="#FFA94D" opacity="0.5"/>`;
      out += `<rect x="${f(cx - 6)}" y="${f(cy - ry - 12)}" width="12" height="16" rx="4" fill="#4B7A2A"/>`;
      out += `<path transform="translate(${f(cx)} ${f(cy)})" d="M-16 -6 l 8 10 l 10 -10 l 10 10 l 8 -10" stroke="#3A1A08" stroke-width="4" fill="none" opacity="0.6" stroke-linecap="round"/>`;
    }
    return out;
  },
  snow(W, H, p) {
    const r = rng(hash('sn'));
    let out = '';
    for (let i = 0; i < 90; i++) {
      out += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(2 + r() * 7)}" fill="#FFFFFF" opacity="${f(0.2 + r() * 0.6)}"/>`;
    }
    const cx = W * 0.78, base = H * 0.86;
    out += `<rect x="${f(cx - 10)}" y="${f(base - 40)}" width="20" height="44" fill="#6B4B2A"/>`;
    for (let i = 0; i < 3; i++) {
      const yy = base - 40 - i * H * 0.14, wdt = H * (0.24 - i * 0.05);
      out += `<path d="M${f(cx - wdt)} ${f(yy)} L${f(cx)} ${f(yy - H * 0.2)} L${f(cx + wdt)} ${f(yy)} Z" fill="${p[2]}" opacity="0.95"/>`;
    }
    out += `<path d="M${f(cx)} ${f(base - 40 - 3 * H * 0.14 - H * 0.2)} l 8 18 l 20 4 l -14 14 l 3 20 l -17 -10 l -17 10 l 3 -20 l -14 -14 l 20 -4 Z" fill="${p[3]}"/>`;
    for (let i = 0; i < 6; i++) {
      out += `<circle cx="${f(W * (0.1 + i * 0.12))}" cy="${f(H * (0.2 + (i % 3) * 0.16))}" r="${f(H * 0.02)}" fill="${[p[3], '#FFFFFF', '#7FD1FF'][i % 3]}" opacity="0.85"/>`;
    }
    return out;
  },
  gift(W, H, p) {
    const box = (x, y, w, h, c1, c2) => `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c1}"/>
      <rect x="${x + w * 0.42}" y="${y}" width="${w * 0.16}" height="${h}" fill="${c2}" opacity="0.95"/>
      <rect x="${x}" y="${y + h * 0.36}" width="${w}" height="${h * 0.14}" fill="${c2}" opacity="0.95"/>
      <path d="M${x + w / 2} ${y} q ${-w * 0.22} ${-h * 0.22} ${-w * 0.02} ${h * 0.05} q ${w * 0.24} ${-h * 0.3} ${w * 0.02} ${-h * 0.05} Z" fill="${c2}"/>`;
    let out = '';
    out += box(W * 0.12, H * 0.42, W * 0.26, H * 0.4, p[2], p[3]);
    out += box(W * 0.44, H * 0.52, W * 0.2, H * 0.3, '#E7D7B0', p[2]);
    out += box(W * 0.68, H * 0.38, W * 0.24, H * 0.44, p[2], '#F4E9C9');
    return out;
  },
  sticks(W, H, p) {
    let out = '';
    for (let i = 0; i < 9; i++) {
      const x = W * (0.08 + i * 0.1), rot = -12 + (i % 3) * 10;
      out += `<g transform="rotate(${rot} ${f(x)} ${f(H * 0.5)})">
        <rect x="${f(x - 12)}" y="${H * 0.18}" width="24" height="${H * 0.64}" rx="12" fill="${i % 2 ? p[2] : '#F7E3C6'}"/>
        <rect x="${f(x - 12)}" y="${H * 0.18}" width="24" height="${H * 0.2}" rx="10" fill="#5A3418" opacity="0.85"/>
      </g>`;
    }
    return out;
  },
};

/* ── SVG 만들기 ── */
export function seasonSvg(item, W = 1200, H = 800) {
  const p = item.pal;
  const motif = MOTIFS[item.motif] || MOTIFS.confetti;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/>
      </linearGradient>
      <radialGradient id="vg" cx="50%" cy="38%" r="78%">
        <stop offset="0.45" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.34"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    ${motif(W, H, p)}
    <rect width="${W}" height="${H}" fill="url(#vg)"/>
    <rect y="${H * 0.55}" width="${W}" height="${H * 0.45}" fill="#000000" opacity="0.28"/>
  </svg>`;
}

function svgImage(svg) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('svg'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

/* 캔버스에 그리기 (제목 문구 포함) */
export async function drawSeason(canvas, item, W = 1200, H = 800, opt = {}) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  try {
    const img = await svgImage(seasonSvg(item, W, H));
    ctx.drawImage(img, 0, 0, W, H);
  } catch (e) {
    ctx.fillStyle = item.pal[1];
    ctx.fillRect(0, 0, W, H);
  }
  if (opt.label !== false) {
    const scale = W / 1200;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `800 ${Math.round(62 * scale)}px ${FONTS}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 14 * scale;
    ctx.fillText(item.title, 58 * scale, H - 92 * scale);
    ctx.shadowBlur = 0;
    ctx.font = `700 ${Math.round(30 * scale)}px ${FONTS}`;
    ctx.globalAlpha = 0.9;
    ctx.fillText(item.sub || '', 60 * scale, H - 46 * scale);
    ctx.globalAlpha = 1;
  }
  return canvas;
}

export async function seasonBlobUrl(item, W = 1200, H = 800, opt = {}) {
  const c = document.createElement('canvas');
  await drawSeason(c, item, W, H, opt);
  const blob = await new Promise((r) => c.toBlob((b) => r(b), 'image/jpeg', 0.92));
  return blob ? URL.createObjectURL(blob) : '';
}

export async function seasonThumb(canvas, item, w = 168) {
  const h = Math.round((w * 2) / 3);
  await drawSeason(canvas, item, Math.round(w * 2), Math.round(h * 2), { label: false });
  return canvas;
}
