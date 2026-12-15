/* Pindexio v9 – khung "Figma" (UI3). Chỉ hoạt động khi html[data-skin="figma"].
   Không thay logic cũ: mọi nút chỉ gọi đúng hành động / nút v8 đang có.
   Các vùng theo kế hoạch:
   ① menu chính (logo ▾)  ② thanh không gian làm việc  ③ Chia sẻ / Xuất
   ④ đầu panel trái: Lớp · Thư viện + nút Thư viện ngoài (Pinworld, như Libraries/Community của Figma)
   ⑤ panel phải có tab (Tra cứu)  ⑥ thanh công cụ đáy (CSS)  ⑦ ngăn Dữ liệu (Wiring/Breadboard) */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const root = document.documentElement;
  const on = () => root.dataset.skin === "figma";
  const en = () => root.lang !== "vi";
  const T = (vi, e) => (en() ? e : vi);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clickEl = s => { const e = typeof s === "string" ? $(s) : s; if (e) { e.click(); return true; } return false; };
  const clickTab = t => clickEl(`.tabbar [data-tab="${t}"]`);
  const modeBtn = m => clickEl(`#modeBar [data-m="${m}"]`);

  /* Icon tự vẽ (16px, nét 1.25) – không dùng icon của Figma */
  const I = {
    book: '<path d="M3 3.5h4a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 0 7 11.5H3zM13 3.5H9.5A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5H13z"/>',
    layers: '<path d="M8 2.5 14 6 8 9.5 2 6zM2 9l6 3.5L14 9"/>',
    grid: '<path d="M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z"/>',
    chev: '<path d="m4.5 6.5 3.5 3.5 3.5-3.5"/>',
    x: '<path d="m4 4 8 8M12 4l-8 8"/>',
    link: '<path d="M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5l-.7.7M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.7-.7"/>',
    img: '<path d="M2.5 3.5h11v9h-11zM2.5 10.5l3-3 3 3 2-2 3 3"/><circle cx="10.5" cy="6" r="1"/>',
    file: '<path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3"/>',
    open: '<path d="M2.5 4.5h4l1 1h6v7h-11zM8 11V7.5M6.5 9 8 7.5 9.5 9"/>',
    down: '<path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/>',
    help: '<circle cx="8" cy="8" r="5.5"/><path d="M6.5 6.5a1.5 1.5 0 1 1 2 1.4c-.4.2-.5.5-.5.9v.4M8 11v.1"/>',
    table: '<path d="M2.5 3.5h11v9h-11zM2.5 6.5h11M6 6.5v6"/>',
    lib: '<path d="M2.5 3h3v10h-3zM6.5 3h3v10h-3zM10.5 3.6l2.6-.6 1.6 9.5-2.6.6z"/>',
    props: '<path d="M3 4.5h10M3 8h10M3 11.5h10"/><circle cx="6" cy="4.5" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="7" cy="11.5" r="1.2"/>',
    sun: '<circle cx="8" cy="8" r="2.75"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/>',
    moon: '<path d="M13 9.6A5.5 5.5 0 1 1 6.4 3a4.5 4.5 0 0 0 6.6 6.6z"/>',
    chat: '<path d="M3 4.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7.5L4.5 13v-2.6A2 2 0 0 1 3 8.5z"/><path d="M6 6.5h.01M8 6.5h.01M10 6.5h.01"/>',
    full: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
    unfull: '<path d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5"/>',
    globe: '<circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5c1.6 1.6 1.6 9.4 0 11M8 2.5c-1.6 1.6-1.6 9.4 0 11"/>',
  };
  const ico = (k, s) => `<svg class="fx-i" viewBox="0 0 16 16" width="${s || 16}" height="${s || 16}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

  /* ---------- ngôn ngữ: 5 lựa chọn (tên mỗi ngôn ngữ viết bằng chính ngôn ngữ đó, không dịch) ---------- */
  const LANG_N = { en: "English", vi: "Tiếng Việt", es: "Español", ja: "日本語", zh: "中文" };
  const curLang = () => (window.getLang ? getLang() : root.lang) || "en";
  const langItems = () => Object.keys(LANG_N).map(l => ({ t: LANG_N[l], checked: curLang() === l, run: () => window.setLang && setLang(l) }));

  /* ---------- ② không gian làm việc theo mục đích ---------- */
  const ITEMS = [
    { id: "pins", n: "01", vi: "Sơ đồ chân", en: "Pinout", go: () => clickTab("pins") },
    { sep: true },
    { id: "wire", n: "02", vi: "Wiring", en: "Wiring", go: () => window.APP && APP.toWiring("wire") },
    { id: "bb", n: "03", vi: "Breadboard", en: "Breadboard", go: () => window.APP && APP.toWiring("bb") },
    { id: "pcb", n: "04a", vi: "PCB bo nền", en: "Carrier PCB", go: () => modeBtn("pcb") || (window.APP && APP.openPcbLab(false)) },
    { id: "studio", n: "04b", vi: "PCB mở rộng", en: "Module PCB", go: () => modeBtn("studio") || clickEl("#viewPcbStudio") },
  ];
  // Kiến trúc pin: tab trong panel phải của Sơ đồ chân (không còn là không gian riêng)
  const GO = { calc: () => clickTab("calc"), docs: () => clickTab("docs"), pinworld: () => clickTab("pinworld"),
    arch: () => { clickTab("pins"); setTimeout(() => setPinsTab("arch"), 80); } };
  ITEMS.forEach(it => { if (it.id) GO[it.id] = it.go; });

  function current() {
    const p = $("main > section[data-panel]:not([hidden])");
    const k = p ? p.dataset.panel : "pins";
    if (k === "build") { const B = window.BUILD_API && BUILD_API.B; return B && B.bb && B.bb.on ? "bb" : "wire"; }
    if (k === "pcblab") return window.APP && APP.state && APP.state.studio ? "studio" : "pcb";
    return k;
  }
  function go(id) {
    if (!GO[id]) return;
    try { GO[id](); } catch (e) { console.warn("fx go", id, e); }
    setTimeout(sync, 60);
    setTimeout(() => { if ((id === "wire" || id === "bb") && current() !== id) { try { GO[id](); } catch (e) { } } sync(); }, 900);
    setTimeout(sync, 1600);
  }

  let nav, menuBtn, menu, shareBtn, libBtn, helpBtn, pop, themeBtn, langBtn, chatBtn, fullBtn;
  // toàn màn hình (ẩn thanh địa chỉ / tab trình duyệt); iPhone không có Fullscreen API → nhắc Thêm vào MH chính
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function toggleFull() {
    if (isFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    const hint = () => window.APP && APP.toast && APP.toast(T("Trên iPhone: bấm Chia sẻ (⎙) → Thêm vào MH chính để mở tràn viền 100%.", "On iPhone: tap Share → Add to Home Screen for 100% fullscreen."));
    if (!req) return hint();
    try { const p = req.call(el); if (p && p.catch) p.catch(hint); } catch (e) { hint(); }
  }
  // cộng đồng Pindexio trên Discord (link mời không hết hạn)
  const DISCORD = "https://discord.gg/K7DjBYeUM";
  const openDiscord = () => window.open(DISCORD, "_blank", "noopener");
  function buildBar() {
    const bar = $(".appbar"); if (!bar) return;
    nav = document.createElement("nav"); nav.id = "fxNav"; nav.setAttribute("aria-label", "Không gian làm việc");
    for (const it of ITEMS) {
      if (it.sep) { const s = document.createElement("span"); s.className = "sep"; s.setAttribute("aria-hidden", "true"); nav.appendChild(s); continue; }
      const b = document.createElement("button"); b.type = "button"; b.dataset.fx = it.id;
      b.onclick = () => go(it.id);
      nav.appendChild(b);
    }
    bar.insertBefore(nav, $(".tabbar", bar) || null);

    // ① nút menu chính cạnh logo (Figma: logo ▾)
    menuBtn = document.createElement("button"); menuBtn.type = "button"; menuBtn.id = "fxMenuBtn";
    menuBtn.setAttribute("aria-haspopup", "menu"); menuBtn.innerHTML = ico("chev", 14);
    menuBtn.onclick = e => { e.stopPropagation(); openMenu(menuBtn, mainMenu()); };
    const brand = $(".brand", bar); if (brand) brand.after(menuBtn);

    // ③ khu bên phải: Thư viện ngoài · Chia sẻ
    const right = document.createElement("div"); right.id = "fxRightBar";
    libBtn = document.createElement("button"); libBtn.type = "button"; libBtn.id = "fxLibBtn"; libBtn.className = "fx-ghost";
    libBtn.onclick = () => openLib();
    shareBtn = document.createElement("button"); shareBtn.type = "button"; shareBtn.id = "fxShare";
    shareBtn.onclick = e => { e.stopPropagation(); openMenu(shareBtn, shareMenu(), true); };
    themeBtn = document.createElement("button"); themeBtn.type = "button"; themeBtn.id = "fxTheme"; themeBtn.className = "fx-ghost fx-icon";
    themeBtn.onclick = () => clickEl(root.dataset.theme === "dark" ? "#tLight" : "#tDark");
    langBtn = document.createElement("button"); langBtn.type = "button"; langBtn.id = "fxLang"; langBtn.className = "fx-ghost";
    langBtn.setAttribute("aria-haspopup", "menu"); langBtn.setAttribute("translate", "no");
    langBtn.onclick = e => { e.stopPropagation(); openMenu(langBtn, langItems(), true); };
    chatBtn = document.createElement("button"); chatBtn.type = "button"; chatBtn.id = "fxDiscord"; chatBtn.className = "fx-ghost fx-icon";
    chatBtn.onclick = openDiscord;
    fullBtn = document.createElement("button"); fullBtn.type = "button"; fullBtn.id = "fxFull"; fullBtn.className = "fx-ghost fx-icon";
    fullBtn.onclick = toggleFull;
    ["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => fullBtn && label()));
    right.append(chatBtn, langBtn, themeBtn, fullBtn, libBtn, shareBtn);
    bar.appendChild(right);

    // ? trợ giúp nổi góc phải dưới (như Figma)
    helpBtn = document.createElement("button"); helpBtn.type = "button"; helpBtn.id = "fxHelp";
    helpBtn.innerHTML = ico("help", 18); helpBtn.onclick = e => { e.stopPropagation(); openMenu(helpBtn, helpMenu(), true, true); };
    document.body.appendChild(helpBtn);
    label(); sync();
  }
  function label() {
    if (!nav) return;
    nav.querySelectorAll("button").forEach(b => {
      const it = ITEMS.find(x => x.id === b.dataset.fx);
      b.innerHTML = (it.n ? `<i>${it.n}</i>` : "") + (en() ? it.en : it.vi);
    });
    menuBtn.title = T("Menu chính", "Main menu"); menuBtn.setAttribute("aria-label", menuBtn.title);
    libBtn.innerHTML = ico("book") + `<span>${T("Thư viện", "Libraries")}</span>`;
    libBtn.title = T("Thư viện ngoài – Pinworld (kho linh kiện cộng đồng)", "External libraries – Pinworld (community parts)");
    shareBtn.textContent = T("Chia sẻ", "Share");
    langBtn.innerHTML = ico("globe") + `<span>${curLang().toUpperCase()}</span>`; langBtn.title = "Language · Ngôn ngữ · Idioma · 言語 · 语言"; langBtn.setAttribute("aria-label", langBtn.title);
    const dk = root.dataset.theme === "dark"; themeBtn.innerHTML = ico(dk ? "sun" : "moon");
    themeBtn.title = dk ? T("Chuyển sang giao diện sáng", "Switch to light theme") : T("Chuyển sang giao diện tối", "Switch to dark theme"); themeBtn.setAttribute("aria-label", themeBtn.title);
    const fs = isFull(); fullBtn.innerHTML = ico(fs ? "unfull" : "full"); fullBtn.classList.toggle("on", fs);
    fullBtn.title = fs ? T("Thoát toàn màn hình (F11)", "Exit fullscreen (F11)") : T("Toàn màn hình (F11)", "Fullscreen (F11)"); fullBtn.setAttribute("aria-label", fullBtn.title);
    chatBtn.innerHTML = ico("chat"); chatBtn.title = T("Cộng đồng Discord", "Discord community"); chatBtn.setAttribute("aria-label", chatBtn.title);
    helpBtn.title = T("Trợ giúp & tài liệu", "Help & docs"); helpBtn.setAttribute("aria-label", helpBtn.title);
    $$(".fx-phead").forEach(h => h.remove()); panelHeads();
    if (fxRight) pinsTabs();
    drawerLabel();
  }
  function sync() {
    if (!nav) return;
    const c = current();
    if (prevWs && c !== prevWs) closeFloating(prevWs);
    prevWs = c;
    nav.querySelectorAll("button").forEach(b => b.dataset.fx === c ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
    root.dataset.fxWs = c;
    if (c === "wire" || c === "bb") { const t = document.title.replace(/^(Wiring|Breadboard|Nối dây)/, c === "bb" ? "Breadboard" : "Wiring"); if (t !== document.title) document.title = t; }
    if (c !== "pinworld" && c !== "calc" && c !== "docs") lastWs = c;
    libBtn && libBtn.setAttribute("aria-pressed", c === "pinworld" ? "true" : "false");
    panelHeads(); pinsLayout(); drawerSync(); deEmoji(); mobileSheet(); toolIcons(); sideTabs();
  }

  /* ---------- 1.2: điện thoại – bản vẽ trước, Thư viện / Thuộc tính thành ngăn kéo từ dưới lên ---------- */
  function setSheet(v) { v ? root.dataset.fxSheet = v : delete root.dataset.fxSheet; $$(".fx-msw button").forEach(b => b.setAttribute("aria-pressed", b.dataset.sh === v ? "true" : "false")); }
  function mobileSheet() {
    const wrap = $(".bwrap"); if (!wrap) return;
    let sw = $(".fx-msw", wrap);
    if (!on()) { sw && sw.remove(); $(".fx-mback") && $(".fx-mback").remove(); setSheet(null); return; }
    if (!sw) {
      sw = document.createElement("div"); sw.className = "fx-msw"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Panel");
      const vi = root.lang === "vi";
      sw.innerHTML = `<button type="button" data-sh="lib" aria-pressed="false">${ico("lib", 16)}<span>${vi ? "Thư viện" : "Library"}</span></button>`
        + `<button type="button" data-sh="props" aria-pressed="false">${ico("props", 16)}<span>${vi ? "Thuộc tính" : "Properties"}</span></button>`;
      sw.addEventListener("click", e => { const b = e.target.closest("[data-sh]"); if (b) setSheet(root.dataset.fxSheet === b.dataset.sh ? null : b.dataset.sh); });
      wrap.appendChild(sw);
      const bk = document.createElement("div"); bk.className = "fx-mback"; bk.onclick = () => setSheet(null); document.body.appendChild(bk);
      // chọn linh kiện trong ngăn Thư viện → đóng ngăn để thấy ngay linh kiện trên bản vẽ
      $("#blist") && $("#blist").addEventListener("click", e => { if (root.dataset.fxSheet === "lib" && e.target.closest(".mod-row, .mitem")) setTimeout(() => setSheet(null), 150); });
    }
    if (current() !== "wire" && current() !== "bb") setSheet(null);
  }

  /* ---------- 1.3: đổi không gian → đóng hộp nổi / menu bật ra của không gian cũ ---------- */
  let prevWs = null;
  function closeFloating(from) {
    closeMenu();
    const x = s => $$(s).forEach(e => { const b = e.querySelector(".bom-x, .xs-no, .xrx"); b ? b.click() : e.remove(); });
    x("#bomPop");                                                  // Vật tư gợi ý (mở từ Wiring / PCB)
    if (from === "wire" || from === "bb") { x(".xsync"); x(".xrpanel"); $$(".bmenu").forEach(e => e.remove()); }
    if (from === "pcb" || from === "studio") { $$(".pcblab .pl-pop").forEach(e => e.remove()); $$(".pcblab .pl-fly.on").forEach(e => e.classList.remove("on")); }
  }

  /* ---------- menu nổi dùng chung ---------- */
  function openMenu(anchor, items, alignRight, up) {
    closeMenu();
    pop = document.createElement("div"); pop.className = "fx-menu"; pop.setAttribute("role", "menu");
    for (const it of items) {
      if (!it) continue;
      if (it.sep) { pop.insertAdjacentHTML("beforeend", '<div class="fx-msep"></div>'); continue; }
      if (it.head) { pop.insertAdjacentHTML("beforeend", `<div class="fx-mhead">${esc(it.head)}</div>`); continue; }
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitem");
      if (it.dis) b.disabled = true;
      if (it.checked) b.setAttribute("aria-checked", "true");
      b.innerHTML = `<span class="fx-mi">${it.icon ? ico(it.icon, 14) : (it.checked ? "✓" : "")}</span><span>${esc(it.t)}</span>` + (it.k ? `<kbd>${esc(it.k)}</kbd>` : "");
      b.onclick = () => { closeMenu(); try { it.run(); } catch (e) { console.warn(e); } setTimeout(sync, 80); };
      pop.appendChild(b);
    }
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    let x = alignRight ? r.right - w : r.left, y = up ? r.top - h - 6 : r.bottom + 6;
    x = Math.max(8, Math.min(x, innerWidth - w - 8)); y = Math.max(8, y);
    pop.style.left = x + "px"; pop.style.top = y + "px";
    const f = pop.querySelector("button:not([disabled])"); f && f.focus();
  }
  function closeMenu() { if (pop) { pop.remove(); pop = null; } }
  addEventListener("click", e => { if (pop && !pop.contains(e.target)) closeMenu(); });
  addEventListener("keydown", e => {
    if (!pop) return;
    if (e.key === "Escape") { closeMenu(); return; }
    // 3.6: menu đi bằng phím mũi tên / Home / End (như menu Figma)
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      const bs = $$("button:not([disabled])", pop); if (!bs.length) return; e.preventDefault();
      let i = bs.indexOf(document.activeElement);
      i = e.key === "Home" ? 0 : e.key === "End" ? bs.length - 1 : e.key === "ArrowDown" ? (i + 1) % bs.length : (i - 1 + bs.length) % bs.length;
      bs[i].focus();
    }
  });

  // nút/điều khiển cũ theo không gian đang mở
  const btnText = (sel, re) => $$(sel).find(b => re.test(b.textContent || ""));
  const ACT = {
    png: () => btnText("#bside .bexp button", /PNG/i) || $("#bpng"),
    pngOpts: () => $("#bpng"),
    json: () => btnText("#bside .bexp button", /json/i),
    link: () => btnText("#bside .bexp button", /Link/i),
    openJson: () => btnText("#bside .bexp label", /json/i),
    pinsShare: () => $("#detailBody .share"),   // board (khi chưa chọn chân) hoặc chân đang chọn
    pcbFile: () => $("#plFile"),
    pcbExport: () => $("#plExport"),
  };
  const act = k => { const e = ACT[k](); if (!e) return false; const inp = e.tagName === "LABEL" && e.querySelector("input"); (inp || e).click(); return true; };
  const has = k => !!ACT[k]();

  function mainMenu() {
    const ws = current(), build = ws === "wire" || ws === "bb", pcb = ws === "pcb" || ws === "studio";
    const theme = root.dataset.theme, skinSel = $("#skin");
    return [
      { t: T("Trang chủ", "Home"), icon: "grid", run: () => clickEl(".brand") },
      { t: T("Thanh lệnh nhanh…", "Quick actions…"), k: "Ctrl K", run: () => window.FXT && FXT.palette() },
      { sep: true },
      { head: T("Tệp", "File") },
      build && { t: T("Mở file .json…", "Open .json…"), icon: "open", run: () => act("openJson") },
      build && { t: T("Lưu file .json", "Save .json"), icon: "file", run: () => act("json") },
      pcb && { t: T("Tệp dự án (.pdi)…", "Project file (.pdi)…"), icon: "file", run: () => act("pcbFile") },
      !build && !pcb && { t: T("Mở Wiring để lưu / mở dự án", "Open Wiring to save / open a project"), icon: "file", run: () => go("wire") },
      { t: T("Xuất…", "Export…"), icon: "down", k: "⇧E", run: () => openMenu(shareBtn, shareMenu(), true) },
      { sep: true },
      { head: T("Thư viện", "Libraries") },
      { t: T("Thư viện ngoài – Pinworld", "External library – Pinworld"), icon: "book", run: openLib },
      { sep: true },
      { head: T("Xem", "View") },
      { t: T("Ẩn / hiện panel", "Show / hide panels"), k: "⇧\\", checked: !root.hasAttribute("data-fx-nopanels"), run: () => root.toggleAttribute("data-fx-nopanels") },
      { t: T("Ngăn dữ liệu", "Data drawer"), k: "⇧D", checked: root.hasAttribute("data-fx-drawer"), dis: !build && !pcb, run: toggleDrawer },
      { t: T("Giao diện sáng", "Light theme"), checked: theme === "light", run: () => clickEl("#tLight") },
      { t: T("Giao diện tối", "Dark theme"), checked: theme === "dark", run: () => clickEl("#tDark") },
      { sep: true },
      { head: T("Công cụ", "Tools") },
      { t: T("Tính toán", "Calculators"), run: () => go("calc") },
      { t: T("Tài liệu", "Docs"), run: () => go("docs") },
      { sep: true },
      ...langItems(),
      skinSel && { sep: true },
      skinSel && { head: T("Kiểu giao diện", "Skin") },
      ...(skinSel ? [...skinSel.options].map(o => ({ t: o.textContent, checked: o.selected, run: () => { skinSel.value = o.value; skinSel.dispatchEvent(new Event("change", { bubbles: true })); } })) : []),
    ];
  }
  function shareMenu() {
    const ws = current(), build = ws === "wire" || ws === "bb", pcb = ws === "pcb" || ws === "studio";
    const L = [];
    if (ws === "pins") L.push({ t: $("#detailBody .btn-share") ? T("Chia sẻ board này", "Share this board") : T("Chia sẻ chân đang chọn", "Share selected pin"), icon: "link", dis: !has("pinsShare"), run: () => act("pinsShare") },
      { t: T("Sao chép liên kết", "Copy link"), icon: "link", run: () => { navigator.clipboard && navigator.clipboard.writeText(location.href); window.APP && APP.toast && APP.toast(T("Đã chép liên kết", "Link copied")); } });
    if (build) L.push({ t: T("Liên kết dự án", "Project link"), icon: "link", dis: !has("link"), run: () => act("link") },
      { sep: true }, { head: T("Xuất", "Export") },
      { t: T("Ảnh PNG", "PNG image"), icon: "img", dis: !has("png"), run: () => act("png") },
      { t: "File .json", icon: "file", dis: !has("json"), run: () => act("json") });
    if (pcb) L.push({ head: T("Xuất", "Export") },
      { t: T("Gerber, ảnh, mặt in…", "Gerber, images, artwork…"), icon: "down", dis: !has("pcbExport"), run: () => act("pcbExport") },
      { t: T("Tệp dự án (.pdi)…", "Project file (.pdi)…"), icon: "file", dis: !has("pcbFile"), run: () => act("pcbFile") });
    if (!L.length) L.push({ t: T("Sao chép liên kết", "Copy link"), icon: "link", run: () => { navigator.clipboard && navigator.clipboard.writeText(location.href); } });
    return L;
  }
  function helpMenu() {
    return [
      { t: T("Tài liệu", "Docs"), icon: "book", run: () => go("docs") },
      { t: T("Tính toán", "Calculators"), icon: "grid", run: () => go("calc") },
      $("#fbFab") && { t: T("Góp ý", "Feedback"), icon: "link", run: () => clickEl("#fbFab") },
      { t: T("Cộng đồng Discord", "Discord community"), icon: "chat", run: openDiscord },
      { sep: true },
      { t: T("Thanh lệnh nhanh", "Quick actions"), k: "Ctrl K", run: () => window.FXT && FXT.palette() },
      { t: T("Tất cả phím tắt", "All shortcuts"), k: "Ctrl /", run: () => window.FXT && FXT.keys() },
      { sep: true },
      { head: T("Phím tắt", "Shortcuts") },
      { t: T("Ẩn / hiện panel", "Hide / show panels"), k: "⇧\\", run: () => root.toggleAttribute("data-fx-nopanels") },
      { t: T("Ngăn dữ liệu", "Data drawer"), k: "⇧D", run: toggleDrawer },
      { t: T("Xuất", "Export"), k: "⇧E", run: () => openMenu(shareBtn, shareMenu(), true) },
    ];
  }

  /* ---------- Pinworld = Thư viện ngoài (như Libraries / Community của Figma) ---------- */
  let lastWs = "pins";
  function openLib() { if (current() !== "pinworld") { lastWs = current(); go("pinworld"); } setTimeout(libHead, 120); }
  function closeLib() { go(lastWs && lastWs !== "pinworld" ? lastWs : "pins"); }
  function libHead() {
    const s = $("section[data-panel='pinworld']"); if (!s || $(".fx-libhead", s)) return;
    const h = document.createElement("div"); h.className = "fx-libhead";
    s.prepend(h); libHeadLabel();
  }
  function libHeadLabel() {
    const h = $(".fx-libhead"); if (!h) return;
    h.innerHTML = `${ico("book", 18)}<div><b>${T("Thư viện ngoài", "External libraries")}</b><span>${T("Pinworld · kho linh kiện cộng đồng. Thêm linh kiện vào “Linh kiện của tôi” để dùng ở Wiring, Breadboard và PCB.", "Pinworld · community parts. Add parts to “My parts” to use them in Wiring, Breadboard and PCB.")}</span></div><button type="button" class="fx-x" title="${T("Đóng (Esc)", "Close (Esc)")}">${ico("x")}</button>`;
    $(".fx-x", h).onclick = closeLib;
  }
  addEventListener("keydown", e => { if (e.key === "Escape" && !pop && on() && current() === "pinworld" && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "")) closeLib(); });

  /* ---------- ④ đầu panel trái: Lớp · Thư viện ---------- */
  const PANELS = [
    { sel: "#boards", ws: ["pins"], lib: true },
    { sel: "#blist", ws: ["wire", "bb"], lib: true, layers: true },
  ];
  function panelHeads() {
    if (!on()) return;
    for (const p of PANELS) {
      const el = $(p.sel); if (!el || $(":scope > .fx-phead", el)) continue;
      const h = document.createElement("div"); h.className = "fx-phead";
      h.innerHTML = (p.layers
        ? `<div class="fx-ptabs" role="tablist"><button type="button" role="tab" data-v="lib" aria-selected="true">${T("Thư viện", "Assets")}</button><button type="button" role="tab" data-v="layers" aria-selected="false">${T("Lớp", "Layers")}</button></div>`
        : `<b>${p.sel === "#boards" ? T("Board & linh kiện", "Boards & parts") : T("Thư viện", "Assets")}</b>`)
        + `<button type="button" class="fx-pbtn" title="${T("Thư viện ngoài – Pinworld", "External library – Pinworld")}">${ico("book", 14)}</button>`;
      $(".fx-pbtn", h).onclick = openLib;
      $$("[role=tab]", h).forEach(t => t.onclick = () => {
        $$("[role=tab]", h).forEach(x => x.setAttribute("aria-selected", x === t ? "true" : "false"));
        el.dataset.fxView = t.dataset.v; if (t.dataset.v === "layers") renderLayers(el);
      });
      el.prepend(h);
    }
  }
  /* ---------- 2.4: panel phải Wiring/Breadboard = Thiết kế · Kiểm tra · Mã (cùng khung với Tra cứu và PCB) ----------
     Thiết kế: chú giải màu + thẻ linh kiện · Kiểm tra: cảnh báo / chân chưa nối · Mã: #define. Nội dung vẫn do build.js vẽ. */
  function sideTabs() {
    const el = $("#bside"); if (!el) return;
    let h = $(":scope > .fx-stabs", el), emp = $(":scope > .fx-sempty", el);
    if (!on()) { h && h.remove(); emp && emp.remove(); delete root.dataset.fxSide; return; }
    const A = window.BUILD_API, code = A && A.B && A.B.tab === "code";
    let v = root.dataset.fxSide || "design"; if (code) v = "code"; else if (v === "code") v = "design";
    root.dataset.fxSide = v;
    let nW = $$(":scope > .bwarn > div", el).filter(d => !/^\s*ℹ/.test(d.textContent)).length;
    if (code) nW = sideTabs.n || 0; else sideTabs.n = nW;   // tab Mã không vẽ cảnh báo: giữ số lần trước
    if (!h) {
      h = document.createElement("div"); h.className = "fx-stabs fx-ptabs"; h.setAttribute("role", "tablist");
      h.addEventListener("click", e => {
        const t = e.target.closest("[data-v]"); if (!t) return; const want = t.dataset.v;
        root.dataset.fxSide = want;
        const src = $(`#bside .btabs [data-tab="${want === "code" ? "code" : "mods"}"]`);
        if (src && src.getAttribute("aria-pressed") !== "true") src.click(); else sideTabs();
      });
      el.prepend(h);
    }
    h.innerHTML = [["design", T("Thiết kế", "Design")], ["check", T("Kiểm tra", "Check") + (nW ? ` <i class="fx-badge">${nW}</i>` : "")], ["code", T("Mã", "Code")]]
      .map(([k, t]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${k === v}">${t}</button>`).join("");
    if (v === "check" && !$(":scope > .bwarn", el)) {
      if (!emp) { emp = document.createElement("p"); emp.className = "fx-sempty fx-empty"; el.appendChild(emp); }
      emp.textContent = T("Không có cảnh báo. Mạch đã nối đủ và đúng mức điện áp.", "No warnings. All pins wired at the right voltage.");
    } else emp && emp.remove();
  }
  function renderLayers(el) {
    let box = $(":scope > .fx-layers", el);
    if (!box) { box = document.createElement("div"); box.className = "fx-layers"; el.appendChild(box); }
    const A = window.BUILD_API; if (!A) { box.textContent = ""; return; }
    const { B, M } = A, b = window.APP && APP.state && APP.state.b;
    const rows = [];
    rows.push(`<div class="fx-lrow fx-lb">${ico("grid", 14)}<span>${esc(b ? b.name : "Board")}</span><em>${T("board chính", "main board")}</em></div>`);
    (B.mods || []).forEach((m, i) => {
      const d = M[m.type] || {}, n = Object.keys(m.pins || {}).length;
      rows.push(`<button type="button" class="fx-lrow" data-i="${i}">${ico("layers", 14)}<span>${esc(d.name || m.type)}</span><em>${n} ${T("dây", "wires")}</em></button>`);
    });
    if (!(B.mods || []).length) rows.push(`<p class="fx-empty">${T("Chưa có linh kiện. Chọn ở tab Thư viện.", "No parts yet. Pick one in Assets.")}</p>`);
    box.innerHTML = rows.join("");
    $$("button.fx-lrow", box).forEach(r => r.onclick = () => {
      const i = +r.dataset.i; B.selM = i; B.selW = B.selX = null; try { A.refresh(); } catch (e) { }
      $$("button.fx-lrow", box).forEach(x => x.toggleAttribute("aria-current", x === r));
    });
  }

  /* ---------- ⑤ Tra cứu: khung nhìn cố định, nội dung phụ vào tab panel phải ---------- */
  let fxRight = null, pinsTab = "pin";
  const PINS_TABS = [
    { k: "pin", vi: "Chân", en: "Pin", sel: ["#detail"] },
    { k: "spec", vi: "Thông số", en: "Specs", sel: ["#spec", "#buyBox"] },
    { k: "ref", vi: "Tài liệu", en: "Reference", sel: ["#ref"] },
    { k: "about", vi: "Bảng chân", en: "Pin table", sel: ["section[data-panel='pins'] > section.seo", "#fxRight section.seo"] },
    { k: "arch", vi: "Kiến trúc pin", en: "Pin plan", sel: [] },
  ];
  function setPinsTab(k) { pinsLayout(); pinsTab = k; if (fxRight) pinsTabs(); }
  const marks = new Map();
  function pinsLayout() {
    const sec = $("section[data-panel='pins']"); if (!sec) return;
    if (on() && !fxRight) {
      fxRight = document.createElement("aside"); fxRight.id = "fxRight"; fxRight.className = "fx-rpanel";
      fxRight.innerHTML = '<div class="fx-rtabs" role="tablist"></div><div class="fx-rbody"></div>';
      const body = $(".fx-rbody", fxRight);
      for (const t of PINS_TABS) for (const s of t.sel) {
        const el = $(s); if (!el || marks.has(el)) continue;
        const m = document.createComment("fx:" + t.k); el.before(m); marks.set(el, m);
        el.dataset.fxTab = t.k; body.appendChild(el);
      }
      const ar = document.createElement("div"); ar.id = "fxArchTab"; ar.className = "fx-arch fx-arch-tab"; ar.dataset.fxTab = "arch"; body.appendChild(ar);
      sec.appendChild(fxRight); sec.classList.add("fx-pins");
      pinsTabs();
    } else if (!on() && fxRight) {
      for (const [el, m] of marks) { m.replaceWith(el); delete el.dataset.fxTab; }
      marks.clear(); fxRight.remove(); fxRight = null; sec.classList.remove("fx-pins");
    }
  }
  function pinsTabs() {
    const bar = $(".fx-rtabs", fxRight); if (!bar) return;
    bar.innerHTML = PINS_TABS.map(t => `<button type="button" role="tab" data-k="${t.k}" aria-selected="${t.k === pinsTab}">${en() ? t.en : t.vi}</button>`).join("");
    $$("button", bar).forEach(b => b.onclick = () => { pinsTab = b.dataset.k; pinsTabs(); });
    fxRight.dataset.tab = pinsTab;
    if (pinsTab === "arch" && window.FXT && FXT.archRender) FXT.archRender(true);
    rWidth();
  }
  // Bề rộng panel phải: tab Chân hẹp (320), tab bảng dữ liệu rộng (560); kéo mép trái để đổi, nhớ riêng từng loại
  const RW = { pin: 320, wide: 560 };
  try { Object.assign(RW, JSON.parse(localStorage.getItem("fxRW") || "{}")); } catch (e) { }
  const rKey = () => (pinsTab === "pin" ? "pin" : "wide");   // tab Kiến trúc pin dùng bề rộng "wide"
  function rWidth() {
    const sec = $("section[data-panel='pins']"); if (!sec || !fxRight) return;
    const max = Math.max(320, innerWidth - 232 - 360 - 48);
    sec.style.setProperty("--fx-rw", Math.min(Math.max(RW[rKey()], 260), max) + "px");
    if (!$(".fx-rgrip", fxRight)) {
      const g = document.createElement("div"); g.className = "fx-rgrip"; g.title = T("Kéo để đổi bề rộng", "Drag to resize");
      g.onpointerdown = e => {
        e.preventDefault(); g.setPointerCapture(e.pointerId);
        const x0 = e.clientX, w0 = fxRight.offsetWidth;
        g.onpointermove = m => { RW[rKey()] = w0 + (x0 - m.clientX); rWidth(); };
        g.onpointerup = () => { g.onpointermove = g.onpointerup = null; RW[rKey()] = fxRight.offsetWidth; localStorage.setItem("fxRW", JSON.stringify(RW)); };
      };
      g.ondblclick = () => { RW[rKey()] = rKey() === "pin" ? 320 : 560; localStorage.setItem("fxRW", JSON.stringify(RW)); rWidth(); };
      fxRight.appendChild(g);
    }
  }
  addEventListener("resize", () => rWidth());
  // bấm vào chân trên sơ đồ → quay về tab Chân
  document.addEventListener("click", e => {
    if (fxRight && pinsTab !== "pin" && e.target.closest && e.target.closest("section[data-panel='pins'] .stage") && e.target.closest("svg")) { pinsTab = "pin"; pinsTabs(); }
  }, true);

  /* ---------- ⑦ ngăn Dữ liệu (Wiring / Breadboard) ---------- */
  let drawer = null, dTab = "net";
  function toggleDrawer() {
    const ws = current(); if (!["wire", "bb", "pcb", "studio"].includes(ws)) return;
    root.toggleAttribute("data-fx-drawer"); drawerSync();
  }
  function drawerSync() {
    // 2.4: cùng 1 ngăn cho Wiring/Breadboard (trong .bstage) và PCB (nổi trong #plStage)
    const pcb = isPcb(), stage = pcb ? $("#plStage") : $("section[data-panel='build'] .bstage");
    if (!on() || !stage) { if (drawer) drawer.remove(), drawer = null; return; }
    if (!drawer) {
      drawer = document.createElement("div"); drawer.className = "fx-drawer";
      drawer.innerHTML = '<div class="fx-dhead"><button type="button" class="fx-dtoggle"></button><div class="fx-dtabs" role="tablist"></div></div><div class="fx-dbody"></div>';
      $(".fx-dtoggle", drawer).onclick = toggleDrawer;
    }
    if (drawer.parentNode !== stage) {
      stage.appendChild(drawer); drawer.classList.toggle("fx-dpcb", pcb);
      if (pcb && dTab === "warn") dTab = "drc"; if (!pcb && dTab === "drc") dTab = "warn";
      drawerLabel();
    }
    if (root.hasAttribute("data-fx-drawer")) drawerRender();
  }
  function drawerLabel() {
    if (!drawer) return;
    $(".fx-dtoggle", drawer).innerHTML = ico("table", 14) + `<span>${T("Dữ liệu", "Data")}</span>` + ico("chev", 12);
    const tabs = [["net", T("Netlist", "Netlist")], ["bom", "BOM"], isPcb() ? ["drc", "DRC"] : ["warn", T("Cảnh báo", "Warnings")]];
    $(".fx-dtabs", drawer).innerHTML = tabs.map(([k, t]) => `<button type="button" role="tab" data-k="${k}" aria-selected="${k === dTab}">${t}</button>`).join("");
    $$(".fx-dtabs button", drawer).forEach(b => b.onclick = () => { dTab = b.dataset.k; if (!root.hasAttribute("data-fx-drawer")) root.setAttribute("data-fx-drawer", ""); drawerLabel(); drawerRender(); });
  }
  const isPcb = () => current() === "pcb" || current() === "studio";
  async function drawerPcb(body) {
    const R = window.PCB_READ; if (!R) { body.innerHTML = `<p class="fx-empty">${T("PCB chưa sẵn sàng.", "PCB not ready.")}</p>`; return; }
    const tbl = (head, rows) => `<table><thead><tr>${head.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
    try {
      if (dTab === "net") {
        const st = await R("get_state"), nets = {};
        for (const c of st.comps || []) for (const [pad, n] of Object.entries(c.nets || {})) if (n) (nets[n] = nets[n] || []).push(c.id + "." + pad);
        const un = new Set(st.unroutedNets || []);
        const rows = Object.keys(nets).sort().map(n => `<tr><td><code>${esc(n)}</code></td><td>${nets[n].length}</td><td>${nets[n].map(esc).join(", ")}</td><td>${un.has(n) ? T("chưa nối", "unrouted") : "✓"}</td></tr>`);
        body.innerHTML = rows.length ? tbl([T("Mạng", "Net"), T("Số chân", "Pins"), T("Chân", "Pads"), T("Trạng thái", "Status")], rows) : `<p class="fx-empty">${T("Chưa có mạng.", "No nets yet.")}</p>`;
      } else if (dTab === "bom") {
        const b = await R("get_bom");
        body.innerHTML = tbl([T("Tên", "Name"), "SL", "Ref", T("Giá trị", "Value")], (b.items || []).map(i => `<tr><td>${esc(i.label)}</td><td>${i.count}</td><td>${esc(i.refs.join(", "))}</td><td>${esc(i.val || "")}</td></tr>`));
      } else {
        const d = await R("get_drc"), rows = (d.errors || []).map(e => `<tr><td class="fx-err">${T("Lỗi", "Error")}</td><td>${esc(e.msg)}</td><td>${(+e.x).toFixed(1)}, ${(+e.y).toFixed(1)}</td></tr>`)
          .concat((d.warnings || []).map(e => `<tr><td class="fx-wrn">${T("Cảnh báo", "Warning")}</td><td>${esc(e.msg)}</td><td>${(+e.x).toFixed(1)}, ${(+e.y).toFixed(1)}</td></tr>`));
        body.innerHTML = rows.length ? tbl([T("Mức", "Level"), T("Nội dung", "Message"), "x, y (mm)"], rows) : `<p class="fx-empty">${T("DRC sạch: không lỗi, không cảnh báo.", "DRC clean: no errors or warnings.")}</p>`;
      }
    } catch (e) { body.innerHTML = `<p class="fx-empty">${esc(String(e.message || e))}</p>`; }
  }
  function drawerRender() {
    if (!drawer) return;
    if (isPcb()) { drawerPcb($(".fx-dbody", drawer)); return; }
    const body = $(".fx-dbody", drawer), A = window.BUILD_API; if (!A) return;
    const { B, M } = A, b = window.APP && APP.state && APP.state.b, mods = B.mods || [];
    let h = "";
    if (dTab === "net") {
      const rows = [];
      mods.forEach(m => { const d = M[m.type] || {}; for (const [mp, bp] of Object.entries(m.pins || {})) rows.push([d.name || m.type, mp, bp]); });
      h = rows.length ? `<table><thead><tr><th>${T("Linh kiện", "Part")}</th><th>${T("Chân linh kiện", "Part pin")}</th><th>${T("Chân board", "Board pin")}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td><code>${esc(r[1])}</code></td><td><code>${esc(r[2])}</code></td></tr>`).join("")}</tbody></table>`
        : `<p class="fx-empty">${T("Chưa có dây nối.", "No connections yet.")}</p>`;
    } else if (dTab === "bom") {
      const cnt = {}; mods.forEach(m => { cnt[m.type] = (cnt[m.type] || 0) + 1; });
      const rows = [[b ? b.name : "Board", 1, T("board chính", "main board")]].concat(Object.entries(cnt).map(([k, n]) => [(M[k] || {}).name || k, n, (M[k] || {}).bus || ""]));
      h = `<table><thead><tr><th>${T("Tên", "Name")}</th><th>SL</th><th>${T("Ghi chú", "Note")}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table>`;
    } else {
      const w = $("section[data-panel='build'] .bwarn");
      const t = w ? w.innerText.trim() : "";
      h = t ? `<div class="fx-warn">${esc(t).replace(/\n/g, "<br>")}</div>` : `<p class="fx-empty">${T("Không có cảnh báo.", "No warnings.")}</p>`;
    }
    body.innerHTML = h;
  }

  /* ---------- bỏ emoji trong panel thư viện (Figma dùng icon nét, không emoji) ---------- */
  const EMO = /^[\s]*(?:\p{Extended_Pictographic}|[⬆⬇⤴⤵⇧])️?\s*/u;
  const orig = new WeakMap();
  function deEmoji() {
    const scopes = $$("#blist, #boards, #plList");
    for (const sc of scopes) {
      const w = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT);
      let n; while ((n = w.nextNode())) {
        // emoji làm hình linh kiện (trong hàng linh kiện / thẻ board) thì giữ
        const keep = n.parentElement && n.parentElement.closest(".mod-row, .mitem, .board-card, .bc-icon, svg");
        if (on()) { if (EMO.test(n.nodeValue) && !keep) { orig.set(n, n.nodeValue); n.nodeValue = n.nodeValue.replace(EMO, ""); } }
        else if (orig.has(n)) { n.nodeValue = orig.get(n); orig.delete(n); }
      }
    }
  }

  /* ---------- 2.2: một bộ icon – menu ngữ cảnh chỉ chữ + phím tắt (như Figma), icon emoji trên thanh công cụ → icon nét ---------- */
  const SYM = /^\s*(?:\p{Extended_Pictographic}|[←-⇿⤀-⥿⬀-⯿☀-➿⟰-⟿＋－★☆])️?\s*/u;
  const symOrig = new WeakMap();
  function plainMenu(m) {
    const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (SYM.test(n.nodeValue)) { symOrig.set(n, n.nodeValue); n.nodeValue = n.nodeValue.replace(SYM, ""); }
  }
  const TB_ICO = {
    bundo: '<path d="M5.5 4 3 6.5 5.5 9M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7"/>',
    bredo: '<path d="M10.5 4 13 6.5 10.5 9M13 6.5H6.5a3.5 3.5 0 0 0 0 7H9"/>',
    bbstyle: '<path d="M2.5 12.5h3l5-9h3M10.5 3.5l2-1.5M10.5 3.5l2 1.5M2.5 3.5h3l1.5 2.7M9 9.8l1.5 2.7h3"/>',
    bbghost: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
  };
  function toolIcons() {
    for (const id in TB_ICO) {
      const i = $(`#${id} > i`); if (!i) continue;
      if (on()) { if (!i.dataset.fxOrig) { i.dataset.fxOrig = i.innerHTML; i.innerHTML = `<svg class="fx-i" viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${TB_ICO[id]}</svg>`; } }
      else if (i.dataset.fxOrig) { i.innerHTML = i.dataset.fxOrig; delete i.dataset.fxOrig; }
    }
  }

  function start() {
    // PCB: mặc định thanh công cụ dock ở ĐÁY (tính năng dock sẵn có của pcblab); người dùng đã tự dock thì giữ nguyên
    // 2.5: thanh công cụ dọc (Chọn, Route, Dim, Pen…, AutoRoute, Phủ đồng) cũng hít vào ĐÁY, nằm ngang cạnh thanh chính – 1 thanh đáy như UI3.
    // Người dùng đã tự kéo thanh dọc đi chỗ khác thì giữ nguyên; chỉ chuyển 1 lần (cờ fxDock25).
    try {
      if (on()) {
        const d = JSON.parse(localStorage.getItem("pl-dock") || "null") || { on: true, it: {}, w: {} };
        if (!localStorage.getItem("fxDock25")) { d.on = true; d.it = d.it || {}; if (!d.it.bar) d.it.bar = { m: "dock", e: "bottom" }; if (!d.it.vbar || (d.it.vbar.m === "dock" && d.it.vbar.e === "right")) d.it.vbar = { m: "dock", e: "bottom" }; localStorage.setItem("pl-dock", JSON.stringify(d)); localStorage.setItem("fxDock25", "1"); }
        // vòng 5 (chủ dự án yêu cầu): thanh công cụ Route / Paint… về dạng đứng bên phải; chỉ chuyển nếu nó đang nằm ngang dưới đáy
        if (!localStorage.getItem("fxDock5")) { const v = d.it.vbar; if (!v || (v.m === "dock" && v.e === "bottom")) d.it.vbar = { m: "dock", e: "right" }; localStorage.setItem("pl-dock", JSON.stringify(d)); localStorage.setItem("fxDock5", "1"); }
      }
    } catch (e) { }
    buildBar();
    const mo = new MutationObserver(() => sync());
    $$("main > section[data-panel]").forEach(s => mo.observe(s, { attributes: true, attributeFilter: ["hidden"] }));
    new MutationObserver(() => { label(); libHeadLabel(); }).observe(root, { attributes: true, attributeFilter: ["lang", "data-theme"] });
    new MutationObserver(() => { sync(); if (!on()) closeMenu(); dispatchEvent(new Event("resize")); }).observe(root, { attributes: true, attributeFilter: ["data-skin"] });   // resize: dock PCB xếp lại theo skin
    // nội dung panel trái/drawer vẽ lại khi dữ liệu đổi
    let tm; const lazy = () => { clearTimeout(tm); tm = setTimeout(() => {
      panelHeads(); deEmoji(); sideTabs();
      const bl = $("#blist"); if (bl && bl.dataset.fxView === "layers") renderLayers(bl);
      if (root.hasAttribute("data-fx-drawer")) drawerRender();
    }, 120); };
    const mo2 = new MutationObserver(lazy);
    $$("#blist, #boards, #bside, #bsvg").forEach(e => mo2.observe(e, { childList: true, subtree: true }));
    document.addEventListener("click", () => setTimeout(sync, 80), true);
    // menu chuột phải của Wiring/Breadboard gắn vào khung bản vẽ (.bstage)
    const st = $(".bstage") || document.body;
    new MutationObserver(ms => { if (!on()) return; for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.matches(".bmenu")) plainMenu(n); }).observe(st, { childList: true });
    addEventListener("keydown", e => {
      if (!on() || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "") || (e.target && e.target.isContentEditable)) return;
      if (e.shiftKey && e.key === "|") { root.toggleAttribute("data-fx-nopanels"); e.preventDefault(); }
      else if (e.shiftKey && (e.key === "D" || e.key === "d") && !e.ctrlKey && !e.metaKey) { toggleDrawer(); e.preventDefault(); }
      else if (e.shiftKey && (e.key === "E" || e.key === "e") && !e.ctrlKey && !e.metaKey && current() !== "pcb" && current() !== "studio") { openMenu(shareBtn, shareMenu(), true); e.preventDefault(); }
    });
    if (current() === "pinworld") libHead();
    new MutationObserver(() => { if (current() === "pinworld") libHead(); }).observe($("section[data-panel='pinworld']") || root, { attributes: true, attributeFilter: ["hidden"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  // dùng chung cho js/figma-tools.js (Sóng 3: thanh lệnh, phím tắt, dự án, thanh trạng thái…)
  window.FX = { go, current, setPinsTab, get pinsTab() { return pinsTab; }, openLib, openMenu, closeMenu, toggleDrawer, ico, T, esc, on, sync, shareMenu, get shareBtn() { return shareBtn; } };
})();
