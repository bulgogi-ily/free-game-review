// Builds review/openings.json from the lichess-org/chess-openings TSV files (CC0).
// Usage: node tools/build-openings.mjs <dir-with-a..e.tsv>
import fs from 'node:fs';
import path from 'node:path';
import { Chess } from '../web/lib/chess.js';

const dir = process.argv[2];
const out = {};
for (const f of ['a', 'b', 'c', 'd', 'e']) {
  const lines = fs.readFileSync(path.join(dir, f + '.tsv'), 'utf8').trim().split('\n').slice(1);
  for (const line of lines) {
    const [eco, name, pgn] = line.split('\t');
    const chess = new Chess();
    const sans = pgn.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
    for (const san of sans) chess.move(san);
    const epd = chess.fen().split(' ').slice(0, 4).join(' ');
    // Keep the shortest (most general) name if several lines reach the same position.
    if (!out[epd] || out[epd][1].length > name.length) out[epd] = [eco, name];
  }
}
fs.writeFileSync(new URL('../web/openings.json', import.meta.url), JSON.stringify(out));
console.log(Object.keys(out).length, 'positions');
