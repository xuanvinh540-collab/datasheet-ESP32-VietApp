# Kế hoạch v7 (lập 2026-12-03) – trạng thái

Nguồn: bản sao `pindexio-v6a`; commit `823e2d7` = việc đang dở từ v6a (nối/tách chân, lật mặt Front/Back…).
Web đang chạy: v6a (site 5d86e16b). Căn cứ: thống kê 20/11 → 03/12 (350 phiên).
Thử: `python tools/serve.py . 8862` → http://localhost:8862/#pcblab

## Đợt 1 – MCP (commit c402690) – XONG
| Việc | Phương án chọn (bỏ phương án kia vì) | Kiểm |
|---|---|---|
| Agent gọi lệnh khi chưa có tab (~76 lỗi) | Relay chờ tab 20 s, quá hạn trả `NO_TAB` + link `https://pindexio.com/?ai=MÃ` (bỏ "chỉ sửa câu lỗi": người mới không hiểu mã phòng) | link tự mở PCB Maker + tự nối: đã thử local. Relay: chưa deploy |
| Board `"s3"` | Tự khớp theo đoạn tên id | load_pdi mcu "s3" → OK |
| Chân `12`/`GPIO12` | App tự chuẩn hoá (bỏ "bắt agent học tên chuẩn") | OK |
| Mạng vào board chủ | `net_alias` + giá trị `GPIO4` → `IO4`; trả `singlePinNets` | OK |
| `MY:` linh kiện tự tạo | Báo rõ lý do + cách làm (bỏ "gửi footprint qua lệnh": tốn công, ít dùng) | OK |
| ILI9341 tự nối T_*/SD_* | Agent khai `nets` → chân không khai để trống (đánh dấu `unwired`); người làm tay không đổi | OK |
| Gốc toạ độ module | `add_part {anchor:"center"}` | OK |

## Đợt 2 – lỗi JS (commit d3a4862) – XONG
- `sketchwb-pcb.js`: mọi `getElementById('swb-…')` qua `$g()` an toàn null (chọn thay vì dò từng đường lỗi: rẻ, chặn cả lỗi chưa biết).
- Khung nổi (dock): vị trí kẹp bằng CSS `min()` trong màn hình; vào/ra fullscreen tự `fit()`. (Bỏ "reset bố cục khi fullscreen": mất bố cục người dùng.)

## Đợt 3 – UX/UI (commit 20da22a) – XONG
- Bo trống: 3 nút giữa bản vẽ Mở mạch mẫu / Lấy mạch từ Wiring / Thêm linh kiện, tự ẩn khi có linh kiện (bỏ "tự mở hộp Template": chặn người dùng).
- Thanh công cụ tràn: nút cuối tự dồn vào "⋯"; Xuất, AutoRoute luôn hiện (bỏ "xuống 2 hàng": mất chỗ bản vẽ).
- Điện thoại: thanh trên 1 hàng (cao 70 px, trước 418 px) + "⋯" (bỏ "đóng sẵn ngăn": người mới không thấy công cụ).
- Nhãn: Link → Nối chân, Mass → Phủ đồng, Pin comps → Cặp chân, Sketch Props → Thuộc tính Sketch. Giữ Snap/AutoRoute/Dim (thuật ngữ EDA chuẩn).

## Đợt 4 – việc tồn (commit cuối) – XONG một phần
- [x] Dây nhảy có vỏ bỏ `lineOK`: đã có sẵn.
- [x] Xoá Pad đơn giữ dây: sửa nhận biết Pad đơn (theo `pads`, trước dùng `pins` nên không bao giờ đúng) cho cả UI và MCP `remove_part`.
- [x] Vẽ tay: đầu dây/chỗ cắt dùng kiểm `manual` (khe 0,2 mm như DRC), chỉ chặn khi đè chân khác mạng. Chưa thử bằng tay.
- [x] Relay INSTRUCTIONS + llms.txt: currents, tên chân, net_alias, singlePinNets, NO_TAB.
- [ ] Autoroute theo dây bay người dùng sửa: HOÃN – đụng công cụ Nối/tách chân đang dở trong base.
- [ ] Bo rộng, tự nối đảo GND, gom schema 36 lệnh (~5.300 token/phiên): để đợt sau.
- [ ] Feedback "lỗi về fileet route": cần thêm chi tiết. Lọc lượt thử `test-claude*`: làm ở Google Sheet.

## Deploy (chưa làm – cần OK)
1. Backup tag site + bản chép `mcp-worker`.
2. Merge 3 bên v7 → site (giữ affiliates/analytics), `node tools/build-seo.js`, push main.
3. `mcp-worker`: chép `tools/mcp_tools.json` → `src/tools.json` (đã giống), `npx wrangler deploy`.

## Phát hiện từ tools/test-mcp.js (2026-12-03)
- 3 template cũ lỗi DRC (có sẵn từ trước, cả trên web thật): `soic8-breakout` 12 "sát chân" (pad SOIC 1,27), `led-0603` và `adapter-254-127` chân/lỗ sát lỗ bắt vít góc (tính năng lỗ bắt vít thêm sau). Cần sửa template hoặc tắt lỗ bắt vít cho bo nhỏ.
