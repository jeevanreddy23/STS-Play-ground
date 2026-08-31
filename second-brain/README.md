# STS Second Brain

This Obsidian vault is the Markdown source for the read-only `/brain/` viewer.
Run `node scripts/build-vault-index.mjs` after editing; Markdown remains the
source of truth.

## Engineering graph contract

- `graph_layer`: `knowledge`, `evidence`, `decision`, `workflow`, `navigation`.
- `node_kind`: `concept`, `observation`, `standard`, `source`, `material`,
  `method`, `field-test`, `equipment`, `project`, `decision-rule`, `workflow`,
  `index`, or `template`.
- `status`: `draft`, `active`, or `retired`; active does not mean approved.
- `evidence_type`: `standard`, `report`, `drawing`, `ags`, `field-record`,
  `photo`, `video`, `paper`, `book`, `spreadsheet`, `email`, `web`, `repository`.
- `source_locator`: revision plus clause, page, table, figure, sheet, cell range,
  record, or repository location. A catalogue entry is not evidence.
- `provenance_status`: `unclassified`, `unverified`, `source-located`,
  `source-derived`, `source-checked`, `corroborated`, `conflicting`,
  `repository-demonstrated`, or `vendor-verified`.

Decision rules use `decision_rule_id`, `decision_condition`, `decision_outcome`,
`decision_fallback`, `decision_basis`, `decision_status`, `decision_impact`, and
`decision_review`. Design-, compliance-, and issued-report decisions require a
competent engineer. Graph position, AI output, or a checker is not authority.

## Source safety

Raw licensed standards, books and papers and all confidential reports, drawings,
AGS files, photos and emails remain outside git. Use original summaries and
precise, non-personal locators. Do not copy licensed text, client details,
addresses, credentials or project identifiers. Separate observations, published
guidance, assumptions, calculations, interpretations and engineering judgement.

See [[Engineering graph]], [[Reference library]], and
[[Why pile data carries provenance]]. Learning examples are inert JSON only and
must contain no executable code, private data, licensed wording or network calls.

## Structure

`standards/`, `materials/`, `concepts/`, `methods/`, `decisions/`, `templates/`,
`010_CHECKLISTS/`, `012_AI_SKILLS/`, `013_STS_GEOFLOW/`, `018_WORKFLOWS/`, and
`020_LEARNINGS/` separate content from operating controls.
