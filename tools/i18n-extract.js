// Trích mọi câu tiếng Anh của giao diện (để dịch sang es/ja/zh): giá trị từ điển EN (i18n.js) + đối số tiếng Anh của L()/T()/en?:
// node tools/i18n-extract.js > strings.json
const fs = require("fs");
const out = new Set();
const lit = `("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`[^\`$]*\`)`;
const unq = s => { try { return s[0] === "`" ? s.slice(1, -1) : JSON.parse(s[0] === "'" ? '"' + s.slice(1, -1).replace(/\\'/g, "'").replace(/"/g, '\\"') + '"' : s); } catch (e) { return null; } };
const add = s => { if (s == null) return; s = s.trim(); if (s.length < 2 || !/[A-Za-z]{2}/.test(s) || /^(https?:|\/|#|[\w-]+\.(js|css|png))/.test(s)) return; out.add(s); };
// 1) từ điển EN của i18n.js
const i18n = fs.readFileSync("js/i18n.js", "utf8"); const blk = i18n.slice(i18n.indexOf("const EN = {"), i18n.indexOf("\n  };", i18n.indexOf("const EN = {")));
for (const m of blk.matchAll(new RegExp(lit + "\\s*:\\s*" + lit, "g"))) add(unq(m[2]));
// 2) L("vi", "en") / T("vi", "en") / en ? "en" : "vi"
const files = ["js/pcblab.js", "js/pinworld.js", "js/figma-shell.js", "js/figma-tools.js", "js/app.js", "js/home.js", "js/feedback.js", "js/bom.js", "js/build.js", "js/pl-shortlabels.js", "js/pl-siderz.js", "js/pl-touch.js", "js/breadboard.js"];
for (const f of files) {
  if (!fs.existsSync(f)) continue; const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(new RegExp("\\b[LT]\\(\\s*" + lit + "\\s*,\\s*" + lit + "\\s*\\)", "g"))) add(unq(m[2]));
  for (const m of s.matchAll(new RegExp("\\b(?:en|EN\\(\\)|en\\(\\)|isEn)\\s*\\?\\s*" + lit + "\\s*:\\s*" + lit, "g"))) add(unq(m[1]));
}
const arr = [...out].sort();
process.stdout.write(JSON.stringify(arr, null, 0));
console.error(arr.length + " câu, " + arr.join("").length + " ký tự");
