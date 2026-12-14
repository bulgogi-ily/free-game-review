// Helpers shared by the review and the opening trainer.
import * as A from './analysis.js';
import { Engine, ENGINES, pickEngine } from './engine.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- storage ----------
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  },
  remove(key) { localStorage.removeItem(key); },
};

// ---------- settings ----------
export const PRESETS = {
  fast: { depth: 14, movetime: 1500 },
  standard: { depth: 18, movetime: 4000 },
  deep: { depth: 22, movetime: 12000 },
};
export const defaultThreads = () => Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
export const settings = { engine: 'full', preset: 'standard', threads: defaultThreads(), username: '', ...store.get('fgr:settings', {}) };
export function saveSettings(patch) {
  Object.assign(settings, patch);
  store.set('fgr:settings', settings);
}

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// ---------- classification badges ----------
const T = (txt, size = 11) => `<text x="10" y="${10 + size * 0.36}" text-anchor="middle" font-family="system-ui,Arial,sans-serif" font-weight="800" font-size="${size}" fill="#fff" letter-spacing="-0.4">${txt}</text>`;
const ICON = {
  brilliant: T('!!', 10.5),
  great: T('!', 12.5),
  best: '<path fill="#fff" d="M10 3.6l1.9 4.1 4.5.5-3.4 3 1 4.4L10 13.3l-4 2.3 1-4.4-3.4-3 4.5-.5z"/>',
  excellent: '<path fill="#fff" d="M5 9.2h2.4v6.4H5zM8.4 15.6V9.4l2.5-4.3c.5-.8 1.7-.4 1.6.5l-.3 2.6h3c.8 0 1.4.8 1.2 1.6l-1 4.6c-.2.7-.8 1.2-1.5 1.2z"/>',
  good: '<path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M5.8 10.4l2.9 2.9 5.6-6"/>',
  book: '<path fill="#fff" d="M4.6 5.6c1.9-.7 3.8-.5 5 .6v9c-1.3-.9-3.1-1-5-.5zM15.4 5.6c-1.9-.7-3.8-.5-5 .6v9c1.3-.9 3.1-1 5-.5z"/>',
  forced: '<path fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M5 10h9M10.5 6.3L14.2 10l-3.7 3.7"/>',
  inaccuracy: T('?!', 10.5),
  mistake: T('?', 12.5),
  miss: '<path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" d="M6.6 6.6l6.8 6.8M13.4 6.6l-6.8 6.8"/>',
  blunder: T('??', 10.5),
};
export const badgeInner = (cls) => `<circle cx="10" cy="10" r="10" fill="${A.CLASSES[cls].color}"/>${ICON[cls]}`;
export const badge = (cls, size = 18) => `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 20 20" role="img" aria-label="${A.CLASSES[cls].label}"><title>${A.CLASSES[cls].label}</title>${badgeInner(cls)}</svg>`;
export const boardBadge = (cls) => `<g transform="translate(64 -8) scale(2)"><circle cx="10" cy="11" r="10" fill="rgba(0,0,0,.35)"/>${badgeInner(cls)}</g>`;

// ---------- engines ----------
// The review gets the engine chosen in settings. The trainer gets its own small Lite engine, so
// it stays responsive while a long review is running.
let reviewEngine = null;
let reviewSig = '';
export async function getReviewEngine(onLoading) {
  const kind = pickEngine(settings.engine);
  const sig = `${kind}|${settings.threads}`;
  if (reviewEngine && reviewSig === sig) return { engine: reviewEngine, kind };
  reviewEngine?.terminate();
  reviewEngine = null;
  onLoading?.(kind);
  const e = new Engine(kind);
  await e.init({ threads: settings.threads, hash: kind === 'full' ? 128 : 64, multipv: 2 });
  reviewEngine = e;
  reviewSig = sig;
  return { engine: e, kind };
}
export function stopReviewEngine() { reviewEngine?.stop(); }

let trainerEngine = null;
export async function getTrainerEngine() {
  if (!trainerEngine) {
    trainerEngine = (async () => {
      const e = new Engine(pickEngine('lite'));
      await e.init({ threads: 2, hash: 32, multipv: 1 });
      return e;
    })();
  }
  return trainerEngine;
}

export { ENGINES };
