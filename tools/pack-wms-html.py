#!/usr/bin/env python3
"""Pack the current WMS prototype into one HTML file that opens without a server.

Styles and scripts from wms/index.html are inlined in the same order.
Business pages and sample data are unchanged.
"""

from __future__ import annotations

import argparse
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "wms" / "index.html"
LINK_RE = re.compile(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>', re.I)
SCRIPT_RE = re.compile(r'<script\s+src="([^"]+)"\s*>\s*</script>', re.I)


def git_head() -> str:
    result = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=False,
    )
    return result.stdout.strip() if result.returncode == 0 else "unknown"


def read_asset(base: Path, href: str) -> str:
    path = (base / href).resolve()
    if not path.is_file():
        raise FileNotFoundError(f"找不到打包文件：{href}")
    return path.read_text(encoding="utf-8")


def safe_script(source: str) -> str:
    return source.replace("</script>", "<\\/script>").replace("</SCRIPT>", "<\\/SCRIPT>")


def pack(output: Path) -> None:
    html = INDEX.read_text(encoding="utf-8")
    base = INDEX.parent
    commit = git_head()

    def inline_css(match: re.Match[str]) -> str:
        href = match.group(1)
        css = read_asset(base, href)
        return f"<style data-source=\"{href}\">\n{css}\n</style>"

    def inline_js(match: re.Match[str]) -> str:
        href = match.group(1)
        js = safe_script(read_asset(base, href))
        return f"<script data-source=\"{href}\">\n{js}\n</script>"

    packed = LINK_RE.sub(inline_css, html)
    packed = SCRIPT_RE.sub(inline_js, packed)
    if 'href="./' in packed or 'src="./' in packed or 'src="../' in packed:
        raise RuntimeError("打包后仍有未内联的本地资源引用")
    banner = (
        f"<!-- Standalone WMS prototype packed from {commit}. "
        "Open this file in a browser. Sample data stays in this browser. -->\n"
    )
    packed = packed.replace("<!doctype html>", "<!doctype html>\n" + banner, 1)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(packed, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="把当前 WMS 原型打包成可单独打开的 HTML。")
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=ROOT / "wms-prototype.html",
        help="输出 HTML 路径",
    )
    args = parser.parse_args()
    pack(args.output.resolve())
    print(args.output.resolve())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
