#!/usr/bin/env python
"""So nút / ô nhập của bản đang thử với bản deploy (bài kiểm hồi quy giao diện, v9 sóng 1.4).

Cách chạy:
  1) python tools/serve.py . 8869
  2) python tools/ui-compare.py [cổng=8869] [url_gốc=https://pindexio.com]

Quét từng không gian (Tra cứu, Wiring, Breadboard, PCB, PCB mở rộng, Pinworld, Tính toán, Tài liệu)
bằng tools/ui-scan.js trên Edge ẩn (Playwright), rồi in:
  MẤT  : có ở bản gốc, bản thử không có trong DOM
  ẨN   : bản gốc hiện, bản thử ẩn và KHÔNG có trong danh sách MOVED (đã chuyển chỗ có chủ ý)
Thoát mã 1 nếu có MẤT hoặc ẨN.
Giá trị quét: 1 hiện, 0 ẩn, 2 trong tab khác của panel phải, 3 dồn vào nút ⋯ (đều tính là tới được).
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8869"
BASE = sys.argv[2] if len(sys.argv) > 2 else "https://pindexio.com"
SCAN = (pathlib.Path(__file__).parent / "ui-scan.js").read_text(encoding="utf-8")

# Điều khiển cố ý chuyển chỗ trong skin Figma: khoá (theo ui-scan.js) -> nơi mới
MOVED = {
    "tab:": "thanh không gian ② / menu chính ①",
    "#langSw": "menu chính → Tiếng Việt / English", "VI": "menu chính", "EN": "menu chính",
    "#tLight": "menu chính → Giao diện sáng/tối", "#tDark": "menu chính → Giao diện sáng/tối",
    "#skin": "menu chính → Kiểu giao diện", "#fbFab": "nút ? → Góp ý",
    "⬇ Ảnh PNG": "nút Chia sẻ", "⬇ File .json": "nút Chia sẻ", "🔗 Link": "nút Chia sẻ", "⬆ Mở .json": "menu chính → Tệp",
    "#bpng": "nút Chia sẻ → Ảnh PNG", "#bmwire": "thanh không gian (03)", "#bbtog": "thanh không gian (04)", "#bmpcb": "thanh không gian (05a)",
    "m:": "thanh không gian ②", "#modeBar": "thanh không gian ②",
    "Ảnh PNG": "nút Chia sẻ", "File .json": "nút Chia sẻ", "Link": "nút Chia sẻ", "Mở .json": "menu chính → Tệp",
    "mode:": "thanh không gian ②", "PCB Maker beta": "thanh không gian (05a)",
    "#plExport": "menu File của PCB / nút Chia sẻ", "#plHelpBtn": "menu File của PCB", "#plMore": "chỉ hiện khi thanh thiếu chỗ", "#plFull": "thanh trên → nút toàn màn hình (#fxFull)",
    "Tiếng Việt": "menu chính", "English": "menu chính",
    "#viewWire": "thanh không gian (03)", "#viewPcbLab": "thanh không gian (05a)", "#viewPcbStudio": "thanh không gian (05b)",
    "⤴ Chia sẻ board này": "nút Chia sẻ → Chia sẻ board này",
    "Cắm thêm board vào cùng mạch": "bỏ theo yêu cầu chủ dự án (Breadboard đổi board chính)",
}
def moved(k):
    return next((v for p, v in MOVED.items() if k == p or (p.endswith(":") and k.startswith(p))), None)

def scan(url):
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        pg = b.new_page(viewport={"width": 1440, "height": 900})
        # v9 mặc định tiếng Anh: ép tiếng Việt để so khớp nhãn với bản gốc
        pg.add_init_script("try{localStorage.setItem('lang','vi')}catch(e){}")
        pg.goto(url, wait_until="networkidle"); pg.wait_for_timeout(1500)
        r = pg.evaluate(SCAN); b.close(); return r

base, test = scan(BASE + "/"), scan(f"http://localhost:{PORT}/")
lost = hid = mv = 0
for ws, items in base.items():
    t = test.get(ws, {})
    for k, v in items.items():
        if not v: continue                       # bản gốc cũng ẩn → bỏ qua
        if k not in t:
            m = moved(k)
            if m: mv += 1; continue
            print(f"MẤT  [{ws}] {k}"); lost += 1
        elif t[k] in (2, 3):
            mv += 1                              # trong tab panel phải / trong nút ⋯: vẫn tới được
        elif not t[k]:
            m = moved(k)
            if m: mv += 1; continue
            print(f"ẨN   [{ws}] {k}"); hid += 1
new = sum(1 for ws, items in test.items() for k, v in items.items() if v and k not in base.get(ws, {}))
print(f"— gốc {sum(len(x) for x in base.values())} điều khiển · mất {lost} · ẩn {hid} · chuyển chỗ có chủ ý {mv} · mới ở bản thử {new}")
sys.exit(1 if lost or hid else 0)
