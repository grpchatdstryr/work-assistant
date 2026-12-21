#!/usr/bin/env python3
"""work assistant local server.

serves index.html on this computer only, and saves every change the app makes
as plain json files in a folder, so you (and any AI working in this repo) can
read them, diff them and edit them.

    python3 serve.py              # mac / linux
    py serve.py                   # windows
    python3 serve.py --port 8765 --data ./data

python 3.8+ standard library only. no packages, no network calls out.
it listens on 127.0.0.1 only, so other computers can't reach it.

files it writes (default ./data next to this file):
    data/boards/<board-id>.json   one board and all its cards
    data/settings.json            app settings (theme, panels, filters, ...)
    data/README.md                short note on the format, for humans and AIs
"""

import argparse
import hashlib
import http.server
import json
import os
import re
import sys
import tempfile
import threading
import time
from urllib.parse import urlsplit, unquote

ROOT = os.path.dirname(os.path.abspath(__file__))
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,80}$")
MAX_BODY = 8 * 1024 * 1024  # 8 MB per request is plenty for a board
MARK = "X-Work-Assistant"
LOCK = threading.Lock()  # one write at a time

DATA_README = """# work assistant data

this folder is written by `serve.py` every time you change something in the app.

- `boards/<board-id>.json`: one board. `board` is the board itself, `tasks` is every card on it.
- `settings.json`: app settings as text keys and values (theme, panels, filters).

you, or an AI, can edit these files by hand. keep them valid json.
the app picks up changes when its tab gets focus, and checks every few seconds.
a card's `status` is one of: backlog, ready, progress, blocked, review, done.
to move a card to another board, move it to that board's file and set its `board` field.
"""


def dump(obj):
    """stable, pretty json so git diffs read well."""
    return (json.dumps(obj, indent=2, sort_keys=True, ensure_ascii=False) + "\n").encode("utf-8")


def ver(data):
    return hashlib.sha256(data).hexdigest()[:16]


class Store:
    def __init__(self, folder):
        self.dir = os.path.abspath(folder)
        self.boards = os.path.join(self.dir, "boards")
        self.settings = os.path.join(self.dir, "settings.json")
        os.makedirs(self.boards, exist_ok=True)
        note = os.path.join(self.dir, "README.md")
        if not os.path.exists(note):
            self.write(note, DATA_README.encode("utf-8"))

    def board_path(self, bid):
        if not ID_RE.match(bid):
            raise ValueError("bad board id")
        return os.path.join(self.boards, bid + ".json")

    @staticmethod
    def read(path):
        try:
            with open(path, "rb") as f:
                return f.read()
        except FileNotFoundError:
            return None

    @staticmethod
    def write(path, data):
        """write to a temp file next to it, then swap it in, so a file is never half written."""
        folder = os.path.dirname(path)
        fd, tmp = tempfile.mkstemp(prefix=".tmp-", suffix=".json", dir=folder)
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
                f.flush()
                os.fsync(f.fileno())
            for i in range(10):  # windows: another program may hold the file for a moment
                try:
                    os.replace(tmp, path)
                    return
                except PermissionError:
                    if i == 9:
                        raise
                    time.sleep(0.05)
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)

    def board_ids(self):
        out = []
        for name in sorted(os.listdir(self.boards)):
            if name.endswith(".json") and not name.startswith(".") and ID_RE.match(name[:-5]):
                out.append(name[:-5])
        return out

    def load_board(self, bid):
        raw = self.read(self.board_path(bid))
        if raw is None:
            return None, None
        try:
            doc = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return {"error": "not valid json"}, ver(raw)
        return doc, ver(raw)

    def load_settings(self):
        raw = self.read(self.settings)
        if raw is None:
            return {}, None
        try:
            d = json.loads(raw.decode("utf-8"))
            return (d if isinstance(d, dict) else {}), ver(raw)
        except (ValueError, UnicodeDecodeError):
            return {}, ver(raw)

    def versions(self):
        out = {}
        for bid in self.board_ids():
            raw = self.read(self.board_path(bid))
            if raw is not None:
                out[bid] = ver(raw)
        return out


class Handler(http.server.SimpleHTTPRequestHandler):
    store = None
    port = 0
    server_version = "work-assistant"
    sys_version = ""

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    # ---------- safety checks ----------
    def host_ok(self):
        host = (self.headers.get("Host") or "").lower()
        return host in ("127.0.0.1:%d" % self.port, "localhost:%d" % self.port)

    def origin_ok(self):
        origin = self.headers.get("Origin")
        if origin is None:
            return True
        return origin.lower() in ("http://127.0.0.1:%d" % self.port, "http://localhost:%d" % self.port)

    def send_json(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header(MARK, "1")
        self.end_headers()
        self.wfile.write(data)

    def body_json(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > MAX_BODY:
            raise ValueError("body missing or too big")
        return json.loads(self.rfile.read(n).decode("utf-8"))

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/api/versions" in (self.path or ""):
            return  # the app checks every few seconds, keep the window quiet
        sys.stderr.write("  %s\n" % (fmt % args))

    # ---------- static files ----------
    def guard(self):
        if not self.host_ok():
            self.send_error(403, "only http://127.0.0.1 or http://localhost")
            return False
        return True

    def do_GET(self):
        if not self.guard():
            return
        path = unquote(urlsplit(self.path).path)
        if path.startswith("/api/"):
            return self.api_get(path)
        parts = [p for p in path.split("/") if p]
        # no dotfiles (.git, .env), no server code, no data folder over http
        if any(p.startswith(".") for p in parts) or (parts and parts[0] in ("serve.py", "data")):
            return self.send_error(404)
        if os.path.isdir(self.translate_path(path)) and path not in ("/",):
            return self.send_error(404)  # no folder listings
        return super().do_GET()

    def do_HEAD(self):
        if not self.guard():
            return
        return super().do_HEAD()

    def list_directory(self, path):
        self.send_error(404)
        return None

    # ---------- api ----------
    def api_get(self, path):
        st = self.store
        if self.headers.get(MARK) != "1":
            return self.send_json(400, {"error": "missing %s header" % MARK})
        if path == "/api/settings":
            s, v = st.load_settings()
            fresh = v is None and not st.board_ids()
            return self.send_json(200, {"settings": s, "fresh": fresh, "data": st.dir})
        if path == "/api/versions":
            _, sv = st.load_settings()
            return self.send_json(200, {"boards": st.versions(), "settings": sv})
        if path == "/api/boards":
            out = []
            for bid in st.board_ids():
                doc, v = st.load_board(bid)
                if doc is not None:
                    out.append({"id": bid, "doc": doc, "version": v})
            return self.send_json(200, {"boards": out})
        m = re.match(r"^/api/board/([^/]+)$", path)
        if m:
            try:
                doc, v = st.load_board(m.group(1))
            except ValueError as e:
                return self.send_json(400, {"error": str(e)})
            if doc is None:
                return self.send_json(404, {"error": "no such board"})
            return self.send_json(200, {"id": m.group(1), "doc": doc, "version": v})
        return self.send_json(404, {"error": "unknown"})

    def write_guard(self):
        if not self.guard():
            return False
        if not self.origin_ok() or self.headers.get(MARK) != "1":
            self.send_json(403, {"error": "writes only from this app on this computer"})
            return False
        if self.command != "DELETE" and "application/json" not in (self.headers.get("Content-Type") or ""):
            self.send_json(415, {"error": "json only"})
            return False
        return True

    def do_PUT(self):
        if not self.write_guard():
            return
        with LOCK:
            return self.put_locked()

    def put_locked(self):
        st = self.store
        path = unquote(urlsplit(self.path).path)
        try:
            if path == "/api/settings":
                body = self.body_json()
                changes = body.get("set") if isinstance(body, dict) else None
                if not isinstance(changes, dict):
                    raise ValueError("expected {set: {key: value}}")
                cur, _ = st.load_settings()
                for k, v in changes.items():
                    if v is None:
                        cur.pop(str(k), None)
                    else:
                        cur[str(k)] = str(v)
                data = dump(cur)
                st.write(st.settings, data)
                return self.send_json(200, {"version": ver(data)})
            m = re.match(r"^/api/board/([^/]+)$", path)
            if m:
                bid = m.group(1)
                p = st.board_path(bid)
                body = self.body_json()
                if not isinstance(body, dict) or not isinstance(body.get("tasks"), list):
                    raise ValueError("expected {board: {...}, tasks: [...]}")
                old = st.read(p)
                want = self.headers.get("If-Match")
                have = ver(old) if old is not None else "none"
                if want and want != have:
                    return self.send_json(409, {"error": "changed on disk", "version": have})
                tasks = sorted((t for t in body["tasks"] if isinstance(t, dict)), key=lambda t: str(t.get("id", "")))
                data = dump({"board": body.get("board"), "tasks": tasks})
                if data != old:
                    st.write(p, data)
                return self.send_json(200, {"version": ver(data)})
        except (ValueError, UnicodeDecodeError) as e:
            return self.send_json(400, {"error": str(e)})
        return self.send_json(404, {"error": "unknown"})

    def do_DELETE(self):
        if not self.write_guard():
            return
        with LOCK:
            return self.delete_locked()

    def delete_locked(self):
        st = self.store
        m = re.match(r"^/api/board/([^/]+)$", unquote(urlsplit(self.path).path))
        if not m:
            return self.send_json(404, {"error": "unknown"})
        try:
            p = st.board_path(m.group(1))
        except ValueError as e:
            return self.send_json(400, {"error": str(e)})
        old = st.read(p)
        want = self.headers.get("If-Match")
        if old is not None and want and want != ver(old):
            return self.send_json(409, {"error": "changed on disk", "version": ver(old)})
        if old is not None:
            os.remove(p)
        return self.send_json(200, {"version": None})

    def do_POST(self):
        self.send_error(405)


def main():
    ap = argparse.ArgumentParser(description="work assistant: serve the app and save boards as json files")
    ap.add_argument("--port", type=int, default=8765, help="port on 127.0.0.1 (default 8765)")
    ap.add_argument("--data", default=os.path.join(ROOT, "data"), help="folder for the json files (default ./data)")
    a = ap.parse_args()

    Handler.store = Store(a.data)
    Handler.port = a.port
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", a.port), Handler)
    url = "http://127.0.0.1:%d/" % a.port
    print("work assistant is running at %s" % url)
    print("saving to %s" % Handler.store.dir)
    print("only this computer can open it. press ctrl c to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nstopped.")


if __name__ == "__main__":
    main()
