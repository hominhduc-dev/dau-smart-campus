# Diagram QA
QA produces evidence, not a score proving correctness.

1. Validate `.drawio` structure using the external skill's documented validator if available. Record tool/version, command, result, warnings, and revision. Never invent results.
2. Render a fresh image from the reviewed source; record tool/version, command, output. On failure, stop and report.
3. Open and inspect all regions at intended report size: clipped/overlapping text, node collisions, crossings/ambiguous connectors, hidden labels, readability, page fit, alignment, symbols/arrows.
4. Separately compare semantics (actors, nodes, labels, ordering, guards, relations, boundaries) to approved sources. Automated layout checks do not prove semantics.
5. Repair editable source, rerun validation/render/visual inspection, log defects and fixes. Escalate if repeated attempts fail.
6. Present source, preview, trace IDs, assumptions, evidence, open issues for human approval.

Use statuses `not_run`, `passed`, `failed`, `blocked`, `needs_human_review` per check. Say “visually inspected” only after viewing the rendered image; never claim zero overlap absent actual inspection at relevant scale. If image display is unavailable, mark pending. Keep diagram/version, sources, files, tool versions, statuses/evidence, reviewer/findings, repair log, unresolved issues, approver/date.
