// Kiểm truy cập nhanh (thay Lighthouse khi máy không có): dán vào console hoặc gọi qua Playwright.
// Trả về: phần tử tương tác thiếu tên, ảnh thiếu alt, chữ tương phản thấp (< 4.5:1, chữ lớn < 3:1).
(() => {
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(e); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 && !e.closest("[hidden],[aria-hidden=true]"); };
  const where = e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : "")) + (e.parentElement && e.parentElement.id ? " in #" + e.parentElement.id : "");
  const name = e => (e.getAttribute("aria-label") || e.getAttribute("title") || e.getAttribute("aria-labelledby") && (document.getElementById(e.getAttribute("aria-labelledby")) || {}).textContent || e.textContent || e.value || e.placeholder || (e.labels && e.labels[0] && e.labels[0].textContent) || (e.querySelector("img[alt]") || {}).alt || "").trim();
  const noName = [...document.querySelectorAll("button, a[href], [role=button], input:not([type=hidden]), select, textarea")].filter(vis).filter(e => !name(e)).map(where);
  const noAlt = [...document.querySelectorAll("img")].filter(vis).filter(e => !e.hasAttribute("alt")).map(where);
  const rgb = s => { const m = (s.match(/[\d.]+/g) || []).map(Number); if (!m.length) return [0, 0, 0, 0]; if (/^color\(srgb/.test(s)) return [m[0] * 255, m[1] * 255, m[2] * 255, m.length > 3 ? m[3] : 1]; return m; };
  const lum = ([r, g, b]) => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const bg = e => { let c = [255, 255, 255]; const stack = []; for (let x = e; x; x = x.parentElement) { const v = rgb(getComputedStyle(x).backgroundColor); if (v[3] === undefined || v[3] > 0) { stack.push(v); if (v[3] === undefined || v[3] >= 1) break; } if (getComputedStyle(x).backgroundImage !== "none") return null; } if (!stack.length) return c; c = stack.pop().slice(0, 3); while (stack.length) { const v = stack.pop(), a = v[3] === undefined ? 1 : v[3]; c = c.map((k, i) => k * (1 - a) + v[i] * a); } return c; };
  const low = []; const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim().length > 1 ? 1 : 2 });
  for (let n; (n = walker.nextNode());) {
    const e = n.parentElement; if (!e || seen.has(e) || !vis(e) || e.closest("svg")) continue; seen.add(e);
    const s = getComputedStyle(e), fg = rgb(s.color), b = bg(e); if (!b) continue;
    const a = fg[3] === undefined ? 1 : fg[3], f = fg.slice(0, 3).map((k, i) => k * a + b[i] * (1 - a));
    const L1 = lum(f), L2 = lum(b), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700);
    if (cr < (big ? 3 : 4.5)) low.push(where(e) + " “" + n.textContent.trim().slice(0, 24) + "” " + cr.toFixed(2));
  }
  return { noName, noAlt, low: low.slice(0, 60), lowCount: low.length };
})()
