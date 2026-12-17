(function (CM) {
  "use strict";

  const {
    CONFIG,
    COLOR_NAMES,
    LANG_CODES,
    STRINGS,
    SEASONS,
    SEASON_FAMILIES,
    SEASON_REF,
    SEASON_NAMES,
    FAMILY_NAMES
  } = CM;

  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  const lc = (hex) => String(hex).toLowerCase();
  function hex2rgb(hex) {
    return [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16) / 255);
  }
  function toHex(rgb) {
    return "#" + rgb.map(
      (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")
    ).join("");
  }
  function rgbToAbsorbance(rgb, floor = 0.02) {
    return rgb.map((v) => -Math.log(Math.max(v, floor)));
  }
  function rgbToLab(c) {
    const l = c.map(
      (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    );
    let x = (l[0] * 0.4124 + l[1] * 0.3576 + l[2] * 0.1805) / 0.95047;
    let y = l[0] * 0.2126 + l[1] * 0.7152 + l[2] * 0.0722;
    let z = (l[0] * 0.0193 + l[1] * 0.1192 + l[2] * 0.9505) / 1.08883;
    const f = (v) => v > 8856e-6 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
    x = f(x);
    y = f(y);
    z = f(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  function deltaE(rgbA, rgbB) {
    const A = rgbToLab(rgbA);
    const B = rgbToLab(rgbB);
    return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
  }
  function mixColors(counts, paints2) {
    let n = 0;
    const ab = [0, 0, 0];
    const li = [0, 0, 0];
    for (const k in counts) {
      const c = counts[k];
      if (!c) continue;
      const p = paints2[k];
      n += c;
      for (let j = 0; j < 3; j++) {
        ab[j] += p.abs[j] * c;
        li[j] += p.rgb[j] * c;
      }
    }
    if (!n) return null;
    const w = CONFIG.subtractiveWeight;
    return ab.map((a, j) => w * Math.exp(-a / n) + (1 - w) * (li[j] / n));
  }
  function pickLocalizedNames(entry) {
    const out = {};
    for (const code of LANG_CODES) {
      out[code] = entry[code] || entry.en;
    }
    return out;
  }
  const colorLabCache = /* @__PURE__ */ new WeakMap();
  function nameOf(rgb) {
    const L = rgbToLab(rgb);
    let best = COLOR_NAMES[0];
    let bestDist = Infinity;
    for (const entry of COLOR_NAMES) {
      let entryLab = colorLabCache.get(entry);
      if (!entryLab) {
        entryLab = rgbToLab(hex2rgb(entry.hex));
        colorLabCache.set(entry, entryLab);
      }
      const d = Math.hypot(
        L[0] - entryLab[0],
        (L[1] - entryLab[1]) * 1.1,
        (L[2] - entryLab[2]) * 1.1
      );
      if (d < bestDist) {
        bestDist = d;
        best = entry;
      }
    }
    const result = { base: best.hex };
    for (const code of LANG_CODES) {
      result[code] = best[code] || best.en;
    }
    return result;
  }
  const SEASON_LAB_REFS = [];
  for (const key in SEASON_REF) {
    for (const hex of SEASON_REF[key]) {
      SEASON_LAB_REFS.push([rgbToLab(hex2rgb(hex)), key]);
    }
  }
  const seasonCache = /* @__PURE__ */ new Map();
  function seasonOf(hex) {
    const key = lc(hex);
    const cached = seasonCache.get(key);
    if (cached) return cached;
    const L = rgbToLab(hex2rgb(key));
    let bestDist = Infinity;
    let bestSeason = "ls";
    for (const [refLab, seasonKey] of SEASON_LAB_REFS) {
      const d = (L[0] - refLab[0]) ** 2 + (L[1] - refLab[1]) ** 2 + (L[2] - refLab[2]) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestSeason = seasonKey;
      }
    }
    if (seasonCache.size > 2e4) seasonCache.clear();
    seasonCache.set(key, bestSeason);
    return bestSeason;
  }
  function seasonName(key, lang2) {
    const famIdx = SEASON_FAMILIES.indexOf(key);
    if (famIdx >= 0) {
      return (FAMILY_NAMES[lang2] || FAMILY_NAMES.en)[famIdx];
    }
    const idx = SEASONS.indexOf(key);
    return (SEASON_NAMES[lang2] || SEASON_NAMES.en)[idx] || key;
  }
  function seasonMatch(hex, selected) {
    if (selected === "all") return true;
    const k = seasonOf(hex);
    const famIdx = SEASON_FAMILIES.indexOf(selected);
    return famIdx >= 0 ? Math.floor(SEASONS.indexOf(k) / 3) === famIdx : k === selected;
  }
  function hueKey(hex) {
    const [r, g, b] = hex2rgb(hex);
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const d = mx - mn;
    const l = (mx + mn) / 2;
    const sat = d / (1 - Math.abs(2 * l - 1) || 1);
    if (d < 0.06 || sat < 0.08) return 1e3 + (1 - l) * 100;
    let h;
    if (mx === r) h = ((g - b) / d + 6) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return h * 60 + (1 - l) * 0.5;
  }
  function formatColorValues(hex) {
    const [r, g, b] = hex2rgb(hex);
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const d = mx - mn;
    let h = 0;
    if (d) {
      if (mx === r) h = (g - b) / d % 6;
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return `RGB ${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}<br>HSB ${Math.round(h)}°, ${Math.round(mx ? d / mx * 100 : 0)}%, ${Math.round(mx * 100)}%`;
  }

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (_) {
      }
    }
  };
  function resolveInitialLang() {
    const saved = store.get("cm_lang", null);
    if (LANG_CODES.includes(saved)) return saved;
    const raw = (navigator.languages || [navigator.language || "en"]).map(
      (x) => String(x).toLowerCase()
    );
    for (const r of raw) {
      const base = r.slice(0, 2);
      if (base === "zh") return /(tw|hk|mo|hant)/.test(r) ? "zht" : "zh";
      if (LANG_CODES.includes(base)) return base;
    }
    return "en";
  }
  function loadHandedness() {
    try {
      return localStorage.getItem("cm_hand") === '"l"' ? -1 : 1;
    } catch (_) {
      return 1;
    }
  }
  function saveHandedness(left) {
    try {
      localStorage.setItem("cm_hand", left ? '"l"' : '"r"');
    } catch (_) {
    }
  }
  function loadPalettes(defaultFavName) {
    let pals2 = store.get("cm_pals", null);
    const wasNull = !Array.isArray(pals2);
    if (wasNull) pals2 = [];
    let fav = pals2.find((p) => p.id === "fav");
    if (!fav) {
      const favNames = new Set(Object.values(STRINGS).map((s) => s.favName));
      const legacy = pals2.find((p) => favNames.has(p.name));
      if (legacy) {
        legacy.id = "fav";
        fav = legacy;
      } else {
        const oldFavs = wasNull ? store.get("cm_fav", []) || [] : [];
        fav = {
          id: "fav",
          name: defaultFavName,
          hexes: oldFavs.map((h) => lc(h))
        };
      }
    }
    if (!Array.isArray(fav.hexes)) fav.hexes = [];
    pals2 = [fav, ...pals2.filter((p) => p !== fav)];
    store.set("cm_pals", pals2);
    return pals2;
  }
  function buildKeepMask(list, palettes) {
    const protectedHexes = /* @__PURE__ */ new Set();
    for (const p of palettes) {
      for (const h of p.hexes || []) protectedHexes.add(lc(h));
    }
    return list.map(
      (item, idx) => idx < CONFIG.swatchBookLimit || protectedHexes.has(lc(item.hex))
    );
  }
  function removeSavedColors({ hexes = [], palId = "all", book = [], customs = [], pals = [] } = {}) {
    const targets = new Set((Array.isArray(hexes) ? hexes : []).map((x) => lc(x)).filter(Boolean));
    if (!targets.size) return { scope: "none", removed: 0, book, customs };
    if (palId && palId !== "all") {
      const pal = pals.find((p) => p.id === palId);
      if (!pal || !Array.isArray(pal.hexes)) return { scope: "palette", removed: 0, book, customs };
      const before = pal.hexes.length;
      pal.hexes = pal.hexes.filter((x) => !targets.has(lc(x)));
      return { scope: "palette", palId: pal.id, palName: pal.name, removed: before - pal.hexes.length, book, customs };
    }
    const nextBook = book.filter((b) => !targets.has(lc(b.hex)));
    const nextCustoms = customs.filter((c) => !targets.has(lc(c.hex)));
    let palRemoved = 0;
    for (const p of pals) {
      if (!Array.isArray(p.hexes)) continue;
      const before = p.hexes.length;
      p.hexes = p.hexes.filter((x) => !targets.has(lc(x)));
      palRemoved += before - p.hexes.length;
    }
    const removed = Math.max(book.length - nextBook.length, customs.length - nextCustoms.length, palRemoved > 0 ? 1 : 0);
    return {
      scope: "all",
      removed,
      book: nextBook,
      customs: nextCustoms
    };
  }
  function removeSavedColor({ hex, palId = "all", book = [], customs = [], pals = [] } = {}) {
    const res = removeSavedColors({ hexes: hex ? [hex] : [], palId, book, customs, pals });
    return { ...res, removed: res.removed > 0 };
  }
  function findNearestRecipe(targetRgb, paints, maxDrops = 4) {
    if (!Array.isArray(targetRgb) || !Array.isArray(paints) || !paints.length) return null;
    const count = Math.min(9, paints.length);
    const w = CONFIG.subtractiveWeight;
    const TL = rgbToLab(targetRgb);
    const c = new Array(count).fill(0);
    let bestD = Infinity;
    let bestC = null;
    let bestRgb = null;
    const evalCurrent = (n) => {
      if (!n) return;
      let a0 = 0, a1 = 0, a2 = 0, l0 = 0, l1 = 0, l2 = 0;
      for (let i = 0; i < count; i++) {
        const m = c[i];
        if (!m) continue;
        const p = paints[i];
        a0 += p.abs[0] * m; a1 += p.abs[1] * m; a2 += p.abs[2] * m;
        l0 += p.rgb[0] * m; l1 += p.rgb[1] * m; l2 += p.rgb[2] * m;
      }
      const rgb = [
        w * Math.exp(-a0 / n) + (1 - w) * (l0 / n),
        w * Math.exp(-a1 / n) + (1 - w) * (l1 / n),
        w * Math.exp(-a2 / n) + (1 - w) * (l2 / n)
      ];
      const L = rgbToLab(rgb);
      const d = Math.hypot(L[0] - TL[0], L[1] - TL[1], L[2] - TL[2]);
      if (d < bestD) {
        bestD = d;
        bestC = c.slice();
        bestRgb = rgb;
      }
    };
    const search = (start, used, limit) => {
      if (used > 0) evalCurrent(used);
      if (used >= limit) return;
      for (let i = start; i < count; i++) {
        c[i]++;
        search(i, used + 1, limit);
        c[i]--;
      }
    };
    search(0, 0, Math.max(1, Math.min(4, maxDrops)));
    if (!bestC) return null;
    // Up to 2 greedy refinement drops for better precision without slowing down UI.
    for (let step = 0; step < 2; step++) {
      let improved = false;
      const curTotal = bestC.reduce((a, b) => a + b, 0);
      for (let i = 0; i < count; i++) {
        const tryC = bestC.slice();
        tryC[i]++;
        const rec = {};
        for (let k = 0; k < count; k++) if (tryC[k]) rec[k] = tryC[k];
        const rgb = mixColors(rec, paints);
        const d = deltaE(targetRgb, rgb);
        if (d < bestD - 0.15 && curTotal < 6) {
          bestD = d;
          bestC = tryC;
          bestRgb = rgb;
          improved = true;
        }
      }
      if (!improved) break;
    }
    const rec = {};
    for (let i = 0; i < count; i++) if (bestC[i]) rec[i] = bestC[i];
    return {
      rec,
      rgb: bestRgb,
      deltaE: bestD,
      pct: Math.max(0, Math.min(100, Math.round(100 - bestD * 0.95)))
    };
  }
  function b64uEncode(str) {
    const bytes = typeof TextEncoder !== "undefined"
      ? new TextEncoder().encode(str)
      : Array.from(unescape(encodeURIComponent(str)), (ch) => ch.charCodeAt(0));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64uDecode(token) {
    let s = String(token || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(bytes);
    return decodeURIComponent(escape(bin));
  }
  function normalizeHex6(val) {
    const clean = String(val || "").trim().replace(/^#/, "");
    return /^[0-9a-f]{6}$/i.test(clean) ? clean.toUpperCase() : "";
  }
  function encodeChallenge({ hex, paints, from, msg } = {}) {
    const h = normalizeHex6(hex);
    if (!h) return "";
    const payload = { h };
    if (Array.isArray(paints) && paints.length === 9) {
      const list = paints.map((x) => normalizeHex6(typeof x === "string" ? x : x && x.hex));
      if (list.every(Boolean)) payload.p = list.map((x) => x.toLowerCase()).join(",");
    }
    const cleanText = (v, max) => [...String(v || "").replace(/[\p{Cc}\p{Cf}]/gu, "").trim()].slice(0, max).join("");
    const f = cleanText(from, 18);
    const m = cleanText(msg, 60);
    if (f) payload.f = f;
    if (m) payload.m = m;
    return b64uEncode(JSON.stringify(payload));
  }
  function buildChallengeUrl({ hex, paints, from, msg, baseHref } = {}) {
    const q = encodeChallenge({ hex, paints, from, msg });
    if (!q) return "";
    const base = baseHref || (typeof location !== "undefined" ? location.href : "https://example.com/");
    const url = new URL("./match.html", base);
    url.search = "";
    url.hash = "";
    url.searchParams.set("q", q);
    return url.href;
  }

  Object.assign(CM, {
    lc,
    esc,
    hex2rgb,
    toHex,
    rgbToAbsorbance,
    rgbToLab,
    deltaE,
    mixColors,
    pickLocalizedNames,
    nameOf,
    seasonOf,
    seasonName,
    seasonMatch,
    hueKey,
    formatColorValues,
    store,
    resolveInitialLang,
    loadHandedness,
    saveHandedness,
    loadPalettes,
    buildKeepMask,
    removeSavedColors,
    removeSavedColor,
    findNearestRecipe,
    b64uEncode,
    b64uDecode,
    encodeChallenge,
    buildChallengeUrl
  });
})(window.CM = window.CM || {});
