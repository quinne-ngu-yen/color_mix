// Run once from Extensions > Apps Script in the destination spreadsheet.
const TAB = 'MatchScores';
const HEADERS = ['Time', 'Player', 'Name', 'Score ID', 'Percent'];

function setupRanking() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const tab = book.getSheetByName(TAB) || book.insertSheet(TAB);
  if (!tab.getLastRow()) tab.appendRow(HEADERS);
  const headers = tab.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (!HEADERS.every((name, i) => headers[i] === name)) throw Error('MatchScores has different columns');
  PropertiesService.getScriptProperties().setProperty('rankingBook', book.getId());
}

function rankingReply(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return serveRanking(null);
}

function doPost(e) {
  try {
    if (!e.postData || e.postData.contents.length > 12000) throw Error();
    const data = JSON.parse(e.postData.contents);
    const idPattern = /^[a-f0-9]{32}$/;
    if (!data || typeof data.token !== 'string' || !idPattern.test(data.token) ||
        typeof data.name !== 'string' || [...data.name].length > 10 ||
        /[\p{Cc}\p{Cf}]/u.test(data.name) || !Array.isArray(data.scores) || data.scores.length > 64 ||
        !data.scores.every(s => s && typeof s.id === 'string' && idPattern.test(s.id) &&
          Number.isInteger(s.pct) && s.pct >= 0 && s.pct <= 100)) throw Error();
    data.name = data.name.trim();
    if (!data.name && data.scores.length) throw Error();
    return serveRanking(data);
  } catch (_) {
    return rankingReply({error: 'Invalid request'});
  }
}

function serveRanking(data) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('rankingBook'));
    const tab = book.getSheetByName(TAB);
    const rows = tab.getDataRange().getValues().slice(1);
    const players = new Map();
    const mine = data && Utilities.base64EncodeWebSafe(Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256, data.token)).replace(/=+$/, '');
    const seen = new Set();
    function count(row) {
      const [, player, storedName, id, pct] = row;
      const entry = players.get(player) || {name: '', total: 0, count: 0};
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
    if (data && data.name) {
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
        tab.getRange(tab.getLastRow() + 1, 1, additions.length, HEADERS.length).setValues(additions);
        SpreadsheetApp.flush();
      }
    }
    const ranked = Array.from(players.entries()).filter(([, p]) => p.count >= 3)
      .sort(([a, p], [b, q]) => q.total / q.count - p.total / p.count || q.count - p.count || a.localeCompare(b))
      .map(([key, p], i) => ({rank: i + 1, name: p.name, avg: p.total / p.count, rounds: p.count, me: key === mine}));
    return rankingReply({items: ranked.slice(0, 50), me: ranked.find(p => p.me) || null,
      ack: data ? data.scores.map(s => s.id) : []});
  } catch (_) {
    return rankingReply({error: 'Ranking unavailable'});
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
