// Drives the real app window through its main features and saves screenshots.
// Run: FGR_SELFTEST=/some/dir npx electron .
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function selftest(win, app) {
  const out = process.env.FGR_SELFTEST;
  fs.mkdirSync(out, { recursive: true });
  const logFile = path.join(out, 'log.txt');
  fs.writeFileSync(logFile, '');
  const log = (...a) => fs.appendFileSync(logFile, a.join(' ') + '\n');
  const wc = win.webContents;
  wc.on('console-message', (e) => log('[console]', e.message));
  const js = (code) => wc.executeJavaScript(code, true);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => fs.writeFileSync(path.join(out, `${name}.png`), (await wc.capturePage()).toPNG());
  const until = async (code, timeout = 180000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) { if (await js(code)) return true; await wait(400); }
    return false;
  };
  // Click a square on a chessground board (click-click move).
  const square = async (boardSel, sq, orientation = 'white') => {
    const r = await js(`(() => { const b = document.querySelector('${boardSel} cg-board').getBoundingClientRect(); return [b.left, b.top, b.width]; })()`);
    const f = sq.charCodeAt(0) - 97;
    const rank = Number(sq[1]);
    const s = r[2] / 8;
    const col = orientation === 'white' ? f : 7 - f;
    const row = orientation === 'white' ? 8 - rank : rank - 1;
    const x = Math.round(r[0] + (col + 0.5) * s);
    const y = Math.round(r[1] + (row + 0.5) * s);
    wc.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
    await wait(40);
    wc.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 });
    await wait(120);
  };
  const move = async (from, to, o) => { await square('#tboard', from, o); await square('#tboard', to, o); await wait(300); };
  const text = (sel) => js(`document.querySelector('${sel}')?.innerText || ''`);

  if (process.env.FGR_BENCH) {
    await until('document.readyState === "complete" && !!document.querySelector("#paste-input")', 20000);
    for (const nap of ['blocker-off', 'blocker-on']) {
      const r = await js(`(async () => {
        const c = await import('./common.js');
        native.setBusy(${nap === 'blocker-on'});
        const { engine, kind } = await c.getReviewEngine();
        let nps = 0;
        const res = await engine.analyze({ startFen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', moves: [], depth: 60, movetime: 8000, onUpdate: (i) => { if (i.nps) nps = i.nps; } });
        native.setBusy(false);
        return { kind, threads: c.settings.threads, depth: res.depth, mnps: +(nps / 1e6).toFixed(2) };
      })()`);
      log('bench', nap, JSON.stringify(r));
    }
    app.quit();
    return;
  }
  try {
    await until('document.readyState === "complete" && !!document.querySelector("#paste-input")', 20000);
    await wait(800);
    log('window visible:', win.isVisible(), 'focused:', win.isFocused());
    log('isolated:', await js('crossOriginIsolated'), 'native:', await js('typeof native'));
    await shot('1-home');

    await js(`location.hash = '#/openings'`);
    await wait(1200);
    await shot('2-openings');

    await js(`location.hash = '#/openings/italian'`);
    await wait(800);
    for (let i = 0; i < 9; i++) { await js(`document.querySelector('#l-next').click()`); await wait(120); }
    await wait(400);
    await shot('3-learn');
    log('learn coach:', (await text('#coach')).replace(/\n+/g, ' | '));

    await js(`document.querySelector('.course-side .tab[data-mode="practice"]').click()`);
    await wait(600);
    await move('d2', 'd4');            // wrong on purpose
    await until(`!/Asking Stockfish/.test(document.querySelector('#coach').innerText)`, 20000);
    log('wrong move coach:', (await text('#coach')).replace(/\n+/g, ' | '));
    await shot('4-practice-wrong');
    await move('e2', 'e4');            // correct
    await wait(1400);                  // opponent replies 1...e5
    log('after e4 coach:', (await text('#coach')).replace(/\n+/g, ' | '));
    await move('g1', 'f3');
    await wait(1400);
    await move('f1', 'c4');
    await wait(1400);
    await shot('5-practice-right');
    log('banner:', await text('#trainer-banner'));

    // Black course: board is flipped and White moves first.
    await js(`location.hash = '#/openings/caro'`);
    await wait(600);
    await js(`document.querySelector('.course-side .tab[data-mode="practice"]').click()`);
    await wait(1600);
    await move('c7', 'c6', 'black');
    await wait(1400);
    log('caro coach:', (await text('#coach')).replace(/\n+/g, ' | '));
    await shot('6-practice-black');

    // Review: lichess link (network through the main process)
    await js(`location.hash = '#/review'`);
    await wait(500);
    await js(`(() => { const t = document.querySelector('#paste-input'); t.value = 'https://lichess.org/OlEIGi2e'; document.querySelector('#paste-form').requestSubmit(); })()`);
    const ok = await until(`document.querySelector('#progress-label')?.textContent === 'Review complete' || /error|Couldn|failed/i.test(document.querySelector('#home-status')?.textContent || '')`, 240000);
    log('lichess review:', ok, await text('#progress-detail'), '|', await text('#home-status'));
    await js(`document.querySelector('#nav-key-next').click()`);
    await wait(500);
    await shot('7-review');
    log('summary:', (await text('#summary')).replace(/\n+/g, ' '));

    // chess.com: username form (lists recent games), then a pasted game link
    await js(`location.hash = '#/review'`);
    await wait(500);
    await js(`(() => { document.querySelector('#user-input').value = 'hikaru'; document.querySelector('#user-form').requestSubmit(); })()`);
    const listed = await until(`document.querySelectorAll('#games-list .game-row').length > 0 || !!document.querySelector('#games-list .error')`, 60000);
    log('chess.com games listed:', listed, await js(`document.querySelectorAll('#games-list .game-row').length`), '|', (await text('#games-list .error')));
    await js(`(() => { const t = document.querySelector('#paste-input'); t.value = 'https://www.chess.com/game/live/189581850952'; document.querySelector('#paste-form').requestSubmit(); })()`);
    await until(`location.hash === '#/game' || /error|Couldn|refused/i.test(document.querySelector('#home-status')?.textContent || '')`, 90000);
    log('chess.com lookup:', await js('location.hash'), '|', await text('#home-status'));
    await wait(1500);
    await until(`document.querySelector('#progress-label')?.textContent === 'Review complete'`, 240000);
    log('chess.com review:', await text('#progress-detail'), '|', (await text('#summary')).replace(/\n+/g, ' '));
    // Reopen from history: should be instant from the saved analysis
    await js(`location.hash = '#/review'`);
    await wait(600);
    await js(`document.querySelector('#history-list .history-row')?.click()`);
    await wait(1500);
    log('history reopen:', await text('#progress-detail'));
    await js(`location.hash = '#/review'`);
    await wait(500);
    await js(`(() => { const t = document.querySelector('#paste-input'); t.value = '1. e4 e5 2. Nf3 *'; document.querySelector('#paste-form').requestSubmit(); })()`);
    await wait(400);
    log('unfinished pgn:', await js('location.hash'), '|', await text('#home-status'));
    await js(`location.hash = '#/review'`);
    await wait(800);
    await shot('8-home-history');
  } catch (err) {
    log('ERROR', err.stack || err);
  }
  app.quit();
};
