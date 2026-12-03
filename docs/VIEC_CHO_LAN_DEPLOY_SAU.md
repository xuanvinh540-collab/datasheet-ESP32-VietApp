# Việc gom lại cho lần deploy sau (ghi 2026-11-20)

Sửa trong `pcb-lab-mobop_5` trước, rồi gộp vào `W:\AI\Pindexio\site` + `node tools/build-seo.js` + push 1 lần.
"Bưu điện" MCP sửa ở `W:\AI\Pindexio\mcp-worker`, deploy bằng `npx wrangler deploy`.

## Đã làm 2026-11-21 (CHƯA deploy) – dây tầng 2 + luật thân linh kiện
- Web (`js/pcblab.js`, `css/pcblab.css`, `sketchwb/*`): dây tầng 2 (có vỏ) khi autoroute kẹt + lượt quét cuối; autoroute không cho dây trần / lỗ đi dưới thân linh kiện ngồi sát bo (module ≥ 300 mm² chỉ cảnh báo); cảnh báo lắp ráp trong bảng bên phải; Sketch Route: Output Copper/Paint/Saw, nút Exit dưới Finish, Cancel → Back.
- MCP phía web (tự cập nhật khi deploy web): get_geometry / autoroute trả `insulated`, `onPin`; autoroute trả `how`, `warnCount`, gợi ý khi > 8 dây tầng 2; get_drc trả `warnings`; get_rules có `insulated`, `bodyKeepout`.
- **Cần deploy bưu điện** (tham số mới): chép `tools/mcp_tools.json` sang `mcp-worker` (`tools.json`) rồi `npx wrangler deploy`. Tham số mới: autoroute `insulated`, `max_insulated`; set_route_config `insulated`, `max_insulated`; add_jumper `insulated`. Deploy web và bưu điện cùng lúc.
- Backup trước khi sửa: `Z:\AI\Pindexio\pcb-lab-mobop_5_backup_20261121_1642` và `..._20261121_1737_truoc-mcp`.
- Bảng "Tạo bo PCB" (Module PCB): ô số hiện đúng kích thước bo đang có, sửa là bo đổi theo (1 bước Hoàn tác).
- **Save to My parts** (File, thay "Lưu bo thành template…"; nút cũ thành "Download .pdi"): lưu cả bo thành khối `kind:"pcb"` trong Linh kiện của tôi (chọn chân nối ra ngoài, mặc định header/J*). PCB Maker: đặt như linh kiện, coi là bo riêng (không tính vùng cấm thân). "Open in Module PCB" mở bản gốc để sửa, lưu đè cùng id; chân đổi → bo đang dùng hiện cảnh báo + nút "Đã kiểm". Backup: `..._20261121_1823_truoc-mypcb`.
- PCB Maker đổi board: bo có linh kiện → hỏi Keep parts / New board / Cancel. Keep parts: thay board chủ tại chỗ cũ, gán lại chân (bus theo bảng bus, GPIO lấy chân rảnh, nguồn giữ), bỏ đường đồng nối tới board, dời linh kiện bị đè, báo chân thiếu. Mở PCB Maker từ trang board khác cũng hỏi. Thẻ board có hình bấm để xổ danh sách board có hình; ô chọn chữ phía trên giữ nguyên. Backup: `..._20261121_1836_truoc-doiboard`.
- **Lan mạng theo đồng thật + MCP khối bo + lỗ bắt vít + cảnh báo GND** (21:56):
  1. `propagateCopperNets()` trong `analyze()`: chân nút/module đang trống (`null` / `~n` / `SWB_n`) mà đường đồng / dây nhảy nối thông tới chân board chủ hoặc mạng thật thì tự nhận mạng đó (khắc phục lỗi vẽ Sketch Route qua dây nhảy hiện dấu `×` ở sơ đồ khối).
  2. Thêm board chủ sau khi đã đặt nút/module (`reautoForHost`): tự động gán các chân `SIG`/bus còn trống. Khi hết chân GPIO an toàn (`H.pref`), giữ `null` và hiện toast báo rõ chân thiếu + gợi ý chân khởi động/USB (`H.risky`), không tự gán ngầm.
  3. MCP thêm cặp lệnh `save_board_as_mypart` và `open_mypart_source`; bổ sung nhắc gọi `get_image` trong `hints` của `autoroute` / `build_from_netlist`, mô tả tool (`tools/mcp_tools.json`, `mcp-worker/src/tools.json`), `mcp-worker/src/index.js` (`INSTRUCTIONS`) và `llms.txt`.
  4. Thêm footprint lỗ bắt vít `mount_m2` (Ø2,2) và `mount_m3` (Ø3,2); bổ sung kiểm tra né 4 lỗ bắt vít góc (`mountHoles()`) trong `autoroute`, `holeOK` và `drc`.
  5. Cảnh báo `warnings` trong `get_drc` / `analyze()` khi mảng phủ đồng GND bị chia thành nhiều đảo rời nhau hoặc có cổ chai đồng GND hẹp (`< 0,7 mm`).
  - Backup trước khi sửa: `Z:\AI\Pindexio\pcb-lab-mobop_5_backup_20261121_2156_truoc-fix-net-mcp` và `Z:\AI\Pindexio\backups\mcp-worker_backup_20261121_2157`.

- **Jumper theo hướng mới (23:46, ĐANG CHỜ CHỌN)**: bỏ dây dài chân-tới-chân và hàn vào chân. Mọi jumper có pad riêng, đồng dẫn tới sát chỗ kẹt; phương án cuối cho jumper bắt chéo jumper khác (tự tô vàng = dây có vỏ, tính lại mỗi lần) hoặc pad xa (≤ 12 mm, đoạn nối bẻ 1 góc). Không đặt được pad → để nét đứt. Đánh đổi đo được: bo dày còn 2 nét đứt và chậm 11–16 s (bản cũ 0 nét đứt, 1,5–4,4 s). Tăng tốc trước đó: analyze chỉ lan mạng khi bo đổi; gỡ-đi-lại tối đa 2,5 s. Backup: `..._20261121_2309_truoc-tangtoc`, `..._20261121_2346_truoc-jumper-vang`.

## Đã chốt sẽ làm
- [x] **`/llms.txt`** ở gốc web: giới thiệu Pindexio, cách nối MCP `https://mcp.pindexio.com/mcp?room=<MÃ>`
      (mã do người dùng lấy ở File → Kết nối AI), danh sách 13 lệnh, thứ tự nên gọi
      (get_state → list_parts → add_part → autoroute → get_drc), dặn AI **không mở trình duyệt bấm chuột**.
- [x] **Hướng dẫn trong bưu điện** (`INSTRUCTIONS` ở `mcp-worker/src/index.js`): nói rõ tab đã mở sẵn, mọi thao tác qua MCP,
      xem kết quả bằng get_state / get_drc, không điều khiển trình duyệt.
- [x] Lệnh **`add_parts_batch`**: nhận danh sách linh kiện (+ tuỳ chọn `autoroute: true`, trả kèm DRC) trong 1 lệnh;
      đặt cả lô là 1 bước Hoàn tác, linh kiện lỗi thì báo riêng từng cái, không huỷ cả lô.
- [ ] **AI không tự dùng autoroute** (Claude nối dây bằng tay, chậm, nhiều lỗi):
      viết lại mô tả lệnh: gán mạng cho chân qua `nets` khi add_part → gọi `autoroute` → `get_drc`; nói rõ KHÔNG tự vẽ dây / không nhét dây vào load_pdi.
      `autoroute` trả tóm tắt rõ: số mạng đã nối, mạng chưa nối, lỗi DRC, gợi ý (nới bo, Sắp xếp, đổi độ thoáng).
      Thêm lệnh `arrange` (Sắp xếp có seed) để AI thử vài kiểu rồi autoroute lại. Cần xem log 1 phiên Claude thật để biết vì sao nó né autoroute.
- [x] (tuỳ chọn) lệnh **`get_image`** trả ảnh nhỏ của bo để AI "nhìn" 1 lần thay vì chụp màn hình.

## Chiến lược chung (cho mọi agent, không riêng Claude)
1. [x] Dồn "trí khôn" vào app, không bắt agent tự nghĩ: lệnh cấp cao `build_from_netlist` (linh kiện + nối chân → app tự xếp nhiều seed, đi dây, đổ GND, DRC, chọn bản tốt nhất, trả báo cáo).
2. [x] Tự mô tả: instructions + llms.txt + get_rules + mô tả lệnh có ví dụ; lỗi trả về phải kèm cách sửa.
3. Phản hồi bằng số, không bằng ảnh: mạng chưa nối, lỗi DRC, diện tích, số dây nhảy, điểm tổng → agent so phương án.
4. Bộ thử chuẩn 5–6 mạch mẫu chạy với Claude, Gemini (Antigravity), GPT (Cursor); đo số lệnh, token, thành công.
5. Bưu điện ghi thống kê ẩn danh: lệnh nào hay lỗi / bị gọi lặp → biết agent kẹt ở đâu.
6. Tương thích: chuẩn MCP nhiều phiên bản, báo tiến độ cho lệnh dài, không chặn User-Agent phổ biến, giữ bản MCP chạy local cho app không hỗ trợ URL.

## Góp ý từ agent đã dùng thật (2026-11-20) – xếp theo ưu tiên
**Nhóm A – làm trước (agent đang phải tự đoán / làm vòng):**
- [x] `get_geometry`: toạ độ thế giới từng chân (đã xoay), bán kính, mạng; viền bo (cả poly); đường đồng, dây nhảy, lỗ.
- [x] `export_pdi`: trả nguyên file .pdi (agent khỏi đọc localStorage).
- [x] `load_pdi` báo lỗi thật (hiện bỏ qua chuỗi lỗi của loadProjectText, luôn ok:true).
- [x] Sửa linh kiện: `move_part`, `rotate_part`, `remove_part`, `set_nets`, `clear_board`.
- [x] `autoroute` có tuỳ chọn: chỉ các mạng chỉ định, cấm/giới hạn dây nhảy, độ rộng theo mạng; trả danh sách kết nối thất bại.
      + `set_net_width(net, w)`, `add_trace`, `add_jumper`, `delete_trace`. (Hiện chỉ 1 độ rộng tín hiệu + mạng nguồn cố định GND/3V3/5V → dây pha bị 0,6 mm.)
- [x] `batch` chung (gộp với ý add_parts_batch): nhiều thao tác 1 lần gọi, trả kết quả từng bước.
- [x] `instructions` của bưu điện + `get_rules`: khe hở 0,5 mm, pad mặc định, dây nhảy 2,54–10,16 mm lỗ Ø0,4, quy ước xoay (kiểm lại trong code trước khi ghi),
      tên chân header 2 hàng, `HDR:` lấy tên chân làm mạng; quy trình: GND đổ đồng, tín hiệu ngắn trước, dây công suất rộng, kiểm dòng cuối.
- [x] Thời gian chờ: autoroute bo lớn có thể quá 25 s (bưu điện) / 10 s (bản local) → cho lệnh dài chờ lâu hơn hoặc báo "đang chạy".

- [x] Lệnh **đổ đồng GND** (`pour_gnd` hoặc tuỳ chọn trong autoroute): app đã có "phủ mass GND", chỉ cần mở qua MCP.
- [x] **autoroute nói rõ chỗ phải bắc dây nhảy** trên mạch 1 mặt (mạng nào, đoạn nào kẹt) – agent đã phải tự viết router A* riêng vì thiếu cái này.
- [x] Trong instructions thêm bài học bố cục: tách header / tín hiệu điều khiển theo từng khối (vd từng pha), GND đổ đồng thay vì đi dây,
      đặt bố cục 1 lần cho đúng rồi mới autoroute (agent đã thử 5 lần, nghĩ trước sẽ bớt ~một nửa).

**Nhóm B – nên làm:**
- [x] `check_current` theo IPC-2221 (khai báo dòng theo mạng → báo đoạn đồng quá hẹp; kèm chiều dài, điện trở mạng).
- [x] `get_image` (SVG/PNG, 2 mặt).
- [x] Footprint chuẩn: DIP-8, TO-220, cầu đấu vít 5,08, shunt 2512 (`dip8`, `to220`, `term2_508`, `term3_508`, `smd_2512`). Chưa làm: chỉnh lỗ/pad riêng trong add_part (header thì dùng mã pinHdr_… tuỳ biến).

**Nhóm C – đã có / chỉ cần ghi rõ:**
- [x] Mã phòng: đã hiện trong File → Kết nối AI và giữ nguyên khi tải lại tab; tab Chrome của người dùng nối được ngay
      (mở pindexio.com trong Chrome → Bật). Có thể thêm chỉ báo nhỏ "AI: PCB-XXXX" luôn hiện khi đang bật.
- [x] User-Agent `Python-urllib` bị Cloudflare chặn: ghi vào llms.txt / instructions (dùng httpx, requests, node, curl đều được).

## Phát hiện khi thử mạch động cơ 5 A (2026-11-23, build_from_netlist 12 linh kiện: 0 chưa nối, 0 DRC, 6,2 s)
- [x] Mạng dòng lớn (MOT_N, SRC 5 A) bị đi qua **dây nhảy** → cấm dây nhảy cho mạng có dòng/độ rộng lớn (hoặc chỉ cho dây nhảy cỡ to), và `check_current` phải tính cả dây nhảy (hiện chỉ xét đường đồng).
- [x] `build_from_netlist` / `autoroute` nhận `currents` (A theo mạng) → tự tính độ rộng theo IPC-2221 (agent khỏi đoán `net_widths`; 5 A cần ~2,8 mm, agent đặt 2 mm nên check_current báo hẹp).
- [x] (điểm chấm phạt đảo GND, chưa tự nối) Đổ đồng GND bị chia **2 đảo** (cảnh báo ở U3) → build tự nối đảo (dây nhảy/đường đồng) hoặc tính vào điểm chấm, không chỉ cảnh báo.
- [ ] Bo hơi rộng (140×64 cho 12 linh kiện) → thử thêm seed/`fit` gọn hơn, ưu tiên diện tích khi bằng điểm.
- [ ] Deploy: bưu điện live mới 34 lệnh (thiếu save_board_as_mypart, open_mypart_source); schema 36 lệnh ~5.300 token mỗi phiên → cân nhắc gom lệnh ít dùng.

### Kết quả v6a (2026-11-23, commit 69bc97f)
- Mạch động cơ 5 A: trước 2 mạng hỏng / dòng lớn qua dây nhảy → nay 0 chưa nối, 0 DRC, 0 đảo GND, 0 dây nhảy dòng lớn, 7,8 s. Còn 1 đoạn SRC 7 mm hẹp (1,98 < 2,77 mm), check_current báo đúng.
- Cách làm: currents → độ rộng IPC-2221; đi dây mạng dòng lớn ở ≤ 1,2 mm trước tiên, cấm dây nhảy (> 1 A); sau đó làm dày từng đoạn tới độ rộng cần nếu đủ khe hở, đầu sát chân ≤ 3 mm giữ hẹp (cổ thắt).
- Khi deploy: chép `tools/mcp_tools.json` sang `mcp-worker/src/tools.json` và cập nhật INSTRUCTIONS (nhắc currents).

## Đang treo, chờ quyết định
- [ ] `/api/telemetry` trả 503 mỗi lượt vào trang: đặt biến `GSHEET_WEBHOOK_URL` trên Cloudflare Pages, hoặc tắt lệnh gọi.
- [ ] Web có lại thẻ mua dạng lưới sau khi xuất file + nút "Mua board" trong PCB (site đã gỡ ngày 17/11): giữ hay gỡ.
- [ ] Link tiếp thị cho nhóm / linh kiện cơ bản: người dùng tự tạo trong Shopee Affiliate rồi nhập ở admin.
- [ ] Cloudflare chặn User-Agent `Python-urllib` (chỉ kiểu này; Claude/Antigravity/Cursor không bị). Mặc định để nguyên.

## Đã làm 2026-11-20 (nhóm A, CHƯA deploy)
- Tab (`js/pcblab.js`, `?v=1794570100`): 32 lệnh; thêm get_rules, get_geometry, export_pdi, load_pdi lỗi thật, move/rotate/remove_part, set_nets, clear_board,
  set_net_width (lưu `S.netW`, autoroute + DRC dùng), add_trace, add_jumper, delete_trace, pour_gnd, arrange {seed/tries/autoroute}, autoroute {nets, max_jumpers, no_jumpers, net_widths, pour_gnd, time_limit}
  trả `failed` + `jumpersNeeded` + `hints` + `score`, add_parts_batch, batch, build_from_netlist. Mỗi lệnh = 1 bước Hoàn tác; lỗi → khôi phục bo + `hint`.
- Thử với bưu điện cục bộ: `localStorage["pindexio-mcp"]="local"` hoặc `?mcp=local` (chỉ ở localhost) → `ws://127.0.0.1:8787`; `?mcp=off` bỏ.
- Bưu điện: `tools.json` mới (chép y hệt sang `tools/mcp_tools.json`, `mcp_pcb.py` đọc file này), INSTRUCTIONS mới, chờ 90–180 s cho lệnh dài. `serve.py` chờ theo `wait` (tới 300 s).
- Thêm nhóm B/C: get_image (PNG thật qua MCP, dây chưa nối nét đỏ; format:"svg"), check_current (IPC-2221), 5 footprint chuẩn, chỉ báo "AI: PCB-XXXX" góc phải dưới vùng PCB (bấm mở hộp Kết nối AI), `/llms.txt` ở gốc web. `?v=1794570300`.
- Chưa có: báo tiến độ (SSE) cho lệnh dài; chỉnh pad/lỗ riêng trong add_part; thử với agent thật.

## Đã deploy 2026-11-20 (lần 2)
- Web: commit `60f5eb16` (site, main); rollback tag `backup/web-truoc-deploy-mcpA-2026-11-20`.
- Bưu điện `pindexio-mcp` version `1da9a8c8` (34 lệnh, INSTRUCTIONS mới); bản cũ chép trong `W:\AI\Pindexioackups\mcp-worker-*.truoc-mcpA-2026-11-20.*`.
- Đã thử thật: pindexio.com → Kết nối AI → mcp.pindexio.com: get_rules, get_state, get_image (ảnh MCP), lỗi kèm hint đều chạy.

## Ghi chú
- Rollback web: tag `backup/web-truoc-deploy-mobop5-2026-11-20` (bundle + bản chép trong `W:\AI\Pindexio\backups`).
- Đã deploy 2026-11-20: commit `f0fce782` (mobop_5) và `8fa31b33` (Kết nối AI); bưu điện `pindexio-mcp` ở mcp.pindexio.com.

- [ ] Template mới `templates/esp32s3-wireless-modules.pdi` (ESP32-S3 + NFC, nRF24, CC1101, TFT 2.8"): mở được, 0 DRC, 0 chưa nối, 20 cảnh báo dây nhảy đi dưới thân module. Đưa lên cùng lần deploy sau.
