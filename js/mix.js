(function (CM) {
  "use strict";

  const MIX_COMMENTS = {
    vi: [
      [
        "Sắc trầm này lên bóng đổ sẽ đẹp đấy!",
        "Trầm tư ghê. Mẻ sơn vừa đọc hết tập thơ nào à?",
        "Màu này mà kể bí mật thì yên tâm, kín như bưng.",
        "Có chiều sâu đấy. Để tôi mang đèn pin.",
        "Bóng đổ xin đặt trước một lọ.",
        "Đậm đà thế này, thêm nhạc jazz là đủ."
      ],
      [
        "Một gam dịu mắt, hợp làm nền tranh!",
        "Dịu ghê. Các màu bên cạnh tự dưng nói nhỏ hẳn.",
        "Màu này bước vào phòng chắc còn gõ cửa.",
        "Nhẹ nhàng đến mức cây dao cũng khuấy khẽ lại.",
        "Xin giao vai nền tranh. Vai chính đừng có ghen.",
        "Một mẻ sơn biết nói “sau bạn”."
      ],
      [
        "Màu nổi bật đấy! Thử dùng làm điểm nhấn nhé.",
        "Định làm điểm nhấn hay định chiếm cả bức tranh đây?",
        "Chưa kịp giới thiệu mà màu đã tự cầm mic.",
        "Màu này làm nền á? Ai còn nhìn nhân vật chính nữa!",
        "Chấm một giọt thôi. Nó biết tự quảng cáo.",
        "Xin nhường sân khấu. Mẻ sơn đã sẵn sàng diễn."
      ]
    ],
    en: [
      [
        "This deep shade would make a lovely shadow!",
        "Moody. Has this paint been reading poetry?",
        "Your secrets are safe with this shade.",
        "Such depth. Let me fetch a flashlight.",
        "The shadows would like to order a jar.",
        "A little jazz would suit this mix."
      ],
      [
        "A soft shade for a painted background!",
        "So gentle the other colors started whispering.",
        "This shade knocks before it enters.",
        "Even the palette knife is tiptoeing.",
        "A lovely backdrop. The subject might get jealous.",
        "This is paint that says “after you.”"
      ],
      [
        "That color pops! Try it as an accent.",
        "An accent, or a bid to take over the painting?",
        "The paint grabbed the mic before the introduction.",
        "A background color? Good luck to the foreground.",
        "One dab is plenty. It does its own publicity.",
        "Clear the stage. This shade has an entrance planned."
      ]
    ]
  };

  const {
    BASE_PAINTS,
    JAR_ORDER,
    SHUFFLE_SLOTS,
    FIXED_WHITE_INDEX,
    FIXED_BLACK_INDEX,
    CONFIG,
    EDIT_LABELS,
    AUTO_MIX_LABELS,
    COLOR_NAMES,
    STRINGS,
    SEASON_ICONS,
    lc,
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
    store,
    resolveInitialLang,
    loadHandedness,
    saveHandedness,
    loadPalettes,
    buildKeepMask,
    removeSavedColors,
    buildChallengeUrl,
    createPaintField,
    createRenderer,
    GRIP_Y,
    createKnifeController,
    createAudioEngine,
    baseCanvas,
    customCanvas,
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
  } = CM;

  function createPickerScreen({
    state: state2,
    t: t2,
    getLang: getLang2,
    isCJK: isCJK2,
    audio: audio2,
    paletteSheet: paletteSheet2,
    seasonPopover: seasonPopover2,
    onStartMix,
    onRollBase,
    onDeleteColor
  }) {
    const screenEl = document.getElementById("selScreen");
    const titleEl = document.getElementById("selTitle");
    const rerollBtn = document.getElementById("rerollBtn");
    const rerollTxt = document.getElementById("rerollTxt");
    const selJarsEl = document.getElementById("selJars");
    const customTitleEl = document.getElementById("selCustomTitle");
    const customGridEl = document.getElementById("selCustom");
    const sortEl = document.getElementById("cSort");
    const palChipsEl = document.getElementById("palChips");
    const seasonChipsEl = document.getElementById("custSeasonChips");
    const custBulkBar = document.createElement("div");
    custBulkBar.className = "bulkBar custBulk";
    custBulkBar.hidden = true;
    customGridEl.parentNode.insertBefore(custBulkBar, customGridEl);
    const chosenEl = document.getElementById("selChosen");
    const clearBtn = document.getElementById("clearBtn");
    const randBtn = document.getElementById("randBtn");
    const randNewBtn = document.getElementById("randNewBtn");
    const goBtn = document.getElementById("goBtn");
    let cSort = store.get("cm_csort", "new");
    let custShow = CONFIG.pageSize;
    let custSeason = "all";
    let custSeasonCounts = {};
    const custBulk = createBulkDeleteController({
      getLang: getLang2,
      audio: audio2,
      onDeleteMany: onDeleteColor ? (hexes) => onDeleteColor({ hexes, palId: state2.palSel }) : null,
      onRender: () => buildJars()
    });
    custBulkBar.addEventListener("click", custBulk.handleBarClick);
    const tempPaintIndex = {};
    const extraPaintIndex = {};
    function getExtraPaint(hex) {
      const h = lc(hex);
      if (extraPaintIndex[h] == null) {
        extraPaintIndex[h] = state2.makeCustomPaint(h);
      }
      return extraPaintIndex[h];
    }
    function selDistinct() {
      return Object.keys(state2.sel).filter((k) => state2.sel[k] > 0).length;
    }
    function createJarEl(pi, onClick) {
      const p = state2.paints[pi];
      const lang2 = getLang2();
      const b = document.createElement("button");
      b.type = "button";
      b.className = "jar";
      b.dataset.pi = pi;
      const rawName = p[lang2] || p.en;
      const label = isCJK2() ? rawName : rawName.toLocaleUpperCase(lang2 === "tr" ? "tr" : void 0);
      b.innerHTML = `<div class="nm">${label}</div><div class="bw"></div><div class="cnt"></div>`;
      b.querySelector(".bw").appendChild(p.custom ? customCanvas(p) : baseCanvas(p));
      if (onClick) b.addEventListener("click", (e) => {
        if (e.target.closest(".delSw, [data-tag]")) return;
        onClick(pi, b);
      });
      return b;
    }
    function showWarnBubble(text, anchor) {
      let b = document.getElementById("warnBub");
      if (!b) {
        b = document.createElement("div");
        b.id = "warnBub";
        document.body.appendChild(b);
      }
      anchor = anchor || goBtn;
      b.textContent = text;
      b.classList.remove("show");
      b.style.left = "0px";
      b.style.top = "0px";
      const r = anchor.getBoundingClientRect();
      const w = b.offsetWidth;
      const h = b.offsetHeight;
      const cx = r.left + r.width / 2;
      const L = Math.max(8, Math.min(window.innerWidth - w - 8, cx - w / 2));
      b.style.left = L + "px";
      b.style.top = Math.max(8, r.top - h - 10) + "px";
      b.style.setProperty("--ax", Math.max(14, Math.min(w - 14, cx - L)) + "px");
      void b.offsetWidth;
      b.classList.add("show");
      clearTimeout(b._t);
      b._t = setTimeout(() => b.classList.remove("show"), 1800);
    }
    document.addEventListener(
      "scroll",
      () => {
        const b = document.getElementById("warnBub");
        if (b) b.classList.remove("show");
      },
      true
    );
    function onJarClick(pi, btn) {
      audio2.wake();
      if (state2.phase !== "select") return;
      const c = state2.sel[pi] || 0;
      if (CONFIG.maxDistinctColors > 0 && c === 0 && selDistinct() >= CONFIG.maxDistinctColors) {
        showWarnBubble(t2("max4"), btn);
        if (btn) {
          btn.classList.add("shake");
          setTimeout(() => btn.classList.remove("shake"), 400);
        }
        audio2.stickyClick(0.2);
        return;
      }
      state2.sel[pi] = c >= CONFIG.maxPartsPerColor ? 0 : c + 1;
      if (c === 0) state2.selOrder.push(+pi);
      if (state2.sel[pi] === 0) state2.selOrder = state2.selOrder.filter((x) => x !== +pi);
      audio2.stickyClick(state2.sel[pi] ? 0.5 : 0.3);
      updateCounts();
      updateHeaderAndChosen();
    }
    function updateCounts() {
      document.querySelectorAll("#selScreen .jar, #jars .jar").forEach((j) => {
        const source = j.closest("#selScreen") ? state2.sel : state2.counts;
        const c = source[j.dataset.pi] || 0;
        const el = j.querySelector(".cnt");
        el.textContent = "×" + c;
        el.classList.toggle("on", c > 0);
      });
    }
    function updateHeaderAndChosen() {
      const lang2 = getLang2();
      titleEl.textContent = t2("pickTitle");
      clearBtn.textContent = "✕ " + t2("reselect");
      rerollTxt.textContent = t2("reroll");
      goBtn.textContent = "🎨 " + t2("go");
      chosenEl.innerHTML = state2.selOrder.filter((k) => state2.sel[k] > 0).map(
        (k) => `<i style="--c:${state2.paints[k].hex}">${state2.paints[k].temp ? "✨ " : ""}${state2.paints[k][lang2] || state2.paints[k].en} ×${state2.sel[k]}</i>`
      ).join("");
      screenEl.querySelectorAll(".jar").forEach((j) => {
        j.classList.toggle("sel", (state2.sel[j.dataset.pi] || 0) > 0);
      });
    }
    function buildJars() {
      selJarsEl.innerHTML = "";
      JAR_ORDER.forEach((pi) => selJarsEl.appendChild(createJarEl(pi, onJarClick)));
      customTitleEl.textContent = "🎨 " + t2("myColors");
      customGridEl.innerHTML = "";
      if (!state2.customIdx.length) {
        custBulk.reset();
        custBulkBar.hidden = true;
        customGridEl.innerHTML = `<div class="empty">${t2("myEmpty")}</div>`;
      } else {
        if (state2.palSel !== "all" && !state2.pals.some((p) => p.id === state2.palSel)) {
          state2.palSel = "all";
        }
        let list = cSort === "hex" ? state2.customIdx.slice().sort(
          (a, b) => lc(state2.paints[a].hex) < lc(state2.paints[b].hex) ? -1 : 1
        ) : cSort === "hue" ? state2.customIdx.slice().sort(
          (a, b) => hueKey(state2.paints[a].hex) - hueKey(state2.paints[b].hex)
        ) : state2.customIdx;
        const activePal = state2.pals.find((p) => p.id === state2.palSel);
        if (activePal) {
          list = list.filter((pi) => activePal.hexes.includes(lc(state2.paints[pi].hex)));
          const have = new Set(list.map((pi) => lc(state2.paints[pi].hex)));
          for (const h of activePal.hexes) {
            if (!have.has(h)) {
              have.add(h);
              list.push(getExtraPaint(h));
            }
          }
        }
        if (custSeason !== "all") {
          list = list.filter((pi) => seasonMatch(state2.paints[pi].hex, custSeason));
        }
        if (!list.length) {
          customGridEl.innerHTML = `<div class="empty">${t2("palEmpty")}</div>`;
        }
        custBulk.syncBar(custBulkBar, list.map((pi) => state2.paints[pi].hex));
        const picking = custBulk.isActive();
        customGridEl.classList.toggle("bulkPick", picking);
        const delLabel = getLang2() === "vi" ? "Xóa màu" : "Delete color";
        list.slice(0, custShow).forEach((pi) => {
          const hx = state2.paints[pi].hex;
          const j = createJarEl(pi, (idx, btn) => {
            if (custBulk.isActive()) {
              custBulk.toggleHex(hx);
              return;
            }
            onJarClick(idx, btn);
          });
          j.appendChild(paletteSheet2.tagEl(hx));
          if (picking) {
            const checked = custBulk.has(hx);
            if (checked) j.classList.add("delSel");
            const chk = document.createElement("span");
            chk.className = "pickChk" + (checked ? " on" : "");
            chk.textContent = checked ? "✓" : "";
            j.appendChild(chk);
          } else if (onDeleteColor) {
            const del = document.createElement("span");
            del.className = "delSw";
            del.setAttribute("role", "button");
            del.tabIndex = 0;
            del.dataset.delHex = lc(hx);
            del.setAttribute("aria-label", delLabel);
            del.title = delLabel;
            del.textContent = "×";
            j.appendChild(del);
          }
          customGridEl.appendChild(j);
        });
        if (list.length > custShow) {
          const mb = document.createElement("button");
          mb.type = "button";
          mb.className = "moreBtn";
          mb.textContent = `${t2("more")} (${list.length - custShow})`;
          mb.onclick = () => {
            custShow += CONFIG.pageSize;
            buildJars();
          };
          customGridEl.appendChild(mb);
        }
      }
      {
        palChipsEl.innerHTML = paletteSheet2.chipsHTML(
          state2.palSel,
          state2.customIdx.map((pi) => state2.paints[pi].hex)
        );
        palChipsEl.style.display = state2.customIdx.length ? "" : "none";
      }
      {
        const cnt = {};
        state2.customIdx.forEach((pi) => {
          const k = seasonOf(state2.paints[pi].hex);
          cnt[k] = (cnt[k] || 0) + 1;
        });
        custSeasonCounts = cnt;
        seasonPopover2.close();
        seasonChipsEl.innerHTML = `<span class="sLbl">${t2("season12")}</span>` + seasonPopover2.buttonHTML(custSeason);
        seasonChipsEl.style.display = state2.customIdx.length ? "" : "none";
      }
      sortEl.style.display = state2.customIdx.length > 1 ? "" : "none";
      sortEl.querySelectorAll("button").forEach((b) => {
        b.textContent = t2({ hex: "sortHex", hue: "sortHue" }[b.dataset.s] || "sortNew");
        b.classList.toggle("on", b.dataset.s === cSort);
      });
      const mixJars = document.getElementById("jars");
      mixJars.innerHTML = "";
      state2.selOrder.filter((k) => state2.sel[k] > 0).forEach((pi) => mixJars.appendChild(createJarEl(pi)));
      updateCounts();
      updateHeaderAndChosen();
    }
    function show() {
      screenEl.classList.add("show");
      screenEl.scrollTop = 0;
    }
    function hide() {
      screenEl.classList.remove("show");
    }
    function isOpen() {
      return screenEl.classList.contains("show");
    }
    sortEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.dataset.s === cSort) return;
      cSort = b.dataset.s;
      store.set("cm_csort", cSort);
      custShow = CONFIG.pageSize;
      buildJars();
      audio2.stickyClick(0.25);
    });
    let custDelHex = null;
    let custDelTimer = 0;
    const clearCustDel = () => {
      custDelHex = null;
      clearTimeout(custDelTimer);
      customGridEl.querySelectorAll(".delSw.q").forEach((el) => {
        el.classList.remove("q");
        el.textContent = "×";
      });
    };
    const triggerCustDel = (btn) => {
      if (!onDeleteColor) return;
      const hx = btn.dataset.delHex;
      if (!hx) return;
      if (custDelHex === hx && btn.classList.contains("q")) {
        clearCustDel();
        onDeleteColor({ hex: hx, palId: state2.palSel });
      } else {
        clearCustDel();
        custDelHex = hx;
        btn.classList.add("q");
        btn.textContent = "?";
        audio2.stickyClick(0.2);
        custDelTimer = setTimeout(clearCustDel, 2600);
      }
    };
    customGridEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".delSw")) e.stopPropagation();
    }, true);
    customGridEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".delSw");
      if (!btn) {
        if (custDelHex) clearCustDel();
        return;
      }
      e.stopPropagation();
      e.preventDefault();
      triggerCustDel(btn);
    });
    customGridEl.addEventListener("keydown", (e) => {
      const btn = e.target.closest(".delSw");
      if (btn && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        e.stopPropagation();
        triggerCustDel(btn);
      }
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
      state2.palSel = b.dataset.p;
      store.set("cm_palsel", state2.palSel);
      custShow = CONFIG.pageSize;
      buildJars();
      audio2.stickyClick(0.25);
    });
    seasonChipsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".sselBtn");
      if (!b) return;
      e.stopPropagation();
      seasonPopover2.toggle(b, {
        cur: custSeason,
        cnt: custSeasonCounts,
        pick: (k) => {
          custSeason = k;
          custShow = CONFIG.pageSize;
          buildJars();
        }
      });
    });
    rerollBtn.addEventListener("click", () => {
      audio2.wake();
      if (state2.phase !== "select") return;
      SHUFFLE_SLOTS.forEach((pi) => {
        delete state2.sel[pi];
      });
      state2.selOrder = state2.selOrder.filter((k) => state2.sel[k] > 0);
      onRollBase();
      buildJars();
      rerollBtn.classList.remove("spin");
      void rerollBtn.offsetWidth;
      rerollBtn.classList.add("spin");
      [...selJarsEl.querySelectorAll(".jar")].filter((j) => SHUFFLE_SLOTS.includes(+j.dataset.pi)).forEach((j, i) => {
        j.style.animationDelay = i * 0.04 + "s";
        j.classList.add("rpop");
      });
    });
    randBtn.addEventListener("click", () => {
      audio2.wake();
      if (state2.phase !== "select") return;
      const jars = [...screenEl.querySelectorAll(".jar")].filter((j) => j.offsetParent);
      const ids = [...new Set(jars.map((j) => +j.dataset.pi))];
      if (ids.length < 2) {
        audio2.stickyClick(0.2);
        return;
      }
      const maxN = Math.min(ids.length, CONFIG.maxDistinctColors > 0 ? CONFIG.maxDistinctColors : 4);
      const n = Math.min(maxN, Math.random() < 0.55 ? 2 : Math.random() < 0.8 ? 3 : 4);
      for (let i = ids.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[k]] = [ids[k], ids[i]];
      }
      state2.sel = {};
      state2.selOrder = [];
      ids.slice(0, n).forEach((pi) => {
        const r = Math.random();
        state2.sel[pi] = Math.min(CONFIG.maxPartsPerColor, r < 0.55 ? 1 : r < 0.88 ? 2 : 3);
        state2.selOrder.push(pi);
      });
      updateCounts();
      updateHeaderAndChosen();
      audio2.diceSound();
      randBtn.classList.remove("roll");
      void randBtn.offsetWidth;
      randBtn.classList.add("roll");
      jars.filter((j) => state2.sel[j.dataset.pi]).forEach((j, i) => {
        j.classList.remove("rpop");
        void j.offsetWidth;
        j.style.animationDelay = 0.12 + i * 0.06 + "s";
        j.classList.add("rpop");
      });
    });
    randNewBtn.addEventListener("click", () => {
      audio2.wake();
      if (state2.phase !== "select") return;
      const owned = /* @__PURE__ */ new Set();
      state2.book.forEach((b) => owned.add(nameOf(hex2rgb(b.hex)).base));
      state2.paints.forEach((p) => owned.add(nameOf(p.rgb).base));
      const pool = COLOR_NAMES.filter((n2) => !owned.has(n2.hex));
      if (pool.length < 2) {
        randNewBtn.classList.add("shake");
        setTimeout(() => randNewBtn.classList.remove("shake"), 400);
        audio2.stickyClick(0.2);
        return;
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[k]] = [pool[k], pool[i]];
      }
      const n = Math.random() < 0.6 ? 2 : 3;
      state2.sel = {};
      state2.selOrder = [];
      pool.slice(0, n).forEach((nm) => {
        let pi = tempPaintIndex[nm.hex];
        if (pi == null) {
          const rgb = hex2rgb(nm.hex);
          state2.paints.push({
            id: "t" + nm.hex,
            ...pickLocalizedNames(nm),
            hex: nm.hex,
            rgb,
            abs: rgbToAbsorbance(rgb),
            temp: true
          });
          pi = tempPaintIndex[nm.hex] = state2.paints.length - 1;
        }
        const r = Math.random();
        state2.sel[pi] = Math.min(CONFIG.maxPartsPerColor, r < 0.55 ? 1 : r < 0.88 ? 2 : 3);
        state2.selOrder.push(pi);
      });
      updateCounts();
      updateHeaderAndChosen();
      audio2.sparkleSound();
      randNewBtn.classList.remove("spark");
      void randNewBtn.offsetWidth;
      randNewBtn.classList.add("spark");
    });
    clearBtn.addEventListener("click", () => {
      state2.sel = {};
      state2.selOrder = [];
      updateCounts();
      updateHeaderAndChosen();
      audio2.stickyClick(0.3);
    });
    goBtn.addEventListener("click", () => {
      audio2.wake();
      if (selDistinct() < 2) {
        showWarnBubble(t2("need2"), goBtn);
        goBtn.classList.add("shake");
        setTimeout(() => goBtn.classList.remove("shake"), 400);
        return;
      }
      onStartMix();
    });
    return {
      show,
      hide,
      isOpen,
      buildJars,
      updateCounts,
      updateHeaderAndChosen,
      selectPaintIndex(pi) {
        if (!(state2.sel[pi] > 0)) onJarClick(pi);
      }
    };
  }

  function createMixScreen({
    state: state2,
    field: field2,
    renderer: renderer2,
    knife: knife2,
    audio: audio2,
    t: t2,
    getLang: getLang2,
    isCJK: isCJK2,
    paletteSheet: paletteSheet2,
    showToast: showToast2,
    onSaveMixedColor,
    onBackToPicker,
    onEditMix,
    onFavChanged
  }) {
    const canvasEl2 = document.getElementById("dish");
    const nameCardEl = document.getElementById("nameCard");
    const ncSwEl = document.getElementById("ncSw");
    const ncNameEl = document.getElementById("ncName");
    const ncHexEl = document.getElementById("ncHex");
    const ncSeasonEl = document.getElementById("ncSeason");
    const ncShareBtn = document.getElementById("ncShare");
    const ncFavBtn = document.getElementById("ncFav");
    const coachEl = document.getElementById("coach");
    const coachTxtEl = document.getElementById("coachTxt");
    const msgEl = document.getElementById("msg");
    const autoMixBtn = document.getElementById("autoMixBtn");
    const editBtn = document.getElementById("editBtn");
    const washBtn = document.getElementById("washBtn");
    let msgTimer = 0;
    let revealTimer = 0;
    let autoMixRaf = 0;
    let autoMixing = false;
    function cancelAutoMix() {
      if (!autoMixing) return;
      autoMixing = false;
      cancelAnimationFrame(autoMixRaf);
      autoMixRaf = 0;
      knife2.state.ov = null;
      if (autoMixBtn) autoMixBtn.classList.remove("mixing");
      updateUI();
    }
    function startAutoMix() {
      if (autoMixing || state2.phase !== "mix" || state2.revealed || !state2.totalDabs || state2.stirP >= 1) return;
      audio2.wake();
      renderer2.cancelSettle();
      pointer.parked = pointer.down = false;
      coachEl.classList.remove("show");
      autoMixing = true;
      if (autoMixBtn) autoMixBtn.classList.add("mixing");
      updateUI();
      const { N, NY, SC, FA } = field2;
      let sx = 0, sy = 0, sw = 0, minX = N, maxX = 0, minY = NY, maxY = 0;
      for (let y = 0; y < NY; y += 2) {
        for (let x = 0; x < N; x += 2) {
          const a = FA[y * N + x];
          if (a > 0.15) {
            sx += x * a;
            sy += y * a;
            sw += a;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const cx = sw ? sx / sw : N / 2;
      const cy = sw ? sy / sw : NY / 2;
      const rx = Math.max(14 * SC, Math.min(N * 0.24, (maxX - minX) * 0.44));
      const ry = Math.max(12 * SC, Math.min(NY * 0.22, (maxY - minY) * 0.44));
      const clampX = (v) => Math.max(6, Math.min(N - 6, v));
      const clampY = (v) => Math.max(6, Math.min(NY - 6, v));
      const startX = clampX(cx + rx * 0.65);
      const startY = clampY(cy);
      let prevX = startX;
      let prevY = startY;
      const t0 = performance.now();
      let lastNow = t0;
      let lastClick = 0;
      function step(now) {
        if (!autoMixing || state2.phase !== "mix" || state2.revealed) {
          cancelAutoMix();
          return;
        }
        const elapsed = now - t0;
        const dt = Math.min(40, Math.max(1, now - lastNow));
        lastNow = now;
        const r = canvasEl2.getBoundingClientRect();
        if (elapsed < 140) {
          knife2.state.ov = {
            x: r.left + startX * renderer2.cs,
            y: r.top + startY * renderer2.cs,
            ang: -30,
            k: 0.35
          };
          autoMixRaf = requestAnimationFrame(step);
          return;
        }
        const ang = (elapsed - 140) * 0.0115;
        const radScale = 0.52 + 0.48 * Math.sin(ang * 0.65 + 0.4);
        const gx = clampX(cx + Math.cos(ang) * rx * radScale);
        const gy = clampY(cy + Math.sin(ang * 1.5) * ry * radScale);
        const dist = Math.hypot(gx - prevX, gy - prevY);
        const steps = Math.max(1, Math.ceil(dist / (2 * SC)));
        let touched = 0;
        for (let s = 1; s <= steps; s++) {
          const ax = prevX + (gx - prevX) * (s - 1) / steps;
          const ay = prevY + (gy - prevY) * (s - 1) / steps;
          const bx = prevX + (gx - prevX) * s / steps;
          const by = prevY + (gy - prevY) * s / steps;
          touched += field2.smudge(ax, ay, bx, by, state2.stirP, state2.meanAbs, !!state2.meanRGB);
        }
        const vx = (gx - prevX) / Math.max(1, SC);
        knife2.state.ov = {
          x: r.left + gx * renderer2.cs,
          y: r.top + gy * renderer2.cs,
          ang: -32 + Math.max(-14, Math.min(14, vx * 2.2)),
          k: 0.85
        };
        knife2.state.paint = Math.min(1, knife2.state.paint + 0.03);
        if (touched > 0 && now - lastClick > 68) {
          lastClick = now;
          audio2.stickyClick(0.35 + Math.random() * 0.22);
        }
        prevX = gx;
        prevY = gy;
        const gain = Math.max(
          dist / (340 * SC * (1 + 0.08 * state2.totalDabs)),
          dt * 7.5e-4
        );
        state2.stirP = Math.min(1, state2.stirP + gain);
        if (state2.stirP >= 1 || elapsed > 2400) {
          state2.stirP = 1;
          autoMixing = false;
          autoMixRaf = 0;
          knife2.state.ov = null;
          if (autoMixBtn) autoMixBtn.classList.remove("mixing");
          audio2.tick();
          updateUI();
          clearTimeout(revealTimer);
          revealTimer = setTimeout(() => {
            if (state2.phase === "mix") reveal();
          }, 220);
          return;
        }
        autoMixRaf = requestAnimationFrame(step);
      }
      autoMixRaf = requestAnimationFrame(step);
    }
    const pointer = {
      down: false,
      parked: false,
      x: 0,
      y: 0,
      lx: 0,
      ly: 0,
      id: null,
      speed: 0,
      touch: 0,
      lastMove: 0,
      fx: 0,
      fy: 0,
      ang: -32
    };
    function showMsg(text, warn) {
      msgEl.textContent = text;
      msgEl.classList.toggle("warn", !!warn);
      clearTimeout(msgTimer);
      if (warn) msgTimer = setTimeout(updateUI, 1800);
    }
    function updateFavButton() {
      const on = !!state2.current && paletteSheet2.isFav(toHex(state2.current.rgb));
      ncFavBtn.classList.toggle("on", on);
      ncFavBtn.textContent = on ? "♥" : "♡";
      ncFavBtn.setAttribute("aria-label", t2("favName"));
      ncFavBtn.title = t2("favName");
    }
    function fillCard() {
      if (!state2.current) return;
      const lang2 = getLang2();
      const nm = nameOf(state2.current.rgb);
      const rgb = state2.current.rgb;
      const high = Math.max(...rgb), low = Math.min(...rgb);
      const tone = high < 0.38 ? 0 : high - low < 0.28 ? 1 : 2;
      const lines = (MIX_COMMENTS[lang2] || MIX_COMMENTS.en)[tone];
      document.getElementById("ncComment").textContent = lines[state2.current.seed % lines.length];
      ncNameEl.textContent = nm[lang2];
      ncNameEl.style.fontSize = nm[lang2].length > (isCJK2() ? 8 : 16) ? "18px" : "";
      const hx = toHex(state2.current.rgb).toUpperCase();
      ncHexEl.innerHTML = `${hx}<i>⧉</i>`;
      ncHexEl.dataset.copy = hx;
      {
        const sk = seasonOf(hx);
        ncSeasonEl.textContent = `${SEASON_ICONS[sk]} ${seasonName(sk, lang2)}`;
        ncSeasonEl.style.display = "";
      }
      ncSwEl.innerHTML = "";
      ncSwEl.style.background = hx;
      updateFavButton();
    }
    function hideCard() {
      state2.revealed = false;
      nameCardEl.classList.remove("show");
    }
    function updateUI() {
      coachTxtEl.textContent = t2("coach");
      if (state2.phase === "mix") showMsg("");
      coachEl.classList.toggle(
        "show",
        state2.phase === "mix" && state2.totalDabs >= 2 && state2.stirP < 0.08 && !pointer.down && !autoMixing
      );
      if (autoMixBtn) {
        const showAuto = CONFIG.autoMix !== false && state2.phase === "mix" && !state2.revealed;
        const label = AUTO_MIX_LABELS[getLang2()] || AUTO_MIX_LABELS.en;
        autoMixBtn.innerHTML = `<span class="amIco">🌀</span>${label}`;
        autoMixBtn.classList.toggle("hide", !showAuto);
        autoMixBtn.disabled = !showAuto || autoMixing || !state2.totalDabs || state2.stirP >= 1;
      }
      if (editBtn) {
        const showEdit = CONFIG.editAfterDone !== false && state2.phase === "mix" && state2.revealed;
        editBtn.textContent = "✏️ " + (EDIT_LABELS[getLang2()] || EDIT_LABELS.en);
        editBtn.classList.toggle("hide", !showEdit);
      }
      washBtn.textContent = "🎨 " + t2("washSel");
      washBtn.classList.toggle("main", state2.revealed);
      washBtn.classList.toggle("ghost", !state2.revealed);
    }
    function recomputeMean() {
      state2.meanRGB = mixColors(state2.counts, state2.paints);
      if (state2.meanRGB) {
        state2.meanAbs = rgbToAbsorbance(state2.meanRGB, 5e-3);
      }
      const distinct = Object.keys(state2.counts).filter((k) => state2.counts[k] > 0).length;
      if (distinct <= 1 && state2.totalDabs > 0) {
        state2.stirP = Math.max(state2.stirP, 1);
      }
    }
    function reveal() {
      if (state2.revealed || !state2.totalDabs || state2.stirP < 1) return;
      state2.revealed = true;
      state2.pendingSettle = true;
      state2.current = {
        rgb: state2.meanRGB.slice(),
        rec: { ...state2.counts },
        seed: Math.random() * 1e6 | 0
      };
      fillCard();
      nameCardEl.classList.add("show");
      audio2.chime(3);
      onSaveMixedColor(state2.current);
      updateUI();
    }
    function startMix(layoutFn) {
      cancelAutoMix();
      clearTimeout(revealTimer);
      renderer2.settleFx = null;
      state2.pendingSettle = false;
      state2.phase = "mix";
      hideCard();
      field2.clear();
      state2.counts = {};
      state2.totalDabs = 0;
      state2.stirP = 0;
      state2.meanRGB = null;
      pointer.parked = pointer.down = false;
      knife2.resetPaint();
      layoutFn();
      updateUI();
      if (!state2.selOrder.length) {
        field2.dabScale = 0.85;
        return;
      }
      const queue = [];
      const left = { ...state2.sel };
      let more = true;
      while (more) {
        more = false;
        for (const pi of state2.selOrder) {
          if (left[pi] > 0) {
            queue.push(pi);
            left[pi]--;
            more = true;
          }
        }
      }
      field2.dabScale = Math.max(0.42, Math.min(1, Math.sqrt(4.5 / queue.length)));
      const spots = [];
      const pendingSpots = [];
      for (let i = 0; i < queue.length; i++) {
        const sp = field2.pickSpot(pendingSpots, state2.HS);
        spots.push(sp);
        pendingSpots.push(sp);
      }
      let mx = 0;
      let my = 0;
      let top = Infinity;
      let bot = -Infinity;
      spots.forEach((p) => {
        mx += p[0];
        my += p[1];
        if (p[1] < top) top = p[1];
        if (p[1] > bot) bot = p[1];
      });
      mx /= spots.length;
      my /= spots.length;
      const half = (bot - top) / 2 + 12 * field2.SC * field2.dabScale * 1.15;
      const cardBottom = (Math.max(nameCardEl.offsetHeight || 0, 118) + 22 + (renderer2.CW < 600 ? 34 : 0)) / renderer2.cs;
      const cyT = Math.min(
        field2.NY - half - 4 * field2.SC,
        Math.max(field2.NY * 0.5, cardBottom + half + 3 * field2.SC)
      );
      const ox = field2.N / 2 - mx;
      const oy = cyT - my;
      queue.forEach((pi, k) => {
        field2.deposit(state2.paints[pi], spots[k][0] + ox, spots[k][1] + oy);
        state2.counts[pi] = (state2.counts[pi] || 0) + 1;
        state2.totalDabs++;
      });
      state2.stirP = 0;
      recomputeMean();
      updateUI();
    }
    document.addEventListener("pointerdown", (e) => {
      if (state2.phase !== "mix" || pointer.down) return;
      if (e.target.closest("dialog, button, a, .ov, #selScreen, header, #nameCard, #cfMenu, #abOv, #palSheet, #langMenu")) {
        return;
      }
      cancelAutoMix();
      e.preventDefault();
      audio2.wake();
      const r = canvasEl2.getBoundingClientRect();
      const regrip = pointer.parked && !!e.target.closest("#knife");
      pointer.gripDX = regrip ? pointer.fx - (e.clientX - r.left) : 0;
      pointer.gripDY = regrip ? pointer.fy - (e.clientY - r.top) : 0;
      pointer.down = true;
      renderer2.cancelSettle();
      pointer.id = e.pointerId;
      pointer.fx = e.clientX - r.left + pointer.gripDX;
      pointer.fy = e.clientY - r.top + pointer.gripDY;
      if (!regrip) pointer.ang = -32 * state2.HS;
      knife2.state.vx = 0;
      [pointer.x, pointer.y] = knife2.tipFrom(
        pointer.fx,
        pointer.fy,
        pointer.ang,
        renderer2.S,
        renderer2.CW,
        renderer2.CH
      );
      pointer.lx = pointer.x;
      pointer.ly = pointer.y;
      try {
        canvasEl2.setPointerCapture(e.pointerId);
      } catch (_) {
      }
      if (!state2.totalDabs) showMsg(t2("msgEmpty"), true);
      coachEl.classList.remove("show");
    });
    function movePointer(e) {
      if (!pointer.down || e.pointerId !== pointer.id) return;
      const r = canvasEl2.getBoundingClientRect();
      const fx = e.clientX - r.left + pointer.gripDX;
      const fy = e.clientY - r.top + pointer.gripDY;
      if (fx === pointer.fx && fy === pointer.fy) return;
      knife2.state.vx = knife2.state.vx * 0.7 + (fx - pointer.fx) / Math.max(1, renderer2.S) * 100 * 0.3;
      pointer.fx = fx;
      pointer.fy = fy;
      pointer.ang = -32 * state2.HS + Math.max(-14, Math.min(14, knife2.state.vx * 1.6));
      const [x, y] = knife2.tipFrom(
        fx,
        fy,
        pointer.ang,
        renderer2.S,
        renderer2.CW,
        renderer2.CH
      );
      const onDish = (px, py) => px >= 0 && px < r.width && py >= 0 && py < r.height;
      if (!onDish(x, y) || !onDish(pointer.x, pointer.y)) {
        pointer.x = x;
        pointer.y = y;
        pointer.touch = pointer.speed = 0;
        return;
      }
      const g0x = pointer.x / renderer2.cs;
      const g0y = pointer.y / renderer2.cs;
      const g1x = x / renderer2.cs;
      const g1y = y / renderer2.cs;
      const dist = Math.hypot(g1x - g0x, g1y - g0y);
      const steps = Math.max(1, Math.ceil(dist / (2 * field2.SC)));
      let touched = 0;
      for (let s = 1; s <= steps; s++) {
        const ax = g0x + (g1x - g0x) * (s - 1) / steps;
        const ay = g0y + (g1y - g0y) * (s - 1) / steps;
        const bx = g0x + (g1x - g0x) * s / steps;
        const by = g0y + (g1y - g0y) * s / steps;
        touched += field2.smudge(ax, ay, bx, by, state2.stirP, state2.meanAbs, !!state2.meanRGB);
      }
      if (state2.totalDabs && touched > steps * 1.2 * field2.SC * field2.SC) {
        const before = state2.stirP;
        state2.stirP = Math.min(
          1,
          state2.stirP + dist / (620 * field2.SC * (1 + 0.12 * state2.totalDabs))
        );
        if (before < 1 && state2.stirP >= 1) {
          audio2.tick();
          updateUI();
          clearTimeout(revealTimer);
          revealTimer = setTimeout(() => {
            if (state2.phase === "mix") reveal();
          }, CONFIG.revealDelayMs);
        }
      }
      pointer.speed = pointer.speed * 0.6 + dist / field2.SC * 0.4 * (touched > 0 ? 1 : 0.2);
      pointer.touch = touched / steps / (field2.SC * field2.SC);
      pointer.lastMove = performance.now();
      pointer.x = x;
      pointer.y = y;
    }
    window.addEventListener("pointermove", movePointer);
    const endPointer = (e) => {
      if (!pointer.down || e.pointerId !== pointer.id) return;
      if (e.type === "pointerup") movePointer(e);
      pointer.parked = true;
      if (pointer.touch > 0.5) audio2.stickyClick(0.5);
      pointer.down = false;
      pointer.touch = 0;
      updateUI();
    };
    window.addEventListener("pointerup", endPointer);
    window.addEventListener("pointercancel", endPointer);
    ncFavBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!state2.current) return;
      const on = paletteSheet2.toggleFav(toHex(state2.current.rgb));
      updateFavButton();
      if (on) {
        ncFavBtn.classList.remove("pop");
        void ncFavBtn.offsetWidth;
        ncFavBtn.classList.add("pop");
        showToast2("♥ " + t2("favName"));
      }
      audio2.stickyClick(on ? 0.5 : 0.3);
      onFavChanged();
    });
    if (ncShareBtn) {
      ncShareBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!state2.current) return;
        const hx = toHex(state2.current.rgb).toUpperCase();
        const savedPlayer = store.get("cm_match_player", null);
        const from = store.get("cm_share_from", "") || (savedPlayer && savedPlayer.name) || "";
        const url = buildChallengeUrl({ hex: hx, from });
        if (!url) return;
        const done = () => {
          showToast2(getLang2() === "vi" ? "Đã sao chép link đố bạn!" : "Challenge link copied!");
          audio2.stickyClick(0.4);
        };
        const fallback = () => {
          const ta = document.createElement("textarea");
          ta.value = url;
          ta.style.cssText = "position:fixed;opacity:0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          ta.remove();
          done();
        };
        try {
          if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(url).then(done, fallback);
          } else {
            fallback();
          }
        } catch (_) {
          fallback();
        }
      });
    }
    if (autoMixBtn) {
      autoMixBtn.addEventListener("click", () => startAutoMix());
    }
    if (editBtn) {
      editBtn.addEventListener("click", () => {
        cancelAutoMix();
        audio2.wake();
        clearTimeout(revealTimer);
        hideCard();
        if (onEditMix) onEditMix();
      });
    }
    washBtn.addEventListener("click", () => {
      cancelAutoMix();
      audio2.wake();
      clearTimeout(revealTimer);
      hideCard();
      onBackToPicker();
    });
    return {
      pointer,
      startMix,
      fillCard,
      hideCard,
      updateUI,
      updateFavButton
    };
  }


  let lang = resolveInitialLang();
  const getLang = () => lang;
  const isCJK = () => /^(ja|zh|zht|ko|th)$/.test(lang);
  const t = (key) => (STRINGS[lang] || STRINGS.en)[key] ?? STRINGS.en[key] ?? key;
  const paints = BASE_PAINTS.map((p) => {
    const rgb = hex2rgb(p.hex);
    return { ...p, rgb, abs: rgbToAbsorbance(rgb) };
  });
  const origBaseRGBs = paints.map((p) => p.rgb.slice());
  const basePool = COLOR_NAMES.filter((n) => {
    const c = hex2rgb(n.hex);
    const L = rgbToLab(c)[0];
    return L > 24 && L < 90 && deltaE(c, paints[FIXED_WHITE_INDEX].rgb) > 18 && deltaE(c, paints[FIXED_BLACK_INDEX].rgb) > 18;
  });
  let lastShuffledHexes = [];
  function rollBase() {
    const shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[k]] = [arr[k], arr[i]];
      }
      return arr;
    };
    let picked = [];
    for (let tries = 0; tries < 30 && picked.length < SHUFFLE_SLOTS.length; tries++) {
      picked = [];
      for (const n of shuffle(basePool.filter((x) => !lastShuffledHexes.includes(x.hex)))) {
        if (picked.every((q) => deltaE(hex2rgb(q.hex), hex2rgb(n.hex)) > CONFIG.minBaseDeltaE)) {
          picked.push(n);
          if (picked.length === SHUFFLE_SLOTS.length) break;
        }
      }
    }
    if (picked.length < SHUFFLE_SLOTS.length) {
      for (const n of shuffle(basePool.slice())) {
        if (!picked.includes(n)) {
          picked.push(n);
          if (picked.length === SHUFFLE_SLOTS.length) break;
        }
      }
    }
    lastShuffledHexes = picked.map((n) => n.hex);
    SHUFFLE_SLOTS.forEach((pi, k) => {
      const n = picked[k];
      const hex = lc(n.hex);
      const rgb = hex2rgb(hex);
      Object.assign(paints[pi], {
        id: "b" + hex,
        ...pickLocalizedNames(n),
        hex,
        rgb,
        abs: rgbToAbsorbance(rgb)
      });
    });
  }
  rollBase();
  let book = store.get("cm_free_book", []);
  let pals = loadPalettes(t("favName"));
  let customs = store.get("cm_custom", []);
  for (const b of book) {
    if (!customs.some((c) => lc(c.hex) === lc(b.hex)) && !origBaseRGBs.some((r) => deltaE(r, hex2rgb(b.hex)) < 2)) {
      customs.push({ hex: b.hex });
    }
  }
  {
    const mask = buildKeepMask(customs, pals);
    customs = customs.filter((_, i) => mask[i]);
    store.set("cm_custom", customs);
  }
  const customIdx = [];
  function makeCustomPaint(hex) {
    const rgb = hex2rgb(hex);
    const nm = nameOf(rgb);
    paints.push({
      id: "c" + hex,
      ...pickLocalizedNames(nm),
      hex,
      rgb,
      abs: rgbToAbsorbance(rgb),
      custom: true
    });
    return paints.length - 1;
  }
  customs.forEach((c) => customIdx.push(makeCustomPaint(c.hex)));
  function addCustomColor(hex) {
    if (customs.some((c) => lc(c.hex) === lc(hex))) return;
    if (origBaseRGBs.some((r) => deltaE(r, hex2rgb(hex)) < 2)) return;
    customs.unshift({ hex });
    customIdx.unshift(makeCustomPaint(hex));
    if (customs.length > CONFIG.swatchBookLimit) {
      const mask = buildKeepMask(customs, state.pals);
      customs = customs.filter((_, i) => mask[i]);
      const filteredIdx = customIdx.filter((_, i) => mask[i]);
      customIdx.length = 0;
      customIdx.push(...filteredIdx);
    }
    store.set("cm_custom", customs);
  }
  const state = {
    paints,
    customIdx,
    book,
    pals,
    HS: loadHandedness(),
    phase: "select",
    sel: {},
    selOrder: [],
    counts: {},
    totalDabs: 0,
    stirP: 0,
    meanRGB: null,
    meanAbs: [0, 0, 0],
    revealed: false,
    pendingSettle: false,
    current: null,
    palSel: store.get("cm_palsel", "all"),
    bookPal: "all",
    tagMode: false,
    makeCustomPaint,
    savePals() {
      store.set("cm_pals", state.pals);
    }
  };
  const showToast = createToast();
  const copyHex = createCopyHex(showToast, t);
  bindCopyDelegation(copyHex);

  const audio = createAudioEngine();
  const field = createPaintField();
  const canvasEl = document.getElementById("dish");
  const wrapEl = document.getElementById("dishWrap");
  const boxEl = document.getElementById("dishBox");
  const renderer = createRenderer(canvasEl, wrapEl, boxEl, field);
  const glossCtrl = createGlossController({
    renderer,
    canvasEl,
    glossBtn: document.getElementById("glossBtn"),
    audio,
    getLang,
    enabled: CONFIG.mixGlossToggle !== false
  });
  const knife = createKnifeController(
    document.getElementById("knife"),
    document.getElementById("kPaint"),
    canvasEl
  );
  function layoutCanvas() {
    renderer.layout(() => {
      const d = (GRIP_Y - 2) * knife.scale(renderer.S) / renderer.cs;
      field.reachX = field.N - (Math.sin(32 * Math.PI / 180) * d + 8 / renderer.cs);
      field.reachY = field.NY - Math.cos(32 * Math.PI / 180) * d * 0.9;
    });
  }
  const seasonPopover = createSeasonPopover({ t, getLang, audio });
  const paletteSheet = createPaletteSheet({
    state,
    t,
    audio,
    onChange() {
      pickerScreen.buildJars();
      mixScreen.updateFavButton();
      if (swatchBook.isOpen()) swatchBook.show();
    }
  });
  function deleteSavedColor({ hex, hexes, palId }) {
    const list = hexes && hexes.length ? hexes : hex ? [hex] : [];
    const res = removeSavedColors({ hexes: list, palId, book: state.book, customs, pals: state.pals });
    if (!res.removed) return;
    const targetSet = new Set(list.map((x) => lc(x)));
    if (res.scope === "all") {
      state.book = res.book;
      customs = res.customs;
      for (let i = customIdx.length - 1; i >= 0; i--) {
        const pi = customIdx[i];
        if (state.paints[pi] && targetSet.has(lc(state.paints[pi].hex))) {
          customIdx.splice(i, 1);
          delete state.sel[pi];
          state.selOrder = state.selOrder.filter((x) => x !== pi);
        }
      }
      store.set("cm_free_book", state.book);
      store.set("cm_custom", customs);
      store.set("cm_pals", state.pals);
      const msg = list.length === 1
        ? (lang === "vi" ? `Đã xóa màu ${list[0].toUpperCase()}` : `Deleted ${list[0].toUpperCase()}`)
        : (lang === "vi" ? `Đã xóa ${res.removed} màu` : `Deleted ${res.removed} colors`);
      showToast(msg);
    } else {
      store.set("cm_pals", state.pals);
      const palTitle = res.palId === "fav" ? t("favName") : res.palName;
      const msg = list.length === 1
        ? (lang === "vi" ? `Đã gỡ ${list[0].toUpperCase()} khỏi ${palTitle}` : `Removed ${list[0].toUpperCase()} from ${palTitle}`)
        : (lang === "vi" ? `Đã gỡ ${res.removed} màu khỏi ${palTitle}` : `Removed ${res.removed} colors from ${palTitle}`);
      showToast(msg);
    }
    audio.stickyClick(0.3);
    pickerScreen.buildJars();
    mixScreen.updateFavButton();
  }
  const swatchBook = createSwatchBook({
    state,
    t,
    getLang,
    audio,
    paletteSheet,
    seasonPopover,
    onDeleteColor: deleteSavedColor,
    onSelectFromBook(hex) {
      if (state.phase !== "select" || !pickerScreen.isOpen()) return false;
      const idx = state.paints.findIndex((p) => p.custom && lc(p.hex) === lc(hex));
      if (idx < 0) return false;
      pickerScreen.selectPaintIndex(idx);
      return true;
    }
  });
  const pickerScreen = createPickerScreen({
    state,
    t,
    getLang,
    isCJK,
    audio,
    paletteSheet,
    seasonPopover,
    onRollBase: rollBase,
    onDeleteColor: deleteSavedColor,
    onStartMix() {
      pickerScreen.hide();
      pickerScreen.buildJars();
      mixScreen.startMix(layoutCanvas);
      pickerScreen.updateCounts();
    }
  });
  const mixScreen = createMixScreen({
    state,
    field,
    renderer,
    knife,
    audio,
    t,
    getLang,
    isCJK,
    paletteSheet,
    showToast,
    onSaveMixedColor(current) {
      const hx = toHex(current.rgb);
      addCustomColor(hx);
      pickerScreen.buildJars();
      if (!state.book.length || lc(state.book[0].hex) !== lc(hx)) {
        state.book.unshift({
          hex: hx,
          seed: current.seed,
          rec: Object.keys(current.rec).filter((k) => current.rec[k] > 0).map((k) => ({
            h: state.paints[k].hex,
            ja: state.paints[k].ja,
            en: state.paints[k].en,
            n: current.rec[k]
          }))
        });
        if (state.book.length > CONFIG.swatchBookLimit) {
          const mask = buildKeepMask(state.book, state.pals);
          state.book = state.book.filter((_, i) => mask[i]);
        }
        store.set("cm_free_book", state.book);
      }
    },
    onBackToPicker() {
      state.phase = "select";
      state.sel = {};
      state.selOrder = [];
      rollBase();
      pickerScreen.buildJars();
      pickerScreen.show();
      audio.stickyClick(0.4);
    },
    onEditMix() {
      state.phase = "select";
      pickerScreen.buildJars();
      pickerScreen.show();
      audio.stickyClick(0.4);
    },
    onFavChanged() {
      pickerScreen.buildJars();
    }
  });
  const photoPicker = createPhotoPicker({
    getLang,
    audio,
    getPaints: () => paints.slice(0, 9),
    mode: "mix",
    onAddMixColor(hex) {
      const h = lc(hex);
      addCustomColor(h);
      let idx = state.paints.findIndex((p) => p.custom && lc(p.hex) === h);
      if (idx < 0) idx = makeCustomPaint(h);
      pickerScreen.buildJars();
      pickerScreen.selectPaintIndex(idx);
      showToast(lang === "vi" ? `Đã thêm ${hex.toUpperCase()} vào Màu của bạn` : `Added ${hex.toUpperCase()} to My Colors`);
    },
    onShareChallenge(hex) {
      const savedPlayer = store.get("cm_match_player", null);
      const from = store.get("cm_share_from", "") || (savedPlayer && savedPlayer.name) || "";
      const url = buildChallengeUrl({ hex, from });
      if (!url) return;
      const done = () => {
        showToast(lang === "vi" ? "Đã sao chép link đố bạn!" : "Challenge link copied!");
        audio.stickyClick(0.4);
      };
      const fallback = () => {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (_) {}
        ta.remove();
        done();
      };
      try {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(url).then(done, fallback);
        } else {
          fallback();
        }
      } catch (_) {
        fallback();
      }
    }
  });
  const menuModals = createMenuModals({
    state,
    t,
    getLang,
    setLang(nextLang) {
      lang = nextLang;
      store.set("cm_lang", lang);
      applyLang();
    },
    audio,
    onHandChange(isLeft) {
      state.HS = isLeft ? -1 : 1;
      saveHandedness(isLeft);
    }
  });
  function applyLang() {
    document.documentElement.lang = lang === "zht" ? "zh-Hant" : lang;
    document.title = CONFIG.appName;
    document.querySelectorAll(".modeNav").forEach((nav) => {
      nav.ariaLabel = lang === "vi" ? "Chế độ chơi" : "Game mode";
      nav.querySelector('[data-mode="mix"]').textContent = lang === "vi" ? "Pha tự do" : "Mix";
      nav.querySelector('[data-mode="match"]').textContent = lang === "vi" ? "Pha theo mẫu" : "Match";
      const mergeLink = nav.querySelector('[data-mode="merge"]');
      if (mergeLink) mergeLink.textContent = lang === "vi" ? "Gộp màu" : "Merge";
    });
    document.querySelectorAll("[data-t]").forEach((el) => {
      el.textContent = t(el.dataset.t);
    });
    menuModals.paintMenu();
    glossCtrl.updateButton();
    photoPicker.paintButton();
    const ncShareBtn = document.getElementById("ncShare");
    if (ncShareBtn) {
      const lbl = lang === "vi" ? "Sao chép link đố bạn" : "Copy challenge link";
      ncShareBtn.title = lbl;
      ncShareBtn.setAttribute("aria-label", lbl);
    }
    pickerScreen.buildJars();
    mixScreen.updateUI();
    if (state.revealed) mixScreen.fillCard();
    if (swatchBook.isOpen()) swatchBook.show();
  }
  function loop(now) {
    if (state.pendingSettle && !mixScreen.pointer.down && state.meanRGB) {
      renderer.startSettle(state.meanAbs);
      state.pendingSettle = false;
    }
    if (renderer.settleFx) renderer.tickSettle();
    knife.update({
      S: renderer.S,
      HS: state.HS,
      pointer: mixScreen.pointer,
      totalDabs: state.totalDabs,
      meanRGB: state.meanRGB
    });
    audio.stirAudio(now || performance.now(), mixScreen.pointer);
    if (!mixScreen.pointer.down) mixScreen.pointer.speed *= 0.8;
    if (field.dirty) {
      renderer.render();
      field.dirty = false;
    }
    requestAnimationFrame(loop);
  }
  window.addEventListener("resize", () => {
    layoutCanvas();
    if (state.revealed) mixScreen.fillCard();
  });
  applyLang();
  layoutCanvas();
  pickerScreen.show();
  document.body.classList.remove("cm-loading");
  requestAnimationFrame(loop);
})(window.CM = window.CM || {});
