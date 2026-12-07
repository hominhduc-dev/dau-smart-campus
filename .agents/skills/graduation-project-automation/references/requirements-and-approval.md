# Requirements baseline and approval
Keep original inputs unchanged under `inputs/`. Normalize into `specifications/` with stable IDs; each item has ID, statement, type, source, status (`draft`, `needs_clarification`, `approved`, `rejected`, `superseded`), rationale, owner, and version. Separate facts, interpretations, assumptions, and unresolved questions. Conflicts stay open until decided.

Present an approval packet: scope/exclusions, actors, functional/non-functional requirements, constraints, business rules, assumptions, questions, and change history. Capture who approved what and when. Downstream artifacts cite approved IDs. A changed baseline gets a new version and an impact list; do not silently regenerate.
