// Thin UCI wrapper around the Stockfish 19 WASM build, running in a Web Worker.

export const ENGINES = {
  full:          { file: 'stockfish-19.js',             label: 'Stockfish 19 (full NNUE)', threads: true },
  lite:          { file: 'stockfish-19-lite.js',        label: 'Stockfish 19 Lite',        threads: true },
  'lite-single': { file: 'stockfish-19-lite-single.js', label: 'Stockfish 19 Lite (single-threaded)', threads: false },
};

// Multi-threaded builds need SharedArrayBuffer, i.e. a cross-origin isolated page.
export function pickEngine(preferred) {
  const isolated = globalThis.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined';
  if (!isolated) return 'lite-single';
  return ENGINES[preferred] ? preferred : 'full';
}

function parseInfo(line) {
  const t = line.split(' ');
  const out = {};
  for (let i = 1; i < t.length; i++) {
    switch (t[i]) {
      case 'depth': out.depth = +t[++i]; break;
      case 'multipv': out.multipv = +t[++i]; break;
      case 'score': {
        const kind = t[++i];
        const v = +t[++i];
        out.score = kind === 'mate' ? { mate: v } : { cp: v };
        if (t[i + 1] === 'lowerbound' || t[i + 1] === 'upperbound') { out.bound = true; i++; }
        break;
      }
      case 'nodes': out.nodes = +t[++i]; break;
      case 'nps': out.nps = +t[++i]; break;
      case 'pv': out.pv = t.slice(i + 1); i = t.length; break;
      default: break;
    }
  }
  return out;
}

export class Engine {
  constructor(kind) {
    this.kind = kind;
    this.listeners = new Set();
    this.queue = Promise.resolve();
    this.worker = new Worker(new URL(`./engine/${ENGINES[kind].file}`, import.meta.url));
    this.worker.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : String(e.data ?? '');
      for (const fn of [...this.listeners]) fn(line);
    };
    this.failed = new Promise((_, reject) => {
      this.worker.onerror = (e) => reject(new Error(e.message || 'The engine failed to load.'));
    });
    this.failed.catch(() => {});
  }

  send(cmd) { this.worker.postMessage(cmd); }

  waitFor(test, timeoutMs = 120000) {
    return Promise.race([this.failed, new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.listeners.delete(fn); reject(new Error('The engine stopped responding.')); }, timeoutMs);
      const fn = (line) => {
        if (test(line)) { clearTimeout(timer); this.listeners.delete(fn); resolve(line); }
      };
      this.listeners.add(fn);
    })]);
  }

  async init({ threads = 1, hash = 64, multipv = 2 } = {}) {
    let name = '';
    const grab = (l) => { if (l.startsWith('id name ')) name = l.slice(8); };
    this.listeners.add(grab);
    this.send('uci');
    await this.waitFor((l) => l === 'uciok', 180000); // the full network takes a while to compile
    this.listeners.delete(grab);
    this.name = name;
    if (ENGINES[this.kind].threads) this.send(`setoption name Threads value ${threads}`);
    this.send(`setoption name Hash value ${hash}`);
    this.send(`setoption name MultiPV value ${multipv}`);
    this.send('ucinewgame');
    this.send('isready');
    await this.waitFor((l) => l === 'readyok', 180000);
    return name;
  }

  // Analyses the position reached from startFen after `moves` (UCI strings), so the engine
  // also knows about repetitions. Resolves with the deepest complete set of lines.
  analyze(opts) {
    // One search at a time: queue behind whatever is running.
    const run = this.queue.then(() => this.#search(opts));
    this.queue = run.catch(() => {});
    return run;
  }

  async #search({ startFen, moves, depth, movetime, onUpdate }) {
    const lines = [];
    let lastDepth = 0;
    const fn = (l) => {
      if (!l.startsWith('info ') || !l.includes(' pv ')) return;
      const info = parseInfo(l);
      if (info.bound || !info.score || !info.pv?.length) return;
      const k = (info.multipv || 1) - 1;
      lines[k] = { score: info.score, pv: info.pv, depth: info.depth };
      if (k === 0) lastDepth = info.depth;
      onUpdate?.(info);
    };
    this.listeners.add(fn);
    this.send(`position fen ${startFen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`);
    this.send(`go depth ${depth}${movetime ? ` movetime ${movetime}` : ''}`);
    try {
      await this.waitFor((l) => l.startsWith('bestmove'), (movetime || 60000) + 60000);
    } finally {
      this.listeners.delete(fn);
    }
    // Keep only lines searched to (nearly) the final depth so they are comparable.
    const good = lines.filter((x) => x && x.depth >= lastDepth - 1);
    return { lines: good.length ? good : lines.filter(Boolean), depth: lastDepth };
  }

  stop() { this.send('stop'); }

  terminate() {
    try { this.send('quit'); } catch { /* already gone */ }
    this.worker.terminate();
  }
}
