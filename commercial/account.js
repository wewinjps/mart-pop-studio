/* ============================================================
 * 마트팝 프로 — 1달 무료 시작(회원) · 내 보관함 · 요금제 안내
 * 2026-12-17 · 계정은 https://donjul-api.onrender.com 의 martpop_* 전용 테이블
 *
 * 이 파일이 하는 일
 *   ① 첫 화면에 "🎁 1달 무료 시작" 카드 — 막지 않고 권한다
 *   ② 아이디·비밀번호만으로 가입/로그인 (전화·이메일·카드·실명 0건)
 *   ③ 30일 무료 체험 카운터 (서버가 유일한 기준)
 *   ④ 내 POP 보관함 — 계정별 저장, 남의 것은 404
 *   ⑤ 요금제 안내 — 결제 버튼 없음, "정식 유료 오픈 준비 중"만
 *   ⑥ navigator.language 로 한국어/English/日本語 자동 전환 + 현지 통화 표시
 *
 * 안전 원칙
 *   - 사용자·서버가 준 문자열은 textContent 로만 화면에 넣는다(innerHTML 금지).
 *   - 토큰은 localStorage 에 두되, 화면 표시·권한 판단은 항상 서버 응답을 따른다.
 *   - 결제·청구 요청은 이 파일 어디에도 없다.
 * ============================================================ */
import { detectLocale, detectCurrency, formatMoney, setLocale, setCurrency } from './i18n.js';

const API = 'https://donjul-api.onrender.com';
const TOKEN_KEY = 'mps.token';
const REF = (new URLSearchParams(location.search).get('ref') || '').slice(0, 32);

let lang = detectLocale();
let cur = detectCurrency(lang);
let me = null;
let saves = [];

/* ── 문구 ───────────────────────────────────────────────── */
const T = {
  ko: {
    bannerTitle: '🎁 첫 가입 30일 무료',
    bannerSub: '아이디만 만들면 30일 동안 전 기능을 무료로 씁니다. 카드·전화번호·이메일은 받지 않습니다.',
    bannerCta: '1달 무료 시작',
    bannerLogin: '이미 계정이 있나요? 로그인',
    chipLogin: '로그인',
    chipTrial: '체험 D-{n}',
    chipOver: '체험 종료',
    signupTitle: '1달 무료 시작',
    loginTitle: '로그인',
    signupSub: '아이디와 비밀번호만 정하면 됩니다. 30일 동안 전 기능 무료.',
    loginSub: '만든 아이디로 로그인합니다.',
    user: '아이디',
    userHint: '영문·숫자로 시작하는 4~20자 (영문·숫자·._-)',
    pw: '비밀번호',
    pwHint: '8자 이상',
    pw2: '비밀번호 확인',
    agree: '이용약관과 개인정보 안내를 확인했고, 아이디·비밀번호만 수집하는 데 동의합니다.',
    submitSignup: '30일 무료 시작',
    submitLogin: '로그인',
    toLogin: '이미 계정이 있나요? 로그인',
    toSignup: '처음이신가요? 1달 무료 시작',
    close: '닫기',
    panelTitle: '내 계정',
    panelPlan: '30일 무료 체험',
    panelLeft: '{n}일 남음',
    panelEnded: '체험 기간이 끝났습니다. 정식 유료 오픈 전까지는 지금처럼 무료로 쓰실 수 있습니다.',
    panelLibrary: '내 POP 보관함',
    panelPricing: '요금제 보기',
    panelLogout: '로그아웃',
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
    annualNote: '2개월 무료 · 약 17% 할인',
    freeNote: '기존에 승인받은 연합회 마트는 계속 평생 무료입니다.',
    start: '1달 무료로 시작',
    saved: '보관함에 저장했습니다.',
    deleted: '삭제했습니다.',
    capFail: 'POP 화면을 찾지 못했습니다. POP 스튜디오에서 만든 뒤 다시 눌러 주세요.',
    needLogin: '먼저 로그인해 주세요.',
    errRequired: '아이디와 비밀번호를 넣어 주세요.',
    errMismatch: '비밀번호 확인이 맞지 않습니다.',
    errUser: '아이디는 영문·숫자로 시작하는 4~20자입니다.',
    errUserTaken: '이미 쓰고 있는 아이디입니다. 다른 아이디를 넣어 주세요.',
    errPw: '비밀번호는 8자 이상으로 정해 주세요.',
    errAgree: '이용약관·개인정보 안내 확인에 체크해 주세요.',
    errNet: '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    terms: '이용약관',
    privacy: '개인정보 안내',
    heroTitle: '동네 마트의 특가 POP,<br><em>1분</em>이면 붙입니다.',
    heroSub: '오늘의 특가를 싱싱한 실사 사진과 큰 글씨로 바로 뽑습니다. <b>마트팝 프로</b>는 마트 이름·제품 이름·판매가가 가장 크게 나오는 가격표 스튜디오입니다.',
    heroPoints: ['매장 POP 제작', '1MB 이하 초고화질 JPEG', '결제 정보 입력 없음'],
    formTitle: '마트 이름으로 입장',
    formSub: '연합회에서 <b>승인된 마트</b>는 <b>아이디 = 마트 이름</b>, <b>비밀번호 = 가입 때 적은 전화번호</b>로 열립니다.',
    labelMart: '마트 이름 <span>(아이디)</span>',
    labelPw: '비밀번호 <span>(가입 때 적은 전화번호)</span>',
    enter: '입장'
  },
  en: {
    bannerTitle: '🎁 30 days free on first sign-up',
    bannerSub: 'Pick an ID and password and use every feature free for 30 days. We do not ask for a card, phone number or email.',
    bannerCta: 'Start 30 days free',
    bannerLogin: 'Already have an account? Log in',
    chipLogin: 'Log in',
    chipTrial: 'Trial D-{n}',
    chipOver: 'Trial ended',
    signupTitle: 'Start 30 days free',
    loginTitle: 'Log in',
    signupSub: 'Just an ID and a password. Every feature free for 30 days.',
    loginSub: 'Log in with the ID you made.',
    user: 'ID',
    userHint: '4–20 characters, letters or numbers first (letters, numbers, . _ -)',
    pw: 'Password',
    pwHint: '8 characters or more',
    pw2: 'Confirm password',
    agree: 'I have read the Terms and Privacy notice and agree that only an ID and password are collected.',
    submitSignup: 'Start 30 days free',
    submitLogin: 'Log in',
    toLogin: 'Already have an account? Log in',
    toSignup: 'New here? Start 30 days free',
    close: 'Close',
    panelTitle: 'My account',
    panelPlan: '30-day free trial',
    panelLeft: '{n} days left',
    panelEnded: 'Your trial has ended. Until paid plans open, you can keep using the basic features free.',
    panelLibrary: 'My POP library',
    panelPricing: 'See plans',
    panelLogout: 'Log out',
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
    annualNote: 'Two months free · save about 17%',
    freeNote: 'Stores approved before January 2027 stay free for life.',
    start: 'Start 30 days free',
    saved: 'Saved to your library.',
    deleted: 'Deleted.',
    capFail: 'No POP canvas found. Make a POP in the studio and try again.',
    needLogin: 'Please log in first.',
    errRequired: 'Enter your ID and password.',
    errMismatch: 'The passwords do not match.',
    errUser: 'ID must be 4–20 characters, starting with a letter or number.',
    errUserTaken: 'That ID is already in use. Please pick another one.',
    errPw: 'Use at least 8 characters for the password.',
    errAgree: 'Please tick the terms and privacy box.',
    errNet: 'Could not reach the server. Please try again.',
    terms: 'Terms',
    privacy: 'Privacy notice',
    heroTitle: 'A store price tag,<br><em>ready in a minute</em>.',
    heroSub: 'Print today\'s deal with fresh product photos and big type. <b>MARTPOP PRO</b> is a price tag studio built for small grocery stores.',
    heroPoints: ['Store POP signs', 'High-quality JPEG under 1 MB', 'No payment details needed'],
    formTitle: 'Enter with your store name',
    formSub: 'Approved stores sign in with <b>store name</b> and the <b>phone number</b> they registered.',
    labelMart: 'Store name <span>(ID)</span>',
    labelPw: 'Password <span>(phone number)</span>',
    enter: 'Enter'
  },
  ja: {
    bannerTitle: '🎁 初回登録から30日間無料',
    bannerSub: 'IDとパスワードだけで、30日間すべての機能を無料で使えます。カード・電話番号・メールは不要です。',
    bannerCta: '30日間無料で始める',
    bannerLogin: 'アカウントをお持ちですか？ ログイン',
    chipLogin: 'ログイン',
    chipTrial: '体験 D-{n}',
    chipOver: '体験終了',
    signupTitle: '30日間無料で始める',
    loginTitle: 'ログイン',
    signupSub: 'IDとパスワードだけで始められます。30日間すべての機能が無料。',
    loginSub: '作成したIDでログインします。',
    user: 'ID',
    userHint: '英数字で始まる4〜20文字（英数字・._-）',
    pw: 'パスワード',
    pwHint: '8文字以上',
    pw2: 'パスワード確認',
    agree: '利用規約と個人情報の案内を確認し、IDとパスワードのみ収集することに同意します。',
    submitSignup: '30日間無料で始める',
    submitLogin: 'ログイン',
    toLogin: 'アカウントをお持ちですか？ ログイン',
    toSignup: 'はじめてですか？ 30日間無料',
    close: '閉じる',
    panelTitle: 'マイアカウント',
    panelPlan: '30日間無料体験',
    panelLeft: '残り{n}日',
    panelEnded: '体験期間が終了しました。有料プラン開始までは無料でお使いいただけます。',
    panelLibrary: 'マイPOP保管庫',
    panelPricing: '料金プラン',
    panelLogout: 'ログアウト',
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
    annualNote: '2か月無料・約17%お得',
    freeNote: '2027年1月までに承認された店舗は永久無料です。',
    start: '30日間無料で始める',
    saved: '保管庫に保存しました。',
    deleted: '削除しました。',
    capFail: 'POP画面が見つかりません。スタジオで作成してから再度お試しください。',
    needLogin: '先にログインしてください。',
    errRequired: 'IDとパスワードを入力してください。',
    errMismatch: 'パスワードが一致しません。',
    errUser: 'IDは英数字で始まる4〜20文字です。',
    errUserTaken: 'このIDはすでに使われています。別のIDを入力してください。',
    errPw: 'パスワードは8文字以上にしてください。',
    errAgree: '利用規約・個人情報の確認にチェックしてください。',
    errNet: 'サーバーに接続できませんでした。しばらくしてから再度お試しください。',
    terms: '利用規約',
    privacy: '個人情報の案内',
    heroTitle: '商店の特価POPを、<br><em>1分</em>で。',
    heroSub: '本日の特価を、新鮮な実写写真と大きな文字ですぐ印刷。<b>MARTPOP PRO</b> は店名・商品名・価格が最も大きく出る価格表スタジオです。',
    heroPoints: ['店頭POPの作成', '1MB以下の高画質JPEG', '決済情報の入力なし'],
    formTitle: '店名で入場',
    formSub: '承認された店舗は<b>店名</b>と登録した<b>電話番号</b>で入れます。',
    labelMart: '店名 <span>(ID)</span>',
    labelPw: 'パスワード <span>(電話番号)</span>',
    enter: '入場'
  }
};
const t = (k) => (T[lang] && T[lang][k] != null ? T[lang][k] : T.ko[k]);

/* ── 금액 ───────────────────────────────────────────────── */
const PRICES = {
  KRW: [19900, 199000, 9900], USD: [1499, 14900, 799], JPY: [2280, 22800, 1140],
  EUR: [1399, 13900, 749], GBP: [1199, 11900, 649], TWD: [449, 4490, 259],
  SGD: [1990, 19900, 990], AUD: [2199, 21900, 1099], CAD: [2099, 20900, 1099],
  THB: [49900, 499000, 24900], VND: [379000, 3790000, 189000], IDR: [229000, 2290000, 119000]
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
const qs = (sel) => document.querySelector(sel);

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
  #mpStart p{margin:0 0 10px;font-size:12.5px;color:#3B4250;line-height:1.5}
  #mpStart .row{display:flex;gap:8px;flex-wrap:wrap}
  #mpStart button{border:0;border-radius:10px;padding:10px 14px;font-weight:800;font-size:13px;cursor:pointer}
  #mpStart .go{background:#E11D2E;color:#fff;box-shadow:0 6px 16px rgba(225,29,46,.25)}
  #mpStart .li{background:#fff;color:#14161C;border:1px solid #E7E3DC !important}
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
  .mpBox .sub{margin:0 0 14px;font-size:12.5px;color:#3B4250;line-height:1.55}
  .mpBox label{display:block;font-size:12px;font-weight:800;margin:10px 0 5px;color:#14161C}
  .mpBox input[type=text],.mpBox input[type=password]{width:100%;border:1px solid #E7E3DC;border-radius:10px;padding:11px 12px;font-size:14px;background:#FFFDF9}
  .mpBox .hint{font-size:11px;color:#79808F;margin:4px 0 0}
  .mpBox .agree{display:flex;gap:8px;align-items:flex-start;margin:14px 0 6px;font-size:11.5px;color:#3B4250;line-height:1.5}
  .mpBox .agree input{margin-top:2px}
  .mpBox .agree a{color:#B31322;font-weight:800;text-decoration:none}
  .mpBox .act{display:flex;gap:8px;margin-top:14px}
  .mpBox .act button{flex:1;border-radius:10px;padding:12px;font-weight:800;font-size:14px;cursor:pointer;border:1px solid #14161C;background:#fff;color:#14161C}
  .mpBox .act .primary{background:#E11D2E;border-color:#E11D2E;color:#fff}
  .mpBox .switch{width:100%;margin-top:10px;background:none;border:0;color:#79808F;font-size:12px;text-decoration:underline;cursor:pointer}
  .mpBox .msg{min-height:16px;font-size:12px;color:#B31322;margin-top:8px}
  .mpBox .msg.ok{color:#0E7C4A}
  .mpX{float:right;border:0;background:#F4F0E9;border-radius:999px;width:30px;height:30px;font-size:15px;cursor:pointer;color:#3B4250}
  .mpPrice{display:grid;gap:10px;margin-top:6px}
  .mpPlan{border:1px solid #E7E3DC;border-radius:14px;padding:14px}
  .mpPlan.rec{border:2px solid #14161C}
  .mpPlan h3{margin:0 0 2px;font-size:14px}
  .mpPlan .amt{font-size:22px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}
  .mpPlan .per{font-size:11.5px;color:#79808F}
  .mpPlan .tax{font-size:11px;color:#79808F;margin-top:3px}
  .mpPlan .note{font-size:11px;color:#0E7C4A;font-weight:800;margin-top:5px}
  .mpPlan ul{margin:8px 0 0;padding:0;list-style:none;font-size:11.5px;color:#3B4250;display:grid;gap:4px}
  .mpPlan li::before{content:"✓ ";color:#0E7C4A;font-weight:900}
  .mpWarn{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:#FFF4E5;border:1px solid #F0D9B5;font-size:11.5px;color:#7A4A00;line-height:1.5}
  .mpLib{display:grid;gap:10px;max-height:52vh;overflow:auto;margin-top:10px}
  .mpCard{display:flex;gap:10px;align-items:center;border:1px solid #E7E3DC;border-radius:12px;padding:8px}
  .mpCard img{width:56px;height:74px;object-fit:cover;border-radius:6px;background:#F4F0E9;flex:none}
  .mpCard .nm{flex:1;min-width:0;font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mpCard .dt{font-size:10.5px;color:#79808F;font-weight:600}
  .mpCard button{border:1px solid #E7E3DC;background:#fff;border-radius:8px;padding:7px 9px;font-size:11px;font-weight:800;cursor:pointer}
  .mpBig{position:fixed;inset:0;background:rgba(16,18,24,.8);z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:20px}
  .mpBig img{max-width:92vw;max-height:86vh;border-radius:8px;background:#fff}
  @media(max-width:520px){.mpBox{max-width:100%;padding:16px}.mpPlan .amt{font-size:20px}}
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
    card.insertBefore(box, card.firstChild);
  }
  box.textContent = '';
  box.appendChild(el('h3', null, t('bannerTitle')));
  box.appendChild(el('p', null, t('bannerSub')));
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

/* ── 상단 계정 칩 ───────────────────────────────────────── */
function renderChip() {
  const mob = window.innerWidth <= 620;
  const bar = qs('.topbar-in');
  if (!bar) return;
  const top = qs('#mpAcct'), fab = qs('#mpFab');
  if (mob) {
    if (top) top.remove();
    let f = fab;
    if (!f) {
      f = el('button'); f.id = 'mpFab'; f.type = 'button';
      f.onclick = () => (me ? openPanel() : openAuth('signup'));
      document.body.appendChild(f);
    }
    f.textContent = '';
    f.appendChild(document.createTextNode(me ? '👤' : '👤'));
    if (me) {
      const bd = el('span', 'bd', me.trial_over ? '!' : 'D-' + me.trial_days_left);
      f.appendChild(bd);
    }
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
  const dot = el('span', 'dot');
  b.appendChild(dot);
  if (!me) {
    b.dataset.plan = 'none';
    b.appendChild(document.createTextNode(t('chipLogin')));
  } else if (me.trial_over) {
    b.dataset.plan = 'trial_over';
    b.appendChild(document.createTextNode(t('chipOver')));
  } else {
    b.dataset.plan = 'trial';
    b.appendChild(document.createTextNode(t('chipTrial').replace('{n}', String(me.trial_days_left))));
  }
}

/* ── 모달 뼈대 ──────────────────────────────────────────── */
function modal(onClose) {
  const mask = el('div', 'mpMask');
  const box = el('div', 'mpBox');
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

/* ── 가입/로그인 ────────────────────────────────────────── */
function openAuth(mode = 'signup') {
  const { box, close } = modal();
  const render = (m) => {
    box.textContent = '';
    const x = el('button', 'mpX', '✕'); x.type = 'button'; x.onclick = close; box.appendChild(x);
    box.appendChild(el('h2', null, m === 'signup' ? t('signupTitle') : t('loginTitle')));
    box.appendChild(el('p', 'sub', m === 'signup' ? t('signupSub') : t('loginSub')));

    const user = el('input'); user.type = 'text'; user.id = 'mpUser'; user.maxLength = 20;
    user.autocomplete = 'username'; user.setAttribute('autocapitalize', 'none');
    const pw = el('input'); pw.type = 'password'; pw.id = 'mpPw'; pw.maxLength = 128;
    pw.autocomplete = m === 'signup' ? 'new-password' : 'current-password';
    const pw2 = el('input'); pw2.type = 'password'; pw2.maxLength = 128; pw2.autocomplete = 'new-password';

    box.appendChild(el('label', null, t('user'))); box.appendChild(user);
    box.appendChild(el('p', 'hint', t('userHint')));
    /* 2026-12-24 — 가입 전 아이디 형식·중복을 서버에서 바로 확인 */
    const uChk = el('p', 'hint'); uChk.id = 'mpUserChk'; uChk.style.margin = '3px 0 0'; uChk.setAttribute('role', 'status');
    box.appendChild(uChk);
    let uState = null, uTimer = 0;
    const checkUser = async () => {
      const v = user.value.trim();
      uState = null; uChk.textContent = '';
      if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{3,19}$/.test(v)) return;
      uChk.style.color = '#79808F'; uChk.textContent = '아이디 확인 중…';
      try {
        const r = await api('/api/martpop/account/available?username=' + encodeURIComponent(v), { auth: false });
        if (user.value.trim() !== v) return;
        const j = r.data || {};
        if (j.ok !== true) { uChk.textContent = ''; return; }
        uState = !!j.available;
        uChk.style.color = j.available ? '#0E7C4A' : '#B31322';
        uChk.textContent = String(j.message || (j.available ? '사용할 수 있는 아이디입니다.' : '이미 쓰고 있는 아이디입니다.'));
      } catch { uChk.textContent = ''; }
    };
    user.addEventListener('input', () => { clearTimeout(uTimer); uTimer = setTimeout(checkUser, 500); });
    user.addEventListener('blur', () => { clearTimeout(uTimer); checkUser(); });
    box.appendChild(el('label', null, t('pw'))); box.appendChild(pw);
    box.appendChild(el('p', 'hint', t('pwHint')));
    if (m === 'signup') { box.appendChild(el('label', null, t('pw2'))); box.appendChild(pw2); }

    let agree = null;
    if (m === 'signup') {
      const wrap = el('label', 'agree');
      agree = el('input'); agree.type = 'checkbox';
      const span = el('span');
      span.appendChild(document.createTextNode(t('agree') + ' '));
      const a1 = el('a', null, t('terms')); a1.href = 'commercial/terms.html#terms'; a1.target = '_blank'; a1.rel = 'noopener';
      const a2 = el('a', null, t('privacy')); a2.href = 'commercial/terms.html#privacy'; a2.target = '_blank'; a2.rel = 'noopener';
      span.appendChild(a1); span.appendChild(document.createTextNode(' · ')); span.appendChild(a2);
      wrap.appendChild(agree); wrap.appendChild(span);
      box.appendChild(wrap);
    }

    const msg = el('div', 'msg'); msg.setAttribute('role', 'alert');
    box.appendChild(msg);

    const act = el('div', 'act');
    const submit = el('button', 'primary', m === 'signup' ? t('submitSignup') : t('submitLogin'));
    submit.type = 'button';
    const cancel = el('button', null, t('close')); cancel.type = 'button'; cancel.onclick = close;
    act.appendChild(submit); act.appendChild(cancel);
    box.appendChild(act);

    const sw = el('button', 'switch', m === 'signup' ? t('toLogin') : t('toSignup'));
    sw.type = 'button';
    sw.onclick = () => render(m === 'signup' ? 'login' : 'signup');
    box.appendChild(sw);

    const fail = (s) => { msg.className = 'msg'; msg.textContent = s; };
    submit.onclick = async () => {
      const u = user.value.trim(), p = pw.value;
      if (!u || !p) return fail(t('errRequired'));
      if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{3,19}$/.test(u)) return fail(t('errUser'));
      if (m === 'signup' && uState === false) return fail(t('errUserTaken'));
      if (p.length < 8) return fail(t('errPw'));
      if (m === 'signup' && p !== pw2.value) return fail(t('errMismatch'));
      if (m === 'signup' && agree && !agree.checked) return fail(t('errAgree'));
      submit.disabled = true; msg.className = 'msg'; msg.textContent = '…';
      try {
        const r = await api('/api/martpop/account/' + (m === 'signup' ? 'register' : 'login'),
          { method: 'POST', auth: false, body: Object.assign({ username: u, password: p, lang, ref: REF },
            (m === 'signup' ? { agree: 1 } : {}),
            (m === 'signup' && window.CPT_FUNNEL && window.CPT_FUNNEL.attributionBody) ? window.CPT_FUNNEL.attributionBody() : {}) });
        if (!r.data || r.data.ok !== true) {
          submit.disabled = false;
          return fail(r.data && r.data.error ? String(r.data.error) : t('errNet'));
        }
        setToken(r.data.token || '');
        me = r.data;
        close();
        afterAuth(t('chipTrial').replace('{n}', String(me.trial_days_left)));
        /* 가입하면 바로 내 작업실로 — 작업실 모듈이 서버에서 내 것만 불러온다 */
        window.dispatchEvent(new CustomEvent('mps:auth', { detail: { username: me.username, mode: m } }));
      } catch {
        submit.disabled = false; fail(t('errNet'));
      }
    };
    setTimeout(() => user.focus(), 30);
  };
  render(mode);
}

function afterAuth(msgText) {
  renderChip(); renderBanner();
  toast(msgText);
}

function toast(text) {
  let n = qs('#mpToast');
  if (!n) {
    n = el('div'); n.id = 'mpToast';
    n.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#14161C;color:#fff;padding:11px 16px;border-radius:999px;font-size:12.5px;font-weight:700;z-index:1200;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:90vw';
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
  const who = el('p', 'sub');
  who.appendChild(document.createTextNode(me.username + ' · '));
  const plan = el('b', null, me.trial_over ? t('chipOver') : t('panelLeft').replace('{n}', String(me.trial_days_left)));
  who.appendChild(plan);
  box.appendChild(who);
  if (me.trial_over) box.appendChild(el('p', 'hint', t('panelEnded')));

  const bar = el('div');
  bar.style.cssText = 'height:8px;border-radius:99px;background:#F1EDE6;overflow:hidden;margin:6px 0 14px';
  const fill = el('div');
  const pct = Math.max(0, Math.min(100, Math.round((me.trial_days_left / (me.trial_days || 30)) * 100)));
  fill.style.cssText = `height:100%;width:${pct}%;background:#0E7C4A`;
  bar.appendChild(fill); box.appendChild(bar);

  const lib = el('button', 'primary', t('panelLibrary'));
  lib.style.cssText = 'width:100%;border:0;border-radius:10px;padding:12px;font-weight:800;background:#14161C;color:#fff;cursor:pointer';
  lib.onclick = () => { close(); openLibrary(); };
  box.appendChild(lib);

  const row = el('div', 'act');
  const pricing = el('button', null, t('panelPricing')); pricing.onclick = () => { close(); openPricing(); };
  const out = el('button', null, t('panelLogout'));
  out.onclick = async () => {
    try { await api('/api/martpop/account/logout', { method: 'POST' }); } catch {}
    setToken(''); me = null; saves = []; close(); renderChip(); renderBanner();
    window.dispatchEvent(new CustomEvent('mps:signout'));   // 작업실 비우고 새로 시작
  };
  row.appendChild(pricing); row.appendChild(out);
  box.appendChild(row);
}

/* ── 요금제 (결제 버튼 없음) ────────────────────────────── */
function openPricing() {
  const { box } = modal();
  box.appendChild(el('h2', null, t('priceTitle')));
  box.appendChild(el('p', 'sub', t('priceNote')));
  const [m, y, s] = PRICES[cur] || PRICES.KRW;
  const tax = cur === 'USD' || cur === 'CAD' ? t('vatExcl') : t('vatIncl');
  const wrap = el('div', 'mpPrice');

  const feats = {
    monthly: lang === 'ja' ? ['POP保存・印刷無制限', 'チラシ・POS顧客管理', 'AI写真 月300枚']
      : lang === 'en' ? ['Unlimited POP saves', 'Flyers and POS customer list', '300 AI photos a month']
      : ['POP 저장·인쇄 무제한', '전단지·POS 고객관리', 'AI 사진 월 300장'],
    annual: lang === 'ja' ? ['月額の全機能', '2か月分無料', '12か月間価格固定']
      : lang === 'en' ? ['Everything in Monthly', 'Two months free', 'Price held for 12 months']
      : ['월간 플랜의 모든 기능', '2개월분 무료', '1년간 가격 동결'],
    store: lang === 'ja' ? ['店舗を1つ追加', '店舗ごとにPOPを分離']
      : lang === 'en' ? ['One more store', 'Separate POPs per store']
      : ['매장 1개 추가', '매장별 POP 분리']
  };
  const mk = (title, amt, per, note, rec, list) => {
    const c = el('div', 'mpPlan' + (rec ? ' rec' : ''));
    c.appendChild(el('h3', null, title));
    const a = el('div', 'amt', money(amt));
    c.appendChild(a);
    c.appendChild(el('div', 'per', per));
    c.appendChild(el('div', 'tax', tax));
    if (note) c.appendChild(el('div', 'note', note));
    const ul = el('ul');
    (list || []).forEach((x) => ul.appendChild(el('li', null, x)));
    c.appendChild(ul);
    return c;
  };
  wrap.appendChild(mk(t('monthly'), m, t('perMonth'), null, true, feats.monthly));
  wrap.appendChild(mk(t('annual'), y, t('perYear'), t('annualNote'), false, feats.annual));
  wrap.appendChild(mk(t('store'), s, t('perMonth'), null, false, feats.store));
  box.appendChild(wrap);

  const warn = el('div', 'mpWarn');
  warn.appendChild(el('b', null, t('priceOpen')));
  warn.appendChild(document.createElement('br'));
  warn.appendChild(document.createTextNode(t('freeNote')));
  box.appendChild(warn);

  if (!me) {
    const go = el('button', 'primary', t('start'));
    go.style.cssText = 'width:100%;margin-top:12px;border:0;border-radius:10px;padding:12px;font-weight:800;background:#E11D2E;color:#fff;cursor:pointer';
    go.onclick = () => { box.parentElement.remove(); document.body.style.overflow = ''; openAuth('signup'); };
    box.appendChild(go);
  }
}

/* ── 보관함 ─────────────────────────────────────────────── */
async function openLibrary() {
  if (!me) return openAuth('login');
  const { box, close } = modal();
  box.appendChild(el('h2', null, t('libTitle')));
  const count = el('p', 'sub', t('libCount').replace('{n}', String(saves.length)).replace('{max}', '20'));
  box.appendChild(count);
  const msg = el('div', 'msg'); box.appendChild(msg);

  const save = el('button', 'primary', t('libSave'));
  save.style.cssText = 'width:100%;border:0;border-radius:10px;padding:12px;font-weight:800;background:#E11D2E;color:#fff;cursor:pointer;margin:4px 0 10px';
  save.onclick = async () => {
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
        const r = await api('/api/martpop/saves/' + encodeURIComponent(s.id));
        if (!r.data || !r.data.ok) { msg.className = 'msg'; msg.textContent = t('errNet'); return; }
        printSaved(r.data.image, r.data.name || 'POP');
      };
      const del = el('button', null, t('libDelete'));
      del.onclick = async () => {
        const r = await api('/api/martpop/saves/' + encodeURIComponent(s.id), { method: 'DELETE' });
        if (r.data && r.data.ok) { msg.className = 'msg ok'; msg.textContent = t('deleted'); await loadSaves(); refreshLib(); }
      };
      card.appendChild(pr); card.appendChild(back); card.appendChild(open); card.appendChild(del);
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
  if (trial) trial.textContent = lang === 'en' ? 'Try one POP without signing up' : '登録なしでPOPを1枚お試し';
  const reg = qs('#btnRegGuide');
  if (reg) reg.textContent = lang === 'en' ? '📝 Request store approval' : '📝 店舗承認を申請';
}

/* ── 시작 ───────────────────────────────────────────────── */
async function boot() {
  injectCss();
  translateScreen();
  renderBanner();
  renderChip();
  if (REF) { try { localStorage.setItem('mps.ref', REF); } catch {} }

  const tok = getToken();
  if (tok) {
    try {
      const r = await api('/api/martpop/account/me');
      if (r.status === 200 && r.data && r.data.ok) {
        me = r.data;
        renderChip(); renderBanner();
        window.dispatchEvent(new CustomEvent('mps:auth', { detail: { username: me.username, mode: 'resume' } }));
      } else if (r.status === 401) {
        setToken('');
      }
    } catch { /* 오프라인이어도 앱은 그대로 동작한다 */ }
  }
}

let _rz = 0;
window.addEventListener('resize', () => {
  clearTimeout(_rz);
  _rz = setTimeout(() => { try { renderChip(); } catch {} }, 250);
}, { passive: true });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

try {
  window.__mpOpenAuth = (mode) => openAuth(mode || 'signup');
  window.__mpAccount = { me: () => me, refresh: boot, logout: () => { setToken(''); me = null; location.reload(); } };
} catch (e) { /* 무시 */ }

export { openAuth, openPricing, openLibrary, printSaved };
