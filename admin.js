/* 관리자 게이트·패널 — 비밀번호는 PBKDF2 해시로만 존재 */
import {
  stores, saveStores, settings, setCode, brnValid, fmtBrn, digits,
  log, getLogs, clearLogs, authState, authFail, authReset, MAX_FAILS, LOCK_MS,
  customTemplates, saveCustomTemplates, complaints, updateComplaint,
} from './store.js';
import { LAYOUT_KINDS, drawThumb } from './pop.js';
import { allTemplates, baseTemplates } from './registry.js';

const $ = (id) => document.getElementById(id);

/* PBKDF2-SHA256, 150,000회, 32바이트 — 평문 비밀번호는 어디에도 저장하지 않는다 */
const SALT_B64 = 'fzqcIdhLbgWqE/fJ4rSNYQ==';
const HASH_B64 = 'bzJ5bHaCbWqAufz/gQc0/8morO0jULdu6pj0tyUxDWk=';
const IDLE_MS = 15 * 60 * 1000;

let opts = {};
let unlocked = false;
let lastActivity = 0;
let tickTimer = null;
let gateTimer = null;
let tapCount = 0;
let tapAt = 0;
let tapLast = 0;
let tapCountedAt = 0;
let tapTouchAt = 0;
const TAP_WINDOW_MS = 6000;
const TAP_GAP_MS = 2500;
const TAP_DUP_MS = 150;
const TAP_TOUCH_CLICK_MS = 700;
let guardToken = '';
let observer = null;
let busy = false;

function b64ToBytes(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function constEq(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function verifyPassword(pw) {
  if (!crypto || !crypto.subtle) throw new Error('이 브라우저는 보안 로그인(WebCrypto)을 지원하지 않습니다.');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: b64ToBytes(SALT_B64), iterations: 150000, hash: 'SHA-256' }, key, 256);
  return constEq(new Uint8Array(bits), b64ToBytes(HASH_B64));
}

/* ── 게이트 ── */
function gateMsg(text, kind = 'err') {
  const el = $('gateMsg');
  el.className = 'msg' + (text ? ' on ' + kind : '');
  el.innerHTML = text || '';
}

function fmtLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function refreshGateLock() {
  const a = authState();
  const locked = a.lockUntil && a.lockUntil > Date.now();
  $('gateInput').disabled = !!locked;
  $('gateGo').disabled = !!locked;
  if (locked) {
    gateMsg(`비밀번호를 5회 잘못 입력했습니다.<br>잠금 해제까지 <span class="lock-timer">${fmtLeft(a.lockUntil - Date.now())}</span>`, 'err');
  }
  return locked;
}

function openGate() {
  $('adminGate').classList.add('on');
  $('gateInput').value = '';
  gateMsg('');
  const locked = refreshGateLock();
  if (!locked) setTimeout(() => $('gateInput').focus(), 60);
  clearInterval(gateTimer);
  gateTimer = null;
  if (!locked) return;
  gateTimer = setInterval(() => {
    const a = authState();
    if (!a.lockUntil || a.lockUntil <= Date.now()) {
      clearInterval(gateTimer); gateTimer = null;
      $('gateInput').disabled = false; $('gateGo').disabled = false;
      gateMsg('잠금이 해제되었습니다. 비밀번호를 다시 입력하세요.', 'info');
      $('gateInput').focus();
    } else {
      refreshGateLock();
    }
  }, 1000);
}

function closeGate() {
  $('adminGate').classList.remove('on');
  $('gateInput').value = '';
  gateMsg('');
  clearInterval(gateTimer); gateTimer = null;
}

async function tryUnlock() {
  if (busy) return;
  const a = authState();
  if (a.lockUntil && a.lockUntil > Date.now()) { refreshGateLock(); return; }
  const pw = $('gateInput').value.trim();
  if (!pw) { gateMsg('비밀번호를 입력해 주세요.', 'err'); return; }
  busy = true;
  $('gateGo').disabled = true;
  try {
    const ok = await verifyPassword(pw);
    if (ok) {
      authReset();
      closeGate();
      unlock();
    } else {
      const st = authFail();
      $('gateInput').value = '';
      if (st.lockUntil && st.lockUntil > Date.now()) {
        refreshGateLock();
        openGate(); // 잠금 타이머 시작
      } else {
        $('gateInput').focus();
        gateMsg(`비밀번호가 맞지 않습니다. <b>${MAX_FAILS - st.fails}회</b> 남았습니다.`, 'err');
      }
    }
  } catch (e) {
    gateMsg(e && e.message ? e.message : '확인 중 오류가 발생했습니다.', 'err');
  } finally {
    busy = false;
    const st = authState();
    $('gateGo').disabled = !!(st.lockUntil && st.lockUntil > Date.now());
  }
}

/* ── 세션 ── */
function unlock() {
  unlocked = true;
  lastActivity = Date.now();
  guardToken = Math.random().toString(36).slice(2) + Date.now().toString(36);
  $('adminRoot').dataset.guard = guardToken;
  $('adminPanel').classList.add('on');
  $('adminPanel').setAttribute('aria-hidden', 'false');
  renderAll();
  startTick();
  startGuard();
  log('UNLOCK', '관리자 잠금 해제 · 세션 시작 (자동 잠금 15분)');
}

function lock(reason, silent) {
  if (!unlocked) return;
  unlocked = false;
  stopTick();
  stopGuard();
  $('adminPanel').classList.remove('on');
  $('adminPanel').setAttribute('aria-hidden', 'true');
  if (reason) log('SYS', `관리자 잠금 — ${reason}`);
  if (!silent) toast('관리자 화면을 잠갔습니다.');
}

function startTick() {
  stopTick();
  tickTimer = setInterval(() => {
    if (!unlocked) return;
    const left = IDLE_MS - (Date.now() - lastActivity);
    $('adminTimer').textContent = fmtLeft(Math.max(0, left));
    if (left <= 0) lock('무동작 15분 자동 잠금');
  }, 1000);
  $('adminTimer').textContent = fmtLeft(IDLE_MS);
}
function stopTick() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }

function activity() {
  if (!unlocked) return;
  lastActivity = Date.now();
}

/* ── 변조 감시 ── */
function markTree(root) {
  root.querySelectorAll('*').forEach((el) => { el.dataset.mps = '1'; });
}

function startGuard() {
  stopGuard();
  const root = $('adminRoot');
  markTree(root);
  observer = new MutationObserver((muts) => {
    if (!unlocked) return;
    for (const m of muts) {
      if (m.type === 'childList') {
        for (const n of m.addedNodes) {
          if (n.nodeType === 1 && n.dataset.mps !== '1') return tamper('허가되지 않은 DOM 삽입');
        }
      } else if (m.type === 'attributes' && m.attributeName === 'data-mps') {
        // 우리가 붙인 보호 표식(data-mps="1")은 정상. 제거·변경만 변조로 본다.
        if (m.target && m.target.dataset && m.target.dataset.mps === '1') continue;
        return tamper('보호 표식 제거 시도');
      }
    }
  });
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-mps'] });
  // 패널 자체가 제거되거나 보호 토큰이 바뀌면 즉시 잠금
  observer.observe(document.body, { childList: true });
}

function stopGuard() {
  if (observer) { observer.disconnect(); observer = null; }
}

function tamper(why) {
  log('TAMPER', `관리자 화면 변조 감지 — ${why}`);
  lock('화면 변조 감지', true);
  toast('보안: 관리자 화면 변조가 감지되어 잠갔습니다.');
}

function integrityCheck() {
  if (!unlocked) return;
  const root = $('adminRoot');
  if (!document.body.contains($('adminPanel')) || !root || root.dataset.guard !== guardToken) {
    tamper('패널 무결성 검사 실패');
  }
}

/* ── 패널 렌더 ── */
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function renderAll() {
  renderStores();
  renderCode();
  renderLogs();
  renderTemplates();
  renderComplaints();
  markTree($('adminRoot'));
}

function renderStores() {
  const list = stores();
  const body = $('storeRows');
  body.innerHTML = '';
  $('storeCount').textContent = `승인 마트 ${list.filter((s) => s.status === 'active').length}곳 · 정지 ${list.filter((s) => s.status !== 'active').length}곳 · 전체 ${list.length}건`;
  if (!list.length) {
    const tr = el('tr');
    const td = el('td', 'empty', '아직 승인된 마트가 없습니다.');
    td.colSpan = 5;
    tr.appendChild(td); body.appendChild(tr);
    return;
  }
  list.forEach((s, idx) => {
    const tr = el('tr');
    tr.appendChild(el('td', '', s.name + (s.demo ? ' (예시)' : '')));
    tr.appendChild(el('td', 'mono', fmtBrn(s.brn)));

    const stWrap = el('td');
    const st = el('span', 'state ' + (s.status === 'active' ? 'on' : 'off'), s.status === 'active' ? '승인' : '정지');
    stWrap.appendChild(st);
    tr.appendChild(stWrap);

    tr.appendChild(el('td', 'mono', String(s.created || '').slice(0, 10)));

    const act = el('td');
    const actWrap = el('div', 'act');
    const bToggle = el('button', s.status === 'active' ? 'warn' : '', s.status === 'active' ? '정지' : '승인');
    bToggle.type = 'button';
    bToggle.addEventListener('click', () => toggleStore(idx));
    actWrap.appendChild(bToggle);
    const bDel = el('button', 'warn', '삭제');
    bDel.type = 'button';
    bDel.addEventListener('click', () => removeStore(idx));
    actWrap.appendChild(bDel);
    act.appendChild(actWrap);
    tr.appendChild(act);
    body.appendChild(tr);
  });
}

function toggleStore(idx) {
  const list = stores();
  const s = list[idx];
  if (!s) return;
  s.status = s.status === 'active' ? 'suspended' : 'active';
  saveStores(list);
  log('STORE', `${s.name} 상태 변경 → ${s.status === 'active' ? '승인' : '정지'}`);
  renderStores();
  markTree($('adminRoot'));
  toast(`${s.name} · ${s.status === 'active' ? '승인' : '정지'} 처리`);
}

function removeStore(idx) {
  const list = stores();
  const s = list[idx];
  if (!s) return;
  if (!window.confirm(`${s.name} 을(를) 승인 목록에서 삭제할까요?`)) return;
  list.splice(idx, 1);
  saveStores(list);
  log('STORE', `${s.name} 승인 목록에서 삭제`);
  renderStores();
  markTree($('adminRoot'));
  toast('삭제했습니다.');
}

function addStore() {
  const name = String($('storeAddName').value || '').trim().replace(/\s+/g, ' ');
  const brn = digits($('storeAddBrn').value);
  const msg = $('storeMsg');
  const say = (kind, t) => { msg.className = 'msg on ' + kind; msg.textContent = t; };
  if (name.length < 2) return say('err', '마트 이름을 2자 이상 입력해 주세요.');
  if (brn.length !== 10) return say('err', '사업자등록번호 10자리를 입력해 주세요.');
  if (!brnValid(brn)) return say('err', '사업자등록번호 체크섬이 맞지 않습니다. 번호를 확인해 주세요.');
  const list = stores();
  if (list.some((s) => s.name.replace(/\s+/g, ' ') === name && digits(s.brn) === brn)) {
    return say('err', '이미 등록된 마트입니다.');
  }
  list.push({ name, brn, status: 'active', plan: '연합회 정회원', created: new Date().toISOString() });
  saveStores(list);
  log('STORE', `승인 마트 추가: ${name} (${fmtBrn(brn)})`);
  $('storeAddName').value = '';
  $('storeAddBrn').value = '';
  say('ok', `${name} 을(를) 승인 목록에 추가했습니다. 이제 가입 코드 없이 입장합니다.`);
  renderStores();
  markTree($('adminRoot'));
}

function renderCode() {
  $('curCode').textContent = settings().code;
}

function changeCode() {
  const v = String($('newCode').value || '').trim().toUpperCase();
  const msg = $('codeMsg');
  const say = (kind, t) => { msg.className = 'msg on ' + kind; msg.textContent = t; };
  if (!/^[A-Z0-9-]{4,20}$/.test(v)) return say('err', '코드는 영문·숫자 4~20자로 정해 주세요.');
  if (v === settings().code) return say('err', '지금과 같은 코드입니다.');
  setCode(v);
  $('newCode').value = '';
  renderCode();
  markTree($('adminRoot'));
  say('ok', `가입 코드를 ${v} 로 바꿨습니다. 이전 코드는 즉시 무효입니다.`);
  toast('가입 코드를 변경했습니다.');
}

function renderLogs() {
  const box = $('logList');
  box.innerHTML = '';
  const list = getLogs();
  if (!list.length) {
    const e = el('div', 'empty', '기록이 없습니다.');
    box.appendChild(e);
    return;
  }
  list.slice(0, 80).forEach((l) => {
    const row = el('div', 'log');
    const d = new Date(l.t);
    const time = `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    row.appendChild(el('span', 't', time));
    row.appendChild(el('span', 'k ' + l.k, l.k));
    row.appendChild(el('span', 'm', l.m));
    box.appendChild(row);
  });
}

function exportLogs() {
  const blob = new Blob([JSON.stringify(getLogs(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mart-union-security-log-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  log('SYS', '보안 로그 JSON 내보내기');
  renderLogs();
  markTree($('adminRoot'));
}

function toast(text) {
  const wrap = $('toastWrap');
  if (!wrap) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  wrap.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .25s'; }, 2300);
  setTimeout(() => t.remove(), 2600);
}

/* ── 탭 ── */
function setTab(name) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  document.querySelectorAll('.tabpane').forEach((p) => p.classList.toggle('on', p.dataset.pane === name));
  if (name === 'security') renderLogs();
  if (name === 'templates') renderTemplates();
  if (name === 'complaints') renderComplaints();
  markTree($('adminRoot'));
}

/* ── POP 틀 관리 ── */
let editingId = '';

function mixHex(a, b, t) {
  const p = (h) => {
    const s = String(h).replace('#', '');
    const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  };
  const A = p(a), B = p(b);
  const m = A.map((v, i) => Math.round(v * (1 - t) + B[i] * t));
  return '#' + m.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

function kindMeta(kind) {
  return LAYOUT_KINDS.find((k) => k.kind === kind) || LAYOUT_KINDS[0];
}
function dimsFor(kind) {
  return kind === 'split' ? { w: 1600, h: 1200 } : { w: 1200, h: 1600 };
}

function buildKindOptions() {
  const sel = $('tplKind');
  if (sel.dataset.built === '1') return;
  sel.dataset.built = '1';
  sel.innerHTML = '';
  LAYOUT_KINDS.forEach((k) => {
    const o = document.createElement('option');
    o.value = k.kind; o.textContent = k.name;
    sel.appendChild(o);
  });
}

function renderTemplates() {
  buildKindOptions();
  const all = allTemplates();
  const baseN = baseTemplates().length;
  $('tplCount').textContent = `기본 ${baseN}종 · 추가 ${all.length - baseN}종 · 합계 ${all.length}종`;
  const body = $('tplRows');
  body.innerHTML = '';
  all.forEach((t) => {
    const tr = document.createElement('tr');
    tr.appendChild(el('td', '', t.name));
    tr.appendChild(el('td', '', kindMeta(t.kind).name.replace(/\s*\(.*\)/, '')));
    const sw = el('td');
    [t.accent, t.bg, t.ink].forEach((c) => {
      const d = document.createElement('span');
      d.style.cssText = `display:inline-block;width:14px;height:14px;border-radius:4px;margin-right:3px;border:1px solid rgba(0,0,0,.12);background:${c}`;
      sw.appendChild(d);
    });
    tr.appendChild(sw);
    tr.appendChild(el('td', '', t.custom ? '추가' : '기본'));
    const act = el('td');
    const wrap = el('div', 'act');
    if (t.custom) {
      const bE = el('button', '', '편집'); bE.type = 'button';
      bE.addEventListener('click', () => loadTemplateToForm(t));
      const bD = el('button', 'warn', '삭제'); bD.type = 'button';
      bD.addEventListener('click', () => deleteTemplate(t.id));
      wrap.appendChild(bE); wrap.appendChild(bD);
    } else {
      const bC = el('button', '', '복제'); bC.type = 'button';
      bC.addEventListener('click', () => duplicateTemplate(t));
      const bP = el('button', '', '미리보기'); bP.type = 'button';
      bP.addEventListener('click', () => previewTemplate(t));
      wrap.appendChild(bC); wrap.appendChild(bP);
    }
    act.appendChild(wrap);
    tr.appendChild(act);
    body.appendChild(tr);
  });
  if (all.length) previewTemplate(all[all.length - 1]);
}

function previewTemplate(t) {
  const cv = $('tplPreview');
  if (!cv) return;
  const sample = {
    template: t, mart: '그린마트', badge: '그린마트 특가세일!', item: '사과', spec: '국산 · 1.5kg',
    orig: 12900, sale: 8900, period: '12.10 ~ 12.12', note: '오늘만 이 가격', trial: false,
  };
  drawThumb(cv, sample, null, 150);
}

function loadTemplateToForm(t) {
  editingId = t.id;
  $('tplName').value = t.name;
  $('tplKind').value = t.kind;
  $('tplAccent').value = t.accent;
  $('tplBg').value = t.bg;
  $('tplInk').value = t.ink;
  const m = $('tplMsg');
  m.className = 'msg on info';
  m.textContent = `${t.name} 틀을 수정 중입니다. 저장을 누르면 업데이트됩니다.`;
  previewTemplate(t);
  $('tplName').focus();
}

function duplicateTemplate(t) {
  const custom = customTemplates();
  const copy = { ...t, id: 'c' + Date.now().toString(36), name: `${t.name} 복사본`, custom: true };
  delete copy.custom;
  custom.push(copy);
  saveCustomTemplates(custom);
  log('CODE', `POP 틀 복제: ${t.name} → ${copy.name}`);
  renderTemplates();
  markTree($('adminRoot'));
  loadTemplateToForm({ ...copy, custom: true });
  toast('추가 틀로 복제했습니다. 색을 바꿔 저장하세요.');
}

function saveTemplate() {
  const name = String($('tplName').value || '').trim().slice(0, 24);
  const kind = $('tplKind').value;
  const accent = $('tplAccent').value;
  const bg = $('tplBg').value;
  const ink = $('tplInk').value;
  const msg = $('tplMsg');
  const say = (k, t) => { msg.className = 'msg on ' + k; msg.textContent = t; };
  if (name.length < 2) return say('err', '틀 이름을 2자 이상 입력해 주세요.');
  const custom = customTemplates();
  const dims = dimsFor(kind);
  const soft = mixHex(bg, accent, 0.12);

  if (editingId) {
    const idx = custom.findIndex((c) => c.id === editingId);
    if (idx < 0) { editingId = ''; return say('err', '수정할 추가 틀을 찾지 못했습니다. 새로 저장해 주세요.'); }
    custom[idx] = { ...custom[idx], name, kind, accent, bg, ink, soft, ...dims, updated: new Date().toISOString() };
    saveCustomTemplates(custom);
    log('CODE', `POP 틀 업데이트: ${name} (${kind})`);
    say('ok', `${name} 틀을 업데이트했습니다. 스튜디오 목록에 바로 반영됩니다.`);
    editingId = '';
  } else {
    custom.push({ id: 'c' + Date.now().toString(36), name, kind, accent, bg, ink, soft, ...dims, created: new Date().toISOString() });
    saveCustomTemplates(custom);
    log('CODE', `POP 틀 추가: ${name} (${kind})`);
    say('ok', `${name} 틀을 추가했습니다. 스튜디오 틀 목록 맨 뒤에 붙습니다.`);
  }
  $('tplName').value = '';
  renderTemplates();
  markTree($('adminRoot'));
  toast('POP 틀 저장 완료');
}

function deleteTemplate(id) {
  const custom = customTemplates();
  const t = custom.find((c) => c.id === id);
  if (!t) return;
  if (!window.confirm(`${t.name} 틀을 삭제할까요?`)) return;
  saveCustomTemplates(custom.filter((c) => c.id !== id));
  log('CODE', `POP 틀 삭제: ${t.name}`);
  if (editingId === id) editingId = '';
  renderTemplates();
  markTree($('adminRoot'));
  toast('틀을 삭제했습니다.');
}

function restoreTemplates() {
  if (!window.confirm('추가한 POP 틀을 모두 지우고 기본 10종만 남길까요?')) return;
  saveCustomTemplates([]);
  editingId = '';
  log('CODE', 'POP 틀 추가분 전체 삭제 · 기본 10종 복원');
  renderTemplates();
  markTree($('adminRoot'));
  toast('기본 10종으로 되돌렸습니다.');
}


/* ── 불편사항 ── */
function fmtTime(ts) {
  const d = new Date(ts);
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function complaintBody(c) {
  return `[POP 스튜디오 불편 접수 ${c.id}]\n· 마트: ${c.mart}\n· 유형: ${c.type}\n· 시각: ${new Date(c.at).toLocaleString('ko-KR')}\n· 화면: ${c.screen} / ${c.mode}\n· 내용:\n${c.text}\n\n(브라우저: ${c.ua || '-'})`;
}

function pickleIssueUrl(c, all) {
  const list = all ? complaints() : [c];
  const title = all
    ? `[POP 개선요청] 불편 접수 ${list.length}건 반영`
    : `[POP 개선요청] ${c.type} — ${c.mart} (${c.id})`;
  const body = [
    '## 요청', '관리자 화면에서 "피클에게 개선 반영 요청"으로 만든 개선 요청입니다.',
    '피클은 아래 접수 내용을 확인해 수정·배포하고, 결과를 평세님께 보고해 주세요.', '',
    '## 접수 내용', ...list.map((x) => '```\n' + complaintBody(x) + '\n```'), '',
    '## 사이트', 'https://wewinjps.github.io/mart-pop-studio/  ·  저장소 wewinjps/mart-pop-studio',
  ].join('\n');
  return `https://github.com/wewinjps/mart-pop-studio/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=improvement`;
}

function renderComplaints() {
  const box = $('complaintList');
  if (!box) return;
  box.innerHTML = '';
  const list = complaints();
  if (!list.length) {
    box.appendChild(el('p', 'empty', '아직 접수된 내용이 없습니다. 고객센터에서 들어온 불편사항이 여기에 쌓입니다.'));
    return;
  }
  list.forEach((c) => {
    const d = el('div', 'cmt');
    const top = el('div', 'top');
    top.appendChild(el('b', '', `${c.mart} · ${c.type}`));
    const st = el('span', 'state ' + (c.status === 'done' ? 'on' : 'off'),
      c.status === 'done' ? '반영 완료' : c.status === 'seen' ? '확인' : '신규');
    top.appendChild(st);
    top.appendChild(el('span', '', fmtTime(c.at)));
    top.appendChild(el('span', '', c.id));
    if (c.emailed) top.appendChild(el('span', '', '메일 전달 ✓'));
    d.appendChild(top);
    d.appendChild(el('p', '', c.text));

    const act = el('div', 'act');
    if (c.status !== 'seen') {
      const bSeen = el('button', '', '확인'); bSeen.type = 'button';
      bSeen.addEventListener('click', () => { updateComplaint(c.id, { status: 'seen' }); log('HELP', `${c.id} 확인 표시`); renderComplaints(); markTree($('adminRoot')); });
      act.appendChild(bSeen);
    }
    if (c.status !== 'done') {
      const bDone = el('button', '', '반영 완료'); bDone.type = 'button';
      bDone.addEventListener('click', () => { updateComplaint(c.id, { status: 'done' }); log('HELP', `${c.id} 반영 완료`); renderComplaints(); markTree($('adminRoot')); toast('반영 완료로 표시했습니다.'); });
      act.appendChild(bDone);
    }
    const bPickle = el('button', '', '🤖 피클에게 개선 반영 요청'); bPickle.type = 'button';
    bPickle.addEventListener('click', () => {
      window.open(pickleIssueUrl(c, false), '_blank', 'noopener');
      updateComplaint(c.id, { status: 'seen', requested: true });
      log('HELP', `${c.id} 피클 개선 요청 이슈 초안 열림`);
      toast('이슈 초안을 열었습니다. 등록하면 피클이 읽습니다.');
      renderComplaints(); markTree($('adminRoot'));
    });
    act.appendChild(bPickle);
    const bMail = el('button', '', '메일 초안'); bMail.type = 'button';
    bMail.addEventListener('click', () => {
      window.location.href = `mailto:wewinjps@gmail.com?subject=${encodeURIComponent(`[POP 스튜디오] ${c.type} — ${c.mart}`)}&body=${encodeURIComponent(complaintBody(c))}`;
    });
    act.appendChild(bMail);
    d.appendChild(act);
    box.appendChild(d);
  });
}

function exportComplaints() {
  const blob = new Blob([JSON.stringify(complaints(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pop-complaints-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  log('HELP', '불편사항 JSON 내보내기');
  renderComplaints(); markTree($('adminRoot'));
}

function mailAllComplaints() {
  const list = complaints();
  if (!list.length) return toast('접수된 내용이 없습니다.');
  const body = list.map(complaintBody).join('\n\n──────────\n\n');
  window.location.href = `mailto:wewinjps@gmail.com?subject=${encodeURIComponent(`[POP 스튜디오] 불편 접수 ${list.length}건`)}&body=${encodeURIComponent(body)}`;
}

/* ── 초기화 ── */
export function initAdmin(o) {
  opts = o || {};

  /* 로고 5탭 → 관리자 게이트.
   * 모바일 인앱 브라우저(카카오톡 웹뷰)·안드로이드 크롬에서는 더블탭 줌 때문에 click이 씹히고,
   * 손가락이 미세하게 움직이면 pointerup 대신 pointercancel만 와서 탭이 통째로 사라진다.
   * 그래서 touchend·pointerup·click을 모두 받아 세고, 한 번의 터치가 연달아 만드는
   * 이벤트(touchend → pointerup → click)는 TAP_DUP_MS(150ms) 안이면 같은 탭으로 보고 버린다.
   * 터치 뒤 조금 늦게 오는 click(웹뷰의 지연 click)도 같은 탭이므로 TAP_TOUCH_CLICK_MS까지 버린다.
   * 세는 여유는 6초 창·2.5초 간격이라 천천히 다섯 번 눌러도 열린다. */
  const brand = $('brandBtn');
  const brandMark = brand ? brand.querySelector('.brand-mark') : null;
  let pressTimer = 0;
  const brandPress = () => {
    if (!brandMark) return;
    brandMark.classList.add('tap-press');
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => brandMark.classList.remove('tap-press'), 140);
  };
  const brandTap = () => {
    const now = Date.now();
    if (now - tapCountedAt < TAP_DUP_MS) return; // 같은 터치의 중복 이벤트
    const fresh = !tapAt || (now - tapAt > TAP_WINDOW_MS && now - tapLast > TAP_GAP_MS);
    if (fresh) { tapAt = now; tapCount = 1; } else { tapCount += 1; }
    tapLast = now;
    tapCountedAt = now;
    brandPress();
    if (tapCount >= 5) {
      tapCount = 0; tapAt = 0; tapLast = 0;
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
      openGate();
    }
  };
  if (brand) {
    brand.addEventListener('touchend', (e) => {
      if (e.touches && e.touches.length > 1) return; // 손가락 여러 개는 세지 않음
      tapTouchAt = Date.now();
      brandTap();
    }, { passive: true });
    brand.addEventListener('pointerup', (e) => {
      if (e.button != null && e.button !== 0) return;
      if (e.pointerType === 'touch') tapTouchAt = Date.now();
      brandTap();
    });
    brand.addEventListener('click', (e) => {
      // 터치로 이미 센 탭이 뒤늦게 click으로 도착한 경우(웹뷰 지연 click)는 버린다.
      if (Date.now() - tapTouchAt < TAP_TOUCH_CLICK_MS) return;
      if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      brandTap(); // 키보드 Enter/Space 등
    });
    brand.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') brandPress(); });
    brand.addEventListener('contextmenu', (e) => e.preventDefault());
    brand.addEventListener('dragstart', (e) => e.preventDefault());
  }

  $('gateGo').addEventListener('click', tryUnlock);
  $('gateInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });
  $('gateCancel').addEventListener('click', closeGate);
  $('adminGate').addEventListener('click', (e) => { if (e.target === $('adminGate')) closeGate(); });

  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  $('btnAddStore').addEventListener('click', addStore);
  $('storeAddBrn').addEventListener('input', (e) => {
    const d = digits(e.target.value).slice(0, 10);
    e.target.value = fmtBrn(d);
  });
  $('btnSetCode').addEventListener('click', changeCode);
  $('btnSaveTpl').addEventListener('click', saveTemplate);
  $('btnTplNew').addEventListener('click', () => {
    editingId = '';
    $('tplName').value = '';
    const m = $('tplMsg'); m.className = 'msg'; m.textContent = '';
    $('tplName').focus();
  });
  $('btnTplRestore').addEventListener('click', restoreTemplates);
  $('tplKind').addEventListener('change', () => {
    const d = dimsFor($('tplKind').value);
    $('tplPreview').style.width = d.w > d.h ? '190px' : '150px';
  });
  $('btnLogExport').addEventListener('click', exportLogs);
  $('btnComplaintExport').addEventListener('click', exportComplaints);
  $('btnComplaintMailAll').addEventListener('click', mailAllComplaints);
  $('btnLogClear').addEventListener('click', () => {
    if (!window.confirm('보안 로그를 모두 지울까요? 되돌릴 수 없습니다.')) return;
    clearLogs(); renderLogs(); markTree($('adminRoot')); toast('로그를 비웠습니다.');
  });
  $('btnAdminLock').addEventListener('click', () => lock('운영자 수동 잠금'));
  $('btnAdminStudio').addEventListener('click', () => {
    $('adminPanel').classList.remove('on');
    $('adminPanel').setAttribute('aria-hidden', 'true');
    activity();
    if (typeof opts.onStudio === 'function') opts.onStudio();
  });

  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'].forEach((ev) => {
    document.addEventListener(ev, () => { if (unlocked) activity(); }, { passive: true });
  });

  setInterval(integrityCheck, 2000);

  const api = {
    handleQuery() {
      const q = new URLSearchParams(location.search);
      if (q.get('adm') === '1') openGate();
    },
    tapBrand() { /* 실제 탭 처리는 위 이벤트에서 */ },
    isUnlocked: () => unlocked,
    reopen() {
      if (!unlocked) return;
      $('adminPanel').classList.add('on');
      $('adminPanel').setAttribute('aria-hidden', 'false');
      renderAll();
      activity();
    },
  };
  window.__mpsAdmin = api;
  return api;
}
