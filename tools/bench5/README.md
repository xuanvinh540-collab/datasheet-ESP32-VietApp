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
