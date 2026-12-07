"""Replace grouped sequence narrative with one figure per operation in report.md."""

import re
from pathlib import Path
from build_atomic_sequences import ROOT, SPECS

REPORT = ROOT / "docs/report.md"
text = REPORT.read_text(encoding="utf-8")
START = "## 2. Thiết kế tương tác giữa các thành phần (Sequence Diagram)"
END = "## 3. Thiết kế mô hình lớp"
if text.count(START) != 1 or text.count(END) != 1:
    raise RuntimeError("Sequence section headings not unique")
before, tail = text.split(START, 1)
old_section, after = tail.split(END, 1)
if "dia-seq-m1-01-login.svg" in old_section:
    raise RuntimeError("Already migrated")

from build_atomic_sequences import ADDED, OLD_TO_NEW


# Later Chapter IV figures shift by the number of added figures.
def shift(match):
    n = int(match.group(1))
    if n >= 12:
        return f"Ảnh 4.{n + ADDED}"
    return OLD_TO_NEW.get(n, match.group(0))

PLACEHOLDER = "<<ATOMIC-SEQUENCE-FIGURE-LIST>>\n"
before, n = re.subn(
    r"- \*\*Ảnh 4\.3:\*\*[^\n]*\n(?:- \*\*Ảnh 4\.(?:[4-9]|10|11):\*\*[^\n]*\n)+",
    PLACEHOLDER,
    before,
    count=1,
)
if n != 1:
    raise RuntimeError("Cannot locate original sequence entries in figure list")
before = re.sub(r"Ảnh 4\.(\d+)", shift, before)
after = re.sub(r"Ảnh 4\.(\d+)", shift, after)
before = before.replace("Chín sơ đồ tuần tự", "Hai mươi sơ đồ tuần tự")
after = after.replace("Chín sơ đồ tuần tự", "Hai mươi sơ đồ tuần tự")
new_figure_list = "\n".join(
    f"- **Ảnh 4.{i}:** Sơ đồ tuần tự — {title.split(' · ', 1)[1]}"
    for i, (_stem, title, _source, _parts, _messages) in enumerate(SPECS, start=3)
)
before = before.replace(PLACEHOLDER, new_figure_list + "\n")

groups = {
    "m1": "### 2.1. M1 — Xác thực, tài khoản và phiên thời gian thực",
    "m2": "### 2.2. M2 — Báo sự cố và phân loại",
    "m3": "### 2.3. M3 — Điều phối và xử lý sự cố",
    "m4": "### 2.4. M4 — Theo dõi thời hạn xử lý và chuyển cấp",
    "m5": "### 2.5. M5 — Cảnh báo khẩn",
    "cross": "### 2.6. Chức năng dùng chung — Đồng bộ bù sự kiện",
}
lines = [START, "", "Hai mươi sơ đồ tuần tự sau đây tách từng thao tác thành một luồng tương tác riêng. Mỗi hình ghi rõ mã Use Case/yêu cầu liên quan; các nhánh lỗi là kết quả của chính thao tác đó. Những cơ chế dùng chung như xác thực, outbox và đồng bộ bù được trình bày ở hình riêng để tránh lặp lại trong mỗi sơ đồ.", ""]
current = None
for i, (stem, title, source, _parts, _messages) in enumerate(SPECS, start=3):
    group = stem.split("-")[0]
    if group != current:
        lines.extend([groups[group], ""])
        current = group
    caption = f"Ảnh 4.{i}: Sơ đồ tuần tự — {title.split(' · ', 1)[1]}"
    lines.extend([f"**{title.split(' · ', 1)[1]}** ({source}).", "", f"![{caption}](diagrams/svg/dia-seq-{stem}.svg)", "", f"*{caption}*", ""])

REPORT.write_text(before + "\n".join(lines) + "\n" + END + after, encoding="utf-8")
print("replaced sequence section with", len(SPECS), "atomic diagrams")
