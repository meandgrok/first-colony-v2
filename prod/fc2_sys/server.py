#!/usr/bin/env python3
"""First Colony v2 · elle.fc2: tiny loopback static server (sibling of First Colony elle.fco).

Serves prod/fc2_sys at /, prod/assets (Style A contract PNGs) at /assets/,
and prod/fc2_sys/assets/sprites (Lilah's Step 1.5 catcher/starship/fx PNGs) at /assets/sprites/.
GET /api/assets lists the PNGs present in prod/assets and assets/sprites so the game
only requests files that exist (missing art falls back to procedural Style A sprites, no 404s).
Saves live in the browser (localStorage key firstColony.v2), like v1.
"""
from __future__ import annotations

import json
import mimetypes
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT.parent / "assets"
SPRITES = ROOT / "assets" / "sprites"
TOPDOWN = SPRITES / "topdown"
ASTRONAUTS = ROOT / "assets" / "astronauts"
HOST = "127.0.0.1"
PORT = int(os.environ.get("FC2_PORT") or "43163")
SKU = "elle.fc2"

mimetypes.add_type("text/javascript", ".js")


def asset_list() -> list[str]:
    if not ASSETS.is_dir():
        return []
    return sorted(p.name for p in ASSETS.glob("*.png"))


def sprite_list() -> list[str]:
    if not SPRITES.is_dir():
        return []
    return sorted(p.name for p in SPRITES.glob("*.png"))


def topdown_list() -> list[str]:
    if not TOPDOWN.is_dir():
        return []
    return sorted(p.name for p in TOPDOWN.glob("*.png"))


def astronaut_list() -> list[str]:
    if not ASTRONAUTS.is_dir():
        return []
    return sorted(p.name for p in ASTRONAUTS.glob("*.png"))


class Handler(SimpleHTTPRequestHandler):
    server_version = "FirstColonyV2/1"

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, obj, code=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def translate_path(self, path):
        p = unquote(urlparse(path).path)
        if p.startswith("/assets/astronauts/"):
            rel = p[len("/assets/astronauts/"):]
            if "/" in rel or "\\" in rel or rel.startswith("."):
                return str(ROOT / "__nope__")
            return str(ASTRONAUTS / rel)
        if p.startswith("/assets/sprites/topdown/"):
            rel = p[len("/assets/sprites/topdown/"):]
            if "/" in rel or "\\" in rel or rel.startswith("."):
                return str(ROOT / "__nope__")
            return str(TOPDOWN / rel)
        if p.startswith("/assets/sprites/"):
            rel = p[len("/assets/sprites/"):]
            if "/" in rel or "\\" in rel or rel.startswith("."):
                return str(ROOT / "__nope__")
            return str(SPRITES / rel)
        if p.startswith("/assets/icons/"):
            rel = p[len("/assets/icons/"):]
            if rel not in ("dark/firstCOLONY_64.png", "light/firstCOLONY_64.png"):
                return str(ROOT / "__nope__")
            return str(ASSETS / "icons" / rel)
        if p.startswith("/assets/"):
            rel = p[len("/assets/"):]
            if "/" in rel or "\\" in rel or rel.startswith("."):
                return str(ROOT / "__nope__")
            return str(ASSETS / rel)
        return super().translate_path(path)

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        p = urlparse(self.path).path
        if p == "/api/health":
            return self._json({"ok": True, "sku": SKU, "port": PORT})
        if p == "/api/assets":
            return self._json({"files": asset_list(), "sprites": sprite_list(), "topdown": topdown_list(), "astronauts": astronaut_list()})
        if p == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        return super().do_GET()


def main() -> int:
    port = PORT
    if len(sys.argv) > 1 and sys.argv[1].isdigit():
        port = int(sys.argv[1])
    srv = ThreadingHTTPServer((HOST, port), Handler)
    print(f"First Colony v2 ({SKU}) on http://{HOST}:{port}/ (loopback)", flush=True)
    srv.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
