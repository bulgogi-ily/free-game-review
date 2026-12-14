// Checks every opening course: legal moves, one learner move per position, and, with Stockfish,
// that no learner move gives away more than a little and no line ends badly for the learner.
// Usage: node tools/validate-repertoire.mjs [depth]
import { createRequire } from 'node:module';
import { COURSES } from '../web/openings/courses.js';
import { buildCourse, lineText } from '../web/openings/tree.js';

const require = createRequire(import.meta.url);
const depth = Number(process.argv[2] || 16);
let problems = 0;

const courses = COURSES.map(buildCourse);
for (const c of courses) for (const e of c.errors) { console.log('ERROR', e); problems++; }
const ids = new Set();
for (const c of COURSES) { if (ids.has(c.id)) { console.log('ERROR duplicate id', c.id); problems++; } ids.add(c.id); }

// ---- engine
const engine = require('../web/engine/stockfish-19-lite-single.js')();
let listener = () => {};
engine.listener = (l) => listener(l);
const send = (c) => engine.processCommand(c);
function waitFor(test, onLine) {
  return new Promise((resolve) => { listener = (l) => { if (test(l)) resolve(l); else onLine?.(l); }; });
}
{ const p = waitFor((l) => l === 'uciok'); send('uci'); await p; }
{ send('setoption name Hash value 64'); const p = waitFor((l) => l === 'readyok'); send('isready'); await p; }

const cache = new Map();
async function evalFen(fen) { // White-POV centipawns (mate = ±10000)
  if (cache.has(fen)) return cache.get(fen);
  let score = 0;
  const stm = fen.split(' ')[1] === 'w' ? 1 : -1;
  const p = waitFor((l) => l.startsWith('bestmove'), (l) => {
    const m = l.match(/ score (cp|mate) (-?\d+)/);
    if (m && !/bound/.test(l)) score = m[1] === 'cp' ? +m[2] : (+m[2] > 0 ? 10000 : -10000);
  });
  send(`position fen ${fen}`);
  send(`go depth ${depth}`);
  await p;
  cache.set(fen, score * stm);
  return score * stm;
}
const wp = (cp) => 1 / (1 + Math.exp(-0.00368208 * cp));

const t0 = Date.now();
for (const c of courses) {
  const pov = (cp) => (c.side === 'w' ? wp(cp) : 1 - wp(cp));
  const seen = new Set();
  for (const line of c.lines) {
    let before = await evalFen(line.path[0]?.parent.fen ?? c.root.fen);
    for (const node of line.path) {
      const after = await evalFen(node.fen);
      if (!seen.has(node)) {
        seen.add(node);
        const loss = node.color === c.side ? pov(before) - pov(after) : pov(after) - pov(before);
        if (node.color === c.side && loss > 0.07) {
          console.log(`WARN  ${c.name} / ${line.name}: learner move ${lineText(node)} loses ${(loss * 100).toFixed(0)}% (${before} → ${after})`);
          problems++;
        }
        if (node.color !== c.side && -loss > 0.15) {
          console.log(`note  ${c.name} / ${line.name}: opponent move ${lineText(node)} is an error (${before} → ${after})`);
        }
      }
      before = after;
    }
    const end = pov(before);
    const tag = end < 0.35 ? 'WARN ' : '     ';
    if (end < 0.35) problems++;
    console.log(`${tag} ${c.side} ${c.name.padEnd(32)} ${line.name.padEnd(34)} ends ${(before / 100).toFixed(2).padStart(6)} (${line.path.length} plies)`);
  }
}
console.log(`\n${courses.length} courses, ${courses.reduce((s, c) => s + c.lines.length, 0)} lines, ${cache.size} positions, ${((Date.now() - t0) / 1000).toFixed(0)}s, ${problems} problem(s)`);
process.exit(problems ? 1 : 0);
