---
title: Template - evidence record
type: template
tags: [template, evidence, provenance]
graph_layer: navigation
node_kind: template
status: active
learning_path: engineering-knowledge-system
learning_stage: 2
provenance_status: repository-demonstrated
reviewed: 2026-08-01
updated: 2026-08-01
---

# Template - evidence record

Copy these fields between a single pair of YAML frontmatter delimiters in the
new note. The delimiters are intentionally omitted here so this template keeps
exactly one real frontmatter block.

```text
title:
type: reference
tags: [evidence]
graph_layer: evidence
node_kind: source
status: draft
evidence_type: standard | report | drawing | ags | field-record | photo | video | paper | book | spreadsheet | email | web | repository
source_title:
source_revision:
source_locator:
licence:
confidentiality:
project_ref:
provenance_status: unverified
reviewed:
updated:

# Title
## Supports
## Contradicts
## Applicability
## Limitations
## Source locator
## Human review
```

Raw licensed/confidential material stays outside git. Locators contain no
usernames, absolute personal paths or identifying project details.

## Related

- [[Engineering graph]]
- [[Evidence-to-decision workflow]]
- [[GeoBrain knowledge QA checklist]]
- [[Template - decision rule]]
- [[Reference library]]
