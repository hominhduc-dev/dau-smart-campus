"""Update reader-facing SLA wording and refreshed diagrams in the single report DOCX."""

from __future__ import annotations

import os
import re
import tempfile
from pathlib import Path
from zipfile import ZipFile

from lxml import etree

from vietnamize_sla import ROOT, translate


DOCX = ROOT / "docs/bao-cao-do-an-tot-nghiep.docx"
SVG_DIR = ROOT / "docs/diagrams/svg"
PNG_DIR = ROOT / "docs/diagrams/qa"
DRAWIO_DIR = ROOT / "docs/diagrams"
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
SVG = "http://schemas.microsoft.com/office/drawing/2016/SVG/main"


def main() -> None:
    original_mtime = DOCX.stat().st_mtime_ns
    with ZipFile(DOCX) as source:
        names = set(source.namelist())
        doc = etree.fromstring(source.read("word/document.xml"))
        rels = etree.fromstring(source.read("word/_rels/document.xml.rels"))
        relation = {e.get("Id"): e.get("Target") for e in rels}
        text_count = 0
        for node in doc.iter(f"{{{W}}}t"):
            if not node.text:
                continue
            changed = translate(node.text)
            changed = changed.replace(", SLA.", ", thời hạn xử lý.")
            if changed != node.text:
                node.text = changed
                text_count += 1

        # Remove the reader-facing glossary acronym entry, preserving all other rows.
        glossary_count = 0
        for row in list(doc.iter(f"{{{W}}}tr")):
            cells = list(row.iter(f"{{{W}}}tc"))
            if cells and "".join(cells[0].itertext()).strip() == "SLA":
                row.getparent().remove(row)
                glossary_count += 1

        updates: dict[str, bytes] = {"word/document.xml": etree.tostring(doc, xml_declaration=True, encoding="UTF-8", standalone=True)}
        changed_stems = {p.stem for p in DRAWIO_DIR.glob("*.drawio") if (SVG_DIR / (p.stem + ".svg")).stat().st_mtime_ns >= p.stat().st_mtime_ns}
        png_paths: dict[str, str] = {}
        for drawing in doc.iter(f"{{{W}}}drawing"):
            svg_blip = next(drawing.iter(f"{{{SVG}}}svgBlip"), None)
            if svg_blip is None:
                continue
            rid = svg_blip.get(f"{{{R}}}embed")
            svg_target = relation.get(rid, "")
            if not svg_target.endswith(".svg"):
                continue
            stem = Path(svg_target).stem
            if stem not in changed_stems:
                continue
            blip = next(drawing.iter(f"{{{A}}}blip"), None)
            if blip is None:
                raise RuntimeError(f"No PNG fallback for {stem}")
            png_target = relation.get(blip.get(f"{{{R}}}embed"), "")
            png_paths[stem] = "word/" + png_target

        for stem, png_zip_path in png_paths.items():
            svg_zip_path = f"word/media/{stem}.svg"
            if svg_zip_path not in names or png_zip_path not in names:
                raise RuntimeError(f"Missing DOCX media for {stem}")
            updates[svg_zip_path] = (SVG_DIR / f"{stem}.svg").read_bytes()
            updates[png_zip_path] = (PNG_DIR / f"{stem}.png").read_bytes()

        fd, temp_name = tempfile.mkstemp(suffix=".docx", dir=DOCX.parent)
        os.close(fd)
        try:
            with ZipFile(temp_name, "w") as output:
                for item in source.infolist():
                    output.writestr(item, updates.get(item.filename, source.read(item.filename)))
            with ZipFile(temp_name) as check:
                bad = check.testzip()
                if bad:
                    raise RuntimeError(f"ZIP error: {bad}")
            # Windows will not replace a DOCX while the source ZipFile is open.
            source.close()
            if DOCX.stat().st_mtime_ns != original_mtime:
                raise RuntimeError("DOCX changed during patch; refusing to overwrite")
            os.replace(temp_name, DOCX)
        finally:
            if os.path.exists(temp_name):
                os.unlink(temp_name)
    print(f"text nodes updated: {text_count}; glossary rows removed: {glossary_count}; diagram pairs updated: {len(png_paths)}")


if __name__ == "__main__":
    main()
