#!/usr/bin/env node
/* Kiểm thử nhanh PCB Maker qua cầu nối agent cục bộ (không cần GPU, ~1 phút).
   Cách chạy:
     1) python tools/serve.py . 8862
     2) mở http://localhost:8862/#pcblab trong trình duyệt (để tab mở)
     3) node tools/test-mcp.js [cổng=8862]
   Thoát mã 1 nếu có ca hỏng. Mỗi ca in 1 dòng: OK/FAIL, tên, số liệu. */
const fs = require("fs"), path = require("path");
const PORT = +(process.argv[2] || 8862), ROOT = path.join(__dirname, "..");
const ex = async (action, args = {}, wait = 120) => {
  const r = await fetch(`http://localhost:${PORT}/__agent_exec`, { method: "POST", body: JSON.stringify({ action, args, wait }) });
  const j = await r.json(); if (j.error === "timeout_waiting_browser") throw new Error("Không có tab PCB Maker nào mở ở localhost:" + PORT);
  return j;
};
const res = []; let fail = 0;
const check = (name, ok, info) => { res.push(`${ok ? "OK  " : "FAIL"} ${name}${info ? "  " + info : ""}`); if (!ok) fail++; };

(async () => {
  const t0 = Date.now();
  // 1) mọi template mở được, không lỗi DRC, không mạng chưa nối
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "templates/index.json"), "utf8"));
  for (const t of idx.templates || idx) {
    const f = path.join(ROOT, "templates", (t.file || t.id + ".pdi"));
    if (!fs.existsSync(f)) { check("template " + t.id, false, "thiếu file"); continue; }
    const r = await ex("load_pdi", { doc: JSON.parse(fs.readFileSync(f, "utf8")) });
    const d = r.data || {};
    check("template " + t.id, r.ok && !d.unroutedCount && !d.drcCount, r.ok ? `linh kiện ${d.comps}, chưa nối ${d.unroutedCount || 0}, DRC ${d.drcCount || 0}, dây nhảy ${d.jumpers ?? "?"}` : r.error);
  }
  // 1b) DRC vẫn bắt lỗi thật: dây khác mạng chạy sát (không chạm) mép chân SOIC chữ nhật phải bị báo "sát chân"
  await ex("load_pdi", { doc: JSON.parse(fs.readFileSync(path.join(ROOT, "templates/soic8-breakout.pdi"), "utf8")) });
  { const t = await ex("add_trace", { net: "GND", pts: [[12, 14.6], [18, 14.6]] }); const d = (await ex("get_drc")).data || {};
    check("DRC bắt dây đè chân SMD", t.ok && d.count > 0, t.ok ? `lỗi ${d.count}` : t.error); }
  // 2) tên chân / board / mạng dễ dãi (v7)
  const s3 = JSON.parse(fs.readFileSync(path.join(ROOT, "templates/esp32s3-wireless-modules.pdi"), "utf8")); s3.data.mcu = "s3";
  let r = await ex("load_pdi", { doc: s3 }); check("board bí danh 's3'", r.ok, r.error || "");
  r = await ex("build_from_netlist", { parts: [{ fp: "button", ref: "SW1", nets: { SIG: "BTN_A", GND: "GND" } }, { fp: "button", ref: "SW2", nets: { SIG: "GPIO4", GND: "GND" } }, { fp: "button", ref: "SW3", nets: { SIG: "FOO", GND: "GND" } }, { fp: "ili9341", ref: "LCD1", nets: { VCC: "3V3", GND: "GND", cs: "gpio10" } }], net_alias: { BTN_A: "IO5" }, board: { w: 80, h: 60 }, time_limit: 8 }, 180);
  const st = (await ex("get_state")).data || {}, C = id => (st.comps || []).find(c => c.id === id) || {};
  check("net_alias BTN_A→IO5", (C("SW1").nets || {}).SIG === "IO5");
  check("GPIO4→IO4", (C("SW2").nets || {}).SIG === "IO4");
  check("chân cs/gpio10 → CS/IO10", (C("LCD1").nets || {}).CS === "IO10");
  check("ILI9341 không tự nối chân không khai", !Object.keys(C("LCD1").nets || {}).some(k => /^T_|^SD_/.test(k)));
  check("singlePinNets báo FOO", r.ok && (r.data.singlePinNets || []).includes("FOO"), JSON.stringify(r.data && r.data.singlePinNets));
  check("build_from_netlist chạy được", r.ok && !(r.data.partErrors || []).length, r.ok ? `chưa nối ${r.data.unroutedCount}, DRC ${r.data.drcCount}` : r.error);
  r = await ex("add_part", { fp: "MY:khong-co" }); check("MY: báo rõ lý do", !r.ok && /tự tạo/.test(r.hint || ""));
  // 3) xoá Pad đơn giữ đường đồng
  await ex("load_pdi", { doc: s3 });
  const n0 = (await ex("get_geometry")).data.traces.length, a = await ex("add_part", { fp: "pinHdr_1", x: 20, y: 20, nets: { 1: "GND" } });
  await ex("remove_part", { id: a.data && a.data.id }); const n1 = (await ex("get_geometry")).data.traces.length;
  check("xoá Pad đơn giữ dây", n0 === n1, `${n0} → ${n1}`);
  console.log(res.join("\n") + `\n— ${res.length - fail}/${res.length} đạt, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error("LỖI:", e.message); process.exit(2); });
