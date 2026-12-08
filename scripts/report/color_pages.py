"""Liệt kê các trang PDF có màu (để báo quán in trang nào in màu).

Một trang tính là có màu khi có ít nhất MIN_PX điểm ảnh có độ bão hoà (max - min của R, G, B) lớn hơn 25.
Cách dùng (cần poppler-utils + Pillow): python3 -I scripts/report/color_pages.py docs/bao-cao-do-an-tot-nghiep.pdf
"""
import glob
import os
import subprocess
import sys
import tempfile

from PIL import Image

MIN_PX = 50
pdf = sys.argv[1]
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["pdftoppm", "-r", "40", "-png", pdf, os.path.join(tmp, "p")], check=True)
    pages = []
    for f in sorted(glob.glob(os.path.join(tmp, "p-*.png")), key=lambda s: int(s.rsplit("-", 1)[1][:-4])):
        im = Image.open(f).convert("RGB")
        n = sum(1 for r, g, b in getattr(im, "get_flattened_data", im.getdata)() if max(r, g, b) - min(r, g, b) > 25)
        if n >= MIN_PX:
            pages.append(int(f.rsplit("-", 1)[1][:-4]))


def ranges(ps):
    out, start = [], None
    for i, p in enumerate(ps):
        if start is None:
            start = p
        if i == len(ps) - 1 or ps[i + 1] != p + 1:
            out.append(f"{start}-{p}" if p != start else f"{p}")
            start = None
    return ",".join(out)


print(f"{len(pages)} trang màu: {ranges(pages)}")
