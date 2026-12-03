// CI: mở PCB Maker trong Chromium ẩn để tools/test-mcp.js có tab nhận lệnh. Chạy: node tools/ci-browser.js [cổng]
const { chromium } = require("playwright");
const PORT = +(process.argv[2] || 8862);
(async () => {
  const b = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push(String(e))); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto(`http://localhost:${PORT}/#pcblab`, { waitUntil: "load" });
  await p.waitForSelector("#plSvg", { timeout: 60000 });
  console.log("tab PCB Maker sẵn sàng");
  process.on("SIGTERM", async () => { console.log("lỗi console:", errs.length ? errs.slice(0, 10).join("\n") : "không"); await b.close(); process.exit(0); });
  setInterval(() => { }, 1 << 30);
})().catch(e => { console.error(e); process.exit(1); });
