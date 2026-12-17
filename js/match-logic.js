(function (CM) {
  "use strict";

  const {
    CONFIG,
    JAR_ORDER,
    FIXED_WHITE_INDEX,
    FIXED_BLACK_INDEX,
    COLOR_NAMES,
    SEASONS,
    SEASON_FAMILIES,
    SEASON_REF,
    CUSTOM_HEX_STRINGS,
    RANKING_COPY,
    HUE7,
    SEASON_FIXED,
    SEASON_WB,
    BASE,
    BAND_AIM,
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
    seasonMatch,
    hueKey,
    store,
    b64uDecode,
    buildChallengeUrl,
    blobURL
  } = CM;

  function famPaints(sea) {
    const fIdx = SEASON_FAMILIES.indexOf(sea);
    const subs = SEASONS.slice(fIdx * 3, fIdx * 3 + 3);
    const cand = [];
    const seen = /* @__PURE__ */ new Set();
    const sec = (A, B) => {
      const hu = (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
      let fi = 0;
      let fd = 999;
      HUE7.forEach((c, i) => {
        const d = Math.abs((hu - c + 540) % 360 - 180);
        if (d < fd) {
          fd = d;
          fi = i;
        }
      });
      return fi;
    };
    const maxC = {};
    subs.forEach((k) => {
      maxC[k] = {};
      let all = 0;
      SEASON_REF[k].forEach((x) => {
        const q = rgbToLab(hex2rgb(x));
        const c = Math.hypot(q[1], q[2]);
        const f = sec(q[1], q[2]);
        all = Math.max(all, c);
        if (c > 12) maxC[k][f] = Math.max(maxC[k][f] || 0, c);
      });
      maxC[k].all = all;
    });
    const add = (h, named) => {
      h = lc(h);
      if (seen.has(h)) return;
      seen.add(h);
      const s = seasonOf(h);
      if (!subs.includes(s)) return;
      const L = rgbToLab(hex2rgb(h));
      const C = Math.hypot(L[1], L[2]);
      const cap = maxC[s][sec(L[1], L[2])] || maxC[s].all * 0.7;
      if (C < 12 || L[0] < 18 || L[0] > 96 || C > cap + 4) return;
      const fi = sec(L[1], L[2]);
      cand.push({ h, s, C, fi, named, L });
    };
    subs.forEach((k) => SEASON_REF[k].forEach((h) => add(h, 1)));
    if (cand.length < 7) COLOR_NAMES.forEach((n) => add(n.hex, 0));
    const out = [];
    const pickBest = (arr) => arr.reduce((b, c) => c.C + (c.named ? 18 : 0) > (b ? b.C + (b.named ? 18 : 0) : -1) ? c : b, null);
    HUE7.forEach((_, fi) => {
      const p = pickBest(cand.filter((c) => c.fi === fi));
      if (p) out.push(p);
    });
    for (const k of subs) {
      if (out.some((o) => o.s === k)) continue;
      let best = null;
      let bi = -1;
      let loss = 1e9;
      out.forEach((o, i) => {
        if (out.filter((q) => q.s === o.s).length < 2) return;
        const alt = pickBest(cand.filter((c) => c.fi === o.fi && c.s === k));
        if (alt) {
          const l = o.C - alt.C;
          if (l < loss) {
            loss = l;
            best = alt;
            bi = i;
          }
        }
      });
      if (best) out[bi] = best;
    }
    while (out.length < 7) {
      const rest = cand.filter((c) => !out.includes(c));
      if (!rest.length) break;
      out.push(
        rest.reduce(
          (b, c) => Math.min(...out.map((o) => deltaE(hex2rgb(o.h), hex2rgb(c.h)))) > Math.min(...out.map((o) => deltaE(hex2rgb(o.h), hex2rgb(b.h)))) ? c : b
        )
      );
    }
    return out.map((c) => c.h);
  }
  function applySeasonPaints(paints2, orig92, sea) {
    if (sea === "all") {
      orig92.forEach((p, i) => {
        paints2[i] = { ...p, rgb: p.rgb.slice(), abs: p.abs.slice() };
      });
      return;
    }
    const WB = SEASON_WB[sea];
    const dd = (a, b) => deltaE(hex2rgb(a), hex2rgb(b));
    const c = SEASON_FIXED[sea] ? SEASON_FIXED[sea].slice() : famPaints(sea);
    const keep = new Set(c);
    const vivid = (h) => {
      const r = hex2rgb(h);
      return Math.max(...r) - Math.min(...r) > 0.7;
    };
    while (c.length > 7) {
      let wi = -1;
      let wd = 1e9;
      c.forEach((h, i) => {
        if (keep.has(h)) return;
        const toWB = Math.min(...WB.map((w) => dd(h, w)));
        const toC = Math.min(...c.filter((_, j) => j !== i).map((q) => dd(h, q)));
        const m = toWB < 15 ? -200 + toWB : vivid(h) ? -100 : Math.min(toWB, toC);
        if (m < wd) {
          wd = m;
          wi = i;
        }
      });
      c.splice(wi, 1);
    }
    const list = [...c.sort((a, b) => hueKey(a) - hueKey(b)), ...WB];
    setPaintHexList(paints2, list, "s");
  }
  function setPaintHexList(paints2, hexList, prefix = "q") {
    hexList.forEach((hex, i) => {
      const h = lc(hex);
      const rgb = hex2rgb(h);
      const nm = nameOf(rgb);
      paints2[JAR_ORDER[i]] = {
        id: prefix + h,
        ...pickLocalizedNames(nm),
        hex: h,
        rgb,
        abs: rgbToAbsorbance(rgb)
      };
    });
  }

  function bandOf(L) {
    return L[0] < 45 ? 0 : L[0] < 60 ? 1 : L[0] < 75 ? 2 : 3;
  }
  function grpOf(L) {
    const C = Math.hypot(L[1], L[2]);
    if (C < 6) return -1;
    const hu = (Math.atan2(L[2], L[1]) * 180 / Math.PI + 360) % 360;
    if (hu >= 50 && hu < 95) return 1;
    if (hu >= 95 && hu < 225) return 2;
    if (hu >= 225 && hu < 290) return 3;
    if (hu >= 290 && hu < 327) return 4;
    if (hu >= 327 && hu < 355) return L[0] < 40 ? 4 : 5;
    return L[0] >= 58 && C < 90 ? 5 : 0;
  }
  const isGB = (L) => {
    const g = grpOf(L);
    return g === 2 || g === 3;
  };
  function scoreOf(targetRgb, mineRgb) {
    const quant = (c) => hex2rgb(toHex(c));
    const d = deltaE(quant(targetRgb), quant(mineRgb));
    const pct = Math.max(0, Math.min(100, Math.round(100 - d * 0.95)));
    return { d, pct };
  }
  function createTargetGenerator(paints2) {
    let easyGrid = null;
    let nextTarget = null;
    let nextBusy = false;
    function invalidateCache() {
      easyGrid = null;
      nextTarget = null;
    }
    function buildEasyGrid() {
      const g = /* @__PURE__ */ new Map();
      const key = (a, b, c) => a + "," + b + "," + c;
      const add = (cnt) => {
        const L = rgbToLab(mixColors(cnt, paints2));
        L.push(Object.keys(cnt).length);
        const k = key(Math.floor(L[0] / 6), Math.floor(L[1] / 6), Math.floor(L[2] / 6));
        let arr = g.get(k);
        if (!arr) {
          arr = [];
          g.set(k, arr);
        }
        arr.push(L);
      };
      for (let a = 0; a < 9; a++) {
        for (let b = a; b < 9; b++) {
          for (let c = b; c < 9; c++) {
            const ids = [.../* @__PURE__ */ new Set([a, b, c])];
            const rec = (i, cnt, tot) => {
              if (i === ids.length) {
                add(cnt);
                return;
              }
              for (let n = 1; tot + n <= 10 - (ids.length - 1 - i); n++) {
                rec(i + 1, { ...cnt, [ids[i]]: n }, tot + n);
              }
            };
            rec(0, {}, 0);
          }
        }
      }
      easyGrid = g;
    }
    function easyHit(L, strict) {
      if (!easyGrid) buildEasyGrid();
      const x = Math.floor(L[0] / 6);
      const y = Math.floor(L[1] / 6);
      const z = Math.floor(L[2] / 6);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          for (let k = -1; k <= 1; k++) {
            const arr = easyGrid.get(x + i + "," + (y + j) + "," + (z + k));
            if (!arr) continue;
            for (const P of arr) {
              const d = Math.hypot(P[0] - L[0], P[1] - L[1], P[2] - L[2]);
              if (d < 2 || strict && P[3] <= 2 && d < 5.3) return true;
            }
          }
        }
      }
      return false;
    }
    function generate(stage2, mSeason2, depth = 0) {
      const recent = store.get("cm_match_recent", []);
      const recentLab = recent.map((h) => rgbToLab(hex2rgb(lc(h))));
      const paintLab = BASE.map((pi) => rgbToLab(paints2[pi].rgb));
      const shuf = (a) => {
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };
      const near = (A, B, d) => Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < d;
      const BANDS = [[30, 45], [45, 60], [60, 75], [75, 92]];
      const rb = Math.random();
      const bi0 = rb < 0.1 ? 0 : rb < 0.3 ? 1 : rb < 0.65 ? 2 : 3;
      const hs = Math.floor(Math.random() * 8);
      const KEY = [[8], [0, 8], [5], [1, 5], [1], [6], [3], [2]];
      let bi = bi0;
      function makeNormal(band, hue, maxTries, noRecent) {
        for (let tries = 0; tries < maxTries; tries++) {
          if (mSeason2 !== "all") bi = Math.floor(Math.random() * 4);
          const light = bi === 3 || bi === 2 && Math.random() < 0.7;
          const k = 4 + Math.floor(Math.random() * 2);
          const key = hue != null && Math.random() < 0.85 ? KEY[hue][Math.floor(Math.random() * KEY[hue].length)] : null;
          const must = [...light ? [4] : [], ...key != null && key !== 4 ? [key] : []];
          const ids = [...must, ...shuf(BASE.filter((pi) => !must.includes(pi))).slice(0, k - must.length)];
          const pool = [
            ...light ? bi === 3 ? [4, 4, 4, 4, 4, 4] : [4, 4, 4] : [],
            ...key != null ? [key, key] : [],
            ...ids
          ];
          const h = Math.floor(Math.random() * 2);
          const extra = Math.floor(Math.random() * (bi === 3 ? 6 : 5));
          const seq = shuf([
            ...ids,
            ...Array.from({ length: extra }, () => pool[Math.floor(Math.random() * pool.length)])
          ]);
          for (let j = 0; j < h; j++) {
            seq.splice(2 + Math.floor(Math.random() * (seq.length - 2)), 0, "H");
          }
          if (seq[seq.length - 1] === "H") continue;
          const c = {};
          let ok = true;
          for (const o of seq) {
            if (o === "H") {
              for (const q in c) c[q] /= 2;
            } else {
              c[o] = (c[o] || 0) + 1;
              if (Object.values(c).reduce((a, b) => a + b, 0) > 10) ok = false;
            }
          }
          if (!ok) continue;
          const rgb = mixColors(c, paints2);
          const L = rgbToLab(rgb);
          if (band && (L[0] < band[0] || L[0] >= band[1])) continue;
          if (hue != null) {
            if (Math.hypot(L[1], L[2]) < 10) continue;
            const hh = (Math.atan2(L[2], L[1]) * 180 / Math.PI + 360) % 360;
            if (Math.floor((hh + 22.5) % 360 / 45) !== hue) continue;
          }
          if (paintLab.some((A) => near(A, L, 12))) continue;
          if (!noRecent && recentLab.slice(0, 6).some((A) => near(A, L, 10))) continue;
          if (mSeason2 !== "all" && !seasonMatch(toHex(rgb), mSeason2)) continue;
          return { stage: stage2, season: mSeason2, rec: c, rgb, hex: toHex(rgb).toUpperCase(), best: null, free: 6 };
        }
        return null;
      }
      if (mSeason2 !== "all") {
        let avoidGB = false;
        let overG = /* @__PURE__ */ new Set();
        let overB = /* @__PURE__ */ new Set();
        let ignOver = false;
        const recentN = 60;
        const grpCnt = {};
        const subs = SEASON_FAMILIES.includes(mSeason2) ? SEASONS.slice(SEASON_FAMILIES.indexOf(mSeason2) * 3, SEASON_FAMILIES.indexOf(mSeason2) * 3 + 3) : [mSeason2];
        const rec30 = recent.slice(0, 30).map((h) => {
          const L = rgbToLab(hex2rgb(lc(h)));
          return { s: seasonOf(h), g: grpOf(L) };
        });
        const wpick = (n, cntFn) => {
          const w = Array.from({ length: n }, (_, i) => 1 / (1 + cntFn(i)) ** 2);
          const tot = w.reduce((a, b) => a + b, 0);
          let r = Math.random() * tot;
          for (let i = 0; i < n; i++) {
            r -= w[i];
            if (r <= 0) return i;
          }
          return n - 1;
        };
        const want = subs[wpick(subs.length, (i) => rec30.filter((x) => x.s === subs[i]).length)];
        const wsec0 = wpick(6, (i) => rec30.filter((x) => x.g === i).length);
        rec30.forEach((x) => {
          grpCnt[x.g] = (grpCnt[x.g] || 0) + 1;
        });
        const aim = BAND_AIM[mSeason2] || [0.25, 0.25, 0.25, 0.25];
        const bc = [0, 0, 0, 0];
        recent.slice(0, 30).forEach((h) => bc[bandOf(rgbToLab(hex2rgb(lc(h))))]++);
        overB = new Set([0, 1, 2, 3].filter((b) => bc[b] > aim[b] * 30 + 2));
        overG = new Set([-1, 0, 1, 2, 3, 4, 5].filter((g) => rec30.filter((x) => x.g === g).length > (g < 0 ? 2 : 5)));
        const prevGB = recent[0] ? isGB(rgbToLab(hex2rgb(lc(recent[0])))) : false;
        const gbSec = [2, 3];
        const wsec = prevGB && gbSec.includes(wsec0) ? [0, 1, 4, 5][Math.floor(Math.random() * 4)] : wsec0;
        avoidGB = !gbSec.includes(wsec);
        const strictOn = Math.random() < 0.75;
        const makeSea = (maxTries, hue, noRecent, gap, sub, easyOK, strict) => {
          const noGB = avoidGB && !easyOK;
          const pool = [];
          for (let tries = 0; tries < maxTries; tries++) {
            const k = 4 + Math.floor(Math.random() * 2);
            const ids = shuf(BASE.slice()).slice(0, k);
            const seq = shuf([
              ...ids,
              ...Array.from({ length: Math.floor(Math.random() * 6) }, () => ids[Math.floor(Math.random() * k)])
            ]);
            if (Math.random() < 0.5) {
              seq.splice(2 + Math.floor(Math.random() * Math.max(1, seq.length - 2)), 0, "H");
            }
            while (seq[seq.length - 1] === "H") seq.pop();
            const c = {};
            for (const o3 of seq) {
              if (o3 === "H") {
                for (const q in c) c[q] /= 2;
              } else {
                c[o3] = (c[o3] || 0) + 1;
              }
            }
            const tot = Object.values(c).reduce((a, b) => a + b, 0);
            if (tot > 10) continue;
            const rgb = mixColors(c, paints2);
            const hex = toHex(rgb);
            const L = rgbToLab(rgb);
            if (sub ? seasonOf(hex) !== sub : !seasonMatch(hex, mSeason2)) continue;
            if (noGB && isGB(L)) continue;
            if (hue != null && grpOf(L) !== hue) continue;
            if (!ignOver && !easyOK && overB.has(bandOf(L))) continue;
            if (hue == null && !easyOK && !ignOver && overG.has(grpOf(L))) continue;
            if (paintLab.some((A) => near(A, L, gap))) continue;
            if (!easyOK && easyHit(L, strict)) continue;
            if (!noRecent && (recentLab.slice(0, 6).some((A) => near(A, L, 10)) || recentLab.slice(0, recentN).some((A) => near(A, L, 4)))) {
              continue;
            }
            const o2 = { stage: stage2, season: mSeason2, rec: c, rgb, hex: hex.toUpperCase(), best: null, free: 6 };
            if (hue != null || easyOK) return o2;
            pool.push(o2);
            if (pool.length >= 16) break;
          }
          if (pool.length) {
            let best = pool[0];
            let bn = 1e9;
            for (const o2 of pool) {
              const g = grpOf(rgbToLab(o2.rgb));
              const n = grpCnt[g] || 0;
              if (n < bn) {
                bn = n;
                best = o2;
              }
            }
            return best;
          }
          return null;
        };
        const o = strictOn && makeSea(6e3, wsec, false, 10, want, false, true) || makeSea(8e3, wsec, false, 10, want) || makeSea(5e3, wsec, false, 6, want) || strictOn && makeSea(4e3, wsec, false, 10, null, false, true) || makeSea(6e3, wsec, false, 10, null) || makeSea(5e3, wsec, false, 6, null) || [0, 1, 2, 3, 4, 5].filter((g) => g !== wsec).sort((a, b) => (grpCnt[a] || 0) - (grpCnt[b] || 0)).reduce((r, g) => r || makeSea(2500, g, false, 10, want) || makeSea(2500, g, false, 10, null), null) || makeSea(5e3, null, false, 10, want) || makeSea(5e3, null, false, 10, null) || (ignOver = true, makeSea(5e3, null, false, 10, want) || makeSea(5e3, null, false, 10, null)) || makeSea(1e4, null, true, 6, null) || makeSea(1e4, null, true, 2, null) || makeSea(1e4, null, true, 2, null, true);
        if (o) {
          store.set("cm_match_recent", [o.hex, ...recent].slice(0, 60));
          return o;
        }
      }
      const nb = BANDS[bi > 0 ? bi - 1 : 1];
      const fallback = () => {
        const a = JAR_ORDER[0];
        const b = JAR_ORDER[1];
        const rec = { [a]: 1, [b]: 1 };
        const rgb = mixColors(rec, paints2);
        return { stage: stage2, season: mSeason2, rec, rgb, hex: toHex(rgb).toUpperCase(), best: null, free: 6 };
      };
      const out = (mSeason2 !== "all" ? makeNormal(null, hs, 4e3) || makeNormal(null, null, 15e3) || makeNormal(null, null, 15e3, true) : null) || makeNormal(BANDS[bi], hs, 1e4) || makeNormal(nb, hs, 6e3) || makeNormal(null, hs, 1e4) || makeNormal(BANDS[bi], null, 4e3) || makeNormal(null, null, 4e3) || (depth < 2 ? generate(stage2, mSeason2, depth + 1) : fallback());
      store.set("cm_match_recent", [out.hex, ...recent].slice(0, 6));
      return out;
    }
    function consumePrecomputed(stage2, mSeason2) {
      if (nextTarget && nextTarget.stage === stage2 && (nextTarget.season || "all") === mSeason2) {
        const t2 = nextTarget;
        nextTarget = null;
        return t2;
      }
      return null;
    }
    function prepNext(stage2, mSeason2, isCustom) {
      if (isCustom || nextBusy) return;
      if (nextTarget && nextTarget.stage === stage2 + 1 && (nextTarget.season || "all") === mSeason2) return;
      nextBusy = true;
      const go = () => {
        try {
          if (nextTarget && nextTarget.stage === stage2 + 1 && (nextTarget.season || "all") === mSeason2) return;
          nextTarget = generate(stage2 + 1, mSeason2);
        } catch (_) {
          nextTarget = null;
        } finally {
          nextBusy = false;
        }
      };
      if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 2500 });
      else setTimeout(go, 900);
    }
    return {
      generate,
      consumePrecomputed,
      prepNext,
      invalidateCache
    };
  }
  const pickCache = /* @__PURE__ */ new Map();
  function seededRng(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = h << 13 | h >>> 19;
    }
    return () => {
      h = Math.imul(h ^ h >>> 16, 2246822507);
      h = Math.imul(h ^ h >>> 13, 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  function bestReach(targetRgb, hexList, stopAt100 = false, recipeOut = null) {
    const w = CONFIG.subtractiveWeight;
    const P = hexList.map((h) => {
      const rgb = hex2rgb(lc(h));
      return { rgb, abs: rgbToAbsorbance(rgb) };
    });
    const M = P.length;
    const c = new Array(M).fill(0);
    const TL = rgbToLab(targetRgb);
    const K = stopAt100 ? 0 : 160;
    const keep = [];
    let worst = Infinity;
    const ab = [0, 0, 0];
    const li = [0, 0, 0];
    const leaf = () => {
      let n = 0;
      ab[0] = ab[1] = ab[2] = li[0] = li[1] = li[2] = 0;
      for (let j = 0; j < M; j++) {
        const m = c[j];
        if (!m) continue;
        n += m;
        const p = P[j];
        ab[0] += p.abs[0] * m;
        ab[1] += p.abs[1] * m;
        ab[2] += p.abs[2] * m;
        li[0] += p.rgb[0] * m;
        li[1] += p.rgb[1] * m;
        li[2] += p.rgb[2] * m;
      }
      if (!n) return;
      const r = w * Math.exp(-ab[0] / n) + (1 - w) * (li[0] / n);
      const dr = r - targetRgb[0];
      if (stopAt100 && (dr > 0.1 || dr < -0.1)) return;
      const g = w * Math.exp(-ab[1] / n) + (1 - w) * (li[1] / n);
      const dg = g - targetRgb[1];
      if (stopAt100 && (dg > 0.1 || dg < -0.1)) return;
      const b = w * Math.exp(-ab[2] / n) + (1 - w) * (li[2] / n);
      const db = b - targetRgb[2];
      if (stopAt100 && (db > 0.1 || db < -0.1)) return;
      if (stopAt100) {
        const L = rgbToLab(hex2rgb(toHex([r, g, b])));
        if (Math.round(100 - Math.hypot(L[0] - TL[0], L[1] - TL[1], L[2] - TL[2]) * 0.95) >= 100) {
          throw 0;
        }
        return;
      }
      const q = dr * dr + dg * dg + db * db;
      if (keep.length < K) {
        keep.push([q, r, g, b, recipeOut && c.slice()]);
        if (keep.length === K) {
          keep.sort((x, y) => y[0] - x[0]);
          worst = keep[0][0];
        }
      } else if (q < worst) {
        keep[0] = [q, r, g, b, recipeOut && c.slice()];
        let wi = 0;
        for (let i = 1; i < K; i++) if (keep[i][0] > keep[wi][0]) wi = i;
        [keep[0], keep[wi]] = [keep[wi], keep[0]];
        worst = keep[0][0];
      }
    };
    const rec = (i, left) => {
      if (i === M - 1) {
        for (let k = 0; k <= left; k++) {
          c[i] = k;
          leaf();
        }
        c[i] = 0;
        return;
      }
      for (let k = 0; k <= left; k++) {
        c[i] = k;
        rec(i + 1, left - k);
      }
      c[i] = 0;
    };
    try {
      rec(0, 10);
    } catch (_) {
      return 100;
    }
    if (stopAt100) return 0;
    let bd = 1e9;
    for (const k of keep) {
      const L = rgbToLab(hex2rgb(toHex([k[1], k[2], k[3]])));
      const d = Math.hypot(L[0] - TL[0], L[1] - TL[1], L[2] - TL[2]);
      if (d < bd) {
        bd = d;
        if (recipeOut) k[4].forEach((n,i) => { recipeOut[JAR_ORDER[i]] = n; });
      }
    }
    return Math.max(0, Math.min(100, Math.round(100 - bd * 0.95)));
  }
  function isPerfectRecipe(rgb, rec, palette) {
    if (!Array.isArray(rgb) || !rec || !Object.entries(rec).every(([i,n]) =>
      palette[i] && Number.isFinite(n) && n >= 0 && Number.isInteger(n * 2))) return false;
    const mixed = mixColors(rec, palette);
    return !!mixed && scoreOf(rgb, mixed).pct === 100;
  }
  function pickPaintsForHex(hex, orig92) {
    if (pickCache.has(hex)) return pickCache.get(hex);
    const w = CONFIG.subtractiveWeight;
    const R = seededRng(hex);
    const T = hex2rgb(lc(hex));
    const TL = rgbToLab(T);
    const dd = (A, C) => Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]);
    const mk = (h) => {
      const lh = lc(h);
      const rgb = hex2rgb(lh);
      return { hex: lh, rgb, L: rgbToLab(rgb), abs: rgbToAbsorbance(rgb) };
    };
    const W = mk(orig92[FIXED_WHITE_INDEX].hex);
    const B = mk(orig92[FIXED_BLACK_INDEX].hex);
    const pool = [...new Set(COLOR_NAMES.map((n) => lc(n.hex)))].map(mk).filter((p) => p.L[0] > 20 && p.L[0] < 93 && dd(p.L, TL) > 14);
    const nearPool = pool.filter((p) => dd(p.L, TL) < 48);
    const restPool = pool.filter((p) => dd(p.L, TL) > 24);
    const pick = (arr, n, ok) => {
      const out = [];
      const len = arr.length;
      if (!len || n <= 0) return out;
      const seen = new Set();
      const budget = Math.min(len, Math.max(24, n * 16));
      for (let step = 0; step < budget && out.length < n; step++) {
        const idx = Math.floor(R() * len);
        if (seen.has(idx)) continue;
        seen.add(idx);
        const p = arr[idx];
        if (ok(p, out)) out.push(p);
      }
      if (out.length < n && seen.size < len) {
        for (let idx = 0; idx < len && out.length < n; idx++) {
          if (seen.has(idx)) continue;
          const p = arr[idx];
          if (ok(p, out)) out.push(p);
        }
      }
      return out;
    };
    const far = (p, out) => out.every((q) => dd(p.L, q.L) > 22);
    let best = null;
    let near1 = null;
    const wantH = R() < 0.6;
    let hChecks = 0;
    for (const useH of wantH ? [true, false] : [false]) {
      for (const [MD, TRY] of [[14, 250], [8, 350], [5, 350], [3, 350]]) {
        for (let tries = 0; tries < TRY && !best; tries++) {
          if (useH && hChecks >= 15) break;
          const near = pick(nearPool, 2 + Math.floor(R() * 2), far);
          const rest = pick(restPool, 6 - near.length, (p, out) => far(p, [...near, ...out]));
          const six = [...near, ...rest];
          if (six.length < 6) continue;
          const all = [...six, W, B];
          const k = 1 + Math.floor(R() * 2);
          const mates = [];
          const cand = (tries % 2 ? [...near, W, B] : all).slice();
          for (let i = 0; i < k && cand.length; i++) {
            const j = Math.floor(R() * cand.length);
            mates.push(cand.splice(j, 1)[0]);
          }
          let cnt;
          let cC;
          if (!useH) {
            cnt = mates.map(() => 1 + Math.floor(R() * 2));
            cC = 1 + Math.floor(R() * (MD < 8 ? 5 : 3));
          } else {
            const pre = mates.map(() => 3 + Math.floor(R() * 3));
            const inPre = R() < 0.5;
            const cPre = inPre ? 1 + Math.floor(R() * 3) : 0;
            if (pre.reduce((x, y) => x + y, 0) + cPre > 10) continue;
            cnt = pre.map((v) => v / 2);
            cC = cPre / 2 + (inPre ? R() < 0.5 ? 1 : 0 : 1 + Math.floor(R() * 3));
            if (R() < 0.5) {
              const j = Math.floor(R() * cnt.length);
              cnt[j] += 1;
            }
            if (cnt.reduce((x, y) => x + y, 0) + cC > 10) continue;
          }
          const n = cC + cnt.reduce((x, y) => x + y, 0);
          const Sa = [0, 0, 0];
          const Sr = [0, 0, 0];
          mates.forEach((p, i) => {
            for (let z = 0; z < 3; z++) {
              Sa[z] += p.abs[z] * cnt[i];
              Sr[z] += p.rgb[z] * cnt[i];
            }
          });
          const f = (z, r) => w * Math.exp(-(Sa[z] + cC * -Math.log(Math.max(r, 0.02))) / n) + (1 - w) * (Sr[z] + cC * r) / n;
          let outOfRange = false;
          for (let z = 0; z < 3; z++) {
            if (T[z] < f(z, 0) - 1e-4 || T[z] > f(z, 1) + 1e-4) outOfRange = true;
          }
          if (outOfRange && (useH || MD < 5)) continue;
          const rgb = [0, 1, 2].map((z) => {
            let lo = 0;
            let hi = 1;
            for (let it = 0; it < 28; it++) {
              const mid = (lo + hi) / 2;
              if (f(z, mid) < T[z]) lo = mid;
              else hi = mid;
            }
            return (lo + hi) / 2;
          });
          const C = mk(toHex(rgb));
          if (dd(C.L, TL) < MD || C.L[0] < 4 || all.some((p) => dd(p.L, C.L) < MD)) continue;
          const test = [...mates, C];
          const tc = [...cnt, cC];
          const ab = [0, 0, 0];
          const li = [0, 0, 0];
          test.forEach((p, i) => {
            for (let z = 0; z < 3; z++) {
              ab[z] += p.abs[z] * tc[i];
              li[z] += p.rgb[z] * tc[i];
            }
          });
          const mix = hex2rgb(toHex(ab.map((a, z) => w * Math.exp(-a / n) + (1 - w) * li[z] / n)));
          const recipeFor = list => Object.fromEntries(test.map((p,i) =>
            [JAR_ORDER[list.indexOf(p.hex)], tc[i]]));
          if (outOfRange) {
            if (MD >= 5 && !useH) {
              const reach = Math.round(100 - deltaE(T, mix) * 0.95);
              if (!near1 || reach > near1.reach) {
                const col = [...six];
                col.splice(Math.floor(R() * 7), 0, C);
                const list = [...col.map(p => p.hex).sort((a,b) => hueKey(a)-hueKey(b)), W.hex, B.hex];
                near1 = { list, reach, rec: recipeFor(list) };
              }
            }
            continue;
          }
          if (Math.round(100 - deltaE(T, mix) * 0.95) < 100) continue;
          const colored = [...six];
          colored.splice(Math.floor(R() * 7), 0, C);
          const list = [...colored.slice(0, 7).map((p) => p.hex).sort((a, b) => hueKey(a) - hueKey(b)), W.hex, B.hex];
          if (useH) {
            hChecks++;
            if (bestReach(T, list, true) >= 100) continue;
          }
          best = { list, reach: 100, half: useH, rec: recipeFor(list) };
        }
      }
    }
    if (!best && near1) {
      const rec = {};
      const reach = bestReach(T, near1.list, false, rec);
      if (reach > near1.reach) Object.assign(near1, { reach, rec });
      best = near1;
    }
    if (!best) {
      let top = null;
      for (let tries = 0; tries < 4; tries++) {
        const near = pick(pool.filter((p) => dd(p.L, TL) < 40), 4, far);
        const rest = pick(pool, 7 - near.length, (p, out) => far(p, [...near, ...out]));
        const list = [...[...near, ...rest].map((p) => p.hex).sort((a, b) => hueKey(a) - hueKey(b)), W.hex, B.hex];
        if (list.length < 9) continue;
        const rec = {};
        const r = bestReach(T, list, false, rec);
        if (!top || r > top.reach) top = { list, reach: r, rec };
        if (r === 100) break;
      }
      best = top;
    }
    if (best) {
      const palette = [];
      setPaintHexList(palette, best.list);
      if (!isPerfectRecipe(T, best.rec, palette)) best = null;
    }
    if (!pickCache.has(hex) && pickCache.size >= 100) {
      pickCache.delete(pickCache.keys().next().value);
    }
    pickCache.set(hex, best);
    return best;
  }
  function decodeChallenge(raw, orig92) {
    if (!raw || typeof raw !== "string" || raw.length > 1024) return null;
    const trimmed = raw.trim();
    const cleanText = (v, max) => [...String(v || "").replace(/[\p{Cc}\p{Cf}]/gu, "").trim()].slice(0, max).join("");
    let hex = "";
    let list = null;
    let from = "";
    let msg = "";
    if (/^#?[0-9a-f]{6}$/i.test(trimmed)) {
      hex = "#" + trimmed.replace(/^#/, "").toUpperCase();
    } else {
      let parsed;
      try {
        parsed = JSON.parse(b64uDecode(trimmed));
      } catch (_) {
        return null;
      }
      if (!parsed || typeof parsed !== "object") return null;
      const h = String(parsed.h || "").trim().replace(/^#/, "");
      if (!/^[0-9a-f]{6}$/i.test(h)) return null;
      hex = "#" + h.toUpperCase();
      from = cleanText(parsed.f, 18);
      msg = cleanText(parsed.m, 60);
      if (typeof parsed.p === "string") {
        const parts = parsed.p.split(",").map((s) => s.trim().replace(/^#/, ""));
        if (parts.length === 9 && parts.every((s) => /^[0-9a-f]{6}$/i.test(s))) {
          list = parts.map((s) => "#" + s.toLowerCase());
        }
      }
    }
    const rgb = hex2rgb(lc(hex));
    if (list) {
      const rec = {};
      const palette = [];
      setPaintHexList(palette, list);
      bestReach(rgb, list, false, rec);
      if (isPerfectRecipe(rgb, rec, palette)) {
        return { hex, rgb, list, rec, from, msg };
      }
    }
    const solved = pickPaintsForHex(hex, orig92);
    if (!solved) return null;
    return { hex, rgb, list: solved.list, rec: solved.rec, from, msg };
  }

  const SHARE_CHALLENGE_COPY = {
    vi: {
      btn: "Đố bạn",
      title: "Tạo link đố bạn",
      sub: "Gửi liên kết để thách bạn bè pha màu này.",
      fromLbl: "Tên người đố (tuỳ chọn)",
      fromPh: "VD: Minh",
      msgLbl: "Lời nhắn (tuỳ chọn)",
      msgPh: "VD: Thử pha màu này xem được 100% không!",
      copy: "Sao chép link",
      share: "Chia sẻ",
      copied: "Đã sao chép link đố bạn!",
      close: "Đóng",
      badgeFrom: "Đố từ {name}",
      badgeAnon: "Đề đố từ bạn bè"
    },
    en: {
      btn: "Challenge",
      title: "Create challenge link",
      sub: "Share the link to challenge friends to mix this color.",
      fromLbl: "Your name (optional)",
      fromPh: "e.g. Alex",
      msgLbl: "Message (optional)",
      msgPh: "e.g. Bet you can't hit 100%!",
      copy: "Copy link",
      share: "Share",
      copied: "Challenge link copied!",
      close: "Close",
      badgeFrom: "Challenge from {name}",
      badgeAnon: "Friend challenge"
    }
  };

  function createShareChallengeModal({
    getLang: getLang2,
    audio: audio2,
    showToast: showToast2,
    getCurrentChallengeData,
    isBusy
  }) {
    const ovEl = document.getElementById("shareQOv");
    if (!ovEl) return { open() {}, close() {}, paintButton() {}, formatBadge: () => "" };
    const titleEl = document.getElementById("sqTitle");
    const subEl = document.getElementById("sqSub");
    const swEl = document.getElementById("sqSw");
    const nameEl = document.getElementById("sqName");
    const hexEl = document.getElementById("sqHex");
    const fromLblEl = document.getElementById("sqFromLbl");
    const fromInput = document.getElementById("sqFrom");
    const msgLblEl = document.getElementById("sqMsgLbl");
    const msgInput = document.getElementById("sqMsg");
    const urlInput = document.getElementById("sqUrl");
    const closeBtn = document.getElementById("sqClose");
    const shareBtn = document.getElementById("sqNativeShare");
    const copyBtn = document.getElementById("sqCopy");
    const triggerBtn = document.getElementById("shareChallengeBtn");

    let activeData = null;
    const sc = (key) => (SHARE_CHALLENGE_COPY[getLang2()] || SHARE_CHALLENGE_COPY.en)[key];

    function paintButton() {
      if (triggerBtn) triggerBtn.textContent = "🔗 " + sc("btn");
    }

    function refreshUrl() {
      if (!activeData) return;
      const url = buildChallengeUrl({
        hex: activeData.hex,
        paints: activeData.paints,
        from: fromInput.value,
        msg: msgInput.value
      });
      urlInput.value = url;
    }

    function open(customData) {
      if (isBusy && isBusy()) return;
      const data = customData || (getCurrentChallengeData && getCurrentChallengeData());
      if (!data || !data.hex) return;
      audio2.wake();
      activeData = data;
      const lang = getLang2();
      titleEl.textContent = "🔗 " + sc("title");
      subEl.textContent = sc("sub");
      fromLblEl.textContent = sc("fromLbl");
      fromInput.placeholder = sc("fromPh");
      msgLblEl.textContent = sc("msgLbl");
      msgInput.placeholder = sc("msgPh");
      copyBtn.textContent = "📋 " + sc("copy");
      shareBtn.textContent = "📤 " + sc("share");
      shareBtn.hidden = !(typeof navigator !== "undefined" && typeof navigator.share === "function");
      closeBtn.textContent = sc("close");

      const rgb = hex2rgb(lc(data.hex));
      swEl.style.background = data.hex;
      nameEl.textContent = nameOf(rgb)[lang] || nameOf(rgb).en;
      hexEl.textContent = data.hex.toUpperCase();

      const savedPlayer = store.get("cm_match_player", null);
      const defaultFrom = store.get("cm_share_from", "") || (savedPlayer && savedPlayer.name) || "";
      if (!fromInput.value && defaultFrom) fromInput.value = defaultFrom;
      msgInput.value = "";
      refreshUrl();
      ovEl.classList.add("show");
      audio2.stickyClick(0.2);
    }

    function close() {
      ovEl.classList.remove("show");
    }

    function copyText(text) {
      const done = () => {
        showToast2(sc("copied"));
        audio2.stickyClick(0.4);
      };
      const fallback = () => {
        try {
          urlInput.focus();
          urlInput.select();
          document.execCommand("copy");
        } catch (_) {}
        done();
      };
      try {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else {
          fallback();
        }
      } catch (_) {
        fallback();
      }
    }

    if (triggerBtn) {
      triggerBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        open();
      });
    }
    fromInput.addEventListener("input", () => {
      store.set("cm_share_from", fromInput.value.trim());
      refreshUrl();
    });
    msgInput.addEventListener("input", refreshUrl);
    urlInput.addEventListener("focus", () => urlInput.select());
    copyBtn.addEventListener("click", () => {
      refreshUrl();
      if (urlInput.value) copyText(urlInput.value);
    });
    shareBtn.addEventListener("click", () => {
      refreshUrl();
      if (!urlInput.value || !navigator.share) return;
      navigator.share({
        title: sc("title"),
        text: msgInput.value.trim() || nameEl.textContent,
        url: urlInput.value
      }).catch(() => {});
    });
    closeBtn.addEventListener("click", close);
    ovEl.addEventListener("click", (e) => {
      if (e.target === ovEl) close();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && ovEl.classList.contains("show")) close();
    });

    paintButton();
    return {
      open,
      close,
      paintButton,
      formatBadge(ch) {
        if (!ch) return "";
        const head = ch.from ? sc("badgeFrom").replace("{name}", ch.from) : sc("badgeAnon");
        return ch.msg ? `${head}: “${ch.msg}”` : head;
      }
    };
  }

  function createCustomHexModal({
    orig9: orig92,
    getLang: getLang2,
    audio: audio2,
    getCurrentTarget,
    isBusy,
    onPlayCustomHex,
    onShareCustomHex
  }) {
    const ovEl = document.getElementById("myQOv");
    const titleEl = document.getElementById("mqTitle");
    const swEl = document.getElementById("mqSw");
    const inBoxEl = document.getElementById("mqInBox");
    const hexInput = document.getElementById("mqHex");
    const nameEl = document.getElementById("mqName");
    const noteEl = document.getElementById("mqNote");
    const cancelBtn = document.getElementById("mqCancel");
    const shareBtn = document.getElementById("mqShare");
    const goBtn = document.getElementById("mqGo");
    const q = (key) => (CUSTOM_HEX_STRINGS[getLang2()] || CUSTOM_HEX_STRINGS.en)[key];
    const triggerBtn = document.getElementById("myQBtn");
    let currentHex = null;
    let currentSolved = null;
    let solveTimer = 0;
    function paintButton() {
      triggerBtn.innerHTML = "<i></i>" + q("btn");
    }
    function parseHex(val) {
      let v = String(val || "").trim().replace(/^#/, "");
      if (/^[0-9a-f]{3}$/i.test(v)) {
        v = v.split("").map((x) => x + x).join("");
      }
      return /^[0-9a-f]{6}$/i.test(v) ? "#" + v.toUpperCase() : null;
    }
    function updatePreview() {
      const raw = hexInput.value;
      const h = parseHex(raw);
      currentHex = h;
      currentSolved = null;
      goBtn.disabled = true;
      if (shareBtn) shareBtn.disabled = true;
      inBoxEl.classList.toggle("ok", !!h);
      const full = raw.replace(/^#/, "").length >= 6;
      inBoxEl.classList.toggle("bad", !h && full);
      if (h) {
        const rgb = hex2rgb(lc(h));
        swEl.style.setProperty("--c", h);
        swEl.classList.add("on");
        nameEl.textContent = nameOf(rgb)[getLang2()];
        noteEl.className = "";
        noteEl.textContent = "…";
        clearTimeout(solveTimer);
        solveTimer = setTimeout(() => {
          if (currentHex !== h) return;
          const ps = pickPaintsForHex(h, orig92);
          if (!ps) {
            noteEl.className = "bad";
            noteEl.textContent = getLang2() === "vi" ? "Chưa tìm được công thức đạt 100%. Hãy thử mã HEX khác." : "No 100% recipe found. Try another HEX color.";
            return;
          }
          currentSolved = ps;
          goBtn.disabled = false;
          if (shareBtn) shareBtn.disabled = false;
          noteEl.className = "reach";
          noteEl.innerHTML = `<div><div>${q("reach")}</div><div class="mqDots">${ps.list.map((x) => `<i style="background:${x}"></i>`).join("")}</div><div class="mqOk">${q("perfect")}</div></div>`;
        }, 180);
      } else {
        swEl.classList.remove("on");
        nameEl.textContent = "";
        noteEl.className = full ? "bad" : "";
        noteEl.textContent = full ? q("bad") : q("hint");
      }
    }
    function open() {
      if (isBusy()) return;
      audio2.wake();
      titleEl.textContent = q("title");
      cancelBtn.textContent = q("cancel");
      if (shareBtn) shareBtn.textContent = "🔗 " + (SHARE_CHALLENGE_COPY[getLang2()] || SHARE_CHALLENGE_COPY.en).btn;
      goBtn.textContent = q("go");
      hexInput.placeholder = q("ph");
      const curT2 = getCurrentTarget();
      hexInput.value = curT2 && curT2.custom ? curT2.hex.slice(1) : "";
      updatePreview();
      ovEl.classList.add("show");
      setTimeout(() => {
        try {
          hexInput.focus();
        } catch (_) {
        }
      }, 60);
      audio2.stickyClick(0.2);
    }
    function close() {
      ovEl.classList.remove("show");
      try {
        hexInput.blur();
      } catch (_) {
      }
    }
    function submit() {
      if (!currentHex || goBtn.disabled || isBusy()) return;
      const hex = currentHex;
      close();
      const ps = pickPaintsForHex(hex, orig92);
      onPlayCustomHex(hex, ps.list, ps.rec);
    }
    triggerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      open();
    });
    cancelBtn.addEventListener("click", close);
    if (shareBtn) {
      shareBtn.addEventListener("click", () => {
        if (!currentHex || !currentSolved || shareBtn.disabled) return;
        const hex = currentHex;
        const list = currentSolved.list;
        close();
        if (onShareCustomHex) onShareCustomHex(hex, list);
      });
    }
    goBtn.addEventListener("click", submit);
    ovEl.addEventListener("click", (e) => {
      if (e.target === ovEl) close();
    });
    hexInput.addEventListener("input", (e) => {
      const el = e.target;
      const v = el.value.replace(/[^0-9a-f#]/gi, "").replace(/(?!^)#/g, "");
      if (v !== el.value) el.value = v;
      updatePreview();
    });
    hexInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === "Escape") {
        close();
      }
    });
    paintButton();
    return {
      paintButton,
      getTagLabel: () => q("tag")
    };
  }

  const BAYES_PRIOR_ROUNDS = 10;
  const BAYES_PRIOR_AVG = 85;
  function bayesianScore(avg, rounds) {
    if (!Number.isFinite(avg) || !Number.isFinite(rounds) || rounds <= 0) return null;
    return (avg * rounds + BAYES_PRIOR_ROUNDS * BAYES_PRIOR_AVG) / (rounds + BAYES_PRIOR_ROUNDS);
  }
  const id = (key) => document.getElementById(key);
  const freshId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  function wireDialog(dialog) {
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.onclick = (e) => {
      const bounds = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom)) dialog.close();
    };
  }
  function createRanking(getLang2) {
    const t2 = (n) => (RANKING_COPY[getLang2()] || RANKING_COPY.en)[n];
    const statsKey = "cm_match_player";
    const player = () => store.get(statsKey, { n: 0, sum: 0, name: "", pending: [] });
    let token = store.get("cm_match_player_token", "");
    if (!token) {
      token = freshId();
      store.set("cm_match_player_token", token);
    }
    let sortKey = "score";
    let descending = true;
    let board = null, unavailable = false;
    let retryTimer = null;
    const online = location.protocol !== "file:";
    wireDialog(id("rankDialog"));
    wireDialog(id("playerDialog"));
    const namePrompts = {
      vi: ["Đặt tên", "Đặt tên để gửi điểm lên bảng xếp hạng."],
      en: ["Set name", "Set a name to upload your scores."],
      ja: ["名前を設定", "名前を設定すると記録を送信できます。"],
      zh: ["设置名称", "设置名称后即可上传成绩。"],
      zht: ["設定名稱", "設定名稱後即可上傳成績。"],
      ko: ["이름 설정", "이름을 설정하면 기록이 순위표에 올라갑니다."],
      es: ["Poner nombre", "Elige un nombre para subir tus puntuaciones."],
      pt: ["Definir nome", "Defina um nome para enviar suas pontuações."],
      fr: ["Choisir un pseudo", "Définissez un pseudo pour envoyer vos scores."],
      de: ["Namen festlegen", "Lege einen Namen fest, um deine Punkte zu senden."],
      it: ["Imposta nome", "Imposta un nome per inviare i tuoi punteggi."],
      ru: ["Задать имя", "Укажите имя, чтобы отправить результаты."],
      id: ["Atur nama", "Atur nama untuk mengirim skor Anda."],
      th: ["ตั้งชื่อ", "ตั้งชื่อเพื่อส่งคะแนนขึ้นตารางอันดับ"],
      tr: ["Ad belirle", "Puanlarını göndermek için bir ad belirle."]
    };
    function drawBoard() {
      const p = player();
      const lang = getLang2();
      const [setNameLabel, needNameHint] = namePrompts[lang] || namePrompts.en;
      const avg = p.n ? (p.sum / p.n).toFixed(1) + "%" : "—";
      const myScore = p.n >= 3 ? bayesianScore(p.sum / p.n, p.n) : null;
      const scoreLabels = {vi:"Điểm", en:"Score", ja:"スコア", zh:"评分", zht:"評分",
        ko:"점수", es:"Puntos", pt:"Pontos", fr:"Score", de:"Punkte",
        it:"Punti", ru:"Баллы", id:"Skor", th:"คะแนน", tr:"Puan"};
      const scoreLabel = scoreLabels[lang] || scoreLabels.en;
      const progress = !p.name && p.n > 0
        ? needNameHint
        : p.n < 3
          ? t2(8).replace("{n}", 3 - p.n)
          : (board == null ? void 0 : board.me)
            ? t2(16) + " #" + board.me.rank
            : "";
      const roundsLabels = {vi:"Số vòng", en:"Rounds", ja:"回数", zh:"轮数", zht:"輪數",
        ko:"횟수", es:"Rondas", pt:"Rodadas", fr:"Manches", de:"Runden",
        it:"Turni", ru:"Раунды", id:"Ronde", th:"รอบ", tr:"Tur"};
      const roundsLabel = roundsLabels[lang] || roundsLabels.en;
      const avgLabel = lang === "vi" ? "Tỉ lệ TB" : t2(7);
      const scorePart = myScore != null ? scoreLabel + " " + myScore.toFixed(1) : "";
      id("rankStats").textContent = [scorePart, avgLabel + " " + avg, roundsLabel + " " + p.n, progress].filter(Boolean).join(" · ");
      id("renamePlayer").textContent = p.name ? t2(13) : setNameLabel;
      const list = id("rankList");
      const focusedKey = document.activeElement?.dataset?.rankSort;
      list.replaceChildren();
      if (retryTimer !== null) {
        list.textContent = t2(17);
        return;
      }
      if (!online || unavailable || !board || !board.items.length) {
        list.textContent = !online || unavailable ? t2(15) : !board ? "…" : t2(9);
        return;
      }
      const withScore = (e) => ({
        ...e,
        score: Number.isFinite(e.score) ? e.score : bayesianScore(e.avg, e.rounds)
      });
      const entries = board.items.map(withScore);
      if (board.me && !entries.some((e) => e.me)) entries.push(withScore(board.me));
      entries.sort((a, b) => {
        const aValid = Number.isFinite(a[sortKey]);
        const bValid = Number.isFinite(b[sortKey]);
        if (aValid !== bValid) return aValid ? -1 : 1;
        const diff = aValid ? a[sortKey] - b[sortKey] : 0;
        return (descending ? -diff : diff) || a.rank - b.rank;
      });
      const table = document.createElement("table");
      const header = table.createTHead().insertRow();
      for (const [label, key] of [[t2(16)], [t2(10)], [scoreLabel, "score"], [avgLabel, "avg"], [roundsLabel, "rounds"]]) {
        const th = document.createElement("th");
        th.scope = "col";
        if (key) {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.rankSort = key;
          button.textContent = label;
          if (key === "score") {
            button.title = lang === "vi"
              ? "Điểm tin cậy = (Tổng % + 10×85) / (Số vòng + 10)"
              : "Confidence score = (Total % + 10×85) / (Rounds + 10)";
          }
          if (key === sortKey) th.setAttribute("aria-sort", descending ? "descending" : "ascending");
          button.onclick = () => {
            descending = key === sortKey ? !descending : true;
            sortKey = key;
            drawBoard();
          };
          th.append(button);
        } else {
          th.textContent = label;
        }
        header.append(th);
      }
      const body = table.createTBody();
      for (const entry of entries) {
        const row = body.insertRow();
        if (entry.me) row.className = "self";
        row.insertCell().textContent = ["🥇", "🥈", "🥉"][entry.rank - 1] || "#" + entry.rank;
        row.insertCell().textContent = entry.name + (entry.me ? " · " + t2(14) : "");
        const scoreCell = row.insertCell();
        scoreCell.className = "rkScore";
        scoreCell.textContent = Number.isFinite(entry.score) ? entry.score.toFixed(1) : "—";
        row.insertCell().textContent = entry.avg.toFixed(1) + "%";
        row.insertCell().textContent = Number.isInteger(entry.rounds) ? entry.rounds : "—";
      }
      list.append(table);
      if (focusedKey) list.querySelector(`button[data-rank-sort="${focusedKey}"]`)?.focus({preventScroll:true});
    }
    let requests = Promise.resolve();
    function sync() {
      if (!online) {
        drawBoard();
        return;
      }
      requests = requests.then(async () => {
        if (retryTimer !== null) return;
        const p = player();
        const scores = p.pending.slice(0, 64);
        const send = p.name && (scores.length || p.rename);
        try {
          const scriptUrl = CONFIG.match.rankingScriptUrl.trim();
          const options = scriptUrl ? {
            method: "POST",
            // A simple cross-origin POST works with Apps Script's redirect to the JSON response.
            credentials: "omit",
            headers: { "Content-Type": "text/plain;charset=UTF-8" },
            body: JSON.stringify({ token, name: send ? p.name : "", scores: send ? scores : [] })
          } : {
            method: send ? "POST" : "GET",
            headers: { "X-Player-Token": token, ...send && { "Content-Type": "application/json" } },
            body: send ? JSON.stringify({ name: p.name, scores }) : void 0
          };
          const response = await fetch(scriptUrl || "/api/match-ranking", {
            ...options, signal: AbortSignal.timeout(scriptUrl ? 30000 : 8000)
          });
          if (!response.ok) throw Error();
          const result = await response.json();
          if (result.error === "Too many requests") {
            const seconds = Math.min(60, Math.max(1, Number(result.retryAfter) || 60));
            retryTimer = setTimeout(() => {
              retryTimer = null;
              sync();
            }, seconds * 1000);
            drawBoard();
            return;
          }
          if (!Array.isArray(result.items)) throw Error();
          if (scriptUrl && send && (!Array.isArray(result.ack) ||
              !scores.every(s => result.ack.includes(s.id)))) throw Error();
          board = result;
          unavailable = false;
          if (send) {
            const latest = player();
            const sent = new Set(scores.map((s) => s.id));
            latest.pending = latest.pending.filter((s) => !sent.has(s.id));
            if (latest.name === p.name) latest.rename = false;
            store.set(statsKey, latest);
            if (latest.pending.length) sync();
          }
        } catch {
          unavailable = true;
        }
        drawBoard();
      });
    }
    function openName() {
      id("playerName").value = player().name;
      id("playerDialog").showModal();
      id("playerName").select();
    }
    id("playerName").oninput = (e) => {
      e.target.value = [...e.target.value.replace(/[\p{Cc}\p{Cf}]/gu, "")].slice(0, 10).join("");
      e.target.setCustomValidity("");
    };
    id("playerForm").onsubmit = (e) => {
      e.preventDefault();
      const name = id("playerName").value.trim();
      if (!name) {
        id("playerName").setCustomValidity(t2(10));
        id("playerName").reportValidity();
        return;
      }
      const p = player();
      Object.assign(p, { name, rename: true });
      store.set(statsKey, p);
      id("playerDialog").close();
      sync();
    };
    id("renamePlayer").onclick = openName;
    id("showRanking").onclick = () => {
      drawBoard();
      id("rankDialog").showModal();
      sync();
    };
    window.addEventListener("online", sync);
    if (!player().name) openName();
    else sync();
    return {
      render() {
        const [setNameLabel] = namePrompts[getLang2()] || namePrompts.en;
        id("showRanking").querySelector("span").textContent = t2(1);
        for (const [key, i] of Object.entries({ rankTitle: 1, playerTitle: 10, playerNotice: 11, savePlayer: 12 })) id(key).textContent = t2(i);
        id("renamePlayer").textContent = player().name ? t2(13) : setNameLabel;
        document.querySelectorAll(".matchDialog [data-close]").forEach((b) => b.textContent = t2(4));
        if (id("rankDialog").open) drawBoard();
      },
      record(pct, id = freshId()) {
        const p = player();
        if (p.pending.some(score => score.id === id)) return;
        p.n++;
        p.sum += pct;
        p.pending.push({ id, pct });
        store.set(statsKey, p);
        drawBoard();
        if (p.name) sync();
      },
      getStats() {
        const p = player();
        return { n: p.n, sum: p.sum };
      }
    };
  }
  function runTossHalf({
    field: field2,
    renderer: renderer2,
    canvasEl: canvasEl2,
    knife: knife2,
    audio: audio2,
    onComplete
  }) {
    const { N, NY, SC, FA, FH } = field2;
    const { cs } = renderer2;
    const col = new Float32Array(N);
    let tot = 0;
    let y0 = 1e9;
    let y1 = -1;
    let x1 = -1;
    for (let y = 0; y < NY; y++) {
      for (let x = 0; x < N; x++) {
        const a = FA[y * N + x];
        if (a > 0.02) {
          col[x] += a;
          tot += a;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
          if (x > x1) x1 = x;
        }
      }
    }
    let acc = 0;
    let cut = Math.floor(N / 2);
    for (let x = 0; x < N; x++) {
      acc += col[x];
      if (acc >= tot / 2) {
        cut = x;
        break;
      }
    }
    const r = canvasEl2.getBoundingClientRect();
    const SX = (gx) => r.left + gx * cs;
    const SY = (gy) => r.top + gy * cs;
    const gap = Math.max(2, Math.round(1.3 * SC));
    const easeIO = (t2) => t2 < 0.5 ? 2 * t2 * t2 : 1 - Math.pow(-2 * t2 + 2, 2) / 2;
    let chunk = null;
    let plan = null;
    let moved = false;
    function makeChunk() {
      const gx0 = cut + gap;
      const gy0 = Math.max(0, y0 - 2);
      const gx1 = Math.min(N - 1, x1 + 2);
      const gy1 = Math.min(NY - 1, y1 + 2);
      const sw = gx1 - gx0 + 1;
      const sh = gy1 - gy0 + 1;
      const k = canvasEl2.width / N;
      const pc = document.createElement("canvas");
      pc.width = Math.max(1, Math.round(sw * k));
      pc.height = Math.max(1, Math.round(sh * k));
      const g = pc.getContext("2d");
      g.drawImage(canvasEl2, gx0 * k, gy0 * k, sw * k, sh * k, 0, 0, pc.width, pc.height);
      const mk = document.createElement("canvas");
      mk.width = Math.max(1, sw);
      mk.height = Math.max(1, sh);
      const mg = mk.getContext("2d");
      const md = mg.createImageData(mk.width, mk.height);
      for (let y = gy0; y <= gy1; y++) {
        for (let x = gx0; x <= gx1; x++) {
          const a = FA[y * N + x];
          if (a > 0.02) {
            const o = ((y - gy0) * mk.width + (x - gx0)) * 4;
            md.data[o + 3] = Math.min(255, a * 600);
          }
        }
      }
      mg.putImageData(md, 0, 0);
      g.globalCompositeOperation = "destination-in";
      g.drawImage(mk, 0, 0, pc.width, pc.height);
      for (let y = 0; y < NY; y++) {
        for (let x = cut; x < N; x++) {
          const i = y * N + x;
          FA[i] = 0;
          FH[i] = 0;
        }
      }
      field2.markFull();
      pc.className = "halfChunk";
      pc.style.width = sw * cs + "px";
      pc.style.height = sh * cs + "px";
      pc.style.left = SX(gx0) + "px";
      pc.style.top = SY(gy0) + "px";
      document.body.appendChild(pc);
      chunk = pc;
    }
    const T0 = performance.now();
    const top = y0 - 3 * SC;
    const bot = y1 + 3 * SC;
    const mid = (y0 + y1) / 2;
    const far = r.width - cut * cs + 60;
    let cleared = top;
    let scraped = false;
    knife2.state.ov = { x: SX(cut), y: SY(top), ang: -6, k: 0.22 };
    function step(now) {
      const t2 = now - T0;
      if (t2 < 260) {
        knife2.state.ov = { x: SX(cut), y: SY(top), ang: -6, k: 0.25 };
      } else if (t2 < 640) {
        const k = easeIO((t2 - 260) / 380);
        const gy = top + (bot - top) * k;
        knife2.state.ov = { x: SX(cut), y: SY(gy), ang: -6, k: 1 };
        if (!scraped) {
          scraped = true;
          audio2.scrapeSound();
        }
        for (let y = Math.max(0, Math.floor(cleared)); y <= Math.min(NY - 1, Math.floor(gy)); y++) {
          for (let x = Math.max(0, cut - gap); x <= Math.min(N - 1, cut + gap); x++) {
            const i = y * N + x;
            FA[i] = 0;
            FH[i] = 0;
          }
        }
        cleared = gy;
        field2.markDirty(cut - gap - 2, top, cut + gap + 2, gy + 2);
      } else if (t2 < 760) {
        knife2.state.ov = { x: SX(cut + gap * 0.5), y: SY(mid), ang: -24, k: 0.35 };
      } else if (t2 < 1180) {
        if (!chunk) makeChunk();
        const k = easeIO((t2 - 760) / 420);
        const dx = far * k;
        knife2.state.ov = { x: SX(cut + gap * 0.5) + dx, y: SY(mid) + 6 * k, ang: -24, k: 1 };
        chunk.style.transform = `translateX(${dx}px)`;
        chunk.style.opacity = String(1 - Math.max(0, (k - 0.6) / 0.4));
      } else if (!moved) {
        if (chunk) {
          chunk.remove();
          chunk = null;
        }
        if (!plan) {
          let sx = 0;
          let sw = 0;
          let lx = 1e9;
          for (let y = 0; y < NY; y++) {
            for (let x = 0; x < cut; x++) {
              const a = FA[y * N + x];
              if (a > 0.02) {
                sx += x * a;
                sw += a;
                if (x < lx) lx = x;
              }
            }
          }
          plan = { D: sw ? Math.round(N / 2 - sx / sw) : 0, lx, t: t2, done: 0 };
          if (plan.D < 3) moved = true;
        }
        const u = t2 - plan.t;
        knife2.state.ov = null;
        if (u >= 120 && u < 560) {
          const k = easeIO((u - 120) / 440);
          const want = Math.round(plan.D * k);
          const d = want - plan.done;
          if (d > 0) {
            field2.shiftRight(d, plan.lx + plan.done - 4, cut + plan.done + 4);
            plan.done = want;
          }
        } else if (u >= 560) {
          moved = true;
        }
      } else {
        if (chunk) chunk.remove();
        knife2.state.ov = null;
        onComplete();
        return;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  const ease = (k) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function paintCentre(field2, renderer2, canvasEl2) {
    let sx = 0;
    let sy = 0;
    let sw = 0;
    const { N, NY, FA } = field2;
    for (let y = 0; y < NY; y += 2) {
      for (let x = 0; x < N; x += 2) {
        const a = FA[y * N + x];
        if (a > 0.2) {
          sx += x * a;
          sy += y * a;
          sw += a;
        }
      }
    }
    const r = canvasEl2.getBoundingClientRect();
    return sw ? [r.left + sx / sw * renderer2.cs, r.top + sy / sw * renderer2.cs] : [r.left + r.width / 2, r.top + r.height / 2];
  }
  function flyToSlot({ hex, field: field2, renderer: renderer2, canvasEl: canvasEl2, resCardEl, done }) {
    const slot = resCardEl.querySelector(".slot");
    if (!slot) {
      done();
      return;
    }
    const [x0, y0] = paintCentre(field2, renderer2, canvasEl2);
    const d = document.createElement("div");
    d.className = "flyDab";
    d.style.background = hex;
    document.body.appendChild(d);
    const S0 = 84;
    d.style.width = d.style.height = S0 + "px";
    const set = (x, y, sx, sy, rot, rad) => {
      d.style.transform = `translate(${x - S0 / 2}px,${y - S0 / 2}px) rotate(${rot}deg) scale(${sx},${sy})`;
      d.style.borderRadius = rad;
    };
    set(x0, y0, 0.2, 0.2, 0, "50%");
    const t0 = performance.now();
    let landed = false;
    function step(now) {
      const t2 = now - t0;
      if (t2 < 380) {
        const k = t2 / 380;
        const s = 0.2 + 0.8 * (1 - Math.pow(1 - k, 3));
        const wob = Math.sin(k * Math.PI * 2.2) * (1 - k) * 0.22;
        set(x0, y0 - 36 * Math.sin(k * Math.PI / 2), s * (1 + wob), s * (1 - wob), 0, "50%");
      } else if (t2 < 380 + 620) {
        const r = slot.getBoundingClientRect();
        const x1 = r.left + r.width / 2;
        const y1 = r.top + r.height / 2;
        const k = ease((t2 - 380) / 620);
        const ys = y0 - 36;
        const x = x0 + (x1 - x0) * k;
        const y = ys + (y1 - ys) * k - Math.sin(k * Math.PI) * 90;
        const minDim = Math.min(r.width, r.height);
        const sc = 1 + (minDim / S0 - 1) * k;
        set(
          x,
          y,
          sc * (r.width / minDim * k + (1 - k)),
          sc * (r.height / minDim * k + (1 - k)),
          Math.sin(k * Math.PI) * -14,
          50 - 46 * k + "%"
        );
        d.style.opacity = k > 0.9 ? String(1 - (k - 0.9) / 0.1) : "1";
      } else if (!landed) {
        landed = true;
        d.remove();
        slot.classList.add("in");
        resCardEl.classList.add("bump");
        setTimeout(() => resCardEl.classList.remove("bump"), 260);
        setTimeout(done, 330);
        return;
      }
      if (!landed) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function playPerfectFx({ resCardEl, target, paints: paints2, kind }) {
    kind = kind || CONFIG.match.perfectFxStyle;
    if (!resCardEl) return;
    const shown = resCardEl.classList.contains("show");
    const R = (shown ? resCardEl : document.getElementById("dish") || document.body).getBoundingClientRect();
    const cx = R.left + R.width / 2;
    const cy = R.top + (shown ? R.height * 0.55 : R.height * 0.4);
    const L = document.createElement("div");
    L.className = "pfx";
    document.body.appendChild(L);
    setTimeout(() => L.remove(), 3600);
    if (kind === "A") {
      const cols = paints2.slice(0, 9).concat([{ hex: lc(target.hex), rgb: target.rgb }]);
      for (let i = 0; i < 28; i++) {
        const P = cols[i % cols.length];
        const d = document.createElement("div");
        d.className = "pd";
        const sz = 14 + Math.random() * 24;
        d.style.width = d.style.height = sz + "px";
        d.innerHTML = `<img src="${blobURL({ hex: lc(P.hex || "#888888"), rgb: P.rgb })}" alt="">`;
        L.appendChild(d);
        const a = Math.random() * Math.PI * 2;
        const rad = R.width * 0.38 + Math.random() * R.width * 0.42;
        const x1 = cx + Math.cos(a) * rad;
        const y1 = cy + Math.sin(a) * rad * 0.8;
        d.animate(
          [
            { transform: `translate(${cx - sz / 2}px,${cy - sz / 2}px) scale(.2) rotate(0deg)`, opacity: 1 },
            {
              transform: `translate(${x1 - sz / 2}px,${y1 - sz / 2}px) scale(1) rotate(${(Math.random() - 0.5) * 160}deg)`,
              opacity: 1,
              offset: 0.5
            },
            {
              transform: `translate(${x1 - sz / 2}px,${y1 - sz / 2 + 60}px) scale(.85) rotate(${(Math.random() - 0.5) * 200}deg)`,
              opacity: 0
            }
          ],
          {
            duration: 1500 + Math.random() * 400,
            easing: "cubic-bezier(.2,.8,.3,1)",
            fill: "forwards",
            delay: Math.random() * 90
          }
        );
      }
      resCardEl.animate(
        [{ transform: "scale(1)" }, { transform: "scale(.97)" }, { transform: "scale(1)" }],
        { duration: 260, delay: 520 }
      );
    }
    if (kind === "B") {
      if (shown) resCardEl.classList.add("gold");
      setTimeout(() => resCardEl.classList.remove("gold"), 3400);
      const W = window.innerWidth;
      const H = window.innerHeight;
      const confettiColors = ["#e2b54a", "#f6d77a", "#c9962e", "#fff4cf", "#e8456b", "#b8872a"];
      for (let i = 0; i < 70; i++) {
        const c = document.createElement("div");
        c.className = "cf";
        c.style.left = Math.random() * W + "px";
        c.style.background = confettiColors[i % confettiColors.length];
        L.appendChild(c);
        const dx = (Math.random() - 0.5) * 120;
        const rot = Math.random() * 900 - 450;
        c.animate(
          [
            { transform: "translate(0,0) rotate(0)" },
            { transform: `translate(${dx}px,${H + 40}px) rotate(${rot}deg)` }
          ],
          {
            duration: 2e3 + Math.random() * 1300,
            delay: Math.random() * 700,
            easing: "cubic-bezier(.3,.1,.6,1)",
            fill: "forwards"
          }
        );
      }
    }
    if (["C", "D", "E", "F"].includes(kind)) {
      const pc = shown && resCardEl.querySelector(".pct");
      if (pc) {
        pc.style.position = "relative";
        pc.querySelectorAll(".pnum").forEach((e) => e.remove());
        const o = pc.cloneNode(true);
        o.removeAttribute("id");
        o.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
        o.classList.add("pnum");
        o.style.backgroundImage = `linear-gradient(${target.hex},${target.hex})`;
        pc.appendChild(o);
        o.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 900,
          delay: 300,
          easing: "ease-out",
          fill: "forwards"
        });
      }
      const duo = shown && resCardEl.querySelector(".duo");
      const D = (duo || resCardEl).getBoundingClientRect();
      let t0 = 520;
      if (duo && kind === "C") {
        const hs = duo.children;
        if (hs[0]) {
          hs[0].animate(
            [{ transform: "translateX(0)" }, { transform: "translateX(6px)", offset: 0.45 }, { transform: "translateX(0)" }],
            { duration: 620, easing: "cubic-bezier(.5,0,.2,1)" }
          );
        }
        if (hs[1]) {
          hs[1].animate(
            [{ transform: "translateX(0)" }, { transform: "translateX(-6px)", offset: 0.45 }, { transform: "translateX(0)" }],
            { duration: 620, easing: "cubic-bezier(.5,0,.2,1)" }
          );
        }
        duo.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.035)", offset: 0.5 }, { transform: "scale(1)" }],
          { duration: 700, delay: 260, easing: "cubic-bezier(.3,1.4,.5,1)" }
        );
        for (let i = 0; i < 2; i++) {
          const rg = document.createElement("div");
          rg.className = "rng";
          rg.style.left = D.left + "px";
          rg.style.top = D.top + "px";
          rg.style.width = D.width + "px";
          rg.style.height = D.height + "px";
          L.appendChild(rg);
          rg.animate(
            [{ transform: "scale(1)", opacity: 0.9 }, { transform: "scale(1.18,1.5)", opacity: 0 }],
            { duration: 1100, delay: 560 + i * 260, easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" }
          );
        }
      }
      if (duo && kind === "D") {
        const sm = document.createElement("div");
        sm.className = "seam";
        duo.appendChild(sm);
        sm.animate(
          [
            { transform: "scaleX(.02)", opacity: 0 },
            { transform: "scaleX(.06)", opacity: 1, offset: 0.2 },
            { transform: "scaleX(1.25)", opacity: 0.85, offset: 0.6 },
            { transform: "scaleX(1.4)", opacity: 0 }
          ],
          { duration: 1300, delay: 150, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" }
        );
        setTimeout(() => sm.remove(), 1600);
        t0 = 700;
      }
      if (duo && kind === "E") {
        duo.style.transformStyle = "preserve-3d";
        duo.animate(
          [
            { transform: "perspective(600px) rotateX(0deg)" },
            { transform: "perspective(600px) rotateX(-360deg)" }
          ],
          { duration: 900, delay: 120, easing: "cubic-bezier(.5,0,.25,1)" }
        );
        t0 = 900;
      }
      if (duo && kind === "F") {
        duo.animate(
          [
            { boxShadow: "0 0 0 0 rgba(255,255,255,0)", transform: "translateY(0)" },
            {
              boxShadow: "0 0 0 3px rgba(255,255,255,.9),0 0 22px 8px rgba(190,205,255,.75),0 0 46px 14px rgba(255,190,225,.55)",
              transform: "translateY(-3px)",
              offset: 0.45
            },
            {
              boxShadow: "0 0 0 2px rgba(255,255,255,.6),0 0 16px 6px rgba(190,205,255,.45),0 0 34px 10px rgba(255,190,225,.3)",
              transform: "translateY(-2px)",
              offset: 0.75
            },
            { boxShadow: "0 0 0 0 rgba(255,255,255,0)", transform: "translateY(0)" }
          ],
          { duration: 2200, delay: 150, easing: "ease-in-out" }
        );
        t0 = 500;
      }
      if (duo) {
        const sh = document.createElement("div");
        sh.className = "shn2";
        duo.appendChild(sh);
        sh.animate(
          [
            { transform: "translateX(-120%) skewX(-20deg)", opacity: 0 },
            { opacity: 1, offset: 0.2 },
            { transform: "translateX(220%) skewX(-20deg)", opacity: 0 }
          ],
          { duration: 1100, delay: t0, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" }
        );
        setTimeout(() => sh.remove(), t0 + 1300);
      }
      const pts = [
        [0.02, 0.05],
        [0.97, 0],
        [0.5, -0.12],
        [1.03, 0.75],
        [-0.03, 0.85],
        [0.25, 1.1],
        [0.78, 1.12],
        [0.12, 0.4],
        [0.88, 0.42]
      ];
      pts.forEach(([u, v], i) => {
        const st = document.createElement("div");
        st.className = "str";
        const z = i < 5 ? 22 : 14;
        st.style.width = st.style.height = z + "px";
        st.style.left = D.left + u * D.width - z / 2 + "px";
        st.style.top = D.top + v * D.height - z / 2 + "px";
        st.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 0C12.9 7.2 16.8 11.1 24 12C16.8 12.9 12.9 16.8 12 24C11.1 16.8 7.2 12.9 0 12C7.2 11.1 11.1 7.2 12 0Z" fill="#ffffff"/></svg>';
        L.appendChild(st);
        st.animate(
          [
            { transform: "scale(0) rotate(-40deg)", opacity: 0 },
            { transform: "scale(1.15) rotate(10deg)", opacity: 1, offset: 0.4 },
            { transform: "scale(.9) rotate(30deg)", opacity: 1, offset: 0.6 },
            { transform: "scale(0) rotate(60deg)", opacity: 0 }
          ],
          { duration: 1100, delay: t0 + 180 + i * 110, easing: "ease-out", fill: "both" }
        );
      });
    }
  }
  function playTargetSheen(resCardEl) {
    if (!resCardEl || !resCardEl.classList.contains("show")) return;
    const duo = resCardEl.querySelector(".duo");
    const half = duo && duo.children[0];
    if (!half) return;
    if (getComputedStyle(half).position === "static") half.style.position = "relative";
    half.style.overflow = "hidden";
    const sh = document.createElement("div");
    sh.className = "shn2 shnT";
    half.appendChild(sh);
    sh.animate(
      [
        { transform: "translateX(-120%) skewX(-20deg)", opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: "translateX(260%) skewX(-20deg)", opacity: 0 }
      ],
      { duration: 1100, delay: 150, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" }
    );
    setTimeout(() => sh.remove(), 1500);
  }
  function wipeTargetSwatch(oldHex) {
    var _a, _b;
    const sq = document.querySelector("#mTarget .sq");
    if (!sq) return;
    const wrap = document.createElement("i");
    wrap.className = "sqWrap";
    wrap.style.background = oldHex;
    sq.replaceWith(wrap);
    wrap.appendChild(sq);
    sq.classList.add("wipe");
    (_a = document.querySelector("#mTarget .nm")) == null ? void 0 : _a.classList.add("rise");
    (_b = document.querySelector("#mTarget .hx")) == null ? void 0 : _b.classList.add("rise");
    setTimeout(() => {
      if (wrap.isConnected) {
        wrap.replaceWith(sq);
        sq.classList.remove("wipe");
      }
    }, 900);
  }
  // The missing shapes sit inside distinct painted regions in each composition (2 patches per scene).
  function drawRestoration(canvas, work, repairHex, originalPercent) {
    const c = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const shape = (path, color) => {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    };
    const disk = (x, y, r, color) => {
      c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI);
      c.fillStyle = color; c.fill();
    };
    const patches = work.patches || [{ hex: work.hex }, { hex: work.hex }];
    const step = work.step || 0;
    const repairs = work.repairs || [];
    const p0Color = (step > 0 && repairs[0]) ? repairs[0] : patches[0].hex;
    const p1Color = (step > 1 && repairs[1]) ? repairs[1] : patches[1].hex;

    let defs;
    if (work.scene === 0) {
      // 0: Evening hills
      c.fillStyle = "#efdcc4"; c.fillRect(0, 0, W, H);
      disk(447, 47, 24, "#dc805c");
      shape("M0 105 Q74 68 131 94 T266 82 Q340 59 430 89 T600 67 V180 H0Z", "#adada0");
      shape("M0 134 Q83 111 157 103 Q250 77 323 55 Q380 39 458 77 T600 110 V180 H0Z", p0Color);
      shape("M0 149 Q108 139 210 151 T397 143 Q494 114 600 133 V180 H0Z", p1Color);
      shape("M0 164 Q90 154 180 170 T360 170 Q460 158 600 164 V180 H0Z", "#334c48");
      for (const [x, y, h] of [[100, 158, 23], [110, 157, 31], [117, 158, 16], [492, 141, 15], [498, 141, 20]]) {
        shape(`M${x} ${y - h}l${h / 6} ${h * .68}h-2l4 ${h * .32}h-12l4 ${-h * .32}h-2Z`, "#304b43");
      }
      defs = [
        { path: "M271 94l17-7 12 3 13-10 19 5 9-4 8 10-5 9 5 13-14 5-8-3-16 7-14-4-14 4-3-11-12-5Z", left: 268, right: 350 },
        { path: "M154 148l15-5 17 4 11 9-4 11-14 5-16-4-11-9Z", left: 150, right: 201 }
      ];
    } else if (work.scene === 1) {
      // 1: The sail
      c.fillStyle = "#d9dfd9"; c.fillRect(0, 0, W, H);
      disk(105, 45, 21, "#f7d5a1");
      shape("M0 113 Q65 96 102 105 Q170 82 223 106 Q302 101 364 116 Q481 83 600 110 V140 H0Z", "#93a8a4");
      c.fillStyle = p1Color; c.fillRect(0, 119, W, 61);
      shape("M0 160 Q73 153 149 159 T325 160 T490 159 T600 161 V180 H0Z", "#476569");
      shape("M303 15 L306 140 H303Z", "#634939");
      shape("M299 22 Q266 72 192 123 Q245 115 299 127Z", p0Color);
      shape("M310 37 Q327 77 367 121 L310 124Z", "#eee1be");
      shape("M190 132 Q273 139 376 127 L353 143 Q279 155 214 143Z", "#584239");
      shape("M202 134 Q280 140 366 130 L362 134 Q278 144 208 138Z", "#cf9870");
      for (let i = 0; i < 19; i++) {
        const x = (i * 137) % 570, y = 149 + (i * 11) % 28;
        c.fillStyle = "rgba(255,249,229,0.22)"; c.fillRect(x, y, 9 + (i * 7) % 30, 1);
      }
      defs = [
        { path: "M258 87l9-6 7 1 5-9 8 2 4 8-2 10 3 9-8 5-8-2-10 5-9-5-8 1 4-9Z", left: 249, right: 293 },
        { path: "M424 134l16-5 16 4 10 9-5 11-15 5-16-4-9-9Z", left: 421, right: 470 }
      ];
    } else if (work.scene === 2) {
      // 2: Ceramic still life
      c.fillStyle = "#efe5d5"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#e3d6c2"; c.fillRect(0, 128, W, 52);
      shape("M75 128 H525 L560 180 H40 Z", "#d6c8b2");
      shape("M218 42 H262 L256 60 Q290 78 286 122 Q280 148 240 150 Q200 148 194 122 Q190 78 224 60 Z", p0Color);
      shape("M222 42 H258 V47 H222 Z", "rgba(255,255,255,0.28)");
      shape("M352 94 H396 L392 104 Q418 114 414 136 Q408 152 374 152 Q340 152 334 136 Q330 114 356 104 Z", p1Color);
      disk(152, 146, 14, "#c96f4b");
      disk(174, 150, 11, "#d9a441");
      defs = [
        { path: "M225 84l14-5 16 4 9 12-4 13-14 6-16-4-9-12Z", left: 221, right: 268 },
        { path: "M358 113l13-4 15 4 8 9-4 10-13 5-15-4-8-9Z", left: 354, right: 398 }
      ];
    } else if (work.scene === 3) {
      // 3: Autumn window
      c.fillStyle = "#e8dfd2"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#6c4e38"; c.fillRect(142, 14, 316, 144);
      c.fillStyle = p0Color; c.fillRect(154, 24, 292, 122);
      shape("M154 106 Q205 78 258 96 Q315 74 374 92 Q415 80 446 96 V146 H154 Z", p1Color);
      shape("M154 126 Q230 114 305 128 T446 122 V146 H154 Z", "#7c5a3c");
      c.fillStyle = "#6c4e38";
      c.fillRect(297, 24, 6, 122);
      c.fillRect(154, 83, 292, 6);
      c.fillStyle = "#593e2b";
      c.fillRect(132, 152, 336, 10);
      defs = [
        { path: "M192 40l15-5 16 4 8 10-4 12-15 5-15-4-8-11Z", left: 189, right: 235 },
        { path: "M352 103l15-5 16 4 8 10-4 11-15 5-16-4-7-10Z", left: 349, right: 395 }
      ];
    } else {
      // 4: Moonlit sea
      c.fillStyle = p0Color; c.fillRect(0, 0, W, H);
      disk(442, 46, 22, "#f7eac6");
      c.fillStyle = p1Color; c.fillRect(0, 110, W, 70);
      for (let i = 0; i < 9; i++) {
        c.fillStyle = "rgba(247,234,198,0.36)";
        c.fillRect(422 + (i % 3) * 6, 118 + i * 7, 36 - i * 2, 2);
      }
      shape("M0 132 Q62 110 124 126 L165 180 H0 Z", "#242c38");
      shape("M76 62 H92 L96 124 H72 Z", "#d8d6ce");
      shape("M73 54 H95 L84 42 Z", "#b5483a");
      disk(84, 58, 4, "#ffe28a");
      defs = [
        { path: "M245 36l16-5 17 4 9 11-4 12-16 5-17-4-9-11Z", left: 241, right: 291 },
        { path: "M314 130l16-5 17 4 9 10-4 11-16 5-17-4-8-10Z", left: 311, right: 360 }
      ];
    }

    const activeIdx = Math.min(step, 1);
    const active = defs[activeIdx];
    const area = new Path2D(active.path);
    c.save(); c.clip(area);
    if (repairHex) {
      // Left side is always Your repair; right side is Original.
      const edge = active.right - (active.right - active.left) * originalPercent / 100;
      c.fillStyle = repairHex;
      c.fillRect(0, 0, edge, H);
      if (originalPercent > 0 && originalPercent < 100) {
        c.fillStyle = "#fff9e9"; c.fillRect(edge, 0, 1, H);
      }
    } else {
      c.fillStyle = "#e6d7bb"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#c8b799"; c.lineWidth = 1;
      for (let x = active.left - H; x < active.right; x += 6) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + H, H); c.stroke();
      }
    }
    c.restore();

    // Fixed paper grain is continuous across the patch at both slider endpoints.
    for (let i = 1; i <= 1700; i++) {
      c.fillStyle = i % 3 ? "rgba(255,249,229,.12)" : "rgba(45,37,32,.09)";
      c.fillRect((i * 137 + i * i * 3) % W, (i * 73 + Math.floor(i / 7) * 13) % H, 1 + i % 4, 1);
    }
  }

  function exportRestorationPng({ work, title, avgPct, playerName, lang }) {
    const out = document.createElement("canvas");
    out.width = 600;
    out.height = 248;
    const ctx = out.getContext("2d");
    ctx.fillStyle = "#f9f6f0";
    ctx.fillRect(0, 0, 600, 248);

    const artCanvas = document.createElement("canvas");
    artCanvas.width = 600;
    artCanvas.height = 180;
    const finalHex = (work.repairs && work.repairs[1]) || work.patches[1].hex;
    drawRestoration(artCanvas, { ...work, step: 1 }, finalHex, 0);
    ctx.drawImage(artCanvas, 0, 0);

    ctx.fillStyle = "#e5ddd0";
    ctx.fillRect(0, 180, 600, 1);

    const p0 = (work.repairs && work.repairs[0]) || work.patches[0].hex;
    const p1 = (work.repairs && work.repairs[1]) || work.patches[1].hex;
    const drawDot = (x, hex) => {
      ctx.beginPath();
      ctx.arc(x, 214, 12, 0, Math.PI * 2);
      ctx.fillStyle = hex;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(0,0,0,0.16)";
      ctx.stroke();
    };
    drawDot(28, p0);
    drawDot(58, p1);

    ctx.fillStyle = "#2d2520";
    ctx.font = "800 16px system-ui, -apple-system, sans-serif";
    ctx.fillText(title, 82, 210);

    ctx.fillStyle = "#7a6f64";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    const byLbl = playerName ? (lang === "vi" ? `Phục chế: ${playerName}` : `Restored by ${playerName}`) : "Colormatching Studio";
    ctx.fillText(byLbl, 82, 230);

    ctx.textAlign = "right";
    ctx.fillStyle = "#2d2520";
    ctx.font = "900 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${avgPct}%`, 580, 212);
    ctx.fillStyle = "#8a7f74";
    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.fillText(new Date().toLocaleDateString(lang === "vi" ? "vi-VN" : "en-US"), 580, 230);

    const link = document.createElement("a");
    link.download = `restoration-${work.scene + 1}-${avgPct}pct.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  }

  Object.assign(CM, {
    famPaints,
    applySeasonPaints,
    setPaintHexList,
    bandOf,
    grpOf,
    isGB,
    scoreOf,
    createTargetGenerator,
    seededRng,
    bestReach,
    isPerfectRecipe,
    pickPaintsForHex,
    decodeChallenge,
    createShareChallengeModal,
    createCustomHexModal,
    bayesianScore,
    wireDialog,
    createRanking,
    freshId,
    runTossHalf,
    paintCentre,
    flyToSlot,
    playPerfectFx,
    playTargetSheen,
    wipeTargetSwatch,
    drawRestoration,
    exportRestorationPng
  });
})(window.CM = window.CM || {});
