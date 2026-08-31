---
title: Unsupported engineering output stays draft
type: decision
tags: [decision, safety-gate, evidence, human-review]
graph_layer: decision
node_kind: decision-rule
status: draft
learning_path: engineering-knowledge-system
learning_stage: 4
provenance_status: unverified
reviewed: 2026-08-01
updated: 2026-08-01
decision_rule_id: unsupported-output-draft
decision_condition: Required evidence is incomplete, unlocated, outdated or conflicting
decision_outcome: Keep the engineering output draft and route it to human review
decision_fallback: State the gap and request the missing or controlling source
decision_basis: engineering-judgement
decision_status: review-required
decision_impact: advisory
decision_review: required
---

# Unsupported engineering output stays draft

This proposed gate remains draft and is not adopted company practice.

## Condition

Evidence is missing, lacks a locator, is not current, is outside applicability,
or conflicts with another source.

## Outcome and fallback

Keep the output draft, state the gap, request the controlling source and route
it to a competent person. Repeat [[Evidence-to-decision workflow]]. Do not
default a recommendation, capacity, classification, compliance result or issued
wording.

## Evidence and limits

- [[Template - evidence record]] defines minimum traceability.
- [[Why pile data carries provenance]] preserves uncertainty.
- [[Socket compliance is indeterminate by default]] is a software example only.
- [[AS 2159 piling]] remains unverified.

## Human review

Use [[Template - decision rule]]. A checker detects contract gaps; only a
competent engineer can review design-relevant conclusions.
