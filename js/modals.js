(function (CM) {
  "use strict";

  const {
    CONFIG,
    JAR_ORDER,
    GLOSS_LABELS,
    LANGS,
    ABOUT,
    SEASONS,
    SEASON_FAMILIES,
    FAMILY_ICONS,
    SEASON_ICONS,
    SEASON_SWATCHES,
    lc,
    esc,
    hex2rgb,
    toHex,
    nameOf,
    seasonOf,
    seasonName,
    seasonMatch,
    hueKey,
    formatColorValues,
    store,
    findNearestRecipe,
    bookDollop
  } = CM;

  function createSeasonPopover({ t: t2, getLang: getLang2, audio: audio2 }) {
    const pop = document.createElement("div");
    pop.id = "sselPop";
    pop.hidden = true;
    document.body.appendChild(pop);
    let activeCtx = null;
    function dotHTML(key) {
      if (key === "all") return '<i class="sdot all"></i>';
      if (SEASON_FAMILIES.includes(key)) {
        const f = SEASON_FAMILIES.indexOf(key);
        const c0 = SEASON_SWATCHES[SEASONS[f * 3]][0];
        const c1 = SEASON_SWATCHES[SEASONS[f * 3 + 1]][0];
        const c2 = SEASON_SWATCHES[SEASONS[f * 3 + 2]][0];
        return `<i class="sdot" style="background:conic-gradient(${c0} 0 33%,${c1} 0 66%,${c2} 0)"></i>`;
      }
      const sw = SEASON_SWATCHES[key];
      return `<i class="sdot" style="background:conic-gradient(${sw[0]} 0 33%,${sw[1]} 0 66%,${sw[2]} 0)"></i>`;
    }
    function buttonHTML(current) {
      const lang2 = getLang2();
      const label = current === "all" ? t2("palAll") : seasonName(current, lang2);
      return `<button type="button" class="sselBtn${current === "all" ? "" : " on"}">${dotHTML(current)}<span>${label}</span><svg width="10" height="6" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    }
    function close() {
      if (pop.hidden) return;
      pop.hidden = true;
      document.querySelectorAll(".sselBtn.open").forEach((b) => b.classList.remove("open"));
    }
    function open(btn, ctx) {
      activeCtx = ctx;
      const lang2 = getLang2();
      const { cur, cnt } = ctx;
      const fams = [[0, 3], [3, 6], [6, 9], [9, 12]];
      pop.innerHTML = `<button type="button" data-s="all" class="sopt allopt${cur === "all" ? " on" : ""}">${dotHTML("all")}<span>${t2("palAll")}</span></button>` + fams.map(([a, b], fi) => {
        const famKey = SEASON_FAMILIES[fi];
        const hasAny = SEASONS.slice(a, b).some((k) => cnt[k]);
        return `<div class="sfam"><button type="button" data-s="${famKey}" class="sopt sfamH${cur === famKey ? " on" : ""}${hasAny ? "" : " zero"}"><span class="sfi">${FAMILY_ICONS[fi]}</span><span>${seasonName(famKey, lang2)}</span><small>${t2("palAll")}</small></button>` + SEASONS.slice(a, b).map(
          (k) => `<button type="button" data-s="${k}" class="sopt${cur === k ? " on" : ""}${cnt[k] ? "" : " zero"}">${dotHTML(k)}<span>${seasonName(k, lang2)}</span></button>`
        ).join("") + `</div>`;
      }).join("");
      pop.hidden = false;
      btn.classList.add("open");
      const r = btn.getBoundingClientRect();
      const W = Math.min(460, window.innerWidth - 16);
      pop.style.width = W + "px";
      pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8)) + "px";
      const ph = pop.offsetHeight;
      pop.style.top = (r.bottom + 8 + ph > window.innerHeight && r.top - 8 - ph > 0 ? r.top - 8 - ph : r.bottom + 8) + "px";
    }
    function toggle(btn, ctx) {
      if (pop.hidden) {
        open(btn, ctx);
        audio2.stickyClick(0.2);
      } else {
        close();
      }
    }
    pop.addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.target.closest(".sopt");
      if (!b || b.classList.contains("zero")) return;
      const ctx = activeCtx;
      close();
      if (ctx) ctx.pick(b.dataset.s);
      audio2.stickyClick(0.25);
    });
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (!pop.hidden && !pop.contains(e.target) && !e.target.closest(".sselBtn")) close();
      },
      true
    );
    window.addEventListener("resize", close);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
    document.addEventListener(
      "scroll",
      (e) => {
        if (!pop.contains(e.target)) close();
      },
      true
    );
    function openFamilies(btn, ctx) {
      activeCtx = ctx;
      const lang2 = getLang2();
      pop.innerHTML = `<button type="button" data-s="all" class="sopt allopt${ctx.cur === "all" ? " on" : ""}">${dotHTML("all")}<span>${t2("palAll")}</span></button>` + SEASON_FAMILIES.map(
        (k, i) => `<button type="button" data-s="${k}" class="sopt${ctx.cur === k ? " on" : ""}">${dotHTML(k)}<span>${FAMILY_ICONS[i]} ${seasonName(k, lang2)}</span></button>`
      ).join("");
      pop.hidden = false;
      btn.classList.add("open");
      const r = btn.getBoundingClientRect();
      const W = Math.min(320, window.innerWidth - 16);
      pop.style.width = W + "px";
      pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - W / 2, window.innerWidth - W - 8)) + "px";
      pop.style.top = r.bottom + 8 + "px";
    }
    function toggleFamilies(btn, ctx) {
      if (pop.hidden) {
        openFamilies(btn, ctx);
        audio2.stickyClick(0.2);
      } else {
        close();
      }
    }
    return { buttonHTML, open, openFamilies, close, toggle, toggleFamilies };
  }

  function createPaletteSheet({ state: state2, t: t2, audio: audio2, onChange }) {
    const sheetEl = document.getElementById("palSheet");
    const headEl = sheetEl.querySelector(".psHead");
    const listEl = sheetEl.querySelector(".psList");
    const inputEl = document.getElementById("psInput");
    const createBtn = document.getElementById("psCreate");
    const doneBtn = document.getElementById("psDone");
    let sheetHex = null;
    let editId = null;
    let delConfirmId = null;
    function ensureFav() {
      let fav = state2.pals.find((p) => p.id === "fav");
      if (!fav) {
        fav = { id: "fav", name: t2("favName"), hexes: [] };
      }
      if (!Array.isArray(fav.hexes)) fav.hexes = [];
      state2.pals = [fav, ...state2.pals.filter((p) => p !== fav)];
      return fav;
    }
    function save() {
      ensureFav();
      state2.savePals();
    }
    function palDisplayName(p) {
      return p.id === "fav" ? "♥ " + t2("favName") : p.name;
    }
    function palsOf(hex) {
      const h = lc(hex);
      return state2.pals.filter((p) => p.hexes.includes(h));
    }
    function isFav(hex) {
      const fav = state2.pals.find((p) => p.id === "fav");
      return !!fav && fav.hexes.includes(lc(hex));
    }
    function toggleFav(hex) {
      const h = lc(hex);
      const fav = ensureFav();
      const idx = fav.hexes.indexOf(h);
      if (idx < 0) fav.hexes.push(h);
      else fav.hexes.splice(idx, 1);
      save();
      return idx < 0;
    }
    function tagEl(hex) {
      const n = palsOf(hex).length;
      const el = document.createElement("span");
      el.className = "tag" + (n ? " on" : "");
      el.textContent = n ? "✓" + (n > 1 ? n : "") : "+";
      el.dataset.tag = lc(hex);
      return el;
    }
    function chipsHTML(selected, list) {
      return `<button type="button" data-p="sel" class="sel${state2.tagMode ? " on" : ""}">${state2.tagMode ? t2("done") : t2("selMode")}</button><button type="button" data-p="all" class="${selected === "all" ? "on" : ""}">${t2("palAll")}<small>${list.length}</small></button>` + state2.pals.map(
        (p) => `<button type="button" data-p="${p.id}" class="${selected === p.id ? "on" : ""}${p.id === "fav" ? " fav" : ""}">${esc(palDisplayName(p))}<small>${p.hexes.length}</small></button>`
      ).join("") + `<button type="button" data-p="new" class="add">${t2("palNew")}</button>`;
    }
    function setTagMode(v) {
      state2.tagMode = v;
      document.body.classList.toggle("tagmode", v);
      audio2.stickyClick(0.25);
      onChange();
    }
    function render() {
      const h = sheetHex;
      headEl.innerHTML = h ? `<i style="background:${h}"></i><div>${t2("palAddTo")}<small>${h.toUpperCase()}</small></div>` : `<div>${t2("pals")}</div>`;
      listEl.innerHTML = state2.pals.length ? state2.pals.map((p) => {
        const on = h && p.hexes.includes(h);
        const nameSlot = editId === p.id ? `<input class="ren" value="${esc(p.name)}" maxlength="24">` : `<span class="nm">${esc(palDisplayName(p))}<small>${p.hexes.length}</small></span>`;
        const actions = p.id === "fav" ? "" : `<button type="button" class="ic ren">✎</button><button type="button" class="ic del${delConfirmId === p.id ? " q" : ""}">${delConfirmId === p.id ? t2("palDelQ") : "🗑"}</button>`;
        return `<div class="psRow${on ? " on" : ""}" data-id="${p.id}">${h ? `<span class="ck">${on ? "✓" : ""}</span>` : ""}${nameSlot}${actions}</div>`;
      }).join("") : `<div class="none">${t2("palNone")}</div>`;
      inputEl.placeholder = t2("palPh");
      createBtn.textContent = t2("palAdd");
      doneBtn.textContent = t2("done");
      const renInput = listEl.querySelector("input.ren");
      if (renInput) {
        renInput.focus();
        renInput.select();
      }
    }
    function commitRename() {
      const renInput = sheetEl.querySelector("input.ren");
      if (!renInput) return;
      const p = state2.pals.find((x) => x.id === editId);
      const val = renInput.value.trim();
      if (p && val) p.name = val;
      editId = null;
      save();
    }
    function open(hex) {
      sheetHex = hex ? lc(hex) : null;
      editId = null;
      delConfirmId = null;
      render();
      sheetEl.classList.add("show");
    }
    function close() {
      commitRename();
      sheetEl.classList.remove("show");
      onChange();
    }
    function createPalette() {
      const val = inputEl.value.trim();
      if (!val) return;
      const pal = {
        id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        name: val,
        hexes: sheetHex ? [sheetHex] : []
      };
      state2.pals.push(pal);
      save();
      inputEl.value = "";
      audio2.stickyClick(0.3);
      render();
    }
    sheetEl.addEventListener("click", (e) => {
      if (e.target === sheetEl) {
        close();
        return;
      }
      const row = e.target.closest(".psRow");
      if (!row) return;
      const p = state2.pals.find((x) => x.id === row.dataset.id);
      if (!p) return;
      if (p.id === "fav" && e.target.closest(".del,.ren")) return;
      if (e.target.closest(".del")) {
        if (delConfirmId === p.id) {
          state2.pals = state2.pals.filter((x) => x !== p);
          if (state2.palSel === p.id) state2.palSel = "all";
          if (state2.bookPal === p.id) state2.bookPal = "all";
          delConfirmId = null;
          save();
        } else {
          delConfirmId = p.id;
        }
        render();
        return;
      }
      if (e.target.closest(".ren") && !e.target.closest("input")) {
        if (editId === p.id) commitRename();
        else {
          commitRename();
          editId = p.id;
        }
        delConfirmId = null;
        render();
        return;
      }
      if (e.target.closest("input")) return;
      if (sheetHex) {
        const idx = p.hexes.indexOf(sheetHex);
        if (idx < 0) p.hexes.push(sheetHex);
        else p.hexes.splice(idx, 1);
        save();
        audio2.stickyClick(0.25);
      }
      delConfirmId = null;
      render();
    });
    sheetEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.classList.contains("ren")) {
        commitRename();
        render();
      }
    });
    sheetEl.addEventListener("focusout", (e) => {
      if (e.target.classList && e.target.classList.contains("ren")) {
        setTimeout(() => {
          if (editId) {
            commitRename();
            render();
          }
        }, 120);
      }
    });
    createBtn.addEventListener("click", createPalette);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") createPalette();
    });
    doneBtn.addEventListener("click", close);
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target.closest && e.target.closest("[data-tag]")) e.stopPropagation();
      },
      true
    );
    document.addEventListener(
      "click",
      (e) => {
        const el = e.target.closest && e.target.closest("[data-tag]");
        if (!el) return;
        e.stopPropagation();
        e.preventDefault();
        open(el.dataset.tag);
      },
      true
    );
    return {
      open,
      close,
      isFav,
      toggleFav,
      palsOf,
      tagEl,
      chipsHTML,
      setTagMode,
      focusInput: () => setTimeout(() => inputEl.focus(), 50)
    };
  }

  function createBulkDeleteController({ getLang, audio, onDeleteMany, onRender }) {
    let active = false;
    let confirmMode = null;
    let confirmTimer = 0;
    const selected = new Set();
    let lastAllHexes = [];

    const clearConfirm = () => {
      confirmMode = null;
      clearTimeout(confirmTimer);
    };

    const reset = () => {
      active = false;
      selected.clear();
      clearConfirm();
    };

    const setActive = (next) => {
      active = !!next;
      if (!active) selected.clear();
      clearConfirm();
      audio.stickyClick(0.25);
      onRender();
    };

    const toggleHex = (hex) => {
      const h = lc(hex);
      if (!h) return;
      clearConfirm();
      if (selected.has(h)) selected.delete(h);
      else selected.add(h);
      audio.stickyClick(selected.has(h) ? 0.45 : 0.25);
      onRender();
    };

    const syncBar = (barEl, allHexes) => {
      if (!barEl) return;
      lastAllHexes = [...new Set(allHexes.map((h) => lc(h)).filter(Boolean))];
      for (const h of [...selected]) {
        if (!lastAllHexes.includes(h)) selected.delete(h);
      }
      if (!lastAllHexes.length || !onDeleteMany) {
        barEl.hidden = true;
        barEl.replaceChildren();
        return;
      }
      barEl.hidden = false;
      const vi = getLang() === "vi";
      const allPicked = lastAllHexes.length > 0 && selected.size === lastAllHexes.length;
      const count = selected.size;
      if (active) {
        const selAllLbl = allPicked ? (vi ? "Bỏ chọn" : "Unselect") : (vi ? "Chọn hết" : "Select all");
        const delSelLbl = confirmMode === "selected"
          ? (vi ? `Xóa ${count} màu?` : `Delete ${count}?`)
          : (vi ? `🗑 Xóa (${count})` : `🗑 Delete (${count})`);
        const doneLbl = vi ? "✕ Xong" : "✕ Done";
        barEl.innerHTML =
          `<button type="button" class="bulkBtn" data-bulk="toggleAll">${esc(selAllLbl)}</button>` +
          `<button type="button" class="bulkBtn danger${confirmMode === "selected" ? " q" : ""}" data-bulk="delSel" ${count ? "" : "disabled"}>${esc(delSelLbl)}</button>` +
          `<button type="button" class="bulkBtn" data-bulk="exit">${esc(doneLbl)}</button>`;
      } else {
        const pickLbl = vi ? "☑ Chọn nhiều" : "☑ Select";
        const delAllLbl = confirmMode === "all"
          ? (vi ? `Xóa tất cả (${lastAllHexes.length})?` : `Delete all (${lastAllHexes.length})?`)
          : (vi ? `🗑 Xóa tất cả (${lastAllHexes.length})` : `🗑 Delete all (${lastAllHexes.length})`);
        barEl.innerHTML =
          `<button type="button" class="bulkBtn" data-bulk="enter">${esc(pickLbl)}</button>` +
          `<button type="button" class="bulkBtn danger${confirmMode === "all" ? " q" : ""}" data-bulk="delAll">${esc(delAllLbl)}</button>`;
      }
    };

    const handleBarClick = (e) => {
      const btn = e.target.closest("[data-bulk]");
      if (!btn || btn.disabled) return;
      const act = btn.dataset.bulk;
      if (act === "enter") { setActive(true); return; }
      if (act === "exit") { setActive(false); return; }
      if (act === "toggleAll") {
        clearConfirm();
        if (selected.size === lastAllHexes.length) selected.clear();
        else lastAllHexes.forEach((h) => selected.add(h));
        audio.stickyClick(0.3);
        onRender();
        return;
      }
      if (act === "delSel" || act === "delAll") {
        const mode = act === "delSel" ? "selected" : "all";
        const list = mode === "selected" ? [...selected] : lastAllHexes.slice();
        if (!list.length) return;
        if (confirmMode === mode) {
          clearConfirm();
          active = false;
          selected.clear();
          onDeleteMany(list);
        } else {
          clearConfirm();
          confirmMode = mode;
          audio.stickyClick(0.2);
          onRender();
          confirmTimer = setTimeout(() => {
            confirmMode = null;
            onRender();
          }, 2600);
        }
      }
    };

    return {
      isActive: () => active,
      has: (hex) => selected.has(lc(hex)),
      reset,
      toggleHex,
      syncBar,
      handleBarClick
    };
  }

  function createSwatchBook({ state: state2, t: t2, getLang: getLang2, audio: audio2, paletteSheet: paletteSheet2, seasonPopover: seasonPopover2, onSelectFromBook, onDeleteColor }) {
    var _a, _b;
    const ovEl = document.getElementById("bookOv");
    const gridEl = document.getElementById("bookGrid");
    const countEl = document.getElementById("bookCount");
    const searchWrap = document.getElementById("bookSearch");
    const searchInput = document.getElementById("bookQ");
    const searchClear = document.getElementById("bookQx");
    const sortEl = document.getElementById("bSort");
    const viewEl = document.getElementById("bView");
    const palChipsEl = document.getElementById("bookPalChips");
    const seasonRowEl = document.getElementById("seasonRow");
    const seasonLblEl = document.getElementById("seasonLbl");
    const seasonChipsEl = document.getElementById("seasonChips");
    const closeBtn = document.getElementById("bookClose");
    let query = "";
    let sortMode = store.get("cm_bsort", "new");
    let viewMode = store.get("cm_bview", "blob");
    if (!["blob", "flat"].includes(viewMode)) viewMode = "blob";
    let bookSeason = "all";
    let bookSeasonCounts = {};
    let showLimit = CONFIG.pageSize;
    let renderToken = 0;
    let delConfirmHex = null;
    let delResetTimer = 0;
    const bulkBar = document.createElement("div");
    bulkBar.className = "bulkBar bookBulk";
    bulkBar.hidden = true;
    gridEl.parentNode.insertBefore(bulkBar, gridEl);
    const bulk = createBulkDeleteController({
      getLang: getLang2,
      audio: audio2,
      onDeleteMany: onDeleteColor
        ? (hexes) => {
            const card = gridEl.closest(".card");
            const sc = card ? card.scrollTop : 0;
            onDeleteColor({ hexes, palId: state2.bookPal });
            show();
            if (card) card.scrollTop = sc;
          }
        : null,
      onRender: () => {
        const card = gridEl.closest(".card");
        const sc = card ? card.scrollTop : 0;
        show();
        if (card) card.scrollTop = sc;
      }
    });
    bulkBar.addEventListener("click", bulk.handleBarClick);
    const clearDelConfirm = () => {
      delConfirmHex = null;
      clearTimeout(delResetTimer);
      gridEl.querySelectorAll(".delSw.q").forEach((el) => {
        el.classList.remove("q");
        el.textContent = "×";
      });
    };
    function recipeName(item) {
      const lang2 = getLang2();
      const p = state2.paints.find((x) => lc(x.hex) === lc(item.h));
      if (p && p[lang2]) return p[lang2];
      if (item[lang2]) return item[lang2];
      const nm = nameOf(hex2rgb(item.h));
      return nm[lang2] || item.en;
    }
    function isOpen() {
      return ovEl.classList.contains("show");
    }
    function show() {
      const lang2 = getLang2();
      const book2 = state2.book;
      const foundSet = new Set(book2.map((b) => nameOf(hex2rgb(b.hex)).base));
      countEl.innerHTML = `${t2("found")} <b>${foundSet.size}</b>`;
      if (!book2.length) {
        gridEl.innerHTML = `<div class="empty" style="grid-column:span 3">🎨 ${t2("empty")}</div>`;
      }
      if (state2.bookPal !== "all" && !state2.pals.some((p) => p.id === state2.bookPal)) {
        state2.bookPal = "all";
      }
      searchInput.placeholder = t2("searchPh");
      const activePal = state2.pals.find((p) => p.id === state2.bookPal);
      let shown = book2;
      if (activePal) {
        const seen = /* @__PURE__ */ new Set();
        shown = [];
        for (const b of book2) {
          const h = lc(b.hex);
          if (activePal.hexes.includes(h) && !seen.has(h)) {
            seen.add(h);
            shown.push(b);
          }
        }
        for (const h of activePal.hexes) {
          if (!seen.has(h)) {
            shown.push({ hex: h, rec: [] });
          }
        }
      }
      const q = query.trim().toLowerCase().replace(/^#/, "");
      searchWrap.classList.toggle("has", !!q);
      searchWrap.style.display = book2.length ? "" : "none";
      if (q) {
        shown = shown.filter((b) => {
          const nm = nameOf(hex2rgb(b.hex));
          const sn = seasonName(seasonOf(b.hex), lang2);
          return b.hex.toLowerCase().replace("#", "").includes(q) || String(nm[lang2]).toLowerCase().includes(q) || String(nm.en).toLowerCase().includes(q) || sn.toLowerCase().includes(q);
        });
      }
      if (bookSeason !== "all") {
        shown = shown.filter((b) => seasonMatch(b.hex, bookSeason));
      }
      {
        const cnt = {};
        book2.forEach((b) => {
          const k2 = seasonOf(b.hex);
          cnt[k2] = (cnt[k2] || 0) + 1;
        });
        bookSeasonCounts = cnt;
        seasonLblEl.textContent = t2("season12");
        seasonPopover2.close();
        seasonChipsEl.innerHTML = seasonPopover2.buttonHTML(bookSeason);
        seasonRowEl.style.display = book2.length ? "" : "none";
      }
      if (sortMode === "hex") {
        shown = shown.slice().sort((a, b) => lc(a.hex) < lc(b.hex) ? -1 : 1);
      } else if (sortMode === "hue") {
        shown = shown.slice().sort((a, b) => hueKey(a.hex) - hueKey(b.hex));
      }
      sortEl.style.display = book2.length > 1 ? "" : "none";
      viewEl.style.display = book2.length ? "" : "none";
      viewEl.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === viewMode));
      gridEl.classList.remove("v-blob", "v-flat");
      gridEl.classList.add("v-" + viewMode);
      sortEl.querySelectorAll("button").forEach((b) => {
        b.textContent = t2({ hex: "sortHex", hue: "sortHue" }[b.dataset.s] || "sortNew");
        b.classList.toggle("on", b.dataset.s === sortMode);
      });
      {
        palChipsEl.innerHTML = paletteSheet2.chipsHTML(
          state2.bookPal,
          book2.map((b) => b.hex)
        );
        palChipsEl.style.display = book2.length ? "" : "none";
      }
      if (book2.length && !shown.length) {
        gridEl.innerHTML = `<div class="empty" style="grid-column:1/-1">${q ? t2("noHit") : t2("palEmpty")}</div>`;
      }
      const allMatchingHexes = shown.map((b) => b.hex);
      bulk.syncBar(bulkBar, book2.length ? allMatchingHexes : []);
      gridEl.classList.toggle("bulkPick", bulk.isActive());
      const total = shown.length;
      shown = shown.slice(0, showLimit);
      if (book2.length && total) {
        const delLabel = lang2 === "vi" ? "Xóa màu" : "Delete color";
        const picking = bulk.isActive();
        gridEl.innerHTML = shown.map((b) => {
          const rgb = hex2rgb(b.hex);
          const nm = nameOf(rgb);
          const tagCount = paletteSheet2.palsOf(b.hex).length;
          const tagHtml = `<span class="tag${tagCount ? " on" : ""}" data-tag="${lc(b.hex)}">${tagCount ? "✓" + (tagCount > 1 ? tagCount : "") : "+"}</span>`;
          const delHtml = onDeleteColor && !picking ? `<span class="delSw" role="button" tabindex="0" data-del-hex="${lc(b.hex)}" aria-label="${esc(delLabel)}" title="${esc(delLabel)}">×</span>` : "";
          const checked = picking && bulk.has(b.hex);
          const chkHtml = picking ? `<span class="pickChk${checked ? " on" : ""}">${checked ? "✓" : ""}</span>` : "";
          const sk = seasonOf(b.hex);
          const seasonHtml = `<span class="se">${SEASON_ICONS[sk]} ${seasonName(sk, lang2)}</span>`;
          const recipeHtml = b.rec && b.rec.length ? `<div class="bkr">${b.rec.map((r) => `<i style="--c:${r.h}">${recipeName(r)}×${r.n}</i>`).join("")}</div>` : "";
          return `<div class="bk${checked ? " delSel" : ""}" data-hex="${b.hex}">` + chkHtml + delHtml + tagHtml + `<div class="bkimg"></div><div class="t">${nm[lang2]}<span class="hx" data-copy="${b.hex.toUpperCase()}">${b.hex.toUpperCase()}<i>⧉</i></span><span class="cv">${formatColorValues(b.hex)}</span>` + seasonHtml + recipeHtml + `</div></div>`;
        }).join("");
      }
      if (total > showLimit) {
        const moreBtn = document.createElement("button");
        moreBtn.type = "button";
        moreBtn.className = "moreBtn";
        moreBtn.style.gridColumn = "1/-1";
        moreBtn.textContent = `${t2("more")} (${total - showLimit})`;
        moreBtn.onclick = () => {
          showLimit += CONFIG.pageSize;
          const sc = gridEl.closest(".card").scrollTop;
          show();
          gridEl.closest(".card").scrollTop = sc;
        };
        gridEl.appendChild(moreBtn);
      }
      const items = [...gridEl.querySelectorAll(".bk")];
      let k = 0;
      const tok = ++renderToken;
      if (viewMode === "flat") {
        items.forEach((el) => {
          const d = document.createElement("div");
          d.className = "bkf";
          d.style.background = el.dataset.hex;
          el.querySelector(".bkimg").appendChild(d);
        });
        k = items.length;
      } else {
        items.forEach((el) => {
          const c = document.createElement("canvas");
          c.className = "bkc";
          c.width = c.height = 180;
          el.querySelector(".bkimg").appendChild(c);
        });
      }
      const step = () => {
        if (tok !== renderToken) return;
        const t0 = performance.now();
        while (k < items.length && performance.now() - t0 < 12) {
          const el = items[k++];
          const src = bookDollop(el.dataset.hex);
          el.querySelector("canvas").getContext("2d").drawImage(src, 0, 0);
        }
        if (k < items.length) requestAnimationFrame(step);
      };
      step();
      ovEl.classList.add("show");
      gridEl.querySelectorAll(".bk").forEach((el) => {
        el.onclick = (e) => {
          if (e.target.closest(".delSw, [data-tag], [data-copy]")) return;
          if (bulk.isActive()) {
            bulk.toggleHex(el.dataset.hex);
            return;
          }
          if (onSelectFromBook(el.dataset.hex)) {
            close();
          }
        };
      });
    }
    function handleBookDelete(btn) {
      if (!onDeleteColor) return;
      const hx = btn.dataset.delHex;
      if (!hx) return;
      if (delConfirmHex === hx && btn.classList.contains("q")) {
        clearDelConfirm();
        const card = gridEl.closest(".card");
        const sc = card ? card.scrollTop : 0;
        onDeleteColor({ hex: hx, palId: state2.bookPal });
        show();
        if (card) card.scrollTop = sc;
      } else {
        clearDelConfirm();
        delConfirmHex = hx;
        btn.classList.add("q");
        btn.textContent = getLang2() === "vi" ? "Xóa?" : "Del?";
        audio2.stickyClick(0.2);
        delResetTimer = setTimeout(clearDelConfirm, 2600);
      }
    }
    gridEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".delSw")) e.stopPropagation();
    }, true);
    gridEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".delSw");
      if (!btn) {
        if (delConfirmHex) clearDelConfirm();
        return;
      }
      e.stopPropagation();
      e.preventDefault();
      handleBookDelete(btn);
    });
    gridEl.addEventListener("keydown", (e) => {
      const btn = e.target.closest(".delSw");
      if (btn && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        e.stopPropagation();
        handleBookDelete(btn);
      }
    });
    function close() {
      clearDelConfirm();
      bulk.reset();
      ovEl.classList.remove("show");
    }
    viewEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.dataset.v === viewMode) return;
      viewMode = b.dataset.v;
      store.set("cm_bview", viewMode);
      const sc = gridEl.closest(".card").scrollTop;
      show();
      gridEl.closest(".card").scrollTop = sc;
      audio2.stickyClick(0.25);
    });
    sortEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.dataset.s === sortMode) return;
      sortMode = b.dataset.s;
      store.set("cm_bsort", sortMode);
      showLimit = CONFIG.pageSize;
      show();
      audio2.stickyClick(0.25);
    });
    let searchTimer = 0;
    searchInput.addEventListener("input", (e) => {
      query = e.target.value;
      showLimit = CONFIG.pageSize;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(show, 120);
    });
    searchClear.addEventListener("click", () => {
      query = "";
      searchInput.value = "";
      show();
      searchInput.focus();
    });
    palChipsEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.p === "sel") {
        paletteSheet2.setTagMode(!state2.tagMode);
        return;
      }
      if (b.dataset.p === "new") {
        paletteSheet2.open(null);
        paletteSheet2.focusInput();
        return;
      }
      state2.bookPal = b.dataset.p;
      showLimit = CONFIG.pageSize;
      show();
      audio2.stickyClick(0.25);
    });
    seasonChipsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".sselBtn");
      if (!b) return;
      e.stopPropagation();
      seasonPopover2.toggle(b, {
        cur: bookSeason,
        cnt: bookSeasonCounts,
        pick: (k) => {
          bookSeason = k;
          showLimit = CONFIG.pageSize;
          show();
        }
      });
    });
    closeBtn.addEventListener("click", close);
    ovEl.addEventListener("click", (e) => {
      if (e.target === ovEl) close();
    });
    (_a = document.getElementById("bookBtn")) == null ? void 0 : _a.addEventListener("click", show);
    (_b = document.getElementById("selBook")) == null ? void 0 : _b.addEventListener("click", show);
    return { show, close, isOpen };
  }

  const MENU_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  function createMenuModals({
    state: state2,
    t: t2,
    getLang: getLang2,
    setLang,
    audio: audio2,
    onHandChange,
    aboutData = ABOUT,
    appName = CONFIG.appName
  }) {
    const menuEl = document.getElementById("cfMenu");
    const langMenuEl = document.getElementById("langMenu");
    const langGridEl = langMenuEl.querySelector(".lm");
    const menuBtns = [
      document.getElementById("mixMenuBtn"),
      document.getElementById("selMenuBtn")
    ].filter(Boolean);
    menuBtns.forEach((btn) => {
      btn.innerHTML = MENU_SVG;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        menuOpenFrom === btn ? closeMenu() : openMenu(btn);
      });
    });
    const miLang = document.getElementById("cfMiLang");
    const miLangTxt = document.getElementById("cfMiLangTxt");
    const miLangVal = document.getElementById("cfMiLangVal");
    const miSnd = document.getElementById("cfMiSnd");
    const miSndIco = document.getElementById("cfMiSndIco");
    const miSndTxt = document.getElementById("cfMiSndTxt");
    const miSndVal = document.getElementById("cfMiSndVal");
    const miHand = document.getElementById("cfMiHand");
    const miHandTxt = document.getElementById("cfMiHandTxt");
    const miHandVal = document.getElementById("cfMiHandVal");
    const miAbout = document.getElementById("cfMiAbout");
    const miAboutTxt = document.getElementById("cfMiAboutTxt");
    const creditSep = document.getElementById("cfCreditSep");
    const creditEl = document.getElementById("cfCredit");
    const abOv = document.getElementById("abOv");
    const abCard = document.getElementById("abCard");
    const abTitle = document.getElementById("abTitle");
    const abBody = document.getElementById("abBody");
    const abX = document.getElementById("abX");
    const abCredit = document.getElementById("abCredit");
    {
      creditSep.style.display = "none";
      creditEl.style.display = "none";
      abCredit.style.display = "none";
    }
    let menuOpenFrom = null;
    function openMenu(btn) {
      paintMenu();
      const r = btn.getBoundingClientRect();
      menuEl.classList.add("show");
      menuEl.style.top = Math.round(r.bottom + 6) + "px";
      menuEl.style.right = Math.max(10, Math.round(window.innerWidth - r.right)) + "px";
      menuOpenFrom = btn;
      btn.setAttribute("aria-expanded", "true");
    }
    function closeMenu() {
      menuEl.classList.remove("show");
      if (menuOpenFrom) menuOpenFrom.setAttribute("aria-expanded", "false");
      menuOpenFrom = null;
    }
    function paintSound() {
      const on = audio2.isSoundOn();
      miSndTxt.textContent = t2("snd");
      miSndVal.classList.toggle("on", on);
      miSndVal.querySelector("b").textContent = on ? t2("sndOn") : t2("sndOff");
      miSndIco.innerHTML = on ? '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>';
      miSnd.setAttribute("aria-checked", on ? "true" : "false");
    }
    function paintHand() {
      const left = state2.HS < 0;
      miHandTxt.textContent = t2("hand");
      const [rEl, lEl] = miHandVal.querySelectorAll("b");
      rEl.textContent = t2("handR");
      lEl.textContent = t2("handL");
      rEl.classList.toggle("on", !left);
      lEl.classList.toggle("on", left);
      miHand.classList.toggle("left", left);
    }
    function paintAbout() {
      const lang2 = getLang2();
      const a = aboutData[lang2] || aboutData.en;
      miAboutTxt.textContent = a.menu;
      abTitle.textContent = a.title.replace(/Colormixing|Colormatching/g, appName);
      abX.setAttribute("aria-label", t2("close"));
      abBody.innerHTML = `<h3>${esc(a.whatH)}</h3><p>${esc(a.what)}</p><h3>${esc(a.howH)}</h3><ol>${a.how.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` + (a.q1 ? `<div class="abQ"><p>${esc(a.q1)}</p></div>` : "") + (a.more || []).map(([h, p]) => `<h3>${esc(h)}</h3><p>${esc(p)}</p>`).join("") + `<h3>${esc(a.saveH)}</h3><p>${esc(a.save)}</p>`;
    }
    function paintMenu() {
      const lang2 = getLang2();
      const found = LANGS.find(([code]) => code === lang2);
      miLangTxt.textContent = t2("lang");
      miLangVal.textContent = found ? found[1] : lang2.toUpperCase();
      menuBtns.forEach((b) => {
        b.setAttribute("aria-label", t2("menu"));
        b.title = t2("menu");
      });
      paintSound();
      paintHand();
      paintAbout();
      langGridEl.innerHTML = LANGS.map(
        ([code, name]) => `<button type="button" data-l="${code}" class="${code === lang2 ? "on" : ""}">${name}</button>`
      ).join("");
    }
    function openAbout() {
      paintAbout();
      abOv.classList.add("show");
      abCard.scrollTop = 0;
    }
    function closeAbout() {
      abOv.classList.remove("show");
    }
    miLang.addEventListener("click", () => {
      closeMenu();
      langMenuEl.classList.add("show");
    });
    langMenuEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) setLang(b.dataset.l);
      langMenuEl.classList.remove("show");
    });
    miSnd.addEventListener("click", () => {
      audio2.setSound(!audio2.isSoundOn());
      paintSound();
    });
    miHand.addEventListener("click", () => {
      const nextLeft = !(state2.HS < 0);
      onHandChange(nextLeft);
      paintHand();
    });
    miAbout.addEventListener("click", () => {
      closeMenu();
      openAbout();
    });
    abX.addEventListener("click", closeAbout);
    abOv.addEventListener("click", (e) => {
      if (e.target === abOv) closeAbout();
    });
    abCard.addEventListener(
      "scroll",
      () => {
        abCard.querySelector(".abHead").classList.toggle("stuck", abCard.scrollTop > 4);
      },
      { passive: true }
    );
    ["pointerdown", "touchstart", "wheel"].forEach((ev) => {
      abCard.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (menuOpenFrom && !e.target.closest("#cfMenu") && !e.target.closest(".cfMenuBtn")) {
          closeMenu();
        }
      },
      true
    );
    window.addEventListener("resize", closeMenu);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (abOv.classList.contains("show")) closeAbout();
      else if (langMenuEl.classList.contains("show")) langMenuEl.classList.remove("show");
      else if (menuOpenFrom) closeMenu();
    });
    return { paintMenu };
  }


  function createToast(elId = "toast") {
    let toastTimer = 0;
    return function showToast(text) {
      const el = document.getElementById(elId);
      if (!el) return;
      el.textContent = text;
      el.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove("show"), 1300);
    };
  }

  function createCopyHex(showToast, t) {
    return function copyHex(hex) {
      const done = () => showToast(`${hex}  ${t("copied")}`);
      const fallback = () => {
        try {
          const ta = document.createElement("textarea");
          ta.value = hex;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        } catch (_) {
        }
        done();
      };
      try {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(hex).then(done, fallback);
        } else {
          fallback();
        }
      } catch (_) {
        fallback();
      }
    };
  }

  function bindCopyDelegation(copyHex) {
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target.closest && e.target.closest("[data-copy]")) e.stopPropagation();
      },
      true
    );
    document.addEventListener("click", (e) => {
      const el = e.target.closest && e.target.closest("[data-copy]");
      if (!el) return;
      e.stopPropagation();
      copyHex(el.dataset.copy);
    });
  }

  function createGlossController({ renderer, canvasEl, glossBtn, audio, getLang, enabled }) {
    let mixGloss = store.get("cm_mix_gloss", true) !== false;
    function updateButton() {
      if (!glossBtn) return;
      if (!enabled) {
        glossBtn.classList.add("hide");
        return;
      }
      glossBtn.classList.remove("hide");
      const gl = GLOSS_LABELS[getLang()] || GLOSS_LABELS.en;
      glossBtn.textContent = mixGloss ? gl.on : gl.off;
      glossBtn.classList.toggle("on", mixGloss);
      glossBtn.setAttribute("aria-pressed", mixGloss ? "true" : "false");
      const title = mixGloss ? gl.titleOn : gl.titleOff;
      glossBtn.title = title;
      glossBtn.setAttribute("aria-label", title);
    }
    function apply(next, save) {
      mixGloss = !!next;
      renderer.setGloss(mixGloss);
      canvasEl.classList.toggle("no-gloss", !mixGloss);
      if (save) store.set("cm_mix_gloss", mixGloss);
      updateButton();
    }
    if (glossBtn) {
      glossBtn.addEventListener("click", () => {
        audio.wake();
        audio.stickyClick(0.35);
        apply(!mixGloss, true);
      });
    }
    apply(mixGloss, false);
    return { updateButton, apply };
  }

  const PHOTO_COPY = {
    vi: {
      btn: "Hút từ ảnh",
      title: "Hút màu từ ảnh",
      dropTitle: "Chọn ảnh từ máy hoặc kéo thả vào đây",
      dropSub: "Chạy hoàn toàn offline · Hỗ trợ dán ảnh (Ctrl+V)",
      change: "Đổi ảnh",
      tapHint: "Chạm hoặc kéo trên ảnh để hút đúng sắc độ bạn muốn",
      recipe: "Công thức gần nhất",
      matchPct: "Khớp {pct}%",
      checking: "Đang kiểm tra công thức 100% cho Match…",
      matchOk: "Đạt 100% trong Match!",
      matchNo: "Màu quá rực/ngoài dải 100% của Match — hãy dịch nhẹ điểm hút sang vùng dịu hơn.",
      useMix: "Thêm vào Màu của bạn",
      playMatch: "Pha màu này",
      challenge: "Đố bạn",
      close: "Đóng",
      badImg: "Không đọc được file ảnh này."
    },
    en: {
      btn: "From photo",
      title: "Pick color from photo",
      dropTitle: "Choose a photo or drop it here",
      dropSub: "100% offline on your device · Paste image (Ctrl+V)",
      change: "Change photo",
      tapHint: "Tap or drag on the photo to sample any color",
      recipe: "Closest paint recipe",
      matchPct: "{pct}% match",
      checking: "Checking 100% Match recipe…",
      matchOk: "100% achievable in Match!",
      matchNo: "Outside 100% Match gamut — nudge slightly to a nearby shade.",
      useMix: "Add to My Colors",
      playMatch: "Mix this color",
      challenge: "Challenge friend",
      close: "Close",
      badImg: "Could not read this image file."
    }
  };

  function createPhotoPicker({
    getLang,
    audio,
    getPaints,
    mode = "mix",
    isBusy,
    solveExact,
    onAddMixColor,
    onPlayMatch,
    onShareChallenge
  }) {
    const ovEl = document.getElementById("photoOv");
    if (!ovEl) return { open() {}, close() {}, paintButton() {} };
    const titleEl = document.getElementById("photoTitle");
    const dropEl = document.getElementById("photoDrop");
    const dropTitleEl = document.getElementById("photoDropTitle");
    const dropSubEl = document.getElementById("photoDropSub");
    const fileInput = document.getElementById("photoFile");
    const stageEl = document.getElementById("photoStage");
    const canvas = document.getElementById("photoCanvas");
    const pinEl = document.getElementById("photoPin");
    const changeBtn = document.getElementById("photoChangeBtn");
    const hintEl = document.getElementById("photoHint");
    const resultEl = document.getElementById("photoResult");
    const swEl = document.getElementById("photoSw");
    const nameEl = document.getElementById("photoName");
    const hexEl = document.getElementById("photoHex");
    const seasonEl = document.getElementById("photoSeason");
    const recipeEl = document.getElementById("photoRecipe");
    const statusEl = document.getElementById("photoStatus");
    const closeBtn = document.getElementById("photoClose");
    const shareBtn = document.getElementById("photoShareBtn");
    const actionBtn = document.getElementById("photoActionBtn");
    const triggerBtn = document.getElementById("photoPickBtn");

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let hasImage = false;
    let imgData = null;
    let pickedHex = null;
    let pickedRgb = null;
    let solvedMatch = null;
    let solveTimer = 0;
    let dragging = false;

    const pt = (key) => (PHOTO_COPY[getLang()] || PHOTO_COPY.en)[key];

    function paintButton() {
      if (triggerBtn) triggerBtn.innerHTML = "📸 " + esc(pt("btn"));
    }

    function updateTexts() {
      titleEl.textContent = "📸 " + pt("title");
      dropTitleEl.textContent = pt("dropTitle");
      dropSubEl.textContent = pt("dropSub");
      changeBtn.textContent = "📷 " + pt("change");
      hintEl.textContent = pt("tapHint");
      closeBtn.textContent = pt("close");
      shareBtn.textContent = "🔗 " + pt("challenge");
      actionBtn.textContent = mode === "match" ? "🎯 " + pt("playMatch") : "🎨 " + pt("useMix");
      paintButton();
      if (pickedRgb && pickedHex) renderPicked(pickedRgb, pickedHex, false);
    }

    function renderRecipe(rgb) {
      const paints = getPaints();
      const nearest = findNearestRecipe(rgb, paints, 4);
      if (!nearest) {
        recipeEl.hidden = true;
        return;
      }
      const lang = getLang();
      const parts = JAR_ORDER
        .filter((pi) => nearest.rec[pi] > 0 && paints[pi])
        .map((pi) => {
          const p = paints[pi];
          return `<span><i style="background:${p.hex}"></i>${esc(p[lang] || p.en)} ×${nearest.rec[pi]}</span>`;
        })
        .join("");
      recipeEl.innerHTML =
        `<div class="phRecHead"><strong>${esc(pt("recipe"))}</strong><small>${esc(pt("matchPct").replace("{pct}", nearest.pct))}</small></div>` +
        `<div class="phRecParts">${parts}</div>`;
      recipeEl.hidden = false;
    }

    function renderPicked(rgb, hex, runSolve = true) {
      const lang = getLang();
      pickedRgb = rgb;
      pickedHex = hex;
      resultEl.hidden = false;
      swEl.style.background = hex;
      nameEl.textContent = nameOf(rgb)[lang] || nameOf(rgb).en;
      hexEl.innerHTML = `${hex} <i>⧉</i>`;
      hexEl.dataset.copy = hex;
      const sk = seasonOf(hex);
      seasonEl.textContent = `${SEASON_ICONS[sk]} ${seasonName(sk, lang)}`;
      renderRecipe(rgb);

      if (mode === "match" && solveExact) {
        if (runSolve) {
          solvedMatch = null;
          actionBtn.disabled = true;
          shareBtn.disabled = true;
          statusEl.className = "phStatus";
          statusEl.textContent = pt("checking");
          statusEl.hidden = false;
          clearTimeout(solveTimer);
          solveTimer = setTimeout(() => {
            if (pickedHex !== hex) return;
            const ps = solveExact(hex);
            solvedMatch = ps || null;
            if (ps) {
              actionBtn.disabled = false;
              shareBtn.disabled = false;
              statusEl.className = "phStatus ok";
              statusEl.textContent = "✓ " + pt("matchOk");
            } else {
              statusEl.className = "phStatus bad";
              statusEl.textContent = pt("matchNo");
            }
          }, 160);
        }
      } else {
        actionBtn.disabled = false;
        shareBtn.disabled = false;
        statusEl.hidden = true;
      }
    }

    function sampleAtClient(clientX, clientY) {
      if (!hasImage || !imgData) return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const rx = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      const ry = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
      const cx = Math.min(canvas.width - 1, Math.max(0, Math.round(rx * (canvas.width - 1))));
      const cy = Math.min(canvas.height - 1, Math.max(0, Math.round(ry * (canvas.height - 1))));
      let sr = 0, sg = 0, sb = 0, n = 0;
      const data = imgData.data;
      const w = canvas.width;
      const h = canvas.height;
      for (let dy = -1; dy <= 1; dy++) {
        const y = cy + dy;
        if (y < 0 || y >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const x = cx + dx;
          if (x < 0 || x >= w) continue;
          const idx = (y * w + x) * 4;
          sr += data[idx];
          sg += data[idx + 1];
          sb += data[idx + 2];
          n++;
        }
      }
      if (!n) return;
      const rgb = [sr / n / 255, sg / n / 255, sb / n / 255];
      const hex = toHex(rgb).toUpperCase();
      pinEl.style.left = (rx * 100) + "%";
      pinEl.style.top = (ry * 100) + "%";
      pinEl.style.setProperty("--c", hex);
      pinEl.hidden = false;
      renderPicked(rgb, hex, true);
    }

    function loadFile(file) {
      if (!file || !/^image\//i.test(file.type || "")) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 900;
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          hasImage = true;
          dropEl.hidden = true;
          stageEl.hidden = false;
          // Auto-sample center pixel so the user gets immediate feedback
          const r = canvas.getBoundingClientRect();
          if (r.width && r.height) {
            sampleAtClient(r.left + r.width / 2, r.top + r.height / 2);
          } else {
            const idx = (Math.floor(canvas.height / 2) * canvas.width + Math.floor(canvas.width / 2)) * 4;
            const rgb = [imgData.data[idx] / 255, imgData.data[idx + 1] / 255, imgData.data[idx + 2] / 255];
            pinEl.style.left = "50%";
            pinEl.style.top = "50%";
            const hx = toHex(rgb).toUpperCase();
            pinEl.style.setProperty("--c", hx);
            pinEl.hidden = false;
            renderPicked(rgb, hx, true);
          }
          audio.stickyClick(0.35);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        statusEl.className = "phStatus bad";
        statusEl.textContent = pt("badImg");
        statusEl.hidden = false;
      };
      img.src = url;
    }

    function open() {
      if (isBusy && isBusy()) return;
      audio.wake();
      updateTexts();
      ovEl.classList.add("show");
      audio.stickyClick(0.2);
    }

    function close() {
      clearTimeout(solveTimer);
      dragging = false;
      ovEl.classList.remove("show");
    }

    if (triggerBtn) {
      triggerBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        open();
      });
    }
    dropEl.addEventListener("click", () => fileInput.click());
    changeBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      if (fileInput.files && fileInput.files[0]) loadFile(fileInput.files[0]);
      fileInput.value = "";
    });
    dropEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropEl.classList.add("over");
    });
    dropEl.addEventListener("dragleave", () => dropEl.classList.remove("over"));
    dropEl.addEventListener("drop", (e) => {
      e.preventDefault();
      dropEl.classList.remove("over");
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) loadFile(f);
    });
    document.addEventListener("paste", (e) => {
      if (!ovEl.classList.contains("show")) return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            loadFile(f);
            break;
          }
        }
      }
    });
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      dragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      sampleAtClient(e.clientX, e.clientY);
      audio.stickyClick(0.2);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      sampleAtClient(e.clientX, e.clientY);
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    actionBtn.addEventListener("click", () => {
      if (!pickedHex || actionBtn.disabled) return;
      const hx = pickedHex;
      if (mode === "match") {
        if (!solvedMatch) return;
        close();
        if (onPlayMatch) onPlayMatch(hx, solvedMatch.list, solvedMatch.rec);
      } else {
        close();
        if (onAddMixColor) onAddMixColor(hx);
      }
    });
    shareBtn.addEventListener("click", () => {
      if (!pickedHex || shareBtn.disabled) return;
      const hx = pickedHex;
      const list = solvedMatch ? solvedMatch.list : null;
      close();
      if (onShareChallenge) onShareChallenge(hx, list);
    });
    closeBtn.addEventListener("click", close);
    ovEl.addEventListener("click", (e) => {
      if (e.target === ovEl) close();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && ovEl.classList.contains("show")) close();
    });

    paintButton();
    return { open, close, paintButton };
  }

  Object.assign(CM, {
    createSeasonPopover,
    createPaletteSheet,
    createSwatchBook,
    createMenuModals,
    createToast,
    createCopyHex,
    bindCopyDelegation,
    createGlossController,
    createBulkDeleteController,
    createPhotoPicker
  });
})(window.CM = window.CM || {});
