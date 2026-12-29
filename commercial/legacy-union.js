/* ============================================================
 * 마트팝 프로 — 구 진입 훅 호환 파일 · v3.3
 *   예전 `?legacy_union=1` 주소도 승인 마트 전용 화면(?vip=1)과 같은 화면으로 연결한다.
 *   실제 화면·요청·로그인은 commercial/vip.js 하나가 담당한다.
 * ============================================================ */
import { isVipEntry, injectVipEntry } from './vip.js';

export const LEGACY_UNION_KEY = 'legacy_union';

export function isLegacyUnion() {
  return isVipEntry();
}

export function injectLegacyUnion() {
  return injectVipEntry();
}

export { isVipEntry, injectVipEntry };
