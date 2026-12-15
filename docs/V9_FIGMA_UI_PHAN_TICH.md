# Pindexio v9 – Phân tích giao diện Figma và phương án áp dụng

Ngày: 15/12/2026 · Nền: nhánh `v8` (commit `c7276f47`, tag `pre-bb-swap-board`)
Mục tiêu: bản v9 thử nghiệm, **giữ toàn bộ tính năng v8**, giao diện theo phong cách Figma, **giữ kiến trúc cũ** (HTML + JS thuần, không build, Cloudflare Pages).

---

## 1. Tóm tắt khuyến nghị

| | |
|---|---|
| **Phương án chọn** | **Skin "figma" + khung UI3** – thêm 1 skin CSS mới qua cơ chế `data-skin` sẵn có, cộng 1 lớp CSS/JS nhỏ dựng lại "khung" (thanh trên, panel trái/phải nổi, thanh công cụ dưới). Không viết lại logic. |
| **Không chọn** | Viết lại bằng React/Figma-kit (mất kiến trúc cũ, phải port ~1,3 MB JS, nhất là `pcblab.js` 9.400 dòng). |
| **Nơi làm** | Nhánh `v9` tách từ `v8`, chạy bằng `git worktree add ../pindexio-v9 v9`, cổng thử riêng (vd. `8869`). Không đụng `main`. |
| **Ước lượng** | Giai đoạn 1 (skin token) 1–2 ngày · Giai đoạn 2 (khung UI3 cho Wiring/Breadboard/PCB Maker) 3–5 ngày · Giai đoạn 3 (màu cứng trong JS, icon, tinh chỉnh) 2–4 ngày. |
| **Giới hạn pháp lý** | Bắt chước *phong cách* (bố cục, mật độ, nhịp khoảng cách) là được. **Không** sao chép logo Figma, font độc quyền `figmaSans`/`figmaMono`, bộ icon của Figma, hay ảnh/tài nguyên của figma.com. Dùng thay thế mã nguồn mở (mục 4.4). "Giống y chang" hiểu là *giống cảm giác dùng*, không phải giống từng pixel tài sản của họ. |

---

## 2. Figma có hai giao diện khác nhau – cần chọn cái nào để học

| | figma.com (trang marketing) | Trình soạn thảo Figma (UI3, trong file thiết kế) |
|---|---|---|
| Bản chất | Trang giới thiệu, cuộn dọc, chữ to | Ứng dụng công cụ: canvas + panel + thanh công cụ |
| Hợp với Pindexio? | Chỉ cho trang **Home / tài liệu / SEO** | **Rất hợp** cho Wiring, Breadboard, PCB Maker, Pinworld (cùng là "canvas có linh kiện, lớp, thuộc tính") |

→ **Khuyến nghị:** khung công cụ theo **trình soạn thảo UI3**; trang Home/Docs theo **figma.com**.

---

## 3. Phân tích chi tiết

### 3.1 figma.com (đo trực tiếp ngày 15/12/2026)

**Chữ**
| Vai trò | Font | Cỡ / dòng | Đậm | Giãn chữ |
|---|---|---|---|---|
| H1 hero | figmaSans (độc quyền) | 64 / 64 px | 400 | −1,25 px |
| Đoạn dẫn lớn | figmaSans | 30 / 36 px | 400 | −0,66 px |
| Nhãn mục (eyebrow) | figmaMono, viết thường/hoa | 14 / 18,2 px | 400 | +0,5 px, màu đen 54% |
| Thân | figmaSans | 16 / 23,2 px | 400 | – |
| Nút chính | figmaSans | 18 / 25,2 px | **330** (variable font) | −0,14 px |

Thang cỡ chữ họ khai báo: display1 72 · display2 44 · title1 36 · title2 32 · title3 24 · title4 22 · bodyXL 18 · bodyL 16 · body 14 · caption 14 px. Line-height: 1 / 1,1 / 1,2 / 1,3 / 1,4 / 1,45.

**Màu** – gần như chỉ **đen #000 và trắng #fff**, chữ phụ bằng đen độ trong 54 %, đường kẻ đen 8 % / 4 %. Màu sắc chỉ nằm trong **ảnh/khối minh hoạ**, không nằm trong giao diện.

**Hình khối** – bo góc phổ biến: `9999px` (nút viên thuốc, chip), `24px` (khối/card lớn), `8px` (nút đặc), `4px`, `2px`. Nút chính: nền đen, chữ trắng, đệm `12px 22px`. Nút phụ: viền mảnh, bo tròn hoàn toàn.

**Lưới** – nội dung tối đa 1440 px (95 rem), lề/gutter 24 px (di động 16 px), khoảng đệm khối 5 rem.

**Điều hướng** – thanh trên tối giản: logo · nút "Get started for free" đen · menu hamburger; menu xổ ra theo nhóm sản phẩm, mỗi mục có **tên + mô tả 1 dòng** + nhãn "New"/"Beta".

### 3.2 Trình soạn thảo Figma UI3 (từ hiểu biết sản phẩm, cần đối chiếu lại khi làm)

```
┌──────────────────────────────────────────────────────────────┐
│ (canvas xám nhạt / xám đậm, chiếm toàn màn hình)              │
│ ┌─────────────┐                              ┌─────────────┐ │
│ │ ☰ Tên file ▾│                              │ 👤 Share ▶  │ │
│ │ Pages       │                              │ Design|Proto│ │
│ │ Layers      │        CANVAS                │ Thuộc tính  │ │
│ │  ▸ Frame    │                              │ Position    │ │
│ │  ▸ Group    │                              │ Layout      │ │
│ │ (panel nổi, │                              │ Fill/Stroke │ │
│ │  ~240px)    │                              │ (~240px)    │ │
│ └─────────────┘                              └─────────────┘ │
│              ┌──────────────────────────────┐                │
│              │ ▶ ▢ ✎ T ○ 💬 │ ⚡AI         │  ← thanh công cụ│
│              └──────────────────────────────┘    nổi ở dưới   │
└──────────────────────────────────────────────────────────────┘
```

| Đặc điểm | Giá trị gần đúng |
|---|---|
| Panel | **Nổi** trên canvas, bo ~12–13 px, bóng đổ mềm, có thể thu gọn (`Shift+\`) |
| Font giao diện | Inter (Figma dùng Inter nhiều năm), **11 px** cho nhãn, 12–13 px tiêu đề, đậm 450–600 |
| Mật độ | Rất dày: hàng 32 px, ô nhập 24 px, icon 16/24 px |
| Màu nền panel | sáng `#ffffff` · tối `#2c2c2c`; canvas sáng `#f5f5f5`, tối `#1e1e1e` |
| Màu nhấn | xanh `#0d99ff` (chọn, focus); tím `#9747ff` cho component; xanh lá cho Dev Mode |
| Ô nhập số | Nhãn chữ cái nhỏ trong ô (X, Y, W, H), **kéo nhãn để đổi giá trị** |
| Thanh công cụ | Một dãy nút dưới đáy, mỗi nút có mũi tên ▾ mở công cụ cùng nhóm |
| Menu | Menu chính trong logo/tên file; menu chuột phải dày, có phím tắt bên phải |
| Phản hồi | Viền chọn xanh 1 px + 8 ô nắm; con trỏ cộng tác nhiều màu |

---

## 4. Pindexio v8 hiện tại – điểm tựa để đổi giao diện

### 4.1 Kiến trúc liên quan
| Thành phần | File | Ghi chú cho v9 |
|---|---|---|
| Khung trang | `index.html` (19 KB) | `header.appbar` → `.brand`, `#modeBar`, `nav.tabbar`; `.layout` → `.stage.card` + `aside.detail.card` |
| Skin | `css/pinout.css`, `retro.css`, `amber.css` + `<select id="skin">` | **Đã có cơ chế đổi skin**: `html[data-skin]` + bật/tắt `<link id="skin-*">` (`js/app.js` ~dòng 833–848) |
| Sáng/tối | `html[data-theme="dark"]` | giữ nguyên, skin Figma cần cả 2 bộ màu |
| CSS chung | `css/app.css` 72 KB (`--bg`, `--accent`, `--sans`, `--mono`, `--r`…) | biến CSS có sẵn → đổi token là đổi được nhiều |
| PCB Maker | `css/pcblab.css` 90 KB, `css/pcb-ui2.css`, `css/pcb-studio.css`; `js/pcblab.js` 908 KB | đã có biến thể `?ui=ui2 / studio` → **tiền lệ** cho một biến thể `?ui=figma` |
| Wiring/Breadboard | `js/build.js`, `js/breadboard.js` | thanh công cụ + danh sách linh kiện bên trái |

### 4.2 Rào cản
1. **Màu cứng trong JS**: `pcblab.js` ~171 mã màu hex, `build.js` ~25. Một phần là màu *điện* (dây nguồn đỏ, GND, lớp đồng) – **phải giữ** vì mang nghĩa; phần còn lại (nền, chữ, viền panel) cần chuyển sang `var(--…)`.
2. **HTML sinh bằng `innerHTML`** (pcblab 128 chỗ) – lớp class đã có, nên đổi bằng CSS được; chỉ dời vị trí (panel nổi) mới cần sửa JS.
3. **Bố cục dạng "card"** (`.card`, bo 14 px, có shadow) khác UI3 (panel nổi sát mép, phẳng).
4. **Di động**: UI3 là ứng dụng desktop; Pindexio có lượng người dùng điện thoại → panel nổi phải chuyển thành bottom-sheet dưới 768 px (đã có `.grab` trên `#detail`, dùng tiếp).

### 4.3 Ánh xạ khái niệm Figma → Pindexio
| Figma | Pindexio v9 |
|---|---|
| Panel trái: Pages | Chế độ: Sơ đồ chân · Nối dây · Breadboard · PCB Maker · Module PCB |
| Panel trái: Layers | Danh sách linh kiện đã đặt + dây/mạng (net) |
| Panel trái: Assets | Thư viện linh kiện (29 module, Pinworld, "Linh kiện của tôi") |
| Panel phải: Design | Thuộc tính chân/linh kiện đang chọn (`#detail`, panel Properties của pcblab) |
| Panel phải: Prototype | Kiểm PCB / DRC / BOM |
| Panel phải: Dev Mode | Mã `#define`, Export Gerber, sketch Arduino |
| Thanh công cụ dưới | Auto Wire, Arrange, Xoay, Lật, Line/Trim/Fillet, Dim, Autoroute |
| Menu tên file ▾ | Export, Template, Lưu/Mở `.pdi`, Cài đặt |
| Nút Share (phải trên) | Kết nối AI từ xa (`?ai=`), xuất link `#build=` |
| Thanh zoom góc phải | `.zoom` hiện có |

### 4.4 Tài nguyên thay thế hợp lệ
| Thay cho | Dùng |
|---|---|
| figmaSans | **Inter** (OFL) – variable, có dấu tiếng Việt đầy đủ, có italic thật (tránh lỗi dấu italic giả) |
| figmaMono | **JetBrains Mono** hoặc giữ **IBM Plex Mono** đang dùng |
| Icon Figma | **Lucide** (ISC) hoặc Phosphor – SVG sprite tự host, không cần build |
| Logo | Giữ logo PINDEX |

---

## 5. Các phương án

| | A. Chỉ thêm skin CSS | **B. Skin + khung UI3 (khuyến nghị)** | C. Viết lại (React + kit) |
|---|---|---|---|
| Việc làm | `css/figma.css`, thêm `<option value="figma">` | A + `css/figma-shell.css` + `js/figma-shell.js` (~300–500 dòng) dời panel thành nổi, thêm thanh công cụ dưới, tab Layers/Assets | Viết lại toàn bộ UI |
| Giống Figma | ~50 % (màu, chữ, bo góc) | ~85–90 % (cả bố cục và cách dùng) | ~95 % |
| Rủi ro mất tính năng | Rất thấp | Thấp – logic giữ nguyên, chỉ dời DOM | **Cao** |
| Kiến trúc cũ | Giữ | Giữ (thêm 2–3 file, tải theo skin) | Mất |
| Quay lại v8 | Đổi skin | Đổi skin / `?ui=` | Không |
| Thời gian | 1–2 ngày | 6–11 ngày | Vài tuần–tháng |

**Vì sao B:** Pindexio đã có sẵn hai "khớp nối" là `data-skin` và `?ui=`. B chỉ cắm thêm vào hai khớp đó, nên v8 vẫn chạy song song và bộ kiểm `tools/test-mcp.js` vẫn dùng được để chứng minh không mất tính năng.

---

## 6. Kế hoạch triển khai (phương án B)

### Giai đoạn 0 – Chuẩn bị (½ ngày)
- `git switch -c v9 v8` → `git worktree add ../pindexio-v9 v9`.
- Chụp ảnh mốc mọi tab ở v8 (sáng/tối, desktop/điện thoại) để so sau.
- Chạy `node tools/test-mcp.js` lấy kết quả gốc.

### Giai đoạn 1 – Token "figma" (1–2 ngày)
`css/figma.css`, kích hoạt bằng `html[data-skin="figma"]`:
```css
html[data-skin="figma"] {
  --sans: "Inter", system-ui, sans-serif;  --mono: "JetBrains Mono", "IBM Plex Mono", monospace;
  --bg: #f5f5f5;   --surface: #ffffff;  --fg: #1e1e1e;  --fg-2: rgba(0,0,0,.54);
  --line: rgba(0,0,0,.08);  --accent: #0d99ff;  --accent-2: #9747ff;
  --r: 8px;  --r-panel: 13px;  --r-pill: 9999px;
  --fs-ui: 11px;  --fs-ui-title: 12px;  --row: 32px;  --input: 24px;
  --shadow-panel: 0 2px 8px rgba(0,0,0,.08), 0 0 0 .5px rgba(0,0,0,.12);
}
html[data-skin="figma"][data-theme="dark"] {
  --bg: #1e1e1e;  --surface: #2c2c2c;  --fg: #ffffff;  --fg-2: rgba(255,255,255,.6);
  --line: rgba(255,255,255,.1);
}
```
- Nút chính: đen/trắng đặc, bo 8 px; nút phụ và chip: viên thuốc viền mảnh (theo figma.com).
- Giữ nguyên màu mang nghĩa: `--c-power`, `--c-usb`, `--c-gpio`, màu lớp đồng/silk.

### Giai đoạn 2 – Khung UI3 (3–5 ngày)
`js/figma-shell.js` chỉ tải khi `data-skin="figma"`:
1. Ẩn `header.appbar` cũ, dựng **panel trái nổi**: hàng trên (logo ▾ menu + tên board), tab *Chế độ / Lớp / Thư viện* → dời (`appendChild`) các khối có sẵn vào đây, không tạo bản sao.
2. **Panel phải nổi**: dời `#detail` / panel Properties của pcblab; thêm tab *Thiết kế · Kiểm tra · Mã*.
3. **Thanh công cụ dưới**: dời các nút của `.toolbar` (Auto Wire, Arrange, Xoay, Lật…) và toolbar pcblab vào một dãy nổi, nhóm bằng nút ▾.
4. Phím tắt kiểu Figma: `Shift+\` ẩn/hiện panel, `Shift+1` vừa khung, `V` chọn, `H` kéo canvas.
5. Ô nhập số: nhãn X/Y/W/H kéo được (scrub) cho kích thước bo và toạ độ linh kiện.
6. Dưới 768 px: panel → bottom-sheet, thanh công cụ dưới cuộn ngang.

Nguyên tắc: **chỉ dời node, không đổi id/class** mà `app.js`, `build.js`, `pcblab.js` đang tìm, để mọi `onclick` cũ vẫn chạy.

### Giai đoạn 3 – Làm sạch (2–4 ngày)
- Chuyển màu *giao diện* cứng trong `pcblab.js`/`build.js` sang `var(--…)` (script node thay chuỗi đúng 1 lần, `node --check`, giữ CRLF – theo quy ước trong `PROJECT.md`).
- Thay emoji icon (🧠 🧩 ⭐ 🔩) bằng sprite Lucide khi ở skin figma.
- Trang Home/Docs: áp nhịp figma.com (H1 64 px, nhãn mono, nút viên thuốc, khối bo 24 px).

### Giai đoạn 4 – Kiểm và quyết định
- `node tools/test-mcp.js` phải đạt như v8.
- So ảnh mốc từng tab; thử tiếng Việt có dấu ở 11 px (Inter đọc rõ, nhưng nên tăng lên 12 px cho nhãn tiếng Việt nếu thấy dấu bị dính).
- Cho chạy song song: v8 mặc định, v9 qua skin "Figma" hoặc `?ui=figma` → thu phản hồi rồi mới quyết định đưa lên mặc định.

---

## 7. Danh sách kiểm "không mất tính năng"
Sơ đồ chân (mọi board, OEM, sch) · bộ lọc chip · spec/datasheet/buy · Tính toán · Tài liệu · Pinworld · Nối dây (Auto Wire, Arrange, Style, Xoay, Lật, Dãn dây, Đồng bộ, Kiểm PCB, Reset, Export) · Breadboard (1–3 tấm, đổi board chính, bật/tắt cụm màn hình) · PCB Maker (footprint, DRC, autoroute A*, Gerber, Line/Trim/Fillet, Dim, Template, lưu khối PCB) · Module PCB · MCP/AI từ xa · i18n VI/EN · sáng/tối · 4 skin cũ · PWA (`sw.js`) · admin.

## 8. Rủi ro
| Rủi ro | Giảm thiểu |
|---|---|
| Dời DOM làm hỏng code tìm theo vị trí cha (`closest`, `parentNode`) | grep `closest(`/`parentNode` trước; thử từng tab sau mỗi bước |
| 11 px quá nhỏ cho dấu tiếng Việt | token `--fs-ui` riêng, mặc định 12 px khi `lang="vi"` |
| `sw.js` lưu cache file cũ | tăng `?v=` bằng `tools/build-seo.js` như quy trình hiện tại |
| Giống "y chang" dễ vượt ranh giới thương hiệu | không dùng logo/font/icon/ảnh của Figma; tên skin để là "Canvas" hoặc "Figma-style" nội bộ |

## 9. Việc tiếp theo đề xuất
1. Tạo nhánh + worktree `v9`.
2. Làm Giai đoạn 1 (skin token), chụp ảnh so với v8.
3. Làm mẫu khung UI3 cho **một** chế độ (Breadboard) để duyệt cảm giác trước khi áp cho PCB Maker.
