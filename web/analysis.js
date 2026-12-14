// Game-review logic: turns per-position Stockfish output into move classifications,
// accuracy scores and plain-English explanations. No DOM access, so it also runs in Node.
import { Chess } from './lib/chess.js';

export const CLASSES = {
  brilliant:  { label: 'Brilliant',  color: '#1bb8a0' },
  great:      { label: 'Great',      color: '#5a8fd0' },
  best:       { label: 'Best',       color: '#7cb342' },
  excellent:  { label: 'Excellent',  color: '#9bc04e' },
  good:       { label: 'Good',       color: '#8aa97c' },
  book:       { label: 'Book',       color: '#a98a68' },
  forced:     { label: 'Forced',     color: '#8a9099' },
  inaccuracy: { label: 'Inaccuracy', color: '#e9b931' },
  mistake:    { label: 'Mistake',    color: '#f08a3c' },
  miss:       { label: 'Miss',       color: '#ec6650' },
  blunder:    { label: 'Blunder',    color: '#d93a2b' },
};
export const SUMMARY_ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book',
  'inaccuracy', 'mistake', 'miss', 'blunder'];

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

// ---------- game model ----------

// Parses a PGN into the structure the rest of the review uses.
export function buildGame(pgn) {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const headers = chess.getHeaders();
  const hist = chess.history({ verbose: true });
  const startFen = hist.length ? hist[0].before : chess.fen();
  const moves = hist.map((m) => ({
    san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to,
    color: m.color, piece: m.piece, captured: m.captured, promotion: m.promotion,
    before: m.before, after: m.after,
  }));
  // Clock times: chess.com and lichess put one [%clk h:mm:ss] comment after every move.
  const clocks = [...pgn.matchAll(/\[%clk\s+([\d:.]+)\]/g)].map((x) => x[1]);
  if (clocks.length === moves.length) moves.forEach((m, i) => { m.clock = clocks[i]; });
  // Replay once to find positions where the game is already over (needs the move history
  // for threefold repetition).
  const replay = new Chess(startFen);
  const terminal = [terminalOf(replay)];
  for (const m of moves) { replay.move(m.uci.length > 4 ? { from: m.from, to: m.to, promotion: m.promotion } : { from: m.from, to: m.to }); terminal.push(terminalOf(replay)); }
  return { headers, startFen, moves, fens: [startFen, ...moves.map((m) => m.after)], terminal };
}

const epd = (fen) => fen.split(' ').slice(0, 4).join(' ');

// Marks which opening moves are "book" and names the opening. A move counts as book when its
// position is in the opening database, or when it is a short detour (≤ 2 plies) between book
// positions, since the database does not list every transposition.
export function bookInfo(game, openings) {
  const hits = game.moves.map((m) => openings[epd(m.after)] || null);
  let last = -1;
  let gap = 0;
  for (let i = 0; i < hits.length; i++) {
    if (hits[i]) { last = i; gap = 0; } else if (++gap > 2) break;
  }
  const flags = hits.map((h, i) => (i <= last ? (h ? true : 'soft') : false));
  const names = [];
  let name = null;
  hits.forEach((h, i) => { if (h && i <= last) name = h; names.push(name); });
  return { flags, names, opening: name };
}

// Final-position evaluation when the game is over, so the engine is not needed.
function terminalOf(chess) {
  if (chess.isCheckmate()) return { mate: 0, winner: chess.turn() === 'w' ? 'b' : 'w' };
  if (chess.isDraw()) return { cp: 0, draw: true }; // stalemate, insufficient material, 50 moves, threefold
  return null;
}

// ---------- evaluation helpers ----------

const K = 0.00368208; // lichess's centipawn → win-probability constant
export const wpFromCp = (cp) => 1 / (1 + Math.exp(-K * cp));

// White's expected score (0..1) for an evaluation from White's point of view.
export function wpWhite(ev) {
  if (!ev) return 0.5;
  if (ev.mate != null) {
    if (ev.mate > 0) return 1;
    if (ev.mate < 0) return 0;
    return ev.winner === 'w' ? 1 : 0;
  }
  return wpFromCp(ev.cp);
}

// Converts an engine score (side-to-move point of view) to White's point of view.
export function toWhite(score, stm) {
  const s = stm === 'w' ? 1 : -1;
  return score.mate != null ? { mate: s * score.mate } : { cp: s * score.cp };
}

export function formatEval(ev) {
  if (!ev) return '…';
  if (ev.draw) return '½-½';
  if (ev.mate != null) {
    if (ev.mate === 0) return ev.winner === 'w' ? '1-0' : '0-1';
    return (ev.mate > 0 ? 'M' : '-M') + Math.abs(ev.mate);
  }
  const v = ev.cp / 100;
  return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) >= 10 ? 0 : 1);
}

// ---------- static exchange evaluation (for sacrifice detection) ----------

// Material the side to move wins by capturing on `square` with the best capture sequence.
function see(chess, square, depth = 0) {
  const target = chess.get(square);
  if (!target || depth > 10) return 0;
  const caps = chess.moves({ verbose: true })
    .filter((m) => m.to === square && !m.flags.includes('e'))
    .sort((a, b) => VAL[a.piece] - VAL[b.piece] || (a.piece === 'k') - (b.piece === 'k'));
  if (!caps.length) return 0;
  const m = caps[0];
  chess.move(m);
  const kingGain = target.type === 'k' ? 100 : 0;
  const gain = VAL[target.type] + kingGain + (m.promotion ? VAL[m.promotion] - 1 : 0) - see(chess, square, depth + 1);
  chess.undo();
  return Math.max(0, gain);
}

function materialBalance(chess, color) {
  let bal = 0;
  for (const row of chess.board()) for (const sq of row) {
    if (sq) bal += (sq.color === color ? 1 : -1) * VAL[sq.type];
  }
  return bal;
}

// Same position with the other side to move (a "null move"), to see what was already
// threatened before a move was played.
function nullMove(fen) {
  const f = fen.split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w';
  f[3] = '-';
  try { return new Chess(f.join(' ')); } catch { return null; }
}

// After `move`, can the opponent win at least two points of material from the mover, in a
// way the move itself allowed? That is what makes a move a sacrifice. Pieces that were already
// lost before the move (the mover just left them to their fate) do not count.
export function detectSacrifice(move) {
  const after = new Chess(move.after);
  const before = new Chess(move.before);
  const balBefore = materialBalance(before, move.color);
  const balAfter = materialBalance(after, move.color);
  const targets = new Set(after.moves({ verbose: true })
    .filter((m) => m.captured && m.captured !== 'p' && !m.flags.includes('e'))
    .map((m) => m.to));
  const threatsBefore = before.inCheck() ? null : nullMove(move.before);
  let best = null;
  for (const sq of targets) {
    const gain = see(after, sq);
    if (gain < 2) continue;
    if (sq !== move.to && threatsBefore && threatsBefore.get(sq)?.color === move.color
        && see(threatsBefore, sq) >= gain - 1) continue; // was already hanging
    if (!best || gain > best.gain) best = { gain, square: sq, piece: after.get(sq).type };
  }
  if (!best) return null;
  const net = balBefore - (balAfter - best.gain);
  return net >= 1 ? { piece: best.piece, square: best.square, amount: net } : null;
}

// Material won by a capture once the opponent's best recapture sequence is played out.
function captureGain(move) {
  if (!move.captured) return 0;
  return VAL[move.captured] - see(new Chess(move.after), move.to);
}

// ---------- classification ----------

// Mate distance in the mover's favour (or against them), from a White-POV evaluation.
const moverMate = (ev, color) => (ev?.mate != null && ev.mate !== 0 && (ev.mate > 0) === (color === 'w') ? Math.abs(ev.mate) : null);
const oppMate = (ev, color) => (ev?.mate != null && ev.mate !== 0 && (ev.mate > 0) !== (color === 'w') ? Math.abs(ev.mate) : null);

// evals[i] = { ev, lines: [{ ev, pv }] } for the position before move i (evals[N] is the final
// position). ev is from White's point of view. Returns one entry per move, or null while the
// engine has not reached it yet.
export function classifyGame(game, evals, book) {
  const out = [];
  for (let i = 0; i < game.moves.length; i++) {
    const move = game.moves[i];
    const b = evals[i];
    const a = evals[i + 1];
    if (!b || !a) { out.push(null); continue; }
    const pov = (wp) => (move.color === 'w' ? wp : 1 - wp);
    const best = b.lines?.[0];
    const bestUci = best?.pv?.[0];
    const isBest = move.uci === bestUci;
    const wpBefore = pov(wpWhite(b.ev));
    const wpAfter = isBest ? wpBefore : pov(wpWhite(a.ev));
    const loss = Math.max(0, wpBefore - wpAfter);
    const legal = new Chess(move.before).moves().length;
    const info = { cls: null, loss, wpBefore, wpAfter, bestUci, isBest, sacrifice: null, secondGap: null };
    const second = b.lines?.[1];
    if (second) info.secondGap = wpBefore - pov(wpWhite(second.ev));

    if (legal === 1) info.cls = 'forced';
    else if (book.flags[i] === true || (book.flags[i] === 'soft' && loss <= 0.03)) info.cls = 'book';
    else {
      if (isBest) info.cls = 'best';
      else if (loss <= 0.02) info.cls = 'excellent';
      else if (loss <= 0.05) info.cls = 'good';
      else if (loss <= 0.10) info.cls = 'inaccuracy';
      else if (loss <= 0.20) info.cls = 'mistake';
      else info.cls = 'blunder';

      const prev = game.moves[i - 1];
      const isRecapture = !!(prev && prev.captured && prev.to === move.to);

      // Brilliant: a sound sacrifice that is (nearly) the engine's top choice, played when the
      // game was not already decided, unless the sacrifice forces mate.
      const deliversMate = !!a.ev && a.ev.mate === 0;
      const forcesMate = moverMate(a.ev, move.color) != null || deliversMate;
      if ((isBest || loss <= 0.01) && (wpBefore <= 0.95 || forcesMate) && wpAfter >= 0.45 && !isRecapture && !deliversMate) {
        const sac = detectSacrifice(move);
        // Giving a piece for two pawns only counts when it is exactly the engine's move.
        if (sac && (sac.amount >= 2 || isBest)) { info.cls = 'brilliant'; info.sacrifice = sac; }
      }
      // Great: the only move that holds the position. Every alternative throws away a clear
      // advantage or turns a playable game into a bad one.
      if (info.cls === 'best' && second && !isRecapture && !deliversMate) {
        const wpSecond = pov(wpWhite(second.ev));
        const obvious = captureGain(move) >= 2 || legal <= 2; // grabbing loose material, or no real choice
        if (info.secondGap >= 0.12 && wpBefore >= 0.4 && wpSecond <= 0.7 && !obvious) info.cls = 'great';
      }
      // Miss: the opponent just erred and this move lets the chance slip.
      if (['inaccuracy', 'mistake', 'blunder'].includes(info.cls) && i > 0 && loss >= 0.10) {
        const prevInfo = out[i - 1];
        const wpBeforeTheirError = pov(wpWhite(evals[i - 1].ev));
        if (prevInfo && prevInfo.cls !== 'book' && prevInfo.loss >= 0.10 && wpAfter >= wpBeforeTheirError - 0.03) {
          info.cls = 'miss';
        }
      }
    }
    out.push(info);
  }
  return out;
}

// ---------- accuracy (the published lichess formula) ----------

const clampCp = (ev) => (ev?.mate != null ? { cp: wpWhite(ev) > 0.5 ? 1000 : -1000 }
  : { cp: Math.max(-1000, Math.min(1000, ev?.cp ?? 0)) });

export function moveAccuracy(before, after) { // win percentages 0..100, mover's view
  if (after >= before) return 100;
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * (before - after)) - 3.166924740191411;
  return Math.max(0, Math.min(100, raw + 1));
}

function stddev(xs) {
  const m = xs.reduce((s, x) => s + x, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
}

export function gameAccuracy(game, evals) {
  const n = game.moves.length;
  if (n < 2 || evals.length < n + 1 || evals.some((e) => !e)) return null;
  const wps = evals.map((e) => 100 * wpWhite(clampCp(e.ev)));
  const ws = Math.min(8, Math.max(2, Math.floor(n / 10)));
  const windows = [];
  for (let k = 0; k < Math.min(ws, wps.length) - 2; k++) windows.push(wps.slice(0, ws));
  for (let k = 0; k + ws <= wps.length; k++) windows.push(wps.slice(k, k + ws));
  const weights = windows.map((w) => Math.min(12, Math.max(0.5, stddev(w))));
  const per = { w: [], b: [] };
  game.moves.forEach((m, i) => {
    const before = m.color === 'w' ? wps[i] : 100 - wps[i];
    const after = m.color === 'w' ? wps[i + 1] : 100 - wps[i + 1];
    per[m.color].push([moveAccuracy(before, after), weights[i] ?? 1]);
  });
  const score = (xs) => {
    if (!xs.length) return null;
    const wsum = xs.reduce((s, [, w]) => s + w, 0);
    const weighted = xs.reduce((s, [a, w]) => s + a * w, 0) / wsum;
    const harmonic = xs.length / xs.reduce((s, [a]) => s + 1 / Math.max(1, a), 0);
    return (weighted + harmonic) / 2;
  };
  return { w: score(per.w), b: score(per.b) };
}

// ---------- explanations ----------

export function pvToMoves(fen, pv, max = 12) {
  const c = new Chess(fen);
  const out = [];
  for (const u of (pv || []).slice(0, max)) {
    try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); } catch { break; }
  }
  return out;
}

export function formatLine(fen, moves) {
  if (!moves.length) return '';
  let num = Number(fen.split(' ')[5]) || 1;
  let white = fen.split(' ')[1] === 'w';
  const parts = [];
  moves.forEach((m, i) => {
    if (white) parts.push(`${num}.`);
    else if (i === 0) parts.push(`${num}...`);
    parts.push(m.san);
    if (!white) num++;
    white = !white;
  });
  return parts.join(' ');
}

// Net material `color` gains along a line, extending past the cutoff while captures continue.
function lineMaterial(fen, pv, plies, color) {
  const moves = pvToMoves(fen, pv, plies + 4);
  let net = 0;
  const lost = [];
  const won = [];
  let used = 0;
  for (const m of moves) {
    if (used >= plies && !m.captured) break;
    used++;
    if (m.captured) {
      if (m.color === color) { net += VAL[m.captured]; won.push(m.captured); }
      else { net -= VAL[m.captured]; lost.push(m.captured); }
    }
    if (m.promotion) net += (m.color === color ? 1 : -1) * (VAL[m.promotion] - 1);
  }
  return { net, lost, won, moves };
}

function describeMaterial(pieces, amount, whose) {
  const top = [...pieces].sort((x, y) => VAL[y] - VAL[x])[0];
  if (top && VAL[top] >= 3 && amount >= VAL[top] - 1) return `${whose} ${PIECE_NAME[top]}`;
  if (amount >= 2 && amount <= 2.5 && pieces.includes('r')) return 'the exchange';
  if (amount >= 3) return 'material';
  return amount >= 2 ? 'two pawns' : 'a pawn';
}


export function explainMove(game, evals, infos, book, i) {
  const move = game.moves[i];
  const info = infos[i];
  const b = evals[i];
  const a = evals[i + 1];
  const res = { headline: '', details: [], bestLine: '', replyLine: '' };
  if (!info) return res;
  const verdict = {
    brilliant: 'is brilliant', great: 'is a great move', best: 'is best', excellent: 'is excellent',
    good: 'is good', book: 'is a book move', forced: 'was forced', inaccuracy: 'is an inaccuracy',
    mistake: 'is a mistake', miss: 'is a miss', blunder: 'is a blunder',
  };
  res.headline = `${move.san} ${verdict[info.cls]}`;

  const bestMoves = pvToMoves(move.before, b.lines?.[0]?.pv, 10);
  const bestSan = bestMoves[0]?.san;
  res.bestLine = formatLine(move.before, bestMoves);
  if (a.lines?.[0]) res.replyLine = formatLine(move.after, pvToMoves(move.after, a.lines[0].pv, 10));

  const after = new Chess(move.after);
  if (after.isCheckmate()) { res.details.push('Checkmate!'); return res; }

  switch (info.cls) {
    case 'book':
      if (book.names[i]) res.details.push(`${book.names[i][1]} (${book.names[i][0]}).`);
      break;
    case 'forced':
      res.details.push('It was the only legal move.');
      break;
    case 'brilliant': {
      const s = info.sacrifice;
      const m = moverMate(a.ev, move.color);
      res.details.push(m
        ? `A stunning sacrifice: you give up your ${PIECE_NAME[s.piece]}, and it leads to a forced mate in ${m}.`
        : `A sound sacrifice: you give up your ${PIECE_NAME[s.piece]}, and the engine agrees it is the best way forward.`);
      break;
    }
    case 'great': {
      const second = pvToMoves(move.before, b.lines[1].pv, 1)[0];
      res.details.push(`The only move that keeps the position together. The next best try${second ? `, ${second.san},` : ''} would be ${formatEval(b.lines[1].ev)}.`);
      break;
    }
    case 'best': {
      const m = moverMate(a.ev, move.color);
      res.details.push(m ? `The engine's top move, with mate in ${m} on the board.` : "The engine's top move.");
      break;
    }
    case 'excellent':
    case 'good':
      if (bestSan) res.details.push(`Almost as strong as the top move, ${bestSan} (${formatEval(b.ev)}).`);
      break;
    default: { // inaccuracy, mistake, miss, blunder
      if (info.cls === 'miss') res.details.push("Your opponent's previous move was an error, and this move lets them off the hook.");
      const allowsMate = oppMate(a.ev, move.color);
      const hadMate = moverMate(b.ev, move.color);
      const reply = a.lines?.[0] ? lineMaterial(move.after, a.lines[0].pv, 4, move.color) : null;
      if (allowsMate && !oppMate(b.ev, move.color)) {
        res.details.push(`This allows a forced mate in ${allowsMate}${reply?.moves[0] ? `, starting with ${reply.moves[0].san}` : ''}.`);
      } else if (hadMate && !moverMate(a.ev, move.color)) {
        res.details.push(`You had a forced mate in ${hadMate} starting with ${bestSan}.`);
      } else if (reply && reply.net <= -2) {
        res.details.push(`After ${reply.moves[0].san}, you lose ${describeMaterial(reply.lost, -reply.net, 'your')}.`);
      }
      if (!hadMate || moverMate(a.ev, move.color)) {
        const gain = b.lines?.[0] ? lineMaterial(move.before, b.lines[0].pv, 5, move.color) : null;
        if (gain && gain.net >= 2 && bestSan) {
          res.details.push(`${bestSan} would have won ${describeMaterial(gain.won, gain.net, 'their')}.`);
        } else if (bestSan) {
          res.details.push(`Best was ${bestSan} (${formatEval(b.ev)}).`);
        }
      }
    }
  }
  return res;
}

// Tally of each classification per side.
export function summarize(game, infos) {
  const counts = { w: {}, b: {} };
  for (const k of [...SUMMARY_ORDER, 'forced']) { counts.w[k] = 0; counts.b[k] = 0; }
  infos.forEach((inf, i) => { if (inf) counts[game.moves[i].color][inf.cls]++; });
  return counts;
}
