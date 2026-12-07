"""Use built-in diagrams.net UML participants in the existing sequence diagrams."""

from pathlib import Path
from lxml import etree

ROOT = Path(__file__).resolve().parents[2]
DIAGRAMS = ROOT / "docs/diagrams"
LIFELINE = 'shape=umlLifeline;perimeter=lifelinePerimeter;container=1;dropTarget=0;collapsible=0;recursiveResize=0;outlineConnect=0;portConstraint=eastwest;newEdgeStyle={"edgeStyle":"sequenceEdgeStyle","libavoidRouting":0,"curved":0,"rounded":0};'


def participant_kind(label: str) -> str | None:
    if "PostgreSQL" in label or "IndexedDB" in label or "localStorage" in label:
        return "entity"
    if "Web " in label or "Web\n" in label or "Zustand Store" in label:
        return "boundary"
    if any(word in label for word in ("Service", "Module", "Scheduler", "Gateway", "Relay", "Sweep", "Vòng quét")):
        return "control"
    return None


for path in sorted(DIAGRAMS.glob("*seq*.drawio")):
    if path.stem == "dia-17-seq-auth":
        continue
    tree = etree.parse(str(path))
    changed = 0
    for cell in tree.iter("mxCell"):
        geo = cell.find("mxGeometry")
        if geo is None or geo.get("y") != "48" or not cell.get("value"):
            continue
        kind = participant_kind(cell.get("value"))
        if kind is None:
            continue
        style = cell.get("style", "")
        if "shape=umlLifeline" in style or "shape=umlEntity" in style:
            continue
        if kind == "entity":
            style += ";shape=umlEntity;perimeter=ellipsePerimeter;"
        else:
            style += ";" + LIFELINE + f"participant=uml{kind.title()};"
        cell.set("style", style)
        changed += 1
    if changed:
        tree.write(str(path), encoding="utf-8", xml_declaration=True)
    print(path.name, changed)
