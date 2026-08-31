---
title: Importance is not link degree
type: decision
status: active
tags: [decision, knowledge-graph, metadata, architecture]
evidence_status: repository-demonstrated
reviewed: 2026-08-01
updated: 2026-08-01
---

# Importance is not link degree

**Decision.** Graph connectivity may be used to explain structural prominence
within this vault. It must not be presented as truth, authority, technical
reliability or business priority.

## Why

A map-of-content note naturally accumulates links because it is a navigation
surface. A narrowly scoped engineering decision may have few links while being
critical to a particular task. Link counts therefore describe graph structure,
not the quality or consequence of the underlying claim.

## Consequences

- Label computed scores as **importance within this vault** or **structural
  prominence**, never simply authority or reliability.
- Explain the components used to compute a score.
- Keep editorial learning order in `learning_path` and `learning_stage` metadata.
- Keep evidence and review information in `evidence_status` and `reviewed`.
- Do not use graph prominence to approve engineering conclusions or rank business
  work.

## Related

- [[Index]]
- [[Graph engineering]]
- [[Why pile data carries provenance]]
