// Quét nút / ô nhập theo từng không gian làm việc. Trả về {panel: {key: v}} ; v = 1 hiện, 0 ẩn,
// 2 = nằm trong tab khác của panel phải (skin Figma), 3 = dồn vào nút ⋯ của thanh PCB (vẫn bấm được)
(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => { if (!e.getClientRects().length) return 0; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return 0; const c = getComputedStyle(e); return c.visibility === "hidden" || +c.opacity === 0 ? 0 : 1; };
  const key = e => keyRaw(e).replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F]/gu, "").replace(/\s+/g, " ").trim();
  const keyRaw = e => (e.id ? "#" + e.id : "") || (e.dataset.tab && "tab:" + e.dataset.tab) || (e.dataset.m && "m:" + e.dataset.m) || (e.dataset.mode && "mode:" + e.dataset.mode) || (e.dataset.tool && "tool:" + e.dataset.tool) || (e.getAttribute("aria-label") || "").slice(0, 28) || (e.title || "").slice(0, 28) || (e.textContent || e.placeholder || e.value || "").replace(/\s+/g, " ").trim().slice(0, 28);
  const grab = root => { const o = {}; root.querySelectorAll("button,a[href],input,select,textarea,label[for],[role=tab]").forEach(e => { if (e.closest("#fxNav,#fxRightBar,#fxMenuBtn,#fxHelp,.fx-phead,.fx-drawer,.fx-rtabs,.fx-libhead,.fx-menu")) return; const k = key(e); if (!k) return; let v = vis(e); if (!v && e.closest("#fxRight")) v = 2; if (!v && e.closest("#plBar") && document.querySelector("#plMore") && vis(document.querySelector("#plMore"))) v = 3; o[k] = Math.max(o[k] || 0, v); }); return o; };
  const tab = t => { const b = document.querySelector(`.tabbar [data-tab="${t}"]`); b && b.click(); };
  const R = {};
  const appbar = () => grab(document.querySelector(".appbar"));
  R.appbar = appbar(); R.float = {}; ["#fbFab"].forEach(s => { const e = document.querySelector(s); if (e) R.float[s] = vis(e); });
  tab("pins"); await w(1200); R.pins = grab(document.querySelector('section[data-panel="pins"]'));
  APP.toWiring("wire"); await w(2500); if (BUILD_API.B.bb.on) { APP.toWiring("wire"); await w(1500); } R.wire = grab(document.querySelector('section[data-panel="build"]'));
  APP.toWiring("bb"); await w(2500); R.bb = grab(document.querySelector('section[data-panel="build"]'));
  APP.openPcbLab(false); await w(3500); R.pcb = grab(document.querySelector('section[data-panel="pcblab"]'));
  const sb = document.querySelector('#modeBar [data-m="studio"]') || document.querySelector("#viewPcbStudio"); if (sb) { sb.click(); await w(3500); R.studio = grab(document.querySelector('section[data-panel="pcblab"]')); }
  tab("pinworld"); await w(2500); R.pinworld = grab(document.querySelector('section[data-panel="pinworld"]'));
  tab("calc"); await w(1000); R.calc = grab(document.querySelector('section[data-panel="calc"]'));
  tab("docs"); await w(1000); R.docs = grab(document.querySelector('section[data-panel="docs"]'));
  tab("pins"); await w(800);
  return R;
})()
