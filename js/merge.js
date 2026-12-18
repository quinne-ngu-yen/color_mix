/* Merge mode: drag paints onto a blank canvas, drop one onto another and
   they merge at once into the subtractive mix of both recipes.
   Interaction model follows the "library + workspace" pattern of
   alchemy-style games: library on the side, free canvas, drop to combine. */
(function (CM) {
  "use strict";

  const {
    BASE_PAINTS,
    JAR_ORDER,
    hex2rgb,
    toHex,
    rgbToAbsorbance,
    mixColors,
    nameOf,
    hueKey,
    blobURL,
    lightPx,
    rng,
    store,
    resolveInitialLang,
    esc
  } = CM;

  const N = BASE_PAINTS.length;
  const MAX_DROPS = 48;
  const LIB_KEY = "cm_merge_lib";
  const BOARD_KEY = "cm_merge_board";
  const HIT_R = 46;

  const PAINTS = BASE_PAINTS.map((p) => {
    const rgb = hex2rgb(p.hex);
    return { ...p, rgb, abs: rgbToAbsorbance(rgb) };
  });

  /* ---------- pure helpers (exported for tests) ---------- */
  function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }

  function normalizeRecipe(rec) {
    let r = rec.map((v) => Math.max(0, Math.round(v || 0)));
    let total = r.reduce((s, v) => s + v, 0);
    if (!total) return null;
    if (total > MAX_DROPS) {
      const k = MAX_DROPS / total;
      r = r.map((v) => (v ? Math.max(1, Math.round(v * k)) : 0));
    }
    const g = r.reduce((s, v) => (v ? gcd(s, v) : s), 0) || 1;
    return r.map((v) => v / g);
  }

  function mergeRecipes(a, b) {
    return normalizeRecipe(a.map((v, i) => v + (b[i] || 0)));
  }

  function recipeRgb(rec) {
    const counts = {};
    rec.forEach((c, i) => { if (c) counts[i] = c; });
    return mixColors(counts, PAINTS);
  }

  function baseRecipe(i) {
    const r = new Array(N).fill(0);
    r[i] = 1;
    return r;
  }

  /* Library key: the named color a recipe lands on (base paints keep their own key). */
  function libKeyOf(rec) {
    const nz = rec.filter((v) => v > 0).length;
    if (nz === 1) return "p" + rec.findIndex((v) => v > 0);
    return nameOf(recipeRgb(rec)).base.toLowerCase();
  }

  Object.assign(CM, { normalizeRecipe, mergeRecipes, recipeRgb, libKeyOf, MERGE_MAX_DROPS: MAX_DROPS });

  const board = typeof document !== "undefined" && document.getElementById("mergeBoard");
  if (!board) return;

  /* ---------- i18n ---------- */
  const lang = resolveInitialLang();
  const TXT = {
    en: {
      hint: "Drag colors here.\nDrop one color onto another to merge them.",
      found: (n) => `${n} found`,
      search: "Search colors",
      sNew: "Newest", sHue: "Hue",
      clear: "🧹 Clear", tidy: "✨ Tidy",
      newColor: (n) => `New color: ${n}!`,
      same: "Same color — nothing new",
      empty: "No colors match",
      mix: "Mix", match: "Match", merge: "Merge", nav: "Game mode"
    },
    vi: {
      hint: "Kéo màu vào đây.\nThả một màu lên màu khác để gộp chúng.",
      found: (n) => `Đã tìm ${n}`,
      search: "Tìm màu",
      sNew: "Mới nhất", sHue: "Sắc độ",
      clear: "🧹 Dọn", tidy: "✨ Xếp gọn",
      newColor: (n) => `Màu mới: ${n}!`,
      same: "Cùng một màu — không có gì mới",
      empty: "Không có màu phù hợp",
      mix: "Pha tự do", match: "Pha theo mẫu", merge: "Gộp màu", nav: "Chế độ chơi"
    }
  };
  const T = TXT[lang] || TXT.en;

  function colorName(rec) {
    const nz = rec.filter((v) => v > 0).length;
    if (nz === 1) {
      const p = BASE_PAINTS[rec.findIndex((v) => v > 0)];
      return p[lang] || p.en;
    }
    const n = nameOf(recipeRgb(rec));
    return n[lang] || n.en;
  }

  /* ---------- state ---------- */
  let lib = loadLib();
  let insts = [];
  let nextId = 1;
  let sortMode = store.get("cm_merge_sort", "new");
  let query = "";

  function loadLib() {
    const saved = store.get(LIB_KEY, null);
    const out = [];
    const seen = new Set();
    const push = (rec, t) => {
      const r = normalizeRecipe(rec);
      if (!r) return;
      const key = libKeyOf(r);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ key, rec: r, hex: toHex(recipeRgb(r)), t });
    };
    JAR_ORDER.forEach((i, k) => push(baseRecipe(i), k));
    if (Array.isArray(saved)) {
      for (const it of saved) {
        if (it && Array.isArray(it.rec) && it.rec.length === N) push(it.rec, it.t || Date.now());
      }
    }
    return out;
  }
  function saveLib() {
    store.set(LIB_KEY, lib.filter((it) => !it.key.startsWith("p")).map(({ rec, t }) => ({ rec, t })));
  }
  function saveBoard() {
    const w = board.clientWidth || 1;
    const h = board.clientHeight || 1;
    store.set(BOARD_KEY, insts.map((it) => ({ rec: it.rec, x: it.x / w, y: it.y / h })));
  }

  /* ---------- DOM helpers ---------- */
  const grid = document.getElementById("mergeGrid");
  const hintEl = document.getElementById("mergeHint");
  const countEl = document.getElementById("mergeCount");
  const toastEl = document.getElementById("toast");
  let toastTimer = 0;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1600);
  }

  /* Paint dollop rendered by the shared engine (same impasto blob as the Mix jars). */
  function dollop(hex) {
    return `<img class="mBlob" alt="" draggable="false" src="${blobURL({ hex, rgb: hex2rgb(hex) })}">`;
  }

  function itemHtml(rec, hex) {
    return `${dollop(hex)}<span class="mName">${esc(colorName(rec))}</span>`;
  }

  /* ---------- library ---------- */
  function renderLib() {
    countEl.textContent = T.found(lib.length);
    let items = lib.slice();
    if (query) {
      const q = query.toLowerCase();
      items = items.filter((it) => colorName(it.rec).toLowerCase().includes(q) || it.hex.includes(q));
    }
    if (sortMode === "hue") items.sort((a, b) => hueKey(a.hex) - hueKey(b.hex));
    else items.sort((a, b) => a.t - b.t);
    grid.innerHTML = items.length
      ? items.map((it) => `<div class="mLibItem" data-key="${esc(it.key)}" title="${esc(it.hex)}">${itemHtml(it.rec, it.hex)}</div>`).join("")
      : `<div class="mEmpty">${esc(T.empty)}</div>`;
    document.querySelectorAll("#mergeSort button").forEach((b) => {
      b.classList.toggle("on", b.dataset.s === sortMode);
    });
  }

  function flashLib(key) {
    const el = grid.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (!el) return;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
  }

  /* ---------- board instances ---------- */
  function updateHint() {
    hintEl.classList.toggle("hide", insts.length > 0);
  }

  function placeEl(it) {
    it.el.style.left = it.x + "px";
    it.el.style.top = it.y + "px";
  }

  function clampToBoard(x, y) {
    const w = board.clientWidth;
    const h = board.clientHeight;
    return [Math.min(Math.max(x, 36), w - 36), Math.min(Math.max(y, 36), h - 44)];
  }

  function addInst(rec, x, y, fx) {
    const r = normalizeRecipe(rec);
    const hex = toHex(recipeRgb(r));
    const el = document.createElement("div");
    el.className = "mInst" + (fx ? " " + fx : "");
    el.innerHTML = itemHtml(r, hex);
    [x, y] = clampToBoard(x, y);
    const it = { id: nextId++, rec: r, hex, x, y, el };
    el.dataset.id = it.id;
    placeEl(it);
    board.appendChild(el);
    insts.push(it);
    updateHint();
    return it;
  }

  function removeInst(it, fade) {
    insts = insts.filter((o) => o !== it);
    if (fade) {
      it.el.classList.add("gone");
      setTimeout(() => it.el.remove(), 220);
    } else it.el.remove();
    updateHint();
  }

  function findTarget(x, y, except) {
    let best = null;
    let bd = HIT_R;
    for (const it of insts) {
      if (it === except) continue;
      const d = Math.hypot(it.x - x, it.y - y);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  /* Soft confetti dots instead of a hard ring. */
  function burst(x, y, hex, hex2) {
    for (let k = 0; k < 7; k++) {
      const d = document.createElement("i");
      d.className = "mSpark";
      const a = (k / 7) * Math.PI * 2 + Math.random() * 0.5;
      const r = 34 + Math.random() * 16;
      d.style.left = x + "px";
      d.style.top = y + "px";
      d.style.setProperty("--dx", Math.cos(a) * r + "px");
      d.style.setProperty("--dy", Math.sin(a) * r - 8 + "px");
      d.style.background = k % 3 === 2 && hex2 ? hex2 : hex;
      board.appendChild(d);
      setTimeout(() => d.remove(), 700);
    }
  }

  /* ---------- merge blob ----------
     Two paint dollops slide together like droplets (metaball union), round up,
     swirl their colors gently and settle into the mixed color. Shading uses the
     engine's lightPx, the same light as the Mix dollops, with a smooth glossy
     surface (no ridges or stripes). */
  const SMEAR_PX = 140;
  function smoothstep(a, b, x) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  function renderSmear(ctx, A, B, M, t, seed) {
    const W = SMEAR_PX;
    const im = ctx.createImageData(W, W);
    const D = im.data;
    const R = rng(seed);
    const ang = R() * Math.PI * 2;
    const dirx = Math.cos(ang);
    const diry = Math.sin(ang);
    const meet = smoothstep(0.02, 0.55, t);
    const r1 = W * 0.15;
    const sep = W * 0.15 * (1 - meet);
    const rad = r1 * (1 + 0.16 * meet);
    const swirl = 2.4 * smoothstep(0.15, 0.85, t);
    const mixK = smoothstep(0.35, 0.92, t);
    const c = W / 2;
    const hgt = new Float32Array(W * W);
    const al = new Float32Array(W * W);
    const cr = new Float32Array(W * W * 3);
    const rr2 = rad * rad;
    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        const px = x + 0.5 - c;
        const py = (y + 0.5 - c) * 1.04;
        const ax = px - dirx * sep, ay = py - diry * sep;
        const bx = px + dirx * sep, by = py + diry * sep;
        const da = ax * ax + ay * ay + 1;
        const db = bx * bx + by * by + 1;
        const f = rr2 / da + rr2 / db * (sep > 0.5 ? 1 : 0);
        const field = sep > 0.5 ? f : rr2 / (px * px + py * py + 1);
        if (field < 0.82) continue;
        const i = y * W + x;
        al[i] = smoothstep(0.82, 1.0, field);
        const q = Math.max(0, 1 - 1 / field);
        const rn = Math.min(1, Math.sqrt(px * px + py * py) / (rad * 1.1));
        hgt[i] = Math.pow(q, 0.42) * 0.62;
        const side = (px * dirx + py * diry);
        const rot = swirl * (1 - rn) * (1 - rn);
        const cs = Math.cos(rot), sn = Math.sin(rot);
        const sx = side * cs + (-px * diry + py * dirx) * sn;
        const band = smoothstep(-rad * 0.22, rad * 0.22, sx);
        for (let k = 0; k < 3; k++) {
          const ab = B[k] + (A[k] - B[k]) * band;
          cr[i * 3 + k] = ab + (M[k] - ab) * mixK;
        }
      }
    }
    const K = W * 0.42;
    for (let y = 1; y < W - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (al[i] <= 0) continue;
        const sh = lightPx(cr[i * 3], cr[i * 3 + 1], cr[i * 3 + 2], (hgt[i - 1] - hgt[i + 1]) * K, (hgt[i - W] - hgt[i + W]) * K);
        const o = i * 4;
        D[o] = sh[0] * 255;
        D[o + 1] = sh[1] * 255;
        D[o + 2] = sh[2] * 255;
        D[o + 3] = al[i] * 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  }

  function playSmear(x, y, recA, recB, merged, onDone) {
    const A = recipeRgb(recA);
    const B = recipeRgb(recB);
    const M = recipeRgb(merged);
    const cv = document.createElement("canvas");
    cv.className = "mSmear";
    cv.width = cv.height = SMEAR_PX;
    cv.style.left = x + "px";
    cv.style.top = y + "px";
    board.appendChild(cv);
    const ctx = cv.getContext("2d");
    const seed = (Math.random() * 1e9) >>> 0;
    const DUR = 520;
    const t0 = performance.now();
    let done = false;
    function frame(now) {
      const t = Math.min(1, (now - t0) / DUR);
      renderSmear(ctx, A, B, M, t, seed);
      if (t >= 0.94 && !done) { done = true; onDone(); }
      if (t < 1) requestAnimationFrame(frame);
      else {
        cv.classList.add("out");
        setTimeout(() => cv.remove(), 180);
      }
    }
    requestAnimationFrame(frame);
  }

  function doMerge(recA, target) {
    const merged = mergeRecipes(recA, target.rec);
    const { x, y } = target;
    const recB = target.rec;
    removeInst(target, false);
    const it = addInst(merged, x, y, "await");
    playSmear(x, y, recA, recB, merged, () => {
      it.el.classList.remove("await");
      it.el.classList.add("pop");
      burst(x, y, it.hex, toHex(recipeRgb(recB)));
    });
    const key = libKeyOf(merged);
    const exists = lib.find((o) => o.key === key);
    if (!exists) {
      lib.push({ key, rec: merged, hex: it.hex, t: Date.now() });
      saveLib();
      renderLib();
      flashLib(key);
      it.el.classList.add("isNew");
      toast(T.newColor(colorName(merged)));
    } else {
      flashLib(key);
      if (key === libKeyOf(recA) && merged.every((v, i) => v === recB[i])) toast(T.same);
    }
    saveBoard();
  }

  /* ---------- dragging ---------- */
  let drag = null;

  function boardPoint(cx, cy) {
    const r = board.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top, inside: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom };
  }

  function makeGhost(rec, hex, cx, cy) {
    const g = document.createElement("div");
    g.className = "mInst mGhost";
    g.innerHTML = itemHtml(rec, hex);
    g.style.left = cx + "px";
    g.style.top = cy + "px";
    document.body.appendChild(g);
    return g;
  }

  function setTargetMark(t) {
    if (drag.target === t) return;
    if (drag.target) drag.target.el.classList.remove("target");
    drag.target = t;
    if (t) t.el.classList.add("target");
  }

  function onDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const libEl = e.target.closest(".mLibItem");
    const instEl = e.target.closest(".mInst");
    if (!libEl && !instEl) return;
    e.preventDefault();
    let src;
    if (libEl) {
      const it = lib.find((o) => o.key === libEl.dataset.key);
      if (!it) return;
      src = { kind: "lib", rec: it.rec, hex: it.hex, el: libEl };
    } else {
      const it = insts.find((o) => o.id === +instEl.dataset.id);
      if (!it) return;
      src = { kind: "inst", inst: it, rec: it.rec, hex: it.hex };
    }
    drag = { src, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: false, ghost: null, target: null, pid: e.pointerId };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      drag.moved = true;
      if (drag.src.kind === "inst") drag.src.inst.el.classList.add("lifted");
      drag.ghost = makeGhost(drag.src.rec, drag.src.hex, e.clientX, e.clientY);
      document.body.classList.add("mDragging");
    }
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY + "px";
    const p = boardPoint(e.clientX, e.clientY);
    const except = drag.src.kind === "inst" ? drag.src.inst : null;
    setTargetMark(p.inside ? findTarget(p.x, p.y, except) : null);
    board.classList.toggle("over", p.inside);
  }

  function endDrag() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    if (drag.ghost) drag.ghost.remove();
    if (drag.target) drag.target.el.classList.remove("target");
    if (drag.src.kind === "inst") drag.src.inst.el.classList.remove("lifted");
    board.classList.remove("over");
    document.body.classList.remove("mDragging");
    drag = null;
  }

  let lastTap = { id: 0, t: 0 };

  function onUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const { src, moved } = drag;
    if (!moved) {
      endDrag();
      if (src.kind === "lib") {
        // tap a library color: drop it somewhere free near the middle of the canvas
        const w = board.clientWidth;
        const h = board.clientHeight;
        let x = w / 2, y = h / 2;
        for (let k = 0; k < 24 && findTarget(x, y, null); k++) {
          const a = k * 2.4;
          const r = 60 + k * 10;
          x = w / 2 + Math.cos(a) * r;
          y = h / 2 + Math.sin(a) * r * 0.7;
        }
        addInst(src.rec, x, y, "pop");
        saveBoard();
      } else {
        // double tap duplicates the color, like alchemy games
        const now = performance.now();
        if (lastTap.id === src.inst.id && now - lastTap.t < 340) {
          addInst(src.inst.rec, src.inst.x + 34, src.inst.y + 22, "pop");
          saveBoard();
          lastTap = { id: 0, t: 0 };
        } else lastTap = { id: src.inst.id, t: now };
      }
      return;
    }
    const p = boardPoint(e.clientX, e.clientY);
    const except = src.kind === "inst" ? src.inst : null;
    const target = p.inside ? findTarget(p.x, p.y, except) : null;
    endDrag();
    if (!p.inside) {
      if (src.kind === "inst") { removeInst(src.inst, true); saveBoard(); }
      return;
    }
    if (target) {
      if (src.kind === "inst") removeInst(src.inst, false);
      doMerge(src.rec, target);
      return;
    }
    if (src.kind === "inst") {
      [src.inst.x, src.inst.y] = clampToBoard(p.x, p.y);
      placeEl(src.inst);
      board.appendChild(src.inst.el); // bring to front
    } else {
      addInst(src.rec, p.x, p.y, "drop");
    }
    saveBoard();
  }

  function onCancel(e) {
    if (drag && e.pointerId === drag.pid) endDrag();
  }

  /* ---------- tools ---------- */
  function clearBoard() {
    insts.slice().forEach((it) => removeInst(it, true));
    saveBoard();
  }

  function tidyBoard() {
    const w = board.clientWidth;
    const cols = Math.max(1, Math.floor((w - 20) / 84));
    insts.forEach((it, i) => {
      it.x = 52 + (i % cols) * 84;
      it.y = 54 + Math.floor(i / cols) * 92;
      [it.x, it.y] = clampToBoard(it.x, it.y);
      placeEl(it);
    });
    saveBoard();
  }

  function restoreBoard() {
    const saved = store.get(BOARD_KEY, []);
    if (!Array.isArray(saved)) return;
    const w = board.clientWidth;
    const h = board.clientHeight;
    for (const s of saved) {
      if (s && Array.isArray(s.rec) && s.rec.length === N && normalizeRecipe(s.rec)) {
        addInst(s.rec, (+s.x || 0.5) * w, (+s.y || 0.5) * h);
      }
    }
  }

  /* ---------- wiring ---------- */
  function applyLang() {
    document.documentElement.lang = lang === "zht" ? "zh-Hant" : lang;
    document.title = "Colormerging";
    document.querySelectorAll(".modeNav").forEach((nav) => {
      nav.ariaLabel = T.nav;
      nav.querySelector('[data-mode="mix"]').textContent = T.mix;
      nav.querySelector('[data-mode="match"]').textContent = T.match;
      nav.querySelector('[data-mode="merge"]').textContent = T.merge;
    });
    hintEl.textContent = T.hint;
    document.getElementById("mergeQ").placeholder = T.search;
    document.getElementById("mergeClear").textContent = T.clear;
    document.getElementById("mergeTidy").textContent = T.tidy;
    document.querySelector('#mergeSort [data-s="new"]').textContent = T.sNew;
    document.querySelector('#mergeSort [data-s="hue"]').textContent = T.sHue;
  }

  document.addEventListener("pointerdown", onDown);
  document.getElementById("mergeClear").addEventListener("click", clearBoard);
  document.getElementById("mergeTidy").addEventListener("click", tidyBoard);
  document.getElementById("mergeQ").addEventListener("input", (e) => {
    query = e.target.value.trim();
    renderLib();
  });
  document.getElementById("mergeSort").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    sortMode = b.dataset.s;
    store.set("cm_merge_sort", sortMode);
    renderLib();
  });
  window.addEventListener("resize", () => {
    insts.forEach((it) => { [it.x, it.y] = clampToBoard(it.x, it.y); placeEl(it); });
  });

  applyLang();
  renderLib();
  restoreBoard();
  updateHint();
  document.body.classList.remove("cm-loading");
})(window.CM = window.CM || {});
