"""Restore SVG diagram parts in the canonical DOCX without changing user edits."""

from __future__ import annotations

import os
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from lxml import etree


ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
DOCX = DOCS / "bao-cao-do-an-tot-nghiep.docx"
TEMP = DOCS / "bao-cao-do-an-tot-nghiep.svg-restore.tmp"
REPORT = DOCS / "report.md"
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
REL = "http://schemas.openxmlformats.org/package/2006/relationships"
CT = "http://schemas.openxmlformats.org/package/2006/content-types"
ASVG = "http://schemas.microsoft.com/office/drawing/2016/SVG/main"
NS = {"w": W, "a": A, "r": R, "asvg": ASVG}
EXT_URI = "{96DAC541-7B7A-43D3-8B79-37D633B846F1}"


def serialize(root: etree._Element) -> bytes:
    return etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)


def main() -> None:
    mapping = {
        caption: name
        for caption, name in re.findall(
            r"^!\[(Ảnh [^\]]+)\]\(diagrams/svg/([^/)]+)\.svg\)$",
            REPORT.read_text(encoding="utf-8"), re.MULTILINE,
        )
        if name.startswith("dia-")
    }
    expected = len(mapping)
    if expected == 0:
        raise RuntimeError("No diagram captions found in report.md")
    started_mtime = DOCX.stat().st_mtime_ns
    with ZipFile(DOCX) as source:
        document = etree.fromstring(source.read("word/document.xml"))
        relationships = etree.fromstring(source.read("word/_rels/document.xml.rels"))
        content_types = etree.fromstring(source.read("[Content_Types].xml"))
        existing_ids = {item.get("Id") for item in relationships}
        next_id = max(int(rid[3:]) for rid in existing_ids if re.fullmatch(r"rId\d+", rid or "")) + 1
        parts: dict[str, bytes] = {}
        count = 0

        for para in document.xpath("//w:body/w:p", namespaces=NS):
            blips = para.xpath(".//a:blip[@r:embed]", namespaces=NS)
            if len(blips) != 1:
                continue
            following = para.getnext()
            if following is None:
                continue
            caption = "".join(following.xpath(".//w:t/text()", namespaces=NS))
            stem = mapping.get(caption)
            if stem is None:
                continue
            if blips[0].xpath("./a:extLst/a:ext/asvg:svgBlip", namespaces=NS):
                raise RuntimeError(f"SVG already attached to {caption}")
            svg = (DOCS / "diagrams/svg" / f"{stem}.svg").read_bytes()
            # draw.io chèn dòng "Text is not SVG" (font mặc định Arial) cho trình xem không hỗ trợ foreignObject – bỏ đi
            svg = re.sub(rb'<switch><g requiredFeatures="[^"]*"/><a [^>]*><text[^>]*>Text is not SVG[^<]*</text></a></switch>', b"", svg)
            etree.fromstring(svg)
            rid = f"rId{next_id}"
            next_id += 1
            path = f"media/{stem}.svg"
            etree.SubElement(relationships, f"{{{REL}}}Relationship", {
                "Id": rid, "Type": R + "/image", "Target": path,
            })
            ext_list = blips[0].find(f"{{{A}}}extLst")
            if ext_list is None:
                ext_list = etree.SubElement(blips[0], f"{{{A}}}extLst")
            ext = etree.SubElement(ext_list, f"{{{A}}}ext", {"uri": EXT_URI})
            svg_blip = etree.SubElement(ext, f"{{{ASVG}}}svgBlip", nsmap={"asvg": ASVG})
            svg_blip.set(f"{{{R}}}embed", rid)
            parts["word/" + path] = svg
            count += 1

        if count != expected:
            raise RuntimeError(f"Expected {expected} diagrams in Word, found {count}")
        if not any(x.get("Extension") == "svg" for x in content_types):
            etree.SubElement(content_types, f"{{{CT}}}Default", {
                "Extension": "svg", "ContentType": "image/svg+xml",
            })
        parts["word/document.xml"] = serialize(document)
        parts["word/_rels/document.xml.rels"] = serialize(relationships)
        parts["[Content_Types].xml"] = serialize(content_types)

        with ZipFile(TEMP, "w", ZIP_DEFLATED) as output:
            for item in source.infolist():
                output.writestr(item, parts.pop(item.filename, source.read(item.filename)))
            for name, data in parts.items():
                output.writestr(name, data)

    with ZipFile(TEMP) as output:
        if output.testzip() is not None:
            raise RuntimeError("Restored DOCX failed ZIP validation")
        root = etree.fromstring(output.read("word/document.xml"))
        if len(root.xpath("//asvg:svgBlip", namespaces=NS)) != expected:
            raise RuntimeError(f"Restored DOCX does not have {expected} SVG references")
    if DOCX.stat().st_mtime_ns != started_mtime:
        raise RuntimeError("DOCX changed during SVG restoration; leaving temporary file for review")
    os.replace(TEMP, DOCX)
    print(f"Restored {count} SVGs into {DOCX}")


if __name__ == "__main__":
    main()
