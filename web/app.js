import { $, $$, settings, saveSettings, defaultThreads } from './common.js';
import { initReview, showHome, showReview, hasGame, reanalyze } from './review-view.js';
import { initOpenings, showOpenings, showCourse } from './openings-view.js';

if (globalThis.native?.platform === 'darwin') document.documentElement.classList.add('is-mac');

const VIEWS = ['home', 'review', 'openings', 'course'];

function show(view) {
  for (const v of VIEWS) $(`#view-${v}`).hidden = v !== view;
  const section = view === 'openings' || view === 'course' ? 'openings' : 'review';
  $$('.mainnav a').forEach((a) => a.classList.toggle('active', a.dataset.nav === section));
}

function route() {
  const h = location.hash || '#/review';
  if (h === '#/game') {
    if (!showReviewSafe()) { location.hash = '#/review'; return; }
    show('review');
    showReview();
  } else if (h.startsWith('#/openings/')) {
    show('course');
    showCourse(decodeURIComponent(h.slice('#/openings/'.length)));
  } else if (h === '#/openings') {
    show('openings');
    showOpenings();
  } else {
    show('home');
    showHome();
  }
  document.title = h.startsWith('#/openings') ? 'Openings · Free Game Review' : 'Free Game Review';
}
const showReviewSafe = () => hasGame();

function navigate(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

// "Game Review" in the top bar returns to the current game if there is one.
$$('.mainnav a').forEach((a) => a.addEventListener('click', (e) => {
  if (a.dataset.nav === 'review') { e.preventDefault(); navigate(hasGame() && location.hash !== '#/game' && !location.hash.startsWith('#/review') ? '#/game' : '#/review'); }
}));

// ---------- settings dialog ----------
function wireSettings() {
  const dlg = $('#settings-dialog');
  $('#set-threads').max = navigator.hardwareConcurrency || 8;
  $('#btn-settings').onclick = () => {
    $('#set-engine').value = settings.engine;
    $('#set-preset').value = settings.preset;
    $('#set-threads').value = settings.threads;
    $('#set-username').value = settings.username;
    $('#isolation-note').textContent = globalThis.crossOriginIsolated
      ? `Multi-threaded engine available (${navigator.hardwareConcurrency || '?'} CPU threads on this computer).`
      : 'Multi-threading is unavailable here, so the single-threaded Lite engine is used.';
    $('#settings-save').textContent = hasGame() && location.hash === '#/game' ? 'Save and re-analyze' : 'Save';
    dlg.showModal();
  };
  dlg.addEventListener('close', () => {
    if (dlg.returnValue !== 'save') return;
    const before = JSON.stringify([settings.engine, settings.preset, settings.threads]);
    saveSettings({
      engine: $('#set-engine').value,
      preset: $('#set-preset').value,
      threads: Math.max(1, Math.min(32, Number($('#set-threads').value) || defaultThreads())),
      username: $('#set-username').value.trim(),
    });
    if (location.hash === '#/game' && before !== JSON.stringify([settings.engine, settings.preset, settings.threads])) reanalyze();
  });
}

async function main() {
  const openingsDb = await fetch('openings.json').then((r) => r.json()).catch(() => ({}));
  await initReview(navigate, openingsDb);
  initOpenings(navigate, openingsDb);
  wireSettings();
  window.addEventListener('hashchange', route);
  route();
}

main().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<p style="color:#ff8a78;padding:20px">Failed to start: ${err.message}</p>`);
});
