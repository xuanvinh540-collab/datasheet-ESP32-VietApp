/* Pindexio MCP relay ("bưu điện"): nối AI (Remote MCP, Streamable HTTP) với tab pindexio.com (WebSocket) theo mã phòng.
   - Tab:  wss://mcp.pindexio.com/ws?room=PCB-XXXXXX   (một tab mỗi phòng; tab mới thay tab cũ)
   - AI:   https://mcp.pindexio.com/mcp?room=PCB-XXXXXX  (hoặc /mcp/PCB-XXXXXX)
   Bưu điện không làm mạch, không lưu mạch: chỉ chuyển lệnh tới tab và chuyển kết quả về. */
import { DurableObject } from "cloudflare:workers";
import TOOLS from "../../tools/mcp_tools.json";   // 1 danh sách lệnh chung với app (tools/mcp_tools.json)
const TOOLS_LIST = TOOLS.filter(t => !t.hidden).map(({ hidden, ...t }) => t);   // lệnh hidden: vẫn gọi được, chỉ không liệt kê (bớt token mỗi phiên agent)

const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const ROOM_RE = /^[A-Z0-9-]{6,24}$/;
const TELE = "https://pindexio.com/api/telemetry";   // phân tích ẩn danh: tên lệnh, ok / lỗi, thời gian
const TAB_TIMEOUT = 25000, LONG = { autoroute: 90000, arrange: 180000, build_from_netlist: 180000, get_image: 40000, batch: 180000, pour_gnd: 90000, add_parts_batch: 90000, move_part: 90000, rotate_part: 90000 }, RATE_PER_MIN = 120;
const ORIGINS = [/^https:\/\/(www\.)?pindexio\.com$/, /^https:\/\/([a-z0-9-]+\.)?pindex\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const INSTRUCTIONS = "Điều khiển trình vẽ mạch in 1 mặt Pindexio (PCB Maker) đang MỞ SẴN trong trình duyệt của người dùng. Mọi thao tác qua các lệnh MCP này; KHÔNG mở/điều khiển trình duyệt, không chụp màn hình, không đọc localStorage hay pcblab.js. Đơn vị mm, gốc góc trên-trái bo, y hướng xuống.\nQuy trình gọn (ít lệnh nhất): 1) get_state (+ get_rules nếu cần số liệu). 2) list_parts {q} tra mã footprint và tên chân (có sẵn mount_m2, mount_m3 cho lỗ bắt vít). 3) build_from_netlist {parts:[{fp, ref, val, nets:{chân:mạng}}], tries:3, net_widths:{VM:1.5}} — app tự xếp nhiều seed, đi dây, đổ GND, DRC và giữ bản tốt nhất. 4) Đọc báo cáo: failed / jumpersNeeded / drcCount / warnCount / score; sửa có chủ đích (move_part, rotate_part, set_nets, set_net_width, arrange {tries, autoroute:true}) rồi autoroute lại. Dùng batch để gộp nhiều thao tác. get_geometry {nets:[...]} khi cần toạ độ thật của chân/đường; check_current {currents:{VM:5}} cho dây công suất. 5) Luôn gọi get_image 1 lần sau khi đi dây xong để kiểm tra trực quan mặt đồng và bố cục linh kiện trước khi bàn giao. Có thể lưu bo hiện tại thành khối tái sử dụng bằng save_board_as_mypart (và mở lại bản gốc bằng open_mypart_source).\nQuy tắc (lấy từ code): khe hở đồng 0,5 mm; cách mép bo 1 mm; pad mặc định Ø2 khoan Ø1; dây tín hiệu 0,8 mm, nguồn (GND/3V3/5V) 1 mm, mạng khác chỉnh bằng set_net_width; dây nhảy 2,54–10,16 mm, pad Ø1,6 lỗ Ø0,4 (dây trần mặt linh kiện); mass GND khe mặc định 1 mm, nan nhiệt 0,8 mm. Xoay chỉ 0/90/180/270, 90 = theo chiều kim đồng hồ nhìn mặt trước: chân cục bộ (x,y) → (−y,x). Header 2 hàng: hàng 1 chân 1..N trái→phải, hàng 2 N+1..2N phải→trái. Footprint HDR:A,B,C lấy tên chân làm tên mạng.\nBài học bố cục: đặt bố cục 1 lần cho đúng rồi mới đi dây; nhóm linh kiện theo khối chức năng (vd từng pha: driver + MOSFET + header của pha đó cạnh nhau); header/đầu nối ra mép bo; GND để đổ đồng thay vì đi dây; dây công suất rộng (set_net_width) và ngắn; đi tín hiệu ngắn trước. Đừng tự vẽ dây hàng loạt hay tự viết router: dùng autoroute với tuỳ chọn nets / max_jumpers / net_widths, chỉ add_trace/add_jumper cho vài chỗ kẹt.\nMỗi lệnh thay đổi bo = 1 bước Hoàn tác (Ctrl+Z trên tab); lỗi trả kèm hint cách sửa. Lệnh dài (build_from_netlist, arrange có tries, autoroute bo lớn) mất 10–90 s: chờ, đừng gọi lại. Gọi HTTP trực tiếp: Cloudflare chặn User-Agent Python-urllib, hãy dùng httpx/requests/node/curl. Mạch có dòng lớn (motor, nguồn): truyền currents (A theo mạng) cho build_from_netlist/autoroute – app tự tính độ rộng đồng theo IPC-2221 và cấm dây nhảy cho mạng > 1 A; xong kiểm check_current. Tên chân dễ dãi: 12 = GPIO12 = IO12; mạng nối vào board chủ phải mang tên chân board (IO4…) hoặc khai net_alias {BTN_A:'IO4'}; xem singlePinNets trong kết quả để biết mạng bị hở. Gặp lỗi NO_TAB: dừng gọi lệnh, gửi người dùng link trong action_required và chờ họ trả lời. Chân không dùng: khai null (không cần tên NC_). lock:true + x,y giữ chỗ linh kiện khi app tự xếp phần còn lại.";

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8" } });
const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const err = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
const cors = r => { const h = new Headers(r.headers); h.set("access-control-allow-origin", "*"); h.set("access-control-allow-headers", "content-type, mcp-session-id, mcp-protocol-version, authorization"); h.set("access-control-allow-methods", "GET, POST, DELETE, OPTIONS"); h.set("access-control-expose-headers", "mcp-session-id"); return new Response(r.body, { status: r.status, headers: h }); };

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.pending = new Map(); this.calls = []; this.ev = []; this.evT = null; }
  track(n, d) { this.ev.push({ n, d: String(d).slice(0, 160), t: Date.now() }); if (this.ev.length >= 20) this.flushEv(); else if (!this.evT) this.evT = setTimeout(() => this.flushEv(), 30000); }
  flushEv() {
    clearTimeout(this.evT); this.evT = null; const ev = this.ev.splice(0); if (!ev.length) return;
    const p = fetch(TELE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "events", sid: "ai-" + this.ctx.id.toString().slice(0, 8), lang: "vi", device: "mcp", events: ev }) }).catch(() => { });
    try { this.ctx.waitUntil(p); } catch (e) { }
  }

  async fetch(req) {
    const url = new URL(req.url); this.room = url.searchParams.get("room") || this.room;
    if (url.pathname === "/ws") {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
      for (const old of this.ctx.getWebSockets()) { try { old.close(4000, "replaced by a newer tab"); } catch (e) { } }
      const pair = new WebSocketPair(), [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    return this.mcp(req);
  }

  webSocketMessage(ws, msg) {
    let m; try { m = JSON.parse(typeof msg === "string" ? msg : new TextDecoder().decode(msg)); } catch (e) { return; }
    if (m.type === "ping") { try { ws.send('{"type":"pong"}'); } catch (e) { } return; }
    const r = m.id && this.pending.get(m.id);
    if (r) { this.pending.delete(m.id); r(m); }
  }
  webSocketClose(ws, code, reason) { try { ws.close(code, reason); } catch (e) { } }
  webSocketError(ws) { try { ws.close(1011, "error"); } catch (e) { } }

  async callTab(action, args) {
    const wait = LONG[action] || TAB_TIMEOUT;
    let ws = this.ctx.getWebSockets()[0];
    // chưa có tab: chờ tối đa 20 s (người dùng đang mở link); lần gọi kế trong 60 s trả lỗi ngay, không chờ lại
    if (!ws && !(this.noTabUntil > Date.now())) for (let i = 0; i < 40 && !ws; i++) { await new Promise(r => setTimeout(r, 500)); ws = this.ctx.getWebSockets()[0]; }
    if (!ws) {
      this.noTabUntil = Date.now() + 60000;
      const room = this.room || "", link = "https://pindexio.com/?ai=" + room + "#pcblab";
      return { ok: false, error: "NO_TAB: chưa có tab Pindexio nào nối vào phòng " + room + ".", action_required: "DỪNG gọi lệnh. Gửi người dùng link này, nhờ họ mở trên máy tính rồi trả lời khi trang đã mở (góc phải dưới hiện 'AI: " + room + "'): " + link, link };
    }
    this.noTabUntil = 0;
    const id = crypto.randomUUID();
    return new Promise(res => {
      this.pending.set(id, res);
      setTimeout(() => { if (this.pending.delete(id)) res({ ok: false, error: "Tab Pindexio không trả lời sau " + wait / 1000 + " giây (tab bị đóng, ngủ hoặc mất mạng). Lệnh có thể vẫn đang chạy: đợi rồi get_state, đừng gọi lại ngay." }); }, wait);
      try { ws.send(JSON.stringify({ type: "cmd", cmd: { id, action, args } })); }
      catch (e) { this.pending.delete(id); res({ ok: false, error: "Không gửi được lệnh tới tab." }); }
    });
  }

  async mcp(req) {
    if (req.method === "GET") return new Response("SSE stream not supported; use POST.", { status: 405, headers: { allow: "POST, DELETE" } });
    if (req.method === "DELETE") return new Response(null, { status: 204 });
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
    let body; try { body = await req.json(); } catch (e) { return json(err(null, -32700, "Parse error"), 400); }
    const batch = Array.isArray(body), out = [];
    for (const m of batch ? body : [body]) { const r = await this.handle(m); if (r) out.push(r); }
    if (!out.length) return new Response(null, { status: 202 });
    return json(batch ? out : out[0]);
  }

  async handle(m) {
    if (!m || typeof m !== "object") return err(null, -32600, "Invalid request");
    const id = m.id;
    if (id === undefined || id === null) return null;   // notification (vd notifications/initialized)
    const p = m.params || {};
    switch (m.method) {
      case "initialize":
        return ok(id, { protocolVersion: VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: "pindexio-pcb", version: "1.1.0" }, instructions: INSTRUCTIONS });
      case "ping": return ok(id, {});
      case "tools/list": return ok(id, { tools: TOOLS_LIST });
      case "tools/call": {
        const now = Date.now(); this.calls = this.calls.filter(t => now - t < 60000);
        if (this.calls.length >= RATE_PER_MIN) return ok(id, { content: [{ type: "text", text: "Quá nhiều lệnh trong 1 phút, đợi một chút rồi thử lại." }], isError: true });
        this.calls.push(now);
        if (!TOOLS.some(t => t.name === p.name)) return err(id, -32602, "Unknown tool: " + p.name);
        const t0 = Date.now(), res = await this.callTab(p.name, p.arguments || {});
        this.track(res && res.ok === false ? "mcp_err" : "mcp", res && res.ok === false ? p.name + ": " + String(res.error || "").slice(0, 100) : p.name + " " + (Date.now() - t0) + "ms");
        const img = res && res.data && res.data.image; if (img) delete res.data.image;   // get_image: trả ảnh MCP thật
        return ok(id, { content: [...(img ? [{ type: "image", data: img.data, mimeType: img.mimeType }] : []), { type: "text", text: JSON.stringify(res) }], isError: res && res.ok === false });
      }
      default: return err(id, -32601, "Method not found: " + m.method);
    }
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return cors(new Response(null, { status: 204 }));
    if (url.pathname === "/") return new Response("Pindexio MCP relay. AI: https://mcp.pindexio.com/mcp?room=PCB-XXXXXX (mã phòng hiện trong pindexio.com → PCB → Kết nối AI).", { headers: { "content-type": "text/plain; charset=utf-8" } });
    const isWs = url.pathname === "/ws", isMcp = url.pathname === "/mcp" || url.pathname.startsWith("/mcp/");
    if (!isWs && !isMcp) return new Response("Not found", { status: 404 });
    const room = String(url.searchParams.get("room") || (url.pathname.match(/^\/mcp\/([A-Za-z0-9-]+)/) || [])[1] || "").toUpperCase();
    if (!ROOM_RE.test(room)) return cors(new Response("Thiếu hoặc sai mã phòng: thêm ?room=PCB-XXXXXX (mã hiện trên tab Pindexio).", { status: 400 }));
    if (isWs) { const o = req.headers.get("Origin") || ""; if (o && !ORIGINS.some(r => r.test(o))) return new Response("Origin not allowed", { status: 403 }); }
    const stub = env.ROOM.get(env.ROOM.idFromName(room)), u = new URL(req.url); u.pathname = isWs ? "/ws" : "/mcp"; u.searchParams.set("room", room);
    const res = await stub.fetch(new Request(u, req));
    return isWs ? res : cors(res);
  }
};
