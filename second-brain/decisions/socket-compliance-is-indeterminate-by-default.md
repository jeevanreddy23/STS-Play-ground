---
title: Socket compliance is indeterminate by default
type: decision
tags: [decision, tooling, piling, compliance]
graph_layer: decision
node_kind: decision-rule
status: active
provenance_status: repository-demonstrated
evidence_type: repository
source_locator:
  - pile-viewer/src/core/calc.ts:129-158
  - pile-viewer/src/core/calc.test.ts:188-198
reviewed: 2026-08-01
updated: 2026-08-01
decision_rule_id: socket-compliance-indeterminate
decision_condition: Required socket length is unavailable or untraceable to a current project requirement
decision_outcome: Return indeterminate rather than compliant
decision_fallback: Request the current structural requirement and competent review
decision_basis: repository-behaviour
decision_status: reviewed
decision_impact: compliance
decision_review: required
---

# Socket compliance is indeterminate by default

When the required socket length is unavailable or untraceable, the viewer
returns `indeterminate`, never `compliant`.

## Condition and outcome

Achieved socket may be recorded while the controlling current requirement is
absent or unverified. Show the achieved value with provenance and leave
compliance indeterminate, visually distinct from compliant and non-compliant.

## Fallback and review

Request the current requirement, reconcile revisions and route comparison to a
competent engineer. This application safeguard creates no technical authority.

## Repository demonstration

The calculator implementation and deterministic tests at the source locators
in frontmatter show that a missing requirement returns `indeterminate`. They
demonstrate application behaviour only, not pile adequacy or technical authority.

## Evidence

- [[Rock socket length]]
- [[AS 2159 piling]] — unverified pointer
- [[Why pile data carries provenance]]

## Related

- [[Unsupported engineering output stays draft]]
- [[Bored pier inspection]]
- [[Template - decision rule]]
