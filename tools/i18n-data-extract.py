#!/usr/bin/env python
"""Tìm câu tiếng Việt trong dữ liệu board / linh kiện (SPECS, BOARDS, LEARN, PIN_DOC, MODULES, MOD_CATS)
mà lớp dịch hiện tại chưa ra được tiếng Anh. Ghi ra tools/i18n/data_vi.json (danh sách, giữ thứ tự).

Cách chạy: python tools/serve.py . 8869  rồi  python tools/i18n-data-extract.py [cổng=8869]
Sau đó viết bản dịch tiếng Anh vào tools/i18n/data_en.txt (mỗi dòng 1 câu, đúng thứ tự) và chạy
node tools/i18n-data-build.js."""
import json, sys, pathlib
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8869"
OUT = pathlib.Path(__file__).parent / "i18n" / "data_vi.json"
JS = r"""async () => {
  await window.setLang('en');
  const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i, seg = new Set();
  const walk = v => {
    if (typeof v === 'string') { const d = document.createElement('div'); d.innerHTML = v; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t && VI.test(t)) seg.add(t); } }
    else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  for (const K of ['SPECS', 'BOARDS', 'LEARN', 'PIN_DOC', 'MODULES', 'MOD_CATS']) walk(window[K]);
  return [...seg].filter(t => { const e = trEN(t); return e === t || VI.test(e); });
}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = b.new_page()
    pg.goto(f"http://localhost:{PORT}/", wait_until="networkidle"); pg.wait_for_timeout(1500)
    miss = pg.evaluate(JS); b.close()
OUT.write_text(json.dumps(miss, ensure_ascii=False, indent=0), encoding="utf-8")
print(f"{len(miss)} câu chưa dịch → {OUT}")
