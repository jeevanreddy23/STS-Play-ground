---
title: Diamond with checker
type: method
status: active
tags: [ai, workflow, graph, validation, provenance]
learning_path: ai-workflow-design
learning_stage: 4
evidence_status: unverified
reviewed: 2026-08-01
updated: 2026-08-01
---

# Diamond with checker

A diamond fans work into genuinely independent branches, validates their output
contracts at a checker, and passes only accepted outputs into synthesis.

## Step-by-step method

1. Define a named output contract for every branch.
2. Run together only branches that have no unmet dependencies or unsafe shared
   state.
3. Require source locators, evidence states and explicit missing-data states.
4. At the checker, test completeness, scope, contradictions and format.
5. Retry, quarantine or explicitly exclude failed branches.
6. Synthesize only the accepted outputs.
7. Record exclusions and their effect on scope.
8. Obtain competent review before using design-relevant conclusions.

## Live example

The second fictional branch is structurally complete but lacks a source locator,
so the checker must stop the comparison from claiming complete coverage.

```graph-demo
{
  "id": "diamond-source-checker",
  "title": "Check two fictional observation extracts before comparison",
  "nodes": [
    {
      "id": "extract-a",
      "label": "Extract Example A",
      "role": "worker",
      "depends_on": [],
      "output": "observations-a with source locator",
      "valid": true
    },
    {
      "id": "extract-b",
      "label": "Extract Example B",
      "role": "worker",
      "depends_on": [],
      "output": "observations-b without source locator",
      "valid": false
    },
    {
      "id": "check",
      "label": "Validate branch contracts",
      "role": "checker",
      "depends_on": ["extract-a", "extract-b"],
      "output": "accepted-a; flagged-b",
      "valid": true
    },
    {
      "id": "compare",
      "label": "Compare accepted observations",
      "role": "synthesizer",
      "depends_on": ["check"],
      "output": "not run until scope is resolved",
      "valid": false
    }
  ],
  "expected": {
    "accepted": ["extract-a"],
    "flagged": [
      {
        "node": "extract-b",
        "reason": "Missing source locator"
      }
    ],
    "synthesis_ready": false,
    "action": "Retry extract-b or explicitly limit the comparison scope"
  }
}
```

## Engineering boundary

Passing a checker means an output conforms to the declared contract. It does not
prove geological truth, representative ground conditions or design adequacy.
Unexpected findings may require the enquiry to be redirected rather than merged.

## Related

- [[Fake-edge test]]
- [[Graph engineering]]
- [[Why pile data carries provenance]]
- [[Socket compliance is indeterminate by default]]
