/* ============================================================
 * 마트팝 프로 — 언어·통화 자동 선택 (i18n / fx)
 * 파일 위치(전환 시): repos/mart-pop-studio/commercial/i18n.js
 * 상태: 설계안 + 실행 가능한 참조 구현.
 *
 * 감지 우선순위
 *   1. URL 파라미터 ?lang= / ?cur= (공유 링크·검색 유입)
 *   2. 사용자가 이전에 고른 값(localStorage)
 *   3. 로그인 계정의 locale / country_code (서버 값)
 *   4. navigator.languages (브라우저 언어 순서)
 *   5. Intl.DateTimeFormat().resolvedOptions().timeZone 로 국가 추정
 *   6. 기본값 ko / KRW
 *
 * IP 지오로케이션은 쓰지 않는다(개인정보 최소수집). 서버(Cloudflare 등)가
 * 제공하는 국가 코드는 위 4·5가 모두 실패할 때만 참고한다.
 * ============================================================ */

export const SUPPORTED = {
  ko: { name: '한국어', currency: 'KRW', dateLocale: 'ko-KR' },
  en: { name: 'English', currency: 'USD', dateLocale: 'en-US' },
  ja: { name: '日本語', currency: 'JPY', dateLocale: 'ja-JP' },
  // 2차 확장(오픈 후): es, vi, id, th — 통화만 먼저 열고 언어는 뒤에 붙여도 된다.
};

const TZ_COUNTRY = {
  'Asia/Seoul': { lang: 'ko', cur: 'KRW' },
  'Asia/Tokyo': { lang: 'ja', cur: 'JPY' },
  'Asia/Shanghai': { lang: 'en', cur: 'USD' },   // 중국어 UI는 기본 미제공(정책 결정 전)
  'Asia/Taipei': { lang: 'en', cur: 'TWD' },
  'Asia/Ho_Chi_Minh': { lang: 'en', cur: 'VND' },
  'Asia/Bangkok': { lang: 'en', cur: 'THB' },
  'Asia/Jakarta': { lang: 'en', cur: 'IDR' },
  'Asia/Singapore': { lang: 'en', cur: 'SGD' },
  'Europe/London': { lang: 'en', cur: 'GBP' },
  'Australia/Sydney': { lang: 'en', cur: 'AUD' },
  'America/Toronto': { lang: 'en', cur: 'CAD' },
  'America/New_York': { lang: 'en', cur: 'USD' },
  'America/Los_Angeles': { lang: 'en', cur: 'USD' },
};

const LANG_COUNTRY_CUR = {
  ko: 'KRW', ja: 'JPY', en: 'USD',
  'en-GB': 'GBP', 'en-AU': 'AUD', 'en-CA': 'CAD', 'en-SG': 'SGD',
  de: 'EUR', fr: 'EUR', es: 'EUR', it: 'EUR', nl: 'EUR', pt: 'EUR',
  'zh-TW': 'TWD', vi: 'VND', th: 'THB', id: 'IDR',
};

/* ── 감지 ───────────────────────────────────────────────── */
export function detectLocale(account = null) {
  const q = new URLSearchParams(location.search);
  const fromUrl = q.get('lang');
  if (fromUrl && SUPPORTED[fromUrl]) return fromUrl;

  const saved = safeGet('mps.lang');
  if (saved && SUPPORTED[saved]) return saved;

  if (account?.locale && SUPPORTED[account.locale]) return account.locale;

  const langs = navigator.languages?.length ? navigator.languages : [navigator.language || 'ko'];
  for (const tag of langs) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (SUPPORTED[base]) return base;
  }

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (TZ_COUNTRY[tz]) return TZ_COUNTRY[tz].lang;

  return 'ko';
}

/* 통화는 '언어'가 아니라 '사는 곳'으로 정한다.
 * 한국어를 쓰는 LA 한인 마트는 UI는 한국어, 결제는 USD여야 한다.
 * 그래서 언어(ko)에서 통화(KRW)를 역추론하지 않는다. */
export function detectCurrency(locale, account = null) {
  const q = new URLSearchParams(location.search);
  const fromUrl = q.get('cur');
  if (fromUrl && /^[A-Z]{3}$/.test(fromUrl)) return fromUrl;

  const saved = safeGet('mps.cur');
  if (saved && /^[A-Z]{3}$/.test(saved)) return saved;

  if (account?.currency) return account.currency;          // 계정 국가 기준(가장 정확)

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (TZ_COUNTRY[tz]) return TZ_COUNTRY[tz].cur;           // 기기 시간대

  const region = navigator.languages?.[0] || navigator.language || '';
  if (LANG_COUNTRY_CUR[region.toLowerCase()]) return LANG_COUNTRY_CUR[region.toLowerCase()];

  const base = region.toLowerCase().split('-')[0];
  if (['ko', 'ja'].includes(base)) return base === 'ko' ? 'KRW' : 'JPY';
  if (LANG_COUNTRY_CUR[base]) return LANG_COUNTRY_CUR[base];

  return SUPPORTED[locale]?.currency || 'USD';
}

/* ── 금액 표시 ──────────────────────────────────────────── */
export const CURRENCY_META = {
  KRW: { exp: 0, locale: 'ko-KR' }, USD: { exp: 2, locale: 'en-US' },
  JPY: { exp: 0, locale: 'ja-JP' }, EUR: { exp: 2, locale: 'de-DE' },
  GBP: { exp: 2, locale: 'en-GB' }, TWD: { exp: 0, locale: 'zh-TW' },
  SGD: { exp: 2, locale: 'en-SG' }, AUD: { exp: 2, locale: 'en-AU' },
  CAD: { exp: 2, locale: 'en-CA' }, THB: { exp: 2, locale: 'th-TH' },
  VND: { exp: 0, locale: 'vi-VN' }, IDR: { exp: 0, locale: 'id-ID' },
};

/** amount_minor(최소단위 정수)를 현지 통화 표기로. 예: 19900 KRW → ₩19,900 */
export function formatMoney(amountMinor, currency = 'KRW', { locale, compact = false } = {}) {
  const meta = CURRENCY_META[currency] || { exp: 2, locale: 'en-US' };
  const value = amountMinor / 10 ** meta.exp;
  try {
    return new Intl.NumberFormat(locale || meta.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: meta.exp === 0 ? 0 : (Number.isInteger(value) ? 0 : meta.exp),
      maximumFractionDigits: meta.exp,
      notation: compact ? 'compact' : 'standard',
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString()}`;
  }
}

/** 세금 표기: 통화권별로 '부가세 포함/별도'를 반드시 다르게 보여 준다. */
export function taxLabel(currency, lang) {
  const inclusive = !['USD', 'CAD'].includes(currency);
  const table = {
    ko: inclusive ? '부가세 포함' : '세금 별도',
    en: inclusive ? 'incl. VAT' : 'excl. tax',
    ja: inclusive ? '税込' : '税別',
  };
  return table[lang] || table.en;
}

/** 연간 할인율: 가격표에서 계산해 표기(하드코딩 금지) */
export function annualDiscount(monthlyMinor, annualMinor) {
  if (!monthlyMinor || !annualMinor) return 0;
  return Math.round((1 - annualMinor / (monthlyMinor * 12)) * 1000) / 10; // 16.7
}

/* ── 저장·전환 ──────────────────────────────────────────── */
export function setLocale(lang) { safeSet('mps.lang', lang); document.documentElement.lang = lang; }
export function setCurrency(cur) { safeSet('mps.cur', cur); }

/** 통화를 바꿔도 실제 청구 통화와 다를 수 있음을 화면에 알린다(환율 오해 방지). */
export function isDisplayOnly(currency, billingCurrency = 'KRW') {
  return currency !== billingCurrency;
}

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

/* ── POP 안의 숫자·날짜도 함께 바뀌어야 한다 ─────────────
 * 마트 가격표는 UI만 번역해서는 안 된다.
 *  - 가격: 8,900원 → $6.49 (입력값이 원화면, 해외 매장은 현지가 입력)
 *  - 단위: 1.5kg 그대로, '1단/1송이'는 로마자 표기 + 설명
 *  - 날짜: 2026.12.17 → Dec 17, 2026
 *  - 폰트: 일본어 POP은 Noto Sans JP, 영문은 Inter — canvas 렌더 전
 *    document.fonts.ready 를 기다린 뒤 그린다(글자 깨짐 방지).
 */
