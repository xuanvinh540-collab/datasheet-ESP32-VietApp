# Bộ thử hồi quy: 5 mạch dựng qua MCP (06/12/2026)

`pN.json` là tham số `build_from_netlist` đã dùng, chạy trên web v6a. File `.pdi` kết quả nằm ở `Z:\AI\Pindexio\video-pindexio\mach-pdi\`.

| File | Mạch | Kết quả v6a (mốc so sánh) |
|---|---|---|
| p1.json | Trạm thời tiết (ST7789, DHT22, LDR, còi) | 141×86 mm · 6 dây nhảy · 0 DRC · 1 đảo GND |
| p2.json | Xe robot (TB6612, HC-SR04, LM7805) | 122×98 mm · 3 dây nhảy · 0 DRC · check_current đạt |
| p3.json | Loa AI (INMP441, MAX98357A, WS2812) | 116×95 mm · 2 dây nhảy · 0 DRC |
| p4.json | Máy game (ILI9341, D-pad) | 135×98 mm · 1 dây nhảy · 0 DRC (xếp tay toàn bộ) |
| p5.json | Tay điều khiển RC (nRF24 PA+LNA, OLED) | 126×91 mm · 0 dây nhảy · 0 DRC · 0 đảo GND (xếp tay toàn bộ) |

Lưu ý: p2–p5 có đặt tên `NC_<chân>` cho chân không dùng, để tránh lỗi gán `null` (lỗi B1 trong `KE_HOACH_NANG_CAP_SAU_5_DU_AN.md`). Khi sửa xong B1, thêm một bản dùng `null` để thử.

Cách chạy: mở PCB Maker, gửi `build_from_netlist` với nội dung từng file. Sau đó ghi `board`, `jumpers`, `drcCount`, `unroutedCount`, `gndIslands` và thời gian chạy vào bảng mốc.

## Mốc v7 và sau Đợt 5 (06/12/2026, chạy máy bằng `node tools/bench5/run.js 8863 p1,p2,p2i,p3,p4,p4n,p5`)
| Mạch | v7 trước Đợt 5 | Sau Đợt 5 (B1–B4) |
|---|---|---|
| p1 | 172×104 · 4–6 dây nhảy · 0–1 đảo GND (dao động theo thời gian chạy) | 172×104 · 5 dây nhảy · 0 đảo |
| p2 | 173×104 · 7 dây nhảy · 5 đảo | 148×98 · 3 dây nhảy · 5 đảo · dòng đạt |
| p2i (chỉ `currents`) | – | 225×125 · 8–9 dây nhảy · dòng đạt (bo to: việc của Đợt 7/9) |
| p3 | 138×97 · 2 dây nhảy · 1 đảo | như cũ |
| p4 / p4n (`null` thay `NC_`) | 136×100 · 1 dây nhảy · 2 đảo | như nhau: B1 đạt |
| p5 | 130×92 · 0 dây nhảy · 0 đảo | như cũ |

Lưu ý: kết quả đi dây phụ thuộc tốc độ máy (giới hạn thời gian), tab ẩn chạy chậm hơn nhiều. Chạy khi tab PCB Maker đang hiện.
B5 (`set_nets` không nhận `NC_…`): không tái hiện được trên v7.

## Đợt 6: `pin_swap` (06/12/2026, hậu tố `s` trong run.js, tab đang hiện)
| Mạch | Không đổi chân | `pin_swap:true` |
|---|---|---|
| p1 | 5 dây nhảy | 5 (không tìm được cách đổi tốt hơn) |
| p2 | 3 dây nhảy · 5 đảo | như cũ (cách đổi 6 chân cho 13 dây nhảy + 2 DRC: bị loại) |
| p3 | 2 dây nhảy | như cũ |
| p4 | 1 dây nhảy | **0 dây nhảy**, đổi 5 chân |
| p5 | 0 dây nhảy | như cũ |
Chưa đạt mục tiêu giảm 30% dây nhảy cho p1/p3. Ghi nhận: một lần chạy lỗi (đổi chân dồn qua nhiều seed) cho p1 còn 3 dây nhảy → hướng tiếp: lượt 2 bắt đầu từ cách gán tốt nhất của lượt 1.

### Đợt 6 lượt 2 (06/12/2026): 2 lượt seed, chỉ giữ khi không kém
- p1s: 5 dây nhảy, không có chân đổi được
- p2s: 3 dây nhảy, thử 6 chân, bỏ
- p3s: 2 dây nhảy, thử 4 chân, bỏ
- p4s: 0 dây nhảy, đổi 5 chân (bo đặt sẵn, không qua 2 lượt)
- p5s: 0
