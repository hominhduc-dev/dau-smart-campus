"""Kiểm tra cấu trúc XML file .drawio và quy tắc BCE cho Biểu đồ cộng tác UML.

Cách dùng:
    python validate_drawio.py <file_hoac_glob>... [--bce]
"""

from __future__ import annotations

import glob
import sys
from pathlib import Path
from xml.etree import ElementTree as ET

ALLOWED_BCE_PAIRS = {
    frozenset(("actor", "boundary")),
    frozenset(("boundary", "control")),
    frozenset(("control", "control")),
    frozenset(("control", "entity")),
}

BCE_MARKERS = {
    "actor": "shape=umlActor",
    "boundary": "shape=umlBoundary",
    "control": "shape=umlControl",
    "entity": "shape=umlEntity",
}


def detect_bce_kind(style: str) -> str | None:
    for kind, marker in BCE_MARKERS.items():
        if marker in style:
            return kind
    return None


def parse_style(style: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for part in style.split(";"):
        if "=" in part:
            k, v = part.split("=", 1)
            out[k.strip()] = v.strip()
    return out


def validate_file(path: Path, check_bce: bool) -> list[str]:
    errors: list[str] = []
    try:
        tree = ET.parse(path)
    except ET.ParseError as exc:
        return [f"Lỗi cú pháp XML: {exc}"]

    root_el = tree.getroot()
    diagrams = root_el.findall("diagram")
    if not diagrams:
        return ["Không tìm thấy thẻ <diagram> nào."]

    for dia in diagrams:
        dia_name = dia.get("name") or dia.get("id") or "<unnamed>"
        graph_root = dia.find("mxGraphModel/root")
        if graph_root is None:
            errors.append(f"[{dia_name}] Thiếu mxGraphModel/root.")
            continue

        cells = graph_root.findall("mxCell")
        ids = {c.get("id") for c in cells if c.get("id")}
        if "0" not in ids or "1" not in ids:
            errors.append(f"[{dia_name}] Thiếu mxCell gốc id='0' hoặc id='1'.")

        vertices = [c for c in cells if c.get("vertex") == "1"]
        if not vertices:
            errors.append(f"[{dia_name}] Sơ đồ không có vertex nào.")

        bce_kind_by_id: dict[str, str] = {}
        for v in vertices:
            vid = v.get("id") or ""
            kind = detect_bce_kind(v.get("style") or "")
            if kind:
                bce_kind_by_id[vid] = kind

        for e in cells:
            if e.get("edge") != "1":
                continue
            eid = e.get("id") or "<edge>"
            src = e.get("source")
            dst = e.get("target")
            if src and src not in ids:
                errors.append(f"[{dia_name}] Edge '{eid}' trỏ source không tồn tại: '{src}'.")
            if dst and dst not in ids:
                errors.append(f"[{dia_name}] Edge '{eid}' trỏ target không tồn tại: '{dst}'.")

            if check_bce and src and dst and src in bce_kind_by_id and dst in bce_kind_by_id:
                style_map = parse_style(e.get("style") or "")
                if style_map.get("endArrow") != "none":
                    errors.append(
                        f"[{dia_name}] Link BCE '{eid}' ({src}->{dst}) phải có endArrow=none "
                        f"(đặt mũi tên thông điệp song song bên cạnh link)."
                    )
                if src != dst:
                    ka = bce_kind_by_id[src]
                    kb = bce_kind_by_id[dst]
                    if frozenset((ka, kb)) not in ALLOWED_BCE_PAIRS:
                        errors.append(
                            f"[{dia_name}] Vi phạm quy tắc BCE trên link '{eid}': "
                            f"{src} ({ka}) <-> {dst} ({kb}) không hợp lệ."
                        )

        if check_bce and not bce_kind_by_id:
            errors.append(f"[{dia_name}] Cờ --bce bật nhưng không tìm thấy đối tượng BCE nào.")

    return errors


def expand_inputs(raw_args: list[str]) -> list[Path]:
    files: list[Path] = []
    for arg in raw_args:
        matches = glob.glob(arg)
        if matches:
            files.extend(Path(m) for m in sorted(matches) if Path(m).is_file())
        else:
            files.append(Path(arg))
    return files


def main(argv: list[str]) -> int:
    check_bce = "--bce" in argv
    args = [a for a in argv if a != "--bce"]
    if not args:
        print("Cách dùng: python validate_drawio.py <file_hoac_glob>... [--bce]", file=sys.stderr)
        return 2

    files = expand_inputs(args)
    if not files:
        print("Không tìm thấy file .drawio nào khớp đầu vào.", file=sys.stderr)
        return 2

    has_error = False
    for path in files:
        if not path.exists():
            print(f"FAIL {path}: không tồn tại")
            has_error = True
            continue
        errs = validate_file(path, check_bce)
        if errs:
            has_error = True
            print(f"FAIL {path}:")
            for err in errs:
                print(f"  - {err}")
        else:
            mode = "XML + BCE" if check_bce else "XML"
            print(f"OK   {path} ({mode})")

    return 1 if has_error else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
