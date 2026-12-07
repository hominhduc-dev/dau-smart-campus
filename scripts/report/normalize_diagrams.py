"""Focused, repeatable fixes for the thesis diagram sources.

Run from the repository root. Existing cells and manual geometry are preserved.
"""

from __future__ import annotations

from pathlib import Path
import xml.etree.ElementTree as ET


ROOT = Path("docs/diagrams")

REPLACEMENTS = {
    "dia-17-seq-auth.drawio": {
        "9. 200 OK { token, user }": "9. 200 OK { accessToken, user }",
        "8. Xoá bộ đếm sai; ký JWT (8h)": "8. Xoá bộ đếm sai (Redis); Auth ký JWT (8h)",
        "12. join(user:id, role:role) → emit 'ready'": "12. Gateway join phòng user/role; emit 'ready'",
    },
    "dia-23-seq-sla.drawio": {
        "10. [Không còn hiệu lực / ON_HOLD] ROLLBACK (không tác dụng phụ)":
            "10. [Không còn hiệu lực / ON_HOLD] kết thúc, không cập nhật",
    },
    "dia-15-act-sla.drawio": {
        "ROLLBACK — không làm gì\n(đã xong / ON_HOLD / đã đổi hạn)":
            "Kết thúc, không cập nhật\n(đã xong / ON_HOLD / đã đổi hạn)",
    },
}

FRAGMENTS = {
    "dia-18-seq-report-rq1.drawio": [
        ("5", "[Mất mạng]", 255, "[Có mạng / gửi lại]"),
        ("8", "[Khóa mới, không trùng]", 516, "[Trùng khóa hoặc gộp trùng]"),
    ],
    "dia-19-seq-ai.drawio": [
        ("5", "[LLM hợp lệ, chưa duyệt tay]", 280, "[Lỗi hoặc timeout: dùng luật dự phòng]"),
    ],
    "dia-23-seq-sla.drawio": [
        ("5", "[Mốc SLA còn hiệu lực]", 500, "[Không còn hiệu lực hoặc ON_HOLD]"),
    ],
}


def fix_one(path: Path) -> tuple[int, int]:
    tree = ET.parse(path)
    root = tree.getroot()
    model = root.find(".//mxGraphModel/root")
    if model is None:
        raise ValueError(f"No mxGraphModel/root: {path}")
    replacements = REPLACEMENTS.get(path.name, {})
    changed = 0
    for cell in model.findall("mxCell"):
        old = cell.get("value", "")
        if old in replacements:
            cell.set("value", replacements[old])
            changed += 1

    if path.name == "dia-17-seq-auth.drawio":
        # Remove the trial UML stencils placed between participants. They are
        # not connected to any message and duplicate the existing lifelines.
        trial_ids = {
            "iYTq_m5GLTFflLwtb-FS-28", "iYTq_m5GLTFflLwtb-FS-29",
            "iYTq_m5GLTFflLwtb-FS-30", "iYTq_m5GLTFflLwtb-FS-31",
        }
        for cell in list(model):
            if cell.get("id") in trial_ids:
                model.remove(cell)
                changed += 1
        # Keep the existing participant headers and dashed lifelines. Their
        # custom boundary/control/database silhouettes do not behave like a
        # generic umlLifeline when stretched to the full sequence height.
        for cell in list(model):
            cid = cell.get("id")
            if cid in {"8", "10", "12", "14"}:
                style = cell.get("style", "")
                prefix = "shape=umlLifeline;perimeter=lifelinePerimeter;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;"
                if style.startswith(prefix):
                    cell.set("style", style[len(prefix):])
                    changed += 1
                geo = cell.find("mxGeometry")
                if geo is not None and geo.get("height") != "46":
                    geo.set("height", "46")
                    changed += 1
        present = {cell.get("id") for cell in model.findall("mxCell")}
        for cid, x in {"9": "317.5", "11": "590", "13": "862.5", "15": "1135"}.items():
            if cid in present:
                continue
            line = ET.Element("mxCell", {
                "id": cid, "edge": "1", "parent": "1", "value": "",
                "style": "endArrow=none;dashed=1;dashPattern=3 3;strokeColor=#444444;html=1;",
            })
            geo = ET.SubElement(line, "mxGeometry", {"relative": "1", "as": "geometry"})
            ET.SubElement(geo, "mxPoint", {"x": x, "y": "94", "as": "sourcePoint"})
            ET.SubElement(geo, "mxPoint", {"x": x, "y": "732", "as": "targetPoint"})
            model.append(line)
            changed += 1
        by_id = {c.get("id"): c for c in model.findall("mxCell")}
        if by_id["4"].get("value") != "opt":
            by_id["4"].set("value", "opt")
            changed += 1
        if by_id["5"].get("value") != "[Đăng nhập hợp lệ và tài khoản đang hoạt động]":
            by_id["5"].set("value", "[Đăng nhập hợp lệ và tài khoản đang hoạt động]")
            changed += 1
        frame = by_id["3"].find("mxGeometry")
        if frame is not None and frame.get("height") != "268":
            frame.set("height", "268")
            changed += 1
        if "codex-opt-lock" not in by_id:
            lock = ET.SubElement(model, "mxCell", {
                "id": "codex-opt-lock", "value": "",
                "style": "rounded=0;whiteSpace=wrap;html=1;fillColor=none;strokeColor=#111111;strokeWidth=1.1;",
                "vertex": "1", "parent": "1",
            })
            ET.SubElement(lock, "mxGeometry", {"x": "19", "y": "630", "width": "1142", "height": "55", "as": "geometry"})
            tag = ET.SubElement(model, "mxCell", {
                "id": "codex-opt-lock-tag", "value": "opt",
                "style": "rounded=0;whiteSpace=wrap;html=1;fillColor=#F0F0F0;strokeColor=#111111;fontFamily=Times New Roman;fontSize=10;fontStyle=1;align=center;",
                "vertex": "1", "parent": "1",
            })
            ET.SubElement(tag, "mxGeometry", {"x": "19", "y": "630", "width": "42", "height": "20", "as": "geometry"})
            guard = ET.SubElement(model, "mxCell", {
                "id": "codex-opt-lock-guard", "value": "[Quản lý khóa tài khoản sau khi đăng nhập]",
                "style": "text;html=1;align=left;verticalAlign=middle;fontFamily=Times New Roman;fontSize=10;fontStyle=2;fontColor=#111111;",
                "vertex": "1", "parent": "1",
            })
            ET.SubElement(guard, "mxGeometry", {"x": "67", "y": "631", "width": "900", "height": "20", "as": "geometry"})
            changed += 3

    for guard_id, first_guard, divider_y, second_guard in FRAGMENTS.get(path.name, []):
        by_id = {c.get("id"): c for c in model.findall("mxCell")}
        guard_cell = by_id[guard_id]
        if guard_cell.get("value") != first_guard:
            guard_cell.set("value", first_guard)
            changed += 1
        frame = by_id[str(int(guard_id) - 2)]
        rect = frame.find("mxGeometry")
        if rect is None:
            continue
        x = float(rect.get("x", "0"))
        width = float(rect.get("width", "0"))
        lid = f"codex-fragment-line-{guard_id}"
        if lid in by_id:
            continue
        edge = ET.SubElement(model, "mxCell", {
            "id": lid, "value": "", "edge": "1", "parent": "1",
            "style": "endArrow=none;dashed=1;dashPattern=4 3;strokeColor=#111111;html=1;",
        })
        geo = ET.SubElement(edge, "mxGeometry", {"relative": "1", "as": "geometry"})
        ET.SubElement(geo, "mxPoint", {"x": str(x), "y": str(divider_y), "as": "sourcePoint"})
        ET.SubElement(geo, "mxPoint", {"x": str(x + width), "y": str(divider_y), "as": "targetPoint"})
        label = ET.SubElement(model, "mxCell", {
            "id": f"codex-fragment-guard-{guard_id}", "value": second_guard,
            "style": "text;html=1;align=left;verticalAlign=middle;fontFamily=Times New Roman;fontSize=10;fontStyle=2;fontColor=#111111;labelBackgroundColor=#FFFFFF;",
            "vertex": "1", "parent": "1",
        })
        ET.SubElement(label, "mxGeometry", {"x": str(x + 48), "y": str(divider_y + 2), "width": str(width - 60), "height": "18", "as": "geometry"})
        changed += 2

    if path.name == "dia-08-uc-m5-alert-admin.drawio":
        cells = {c.get("id"): c for c in model.findall("mxCell")}
        # Leave room for the include/extend labels between the two use cases.
        for cid, new_y in {"9": "200", "10": "400"}.items():
            geo = cells[cid].find("mxGeometry")
            if geo is not None and geo.get("y") != new_y:
                geo.set("y", new_y)
                changed += 1
        for cid in ("15", "17", "18"):
            edge = cells[cid]
            style = edge.get("style", "")
            prefix = "edgeStyle=segmentEdgeStyle;rounded=0;"
            if style.startswith(prefix):
                edge.set("style", style[len(prefix):])
                changed += 1
            geo = edge.find("mxGeometry")
            if geo is None:
                continue
            arr = geo.find("Array[@as='points']")
            if arr is not None:
                geo.remove(arr)
                changed += 1
        # The associations pass behind the right-hand use cases; draw those
        # ellipses above the lines so no connector can obscure their labels.
        for cid in ("9", "10"):
            vertex = cells[cid]
            style = vertex.get("style", "")
            if "fillColor=#FFFFFF" not in style:
                vertex.set("style", style + ";fillColor=#FFFFFF;")
                changed += 1
            model.remove(vertex)
            model.append(vertex)
        for cid, new_y in {"19": "-24", "20": "-28"}.items():
            geo = cells[cid].find("mxGeometry")
            if geo is not None and geo.get("y") != new_y:
                geo.set("y", new_y)
                changed += 1

    if path.name == "dia-06-uc-m3-dispatch-life.drawio":
        cells = {c.get("id"): c for c in model.findall("mxCell")}
        # Put the two optional flows in separate vertical lanes.  Previously
        # their dashed edges and labels crossed over the QR include relation.
        for cid, new_y in {"13": "145", "12": "340"}.items():
            geo = cells[cid].find("mxGeometry")
            if geo is not None and geo.get("y") != new_y:
                geo.set("y", new_y)
                changed += 1
        for cid, new_y in {"22": "-27", "23": "27", "24": "-20"}.items():
            geo = cells[cid].find("mxGeometry")
            if geo is not None and geo.get("y") != new_y:
                geo.set("y", new_y)
                changed += 1

    bars_added = 0
    if "-seq-" in path.name:
        lifelines: list[float] = []
        messages: list[tuple[float, float, float, bool]] = []
        for cell in model.findall("mxCell"):
            if cell.get("edge") != "1":
                continue
            geo = cell.find("mxGeometry")
            points = geo.findall(".//mxPoint") if geo is not None else []
            if len(points) < 2:
                continue
            x0, y0 = float(points[0].get("x", "0")), float(points[0].get("y", "0"))
            x1, y1 = float(points[-1].get("x", "0")), float(points[-1].get("y", "0"))
            if abs(x0 - x1) < 1 and abs(y0 - y1) > 100 and not cell.get("value"):
                lifelines.append(x0)
            elif cell.get("value") and abs(y0 - y1) < 5 and abs(x0 - x1) > 30:
                style = cell.get("style", "")
                messages.append((y0, x0, x1, "dashed=1" in style))
        xs = sorted(set(round(x, 1) for x in lifelines))
        messages.sort()
        existing = {c.get("id") for c in model.findall("mxCell")}
        for i, (y, src, dst, is_return) in enumerate(messages):
            if is_return or not any(abs(dst - x) < 8 for x in xs):
                continue
            if abs(src - dst) < 10:
                continue
            end = next((yy for yy, ss, dd, ret in messages[i + 1:]
                        if ret and abs(ss - dst) < 8 and abs(dd - src) < 8), None)
            if end is None:
                end = y + 30
            if end - y < 20:
                end = y + 30
            cid = f"codex-activation-{i}"
            if cid in existing:
                continue
            bar = ET.Element("mxCell", {
                "id": cid, "value": "",
                "style": "shape=umlFrame;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#111111;strokeWidth=1;",
                "vertex": "1", "parent": "1",
            })
            ET.SubElement(bar, "mxGeometry", {
                "x": str(round(dst - 4, 1)), "y": str(round(y, 1)),
                "width": "8", "height": str(round(end - y, 1)), "as": "geometry",
            })
            # Keep message arrows and labels in front of the activation bar.
            first_edge = next((j for j, c in enumerate(model) if c.get("edge") == "1"), len(model))
            model.insert(first_edge, bar)
            existing.add(cid)
            bars_added += 1

    if changed or bars_added:
        ET.indent(tree, space="  ")
        tree.write(path, encoding="utf-8", xml_declaration=True)
    return changed, bars_added


if __name__ == "__main__":
    for file in sorted(ROOT.glob("*.drawio")):
        changed, bars = fix_one(file)
        if changed or bars:
            print(f"{file.name}: {changed} text fixes, {bars} activation bars")
