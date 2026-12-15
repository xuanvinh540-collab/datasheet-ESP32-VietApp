/* Pindexio v9 – khung "Figma": thanh tab theo MỤC ĐÍCH (② trong kế hoạch).
   Không thay logic cũ: mỗi nút chỉ gọi đúng hành động v8 đang có (tab cũ, modeBar, APP.*).
   Chỉ hiện khi html[data-skin="figma"] (CSS ẩn ở skin khác). */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const en = () => document.documentElement.lang === "en";
  const ITEMS = [
    { id: "pins", n: "01", vi: "Tra cứu", en: "Pinout", go: () => clickTab("pins") },
    { id: "pinworld", n: "", vi: "Pinworld", en: "Pinworld", go: () => clickTab("pinworld") },
    { sep: true },
    { id: "wire", n: "03", vi: "Wiring", en: "Wiring", go: () => window.APP && APP.toWiring("wire") },
    { id: "bb", n: "04", vi: "Breadboard", en: "Breadboard", go: () => window.APP && APP.toWiring("bb") },
    { id: "pcb", n: "05a", vi: "PCB bo nền", en: "Carrier PCB", go: () => modeBtn("pcb") || (window.APP && APP.openPcbLab(false)) },
    { id: "studio", n: "05b", vi: "PCB mở rộng", en: "Module PCB", go: () => modeBtn("studio") || clickEl("#viewPcbStudio") },
    { sep: true },
    { id: "calc", n: "", vi: "Tính toán", en: "Calculators", go: () => clickTab("calc") },
    { id: "docs", n: "", vi: "Tài liệu", en: "Docs", go: () => clickTab("docs") },
  ];
  const clickEl = s => { const e = $(s); if (e) { e.click(); return true; } return false; };
  const clickTab = t => clickEl(`.tabbar [data-tab="${t}"]`);
  const modeBtn = m => clickEl(`#modeBar [data-m="${m}"]`);

  function current() {
    const p = document.querySelector("main > section[data-panel]:not([hidden])");
    const k = p ? p.dataset.panel : "pins";
    if (k === "build") { const B = window.BUILD_API && BUILD_API.B; return B && B.bb && B.bb.on ? "bb" : "wire"; }
    if (k === "pcblab") return window.APP && APP.state && APP.state.studio ? "studio" : "pcb";
    return k;
  }
  let nav;
  function build() {
    nav = document.createElement("nav"); nav.id = "fxNav"; nav.setAttribute("aria-label", "Không gian làm việc");
    for (const it of ITEMS) {
      if (it.sep) { const s = document.createElement("span"); s.className = "sep"; s.setAttribute("aria-hidden", "true"); nav.appendChild(s); continue; }
      const b = document.createElement("button"); b.type = "button"; b.dataset.fx = it.id;
      b.onclick = () => {
        try { it.go(); } catch (e) { console.warn("fxNav", it.id, e); }
        setTimeout(sync, 60);
        // Wiring/Breadboard: lần đầu mở tab build, trạng thái lưu có thể bật lại chế độ cũ → thử lại 1 lần
        setTimeout(() => { if ((it.id === "wire" || it.id === "bb") && current() !== it.id) { try { it.go(); } catch (e) { } } sync(); }, 900);
        setTimeout(sync, 1600);
      };
      nav.appendChild(b);
    }
    const bar = $(".appbar"), anchor = bar && bar.querySelector(".tabbar");
    if (bar) bar.insertBefore(nav, anchor || null);
    label(); sync();
  }
  function label() {
    nav.querySelectorAll("button").forEach(b => {
      const it = ITEMS.find(x => x.id === b.dataset.fx);
      b.innerHTML = (it.n ? `<i>${it.n}</i>` : "") + (en() ? it.en : it.vi);
    });
  }
  function sync() {
    if (!nav) return;
    const c = current();
    nav.querySelectorAll("button").forEach(b => b.dataset.fx === c ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  }
  function start() {
    build();
    // đồng bộ khi panel đổi (ẩn/hiện section) hoặc ngôn ngữ đổi
    const mo = new MutationObserver(() => { sync(); });
    document.querySelectorAll("main > section[data-panel]").forEach(s => mo.observe(s, { attributes: true, attributeFilter: ["hidden"] }));
    new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    document.addEventListener("click", () => setTimeout(sync, 80), true);
    // phím tắt kiểu Figma: Shift+\ ẩn/hiện panel
    addEventListener("keydown", e => {
      if (document.documentElement.dataset.skin !== "figma") return;
      if (e.shiftKey && e.key === "|" && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "")) {
        document.documentElement.toggleAttribute("data-fx-nopanels"); e.preventDefault();
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
