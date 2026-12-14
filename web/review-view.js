// Home screen (paste a game) and the game review itself.
import { Chessground } from './lib/chessground.js';
import * as A from './analysis.js';
import * as S from './sources.js';
import {
  $, $$, esc, store, settings, saveSettings, PRESETS, hash, badge, boardBadge,
  getReviewEngine, stopReviewEngine, ENGINES,
} from './common.js';

const state = {
  game: null, book: null, evals: [], infos: [], ply: 0, orientation: 'white',
  key: null, pgn: null, runId: 0, analyzing: false, accuracy: null,
};
let openings = {};
let cg = null;
let go = () => {};

export const hasGame = () => !!state.game;

export async function initReview(navigate, openingsDb) {
  go = navigate;
  openings = openingsDb;
  wireHome();
  wireReview();
}

// ======================================================= home

function setStatus(msg, isError = false) {
  const el = $('#home-status');
  el.textContent = msg || '';
  el.classList.toggle('error', isError);
}

export function showHome() {
  const name = settings.username;
  if (name && !$('#user-input').value) {
    $('#user-input').value = name;
    listGames(name);
  }
  renderHistory();
  checkClipboard();
  setTimeout(() => $('#paste-input').focus(), 30);
}

function wireHome() {
  const input = $('#paste-input');
  const autosize = () => {
    const multi = input.value.includes('\n') || /\[\w+ "/.test(input.value);
    input.classList.toggle('pgn', multi);
    input.style.height = 'auto';
    input.style.height = `${Math.min(260, input.scrollHeight)}px`;
  };
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !input.classList.contains('pgn')) {
      e.preventDefault();
      $('#paste-form').requestSubmit();
    }
  });
  $('#paste-form').addEventListener('submit', (e) => {
    e.preventDefault();
    handleInput(input.value.trim());
  });
  $('#user-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#user-input').value.trim();
    if (!name) return;
    if (name.toLowerCase() !== settings.username.toLowerCase()) saveSettings({ username: name });
    listGames(name);
  });
  $('#clip-go').addEventListener('click', () => {
    const text = $('#clip-text').textContent;
    $('#clip-suggest').hidden = true;
    input.value = text;
    autosize();
    handleInput(text);
  });
  $('#clip-dismiss').addEventListener('click', () => {
    store.set('fgr:clip-dismissed', $('#clip-text').textContent);
    $('#clip-suggest').hidden = true;
  });
  window.addEventListener('focus', () => { if (!$('#view-home').hidden) checkClipboard(); });
}

// Offers to review a game link that is sitting in the clipboard.
async function checkClipboard() {
  if (!globalThis.native?.readClipboard) return;
  let text = '';
  try { text = String(await globalThis.native.readClipboard() || '').trim(); } catch { return; }
  const ok = text.length < 300 && S.parseGameUrl(text);
  const box = $('#clip-suggest');
  if (!ok || text === store.get('fgr:clip-dismissed', '') || text === $('#paste-input').value.trim()) { box.hidden = true; return; }
  $('#clip-text').textContent = text;
  box.hidden = false;
}

async function handleInput(text) {
  if (!text) { setStatus('Paste a game link or a PGN first.', true); return; }
  const link = S.parseGameUrl(text);
  try {
    if (link?.site === 'chesscom') {
      await loadChessComById(link.id, []);
    } else if (link?.site === 'lichess') {
      setStatus('Fetching the game from lichess…');
      const pgn = await S.fetchLichessGame(link.id);
      await startReview(pgn, 'li:' + link.id);
    } else if (/\d\.\s*\S/.test(text) || /\[\w+\s+"/.test(text)) {
      await startReview(text, 'pgn:' + hash(text));
    } else if (/^[A-Za-z0-9_-]{3,25}$/.test(text)) {
      $('#user-input').value = text;
      listGames(text);
    } else {
      setStatus("That doesn't look like a chess.com or lichess game link, or a PGN.", true);
    }
  } catch (err) {
    setStatus(err.message, true);
  }
}

async function loadChessComById(id, users) {
  const typed = $('#user-input').value.trim();
  const all = [...new Set([...users, settings.username, typed].filter(Boolean))];
  if (!all.length) {
    setStatus('Enter your chess.com username under "Your chess.com games" first, so the game can be found in your archive.', true);
    $('#user-input').focus();
    return;
  }
  const g = await S.findChessComGame(id, all, (m) => setStatus(m));
  if (!g) {
    setStatus("Couldn't find this game in your chess.com archive. If it isn't your game, ask for the player's username, or paste the PGN (Share → PGN on chess.com). Games still in progress can't be reviewed.", true);
    return;
  }
  await reviewChessComGame(g);
}

async function reviewChessComGame(g) {
  await startReview(S.chessComToPgn(g), 'cc:' + (g.uuid || g.url));
}

const RESULT_DRAW = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];

async function listGames(user) {
  const list = $('#games-list');
  list.innerHTML = '<p class="muted empty">Loading…</p>';
  try {
    const games = await S.recentChessComGames(user, 50);
    if (!games.length) { list.innerHTML = `<p class="muted empty">${esc(user)} has no games in the last few months.</p>`; return; }
    const me = user.toLowerCase();
    list.innerHTML = '';
    for (const g of games) {
      const myColor = g.white.username.toLowerCase() === me ? 'white' : 'black';
      const mine = g[myColor];
      const theirs = g[myColor === 'white' ? 'black' : 'white'];
      const res = mine.result === 'win' ? 'win' : RESULT_DRAW.includes(mine.result) ? 'draw' : 'loss';
      const row = document.createElement('button');
      row.className = 'game-row';
      row.innerHTML = `
        <span class="tc">${esc(g.time_class)}${g.rules !== 'chess' ? `<br>${esc(g.rules)}` : ''}</span>
        <span class="who">
          <span class="me"><i class="pip ${myColor[0]}"></i>${esc(mine.username)} (${mine.rating})</span>
          <span><i class="pip ${myColor === 'white' ? 'b' : 'w'}"></i>${esc(theirs.username)} (${theirs.rating})</span>
        </span>
        <span class="res ${res}">${res === 'win' ? 'Won' : res === 'loss' ? 'Lost' : 'Draw'}</span>
        <span class="date">${new Date(g.end_time * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>`;
      row.addEventListener('click', () => reviewChessComGame(g).catch((err) => setStatus(err.message, true)));
      list.appendChild(row);
    }
  } catch (err) {
    list.innerHTML = `<p class="status error">${esc(err.message)}</p>`;
  }
}

function renderHistory() {
  const list = $('#history-list');
  const index = store.get('fgr:index', []);
  if (!index.length) { list.innerHTML = '<p class="muted empty">Games you review show up here.</p>'; return; }
  list.innerHTML = '';
  for (const item of index.slice(0, 30)) {
    const row = document.createElement('button');
    row.className = 'game-row history-row';
    const acc = item.acc ? `${item.acc.w?.toFixed(0) ?? '–'} / ${item.acc.b?.toFixed(0) ?? '–'}` : '';
    row.innerHTML = `<span class="who"><span class="me">${esc(item.white)} vs ${esc(item.black)}</span>
      <span class="muted">${esc(item.result || '')} · ${esc(item.date || '')}</span></span>
      <span class="acc-mini" title="Accuracy (White / Black)">${acc}</span>`;
    row.addEventListener('click', () => {
      const cached = store.get('fgr:analysis:' + item.key, null);
      if (cached?.pgn) startReview(cached.pgn, item.key).catch((err) => setStatus(err.message, true));
    });
    list.appendChild(row);
  }
}

// ======================================================= review

export async function startReview(pgn, key) {
  S.assertFinished(pgn);
  let game;
  try { game = A.buildGame(pgn); } catch (err) { throw new Error(`Couldn't read that PGN: ${err.message}`); }
  if (!game.moves.length) throw new Error('That game has no moves to review.');
  setStatus('');

  const runId = ++state.runId;
  stopReviewEngine();
  Object.assign(state, {
    game, key, pgn, book: A.bookInfo(game, openings), ply: 0, accuracy: null,
    evals: new Array(game.moves.length + 1).fill(null), infos: new Array(game.moves.length).fill(null),
  });
  const me = (settings.username || '').toLowerCase();
  state.orientation = me && (game.headers.Black || '').toLowerCase() === me ? 'black' : 'white';

  setProgress('Starting the engine…', '', 0);
  $('#progress').classList.remove('done');
  go('#/game');
  ensureBoard();
  buildMoveList();
  renderAll();

  const preset = PRESETS[settings.preset] || PRESETS.standard;
  const cached = store.get(cacheKey(key), null);
  const wanted = settings.engine;
  if (cached && cached.evals?.length === state.evals.length && cached.depth >= preset.depth
      && (cached.engine === wanted || cached.engine === 'full')) {
    state.evals = cached.evals;
    finishAnalysis(`Saved analysis · ${ENGINES[cached.engine]?.label || 'Stockfish 19'} · depth ${cached.depth}`);
    return;
  }
  analyzeGame(runId, preset);
}

export function showReview() {
  if (!state.game) return false;
  ensureBoard();
  requestAnimationFrame(() => { cg.redrawAll(); renderAll(); });
  return true;
}

const cacheKey = (k) => 'fgr:analysis:' + k;

function saveCache(kind, depth) {
  const key = cacheKey(state.key);
  const h = state.game.headers;
  const entry = { engine: kind, depth, evals: state.evals, pgn: state.pgn, t: Date.now() };
  let index = store.get('fgr:index', []).filter((x) => x.key !== state.key);
  index.unshift({
    key: state.key, white: h.White || 'White', black: h.Black || 'Black', result: h.Result,
    date: (h.UTCDate || h.Date || '').replace(/\?+/g, '').replace(/\.$/, ''), acc: state.accuracy, t: Date.now(),
  });
  for (const old of index.splice(40)) store.remove(cacheKey(old.key));
  // If storage is full, drop the oldest saved reviews until it fits.
  while (!store.set(key, entry) && index.length > 1) store.remove(cacheKey(index.pop().key));
  store.set('fgr:index', index);
}

let activeRuns = 0;
async function analyzeGame(runId, preset) {
  if (activeRuns++ === 0) globalThis.native?.setBusy?.(true);
  try {
    await runAnalysis(runId, preset);
  } finally {
    if (--activeRuns === 0) globalThis.native?.setBusy?.(false);
  }
}

async function runAnalysis(runId, preset) {
  const { game } = state;
  state.analyzing = true;
  $('#progress').classList.remove('done');
  let eng;
  let kind;
  try {
    ({ engine: eng, kind } = await getReviewEngine((k) => setProgress(`Loading ${ENGINES[k].label}…`, k === 'full' ? 'first load takes a few seconds' : '', 0)));
  } catch (err) {
    setProgress('The engine failed to start.', err.message, 0);
    state.analyzing = false;
    return;
  }
  $('#engine-tag').textContent = ENGINES[kind].label;
  const total = game.moves.length + 1;
  const t0 = performance.now();
  for (let i = 0; i < total; i++) {
    if (runId !== state.runId) return;
    if (game.terminal[i]) {
      state.evals[i] = { ev: game.terminal[i], lines: [] };
    } else {
      const stm = game.fens[i].split(' ')[1];
      let nps = 0;
      const res = await eng.analyze({
        startFen: game.startFen,
        moves: game.moves.slice(0, i).map((m) => m.uci),
        depth: preset.depth,
        movetime: preset.movetime,
        onUpdate: (info) => { if (info.nps) nps = info.nps; },
      });
      if (runId !== state.runId) return;
      const lines = res.lines.map((l) => ({ ev: A.toWhite(l.score, stm), pv: l.pv, depth: l.depth }));
      state.evals[i] = { ev: lines[0]?.ev ?? { cp: 0 }, lines, depth: res.depth };
      const knps = nps ? ` · ${(nps / 1e6).toFixed(1)}M nodes/s` : '';
      setProgress(`Analyzing with ${ENGINES[kind].label}`, `position ${i + 1} of ${total} · depth ${res.depth}${knps}`, (i + 1) / total);
    }
    refreshAnalysis(i);
  }
  const secs = ((performance.now() - t0) / 1000).toFixed(0);
  finishAnalysis(`${ENGINES[kind].label} · depth ${preset.depth} · ${secs}s`);
  saveCache(kind, preset.depth);
}

function finishAnalysis(label) {
  state.analyzing = false;
  state.infos = A.classifyGame(state.game, state.evals, state.book);
  state.accuracy = A.gameAccuracy(state.game, state.evals);
  setProgress('Review complete', label, 1);
  $('#progress').classList.add('done');
  renderAll();
}

function refreshAnalysis(i) {
  state.infos = A.classifyGame(state.game, state.evals, state.book);
  if ($('#view-review').hidden) return;
  if (i > 0) updateMoveBadge(i - 1);
  renderSummary();
  renderGraph();
  if (Math.abs(state.ply - i) <= 1) renderPosition();
}

function setProgress(label, detail, frac) {
  $('#progress-label').textContent = label;
  $('#progress-detail').textContent = detail || '';
  $('#progress-fill').style.width = `${Math.round((frac || 0) * 100)}%`;
}

export function reanalyze() {
  if (!state.game) return;
  store.remove(cacheKey(state.key));
  const runId = ++state.runId;
  stopReviewEngine();
  const g = state.game;
  Object.assign(state, { evals: new Array(g.moves.length + 1).fill(null), infos: new Array(g.moves.length).fill(null), accuracy: null });
  const me = settings.username.toLowerCase();
  if (me) state.orientation = (g.headers.Black || '').toLowerCase() === me ? 'black' : 'white';
  renderAll();
  analyzeGame(runId, PRESETS[settings.preset] || PRESETS.standard);
}

// ---------- board ----------

function ensureBoard() {
  if (cg) return;
  cg = Chessground($('#board'), {
    coordinates: true,
    movable: { free: false, color: undefined },
    draggable: { enabled: false },
    selectable: { enabled: false },
    highlight: { lastMove: true, check: true },
    animation: { enabled: true, duration: 160 },
    drawable: {
      enabled: true, visible: true,
      brushes: { best: { key: 'fb', color: '#6abf4b', opacity: 0.82, lineWidth: 11 } },
    },
  });
}

// ---------- rendering ----------

function renderAll() {
  if (!state.game || $('#view-review').hidden) return;
  renderPlayers();
  renderSummary();
  renderGraph();
  for (let i = 0; i < state.game.moves.length; i++) updateMoveBadge(i);
  renderPosition();
}

function playerHtml(color) {
  const h = state.game.headers;
  const name = color === 'white' ? h.White : h.Black;
  const elo = color === 'white' ? h.WhiteElo : h.BlackElo;
  let clock = '';
  for (let i = Math.min(state.ply, state.game.moves.length) - 1; i >= 0; i--) {
    const m = state.game.moves[i];
    if (m.color === color[0] && m.clock) { clock = m.clock.replace(/^0:/, '').replace(/^0(\d:)/, '$1'); break; }
  }
  return `<span class="pip ${color[0]}"></span><span class="name">${esc(name || color)}</span>`
    + `${elo && elo !== '?' ? `<span class="elo">(${esc(elo)})</span>` : ''}`
    + `${clock ? `<span class="clock ${color[0]}">${esc(clock)}</span>` : ''}`;
}

function renderPlayers() {
  const top = state.orientation === 'white' ? 'black' : 'white';
  $('#player-top').innerHTML = playerHtml(top);
  $('#player-bottom').innerHTML = playerHtml(top === 'white' ? 'black' : 'white');
}

function renderSummary() {
  const { game, infos, accuracy } = state;
  const h = game.headers;
  const counts = A.summarize(game, infos);
  const acc = (c) => (accuracy && accuracy[c] != null ? accuracy[c].toFixed(1) : '–');
  const rows = A.SUMMARY_ORDER.map((k) => {
    const w = counts.w[k];
    const b = counts.b[k];
    return `<span class="c w ${w ? '' : 'zero'}" style="${w ? `color:${A.CLASSES[k].color}` : ''}">${w}</span>`
      + `<span class="lbl">${badge(k, 17)}${A.CLASSES[k].label}</span>`
      + `<span class="c b ${b ? '' : 'zero'}" style="${b ? `color:${A.CLASSES[k].color}` : ''}">${b}</span>`;
  }).join('');
  $('#summary').innerHTML = `
    <div class="sum-head">
      <div class="sum-player w"><span class="nm">${esc(h.White || 'White')}</span><span class="acc w" title="Accuracy">${acc('w')}</span></div>
      <div class="sum-mid">Accuracy<br>${esc(h.Result || '')}</div>
      <div class="sum-player b"><span class="nm">${esc(h.Black || 'Black')}</span><span class="acc b" title="Accuracy">${acc('b')}</span></div>
    </div>
    <div class="counts">${rows}</div>`;
}

function buildMoveList() {
  const el = $('#moves');
  const { moves } = state.game;
  const parts = [];
  let num = Number(state.game.startFen.split(' ')[5]) || 1;
  if (state.game.startFen.split(' ')[1] === 'b') parts.push(`<span class="num">${num}.</span><span></span>`);
  moves.forEach((m, i) => {
    if (m.color === 'w') parts.push(`<span class="num">${num}.</span>`);
    parts.push(`<div class="mv" data-i="${i}"><span class="badge-slot"></span><span class="san">${esc(m.san)}</span>${m.clock ? `<span class="t">${esc(m.clock.replace(/^0:0?/, ''))}</span>` : ''}</div>`);
    if (m.color === 'b') num++;
  });
  el.innerHTML = parts.join('');
  el.onclick = (e) => {
    const mv = e.target.closest('.mv');
    if (mv) goTo(Number(mv.dataset.i) + 1);
  };
}

function updateMoveBadge(i) {
  const slot = document.querySelector(`.mv[data-i="${i}"] .badge-slot`);
  const info = state.infos[i];
  if (slot) slot.innerHTML = info ? badge(info.cls, 18) : '';
}

function renderPosition() {
  const { game, ply, infos, evals } = state;
  const fen = game.fens[ply];
  const move = ply > 0 ? game.moves[ply - 1] : null;
  const info = ply > 0 ? infos[ply - 1] : null;
  const turn = fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const inCheck = move?.san.includes('+') || move?.san.includes('#');

  const shapes = [];
  if (move && info) {
    shapes.push({ orig: move.to, customSvg: { html: boardBadge(info.cls) } });
    if (!['best', 'brilliant', 'great', 'book', 'forced'].includes(info.cls) && info.bestUci) {
      shapes.push({ orig: info.bestUci.slice(0, 2), dest: info.bestUci.slice(2, 4), brush: 'best' });
    }
  }
  cg.set({
    fen, orientation: state.orientation, turnColor: turn,
    lastMove: move ? [move.from, move.to] : undefined,
    check: inCheck ? turn : false,
    drawable: { autoShapes: shapes },
  });

  const ev = evals[ply]?.ev;
  const wp = ev ? A.wpWhite(ev) : 0.5;
  const shown = ev?.mate != null ? wp : 0.04 + 0.92 * wp;
  $('#evalbar').classList.toggle('flipped', state.orientation === 'black');
  $('#evalbar-white').style.height = `${(shown * 100).toFixed(1)}%`;
  const label = $('#evalbar-label');
  label.textContent = ev ? A.formatEval(ev).replace('−', '-').replace(/^\+/, '') : '';
  const whiteAhead = wp >= 0.5;
  label.className = `evalbar-label ${whiteAhead === (state.orientation === 'white') ? 'at-bottom' : 'at-top'}`;
  label.style.color = whiteAhead ? '#1b1a18' : '#f1efe9';

  renderPlayers();
  renderMoveCard();
  $$('.mv.current').forEach((x) => x.classList.remove('current'));
  if (ply > 0) {
    const cur = document.querySelector(`.mv[data-i="${ply - 1}"]`);
    cur?.classList.add('current');
    scrollIntoViewIfNeeded(cur, $('#moves'));
  } else {
    $('#moves').scrollTop = 0;
  }
  const op = ply > 0 ? state.book.names[ply - 1] || state.book.opening : null;
  $('#opening').innerHTML = op ? `<b>${esc(op[0])}</b> · ${esc(op[1])}` : '<span class="muted">Starting position</span>';
  renderGraphCursor();
}

function scrollIntoViewIfNeeded(el, box) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (r.top < b.top + 4 || r.bottom > b.bottom - 4) box.scrollTop += r.top - b.top - b.height / 2 + r.height / 2;
}

function renderMoveCard() {
  const { game, ply, infos, evals } = state;
  const card = $('#move-card');
  if (ply === 0) {
    const h = game.headers;
    card.innerHTML = `<div class="mc-head"><span class="mc-title">${esc(h.White || 'White')} vs ${esc(h.Black || 'Black')}</span>${evalPill(evals[0]?.ev)}</div>
      <div class="mc-body"><p>${esc([h.Event, h.Date].filter((x) => x && x !== '?' && !/^\?/.test(x)).join(' · '))}</p>
      ${h.Termination ? `<p>${esc(h.Termination)}.</p>` : ''}
      <p class="muted">Use ← → or click a move. Green arrows show the engine's best move whenever a better one existed.</p></div>`;
    return;
  }
  const info = infos[ply - 1];
  if (!info) {
    card.innerHTML = `<div class="mc-head"><span class="mc-title">${esc(game.moves[ply - 1].san)}</span></div>
      <div class="mc-body"><p class="muted">Waiting for the engine to reach this move…</p></div>`;
    return;
  }
  const ex = A.explainMove(game, evals, infos, state.book, ply - 1);
  const worse = ['inaccuracy', 'mistake', 'miss', 'blunder', 'good', 'excellent'].includes(info.cls);
  const bad = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.cls);
  card.innerHTML = `
    <div class="mc-head">${badge(info.cls, 24)}<span class="mc-title" style="color:${A.CLASSES[info.cls].color}">${esc(ex.headline)}</span>${evalPill(evals[ply]?.ev)}</div>
    <div class="mc-body">${ex.details.map((d) => `<p>${esc(d)}</p>`).join('')}</div>
    ${worse && ex.bestLine ? `<div class="mc-line"><b>Best line</b><span>${esc(ex.bestLine)}</span></div>` : ''}
    ${bad && ex.replyLine ? `<div class="mc-line"><b>After ${esc(game.moves[ply - 1].san)}</b><span>${esc(ex.replyLine)}</span></div>` : ''}
    ${!worse && ex.replyLine && info.cls !== 'book' ? `<div class="mc-line"><b>Engine line</b><span>${esc(ex.replyLine)}</span></div>` : ''}`;
}

function evalPill(ev) {
  if (!ev) return '';
  return `<span class="mc-eval ${A.wpWhite(ev) >= 0.5 ? 'w' : 'b'}">${esc(A.formatEval(ev))}</span>`;
}

// ---------- evaluation graph ----------

function graphGeometry() {
  const svg = $('#graph');
  const W = svg.clientWidth || 400;
  const H = svg.clientHeight || 96;
  const n = state.game.moves.length;
  return { svg, W, H, n, x: (i) => (n ? (i / n) * W : 0), y: (wp) => H - wp * H };
}

function renderGraph() {
  if (!state.game || $('#view-review').hidden) return;
  const { svg, W, H, x, y } = graphGeometry();
  const pts = [];
  state.evals.forEach((e, i) => { if (e) pts.push([x(i), y(0.03 + 0.94 * A.wpWhite(e.ev))]); });
  const area = pts.length
    ? `M0,${H} ${pts.map(([px, py]) => `L${px.toFixed(1)},${py.toFixed(1)}`).join(' ')} L${pts[pts.length - 1][0].toFixed(1)},${H} Z` : '';
  const marks = state.infos.map((inf, i) => {
    if (!inf || !['brilliant', 'great', 'mistake', 'miss', 'blunder'].includes(inf.cls)) return '';
    const e = state.evals[i + 1];
    return `<circle cx="${x(i + 1).toFixed(1)}" cy="${y(0.03 + 0.94 * A.wpWhite(e.ev)).toFixed(1)}" r="3.6" fill="${A.CLASSES[inf.cls].color}" stroke="#23221f" stroke-width="1.2"/>`;
  }).join('');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<rect width="${W}" height="${H}" fill="#3a3935"/><path d="${area}" fill="#ecebe6"/>
    <line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#8d8981" stroke-opacity=".45" stroke-dasharray="3 4"/>
    <line id="graph-cursor" x1="0" x2="0" y1="0" y2="${H}" stroke="#7cb342" stroke-width="2"/>${marks}`;
  renderGraphCursor();
}

function renderGraphCursor() {
  const c = document.getElementById('graph-cursor');
  if (!c || !state.game) return;
  const { x } = graphGeometry();
  c.setAttribute('x1', x(state.ply));
  c.setAttribute('x2', x(state.ply));
}

// ---------- navigation ----------

function goTo(ply) {
  if (!state.game) return;
  state.ply = Math.max(0, Math.min(state.game.moves.length, ply));
  renderPosition();
}

const KEY_CLASSES = ['brilliant', 'great', 'inaccuracy', 'mistake', 'miss', 'blunder'];
function jumpKey(dir) {
  const { infos, ply } = state;
  for (let p = ply + dir; p >= 1 && p <= infos.length; p += dir) {
    if (infos[p - 1] && KEY_CLASSES.includes(infos[p - 1].cls)) { goTo(p); return; }
  }
}

function wireReview() {
  $('#nav-first').onclick = () => goTo(0);
  $('#nav-prev').onclick = () => goTo(state.ply - 1);
  $('#nav-next').onclick = () => goTo(state.ply + 1);
  $('#nav-last').onclick = () => goTo(state.game.moves.length);
  $('#nav-key-prev').onclick = () => jumpKey(-1);
  $('#nav-key-next').onclick = () => jumpKey(1);
  $('#nav-flip').onclick = () => { state.orientation = state.orientation === 'white' ? 'black' : 'white'; renderPosition(); };
  $('#btn-new-game').onclick = () => go('#/review');
  $('#graph').addEventListener('click', (e) => {
    const { svg, n } = graphGeometry();
    const r = svg.getBoundingClientRect();
    goTo(Math.round(((e.clientX - r.left) / r.width) * n));
  });
  document.addEventListener('keydown', (e) => {
    if ($('#view-review').hidden || e.target.closest('input, textarea, select, dialog[open]')) return;
    const k = e.key;
    if (k === 'ArrowLeft') goTo(state.ply - 1);
    else if (k === 'ArrowRight') goTo(state.ply + 1);
    else if (k === 'ArrowUp' || k === 'Home') goTo(0);
    else if (k === 'ArrowDown' || k === 'End') goTo(state.game.moves.length);
    else if (k === 'f') $('#nav-flip').click();
    else return;
    e.preventDefault();
  });
  window.addEventListener('resize', () => renderGraph());
}
