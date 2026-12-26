#!/usr/bin/env python3
"""Serve the local WMS / OPS / PMC apps and reload the browser when files change.

This script is only for a computer that already has the repository.
It does not publish the app. With --pull, it fast-forwards a clean checkout
of cursor/wms-phase1-a206 so a pushed change appears without a manual refresh.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WMS = ROOT / "wms"
APP_DIRS = [ROOT / "wms", ROOT / "ops", ROOT / "pmc", ROOT / "shell"]
BRANCH = "cursor/wms-phase1-a206"
WATCH_SUFFIXES = {".html", ".css", ".js", ".json", ".svg", ".png", ".jpg", ".webp", ".ico"}

RELOAD_SNIPPET = """
<script>
(function () {
  var last = null;
  function tick() {
    fetch("/__preview/rev", { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (last === null) { last = data.rev; return; }
        if (data.rev !== last) location.reload();
      })
      .catch(function () {});
  }
  setInterval(tick, 1000);
  tick();
})();
</script>
"""


def content_rev() -> str:
    digest = hashlib.sha1()
    found = False
    for folder in APP_DIRS:
        if not folder.is_dir():
            continue
        found = True
        for path in sorted(folder.rglob("*")):
            if not path.is_file() or path.suffix.lower() not in WATCH_SUFFIXES:
                continue
            stat = path.stat()
            digest.update(str(path.relative_to(ROOT)).encode())
            digest.update(str(stat.st_mtime_ns).encode())
            digest.update(str(stat.st_size).encode())
    return digest.hexdigest()[:16] if found else "missing"


def git(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=False,
    )


def pull_if_clean() -> str:
    inside = git("rev-parse", "--is-inside-work-tree")
    if inside.returncode != 0:
        return "这个目录不是 git 仓库，无法自动拉取。"
    branch = git("rev-parse", "--abbrev-ref", "HEAD").stdout.strip()
    if branch != BRANCH:
        return f"当前分支是 {branch}，自动拉取只在 {BRANCH} 上执行。"
    dirty = git("status", "--porcelain")
    if dirty.stdout.strip():
        return "本地有未提交的修改，已跳过自动拉取。"
    fetched = git("fetch", "origin", BRANCH)
    if fetched.returncode != 0:
        detail = (fetched.stderr or fetched.stdout).strip()
        return f"拉取失败：{detail or 'git fetch 没有成功'}"
    local = git("rev-parse", "HEAD").stdout.strip()
    remote = git("rev-parse", f"origin/{BRANCH}").stdout.strip()
    if not remote or local == remote:
        return ""
    merged = git("merge", "--ff-only", f"origin/{BRANCH}")
    if merged.returncode != 0:
        detail = (merged.stderr or merged.stdout).strip()
        return f"无法快进到远端提交：{detail or '本地分支和远端已经分开'}"
    return f"已更新到 {remote[:7]}"


def watch_remote(stop: threading.Event, interval: float) -> None:
    last_note = None
    while not stop.wait(interval):
        note = pull_if_clean()
        if note and note != last_note:
            print(note, flush=True)
        elif not note and last_note:
            print("本地代码已与远端一致。", flush=True)
        last_note = note or None


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt: str, *args) -> None:
        if self.path.startswith("/__preview/"):
            return
        super().log_message(fmt, *args)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path in {"/", "/index.html"}:
            self.send_response(302)
            self.send_header("Location", "/wms/index.html")
            self.end_headers()
            return
        if path in {"/mes", "/mes/", "/mes/index.html"}:
            self.send_response(302)
            self.send_header("Location", "/wms/index.html#/pmc/scheduling")
            self.end_headers()
            return
        if path in {"/ops", "/ops/"}:
            self.send_response(302)
            self.send_header("Location", "/ops/index.html")
            self.end_headers()
            return
        if path in {"/pmc", "/pmc/"}:
            self.send_response(302)
            self.send_header("Location", "/pmc/index.html")
            self.end_headers()
            return
        if path == "/__preview/rev":
            body = json.dumps({"rev": content_rev()}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def send_head(self):
        path = self.translate_path(self.path)
        file_path = Path(path)
        if file_path.is_dir():
            index = file_path / "index.html"
            if index.is_file():
                file_path = index
        if file_path.is_file() and file_path.suffix.lower() == ".html":
            raw = file_path.read_bytes()
            text = raw.decode("utf-8")
            if "</body>" in text:
                text = text.replace("</body>", RELOAD_SNIPPET + "</body>", 1)
            else:
                text += RELOAD_SNIPPET
            data = text.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return None
        return super().send_head()


def main() -> int:
    parser = argparse.ArgumentParser(description="本地预览 WMS，文件更新后页面自动刷新。")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--pull", action="store_true", help=f"自动快进 {BRANCH}")
    parser.add_argument("--interval", type=float, default=3.0, help="检查更新的间隔，单位秒")
    args = parser.parse_args()

    if not WMS.is_dir():
        print("找不到 wms 目录。请在仓库根目录运行这个脚本。", file=sys.stderr)
        return 1

    stop = threading.Event()
    if args.pull:
        threading.Thread(target=watch_remote, args=(stop, args.interval), daemon=True).start()

    server = ThreadingHTTPServer(("127.0.0.1", args.port), PreviewHandler)
    print(f"本地预览：http://127.0.0.1:{args.port}/wms/index.html", flush=True)
    print(f"OPS：http://127.0.0.1:{args.port}/wms/index.html#/ops/b2b-processing", flush=True)
    print(f"PMC：http://127.0.0.1:{args.port}/wms/index.html#/pmc/scheduling", flush=True)
    if args.pull:
        print(f"已开启自动拉取 {BRANCH}。代码更新后，打开的页面会自己刷新。", flush=True)
    else:
        print("文件改动后，打开的页面会自己刷新。加上 --pull 才会自动拉取远端分支。", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止本地预览。")
    finally:
        stop.set()
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
