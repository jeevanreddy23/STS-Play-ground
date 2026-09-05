---
title: Learning loop
type: moc
tags: [moc, learning]
updated: 2026-09-05
---

# Learning loop

The vault as a *recursive* learning system, not a filing cabinet. One cycle:

1. **Drill.** Work a flashcard deck below (Obsidian's Spaced Repetition plugin
   reads the `#flashcards/...` tags; on the web viewer, read the deck and
   self-test). Failed cards name the skills to reread.
2. **Study.** Walk the learning path for the weakest area — each path is
   staged observe → measure → calculate → judge, and is meant to be re-entered
   whenever a later stage exposes a gap in an earlier one.
3. **Apply.** Do the field or office work. The skill notes are working aids;
   the source documents stay the authority.
4. **Capture.** When reality differs from a note — a form revision, a step the
   record never showed, a mistake worth remembering — capture it at the moment
   it happens (the viewer's Capture tab, bank *lesson*, or a quick note in
   Obsidian) naming the skill it belongs to.
5. **Refine.** Periodically fold captures back into the skill notes: amend the
   procedure or caveats, bump `updated`, adjust `confidence`. Then regenerate —
   the decks and paths are built *from* the skill notes
   (`gen-learning.py`), so a refined note automatically becomes refined cards.
   The next Drill runs on the improved vault. That closure is the recursion.

For a single study session,
[[learning/study-a-skill-by-reading-applying-and-revisiting-it|read, apply and revisit one skill]]
makes the loop actionable. The Learn dashboard opens the existing paths
below, resumes the last note and keeps a persistent review queue. Personal
**Studied** and **Revisit** marks are manual and stored only in the local browser;
[[learning/reading-progress-records-study-activity-not-competence|reading progress records study activity, not competence]].
The original cited source remains the evidence source; a mark is neither
certification nor a substitute for application and review.

When a capture becomes reusable knowledge,
[[descriptive-titles-turn-links-into-readable-claims|a descriptive title makes
the resulting link readable as a claim]] and
[[writing-an-engineering-knowledge-graph|the knowledge-graph writing MOC]] shows
how to connect it without forcing a premature folder taxonomy.

## Learning paths

- [[Learning path - Field and laboratory testing]]
- [[Learning path - Piling and Sydney rock]]
- [[Learning path - Rock mechanics]]
- [[Learning path - Parameters and correlations]]
- [[Learning path - Salinity and aggressivity]]
- [[Learning path - Earthworks and specifications]]
- [[Learning path - Pavements]]
- [[Learning path - Drainage]]
- [[Learning path - Working platforms]]
- [[Learning path - Slope stability]]
- [[Learning path - Monitoring and vibration]]
- [[Learning path - General practice]]

## Flashcard decks

- [[Flashcards - Field and laboratory testing]]
- [[Flashcards - Piling and Sydney rock]]
- [[Flashcards - Rock mechanics]]
- [[Flashcards - Parameters and correlations]]
- [[Flashcards - Salinity and aggressivity]]
- [[Flashcards - Earthworks and specifications]]
- [[Flashcards - Pavements]]
- [[Flashcards - Drainage]]
- [[Flashcards - Working platforms]]
- [[Flashcards - Slope stability]]
- [[Flashcards - Monitoring and vibration]]
- [[Flashcards - General practice]]

The loop draws its executable procedures from [[Skills|the skill registry]] and
returns mature learning routes to [[Index|the Second Brain index]], so practice
changes both the working aid and the route by which it is found.
