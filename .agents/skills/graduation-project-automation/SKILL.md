---
name: graduation-project-automation
description: Orchestrate Vietnamese IT graduation project documentation from source evidence through approved requirements, use cases, UML diagrams, diagram QA, academic chapters, DOCX assembly, traceability, and human review. Use when creating or updating analysis/design/report artifacts for an IT graduation project.
---

# Graduation Project Automation

Coordinate a source-grounded workflow as analyst, writer, modeler, and reviewer as needed; these are responsibilities, not a requirement to create separate agents. Follow the source priority and anti-fabrication rules in the package root `README.md`. This skill does not certify academic correctness or replace student, advisor, or domain-owner decisions.

## Required workflow
1. Inventory inputs: statements, notes, code/schema, university rules, references. Record source, date/version, owner, and reliability where known. Separate fact, inference, assumption, open question, and approved decision.
2. Preserve original inputs. Create a normalized requirements baseline from `templates/project/`, using `references/requirements-and-approval.md`. Report conflicts and gaps; do not guess.
3. Stop for human approval of scope, actors, functional/non-functional requirements, constraints, business rules, and assumptions before deriving downstream artifacts. Record approver, date, version, decision, and conditions.
4. Derive uniquely identified use-case specifications from the approved baseline. Follow `references/use-case-specification.md`; trace behavior to requirement IDs. Flag unsupported flows and stop for approval.
5. Before diagram work, check that the separately installed `drawio-skill` is discoverable in the current agent session. Locate and read its actual installed `SKILL.md`; run its documented diagnostic/doctor command if provided. Report exact path and actual result. If absent or diagnostic fails, stop diagram generation and give the user the upstream installation/remediation steps; do not claim readiness. After a new session or dependency change, recheck. Then prepare a bounded brief and use the dependency for editable `.drawio` generation and supported rendering. Apply `references/academic-uml.md`. This package does not reproduce its implementation.
6. Perform diagram QA per `references/diagram-qa.md`: validate structure, render, inspect image at report scale, record evidence, repair, and rerun. Never claim inspection, rendering, semantic correctness, or repair unless actually performed. Structural validation does not prove semantics. If image review is unavailable, mark pending.
7. Before drafting, propose and obtain approval for the report outline. Use `templates/report-outline-software-project.md` as an adaptable example only; prioritize the institution's official requirements. Mark unsupported sections and request evidence. Draft report sections from approved artifacts and evidence per `references/academic-writing.md`. Trace claims; flag unsupported ones. Never fabricate results, references, or implementation status.
8. Format according to `references/report-formatting.md` and assemble DOCX per `references/docx-assembly.md`, using current institutional template. Render pages and inspect layout before claiming review; preserve sources and generated assets.
9. Run traceability checks and provide review log. Human approval is required before final status. Script pass is not human approval.

## Gates
A requirements/assumptions approved; B use cases approved; C diagram semantics and rendered layout reviewed; D report claims/citations and DOCX layout reviewed; E final traceability and advisor/student sign-off. Without approval, deliver a marked draft and name the decision needed.

## Project layout and tools
Use `templates/project/` as a starter. Keep inputs, approved specifications, diagrams, chapters, QA evidence, and outputs separate. Use `REQ-###`, `UC-###`, `DIA-###`, `FIG-###` IDs and versions.

```bash
python scripts/validate_project_json.py path/to/project
python scripts/check_traceability.py path/to/project
```

These scripts check basic JSON structure/references only, not truth, completeness, semantics, visual correctness, writing quality, or approval.
