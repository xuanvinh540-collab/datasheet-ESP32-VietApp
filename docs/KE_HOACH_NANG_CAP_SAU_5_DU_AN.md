# Kế hoạch nâng cấp sau đợt thử 5 dự án (lập 06/12/2026)

Căn cứ: ngày 06/12 đã dựng 5 mạch qua MCP (phòng PCB-ZX4QPW, web đang chạy bản **v6a**) để làm 10 video. Bộ thử nằm ở `tools/bench5/`.
Kế hoạch nối tiếp `KE_HOACH_V7.md` (đợt 1–4). Các đợt dưới đây đánh số từ 5.

## Nguyên tắc
- Trước mỗi đợt: backup thư mục (theo kiểu `..._backup_YYYYMMDD_HHMM`) và commit.
  - Git trên ổ mạng đang báo "dubious ownership". Chạy một lần: `git config --global --add safe.directory '%(prefix)///100.120.161.34/Vinhnx/AI/Pindexio/pindexio-v7'`.
- Mỗi đợt xong phải chạy lại `tools/bench5` (5 mạch) và `tools/bench.js` (3 bộ, 9 lượt). Không đợt nào được làm kết quả xấu hơn mốc trong `tools/bench5/README.md`.
- `js/pcblab.js` dài 9.400 dòng: chỉ đọc các hàm liên quan.
- Lệnh MCP mới hoặc tham số mới phải sửa cùng lúc 4 chỗ: `tools/mcp_tools.json`, `mcp-worker/src/tools.json`, `INSTRUCTIONS` và `llms.txt`.
- Không deploy khi chưa có OK. Gom nhiều đợt rồi deploy một lần, theo quy trình ở cuối `KE_HOACH_V7.md`.
- Ưu tiên: **P0** làm ngay · **P1** tạo khác biệt · **P2** marketing / tăng trưởng · **P3** để sau. Cỡ việc: S ≤ ½ ngày · M 1–2 ngày · L 3–5 ngày.

---

## Đợt 5: Sửa 5 lỗi MCP (P0, tổng cỡ M)
Đã đọc mã v7 và tìm được nguyên nhân của 4 lỗi. Phải **tái hiện trên v7 trước khi sửa**, vì các lỗi gặp trên v6a và v7 đã sửa một phần (đánh dấu `unwired`).

| # | Lỗi | Nguyên nhân (v7) | Sửa | Kiểm |
|---|---|---|---|---|
| B1 | `nets:{T_CS:null}` vẫn bị tự nối mạng mặc định. Ở p4 lỗi này gây 25 dây nhảy | `autoNets` dòng ~537 kiểm `if (c.nets[p.name] …)`: `null` bị coi là sai nên chân vẫn được gán tự động. `addComp` chỉ đánh dấu `unwired` cho chân **không khai**, chân khai `null` thì không | Trong `addComp` / `set_nets`: chân có giá trị `null` hoặc `""` → xoá khỏi `nets` và thêm vào `unwired`. Không đổi `autoNets` để giữ đúng hành vi khi người dùng làm tay | p4 bản dùng `null` (không dùng `NC_`): số dây nhảy ≤ bản `NC_` |
| B2 | `currents` làm đường mảnh hơn mặc định (1 A → 0,3 mm) | `doRoute` dòng ~9091: `S.netW[n] = min(w_IPC, max(.6, min(1.2, fitW)))`. Lấy `min` với w_IPC nên kết quả nhỏ hơn cả W_SIG / W_PWR | `S.netW[n] = max(độ rộng mặc định của mạng, min(w_IPC, giới hạn fitW))`. Nếu không đủ chỗ cho w_IPC thì vẫn để `fatten()` nới ra, và báo ra `hints` khi cuối cùng vẫn dưới w_IPC | p2 chạy với `currents` (bỏ `net_widths`): VM ≥ 1,0 mm; `check_current` đạt |
| B3 | Độ rộng theo mạng của bo trước còn sót lại | `build_from_netlist` dòng ~9316: `S.netW = {...S.netW, ...net_widths}`. `clear_board` chỉ xoá khi có `reset_widths` | Mặc định `build_from_netlist` xoá sạch `netW`/`netI`/`netWant` (thêm `keep_widths:true` để giữ). `clear_board` cũng xoá mặc định. Ghi vào mô tả tool | Chạy p2 rồi p1: `get_state.netWidths` của p1 rỗng |
| B4 | `lock:true` từng linh kiện bị bỏ qua khi tự xếp | `layoutParts` và `arrangeOpt` có bỏ qua `c.lock`, nhưng (nghi) linh kiện khoá không được coi là vật cản khi xếp kệ, và `fitBoardTo()` dời cả bo. `build_from_netlist` chỉ coi là "đã xếp" khi **mọi** linh kiện có x, y | Linh kiện khoá được coi là vật cản cố định khi xếp kệ. Toạ độ của chúng giữ nguyên tương đối với board chủ (dời bo thì dời cả nhóm, không xếp lại). Báo lại `lockedParts` | p5: chỉ khoá S3 + nRF24 + tụ C1; tụ vẫn cách chân VCC module < 8 mm |
| B5 | `set_nets` không nhận tên `NC_…` | Chưa tìm thấy trong mã | Tái hiện trước rồi mới sửa. Song song thêm quy ước chính thức: `null` = để trống (sau B1) | Có test tái hiện |

Thêm: thông báo lỗi khi `nets` có giá trị lạ phải nêu tên chân và cách làm đúng.

## Đợt 6: Tự đổi chân GPIO (P1, cỡ L), tính năng đáng giá nhất
Lý do: ở p5, chỉ cần gán chân ESP32 theo thứ tự chân module (không bắt chéo) là số dây nhảy về 0. Hiện người dùng hoặc AI phải tự tính việc này.
- **Dữ liệu chân của board chủ** (bảng `H` trong `boards.js`): thêm khả năng của từng chân (ADC, chỉ vào, strapping, USB, PSRAM/flash, chạm) để biết chân nào đổi được cho nhau.
- **Mạng đổi được**: mạng `SIG` nối 1 chân GPIO, cộng các bus "mềm" (SPI tự do, I2S). Không đổi: nguồn, các chân bus cứng do người dùng ghim, chân đã `lock`.
- **Thuật toán**:
  1. Sau khi xếp linh kiện, chiếu chân module và chân GPIO lên cạnh đối diện.
  2. Ghép theo thứ tự góc để dây không bắt chéo (bài toán gán, có thể dùng Hungarian với chi phí = độ dài + phạt chỗ cắt).
  3. Ràng buộc: tránh IO0/45/46, các chân chỉ vào nhận tín hiệu ra, chân ADC.
  4. Chạy autoroute và giữ phương án tốt hơn theo `score`.
- **MCP**: tham số `pin_swap:true` cho `build_from_netlist`/`arrange`/`autoroute`, trả về bảng `pinMap` (mạng → chân cũ → chân mới) để AI cập nhật firmware. **UI**: nút "Tối ưu chân", xem trước bảng đổi, có Hoàn tác.
- **Đạt khi**: tổng số dây nhảy của p1, p3 giảm ít nhất 30% so với mốc. p5 không cần gán tay vẫn ra 0 dây nhảy.

## Đợt 7: Xếp linh kiện có ràng buộc (P1, cỡ L)
Lý do: tụ lọc ở p5 từng bị đặt cách module radio 79 mm. Bo hay to quá mức cần (p1 có 7 linh kiện mà 141×86 mm). p4/p5 phải xếp tay toàn bộ.
- Ràng buộc trong `parts[]` hoặc lệnh `set_constraints`:
  - `near:{ref, pin, max_mm}`: tụ lọc sát chân nguồn.
  - `group:"tên"`: các linh kiện gom gần nhau.
  - `edge:"left|right|top|bottom"`: cổng nguồn, công tắc, anten ra mép.
  - `zone:{x0,y0,x1,y1}`.
  - `align`.
- **Tự sinh ràng buộc** (nút bật/tắt): tụ ≤ 100 µF nối VCC/GND của module thì tự thêm `near`. Cổng nguồn, jack thì tự thêm `edge`. Module có anten (nRF24, ESP) thì đặt anten ra mép, và không phủ đồng dưới anten.
- **Mẫu bố cục**: `layout:"gamepad"` (màn giữa, D-pad trái, nút phải), `"remote"`, `"robot"` (driver gần cổng động cơ). Xây dựng từ p4/p5.
- Đưa ràng buộc vào điểm của `arrangeOpt` dưới dạng phạt mềm; vi phạm cứng thì báo ra `hints`.
- Thu bo gọn hơn: sau khi đi dây xong, thử ép bo nhỏ lại từng bước 5% cho tới khi còn đi dây được.
- **Đạt khi**: tụ lọc p5 cách chân < 8 mm mà không phải xếp tay. Diện tích bo p1 giảm ít nhất 20%.

## Đợt 8: Kiểm tra điện ERC (P1, cỡ M)
Hiện app chỉ kiểm hình học. Thêm `get_erc` / mục `erc` trong `get_drc` và một bảng trong UI:
- **Mức điện áp**: chân ra 5V nối vào GPIO 3,3V, ví dụ HC-SR04 ECHO ở p2. Cần thêm `vout`/`vmax` cho từng chân trong dữ liệu footprint. Gợi ý cầu phân áp 1k/2k.
- **I2C thiếu điện trở kéo lên** (trừ module đã có sẵn: cần cờ `pullup:true` trong footprint).
- **Module công suất / radio / ampli không có tụ lọc gần.**
- **Mạng chỉ có 1 chân** (đã có `singlePinNets`, chuyển sang ERC), chân nguồn để hở, hai chân ra nối cùng một mạng.
- **Tổng dòng trên 3V3** so với khả năng LDO của board (ESP32-S3 DevKit khoảng 500 mA). nRF24 PA+LNA + màn + LED dễ vượt.
- **Đạt khi**: p2 báo ECHO 5V. p5 không báo gì. Không báo nhầm trên 3 bộ của `bench.js`.

## Đợt 9: Đi dây ổn định hơn và MCP bền hơn (P1, cỡ M)
- **Đảo GND qua board chủ**: các chân GND trong cùng một module (ví dụ S3 có 3 chân GND) được coi là nối với nhau. Lúc đó `gndIslands` chỉ đếm đảo thật sự rời. Vẫn giữ cảnh báo "chỉ nối qua module" ở mức nhẹ. Hiện p2 đang bị báo đảo dù vẫn thông mạch.
- **Kết quả dao động giữa các seed** (p1: điểm từ 628 đến 1374):
  - Tăng `tries` tối đa lên 16, và dừng sớm khi điểm không cải thiện sau 4 seed.
  - Hiện chạy 8 seed mất hơn 120 s. Chuyển sang Web Worker để không khoá UI và chạy song song nhiều seed.
- **Lệnh chạy lâu**: `build_from_netlist`/`arrange` trả `job_id` ngay, thêm `get_job` để xem tiến độ (seed i/N, điểm tốt nhất). Relay giữ nguyên kết quả khi kết nối bị reset (đã gặp `ConnectionResetError` nhiều lần).
- **Gom schema 36 lệnh** (việc tồn ở đợt 4 trong `KE_HOACH_V7.md`): mô tả ngắn, tham số hiếm chuyển vào `get_rules`, mục tiêu dưới 2.500 token mỗi phiên.

## Đợt 10: Vùng làm việc riêng cho AI (P1, cỡ M)
Lý do: hiện agent ghi đè lên bo đang mở của người dùng. Ngày 06/12 phải sao lưu bằng tay rồi nạp lại.
- `new_doc {name}`: mở bo trong tab hoặc trang phụ, có `doc_id`. Mọi lệnh nhận thêm `doc`. Bo của người dùng không bị đụng tới.
- Trước lệnh phá huỷ đầu tiên của mỗi phiên AI (`clear_board`, `build_from_netlist`, `load_pdi`): tự chụp bản lưu và thêm mục "Khôi phục bo trước khi AI sửa" trong menu File.
- Thông báo trên UI khi AI đang điều khiển, kèm nút Dừng.

## Đợt 11: Timelapse và ảnh đẹp (P2, cỡ L), công cụ marketing
Lý do: ngày 06/12, để có cảnh "đi dây từng bước" phải nạp lại từng phần `.pdi` rồi tự đổi màu trong Python.
- **Ghi lại quá trình**: autoroute có `record:true` thì lưu từng khung (xếp linh kiện → dây bay → từng mạng → phủ đồng → silk).
- **Xuất video**: dùng WebCodecs + MediaRecorder xuất MP4/WebM, hoặc GIF. Có khổ 9:16 và 16:9, chèn logo, số liệu (kích thước, số dây nhảy, 0 DRC) và dòng chữ pindexio.com.
- **MCP**: `export_timelapse {aspect, fps, theme}` trả file. `get_image` thêm `theme` (đồng trên nền xanh rêu, tối, giấy in ủi), `scale` (độ phân giải cao), `layers` kết hợp.
- **Sau đó**: chế độ xem 3D đơn giản (đùn khối linh kiện từ `compBox`) để làm ảnh bìa.
- **Đạt khi**: tạo lại được video kiểu p1 ngay trong app, không cần script ngoài.

## Đợt 12: Thư viện và sản xuất (P3)
- Trình tạo footprint từ datasheet: nhập bước chân, số chân, kích thước thân.
- BOM có giá và link mua (Shopee/LCSC). Dùng `affiliates.js` sẵn có.
- Xuất Gerber + drill để đặt xưởng, và PDF in ủi đã lật gương. Kiểm thật một lần: ăn mòn 1 mạch và đặt xưởng 1 mạch.
- Nguồn từ pin/LiPo có mạch sạc: thêm module TP4056 và tính tổng dòng.

---

## Thứ tự và mốc
| Tuần | Việc | Kết quả để deploy |
|---|---|---|
| 1 | Đợt 5 (B1–B5) + chạy bench5 làm mốc trên v7 | Deploy nhỏ: web + relay |
| 2–3 | Đợt 6 (tự đổi chân) | Video "0 dây nhảy chỉ bằng 1 nút" |
| 3–4 | Đợt 7 (ràng buộc khi xếp) + Đợt 9 (đảo GND, Worker) | |
| 5 | Đợt 8 (ERC) + Đợt 10 (vùng làm việc riêng cho AI) | Deploy lớn |
| 6–7 | Đợt 11 (timelapse) | Chuỗi video TikTok mới tạo từ app |
| sau | Đợt 12 | |

## Theo dõi
- [ ] Đợt 5 · [ ] Đợt 6 · [ ] Đợt 7 · [ ] Đợt 8 · [ ] Đợt 9 · [ ] Đợt 10 · [ ] Đợt 11 · [ ] Đợt 12
- Mốc bench5 trên v7 (chưa chạy): ghi kết quả vào `tools/bench5/README.md` trước khi bắt đầu Đợt 5.
