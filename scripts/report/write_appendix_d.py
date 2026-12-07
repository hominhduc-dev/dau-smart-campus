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


# Chỉ các bảng của phân hệ sự cố; `incidents` đã đặc tả ở Bảng 4.7, phân hệ mở rộng không đưa vào phụ lục
INCIDENT_TABLES = [
    "users", "staff", "rooms", "equipment", "categories", "sla_policies", "app_settings",
    "incident_status_events", "work_reports", "messages", "idempotency_keys", "outbox_events",
    "alerts", "alert_acks", "audit_logs", "push_subscriptions",
]


def build() -> str:
    by_name = {t["name"]: t for t in d.parse()}
    missing = [n for n in INCIDENT_TABLES if n not in by_name]
    assert not missing, f"schema.ts không còn bảng: {missing}"
    ts = [by_name[n] for n in INCIDENT_TABLES]
    out = [
        "## PHỤ LỤC D: TỪ ĐIỂN DỮ LIỆU PHÂN HỆ SỰ CỐ",
        "",
        "Phụ lục này liệt kê các cột của những bảng thuộc phân hệ sự cố (trừ bảng `incidents` đã đặc tả tại Bảng 4.7), "
        "sinh trực tiếp từ tệp lược đồ Drizzle. Ký hiệu: PK – khóa chính, FK – khóa ngoại, `→` – bảng.cột được tham chiếu.",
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
