---
title: Fake-edge test
type: method
status: active
tags: [ai, workflow, graph, dependency, exercise]
learning_path: ai-workflow-design
learning_stage: 3
evidence_status: unverified
reviewed: 2026-08-01
updated: 2026-08-01
---

# Fake-edge test

Use this test to distinguish a real execution dependency from chronology that
was accidentally drawn as an arrow.

## Step-by-step method

1. Write each job as a node with a named output.
2. Draw the currently assumed dependencies.
3. For each arrow A → B, ask whether B consumes A's output or required state.
4. Delete arrows that represent chronology only.
5. Add missing dependencies revealed by the output contracts.
6. Identify nodes with no unmet incoming dependencies.
7. Before running them together, check shared files, mutable state, permissions,
   rate limits and competent-review requirements.
8. Record the revised adjacency list and the reason for each retained edge.

Removing an edge does not by itself prove that concurrent execution is safe.

## Live example

The fictional example begins with an unnecessarily serial chain. Both extraction
nodes consume the schema, while the checker consumes both extracts.

```graph-demo
{
  "id": "fake-edge-borehole-extracts",
  "title": "Remove chronology-only edges from two fictional borehole extracts",
  "nodes": [
    {
      "id": "schema",
      "label": "Define extraction schema",
      "role": "contract",
      "depends_on": [],
      "output": "schema-v1",
      "valid": true
    },
    {
      "id": "extract-a",
      "label": "Extract observations from Example A",
      "role": "worker",
      "depends_on": ["schema"],
      "output": "observations-a",
      "valid": true
    },
    {
      "id": "extract-b",
      "label": "Extract observations from Example B",
      "role": "worker",
      "depends_on": ["schema"],
      "output": "observations-b",
      "valid": true
    },
    {
      "id": "check",
      "label": "Check both extracts",
      "role": "checker",
      "depends_on": ["extract-a", "extract-b"],
      "output": "accepted-extracts",
      "valid": true
    },
    {
      "id": "compare",
      "label": "Compare accepted observations",
      "role": "synthesizer",
      "depends_on": ["check"],
      "output": "scoped-comparison",
      "valid": true
    }
  ],
  "expected": {
    "removed_edges": ["extract-a->extract-b"],
    "parallel_ready": ["extract-a", "extract-b"],
    "convergence_gate": "check",
    "synthesis_ready_after": ["check"]
  }
}
```

## Engineering boundary

The example demonstrates dependency structure only. It does not validate source
quality, geological interpretation or design adequacy. Preserve provenance as
described in [[Why pile data carries provenance]], and require competent review
for engineering use.

## Related

- [[Graph engineering]]
- [[Diamond with checker]]
- [[Reverse prompting]]
