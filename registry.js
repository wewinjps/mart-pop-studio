/* POP 틀 레지스트리 — data/pop-templates.json(원격 갱신) + 관리자 추가 틀 */
import { TEMPLATES } from './pop.js';
import { customTemplates } from './store.js';

let loaded = null;
let meta = { version: '', updated: '' };

export async function loadTemplates() {
  try {
    const res = await fetch('data/pop-templates.json', { cache: 'no-cache' });
    if (res.ok) {
      const j = await res.json();
      if (Array.isArray(j.templates) && j.templates.length) {
        loaded = j.templates.map((t) => ({
          w: t.w || 1200, h: t.h || 1600, soft: t.soft || '#FFF3F3', note: t.note || '',
          ...t,
        }));
        meta = { version: j.version || '', updated: j.updated || '' };
      }
    }
  } catch (e) { /* 오프라인·첫 방문 실패 → 내장 기본값 */ }
  return allTemplates();
}

export function baseTemplates() { return loaded || TEMPLATES; }
export function templateMeta() { return meta; }

export function allTemplates() {
  return [...baseTemplates(), ...customTemplates().map((t) => ({ ...t, custom: true }))];
}

export function templateById(id) {
  return allTemplates().find((t) => t.id === id) || baseTemplates()[0];
}

export function templateIndex(id) {
  return allTemplates().findIndex((t) => t.id === id) + 1;
}
