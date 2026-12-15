// Nội dung kỹ thuật của board / linh kiện (thông số, ghi chú chân, linh kiện tham khảo) còn thiếu bản dịch:
//   tools/i18n/data_vi.json  (câu tiếng Việt, sinh bởi tools/i18n-data-extract.py)
//   tools/i18n/data_en.txt   (tiếng Anh, mỗi dòng 1 câu, đúng thứ tự; xuống dòng trong câu viết là \n)
// → ghi vào js/i18n-data.js (khối giữa 2 dấu <data-x>) dạng Object.assign(window.EN_DATA, {...}).
// Bản es / ja / zh của các câu tiếng Anh này: tools/i18n/data_<l>.txt, được tools/i18n-build.js gộp vào js/i18n-<l>.js.
const fs = require("fs");
const vi = JSON.parse(fs.readFileSync("tools/i18n/data_vi.json", "utf8"));
const en = fs.readFileSync("tools/i18n/data_en.txt", "utf8").replace(/\r/g, "").replace(/\n$/, "").split("\n").map(s => s.replace(/\\n/g, "\n"));
if (vi.length !== en.length) { console.error(`data_en.txt: ${en.length} dòng, cần ${vi.length}`); process.exit(1); }
const d = {}; vi.forEach((k, i) => { if (en[i].trim()) d[k] = en[i]; });
const f = "js/i18n-data.js", A = "/* <data-x> */", B = "/* </data-x> */";
let s = fs.readFileSync(f, "utf8");
const i0 = s.indexOf(A), i1 = s.indexOf(B);
const block = `${A}\n// sinh bởi tools/i18n-data-build.js – sửa tools/i18n/data_en.txt\nObject.assign(window.EN_DATA, ${JSON.stringify(d, null, 0).replace(/","/g, '",\n"')});\n${B}`;
s = i0 >= 0 && i1 > i0 ? s.slice(0, i0) + block + s.slice(i1 + B.length) : s.replace(/\s*$/, "\n") + block + "\n";
fs.writeFileSync(f, s);
console.log(`EN_DATA + ${Object.keys(d).length} câu → ${f}`);
