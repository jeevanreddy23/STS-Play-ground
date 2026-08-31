---
title: Template - decision rule
type: template
tags: [template, decision, human-review]
graph_layer: navigation
node_kind: template
status: active
provenance_status: repository-demonstrated
reviewed: 2026-08-01
updated: 2026-08-01
---

# Template - decision rule

Keep design-, compliance- and issued-report rules draft until competent review.
Copy these fields between a single pair of YAML frontmatter delimiters in the
new note; the delimiters are intentionally omitted here.

```text
title:
type: decision
tags: [decision]
graph_layer: decision
node_kind: decision-rule
status: draft
decision_rule_id:
decision_condition:
decision_outcome:
decision_fallback:
decision_basis: standard | project-requirement | company-practice | engineering-judgement | repository-behaviour
decision_status: draft
decision_impact: none | advisory | design | compliance | issued-report
decision_review: required
provenance_status: unverified
reviewed:
updated:

# Title
## Condition
## Required inputs
## Outcome
## Fallback
## Evidence
## Applicability
## Conflicts
## Human approval
```

## Related

- [[Engineering graph]]
- [[Template - evidence record]]
- [[Unsupported engineering output stays draft]]
- [[Why pile data carries provenance]]
- [[GeoBrain knowledge QA checklist]]
