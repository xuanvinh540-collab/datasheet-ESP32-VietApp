# Server tĩnh cho thử trên máy, KHÔNG cho trình duyệt giữ cache: sửa code, F5 là thấy bản mới.
# /__ver trả về giờ sửa mới nhất của các file PCB Lab: trang tự tải lại khi số này đổi (proto/watch.js build xong).
# python tools/serve.py <thư mục> <cổng>
import functools, http.server, json, os, sys, threading, time, urllib.parse, uuid

WATCH = ["pcb-proto.html", "js/pcblab.js", "css/pcblab.css"]
AGENT_LOCK = threading.Lock()
AGENT_QUEUE = []
AGENT_WAIT = {}
AGENT_RES = {}

class NoCache(http.server.SimpleHTTPRequestHandler):
    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/__ver":
            ver = max((os.path.getmtime(os.path.join(root, f)) for f in WATCH if os.path.exists(os.path.join(root, f))), default=0)
            body = str(ver).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if p == "/__agent_poll":
            with AGENT_LOCK:
                cmd = AGENT_QUEUE.pop(0) if AGENT_QUEUE else None
            self._json(200, {"cmd": cmd})
            return
        super().do_GET()

    def do_POST(self):
        p = self.path.split("?")[0]
        if p == "/__save_local":
            try:
                save_dir = urllib.parse.unquote(self.headers.get("X-Save-Dir", "")).strip().strip('"')
                save_name = os.path.basename(urllib.parse.unquote(self.headers.get("X-Save-Name", "")).strip())
                length = int(self.headers.get("Content-Length", "0"))
                data = self.rfile.read(length) if length > 0 else b""
                if not save_dir or not save_name:
                    self._json(400, {"ok": False, "error": "Missing dir or filename"})
                    return
                save_dir = os.path.normpath(os.path.expanduser(save_dir))
                os.makedirs(save_dir, exist_ok=True)
                base, ext = os.path.splitext(save_name)
                candidate = save_name
                counter = 1
                full_path = os.path.join(save_dir, candidate)
                while os.path.exists(full_path):
                    candidate = f"{base} ({counter}){ext}"
                    full_path = os.path.join(save_dir, candidate)
                    counter += 1
                with open(full_path, "wb") as f:
                    f.write(data)
                self._json(200, {"ok": True, "path": full_path, "dir": save_dir, "name": candidate})
            except Exception as e:
                self._json(500, {"ok": False, "error": str(e)})
            return
        if p == "/__agent_exec":
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length > 0 else {}
            cid = uuid.uuid4().hex[:10]
            ev = threading.Event()
            with AGENT_LOCK:
                AGENT_WAIT[cid] = ev
                AGENT_QUEUE.append({"id": cid, "action": body.get("action"), "args": body.get("args") or {}})
            ok = ev.wait(timeout=max(5.0, min(300.0, float(body.get("wait") or 30))))
            with AGENT_LOCK:
                AGENT_WAIT.pop(cid, None)
                res = AGENT_RES.pop(cid, None)
            if not ok or res is None:
                self._json(504, {"ok": False, "error": "timeout_waiting_browser"})
            else:
                self._json(200, res)
            return
        if p == "/__agent_done":
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8")) if length > 0 else {}
            cid = body.get("id")
            with AGENT_LOCK:
                AGENT_RES[cid] = body
                ev = AGENT_WAIT.get(cid)
            if ev:
                ev.set()
            self._json(200, {"ok": True})
            return
        self._json(404, {"ok": False, "error": "Not found"})

    def end_headers(self):
        if os.environ.get("PINDEX_CF"):   # giống mặc định Cloudflare Pages (đo hiệu năng): luôn hỏi lại, trả 304 nếu không đổi
            self.send_header("Cache-Control", "public, max-age=0, must-revalidate")
        else:
            self.send_header("Cache-Control", "no-store, must-revalidate")
            self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, *a):
        pass

class Server(http.server.ThreadingHTTPServer):
    # Windows cho nhiều server cùng nghe 1 cổng nếu bật reuse → server cũ trả lời lẫn lộn (thấy code cũ). Tắt đi: cổng bận thì báo lỗi
    allow_reuse_address = False

root, port = sys.argv[1], int(sys.argv[2])
handler = functools.partial(NoCache, directory=root)
try:
    srv = Server(("127.0.0.1", port), handler)
except OSError:
    sys.exit(f"Cong {port} dang bi chuong trinh khac dung - dong cua so server cu roi chay lai.")
print(f"Dang chay http://127.0.0.1:{port}/  (thu muc {root}) - dong cua so nay de tat")
srv.serve_forever()
