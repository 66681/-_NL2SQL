#!/usr/bin/env python3
"""启动前端开发服务器 — 端口 3000，与后端 8000 分离。"""

import http.server
import os
import socketserver

PORT = 3000
DIR = os.path.dirname(os.path.abspath(__file__))

os.chdir(DIR)

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIR, **kwargs)

    def log_message(self, fmt, *args):
        print(f"[frontend:{PORT}] {args[0]}")

if __name__ == "__main__":
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"  前端已启动: http://127.0.0.1:{PORT}")
        print(f"  后端 API:   http://127.0.0.1:8000")
        print(f"  按 Ctrl+C 停止")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n  已停止")
