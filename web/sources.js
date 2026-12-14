// Where games come from: the official chess.com Published-Data API, lichess's export API,
// or a pasted PGN. Only finished games are accepted.

const API = 'https://api.chess.com/pub';

// In the desktop app, requests go through the main process (an honest app User-Agent and no
// CORS). In a plain browser they use fetch().
async function httpGet(url, accept) {
  if (globalThis.native?.get) {
    const r = await globalThis.native.get(url, accept);
    if (r.error) throw new TypeError(r.error);
    return { status: r.status, ok: r.status >= 200 && r.status < 300, text: async () => r.text, json: async () => JSON.parse(r.text) };
  }
  return fetch(url, accept ? { headers: { Accept: accept } } : undefined);
}

async function getJson(url) {
  let res;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await httpGet(url);
      break;
    } catch (err) {
      console.warn('chess.com request failed:', url, err.message);
      if (attempt >= 1) throw new Error(`Could not reach chess.com (${err.message}). Check your connection and try again.`);
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  if (res.status === 404) return null;
  if (res.status === 429) throw new Error('chess.com is rate-limiting requests. Wait a minute and try again.');
  if (res.status === 403) throw new Error('chess.com refused the request. Wait a moment and try again, or paste the PGN instead.');
  if (!res.ok) throw new Error(`chess.com returned an error (${res.status}).`);
  return res.json();
}

async function archives(user) {
  const data = await getJson(`${API}/player/${encodeURIComponent(user.toLowerCase())}/games/archives`);
  if (!data) throw new Error(`No chess.com player named "${user}".`);
  return data.archives || [];
}

// Most recent finished games for a player, newest first.
export async function recentChessComGames(user, want = 40) {
  const list = await archives(user);
  const games = [];
  for (let i = list.length - 1; i >= 0 && games.length < want && list.length - i <= 3; i--) {
    const month = await getJson(list[i]);
    games.push(...(month?.games || []).reverse());
  }
  return games.slice(0, want);
}

// A chess.com game page links to /game/live/<id>, /game/daily/<id> or /game/<id>; the id can
// be numeric or a UUID. Finds that game by searching the players' monthly archives (which
// only ever contain finished games).
export async function findChessComGame(id, users, onStatus) {
  const tried = new Set();
  for (const user of users) {
    const u = user.toLowerCase();
    if (!u || tried.has(u)) continue;
    tried.add(u);
    onStatus?.(`Looking through ${user}'s games…`);
    let list;
    try {
      list = await archives(user);
    } catch (err) {
      if (/refused|rate-limiting|reach/.test(err.message)) throw err;
      continue; // unknown username: try the next one
    }
    for (let i = list.length - 1; i >= 0 && list.length - i <= 6; i--) {
      const month = await getJson(list[i]);
      const hit = (month?.games || []).find((g) => g.uuid === id || g.url?.split('/').pop() === id);
      if (hit) return hit;
    }
  }
  return null;
}

export function chessComToPgn(g) {
  if (g.rules && g.rules !== 'chess') throw new Error(`${g.rules} games are not supported, only standard chess.`);
  return g.pgn;
}

export function parseGameUrl(text) {
  const s = text.trim();
  let m = s.match(/chess\.com\/(?:analysis\/)?(?:game\/(?:live|daily)\/|(?:live|daily)\/game\/|game\/)([0-9a-f-]{6,})/i);
  if (m) return { site: 'chesscom', id: m[1] };
  m = s.match(/lichess\.org\/(?:game\/(?:export\/)?)?([A-Za-z0-9]{8})(?![A-Za-z0-9]{5})/);
  if (m) return { site: 'lichess', id: m[1] };
  return null;
}

export async function fetchLichessGame(id) {
  let res;
  try {
    res = await httpGet(`https://lichess.org/game/export/${id}?clocks=true&evals=false&opening=true`, 'application/x-chess-pgn');
  } catch {
    throw new Error('Could not reach lichess.org.');
  }
  if (res.status === 404) throw new Error('That lichess game does not exist.');
  if (!res.ok) throw new Error(`lichess returned an error (${res.status}).`);
  return res.text();
}

// Engine help is for finished games only.
export function assertFinished(pgn) {
  const header = pgn.match(/\[Result\s+"([^"]*)"\]/)?.[1];
  const lastToken = pgn.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').trim().split(/\s+/).pop();
  if (header === '*' || (!header && lastToken === '*')) {
    throw new Error('This game is still in progress. Reviews are only available once a game has finished.');
  }
}
