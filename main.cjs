// Electron main process: serves the app from app:// with cross-origin isolation (so the
// multi-threaded Stockfish build can use SharedArrayBuffer), and does network requests for
// the renderer.
const { app, BrowserWindow, protocol, ipcMain, clipboard, shell, Menu, powerSaveBlocker } = require('electron');
const path = require('node:path');

// Self-test runs keep their data apart from the real app's.
if (process.env.FGR_SELFTEST) {
  app.setPath('userData', path.join(process.env.FGR_SELFTEST, 'userdata'));
  if (process.platform === 'darwin') app.setActivationPolicy('accessory'); // no Dock icon, never activates
}
const fs = require('node:fs/promises');

const WEB = path.join(__dirname, 'web');
const ALLOWED_HOSTS = new Set(['api.chess.com', 'lichess.org']);
const UA = `FreeGameReview/${app.getVersion()} (desktop app; Stockfish 19)`;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};

protocol.registerSchemesAsPrivileged([{
  scheme: 'app',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}]);

function serveApp() {
  protocol.handle('app', async (req) => {
    const { pathname } = new URL(req.url);
    const rel = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
    const file = path.normalize(path.join(WEB, rel));
    if (!file.startsWith(WEB + path.sep)) return new Response('Forbidden', { status: 403 });
    try {
      const body = await fs.readFile(file);
      return new Response(body, {
        headers: {
          'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
          'Cross-Origin-Opener-Policy': 'same-origin',
          'Cross-Origin-Embedder-Policy': 'require-corp',
          'Cross-Origin-Resource-Policy': 'same-origin',
          'Cache-Control': 'no-cache',
        },
      });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

// GET requests on behalf of the page, limited to the two game sources.
ipcMain.handle('net:get', async (_e, url, accept) => {
  let u;
  try { u = new URL(url); } catch { return { error: 'Bad URL' }; }
  if (u.protocol !== 'https:' || !ALLOWED_HOSTS.has(u.hostname)) return { error: 'Host not allowed' };
  try {
    const res = await fetch(u, { headers: { 'User-Agent': UA, Accept: accept || 'application/json' } });
    return { status: res.status, text: await res.text() };
  } catch (err) {
    return { error: err.message || 'Network error' };
  }
});
// While a game is being analysed, keep macOS from napping the app when its window is hidden
// (App Nap moves the engine to slow cores). Released as soon as the analysis ends.
let busyBlocker = null;
ipcMain.on('power:busy', (_e, on) => {
  if (on && busyBlocker === null) busyBlocker = powerSaveBlocker.start('prevent-app-suspension');
  else if (!on && busyBlocker !== null) { powerSaveBlocker.stop(busyBlocker); busyBlocker = null; }
});
ipcMain.handle('clipboard:read', async () => String((await clipboard.readText()) || '').slice(0, 100000));

function createWindow() {
  const win = new BrowserWindow({
    width: 1380, height: 900, minWidth: 1020, minHeight: 680,
    backgroundColor: '#171614',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 17 },
    title: 'Free Game Review',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  // Self-test windows stay hidden: they must never appear on screen or take keyboard focus.
  win.once('ready-to-show', () => { if (!process.env.FGR_SELFTEST) win.show(); });
  // Links to other sites open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
  });
  win.loadURL('app://local/index.html');
  return win;
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ]));
}

app.whenReady().then(async () => {
  serveApp();
  buildMenu();
  const win = createWindow();
  if (process.env.FGR_SELFTEST) require('./tools/selftest.cjs')(win, app);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
