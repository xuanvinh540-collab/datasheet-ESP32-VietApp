/* Pin Explorer: vẽ PCB/schematic từ dữ liệu boards.js, panel chi tiết, bộ tính toán. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const $ = s => document.querySelector(s);
  const el = (t, a = {}, parent, text) => {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };
  const h = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cv = v => `var(${v})`;
  // ảnh thay thế do admin ghi vào js/images.js (chỉ thumbnail "Mua board")
  const IMG = (k, d) => (window.IMG_MAP && window.IMG_MAP[k]) || d;
  const PCB = { green: ["#1f5a3f", "#123826"], green2: ["#1d6b47", "#114a30"], black: ["#202422", "#0d0f0e"], blue: ["#16609c", "#0d416d"] };

  const state = { b: null, view: "pcb", sel: null, flag: null, q: "", zoom: 1, tab: "pins" };
  let pins = [];

  // Chuẩn hoá: gán key, số chân header, trạng thái
  BOARDS.forEach(b => b.headers.forEach(hd => hd.pins.forEach((p, i) => {
    p.hdr = hd.sch || hd.id; p.pn = p.pn || i + 1;
    p.status = p.cat === "ban" || p.cat === "nc" ? "ban" : p.warn && ["gpio", "adc", "comm", "strap", "usb"].includes(p.cat) ? "warn" : ["power", "gnd", "ctl"].includes(p.cat) ? "info" : "ok";
  })));

  /* Linh kiện (module) xem như một board: hình là file SVG, chân lấy từ toạ độ pad trong modules.js */
  const MS = 1.6;   // phóng hình module để nhãn chân không chồng nhau
  const ROLE = {
    "pwr.3v3": ["power", "Nguồn 3.3 V"], "pwr.5v": ["power", "Nguồn 5 V"], gnd: ["gnd", "GND"],
    "i2c.sda": ["comm", "I2C SDA"], "i2c.scl": ["comm", "I2C SCL"], "spi.sck": ["comm", "SPI SCK (clock)"], "spi.mosi": ["comm", "SPI MOSI (dữ liệu vào module)"],
    "spi.miso": ["comm", "SPI MISO"], "spi.cs": ["comm", "SPI CS"], "i2s.bclk": ["comm", "I2S BCLK"], "i2s.ws": ["comm", "I2S WS / LRCLK"],
    "i2s.dout": ["comm", "I2S data vào module (MCU xuất)"], "i2s.din": ["comm", "I2S data ra từ module (MCU nhận)"],
    out: ["gpio", "Ngõ vào: nối GPIO output"], in: ["gpio", "Ngõ ra: nối GPIO input"], pwm: ["gpio", "Nhận PWM từ GPIO"], adc: ["adc", "Analog ra: nối chân ADC"]
  };
  function modBoard(k) {
    const d = MODULES[k], [vx, vy, vw, vh] = d.vb.length === 4 ? d.vb : [0, 0, d.vb[0], d.vb[1]];
    const w = d.w * MS, h = d.h * MS, sides = {};
    d.pins.forEach(([name, role, v5, sx, sy, dir], i) => {
      const [cat, fn] = ROLE[role] || ["gpio", role], side = dir || d.pinDir || "T";
      const p = { name, gpio: null, cat, fn: [fn], flags: [], notes: [], parts: [], hdr: "Pin", pn: i + 1, x: (sx - vx) / vw * w, y: (sy - vy) / vh * h,
        warn: v5 ? "Chân này ra mức 5 V: board 3.3 V cần cầu chia áp (1 kΩ + 2 kΩ) trước khi vào GPIO." : "",
        doc: (window.PIN_DOC || {})[k + "." + name] || (window.PIN_DOC || {})[name] };
      p.status = cat === "power" || cat === "gnd" ? "info" : v5 ? "warn" : "ok";
      (sides[side] = sides[side] || []).push(p);
    });
    const headers = Object.entries(sides).map(([side, ps]) => {
      const xs = ps.map(p => p.x), ys = ps.map(p => p.y), m = 2.5;
      const at = side === "T" ? Math.min(...ys) - m : side === "B" ? Math.max(...ys) + m : side === "L" ? Math.min(...xs) - m : Math.max(...xs) + m;
      return { id: side, side, at, pins: ps };
    });
    return { id: "mod-" + k, mod: k, tag: d.short, name: d.name, vendor: "Module", chip: d.iface, family: "Module", logic: d.vcc, summary: d.note,
      w, h, pcb: "black", photo: { src: d.svg, box: [0, 0, w, h] }, parts: [], headers, elec: null, docs: [],
      facts: [["Giao tiếp", d.iface], ["Nguồn", d.vcc], ["Thư viện", d.lib]],
      src: "Bảng chân module (Pindex)", note: "Module bán phổ biến; thứ tự chân có thể khác giữa các nhà sản xuất, hãy đối chiếu nhãn in trên module." };
  }
  const MODB = window.MODULES ? Object.keys(MODULES).map(modBoard) : [];
  const findB = id => BOARDS.find(b => b.id === id) || MODB.find(b => b.id === id);

  /* Icon board: thu nhỏ chính dữ liệu PCB (viền, linh kiện, chân) thành SVG */
  function boardIcon(b) {
    const [fill, edge] = PCB[b.pcb] || PCB.green, m = 2, vb = `${-m} ${-m} ${b.w + 2 * m} ${b.h + 2 * m}`;
    const r = Math.max(b.w, b.h) / 40;
    const parts = b.parts.filter(p => p.w && p.t !== "hole" && p.t !== "ant" && p.t !== "led").map(p =>
      `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${r}" fill="${["usb", "btn", "shield"].includes(p.t) ? "#c9cfd2" : p.t === "jack" ? "#111" : "#16191a"}"/>`).join("");
    const pads = b.headers.flatMap(hd => hd.pins).map(p => `<circle cx="${p.x}" cy="${p.y}" r="${Math.max(.7, r * 1.1)}" fill="#e2c063"/>`).join("");
    return `<svg viewBox="${vb}" aria-hidden="true"><rect width="${b.w}" height="${b.h}" rx="${r * 2}" fill="${fill}" stroke="${edge}" stroke-width="${r}"/>${parts}${pads}</svg>`;
  }

  /* ---------- Chọn board ---------- */
  function renderBoardList() {
    const box = $("#boards"); box.innerHTML = "";
    BOARDS.forEach(b => {
      const fam = { ESP32: "esp", RP2: "rp", "Raspberry Pi": "rp", AVR: "avr", STM32: "stm" }[b.family] || "esp";
      const btn = h("button", "board-card", `<span class="bc-icon ${fam}">${boardIcon(b)}<b>${esc(b.tag)}</b></span><span class="bc-txt"><span class="bc-name">${esc(b.name)}</span><span class="bc-chip">${esc(b.chip)} · ${esc(b.logic)}</span></span>`);
      btn.title = b.name;
      btn.setAttribute("aria-pressed", b === state.b);
      btn.onclick = () => selectBoard(b.id);
      box.appendChild(btn);
    });
    if (MODB.length) box.appendChild(modList());
  }
  // Danh sách linh kiện dưới các board: thu gọn chỉ hiện 3 hàng, mở rộng hiện đủ theo nhóm
  let modsOpen = false; try { modsOpen = localStorage.getItem("modsOpen") === "1"; } catch (e) { }
  function modList() {
    const sec = h("div", "mods" + (modsOpen ? " open" : "")); let n = 0;
    const cats = (window.MOD_CATS || [["Linh kiện", "🧩", Object.keys(MODULES)]]).map(([name, icon, keys]) => {
      const rows = keys.filter(k => MODULES[k]).map(k => {
        const mb = MODB.find(x => x.mod === k), d = MODULES[k], on = mb === state.b, hide = !modsOpen && n++ >= 3 && !on;
        return `<button class="mod-row" data-id="${mb.id}" aria-pressed="${on}"${hide ? " hidden" : ""} title="${esc(d.name)}"><img src="${esc(d.svg)}" alt="" loading="lazy"><span class="mr-name">${esc(d.short)}</span><span class="mr-if">${esc(d.iface.split(" ")[0])}</span></button>`;
      });
      const all = rows.every(r => r.includes(" hidden "));
      return `<div class="mods-cat"${all ? " hidden" : ""}><div class="mods-ch" title="${esc(name)}"><span aria-hidden="true">${icon}</span> <span class="mc-t">${esc(name)}</span></div>${rows.join("")}</div>`;
    }).join("");
    sec.innerHTML = `<button class="mods-h" aria-expanded="${modsOpen}"><span>🧩 Linh kiện</span><span class="mods-n">${MODB.length}</span><span aria-hidden="true">${modsOpen ? "▴" : "▾"}</span></button><div class="mods-list">${cats}</div>
      <button class="mods-more">${modsOpen ? "Thu gọn" : `Xem tất cả ${MODB.length} linh kiện`}</button>`;
    const tog = () => { modsOpen = !modsOpen; try { localStorage.setItem("modsOpen", modsOpen ? "1" : "0"); } catch (e) { } renderBoardList(); };
    sec.querySelector(".mods-h").onclick = tog; sec.querySelector(".mods-more").onclick = tog;
    sec.querySelectorAll(".mod-row").forEach(b => b.onclick = () => selectBoard(b.dataset.id));
    return sec;
  }
  function selectBoard(id, pinName) {
    state.b = findB(id) || BOARDS[0];
    if (!state.b.mod) state.lastBoard = state.b.id;
    pins = state.b.headers.flatMap(hd => hd.pins);
    state.sel = pinName ? pins.find(p => p.name === pinName) || null : null;
    state.flag = null; state.q = ""; $("#q").value = "";
    renderBoardList(); renderFilters(); draw(); renderDetail(); renderDocs(); renderSpec(); syncHash();
    const active = $("#boards .board-card[aria-pressed=true]"); if (active) active.scrollIntoView({ block: "nearest", inline: "center" });
  }
  // URL dạng <gốc app>/[en/]<board>/#<chân> – mỗi board là một trang thật (xem tools/build-seo.js)
  const appRoot = new URL(".", document.baseURI).href;
  const baseEl = document.querySelector("base");
  if (!baseEl) { const bs = document.createElement("base"); bs.href = appRoot; document.head.prepend(bs); }
  else if (baseEl.getAttribute("href") !== appRoot) baseEl.href = appRoot;
  function syncHash() {
    if (location.protocol === "file:") {
      const h = "#" + state.b.id + (state.sel ? "/" + encodeURIComponent(state.sel.name) : "");
      if (location.hash !== h) history.replaceState(null, "", h);
      return;
    }
    const en = document.documentElement.lang === "en", sel = state.sel ? encodeURIComponent(state.sel.name) : "";
    // linh kiện không có trang tĩnh riêng: dùng trang gốc + #mod-xxx/chân
    const url = appRoot + (en ? "en/" : "") + (state.b.mod ? "#" + state.b.id + (sel ? "/" + sel : "") : state.b.id + "/" + (sel ? "#" + sel : ""));
    if (location.href !== url) history.replaceState(null, "", url);
  }
  window.onLangChange = () => { if (state.tab === "home" && window.HOME) return HOME.render(); if (state.b) { draw(); syncHash(); } };

  /* ---------- Bộ lọc ---------- */
  function renderFilters() {
    const box = $("#filters"); box.innerHTML = "";
    const used = new Set(pins.flatMap(p => p.flags));
    Object.entries(FLAGS).filter(([k]) => used.has(k)).forEach(([k, label]) => {
      const c = h("button", "chip", esc(label)); c.setAttribute("aria-pressed", state.flag === k);
      c.onclick = () => {
        state.flag = state.flag === k ? null : k; state.sel = null;
        renderFilters(); applyDim(); renderDetail(); syncHash();
        if (state.flag && matchMedia("(max-width: 899px)").matches) $("#detail").classList.add("open");
      };
      box.appendChild(c);
    });
    const legend = $("#legend"); legend.innerHTML = "";
    const cats = new Set(pins.map(p => p.cat));
    Object.entries(CATS).filter(([k]) => cats.has(k) && k !== "nc").forEach(([k, v]) => legend.appendChild(h("span", "lg", `<i style="background:${cv(v.c)}"></i>${esc(v.label)}`)));
  }
  const matches = p => {
    if (state.flag && !p.flags.includes(state.flag)) return false;
    if (!state.q) return true;
    const q = state.q.toLowerCase().trim();
    const hay = [p.name, p.gpio != null ? "gpio" + p.gpio : "", p.gpio != null ? String(p.gpio) : "", ...p.fn].join(" ").toLowerCase();
    return /^\d+$/.test(q) ? p.gpio === +q || hay.split(/[^a-z0-9]+/).includes(q) : hay.includes(q);
  };
  function applyDim() {
    const any = state.flag || state.q;
    document.querySelectorAll("#svg .pin").forEach(g => {
      const p = pins[+g.dataset.i];
      g.classList.toggle("dim", !!any && !matches(p));
      g.classList.toggle("sel", p === state.sel);
    });
    const n = any ? pins.filter(matches).length : null;
    $("#count").textContent = n == null ? `${pins.length} chân` : `${n}/${pins.length} chân khớp`;
  }

  /* ---------- Vẽ PCB ---------- */
  const TW = 11.5, TH = 2.3, AW = 13, FS = 1.55;
  const showAlt = () => innerWidth >= 600 || state.zoom > 1;
  function short(p) {
    if (!showAlt() || ["power", "gnd", "ctl", "nc"].includes(p.cat)) return "";
    const f = p.fn.find(x => !/^Arduino|^PIO|^Ground|^GPIO\d|^IO\d/.test(x)), a = p.fn.find(x => /^Arduino (SDA|SCL|MOSI|MISO|SCK|SS)$/.test(x));
    // dịch trước rồi mới cắt ngắn, nếu không chuỗi cắt dở sẽ không khớp từ điển EN
    const tr = x => document.documentElement.lang === "en" ? ((window.EN_DATA || {})[x] || x) : x;
    const main = f ? tr(f).replace(/ \(.*\)$/, "").replace(" · ", "·") : "";
    return (a ? a.slice(8) + (main ? " · " + main : "") : main).slice(0, 20);
  }
  function labelColors(p) { return { bg: cv(CATS[p.cat].c), fg: ["strap", "nc"].includes(p.cat) ? "#1a1a1a" : "#fff" }; }

  function drawPCB(svg, bare) {
    const b = state.b, [fill, edge] = PCB[b.pcb] || PCB.green;
    const bb = { x0: 0, y0: 0, x1: b.w, y1: b.h };
    const grow = (x, y) => { bb.x0 = Math.min(bb.x0, x); bb.y0 = Math.min(bb.y0, y); bb.x1 = Math.max(bb.x1, x); bb.y1 = Math.max(bb.y1, y); };
    const defs = el("defs", {}, svg);
    const mg = el("linearGradient", { id: "metal", x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#e4e7e8" }, mg); el("stop", { offset: .55, "stop-color": "#a9afb3" }, mg); el("stop", { offset: 1, "stop-color": "#cfd4d6" }, mg);
    const hp = el("pattern", { id: "hatch", width: 1.2, height: 1.2, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("line", { x1: 0, y1: 0, x2: 0, y2: 1.2, stroke: "#d8c27a", "stroke-width": .35 }, hp);

    const board = el("g", { class: "board" }, svg);
    if (!b.photo) el("rect", { x: 0, y: 0, width: b.w, height: b.h, rx: 1.2, fill, stroke: edge, "stroke-width": .5 }, board);
    el("rect", { x: .6, y: .6, width: b.w - 1.2, height: b.h - 1.2, rx: .8, fill: "none", stroke: "rgba(255,255,255,.07)", "stroke-width": .25 }, board);
    // Có ảnh board chính thức thì dùng ảnh làm nền (đã cắt khớp toạ độ chân), không vẽ linh kiện giả
    if (b.photo) { const [px, py, pw2, ph] = b.photo.box || [0, 0, b.w, b.h]; el("image", { href: b.photo.src, x: px, y: py, width: pw2, height: ph, preserveAspectRatio: "none" }, board); grow(px, py); grow(px + pw2, py + ph); }
    else b.parts.forEach(pt => drawPart(board, pt));

    b.headers.forEach(hd => {
      const lead = el("g", { class: "leads" }, svg);
      hd.pins.forEach(p => {
        const i = pins.indexOf(p), col = labelColors(p);
        const g = el("g", { class: "pin", tabindex: 0, role: "button", "data-i": i, "aria-label": `${p.name} ${p.fn.join(", ")}` }, svg);
        const vert = hd.side === "T" || hd.side === "B";
        const alt = short(p);
        if (bare) {
          // tab Build: không có nhãn lớn, chỉ tên chân nhỏ cạnh pad (phía trong board) để dây nhìn rõ
          const inX = hd.side === "L" ? 1 : hd.side === "R" ? -1 : 0, inY = hd.side === "T" ? 1 : hd.side === "B" ? -1 : 0;
          el("text", { x: p.x + inX * 1.6, y: p.y + inY * 1.8, "text-anchor": inX > 0 ? "start" : inX < 0 ? "end" : "middle", "dominant-baseline": "central", "font-size": .95, class: "padname", fill: col.bg }, g, p.name);
        } else if (!vert) {
          const L = hd.side === "L", tx = L ? hd.at - TW : hd.at, ax = L ? tx - .5 - AW : tx + TW + .5;
          el("line", { x1: p.x, y1: p.y, x2: hd.at, y2: p.y, stroke: col.bg, "stroke-width": .3, class: "lead" }, lead);
          el("rect", { x: tx, y: p.y - TH / 2, width: TW, height: TH, rx: .45, fill: col.bg, class: "tab" }, g);
          el("text", { x: tx + TW / 2, y: p.y + .02, "text-anchor": "middle", "dominant-baseline": "central", "font-size": FS, fill: col.fg, class: "tl" }, g, (p.cat === "strap" ? "⚠" : "") + p.name);
          if (alt && !hd.inner) {
            el("text", { x: L ? ax + AW : ax, y: p.y + .02, "text-anchor": L ? "end" : "start", "dominant-baseline": "central", "font-size": 1.05, class: "alt" }, g, alt);
            grow(L ? ax : ax + AW, p.y);
          }
          if (hd.inner) el("text", { x: tx + .5, y: p.y + .02, "dominant-baseline": "central", "font-size": .8, fill: col.fg, opacity: .75 }, g, p.pn);
          grow(tx, p.y - TH); grow(tx + TW, p.y + TH);
        } else {
          const T = hd.side === "T", ty = T ? hd.at - TW : hd.at;
          el("line", { x1: p.x, y1: p.y, x2: p.x, y2: hd.at, stroke: col.bg, "stroke-width": .3, class: "lead" }, lead);
          el("rect", { x: p.x - TH / 2, y: ty, width: TH, height: TW, rx: .45, fill: col.bg, class: "tab" }, g);
          el("text", { x: p.x, y: ty + TW / 2, "text-anchor": "middle", "dominant-baseline": "central", "font-size": FS, fill: col.fg, transform: `rotate(-90 ${p.x} ${ty + TW / 2})`, class: "tl" }, g, p.name);
          grow(p.x - TH, ty); grow(p.x + TH, ty + TW);
        }
        // pad mạ vàng + lỗ khoan; chân 1 dùng pad vuông như PCB thật
        const sq = p.pn === 1 && hd === b.headers[0];
        if (sq) el("rect", { x: p.x - .85, y: p.y - .85, width: 1.7, height: 1.7, class: "pad" }, g);
        else el("circle", { cx: p.x, cy: p.y, r: .85, class: "pad" }, g);
        el("circle", { cx: p.x, cy: p.y, r: .42, class: "drill" }, g);
        el("circle", { cx: p.x, cy: p.y, r: 1.25, class: "ring", fill: "none" }, g);
        el("circle", { cx: p.x, cy: p.y, r: 1.27, fill: "transparent" }, g);
      });
    });
    b.parts.forEach(pt => grow(pt.x, pt.y));
    const pad = 1.5;
    svg.setAttribute("viewBox", `${bb.x0 - pad} ${bb.y0 - pad} ${bb.x1 - bb.x0 + 2 * pad} ${bb.y1 - bb.y0 + 2 * pad}`);
  }

  function drawPart(g, pt) {
    const t = pt.t;
    if (t === "text") { el("text", { x: pt.x, y: pt.y, "text-anchor": "middle", "dominant-baseline": "central", "font-size": pt.size || 1.2, class: "silk" }, g, pt.label); return; }
    if (t === "hole") { el("circle", { cx: pt.x, cy: pt.y, r: pt.r + .7, fill: "#c9a94a" }, g); el("circle", { cx: pt.x, cy: pt.y, r: pt.r, class: "drill" }, g); return; }
    const r = { x: pt.x, y: pt.y, width: pt.w, height: pt.h };
    const cx = pt.x + pt.w / 2, cy = pt.y + pt.h / 2;
    const txt = (s, y, size, cls = "silk", fill) => el("text", { x: cx, y, "text-anchor": "middle", "dominant-baseline": "central", "font-size": size, class: cls, ...(fill ? { fill } : {}) }, g, s);
    if (t === "module") {
      el("rect", { ...r, rx: .4, fill: "#1b1f1d", stroke: "#000", "stroke-width": .2 }, g);
      el("rect", { x: pt.x, y: pt.y, width: pt.w, height: pt.ant, fill: "url(#hatch)", opacity: .7 }, g);
      el("rect", { x: pt.x + 1, y: pt.y + pt.ant + .8, width: pt.w - 2, height: pt.h - pt.ant - 1.8, rx: .4, fill: "url(#metal)" }, g);
      txt(pt.label, pt.y + pt.ant + (pt.h - pt.ant) / 2 - .9, 1.9, "engr");
      txt(pt.sub, pt.y + pt.ant + (pt.h - pt.ant) / 2 + 1.3, 1.2, "engr");
    } else if (t === "shield") {
      el("rect", { ...r, rx: .4, fill: "url(#metal)", stroke: "#8b9196", "stroke-width": .2 }, g); txt(pt.label, cy, 1.2, "engr");
    } else if (t === "chip" || t === "dip") {
      el("rect", { ...r, rx: .3, fill: "#151716", stroke: "#000", "stroke-width": .15 }, g);
      if (t === "dip") for (let i = 0; i < 14; i++) { const y = pt.y + 1.3 + i * 2.54 * (pt.h - 2.6) / (13 * 2.54); el("rect", { x: pt.x - .8, y: y - .3, width: .8, height: .6, fill: "#c0c4c6" }, g); el("rect", { x: pt.x + pt.w, y: y - .3, width: .8, height: .6, fill: "#c0c4c6" }, g); }
      el("circle", { cx: pt.x + .7, cy: pt.y + .7, r: .25, fill: "#444" }, g);
      if (t === "dip") el("text", { x: cx, y: cy, "text-anchor": "middle", "dominant-baseline": "central", "font-size": 1.6, class: "chiptxt", transform: `rotate(90 ${cx} ${cy})` }, g, pt.label);
      else { txt(pt.label, pt.sub ? cy - .6 : cy, pt.small ? .8 : 1.25, "chiptxt"); if (pt.sub) txt(pt.sub, cy + .8, .9, "chiptxt"); }
    } else if (t === "usb" || t === "jack") {
      el("rect", { ...r, rx: .6, fill: t === "jack" ? "#111" : "url(#metal)", stroke: "#6f767a", "stroke-width": .2 }, g);
      txt(pt.label, cy, Math.min(1.3, pt.w / 5), t === "jack" ? "silk" : "engr");
    } else if (t === "btn") {
      el("rect", { ...r, rx: .3, fill: "url(#metal)" }, g);
      el("circle", { cx, cy, r: Math.min(pt.w, pt.h) * .3, fill: "#2b2b2b" }, g);
      txt(pt.label, pt.y + pt.h + .9, .9);
    } else if (t === "led") {
      el("rect", { ...r, rx: .15, fill: pt.color, class: "led" }, g); txt(pt.label, pt.y + pt.h + .8, .8);
    } else if (t === "ant") {
      el("rect", { ...r, rx: .3, fill: "none", stroke: "#d8c27a", "stroke-width": .2, "stroke-dasharray": ".6 .4" }, g);
      el("path", { d: `M${pt.x + 1} ${cy} h${pt.w / 6} v-1 h${pt.w / 6} v2 h${pt.w / 6} v-2 h${pt.w / 6} v1 h${pt.w / 6 - 1}`, fill: "none", stroke: "#d8c27a", "stroke-width": .3 }, g);
      txt(pt.label, pt.y + pt.h - .7, .8);
    }
  }

  /* ---------- Kiến trúc module: chip ở giữa, khối ngoại vi hai bên, đường nối ghi tên bus/chân ---------- */
  function drawArch(svg) {
    const b = state.b, A = b.arch, BW = 30, BH = 10, GAP = 4, BUS = 26;
    const L = A.blocks.filter(x => x.side === "L"), R = A.blocks.filter(x => x.side === "R");
    const rows = Math.max(L.length, R.length), H = rows * (BH + GAP) - GAP;
    const xL = 0, xC = BW + BUS, CW = 30, xR = xC + CW + BUS, cy0 = 8;
    el("rect", { x: xC, y: cy0, width: CW, height: H, rx: 1.5, class: "mcu" }, svg);
    el("text", { x: xC + CW / 2, y: cy0 + H / 2 - 2, "text-anchor": "middle", "dominant-baseline": "central", "font-size": 2.6, class: "symtitle" }, svg, A.core);
    el("text", { x: xC + CW / 2, y: cy0 + H / 2 + 2, "text-anchor": "middle", "dominant-baseline": "central", "font-size": 1.5, class: "pnum" }, svg, A.coreSub || "");
    const KC = { power: "--c-power", usb: "--c-usb", comm: "--c-comm", mem: "--c-adc", io: "--c-gpio", ctl: "--c-ctl", rf: "--c-strap" };
    const block = (blk, i, left) => {
      const list = left ? L : R, y = cy0 + i * (BH + GAP) + (H - (list.length * (BH + GAP) - GAP)) / 2, x = left ? xL : xR;
      const g = el("g", { class: "blk" }, svg), c = cv(KC[blk.k] || "--c-ctl");
      el("rect", { x, y, width: BW, height: BH, rx: 1.2, class: "symbox" }, g);
      el("rect", { x: left ? x : x + BW - 1, y, width: 1, height: BH, fill: c }, g);
      el("text", { x: x + BW / 2, y: y + 3.8, "text-anchor": "middle", "font-size": 1.8, class: "symtitle" }, g, blk.n);
      el("text", { x: x + BW / 2, y: y + 7, "text-anchor": "middle", "font-size": 1.25, class: "pnum" }, g, blk.s || "");
      const yy = y + BH / 2, x0 = left ? x + BW : xC + CW, x1 = left ? xC : x;
      el("line", { x1: x0, y1: yy, x2: x1, y2: yy, stroke: c, "stroke-width": .45 }, g);
      el("text", { x: (x0 + x1) / 2, y: yy - 1, "text-anchor": "middle", "font-size": 1.2, class: "buslbl" }, g, blk.bus || "");
    };
    L.forEach((blk, i) => block(blk, i, true)); R.forEach((blk, i) => block(blk, i, false));
    el("text", { x: 0, y: 3.5, "font-size": 1.6, class: "pnum" }, svg, "Sơ đồ khối board: khối ngoại vi và bus/chân nối vào chip");
    svg.setAttribute("viewBox", `-1 0 ${xR + BW + 2} ${H + cy0 + 4}`);
  }

  function draw() {
    const oem = state.b.oem, isOem = state.view === "oem" && oem;
    if (state.view === "oem" && !oem) state.view = "pcb";
    if (state.view === "sch" && !state.b.arch) state.view = "pcb";
    $("#viewOem").hidden = !oem; $("#viewSch").hidden = !state.b.arch;
    $("#viewOem").setAttribute("aria-pressed", !!isOem);
    ["#canvas", "#filters", ".stage-foot", ".search"].forEach(s => $(s).hidden = !!isOem);
    ["#filters", ".stage-foot", ".search"].forEach(s => { if (state.view === "sch") $(s).hidden = true; });
    $("#oem").hidden = !isOem;
    if (isOem) {
      $("#oem").innerHTML = oem.pages.map(([src, t]) => `<figure><figcaption>${esc(t)}</figcaption><div class="oem-img"><img src="${src}" alt="${esc(t)}" loading="lazy" style="width:${state.zoom * 100}%"></div></figure>`).join("") +
        `<p class="credit">Nguồn: <b>${esc(oem.by)}</b> – <a href="${esc(oem.url)}" target="_blank" rel="noopener">${esc(oem.file)} ↗</a>${oem.license ? ` · Giấy phép ${esc(oem.license)}` : ""}. Ảnh chuyển từ PDF gốc, giữ nguyên nội dung; bản quyền thuộc ${esc(oem.by)}.${oem.note ? " " + esc(oem.note) : ""}</p>`;
    }
    const svg = $("#svg"); svg.innerHTML = "";
    svg.classList.toggle("sch", state.view === "sch");
    if (state.view === "pcb") drawPCB(svg); else drawArch(svg);
    svg.style.width = state.zoom * 100 + "%"; svg.style.height = svg.style.aspectRatio = svg.style.maxWidth = "";
    if (state.b.mod && state.view === "pcb") {
      // linh kiện: vừa chiều cao khung (hình module thường cao hơn rộng), zoom thì cao thêm
      const vb = svg.viewBox.baseVal;
      Object.assign(svg.style, { width: "auto", height: `min(${58 * state.zoom}vh, ${520 * state.zoom}px)`, aspectRatio: `${vb.width} / ${vb.height}`, maxWidth: state.zoom > 1 ? "none" : "100%" });
    }
    svg.querySelectorAll(".pin").forEach(g => {
      g.addEventListener("click", () => pick(pins[+g.dataset.i]));
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(pins[+g.dataset.i]); } });
    });
    $("#viewPcb").setAttribute("aria-pressed", state.view === "pcb");
    $("#viewSch").setAttribute("aria-pressed", state.view === "sch");
    $("#bTitle").textContent = state.b.name;
    renderSeoTable(); renderBuy();
    const en = document.documentElement.lang === "en", bn = en ? (window.EN_DATA || {})[state.b.name] || state.b.name : state.b.name;
    if (state.tab === "pins" || !state.tab) tabTitle("pins");
    $("#bSub").textContent = state.b.mod ? `Linh kiện · ${state.b.chip} · nguồn ${state.b.logic}` : `${state.b.vendor} · ${state.b.chip} · logic ${state.b.logic}`;
    const note = [state.b.note, state.view === "pcb" && state.b.photo ? state.b.photo.credit : ""].filter(Boolean).join(" · ");
    $("#bNote").textContent = note; $("#bNote").hidden = !note;
    applyDim();
  }

  /* ---------- Chi tiết ---------- */
  // Giá trị nhinhiều mục ghép bằng " · " thì mỗi mục một dòng, không bị ngắt giữa chừng; phần trong ngoặc cuối làm chú thích
  function factVal(v) {
    const parts = String(v).split(" · ");
    if (parts.length < 3) return esc(v);
    let note = "";
    const li = parts.map(x => { const m = x.match(/^(.*?)\s*(\([^)]*\))$/); if (m) { note = m[2]; return `<li>${esc(m[1])}</li>`; } return `<li>${esc(x)}</li>`; }).join("");
    return `<ul class="fv${parts.length > 4 ? " two" : ""}">${li}${note ? `<li class="fv-note">${esc(note)}</li>` : ""}</ul>`;
  }
  function pick(p) {
    state.sel = state.sel === p ? null : p;
    applyDim(); renderDetail(); syncHash();
    if (state.sel && matchMedia("(max-width: 899px)").matches) $("#detail").classList.add("open");
  }
  const STATUS = { ok: ["Dùng tự do", "ok", "✅"], warn: ["Dùng được nhưng cần chú ý", "warn", "⚠"], ban: ["Không dùng làm GPIO", "ban", "⛔"], info: ["Chân nguồn / điều khiển", "info", "ℹ"] };
  const SRC = { ds: "Datasheet", hdg: "HDG", std: "Thông lệ" };
  function renderDetail() {
    const box = $("#detailBody"), b = state.b, p = state.sel;
    const L = !p && state.flag && window.LEARN && LEARN[state.flag];
    if (L) {
      const hit = pins.filter(x => x.flags.includes(state.flag));
      const li = a => `<ul class="notes">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
      box.innerHTML = `<div class="d-head"><div><div class="d-kicker">Kiến thức · ${esc(FLAGS[state.flag])}</div><h2 class="learn-h">${esc(L.title)}</h2></div>
          <button class="icon-btn" id="dClose" aria-label="Đóng">✕</button></div>
        <p class="wtext">${esc(L.def)}</p>
        <div class="d-sec">Nguyên lý</div><p class="small">${esc(L.how)}</p>
        <div class="d-sec">Ứng dụng</div>${li(L.use)}
        <div class="procon"><div><div class="d-sec ok">▲ Ưu điểm</div>${li(L.pro)}</div><div><div class="d-sec bad">▼ Nhược điểm</div>${li(L.con)}</div></div>
        <div class="d-sec">Chân trên ${esc(b.name)} (${hit.length})</div>
        <div class="fns">${hit.map(x => `<button class="pinchip" data-i="${pins.indexOf(x)}">${esc(x.name)}</button>`).join("")}</div>
        <div class="d-sec">Ví dụ nối dây</div><p class="small">${esc(L.ex)}</p>
        <pre class="code">${esc(L.code)}</pre>`;
      box.querySelectorAll(".pinchip").forEach(bt => bt.onclick = () => pick(pins[+bt.dataset.i]));
      $("#dClose").onclick = () => { state.flag = null; $("#detail").classList.remove("open"); renderFilters(); applyDim(); renderDetail(); };
      return;
    }
    if (!p) {
      box.innerHTML = `<div class="d-head"><div><div class="d-kicker">${b.mod ? "Linh kiện" : "Board"}</div><h2>${esc(b.name)}</h2></div></div>
        <p class="muted">${esc(b.summary)}</p>
        <dl class="facts">${b.facts.map(([k, v]) => `<div class="fact"><dt>${esc(k)}</dt><dd>${factVal(v)}</dd></div>`).join("")}</dl>
        <button class="btn-share share">⤴ Chia sẻ board này</button>
        <p class="hint">Chạm vào một chân trên hình để xem chức năng, cảnh báo và linh kiện gợi ý.</p>`;
      return;
    }
    const st = STATUS[p.status], cat = CATS[p.cat];
    const elec = p.gpio != null && b.elec ? b.elec.map(([k, v]) => [k, typeof v === "function" ? v(p) : v]) : [];
    box.innerHTML = `<div class="d-head"><div><h2 class="mono">${esc(p.name)}</h2>
        <div class="d-kicker">${p.gpio != null ? "GPIO" + p.gpio + " · " : ""}${esc(p.hdr)}-${p.pn} · ${esc(cat.label)}</div></div>
        <div class="d-act"><button class="icon-btn share" aria-label="Chia sẻ">⤴</button><button class="icon-btn" id="dClose" aria-label="Đóng">✕</button></div></div>
      <div class="status ${st[1]}">${st[2]} ${st[0]}</div>
      ${p.doc ? `<div class="d-sec">Chân này làm gì</div><p class="small">${esc(p.doc[0])}</p><div class="d-sec">Cách nối</div><p class="small">${esc(p.doc[1])}</p>` : ""}
      ${p.warn ? `<p class="wtext">${esc(p.warn)}</p>` : ""}
      ${p.notes.length ? `<ul class="notes">${p.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
      ${p.fn.length ? `<div class="fns">${p.fn.map(f => `<span>${esc(f)}</span>`).join("")}</div>` : ""}
      ${elec.length ? `<dl class="elec">${elec.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : ""}
      ${p.parts.length ? `<div class="d-sec">Linh kiện đi kèm</div><div class="pparts">${p.parts.map(([k, v, s]) => `<div class="pp"><b>${esc(k)}</b><div>${esc(v)}</div><span class="tag ${s}">${SRC[s] || s}</span></div>`).join("")}</div>` : ""}
      <p class="srcline">📄 Nguồn: ${esc(b.src)}${b.docs.length ? ` · <a href="${esc(b.docs[0][2])}" target="_blank" rel="noopener">datasheet ↗</a>` : ""}</p>`;
    $("#dClose").onclick = () => { state.sel = null; $("#detail").classList.remove("open"); applyDim(); renderDetail(); syncHash(); };
  }
  // Chia sẻ: Web Share API trên điện thoại (Zalo, Messenger…), máy tính thì copy link
  async function share() {
    const en = document.documentElement.lang === "en", p = state.sel, b = state.b;
    const title = p ? `${b.name} – ${p.name}` : (en ? `${b.name} pinout` : `Sơ đồ chân ${b.name}`);
    const text = p ? `${p.name}: ${p.fn.slice(0, 4).join(", ")}${p.warn ? " ⚠" : ""}` : (en ? "Pin functions, warnings and datasheet links" : "Chức năng từng chân, cảnh báo, link datasheet");
    const url = location.href;
    try { if (navigator.share) return await navigator.share({ title, text, url }); } catch (e) { return; }
    try { await navigator.clipboard.writeText(url); toast(en ? "Link copied" : "Đã copy link"); } catch (e) { toast(url); }
  }
  function toast(t) { const d = h("div", "toast", esc(t)); document.body.appendChild(d); setTimeout(() => d.remove(), 1800); }
  $("#detailBody").addEventListener("click", e => { if (e.target.closest(".share")) share(); });

  const KIND = { datasheet: "Datasheet", manual: "Manual", guide: "Hướng dẫn", schematic: "Schematic", pinout: "Pinout", errata: "Errata", code: "Code" };
  const docList = docs => `<ul class="docs">${docs.map(([k, label, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener"><span class="dk">${KIND[k] || k}</span><span>${esc(label)}</span><span class="ext">↗</span></a></li>`).join("")}</ul>`;
  function renderDocs() {
    $("#docsAll").innerHTML = BOARDS.map(b => `<section class="card"><h3>${esc(b.name)}</h3><p class="muted small">${esc(b.chip)} · ${esc(b.vendor)}</p>${docList(b.docs)}</section>`).join("");
  }

  /* Khung bên dưới: Tra cứu sơ đồ chân vi điều khiển + Tài liệu hãng + Tất cả board (link Shopee Affiliate) */
  function renderSeoTable() {
    const box = document.querySelector(".seo"); if (!box) return;
    // HTML do js/seo-body.js dựng, đúng y như trang tĩnh (xem tools/build-seo.js)
    box.innerHTML = window.seoBody(state.b, { en: document.documentElement.lang === "en", pins: state.b.mod ? null : pins });
  }



  /* ---------- Thẻ mua board (tiếp thị liên kết) ---------- */
  // Vùng mua hàng: nhớ lựa chọn của người dùng, nếu chưa chọn thì đoán theo múi giờ / ngôn ngữ
  let shopTab = null;
  function detectRegion() {
    try { localStorage.removeItem("region"); } catch (e) { }
    try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; if (/Ho_Chi_Minh|Saigon|Bangkok/.test(tz)) return "vn"; } catch (e) { }
    return /^vi/i.test(navigator.language || "") ? "vn" : "intl";
  }
  function region() { return (shopTab && (window.AFFILIATE || {})[shopTab]) ? shopTab : detectRegion(); }
  function renderBuy() {
    const box = $("#buyBox"), row = $("#buyRow"); if (!box) return;
    const A = window.AFFILIATE || {}, ph = window.BOARD_PHOTOS || {};
    const en = document.documentElement.lang === "en", rReal = detectRegion(), curReal = A[rReal] || Object.values(A)[0] || {}, r = region(), cur = A[r] || curReal;
    // nút "Mua board này" màu cyan cạnh tên board: dẫn tới link tiếp thị của đúng board đang xem
    const url0 = !state.b.mod && (curReal.links || {})[state.b.id];
    for (const btn of document.querySelectorAll(".buy-btn")) { btn.hidden = !url0; if (url0) { btn.href = url0; btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#ff8a1f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.3a2 2 0 0 0 2-1.5L22 7H6"/></svg>${en ? "Buy here" : "Mua tại đây"}`; btn.title = `${en ? "Buy" : "Mua"} ${en && window.trEN ? trEN(state.b.name) : state.b.name} ${en ? "on" : "trên"} ${curReal.shop || ""}`; } }
    // thẻ "Mua board" (cả dãy board) chỉ hiện khi admin bật trong tab Cài đặt
    box.hidden = !!state.b.mod || !Object.keys(A).length || !(window.SITE || {}).showBuyCards;
    if (box.hidden) return;
    const shop = $("#buyShop");
    if (shop) shop.innerHTML = Object.entries(A).map(([k, v]) =>
      `<button data-r="${k}" aria-pressed="${k === r}">${esc(en && k === "vn" ? "Vietnam" : en && k === "intl" ? "International" : v.label)}</button>`).join("");
    const list = [state.b, ...BOARDS.filter(b => b !== state.b)];
    row.innerHTML = list.map(b => {
      const url = (cur.links || {})[b.id];
      const src = IMG("buy:" + b.id, ph[b.id]), pic = src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : boardIcon(b);
      const inner = `<span class="buy-pic">${pic}</span>
        <span class="buy-txt"><b>${esc(b.name)}</b><span class="muted small">${esc(b.chip)}</span></span>
        <span class="buy-go">${url ? (en ? "Buy on " : "Mua trên ") + esc(cur.shop || "") + " ↗" : (en ? "No link yet" : "Chưa có link")}</span>`;
      return url
        ? `<a class="buy-card${b === state.b ? " on" : ""}" data-b="${b.id}" href="${esc(url)}" target="_blank" rel="noopener sponsored nofollow">${inner}</a>`
        : `<span class="buy-card off${b === state.b ? " on" : ""}" data-b="${b.id}">${inner}</span>`;
    }).join("");
  }


  /* ---------- Thông số chip ---------- */
  function renderSpec(i = 0) {
    const sp = (window.SPECS || {})[state.b.id];
    $("#spec").hidden = !sp; $("#ref").hidden = !(sp && sp.ref);
    if (!sp) return;
    $("#specNote").textContent = sp.note || "";
    const tabs = $("#specTabs"); tabs.innerHTML = "";
    sp.tabs.forEach(([t], k) => { const c = h("button", "stab", esc(t)); c.setAttribute("aria-pressed", k === i); c.onclick = () => renderSpec(k); tabs.appendChild(c); });
    $("#specBody").innerHTML = sp.tabs[i][1];
    if (sp.ref) $("#refBody").innerHTML = sp.ref;
  }

  /* ---------- Tính toán ---------- */
  const E24 = [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
  const e24 = (r, up) => {
    if (!(r > 0) || !isFinite(r)) return NaN;
    const d = Math.pow(10, Math.floor(Math.log10(r)));
    const c = E24.map(v => v * d).concat([10 * d]);
    return up ? c.find(v => v >= r * 0.999) : c.reduce((a, v) => Math.abs(v - r) < Math.abs(a - r) ? v : a);
  };
  const fmtR = r => !isFinite(r) ? "—" : r >= 1e6 ? +(r / 1e6).toFixed(2) + " MΩ" : r >= 1e3 ? +(r / 1e3).toFixed(2) + " kΩ" : +r.toFixed(1) + " Ω";
  const num = id => parseFloat($(id).value.replace(",", "."));
  function calc() {
    // LED
    const vs = num("#ledV"), vf = num("#ledVf"), ifm = num("#ledI") / 1000;
    const r = (vs - vf) / ifm, rs = e24(r, true), ia = (vs - vf) / rs;
    $("#ledOut").innerHTML = vs > vf && ifm > 0 ? `R tính = <b>${fmtR(r)}</b> → chọn E24 <b>${fmtR(rs)}</b><br>Dòng thực ${(ia * 1000).toFixed(1)} mA · công suất R ${(ia * ia * rs * 1000).toFixed(0)} mW${ia > 0.02 ? ' <span class="bad">(> 20 mA: dùng transistor/MOSFET)</span>' : ""}` : `<span class="bad">Cần Vnguồn > Vf và dòng > 0</span>`;
    // Phân áp
    const vin = num("#dvIn"), vmax = num("#dvMax"), r2 = num("#dvR2") * 1000;
    const r1 = r2 * (vin / vmax - 1), r1s = e24(r1, true), vout = vin * r2 / (r1s + r2);
    $("#dvOut").innerHTML = vin > vmax && r2 > 0 ? `R1 tính = <b>${fmtR(r1)}</b> → chọn <b>${fmtR(r1s)}</b> (R2 = ${fmtR(r2)})<br>Vout tại Vin max = <b>${vout.toFixed(3)} V</b> · hệ số nhân ×${((r1s + r2) / r2).toFixed(4)} · dòng ${(vin / (r1s + r2) * 1e6).toFixed(0)} µA` : `<span class="bad">Cần Vin max > V ADC max</span>`;
    // I2C
    const vdd = num("#i2V"), cb = num("#i2C") * 1e-12, mode = $("#i2M").value;
    const tr = mode === "100" ? 1000e-9 : mode === "400" ? 300e-9 : 120e-9, iol = mode === "1000" ? 0.02 : 0.003;
    const rmin = (vdd - 0.4) / iol, rmax = tr / (0.8473 * cb);
    $("#i2Out").innerHTML = cb > 0 ? `Rp min = <b>${fmtR(rmin)}</b> · Rp max = <b>${fmtR(rmax)}</b><br>${rmax > rmin ? `Gợi ý: <b>${fmtR(e24(Math.sqrt(rmin * Math.min(rmax, 10e3)), false))}</b>` : '<span class="bad">Không có giá trị hợp lệ: giảm điện dung bus hoặc giảm tốc độ</span>'}<br><span class="muted small">Theo NXP UM10204: Rmin = (VDD−0.4)/IOL, Rmax = tr/(0.8473·Cb)</span>` : "—";
    // RC
    const rr = num("#rcR") * 1000, cc = num("#rcC") * 1e-6;
    $("#rcOut").innerHTML = rr > 0 && cc > 0 ? `τ = RC = <b>${(rr * cc * 1000).toFixed(2)} ms</b> · lên 63% sau 1τ, ~99% sau 5τ (${(5 * rr * cc * 1000).toFixed(1)} ms)<br>Tần số cắt lọc thông thấp f = 1/(2πRC) = <b>${(1 / (2 * Math.PI * rr * cc)).toFixed(2)} Hz</b>` : "—";
  }

  /* ---------- Khởi tạo ---------- */
  // nhớ chỗ đang làm việc (Sơ đồ chân / Wiring-Breadboard / PCB Maker) để quay lại đúng chỗ khi rời sang tab khác
  let work = "pins"; try { work = localStorage.getItem("workTab") || "pins"; } catch (e) { }
  // tên tab trình duyệt: gọn, theo trang đang mở (trang board giữ tên board; PCB Maker / Module PCB không kèm board)
  function tabTitle(t) {
    const en = document.documentElement.lang === "en", nm = state.b && state.b.name, bn = nm ? (en ? (window.EN_DATA || {})[nm] || nm : nm) : "";
    const T = { pins: bn ? (en ? `${bn} Pinout` : `${bn} · Sơ đồ chân`) : "", build: (en ? "Wiring" : "Nối dây") + (bn ? " · " + bn : ""), pcblab: state.studio ? "Module PCB" : "PCB Maker", pinworld: "Pinworld", home: "" };
    // v9 skin Figma: tên tab trình duyệt trùng tên trên thanh không gian ② (bảng thuật ngữ docs/V9_UIUX_CAI_TIEN.md §7)
    if (document.documentElement.dataset.skin === "figma") {
      const bb = window.BUILD_API && BUILD_API.B && BUILD_API.B.bb && BUILD_API.B.bb.on;
      T.build = (bb ? "Breadboard" : "Wiring") + (bn ? " · " + bn : "");
      T.pcblab = state.studio ? (en ? "Module PCB" : "PCB mở rộng") : (en ? "Carrier PCB" : "PCB bo nền");
    }
    document.title = (T[t] ? T[t] + " | " : "") + "Pindexio";
  }
  function setTab(t) {
    if (t === "pins" || t === "build" || t === "pcblab") { work = t; try { localStorage.setItem("workTab", t); } catch (e) { } }
    state.tab = t;
    if (t === "pins" && state.b) syncHash();
    else if (location.protocol !== "file:") {
      const en = document.documentElement.lang === "en";
      const hMap = { pcblab: state.studio ? "#studio" : "#pcblab", home: "#home", pinworld: "#pinworld", calc: "#calc", build: "#build" };
      const wantH = hMap[t] || ("#" + t);
      const curH = location.hash && location.hash.startsWith(wantH + "/") ? location.hash : wantH;
      const cleanUrl = appRoot + (en ? "en/" : "") + curH;
      if (location.href !== cleanUrl) history.replaceState(null, "", cleanUrl);
    }
    document.querySelectorAll(".tabbar button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === t));
    document.querySelectorAll("[data-panel]").forEach(p => p.hidden = p.dataset.panel !== t);
    syncModes(); tabTitle(t); if (window.PX_TRACK) window.PX_TRACK("tab", t);
  }
  // 3 bước Nối dây / Breadboard / PCB Maker ở giữa header: chỉ hiện ở trang board (Sơ đồ chân, Wiring, PCB Maker)
  (() => {   // các trang board (/esp32-…/, /en/…) là bản HTML riêng: chèn thanh nếu chưa có
    if (document.getElementById("modeBar")) return; const nav = document.querySelector(".appbar .tabbar"); if (!nav) return;
    const en = document.documentElement.lang === "en", d = document.createElement("div");
    d.className = "modebar"; d.id = "modeBar"; d.hidden = true; d.setAttribute("role", "group"); d.setAttribute("aria-label", en ? "Build steps" : "Các bước làm mạch");
    d.innerHTML = `<button type="button" data-m="wire"><i>1</i>${en ? "Wiring" : "Nối dây"}</button><button type="button" data-m="bb"><i>2</i>Breadboard</button><button type="button" data-m="pcb"><i>3</i>PCB Maker</button><button type="button" data-m="studio"><i>4</i>Module PCB</button>`;
    nav.before(d);
  })();
  function syncModes() {
    const mb = document.getElementById("modeBar"); if (!mb) return;
    const t = state.tab, show = ["pins", "build", "pcblab"].includes(t) && state.b && !state.b.mod;
    mb.hidden = !show; if (!show) return;
    let bbOn = false; const tg = document.getElementById("bbtog");
    if (tg) bbOn = tg.getAttribute("aria-pressed") === "true";
    else try { const o = JSON.parse(localStorage.getItem("build:" + state.b.id) || "null"); bbOn = !!(o && o.bb && o.bb.on); } catch (e) { }
    const cur = t === "pcblab" ? (state.studio ? "studio" : "pcb") : t === "build" ? (bbOn ? "bb" : "wire") : "";
    mb.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === cur));
  }
  document.getElementById("modeBar")?.addEventListener("click", e => {
    const b = e.target.closest("[data-m]"); if (!b) return;
    if (b.dataset.m === "studio") openPcbStudio(); else if (b.dataset.m === "pcb") openPcbLab(false); else toWiring(b.dataset.m).then(() => { setTimeout(syncModes, 80); setTimeout(syncModes, 500); });
  });
  document.addEventListener("click", e => { if (e.target.closest("#bbtog, #bmwire, .pl-modes")) { setTimeout(syncModes, 120); setTimeout(syncModes, 600); } });
  // Pinworld: kho linh kiện Fritzing (bản thử), tải js/pinworld.js khi mở lần đầu
  let pwLoad = null;
  async function openPinworld() {
    setTab("pinworld");
    pwLoad = pwLoad || loadJs("js/pinworld.js?v=1795275148");
    await pwLoad; PINWORLD.open();
  }
  document.querySelectorAll(".tabbar button").forEach(b => b.onclick = () => {
    const t = b.dataset.tab;
    if (t === "pinworld") return openPinworld();
    // bấm Sơ đồ chân từ tab khác: về lại chỗ đang làm (Wiring / Breadboard / PCB Maker); đang ở đó thì bấm lần nữa mới về Sơ đồ chân
    if (t === "pins" && !["pins", "build", "pcblab"].includes(state.tab) && state.b && !state.b.mod) { if (work === "build") return openBuild(); if (work === "pcblab") return openPcbLab(false); }
    setTab(t);
  });
  $("#viewWire").onclick = () => openBuild();
  $("#viewPcb").onclick = () => { state.view = "pcb"; draw(); renderDetail(); };
  $("#viewSch").onclick = () => { state.view = "sch"; draw(); renderDetail(); };
  $(".grab").onclick = () => $("#detail").classList.toggle("open");
  /* Popup zoom ảnh: kéo để di chuyển, cuộn chuột / 2 ngón để zoom, chạm đúp để phóng to */
  const lb = $("#lightbox"), lbImg = $("#lbImg"), V = { s: 1, x: 0, y: 0 }, pts = new Map();
  let last = null, pinch = null, tap = 0;
  const lbApply = () => lbImg.style.transform = `translate(${V.x}px, ${V.y}px) scale(${V.s})`;
  const lbZoom = (f, cx, cy) => {
    const r = $("#lbStage").getBoundingClientRect(); cx = (cx ?? r.left + r.width / 2) - r.left; cy = (cy ?? r.top + r.height / 2) - r.top;
    const ns = Math.min(12, Math.max(1, V.s * f)), k = ns / V.s;
    V.x = cx - (cx - V.x) * k; V.y = cy - (cy - V.y) * k; V.s = ns; if (ns === 1) { V.x = 0; V.y = 0; } lbApply();
  };
  const lbOpen = (src, cap) => { lbImg.src = src; $("#lbCap").textContent = cap; Object.assign(V, { s: 1, x: 0, y: 0 }); lbApply(); lb.hidden = false; document.body.style.overflow = "hidden"; };
  const lbClose = () => { lb.hidden = true; document.body.style.overflow = ""; };
  $("#oem").addEventListener("click", e => { const im = e.target.closest("img"); if (im) lbOpen(im.src, im.alt); });
  // Sơ đồ kiến trúc: chép style tính toán vào từng phần tử rồi xuất SVG thành ảnh để zoom
  $("#svg").addEventListener("click", () => {
    if (state.view !== "sch") return;
    lbOpen(svgDataUrl(), state.b.name + " – Kiến trúc");
  });
  function svgDataUrl(svgEl) {
    const src = svgEl || $("#svg"), cl = src.cloneNode(true), a = src.querySelectorAll("*"), b = cl.querySelectorAll("*");
    a.forEach((n, i) => { if (n.closest("defs")) return; const cs = getComputedStyle(n); b[i].setAttribute("style", ["fill", "stroke", "stroke-width", "font-family", "font-size", "font-weight", "opacity"].map(k => `${k}:${cs.getPropertyValue(k)}`).join(";")); });
    const vb = src.viewBox.baseVal, sc = Math.min(40, 3200 / Math.max(vb.width || 1, vb.height || 1));
    cl.setAttribute("xmlns", "http://www.w3.org/2000/svg"); cl.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
    cl.setAttribute("width", Math.max(1, Math.round((vb.width || 100) * sc))); cl.setAttribute("height", Math.max(1, Math.round((vb.height || 100) * sc)));
    cl.setAttribute("style", "background:" + getComputedStyle(document.body).backgroundColor);
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(cl));
  }
  $("#lbClose").onclick = lbClose; $("#lbIn").onclick = () => lbZoom(1.6); $("#lbOut").onclick = () => lbZoom(1 / 1.6);
  addEventListener("keydown", e => { if (!lb.hidden && e.key === "Escape") lbClose(); });
  const stg = $("#lbStage");
  stg.addEventListener("wheel", e => { e.preventDefault(); lbZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
  stg.addEventListener("pointerdown", e => {
    stg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY];
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    const now = Date.now(); if (now - tap < 300 && pts.size === 1) lbZoom(V.s > 1.5 ? 1 / V.s : 2.5, e.clientX, e.clientY); tap = now;
  });
  stg.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      lbZoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d;
    } else if (pts.size === 1 && last) { V.x += e.clientX - last[0]; V.y += e.clientY - last[1]; last = [e.clientX, e.clientY]; lbApply(); }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; last = pts.size ? [...pts.values()][0] : null; };
  stg.addEventListener("pointerup", up); stg.addEventListener("pointercancel", up);

  $("#viewOem").onclick = () => { state.view = "oem"; draw(); };
  const loadJs = src => new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = no; document.body.appendChild(sc); });
  // Tab Build: khu vẽ node riêng; tải module + build.js khi mở lần đầu
  async function openBuild(h) {
    if (state.b.mod) selectBoard(state.lastBoard || BOARDS[0].id);   // Connect cần board thật
    if (!window.MODULES) await loadJs("js/modules.js?v=1795275148");
    regMine();
    if (!window.BUILD) await loadJs("js/build.js?v=1795275148");
    setTab("build"); BUILD.open(h);
  }
  // PCB Lab: vẽ bo 1 lớp tại nhà (chỉ ESP32-S3-DevKitC-1), tải js/pcblab.js khi mở lần đầu. fromWiring: lấy mạch của tab Wiring
  let pcbLoad = null;
  // Linh kiện của tôi (Fritzing) có hình breadboard + vị trí chân → thành module dùng được ở Wiring, Breadboard và PCB Maker
  const MINE_ROLE = { g: "gnd", d: "i2c.sda", c: "i2c.scl", k: "spi.sck", m: "spi.mosi", s: "out", n: "any" };
  // vai trò chân từ dữ liệu Fritzing (độ tin cậy cao) hoặc theo tên chân nguồn; còn lại "any" = để người dùng tự nối
  const mineRole = z => { if (z && z.conf >= .5) return MINE_ROLE[z.role] || "any"; const n = String(z && z.name || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return /^(VCC|VDD|3V3|3V)$/.test(n) ? "pwr.3v3" : /^(5V|VBUS)$/.test(n) ? "pwr.5v" : /^VIN$/.test(n) ? "pwr.any" : "any"; };
  // Linh kiện rời có ở PCB Maker (R, C, tụ hoá, MOSFET, transistor, motor): module dạng hộp trong Wiring, chân nối được vào GPIO / nguồn
  // Linh kiện rời có ở PCB Maker (R, C, tụ hoá, MOSFET, transistor, motor): vẽ bằng đúng hình của danh sách PCB Maker, chân nối được vào GPIO / nguồn của board
  // hình: viewBox 40 × 28 (hoặc 26 × 41 cho TO-92); chân: [tên, x, y, hướng ra dây] theo toạ độ viewBox
  const PCB_ICON = {"R":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Cpath%20d%3D%22M2%2014h9M29%2014h9%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%229%22%20width%3D%2218%22%20height%3D%2210%22%20rx%3D%225%22%20fill%3D%22%23d8c194%22%2F%3E%3Cpath%20d%3D%22M15%209v10M19%209v10M23%209v10%22%20stroke-width%3D%222%22%20stroke%3D%22%237b4a1e%22%2F%3E%3C%2Fsvg%3E","C":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Cpath%20d%3D%22M14%2022v4M26%2022v4%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3Crect%20x%3D%229%22%20y%3D%224%22%20width%3D%2222%22%20height%3D%2218%22%20rx%3D%229%22%20fill%3D%22%23d9a83a%22%2F%3E%3C%2Fsvg%3E","ecap5":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Cpath%20d%3D%22M16%2022v4M24%2022v4%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%222%22%20width%3D%2216%22%20height%3D%2220%22%20rx%3D%223%22%20fill%3D%22%232b4f9e%22%2F%3E%3Crect%20x%3D%2223%22%20y%3D%222%22%20width%3D%224%22%20height%3D%2220%22%20fill%3D%22%23c9d2e0%22%2F%3E%3C%2Fsvg%3E","ecap6":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Cpath%20d%3D%22M16%2022v4M24%2022v4%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%222%22%20width%3D%2216%22%20height%3D%2220%22%20rx%3D%223%22%20fill%3D%22%232b4f9e%22%2F%3E%3Crect%20x%3D%2223%22%20y%3D%222%22%20width%3D%224%22%20height%3D%2220%22%20fill%3D%22%23c9d2e0%22%2F%3E%3C%2Fsvg%3E","ecap8":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Cpath%20d%3D%22M16%2022v4M24%2022v4%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%222%22%20width%3D%2216%22%20height%3D%2220%22%20rx%3D%223%22%20fill%3D%22%232b4f9e%22%2F%3E%3Crect%20x%3D%2223%22%20y%3D%222%22%20width%3D%224%22%20height%3D%2220%22%20fill%3D%22%23c9d2e0%22%2F%3E%3C%2Fsvg%3E","to92":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%223%200%2026%2041%22%20width%3D%22100%25%22%20height%3D%22100%25%22%3E%3Cg%20fill%3D%22%238C8C8C%22%3E%3Crect%20x%3D%2214.641%22%20y%3D%2231.79%22%20width%3D%222.692%22%20height%3D%228.989%22%2F%3E%3Crect%20x%3D%225.669%22%20y%3D%2231.79%22%20width%3D%222.693%22%20height%3D%228.989%22%2F%3E%3Crect%20x%3D%2223.614%22%20y%3D%2231.79%22%20width%3D%222.693%22%20height%3D%228.989%22%2F%3E%3Crect%20x%3D%2214.641%22%20y%3D%2220.104%22%20width%3D%222.692%22%20height%3D%2211.688%22%2F%3E%3Cpath%20d%3D%22M9.778%2C20.104v4.146c0%2C0.528-0.978%2C1.323-1.498%2C1.78c-1.282%2C1.113-2.61%2C2.273-2.61%2C3.74v2.023h2.693c0%2C0%2C0-1.25%2C0-1.512c0-0.646%2C1.13-1.736%2C1.688-2.211c1.246-1.088%2C2.431-2.113%2C2.431-3.437v-4.53H9.778z%22%2F%3E%3Cpath%20d%3D%22M22.195%2C20.104v4.146c0%2C0.528%2C0.977%2C1.323%2C1.499%2C1.78c1.285%2C1.113%2C2.61%2C2.273%2C2.61%2C3.74v2.023h-2.693c0%2C0%2C0-1.25%2C0-1.512c0-0.646-1.13-1.736-1.686-2.211c-1.248-1.088-2.433-2.113-2.433-3.437v-4.53H22.195z%22%2F%3E%3C%2Fg%3E%3Crect%20x%3D%227.688%22%20y%3D%227.512%22%20fill%3D%22%231A1A1A%22%20width%3D%2216.598%22%20height%3D%2212.588%22%2F%3E%3Cpath%20fill%3D%22%23141414%22%20d%3D%22M23.029%2C7.512v3.066v10.286v2.303c0.79-0.891%2C1.256-1.941%2C1.256-3.065V7.512H23.029z%22%2F%3E%3Cpath%20fill%3D%22%23242424%22%20d%3D%22M8.945%2C7.512H7.69v12.588c0%2C1.125%2C0.466%2C2.175%2C1.256%2C3.065v-2.303V10.58L8.945%2C7.512z%22%2F%3E%3Cpath%20fill%3D%22%231F1F1F%22%20d%3D%22M7.688%2C7.512c0%2C1.125%2C0.466%2C2.176%2C1.256%2C3.066h14.095c0.79-0.891%2C1.256-1.941%2C1.256-3.066H7.688z%22%2F%3E%3Cpath%20fill%3D%22%23141414%22%20d%3D%22M15.987%2C1.689c-4.584%2C0-8.3%2C2.607-8.3%2C5.827h16.598C24.285%2C4.297%2C20.572%2C1.689%2C15.987%2C1.689z%22%2F%3E%3Crect%20x%3D%228.945%22%20y%3D%2210.58%22%20width%3D%2214.096%22%20height%3D%2212.587%22%20fill%3D%22%23111%22%2F%3E%3Ctext%20x%3D%2216%22%20y%3D%2217%22%20font-size%3D%224.6%22%20font-weight%3D%22700%22%20fill%3D%22%23e6e6e6%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%3ETO-92%3C%2Ftext%3E%3C%2Fsvg%3E","irfz44n":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Crect%20x%3D%2212%22%20y%3D%221%22%20width%3D%2216%22%20height%3D%227%22%20rx%3D%221%22%20fill%3D%22%23b8bcc2%22%2F%3E%3Ccircle%20cx%3D%2220%22%20cy%3D%224.5%22%20r%3D%221.8%22%20fill%3D%22%23555%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%228%22%20width%3D%2216%22%20height%3D%2211%22%20rx%3D%221%22%20fill%3D%22%231d1f24%22%2F%3E%3Cpath%20d%3D%22M15%2019v8M20%2019v8M25%2019v8%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3C%2Fsvg%3E","irf540n":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Crect%20x%3D%2212%22%20y%3D%221%22%20width%3D%2216%22%20height%3D%227%22%20rx%3D%221%22%20fill%3D%22%23b8bcc2%22%2F%3E%3Ccircle%20cx%3D%2220%22%20cy%3D%224.5%22%20r%3D%221.8%22%20fill%3D%22%23555%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%228%22%20width%3D%2216%22%20height%3D%2211%22%20rx%3D%221%22%20fill%3D%22%231d1f24%22%2F%3E%3Cpath%20d%3D%22M15%2019v8M20%2019v8M25%2019v8%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3C%2Fsvg%3E","irf520":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Crect%20x%3D%2212%22%20y%3D%221%22%20width%3D%2216%22%20height%3D%227%22%20rx%3D%221%22%20fill%3D%22%23b8bcc2%22%2F%3E%3Ccircle%20cx%3D%2220%22%20cy%3D%224.5%22%20r%3D%221.8%22%20fill%3D%22%23555%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%228%22%20width%3D%2216%22%20height%3D%2211%22%20rx%3D%221%22%20fill%3D%22%231d1f24%22%2F%3E%3Cpath%20d%3D%22M15%2019v8M20%2019v8M25%2019v8%22%20stroke%3D%22%239aa3a0%22%20stroke-width%3D%222%22%2F%3E%3C%2Fsvg%3E","motor":"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2028%22%3E%3Crect%20x%3D%228%22%20y%3D%225%22%20width%3D%2222%22%20height%3D%2218%22%20rx%3D%225%22%20fill%3D%22%233a3f47%22%2F%3E%3Crect%20x%3D%2230%22%20y%3D%2212%22%20width%3D%226%22%20height%3D%224%22%20fill%3D%22%23b8bcc2%22%2F%3E%3Ctext%20x%3D%2219%22%20y%3D%2218%22%20font-size%3D%2210%22%20font-weight%3D%22700%22%20text-anchor%3D%22middle%22%20fill%3D%22%23fff%22%3EM%3C%2Ftext%3E%3C%2Fsvg%3E"};
  const PCB_ONLY = {
    R: ["Điện trở (R)", "Điện trở", [0, 0, 40, 28], 14, 9.8, [["1", 2, 14, "L"], ["2", 38, 14, "R"]]], C: ["Tụ gốm (C)", "Tụ gốm", [0, 0, 40, 28], 14, 9.8, [["1", 14, 26, "B"], ["2", 26, 26, "B"]]],
    ecap5: ["Tụ hoá 35V · Ø5", "Tụ hoá Ø5", [0, 0, 40, 28], 14, 9.8, [["+", 16, 26, "B"], ["-", 24, 26, "B"]]], ecap6: ["Tụ hoá 35V · Ø6,3", "Tụ hoá Ø6,3", [0, 0, 40, 28], 14, 9.8, [["+", 16, 26, "B"], ["-", 24, 26, "B"]]], ecap8: ["Tụ hoá 35V · Ø8", "Tụ hoá Ø8", [0, 0, 40, 28], 14, 9.8, [["+", 16, 26, "B"], ["-", 24, 26, "B"]]],
    to92: ["Transistor TO-92", "TO-92", [3, 0, 26, 41], 7.5, 11.8, [["E", 7, 40.5, "B"], ["B", 16, 40.5, "B"], ["C", 25, 40.5, "B"]]],
    irfz44n: ["MOSFET IRFZ44N", "IRFZ44N", [0, 0, 40, 28], 20, 14, [["G", 15, 27, "B"], ["D", 20, 27, "B"], ["S", 25, 27, "B"]]], irf540n: ["MOSFET IRF540N", "IRF540N", [0, 0, 40, 28], 20, 14, [["G", 15, 27, "B"], ["D", 20, 27, "B"], ["S", 25, 27, "B"]]], irf520: ["MOSFET IRF520", "IRF520", [0, 0, 40, 28], 20, 14, [["G", 15, 27, "B"], ["D", 20, 27, "B"], ["S", 25, 27, "B"]]],
    motor: ["Motor DC", "Motor DC", [0, 0, 40, 28], 14, 9.8, [["M+", 8, 9, "L"], ["M-", 8, 19, "L"]]] };
  function regPcbOnly() {
    if (!window.MODULES) return;
    for (const k in PCB_ONLY) if (!MODULES[k]) { const [name, short, vb, w, h, pins] = PCB_ONLY[k]; MODULES[k] = { name, short, color: "#c8a165", iface: "Linh kiện rời", vcc: "—", svg: PCB_ICON[k], svgData: PCB_ICON[k], icon: PCB_ICON[k], w, h, vb, pinDir: pins[0][3], pins: pins.map(([l, x, y, d]) => [l, "any", 0, x, y, d]), noauto: true, lib: "", note: "Linh kiện rời của PCB Maker. Wiring chỉ nối chân vào GPIO / nguồn của board; nối giữa các linh kiện (ví dụ qua điện trở) làm ở PCB Maker.", passive: true }; }
  }
  function regMine() {
    regPcbOnly();
    if (!window.MODULES) return;
    let lib = null; try { lib = JSON.parse(localStorage.getItem("pindexio-myparts") || "null"); } catch (e) { }
    const parts = lib && lib.parts ? lib.parts : {};
    for (const k of Object.keys(MODULES)) if (k.startsWith("MY:") && !parts[k.slice(3)]) delete MODULES[k];
    for (const id in parts) {
      const p = parts[id], q = p && p.bbm; if (!p || !Array.isArray(p.pads)) continue;
      if (!q || !p.icon || !/^data:image\/svg\+xml/.test(p.icon) || !Array.isArray(q.pins) || q.pins.length < 2) {   // linh kiện thêm từ bản cũ (chưa có vị trí chân trên hình breadboard): vẫn có trong danh sách, dạng hộp tên chân
        const seen = new Set(), pins = []; for (const z of p.pads) { if (seen.has(z.name)) continue; seen.add(z.name); pins.push([z.name, mineRole(z)]); }
        if (pins.length >= 2) MODULES["MY:" + id] = { name: p.title, short: p.title.length > 18 ? p.title.slice(0, 17) + "…" : p.title, color: "#9aa0a6", iface: "Fritzing", vcc: "?", icon: p.icon, pins, noauto: true, mine: true, lib: "", note: "Linh kiện Fritzing (CC BY-SA 3.0), chưa kiểm. Thêm lại ở Pinworld để có hình breadboard và vị trí chân." };
        continue;
      }
      const seen = new Set(), pins = [], [vx, vy, vw, vh] = q.vb, gx = q.pins.reduce((t, z) => t + z[1], 0) / q.pins.length, gy = q.pins.reduce((t, z) => t + z[2], 0) / q.pins.length, dd = [[gx - vx, "L"], [vx + vw - gx, "R"], [gy - vy, "T"], [vy + vh - gy, "B"]].sort((m, n) => m[0] - n[0])[0][1];   // hướng ra dây: cạnh gần nhất của cả cụm chân
      for (const [name, x, y] of q.pins) { if (seen.has(name)) continue; seen.add(name); const pd = (p.pads || []).find(z => z.name === name), role = mineRole(pd || { name });
        pins.push([name, role, 0, x, y, dd]); }
      MODULES["MY:" + id] = { name: p.title, short: p.title.length > 18 ? p.title.slice(0, 17) + "…" : p.title, color: "#9aa0a6", iface: "Fritzing", vcc: "?", svg: p.icon, svgData: p.icon, w: q.w, h: q.h, vb: q.vb, pinDir: "T", pins, noauto: true, lib: "", note: "Linh kiện Fritzing (CC BY-SA 3.0): chưa kiểm, hãy đối chiếu chân với datasheet.", mine: true };
    }
  }
  // hộp xác nhận tự vẽ (đẹp hơn confirm() của trình duyệt); trả về Promise<boolean>
  function confirmBox(msg, o = {}) {
    const en = document.documentElement.lang === "en";
    return new Promise(res => {
      const d = document.createElement("div"); d.className = "xsync cfm"; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-modal", "true");
      d.innerHTML = `<div class="xsync-box cfm-box"><button type="button" class="cfm-x" aria-label="${en ? "Close" : "Đóng"}">✕</button><div class="cfm-ic${o.danger ? " bad" : ""}" aria-hidden="true">${o.danger ? "!" : "?"}</div><h3>${esc(o.title || (en ? "Please confirm" : "Xác nhận"))}</h3><p>${esc(msg)}</p><div class="xsync-b"><button type="button" class="xs-no">${esc(o.cancel || (en ? "Cancel" : "Huỷ"))}</button><button type="button" class="xs-go${o.danger ? " danger" : ""}">${esc(o.ok || (en ? "OK" : "Đồng ý"))}</button></div></div>`;
      const done = v => { document.removeEventListener("keydown", key, true); d.remove(); res(v); };
      d.querySelector(".cfm-x").onclick = () => done(false);
      const key = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(false); } else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); done(!o.danger || document.activeElement === d.querySelector(".xs-go")); } };
      d.querySelector(".xs-no").onclick = () => done(false); d.querySelector(".xs-go").onclick = () => done(true); d.onclick = e => { if (e.target === d) done(false); };
      document.body.appendChild(d); document.addEventListener("keydown", key, true); (o.danger ? d.querySelector(".xs-no") : d.querySelector(".xs-go")).focus();
    });
  }
  async function ensurePcb() {   // nhớ promise: mở 2 lần liền không tải / chạy pcblab.js hai lần
    pcbLoad = pcbLoad || (async () => { if (!window.MODULES) await loadJs("js/modules.js?v=1795275148"); regMine(); if (!window.affUrl) await loadJs("js/aff.js?v=1795275148"); if (!window.PCBSolver) await loadJs("js/pcb-solver.js?v=1795275148"); if (!window.PCBLAB) await loadJs("js/pcblab.js?v=1795275148"); })();
    await pcbLoad;
  }
  async function openPcbLab(fromWiring) {
    await ensurePcb();
    state.studio = false;
    setTab("pcblab"); PCBLAB.open({ fromWiring, studio: false, board: state.b && !state.b.mod ? state.b.id : null });
  }
  async function openPcbStudio() {
    await ensurePcb();
    state.studio = true;
    setTab("pcblab"); PCBLAB.open({ fromWiring: false, studio: true });
  }
  // từ Mạch in PCB quay về Wiring: mode "wire" = nối dây tự do, "bb" = breadboard
  async function toWiring(mode) {
    await openBuild();
    // đọc trạng thái đã lưu (Breadboard tải js riêng nên giao diện có thể chưa kịp cập nhật)
    let bbOn = false; try { const o = JSON.parse(localStorage.getItem("build:" + state.b.id) || "null"); bbOn = !!(o && o.bb && o.bb.on); } catch (e) { }
    if (mode === "bb" && !bbOn) $("#bbtog").click(); else if (mode === "wire" && bbOn) $("#bmwire").click();
  }
  $("#viewPcbLab").onclick = () => openPcbLab(false);
  if ($("#viewPcbStudio")) $("#viewPcbStudio").onclick = () => openPcbStudio();
  // Trang chủ giới thiệu + tin tức + hướng dẫn: mở khi bấm logo (chưa phải trang mặc định)
  async function openHome(postId) {
    if (!window.POSTS_EN) await loadJs("js/posts-en.js?v=1795275148").catch(() => { });   // bản dịch bài viết (tuỳ chọn)
    if (!window.POSTS) await loadJs("js/posts.js?v=1795275148");
    if (!window.HOME) await loadJs("js/home.js?v=1795275148");
    setTab("home"); HOME.render(postId);
  }
  document.querySelector(".brand").addEventListener("click", () => openHome());
  document.querySelector(".brand").style.cursor = "pointer";
  document.addEventListener("click", e => {
    const r = e.target.closest("#buyShop [data-r]"); if (!r) return;
    shopTab = r.dataset.r;
    try { localStorage.removeItem("region"); sessionStorage.removeItem("region"); } catch (err) { }
    renderBuy();
  });
  // Thanh địa chỉ nơi lưu file khi Export (hỗ trợ nhập đường dẫn trực tiếp, chọn thư mục qua server local hoặc File System Access API)
  const SAVE_DIR_KEY = "pindexio:savedir";
  let dirHandle = null;
  const idbH = (key, mode, val) => new Promise(ok => {
    try {
      const rq = indexedDB.open("pindexio-fs", 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("handles");
      rq.onsuccess = () => {
        const db = rq.result, tx = db.transaction("handles", mode), st = tx.objectStore("handles");
        const op = mode === "readwrite" ? (val ? st.put(val, key) : st.delete(key)) : st.get(key);
        op.onsuccess = () => ok(op.result || null); op.onerror = () => ok(null);
      };
      rq.onerror = () => ok(null);
    } catch (e) { ok(null); }
  });
  const idbDir = (mode, val) => idbH("savedir", mode, val);
  idbDir("readonly").then(h => { if (h && !dirHandle) dirHandle = h; });
  // thư viện "Linh kiện của tôi" (Pinworld + PCB): tự ghi ra pindexio-library.json trong thư mục người dùng chọn
  const LIBFILE = "pindexio-library.json", MYK = "pindexio-myparts"; let libHandle = null;
  idbH("libdir", "readonly").then(h => { if (h) libHandle = h; });
  const fsPerm = async (h, ask) => { try { let p = await h.queryPermission({ mode: "readwrite" }); if (p !== "granted" && ask) p = await h.requestPermission({ mode: "readwrite" }); return p === "granted"; } catch (e) { return false; } };
  async function pickLibDir() { if (!window.showDirectoryPicker) return null; try { const h = await window.showDirectoryPicker({ mode: "readwrite", id: "pindexio-lib" }); libHandle = h; idbH("libdir", "readwrite", h); return h.name; } catch (e) { return null; } }
  function clearLibDir() { libHandle = null; idbH("libdir", "readwrite", null); }
  const getLibDir = () => libHandle ? libHandle.name : "";
  async function writeLib(ask) {
    if (!libHandle || !(await fsPerm(libHandle, ask))) return false;
    try { const fh = await libHandle.getFileHandle(LIBFILE, { create: true }), w = await fh.createWritable(); await w.write(localStorage.getItem(MYK) || '{"version":1,"parts":{}}'); await w.close(); return true; } catch (e) { return false; }
  }
  async function readLib() {   // gộp thư viện trong thư mục vào thư viện của trình duyệt → số linh kiện đã nạp, null nếu không đọc được
    if (!libHandle || !(await fsPerm(libHandle, true))) return null;
    try {
      const o = JSON.parse(await (await (await libHandle.getFileHandle(LIBFILE)).getFile()).text()); if (!o || !o.parts) return null;
      let cur; try { cur = JSON.parse(localStorage.getItem(MYK) || "null"); } catch (e) { } if (!cur || !cur.parts) cur = { version: 1, parts: {} };
      Object.assign(cur.parts, o.parts); localStorage.setItem(MYK, JSON.stringify(cur)); try { regMine(); } catch (e) { } return Object.keys(o.parts).length;
    } catch (e) { return null; }
  }
  const libChanged = () => { writeLib(false); };   // gọi sau mỗi lần thư viện đổi; chưa có quyền thì bỏ qua (không hỏi)
  function getSaveDir() {
    try { const s = localStorage.getItem(SAVE_DIR_KEY); if (s != null) return s; } catch (e) { }
    return dirHandle ? dirHandle.name : "";
  }
  function setSaveDir(v) {
    const s = (v || "").trim();
    try { if (s) localStorage.setItem(SAVE_DIR_KEY, s); else localStorage.removeItem(SAVE_DIR_KEY); } catch (e) { }
    if (dirHandle && s !== dirHandle.name) { dirHandle = null; idbDir("readwrite", null); }
  }
  function clearSaveDir() {
    dirHandle = null; idbDir("readwrite", null);
    try { localStorage.removeItem(SAVE_DIR_KEY); } catch (e) { }
  }
  async function pickSaveDir() {
    if (window.showDirectoryPicker) {
      try {
        const h = await window.showDirectoryPicker({ mode: "readwrite" });
        dirHandle = h; idbDir("readwrite", h);
        try { localStorage.setItem(SAVE_DIR_KEY, h.name); } catch (e) { }
        return h.name;
      } catch (e) {
        if (e && e.name === "AbortError") return null;
        console.warn("pickSaveDir error:", e);
      }
    } else {
      toast("Trình duyệt không hỗ trợ chọn thư mục trực tiếp (chỉ Chrome/Edge). Bạn có thể gõ hoặc dán đường dẫn thư mục vào ô.");
    }
    return null;
  }
  async function saveFile(name, data, forceBrowser) {
    const blob = data instanceof Blob ? data : await fetch(data).then(r => r.blob());
    if (!forceBrowser) {
      const dir = (getSaveDir() || "").trim();
      if (!dirHandle && dir) { const h = await idbDir("readonly"); if (h && h.name === dir) dirHandle = h; }
      if (dir && dirHandle && dir === dirHandle.name) {
        try {
          let p = await dirHandle.queryPermission({ mode: "readwrite" });
          if (p !== "granted") {
            try { p = await dirHandle.requestPermission({ mode: "readwrite" }); } catch (qe) { }
          }
          if (p === "granted") {
            const lastDot = name.lastIndexOf(".");
            const baseName = lastDot > 0 ? name.slice(0, lastDot) : name;
            const extName = lastDot > 0 ? name.slice(lastDot) : "";
            let targetName = name, counter = 1;
            while (true) {
              try {
                await dirHandle.getFileHandle(targetName);
                targetName = `${baseName} (${counter})${extName}`;
                counter++;
              } catch (e) { break; }
            }
            const fh = await dirHandle.getFileHandle(targetName, { create: true }), wr = await fh.createWritable();
            await wr.write(blob); await wr.close();
            return { ok: true, dir: dirHandle.name, name: targetName };
          }
        } catch (e) { console.warn("dirHandle write failed:", e); dirHandle = null; }
      }
      if (dir && (!dirHandle || dir !== dirHandle.name)) {
        try {
          const r = await fetch("/__save_local", { method: "POST", headers: { "X-Save-Dir": encodeURIComponent(dir), "X-Save-Name": encodeURIComponent(name) }, body: blob });
          if (r.ok && (r.headers.get("content-type") || "").includes("application/json")) {
            const j = await r.json();
            if (j && j.ok) return { ok: true, dir: j.dir || dir, path: j.path, name: j.name || name };
          }
        } catch (e) { }
      }
    }
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true, dir: "", name };
  }
  window.APP = { getDirHandle: () => dirHandle, pickLibDir, clearLibDir, getLibDir, writeLib, readLib, libChanged, confirmBox, regMine, loadPcb: ensurePcb, state, get pins() { return pins; }, redrawBuy: renderBuy, openHome, openBuild, openPcbLab, toWiring, setTab, appRoot, drawPCB, selectBoard: id => selectBoard(id), esc, el, toast: t => toast(t), svgDataUrl, getSaveDir, setSaveDir, clearSaveDir, pickSaveDir, saveFile };
  $("#zin").onclick = () => { state.zoom = Math.min(4, state.zoom + .5); draw(); };
  $("#zout").onclick = () => { state.zoom = Math.max(1, state.zoom - .5); draw(); };
  let rw = innerWidth; addEventListener("resize", () => { if ((rw >= 600) !== (innerWidth >= 600)) draw(); rw = innerWidth; });
  $("#q").oninput = e => { state.q = e.target.value; applyDim(); };
  document.querySelectorAll("#calc input, #calc select").forEach(i => i.addEventListener("input", calc));
  // Mặt trời = sáng, mặt trăng = tối; chưa chọn thì theo hệ điều hành
  const setTheme = t => {
    document.documentElement.dataset.theme = t;
    $("#tLight").setAttribute("aria-pressed", t === "light"); $("#tDark").setAttribute("aria-pressed", t === "dark");
    try { localStorage.setItem("theme", t); } catch (e) { }
  };
  $("#tLight").onclick = () => setTheme("light"); $("#tDark").onclick = () => setTheme("dark");
  { let t = null; try { t = localStorage.getItem("theme"); } catch (e) { }
    setTheme(t || (document.documentElement.dataset.skin === "figma" ? "light" : "dark")); }
  // Chọn bộ giao diện: bật/tắt file CSS tương ứng; SVG vẽ lại để nhận font mới
  const setSkin = k => {
    $("#skin-8bit").disabled = k !== "8bit"; $("#skin-pinout").disabled = k !== "pinout" && k !== "amber"; $("#skin-amber").disabled = k !== "amber";
    document.documentElement.dataset.skin = k; $("#skin").value = k;
    try { localStorage.setItem("skin9", k); } catch (e) { }
    if (state.b) draw();
  };
  $("#skin").onchange = e => setSkin(e.target.value);
  let sk = "figma"; try { sk = localStorage.getItem("skin9") || sk; } catch (e) { }
  setSkin(sk);
  // Hỗ trợ cả link cũ "#board/chân" lẫn link mới "/board/#chân"
  const fromHash = () => {
    if (location.hash.startsWith("#build=")) { selectBoard(window.PAGE_BOARD || (state.b && state.b.id) || BOARDS[0].id); openBuild(location.hash.slice(7)); return; }
    const h = decodeURIComponent(location.hash.slice(1)), [a, b] = h.split("/");
    if (a === "home") { if (!state.b) selectBoard(window.PAGE_BOARD || BOARDS[0].id); openHome(b); return "home"; }
    if (a === "pcblab") { if (!state.b) selectBoard(window.PAGE_BOARD || BOARDS[0].id); openPcbLab(false); return "home"; }
    if (a === "pcbstudio") { if (!state.b) selectBoard(window.PAGE_BOARD || BOARDS[0].id); openPcbStudio(); return "home"; }
    if (findB(a)) return selectBoard(a, b);
    selectBoard(window.PAGE_BOARD || (state.b && state.b.id) || BOARDS[0].id, h || undefined);
  };
  addEventListener("hashchange", fromHash);
  if (fromHash() !== "home") setTab("pins");
  calc();
  // đếm 1 lượt/phiên theo nước (functions/api/hit.js), không lưu IP
  try { if (location.protocol === "https:" && !sessionStorage.getItem("pxhit")) { sessionStorage.setItem("pxhit", "1"); if (navigator.sendBeacon) navigator.sendBeacon("/api/hit"); } } catch (e) { }
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => { });
})();
