#!/usr/bin/env python3
"""
Pindexio PCB Lab MCP Server (stdio JSON-RPC 2.0, không cần cài thư viện ngoài).
Kết nối với tools/serve.py (mặc định http://127.0.0.1:8856) để AI Agent điều khiển
PCB Maker / Module PCB trực tiếp trên trình duyệt.
"""
import json
import os
import sys
import urllib.request

BASE_URL = os.environ.get("PINDEXIO_URL", "http://127.0.0.1:8856").rstrip("/")

# Danh sách lệnh dùng chung với bưu điện (mcp-worker/src/tools.json): sửa ở đó rồi chép sang tools/mcp_tools.json
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mcp_tools.json"), encoding="utf-8") as _f:
    TOOLS = json.load(_f)
LONG = {"get_image", "autoroute", "arrange", "build_from_netlist", "batch", "pour_gnd", "add_parts_batch", "move_part", "rotate_part"}


def call_bridge(action, args):
    wait = 200 if action in LONG else 30
    req = urllib.request.Request(
        f"{BASE_URL}/__agent_exec",
        data=json.dumps({"action": action, "args": args or {}, "wait": wait - 10}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=wait) as r:
        return json.loads(r.read().decode("utf-8"))


def send(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except Exception:
            continue
        mid = msg.get("id")
        method = msg.get("method")
        if method == "initialize":
            send({
                "jsonrpc": "2.0",
                "id": mid,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "pindexio-pcb", "version": "1.1.0"},
                },
            })
        elif method == "notifications/initialized":
            continue
        elif method == "tools/list":
            send({"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}})
        elif method == "tools/call":
            params = msg.get("params") or {}
            name = params.get("name")
            args = params.get("arguments") or {}
            try:
                res = call_bridge(name, args)
                img = (res.get("data") or {}).pop("image", None) if isinstance(res.get("data"), dict) else None
                send({
                    "jsonrpc": "2.0",
                    "id": mid,
                    "result": {
                        "content": ([{"type": "image", "data": img["data"], "mimeType": img["mimeType"]}] if img else []) + [{"type": "text", "text": json.dumps(res, ensure_ascii=False)}],
                        "isError": not res.get("ok", True),
                    },
                })
            except Exception as e:
                send({
                    "jsonrpc": "2.0",
                    "id": mid,
                    "result": {
                        "content": [{"type": "text", "text": f"Lỗi kết nối Pindexio ({BASE_URL}): {e}. Hãy bật rundemo.bat và mở tab PCB trước."}],
                        "isError": True,
                    },
                })
        elif mid is not None:
            send({"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Method not found: {method}"}})


if __name__ == "__main__":
    main()
