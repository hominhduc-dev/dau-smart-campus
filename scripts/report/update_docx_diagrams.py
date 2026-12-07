"""Replace report diagram bitmaps with current SVG plus current PNG fallbacks."""

from __future__ import annotations

import re
from io import BytesIO
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from lxml import etree


ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
SOURCE = DOCS / "bao-cao-do-an-tot-nghiep.docx"
OUTPUT = DOCS / "bao-cao-do-an-tot-nghiep-cap-nhat-so-do.docx"
REPORT = DOCS / "report.md"
DIAGRAMS = DOCS / "diagrams"

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
REL = "http://schemas.openxmlformats.org/package/2006/relationships"
CT = "http://schemas.openxmlformats.org/package/2006/content-types"
ASVG = "http://schemas.microsoft.com/office/drawing/2016/SVG/main"
NS = {"w": W, "a": A, "r": R}
SVG_EXT_URI = "{96DAC541-7B7A-43D3-8B79-37D633B846F1}"


def xml(data: bytes) -> etree._Element:
    return etree.fromstring(data)


def serialize(element: etree._Element) -> bytes:
    return etree.tostring(element, xml_declaration=True, encoding="UTF-8", standalone=True)


def main() -> None:
    mapping = {
        caption: name
        for caption, name in re.findall(
            r"^!\[(Ảnh [^\]]+)\]\(diagrams/svg/([^/)]+)\.svg\)$",
            REPORT.read_text(encoding="utf-8"), re.MULTILINE,
        )
        if name.startswith("dia-")
    }
    if len(mapping) != 42:
        raise RuntimeError(f"Expected 42 diagram captions, found {len(mapping)}")

    with ZipFile(SOURCE) as source:
        document = xml(source.read("word/document.xml"))
        rels = xml(source.read("word/_rels/document.xml.rels"))
        content_types = xml(source.read("[Content_Types].xml"))
        rel_by_id = {item.get("Id"): item for item in rels}
        next_id = max(int(item.get("Id")[3:]) for item in rels if re.fullmatch(r"rId\d+", item.get("Id", ""))) + 1
        replacements: dict[str, bytes] = {}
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
            if not stem:
                continue
            svg_path = DIAGRAMS / "svg" / f"{stem}.svg"
            png_path = DIAGRAMS / "qa" / f"{stem}.png"
            svg_data, png_data = svg_path.read_bytes(), png_path.read_bytes()
            etree.fromstring(svg_data)

            fallback_rel = rel_by_id[blips[0].get(f"{{{R}}}embed")]
            fallback_target = "word/" + fallback_rel.get("Target")
            replacements[fallback_target] = png_data

            svg_target = f"media/{stem}.svg"
            svg_rel_id = f"rId{next_id}"
            next_id += 1
            etree.SubElement(rels, f"{{{REL}}}Relationship", {
                "Id": svg_rel_id,
                "Type": R + "/image",
                "Target": svg_target,
            })
            replacements["word/" + svg_target] = svg_data

            ext_list = blips[0].find(f"{{{A}}}extLst")
            if ext_list is None:
                ext_list = etree.SubElement(blips[0], f"{{{A}}}extLst")
            ext = etree.SubElement(ext_list, f"{{{A}}}ext", {"uri": SVG_EXT_URI})
            svg_blip = etree.SubElement(ext, f"{{{ASVG}}}svgBlip", nsmap={"asvg": ASVG})
            svg_blip.set(f"{{{R}}}embed", svg_rel_id)
            count += 1

        if count != 42 or len(replacements) != 84:
            raise RuntimeError(f"Expected 42 updated pictures, found {count}")
        etree.SubElement(content_types, f"{{{CT}}}Default", {
            "Extension": "svg", "ContentType": "image/svg+xml",
        })
        replacements["word/document.xml"] = serialize(document)
        replacements["word/_rels/document.xml.rels"] = serialize(rels)
        replacements["[Content_Types].xml"] = serialize(content_types)

        with ZipFile(OUTPUT, "w", ZIP_DEFLATED) as output:
            for item in source.infolist():
                output.writestr(item, replacements.pop(item.filename, source.read(item.filename)))
            for name, data in replacements.items():
                output.writestr(name, data)

    print(f"Updated {count} diagrams: {OUTPUT}")


if __name__ == "__main__":
    main()
