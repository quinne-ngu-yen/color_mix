#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = __dirname;
let passed = 0;
let failed = 0;

function test(name, fn) {
  const t0 = Date.now();
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name} (${Date.now() - t0}ms)`);
  } catch (err) {
    failed++;
    console.error(`  FAIL  ${name}\n        ${err && err.stack ? err.stack : err}`);
  }
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function createSandbox(extra = {}) {
  const mem = new Map();
  const localStorage = {
    getItem(k) { return mem.has(k) ? mem.get(k) : null; },
    setItem(k, v) { mem.set(k, String(v)); },
    removeItem(k) { mem.delete(k); },
    clear() { mem.clear(); }
  };
  const ctx = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    Error,
    Promise,
    Uint8Array,
    Uint8ClampedArray,
    Int32Array,
    Float32Array,
    Float64Array,
    TextEncoder,
    TextDecoder,
    URL,
    URLSearchParams,
    btoa,
    atob,
    setTimeout,
    clearTimeout,
    localStorage,
    navigator: { language: "vi-VN", onLine: false },
    location: { protocol: "file:", href: "file:///match.html" },
    performance: { now: () => Date.now() },
    crypto: {
      randomUUID: () => "id-" + Math.random().toString(36).slice(2, 10),
      getRandomValues: (arr) => {
        for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
        return arr;
      }
    },
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ getContext: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {} } })
    },
    ...extra
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  ctx.window.addEventListener = ctx.window.addEventListener || (() => {});
  return vm.createContext(ctx);
}

function loadScripts(ctx, files) {
  for (const rel of files) {
    const code = read(rel);
    new vm.Script(code, { filename: rel }).runInContext(ctx);
  }
  return ctx.window.CM;
}

function buildOrig9(CM) {
  return CM.BASE_PAINTS.map((p) => {
    const rgb = CM.hex2rgb(p.hex);
    return { ...p, rgb, abs: CM.rgbToAbsorbance(rgb) };
  });
}

console.log("\nColor Mix Test Suite\n");

// 1. Static asset & CM symbol integrity
test("HTML pages have zero inline scripts/styles, zero module scripts, and all assets exist", () => {
  for (const page of ["index.html", "match.html", "merge.html"]) {
    const html = read(page);
    assert.ok(!/<style[\s>]/i.test(html), `${page} should not have inline <style>`);
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), `${page} should not have inline <script>`);
    assert.ok(!/type=["']module["']/i.test(html), `${page} should not use type="module"`);
    assert.ok(/<body[^>]*\bclass=["'][^"']*\bcm-loading\b/.test(html), `${page} should start with cm-loading`);

    const refs = [...html.matchAll(/(?:href|src)="(\.\/[^"?#]+)/g)].map((m) => m[1]);
    assert.ok(refs.length >= 6, `${page} should reference split CSS/JS files`);
    for (const ref of refs) {
      const full = path.join(ROOT, ref);
      assert.ok(fs.existsSync(full), `Missing asset referenced by ${page}: ${ref}`);
    }
  }
});

test("All JS files and Apps Script pass syntax check and CM imports match exports", () => {
  const jsFiles = fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js")).sort();
  assert.ok(jsFiles.length >= 10, "Expected at least 10 JS files");
  for (const f of jsFiles) {
    new vm.Script(read(path.join("js", f)), { filename: f });
  }
  new vm.Script(read("apps-script/Code.gs"), { filename: "apps-script/Code.gs" });

  // Verify no leftover cm_mstats or #rankSummary
  assert.ok(!read("js/match.js").includes("cm_mstats"), "Duplicate cm_mstats storage should be removed");
  assert.ok(!read("js/match-logic.js").includes("rankSummary"), "Dead #rankSummary lookup should be removed");

  // Check CM import/export order per HTML page
  for (const page of ["index.html", "match.html", "merge.html"]) {
    const html = read(page);
    const scripts = [...html.matchAll(/<script\s+src="\.\/([^"?#]+)(?:\?[^"]*)?"/g)].map((m) => m[1]);
    const vers = [...html.matchAll(/(?:href|src)="\.\/(?:css|js)\/[^"?#]+\?v=([^"]+)"/g)].map((m) => m[1]);
    assert.ok(vers.length >= scripts.length + 3, `${page} should attach ?v= cache-busting tags to all CSS/JS assets`);
    assert.equal(new Set(vers).size, 1, `${page} CSS/JS ?v= tags must all match`);
    const available = new Set();
    for (const rel of scripts) {
      const src = read(rel);
      const imp = src.match(/const\s*\{([\s\S]*?)\}\s*=\s*CM;/);
      if (imp) {
        const names = imp[1].split(",").map((s) => s.trim().split(/\s*:\s*/)[0]).filter(Boolean);
        for (const name of names) {
          assert.ok(available.has(name), `${page} -> ${rel} imports CM.${name} before it is exported`);
        }
      }
      for (const exp of src.matchAll(/Object\.assign\(CM,\s*\{([\s\S]*?)\}\);/g)) {
        const names = exp[1].split(",").map((s) => s.trim().split(/\s*:\s*/)[0]).filter(Boolean);
        for (const name of names) available.add(name);
      }
    }
  }
});

// 2. Color math, recipes & HEX solver
const coreCtx = createSandbox();
const CM = loadScripts(coreCtx, [
  "js/config.js",
  "js/data-colors.js",
  "js/data-i18n.js",
  "js/core.js",
  "js/engine.js",
  "js/modals.js",
  "js/match-data.js",
  "js/match-logic.js",
  "js/match.js"
]);

test("Color mixing, DeltaE scoring, naming, and isPerfectRecipe", () => {
  const paints = buildOrig9(CM);
  const rec = { 0: 1, 2: 2 };
  const rgb = CM.mixColors(rec, paints);
  assert.equal(rgb.length, 3);
  assert.equal(CM.scoreOf(rgb, rgb).pct, 100);
  assert.equal(CM.isPerfectRecipe(rgb, rec, paints), true);
  assert.equal(CM.isPerfectRecipe(rgb, { 0: 1 }, paints), false);
  const nm = CM.nameOf(rgb);
  assert.ok(nm && nm.vi && nm.en, "nameOf should return localized color names");
  assert.ok(CM.SEASONS.includes(CM.seasonOf(rgb)), "seasonOf should return one of the 12 seasons");
});

test("pickPaintsForHex solves achievable HEX to 100% and rejects unachievable HEX quickly", () => {
  const orig9 = buildOrig9(CM);

  const rose = CM.pickPaintsForHex("#E8456B", orig9);
  assert.ok(rose && rose.reach === 100, "#E8456B should solve to 100%");
  const pal = [];
  CM.setPaintHexList(pal, rose.list);
  assert.equal(CM.isPerfectRecipe(CM.hex2rgb("#e8456b"), rose.rec, pal), true);

  assert.equal(CM.pickPaintsForHex("#FF0000", orig9), null, "#FF0000 should return null");

  const t0 = Date.now();
  const neon = CM.pickPaintsForHex("#00FF00", orig9);
  const elapsed = Date.now() - t0;
  assert.equal(neon, null, "#00FF00 is out of gamut and should return null");
  assert.ok(elapsed < 400, `Expected #00FF00 solve under 400ms, got ${elapsed}ms`);
});

test("createTargetGenerator produces valid 100% recipes across all and seasons with bounded depth", () => {
  const orig9 = buildOrig9(CM);
  const paints = buildOrig9(CM);
  const gen = CM.createTargetGenerator(paints);

  for (const season of ["all", "spring", "summer", "autumn", "winter"]) {
    CM.applySeasonPaints(paints, orig9, season);
    gen.invalidateCache();
    const target = gen.generate(1, season);
    assert.ok(target && /^#[0-9A-F]{6}$/.test(target.hex), `Invalid target hex for ${season}`);
    assert.equal(CM.isPerfectRecipe(target.rgb, target.rec, paints), true, `Target for ${season} must be 100% achievable`);
  }
  // Depth bound check: calling at depth 2 must still return a valid target and never recurse infinitely
  const deep = gen.generate(1, "all", 2);
  assert.ok(deep && Array.isArray(deep.rgb));
});

// 3. Pure Match helpers extracted in js/match.js
test("Extracted round generators (Rescue, Restoration, Chain) produce 100% valid recipes", () => {
  const paints = buildOrig9(CM);

  const rescue = CM.generateRescueRound(paints, 3);
  assert.ok(rescue && rescue.initial && rescue.rec);
  const initDrops = Object.values(rescue.initial).reduce((a, b) => a + b, 0);
  const totalDrops = Object.values(rescue.rec).reduce((a, b) => a + b, 0);
  assert.equal(initDrops, 2, "Rescue starts with 2 drops");
  assert.equal(totalDrops, 5, "Rescue target is initial 2 + 3 drops");
  assert.equal(CM.isPerfectRecipe(rescue.rgb, rescue.rec, paints), true);

  for (let scene = 0; scene < 5; scene++) {
    const restoration = CM.createRestorationRound(paints, scene);
    assert.equal(restoration.scene, scene);
    assert.equal(restoration.patches.length, 2, `Scene ${scene} should have 2 patches`);
    assert.equal(CM.isPerfectRecipe(restoration.patches[0].rgb, restoration.patches[0].rec, paints), true);
    assert.equal(CM.isPerfectRecipe(restoration.patches[1].rgb, restoration.patches[1].rec, paints), true);
    assert.equal(CM.isPerfectRecipe(restoration.rgb, restoration.rec, paints), true);
    restoration.step = 1;
    assert.equal(restoration.hex, restoration.patches[1].hex);
  }

  const chain = CM.createChainRound(paints);
  assert.equal(chain.targets.length, 3);
  for (const leg of chain.targets) {
    assert.equal(CM.isPerfectRecipe(leg.rgb, leg.rec, paints), true);
  }
});

test("computeMatchHint handles start, add, perfect, halfAdd, and honest single-drop Rescue hints", () => {
  const paints = buildOrig9(CM);
  const targetRec = { 0: 1, 2: 1 };
  const target = { rgb: CM.mixColors(targetRec, paints), rec: targetRec };

  // Empty dish -> start
  const hStart = CM.computeMatchHint({ target, counts: {}, totalDabs: 0, meanRGB: null, paints, rescue: null, dropsLeft: 0 });
  assert.equal(hStart.type, "start");

  // 1 drop of paint 0 -> should suggest paint 2 reaching 100%
  const hAdd = CM.computeMatchHint({
    target,
    counts: { 0: 1 },
    totalDabs: 1,
    meanRGB: paints[0].rgb,
    paints,
    rescue: null,
    dropsLeft: 0
  });
  assert.equal(hAdd.type, "add");
  assert.equal(hAdd.pi, 2);
  assert.equal(hAdd.nextPct, 100);

  // Already at 100% -> perfect
  const hPerf = CM.computeMatchHint({
    target,
    counts: { 0: 1, 2: 1 },
    totalDabs: 2,
    meanRGB: target.rgb,
    paints,
    rescue: null,
    dropsLeft: 0
  });
  assert.equal(hPerf.type, "perfect");

  // Rescue mode with 2 drops left -> nextPct must match actual single-drop score (not multi-drop final score)
  const rTargetRec = { 0: 1, 1: 1, 2: 2, 7: 1 };
  const rTarget = { rgb: CM.mixColors(rTargetRec, paints), rec: rTargetRec };
  const rCounts = { 0: 1, 1: 1, 2: 1 };
  const hRescue = CM.computeMatchHint({
    target: rTarget,
    counts: rCounts,
    totalDabs: 3,
    meanRGB: CM.mixColors(rCounts, paints),
    paints,
    rescue: { initial: { 0: 1, 1: 1 }, rec: rTargetRec },
    dropsLeft: 2
  });
  assert.equal(hRescue.type, "add");
  const expectedOneDropPct = CM.scoreOf(
    rTarget.rgb,
    CM.mixColors({ ...rCounts, [hRescue.pi]: (rCounts[hRescue.pi] || 0) + 1 }, paints)
  ).pct;
  assert.equal(hRescue.nextPct, expectedOneDropPct, "Rescue hint nextPct must report single-drop score");

  // Rescue mode with 0 drops left -> done
  const hDone = CM.computeMatchHint({
    target: rTarget,
    counts: rCounts,
    totalDabs: 5,
    meanRGB: CM.mixColors(rCounts, paints),
    paints,
    rescue: { initial: { 0: 1, 1: 1 }, rec: rTargetRec },
    dropsLeft: 0
  });
  assert.equal(hDone.type, "done");
});

// 4. Ranking UI + unified stats (cm_match_player)
test("createRanking prompts unnamed players and unifies stats via getStats()", () => {
  const els = {};
  const makeEl = (id) => {
    const el = {
      id,
      value: "",
      textContent: "",
      open: false,
      dataset: {},
      children: [],
      showModal() { this.open = true; },
      close() { this.open = false; },
      select() {},
      setCustomValidity() {},
      reportValidity() {},
      replaceChildren(...nodes) { this.children = nodes; },
      append(...nodes) { this.children.push(...nodes); },
      querySelector() { return { textContent: "" }; }
    };
    els[id] = el;
    return el;
  };
  for (const id of ["rankStats", "renamePlayer", "rankList", "playerName", "playerDialog", "playerForm", "showRanking", "rankDialog", "rankTitle", "playerTitle", "playerNotice", "savePlayer"]) {
    makeEl(id);
  }
  const rankCtx = createSandbox({
    document: {
      getElementById: (id) => els[id] || makeEl(id),
      querySelectorAll: () => [],
      activeElement: null,
      createElement: (tag) => ({ tag, children: [], append(...n) { this.children.push(...n); } })
    },
    location: { protocol: "https:", href: "https://example.com/match.html" },
    navigator: { language: "vi-VN", onLine: true }
  });
  const rankCM = loadScripts(rankCtx, ["js/config.js", "js/data-colors.js", "js/data-i18n.js", "js/core.js", "js/match-data.js", "js/match-logic.js"]);
  const ranking = rankCM.createRanking(() => "vi");

  assert.deepEqual({ ...ranking.getStats() }, { n: 0, sum: 0 });
  ranking.record(92);
  ranking.record(98);
  assert.deepEqual({ ...ranking.getStats() }, { n: 2, sum: 190 });
  assert.ok(els.rankStats.textContent.includes("Đặt tên để gửi điểm lên bảng xếp hạng."));
  assert.equal(els.renamePlayer.textContent, "Đặt tên");
});

// 5. Apps Script Code.gs tests
test("apps-script/Code.gs: migrate and verify Players, archive logs, recover interrupted writes and deduplicate retries", () => {
  const rows = [];
  let lockCalls = 0;
  let sheetReads = 0;
  const cacheMap = new Map();
  const loggedErrors = [];

  const tabs = new Map();
  const playerRows = [];
  let interrupt = '';
  function makeSheet(name) {
    const data = name === 'Players' ? playerRows : name === 'MatchScores' && !tabs.size ? rows : [];
    const tab = {
      getName: () => name,
      setName(next) { tabs.delete(name); name = next; tabs.set(name, tab); },
      getLastRow: () => data.length,
      getMaxRows: () => Math.max(1000, data.length),
      insertRowsAfter() {},
      getDataRange: () => tab.getRange(1, 1, data.length, 5),
      getRange(r,c,n,w) {
        return {
          getValues() { sheetReads++; return data.slice(r-1,r-1+n).map(row => row.slice(c-1,c-1+w)); },
          setValues(values) {
            if (name === interrupt) { interrupt = ''; throw Error('simulated interruption'); }
            values.forEach((row,i) => { data[r+i-1] = [...row]; });
          },
          createTextFinder(pattern) {
            return { useRegularExpression(){return this}, matchEntireCell(){return this},
              findAll() { return data.slice(r-1,r-1+n).flatMap((row,i) =>
                new RegExp(pattern).test(row[c-1]) ? [{getRow:()=>r+i}] : []); }
            };
          }
        };
      },
      appendRow(row) { data.push([...row]); }
    };
    tabs.set(name, tab);
    return tab;
  }
  const mockSS = {
    getId: () => "mock-sheet-id",
    getSheets: () => [...tabs.values()],
    getSheetByName: name => tabs.get(name) || null,
    insertSheet: makeSheet
  };

  const propsMap = new Map();
  let now = 120000;
  const gsCtx = vm.createContext({
    console: { log() {}, error: (...args) => loggedErrors.push(args.join(" ")) },
    Date: class extends Date { static now() { return now; } },
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Error,
    RegExp,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => mockSS,
      openById: () => mockSS,
      flush() {}
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (propsMap.has(k) ? propsMap.get(k) : null),
        setProperty: (k, v) => { propsMap.set(k, String(v)); }
      })
    },
    LockService: {
      getScriptLock: () => {
        let held = false;
        return {
          waitLock() { lockCalls++; held = true; },
          hasLock() { return held; },
          releaseLock() { held = false; }
        };
      }
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (cacheMap.has(k) ? cacheMap.get(k) : null),
        put: (k, v) => { cacheMap.set(k, String(v)); },
        remove: (k) => { cacheMap.delete(k); }
      })
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (str) => ({
        _text: str,
        setMimeType() { return this; }
      })
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: "SHA_256" },
      computeDigest: (_alg, str) => [...str].map((ch) => ch.charCodeAt(0) & 255),
      base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString("base64url")
    }
  });

  new vm.Script(read("apps-script/Code.gs"), { filename: "apps-script/Code.gs" }).runInContext(gsCtx);

  const legacy = makeSheet('MatchScores');
  legacy.appendRow([new Date(),'x'.repeat(43),'First','r_'+'a'.repeat(32),6]);
  const oldToken = 'c'.repeat(32);
  const oldKey = gsCtx.hashToken(oldToken);
  for (const [id,pct] of [['r_'+'d'.repeat(32),0],['r_'+'e'.repeat(32),77],['','']]) {
    legacy.appendRow([new Date(),oldKey,'\u200BExisting',id,pct]);
  }
  gsCtx.setupRanking();
  gsCtx.setupRanking();
  assert.equal(playerRows.length, 2);
  assert.deepEqual(playerRows[1].slice(2), [77,2,3]);

  const hex32 = (n) => n.toString(16).padStart(32, "0");
  const token = hex32(1);
  const r1 = hex32(101), r2 = hex32(102), r3 = hex32(103);
  const post = (payload) => JSON.parse(gsCtx.doPost({ postData: { contents: JSON.stringify(payload) } })._text);
  const get = () => JSON.parse(gsCtx.doGet()._text);

  // Submit 3 rounds for Player A (98% avg -> Bayesian ~88.0) and 10 rounds for Player B (96% avg -> Bayesian 90.5)
  const w1 = post({
    token,
    name: "Merlin",
    scores: [{ id: r1, pct: 98 }, { id: r2, pct: 98 }, { id: r3, pct: 98 }]
  });
  assert.deepEqual(w1.ack, [r1, r2, r3]);
  assert.equal(w1.items.length, 1);
  assert.equal(w1.items[0].name, "Merlin");
  assert.equal(w1.items[0].rounds, 3);
  assert.ok(Math.abs(w1.items[0].score - (294 + 850) / 13) < 1e-6, "Expected Bayesian score on item");
  assert.equal(w1.me.rank, 1);

  // Player B plays 10 rounds at 96% -> Bayesian score 90.5 beats Player A's 3 rounds at 98% (88.0)
  const tokenB = hex32(2);
  const bScores = Array.from({ length: 10 }, (_, i) => ({ id: hex32(500 + i), pct: 96 }));
  const wB = post({ token: tokenB, name: "Steady", scores: bScores });
  assert.equal(wB.items[0].name, "Steady", "10 rounds @ 96% should outrank 3 rounds @ 98% under Bayesian scoring");
  assert.equal(wB.items[1].name, "Merlin");
  assert.equal(wB.me.rank, 1);

  // Duplicate submission should be deduped while still returning ack
  const wDup = post({ token, name: "Merlin", scores: [{ id: r1, pct: 10 }] });
  assert.deepEqual(wDup.ack, [r1]);
  assert.equal(wDup.items[1].rounds, 3, "Duplicate score ID must not increment rounds");

  // Cached read path: 0 locks and 0 sheet reads
  const locksBefore = lockCalls;
  const readsBefore = sheetReads;
  const rGet = get();
  const rPostRead = post({ token, name: "", scores: [] });
  assert.equal(lockCalls, locksBefore, "Cached reads must not acquire script lock");
  assert.equal(sheetReads, readsBefore, "Cached reads must not touch SpreadsheetApp");
  assert.equal(rGet.items[0].name, "Steady");
  assert.equal(rPostRead.me.rank, 2);

  // Rate limit check (> 12 writes in 60s window)
  const spamToken = hex32(999);
  const burst = { token: spamToken, name: "Bot", scores: [] };
  for (let i = 0; i < 12; i++) assert.ok(post(burst).items);
  assert.equal(post(burst).retryAfter, 60);
  now += 59999;
  assert.equal(post(burst).retryAfter, 1);
  now++;
  assert.ok(post(burst).items);
  for (let i = 0; i < 24; i++) {
    now += 30000;
    assert.ok(post(burst).items, "Writes every 30 seconds must remain available");
  }

  // A pre-migration score must remain idempotent, even after the ledger rotates.
  for (let i = rows.length; i <= 20000; i++) rows.push([new Date(),oldKey,'\u200BExisting','','']);
  gsCtx.setupRanking();
  const id4 = hex32(3001);
  interrupt = 'Players';
  const interrupted = post({token:oldToken,name:'Existing',scores:[{id:id4,pct:67}]});
  assert.ok(interrupted.error);
  assert.ok(tabs.has('MatchScores_archive_20000'));
  const recovered = post({token:oldToken,name:'Existing',scores:[
    {id:'d'.repeat(32),pct:100},{id:id4,pct:100},{id:id4,pct:100}]});
  assert.equal(recovered.me.rounds,3);
  assert.equal(recovered.me.avg,48);
  assert.equal(tabs.get('MatchScores').getLastRow(),2);
  assert.equal(post({token:oldToken,name:'Renamed',scores:[]}).me.rounds,3);
  // Simulate the Players write succeeding just before the cursor write failed.
  propsMap.set('playersCursor','20000');
  gsCtx.setupRanking();
  assert.equal(playerRows.find(row=>row[0]===oldKey)[2],144);
  assert.equal(playerRows.find(row=>row[0]===oldKey)[3],3);

  // Error logging check
  const bad = JSON.parse(gsCtx.doPost({ postData: { contents: "{bad-json" } })._text);
  assert.ok(bad.error, "Invalid JSON returns error response");
  assert.ok(loggedErrors.length >= 1, "Unexpected errors must be logged via console.error");
});

// 6. Engine cache cap & detached canvas check
test("js/engine.js bounds offscreen caches and skips detached canvases", () => {
  const src = read("js/engine.js");
  assert.ok(src.includes("function cachePut("), "cachePut helper should exist in js/engine.js");
  assert.ok(src.includes("if (!c.isConnected) continue;"), "pumpPaintQueue should skip detached canvases");
});

// 7. Photo Eyedropper recipe helper & Challenge Link encode/decode
test("findNearestRecipe finds exact 100% recipes fast for sampled colors", () => {
  const paints = buildOrig9(CM);
  const sampleRec = { 0: 1, 2: 2, 4: 1 };
  const sampleRgb = CM.mixColors(sampleRec, paints);
  const t0 = Date.now();
  const found = CM.findNearestRecipe(sampleRgb, paints, 4);
  const elapsed = Date.now() - t0;
  assert.ok(found && found.pct === 100, `Expected 100% recipe, got ${found && found.pct}%`);
  assert.ok(elapsed < 50, `Expected findNearestRecipe under 50ms, got ${elapsed}ms`);
});

test("Challenge link encode/decode handles UTF-8, exact palettes, bare HEX, and rejects invalid/impossible links", () => {
  const orig9 = buildOrig9(CM);
  const jarHexes = CM.JAR_ORDER.map((i) => orig9[i].hex);
  const targetRgb = CM.mixColors({ 0: 1, 5: 2 }, orig9);
  const targetHex = CM.toHex(targetRgb).toUpperCase();

  // Full round-trip with Vietnamese name & message and exact palette
  const url = CM.buildChallengeUrl({
    hex: targetHex,
    paints: jarHexes,
    from: "Minh\u0007",
    msg: "Thử pha màu hoàng hôn này nhé!",
    baseHref: "https://tchnit.github.io/color_mix/index.html"
  });
  assert.ok(url.startsWith("https://tchnit.github.io/color_mix/match.html?q="), `Unexpected URL: ${url}`);
  const q = new URL(url).searchParams.get("q");
  const decoded = CM.decodeChallenge(q, orig9);
  assert.ok(decoded, "Valid challenge link should decode");
  assert.equal(decoded.hex, targetHex);
  assert.equal(decoded.from, "Minh", "Control characters should be stripped from sender name");
  assert.equal(decoded.msg, "Thử pha màu hoàng hôn này nhé!");
  assert.equal(decoded.list.length, 9);
  const pal = [];
  CM.setPaintHexList(pal, decoded.list);
  assert.equal(CM.isPerfectRecipe(decoded.rgb, decoded.rec, pal), true, "Decoded challenge must be 100% solvable");

  // Bare HEX link (?q=E8456B)
  const bare = CM.decodeChallenge("E8456B", orig9);
  assert.ok(bare && bare.hex === "#E8456B", "Bare HEX challenge should decode and solve");

  // Impossible color & malformed tokens rejected cleanly
  assert.equal(CM.decodeChallenge("FF0000", orig9), null, "Unachievable HEX must be rejected");
  assert.equal(CM.decodeChallenge("!!!not-valid-base64!!!", orig9), null, "Malformed token must return null");
});

test("removeSavedColor deletes from a specific palette or completely across book, customs, and palettes", () => {
  const book = [{ hex: "#e8456b" }, { hex: "#16bfa3" }];
  const customs = [{ hex: "#e8456b" }, { hex: "#16bfa3" }];
  const pals = [
    { id: "fav", name: "Yêu thích", hexes: ["#e8456b", "#16bfa3"] },
    { id: "p1", name: "Mùa hè", hexes: ["#e8456b"] }
  ];

  // Deleting while filtered to a specific palette only removes from that palette
  const rPal = CM.removeSavedColor({ hex: "#E8456B", palId: "p1", book, customs, pals });
  assert.equal(rPal.scope, "palette");
  assert.equal(rPal.removed, true);
  assert.equal(pals[1].hexes.length, 0);
  assert.equal(pals[0].hexes.length, 2, "Other palettes stay untouched");
  assert.equal(rPal.book.length, 2, "Book stays untouched when removing from one palette");

  // Deleting from "all" removes completely from book, customs, and all palettes
  const rAll = CM.removeSavedColor({ hex: "#E8456B", palId: "all", book, customs, pals });
  assert.equal(rAll.scope, "all");
  assert.equal(rAll.removed, true);
  assert.equal(rAll.book.length, 1);
  assert.equal(rAll.customs.length, 1);
  assert.equal(pals[0].hexes.length, 1);
  assert.equal(rAll.book[0].hex, "#16bfa3");

  // Batch delete multiple colors at once (and delete-all)
  const book2 = [{ hex: "#aa1122" }, { hex: "#bb2233" }, { hex: "#cc3344" }];
  const customs2 = [{ hex: "#aa1122" }, { hex: "#bb2233" }, { hex: "#cc3344" }];
  const pals2 = [{ id: "fav", name: "Yêu thích", hexes: ["#aa1122", "#cc3344"] }];
  const rBatch = CM.removeSavedColors({ hexes: ["#AA1122", "#CC3344"], palId: "all", book: book2, customs: customs2, pals: pals2 });
  assert.equal(rBatch.removed, 2);
  assert.deepEqual(rBatch.book.map((x) => x.hex), ["#bb2233"]);
  assert.deepEqual(rBatch.customs.map((x) => x.hex), ["#bb2233"]);
  assert.equal(pals2[0].hexes.length, 0);
});

test("bayesianScore rewards high-volume consistent players and penalizes low-accuracy spam", () => {
  const s3 = CM.bayesianScore(98.0, 3);
  const s56 = CM.bayesianScore(96.2, 56);
  const sSpam = CM.bayesianScore(40.0, 100);
  assert.ok(s56 > s3, `Expected 56 rounds @ 96.2% (${s56.toFixed(2)}) > 3 rounds @ 98% (${s3.toFixed(2)})`);
  assert.ok(s3 > sSpam, `Expected 3 rounds @ 98% (${s3.toFixed(2)}) > 100 spam rounds @ 40% (${sSpam.toFixed(2)})`);
  assert.equal(CM.bayesianScore(90, 0), null);
});


test("Merge mode mixes exactly like Match (drop counts add, no reducing)", () => {
  const ctx = createSandbox();
  const CM = loadScripts(ctx, ["js/config.js", "js/data-colors.js", "js/data-i18n.js", "js/core.js", "js/match-data.js", "js/match-logic.js", "js/merge.js"]);
  const orig9 = buildOrig9(CM);
  const N = orig9.length;
  const drops = (pairs) => { const r = new Array(N).fill(0); for (const [i, c] of pairs) r[i] = c; return r; };
  // pot of 2 + 2 drops, then pour in 1 drop of a third paint
  const pot = CM.mergeRecipes(drops([[0, 1], [1, 1]]), drops([[0, 1], [1, 1]]));
  assert.deepEqual(pot, drops([[0, 2], [1, 2]]), "drop amounts must not be reduced");
  const merged = CM.mergeRecipes(pot, drops([[2, 1]]));
  const matchRgb = CM.mixColors({ 0: 2, 1: 2, 2: 1 }, orig9);
  assert.equal(CM.toHex(CM.recipeRgb(merged)), CM.toHex(matchRgb));
  assert.equal(CM.scoreOf(matchRgb, CM.recipeRgb(merged)).pct, 100);
  // reducing to 1:1:1 (old behaviour) gives a different color, so weight matters
  assert.notEqual(CM.toHex(CM.recipeRgb(merged)), CM.toHex(CM.mixColors({ 0: 1, 1: 1, 2: 1 }, orig9)));
  // Match's "half" step keeps fractional drops and the same color
  const halved = CM.normalizeRecipe(merged.map((v) => v * 0.5));
  assert.equal(CM.toHex(CM.recipeRgb(halved)), CM.toHex(matchRgb));
  // big pots stay exact (no cap/rounding)
  let big = drops([[3, 1]]);
  for (let k = 0; k < 60; k++) big = CM.mergeRecipes(big, k % 3 ? drops([[3, 1]]) : drops([[5, 1]]));
  const total = big.reduce((a, b) => a + b, 0);
  assert.equal(total, 61);
  assert.equal(CM.toHex(CM.recipeRgb(big)), CM.toHex(CM.mixColors({ 3: big[3], 5: big[5] }, orig9)));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
