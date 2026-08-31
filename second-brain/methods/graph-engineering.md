---
title: Graph engineering
type: method
status: active
tags: [ai, workflow, orchestration]
aliases: [graphs, diamond pattern, fake edge, checker node]
learning_path: ai-workflow-design
learning_stage: 2
evidence_status: unverified
reviewed: 2026-08-01
updated: 2026-08-01
---

# Graph engineering

A way of laying out agent work as a dependency map rather than assuming that a
written sequence is an execution sequence.

## Learning architecture

```text
Reverse prompting
       |
       v
Graph engineering
       |
       v
Fake-edge test
       |
       v
Diamond with checker
       |
       v
Why pile data carries provenance
```

This is the ordered learning route. It does not mean every wikilink between
these notes is an execution dependency.

## Nodes, links and dependencies

- **Node** — one unit of work. One input, one output. The smaller and more
  defined, the more useful.
- **Edge** — a real dependency. It exists only when the second node consumes
  what the first produced.

An Obsidian `[[wikilink]]` means that two ideas are related. It may express
navigation, evidence, an example or a general association. A workflow dependency
is narrower: node B depends on node A only when B cannot correctly start without
A's output or state. Never infer `depends_on` from link order or prose order.

## The fake-edge test

Write the steps as boxes, draw the assumed arrows, then ask of every arrow:
*does data or required state from A actually go into B?* If not, remove the
arrow. See [[Fake-edge test]] for the worked exercise. A node with no incoming
dependency may be ready, but concurrency is safe only after checking shared
files, permissions, rate limits and other mutable state.

## The diamond

One node fans out to several independent nodes, which converge on a later node.
Parallelism may reduce elapsed time when branches are genuinely independent and
orchestration overhead is smaller than the wait saved.

Two conditions. The parallel nodes must be genuinely independent, and the
convergence must actually need all of them. If it only needs one, the rest are
wasted work.

## Checker nodes

Parallelism removes the natural checkpoints where you would have spotted a bad
result. A branch that returns nothing, or hallucinates, feeds into synthesis
alongside good branches and the final answer is confidently wrong — with the
error diluted enough to be hard to trace.

A checker sits between the parallel layer and synthesis. It checks output
contracts, missing source locators, contradictions and parse errors. A checker
can establish conformity with its contract; it cannot establish geological
truth or design adequacy. See [[Diamond with checker]] for a declarative example.

## Static vs dynamic

Static graphs are fixed before the run: fast, predictable, auditable. Dynamic
graphs grow as they run, with nodes deciding what comes next — flexible, but
what actually ran is not what you drew, which makes debugging and auditing
harder. Reach for static first. Never use dynamic where you need to audit
exactly what ran and why, which for engineering work is most of the time.

## Tool-neutral workflow pseudocode

The following YAML is explanatory pseudocode, not native syntax for a named
agent framework. Translate and test it against the actual tool before use.

```yaml
workflow: compare-observations
nodes:
  - id: extract-a
    output: observed-boundaries-a
  - id: extract-b
    output: observed-boundaries-b
  - id: check
    depends_on: [extract-a, extract-b]
    output: accepted-extracts
  - id: compare
    depends_on: [check]
    output: scoped-comparison
```

## Caution for engineering use

The parallel-then-combine shape is right for review and search. It is wrong for
anything where one branch's finding should change what another branch looks for
— which happens often in ground investigation, where a single unexpected result
should redirect the whole enquiry rather than being averaged in with the rest.
All design-relevant conclusions still require competent engineering review.

## Related

- [[Reverse prompting]]
- [[Fake-edge test]]
- [[Diamond with checker]]
- [[Why pile data carries provenance]]
- [[Socket compliance is indeterminate by default]] — a checker in a different guise
