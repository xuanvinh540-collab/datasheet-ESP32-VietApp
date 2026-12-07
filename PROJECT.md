# Pindexio – bản đồ dự án (đọc trước khi sửa)

Repo hiện hành (V8, từ 07/12/2026): `W:\AI\Pindexio\pindexio-v8`, nhánh `v8` (GitHub `xuanvinh540-collab/datasheet-ESP32-VietApp`). Bản clone đầy đủ, `.git` riêng, độc lập với `W:\AI\Pindexio\site` (bản trước, nhánh `v7`).
Deploy: `node tools/build-seo.js` → commit → `git push origin v8:main`; relay: `cd mcp-worker && npx wrangler deploy`.
`main` = đang chạy trên https://pindexio.com (Cloudflare Pages tự deploy khi push `main`).

## Cách làm việc
- Mỗi việc 1 nhánh (`git switch -c ten-viec`); phiên song song dùng `git worktree add ../wt-ten-viec ten-viec`. Không chép thư mục nữa.
- Chạy thử: `python tools/serve.py . 8862` → http://localhost:8862/#pcblab (máy chủ gửi `no-store`, khỏi tăng `?v=` khi phát triển).
- Kiểm thử: mở tab trên, rồi `node tools/test-mcp.js 8862` (~20 s). Phải đạt hết trước khi merge.
- Deploy: merge nhánh vào `main` → `node tools/build-seo.js` (tạo trang board, sitemap, tự đóng `?v=` cho css/js/sketchwb) → commit → push `main` (cần OK của chủ dự án). Trước khi deploy: `git fetch` và gộp các commit tự động "sync from Google Sheet".
- Bưu điện MCP: `cd mcp-worker && npx wrangler deploy` (cần `wrangler login`). Danh sách lệnh dùng chung `tools/mcp_tools.json`.
- Giữ riêng của site, không ghi đè: `js/affiliates.js` (đồng bộ từ Google Sheet), thống kê `TRK`/`PX_TRACK`, `functions/api/*`, `showBuyCards:false` trong `js/admin.js`.
- Tài liệu nội bộ (`docs/`, `*.md` ở gốc, `mcp-worker/`) bị chặn công khai bằng `_redirects`.

## Thành phần
| Phần | File | Ghi chú |
|---|---|---|
| Sơ đồ chân, Wiring | `js/app.js`, `js/build.js`, `js/boards.js`, `js/modules.js` | tải động theo tab |
| PCB Maker | `js/pcblab.js` (~9.400 dòng, 1 IIFE) | xem mốc bên dưới |
| Sketch Route / Dim | `sketchwb/`, `js/pcb-solver.js` | |
| Pinworld | `js/pinworld.js` | thư viện linh kiện người dùng |
| Template | `templates/*.pdi` + `templates/index.json` | |
| API Pages | `functions/api/{hit,stats,telemetry}.js` | thống kê → Google Sheet |
| Bưu điện MCP | `mcp-worker/src/index.js` | Worker + Durable Object `Room`, mcp.pindexio.com |
| Hướng dẫn cho agent | `llms.txt` | |

## Mốc trong `js/pcblab.js` (tìm theo chuỗi, số dòng chỉ gần đúng)
| Mốc (grep) | Nội dung |
|---|---|
| `---------- footprint` | footprint, toạ độ cục bộ |
| `---------- kết nối: union-find` | mạng, dây bay (MST) |
| `---------- kiểm tra khoảng cách (DRC)` | DRC, `holeOK`, `lineOK` |
| `---------- tự đi dây: A*` | autoroute, dây nhảy |
| `---------- vẽ ----------` | render SVG |
| `---------- Gerber RS-274X` | xuất Gerber/khoan |
| `---------- thao tác` / `công cụ kiểu bút chì` | thao tác chuột, Line/Trim/Fillet |
| `---------- Dim ràng buộc` | Dim + `PCBSolver` |
| `---------- Nối / tách chân` | công cụ sửa dây bay |
| `---------- lệnh ----------` | `cmd.*` (xoá, unwire, arrange…) |
| `---------- Template:` | hộp Template, màn đầu bo trống, nút "⋯" toolbar |
| `---------- bảng bên phải` | panel Properties, toolbar, dock |
| `const exec = async` | lệnh MCP cho agent (`build_from_netlist`, `autoroute`, `check_current`…) |
| `Kết nối AI từ xa` | WebSocket tới bưu điện, link `?ai=` |

Cách vá file lớn: script node thay chuỗi khớp đúng 1 lần, giữ CRLF, `node --check`.

## Lịch sử
Các bản cũ (mobop_*, smart, v6a, v7) nằm ở `W:\AI\Pindexio\_luu_tru\`; lịch sử git của v7: `refs/luu-tru/pindexio-v7`.
Kế hoạch hiện hành: `docs/KE_HOACH_V8.md` (bộ thử `tools/bench5/`, `tools/bench.js`). Cũ: `docs/KE_HOACH_V7.md`, `docs/VIEC_CHO_LAN_DEPLOY_SAU.md`.
