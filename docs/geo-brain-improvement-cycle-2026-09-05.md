# Geo Brain improvement cycle — 2026-09-05

Status: implementation and independent QA complete. Deployment is performed
from the verified release commit; its result is recorded in the coordinating
task. The initial scoped handoff below is retained as a historical design record.

## Integrated results — coordinator

- Learn is the default workspace with all 12 existing paths, manual study and
  revisit marks, last-note resume, and a suggested next unmarked/revisit skill.
- Browser-local storage merges changes across tabs. Failed writes retain sparse
  pending changes for the session without erasing untouched flags.
- Incoming/outgoing cards display actual link context. Bare lists are labelled;
  excerpts focus on the matching item or text window, never inferred semantics.
- The canonical builder compiles Markdown deterministically. It preserves source
  metadata, rejects invalid/ambiguous/unresolved inputs, and has read-only
  byte-for-byte `--check`. The legacy augmentation command forwards to it.
- One inherited unquoted colon in a YAML title was repaired without changing
  the title, filename or engineering text. Setup-only OPEN-IN-OBSIDIAN is excluded
  from the index, as is README. Two new seed learning notes were added.

Verified commands: `node --test scripts/test-vault-index.mjs
scripts/test-brain-learning.mjs` (52 tests); `node scripts/build-vault-index.mjs`
(two identical builds); `node scripts/build-vault-index.mjs --check` (pass);
`git diff --check` (pass). Runtime: Node on Windows, 2026-09-05.

Compiled counts: **399 notes, 2,134 unique directed links, 2,237 link mentions,
92 tags; zero unresolved or ambiguous links**. These are measured from source,
not an attempt to preserve the previous mixed counting method or its hardcoded
102-link adjustment. Repeated mentions are not additional relationships.
Artifact SHA-256: `73a897a5a657677f342c52c73ff2bdb3f1d7a6176e9d046f8572f092316e18e9`.

Browser checks passed at 1440×1000 and 390×844: path navigation and keyboard
heading focus, new-note links, manual-only completion, local graph and note
return, search, cross-tab updates, reload persistence, revisit suggestions,
back/forward history, encoded deep links, and offline learning after caching.
No page runtime errors occurred in the final integration run. Local screenshots
and browser scripts are under ignored `output/playwright/`.

Independent checker findings were fixed: unsafe metadata interpolation, stale-tab
overwrites, out-of-context truncation, history mutation, focus loss, quota-failure
state loss, and non-sparse pending patches. The checker confirmed no remaining
blockers in the assigned cases. These checks are scoped regression evidence,
not a claim of exhaustive test coverage or engineering validation.

The skill's source-first gates shaped this cycle: Markdown remains authoritative,
source relationships are not invented, and reading activity is distinct from
competence. No new design values, standards clauses or private document uploads
were introduced. Future work is small-batch improvement of legacy descriptive
titles and contextual prose, with aliases and sources preserved.

## Original scoped design and builder handoff (historical)

## Scope and evidence

The knowledge builder owns only the two new learning notes, their existing
[learning MOC](../second-brain/learning/00-learning.md), and this cycle record.
No app code, build output, other notes or repository state is part of this
builder's write set. The three cycle tasks below follow the owner's request,
not a claim that a repository backlog has already been completed.

The existing [learning path](../second-brain/learning/path-general.md) describes
heuristic staging, while the [skill registry](../second-brain/skills/00-skills.md)
keeps original sources and qualified review authoritative. The
[vault README](../second-brain/README.md) identifies Markdown as the source of
truth and the JSON index as generated output. These are the inspected local
basis; no new domain-engineering claims or external source findings are added.

## 1. Learn workspace

Planned behaviour: a Learn dashboard for existing paths, last-note resume,
manual personal **Studied** and **Revisit** marks, and a persistent review queue.
Marks and navigation state stay in the local browser, not the shared vault or
an account-synced training record. A mark records activity, not certification;
the cited original document remains the evidence source.

Knowledge contribution: the new
[study method](../second-brain/learning/study-a-skill-by-reading-applying-and-revisiting-it.md)
and [progress limitation](../second-brain/learning/reading-progress-records-study-activity-not-competence.md)
are compact seed notes, connected through explanatory learning-MOC prose.

Coordinator tests — pending:

- [ ] Open existing paths and their notes from Learn; resume the last note.
- [ ] Confirm opening a note does not automatically mark it Studied.
- [ ] Set and change manual marks; reload and confirm the review queue and
  resume point persist in the same browser.
- [ ] Check unavailable/cleared local storage and stale note references fail
  gracefully; confirm local-only wording and no competence/certification claim.

## 2. Contextual relationship excerpts

Planned behaviour: show the actual source sentence or paragraph around a
relationship, with navigation to the note that contains it. Follow
[the contextual-link method](../second-brain/methods/contextual-links-state-why-engineering-concepts-connect.md):
the surrounding prose should explain why the connection matters. An excerpt
is evidence of what the note says, not independent proof of its claim. Where
context is absent, identify that limit instead of inventing an explanation.

Coordinator tests — pending:

- [ ] Check incoming and outgoing excerpts against the originating Markdown,
  including aliases and wrapped lines, and verify destination navigation.
- [ ] Confirm code examples do not become relationships and rendered excerpt
  text is safe; missing context must not produce fabricated semantics.

## 3. Reproducible builder

Planned behaviour: derive the viewer index, relationships and excerpts from
Markdown through the canonical
[vault-index builder](../scripts/build-vault-index.mjs). Keep ordering and
output stable for unchanged inputs; do not make hand-edited JSON a second
knowledge source. The existing documented entry point is
`node scripts/build-vault-index.mjs`; the knowledge builder has not run it
because it writes outside this assignment's four-file scope.

Coordinator tests — pending:

- [ ] Build from the integrated Markdown, run again with identical inputs and
  compare output hashes; record the commands, environment and actual results.
- [ ] Check generated inclusion, frontmatter and at least three resolving,
  contextual links for each new note, plus MOC reachability.
- [ ] Compare unresolved links and other structural findings with the baseline;
  distinguish inherited defects from new ones and record reviewer findings.

## Handoff and next backlog

Authored in this scoped contribution: two seed notes, one MOC update and this
record. Completed app tasks, test pass counts, source-validation counts and
structural defect deltas are not reported: they await coordinator evidence.
No domain-source ingestion, publication or bulk title cleanup was attempted.

Next, the coordinator should integrate the three tasks, run the pending checks,
and record results before declaring completion. Keep future title/link cleanup
as a separate small batch: identify vague legacy titles or unexplained link
lists when touched by real work, explain relationships in prose, and preserve
aliases, existing routes and source pointers when renaming. The
[descriptive-title lesson](../second-brain/learning/descriptive-titles-turn-links-into-readable-claims.md)
already cautions against bulk renaming. Accept each cleanup batch only after
checking inbound links, generated routes and reviewer findings.

Reusable lesson captured by this cycle: navigation state helps resume study,
but must remain distinct from competence and original evidence. Both new notes
remain `seed` until use and review justify a later maturity change.
