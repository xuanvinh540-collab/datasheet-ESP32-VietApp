#!/usr/bin/env node
/* Chạy bộ thử 5 mạch qua cầu nối agent cục bộ, in bảng để so với mốc trong README.md.
   1) python tools/serve.py . 8862   2) mở http://localhost:8862/#pcblab   3) node tools/bench5/run.js [cổng] [p1,p3]
   Bo đang mở trong tab sẽ bị thay: lưu bo của bạn trước. */
const fs = require("fs"), path = require("path");
const PORT = +(process.argv[2] || 8862), ONLY = (process.argv[3] || "p1,p2,p3,p4,p5").split(",");
const ex = async (action, args = {}, wait = 300) => {
  const r = await fetch(`http://localhost:${PORT}/__agent_exec`, { method: "POST", body: JSON.stringify({ action, args, wait }) });
  const j = await r.json(); if (j.error === "timeout_waiting_browser") throw new Error("Không có tab PCB Maker ở localhost:" + PORT); return j;
};
(async () => {
  const rows = [];
  const I2 = { VM: 2, "MA+": 1, "MA-": 1, "MB+": 1, "MB-": 1 };   // dòng của xe robot p2
  for (const p of ONLY) {
    let args = JSON.parse(fs.readFileSync(path.join(__dirname, p.replace(/[a-z]+$/, "") + ".json"), "utf8"));
    if (p === "p2") args.currents_check = I2;
    if (p === "p2i") { delete args.net_widths; args.currents = I2; }   // B2: chỉ khai dòng, app tự tính độ rộng
    if (/s$/.test(p)) args.pin_swap = true;   // đợt 6: tự đổi chân GPIO
    if (p === "p4n") for (const q of args.parts) for (const k in q.nets || {}) if (/^NC_/.test(q.nets[k])) q.nets[k] = null;   // B1: null thay NC_
    await ex("clear_board", { reset_widths: true });
    const t0 = Date.now(), r = await ex("build_from_netlist", { keep_host: false, ...args }), s = (Date.now() - t0) / 1000;
    const d = r.data || {};
    let cur = ""; if (args.currents_check || args.currents) { const c = await ex("check_current", { currents: args.currents_check || args.currents });cur = c.ok ? ((c.data.nets || []).filter(n => !n.ok).map(n => n.net).join(" ") || "đạt") : "?"; }
    rows.push(r.ok ? `${p}  ${d.board ? d.board.w + "×" + d.board.h : "?"} mm · ${d.jumpers ?? "?"} dây nhảy · DRC ${d.drcCount} · chưa nối ${d.unroutedCount} · đảo GND ${d.gndIslands ?? "?"}${cur ? " · dòng " + cur : ""}${d.pinMap ? " · đổi " + d.pinMap.length + " chân" + (d.pinTried ? " (thử " + d.pinTried + ", bỏ)" : "") : ""} · ${s.toFixed(0)} s`
      : `${p}  LỖI ${r.error} ${r.hint || ""}`);
    console.log(rows[rows.length - 1]);
  }
})().catch(e => { console.error("LỖI:", e.message); process.exit(2); });
