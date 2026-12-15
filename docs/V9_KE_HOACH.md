# Pindexio v9 – Kế hoạch phát triển (Figma là kim chỉ nam)

Ngày lập: 15/12/2026 · Nền: nhánh `v8` (tag `pre-bb-swap-board`) · Nhánh làm việc: `v9`, thư mục `W:\AI\Pindexio\pindexio-v9_figmastyle` (clone riêng)
Đọc kèm: `docs/V9_FIGMA_UI_PHAN_TICH.md` (phân tích + phương án B), canvas mockup "Pindexio v9 – Mockup giao diện kiểu Figma".

---

## 0. Nguyên tắc

1. **Figma là kim chỉ nam** cho kiến trúc thông tin và UI/UX: khi phân vân, hỏi "Figma làm việc tương đương thế nào?" rồi mới quyết.
2. **Không mất tính năng v8.** Mọi giai đoạn kết thúc bằng `node tools/test-mcp.js` đạt như v8 và danh sách kiểm ở mục 6.
3. **Giữ kiến trúc cũ:** HTML + JS thuần, không build, skin qua `data-skin="figma"`, khung qua `js/figma-shell.js`. Chỉ dời node, không đổi id/class mà code cũ tìm.
4. **Không chép tài sản Figma:** logo, font figmaSans/figmaMono, bộ icon, ảnh. Dùng Inter, JetBrains Mono, Lucide.
5. **Mỗi giai đoạn = 1 vòng tự vấn UX** (mục 2) trước khi code và sau khi code.

---

## 1. Kiến trúc đích (chốt từ canvas v2)

### 1.1 Sáu không gian làm việc theo mục đích
| # | Tab | Câu hỏi người dùng | Vào → Ra | Tương đương Figma |
|---|---|---|---|---|
| 01 | Tra cứu | Board này có gì? | → chọn board | Community / file xem |
| 02 | Kiến trúc pin | Chân nào dùng được, tránh chân nào? | board → bảng chân khả dụng | Inspect / Dev Mode |
| 03 | Wiring | Ghép module này có ổn không? | board + module → netlist, `#define`, BOM | Design (bố cục) |
| 04 | Breadboard | Cắm thật vào đâu? | netlist → hướng dẫn cắm | Prototype (thử) |
| 05a | **PCB bo nền** | Nối devboard với module ra bo thế nào? | netlist từ 03 → Gerber | Design → Export |
| 05b | **PCB mở rộng** | Tự làm một module mới | trống/template → khối `MY:` + Gerber | **Tạo Component** |

**Vòng khép kín (điểm mạnh nhất):** 05b → lưu khối `MY:` (có `ifc`, `sig`, `rev`) → Thư viện → dùng lại ở 03, 04, 05a. Giống Figma: tạo component → publish library → dùng ở file khác.

### 1.2 Bảy vùng cố định (vị trí không đổi giữa các tab)
① Menu File (Mở/Lưu/Nhập/Xuất) · ② Tab mục đích · ③ Xuất ▾ / Chia sẻ (AI) · ④ Nguồn trái (Lớp · Thư viện · Dự án) · ⑤ Property phải (Thiết kế · Kiểm tra · Mã; 05b thêm **Giao diện khối**) · ⑥ Thanh công cụ dưới (riêng từng tab) · ⑦ Ngăn Dữ liệu dưới (Bảng chân · Netlist · BOM · Cảnh báo).

### 1.3 Thư viện ba nguồn
S – Có sẵn · C – Cộng đồng (Pinworld) · M – Của tôi. Luôn ở ④ tab Thư viện; bộ lọc mặc định đổi theo tab. Nhập ngoài: nhập → đọc chân → kiểm chân → sửa ở 05b → lưu `MY:`.

### 1.4 Trang quản lý dự án (mới, theo trình duyệt file của Figma)
Tương đương trang "Recents / Drafts / Projects" của Figma: lưới thẻ dự án `.pdi` có ảnh thu nhỏ, mục **Gần đây**, **Bản nháp**, **Khối của tôi**, **Template**; lọc theo board; mở bằng một cú bấm. Hiện v8 chưa có trang này (dự án nằm rải rác trong localStorage theo board).
*Chưa xem được trang tham khảo của bạn vì cần đăng nhập Figma – sẽ đối chiếu lại khi bạn đăng nhập trong pane trình duyệt.*

---

## 2. Vòng tự vấn UI/UX (áp dụng mỗi giai đoạn)

Đóng vai **UI/UX lead**. Trước khi code: trả lời bộ câu hỏi; sau khi code: kiểm, so sánh, ghi kết quả vào mục 5 (Nhật ký quyết định).

| Bước | Câu hỏi tự vấn | Cách kiểm |
|---|---|---|
| **Mục đích** | Màn này trả lời câu hỏi nào của người dùng? Có đang trả lời 2 câu một lúc không? | Đọc bảng 1.1; nếu 2 câu → tách tab/panel |
| **So Figma** | Figma đặt việc tương đương ở đâu, gọi là gì, mấy cú bấm? | Ghi "Figma: …" / "Pindexio: …" cạnh nhau |
| **Vị trí** | Nội dung có nằm đúng 1 trong 7 vùng không? Có nút nào rải rác ngoài ① ③ ⑥? | Đếm nút ngoài vùng = 0 |
| **Mật độ** | Hàng 28–32 px, nhãn 11–12 px, có bị chật với dấu tiếng Việt? | Chụp 100 % và 125 %, đọc thử dấu |
| **Trạng thái** | Rỗng / đang tải / lỗi / không chọn gì – đã có chưa? | Duyệt 4 trạng thái mỗi panel |
| **Dữ liệu** | Đổi ở canvas có đồng bộ ⑤ và ⑦ không, và ngược lại? | Sửa 1 giá trị mỗi phía |
| **Đường quay về** | Hoàn tác được không? Có mất dữ liệu khi đổi tab/board? | Ctrl+Z, đổi tab, F5 |
| **Di động** | ④ ⑤ ⑦ thành bottom-sheet có dùng được 1 tay? | Viewport 375×812 |
| **Tiếp cận** | Tương phản ≥ 4.5:1, Tab đi hết nút, icon có `aria-label`? | Kiểm nhanh bằng trình duyệt |
| **Không mất tính năng** | Tính năng v8 nào của màn này chưa có chỗ ở v9? | Đối chiếu danh sách mục 6 |

Quy tắc chốt: câu trả lời nào "chưa rõ" → **không code**, vẽ lại mockup trên canvas trước.

---

## 3. Lộ trình

| GĐ | Nội dung | Kết quả | Kiểm | Ước lượng |
|---|---|---|---|---|
| **0** | Nhánh + worktree `v9`, cổng thử 8869, chụp ảnh mốc v8 mọi tab, chạy test gốc | worktree sẵn sàng, bộ ảnh mốc | test-mcp đạt | ½ ngày |
| **1** | Mockup chốt: tách 05a/05b, vòng khép kín, trang Dự án, vẽ lại Module PCB thành PCB mở rộng | canvas v3 duyệt xong | vòng tự vấn trên mockup | 1 ngày |
| **2** | Token skin `css/figma.css` (sáng/tối), font Inter/JetBrains Mono, nút/chip/ô nhập | đổi skin "Figma" trong menu | so ảnh mốc, tương phản | 1–2 ngày |
| **3** | Khung `js/figma-shell.js`: ① ② ③ ④ ⑤ ⑥ dời node có sẵn; phím tắt `Shift+\`, `Shift+1` | khung dùng chung cho 01–05b | test-mcp + danh sách mục 6 | 3–4 ngày |
| **4** | Áp khung theo thứ tự rủi ro tăng dần: 01 → 02 → 03 → 04 → 05b → 05a | từng tab chạy trong khung | vòng tự vấn từng tab | 3–5 ngày |
| **5** | Vùng ⑦ Dữ liệu: bảng chân, netlist, BOM, cảnh báo, đồng bộ hai chiều | ngăn kéo dưới | sửa 2 chiều | 2–3 ngày |
| **6** | Thư viện ba nguồn (huy hiệu S/C/M, lọc theo tab, luồng nhập ngoài) | ④ tab Thư viện thống nhất | nhập 1 file .fzpz thật | 2–3 ngày |
| **7** | Trang Dự án (kiểu Recents/Drafts của Figma) | lưới thẻ `.pdi` | mở/lưu/đổi tên | 2 ngày |
| **8** | Màu cứng trong JS → `var(--…)`, icon Lucide, Home kiểu figma.com, di động | hoàn thiện | toàn bộ mục 6, 375 px | 2–4 ngày |
| **9** | Chạy song song v8/v9 (`?ui=figma`), thu phản hồi, quyết định mặc định | quyết định deploy | cần OK chủ dự án | – |

Mỗi GĐ: 1 nhánh con từ `v9` (`v9-gd2-token`…), merge về `v9` khi đạt kiểm. **Không push `main`** cho tới GĐ 9.

---

## 4. Tự vấn mẫu – áp ngay cho quyết định 05a / 05b

**H:** Hai loại PCB có cần hai tab không, hay một tab hai chế độ?
**So Figma:** Figma không tách "file thường" và "file component" thành hai công cụ; component là một *trạng thái* của frame, nhưng thư viện publish là một luồng riêng.
**Đ:** Một engine (đúng như code: cờ `STUDIO`), nhưng **hai mục trong ② Tab mục đích** vì câu hỏi và đầu vào khác hẳn (netlist từ Wiring vs. trống). Giữ dữ liệu tách (`pcb-proto:v2` / `pcb-studio:v1`).

**H:** Người dùng ở 05a thấy thiếu module – đi đâu?
**So Figma:** Assets ▸ không có → tạo component ngay trong file.
**Đ:** Nút "Tạo khối mới" trong ④ Thư viện mở 05b; lưu xong tự quay về 05a và chèn khối vừa tạo.

**H:** 05b cần gì mà 05a không có?
**Đ:** Property "Giao diện khối" (chọn chân lộ ra, ký hiệu `sig`, phiên bản `rev`), netlist tự nhập ở ⑦, thư viện chia Cơ bản · SMD · Pinworld · Của tôi, không có board ★.

---

## 5. Nhật ký quyết định
| Ngày | Quyết định | Lý do | Figma tương đương |
|---|---|---|---|
| 15/12/2026 | Breadboard: bấm board = đổi board chính, không cắm thêm | người dùng hiếm khi cắm 3 devboard | đổi thuộc tính, không nhân bản |
| 15/12/2026 | Phương án B (skin + khung), không viết lại | giữ kiến trúc, rủi ro thấp | – |
| 15/12/2026 | Tách 05a Bo nền / 05b PCB mở rộng | khác câu hỏi và đầu vào | file vs. component library |
| 15/12/2026 | 7 vùng cố định, nhập/xuất chỉ ở ① ③ | không phải học lại mỗi tab | menu file + Export panel |

## 6. Danh sách "không mất tính năng"
Sơ đồ chân (mọi board, OEM, sch) · bộ lọc chip · spec/datasheet/buy · Tính toán · Tài liệu · Pinworld · Nối dây (Auto Wire, Arrange, Style, Xoay, Lật, Dãn dây, Đồng bộ, Kiểm PCB, Reset, Export) · Breadboard (1–3 tấm, đổi board chính, cụm màn hình/cảm ứng/SD) · PCB Maker (footprint, DRC, autoroute A*, Gerber, Line/Trim/Fillet, Dim, Template) · Module PCB (khối Cơ bản/SMD/Pinworld, lưu khối `kind:"pcb"`, mở bản gốc, `rev`) · MCP/AI từ xa · i18n VI/EN · sáng/tối · 4 skin cũ · PWA · admin.

## 7. Tiến độ thực hiện (cập nhật 15/12/2026)
| GĐ | Trạng thái | Ghi chú |
|---|---|---|
| 0 | Xong | Clone `pindexio-v9_figmastyle`, nhánh `v9`, cổng thử 8869 |
| 2 | Xong | `css/figma.css`: token sáng/tối, Inter/JetBrains Mono, nút/chip/ô nhập; skin "Figma" mặc định, mặc định sáng; khoá lưu `skin9` để không lẫn v8 |
| 3 | Xong (phần thanh ②) | `js/figma-shell.js`: thanh tab theo mục đích 01 · Pinworld · 03 · 04 · 05a · 05b · Tính toán · Tài liệu; Shift+\ ẩn/hiện panel |
| 4 | Xong (bản đầu) | 01: board thành panel trái nổi, chi tiết panel phải; 03/04: 3 panel, toolbar nổi ở đáy, bỏ hàng chế độ trùng; 05a/05b: bảng màu UI3 tối, nhấn xanh (05a) / tím (05b) |
| 4b | Xong (vòng 2) | Kiến trúc vùng: ① menu chính (logo ▾: Tệp, Xuất, Thư viện, Xem, Công cụ, Ngôn ngữ, Skin) · ③ nút **Chia sẻ** gom mọi lối xuất (PNG, .json, Link, Gerber, .pdi) · ④ đầu panel trái + tab **Thư viện / Lớp** (Wiring/Breadboard) · ⑤ Tra cứu cố định khung nhìn, panel phải có tab Chân · Thông số · Tài liệu · Bảng chân (tab bảng tự nới panel 560 px, kéo mép trái để đổi) · ⑦ ngăn **Dữ liệu** Netlist/BOM/Cảnh báo (Shift+D) · nút **?** góc dưới (Tài liệu, Tính toán, Góp ý, phím tắt) · 05a/05b thanh trên tối liền khung |
| 4c | Xong | **Pinworld = Thư viện ngoài** (như Libraries/Community của Figma): bỏ khỏi thanh ②, mở bằng nút "Thư viện" góc phải hoặc biểu tượng sách ở đầu panel trái; đầu trang kiểu hộp thoại, Esc/✕ quay về không gian đang làm |
| 4d | Xong | 05a/05b khớp mockup: thanh công cụ dock ở ĐÁY (dùng tính năng dock sẵn có, mặc định khi chưa tự dock), chỉ icon; panel cách mép 8 px; tiêu đề panel chữ Inter; menu File và menu &quot;…&quot; tự mở lên trên khi ở đáy (sửa `pop()` trong pcblab.js) |
| 5–7 | Chưa làm | Thư viện 3 nguồn S/C/M, trang Dự án, không gian 02 Kiến trúc pin, panel trái PCB chưa có tab Lớp · Linh kiện · Mạng như mockup |
| Kiểm | Đạt | `test-mcp.js` 19/19; không lỗi console; trang không cuộn ở Tra cứu, Wiring, Breadboard, PCB, Pinworld (1440×900); đổi skin khác rồi về Figma: DOM trả đúng chỗ |

Tự vấn đã xử lý: chữ nhạt ở chế độ sáng (do `sketchwb-pcb.css` ép màu body) → trả về token; nút Wiring/Module PCB/PCB Maker trùng thanh ② → ẩn; bấm Wiring lần đầu rơi vào Breadboard (trạng thái lưu) → thanh ② tự thử lại.
