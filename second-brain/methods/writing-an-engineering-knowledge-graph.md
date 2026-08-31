---
title: Writing an engineering knowledge graph
type: moc
tags: [knowledge-graph, authoring, moc, engineering]
status: seed
updated: 2026-08-31
---

# Writing an engineering knowledge graph

This Map of Content provides an authoring route for turning engineering material into a navigable knowledge graph. It begins with note boundaries, makes every edge explanatory, lets useful clusters emerge from practice, and only then curates stable routes through those clusters.

## 1. State one reusable idea

Begin with [[atomic-notes-state-one-reusable-engineering-idea|an atomic note that states one reusable engineering idea]]. A descriptive statement or verb–noun title exposes the note’s meaning in search, backlinks, and inline prose. Keep evidence, limits, and application context with that idea, but split independently maintainable concepts into their own notes.

## 2. Explain each connection in prose

Connect the note through [[contextual-links-state-why-engineering-concepts-connect|contextual links that state why engineering concepts connect]]. Link aliases preserve natural sentences, while the surrounding words record whether the target supports, constrains, checks, or extends the current idea. This gives the knowledge graph semantic edges rather than a collection of unexplained backlinks.

## 3. Let repeated work expose structure

Use [[bottom-up-links-reveal-clusters-before-taxonomy|bottom-up links to reveal clusters before imposing taxonomy]]. Search for actual shared mechanisms and dependencies as each note is written. When the same group of concepts repeatedly answers a real question, the cluster has earned a curated entry point.

## 4. Curate a learning route

Build [[maps-of-content-explain-how-engineering-notes-relate|a Map of Content that explains how the notes relate]]. Arrange the atomic notes in a narrative order and explain every transition. Update or split the map as the domain evolves; do not use it as a substitute for the notes it connects.

These practices apply [[graph-engineering|Graph engineering]] to knowledge authoring: atomic notes behave like bounded nodes, contextual links behave like meaningful edges, and an MOC provides reviewed fan-in without hiding the contributing ideas. In a larger workflow, [[second-brain-supercortex-swarm|the Second Brain supercortex swarm]] can use the same graph to assign bounded tasks and retrieve context, but checker nodes and evidence provenance remain necessary before any engineering output is accepted. [[reverse-prompting|Reverse prompting]] should identify missing inputs before the graph is treated as complete.

## Acceptance checklist

- [ ] The title is a complete statement or verb–noun phrase, not a vague topic label.
- [ ] The note explains one primary concept and separates independently reusable ideas.
- [ ] At least three inline links state meaningful relationships in their surrounding prose.
- [ ] Link aliases keep sentences natural, and no raw related-notes dump is appended.
- [ ] New links follow existing mechanisms first; an MOC is created only for a useful cluster.
- [ ] Evidence and engineering interpretation remain distinguishable and reviewable.
