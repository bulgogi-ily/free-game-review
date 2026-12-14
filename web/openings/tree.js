// Turns a course's lines into a move tree, with one node per move.
import { Chess } from '../lib/chess.js';

export function parseLine(text) {
  const out = [];
  for (const m of text.matchAll(/\{([^}]*)\}|(\S+)/g)) {
    if (m[1] != null) { if (out.length) out[out.length - 1].note = m[1].replace(/\s+/g, ' ').trim(); }
    else out.push({ san: m[2], note: null });
  }
  return out;
}

export function buildCourse(course) {
  const start = new Chess();
  const root = { fen: start.fen(), children: [], parent: null, ply: 0, note: null, lines: new Set() };
  const errors = [];
  const lines = course.lines.map((line, index) => {
    const chess = new Chess();
    let node = root;
    const path = [];
    for (const { san, note } of parseLine(line.moves)) {
      let m;
      try { m = chess.move(san); } catch {
        errors.push(`${course.name} / ${line.name}: illegal move "${san}" after ${path.map((n) => n.san).join(' ') || 'the start'}`);
        break;
      }
      const uci = m.from + m.to + (m.promotion || '');
      let child = node.children.find((c) => c.uci === uci);
      if (!child) {
        child = {
          san: m.san, uci, from: m.from, to: m.to, color: m.color, fen: chess.fen(),
          children: [], parent: node, ply: node.ply + 1, note: null, lines: new Set(),
        };
        node.children.push(child);
      }
      if (note && !child.note) child.note = note;
      child.lines.add(index);
      path.push(child);
      node = child;
    }
    return { ...line, index, path };
  });
  // The learner's side must have exactly one move in every position.
  const walk = (node) => {
    const mine = node.children.filter((c) => c.color === course.side);
    if (mine.length > 1) {
      errors.push(`${course.name}: two different moves for the learner after ${lineText(node)}: ${mine.map((c) => c.san).join(', ')}`);
    }
    node.children.forEach(walk);
  };
  walk(root);
  return { ...course, root, lines, errors };
}

export function lineText(node) {
  const sans = [];
  for (let n = node; n && n.san; n = n.parent) sans.unshift(n);
  return sans.map((n) => (n.color === 'w' ? `${Math.ceil(n.ply / 2)}.${n.san}` : n.san)).join(' ') || 'the start';
}

// Moves from the start position to `node`, formatted "1.e4 e5 2.Nf3".
export function movesText(path, upto = path.length) {
  return path.slice(0, upto).map((n) => (n.color === 'w' ? `${Math.ceil(n.ply / 2)}.${n.san}` : n.san)).join(' ');
}
