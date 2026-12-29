/* ============================================================
 * 마트팝 프로 — 상용화 · 90일 무료 체험 · 유료 전환 설정 (중앙 단일 창구)
 * 2026-12-27 · v3 상용화 전환 게이트
 *
 * 이 파일 하나만 고치면 유료 결제 흐름이 켜진다.
 *   ① 2027-01-02 ㈜선행 설립 → ② 통신판매업 신고 → ③ PG(토스페이먼츠/포트원) 계약
 *   → ④ 아래 enabled: true, checkoutUrl, merchantId, bizRegNo, mailOrderNo 채우기
 *
 * 절대 원칙
 *   - 지금은 enabled: false — 가짜 결제·카드 입력창·자동 청구는 어디에도 없다.
 *   - 체험(90일)이 끝나도 자동으로 유료 결제되지 않는다. 본인이 동의해 결제할 때만 전환.
 *   - 체험이 끝나도 저장한 POP는 삭제하지 않는다(읽기·백업 보장).
 * ============================================================ */

export const BILLING_CONFIG = Object.freeze({
  /* ── 전환 스위치 (01/02 법인 설립 + 통신판매업 신고 후 true + 아래 값 채움) ── */
  enabled: false,
  entity: '주식회사 선행 (2027-01-02 설립 예정)',
  entityShort: '㈜선행',
  entityNote: '법인 설립(2027-01-02 예정)과 통신판매업 신고를 마친 뒤 정식 결제가 열립니다.',
  pgProvider: 'tosspayments_or_portone',

  /* ── 요금 (부가세 포함 · KRW) ── */
  currency: 'KRW',
  vatIncluded: true,
  monthly: 9900,
  annual: 108900,
  annualPerMonth: 9075,
  monthlyWas: 19900,
  annualWas: 199000,
  annualFull: 118800, /* 월 요금 × 12개월 정가(1개월 무료 전) */
  storeAddon: 9900,

  /* ── 체험·유예 ── */
  trialDays: 90,
  graceDays: 7,
  expiringFromDays: 14, /* D-14 ~ D-1 전환 예고 배너 */

  /* ── 법인·PG 정보 (설립 후 채움 — 지금은 빈 값) ── */
  checkoutUrl: '',
  merchantId: '',
  bizRegNo: '',
  mailOrderNo: '',

  /* ── 안내 ── */
  supportEmail: 'wewinjps@gmail.com',
  termsUrl: 'commercial/terms.html'
});

export const PREVIEW_BILLING_VALUES = ['trial', 'expiring', 'expired', 'grace'];

/* 결제 흐름이 실제로 열렸는가 (스위치 + 체크아웃 주소 둘 다 있어야 함) */
export function billingReady(cfg = BILLING_CONFIG) {
  return !!(cfg && cfg.enabled === true && String(cfg.checkoutUrl || '').trim());
}

/* 원화·금액 표시 */
export function krw(n) {
  const v = Number(n);
  if (!isFinite(v) || v <= 0) return '';
  return Math.round(v).toLocaleString('ko-KR') + '원';
}

/* PG 결제 주소 (스위치가 켜졌을 때만 값이 나온다) */
export function checkoutHref(plan = 'monthly', username = '', cfg = BILLING_CONFIG) {
  if (!billingReady(cfg)) return '';
  const base = String(cfg.checkoutUrl || '').trim();
  try {
    const u = new URL(base, location.href);
    u.searchParams.set('plan', plan === 'annual' ? 'annual' : 'monthly');
    u.searchParams.set('pg', cfg.pgProvider || '');
    if (username) u.searchParams.set('ref_user', username);
    return u.toString();
  } catch (e) {
    return base;
  }
}

/* URL ?preview_billing=… 값을 안전하게 읽는다 (UI 미리보기 전용) */
export function readPreviewParam(search) {
  try {
    const v = String(new URLSearchParams(search == null ? location.search : search).get('preview_billing') || '').toLowerCase();
    return PREVIEW_BILLING_VALUES.includes(v) ? v : '';
  } catch (e) {
    return '';
  }
}

/* ── 계정 상태 → 단계 계산 ─────────────────────────────────
 * 반환: { stage, daysLeft, trialDays, preview, guest, locked, canCreate, canExport, paid, free }
 *   stage : 'guest'    로그인 전(비회원)
 *           'trial'    D-90 ~ D-15 (상단 얇은 배지)
 *           'expiring' D-14 ~ D-1  (전환 예고 배너)
 *           'grace'    만료 유예 기간(읽기·백업만)
 *           'expired'  D-0 만료 — 잠금(읽기·백업은 가능)
 *           'active'   유료 결제 중 또는 무료 이용 계정
 *
 * 미리보기 규칙: preview 값은 "더 잠그는 방향"으로만 작용한다.
 *   · 유료/무료 계정은 preview 로도 잠기지 않는다.
 *   · 이미 만료된 계정은 preview='trial'/'expiring' 로 풀리지 않는다.
 *   · 실제 권한 판단의 기준은 항상 서버 /api/martpop/account/me 응답이다.
 */
export function computeBillingState({ me = null, preview = '', cfg = BILLING_CONFIG } = {}) {
  const trialDays = Number(cfg.trialDays) || 90;
  const expiringFrom = Number(cfg.expiringFromDays) || 14;
  const pv = PREVIEW_BILLING_VALUES.includes(preview) ? preview : '';

  if (me) {
    const plan = String(me.plan || '').toLowerCase();
    const status = String(me.status || me.billing_state || '').toLowerCase();
    const planCode = String(me.plan_code || '').toLowerCase();

    /* v3.3 · 승인 마트(?vip=1) — 승인된 전용 계정은 체험·결제 안내를 보여 주지 않는다(무제한) */
    const vip = me.vip === true || me.unlimited === true || plan === 'vip';
    if (vip) {
      return { stage: 'active', daysLeft: 0, trialDays, preview: false, guest: false, locked: false, canCreate: true, canExport: true, paid: false, free: true, vip: true };
    }

    /* 유료 결제 완료 */
    const paid = ['monthly', 'annual', 'store', 'paid'].includes(plan) || status === 'paid' || planCode === 'paid';
    /* 서버가 status/plan 'free' 로 내려준 무료 이용 계정 = 제한 없음 (레거시 호환) */
    const free = status === 'free' || plan === 'free' || planCode === 'free' || planCode === 'lifetime_free';

    if (paid) {
      return { stage: 'active', daysLeft: 0, trialDays, preview: false, guest: false, locked: false, canCreate: true, canExport: true, paid: true, free: false };
    }
    if (free) {
      return { stage: 'active', daysLeft: 0, trialDays, preview: false, guest: false, locked: false, canCreate: true, canExport: true, paid: false, free: true };
    }

    const rawLeft = Number(me.trial_days_left);
    let days = isFinite(rawLeft) ? Math.max(0, Math.round(rawLeft)) : trialDays;
    const trialOver = me.trial_over === true || days <= 0;
    let stage = trialOver ? 'expired' : (days <= expiringFrom ? 'expiring' : 'trial');
    let usedPreview = false;

    /* 미리보기 — 잠금 방향으로만 */
    if (pv && pv !== 'trial') {
      const rank = { trial: 0, expiring: 1, expired: 2, grace: 2 };
      const curRank = rank[stage] == null ? 0 : rank[stage];
      const pvRank = rank[pv] == null ? 0 : rank[pv];
      if (pvRank > curRank) {
        usedPreview = true;
        if (pv === 'expiring') { stage = 'expiring'; days = Math.min(days || 7, 7); }
        else if (pv === 'expired') { stage = 'expired'; days = 0; }
        else if (pv === 'grace') { stage = 'grace'; days = 0; }
      }
    }

    const locked = stage === 'expired' || stage === 'grace';
    return {
      stage, daysLeft: days, trialDays, preview: usedPreview, guest: false,
      locked, canCreate: !locked, canExport: !locked, paid: false, free: false
    };
  }

  /* ── 비회원(로그인 전) ── */
  if (pv) {
    const stage = pv === 'trial' ? 'trial' : pv;
    return {
      stage, daysLeft: pv === 'trial' ? trialDays : (pv === 'expiring' ? 7 : 0),
      trialDays, preview: true, guest: true, locked: stage === 'expired' || stage === 'grace',
      canCreate: false, canExport: false, paid: false, free: false
    };
  }
  return { stage: 'guest', daysLeft: null, trialDays, preview: false, guest: true, locked: false, canCreate: false, canExport: false, paid: false, free: false };
}

/* 단계별 한 줄 요약 */
export function billingSummary(state) {
  if (!state) return '';
  if (state.vip) return '승인 마트 · 무제한';
  if (state.stage === 'trial') return `무료 체험 D-${state.daysLeft}`;
  if (state.stage === 'expiring') return `무료 체험 D-${state.daysLeft}`;
  if (state.stage === 'grace') return '무료 체험 종료 (유예 기간)';
  if (state.stage === 'expired') return '무료 체험 종료';
  if (state.stage === 'active') return state.paid ? '유료 플랜 이용 중' : '무료 플랜 이용 중';
  return '회원가입 전';
}
