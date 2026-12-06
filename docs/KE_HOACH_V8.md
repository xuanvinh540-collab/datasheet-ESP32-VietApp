# Kế hoạch phát triển v8 (lập 06/12/2026)

Gộp từ 3 nguồn:
- `KE_HOACH_NANG_CAP_SAU_5_DU_AN.md`, bản gốc ở thư mục cũ `pindexio-v7`, lập sau đợt dựng 5 mạch qua MCP để làm video;
- việc đã làm từ 03/12 đến 06/12 nhưng chưa được ghi vào kế hoạch;
- việc còn tồn trong `KE_HOACH_V7.md`.

Repo: `W:\AI\Pindexio\site`, nhánh `v7` = dev, `main` = web. Quy trình chạy, kiểm và deploy xem `PROJECT.md`.

## 0. Hiện trạng (06/12)
**Đã deploy**
- v7: commit `76ef661d`, ngày 03/12.
- v7b: commit `cdd10ec8`. Gồm nhóm nút kéo thả, bỏ nhãn nhóm và nút Cơ bản, khung nổi tự về mặc định, thẻ meta mobile.
- Bưu điện MCP: bản `d7fe86fb`, 32 lệnh hiện.

**Đã sửa trên `v7`, chưa deploy**
- `26b1c275`: kéo nhóm nút không còn kẹt sau nấc đầu, tay nắm 2 cột chấm.
- `9d410407`: ô tick bật/tắt cụm chân **Cảm ứng `T_*`** và **Thẻ SD `SD_*`** trong Properties. Bỏ tick thì chân để trống và dây nối vào bị xoá; tick lại thì nối lại; 1 bước Hoàn tác. Đây là giải pháp phía người dùng tay cho cùng vấn đề với lỗi B1.

**Các mốc đã có trong v7, kế hoạch gốc không nhắc**
- Chuẩn hoá tên chân, board và mạng: `GPIO4`→`IO4`, board `"s3"`, `net_alias`.
- `singlePinNets`, `NO_TAB` kèm link `?ai=`, `anchor:"center"`.
- Chân không khai trong `nets` thì để trống (`unwired`).
- DRC tính khe hở theo hình chữ nhật thật của chân.
- Ưu tiên cặp chân người dùng tự nối (`S.ratPref`).
- `join_gnd` chỉ giữ kết quả khi số đảo giảm.
- Ô độ rộng dây và nút chọn cả mạng.
- Kiểm thử: `tools/test-mcp.js` 14 ca, CI GitHub (`tools/ci-browser.js`).

**Chỗ đã cũ trong kế hoạch gốc, đã chỉnh ở bản này**
- Web không còn chạy v6a: đang chạy v7b.
- Chỉ còn 1 danh sách lệnh là `tools/mcp_tools.json`. Không còn `mcp-worker/src/tools.json`.
- Còn 32 lệnh hiện, không phải 36. Lệnh hiếm đã gắn cờ `hidden`.
- Không cần `git config safe.directory` nữa.
- Bộ thử `tools/bench5/` và `tools/bench.js` đã chép vào repo.

**Lệnh MCP mới hoặc tham số mới phải sửa 3 chỗ:** `tools/mcp_tools.json`, `INSTRUCTIONS` trong `mcp-worker/src/index.js`, và `llms.txt`.

## Nguyên tắc
- Mỗi đợt làm trên nhánh riêng tách từ `v7`. Xong thì gộp về `v7`.
- Mỗi đợt phải:
  - đạt `node tools/test-mcp.js` (thêm ca mới cho lỗi vừa sửa);
  - đạt `tools/bench5` (5 mạch);
  - không xấu hơn mốc trong `tools/bench5/README.md`.
- Trước mỗi bước, so ít nhất 2 phương án và chọn phương án tốt hơn. Ưu tiên cách người mới dùng được ngay.
- Gom nhiều đợt rồi deploy một lần. Push `main` phải có OK của chủ dự án.
- Ưu tiên:
  - **P0**: làm ngay;
  - **P1**: tạo khác biệt;
  - **P2**: marketing;
  - **P3**: để sau.
- Cỡ việc:
  - **S**: tối đa ½ ngày;
  - **M**: 1–2 ngày;
  - **L**: 3–5 ngày.

---

## Đợt 5: Mốc đo + sửa 5 lỗi MCP (P0, M)
**5.0 Đo mốc trên v7.** Kết quả trong README hiện là của v6a. Chạy lại `bench5` và ghi kết quả trên v7 vào README trước khi sửa bất cứ gì.

| # | Lỗi | Đã đối chiếu với mã v7 | Sửa | Kiểm |
|---|---|---|---|---|
| B1 | `nets:{T_CS:null}` vẫn bị tự nối | **Còn.** Trong `build_from_netlist`, `unwired` chỉ được đặt cho chân **không có** trong `nets` (`!(pd.name in c.nets)`). `null` vẫn tính là "có" | Trong `addComp`/`set_nets`: chân có giá trị `null` hoặc `""` thì đánh dấu `unwired`. Dùng chung đường mã với ô tick cụm chân (`cmd.setGroup`). Có thể thêm tham số `pin_groups:{T_:false, SD_:false}` | Ca mới trong `test-mcp`. p4 bản dùng `null`: số dây nhảy không nhiều hơn bản dùng `NC_` |
| B2 | `currents` làm đường mảnh hơn mặc định | Dòng ~9109/9169 (`fitW`, `netWant`). Cần đọc kỹ thêm | Lấy `max(độ rộng mặc định, min(w_IPC, giới hạn chỗ))`. Đường vẫn hẹp thì ghi vào `hints` | p2 chỉ dùng `currents`: VM ≥ 1,0 mm, `check_current` đạt |
| B3 | Độ rộng theo mạng của bo trước còn sót lại | **Còn.** Có `S.netW = {...S.netW, ...net_widths}`. `clear_board` chỉ xoá khi có `reset_widths` | `build_from_netlist` và `clear_board` mặc định xoá `netW`/`netI`/`netWant`. Thêm `keep_widths:true` để giữ | Chạy p2 rồi p1: `netWidths` của p1 rỗng |
| B4 | `lock:true` bị bỏ qua khi tự xếp | Nghi linh kiện khoá không được coi là vật cản, và `fitBoardTo` dời cả nhóm | Linh kiện khoá là vật cản cố định. Dời bo thì dời cả nhóm theo board chủ. Trả về `lockedParts` | p5: khoá S3, nRF24, C1. Tụ cách chân VCC < 8 mm |
| B5 | `set_nets` không nhận `NC_…` | Chưa tìm thấy trong mã | Tái hiện trước. Quy ước chính thức: `null` = để trống | Có ca tái hiện |

Thêm: khi `nets` có giá trị lạ, thông báo lỗi phải nêu tên chân và cách khai đúng.

## Đợt 6: Tự đổi chân GPIO (P1, L), tính năng đáng giá nhất
Giữ như kế hoạch gốc, nối với phần đã có:
- **Dữ liệu chân:** dùng lại `H.pref`/`H.risky` và bảng bus đang có. Thêm khả năng của từng chân: ADC, chỉ vào, strapping, USB, PSRAM.
- **Mạng được đổi:** mạng `SIG` nối 1 GPIO, và bus mềm.
- **Không được đổi:**
  - nguồn;
  - mạng người dùng đã ghim, gồm cặp chân trong `S.ratPref`;
  - chân `lock`;
  - chân `unwired`.
- **Thuật toán:**
  1. Chiếu chân lên cạnh đối diện.
  2. Ghép bằng Hungarian, chi phí = độ dài + phạt chỗ dây bắt chéo.
  3. Chạy autoroute và chỉ giữ kết quả khi `score` tốt hơn.
- **MCP:** tham số `pin_swap:true`, trả bảng `pinMap` (mạng: chân cũ → chân mới) để AI sửa firmware theo.
- **UI:** nút "Tối ưu chân" đặt trong nhóm Bo mạch, có bảng xem trước và Hoàn tác.
- **Đạt khi:**
  - tổng dây nhảy của p1 và p3 giảm ít nhất 30%;
  - p5 không gán tay vẫn ra 0 dây nhảy.

## Đợt 7: Xếp linh kiện có ràng buộc (P1, L)
- **Các ràng buộc:** `near`, `group`, `edge`, `zone`, `align`.
- **Tự sinh ràng buộc:**
  - tụ lọc nằm gần chân nguồn;
  - cổng nguồn ra mép bo;
  - anten ra mép bo và không phủ đồng bên dưới.
- **Mẫu bố cục:** `gamepad`, `remote`, `robot`.
- **Thu bo:** sau khi đi dây, ép bo nhỏ dần 5% mỗi bước. Phần này gộp việc tồn "bo rộng" của v7.
- **Đạt khi:**
  - tụ lọc p5 cách chân < 8 mm mà không phải xếp tay;
  - diện tích bo p1 giảm ít nhất 20%.

## Đợt 8: Kiểm tra điện ERC (P1, M)
- **Lỗi cần bắt:**
  - mức 5 V vào chân 3,3 V (có thêm `vout`/`vmax` cho chân). Đã có cảnh báo `S.hot`, chuyển vào ERC;
  - I2C thiếu điện trở kéo lên (cờ `pullup` ở module có sẵn);
  - module công suất hoặc radio thiếu tụ lọc;
  - mạng chỉ có 1 chân (`singlePinNets` đã có);
  - tổng dòng 3V3 vượt khả năng LDO.
- **Hiển thị:** bảng ERC trong panel bên phải. Chỉ hiện khi có lỗi, theo nguyên tắc không tự thêm thông báo thừa.
- **Đạt khi:**
  - p2 báo ECHO 5 V;
  - p5 không báo gì;
  - `bench.js` không báo nhầm.

## Đợt 9: Đi dây ổn định + MCP bền (P1, M)
- **Đảo GND qua board chủ:** các chân GND trong cùng một module được coi là đã nối với nhau. Gộp việc tồn "bo S3 còn 3 đảo".
- **Giảm dao động giữa các seed:**
  - nâng `tries` tối đa lên 16, dừng sớm khi điểm không cải thiện sau 4 seed;
  - chạy route trong **Web Worker** để không khoá giao diện. Việc này cần tách lõi route ra khỏi `pcblab.js`, đúng vào việc "tách module" đã hoãn trước đây. Làm bước tách này trước.
- **Lệnh chạy lâu:** trả `job_id` và thêm lệnh `get_job`. Relay giữ kết quả khi kết nối bị reset.
- **Rút schema MCP:** từ khoảng 5.400 token xuống dưới 2.500 token mỗi phiên. Mô tả ngắn lại, tham số hiếm chuyển vào `get_rules`.

## Đợt 10: Vùng làm việc riêng cho AI (P1, M)
- `new_doc`, và mọi lệnh nhận thêm `doc`, để không ghi đè bo của người dùng.
- Trước lệnh phá huỷ đầu tiên của phiên: tự chụp bản lưu và thêm mục "Khôi phục bo trước khi AI sửa" trong menu Tệp.
- Chỉ báo "AI: PCB-XXXX" đã có. Thêm nút Dừng vào đó, không thêm hộp thông báo mới.

## Đợt 11: Timelapse và ảnh đẹp (P2, L)
- Autoroute `record:true` lưu từng khung.
- Xuất MP4/WebM/GIF khổ 9:16 và 16:9.
- MCP `export_timelapse`.
- `get_image` thêm `theme`/`scale`.
- Sau đó: chế độ xem 3D đơn giản để làm ảnh bìa.
- **Đạt khi:** tạo lại được video kiểu p1 ngay trong app.

## Đợt 12: Thư viện và sản xuất (P3)
- Trình tạo footprint.
- BOM có link mua, dùng `affiliates.js`. Cần chốt trước việc giữ hay gỡ thẻ mua hàng.
- Gerber + PDF in ủi.
- Kiểm thật: ăn mòn 1 mạch và đặt xưởng 1 mạch.
- Module TP4056.

## Việc lẻ (S, chen vào lúc rảnh)
- Thử bằng tay phần ưu tiên `ratPref` và chế độ vẽ tay (`holeOK` manual).
- Xem kết quả CI trên GitHub. Cần `gh auth login`.
- Dời `pcb-lab2`, `pindexio-v6a`, `pindexio-v7` vào `_luu_tru`, sau khi đã chép bench và kế hoạch sang repo.
- Bản vẽ trống trên web: đang chờ ảnh Console có lỗi đỏ từ người dùng.

---

## Thứ tự và mốc
| Tuần | Việc | Deploy |
|---|---|---|
| 1 | Đợt 5 (5.0 đo mốc, B1–B5) + 2 commit chưa deploy | **Deploy nhỏ:** web + relay |
| 2–3 | Đợt 6 (tự đổi chân) | Video "0 dây nhảy bằng 1 nút" |
| 3–4 | Tách lõi route (bước đầu Đợt 9) → Đợt 7 + phần còn lại của Đợt 9 | |
| 5 | Đợt 8 + Đợt 10 | **Deploy lớn** |
| 6–7 | Đợt 11 | Chuỗi video tạo từ app |
| sau | Đợt 12 | |

## Theo dõi
- [x] 5.0 mốc v7 (ghi trong `tools/bench5/README.md`)
- [x] Đợt 5: B1–B4 xong (commit 67546ab2), B5 không tái hiện được. Còn: p2i chỉ dùng `currents` cho bo to → Đợt 7 và 9
- [x] Đợt 6 (phần chính): `pin_swap` + `pinMap` + nút "Tối ưu chân", chỉ giữ khi không kém. p4 1→0 dây nhảy; p1/p3 chưa giảm 30% . Lượt 2 (06/12): chạy mọi seed với chân gốc → đổi chân trên bản tốt nhất → chạy lại mọi seed, chỉ giữ khi không kém. p2/p3 thử rồi bỏ (không tốt hơn); p1 gần như không có chân đổi được (màn SPI + cảm biến analog/bus). Mốc p1 "3 dây nhảy" cũ là seed 6 bo 226×117, điểm kém hơn. Muốn giảm thêm phải sửa cách đi dây / cân điểm (Đợt 7/9)
- [ ] Đợt 7
- [ ] Đợt 8
- [ ] Đợt 9
- [ ] Đợt 10
- [ ] Đợt 11
- [ ] Đợt 12
