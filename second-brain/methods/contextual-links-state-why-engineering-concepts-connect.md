---
title: Contextual links state why engineering concepts connect
type: method
tags: [knowledge-graph, authoring, wikilinks, context]
status: seed
updated: 2026-08-31
---

# Contextual links state why engineering concepts connect

A contextual link embeds a relationship inside a complete sentence. The surrounding words identify whether one engineering concept causes, constrains, supports, contradicts, verifies, or depends on another. This preserves the reason for the connection when the note is reviewed months later.

Write the sentence first, then link the phrase that names the connected idea. Use an alias when the note title would interrupt the grammar. For example, “The note remains auditable because [[why-pile-data-carries-provenance|the interpreted value retains its provenance]]” records more knowledge than a bare link to the provenance note. The target remains descriptively named while the displayed phrase fits the current explanation.

Before adding a link, complete this prompt: **This note connects to that note because…** Put the answer into the prose. If no useful relationship can be stated, do not add the edge merely to increase graph density. This applies [[graph-engineering|the real-edge test from Graph engineering]] to authoring: a visible connection should represent an actual transfer of meaning.

Contextual links also protect atomic boundaries. Rather than repeating a second concept in full, link to [[atomic-notes-state-one-reusable-engineering-idea|the atomic note that owns that reusable idea]] and explain how it affects the present concept. When several such connections form a coherent route, [[maps-of-content-explain-how-engineering-notes-relate|a Map of Content can narrate the route]] without replacing the local explanations.

Do not finish a note with an unexplained dump of links. A backlink can reveal that two notes mention each other, but only the sentence records why the relationship matters. During review, read each linked sentence without opening its target; it should still communicate the direction and nature of the connection.
