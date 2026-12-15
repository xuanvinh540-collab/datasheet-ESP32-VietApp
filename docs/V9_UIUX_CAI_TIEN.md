# Pindexio v9 – Kế hoạch cải tiến UI/UX

Cập nhật 15/12/2026. Kim chỉ nam: Figma UI3. Dựa trên đo đạc trực tiếp bản v9 (`pindexio-v9_figmastyle`, cổng 8869) và so với bản đang chạy trên pindexio.com.

## 0. Mục tiêu và cách đo

| Chỉ số | Hiện tại | Mục tiêu |
|---|---|---|
| Chức năng so với bản deploy | đủ (script so sánh: 0 nút mất) | giữ nguyên sau mỗi sóng |
| Test PCB `test-mcp.js` | 19/19 | 19/19 |
| Lỗi console | 0 (trừ `/api/stats` 404 khi chạy máy) | 0 |
| Cuộn ngang trên điện thoại 375 px | **có, tràn 16 px** | không |
| Wiring trên điện thoại: phải cuộn bao xa mới thấy bản vẽ | **~850 px** (qua hết thư viện) | 0, bản vẽ hiện ngay |
| Hoàn tác (Ctrl+Z) ở Wiring/Breadboard | **không có** | có, ≥ 50 bước |
| Vùng bấm trên màn cảm ứng | 32 px | ≥ 44 px |
| Số bộ icon đang dùng | 3 (emoji, icon KiCad/FreeCAD, icon nét tự vẽ) | 1 bộ cho giao diện (ảnh linh kiện giữ nguyên) |

## 1. Hiện trạng: điểm mạnh

- Khung 7 vùng kiểu Figma đã chạy: menu chính (logo ▾), thanh không gian làm việc, nút Chia sẻ, panel trái/phải nổi, thanh công cụ đáy, ngăn Dữ liệu.
- Màn hình cố định, không cuộn trang ở Tra cứu, Wiring, Breadboard, PCB, Pinworld (1440×900 và 1100×690).
- Pinworld thành Thư viện ngoài, mở từ mọi nơi, Esc quay về chỗ cũ.
- PCB có danh sách 3 bước (Thêm linh kiện → Nối hết dây → Không lỗi). Đây là mẫu hướng dẫn tốt, nên nhân ra các không gian khác.

## 2. Vấn đề tìm thấy (xếp theo mức độ)

### P0: cản trở người dùng
| # | Vấn đề | Bằng chứng |
|---|---|---|
| A1 | Wiring/Breadboard **không có Hoàn tác / Làm lại**. Lỡ xoá dây hay linh kiện là mất. PCB thì có. | `build.js` chỉ có "Hoàn tác" sau khi đồng bộ từ PCB |
| A2 | **Điện thoại**: tràn ngang 16 px; Wiring xếp dọc thư viện (740 px) → bản vẽ → panel phải, nên phải cuộn qua cả thư viện mới tới bản vẽ; thanh công cụ cao 147 px, xếp 3 hàng | đo ở 375×812 |
| A3 | Hộp nổi **không đóng khi đổi không gian** | hộp "Vật tư gợi ý" mở ở PCB vẫn nằm đè lên Trang chủ |

### P1: thiếu nhất quán
| # | Vấn đề | Bằng chứng |
|---|---|---|
| B1 | **Tên gọi lệch nhau** | thanh tab "PCB bo nền", nhưng tiêu đề trang và thanh công cụ ghi "PCB Maker beta"; "PCB mở rộng" và "Module PCB"; "Tra cứu" và "Sơ đồ chân"; "Wiring" và "Nối dây" |
| B2 | **3 bộ icon** trộn nhau | emoji trong giao diện: 12 chỗ ở `build.js`, 10 ở `pcblab.js`, 2 ở `app.js` (🔌 🖨 📦 ⬇ 🔗 📁 🧩); icon KiCad/FreeCAD ở Sketch; icon nét tự vẽ ở khung v9 |
| B3 | **Chữ đơn cách (mono) dùng cho chữ thường** | ô tìm, tiêu đề nhóm "MÀN HÌNH & HIỂN THỊ", ngày bài viết. Mono chỉ nên dùng cho số đo, tên chân, code |
| B4 | **Mỗi không gian một kiểu panel** | Tra cứu: tab phải Chân/Thông số/Tài liệu/Bảng chân · Wiring: Thư viện/Lớp + Module/Code · PCB: Linh kiện/Thuộc tính Sketch + thanh dọc phải + danh sách bước |
| B5 | Ngăn Dữ liệu chỉ có ở Wiring/Breadboard | PCB có BOM riêng dạng hộp nổi, Netlist/DRC nằm rải ở panel phải |
| B6 | PCB luôn tối, nơi khác theo chế độ sáng/tối | chuyển từ 04 sang 05a đổi hẳn màu nền |

### P2: thiếu so với Figma
| # | Vấn đề |
|---|---|
| C1 | Không có tên dự án và trạng thái "Đã lưu" trên thanh trên. Chưa có trang Dự án gần đây (Figma: Recents) |
| C2 | Không có thanh lệnh nhanh (Figma: Ctrl+K / Quick actions) |
| C3 | Thư viện chưa phân nguồn Có sẵn / Cộng đồng / Của tôi (S/C/M); chưa kéo thả được từ thư viện vào bản vẽ |
| C4 | Chưa có không gian 02 Kiến trúc pin |
| C5 | Wiring chưa có hướng dẫn lần đầu / trạng thái trống có nút hành động |
| C6 | Không có thanh trạng thái chung (toạ độ, % thu phóng, số lỗi) ở góc dưới |
| C7 | Menu chỉ đi được bằng Tab, chưa dùng phím mũi tên; chưa có bảng phím tắt chung (Ctrl+/) |
| C8 | Panel trái/phải ở Wiring chưa kéo đổi bề rộng được (Tra cứu đã có) |

## 3. Tự vấn UI/UX (hỏi và trả lời trước khi làm)

1. **Người dùng mất việc nhiều nhất ở đâu?** Ở Wiring vì không có hoàn tác (A1) → làm đầu tiên.
2. **Ai dùng điện thoại?** Người tra chân khi đang cắm mạch. Ở điện thoại, Tra cứu và Wiring phải đặt bản vẽ lên trước, panel thành ngăn kéo từ dưới lên (A2).
3. **Đổi tên có làm hỏng SEO không?** Không đổi URL và các trang board; chỉ đổi nhãn giao diện và `document.title` của các không gian ứng dụng (B1).
4. **Gộp thanh dọc PCB vào thanh đáy có làm lệch menu bật ra không?** Có thể. Menu của thanh dọc đặt theo toạ độ nút. Hàm `pop()` đã tự lật lên trên, nhưng các menu bật ra (`plFly*`) cần kiểm riêng → để ở sóng 2, có test.
5. **Có nên cho PCB chế độ sáng?** Figma Dev Mode giữ tối, nên mặc định vẫn tối. Chỉ thêm tuỳ chọn nếu không phải sửa màu lớp đồng / mặt nạ hàn (B6, ưu tiên thấp).

## 4. Lộ trình

Cỡ việc: S = vài giờ, M = khoảng 1 ngày, L = nhiều ngày.

### Sóng 1: sửa chỗ cản trở (P0)
| Việc | Cỡ | Xong khi |
|---|---|---|
| 1.1 Hoàn tác / Làm lại cho Wiring + Breadboard: chụp trạng thái trước mỗi lần `save()`, Ctrl+Z / Ctrl+Shift+Z, 2 nút trên thanh đáy | M | 50 bước; thêm / xoá / nối dây / đổi board đều hoàn tác được; test 19/19 |
| 1.2 Bố cục điện thoại: bản vẽ trước, Thư viện và Thuộc tính thành ngăn kéo dưới; thanh công cụ 1 hàng cuộn ngang; hết tràn ngang; hàng ≥ 44 px trên màn cảm ứng | L | 375×812: thấy bản vẽ không cần cuộn, `scrollWidth = 375` |
| 1.3 Đổi không gian thì đóng mọi hộp nổi / menu bật ra của không gian cũ | S | mở BOM ở PCB, sang Trang chủ: không còn hộp |
| 1.4 Đưa script so sánh với bản deploy vào `tools/` thành bài kiểm hồi quy | S | chạy 1 lệnh ra danh sách nút mất / bị ẩn |

### Sóng 2: nhất quán (P1)
| Việc | Cỡ | Xong khi |
|---|---|---|
| 2.1 Bảng thuật ngữ thống nhất (VI/EN) áp cho thanh tab, `document.title`, thanh công cụ, menu | S | không còn "PCB Maker" ở chỗ thanh tab ghi "PCB bo nền" |
| 2.2 Một bộ icon nét 16 px thay emoji trên nút / menu / thanh công cụ (ảnh linh kiện giữ nguyên) | M | 0 emoji trên nút giao diện |
| 2.3 Thang chữ: Inter 11/12/13/14/16/24; mono chỉ cho số đo, tên chân, code | S | tiêu đề nhóm, ô tìm, ngày bài viết dùng Inter |
| 2.4 Khung panel chung cho mọi không gian: trái **Lớp · Thư viện · Dự án**, phải **Thiết kế · Kiểm tra · Mã**, đáy **Dữ liệu** (PCB thêm Netlist / BOM / DRC vào ngăn này) | L | 4 không gian dùng cùng khung tab; BOM PCB nằm trong ngăn Dữ liệu |
| 2.5 PCB: gộp thanh dọc phải vào thanh đáy thành nhóm có menu con (Chọn · Đi dây · Đo · Pad · Sketch · Phủ đồng) | M | không còn thanh dọc; mọi menu bật ra nằm trong màn hình; test 19/19 |

### Sóng 3: năng suất kiểu Figma (P2)
| Việc | Cỡ | Xong khi |
|---|---|---|
| 3.1 Thanh lệnh nhanh Ctrl+K: tìm board, linh kiện, lệnh (Xuất PNG, AutoRoute…), chuyển không gian | M | gõ "oled" → thêm được OLED vào Wiring |
| 3.2 Tên dự án + "Đã lưu" trên thanh trên; trang Dự án gần đây (ảnh thu nhỏ) ở Trang chủ | M | đổi tên dự án được; mở lại dự án gần đây trong 1 bấm |
| 3.3 Thư viện 3 nguồn S/C/M có bộ lọc; kéo thả từ thư viện vào bản vẽ | M | linh kiện từ Pinworld hiện nhãn C/M trong Wiring và PCB |
| 3.4 Hướng dẫn 3 bước (như PCB) cho Wiring / Breadboard; trạng thái trống có nút hành động | S | lần đầu mở Wiring thấy bước 1 |
| 3.5 Thanh trạng thái góc dưới: toạ độ · % thu phóng · số lỗi | S | hiện ở Wiring, Breadboard, PCB |
| 3.6 Bảng phím tắt Ctrl+/; menu đi bằng phím mũi tên | S | mọi menu dùng được không cần chuột |

### Sóng 4: không gian mới và hoàn thiện
| Việc | Cỡ | Xong khi |
|---|---|---|
| 4.1 Không gian 02 Kiến trúc pin: xung đột chân, chân strapping, bus I2C/SPI | L | báo được xung đột của mạch đang có |
| 4.2 Trang chủ theo nhịp figma.com: hero, 3 luồng chính, dự án gần đây | M | 1 màn hình nhìn được toàn bộ luồng |
| 4.3 Truy cập: Lighthouse Accessibility ≥ 90, tôn trọng "giảm chuyển động" | S | điểm đo được |
| 4.4 Hiệu năng: đo thời gian mở PCB (`pcblab.js` 0,9 MB), cân nhắc tải từng phần | M | có số trước/sau |

## 5. Quy trình mỗi việc
1. Tự vấn: vấn đề, người dùng nào, cách đo.
2. Làm trong `pindexio-v9_figmastyle`, không đụng `js/affiliates.js`, thống kê TRK, `functions/api/*`.
3. Kiểm: `node --check` các file JS đã sửa → `node tools/build-seo.js` → `node tools/test-mcp.js 8869` (19/19) → script so với bản deploy → console 0 lỗi → ảnh 1440×900, 1100×690, 375×812.
4. Commit trên máy, tự chấm điểm so với Figma. Không push `main` khi chưa có OK của chủ dự án.

## 6. Thứ tự đề xuất
Sóng 1 (1.1 → 1.3 → 1.2 → 1.4) → 2.1, 2.3 (rẻ, thấy ngay) → 2.2 → 2.4 → 2.5 → Sóng 3 → Sóng 4.
Lý do: hoàn tác và điện thoại ảnh hưởng tới người dùng thật nhiều nhất; đặt tên và chữ rẻ mà làm app nhìn liền mạch ngay; gộp panel và thanh PCB đụng nhiều code nhất nên làm sau, khi đã có bài kiểm hồi quy (1.4).

## 7. Bảng thuật ngữ (skin Figma)
| Không gian | Thanh ② (VI / EN) | Tiêu đề tab trình duyệt |
|---|---|---|
| 01 | Sơ đồ chân / Pinout | `<board> · Sơ đồ chân` (giữ cho SEO) |
| 03 | Wiring | `Wiring · <board>` |
| 04 | Breadboard | `Breadboard · <board>` |
| 05a | PCB bo nền / Carrier PCB | `PCB bo nền` |
| 05b | PCB mở rộng / Module PCB | `PCB mở rộng` |
Skin khác giữ tên cũ (Nối dây, PCB Maker, Module PCB). URL và trang board không đổi.

## 8. Tiến độ
| Việc | Trạng thái | Kết quả đo |
|---|---|---|
| 1.1 Hoàn tác / Làm lại | Xong `b3bd0b0c` | Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y, 2 nút trên thanh đáy, 50 bước; thêm 2 linh kiện → lùi 2 → tiến 2 đúng trạng thái |
| 1.3 Đóng hộp nổi khi đổi không gian | Xong `dfe0a9e9` | BOM, hộp Xuất, menu File PCB đều đóng khi đổi |
| 1.2 Điện thoại | Xong `7f9a8888` | 375×812: `scrollWidth` 375 (trước 391), bản vẽ hiện ngay (trước phải cuộn ~850 px), thanh công cụ 1 hàng 52 px (trước 147 px), hàng linh kiện 44 px; chọn linh kiện trong ngăn → ngăn tự đóng |
| 1.4 So với bản deploy | Xong `7ec8ea37` | `python tools/ui-compare.py 8869`: mất 0 · ẩn 0 · chuyển chỗ có chủ ý 69. Công cụ bắt được 1 lỗi thật: ở bề rộng ≤ 1100 px nút ⋯ của thanh PCB nằm ngoài màn hình (đã sửa) |
| 2.1 + 2.3 Tên gọi, thang chữ | Xong `4888e293` | xem §7; tiêu đề nhóm, ô tìm, ngày bài viết dùng Inter; mono còn ở tên chân, giao tiếp (I2C/SPI), số đo |
| 2.2 Một bộ icon | Xong | menu chuột phải chỉ chữ + phím tắt (như Figma); icon Hoàn tác, Làm lại, Đi dây, Viền là icon nét; ⚠ trong cảnh báo giữ vì mang nghĩa |
| 2.4 Khung panel chung | Xong `5968cafa` + vòng này | Panel phải Wiring/Breadboard: **Thiết kế · Kiểm tra (số cảnh báo) · Mã**. Ngăn **Dữ liệu** dùng chung: Wiring/Breadboard có Netlist · BOM · Cảnh báo; PCB có Netlist (mạng, chân, đã nối chưa) · BOM (ref, SL) · DRC (lỗi / cảnh báo, toạ độ mm), đọc qua cổng chỉ đọc `window.PCB_READ`. Phím Shift+D dùng được ở cả 4 không gian |
| 2.5 Gộp thanh dọc PCB | Xong `4ef5e055` | Thanh dọc (Chọn, Route, Dim, Pen, Cưa, AutoRoute, Phủ đồng…) hít vào đáy, nằm ngang cạnh thanh chính → 1 dải công cụ như UI3; bản vẽ rộng thêm ~50 px; menu bật ra của Pen mở lên trên trong màn hình; skin khác vẫn để thanh dọc bên phải. Người dùng đã tự kéo thanh dọc đi chỗ khác thì giữ nguyên |
| Sóng 3 | Xong `58852a2a` | Ctrl+K (lệnh, board, linh kiện; gõ không dấu), Ctrl+/ bảng phím tắt, menu đi bằng phím mũi tên, tên dự án đổi được + "Đã lưu hh:mm", Dự án gần đây ở Trang chủ, thư viện lọc S/C/M + kéo thả vào bản vẽ, hướng dẫn 3 bước Wiring, thanh trạng thái trong ngăn Dữ liệu (js/figma-tools.js) |
| 4.1 Không gian 02 Kiến trúc pin | Xong `32a78c95` | Bảng chân + trạng thái (Xung đột / Strapping / Đang dùng / Trống), thẻ số liệu, Vấn đề kèm cách sửa, bus I2C (địa chỉ, trùng địa chỉ) / SPI. Chỉ đọc mạch Wiring đã lưu |
| 4.2 Trang chủ | Xong `ddd9b91d` | Câu chính lớn, 3 luồng chính có hình minh hoạ riêng (Sơ đồ chân → Wiring/Breadboard → PCB), Dự án gần đây thành khối riêng; sáng/tối, di động 375 px không tràn |
| 4.3 Truy cập | Xong `47ef9186` | `tools/a11y-scan.js` (thay Lighthouse, máy không có): 0 nút thiếu tên, 0 ảnh thiếu alt trên 7 không gian; tương phản ≥ 4.5:1 (nền xanh nút #0b74d1, chữ phụ #5e5e5e). Còn lại: chữ logo "DEX" (WCAG miễn) và nhãn "UNO" trên icon board. Viền `:focus-visible`, `prefers-reduced-motion` |
| 4.4 Hiệu năng | Xong `b554a495` | pcblab.js vốn đã nạp lười. Thêm tải trước lúc rảnh ở Wiring/Breadboard/Kiến trúc pin và khi rê chuột nút PCB (bỏ qua khi bật tiết kiệm dữ liệu). Mở PCB lần đầu ở 10 Mbps, cache kiểu Cloudflare: 1068 → 329 ms (`tools/perf-pcb.py`, server `PINDEX_CF=1`) |
| Hồi quy cuối | Đạt | test-mcp 19/19 · ui-compare mất 0 / ẩn 0 · 7 không gian cao 900–901 px ở 1440×900 · console không lỗi mới (chỉ `/api/stats` 404, là Cloudflare Function không có ở server thử) |

Kiểm sau cùng (sau 2.4 + 2.5): `test-mcp.js` 19/19 · `ui-compare.py`: mất 0, ẩn 0, chuyển chỗ có chủ ý 89
Kiểm trước đó: `test-mcp.js` 19/19 · không lỗi console mới · 1440×900 không cuộn ở 01–05b · đổi skin rồi quay lại trả đúng icon, DOM.

### Vòng 5–6 (phản hồi chủ dự án: chồng lấn, dư đáy, sáng/tối, ngôn ngữ)

| Việc | Trạng thái | Ghi chú |
|---|---|---|
| Bố cục PCB | Xong `4677b2e4` | Bỏ khoảng trống 52 px ở đáy (`.pcblab` cao `100dvh - 64px`), gợi ý định tuyến và thông báo lên giữa phía trên, ngăn Data không đè panel phải |
| Thanh công cụ PCB đứng bên phải | Xong `4677b2e4` | Nằm giữa canvas và panel phải (`fxDock5` chuyển người dùng cũ) |
| Giao diện sáng / tối | Xong | Nút mặt trời / mặt trăng trên thanh trên; PCB theo giao diện (trước luôn tối); sửa chữ trắng trên nền trắng (tên dự án, nút Mua, nhãn build, ✓ nguồn) |
| 5 ngôn ngữ, mặc định tiếng Anh | Xong | vi · en · es · ja · zh. Nút quả địa cầu trên thanh trên. Lớp 2 dịch en → es/ja/zh bằng từ điển `js/i18n-<l>.js` (1191 câu, tải khi chọn). Nguồn dịch: `tools/i18n/<l>.txt`, sinh bằng `node tools/i18n-extract.js` rồi `node tools/i18n-build.js`. Máy tìm kiếm vẫn thấy ngôn ngữ của trang (SEO không đổi) |

Giới hạn còn lại: nội dung kỹ thuật trong `EN_DATA` (mô tả chân, cảnh báo dài) và chuỗi ghép có biến `${}` vẫn hiện tiếng Anh ở es/ja/zh; tên một số module tiếng Việt chưa có bản dịch tiếng Anh.

Kiểm vòng 6: `test-mcp.js` 19/19 · `ui-compare.py` (ép `lang=vi`) mất 0, ẩn 0 · a11y 7 không gian: 0 nút thiếu tên, 0 chữ thiếu tương phản ở PCB / PCB mở rộng.

### Việc tồn đọng (chủ dự án ghi 2026-12-15) — đã sửa ở vòng 7, xem bên dưới

- **Kiến trúc pin không phải không gian riêng.** Hiện nó là mục "02 Kiến trúc pin" trên thanh không gian (`js/figma-shell.js`, `ITEMS` id `arch`), ngang hàng Sơ đồ chân / Wiring / PCB, là sai. Nó phải là một tab trong panel phải của Sơ đồ chân, cạnh Chân · Thông số · Tài liệu · Bảng chân (`PINS_TABS` trong `figma-shell.js`).
  Cách sửa:
  - Bỏ mục `arch` khỏi `ITEMS` và đánh lại số 01–05b.
  - Thêm tab `{ k: "arch", vi: "Kiến trúc pin", en: "Pin plan" }` vào `PINS_TABS`; tab này vẽ nội dung của `archRender()` (`js/figma-tools.js`) vào panel phải thay cho `section[data-panel='arch']` toàn màn.
  - Lối tắt `FXT.openArch()` (bảng lệnh, thẻ trang chủ) chuyển sang: mở Sơ đồ chân rồi chọn tab Kiến trúc pin.
  - Sửa `MOVED` trong `tools/ui-compare.py` nếu cần. Kiểm test-mcp, ui-compare, a11y.

- **Đưa nút toàn màn hình lên thanh trên.** Nút đã có: `#plFull` trong `js/pcblab.js` (~dòng 8139, dùng `requestFullscreen`), nhưng chỉ nằm trong thanh công cụ PCB. Chủ dự án muốn chuyển nút này lên thanh trên, cạnh nút ngôn ngữ (`#fxLang`) và nút sáng/tối (`#fxTheme`) trong `js/figma-shell.js`, để dùng được ở mọi không gian.
  Cách làm:
  - Tạo nút `#fxFull` (biểu tượng phóng to / thu nhỏ) cạnh `#fxTheme`, dùng lại đúng logic của `#plFull`, kể cả lời nhắc cho iPhone.
  - Nút đổi trạng thái theo sự kiện `fullscreenchange`.
  - Ẩn `#plFull` trong skin figma, để không có 2 nút làm cùng một việc.
  - Kiểm test-mcp, ui-compare (thêm `#plFull` vào `MOVED`).

- **Nhãn chân trong Pinworld bị chồng lấn, khó đọc.** Vị trí chữ do app tự đặt: `js/pinworld.js` ~dòng 208. Fritzing chỉ cho tâm chân, bán kính pad, lỗ khoan và tên chân. Hiện mọi nhãn đều nằm giữa theo chiều ngang, ngay trên tâm chân 1,5 mm, cỡ chữ cố định 1,3, chữ trắng không viền.
  Hậu quả:
  - Với chân cách nhau 2,54 mm, nhãn đè lên pad của chân phía trên và không rõ thuộc chân nào.
  - Tên dài như MOSI, MISO, +5V tràn sang các chi tiết bên cạnh.
  - Chữ khó đọc trên pad vàng và trên ảnh board.

  Cách sửa:
  - Đưa nhãn ra phía ngoài mép board: chân gần mép trái ghi chữ sang trái (`text-anchor="end"`), gần mép phải ghi sang phải; chân ở mép trên/dưới thì ghi lên/xuống. Chữ ngang hàng tâm chân (`dominant-baseline="middle"`).
  - Thêm viền tối quanh chữ (`stroke="#0b2a1c"`, `paint-order="stroke"`).
  - Cỡ chữ tính theo khoảng cách nhỏ nhất giữa 2 chân (~0,5×).
  - Nới `pad` của viewBox để chữ ngoài mép không bị cắt.
  - Kiểm luôn hộp thoại "Kiểm chân và thêm" của PCB Maker xem có vẽ cùng kiểu không.
  - Thử với QT Py CH32V203, Arduino Mega, Pico.

### Vòng 7 (sửa việc tồn đọng)

| Việc | Trạng thái | Ghi chú |
|---|---|---|
| Kiến trúc pin thành tab | Xong | Tab thứ 5 trong panel phải của Sơ đồ chân (`#fxArchTab`, `PINS_TABS` k `arch`). Thanh không gian đánh lại số 01 · 02 · 03 · 04a · 04b. `FX.go("arch")` / `FXT.openArch()` mở Sơ đồ chân rồi chọn tab |
| Nút toàn màn hình lên thanh trên | Xong | `#fxFull` cạnh nút sáng/tối, đổi biểu tượng theo `fullscreenchange`; iPhone nhắc Thêm vào MH chính. Ẩn `#plFull` trong skin figma. Trình duyệt tích hợp của app không cấp quyền toàn màn hình nên chưa thử bật thật |
| Nhãn chân Pinworld | Xong | `pinLabels()` trong `js/pinworld.js`: nhãn ra mép gần nhất, ngang hàng tâm chân, chữ theo khoảng cách chân, viền tối; header 2 hàng xa mép: cột trái ghi trái, cột phải ghi phải. Thử QT Py CH32V203, Arduino Mega 2560 |
| Nút Discord | Xong | `#fxDiscord` + menu ? → discord.gg/K7DjBYeUM |

Kiểm: test-mcp 19/19 · ui-compare mất 0 / ẩn 0 · a11y 0 nút thiếu tên.
