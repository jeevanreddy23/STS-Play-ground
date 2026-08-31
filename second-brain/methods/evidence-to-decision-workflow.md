---
title: Evidence-to-decision workflow
type: method
tags: [workflow, evidence, decision, ingestion]
graph_layer: workflow
node_kind: workflow
status: draft
learning_path: engineering-knowledge-system
learning_stage: 3
provenance_status: repository-demonstrated
reviewed: 2026-08-01
updated: 2026-08-01
---

# Evidence-to-decision workflow

Turn an authorised source into a small traceable knowledge change; do not
automate engineering approval.

## Intake by source

- Standards: edition/amendment and clause/page locator; licensed file outside git.
- Reports/drawings: access-controlled pointer and revision; redact identities.
- Photos: authorised project pointer, date, depth/location, visible feature and limits.
- AGS: file/version, group, keys, units, coordinates/datum and extraction errors.
- Videos: authorised URL/pointer, timestamp and speaker; verify claims separately.
- Papers: citation/DOI, page/table/figure, method, applicability and limits.

Store atomic reusable knowledge only for a known decision, check, workflow,
training need or report section, using [[Template - evidence record]].

## Licence, confidentiality and checker

Do not copy licensed clauses, tables, report text, private images or identifying
project details. Keep raw sources outside git. The checker confirms source type,
revision, locator, limits, conflicts and owner; it cannot prove truth or
adequacy. Use [[Diamond with checker]].

## Competent review

Capacity, settlement, classification, compliance and issued wording remain
draft until competent review. Apply [[Unsupported engineering output stays draft]].

## Live example

Fictional data only. The missing locator blocks the recommendation.

```graph-demo
{
  "id": "trace-fictional-pile-base-evidence",
  "title": "Trace evidence before a fictional pile-base recommendation",
  "nodes": [
    {"id":"concept","label":"Groundwater at fictional pile base","role":"knowledge","layer":"knowledge","note_slug":"concepts/groundwater-at-pile-base","summary":"Observation context only","depends_on":[],"output":"bounded concept","valid":true},
    {"id":"observation","label":"Fictional field observation","role":"evidence","layer":"evidence","note_slug":"methods/groundwater-observations","summary":"No source locator","depends_on":["concept"],"output":"unlocated observation","valid":false},
    {"id":"checker","label":"Evidence checker","role":"checker","layer":"workflow","note_slug":"methods/diamond-with-checker","summary":"Flags missing locator","depends_on":["observation"],"output":"missing-locator flag","valid":true},
    {"id":"decision","label":"Fictional pile-base recommendation","role":"decision","layer":"decision","note_slug":"decisions/unsupported-engineering-output-stays-draft","summary":"Draft pending evidence and review","depends_on":["checker"],"output":"draft only","valid":false}
  ],
  "expected": {
    "accepted": ["concept"],
    "flagged": [
      {"node":"observation","reason":"Missing source locator"},
      {"node":"decision","reason":"Evidence incomplete; competent review required"}
    ],
    "synthesis_ready": false,
    "action": "Add an authorised locator, re-check and obtain competent review"
  }
}
```

## Related

- [[Engineering graph]]
- [[Why pile data carries provenance]]
- [[GeoBrain knowledge QA checklist]]
- [[WF - Multi-agent improvement loop]]
