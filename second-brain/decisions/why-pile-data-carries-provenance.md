---
title: Why pile data carries provenance
type: decision
tags: [decision, tooling, pile-viewer, data-integrity]
graph_layer: decision
node_kind: decision-rule
status: active
learning_path: ai-workflow-design
learning_stage: 5
provenance_status: repository-demonstrated
evidence_type: repository
source_locator:
  - pile-viewer/src/core/schema.ts:12-61 and 167-187
  - pile-viewer/src/core/validate.ts:72-110
reviewed: 2026-08-01
updated: 2026-08-01
decision_rule_id: pile-field-provenance
decision_condition: An engineering value is extracted, calculated, entered manually or inferred
decision_outcome: Preserve value, state, source locator, confidence and conflicts
decision_fallback: Keep the field missing or conflicting and route it for review
decision_basis: repository-behaviour
decision_status: reviewed
decision_impact: advisory
decision_review: required
---

# Why pile data carries provenance

This is a software/data-integrity decision, not a geotechnical design rule.

## Condition

An engineering value is extracted, calculated, entered manually or inferred.
A bare number would hide how it entered the system and whether sources conflict.

## Action

Carry value, state, source locator, confidence and conflicts. Missing stays
missing; conflicting values remain visible. See [[Reduced levels and datums]].

## Do not infer

Do not automatically choose treatment, resolve documents, approve compliance,
assign capacity or issue report wording. Source priority orders review only.

## Evidence

This behaviour is demonstrated by the repository data model and conflict
handling at the source locators in frontmatter. Those locators establish
software behaviour only. [[AS 2159 piling]] is a separate unverified pointer,
not authority for the safeguard.

## Applies to

- [[Groundwater at pile base]]
- [[Groundwater observations]]
- [[Rock socket length]]

## Related decisions

- [[Socket compliance is indeterminate by default]]
- [[Unsupported engineering output stays draft]]
- [[Importance is not link degree]]
- [[Diamond with checker]]
