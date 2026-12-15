// Ghép bản dịch es / ja / zh: tools/i18n/strings.json (câu tiếng Anh, sinh bởi i18n-extract.js)
// + tools/i18n/<l>.txt (mỗi dòng 1 bản dịch, đúng thứ tự) → js/i18n-<l>.js. Báo lỗi nếu số dòng lệch.
// Thêm câu mới: chạy lại i18n-extract.js > tools/i18n/strings.json, chèn bản dịch đúng vị trí trong 3 file .txt.
const fs = require("fs");
const keys = JSON.parse(fs.readFileSync("tools/i18n/strings.json", "utf8"));
let bad = 0;
for (const l of ["es", "ja", "zh"]) {
  const f = `tools/i18n/${l}.txt`; if (!fs.existsSync(f)) { console.error("thiếu " + f); bad++; continue; }
  const lines = fs.readFileSync(f, "utf8").replace(/\r/g, "").replace(/\n$/, "").split("\n");
  if (lines.length !== keys.length) { console.error(`${l}: ${lines.length} dòng, cần ${keys.length}`); bad++; continue; }
  const d = {}; keys.forEach((k, i) => { const v = lines[i].trim(); if (v && v !== k) d[k] = v; });
  // nội dung kỹ thuật board / linh kiện: data_en.txt ↔ data_<l>.txt (cùng thứ tự)
  const fe = "tools/i18n/data_en.txt", fl = `tools/i18n/data_${l}.txt`;
  if (fs.existsSync(fe) && fs.existsSync(fl)) {
    const rd = x => fs.readFileSync(x, "utf8").replace(/\r/g, "").replace(/\n$/, "").split("\n").map(s => s.replace(/\\n/g, "\n"));
    const E = rd(fe), X = rd(fl);
    if (E.length !== X.length) { console.error(`${fl}: ${X.length} dòng, cần ${E.length}`); bad++; }
    else E.forEach((k, i) => { const v = X[i].trim(); if (v && v !== k.trim()) d[k.trim()] = v; });
  }
  // kiểm thẻ HTML giữ nguyên số lượng
  keys.forEach((k, i) => { const a = (k.match(/<[^>]+>/g) || []).length, b = (lines[i].match(/<[^>]+>/g) || []).length; if (a !== b) { console.error(`${l} #${i}: số thẻ HTML lệch (${a} ≠ ${b})`); bad++; } });
  fs.writeFileSync(`js/i18n-${l}.js`, `/* Pindexio · bản dịch ${l} (sinh bởi tools/i18n-build.js, đừng sửa tay: sửa tools/i18n/${l}.txt) – khoá là câu tiếng Anh */\n(window.I18N_X = window.I18N_X || {}).${l} = ${JSON.stringify(d)};\n`);
  console.log(`${l}: ${Object.keys(d).length} câu → js/i18n-${l}.js`);
}
process.exit(bad ? 1 : 0);
