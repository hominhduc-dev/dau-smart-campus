"""Shift figure/table numbers in docs/report.md when inserting a new one.

    python scripts/report/renumber_refs.py <Ảnh|Bảng> <chương> <từ số> <dời>

Ví dụ chèn Bảng 3.23 mới: `renumber_refs.py Bảng 3 23 1` đổi Bảng 3.23 → 3.24, 3.24 → 3.25…
(gồm cả dải dạng "Ảnh 4.20–4.21"). Chạy trước khi chèn mục mới.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

REPORT = Path(__file__).resolve().parents[2] / "docs/report.md"


def shift(text: str, kind: str, chapter: int, start: int, by: int) -> tuple[str, int]:
    pattern = re.compile(rf"({kind}) (\d+)\.(\d+)(?:–(\d+)\.(\d+))?")
    count = 0

    def bump(c: int, n: int) -> int:
        return n + by if c == chapter and n >= start else n

    def repl(m: re.Match[str]) -> str:
        nonlocal count
        c1, n1 = int(m.group(2)), int(m.group(3))
        out = f"{m.group(1)} {c1}.{bump(c1, n1)}"
        if m.group(4):
            c2, n2 = int(m.group(4)), int(m.group(5))
            out += f"–{c2}.{bump(c2, n2)}"
        if out != m.group(0):
            count += 1
        return out

    return pattern.sub(repl, text), count


def main() -> None:
    kind, chapter, start, by = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
    text = REPORT.read_text(encoding="utf-8")
    text, n = shift(text, kind, chapter, start, by)
    REPORT.write_text(text, encoding="utf-8")
    print(f"{kind} {chapter}.{start}+ dời {by:+d}: {n} chỗ")


if __name__ == "__main__":
    main()
