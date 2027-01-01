/* ============================================================
 * 마트팝 프로 — 3개월(90일) 무료 시작(회원) · 내 보관함 · 요금제 안내
 * 2026-12-17 최초 · 2026-12-27 요금 개편(월 9,900 · 연 108,900) + 간편가입 + 아이디/비밀번호 찾기
 * 계정은 https://donjul-api.onrender.com 의 martpop_* 전용 테이블
 *
 * 이 파일이 하는 일
 *   ① 첫 화면에 "🎁 신규 가입 3개월(90일) 무료" 카드 — 막지 않고 권한다
 *   ② 아이디·비밀번호 + 복구용 이메일(선택)로 간편가입 / 로그인(아이디 또는 이메일)
 *   ③ 가입 직후 1회성 복구 코드(MP-XXXX-XXXX-XXXX) 저장 카드
 *   ④ 아이디·비밀번호 찾기 3갈래 — 이메일로 아이디 · 이메일로 재설정 링크 · 복구 코드로 즉시 재설정
 *   ⑤ ?reset_token=… 링크 → 새 비밀번호 입력 모달(성공 시 URL 토큰 즉시 제거)
 *   ⑥ 90일 무료 체험 카운터(서버가 유일한 기준) · 마이페이지 복구용 이메일 등록/변경/삭제
 *   ⑦ 내 POP 보관함 — 계정별 저장, 남의 것은 404
 *   ⑧ 요금제 안내 — 결제 버튼 없음, "정식 유료 오픈 준비 중"만
 *   ⑨ navigator.language 로 한국어/English/日本語 자동 전환 + 현지 통화 표시
 *
 * 안전 원칙
 *   - 사용자·서버가 준 문자열은 textContent 로만 화면에 넣는다(innerHTML 금지).
 *   - 토큰은 localStorage 에 두되, 화면 표시·권한 판단은 항상 서버 응답을 따른다.
 *   - 복구 코드·리셋 토큰은 서버 응답에서 받은 그 순간에만 보여 주고 저장하지 않는다.
 *   - 결제·청구 요청은 이 파일 어디에도 없다.
 * ============================================================ */
import { detectLocale, detectCurrency, formatMoney, setLocale, setCurrency } from './i18n.js';
import { BILLING_CONFIG, computeBillingState, billingReady, checkoutHref, readPreviewParam } from './billing-config.js';

const API = 'https://donjul-api.onrender.com';
const TOKEN_KEY = 'mps.token';
const REMEMBER_KEY = 'mps.remember';
const REF = (new URLSearchParams(location.search).get('ref') || '').slice(0, 32);
const TRIAL_DAYS_FALLBACK = 90;

let lang = detectLocale();
let cur = detectCurrency(lang);
let me = null;
let saves = [];
/* v3 상용화 전환 상태 — 서버 /account/me 응답(trial_days_left·plan·trial_over)이 유일한 기준 */
const PREVIEW_BILLING = readPreviewParam();
let bill = computeBillingState({ me: null, preview: PREVIEW_BILLING });

/* ── 문구 ───────────────────────────────────────────────── */
const T = {
  ko: {
    bannerTitle: '🎁 회원가입 필수 · 신규 가입 3개월(90일) 무료',
    bannerSub: '상용화 버전은 회원가입 후 이용합니다. 아이디·비밀번호만 만들면 90일 동안 전 기능을 무료로 쓰고, 복구용 이메일(선택)은 찾기 전용·광고 0건입니다. 가입 없이 저장·다운로드·인쇄·AI·고객관리는 할 수 없습니다.',
    bannerCta: '3개월 무료 바로 시작',
    bannerLogin: '이미 계정이 있나요? 로그인',
    bannerPrice: '월 9,900원 (기존 19,900원) · 연 108,900원',
    chipLogin: '로그인',
    chipTrial: '체험 D-{n}',
    chipOver: '체험 종료',
    signupTitle: '3개월 무료로 시작',
    loginTitle: '로그인',
    findTitle: '아이디·비밀번호 찾기',
    signupSub: '아이디·비밀번호만 정하면 90일 동안 전 기능이 무료입니다. 복구용 이메일(선택)을 넣으면 잊어버려도 스스로 찾습니다.',
    loginSub: '아이디 또는 복구용 이메일로 로그인합니다.',
    findSub: '이메일이 있으면 메일로, 없어도 가입 때 받은 복구 코드로 지금 바로 재설정할 수 있습니다.',
    tabLogin: '로그인',
    tabSignup: '간편가입',
    tabFind: '아이디·비번 찾기',
    user: '① 아이디 (마트이름)',
    userOrEmail: '아이디(마트이름) 또는 이메일',
    userHint: '한글·영문·숫자·기호 모두 사용 가능 (2~30자, 앞뒤 공백 자동 제거)',
    pw: '② 비밀번호',
    pwHint: '8자 이상 (지인(VIP)은 전화번호 그대로)',
    pw2: '비밀번호 확인',
    userPh: '예: 그린마트, 행복마트#1, mymart_01',
    vipTitle: '🤝 지인(VIP)으로 이용하시나요?',
    vipIdLabel: '아이디 = 마트이름',
    vipIdEx: '예: 그린마트 (한글·영문·숫자·기호 모두 OK)',
    vipPwLabel: '비밀번호 = 전화번호',
    vipPwEx: '예: 010-1234-5678 또는 01012345678 (숫자만)',
    vipHow: '두 칸에 그대로 넣고 로그인하시면 바로 이용됩니다! (별도 가입 없음)',
    vipDiffGeneral: '일반 가입 = 3개월(90일) 무료 · 새 아이디·비밀번호 만들기',
    vipDiffVip: '지인(VIP) = 마트이름·전화번호 그대로 · 승인 마트 무제한',
    vipGoLogin: '🤝 지인(VIP) 로그인',
    vipGoSignup: '3개월 무료 가입',
    vipRequest: '처음이신가요? 지인(VIP) 승인 요청 →',
    vipBlocked: '아직 관리자 승인 전입니다. 승인 후 마트이름·전화번호로 로그인할 수 있습니다.',
    vipLoginOk: '🤝 지인(VIP) 승인 마트로 입장했습니다 — 무제한 이용',
    emailOpt: '③ 복구용 이메일 (선택·권장)',
    emailHint: '아이디·비밀번호를 잊었을 때만 사용합니다. 광고·홍보 메일은 0건.',
    agree: '이용약관과 개인정보 안내를 확인했고, 아이디·비밀번호(와 선택한 복구용 이메일) 수집에 동의합니다.',
    submitSignup: '3개월 무료 바로 시작',
    submitLogin: '로그인',
    rememberId: '아이디 기억하기',
    toLogin: '이미 계정이 있나요? 로그인',
    toSignup: '처음이신가요? 3개월 무료 시작',
    toFind: '아이디·비밀번호를 잊었나요?',
    close: '닫기',
    panelTitle: '내 계정',
    panelPlan: '3개월(90일) 무료 체험',
    panelLeft: '{n}일 남음',
    panelEnded: '체험 기간이 끝났습니다. 정식 유료 오픈 전까지는 지금처럼 무료로 쓰실 수 있습니다.',
    panelLibrary: '내 POP 보관함',
    panelPricing: '요금제 보기',
    panelLogout: '로그아웃',
    panelEmailTitle: '복구용 이메일',
    panelEmailNone: '등록된 복구용 이메일이 없습니다. 이메일을 넣어 두면 아이디·비밀번호를 잊었을 때 메일로 찾을 수 있습니다.',
    panelEmailHas: '등록된 이메일: {e}',
    panelRecoveryHas: '복구 코드: 보관 중 ✓',
    panelEmailNew: '복구용 이메일',
    panelEmailPw: '현재 비밀번호',
    panelEmailSave: '이메일 저장·변경',
    panelEmailRemove: '이메일 삭제',
    panelEmailSaved: '복구용 이메일을 저장했습니다.',
    panelEmailRemoved: '복구용 이메일을 삭제했습니다.',
    panelPlanNow: '요금 안내',
    libTitle: '내 POP 보관함',
    libEmpty: '아직 저장한 POP가 없습니다. POP 스튜디오에서 만든 뒤 아래 버튼을 눌러 보관하세요.',
    libSave: '현재 POP 보관하기',
    libOpen: '크게 보기',
    libPrint: '🖨️ 바로 인쇄',
    libEdit: '작업실로',
    libNoSettings: '이 POP은 설정 저장 전에 보관된 것이라 이미지로만 열립니다. 지금 POP을 다시 보관하면 다음부터 작업실로 불러올 수 있습니다.',
    libBackOk: '보관한 POP를 작업실로 불러왔습니다. 마트명·가격만 고쳐 다시 저장하세요.',
    libDelete: '삭제',
    libCount: '{n} / {max}장',
    libNeed: '로그인하면 이 기기가 바뀌어도 내 POP를 다시 받을 수 있습니다.',
    priceTitle: '요금제',
    priceNote: '정식 유료 결제는 아직 열지 않았습니다. 지금 화면에서는 결제가 이뤄지지 않습니다.',
    priceOpen: '법인 설립 및 통신판매업 신고 완료 후 정식 유료 오픈 예정',
    monthly: '월간',
    annual: '연간',
    store: '매장 추가',
    perMonth: '/월',
    perYear: '/년',
    vatIncl: '부가세 포함',
    vatExcl: '세금 별도',
    wasLabel: '기존',
    monthlyOff: '50% 인하',
    annualOff: '45% 인하',
    annualFullNote: '12개월 정가 {f} → 1개월 무료',
    annualNote: '1개월 무료 · 월 {m}원꼴',
    annualWas: '기존 {w} 대비',
    freeNote: '신규 가입은 3개월(90일) 무료 체험 뒤 본인 동의로만 유료 전환됩니다(자동 결제 없음).',
    trialLine: '신규 가입 3개월(90일) 무료 체험',
    start: '3개월 무료로 시작',
    saved: '보관함에 저장했습니다.',
    deleted: '삭제했습니다.',
    capFail: 'POP 화면을 찾지 못했습니다. POP 스튜디오에서 만든 뒤 다시 눌러 주세요.',
    needLogin: '먼저 로그인해 주세요.',
    errRequired: '아이디와 비밀번호를 넣어 주세요.',
    errMismatch: '비밀번호 확인이 맞지 않습니다.',
    errUser: '아이디는 한글·영문·숫자·기호 모두 사용 가능한 2~30자입니다.',
    errUserTaken: '이미 쓰고 있는 아이디입니다. 다른 아이디를 넣어 주세요.',
    errPw: '비밀번호는 8자 이상으로 정해 주세요.',
    errAgree: '이용약관·개인정보 안내 확인에 체크해 주세요.',
    errEmail: '이메일 형식을 확인해 주세요. 예: name@example.com',
    errNet: '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    errCurPw: '현재 비밀번호를 넣어 주세요.',
    terms: '이용약관',
    privacy: '개인정보 안내',
    showPw: '비밀번호 보기',
    hidePw: '비밀번호 숨기기',

    /* 복구 코드 카드 */
    rcTitle: '복구 코드를 안전하게 보관하세요',
    rcSub: '아이디와 비밀번호를 잊었을 때 이 코드 하나로 바로 되찾을 수 있습니다. 이 창을 닫으면 다시 보여 드리지 않습니다.',
    rcNewTitle: '새 복구 코드가 발급되었습니다',
    rcNewSub: '비밀번호를 바꿨습니다. 예전 복구 코드는 이제 쓸 수 없습니다. 새 코드를 안전하게 보관해 주세요(다시 보여 드리지 않습니다).',
    rcCopy: '복구 코드 복사',
    rcCopied: '복구 코드를 복사했습니다.',
    rcConfirm: '안전하게 보관했어요',

    /* 아이디·비밀번호 찾기 */
    findIdTitle: '① 이메일로 아이디 찾기',
    findIdDesc: '가입 때 넣은 복구용 이메일로 가입한 아이디를 보내 드립니다.',
    findIdBtn: '아이디 메일 받기',
    findPwTitle: '② 이메일로 비밀번호 재설정 링크 받기',
    findPwDesc: '30분 동안 1번만 쓸 수 있는 재설정 링크를 보내 드립니다.',
    findPwBtn: '재설정 링크 받기',
    findRcTitle: '③ 복구 코드로 지금 바로 재설정',
    findRcDesc: '이메일 없이 가입했거나 메일이 오지 않을 때. 가입 때 받은 복구 코드(MP-XXXX-XXXX-XXXX)를 넣으세요.',
    rcUser: '아이디',
    rcCode: '복구 코드',
    newPw: '새 비밀번호',
    findRcBtn: '새 비밀번호로 재설정',
    resetTitle: '새 비밀번호 정하기',
    resetSub: '이 링크는 30분 동안 1회만 쓸 수 있습니다. 새 비밀번호를 정하면 기존 로그인은 모두 해제됩니다.',
    resetBtn: '비밀번호 변경',
    resetDone: '비밀번호를 변경했습니다. 새 비밀번호로 로그인해 주세요.',
    backToLogin: '← 로그인으로 돌아가기',

    heroTitle: '동네 마트의 특가 POP,<br><em>1분</em>이면 붙입니다.',
    heroSub: '오늘의 특가를 싱싱한 실사 사진과 큰 글씨로 바로 뽑습니다. <b>마트팝 프로</b>는 마트 이름·제품 이름·판매가가 가장 크게 나오는 가격표 스튜디오입니다.',
    heroPoints: ['매장 POP 제작', '1MB 이하 초고화질 JPEG', '결제 정보 입력 없음'],
    formTitle: '마트팝 프로 시작하기',
    formSub: '상용화 버전은 <b>회원가입 후 이용</b>합니다. <b>아이디·비밀번호</b>만 만들면 <b>3개월(90일) 무료</b>로 시작합니다.',
    labelMart: '마트 이름 <span>(아이디)</span>',
    labelPw: '비밀번호 <span>(가입 때 적은 전화번호)</span>',
    enter: '입장'
  },
  en: {
    bannerTitle: '🎁 Sign-up required · 3 months (90 days) free',
    bannerSub: 'The commercial version requires an account. Pick an ID and password and use every feature free for 90 days. Saving, downloads, printing, AI photos and customer lists require sign-up.',
    bannerCta: 'Start 3 months free',
    bannerLogin: 'Already have an account? Log in',
    bannerPrice: '₩9,900/mo (was ₩19,900) · ₩108,900/yr',
    chipLogin: 'Log in',
    chipTrial: 'Trial D-{n}',
    chipOver: 'Trial ended',
    signupTitle: 'Start 3 months free',
    loginTitle: 'Log in',
    findTitle: 'Find ID / password',
    signupSub: 'Just an ID and a password — every feature free for 90 days. Add an optional recovery email and you can find your account by yourself.',
    loginSub: 'Log in with your ID or recovery email.',
    findSub: 'With email you get a mail; without email you can reset right now using the recovery code you received at sign-up.',
    tabLogin: 'Log in',
    tabSignup: 'Quick sign-up',
    tabFind: 'Find ID/PW',
    user: '① ID (store name)',
    userOrEmail: 'ID (store name) or email',
    userHint: 'Hangul, English, numbers or symbols — 2–30 characters (outer spaces trimmed)',
    pw: '② Password',
    pwHint: '8 characters or more (VIP: phone number as is)',
    pw2: 'Confirm password',
    userPh: 'e.g. GreenMart, HappyMart#1, mymart_01',
    vipTitle: '🤝 Here as a VIP (friend) guest?',
    vipIdLabel: 'ID = store name',
    vipIdEx: 'e.g. 그린마트 (Hangul, English, numbers or symbols OK)',
    vipPwLabel: 'Password = phone number',
    vipPwEx: 'e.g. 010-1234-5678 or 01012345678 (digits only)',
    vipHow: 'Type both exactly as above and log in — that is all!',
    vipDiffGeneral: 'Regular sign-up = 3 months (90 days) free · create a new ID and password',
    vipDiffVip: 'VIP = store name and phone number as is · unlimited for approved stores',
    vipGoLogin: '🤝 VIP log in',
    vipGoSignup: '3 months free sign-up',
    vipRequest: 'First time? Request VIP approval →',
    vipBlocked: 'Not approved yet. You can log in with the store name and phone number once approved.',
    vipLoginOk: '🤝 Entered as an approved VIP store — unlimited use',
    emailOpt: '③ Recovery email (optional, recommended)',
    emailHint: 'Used only when you forget your ID or password. Zero marketing mail.',
    agree: 'I have read the Terms and Privacy notice and agree to the collection of an ID, password and the optional recovery email.',
    submitSignup: 'Start 3 months free',
    submitLogin: 'Log in',
    rememberId: 'Remember my ID',
    toLogin: 'Already have an account? Log in',
    toSignup: 'New here? Start 3 months free',
    toFind: 'Forgot your ID or password?',
    close: 'Close',
    panelTitle: 'My account',
    panelPlan: '3-month (90-day) free trial',
    panelLeft: '{n} days left',
    panelEnded: 'Your trial has ended. Until paid plans open, you can keep using the basic features free.',
    panelLibrary: 'My POP library',
    panelPricing: 'See plans',
    panelLogout: 'Log out',
    panelEmailTitle: 'Recovery email',
    panelEmailNone: 'No recovery email yet. Add one to find your ID or password by mail.',
    panelEmailHas: 'Registered email: {e}',
    panelRecoveryHas: 'Recovery code: saved ✓',
    panelEmailNew: 'Recovery email',
    panelEmailPw: 'Current password',
    panelEmailSave: 'Save / change email',
    panelEmailRemove: 'Remove email',
    panelEmailSaved: 'Recovery email saved.',
    panelEmailRemoved: 'Recovery email removed.',
    panelPlanNow: 'Pricing',
    libTitle: 'My POP library',
    libEmpty: 'Nothing saved yet. Make a POP in the studio, then save it here.',
    libSave: 'Save current POP',
    libOpen: 'View larger',
    libPrint: '🖨️ Print A4',
    libEdit: 'Edit in studio',
    libNoSettings: 'This POP was saved before settings were kept, so only the image is available. Save the current POP again to edit it later.',
    libBackOk: 'Loaded the saved POP into the studio.',
    libDelete: 'Delete',
    libCount: '{n} / {max}',
    libNeed: 'Log in to get your POPs back on another device.',
    priceTitle: 'Plans',
    priceNote: 'Paid checkout is not open yet. Nothing is charged on this screen.',
    priceOpen: 'Paid plans open after the Korean corporation and e-commerce registration are complete.',
    monthly: 'Monthly',
    annual: 'Annual',
    store: 'Extra store',
    perMonth: '/mo',
    perYear: '/yr',
    vatIncl: 'incl. VAT',
    vatExcl: 'excl. tax',
    wasLabel: 'was',
    monthlyOff: '50% off',
    annualOff: '45% off',
    annualFullNote: '12 months {f} → 1 month free',
    annualNote: '1 month free · about {m}/mo',
    annualWas: 'vs {w} before',
    freeNote: 'New sign-ups get 3 months (90 days) free; paid plans switch on only when you agree — no auto-charge.',
    trialLine: 'New sign-up: 3 months (90 days) free',
    start: 'Start 3 months free',
    saved: 'Saved to your library.',
    deleted: 'Deleted.',
    capFail: 'No POP canvas found. Make a POP in the studio and try again.',
    needLogin: 'Please log in first.',
    errRequired: 'Enter your ID and password.',
    errMismatch: 'The passwords do not match.',
    errUser: 'ID must be 2–30 characters — Hangul, English, numbers and symbols are all allowed.',
    errUserTaken: 'That ID is already in use. Please pick another one.',
    errPw: 'Use at least 8 characters for the password.',
    errAgree: 'Please tick the terms and privacy box.',
    errEmail: 'Check the email format. e.g. name@example.com',
    errNet: 'Could not reach the server. Please try again.',
    errCurPw: 'Enter your current password.',
    terms: 'Terms',
    privacy: 'Privacy notice',
    showPw: 'Show password',
    hidePw: 'Hide password',

    rcTitle: 'Keep your recovery code safe',
    rcSub: 'If you forget your ID or password, this one code gets your account back. It will not be shown again after you close this window.',
    rcNewTitle: 'A new recovery code has been issued',
    rcNewSub: 'Your password was changed and the old recovery code no longer works. Keep this new code safe (it will not be shown again).',
    rcCopy: 'Copy recovery code',
    rcCopied: 'Recovery code copied.',
    rcConfirm: 'I saved it safely',

    findIdTitle: '① Find my ID by email',
    findIdDesc: 'We send the IDs registered with your recovery email.',
    findIdBtn: 'Email my ID',
    findPwTitle: '② Get a password reset link by email',
    findPwDesc: 'We send a link that works once for 30 minutes.',
    findPwBtn: 'Send reset link',
    findRcTitle: '③ Reset now with a recovery code',
    findRcDesc: 'No email, or mail not arriving? Enter the recovery code (MP-XXXX-XXXX-XXXX) from sign-up.',
    rcUser: 'ID',
    rcCode: 'Recovery code',
    newPw: 'New password',
    findRcBtn: 'Reset with new password',
    resetTitle: 'Set a new password',
    resetSub: 'This link works once for 30 minutes. Setting a new password signs out every existing session.',
    resetBtn: 'Change password',
    resetDone: 'Password changed. Please log in with your new password.',
    backToLogin: '← Back to log in',

    heroTitle: 'A store price tag,<br><em>ready in a minute</em>.',
    heroSub: 'Print today\'s deal with fresh product photos and big type. <b>MARTPOP PRO</b> is a price tag studio built for small grocery stores.',
    heroPoints: ['Store POP signs', 'High-quality JPEG under 1 MB', 'No payment details needed'],
    formTitle: 'Get started with Martpop Pro',
    formSub: 'This commercial edition requires an account. Create an <b>ID and password</b> to start with <b>3 months (90 days) free</b>.',
    labelMart: 'Store name <span>(ID)</span>',
    labelPw: 'Password <span>(phone number)</span>',
    enter: 'Enter'
  },
  ja: {
    bannerTitle: '🎁 会員登録必須 · 新規登録から3か月（90日間）無料',
    bannerSub: '商用版は会員登録後ご利用いただけます。IDとパスワードだけで90日間すべての機能が無料。保存・ダウンロード・印刷・AI・顧客管理は登録が必要です。',
    bannerCta: '3か月無料で始める',
    bannerLogin: 'アカウントをお持ちですか？ ログイン',
    bannerPrice: '月9,900ウォン（旧19,900）・年108,900ウォン',
    chipLogin: 'ログイン',
    chipTrial: '体験 D-{n}',
    chipOver: '体験終了',
    signupTitle: '3か月無料で始める',
    loginTitle: 'ログイン',
    findTitle: 'ID・パスワードを探す',
    signupSub: 'IDとパスワードだけで90日間すべての機能が無料。復旧用メール（任意）を入れると、忘れても自分で見つけられます。',
    loginSub: 'IDまたは復旧用メールでログインします。',
    findSub: 'メールがあればメールで。なくても登録時の復旧コードですぐ再設定できます。',
    tabLogin: 'ログイン',
    tabSignup: 'かんたん登録',
    tabFind: 'ID・PW探す',
    user: '① ID（店名）',
    userOrEmail: 'ID（店名）または メール',
    userHint: 'ハングル・英字・数字・記号すべて使用可能（2〜30文字、前後の空白は自動で除去）',
    pw: '② パスワード',
    pwHint: '8文字以上（VIPは電話番号そのまま）',
    pw2: 'パスワード確認',
    userPh: '例: グリーンマート, ハッピーマート#1, mymart_01',
    vipTitle: '🤝 知人(VIP)としてご利用ですか？',
    vipIdLabel: 'ID = 店名',
    vipIdEx: '例: グリーンマート（ハングル・英字・数字・記号OK）',
    vipPwLabel: 'パスワード = 電話番号',
    vipPwEx: '例: 010-1234-5678 または 01012345678（数字のみ）',
    vipHow: '2つの欄にそのまま入れてログインするだけです！（登録不要）',
    vipDiffGeneral: '通常登録 = 3か月（90日）無料 · 新しいID・パスワードを作成',
    vipDiffVip: '知人(VIP) = 店名・電話番号そのまま · 承認店は無制限',
    vipGoLogin: '🤝 知人(VIP) ログイン',
    vipGoSignup: '3か月無料登録',
    vipRequest: 'はじめての方は知人(VIP)承認リクエスト →',
    vipBlocked: 'まだ管理者の承認前です。承認後に店名・電話番号でログインできます。',
    vipLoginOk: '🤝 承認店として入場しました — 無制限で利用できます',
    emailOpt: '③ 復旧用メール（任意・推奨）',
    emailHint: 'ID・パスワードを忘れたときだけ使います。広告メールは0件。',
    agree: '利用規約と個人情報の案内を確認し、ID・パスワード（および任意の復旧用メール）の収集に同意します。',
    submitSignup: '3か月無料で始める',
    submitLogin: 'ログイン',
    rememberId: 'IDを覚えておく',
    toLogin: 'アカウントをお持ちですか？ ログイン',
    toSignup: 'はじめてですか？ 3か月無料',
    toFind: 'ID・パスワードを忘れましたか？',
    close: '閉じる',
    panelTitle: 'マイアカウント',
    panelPlan: '3か月（90日間）無料体験',
    panelLeft: '残り{n}日',
    panelEnded: '体験期間が終了しました。有料プラン開始までは無料でお使いいただけます。',
    panelLibrary: 'マイPOP保管庫',
    panelPricing: '料金プラン',
    panelLogout: 'ログアウト',
    panelEmailTitle: '復旧用メール',
    panelEmailNone: '復旧用メールが未登録です。登録するとID・パスワードを忘れたときメールで探せます。',
    panelEmailHas: '登録メール: {e}',
    panelRecoveryHas: '復旧コード: 保管中 ✓',
    panelEmailNew: '復旧用メール',
    panelEmailPw: '現在のパスワード',
    panelEmailSave: 'メールを保存・変更',
    panelEmailRemove: 'メールを削除',
    panelEmailSaved: '復旧用メールを保存しました。',
    panelEmailRemoved: '復旧用メールを削除しました。',
    panelPlanNow: '料金案内',
    libTitle: 'マイPOP保管庫',
    libEmpty: 'まだ保存したPOPはありません。スタジオで作成してから保存してください。',
    libSave: '今のPOPを保存',
    libOpen: '大きく見る',
    libPrint: '🖨️ A4印刷',
    libEdit: '作業室へ',
    libNoSettings: 'このPOPは設定保存前のため画像のみです。今のPOPを保存し直すと作業室に呼び出せます。',
    libBackOk: '保存したPOPを作業室に読み込みました。',
    libDelete: '削除',
    libCount: '{n} / {max}枚',
    libNeed: 'ログインすると別の端末でもPOPを取り出せます。',
    priceTitle: '料金プラン',
    priceNote: '有料決済はまだ開始していません。この画面では決済は行われません。',
    priceOpen: '法人設立・通信販売業の届出完了後に正式オープン予定です。',
    monthly: '月額',
    annual: '年額',
    store: '店舗追加',
    perMonth: '/月',
    perYear: '/年',
    vatIncl: '税込',
    vatExcl: '税別',
    wasLabel: '旧',
    monthlyOff: '50% 値下げ',
    annualOff: '45% 値下げ',
    annualFullNote: '12か月定価 {f} → 1か月無料',
    annualNote: '1か月無料・月あたり {m}',
    annualWas: '旧 {w} より',
    freeNote: '新規登録は3か月（90日）無料体験のあと、本人の同意でのみ有料に切り替わります（自動課金なし）。',
    trialLine: '新規登録 3か月（90日間）無料',
    start: '3か月無料で始める',
    saved: '保管庫に保存しました。',
    deleted: '削除しました。',
    capFail: 'POP画面が見つかりません。スタジオで作成してから再度お試しください。',
    needLogin: '先にログインしてください。',
    errRequired: 'IDとパスワードを入力してください。',
    errMismatch: 'パスワードが一致しません。',
    errUser: 'IDはハングル・英字・数字・記号すべて使用可能な2〜30文字です。',
    errUserTaken: 'このIDはすでに使われています。別のIDを入力してください。',
    errPw: 'パスワードは8文字以上にしてください。',
    errAgree: '利用規約・個人情報の確認にチェックしてください。',
    errEmail: 'メール形式を確認してください。例: name@example.com',
    errNet: 'サーバーに接続できませんでした。しばらくしてから再度お試しください。',
    errCurPw: '現在のパスワードを入力してください。',
    terms: '利用規約',
    privacy: '個人情報の案内',
    showPw: 'パスワードを表示',
    hidePw: 'パスワードを隠す',

    rcTitle: '復旧コードを大切に保管してください',
    rcSub: 'ID・パスワードを忘れたとき、このコード1つですぐ取り戻せます。この画面を閉じると二度と表示されません。',
    rcNewTitle: '新しい復旧コードが発行されました',
    rcNewSub: 'パスワードを変更しました。以前の復旧コードはもう使えません。新しいコードを安全に保管してください（再表示されません）。',
    rcCopy: '復旧コードをコピー',
    rcCopied: '復旧コードをコピーしました。',
    rcConfirm: '安全に保管しました',

    findIdTitle: '① メールでIDを探す',
    findIdDesc: '登録した復旧用メールにIDをお送りします。',
    findIdBtn: 'IDをメールで受け取る',
    findPwTitle: '② メールでパスワード再設定リンクを受け取る',
    findPwDesc: '30分間1回だけ使える再設定リンクをお送りします。',
    findPwBtn: '再設定リンクを受け取る',
    findRcTitle: '③ 復旧コードですぐ再設定',
    findRcDesc: 'メールなしで登録した、またはメールが届かないとき。登録時の復旧コード（MP-XXXX-XXXX-XXXX）を入力してください。',
    rcUser: 'ID',
    rcCode: '復旧コード',
    newPw: '新しいパスワード',
    findRcBtn: '新しいパスワードで再設定',
    resetTitle: '新しいパスワードを決める',
    resetSub: 'このリンクは30分間1回だけ使えます。新しいパスワードを決めると既存のログインはすべて解除されます。',
    resetBtn: 'パスワードを変更',
    resetDone: 'パスワードを変更しました。新しいパスワードでログインしてください。',
    backToLogin: '← ログインに戻る',

    heroTitle: '商店の特価POPを、<br><em>1分</em>で。',
    heroSub: '本日の特価を、新鮮な実写写真と大きな文字ですぐ印刷。<b>MARTPOP PRO</b> は店名・商品名・価格が最も大きく出る価格表スタジオです。',
    heroPoints: ['店頭POPの作成', '1MB以下の高画質JPEG', '決済情報の入力なし'],
    formTitle: 'マートポップ プロを始める',
    formSub: '商用版は<b>会員登録後</b>に利用します。<b>ID・パスワード</b>だけで<b>3か月（90日間）無料</b>で始められます。',
    labelMart: '店名 <span>(ID)</span>',
    labelPw: 'パスワード <span>(電話番号)</span>',
    enter: '入場'
  }
};
/* v3 추가 문구 — 상용화 전환 게이트 (한국어/English/日本語) */
const X = {
  ko: {
    chipJoin: '3개월 무료 가입',
    billTrial: '무료 체험 D-{n} · 3개월(90일) 무료 체험 중',
    billExpTitle: '⏳ 무료 체험이 {n}일 남았어요',
    billExpSub: '유료 전환 시 월 {m} / 연 {y} (월 {pm}꼴 · 부가세 포함) · 체험이 끝나도 저장한 POP는 그대로 보관·백업됩니다.',
    billEndTitle: '🔒 무료 체험이 종료되었어요',
    billEndSub: '저장한 POP는 삭제되지 않고 그대로 보관·백업됩니다. 새 제작·다운로드·인쇄는 유료 플랜 전환 후 이용할 수 있어요.',
    billGraceTitle: '🔒 무료 체험 기간이 끝났어요 (유예 기간)',
    billBtnPricing: '요금제 보기',
    billBtnUp: '유료 플랜 전환 안내',
    billPreviewTag: '미리보기 ?preview_billing={v} · 실제 권한과 무관',
    upTitle: '유료 플랜 전환 안내',
    upLead: '무료 체험 3개월(90일)이 끝났습니다. 저장한 POP는 삭제되지 않고 그대로 보관되며, 보관함에서 크게 보기와 이미지 백업을 계속 하실 수 있습니다.',
    upAction: '지금 하려는 작업: {a} — 새 제작·다운로드·인쇄는 유료 플랜 전환 후 이용할 수 있습니다.',
    upMonthly: '월간 플랜',
    upAnnual: '연간 플랜',
    upPer: '부가세 포함',
    upAnnualNote: '월 {m}꼴 · 1개월 무료',
    upOpen: '법인 설립·통신판매업 신고 후 정식 결제 오픈 예정 · 현재 연장·문의는 고객센터로',
    upEntity: '결제 운영 예정: 주식회사 선행 (2027-01-02 설립 예정) · 통신판매업 신고 후 PG 결제(토스페이먼츠/포트원) 연결',
    upPayMonthly: '월간 결제',
    upPayAnnual: '연간 결제',
    upSupport: '고객센터 문의',
    upClose: '닫기',
    upNoCharge: '자동 결제·자동 청구 없음 — 본인이 동의해 결제할 때만 유료로 전환됩니다.',
    upPricing: '요금제 자세히',
    panelExpiredNote: '무료 체험이 종료되었어요. 저장한 POP는 보관함에서 그대로 보거나 이미지로 백업할 수 있고, 새 제작·다운로드·인쇄는 유료 플랜 전환 후 가능합니다.',
    panelPlanPaid: '유료 플랜 이용 중',
    panelPlanFree: '무료 플랜',
    signReasonLead: '🔒 {a} 회원가입 후 이용할 수 있어요.',
    signReasonSub: '아이디·비밀번호만 만들면 3개월(90일) 동안 무료로 저장·다운로드·인쇄·AI·고객관리를 모두 쓸 수 있습니다.',
    libBackup: '⬇ 이미지 백업',
    libLockedNote: '무료 체험이 끝나도 보관함의 POP는 그대로 볼 수 있고, 이미지 백업도 계속 됩니다. 인쇄·편집은 유료 플랜 전환 후 가능합니다.',
    libBackupDone: 'POP 이미지를 백업했습니다.',
    pricePayNote: '요금제를 선택하면 결제 페이지로 이동합니다. 결제 전 약관·환불 조건을 확인하실 수 있습니다.'
  },
  en: {
    chipJoin: 'Start free',
    billTrial: 'Free trial D-{n} · 3-month (90-day) trial',
    billExpTitle: '⏳ {n} days left in your free trial',
    billExpSub: 'Paid plans: {m}/mo or {y}/yr ({pm}/mo equivalent, VAT incl.). Saved POPs stay safe and can always be viewed and backed up.',
    billEndTitle: '🔒 Your free trial has ended',
    billEndSub: 'Saved POPs are kept and can still be viewed and backed up. New POPs, downloads and printing need a paid plan.',
    billGraceTitle: '🔒 Your free trial has ended (grace period)',
    billBtnPricing: 'See plans',
    billBtnUp: 'Upgrade info',
    billPreviewTag: 'Preview ?preview_billing={v} · does not change real permissions',
    upTitle: 'Upgrade your plan',
    upLead: 'Your 3-month (90-day) free trial has ended. Your saved POPs are not deleted — you can still view them and back them up as images from the library.',
    upAction: 'Action: {a} — creating, downloading and printing require a paid plan.',
    upMonthly: 'Monthly',
    upAnnual: 'Annual',
    upPer: 'VAT included',
    upAnnualNote: '{m}/mo · one month free',
    upOpen: 'Paid checkout opens after the corporation and e-commerce registration are complete. For extensions, contact support.',
    upEntity: 'Planned operator: 주식회사 선행 (corporation planned for 2027-01-02) · PG checkout after e-commerce registration',
    upPayMonthly: 'Pay monthly',
    upPayAnnual: 'Pay annually',
    upSupport: 'Contact support',
    upClose: 'Close',
    upNoCharge: 'No automatic billing — you are charged only after you agree and pay.',
    upPricing: 'Plan details',
    panelExpiredNote: 'Your trial has ended. Saved POPs remain viewable and downloadable from the library; new POPs, printing and editing need a paid plan.',
    panelPlanPaid: 'Paid plan',
    panelPlanFree: 'Free plan',
    signReasonLead: '🔒 {a} is available after signing up.',
    signReasonSub: 'An ID and password give you 3 months (90 days) free — saving, downloads, printing, AI and customer lists included.',
    libBackup: '⬇ Image backup',
    libLockedNote: 'Even after the trial ends, library POPs can be viewed and backed up as images. Printing and editing need a paid plan.',
    libBackupDone: 'POP image backed up.',
    pricePayNote: 'Choosing a plan opens the checkout page. You can review the terms and refund policy before paying.'
  },
  ja: {
    chipJoin: '3か月無料登録',
    billTrial: '無料体験 D-{n} · 3か月（90日）無料体験中',
    billExpTitle: '⏳ 無料体験はあと{n}日です',
    billExpSub: '有料プラン: 月{m}・年{y}（月{pm}相当・税込）· 体験終了後も保存したPOPはそのまま保管・バックアップできます。',
    billEndTitle: '🔒 無料体験が終了しました',
    billEndSub: '保存したPOPは削除されず、閲覧・画像バックアップは引き続き可能です。新規作成・ダウンロード・印刷は有料プランへの切り替えが必要です。',
    billGraceTitle: '🔒 無料体験期間が終了しました（猶予期間）',
    billBtnPricing: '料金プラン',
    billBtnUp: '有料プラン案内',
    billPreviewTag: 'プレビュー ?preview_billing={v} · 実際の権限とは無関係',
    upTitle: '有料プランへの切り替え',
    upLead: '3か月（90日間）の無料体験が終了しました。保存したPOPは削除されず、保管庫から大きく見る・画像バックアップが引き続きできます。',
    upAction: '現在の操作: {a} — 新規作成・ダウンロード・印刷は有料プランへの切り替え後にご利用いただけます。',
    upMonthly: '月額プラン',
    upAnnual: '年額プラン',
    upPer: '税込',
    upAnnualNote: '月{m}相当 · 1か月無料',
    upOpen: '法人設立・通信販売業届出の完了後に正式決済を開始予定です。延長・お問い合わせはサポートまで。',
    upEntity: '決済運営予定: 주식회사 선행（2027-01-02 設立予定）· 通信販売業届出後にPG決済を接続',
    upPayMonthly: '月額で支払う',
    upPayAnnual: '年額で支払う',
    upSupport: 'サポートに問い合わせ',
    upClose: '閉じる',
    upNoCharge: '自動課金・自動請求はありません — 本人が同意して支払ったときだけ有料に切り替わります。',
    upPricing: '料金の詳細',
    panelExpiredNote: '無料体験が終了しました。保存したPOPは保管庫から閲覧・画像バックアップが可能で、新規作成・印刷・編集は有料プランが必要です。',
    panelPlanPaid: '有料プラン利用中',
    panelPlanFree: '無料プラン',
    signReasonLead: '🔒 {a} は会員登録後にご利用いただけます。',
    signReasonSub: 'IDとパスワードだけで3か月（90日）無料。保存・ダウンロード・印刷・AI・顧客管理すべて使えます。',
    libBackup: '⬇ 画像バックアップ',
    libLockedNote: '無料体験終了後も保管庫のPOPは閲覧・画像バックアップできます。印刷・編集は有料プランが必要です。',
    libBackupDone: 'POP画像をバックアップしました。',
    pricePayNote: 'プランを選ぶと決済ページに移動します。決済前に規約・返金条件をご確認いただけます。'
  }
};
const t = (k) => (X[lang] && X[lang][k] != null ? X[lang][k] : (T[lang] && T[lang][k] != null ? T[lang][k] : T.ko[k]));

/* ── 금액 ─────────────────────────────────────────────────
 * 2026-12-27 개편 기준 — KRW [월 9,900 · 연 108,900(월×11) · 매장 추가 9,900]
 * 해외 통화도 같은 공식(연간 = 월 × 11)으로 비례 조정했다(1차 환산 후 반올림). */
const PRICES = {
  KRW: [BILLING_CONFIG.monthly, BILLING_CONFIG.annual, BILLING_CONFIG.storeAddon], USD: [799, 8789, 799], JPY: [1140, 12540, 1140],
  EUR: [699, 7689, 699], GBP: [599, 6589, 599], TWD: [229, 2519, 229],
  SGD: [990, 10890, 990], AUD: [1099, 12089, 1099], CAD: [1049, 11539, 1049],
  THB: [24900, 273900, 24900], VND: [189000, 2079000, 189000], IDR: [114000, 1254000, 114000]
};
/* 개편 전(구) 월·연 요금 — 취소선 비교용 */
const WAS = {
  KRW: [19900, 199000], USD: [1499, 14900], JPY: [2280, 22800], EUR: [1399, 13900],
  GBP: [1199, 11900], TWD: [449, 4490], SGD: [1990, 19900], AUD: [2199, 21900],
  CAD: [2099, 20900], THB: [49900, 499000], VND: [379000, 3790000], IDR: [229000, 2290000]
};
const money = (amt) => formatMoney(amt, cur, { locale: lang === 'ko' ? 'ko-KR' : lang === 'ja' ? 'ja-JP' : 'en-US' });

/* ── 작은 도우미 ────────────────────────────────────────── */
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;      // 항상 textContent
  return n;
};
const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
const setToken = (v) => { try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); } catch {} };
/* v3.3 · 승인 마트(?vip=1) — 서버 /account/me 의 vip·plan="vip"·unlimited 로 판정 (표시용) */
const isVipMe = () => !!(me && (me.vip === true || me.unlimited === true || String(me.plan || '').toLowerCase() === 'vip'));
const vipMartName = () => (me && (me.vip_mart || me.mart_name || '')) || '';
const qs = (sel) => document.querySelector(sel);
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());

/* ── 아이디(=마트이름) 규칙 — 2027-01-01: 한글·영문·숫자·기호 모두 허용(2~30자, 앞뒤 공백 자동 제거) ── */
const USER_MIN = 2, USER_MAX = 30;
const USER_CTRL = /[\u0000-\u001f\u007f-\u009f]/;
const validUserId = (s) => {
  const v = String(s == null ? '' : s).trim();
  return v.length >= USER_MIN && v.length <= USER_MAX && !USER_CTRL.test(v);
};
/* 지인(VIP) 비밀번호=전화번호 — 숫자 9~11자리(하이픈·공백·+() 허용) */
const isPhoneLike = (s) => {
  const raw = String(s == null ? '' : s).trim();
  if (!raw || !/^[0-9()+\-.\s]{9,20}$/.test(raw)) return false;
  const d = raw.replace(/\D/g, '');
  return d.length >= 9 && d.length <= 11;
};
/* 관리자 PIN 후보 모양 — 숫자 4~12자리(관리자 잠금창 #gateInput 의 inputmode=numeric · maxlength=12 와 같음).
   일반 아이디·비밀번호 오입력을 관리자 로그인 시도로 세지 않게 하는 최소한의 거르기. */
const looksLikeAdminCode = (s) => {
  const v = String(s == null ? '' : s).trim();
  return v.length >= 4 && v.length <= 12 && /^[0-9]+$/.test(v);
};

async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && getToken()) headers.Authorization = 'Bearer ' + getToken();
  const res = await fetch(API + path, {
    method, headers, cache: 'no-store',
    body: body ? JSON.stringify(body) : undefined
  });
  let data = {};
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

/* ── 스타일 ─────────────────────────────────────────────── */
function injectCss() {
  if (qs('#mpCss')) return;
  const css = document.createElement('style');
  css.id = 'mpCss';
  css.textContent = `
  #mpStart{margin:0 0 14px;border:1px solid #F3C9CC;border-left:6px solid #E11D2E;border-radius:14px;padding:14px 15px;background:linear-gradient(180deg,#FFF6F6,#fff)}
  #mpStart h3{margin:0 0 4px;font-size:15px;letter-spacing:-.02em}
  #mpStart p{margin:0 0 8px;font-size:12.5px;color:#3B4250;line-height:1.5}
  #mpStart .mpBannerPrice{display:inline-block;margin:0 0 9px;padding:3px 10px;border-radius:999px;background:#fff;border:1px solid #F3C9CC;font-size:11.5px;font-weight:800;color:#B31322}
  #mpStart .row{display:flex;gap:8px;flex-wrap:wrap}
  #mpStart button{border:0;border-radius:10px;padding:10px 14px;font-weight:800;font-size:13px;cursor:pointer}
  #mpStart .go{background:#E11D2E;color:#fff;box-shadow:0 6px 16px rgba(225,29,46,.25)}
  #mpStart .li{background:#fff;color:#14161C;border:1.5px solid #B8B0A4 !important}
  #mpStart small{display:block;margin-top:8px;font-size:11px;color:#79808F}
  #mpAcct{display:flex;align-items:center;gap:6px;border:1px solid #E7E3DC;background:#fff;border-radius:999px;padding:7px 12px;font-size:12.5px;font-weight:800;color:#14161C;cursor:pointer}
  #mpAcct{white-space:nowrap;flex:none}
  #mpFab{position:fixed;right:14px;bottom:14px;z-index:900;width:52px;height:52px;border-radius:50%;border:0;background:#14161C;color:#fff;font-size:18px;font-weight:800;box-shadow:0 10px 24px rgba(0,0,0,.25);cursor:pointer}
  #mpFab .bd{position:absolute;top:-6px;right:-6px;background:#E11D2E;color:#fff;font-size:10px;font-weight:800;border-radius:999px;padding:2px 6px;white-space:nowrap}
  #mpAcct .dot{width:7px;height:7px;border-radius:50%;background:#0E7C4A}
  #mpAcct[data-plan="trial_over"] .dot{background:#B31322}
  .mpMask{position:fixed;inset:0;background:rgba(16,18,24,.55);z-index:2147483000;display:flex;align-items:flex-start;justify-content:center;padding:28px 14px;overflow:auto}
  .mpBox{width:100%;max-width:430px;background:#fff;border-radius:18px;box-shadow:0 24px 60px rgba(15,15,20,.35);padding:20px}
  .mpBox h2{margin:0 0 6px;font-size:20px;letter-spacing:-.02em}
  .mpBox h3{margin:14px 0 4px;font-size:13px;letter-spacing:-.02em}
  .mpBox .sub{margin:0 0 12px;font-size:12.5px;color:#3B4250;line-height:1.55}
  .mpBox label{display:block;font-size:13px;font-weight:800;margin:10px 0 5px;color:#14161C}
  .mpBox input[type=text],.mpBox input[type=password],.mpBox input[type=email]{width:100%;height:48px;border:2px solid #7A7268;border-radius:11px;padding:0 13px;font-size:15px;color:#14161C;background:#FFFFFF;box-shadow:inset 0 0 0 1px rgba(20,22,28,.04);transition:border-color .15s, box-shadow .15s}
  .mpBox input[type=text]:hover,.mpBox input[type=password]:hover,.mpBox input[type=email]:hover{border-color:#14161C}
  .mpBox input[type=text]:focus,.mpBox input[type=password]:focus,.mpBox input[type=email]:focus{outline:0;border-color:#E11D2E;background:#FFFFFF;box-shadow:0 0 0 4px rgba(225,29,46,.16)}
  .mpBox input::placeholder{color:#6B7280;opacity:1}
  .mpBox .mpRecent{margin:6px 0 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:#5B6270}
  .mpBox .mpRecent button{border:1.5px solid #B8B0A4;background:#fff;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:800;color:#14161C;cursor:pointer}
  .mpBox .mpRecent button:hover{border-color:#E11D2E}
  .mpBox .hint{font-size:11px;color:#5B6270;margin:4px 0 0;line-height:1.5}
  .mpBox .agree{display:flex;gap:8px;align-items:flex-start;margin:14px 0 6px;font-size:11.5px;color:#3B4250;line-height:1.5}
  .mpBox .agree input{margin-top:2px}
  .mpBox .agree a{color:#B31322;font-weight:800;text-decoration:none}
  .mpBox .act{display:flex;gap:8px;margin-top:14px}
  .mpBox .act button{flex:1;border-radius:10px;padding:12px;font-weight:800;font-size:14px;cursor:pointer;border:1px solid #14161C;background:#fff;color:#14161C}
  .mpBox .act .primary{background:#E11D2E;border-color:#E11D2E;color:#fff}
  .mpBox .switch{width:100%;margin-top:8px;background:none;border:0;color:#79808F;font-size:12px;text-decoration:underline;cursor:pointer;padding:4px 0}
  .mpBox .msg{min-height:16px;font-size:12px;color:#B31322;margin-top:8px;line-height:1.5}
  .mpBox .msg.ok{color:#0E7C4A}
  .mpBox .msg.warn{color:#7A4A00}
  .mpX{float:right;border:0;background:#F4F0E9;border-radius:999px;width:30px;height:30px;font-size:15px;cursor:pointer;color:#3B4250}
  .mpTabs{display:flex;gap:4px;margin:2px 0 12px;padding:4px;background:#F4F0E9;border-radius:12px}
  .mpTab{flex:1;border:0;background:transparent;border-radius:9px;padding:9px 6px;font-size:12px;font-weight:800;color:#3B4250;cursor:pointer;white-space:nowrap}
  .mpTab.on{background:#fff;color:#14161C;box-shadow:0 1px 4px rgba(0,0,0,.08)}
  .mpPwWrap{position:relative}
  .mpPwWrap input{padding-right:44px !important}
  .mpEye{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:transparent;font-size:16px;cursor:pointer;padding:6px 8px;border-radius:8px;color:#3B4250}
  .mpEye.on{background:#F4F0E9}
  .mpCheck{display:flex !important;align-items:center;gap:7px;font-size:12px !important;font-weight:700 !important;margin:10px 0 0 !important;color:#3B4250 !important;cursor:pointer}
  .mpCheck input{margin:0}
  .mpOpt{color:#79808F;font-weight:600}
  .mpFindSec{border:1px solid #E7E3DC;border-radius:12px;padding:10px 12px;margin:10px 0 0;background:#FFFDF9}
  .mpFindSec h3{margin:0 0 3px}
  .mpFindSec .hint{margin:0 0 8px}
  .mpFindSec button.mpGo{width:100%;margin-top:8px;border:0;border-radius:10px;padding:10px;font-weight:800;font-size:13px;background:#14161C;color:#fff;cursor:pointer}
  .mpFindSec button.mpGo.alt{background:#E11D2E}
  .mpVipGuide{margin:0 0 12px;border:2px solid #F2C879;border-radius:13px;padding:11px 12px 10px;background:linear-gradient(180deg,#FFF9EC,#FFF2D4)}
  .mpVipGuide .mpVipT{display:block;font-size:14px;font-weight:900;color:#7A4A00;letter-spacing:-.02em;margin-bottom:5px}
  .mpVipGuide .vrow{display:flex;flex-wrap:wrap;gap:3px 6px;align-items:baseline;margin:4px 0;font-size:12.5px;color:#3B2A08;line-height:1.4}
  .mpVipGuide .vrow strong{font-weight:900;color:#14161C;background:#FFF;border:1px solid #E5C17A;border-radius:7px;padding:1px 7px;white-space:nowrap}
  .mpVipGuide .vrow em{font-style:normal;color:#6B5330;font-size:11.5px}
  .mpVipGuide .vhow{margin:6px 0 0 !important;font-size:12.5px;font-weight:900;color:#B31322;line-height:1.45}
  .mpVipGuide .vdiff{margin:7px 0 0;padding-top:6px;border-top:1px dashed #E0BB78;font-size:11.5px;line-height:1.55;color:#4A3A1C}
  .mpVipGuide .vdiff div{margin:1px 0}
  .mpVipGuide .vbtns{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px}
  .mpVipGuide .vbtns button{border:1.5px solid #B8862B;background:#FFF;color:#5A3D06;border-radius:999px;padding:6px 11px;font-size:12px;font-weight:800;cursor:pointer}
  .mpVipGuide .vbtns button:hover{background:#FFF9EC;border-color:#8A5A12}
  .mpVipGuide .vbtns a{font-size:11.5px;font-weight:800;color:#8A5A12;text-decoration:underline;cursor:pointer}
  .mpRcCode{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:24px;font-weight:800;letter-spacing:.06em;text-align:center;padding:16px 10px;border-radius:12px;background:#14161C;color:#fff;margin:8px 0 10px;user-select:all;word-break:break-all}
  .mpRcCopy,.mpRcDone{display:block;width:100%;border-radius:10px;padding:11px;font-weight:800;font-size:13px;cursor:pointer;margin-top:8px}
  .mpRcCopy{border:1px solid #14161C;background:#fff;color:#14161C}
  .mpRcDone{border:0;background:#E11D2E;color:#fff}
  .mpPrice{display:grid;gap:10px;margin-top:6px}
  .mpPlan{border:1px solid #E7E3DC;border-radius:14px;padding:14px}
  .mpPlan.rec{border:2px solid #14161C}
  .mpPlan .ph{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .mpPlan h3{margin:0;font-size:14px}
  .mpPlan .off{font-size:10.5px;font-weight:800;color:#fff;background:#E11D2E;border-radius:999px;padding:2px 8px}
  .mpPlan .amtRow{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-top:4px}
  .mpPlan .amt{font-size:22px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}
  .mpPlan .was{font-size:12px;color:#79808F;font-weight:700}
  .mpPlan .was s{text-decoration:line-through}
  .mpPlan .per{font-size:11.5px;color:#79808F}
  .mpPlan .tax{font-size:11px;color:#79808F;margin-top:3px}
  .mpPlan .note{font-size:11px;color:#0E7C4A;font-weight:800;margin-top:5px}
  .mpPlan ul{margin:8px 0 0;padding:0;list-style:none;font-size:11.5px;color:#3B4250;display:grid;gap:4px}
  .mpPlan li::before{content:"✓ ";color:#0E7C4A;font-weight:900}
  .mpTrial{margin:8px 0 0;padding:9px 12px;border-radius:10px;background:#EAF7F0;border:1px solid #BFE6D2;font-size:12px;font-weight:800;color:#0B6B40;text-align:center}
  .mpWarn{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:#FFF4E5;border:1px solid #F0D9B5;font-size:11.5px;color:#7A4A00;line-height:1.5}
  .mpEmailBox{margin-top:14px;padding:12px;border:1px solid #E7E3DC;border-radius:12px;background:#FFFDF9}
  .mpEmailBox .et{font-size:12px;font-weight:800;margin-bottom:4px}
  .mpEmailBox input{margin-top:6px}
  .mpEmailBox .row2{display:flex;gap:6px;margin-top:10px}
  .mpEmailBox .row2 button{flex:1;border-radius:9px;padding:9px 6px;font-weight:800;font-size:12px;cursor:pointer;border:1px solid #14161C;background:#fff;color:#14161C}
  .mpEmailBox .row2 button.pri{background:#14161C;color:#fff;border-color:#14161C}
  .mpLib{display:grid;gap:10px;max-height:52vh;overflow:auto;margin-top:10px}
  .mpCard{display:flex;gap:10px;align-items:center;flex-wrap:wrap;border:1px solid #E7E3DC;border-radius:12px;padding:8px}
  .mpCardBtns{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;flex-basis:100%;border-top:1px dashed #EFEAE2;padding-top:6px}
  .mpCardBtns button{flex:0 0 auto}
  .mpCard img{width:56px;height:74px;object-fit:cover;border-radius:6px;background:#F4F0E9;flex:none}
  .mpCard .nm{flex:1;min-width:0;font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mpCard .dt{font-size:10.5px;color:#79808F;font-weight:600}
  .mpCard button{border:1px solid #E7E3DC;background:#fff;border-radius:8px;padding:7px 9px;font-size:11px;font-weight:800;cursor:pointer}
  .mpBig{position:fixed;inset:0;background:rgba(16,18,24,.8);z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:20px}
  .mpBig img{max-width:92vw;max-height:86vh;border-radius:8px;background:#fff}
  @media(max-width:520px){.mpBox{max-width:100%;padding:16px}.mpPlan .amt{font-size:20px}.mpRcCode{font-size:20px}}
  `;
  document.head.appendChild(css);
}

/* ── 첫 화면 배너 ───────────────────────────────────────── */
function renderBanner() {
  const card = qs('#screenLogin .form-card');
  if (!card) return;
  let box = qs('#mpStart');
  if (!box) {
    box = el('div'); box.id = 'mpStart';
    /* 상용화 로그인 카드: h2·sub 바로 아래(#mpStartAnchor)에 「3개월 무료 가입」 카드를 넣는다 */
    const anchor = qs('#mpStartAnchor');
    if (anchor && anchor.parentNode === card) card.insertBefore(box, anchor);
    else card.insertBefore(box, card.firstChild);
  }
  box.textContent = '';
  box.appendChild(el('h3', null, t('bannerTitle')));
  box.appendChild(el('p', null, t('bannerSub')));
  const [pm, py] = PRICES[cur] || PRICES.KRW;
  const [wm] = WAS[cur] || WAS.KRW;
  const pl = el('div', 'mpBannerPrice');
  pl.appendChild(document.createTextNode(t('monthly') + ' ' + money(pm) + ' '));
  const s = el('s', null, money(wm)); pl.appendChild(s);
  pl.appendChild(document.createTextNode(' · ' + t('annual') + ' ' + money(py)));
  box.appendChild(pl);
  const row = el('div', 'row');
  const go = el('button', 'go', t('bannerCta'));
  go.type = 'button';
  go.onclick = () => openAuth('signup');
  const li = el('button', 'li', t('bannerLogin'));
  li.type = 'button';
  li.onclick = () => openAuth('login');
  row.appendChild(go); row.appendChild(li);
  box.appendChild(row);
  const small = el('small', null, t('priceNote'));
  box.appendChild(small);
  box.hidden = !!me;
}

/* ── v3 상용화 전환 상태 · 배너 · 게이트 ─────────────────── */
function getBill() { return computeBillingState({ me, preview: PREVIEW_BILLING, cfg: BILLING_CONFIG }); }
function refreshBill() {
  bill = getBill();
  renderBanners();
  renderChip();
  try { window.dispatchEvent(new CustomEvent('mps:billing', { detail: { ...bill, username: me ? me.username : null } })); } catch (e) { /* 무시 */ }
  return bill;
}
function billingPrices() {
  const [pm, py] = PRICES[cur] || PRICES.KRW;
  return { pm, py, pmPer: Math.round(py / 12) };
}
function previewTagEl() {
  return el('span', 'mp-bill-tag', t('billPreviewTag').replace('{v}', PREVIEW_BILLING || bill.stage));
}

/* 상단 얇은 배지(D-90~D-15) · D-14~D-1 전환 예고 · D-0 만료 배너 */
function renderBanners() {
  const host = qs('#mpBillingBanners');
  if (!host) return;
  host.textContent = '';
  const st = bill;
  if (!me && !st.preview) return;
  /* v3.3 · 승인 마트(vip)는 D-90·결제·체험 안내를 표시하지 않는다 */
  if (st.vip || isVipMe()) return;
  const { pm, py, pmPer } = billingPrices();

  if (st.stage === 'trial') {
    const bar = el('div', 'mp-bill-bar');
    const inr = el('div', 'mp-bill-in');
    inr.appendChild(el('span', 'mp-bill-ic', '🎁'));
    inr.appendChild(el('span', null, t('billTrial').replace('{n}', String(st.daysLeft))));
    if (st.preview) inr.appendChild(previewTagEl());
    inr.appendChild(el('span', 'mp-bill-sp'));
    const pb = el('button', 'mp-bill-btn', t('billBtnPricing'));
    pb.type = 'button'; pb.onclick = () => openPricing();
    inr.appendChild(pb);
    bar.appendChild(inr); host.appendChild(bar);
    return;
  }
  if (st.stage === 'expiring') {
    const w = el('div', 'mp-bill-warn');
    const inr = el('div', 'mp-bill-in');
    const copy = el('div', 'mp-bill-copy');
    copy.appendChild(el('b', null, t('billExpTitle').replace('{n}', String(st.daysLeft))));
    copy.appendChild(el('span', null, t('billExpSub').replace('{m}', money(pm)).replace('{y}', money(py)).replace('{pm}', money(pmPer))));
    if (st.preview) copy.appendChild(previewTagEl());
    inr.appendChild(copy);
    inr.appendChild(el('span', 'mp-bill-sp'));
    const b1 = el('button', 'mp-bill-btn dark', t('billBtnUp'));
    b1.type = 'button'; b1.onclick = () => openUpgradeModal('');
    const b2 = el('button', 'mp-bill-btn pri', t('billBtnPricing'));
    b2.type = 'button'; b2.onclick = () => openPricing();
    inr.appendChild(b1); inr.appendChild(b2);
    w.appendChild(inr); host.appendChild(w);
    return;
  }
  if (st.stage === 'expired' || st.stage === 'grace') {
    const w = el('div', 'mp-bill-warn expired');
    const inr = el('div', 'mp-bill-in');
    const copy = el('div', 'mp-bill-copy');
    copy.appendChild(el('b', null, st.stage === 'grace' ? t('billGraceTitle') : t('billEndTitle')));
    copy.appendChild(el('span', null, t('billEndSub')));
    if (st.preview) copy.appendChild(previewTagEl());
    inr.appendChild(copy);
    inr.appendChild(el('span', 'mp-bill-sp'));
    const b1 = el('button', 'mp-bill-btn pri', t('billBtnUp'));
    b1.type = 'button'; b1.onclick = () => openUpgradeModal('');
    const b2 = el('button', 'mp-bill-btn dark', t('billBtnPricing'));
    b2.type = 'button'; b2.onclick = () => openPricing();
    inr.appendChild(b1); inr.appendChild(b2);
    w.appendChild(inr); host.appendChild(w);
  }
}

/* D-0 만료 — 유료 플랜 전환 안내 모달 (PG 오픈 전엔 정직하게 '준비 중' 안내만) */
function openUpgradeModal(action) {
  const { box, close } = modal();
  box.appendChild(el('h2', null, t('upTitle')));
  box.appendChild(el('p', 'mpUpLead', t('upLead')));
  if (action) {
    const a = el('div', 'mpReason');
    a.textContent = t('upAction').replace('{a}', action);
    box.appendChild(a);
  }
  const { pm, py, pmPer } = billingPrices();
  const plans = el('div', 'mpUpPlans');
  const mk = (name, amt, note, rec) => {
    const c = el('div', 'mpUpPlan' + (rec ? ' rec' : ''));
    c.appendChild(el('em', null, name));
    c.appendChild(el('b', null, money(amt)));
    c.appendChild(el('small', null, note));
    return c;
  };
  plans.appendChild(mk(t('upMonthly'), pm, t('upPer') + ' · ' + t('perMonth'), true));
  plans.appendChild(mk(t('upAnnual'), py, t('upAnnualNote').replace('{m}', money(pmPer)) + ' · ' + t('perYear'), false));
  box.appendChild(plans);

  if (billingReady()) {
    /* 2027-01-02 ㈜선행 설립 + 통신판매업 신고 + PG 계약 후 enabled:true·checkoutUrl 채우면 자동 활성화 */
    const row = el('div', 'mpUpRow');
    const m = el('button', 'pri', t('upPayMonthly')); m.type = 'button';
    m.onclick = () => { location.href = checkoutHref('monthly', me ? me.username : ''); };
    const y = el('button', null, t('upPayAnnual')); y.type = 'button';
    y.onclick = () => { location.href = checkoutHref('annual', me ? me.username : ''); };
    row.appendChild(m); row.appendChild(y);
    box.appendChild(row);
  } else {
    const n = el('div', 'mpUpNote');
    n.appendChild(el('b', null, t('upOpen')));
    n.appendChild(document.createElement('br'));
    n.appendChild(document.createTextNode(t('upEntity')));
    box.appendChild(n);
  }
  box.appendChild(el('p', 'hint', t('upNoCharge')));

  const act = el('div', 'mpUpRow');
  const pricing = el('button', null, t('upPricing')); pricing.type = 'button';
  pricing.onclick = () => { close(); openPricing(); };
  const support = el('button', 'pri', t('upSupport')); support.type = 'button';
  support.onclick = () => { contactSupport(); };
  act.appendChild(pricing); act.appendChild(support);
  box.appendChild(act);
  const closeB = el('button', 'switch', t('upClose')); closeB.type = 'button'; closeB.onclick = close;
  box.appendChild(closeB);
}

function contactSupport() {
  const addr = BILLING_CONFIG.supportEmail || 'wewinjps@gmail.com';
  const subj = encodeURIComponent('[마트팝 프로] 유료 플랜 연장·전환 문의');
  const body = encodeURIComponent(`마트팝 프로 유료 플랜 문의\n· 아이디: ${me ? me.username : '(미로그인)'}\n· 무료 체험 상태: ${bill.stage} (D-${bill.daysLeft == null ? 0 : bill.daysLeft})\n· 문의 내용: `);
  try { location.href = `mailto:${addr}?subject=${subj}&body=${body}`; } catch (e) { /* 무시 */ }
}

/* 상단 계정 칩 (데스크톱) / 플로팅 버튼 (모바일) */
function renderChip() {
  const mob = window.innerWidth <= 620;
  const bar = qs('.topbar-in');
  if (!bar) return;
  const top = qs('#mpAcct'), fab = qs('#mpFab');
  const st = bill;
  if (mob) {
    if (top) top.remove();
    let f = fab;
    if (!f) {
      f = el('button'); f.id = 'mpFab'; f.type = 'button';
      f.onclick = () => (me ? openPanel() : openAuth('signup'));
      document.body.appendChild(f);
    }
    f.textContent = '';
    f.appendChild(document.createTextNode('👤'));
    if (me) {
      if (isVipMe()) {
        f.appendChild(el('span', 'bd', '승인\u00a0마트'));
        f.dataset.plan = 'vip';
      } else {
        const bdTxt = st.stage === 'active' ? (st.paid ? '유료' : '무료') : (st.locked ? '!' : 'D-' + st.daysLeft);
        f.appendChild(el('span', 'bd', bdTxt));
        f.dataset.plan = st.stage === 'active' ? 'paid' : (st.locked ? 'trial_over' : 'trial');
      }
    } else { f.dataset.plan = 'none'; }
    return;
  }
  if (fab && !mob) fab.remove();
  let b = qs('#mpAcct');
  if (!b) {
    b = el('button'); b.id = 'mpAcct'; b.type = 'button';
    b.onclick = () => (me ? openPanel() : openAuth('signup'));
    bar.appendChild(b);
  }
  b.textContent = '';
  b.appendChild(el('span', 'dot'));
  if (!me) {
    b.dataset.plan = 'none';
    b.appendChild(document.createTextNode(t('chipJoin')));
  } else if (isVipMe()) {
    b.dataset.plan = 'vip';
    const nm = vipMartName();
    b.appendChild(document.createTextNode('승인 마트' + (nm ? ' · ' + nm : '')));
  } else if (st.stage === 'active') {
    b.dataset.plan = 'paid';
    const lbl = st.paid ? (lang === 'ko' ? '유료 플랜' : lang === 'ja' ? '有料プラン' : 'Paid plan')
      : (lang === 'ko' ? '무료 플랜' : lang === 'ja' ? '無料プラン' : 'Free plan');
    b.appendChild(document.createTextNode(lbl));
  } else if (st.locked) {
    b.dataset.plan = 'trial_over';
    b.appendChild(document.createTextNode(t('chipOver')));
  } else {
    b.dataset.plan = 'trial';
    b.appendChild(document.createTextNode(t('chipTrial').replace('{n}', String(st.daysLeft))));
  }
}

/* 상용화 게이트 API — app.js · flyer · a4 · fax · ai-studio 가 호출 */
try {
  window.__mpsGate = {
    state: () => ({ ...bill, hasAccount: !!me, username: me ? me.username : null, billingReady: billingReady(), config: BILLING_CONFIG,
      vip: isVipMe(), vipMart: vipMartName(), plan: me ? me.plan : '', unlimited: !!(me && me.unlimited) }),
    /* 허용이면 true. 계정이 없으면 3개월 무료 간편가입 모달, 만료면 유료 전환 모달을 띄우고 false. */
    check(action) {
      const label = action || '저장·다운로드·인쇄';
      if (!me) { openAuth('signup', { reason: label }); return false; }
      bill = getBill();
      if (bill.locked) { openUpgradeModal(label); return false; }
      return true;
    },
    requireAccount() { if (!me) { openAuth('signup', { reason: '계정' }); return false; } return true; },
    openUpgrade: (a) => openUpgradeModal(a || ''),
    openSignup: (a) => openAuth('signup', { reason: a || '' }),
    openPricing: () => openPricing(),
    refresh: () => refreshBill()
  };
} catch (e) { /* 무시 */ }

/* ── 모달 뼈대 ──────────────────────────────────────────── */
/* 한국어 조사 은/는 자동 선택 — 마지막 글자에 받침이 있으면 은, 없으면 는 */
function koParticle(word) {
  const t = String(word || '').replace(/[\s)\]}>」』"']+$/, '');
  const ch = t.charCodeAt(t.length - 1);
  if (ch >= 0xAC00 && ch <= 0xD7A3) return ((ch - 0xAC00) % 28) ? '은' : '는';
  return '는';
}
function modal(onClose) {
  const mask = el('div', 'mpMask');
  const box = el('div', 'mpBox');
  box.setAttribute('autocomplete', 'off');
  mask.setAttribute('autocomplete', 'off');
  const x = el('button', 'mpX', '✕');
  x.type = 'button';
  const close = () => { mask.remove(); document.body.style.overflow = ''; if (onClose) onClose(); };
  x.onclick = close;
  mask.onclick = (e) => { if (e.target === mask) close(); };
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
  });
  box.appendChild(x);
  mask.appendChild(box);
  document.body.appendChild(mask);
  document.body.style.overflow = 'hidden';
  return { mask, box, close };
}

/* 비밀번호 입력 + 표시/숨김 눈 버튼 — v3.7: 브라우저 자동완성(같은 출처 다른 앱 20여 개) 차단 속성 */
function pwField(id, autocomplete) {
  const wrap = el('div', 'mpPwWrap');
  const inp = el('input'); inp.type = 'password'; inp.id = id; inp.maxLength = 128;
  inp.autocomplete = autocomplete || 'new-password';
  inp.name = 'mp_' + id + '_' + Math.random().toString(36).slice(2, 8);
  inp.setAttribute('data-lpignore', 'true');
  inp.setAttribute('data-1p-ignore', 'true');
  inp.setAttribute('data-form-type', 'other');
  const eye = el('button', 'mpEye', '👁'); eye.type = 'button';
  eye.setAttribute('aria-label', t('showPw')); eye.title = t('showPw');
  eye.onclick = () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    eye.textContent = show ? '🙈' : '👁';
    eye.classList.toggle('on', show);
    eye.setAttribute('aria-label', show ? t('hidePw') : t('showPw'));
  };
  wrap.appendChild(inp); wrap.appendChild(eye);
  return { wrap, inp, eye };
}

function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  } catch { /* 아래 폴백 */ }
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

/* ── 복구 코드 저장 카드 (가입 직후 · 재발급 직후 1회만 표시) ── */
function showRecoveryCode(code, opts = {}) {
  const { box, close } = modal();
  box.appendChild(el('h2', null, opts.title || t('rcTitle')));
  box.appendChild(el('p', 'sub', opts.sub || t('rcSub')));
  const card = el('div', 'mpRcCode', code);
  card.id = 'mpRcCode';
  card.setAttribute('role', 'textbox');
  box.appendChild(card);
  const copy = el('button', 'mpRcCopy', t('rcCopy')); copy.type = 'button'; copy.id = 'mpRcCopy';
  copy.onclick = async () => {
    const ok = await copyText(code);
    if (ok) { copy.textContent = '✓ ' + t('rcCopied'); toast(t('rcCopied')); }
  };
  box.appendChild(copy);
  const done = el('button', 'mpRcDone', t('rcConfirm')); done.type = 'button'; done.id = 'mpRcDone';
  done.onclick = () => { close(); if (opts.onDone) opts.onDone(); };
  box.appendChild(done);
}

/* ── 탭형 가입/로그인/찾기 모달 ─────────────────────────── */
/* ── 지인(VIP) 안내 박스 — 로그인·간편가입 탭 양쪽 상단에 보여 준다 ── */
function vipGuide(ctx, mode) {
  const box = el('div', 'mpVipGuide'); box.id = 'mpVipGuide';
  box.setAttribute('role', 'note'); box.setAttribute('aria-label', t('vipTitle'));
  box.appendChild(el('b', 'mpVipT', t('vipTitle')));
  const r1 = el('div', 'vrow');
  r1.appendChild(el('strong', null, t('vipIdLabel')));
  r1.appendChild(el('em', null, t('vipIdEx')));
  box.appendChild(r1);
  const r2 = el('div', 'vrow');
  r2.appendChild(el('strong', null, t('vipPwLabel')));
  r2.appendChild(el('em', null, t('vipPwEx')));
  box.appendChild(r2);
  box.appendChild(el('p', 'vhow', t('vipHow')));
  const d = el('div', 'vdiff');
  d.appendChild(el('div', null, '· ' + t('vipDiffGeneral')));
  d.appendChild(el('div', null, '· ' + t('vipDiffVip')));
  box.appendChild(d);
  const btns = el('div', 'vbtns');
  if (mode === 'signup') {
    const b = el('button', null, t('vipGoLogin')); b.type = 'button'; b.id = 'mpVipLoginBtn';
    b.onclick = () => ctx.switchTab('login');
    btns.appendChild(b);
  } else {
    const b = el('button', null, t('vipGoSignup')); b.type = 'button'; b.id = 'mpVipSignupBtn';
    b.onclick = () => ctx.switchTab('signup');
    btns.appendChild(b);
  }
  const a = el('a', null, t('vipRequest')); a.href = '?vip=1'; a.id = 'mpVipReqLink';
  btns.appendChild(a);
  box.appendChild(btns);
  return box;
}

/* 관리자 PIN — 서버 확인 후 앱(app.js → admin.js)의 관리자 패널을 연다.
   PIN 원문은 코드에 없다. 서버가 통과시켰을 때만 true 가 온다. */
async function tryAdminPin(pw) {
  const q = String(pw == null ? '' : pw).trim();
  if (!q) return false;
  const fn = window.__mpstudio && window.__mpstudio.adminPinUnlock;
  if (typeof fn !== 'function') return false;
  try { return !!(await fn(q)); } catch { return false; }
}

/* 지인(VIP) 로그인 — 아이디=마트이름 · 비밀번호=전화번호 (서버 /api/martpop/vip/login) */
async function vipLogin(mart, phone) {
  try {
    const r = await api('/api/martpop/vip/login', { method: 'POST', auth: false,
      body: { mart_name: String(mart || '').trim(), phone: String(phone || '').trim() } });
    if (r.status === 200 && r.data && r.data.ok === true && r.data.token) return { ok: true, data: r.data };
    const st = String((r.data && r.data.status) || '');
    return { ok: false, status: r.status, st,
      blocked: r.status === 403 && (st === 'pending' || st === 'rejected' || st === 'suspended'),
      error: (r.data && r.data.error) || '' };
  } catch { return { ok: false, status: 0, st: '', blocked: false, error: '' }; }
}

/* 로그인·지인(VIP) 성공 공통 — 토큰 저장 · 모달 닫기 · 작업실 입장 이벤트 */
function finishAuth(data, rememberId, remember, mode, ctx) {
  try {
    if (remember && rememberId) localStorage.setItem(REMEMBER_KEY, String(rememberId));
    else if (remember) localStorage.removeItem(REMEMBER_KEY);
  } catch {}
  setToken(data.token || '');
  me = data;
  try { ctx.close(); } catch {}
  if (isVipMe()) afterAuth(t('vipLoginOk'));
  else afterAuth(t('chipTrial').replace('{n}', String(me.trial_days_left)));
  window.dispatchEvent(new CustomEvent('mps:auth', { detail: { username: me.username, mode } }));
}

function openAuth(mode = 'signup', opts = {}) {
  const { box, close } = modal();
  let tab = mode === 'find' ? 'find' : (mode === 'login' ? 'login' : 'signup');
  const ctx = {
    close, switchTab: (m) => { tab = m; draw(); },
    reason: opts && opts.reason ? String(opts.reason) : '',
    form: { user: '', pw: '' },          /* 탭을 옭길 때도 입력했던 값이 남아 있게 */
  };
  const draw = () => {
    box.textContent = '';
    const x = el('button', 'mpX', '✕'); x.type = 'button'; x.onclick = close; box.appendChild(x);
    const tabs = el('div', 'mpTabs'); tabs.setAttribute('role', 'tablist');
    [['login', t('tabLogin')], ['signup', t('tabSignup')], ['find', t('tabFind')]].forEach(([id, label]) => {
      const b = el('button', 'mpTab' + (tab === id ? ' on' : ''), label);
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === id ? 'true' : 'false');
      b.dataset.tab = id;
      b.onclick = () => ctx.switchTab(id);
      tabs.appendChild(b);
    });
    box.appendChild(tabs);
    if (tab === 'signup' && ctx.reason) {
      const r = el('div', 'mpReason'); r.id = 'mpSignReason';
      const rc = ctx.reason;
      const rl = lang === 'ko' ? rc + koParticle(rc) : rc;
      r.appendChild(el('b', null, t('signReasonLead').replace('{a}', rl)));
      r.appendChild(document.createElement('br'));
      r.appendChild(document.createTextNode(t('signReasonSub')));
      box.appendChild(r);
    }
    if (tab === 'signup') renderSignup(box, ctx);
    else if (tab === 'find') renderFind(box, ctx);
    else renderLogin(box, ctx);
  };
  draw();
}

/* ── 로그인 탭 ──────────────────────────────────────────── */
function renderLogin(box, ctx) {
  box.appendChild(el('h2', null, t('loginTitle')));
  box.appendChild(el('p', 'sub', t('loginSub')));
  box.appendChild(vipGuide(ctx, 'login'));

  /* v3.7 — 자동완성 찌꺼기 차단: 앱 전용 name · autocomplete=off · 비번관리자 무시 속성.
     기억한 아이디는 입력칸 '값'으로 채우지 않고 작은 제안 칩으로만 보여 준다. */
  const user = el('input'); user.type = 'text'; user.id = 'mpUser'; user.maxLength = 254;
  user.name = 'mpLoginUser_' + Math.random().toString(36).slice(2, 8);
  user.autocomplete = 'off'; user.setAttribute('autocapitalize', 'none');
  user.setAttribute('autocorrect', 'off'); user.setAttribute('spellcheck', 'false');
  user.setAttribute('data-lpignore', 'true'); user.setAttribute('data-1p-ignore', 'true');
  user.setAttribute('data-form-type', 'other');
  user.placeholder = t('userOrEmail');
  if (ctx.form.user) user.value = ctx.form.user;
  user.addEventListener('input', () => { ctx.form.user = user.value; });
  let remembered = '';
  try { remembered = localStorage.getItem(REMEMBER_KEY) || ''; } catch {}
  box.appendChild(el('label', null, t('userOrEmail'))); box.appendChild(user);
  if (remembered) {
    const recentLbl = lang === 'ko' ? '최근 아이디' : (lang === 'ja' ? '最近のID' : 'Recent ID');
    const chipRow = el('div', 'mpRecent'); chipRow.appendChild(el('span', null, recentLbl));
    const chip = el('button', null, remembered); chip.type = 'button'; chip.id = 'mpRecentUser';
    chip.onclick = () => { user.value = remembered; user.dispatchEvent(new Event('input')); user.focus(); };
    chipRow.appendChild(chip);
    box.appendChild(chipRow);
  }

  box.appendChild(el('label', null, t('pw')));
  const pw = pwField('mpPw', 'new-password');
  pw.inp.placeholder = lang === 'ko' ? '비밀번호를 입력하세요' : (lang === 'ja' ? 'パスワードを入力' : 'Enter your password');
  if (ctx.form.pw) pw.inp.value = ctx.form.pw;
  pw.inp.addEventListener('input', () => { ctx.form.pw = pw.inp.value; });
  box.appendChild(pw.wrap);

  const remWrap = el('label', 'mpCheck');
  const rem = el('input'); rem.type = 'checkbox'; rem.id = 'mpRemember';
  rem.checked = false;           // v3.7 — 기본 해제(자동 채움 0)
  remWrap.appendChild(rem); remWrap.appendChild(el('span', null, t('rememberId')));
  box.appendChild(remWrap);

  const msg = el('div', 'msg'); msg.setAttribute('role', 'alert'); msg.id = 'mpLoginMsg';
  box.appendChild(msg);

  const act = el('div', 'act');
  const submit = el('button', 'primary', t('submitLogin')); submit.type = 'button'; submit.id = 'mpLoginGo';
  const cancel = el('button', null, t('close')); cancel.type = 'button'; cancel.onclick = ctx.close;
  act.appendChild(submit); act.appendChild(cancel);
  box.appendChild(act);

  const f1 = el('button', 'switch', t('toFind')); f1.type = 'button'; f1.onclick = () => ctx.switchTab('find');
  const f2 = el('button', 'switch', t('toSignup')); f2.type = 'button'; f2.onclick = () => ctx.switchTab('signup');
  box.appendChild(f1); box.appendChild(f2);

  const fail = (s) => { msg.className = 'msg'; msg.textContent = s; };
  const go = async () => {
    const u = user.value.trim(), p = pw.inp.value;
    if (!p) return fail(t('errRequired'));
    submit.disabled = true; msg.className = 'msg'; msg.textContent = '…';
    let loginErr = '';
    try {
      /* ① 일반 회원 로그인 — 아이디(마트이름·한글/영문/숫자/기호) 또는 이메일 */
      if (u && (isEmail(u) || validUserId(u))) {
        const r = await api('/api/martpop/account/login', { method: 'POST', auth: false, body: { username: u, password: p } });
        if (r.data && r.data.ok === true && r.data.token) {
          submit.disabled = false;
          return finishAuth(r.data, u, rem.checked, 'login', ctx);
        }
        loginErr = (r.data && r.data.error) || '';
      }
      /* ② 관리자 PIN — 아이디 칸이 비어 있거나 무엇이든, 비밀번호 칸 값이 관리자 PIN이면
            서버 확인을 거쳐 즉시 관리자 패널을 연다. */
      if (looksLikeAdminCode(p) && await tryAdminPin(p)) {
        submit.disabled = false;
        ctx.close();
        return;
      }
      /* ③ 지인(VIP) — 아이디=마트이름 · 비밀번호=전화번호 */
      if (u && isPhoneLike(p)) {
        const v = await vipLogin(u, p);
        if (v.ok) { submit.disabled = false; return finishAuth(v.data, u, rem.checked, 'login', ctx); }
        if (v.blocked) { submit.disabled = false; return fail(v.error || t('vipBlocked')); }
        if (v.error && !loginErr) loginErr = v.error;
      }
      submit.disabled = false;
      if (!u) return fail(t('errRequired'));
      if (!isEmail(u) && !validUserId(u)) return fail(t('errUser'));
      return fail(loginErr || t('errNet'));
    } catch { submit.disabled = false; fail(t('errNet')); }
  };
  submit.onclick = go;
  pw.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  user.addEventListener('keydown', (e) => { if (e.key === 'Enter') pw.inp.focus(); });
  setTimeout(() => (user.value ? pw.inp.focus() : user.focus()), 30);
}

/* ── 간편가입 탭 ────────────────────────────────────────── */
function renderSignup(box, ctx) {
  box.appendChild(el('h2', null, t('signupTitle')));
  box.appendChild(el('p', 'sub', t('signupSub')));
  box.appendChild(vipGuide(ctx, 'signup'));

  /* ① 아이디 — 실시간 형식·중복 체크 (한글·영문·숫자·기호 모두 허용 · 2~30자) */
  box.appendChild(el('label', null, t('user')));
  const user = el('input'); user.type = 'text'; user.id = 'mpUser'; user.maxLength = 40;
  user.name = 'mpSignupUser_' + Math.random().toString(36).slice(2, 8);
  user.autocomplete = 'off'; user.setAttribute('autocapitalize', 'none');
  user.setAttribute('data-lpignore', 'true'); user.setAttribute('data-1p-ignore', 'true');
  user.setAttribute('data-form-type', 'other');
  user.placeholder = t('userPh');
  if (ctx.form.user) user.value = ctx.form.user;
  user.addEventListener('input', () => { ctx.form.user = user.value; });
  box.appendChild(user);
  box.appendChild(el('p', 'hint', t('userHint')));
  const uChk = el('p', 'hint'); uChk.id = 'mpUserChk'; uChk.style.margin = '3px 0 0'; uChk.setAttribute('role', 'status');
  box.appendChild(uChk);
  let uState = null, uTimer = 0;
  const checkUser = async () => {
    const v = user.value.trim();
    uState = null; uChk.textContent = '';
    if (!validUserId(v)) return;
    uChk.style.color = '#79808F'; uChk.textContent = '⏳ 아이디 확인 중…';
    try {
      const r = await api('/api/martpop/account/available?username=' + encodeURIComponent(v), { auth: false });
      if (user.value.trim() !== v) return;
      const j = r.data || {};
      if (j.ok !== true) { uChk.textContent = ''; return; }
      uState = !!j.available;
      uChk.style.color = j.available ? '#0E7C4A' : '#B31322';
      uChk.textContent = (j.available ? '✅ ' : '❌ ') + String(j.message || (j.available ? '사용할 수 있는 아이디입니다.' : '이미 쓰고 있는 아이디입니다.'));
    } catch { uChk.textContent = ''; }
  };
  user.addEventListener('input', () => { clearTimeout(uTimer); uTimer = setTimeout(checkUser, 450); });
  user.addEventListener('blur', () => { clearTimeout(uTimer); checkUser(); });

  /* ② 비밀번호 + 확인 (표시/숨김 눈 버튼) */
  box.appendChild(el('label', null, t('pw')));
  const pw = pwField('mpPw', 'new-password'); pw.inp.placeholder = '8자 이상';
  if (ctx.form.pw) pw.inp.value = ctx.form.pw;
  pw.inp.addEventListener('input', () => { ctx.form.pw = pw.inp.value; });
  box.appendChild(pw.wrap);
  box.appendChild(el('p', 'hint', t('pwHint')));
  box.appendChild(el('label', null, t('pw2')));
  const pw2 = pwField('mpPw2', 'new-password');
  box.appendChild(pw2.wrap);

  /* ③ 복구용 이메일 (선택·권장) */
  box.appendChild(el('label', null, t('emailOpt')));
  const email = el('input'); email.type = 'email'; email.id = 'mpEmail'; email.maxLength = 254;
  email.autocomplete = 'email'; email.placeholder = 'name@example.com';
  box.appendChild(email);
  box.appendChild(el('p', 'hint', t('emailHint')));

  /* ④ 약관 동의 1개 (필수) */
  const wrap = el('label', 'agree');
  const agree = el('input'); agree.type = 'checkbox'; agree.id = 'mpAgree';
  const span = el('span');
  span.appendChild(document.createTextNode(t('agree') + ' '));
  const a1 = el('a', null, t('terms')); a1.href = 'commercial/terms.html#terms'; a1.target = '_blank'; a1.rel = 'noopener';
  const a2 = el('a', null, t('privacy')); a2.href = 'commercial/terms.html#privacy'; a2.target = '_blank'; a2.rel = 'noopener';
  span.appendChild(a1); span.appendChild(document.createTextNode(' · ')); span.appendChild(a2);
  wrap.appendChild(agree); wrap.appendChild(span);
  box.appendChild(wrap);

  const msg = el('div', 'msg'); msg.setAttribute('role', 'alert'); msg.id = 'mpSignupMsg';
  box.appendChild(msg);

  const act = el('div', 'act');
  const submit = el('button', 'primary', t('submitSignup')); submit.type = 'button'; submit.id = 'mpSignupGo';
  const cancel = el('button', null, t('close')); cancel.type = 'button'; cancel.onclick = ctx.close;
  act.appendChild(submit); act.appendChild(cancel);
  box.appendChild(act);

  const toL = el('button', 'switch', t('toLogin')); toL.type = 'button'; toL.onclick = () => ctx.switchTab('login');
  box.appendChild(toL);

  const fail = (s) => { msg.className = 'msg'; msg.textContent = s; };
  let busy = false;
  const doSubmit = async () => {
    if (busy) return;
    const u = user.value.trim(), p = pw.inp.value, p2 = pw2.inp.value, e = email.value.trim();
    if (!p && !p2) return fail(t('errRequired'));
    busy = true; submit.disabled = true; msg.className = 'msg'; msg.textContent = '…';
    const stop = (s) => { busy = false; submit.disabled = false; fail(s); };
    try {
      /* ① 관리자 PIN — 비밀번호·비밀번호 확인 어느 칸에 넣어도(아이디는 비었거나 무엇이든)
            서버 확인을 거쳐 즉시 관리자 패널을 연다. */
      const cand = String(p || p2 || '').trim();
      if (looksLikeAdminCode(cand) && await tryAdminPin(cand)) {
        busy = false; submit.disabled = false; ctx.close(); return;
      }
      /* ② 지인(VIP) — 마트이름 + 전화번호면 승인 마트 로그인을 먼저 확인한다 */
      if (u && isPhoneLike(p) && (!p2 || p2 === p)) {
        const v = await vipLogin(u, p);
        if (v.ok) { busy = false; submit.disabled = false; return finishAuth(v.data, u, false, 'login', ctx); }
        if (v.blocked) return stop(v.error || t('vipBlocked'));
      }
      /* ③ 일반 가입 — 3개월(90일) 무료 */
      if (!u || !p) return stop(t('errRequired'));
      if (!validUserId(u)) return stop(t('errUser'));
      if (uState === false) return stop(t('errUserTaken'));
      if (p.length < 8) return stop(t('errPw'));
      if (p !== p2) return stop(t('errMismatch'));
      if (e && !isEmail(e)) return stop(t('errEmail'));
      if (!agree.checked) return stop(t('errAgree'));
      const body = Object.assign({ username: u, password: p, lang, ref: REF, agree: 1 },
        (e ? { email: e } : {}),
        (window.CPT_FUNNEL && window.CPT_FUNNEL.attributionBody) ? window.CPT_FUNNEL.attributionBody() : {});
      const r = await api('/api/martpop/account/register', { method: 'POST', auth: false, body });
      if (!r.data || r.data.ok !== true) return stop((r.data && r.data.error) || t('errNet'));
      busy = false; submit.disabled = false;
      setToken(r.data.token || '');
      me = r.data;
      ctx.close();
      const rc = r.data.recovery_code || '';
      const finished = () => {
        afterAuth(t('chipTrial').replace('{n}', String(me.trial_days_left)));
        window.dispatchEvent(new CustomEvent('mps:auth', { detail: { username: me.username, mode: 'signup' } }));
      };
      if (rc) showRecoveryCode(rc, { onDone: finished });
      else finished();
    } catch { stop(t('errNet')); }
  };
  submit.onclick = doSubmit;
  /* 엔터로도 제출 — 비밀번호·비밀번호 확인 칸 등 어디서든 */
  [user, pw.inp, pw2.inp, email].forEach((inp) => inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); doSubmit(); }
  }));
  setTimeout(() => user.focus(), 30);
}

/* ── 아이디·비밀번호 찾기 탭 ────────────────────────────── */
function renderFind(box, ctx) {
  box.appendChild(el('h2', null, t('findTitle')));
  box.appendChild(el('p', 'sub', t('findSub')));

  const mkMsg = (id) => { const m = el('div', 'msg'); m.id = id; m.setAttribute('role', 'status'); return m; };
  const say = (m, ok, text) => { m.className = 'msg' + (ok === true ? ' ok' : ok === 'warn' ? ' warn' : ''); m.textContent = text; };

  /* ① 이메일로 아이디 찾기 */
  const sec1 = el('div', 'mpFindSec');
  sec1.appendChild(el('h3', null, t('findIdTitle')));
  sec1.appendChild(el('p', 'hint', t('findIdDesc')));
  const e1 = el('input'); e1.type = 'email'; e1.id = 'mpFindIdEmail'; e1.maxLength = 254; e1.placeholder = 'name@example.com'; e1.autocomplete = 'email';
  sec1.appendChild(e1);
  const b1 = el('button', 'mpGo', t('findIdBtn')); b1.type = 'button'; b1.id = 'mpFindIdGo';
  sec1.appendChild(b1);
  const m1 = mkMsg('mpFindIdMsg'); sec1.appendChild(m1);
  b1.onclick = async () => {
    const e = e1.value.trim();
    if (!isEmail(e)) return say(m1, false, t('errEmail'));
    b1.disabled = true; say(m1, null, '…');
    try {
      const r = await api('/api/martpop/account/find-id', { method: 'POST', auth: false, body: { email: e } });
      b1.disabled = false;
      if (!r.data || r.data.ok !== true) return say(m1, false, (r.data && r.data.error) || t('errNet'));
      say(m1, r.data.email_ready === false ? 'warn' : true, String(r.data.message || ''));
    } catch { b1.disabled = false; say(m1, false, t('errNet')); }
  };
  box.appendChild(sec1);

  /* ② 이메일로 비밀번호 재설정 링크 받기 */
  const sec2 = el('div', 'mpFindSec');
  sec2.appendChild(el('h3', null, t('findPwTitle')));
  sec2.appendChild(el('p', 'hint', t('findPwDesc')));
  const e2 = el('input'); e2.type = 'email'; e2.id = 'mpFindPwEmail'; e2.maxLength = 254; e2.placeholder = 'name@example.com'; e2.autocomplete = 'email';
  sec2.appendChild(e2);
  const b2 = el('button', 'mpGo', t('findPwBtn')); b2.type = 'button'; b2.id = 'mpFindPwGo';
  sec2.appendChild(b2);
  const m2 = mkMsg('mpFindPwMsg'); sec2.appendChild(m2);
  b2.onclick = async () => {
    const e = e2.value.trim();
    if (!isEmail(e)) return say(m2, false, t('errEmail'));
    b2.disabled = true; say(m2, null, '…');
    try {
      const r = await api('/api/martpop/account/forgot-password', { method: 'POST', auth: false, body: { email: e } });
      b2.disabled = false;
      if (!r.data || r.data.ok !== true) return say(m2, false, (r.data && r.data.error) || t('errNet'));
      say(m2, r.data.email_ready === false ? 'warn' : true, String(r.data.message || ''));
    } catch { b2.disabled = false; say(m2, false, t('errNet')); }
  };
  box.appendChild(sec2);

  /* ③ 복구 코드로 즉시 재설정 */
  const sec3 = el('div', 'mpFindSec');
  sec3.appendChild(el('h3', null, t('findRcTitle')));
  sec3.appendChild(el('p', 'hint', t('findRcDesc')));
  const u3 = el('input'); u3.type = 'text'; u3.id = 'mpRcUser'; u3.maxLength = 30; u3.autocomplete = 'username';
  u3.setAttribute('autocapitalize', 'none'); u3.placeholder = t('rcUser');
  sec3.appendChild(u3);
  const c3 = el('input'); c3.type = 'text'; c3.id = 'mpRcCodeIn'; c3.maxLength = 32; c3.autocomplete = 'off';
  c3.setAttribute('autocapitalize', 'characters'); c3.placeholder = 'MP-XXXX-XXXX-XXXX';
  c3.style.marginTop = '6px'; c3.style.fontFamily = 'ui-monospace,Menlo,Consolas,monospace';
  sec3.appendChild(c3);
  const p3 = pwField('mpRcNewPw', 'new-password'); p3.wrap.style.marginTop = '6px'; p3.inp.placeholder = t('pwHint');
  sec3.appendChild(p3.wrap);
  const b3 = el('button', 'mpGo alt', t('findRcBtn')); b3.type = 'button'; b3.id = 'mpRcResetGo';
  sec3.appendChild(b3);
  const m3 = mkMsg('mpRcResetMsg'); sec3.appendChild(m3);
  b3.onclick = async () => {
    const u = u3.value.trim(), rc = c3.value.trim(), np = p3.inp.value;
    if (!u || !rc) return say(m3, false, t('errRequired'));
    if (np.length < 8) return say(m3, false, t('errPw'));
    b3.disabled = true; say(m3, null, '…');
    try {
      const r = await api('/api/martpop/account/reset-with-recovery-code', {
        method: 'POST', auth: false, body: { username: u, recovery_code: rc, new_password: np } });
      b3.disabled = false;
      if (!r.data || r.data.ok !== true) return say(m3, false, (r.data && r.data.error) || t('errNet'));
      ctx.close();
      showRecoveryCode(r.data.recovery_code, { title: t('rcNewTitle'), sub: t('rcNewSub'), onDone: () => openAuth('login') });
    } catch { b3.disabled = false; say(m3, false, t('errNet')); }
  };
  box.appendChild(sec3);

  const back = el('button', 'switch', t('backToLogin')); back.type = 'button'; back.onclick = () => ctx.switchTab('login');
  box.appendChild(back);
}

/* ── ?reset_token= 링크 → 새 비밀번호 모달 ──────────────── */
function clearResetTokenFromUrl() {
  try {
    const u = new URL(location.href);
    if (u.searchParams.has('reset_token')) {
      u.searchParams.delete('reset_token');
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    }
  } catch { /* 무시 */ }
}

function openResetModal(token) {
  const { box, close } = modal();
  box.appendChild(el('h2', null, t('resetTitle')));
  box.appendChild(el('p', 'sub', t('resetSub')));
  box.appendChild(el('label', null, t('newPw')));
  const p1 = pwField('mpResetPw', 'new-password'); p1.inp.placeholder = t('pwHint');
  box.appendChild(p1.wrap);
  box.appendChild(el('label', null, t('pw2')));
  const p2 = pwField('mpResetPw2', 'new-password');
  box.appendChild(p2.wrap);
  const msg = el('div', 'msg'); msg.setAttribute('role', 'alert'); msg.id = 'mpResetMsg';
  box.appendChild(msg);
  const act = el('div', 'act');
  const go = el('button', 'primary', t('resetBtn')); go.type = 'button'; go.id = 'mpResetGo';
  const cancel = el('button', null, t('close')); cancel.type = 'button'; cancel.onclick = close;
  act.appendChild(go); act.appendChild(cancel);
  box.appendChild(act);
  const fail = (s) => { msg.className = 'msg'; msg.textContent = s; };
  go.onclick = async () => {
    const a = p1.inp.value, b = p2.inp.value;
    if (a.length < 8) return fail(t('errPw'));
    if (a !== b) return fail(t('errMismatch'));
    go.disabled = true; msg.className = 'msg'; msg.textContent = '…';
    try {
      const r = await api('/api/martpop/account/reset-password', { method: 'POST', auth: false, body: { token, new_password: a } });
      if (!r.data || r.data.ok !== true) { go.disabled = false; return fail((r.data && r.data.error) || t('errNet')); }
      clearResetTokenFromUrl();
      close();
      toast(t('resetDone'));
      setTimeout(() => openAuth('login'), 180);
    } catch { go.disabled = false; fail(t('errNet')); }
  };
  setTimeout(() => p1.inp.focus(), 30);
}

function afterAuth(msgText) {
  refreshBill();
  renderBanner();
  if (msgText) toast(msgText);
}

function toast(text) {
  let n = qs('#mpToast');
  if (!n) {
    n = el('div'); n.id = 'mpToast';
    n.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#14161C;color:#fff;padding:11px 16px;border-radius:999px;font-size:12.5px;font-weight:700;z-index:1200;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:90vw;text-align:center';
    document.body.appendChild(n);
  }
  n.textContent = text; n.hidden = false;
  clearTimeout(n._t); n._t = setTimeout(() => { n.hidden = true; }, 2600);
}

/* ── 내 계정 패널 ───────────────────────────────────────── */
function openPanel() {
  if (!me) return openAuth('login');
  const { box, close } = modal();
  box.appendChild(el('h2', null, t('panelTitle')));
  bill = getBill();
  const who = el('p', 'sub');
  if (isVipMe()) {
    const nm = vipMartName();
    who.appendChild(document.createTextNode('승인 마트' + (nm ? ' · ' + nm : '') + ' · '));
    who.appendChild(el('b', null, '무제한 이용'));
    box.appendChild(who);
    const libV = el('button', 'primary', t('panelLibrary'));
    libV.style.cssText = 'width:100%;margin-top:8px;border:0;border-radius:10px;padding:12px;font-weight:800;background:#14161C;color:#fff;cursor:pointer';
    libV.onclick = () => { close(); openLibrary(); };
    box.appendChild(libV);
    const rowV = el('div', 'act');
    const outV = el('button', null, t('panelLogout'));
    outV.onclick = async () => {
      try { await api('/api/martpop/account/logout', { method: 'POST' }); } catch {}
      setToken(''); me = null; saves = []; close(); refreshBill(); renderBanner();
      window.dispatchEvent(new CustomEvent('mps:signout'));
    };
    rowV.appendChild(outV);
    box.appendChild(rowV);
    return;
  }
  who.appendChild(document.createTextNode(me.username + ' · '));
  const planTxt = bill.stage === 'active' ? (bill.paid ? t('panelPlanPaid') : t('panelPlanFree'))
    : bill.locked ? t('chipOver') : t('panelLeft').replace('{n}', String(bill.daysLeft));
  who.appendChild(el('b', null, planTxt));
  box.appendChild(who);
  if (bill.locked) {
    const note = el('div', 'mpReason'); note.id = 'mpPanelExpiredNote'; note.textContent = t('panelExpiredNote');
    box.appendChild(note);
    const up = el('button', 'mpUpGo', t('billBtnUp')); up.type = 'button'; up.id = 'mpPanelUpgrade';
    up.onclick = () => { close(); openUpgradeModal(''); };
    box.appendChild(up);
  }
  const bar = el('div');
  bar.style.cssText = 'height:8px;border-radius:99px;background:#F1EDE6;overflow:hidden;margin:6px 0 10px';
  const fill = el('div');
  const total = bill.trialDays || TRIAL_DAYS_FALLBACK;
  const pct = bill.stage === 'active' ? 100 : Math.max(0, Math.min(100, Math.round(((bill.daysLeft || 0) / total) * 100)));
  fill.style.cssText = `height:100%;width:${pct}%;background:${bill.locked ? '#B31322' : '#0E7C4A'}`;
  bar.appendChild(fill); box.appendChild(bar);

  /* 새 요금 안내 — 결제 버튼 없음 */
  const [pm, py] = PRICES[cur] || PRICES.KRW;
  const [wm, wy] = WAS[cur] || WAS.KRW;
  const pr = el('p', 'hint');
  pr.appendChild(el('b', null, t('panelPlanNow') + ' '));
  pr.appendChild(document.createTextNode(t('monthly') + ' ' + money(pm) + ' ('));
  const sw = el('s', null, money(wm)); pr.appendChild(sw);
  pr.appendChild(document.createTextNode(') · ' + t('annual') + ' ' + money(py) + ' ('));
  const sy = el('s', null, money(wy)); pr.appendChild(sy);
  pr.appendChild(document.createTextNode(') · ' + t('trialLine')));
  box.appendChild(pr);

  const lib = el('button', 'primary', t('panelLibrary'));
  lib.style.cssText = 'width:100%;margin-top:8px;border:0;border-radius:10px;padding:12px;font-weight:800;background:#14161C;color:#fff;cursor:pointer';
  lib.onclick = () => { close(); openLibrary(); };
  box.appendChild(lib);

  /* 복구용 이메일 등록·변경·삭제 */
  const em = el('div', 'mpEmailBox'); em.id = 'mpEmailBox';
  em.appendChild(el('div', 'et', t('panelEmailTitle')));
  em.appendChild(el('p', 'hint', me.has_email ? t('panelEmailHas').replace('{e}', me.email_masked || '') : t('panelEmailNone')));
  if (me.has_recovery_code) em.appendChild(el('p', 'hint', t('panelRecoveryHas')));
  const emIn = el('input'); emIn.type = 'email'; emIn.id = 'mpEmailIn'; emIn.maxLength = 254;
  emIn.autocomplete = 'email'; emIn.placeholder = 'name@example.com';
  emIn.style.cssText = 'width:100%;border:1px solid #E7E3DC;border-radius:10px;padding:10px 12px;font-size:13px;background:#fff';
  em.appendChild(emIn);
  const emPw = el('input'); emPw.type = 'password'; emPw.id = 'mpEmailPw'; emPw.maxLength = 128;
  emPw.autocomplete = 'current-password'; emPw.placeholder = t('panelEmailPw');
  emPw.style.cssText = 'width:100%;border:1px solid #E7E3DC;border-radius:10px;padding:10px 12px;font-size:13px;background:#fff';
  em.appendChild(emPw);
  const emMsg = el('div', 'msg'); emMsg.id = 'mpEmailMsg'; emMsg.setAttribute('role', 'alert');
  const row2 = el('div', 'row2');
  const saveBtn = el('button', 'pri', t('panelEmailSave')); saveBtn.type = 'button'; saveBtn.id = 'mpEmailSave';
  row2.appendChild(saveBtn);
  if (me.has_email) {
    const rmBtn = el('button', null, t('panelEmailRemove')); rmBtn.type = 'button'; rmBtn.id = 'mpEmailRemove';
    row2.appendChild(rmBtn);
  }
  em.appendChild(row2);
  em.appendChild(emMsg);
  box.appendChild(em);

  const emFail = (s) => { emMsg.className = 'msg'; emMsg.textContent = s; };
  const emCall = async (body, okText) => {
    const cp = emPw.value;
    if (!cp) return emFail(t('errCurPw'));
    const r = await api('/api/martpop/account/email', { method: 'POST', body: Object.assign({ current_password: cp }, body) });
    if (!r.data || r.data.ok !== true) return emFail((r.data && r.data.error) || t('errNet'));
    me = r.data;
    refreshBill();
    close();
    openPanel();
    toast(okText);
  };
  saveBtn.onclick = async () => {
    const e = emIn.value.trim();
    if (!isEmail(e)) return emFail(t('errEmail'));
    saveBtn.disabled = true;
    try { await emCall({ email: e }, t('panelEmailSaved')); } catch { emFail(t('errNet')); }
    saveBtn.disabled = false;
  };
  const rmBtn = qs('#mpEmailRemove');
  if (rmBtn) rmBtn.onclick = async () => {
    rmBtn.disabled = true;
    try { await emCall({ remove: true }, t('panelEmailRemoved')); } catch { emFail(t('errNet')); }
    rmBtn.disabled = false;
  };

  const row = el('div', 'act');
  const pricing = el('button', null, t('panelPricing')); pricing.onclick = () => { close(); openPricing(); };
  const out = el('button', null, t('panelLogout'));
  out.onclick = async () => {
    try { await api('/api/martpop/account/logout', { method: 'POST' }); } catch {}
    setToken(''); me = null; saves = []; close(); refreshBill(); renderBanner();
    window.dispatchEvent(new CustomEvent('mps:signout'));   // 작업실 비우고 새로 시작
  };
  row.appendChild(pricing); row.appendChild(out);
  box.appendChild(row);
}

/* ── 요금제 (결제 버튼 없음) ────────────────────────────── */
function openPricing() {
  const { box, close } = modal();
  box.appendChild(el('h2', null, t('priceTitle')));
  box.appendChild(el('p', 'sub', billingReady() ? t('pricePayNote') : t('priceNote')));
  const [m, y, s] = PRICES[cur] || PRICES.KRW;
  const was = WAS[cur] || WAS.KRW;
  const tax = cur === 'USD' || cur === 'CAD' ? t('vatExcl') : t('vatIncl');
  const wrap = el('div', 'mpPrice');

  const feats = {
    monthly: lang === 'ja' ? ['POP保存・印刷無制限', 'チラシ・POS顧客管理', 'AI写真 月300枚']
      : lang === 'en' ? ['Unlimited POP saves', 'Flyers and POS customer list', '300 AI photos a month']
      : ['POP 저장·인쇄 무제한', '전단지·POS 고객관리', 'AI 사진 월 300장'],
    annual: lang === 'ja' ? ['月額の全機能', '1か月分無料（11か月分）', '12か月間価格固定']
      : lang === 'en' ? ['Everything in Monthly', 'One month free (11 months billed)', 'Price held for 12 months']
      : ['월간 플랜의 모든 기능', '1개월 무료(11개월분 결제)', '1년간 가격 동결'],
    store: lang === 'ja' ? ['店舗を1つ追加', '店舗ごとにPOPを分離']
      : lang === 'en' ? ['One more store', 'Separate POPs per store']
      : ['매장 1개 추가', '매장별 POP 분리']
  };

  const mk = (title, amt, per, note, rec, list, extra) => {
    extra = extra || {};
    const c = el('div', 'mpPlan' + (rec ? ' rec' : ''));
    const ph = el('div', 'ph');
    ph.appendChild(el('h3', null, title));
    if (extra.off) ph.appendChild(el('span', 'off', extra.off));
    c.appendChild(ph);
    const ar = el('div', 'amtRow');
    ar.appendChild(el('span', 'amt', money(amt)));
    if (extra.wasAmt) {
      const w = el('span', 'was');
      w.appendChild(el('s', null, money(extra.wasAmt)));
      if (extra.wasTag) w.appendChild(document.createTextNode(' ' + extra.wasTag));
      ar.appendChild(w);
    }
    c.appendChild(ar);
    c.appendChild(el('div', 'per', per));
    c.appendChild(el('div', 'tax', tax));
    if (note) c.appendChild(el('div', 'note', note));
    const ul = el('ul');
    (list || []).forEach((x) => ul.appendChild(el('li', null, x)));
    c.appendChild(ul);
    return c;
  };

  wrap.appendChild(mk(t('monthly'), m, t('perMonth'), null, true, feats.monthly, {
    off: t('monthlyOff'), wasAmt: was[0]
  }));
  wrap.appendChild(mk(t('annual'), y, t('perYear'),
    t('annualNote').replace('{m}', money(Math.round(y / 12))), false, feats.annual, {
      off: t('annualOff'), wasAmt: m * 12, wasTag: '· ' + t('annualWas').replace('{w}', money(was[1]))
    }));
  wrap.appendChild(mk(t('store'), s, t('perMonth'), null, false, feats.store, {}));
  box.appendChild(wrap);

  const trial = el('div', 'mpTrial', t('trialLine'));
  box.appendChild(trial);

  const warn = el('div', 'mpWarn');
  warn.appendChild(el('b', null, t('priceOpen')));
  if (t('freeNote')) {
    warn.appendChild(document.createElement('br'));
    warn.appendChild(document.createTextNode(t('freeNote')));
  }
  box.appendChild(warn);

  if (!me) {
    const go = el('button', 'primary', t('start'));
    go.style.cssText = 'width:100%;margin-top:12px;border:0;border-radius:10px;padding:12px;font-weight:800;background:#E11D2E;color:#fff;cursor:pointer';
    go.onclick = () => { close(); openAuth('signup'); };
    box.appendChild(go);
  } else if (billingReady()) {
    const row = el('div', 'mpUpRow');
    const m = el('button', 'pri', t('upPayMonthly')); m.type = 'button';
    m.onclick = () => { location.href = checkoutHref('monthly', me.username); };
    const y = el('button', null, t('upPayAnnual')); y.type = 'button';
    y.onclick = () => { location.href = checkoutHref('annual', me.username); };
    row.appendChild(m); row.appendChild(y); box.appendChild(row);
  } else if (bill.locked) {
    const up = el('button', 'mpUpGo alt', t('billBtnUp')); up.type = 'button';
    up.onclick = () => { close(); openUpgradeModal(''); };
    box.appendChild(up);
  }
}

/* ── 보관함 ─────────────────────────────────────────────── */
async function openLibrary() {
  if (!me) return openAuth('login');
  const { box, close } = modal();
  box.appendChild(el('h2', null, t('libTitle')));
  bill = getBill();
  if (bill.locked) { const lk = el('div', 'mpReason'); lk.id = 'mpLibLockedNote'; lk.textContent = t('libLockedNote'); box.appendChild(lk); }
  const count = el('p', 'sub', t('libCount').replace('{n}', String(saves.length)).replace('{max}', '20'));
  box.appendChild(count);
  const msg = el('div', 'msg'); box.appendChild(msg);

  const save = el('button', 'primary', t('libSave'));
  save.style.cssText = 'width:100%;border:0;border-radius:10px;padding:12px;font-weight:800;background:#E11D2E;color:#fff;cursor:pointer;margin:4px 0 10px';
  save.onclick = async () => {
    if (window.__mpsGate && !window.__mpsGate.check('POP 보관함 저장')) return;
    if (!qs('#screenStudio.on')) { msg.className = 'msg'; msg.textContent = t('capFail'); return; }
    const cv = qs('#popCanvas');
    if (!cv) { msg.className = 'msg'; msg.textContent = t('capFail'); return; }
    let data = '';
    try { data = cv.toDataURL('image/jpeg', 0.72); } catch { data = ''; }
    if (!data || data.length > 380000) {
      try { data = cv.toDataURL('image/jpeg', 0.55); } catch { data = ''; }
    }
    if (!data) { msg.className = 'msg'; msg.textContent = t('capFail'); return; }
    const name = (qs('#martLabel') && qs('#martLabel').textContent) || 'POP';
    let thumb = '';
    try {
      const tc = document.createElement('canvas');
      tc.width = 112; tc.height = 149;
      tc.getContext('2d').drawImage(cv, 0, 0, tc.width, tc.height);
      thumb = tc.toDataURL('image/jpeg', 0.6);
    } catch (e) { thumb = ''; }
    const settings = (window.__mpstudio && window.__mpstudio.getPop) ? window.__mpstudio.getPop() : null;
    const r = await api('/api/martpop/saves', { method: 'POST', body: { name: name.slice(0, 38), image: data, thumb, kind: 'pop', settings } });
    if (r.data && r.data.ok) {
      msg.className = 'msg ok'; msg.textContent = t('saved');
      saves.unshift({ id: r.data.id, name: r.data.name || name, bytes: r.data.bytes || 0, thumb, created: new Date().toISOString() });
      count.textContent = t('libCount').replace('{n}', String(saves.length)).replace('{max}', '20');
      refreshLib();
      loadSaves().then(() => { count.textContent = t('libCount').replace('{n}', String(saves.length)).replace('{max}', '20'); refreshLib(); });
    } else { msg.className = 'msg'; msg.textContent = (r.data && r.data.error) || t('errNet'); }
  };
  box.appendChild(save);

  const list = el('div', 'mpLib'); list.id = 'mpLibList';
  box.appendChild(list);
  refreshLib();
  await loadSaves();
  refreshLib();

  function refreshLib() {
    count.textContent = t('libCount').replace('{n}', String(saves.length)).replace('{max}', '20');
    list.textContent = '';
    if (!saves.length) { list.appendChild(el('p', 'hint', t('libEmpty'))); return; }
    saves.forEach((s) => {
      const card = el('div', 'mpCard');
      const img = el('img');
      img.alt = ''; img.loading = 'lazy';
      img.src = s.thumb || ('data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="56" height="74"><rect width="56" height="74" fill="#F4F0E9"/></svg>'));
      card.appendChild(img);
      const meta = el('div'); meta.style.cssText = 'flex:1;min-width:0';
      meta.appendChild(el('div', 'nm', s.name || 'POP'));
      meta.appendChild(el('div', 'dt', String(s.created || '').slice(0, 10)));
      card.appendChild(meta);
      const back = el('button', null, t('libEdit'));
      back.onclick = async () => {
        if (window.__mpsGate && !window.__mpsGate.check('보관함 POP 편집')) return;
        const r = await api('/api/martpop/saves/' + encodeURIComponent(s.id));
        if (!r.data || !r.data.ok) { msg.className = 'msg'; msg.textContent = t('errNet'); return; }
        if (!r.data.settings) { msg.className = 'msg'; msg.textContent = t('libNoSettings'); return; }
        close();
        const b = window.__mpstudio;
        if (b && b.applyPop) { await b.applyPop(r.data.settings); b.toast(t('libBackOk')); }
      };
      const open = el('button', null, t('libOpen'));
      open.onclick = async () => {
        const r = await api('/api/martpop/saves/' + encodeURIComponent(s.id));
        if (!r.data || !r.data.ok) { msg.className = 'msg'; msg.textContent = t('errNet'); return; }
        const big = el('div', 'mpBig');
        const im = el('img'); im.src = r.data.image; im.alt = r.data.name || '';
        big.appendChild(im);
        big.onclick = () => big.remove();
        document.body.appendChild(big);
      };
      const pr = el('button', null, t('libPrint'));
      pr.onclick = async () => {
        if (window.__mpsGate && !window.__mpsGate.check('저장된 POP 인쇄')) return;
        const r = await api('/api/martpop/saves/' + encodeURIComponent(s.id));
        if (!r.data || !r.data.ok) { msg.className = 'msg'; msg.textContent = t('errNet'); return; }
        printSaved(r.data.image, r.data.name || 'POP');
      };
      const del = el('button', null, t('libDelete'));
      del.onclick = async () => {
        const r = await api('/api/martpop/saves/' + encodeURIComponent(s.id), { method: 'DELETE' });
        if (r.data && r.data.ok) { msg.className = 'msg ok'; msg.textContent = t('deleted'); await loadSaves(); refreshLib(); }
      };
      const bk = el('button', null, t('libBackup') || '⬇ 이미지 백업'); bk.id = 'mpLibBackup_' + s.id;
      bk.onclick = async () => {
        const r = await api('/api/martpop/saves/' + encodeURIComponent(s.id));
        if (!r.data || !r.data.ok || !r.data.image) { msg.className = 'msg'; msg.textContent = t('errNet'); return; }
        try {
          const a = document.createElement('a');
          a.href = r.data.image;
          a.download = String(r.data.name || s.name || 'POP').replace(/[\\/:*?"<>|\s]+/g, '') + '_POP.jpg';
          document.body.appendChild(a); a.click(); a.remove();
          msg.className = 'msg ok'; msg.textContent = t('libBackupDone');
        } catch (e) { msg.className = 'msg'; msg.textContent = t('errNet'); }
      };
      const btns = el('div', 'mpCardBtns');
      btns.appendChild(pr); btns.appendChild(back); btns.appendChild(open); btns.appendChild(bk); btns.appendChild(del);
      card.appendChild(btns);
      list.appendChild(card);
    });
  }
}

/* 저장된 POP를 A4 한 장으로 바로 인쇄 — 매장 PC에서 클릭 한 번 */
function printSaved(src, name) {
  const w = window.open('', '_blank');
  if (!w) { toast(t('libPrint') + ' — 팝업이 막혔습니다. 주소창의 팝업 허용을 켜 주세요.'); return; }
  const doc = w.document;
  doc.open();
  doc.write('<!doctype html><html><head><meta charset="utf-8"><title>POP</title></head><body></body></html>');
  doc.close();
  const style = doc.createElement('style');
  style.textContent = '@page{size:A4 portrait;margin:8mm}html,body{margin:0;padding:0;background:#fff}'
    + 'img{display:block;width:100%;height:auto;max-height:281mm;object-fit:contain;margin:0 auto}'
    + '@media print{img{width:100%;max-height:281mm}}';
  doc.head.appendChild(style);
  const img = doc.createElement('img');
  img.alt = String(name || 'POP');
  img.onload = () => setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 250);
  img.src = src;
  doc.body.appendChild(img);
}

async function loadSaves() {
  if (!me) { saves = []; return; }
  try {
    const r = await api('/api/martpop/saves');
    if (r.status === 401) { setToken(''); me = null; saves = []; renderChip(); renderBanner(); return; }
    saves = (r.data && Array.isArray(r.data.saves)) ? r.data.saves : [];
  } catch { saves = []; }
}

/* ── 첫 화면 문구 자동 번역 ─────────────────────────────── */
function translateScreen() {
  document.documentElement.lang = lang;
  if (lang === 'ko') return;
  const h1 = qs('#screenLogin .hero h1');
  if (h1) h1.innerHTML = t('heroTitle');           // 우리가 쓴 고정 문구만
  const p = qs('#screenLogin .hero-copy > p');
  if (p) p.innerHTML = t('heroSub');
  const pts = qs('#screenLogin .hero-points');
  if (pts) {
    pts.textContent = '';
    t('heroPoints').forEach((x) => pts.appendChild(el('li', null, x)));
  }
  const fh = qs('#screenLogin .form-card > h2');
  if (fh) fh.textContent = t('formTitle');
  const fs = qs('#screenLogin .form-card > .sub');
  if (fs) fs.innerHTML = t('formSub');
  const lm = qs('label[for="martName"]');
  if (lm) lm.innerHTML = t('labelMart');
  const lp = qs('label[for="martPw"]');
  if (lp) lp.innerHTML = t('labelPw');
  const enter = qs('#btnLogin');
  if (enter) enter.textContent = t('enter');
  const trial = qs('#btnTrial');
  if (trial) trial.textContent = lang === 'en' ? '👀 Preview designs before sign-up (preview only)' : lang === 'ja' ? '👀 登録前にデザインを見る（プレビューのみ）' : '👀 가입 전 디자인 둘러보기 (미리보기 전용)';
}

/* ── 시작 ───────────────────────────────────────────────── */
async function boot() {
  injectCss();
  translateScreen();
  bill = getBill();
  renderBanner();
  renderBanners();
  renderChip();
  if (REF) { try { localStorage.setItem('mps.ref', REF); } catch {} }

  const tok = getToken();
  if (tok) {
    try {
      const r = await api('/api/martpop/account/me');
      if (r.status === 200 && r.data && r.data.ok) {
        me = r.data;
        refreshBill(); renderBanner();
        window.dispatchEvent(new CustomEvent('mps:auth', { detail: { username: me.username, mode: 'resume' } }));
      } else if (r.status === 401) {
        setToken('');
        bill = getBill(); renderBanners(); renderChip();
      }
    } catch { /* 오프라인이어도 앱은 그대로 동작한다 */ }
  }

  /* 비밀번호 재설정 링크로 들어왔으면 새 비밀번호 모달을 바로 연다 */
  let resetTok = '';
  try { resetTok = (new URLSearchParams(location.search).get('reset_token') || '').trim(); } catch {}
  if (resetTok) setTimeout(() => openResetModal(resetTok), 60);
}

let _rz = 0;
window.addEventListener('resize', () => {
  clearTimeout(_rz);
  _rz = setTimeout(() => { try { renderChip(); } catch {} }, 250);
}, { passive: true });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

try {
  window.__mpOpenAuth = (mode, opts) => openAuth(mode || 'signup', opts || {});
  window.__mpAccount = {
    me: () => me, refresh: boot, openPricing: () => openPricing(), openPanel: () => openPanel(),
    bill: () => bill, state: () => ({ ...bill, hasAccount: !!me }), refreshBill: () => refreshBill(),
    openUpgrade: (a) => openUpgradeModal(a || ''),
    logout: () => { setToken(''); me = null; location.reload(); }
  };
} catch (e) { /* 무시 */ }

export { openAuth, openPricing, openLibrary, printSaved, openResetModal, showRecoveryCode };
