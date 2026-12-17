// Run once from Extensions > Apps Script in the destination spreadsheet.
const TAB = 'MatchScores';
const HEADERS = ['Time', 'Player', 'Name', 'Score ID', 'Percent'];
const CACHE_KEY = 'ranking_players_v1';
const CACHE_TTL = 45; // seconds
const ARCHIVE_ROWS = 20000;
const MAX_WRITES_PER_MIN = 12;
const BAYES_PRIOR_ROUNDS = 10;
const BAYES_PRIOR_AVG = 85;

function bayesScore(total, count) {
  return (total + BAYES_PRIOR_ROUNDS * BAYES_PRIOR_AVG) / (count + BAYES_PRIOR_ROUNDS);
}

const PLAYER_HEAD = ['Player', 'Name', 'Total', 'Rounds', 'LastEvent'];
const ARCHIVE_PREFIX = 'MatchScores_archive_';

function checkedTab(book, name, header) {
  const tab = book.getSheetByName(name) || book.insertSheet(name);
  if (!tab.getLastRow()) tab.appendRow(header);
  const actual = tab.getRange(1, 1, 1, header.length).getValues()[0];
  // The legacy reader always skipped row 1. Some live logs have a score there
  // instead of headings. Preserve its old contribution (zero) and reserve its ID.
  const legacyFirst = name === TAB && /^[A-Za-z0-9_-]{43}$/.test(actual[1]) &&
    /^r_[a-f0-9]{32}$/.test(actual[3]) && Number.isInteger(actual[4]);
  if (!legacyFirst && !header.every((v, i) => actual[i] === v)) throw Error('Unexpected columns: ' + name);
  return tab;
}

function writeRows(tab, first, rows) {
  const extra = first + rows.length - 1 - tab.getMaxRows();
  if (extra > 0) tab.insertRowsAfter(tab.getMaxRows(), extra);
  tab.getRange(first, 1, rows.length, rows[0].length).setValues(rows);
}

function openLedger(book) {
  const archives = book.getSheets().map(tab => ({
    tab, match: /^MatchScores_archive_(\d+)$/.exec(tab.getName())
  })).filter(a => a.match).map(a => ({tab:a.tab, end:Number(a.match[1])}))
    .sort((a,b) => a.end - b.end);
  const base = archives.length ? archives[archives.length - 1].end : 0;
  const active = checkedTab(book, TAB, HEADERS);
  return {archives, base, active, end:base + active.getLastRow() - 1};
}

function readPlayers(tab) {
  const players = new Map();
  tab.getDataRange().getValues().slice(1).forEach(([key, name, total, rounds, last], i) => {
    if (!key || players.has(key) || !Number.isInteger(total) || !Number.isInteger(rounds) ||
        !Number.isInteger(last)) throw Error('Invalid Players row ' + (i + 2));
    players.set(key, {key, name, total, rounds, last, row:i + 2});
  });
  return players;
}

// Each Players row carries its last applied event. Replaying a partly saved batch is safe.
function applyEvents(players, rows, offset) {
  const dirty = new Set();
  rows.forEach(([, key, name, id, pct], i) => {
    const seq = offset + i + 1;
    if (!key || typeof name !== 'string' || (id && (!Number.isInteger(pct) || pct < 0 || pct > 100))) {
      throw Error('Invalid score history at event ' + seq);
    }
    let p = players.get(key);
    if (!p) {
      p = {key, total:0, rounds:0, last:0, row:players.size + 2};
      players.set(key, p);
    }
    if (p.last >= seq) return;
    p.name = '\u200B' + name.replace(/^\u200B/, '');
    if (id) { p.total += pct; p.rounds++; }
    p.last = seq;
    dirty.add(p);
  });
  return [...dirty].sort((a,b) => a.row - b.row);
}

function savePlayers(tab, dirty) {
  for (let i = 0; i < dirty.length;) {
    const first = dirty[i].row;
    const rows = [];
    do {
      const p = dirty[i++];
      rows.push([p.key, p.name, p.total, p.rounds, p.last]);
    } while (i < dirty.length && dirty[i].row === first + rows.length);
    writeRows(tab, first, rows);
  }
}

function catchUp(ledger, tab, players, props) {
  let cursor = Number(props.getProperty('playersCursor') || 0);
  if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > ledger.end ||
      (cursor && players.size === 0)) throw Error('Players/history checkpoint mismatch');
  let start = 0;
  for (const part of [...ledger.archives, {tab:ledger.active, end:ledger.end}]) {
    while (cursor < part.end) {
      const n = Math.min(2000, part.end - cursor);
      const rows = part.tab.getRange(cursor - start + 2, 1, n, HEADERS.length).getValues();
      savePlayers(tab, applyEvents(players, rows, cursor));
      SpreadsheetApp.flush();
      cursor += n;
      props.setProperty('playersCursor', String(cursor));
    }
    start = part.end;
  }
}

// Search just the score-ID column. Verify the owner because different players may share a round ID.
function submittedIds(ledger, key, scores) {
  const seen = new Set();
  if (!scores.length) return seen;
  const pattern = '^(' + scores.map(s => 'r_' + s.id).join('|') + ')$';
  for (const tab of [ledger.active, ...ledger.archives.map(a => a.tab)]) {
    const n = tab.getLastRow();
    const hits = tab.getRange(1, 4, n, 1).createTextFinder(pattern)
      .useRegularExpression(true).matchEntireCell(true).findAll();
    for (const hit of hits) {
      const [owner,,id] = tab.getRange(hit.getRow(), 2, 1, 3).getValues()[0];
      if (owner === key) seen.add(id);
    }
  }
  return seen;
}

function setupRanking() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const existingId = props.getProperty('rankingBook');
    if (existingId && existingId !== book.getId()) throw Error('This script is already bound to another leaderboard');
    const ledger = openLedger(book);
    const tab = checkedTab(book, 'Players', PLAYER_HEAD);
    const players = readPlayers(tab);
    catchUp(ledger, tab, players, props);
    // Full reconciliation on manual setup only. Compare each player, including name-only rows.
    const expected = new Map();
    let offset = 0;
    for (const log of [...ledger.archives.map(a => a.tab), ledger.active]) {
      for (let row = 2, end = log.getLastRow(); row <= end; row += 2000) {
        const n = Math.min(2000, end - row + 1);
        applyEvents(expected, log.getRange(row, 1, n, HEADERS.length).getValues(), offset);
        offset += n;
      }
    }
    const stored = readPlayers(tab);
    if (stored.size !== expected.size || [...expected.values()].some(p => {
      const actual = stored.get(p.key);
      return !actual || actual.total !== p.total || actual.rounds !== p.rounds ||
        actual.name !== p.name || actual.last !== p.last;
    })) throw Error('Players does not match score history');
    props.setProperty('rankingBook', book.getId());
    CacheService.getScriptCache().remove(CACHE_KEY);
    console.log('Verified ' + stored.size + ' players against ' + offset + ' history rows.');
  } finally {
    lock.releaseLock();
  }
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
    const payload = JSON.stringify(ranked);
    if (payload.length > 95000) { cache.remove(CACHE_KEY); return; }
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
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    if (isWrite) {
      const now = Date.now();
      const rlKey = 'rl_' + mine + '_' + Math.floor(now / 60000);
      const hits = Number(cache.get(rlKey) || 0);
      const retryAfter = 60 - Math.floor((now % 60000) / 1000);
      if (hits >= MAX_WRITES_PER_MIN) return rankingReply({ error: 'Too many requests', retryAfter });
      cache.put(rlKey, String(hits + 1), retryAfter);
    }
    const bookId = PropertiesService.getScriptProperties().getProperty('rankingBook');
    if (!bookId) throw Error('Missing rankingBook property; run setupRanking()');
    const book = SpreadsheetApp.openById(bookId);
    const props = PropertiesService.getScriptProperties();
    const ledger = openLedger(book);
    const tab = checkedTab(book, 'Players', PLAYER_HEAD);
    const players = readPlayers(tab);
    catchUp(ledger, tab, players, props);
    if (isWrite) {
      const seen = submittedIds(ledger, mine, data.scores);
      const additions = [];
      const name = '\u200B' + data.name;
      for (const score of data.scores) {
        const id = 'r_' + score.id;
        if (seen.has(id)) continue;
        seen.add(id);
        additions.push([new Date(), mine, name, id, score.pct]);
      }
      if (!additions.length && players.get(mine)?.name !== name) {
        additions.push([new Date(), mine, name, '', '']);
      }
      if (additions.length) {
        if (ledger.active.getLastRow() - 1 + additions.length > ARCHIVE_ROWS) {
          ledger.active.setName(ARCHIVE_PREFIX + ledger.end);
          SpreadsheetApp.flush();
          ledger.archives.push({tab:ledger.active, end:ledger.end});
          ledger.base = ledger.end;
          ledger.active = checkedTab(book, TAB, HEADERS);
        }
        writeRows(ledger.active, ledger.active.getLastRow() + 1, additions);
        SpreadsheetApp.flush();
        ledger.end += additions.length;
        catchUp(ledger, tab, players, props);
      }
    }
    const ranked = [...players.values()]
      .filter(p => p.rounds >= 3)
      .map(p => ({ k:p.key, n:p.name.replace(/^\u200B/, ''), s:bayesScore(p.total, p.rounds), a:p.total / p.rounds, r:p.rounds }))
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
