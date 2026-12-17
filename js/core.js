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
    buildKeepMask
  });
})(window.CM = window.CM || {});
