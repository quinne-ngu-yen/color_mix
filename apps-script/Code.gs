// Run once from Extensions > Apps Script in the destination spreadsheet.
const TAB = 'MatchScores';
const HEADERS = ['Time', 'Player', 'Name', 'Score ID', 'Percent'];
const CACHE_KEY = 'ranking_v2';
const CACHE_TTL = 45; // seconds
const MAX_ROWS = 20000;
const MAX_WRITES_PER_MIN = 12;
const BAYES_PRIOR_ROUNDS = 10;
const BAYES_PRIOR_AVG = 85;

function bayesScore(total, count) {
  return (total + BAYES_PRIOR_ROUNDS * BAYES_PRIOR_AVG) / (count + BAYES_PRIOR_ROUNDS);
}

function setupRanking() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const tab = book.getSheetByName(TAB) || book.insertSheet(TAB);
  if (!tab.getLastRow()) tab.appendRow(HEADERS);
  const headers = tab.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (!HEADERS.every((name, i) => headers[i] === name)) throw Error('MatchScores has different columns');
  PropertiesService.getScriptProperties().setProperty('rankingBook', book.getId());
  CacheService.getScriptCache().remove(CACHE_KEY);
}

function rankingReply(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function hashToken(token) {
  return Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)
  ).replace(/=+$/, '');
}

function formatRanking(ranked, mine, ack) {
  const toItem = (p, i) => ({ rank: i + 1, name: p.n, score: p.s, avg: p.a, rounds: p.r, me: p.k === mine });
  const items = ranked.slice(0, 50).map(toItem);
  const meIdx = mine ? ranked.findIndex(p => p.k === mine) : -1;
  const me = meIdx >= 0 ? toItem(ranked[meIdx], meIdx) : null;
  return { items, me, ack };
}

function cacheRanking(cache, ranked) {
  try {
    let payload = JSON.stringify(ranked);
    if (payload.length > 95000) payload = JSON.stringify(ranked.slice(0, 50));
    cache.put(CACHE_KEY, payload, CACHE_TTL);
  } catch (err) {
    console.error('cacheRanking failed:', err);
  }
}

function doGet() {
  return serveRanking(null);
}

function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 12000) throw Error('Payload missing or too large');
    const data = JSON.parse(e.postData.contents);
    const idPattern = /^[a-f0-9]{32}$/;
    if (!data || typeof data.token !== 'string' || !idPattern.test(data.token) ||
        typeof data.name !== 'string' || [...data.name].length > 10 ||
        /[\p{Cc}\p{Cf}]/u.test(data.name) || !Array.isArray(data.scores) || data.scores.length > 64 ||
        !data.scores.every(s => s && typeof s.id === 'string' && idPattern.test(s.id) &&
          Number.isInteger(s.pct) && s.pct >= 0 && s.pct <= 100)) throw Error('Malformed payload');
    data.name = data.name.trim();
    if (!data.name && data.scores.length) throw Error('Scores require player name');
    return serveRanking(data);
  } catch (err) {
    console.error('doPost rejected:', err);
    return rankingReply({ error: 'Invalid request' });
  }
}

function serveRanking(data) {
  const isWrite = Boolean(data && data.name);
  const mine = data ? hashToken(data.token) : null;
  const cache = CacheService.getScriptCache();

  // Read-only path: serve from CacheService without acquiring the global write lock.
  if (!isWrite) {
    try {
      const cached = cache.get(CACHE_KEY);
      if (cached) {
        return rankingReply(formatRanking(JSON.parse(cached), mine, []));
      }
    } catch (err) {
      console.error('cache read failed:', err);
    }
  } else {
    // Per-token write rate limit (60s window in script cache).
    try {
      const rlKey = 'rl_' + mine;
      const hits = Number(cache.get(rlKey) || 0) + 1;
      if (hits > MAX_WRITES_PER_MIN) return rankingReply({ error: 'Too many requests' });
      cache.put(rlKey, String(hits), 60);
    } catch (err) {
      console.error('rate limit check failed:', err);
    }
  }

  const lock = isWrite ? LockService.getScriptLock() : null;
  try {
    if (lock) lock.waitLock(10000);
    const bookId = PropertiesService.getScriptProperties().getProperty('rankingBook');
    if (!bookId) throw Error('Missing rankingBook property; run setupRanking()');
    const book = SpreadsheetApp.openById(bookId);
    const tab = book.getSheetByName(TAB);
    if (!tab) throw Error('Missing sheet tab: ' + TAB);
    const rows = tab.getDataRange().getValues().slice(1);
    const players = new Map();
    const seen = new Set();
    function count(row) {
      const [, player, storedName, id, pct] = row;
      const entry = players.get(player) || { name: '', total: 0, count: 0 };
      // A literal text prefix keeps numeric and formula-like names as text in Sheets.
      entry.name = String(storedName).replace(/^\u200B/, '');
      if (id) {
        entry.count++;
        entry.total += pct;
        if (player === mine) seen.add(id);
      }
      players.set(player, entry);
    }
    rows.forEach(count);
    if (isWrite) {
      const additions = [];
      const add = (id, pct) => {
        const row = [new Date(), mine, '\u200B' + data.name, id, pct];
        additions.push(row);
        count(row);
      };
      for (const score of data.scores) {
        const id = 'r_' + score.id;
        if (!seen.has(id)) add(id, score.pct);
      }
      if (players.get(mine)?.name !== data.name) add('', '');
      if (additions.length) {
        if (rows.length + additions.length > MAX_ROWS) {
          return rankingReply({ error: 'Leaderboard full' });
        }
        tab.getRange(tab.getLastRow() + 1, 1, additions.length, HEADERS.length).setValues(additions);
        SpreadsheetApp.flush();
      }
    }
    const ranked = Array.from(players.entries())
      .filter(([, p]) => p.count >= 3)
      .map(([k, p]) => ({ k, n: p.name, s: bayesScore(p.total, p.count), a: p.total / p.count, r: p.count }))
      .sort((p, q) => q.s - p.s || q.a - p.a || q.r - p.r || p.k.localeCompare(q.k));
    cacheRanking(cache, ranked);
    return rankingReply(formatRanking(ranked, mine, data ? data.scores.map(s => s.id) : []));
  } catch (err) {
    console.error('serveRanking failed:', err);
    return rankingReply({ error: 'Ranking unavailable' });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}
