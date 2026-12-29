/* AI 사진 생성 한 곳 — 한도(45초) 확인 → 생성 → 검사 → 안내 UI까지 공통 처리.
 * 트랙 1(POP)·트랙 2(전단지)·캡틴 AI 연출 도우미가 모두 이 모듈을 쓴다.
 */
import { ImageBlocked, cooldownLeft, generateAiImage } from './imageguard.js';
import { aiImageUrl, vividImageUrl, subjectEn } from './images.js';
import { pollinationsUrl } from './data.js';

export { ImageBlocked, cooldownLeft };

/* 한도에 걸리면 ImageBlocked(retryAfter=남은 초)를 던진다. 성공하면 {img, blobUrl, width, height}
 * v3.3 — prompt(영문 완성 프롬프트)를 넘기면 그대로 무료 Pollinations 로 보낸다(무지틀 맞춤 배경). */
export async function makeAiPhoto({ item, custom = '', vivid = false, text = '', prompt = '', width = 1024, height = 1024 } = {}) {
  const left = cooldownLeft();
  if (left > 0) {
    throw new ImageBlocked('cooldown', '무료 AI 생성은 45초에 1장입니다.', { retryAfter: Math.ceil(left / 1000) });
  }
  const url = prompt
    ? pollinationsUrl(prompt, { width, height, seed: Math.floor(Math.random() * 900000) + 1000 })
    : vivid
      ? vividImageUrl(text || custom || (item && item.ko) || '')
      : aiImageUrl(item || { en: text || custom, ko: custom }, { custom: subjectEn(custom) });
  return generateAiImage(url);
}

/* 한도·실패 안내 블록. 컨테이너에 붙이고, 버튼을 누르면 retry()를 부른다. */
export function rateNotice({ seconds = 0, label = 'AI 사진', detail = '', retry = null, compact = false } = {}) {
  const box = document.createElement('div');
  box.className = 's-note' + (compact ? ' compact' : '');
  const title = document.createElement('b');
  const sub = document.createElement('span');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-sm btn-ghost';
  box.appendChild(title); box.appendChild(sub); box.appendChild(btn);

  let left = Math.max(0, Math.ceil(Number(seconds) || 0));
  const waited = left > 0;
  const paint = () => {
    if (left > 0) {
      title.textContent = '⏳ AI 무료 생성 한도(45초에 1장)';
      sub.textContent = `${label}는 ${left}초 뒤에 다시 만들 수 있습니다.${detail ? ' ' + detail : ''}`;
      btn.textContent = `${left}초 후 다시 시도`;
      btn.disabled = true;
    } else if (waited) {
      title.textContent = '이제 다시 만들 수 있습니다';
      sub.textContent = '다시 시도를 누르면 새 이미지를 만듭니다.';
      btn.textContent = '다시 시도';
      btn.disabled = !retry;
    } else {
      title.textContent = 'AI 이미지를 만들 수 없습니다';
      sub.textContent = detail || '잠시 뒤 다시 시도해 주세요. 내장 사진과 검색 결과는 그대로 쓰실 수 있습니다.';
      btn.textContent = '다시 시도';
      btn.disabled = !retry;
    }
  };
  paint();
  const timer = setInterval(() => {
    if (!box.isConnected) { clearInterval(timer); return; }
    if (left <= 0) { clearInterval(timer); paint(); return; }
    left -= 1;
    paint();
  }, 1000);
  btn.addEventListener('click', () => {
    if (left > 0) return;
    clearInterval(timer);
    if (retry) retry(box);
  });
  box.dataset.timer = '1';
  return box;
}
