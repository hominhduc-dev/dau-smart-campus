"""Replace the grouped sequence figures in the report DOCX with the 20 atomic ones.

Mirrors write_atomic_sequence_section.py (report.md) inside the Word export:
- Chương IV §2 is rebuilt from template paragraphs already in the document
  (intro, Heading3, mô tả, Figure, CaptionAnh), keeping the landscape section break;
- later "Ảnh 4.N" (N >= 12) are renumbered, UC trace rows point to the new ranges;
- w:updateFields is set so Word refreshes the TOC / figure list on open.

Usage (Word must be closed):
    python scripts/report/update_docx_atomic_sequences.py [input.docx] [output.docx]
Defaults to docs/bao-cao-do-an-tot-nghiep.docx in place (via a temp file).
"""

from __future__ import annotations

import copy
import os
import re
import struct
import sys
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from lxml import etree

from build_atomic_sequences import ADDED, OLD_TO_NEW, ROOT, SPECS

DOCX = ROOT / "docs/bao-cao-do-an-tot-nghiep.docx"
SVG_DIR = ROOT / "docs/diagrams/svg"
PNG_DIR = ROOT / "docs/diagrams/qa"

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
WP = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
PIC = "http://schemas.openxmlformats.org/drawingml/2006/picture"
REL = "http://schemas.openxmlformats.org/package/2006/relationships"
CT = "http://schemas.openxmlformats.org/package/2006/content-types"
ASVG = "http://schemas.microsoft.com/office/drawing/2016/SVG/main"
W14 = "http://schemas.microsoft.com/office/word/2010/wordml"
NS = {"w": W, "a": A, "r": R, "wp": WP, "pic": PIC, "asvg": ASVG}

START = "2. Thiết kế tương tác giữa các thành phần"
END = "3. Thiết kế mô hình lớp"
INTRO = (
    "Hai mươi sơ đồ tuần tự sau đây tách từng thao tác thành một luồng tương tác riêng. "
    "Mỗi hình ghi rõ mã Use Case/yêu cầu liên quan; các nhánh lỗi là kết quả của chính thao tác đó. "
    "Những cơ chế dùng chung như xác thực, outbox và đồng bộ bù được trình bày ở hình riêng "
    "để tránh lặp lại trong mỗi sơ đồ."
)
GROUPS = {
    "m1": "2.1. M1 — Xác thực, tài khoản và phiên thời gian thực",
    "m2": "2.2. M2 — Báo sự cố và phân loại",
    "m3": "2.3. M3 — Điều phối và xử lý sự cố",
    "m4": "2.4. M4 — Theo dõi thời hạn xử lý và chuyển cấp",
    "m5": "2.5. M5 — Cảnh báo khẩn",
    "cross": "2.6. Chức năng dùng chung — Đồng bộ bù sự kiện",
}
# Landscape A4 text width (16838 − 1701 − 1134 twips) and the height used by the old figures.
MAX_CX = (16838 - 1701 - 1134) * 635
MAX_CY = 4068000


def q(ns: str, tag: str) -> str:
    return f"{{{ns}}}{tag}"


def style_of(el: etree._Element) -> str:
    s = el.find("w:pPr/w:pStyle", NS)
    return s.get(q(W, "val")) if s is not None else ""


def text_of(el: etree._Element) -> str:
    return "".join(el.xpath(".//w:t/text()", namespaces=NS))


def png_size(path: Path) -> tuple[int, int]:
    data = path.read_bytes()[:24]
    return struct.unpack(">II", data[16:24])


def clean_clone(el: etree._Element) -> etree._Element:
    """Deep copy without paragraph ids or bookmarks (Word regenerates them)."""
    c = copy.deepcopy(el)
    for attr in (q(W14, "paraId"), q(W14, "textId")):
        c.attrib.pop(attr, None)
    for b in c.xpath(".//w:bookmarkStart|.//w:bookmarkEnd|.//w:lastRenderedPageBreak", namespaces=NS):
        b.getparent().remove(b)
    return c


def run(text: str, bold: bool = False) -> etree._Element:
    r = etree.Element(q(W, "r"))
    if bold:
        rpr = etree.SubElement(r, q(W, "rPr"))
        etree.SubElement(rpr, q(W, "b"))
    t = etree.SubElement(r, q(W, "t"))
    t.text = text
    t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    return r


def with_runs(template: etree._Element, runs: list[etree._Element]) -> etree._Element:
    p = clean_clone(template)
    for child in list(p):
        if child.tag != q(W, "pPr"):
            p.remove(child)
    p.extend(runs)
    return p


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else DOCX
    dst = Path(sys.argv[2]) if len(sys.argv) > 2 else src
    lock = src.with_name("~$" + src.name[2:])
    if dst == DOCX and lock.exists():
        raise SystemExit(f"Word đang mở file ({lock.name}); đóng Word rồi chạy lại.")
    started = src.stat().st_mtime_ns

    with ZipFile(src) as zf:
        names = zf.namelist()
        doc = etree.fromstring(zf.read("word/document.xml"))
        rels = etree.fromstring(zf.read("word/_rels/document.xml.rels"))
        ctypes = etree.fromstring(zf.read("[Content_Types].xml"))
        settings = etree.fromstring(zf.read("word/settings.xml"))
        body = doc.find("w:body", NS)
        kids = list(body)

        start = next(i for i, el in enumerate(kids)
                     if style_of(el) == "Heading2" and text_of(el).startswith(START))
        end = next(i for i, el in enumerate(kids)
                   if i > start and style_of(el) == "Heading2" and text_of(el).startswith(END))
        section = kids[start + 1:end]
        if any("dia-seq-" in etree.tostring(el, encoding="unicode") for el in section):
            raise SystemExit("Đã chuyển sang sơ đồ tuần tự tách thao tác – không làm gì.")
        # Keep the trailing paragraph that carries the landscape sectPr.
        tail = [el for el in section if el.find(".//w:sectPr", NS) is not None]
        if len(tail) != 1 or section[-1] is not tail[0]:
            raise RuntimeError("Không tìm thấy ngắt section ngang ở cuối mục 2")
        old = section[:-1]
        intro_t = old[0]
        heading_t = next(el for el in old if style_of(el) == "Heading3")
        figure_t = next(el for el in old if style_of(el) == "Figure" and el.find(".//a:blip", NS) is not None)
        caption_t = next(el for el in old if style_of(el) == "CaptionAnh")
        desc_t = figure_t.getprevious()
        if len([el for el in old if style_of(el) == "Figure"]) != 9:
            raise RuntimeError("Mục 2 không còn đúng 9 hình tuần tự cũ")

        removed_rids = {e for el in old for e in el.xpath(".//@r:embed", namespaces=NS)}

        rel_ids = {r.get("Id") for r in rels}
        next_rid = max(int(x[3:]) for x in rel_ids if re.fullmatch(r"rId\d+", x or "")) + 1
        next_docpr = max(int(x) for x in doc.xpath("//wp:docPr/@id", namespaces=NS)) + 1
        media: dict[str, bytes] = {}

        def add_rel(target: str) -> str:
            nonlocal next_rid
            rid = f"rId{next_rid}"
            next_rid += 1
            etree.SubElement(rels, q(REL, "Relationship"),
                             Id=rid, Type=R + "/image", Target=target)
            return rid

        new: list[etree._Element] = [with_runs(intro_t, [run(INTRO)])]
        current = None
        for i, (stem, title, source, _parts, _msgs) in enumerate(SPECS, start=3):
            group = stem.split("-")[0]
            if group != current:
                new.append(with_runs(heading_t, [run(GROUPS[group])]))
                current = group
            name = title.split(" · ", 1)[1]
            new.append(with_runs(desc_t, [run(name, bold=True), run(f" ({source}).")]))

            png = PNG_DIR / f"dia-seq-{stem}.png"
            svg = SVG_DIR / f"dia-seq-{stem}.svg"
            etree.fromstring(svg.read_bytes())  # must be valid XML
            png_rid = add_rel(f"media/dia-seq-{stem}.png")
            svg_rid = add_rel(f"media/dia-seq-{stem}.svg")
            media[f"word/media/dia-seq-{stem}.png"] = png.read_bytes()
            media[f"word/media/dia-seq-{stem}.svg"] = svg.read_bytes()
            w, h = png_size(png)
            scale = min(MAX_CX / w, MAX_CY / h)
            cx, cy = str(int(w * scale)), str(int(h * scale))

            fig = clean_clone(figure_t)
            fig.find(".//wp:extent", NS).attrib.update({"cx": cx, "cy": cy})
            fig.find(".//a:xfrm/a:ext", NS).attrib.update({"cx": cx, "cy": cy})
            docpr = fig.find(".//wp:docPr", NS)
            docpr.set("id", str(next_docpr))
            docpr.set("name", f"Picture {next_docpr}")
            next_docpr += 1
            fig.find(".//pic:cNvPr", NS).set("name", f"dia-seq-{stem}.png")
            fig.find(".//a:blip", NS).set(q(R, "embed"), png_rid)
            fig.find(".//asvg:svgBlip", NS).set(q(R, "embed"), svg_rid)
            new.append(fig)
            new.append(with_runs(caption_t, [run(f"Ảnh 4.{i}: Sơ đồ tuần tự — {name}")]))

        anchor = tail[0]
        for el in old:
            body.remove(el)
        for el in new:
            anchor.addprevious(el)

        # Renumber / remap references everywhere except TOC cached results.
        def remap(m: re.Match[str]) -> str:
            n = int(m.group(1))
            if n >= 12:
                return f"Ảnh 4.{n + ADDED}"
            return OLD_TO_NEW.get(n, m.group(0))

        new_ids = {id(el) for el in new}
        changed = 0
        for p in body.iter(q(W, "p")):
            if style_of(p).startswith("TOC") or id(p) in new_ids:
                continue
            for t in p.iter(q(W, "t")):
                if t.text and ("Ảnh 4." in t.text or "Chín sơ đồ tuần tự" in t.text):
                    updated = re.sub(r"Ảnh 4\.(\d+)", remap, t.text)
                    updated = updated.replace("Chín sơ đồ tuần tự", "Hai mươi sơ đồ tuần tự")
                    if updated != t.text:
                        t.text = updated
                        changed += 1

        # Drop relationships/media only the removed figures used.
        still_used = set(doc.xpath("//@r:embed|//@r:id|//@r:link", namespaces=NS))
        dropped: set[str] = set()
        for rel in list(rels):
            if rel.get("Id") in removed_rids and rel.get("Id") not in still_used:
                target = "word/" + rel.get("Target")
                rels.remove(rel)
                dropped.add(target)
        live_targets = {"word/" + r.get("Target") for r in rels}
        dropped -= live_targets

        for ext, ctype in (("png", "image/png"), ("svg", "image/svg+xml")):
            if not ctypes.xpath(f"//ct:Default[@Extension='{ext}']", namespaces={"ct": CT}):
                etree.SubElement(ctypes, q(CT, "Default"), Extension=ext, ContentType=ctype)

        if settings.find("w:updateFields", NS) is None:
            uf = etree.Element(q(W, "updateFields"))
            uf.set(q(W, "val"), "true")
            settings.insert(0, uf)

        def ser(root: etree._Element) -> bytes:
            return etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)

        replacements = {
            "word/document.xml": ser(doc),
            "word/_rels/document.xml.rels": ser(rels),
            "[Content_Types].xml": ser(ctypes),
            "word/settings.xml": ser(settings),
        }
        fd, tmp = tempfile.mkstemp(suffix=".docx", dir=dst.parent)
        os.close(fd)
        with ZipFile(tmp, "w", ZIP_DEFLATED) as out:
            for item in zf.infolist():
                if item.filename in dropped:
                    continue
                out.writestr(item, replacements.get(item.filename, zf.read(item.filename)))
            for name_, data in media.items():
                if name_ not in names:
                    out.writestr(name_, data)

    if src.stat().st_mtime_ns != started:
        os.remove(tmp)
        raise SystemExit("File nguồn vừa bị sửa trong lúc chạy – huỷ, không ghi đè.")
    os.replace(tmp, dst)
    print(f"figures: {len(SPECS)} · text nodes renumbered: {changed} · media dropped: {len(dropped)} → {dst}")


if __name__ == "__main__":
    main()
