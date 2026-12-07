"""Use Vietnamese reader-facing labels for incident response deadlines."""

from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
REPORT = ROOT / "docs/report.md"
DIAGRAMS = ROOT / "docs/diagrams"


def translate(text: str) -> str:
    replacements = (
        ("Cam kết mức dịch vụ (SLA)", "Thời hạn xử lý sự cố"),
        ("cam kết mức dịch vụ (SLA)", "thời hạn xử lý sự cố"),
        ("SLA Engine", "Bộ giám sát hạn xử lý"),
        ("SLA engine", "bộ giám sát hạn xử lý"),
        ("SLA Pause", "Tạm dừng hạn xử lý"),
        ("SLA/OLA", "hạn xử lý/cam kết nội bộ"),
        ("đạt SLA", "đúng hạn xử lý"),
        ("Đạt SLA", "Đúng hạn xử lý"),
        ("hạn SLA", "hạn xử lý"),
        ("Hạn SLA", "Hạn xử lý"),
        ("quá hạn SLA", "quá hạn xử lý"),
        ("đồng hồ SLA", "đồng hồ hạn xử lý"),
        ("Đồng hồ SLA", "Đồng hồ hạn xử lý"),
        ("giám sát SLA", "giám sát hạn xử lý"),
        ("Giám sát SLA", "Giám sát hạn xử lý"),
        ("cấu hình SLA", "cấu hình hạn xử lý"),
        ("Cấu hình SLA", "Cấu hình hạn xử lý"),
        ("quản lý SLA", "quản lý hạn xử lý"),
        ("Quản lý SLA", "Quản lý hạn xử lý"),
        ("SLA 30p", "hạn xử lý 30 phút"),
        ("SLA 30 phút", "hạn xử lý 30 phút"),
    )
    for old, new in replacements:
        text = text.replace(old, new)
    # Keep implementation identifiers (FR-SLA, NFR, SLA_SWEEP_MS, paths).
    text = re.sub(r"(?<![\w/.-])SLA(?![\w/.-])", "hạn xử lý", text)
    for old, new in (
        ("hạn xử lý mạnh", "cơ chế theo dõi thời hạn xử lý đầy đủ"),
        ("hạn xử lý tự động không hạ bậc", "bộ giám sát tự động không hạ bậc"),
        ("job AI + SLA", "tác vụ AI và giám sát hạn xử lý"),
        ("giờ làm việc SLA", "giờ làm việc để tính hạn xử lý"),
        ("hạn xử lý tự động cộng bù", "thời hạn xử lý được tự động cộng bù"),
    ):
        text = text.replace(old, new)
    return text


def update_report() -> None:
    lines = REPORT.read_text(encoding="utf-8").splitlines(keepends=True)
    in_code = False
    changed = 0
    result = []
    for line in lines:
        if line.lstrip().startswith("```"):
            in_code = not in_code
        if not in_code and re.match(r"^\|\s*SLA\s*\|", line):
            changed += 1
            continue
        new = line if in_code else translate(line)
        if new != line:
            changed += 1
        result.append(new)
    REPORT.write_text("".join(result), encoding="utf-8")
    print(f"report: {changed} lines updated")


def update_diagrams() -> None:
    changed_files = 0
    changed_labels = 0
    for path in sorted(DIAGRAMS.glob("*.drawio")):
        tree = ET.parse(path)
        changed = 0
        for cell in tree.iter("mxCell"):
            value = cell.get("value")
            if value is None:
                continue
            new = translate(value)
            if new != value:
                cell.set("value", new)
                changed += 1
        if changed:
            ET.indent(tree, space="  ")
            tree.write(path, encoding="utf-8", xml_declaration=True)
            changed_files += 1
            changed_labels += changed
            print(f"{path.name}: {changed} labels")
    print(f"diagrams: {changed_files} files, {changed_labels} labels updated")


if __name__ == "__main__":
    update_report()
    update_diagrams()
