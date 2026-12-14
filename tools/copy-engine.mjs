// Copies the Stockfish 19 WebAssembly builds from node_modules/stockfish into web/engine.
// They come from npm instead of git because the full NNUE build is ~95 MB.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = path.join(root, 'node_modules', 'stockfish');
const dest = path.join(root, 'web', 'engine');
const FILES = ['stockfish-19', 'stockfish-19-lite', 'stockfish-19-lite-single'].flatMap((n) => [`${n}.js`, `${n}.wasm`]);

if (!fs.existsSync(pkg)) {
  console.error('Stockfish is missing: run `npm install` first.');
  process.exit(1);
}
let copied = 0;
for (const f of FILES) {
  const from = path.join(pkg, 'bin', f);
  const to = path.join(dest, f);
  if (fs.existsSync(to) && fs.statSync(to).size === fs.statSync(from).size) continue;
  fs.copyFileSync(from, to);
  copied++;
}
fs.copyFileSync(path.join(pkg, 'Copying.txt'), path.join(dest, 'COPYING-stockfish.txt'));
if (copied) console.log(`Copied ${copied} Stockfish file(s) into web/engine.`);
