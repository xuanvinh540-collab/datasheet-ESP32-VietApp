/* Pindexio v9 – Sóng 3 (năng suất kiểu Figma), chỉ chạy khi html[data-skin="figma"].
   Dùng window.FX do figma-shell.js xuất ra. Không đổi logic cũ: mọi lệnh bấm đúng nút / gọi đúng API v8 sẵn có.
   3.1 Thanh lệnh Ctrl+K   3.2 Tên dự án + "Đã lưu", Dự án gần đây (Trang chủ)
   3.3 Thư viện S / C / M + kéo thả vào bản vẽ   3.4 Hướng dẫn 3 bước (Wiring/Breadboard)
   3.5 Thanh trạng thái   3.6 Bảng phím tắt Ctrl+/ */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const root = document.documentElement;
  const on = () => root.dataset.skin === "figma";
  const en = () => root.lang !== "vi";
  const T = (vi, e) => (en() ? e : vi);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const FX = () => window.FX || {};
  const ws = () => (FX().current ? FX().current() : "");
  const isBuild = () => ws() === "wire" || ws() === "bb";
  const isPcb = () => ws() === "pcb" || ws() === "studio";
  // chỉ để SO KHỚP khi tìm (gõ không dấu vẫn ra); chữ hiển thị giữ nguyên dấu
  const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  const toast = t => window.APP && APP.toast && APP.toast(t);
  const click = s => { const e = typeof s === "string" ? $(s) : s; if (e) { e.click(); return true; } return false; };
  async function until(fn, ms = 4000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await wait(80); } return null; }

  /* ---------- nguồn linh kiện: S có sẵn · C cộng đồng (Pinworld) · M của tôi ---------- */
  function mineLib() { try { return (JSON.parse(localStorage.getItem("pindexio-myparts") || "null") || {}).parts || {}; } catch (e) { return {}; } }
  function srcOf(k) { if (!String(k).startsWith("MY:")) return "S"; const p = mineLib()[k.slice(3)]; return p && p.fzp ? "C" : "M"; }
  const SRC = { S: ["Có sẵn", "Built-in"], C: ["Cộng đồng", "Community"], M: ["Của tôi", "Mine"] };

  /* ---------- 3.1 Thanh lệnh Ctrl+K ---------- */
  let pal = null;
  async function addPart(k) {
    if (!isBuild()) { FX().go("wire"); }
    const row = await until(() => $(`#blist [data-add="${CSS.escape(k)}"]`));
    if (!row) return toast(T("Không thêm được linh kiện này.", "Could not add this part."));
    if (row.disabled) return toast(T("Linh kiện này không dùng được với board đang chọn.", "This part does not fit the current board."));
    if (row.getAttribute("aria-pressed") === "true") return toast(T("Linh kiện đã có trên bản vẽ.", "Part is already on the canvas."));
    row.click();
  }
  function commands() {
    const L = [], A = window.BUILD_API, M = (A && A.M) || window.MODULES || {};
    const W = [["pins", "01", T("Sơ đồ chân", "Pinout")], ["arch", "02", T("Kiến trúc pin", "Pin plan")], ["wire", "03", "Wiring"], ["bb", "04", "Breadboard"], ["pcb", "05a", T("PCB bo nền", "Carrier PCB")], ["studio", "05b", T("PCB mở rộng", "Module PCB")],
      ["pinworld", "", T("Thư viện ngoài – Pinworld", "External library – Pinworld")], ["calc", "", T("Tính toán", "Calculators")], ["docs", "", T("Tài liệu", "Docs")]];
    for (const [id, n, t] of W) L.push({ g: T("Không gian", "Workspace"), t: (n ? n + " · " : "") + t, run: () => id === "pinworld" ? FX().openLib() : FX().go(id) });
    L.push({ g: T("Không gian", "Workspace"), t: T("Trang chủ", "Home"), run: () => click(".brand") });
    if (isBuild()) {
      L.push({ g: T("Lệnh", "Action"), t: T("Hoàn tác", "Undo"), k: "Ctrl Z", run: () => A && A.undo() },
        { g: T("Lệnh", "Action"), t: T("Làm lại", "Redo"), k: "Ctrl ⇧ Z", run: () => A && A.redo() },
        { g: T("Lệnh", "Action"), t: "Auto Wire", run: () => click("#bauto") },
        { g: T("Lệnh", "Action"), t: T("Sắp xếp linh kiện", "Arrange parts"), run: () => click("#barr") },
        { g: T("Lệnh", "Action"), t: T("Đổi kiểu đi dây", "Change wire style"), run: () => click(ws() === "bb" ? "#bbstyle" : "#bstyle") },
        { g: T("Lệnh", "Action"), t: T("Xuất ảnh PNG…", "Export PNG…"), run: () => click("#bpng") },
        { g: T("Lệnh", "Action"), t: T("Kiểm với PCB", "Check against PCB"), run: () => click("#bxchk") });
    }
    if (isPcb()) {
      L.push({ g: T("Lệnh", "Action"), t: "AutoRoute", run: () => click("#plAuto") },
        { g: T("Lệnh", "Action"), t: T("Phủ đồng GND", "GND pour"), run: () => click("#plPour") },
        { g: T("Lệnh", "Action"), t: T("Xuất Gerber, ảnh, mặt in…", "Export Gerber, images…"), run: () => click("#plExport") },
        { g: T("Lệnh", "Action"), t: T("Tệp dự án (.pdi)…", "Project file (.pdi)…"), run: () => click("#plFile") });
      for (const [id, t] of [["plTsel", T("Công cụ Chọn", "Select tool")], ["plTcu", T("Công cụ Route", "Route tool")], ["plTcs", T("Công cụ Dim", "Dim tool")], ["plTdr", T("Công cụ Pen", "Pen tool")]])
        if ($("#" + id)) L.push({ g: T("Công cụ", "Tool"), t, run: () => click("#" + id) });
    }
    L.push({ g: T("Xem", "View"), t: T("Ngăn dữ liệu", "Data drawer"), k: "⇧ D", run: () => FX().toggleDrawer() },
      { g: T("Xem", "View"), t: T("Ẩn / hiện panel", "Show / hide panels"), k: "⇧ \\", run: () => root.toggleAttribute("data-fx-nopanels") },
      { g: T("Xem", "View"), t: T("Giao diện sáng", "Light theme"), run: () => click("#tLight") },
      { g: T("Xem", "View"), t: T("Giao diện tối", "Dark theme"), run: () => click("#tDark") },
      ...[["en", "English"], ["vi", "Tiếng Việt"], ["es", "Español"], ["ja", "日本語"], ["zh", "中文"]].map(([l, n]) => ({ g: T("Xem", "View"), t: n, run: () => window.setLang && setLang(l) })),
      { g: T("Trợ giúp", "Help"), t: T("Tất cả phím tắt", "All shortcuts"), k: "Ctrl /", run: keys });
    for (const b of window.BOARDS || []) L.push({ g: "Board", t: b.name, sub: b.chip || b.family || "", run: () => { window.APP && APP.selectBoard(b.id); } });
    for (const k of Object.keys(M)) { const d = M[k]; if (!d || !d.name) continue; const s = srcOf(k); L.push({ g: T("Thêm linh kiện", "Add part"), t: d.name, sub: (d.iface || "") + " · " + T(...SRC[s]), src: s, run: () => addPart(k) }); }
    return L;
  }
  function palette() {
    if (!on()) return; if (pal) return closePal();
    FX().closeMenu && FX().closeMenu();
    pal = document.createElement("div"); pal.className = "fx-pal-back";
    pal.innerHTML = `<div class="fx-pal" role="dialog" aria-label="${T("Thanh lệnh nhanh", "Quick actions")}">
      <input type="search" class="fx-pal-in" placeholder="${T("Tìm lệnh, board, linh kiện…  (gõ không dấu cũng được)", "Search actions, boards, parts…")}" aria-label="${T("Tìm", "Search")}" autocomplete="off">
      <div class="fx-pal-list" role="listbox"></div><div class="fx-pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> ${T("chọn", "move")}</span><span><kbd>Enter</kbd> ${T("chạy", "run")}</span><span><kbd>Esc</kbd> ${T("đóng", "close")}</span></div></div>`;
    document.body.appendChild(pal);
    const inp = $(".fx-pal-in", pal), list = $(".fx-pal-list", pal), all = commands(); let shown = [], cur = 0;
    const draw = () => {
      const q = fold(inp.value).trim().split(/\s+/).filter(Boolean);
      shown = (q.length ? all.filter(c => { const h = fold(c.t + " " + (c.sub || "") + " " + c.g); return q.every(w => h.includes(w)); }) : all.filter(c => c.g !== T("Thêm linh kiện", "Add part") && c.g !== "Board")).slice(0, 60);
      cur = Math.min(cur, Math.max(0, shown.length - 1)); let g = "";
      list.innerHTML = shown.length ? shown.map((c, i) => (c.g !== g ? `<div class="fx-pal-g">${esc(g = c.g)}</div>` : "")
        + `<button type="button" role="option" data-i="${i}" aria-selected="${i === cur}">${c.src ? `<i class="fx-src fx-src-${c.src}">${c.src}</i>` : ""}<span>${esc(c.t)}</span>${c.sub ? `<em>${esc(c.sub)}</em>` : ""}${c.k ? `<kbd>${esc(c.k)}</kbd>` : ""}</button>`).join("")
        : `<p class="fx-empty">${T("Không tìm thấy. Thử tên linh kiện (oled, dht22), board (s3, pico) hoặc lệnh (xuất, autoroute).", "Nothing found.")}</p>`;
      const a = $(`[aria-selected="true"]`, list); a && a.scrollIntoView({ block: "nearest" });
    };
    const run = i => { const c = shown[i]; if (!c) return; closePal(); try { c.run(); } catch (e) { console.warn(e); } };
    inp.addEventListener("input", () => { cur = 0; draw(); });
    inp.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); cur = (cur + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % Math.max(1, shown.length); draw(); }
      else if (e.key === "Enter") { e.preventDefault(); run(cur); }
      else if (e.key === "Escape") { e.preventDefault(); closePal(); }
    });
    list.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) run(+b.dataset.i); });
    pal.addEventListener("pointerdown", e => { if (e.target === pal) closePal(); });
    draw(); inp.focus();
  }
  function closePal() { if (pal) { pal.remove(); pal = null; } }

  /* ---------- 3.6 Bảng phím tắt Ctrl+/ ---------- */
  function keys() {
    if (!on()) return; closePal(); const old = $(".fx-keys-back"); if (old) return old.remove();
    const G = [
      [T("Chung", "General"), [["Ctrl K", T("Thanh lệnh nhanh", "Quick actions")], ["Ctrl /", T("Bảng phím tắt này", "This sheet")], ["⇧ \\", T("Ẩn / hiện panel", "Show / hide panels")], ["⇧ D", T("Ngăn dữ liệu", "Data drawer")], ["⇧ E", T("Xuất / Chia sẻ", "Export / share")], ["Esc", T("Đóng menu, hộp, Thư viện ngoài", "Close menu, dialog, library")], ["↑ ↓ Home End", T("Đi trong menu", "Move in menus")]]],
      ["Wiring / Breadboard", [["Ctrl Z", T("Hoàn tác", "Undo")], ["Ctrl ⇧ Z · Ctrl Y", T("Làm lại", "Redo")], ["Delete", T("Xoá linh kiện / dây đang chọn", "Delete selection")], ["R", T("Xoay linh kiện đang chọn", "Rotate selected part")], ["F", T("Lật linh kiện / board", "Flip part / board")], ["V", T("Xem mặt trước / sau", "Front / back view")], [T("Cuộn", "Wheel"), T("Thu phóng", "Zoom")], [T("Kéo nền", "Drag canvas"), T("Di chuyển khung nhìn", "Pan")]]],
      [T("PCB", "PCB"), [["Ctrl Z / Ctrl Y", T("Hoàn tác / Làm lại", "Undo / redo")], ["Ctrl S", T("Lưu", "Save")], ["Ctrl O", T("Mở", "Open")], ["Ctrl ⇧ S", T("Lưu thành…", "Save as…")], ["T", T("Sửa dây (Trim)", "Trim")], ["X", T("Dây nhảy", "Jumper")]]],
    ];
    const b = document.createElement("div"); b.className = "fx-keys-back fx-pal-back";
    b.innerHTML = `<div class="fx-pal fx-keys" role="dialog" aria-label="${T("Phím tắt", "Shortcuts")}"><div class="fx-keys-h"><b>${T("Phím tắt", "Keyboard shortcuts")}</b><button type="button" class="fx-keys-x" aria-label="${T("Đóng", "Close")}">✕</button></div>
      <div class="fx-keys-cols">${G.map(([h, rows]) => `<section><h4>${esc(h)}</h4>${rows.map(([k, t]) => `<div class="fx-krow"><span>${esc(t)}</span><kbd>${esc(k)}</kbd></div>`).join("")}</section>`).join("")}</div></div>`;
    document.body.appendChild(b);
    const close = () => b.remove();
    $(".fx-keys-x", b).onclick = close; b.addEventListener("pointerdown", e => { if (e.target === b) close(); });
    b.addEventListener("keydown", e => { if (e.key === "Escape") close(); }); $(".fx-keys-x", b).focus();
  }

  /* ---------- 3.2 Tên dự án + trạng thái lưu; danh sách gần đây ---------- */
  const RK = "fxRecent", NK = "fxProjName";
  const recent = () => { try { return JSON.parse(localStorage.getItem(RK) || "{}"); } catch (e) { return {}; } };
  const names = () => { try { return JSON.parse(localStorage.getItem(NK) || "{}"); } catch (e) { return {}; } };
  let saving = 0, lastSave = 0, projEl = null;
  // ghi nhận mọi lần lưu bản vẽ (Wiring: build:<board>, PCB: pcb-proto:v2 / pcb-studio:v1) – không đổi cách lưu
  const PROJ = /^(build:|pcb-proto:v2$|pcb-studio:v1$)/;
  const _set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    _set.call(this, k, v);
    if (this === window.localStorage && PROJ.test(k)) {
      lastSave = Date.now();
      try { const r = recent(); r[k] = lastSave; _set.call(this, RK, JSON.stringify(r)); } catch (e) { }
      saving++; projUI(); setTimeout(() => { saving--; projUI(); }, 450);
    }
  };
  function projKey() {
    if (isBuild()) { const b = window.APP && APP.state && APP.state.b; return b ? "build:" + b.id : null; }
    if (ws() === "pcb") return "pcb-proto:v2"; if (ws() === "studio") return "pcb-studio:v1"; return null;
  }
  function projDefault(k) {
    if (!k) return ""; if (k === "pcb-proto:v2") return T("Bo nền chưa đặt tên", "Untitled carrier PCB"); if (k === "pcb-studio:v1") return T("Module chưa đặt tên", "Untitled module");
    const b = (window.BOARDS || []).find(x => "build:" + x.id === k); return T("Mạch ", "Circuit · ") + (b ? b.name : k.slice(6));
  }
  const projName = k => names()[k] || projDefault(k);
  function projUI() {
    if (!projEl) return; const k = projKey();
    projEl.hidden = !on() || !k; if (!k) return;
    const nm = $(".fx-pname", projEl); if (nm && document.activeElement !== nm) nm.textContent = projName(k);
    const st = $(".fx-psave", projEl), r = recent()[k];
    st.textContent = saving > 0 ? T("Đang lưu…", "Saving…") : r ? T("Đã lưu ", "Saved ") + new Date(r).toLocaleTimeString(en() ? "en-GB" : "vi-VN", { hour: "2-digit", minute: "2-digit" }) : T("Lưu tự động", "Autosave");
    st.title = T("Bản vẽ lưu tự động trong trình duyệt sau mỗi thay đổi", "Saved automatically in this browser after every change");
  }
  function projBuild() {
    if (projEl || !$("#fxMenuBtn")) return;
    projEl = document.createElement("div"); projEl.id = "fxProj";
    projEl.innerHTML = `<span class="fx-pname" role="textbox" tabindex="0" title="${T("Bấm để đổi tên dự án", "Click to rename")}"></span><span class="fx-psave"></span>`;
    $("#fxMenuBtn").after(projEl);
    const nm = $(".fx-pname", projEl);
    nm.addEventListener("click", () => { nm.contentEditable = "true"; nm.focus(); document.getSelection().selectAllChildren(nm); });
    const done = ok => { nm.contentEditable = "false"; const k = projKey(); if (ok && k) { const v = nm.textContent.trim().slice(0, 60), n = names(); if (v && v !== projDefault(k)) n[k] = v; else delete n[k]; _set.call(localStorage, NK, JSON.stringify(n)); } projUI(); };
    nm.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); done(true); nm.blur(); } else if (e.key === "Escape") { done(false); nm.blur(); } });
    nm.addEventListener("blur", () => { if (nm.isContentEditable) done(true); });
    projUI();
  }
  // Trang chủ: Dự án gần đây (như Recents của Figma)
  function recentsUI() {
    const home = $("#home"); if (!home) return;
    let box = $(".fx-recents", home);
    if (!on()) { box && box.remove(); return; }
    const r = recent();
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (PROJ.test(k) && !(k in r)) r[k] = 1; }   // dự án lưu trước khi có danh sách này: không rõ giờ
    const items = Object.keys(r).filter(k => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && (k.startsWith("build:") ? (v.mods || []).length : (v.comps || []).length); } catch (e) { return false; } })
      .sort((a, b) => r[b] - r[a]).slice(0, 6);
    if (!box) { box = document.createElement("section"); box.className = "fx-recents"; const fl = $(".fx-flows", home), h1 = $("h1", home); if (fl) fl.after(box); else (h1 && h1.parentElement ? h1.parentElement : home).appendChild(box); }
    const when = t => { if (t < 1e9) return T("đã lưu trước đây", "saved earlier"); const d = (Date.now() - t) / 6e4; return d < 1 ? T("vừa xong", "just now") : d < 60 ? Math.round(d) + T(" phút trước", " min ago") : d < 1440 ? Math.round(d / 60) + T(" giờ trước", " h ago") : new Date(t).toLocaleDateString(en() ? "en-GB" : "vi-VN"); };
    const info = k => { try { const v = JSON.parse(localStorage.getItem(k)); return k.startsWith("build:") ? [(v.bb && v.bb.on) ? "Breadboard" : "Wiring", (v.mods || []).length + T(" linh kiện", " parts")] : [k === "pcb-studio:v1" ? T("PCB mở rộng", "Module PCB") : T("PCB bo nền", "Carrier PCB"), (v.comps || []).length + T(" linh kiện", " parts")]; } catch (e) { return ["", ""]; } };
    const html = `<h2>${T("Dự án gần đây", "Recent projects")}</h2>` + (items.length ? `<div class="fx-rgrid">${items.map(k => { const [w, n] = info(k); return `<button type="button" class="fx-rcard" data-k="${esc(k)}"><span class="fx-rws">${esc(w)}</span><b>${esc(projName(k))}</b><em>${esc(n)} · ${esc(when(r[k]))}</em></button>`; }).join("")}</div>`
      : `<p class="fx-empty">${T("Chưa có dự án. Mở Wiring hoặc PCB và thêm linh kiện; dự án tự lưu và hiện ở đây.", "No projects yet. Open Wiring or PCB and add a part; it autosaves and shows up here.")}</p>`);
    if (box.dataset.h === html) return; box.dataset.h = html; box.innerHTML = html;
    $$(".fx-rcard", box).forEach(c => c.onclick = async () => {
      const k = c.dataset.k;
      if (k.startsWith("build:")) { const v = JSON.parse(localStorage.getItem(k) || "{}"); window.APP && APP.selectBoard(k.slice(6)); await wait(150); FX().go(v.bb && v.bb.on ? "bb" : "wire"); }
      else FX().go(k === "pcb-studio:v1" ? "studio" : "pcb");
    });
  }

  /* ---------- 3.3 Thư viện: lọc theo nguồn S / C / M, nhãn nguồn, kéo thả vào bản vẽ ---------- */
  function libUI() {
    const bl = $("#blist"); if (!bl) return;
    let f = $(":scope > .fx-srcf", bl);
    if (!on()) { f && f.remove(); $$("#blist .mod-row[draggable]").forEach(r => r.removeAttribute("draggable")); return; }
    const cnt = { S: 0, C: 0, M: 0 };
    $$("#blist .mod-row[data-add]").forEach(r => {
      const s = srcOf(r.dataset.add); cnt[s]++;
      if (r.dataset.src !== s) { r.dataset.src = s; if (s !== "S" && !$(".fx-src", r)) r.insertAdjacentHTML("beforeend", `<i class="fx-src fx-src-${s}" title="${esc(T(...SRC[s]))}">${s}</i>`); }
      if (!r.draggable) { r.draggable = true; r.addEventListener("dragstart", e => { e.dataTransfer.setData("text/x-pindex-part", r.dataset.add); e.dataTransfer.effectAllowed = "copy"; root.dataset.fxDrag = ""; }); r.addEventListener("dragend", () => delete root.dataset.fxDrag); }
    });
    if (!f) {
      f = document.createElement("div"); f.className = "fx-srcf"; f.setAttribute("role", "group"); f.setAttribute("aria-label", T("Nguồn linh kiện", "Part source"));
      f.addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (!b) return; const v = b.dataset.s; if (v === "C" && !cnt.C) { FX().openLib(); return; } v ? root.dataset.fxSrc = v : delete root.dataset.fxSrc; libUI(); });
      const s = $(":scope > .msearch", bl); s ? s.after(f) : bl.prepend(f);
    }
    const cur = root.dataset.fxSrc || "";
    const fh = [["", T("Tất cả", "All")], ["S", T(...SRC.S)], ["C", T(...SRC.C)], ["M", T(...SRC.M)]]
      .map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${cur === k}"${k && !cnt[k] && k !== "C" ? " disabled" : ""} title="${k === "C" && !cnt.C ? esc(T("Chưa có – mở Thư viện ngoài Pinworld để thêm", "None yet – open the Pinworld library")) : ""}">${k ? `<i class="fx-src fx-src-${k}">${k}</i>` : ""}${esc(t)}${k ? ` <em>${cnt[k]}</em>` : ""}</button>`).join("");
    if (f.dataset.h !== fh) { f.dataset.h = fh; f.innerHTML = fh; }   // chỉ ghi khi đổi: tránh vòng MutationObserver
  }
  function dropSetup() {
    const st = $("section[data-panel='build'] .bstage"); if (!st || st.dataset.fxDrop) return; st.dataset.fxDrop = "1";
    st.addEventListener("dragover", e => { if (on() && e.dataTransfer.types.includes("text/x-pindex-part")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; st.classList.add("fx-dropping"); } });
    st.addEventListener("dragleave", e => { if (!st.contains(e.relatedTarget)) st.classList.remove("fx-dropping"); });
    st.addEventListener("drop", e => { const k = e.dataTransfer.getData("text/x-pindex-part"); st.classList.remove("fx-dropping"); if (!k) return; e.preventDefault(); addPart(k); });
  }

  /* ---------- 3.4 Hướng dẫn 3 bước (giống danh sách bước của PCB) ---------- */
  function stepsUI() {
    const side = $("#bside"); if (!side) return;
    let box = $(":scope > .fx-steps", side);
    const A = window.BUILD_API;
    if (!on() || !A || !isBuild() || root.dataset.fxSide === "code") { box && box.remove(); return; }
    const mods = A.B.mods || [], warn = $$(":scope > .bwarn > div", side).map(d => d.textContent);
    const open = warn.filter(t => /chưa nối|not wired|unwired/i.test(t)).length, bad = $$(":scope > .bwarn > .w-ban", side).length;
    const S = [[mods.length > 0, T("Thêm linh kiện", "Add parts"), mods.length ? mods.length + T(" linh kiện", " parts") : T("chọn ở Thư viện hoặc kéo vào bản vẽ", "pick from Assets or drag onto the canvas")],
      [mods.length > 0 && !open, T("Nối hết chân", "Wire every pin"), open ? open + T(" chân chưa nối – thử Auto Wire", " pins open – try Auto Wire") : mods.length ? T("xong", "done") : ""],
      [mods.length > 0 && !open && !bad, T("Không lỗi → Xuất / sang PCB", "No errors → export / PCB"), bad ? bad + T(" lỗi chặn", " blocking errors") : mods.length && !open ? T("sẵn sàng", "ready") : ""]];
    const html = S.map(([ok, t, s], i) => `<div class="fx-step${ok ? " ok" : ""}"><i>${ok ? "✓" : i + 1}</i><div><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ""}</div></div>`).join("")
      + (S[1][0] ? "" : mods.length ? `<button type="button" class="fx-steps-go">Auto Wire</button>` : "");
    if (!box) { box = document.createElement("div"); box.className = "fx-steps"; const t = $(":scope > .fx-stabs", side); t ? t.after(box) : side.prepend(box); }
    if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; const g = $(".fx-steps-go", box); if (g) g.onclick = () => click("#bauto"); }
  }

  /* ---------- 3.5 Thanh trạng thái góc dưới ---------- */
  let sbar = null, pcbStat = "", pcbT = 0, lastXY = "";
  function statusUI(e) {
    const head = $("section[data-panel='build'] .fx-drawer .fx-dhead");
    if (!on() || !isBuild() || !head) { sbar && (sbar.hidden = true); return; }
    if (!sbar) { sbar = document.createElement("div"); sbar.id = "fxStatus"; }
    if (sbar.parentNode !== head) head.appendChild(sbar);
    sbar.hidden = false; const P = [];
    if (isBuild()) {
      const A = window.BUILD_API, s = $("#bsvg");
      if (A && s) {
        if (e && e.target && e.target.closest) { lastXY = ""; if (e.target.closest("#bsvg")) try { const p = A.toSvg(e); lastXY = `x ${Math.round(p.x)} · y ${Math.round(p.y)}`; } catch (x) { } }
        if (lastXY) P.push(lastXY);
        const side = $("#bside"), w = side ? $$(":scope > .bwarn > div", side).filter(d => !/^\s*ℹ/.test(d.textContent)).length : 0;
        P.push((A.B.mods || []).length + T(" linh kiện", " parts"), w ? `<b class="w">${w} ${T("cảnh báo", "warnings")}</b>` : T("không cảnh báo", "no warnings"));
      }
    } else if (window.PCB_READ) {
      if (Date.now() - pcbT > 1500) { pcbT = Date.now(); Promise.all([PCB_READ("get_state"), PCB_READ("get_drc")]).then(([s, d]) => {
        pcbStat = [(s.comps || []).length + T(" linh kiện", " parts"), s.unroutedCount ? `<b class="w">${s.unroutedCount} ${T("mạng chưa nối", "unrouted nets")}</b>` : T("đã nối hết", "all routed"), d.count ? `<b class="e">DRC ${d.count}</b>` : "DRC 0", d.warnCount ? `<b class="w">${d.warnCount} ${T("cảnh báo", "warnings")}</b>` : ""].filter(Boolean).join(" · ");
        if (isPcb() && sbar) sbar.innerHTML = pcbStat; }).catch(() => { }); }
      P.push(pcbStat);
    }
    const h = P.filter(Boolean).join(" · "); if (sbar.dataset.h !== h) { sbar.dataset.h = h; sbar.innerHTML = h; }
  }



  /* ---------- 4.2 Trang chủ: câu chính lớn + 3 luồng chính (Sơ đồ chân → Wiring/Breadboard → PCB) ---------- */
  const ART = {
    pins: '<rect x="34" y="18" width="52" height="64" rx="6"/><circle cx="44" cy="28" r="3"/>' + [0, 1, 2, 3, 4].map(i => `<path d="M34 ${30 + i * 11}h-14M86 ${30 + i * 11}h14"/>`).join("") + '<path class="hl" d="M100 52h12"/>',
    wire: '<rect x="12" y="30" width="34" height="40" rx="5"/><rect x="76" y="22" width="34" height="24" rx="4"/><rect x="80" y="58" width="30" height="22" rx="4"/><path class="hl" d="M46 40c16 0 14-10 30-10"/><path d="M46 52c18 0 16 16 34 16M46 62c10 0 20-24 30-24"/>',
    pcb: '<rect x="14" y="18" width="94" height="64" rx="7"/><circle cx="24" cy="28" r="3"/><circle cx="98" cy="72" r="3"/><rect x="48" y="36" width="24" height="24" rx="2"/><path class="hl" d="M72 44h14v-14h12M48 52H32v14h-8"/><path d="M60 60v12h20M60 36V26H38"/>'
  };
  function homeUI() {
    const home = $("#home"); if (!home) return;
    const hero = $(".home-hero", home);
    let fl = $(".fx-flows", home), tag = $(".fx-hero-tag", home);
    if (!on()) { fl && fl.remove(); tag && tag.remove(); return; }
    if (!hero) return;
    const L = en() ? "en" : "vi"; if (fl && fl.dataset.l === L) return;
    fl && fl.remove(); tag && tag.remove();
    const lead = $(".home-lead", hero);
    tag = document.createElement("p"); tag.className = "fx-hero-tag";
    tag.textContent = T("Thiết kế mạch vi điều khiển, từ chân đến bo.", "Design microcontroller circuits, from pins to board.");
    if (lead) lead.before(tag);
    const F = [
      ["pins", "01–02", T("Hiểu board", "Know the board"), T("Sơ đồ chân", "Pinout"), T("Tra từng chân, cảnh báo strapping, rồi kiểm cách mạch dùng chân ở Kiến trúc pin.", "Look up every pin and its warnings, then check how your circuit uses them in Pin plan."), T("Mở sơ đồ chân", "Open pinout")],
      ["wire", "03–04", T("Nối mạch", "Wire it"), "Wiring · Breadboard", T("Thả linh kiện lên board, Auto Wire chọn chân an toàn, xem trên breadboard và lấy code mẫu.", "Drop parts on the board, Auto Wire picks safe pins, see it on a breadboard and grab sample code."), T("Bắt đầu nối dây", "Start wiring")],
      ["pcb", "05", T("Làm bo", "Make a board"), T("PCB bo nền · PCB mở rộng", "Carrier · Module PCB"), T("Chuyển mạch sang PCB, AutoRoute, kiểm DRC và xuất Gerber để đặt làm.", "Turn the circuit into a PCB, AutoRoute, run DRC and export Gerbers to order."), T("Mở PCB", "Open PCB")]
    ];
    fl = document.createElement("section"); fl.className = "fx-flows"; fl.dataset.l = L; fl.setAttribute("aria-label", T("Ba bước chính", "Three main steps"));
    fl.innerHTML = F.map(([id, n, k, h, p, b]) => `<article class="fx-flow fx-flow-${id}"><svg viewBox="0 0 122 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ART[id]}</svg><span class="fx-fk"><i>${n}</i>${esc(k)}</span><h2>${esc(h)}</h2><p>${esc(p)}</p><button type="button" data-go="${id}">${esc(b)} →</button></article>`).join("");
    fl.querySelectorAll("button[data-go]").forEach(x => x.onclick = () => FX().go(x.dataset.go));
    hero.after(fl);
  }

  /* ---------- 4.1 Không gian 02 · Kiến trúc pin ----------
     Đọc mạch đã lưu của board đang chọn (build:<board>) + dữ liệu chân của board (APP.pins):
     xung đột chân, chân strapping / có lưu ý đang bị dùng, bus I2C / SPI, trùng địa chỉ I2C, GPIO còn trống. Chỉ đọc. */
  let archOnlyUsed = false;
  function archSection() {
    let sec = $("main > section[data-panel='arch']");
    if (!sec) { sec = document.createElement("section"); sec.dataset.panel = "arch"; sec.className = "fx-arch"; sec.hidden = true; sec.setAttribute("aria-label", T("Kiến trúc pin", "Pin plan")); ($("main > section[data-panel='pins']") || $("main")).after(sec); }
    return sec;
  }
  function openArch() { archSection(); window.APP && APP.setTab("arch"); archRender(true); }
  function archData() {
    const b = window.APP && APP.state && APP.state.b; if (!b) return null;
    const pins = APP.pins || [], M = window.MODULES || (window.BUILD_API && BUILD_API.M) || {};
    let o = null; try { o = JSON.parse(localStorage.getItem("build:" + b.id) || "null"); } catch (e) { }
    o = o || { mods: [], buses: [{}] };
    const use = {}, open = [], i2c = [], spi = [], BUS = /^(i2c|spi|i2s|uart)\./;
    (o.mods || []).forEach((m, i) => {
      const d = M[m.type]; if (!d) return; const bus = (o.buses || [])[m.host || 0] || {}, nm = d.short || d.name;
      const addr = ((d.iface || "").match(/0x[0-9a-f]{2}/i) || [])[0];
      if ((d.pins || []).some(q => /^i2c\./.test(q[1]))) i2c.push({ nm, addr: addr ? addr.toLowerCase() : "", bus: m.host || 0 });
      if ((d.pins || []).some(q => /^spi\./.test(q[1]))) spi.push({ nm, cs: (m.pins || {}).CS || (m.pins || {}).SS || "" });
      for (const q of d.pins || []) {
        const [label, role] = q; let bp = (m.pins || {})[label];
        if (bp == null && BUS.test(role)) bp = bus[role];
        if (!bp) { if (!/^(gnd|pwr)/.test(role)) open.push(nm + " " + label); continue; }
        (use[bp] = use[bp] || []).push({ nm, label, role });
      }
    });
    const rows = pins.map(p => {
      const u = use[p.name] || [], pw = p.cat === "gnd" || p.cat === "pwr" || /^(GND|3V3|5V|VIN|VBUS|VSYS|3V3_EN|EN|RST)$/i.test(p.name);
      const roles = [...new Set(u.map(x => x.role))];
      const conflict = !pw && u.length > 1 && !(roles.length === 1 && BUS.test(roles[0]));
      const strap = p.cat === "strap" || (p.flags || []).includes("strap");
      const st = !u.length ? (pw ? "pwr" : p.gpio == null ? "na" : "free") : pw ? "pwr" : conflict ? "bad" : strap ? "strap" : p.warn ? "note" : "ok";
      return { p, u, st, strap, conflict };
    });
    const issues = [];
    for (const r of rows) if (r.conflict) issues.push(["bad", r.p.name, T(`${r.u.length} chân cùng nối vào ${r.p.name}: `, `${r.u.length} pins share ${r.p.name}: `) + r.u.map(x => x.nm + " " + x.label).join(", "), T("Đổi một chân sang GPIO còn trống ở Wiring (bấm vào dây → Tự nối lại).", "Move one to a free GPIO in Wiring.")]);
    const dup = {}; for (const d of i2c) if (d.addr) (dup[d.bus + d.addr] = dup[d.bus + d.addr] || []).push(d);
    for (const k in dup) if (dup[k].length > 1) issues.push(["bad", "I2C " + dup[k][0].addr, T("Trùng địa chỉ I2C ", "Duplicate I2C address ") + dup[k][0].addr + ": " + dup[k].map(d => d.nm).join(", "), T("Đổi địa chỉ (chân ADDR / AD0) hoặc tách sang bus I2C thứ hai.", "Change the address pin (ADDR/AD0) or use a second I2C bus.")]);
    for (const r of rows) if (r.u.length && r.st === "strap") issues.push(["warn", r.p.name, r.p.name + T(" là chân strapping, đang nối ", " is a strapping pin, wired to ") + r.u.map(x => x.nm + " " + x.label).join(", "), r.p.warn || ""]);
    for (const r of rows) if (r.u.length && r.st === "note") issues.push(["info", r.p.name, r.p.name + ": " + r.u.map(x => x.nm + " " + x.label).join(", "), r.p.warn]);
    if (open.length) issues.push(["info", T("Chưa nối", "Unwired"), open.length + T(" chân linh kiện chưa nối: ", " part pins unwired: ") + open.slice(0, 8).join(", ") + (open.length > 8 ? "…" : ""), T("Mở Wiring và bấm Auto Wire.", "Open Wiring and press Auto Wire.")]);
    const gp = rows.filter(r => r.p.gpio != null);
    return { b, rows, issues, i2c, spi, buses: o.buses || [{}], nMods: (o.mods || []).length, gTotal: gp.length, gUsed: gp.filter(r => r.u.length).length };
  }
  function archRender(force) {
    const sec = $("main > section[data-panel='arch']"); if (!sec || sec.hidden) return;
    const D = archData(); if (!D) { sec.innerHTML = `<p class="fx-empty">${T("Chọn một board ở Sơ đồ chân trước.", "Pick a board in Pinout first.")}</p>`; return; }
    document.title = T("Kiến trúc pin · ", "Pin plan · ") + D.b.name + " | Pindexio";
    const ST = { bad: [T("Xung đột", "Conflict"), "bad"], strap: ["Strapping", "warn"], note: [T("Có lưu ý", "Note"), "info"], ok: [T("Đang dùng", "In use"), "ok"], free: [T("Trống", "Free"), "free"], pwr: [T("Nguồn", "Power"), "pwr"], na: ["—", "free"] };
    const nBad = D.issues.filter(i => i[0] === "bad").length, nWarn = D.issues.filter(i => i[0] === "warn").length;
    const bus0 = D.buses[0] || {}, busRows = Object.entries(bus0).sort();
    const rows = D.rows.filter(r => !archOnlyUsed || r.u.length).map(r => `<tr class="st-${r.st}"><td><b>${esc(r.p.name)}</b>${r.p.hdr ? `<em>${esc(r.p.hdr)}·${r.p.pn}</em>` : ""}</td><td>${r.p.gpio == null ? "" : r.p.gpio}</td><td>${esc((r.p.fn || []).slice(0, 3).join(" · "))}</td><td>${r.u.map(x => `<span class="fx-use">${esc(x.nm)} <code>${esc(x.label)}</code></span>`).join("")}</td><td><span class="fx-st fx-st-${ST[r.st][1]}">${ST[r.st][0]}</span></td></tr>`).join("");
    const html = `<div class="fx-arch-head"><div><h1>${T("Kiến trúc pin", "Pin plan")}</h1><p>${T("Kiểm tra cách mạch dùng chân của board: xung đột, chân strapping, bus. Đọc từ mạch Wiring đã lưu.", "How your circuit uses the board's pins: conflicts, strapping pins, buses. Read from the saved Wiring circuit.")}</p></div>
      <label class="fx-arch-board">Board <select>${(window.BOARDS || []).map(b => `<option value="${esc(b.id)}"${b.id === D.b.id ? " selected" : ""}>${esc(b.name)}</option>`).join("")}</select></label>
      <button type="button" class="fx-arch-go" data-go="wire">${T("Sửa ở Wiring", "Edit in Wiring")}</button></div>
      <div class="fx-arch-grid"><div class="fx-arch-main"><div class="fx-arch-cards">
        <div class="fx-card"><b>${D.gUsed}/${D.gTotal}</b><span>${T("GPIO đang dùng", "GPIO in use")}</span></div>
        <div class="fx-card"><b>${D.nMods}</b><span>${T("linh kiện", "parts")}</span></div>
        <div class="fx-card ${nBad ? "bad" : "ok"}"><b>${nBad}</b><span>${T("xung đột", "conflicts")}</span></div>
        <div class="fx-card ${nWarn ? "warn" : "ok"}"><b>${nWarn}</b><span>${T("chân strapping đang dùng", "strapping pins used")}</span></div></div>
        <div class="fx-arch-tbar"><b>${T("Bảng chân", "Pin table")}</b><label><input type="checkbox" class="fx-arch-only"${archOnlyUsed ? " checked" : ""}> ${T("Chỉ chân đang dùng", "Used pins only")}</label></div>
        <div class="fx-arch-tbl"><table><thead><tr><th>${T("Chân", "Pin")}</th><th>GPIO</th><th>${T("Chức năng", "Functions")}</th><th>${T("Đang nối", "Wired to")}</th><th>${T("Trạng thái", "Status")}</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <aside class="fx-arch-side"><h3>${T("Vấn đề", "Issues")} <em>${D.issues.length}</em></h3>
        ${D.issues.length ? D.issues.map(([k, h, t, fix]) => `<div class="fx-iss fx-iss-${k}"><b>${esc(h)}</b><p>${esc(t)}</p>${fix ? `<span>${esc(fix)}</span>` : ""}</div>`).join("") : `<p class="fx-empty">${D.nMods ? T("Không có xung đột hay chân cần lưu ý.", "No conflicts or risky pins.") : T("Mạch chưa có linh kiện. Thêm ở Wiring rồi quay lại đây.", "No parts yet. Add some in Wiring, then come back.")}</p>`}
        <h3>Bus</h3>
        <div class="fx-bus"><b>I2C</b>${busRows.filter(([k]) => /^i2c\./.test(k)).map(([k, v]) => `<span><code>${esc(k.slice(4).toUpperCase())}</code> ${esc(v)}</span>`).join("") || `<span class="mut">${T("chưa dùng", "unused")}</span>`}
          ${D.i2c.length ? `<ul>${D.i2c.map(d => `<li>${esc(d.nm)} <code>${esc(d.addr || "?")}</code></li>`).join("")}</ul>` : ""}</div>
        <div class="fx-bus"><b>SPI</b>${busRows.filter(([k]) => /^spi\./.test(k)).map(([k, v]) => `<span><code>${esc(k.slice(4).toUpperCase())}</code> ${esc(v)}</span>`).join("") || `<span class="mut">${T("chưa dùng", "unused")}</span>`}
          ${D.spi.length ? `<ul>${D.spi.map(d => `<li>${esc(d.nm)}${d.cs ? ` · CS <code>${esc(d.cs)}</code>` : ""}</li>`).join("")}</ul>` : ""}</div>
      </aside></div>`;
    if (!force && sec.dataset.h === html) return; sec.dataset.h = html; sec.innerHTML = html;
    $(".fx-arch-board select", sec).onchange = async e => { window.APP && APP.selectBoard(e.target.value); await wait(120); openArch(); };
    $(".fx-arch-go", sec).onclick = () => FX().go("wire");
    $(".fx-arch-only", sec).onchange = e => { archOnlyUsed = e.target.checked; archRender(true); };
  }


  /* ---------- 4.4 hiệu năng: tải trước mã PCB (≈0.9 MB) lúc rảnh ở Wiring/Breadboard hoặc khi rê chuột lên nút PCB ---------- */
  let pcbPre = false;
  function prefetchPcb() {
    if (pcbPre || window.PCBLAB) return; pcbPre = true;
    const me = document.querySelector('script[src*="figma-tools.js"]'), v = me ? (me.src.match(/[?&]v=([^&]+)/) || [])[1] : "";
    for (const f of ["js/pcb-solver.js", "js/pcblab.js"]) { const l = document.createElement("link"); l.rel = "prefetch"; l.as = "script"; l.href = f + (v ? "?v=" + v : ""); document.head.appendChild(l); }
  }
  function prefetchSetup() {
    const c = navigator.connection; if (c && (c.saveData || /2g/.test(c.effectiveType || ""))) return;   // tiết kiệm dữ liệu: không tải trước
    document.addEventListener("pointerover", e => { if (e.target.closest && e.target.closest('#fxNav [data-fx="pcb"], #fxNav [data-fx="studio"], #modeBar [data-m="pcb"], #modeBar [data-m="studio"]')) prefetchPcb(); }, true);
    document.addEventListener("focusin", e => { if (e.target.closest && e.target.closest('#fxNav [data-fx="pcb"], #fxNav [data-fx="studio"]')) prefetchPcb(); }, true);
    const idle = window.requestIdleCallback || (f => setTimeout(f, 1500));
    const chk = () => { if (["wire", "bb", "arch"].includes(ws())) idle(prefetchPcb, { timeout: 4000 }); };
    new MutationObserver(chk).observe(document.documentElement, { attributes: true, attributeFilter: ["data-fx-ws"] }); setTimeout(chk, 2500);
  }

  /* ---------- khởi động ---------- */
  function tick() { if (!on()) { if (ws() === "arch") FX().go("pins"); projUI(); libUI(); stepsUI(); statusUI(); homeUI(); recentsUI(); return; } projBuild(); projUI(); libUI(); dropSetup(); stepsUI(); statusUI(); if (ws() === "home") { homeUI(); recentsUI(); } if (ws() === "arch") archRender(); }
  function start() {
    addEventListener("keydown", e => {
      if (!on()) return; const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && k === "k") { e.preventDefault(); palette(); }
      else if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === "/" || e.code === "Slash")) { e.preventDefault(); keys(); }
    }, true);
    let tm = 0; const later = () => { if (!tm) tm = setTimeout(() => { tm = 0; tick(); }, 150); };   // throttle: trang đổi DOM liên tục (~8 lần/giây) nên debounce không bao giờ chạy
    new MutationObserver(later).observe(document.querySelector("main") || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    new MutationObserver(later).observe(root, { attributes: true, attributeFilter: ["data-skin", "data-fx-ws", "lang", "data-fx-side"] });
    let mt = 0; addEventListener("pointermove", e => { if (Date.now() - mt > 60) { mt = Date.now(); statusUI(e); } }, { passive: true });
    addEventListener("wheel", () => setTimeout(statusUI, 60), { passive: true });
    setInterval(() => { if (isPcb()) statusUI(); }, 2000);
    prefetchSetup(); tick();
  }
  window.FXT = { palette, keys, addPart, srcOf, openArch };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else setTimeout(start, 0);
})();
