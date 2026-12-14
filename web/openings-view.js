// Opening trainer: the course list, Learn mode (step through a line with explanations) and
// Practice mode (play your side from memory; the app plays the opponent).
import { Chessground } from './lib/chessground.js';
import { Chess } from './lib/chess.js';
import { COURSES } from './openings/courses.js';
import { buildCourse } from './openings/tree.js';
import * as A from './analysis.js';
import { $, $$, esc, store, getTrainerEngine } from './common.js';

const courses = COURSES.map(buildCourse);
let openingsDb = {};
let go = () => {};
let minis = [];
let tcg = null;
let sideFilter = 'all';

const T = {
  course: null, mode: 'learn', lineIdx: 0, ply: 0,
  // practice
  node: null, mistakes: 0, triesHere: 0, countedHere: false, mixed: false, token: 0, locked: false,
};

export function initOpenings(navigate, db) {
  go = navigate;
  openingsDb = db;
  $$('#side-filter button').forEach((b) => b.addEventListener('click', () => {
    sideFilter = b.dataset.side;
    $$('#side-filter button').forEach((x) => x.classList.toggle('active', x === b));
    renderCourseGrid();
  }));
  $('#btn-courses').onclick = () => go('#/openings');
  $$('.course-side .tab').forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
  $('#l-first').onclick = () => learnGo(0);
  $('#l-prev').onclick = () => learnGo(T.ply - 1);
  $('#l-next').onclick = () => learnGo(T.ply + 1);
  $('#l-last').onclick = () => learnGo(line().path.length);
  $('#p-hint').onclick = () => practiceHint(false);
  $('#p-show').onclick = () => practiceHint(true);
  $('#p-restart').onclick = () => startPractice();
  $('#p-next-line').onclick = () => nextLine();
  document.addEventListener('keydown', (e) => {
    if ($('#view-course').hidden || e.target.closest('input, textarea, select, dialog[open]')) return;
    if (T.mode !== 'learn') { if (e.key === 'h') practiceHint(false); return; }
    const k = e.key;
    if (k === 'ArrowLeft') learnGo(T.ply - 1);
    else if (k === 'ArrowRight' || k === ' ') learnGo(T.ply + 1);
    else if (k === 'ArrowUp' || k === 'Home') learnGo(0);
    else if (k === 'ArrowDown' || k === 'End') learnGo(line().path.length);
    else return;
    e.preventDefault();
  });
}

// ======================================================= progress

const PKEY = 'fgr:openings';
const allProgress = () => store.get(PKEY, {});
function lineProg(courseId, lineName) {
  return allProgress()[courseId]?.[lineName] || { learned: false, streak: 0, practiced: 0 };
}
function setLineProg(courseId, lineName, patch) {
  const p = allProgress();
  p[courseId] ??= {};
  p[courseId][lineName] = { ...lineProg(courseId, lineName), ...patch, t: Date.now() };
  store.set(PKEY, p);
}
// Mastered = practised twice in a row without a mistake.
const statusOf = (lp) => (lp.streak >= 2 ? 'mastered' : lp.learned || lp.practiced ? 'learned' : 'new');
const STATUS_LABEL = { new: 'New', learned: 'Learning', mastered: 'Mastered' };

// ======================================================= course list

function previewNode(c) {
  if (typeof c.preview === 'number') return c.lines[0].path[c.preview - 1];
  let n = c.root;
  while (n.children.length === 1) n = n.children[0];
  if (n.ply >= 4) return n;
  const p = c.lines[0].path;
  return p[Math.min(9, p.length - 1)];
}

export function showOpenings() {
  renderCourseGrid();
}

function renderCourseGrid() {
  minis.forEach((m) => m.destroy());
  minis = [];
  const wrap = $('#course-groups');
  wrap.innerHTML = '';
  const groups = [['w', 'Play as White'], ['b', 'Play as Black']].filter(([s]) => sideFilter === 'all' || sideFilter === s);
  for (const [side, title] of groups) {
    const h = document.createElement('h2');
    h.className = 'group-title';
    h.innerHTML = `<span class="pip ${side}"></span>${title}`;
    wrap.appendChild(h);
    const grid = document.createElement('div');
    grid.className = 'course-grid';
    for (const c of courses.filter((x) => x.side === side)) {
      const done = c.lines.filter((l) => statusOf(lineProg(c.id, l.name)) === 'mastered').length;
      const started = c.lines.filter((l) => statusOf(lineProg(c.id, l.name)) !== 'new').length;
      const card = document.createElement('button');
      card.className = 'course-card';
      card.innerHTML = `<div class="mini"><div></div></div>
        <div class="cc-body">
          <span class="cc-name">${esc(c.name)}</span>
          <span class="cc-eco">${esc(c.eco)} · ${c.lines.length} lines</span>
          <span class="cc-tag">${esc(c.tagline)}</span>
          <span class="cc-progress"><span class="bar"><i style="width:${(done / c.lines.length) * 100}%"></i></span>
            ${done ? `${done}/${c.lines.length} mastered` : started ? `${started}/${c.lines.length} started` : 'Not started'}</span>
        </div>`;
      card.addEventListener('click', () => go(`#/openings/${c.id}`));
      grid.appendChild(card);
      const node = previewNode(c);
      minis.push(Chessground(card.querySelector('.mini > div'), {
        fen: node.fen, orientation: side === 'w' ? 'white' : 'black', viewOnly: true, coordinates: false,
        lastMove: [node.from, node.to], drawable: { enabled: false, visible: false },
      }));
    }
    wrap.appendChild(grid);
  }
}

// ======================================================= one course

const line = () => T.course.lines[T.lineIdx];
const learnerColor = () => (T.course.side === 'w' ? 'white' : 'black');

export function showCourse(id) {
  const c = courses.find((x) => x.id === id);
  if (!c) { go('#/openings'); return; }
  if (T.course !== c) {
    T.course = c;
    // Start with the first line that is not mastered yet.
    const idx = c.lines.findIndex((l) => statusOf(lineProg(c.id, l.name)) !== 'mastered');
    T.lineIdx = idx >= 0 ? idx : 0;
    T.ply = 0;
    T.mode = 'learn';
  }
  ensureBoard();
  renderCourseHead();
  renderLineList();
  setMode(T.mode, true);
  requestAnimationFrame(() => tcg.redrawAll());
}

function ensureBoard() {
  if (tcg) return;
  tcg = Chessground($('#tboard'), {
    coordinates: true,
    animation: { enabled: true, duration: 200 },
    highlight: { lastMove: true, check: true },
    movable: { free: false, color: undefined, showDests: true },
    premovable: { enabled: false },
    draggable: { enabled: true, showGhost: true },
    drawable: {
      enabled: true, visible: true,
      brushes: {
        next: { key: 'nx', color: '#4f8fd6', opacity: 0.75, lineWidth: 11 },
        answer: { key: 'an', color: '#6abf4b', opacity: 0.85, lineWidth: 11 },
        hint: { key: 'hi', color: '#e8b53a', opacity: 0.9, lineWidth: 8 },
      },
    },
  });
}

function renderCourseHead() {
  const c = T.course;
  $('#course-head').innerHTML = `
    <div class="ch-title"><h2>${esc(c.name)}</h2><span class="side-badge ${c.side}">You play ${c.side === 'w' ? 'White' : 'Black'}</span></div>
    <div class="muted" style="font-size:12.5px;margin-top:3px">${esc(c.eco)} · ${esc(c.tagline)}</div>
    <ul class="ch-ideas collapsed">${c.ideas.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    <button class="ch-toggle">Show all key ideas</button>`;
  const ul = $('#course-head .ch-ideas');
  $('#course-head .ch-toggle').onclick = (e) => {
    ul.classList.toggle('collapsed');
    e.target.textContent = ul.classList.contains('collapsed') ? 'Show all key ideas' : 'Show fewer';
  };
}

function renderLineList() {
  const c = T.course;
  $('#line-list').innerHTML = c.lines.map((l, i) => {
    const st = statusOf(lineProg(c.id, l.name));
    const sans = l.path.slice(0, 8).map((n) => (n.color === 'w' ? `${Math.ceil(n.ply / 2)}.${n.san}` : n.san)).join(' ');
    return `<button class="line-row ${i === T.lineIdx ? 'active' : ''}" data-i="${i}">
      <span><span class="ln">${esc(l.name)}</span><span class="lsub">${esc(sans)}${l.path.length > 8 ? ' …' : ''}</span></span>
      <span class="status-chip ${st}">${STATUS_LABEL[st]}</span></button>`;
  }).join('');
  $$('#line-list .line-row').forEach((row) => row.addEventListener('click', () => {
    T.lineIdx = Number(row.dataset.i);
    T.ply = 0;
    T.mixed = false;
    renderLineList();
    if (T.mode === 'learn') renderLearn(); else startPractice();
  }));
}

function setMode(mode, force = false) {
  if (T.mode === mode && !force) return;
  T.mode = mode;
  $$('.course-side .tab').forEach((t) => t.classList.toggle('active', t.dataset.mode === mode));
  $('#learn-controls').hidden = mode !== 'learn';
  $('#practice-controls').hidden = mode !== 'practice';
  $('#line-moves').hidden = false;
  if (mode === 'learn') { T.token++; renderLearn(); } else startPractice();
}

// Deepest named opening along a path, from the lichess opening list.
function openingName(path) {
  for (let i = path.length - 1; i >= 0; i--) {
    const hit = openingsDb[path[i].fen.split(' ').slice(0, 4).join(' ')];
    if (hit) return `${hit[0]} · ${hit[1]}`;
  }
  return '';
}

function setBanner(text, path) {
  $('#trainer-banner').innerHTML = `<span class="turn">${text}</span><span class="opening-name">${esc(openingName(path))}</span>`;
}

function moveLabel(n) {
  return n.color === 'w' ? `${Math.ceil(n.ply / 2)}. ${n.san}` : `${Math.ceil(n.ply / 2)}… ${n.san}`;
}

// Clickable list of the line's moves; `upto` = moves shown as played.
function renderLineMoves(path, upto, clickable) {
  const parts = [];
  path.forEach((n, i) => {
    if (n.color === 'w') parts.push(`<span class="lm-num">${Math.ceil(n.ply / 2)}.</span>`);
    else if (i === 0) parts.push(`<span class="lm-num">${Math.ceil(n.ply / 2)}…</span>`);
    const cls = ['lm', n.color === T.course.side ? 'mine' : '', i + 1 === upto ? 'current' : '', i >= upto ? 'future' : ''].join(' ');
    parts.push(`<span class="${cls}" data-p="${i + 1}">${esc(n.san)}</span>`);
  });
  const el = $('#line-moves');
  el.innerHTML = parts.join('') || '<span class="muted">No moves yet.</span>';
  el.onclick = clickable ? (e) => { const t = e.target.closest('.lm'); if (t) learnGo(Number(t.dataset.p)); } : null;
  el.querySelector('.current')?.scrollIntoView({ block: 'nearest' });
}

// ======================================================= learn mode

function learnGo(ply) {
  if (!T.course || T.mode !== 'learn') return;
  T.ply = Math.max(0, Math.min(line().path.length, ply));
  renderLearn();
}

function renderLearn() {
  const l = line();
  const path = l.path;
  const node = T.ply ? path[T.ply - 1] : T.course.root;
  const next = path[T.ply];
  const shapes = next ? [{ orig: next.from, dest: next.to, brush: 'next' }] : [];
  tcg.set({
    fen: node.fen, orientation: learnerColor(), turnColor: node.fen.split(' ')[1] === 'w' ? 'white' : 'black',
    lastMove: node.from ? [node.from, node.to] : undefined, check: node.san?.includes('+') ? (node.fen.split(' ')[1] === 'w' ? 'white' : 'black') : false,
    movable: { color: undefined, dests: new Map() }, drawable: { autoShapes: shapes },
  });
  setBanner(`<span class="pip ${T.course.side}"></span>Learn: ${esc(l.name)}`, path.slice(0, T.ply));
  renderLineMoves(path, T.ply, true);

  const coach = $('#coach');
  coach.className = 'panel coach';
  if (T.ply === 0) {
    coach.innerHTML = `<div class="coach-head">${esc(l.name)}</div>
      <div class="coach-body"><p>Step through the line with <b>Next move</b> or the → key. The blue arrow shows the move about to be played. Your moves are in bold.</p>
      <p class="muted">${path.length} moves · when you reach the end, practise it from memory.</p></div>`;
  } else {
    const mine = node.color === T.course.side;
    const end = T.ply === path.length;
    coach.innerHTML = `<div class="coach-head"><span class="dot" style="background:${node.color === 'w' ? '#ecebe6' : '#3b3a36'};border:1px solid #6b675f"></span>
        ${esc(moveLabel(node))} <span class="muted" style="font-weight:500;font-size:13px">${mine ? 'your move' : 'opponent'}</span></div>
      <div class="coach-body">${node.note ? `<p>${esc(node.note)}</p>` : `<p class="muted">${mine ? 'The standard move in this line.' : 'A common reply.'}</p>`}
      ${end ? `<p><b>End of the line.</b> Now try playing it yourself.</p>` : ''}</div>
      ${end ? '<div class="row"><button class="btn primary" id="go-practice">Practise this line</button></div>' : ''}`;
    if (end) {
      setLineProg(T.course.id, l.name, { learned: true });
      renderLineList();
      $('#go-practice').onclick = () => setMode('practice');
    }
  }
  $('#l-next').disabled = T.ply >= path.length;
  $('#l-prev').disabled = T.ply === 0;
}

// ======================================================= practice mode

function startPractice() {
  T.token++;
  T.node = T.course.root;
  T.mistakes = 0;
  T.triesHere = 0;
  T.countedHere = false;
  T.locked = false;
  const coach = $('#coach');
  coach.className = 'panel coach';
  coach.innerHTML = `<div class="coach-head">${T.mixed ? 'Mixed practice: all lines' : `Practise: ${esc(line().name)}`}</div>
    <div class="coach-body"><p>Play ${T.course.side === 'w' ? "White's" : "Black's"} moves from memory. I'll answer with the opponent's moves.</p>
    <p class="muted">Stuck? Use <b>Hint</b> (H) to see which piece moves, or <b>Show move</b>.</p></div>`;
  renderPractice();
  if (T.node.fen.split(' ')[1] !== T.course.side) setTimeout(() => opponentMove(T.token), 600);
  else allowMove();
}

function practicePath() {
  const path = [];
  for (let n = T.node; n && n.san; n = n.parent) path.unshift(n);
  return path;
}

function renderPractice(shapes = []) {
  const n = T.node;
  const turn = n.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  tcg.set({
    fen: n.fen, orientation: learnerColor(), turnColor: turn,
    lastMove: n.from ? [n.from, n.to] : undefined, check: n.san?.includes('+') ? turn : false,
    drawable: { autoShapes: shapes },
  });
  const path = practicePath();
  const lineName = T.mixed ? 'mixed lines' : line().name;
  setBanner(`<span class="pip ${T.course.side}"></span>Practice: ${esc(lineName)} · mistakes: ${T.mistakes}`, path);
  renderLineMoves(path, path.length, false);
}

// The move the course expects from the learner in the current position.
function expectedMove() {
  const mine = T.node.children.filter((c) => c.color === T.course.side);
  if (!T.mixed) return mine.find((c) => c.lines.has(T.lineIdx)) || null;
  return mine[0] || null;
}

function allowMove() {
  if (T.locked) return;
  const chess = new Chess(T.node.fen);
  const dests = new Map();
  for (const m of chess.moves({ verbose: true })) {
    if (!dests.has(m.from)) dests.set(m.from, []);
    dests.get(m.from).push(m.to);
  }
  tcg.set({
    turnColor: learnerColor(),
    movable: { color: learnerColor(), dests, free: false, events: { after: onUserMove } },
  });
}

function lockBoard() {
  tcg.set({ movable: { color: undefined, dests: new Map() } });
}

function onUserMove(orig, dest) {
  const exp = expectedMove();
  if (!exp) return;
  const chess = new Chess(T.node.fen);
  let m;
  try { m = chess.move({ from: orig, to: dest, promotion: 'q' }); } catch { renderPractice(); allowMove(); return; }
  const uci = m.from + m.to + (m.promotion || '');
  const token = T.token;
  if (uci === exp.uci) {
    T.node = exp;
    T.triesHere = 0;
    T.countedHere = false;
    lockBoard();
    renderPractice();
    feedback('good', `✓ ${moveLabel(exp)}`, exp.note || 'Correct.');
    if (!T.node.children.length) { setTimeout(() => lineComplete(token), 500); return; }
    setTimeout(() => opponentMove(token), 700);
    return;
  }
  // Wrong move: put the piece back and explain.
  T.triesHere++;
  if (!T.countedHere) { T.mistakes++; T.countedHere = true; }
  const before = T.node.fen;
  renderPractice();
  allowMove();
  const prompt = T.triesHere >= 2 ? ' Look at the highlighted piece.' : ' Try again.';
  feedback('bad', `✗ ${m.san} is not the move in this line`, `<span id="judge" class="muted">Asking Stockfish about ${esc(m.san)}…</span>${prompt}`, true);
  if (T.triesHere >= 2) practiceHint(false, true);
  judge(before, uci, exp, m.san, token);
}

// Uses the engine to say whether the learner's own move was still reasonable.
async function judge(fen, userUci, exp, userSan, token) {
  try {
    const eng = await getTrainerEngine();
    const evalAfter = async (uci) => {
      const r = await eng.analyze({ startFen: fen, moves: [uci], depth: 14, movetime: 900 });
      const after = new Chess(fen);
      after.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      if (after.isCheckmate()) return { mate: 0, winner: after.turn() === 'w' ? 'b' : 'w' };
      if (!r.lines[0]) return { cp: 0 };
      return A.toWhite(r.lines[0].score, after.turn());
    };
    const mine = await evalAfter(userUci);
    const theirs = await evalAfter(exp.uci);
    if (token !== T.token) return;
    const pov = (ev) => (T.course.side === 'w' ? A.wpWhite(ev) : 1 - A.wpWhite(ev));
    const loss = pov(theirs) - pov(mine);
    const el = document.getElementById('judge');
    if (!el) return;
    el.classList.remove('muted');
    el.textContent = loss <= 0.04
      ? `Stockfish says ${userSan} is a fine move too (${A.formatEval(mine)} vs ${A.formatEval(theirs)}), but this course plays something else.`
      : loss <= 0.12
        ? `Stockfish rates ${userSan} a bit worse (${A.formatEval(mine)} vs ${A.formatEval(theirs)} for the course move).`
        : `Stockfish says ${userSan} is a mistake here (${A.formatEval(mine)} vs ${A.formatEval(theirs)} for the course move).`;
  } catch { /* the engine is optional here */ }
}

function feedback(kind, title, html, rawHtml = false) {
  const coach = $('#coach');
  coach.className = `panel coach ${kind}`;
  coach.innerHTML = `<div class="coach-head">${esc(title)}</div><div class="coach-body"><p>${rawHtml ? html : esc(html)}</p></div>`;
}

function chooseOpponentMove() {
  const opts = T.node.children.filter((c) => c.color !== T.course.side);
  if (!opts.length) return null;
  if (!T.mixed) return opts.find((c) => c.lines.has(T.lineIdx)) || null;
  // Mixed practice: favour branches that lead to lines you have not mastered.
  const weight = (c) => [...c.lines].reduce((s, li) => s + (statusOf(lineProg(T.course.id, T.course.lines[li].name)) === 'mastered' ? 1 : 4), 0);
  const total = opts.reduce((s, c) => s + weight(c), 0);
  let r = Math.random() * total;
  for (const c of opts) { r -= weight(c); if (r <= 0) return c; }
  return opts[opts.length - 1];
}

function opponentMove(token) {
  if (token !== T.token) return;
  const next = chooseOpponentMove();
  if (!next) { lineComplete(token); return; }
  T.node = next;
  renderPractice();
  const exp = expectedMove();
  if (!exp) { lineComplete(token); return; }
  const coach = $('#coach');
  if (!coach.classList.contains('good')) coach.className = 'panel coach';
  const prev = coach.classList.contains('good') ? coach.innerHTML : '';
  coach.innerHTML = `${prev ? `${prev}<hr style="border:none;border-top:1px solid var(--line);margin:10px 0">` : ''}
    <div class="coach-head" style="font-size:14px">${esc(moveLabel(next))} <span class="muted" style="font-weight:500;font-size:13px">opponent</span></div>
    <div class="coach-body">${next.note ? `<p>${esc(next.note)}</p>` : ''}<p><b>Your move.</b></p></div>`;
  allowMove();
}

function practiceHint(show, silent = false) {
  if (T.mode !== 'practice') return;
  const exp = expectedMove();
  if (!exp || T.node.fen.split(' ')[1] !== T.course.side) return;
  if (show && !T.countedHere) { T.mistakes++; T.countedHere = true; }
  renderPractice(show ? [{ orig: exp.from, dest: exp.to, brush: 'answer' }] : [{ orig: exp.from, brush: 'hint' }]);
  allowMove();
  if (show && !silent) feedback('bad', `The move is ${exp.san}`, `${exp.note || ''} Play it on the board to continue.`);
}

function lineComplete(token) {
  if (token !== T.token) return;
  lockBoard();
  // Which line did we just finish?
  const idx = T.mixed ? [...T.node.lines].find((li) => T.course.lines[li].path.at(-1) === T.node) ?? [...T.node.lines][0] : T.lineIdx;
  const l = T.course.lines[idx];
  const lp = lineProg(T.course.id, l.name);
  const perfect = T.mistakes === 0;
  setLineProg(T.course.id, l.name, { practiced: (lp.practiced || 0) + 1, streak: perfect ? (lp.streak || 0) + 1 : 0, learned: true });
  const status = statusOf(lineProg(T.course.id, l.name));
  renderLineList();
  const coach = $('#coach');
  coach.className = 'panel coach done';
  coach.innerHTML = `<div class="coach-head">${perfect ? '🎉 ' : ''}Line complete: ${esc(l.name)}</div>
    <div class="coach-body"><p>${perfect ? 'Perfect, no mistakes.' : `${T.mistakes} mistake${T.mistakes === 1 ? '' : 's'}. Play it again until it's clean.`}
    ${status === 'mastered' ? ' This line is <b>mastered</b>.' : perfect ? ' One more clean run to master it.' : ''}</p></div>
    <div class="row"><button class="btn primary" id="pc-again">Again</button>
    <button class="btn" id="pc-next">Next line</button>
    <button class="btn ghost" id="pc-mixed">Mixed practice</button></div>`;
  $('#pc-again').onclick = () => { if (T.mixed) T.lineIdx = idx; startPractice(); };
  $('#pc-next').onclick = () => nextLine();
  $('#pc-mixed').onclick = () => { T.mixed = true; startPractice(); };
}

function nextLine() {
  const c = T.course;
  const order = c.lines.map((_, i) => (T.lineIdx + 1 + i) % c.lines.length);
  T.lineIdx = order.find((i) => statusOf(lineProg(c.id, c.lines[i].name)) !== 'mastered') ?? order[0];
  T.mixed = false;
  T.ply = 0;
  renderLineList();
  if (T.mode === 'learn') renderLearn(); else startPractice();
}

export function courseCount() { return courses.length; }
