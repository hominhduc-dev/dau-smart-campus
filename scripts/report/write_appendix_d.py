"""Sinh lại Phụ lục D (từ điển dữ liệu) trong docs/report.md từ apps/api/src/db/schema.ts.

    python scripts/report/write_appendix_d.py [--check]

--check: chỉ in khác biệt so với phụ lục hiện có, không ghi.
Phụ lục D phải là mục cuối của report.md (thay từ tiêu đề tới hết file).
"""
from __future__ import annotations

import difflib
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import datadict as d  # noqa: E402

REPORT = pathlib.Path(__file__).resolve().parents[2] / "docs/report.md"
HEADING = "## PHỤ LỤC D:"


def build() -> str:
    ts = d.parse()
    ncols = sum(len(t["cols"]) for t in ts)
    out = [
        f"## PHỤ LỤC D: TỪ ĐIỂN DỮ LIỆU {len(ts)} BẢNG",
        "",
        f"Phụ lục này liệt kê đầy đủ {ncols} cột của {len(ts)} bảng, sinh trực tiếp từ tệp lược đồ Drizzle. "
        "Ký hiệu: PK – khóa chính, FK – khóa ngoại, `→` – bảng.cột được tham chiếu.",
        "",
    ]
    for i, t in enumerate(ts, 1):
        out += [f"**D.{i}. Bảng `{t['name']}`**", "", d.table_md(t), "", f"*Bảng D.{i}: Từ điển dữ liệu bảng `{t['name']}`*", ""]
    return "\n".join(out)


def main() -> None:
    text = REPORT.read_text(encoding="utf-8")
    start = text.index(HEADING)
    new = build()
    if "--check" in sys.argv:
        sys.stdout.writelines(difflib.unified_diff(text[start:].splitlines(True), new.splitlines(True), "hiện có", "sinh lại", n=0))
        return
    REPORT.write_text(text[:start] + new, encoding="utf-8")
    print("Đã ghi Phụ lục D")


if __name__ == "__main__":
    main()
