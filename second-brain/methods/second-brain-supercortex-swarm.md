---
title: Second Brain supercortex swarm
type: method
tags: [ai, workflow, orchestration, evidence, observability]
aliases: [Second Brain swarm, supercortex swarm, multi-agent supercortex]
status: seed
updated: 2026-08-31
---

# Second Brain supercortex swarm

A safe architecture for a Second Brain that coordinates parallel agents without
treating speed, scale, or a polished dashboard as proof of correctness. The
broader [Building a Second Brain](https://deepread.com/building-a-second-brain/)
idea becomes operational here through evidence, decision, and knowledge graphs;
[[writing-an-engineering-knowledge-graph|the authoring MOC]] governs how those
knowledge nodes are written and connected.

## Architecture

```text
request + limits
       |
       v
reverse prompt -> dependency graph -> bounded task queue
                                      |   |   |
                                      v   v   v
                                   worker agents
                                      |   |   |
                                      v   v   v
                                  checker nodes
                                       \ | /
                                        v
                                reviewed integration
                                        |
                   +--------------------+--------------------+
                   v                    v                    v
             knowledge graph       evidence graph       decision graph
                   \                    |                    /
                    +----------- pattern registry ----------+
                                        |
                               telemetry and audit log
```

The coordinator begins with [[reverse-prompting|Reverse prompting]] to identify
missing inputs, permissions, acceptance criteria, and stop conditions. It then
uses [[graph-engineering|Graph engineering]] to split the request into nodes with
real data dependencies. Independent nodes may run in parallel; nodes that write
the same artifact remain serial or receive disjoint write sets.

## Three graphs, three responsibilities

- **Knowledge graph:** concepts and relationships that help agents find relevant
  context. A connection is a navigation aid, not evidence that a claim is true.
- **Evidence graph:** source pointers, extracts, timestamps, provenance,
  confidentiality, and confidence. Derived values retain their lineage, following
  [[why-pile-data-carries-provenance|Why pile data carries provenance]].
- **Decision graph:** rules, options, assumptions, approvals, and outcomes. A
  decision node names the evidence it consumed and records who or what approved
  it. Engineering-critical decisions require competent human review.

## Parallel execution and checker nodes

1. Give every task one owner, explicit inputs, a bounded output, a write set,
   acceptance checks, and a time or cost budget.
2. Start only tasks whose dependencies are satisfied. Cap concurrency according
   to available compute, rate limits, and review capacity.
3. Route each output through an independent checker node. Checkers test scope,
   evidence traceability, links, security, calculations, and task-specific tests.
4. Reject, retry, or escalate failed outputs. Only passing outputs enter the
   reviewed integration node; conflicts return to the coordinator.
5. Require a human gate for design parameters, compliance conclusions, issued
   wording, destructive actions, credentials, and confidential information.

## Safe pattern sharing

Workers do not copy one another's unreviewed conclusions. A checker may promote a
reusable pattern packet containing the problem signature, validated approach,
tests, limits, source links, version, and expiry or review date. The coordinator
publishes that packet to a shared registry, and later agents retrieve it by task
signature. Failed and superseded patterns remain visible in the audit history so
the swarm does not silently repeat them.

## Observability

The event stream records run, agent, task, parent, and dependency identifiers;
queued, running, blocked, checked, failed, and completed timestamps; model and
tool versions; input and output artifact hashes; checker outcomes; retries;
errors; token, cost, and duration totals; and human approvals. Dashboards are
views over this append-only telemetry. Counts should reconcile with source logs,
and sampled artifacts should reproduce from the recorded inputs.

Use [the swarm view](/brain/swarm/) to inspect the visual model. A display of 400
agents, active code, colourful charts, or flowing particles is **simulated** when
its events are generated for demonstration. It is **verified telemetry** only
when each displayed state maps to a timestamped run event, task identity,
artifact, and checker result from the execution system. Label the mode visibly;
animation, activity counters, and green status lights are not evidence of work.

## Limits and stop conditions

- Least-privilege tools, sandboxed execution, explicit write sets, secret
  isolation, and no autonomous publishing or destructive action.
- Concurrency, time, token, cost, retry, and recursion ceilings enforced by the
  coordinator rather than left to worker discretion.
- Stop on missing evidence, conflicting outputs, checker failure, budget breach,
  excessive error rate, telemetry loss, or a required human decision.
- More agents can increase duplicated work, coordination overhead, correlated
  mistakes, review load, and cost. Agent count is not a quality metric.

## Proposed scenario targets requiring logs

The following are demonstration or performance targets, not facts: launching
400 agents; sorting gigabytes of legacy files in minutes; completing the project
in four minutes; flawless architecture; full test coverage; and zero errors.
Each claim requires retained run logs, dataset size and composition, hardware and
model versions, task and agent counts, wall-clock boundaries, test reports,
coverage configuration, error definitions, checker outcomes, and independently
reproducible artifacts. Until then, describe the scenario as simulated or
proposed.

## Acceptance checks

- Every task and artifact has traceable ownership, dependencies, and provenance.
- Every integrated output has an independent checker result.
- Dashboard counts reconcile with immutable run events and declare simulated or
  verified mode.
- Budgets, permissions, human gates, and stop conditions are enforced and tested.
- Performance and quality claims link to the logs and definitions that support
  them.
