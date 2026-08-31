---
title: WF - Multi-agent improvement loop
type: method
tags: [workflow, multi-agent, qa, geobrain]
graph_layer: workflow
node_kind: workflow
status: active
provenance_status: repository-demonstrated
reviewed: 2026-08-01
updated: 2026-08-01
---

# WF - Multi-agent improvement loop

Use a swarm only for roles with disjoint evidence or write sets. The main agent
owns scope, integration and the final claim.

## Lifecycle

1. Audit and select at most three tasks from [[GeoBrain improvement backlog]].
2. Define ownership, inputs, outputs, limits and acceptance criteria.
3. Scout without editing; build in disjoint files after [[Fake-edge test]].
4. Converge through an independent reviewer or [[Diamond with checker]].
5. Apply [[GeoBrain knowledge QA checklist]], then update [[Skill registry]] and
   capture a reusable lesson.

## Handoffs and limits

Scouts return locators and risks; builders return original summaries and limits;
librarians check titles and links; safety reviewers check copyright,
confidentiality and uncertainty. More agents do not create evidence or authority.
Shared files and hidden dependencies make parallel work unsafe. Design output
still follows [[Unsupported engineering output stays draft]].

## Related

- [[Graph engineering]]
- [[Evidence-to-decision workflow]]
- [[Separate knowledge evidence and decisions]]
