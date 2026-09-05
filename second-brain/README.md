# STS Second Brain

An Obsidian vault. Open this folder directly in Obsidian (Open folder as vault)
— notes use standard `[[wikilinks]]`, YAML frontmatter and `#tags`, so nothing
here depends on the web viewer.

The same vault is published read-only at `/brain/` on the playground worker.
That viewer reads `cloudflare_site/brain/vault.json`, which is generated from
these files:

```bash
node scripts/build-vault-index.mjs
node scripts/build-vault-index.mjs --check
node --test scripts/test-vault-index.mjs scripts/test-brain-learning.mjs
```

Run it after editing notes, then redeploy. The Markdown is the single source of
truth; the JSON is a build artifact.

The compiler is deterministic and uses Node built-ins only. `--check` validates
the Markdown and compares the artifact byte-for-byte without modifying files.
Schema errors, unresolved links and ambiguous destinations block publication.
`augment-vault-with-swarm.mjs` forwards to the same compiler for compatibility.
README and OPEN-IN-OBSIDIAN files are local setup documents, not indexed notes.

The viewer's connection count is unique directed note pairs, not repeated
mentions. `counts.linkMentions` records those separately. There are no inferred
or generated edges. Metadata and source-line pointers remain in the artifact.
The supported YAML subset is documented at the top of the builder; quote titles
containing `: ` and use arrays for tags/aliases. Unsupported YAML fails explicitly.

## Learning workspace

Open `/brain/#learn` for twelve existing topic paths with their authored reading
order, a suggested next unmarked/revisit skill, manual study marks and a resume
point. All personal progress is browser-local, not synced or a competence score.
Clearing browser data clears saved progress. With unavailable/full storage,
unsaved changes remain for the current session only. The app supports offline
reading after its service worker has cached a successful online visit.

Each note shows incoming and outgoing connections with actual surrounding source
text. Bare references are labelled as lacking an explanation, never embellished
with an inferred engineering relationship. Follow the original cited evidence.

## Conventions

- One idea per note. If a note needs two headings that could each stand alone,
  split it.
- Link generously. A note nobody links to is a note nobody will find again.
- `type:` in frontmatter is one of `moc`, `standard`, `material`, `method`,
  `decision`, `template`.
- **Standards are summarised, never reproduced.** Clause numbers are recorded so
  you can find the passage; the wording stays in the standard. Anything on site
  gets checked against the actual document.
- Numbers that came from a project carry the project and report number inline,
  so a figure can always be traced back.

## Structure

```
standards/   what a standard requires, in our words, with clause pointers
materials/   soil and rock descriptions as we log them
methods/     field and office procedures
decisions/   why the tooling works the way it does
templates/   note skeletons
```
