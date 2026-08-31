#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';

const OUT = 'cloudflare_site/brain/vault.json';
const INDEX_PATH = 'second-brain/00-index.md';
const ADDITIONS = [
  {
    path: 'second-brain/methods/second-brain-supercortex-swarm.md',
    slug: 'methods/second-brain-supercortex-swarm',
    indexLabel: 'Second Brain supercortex swarm',
    resolved: [
      { slug: 'methods/reverse-prompting', label: 'Reverse prompting' },
      { slug: 'methods/graph-engineering', label: 'Graph engineering' },
      {
        slug: 'decisions/why-pile-data-carries-provenance',
        label: 'Why pile data carries provenance',
      },
    ],
  },
  {
    path: 'second-brain/methods/particle-swarm-optimization-for-geotechnical-search.md',
    slug: 'methods/particle-swarm-optimization-for-geotechnical-search',
    indexLabel: 'Particle swarm optimization for geotechnical search',
    resolved: [
      {
        slug: 'skills/run-a-probabilistic-slope-stability-analysis-in-slide2',
        label: 'probabilistic slope stability',
      },
      {
        slug: 'skills/back-analyse-material-strength-from-a-known-slope-failure-in-slide2',
        label: 'parameter back-analysis',
      },
      {
        slug: 'skills/size-a-shallow-foundation-in-soil-for-bearing-capacity-and-settlement',
        label: 'shallow-foundation sizing',
      },
      {
        slug: 'skills/design-pile-foundations-in-soil-capacity-installation-effects-groups-a',
        label: 'pile-foundation design',
      },
      { slug: 'methods/graph-engineering', label: 'Graph engineering' },
      {
        slug: 'methods/second-brain-supercortex-swarm',
        label: 'Second Brain supercortex swarm',
      },
    ],
  },
  {
    path: 'second-brain/methods/atomic-notes-state-one-reusable-engineering-idea.md',
    slug: 'methods/atomic-notes-state-one-reusable-engineering-idea',
    resolved: [
      { slug: 'methods/graph-engineering', label: 'a bounded node in Graph engineering' },
      { slug: 'methods/contextual-links-state-why-engineering-concepts-connect', label: 'contextual links that state why concepts connect' },
      { slug: 'methods/maps-of-content-explain-how-engineering-notes-relate', label: 'a Map of Content supplies the larger learning route' },
      { slug: 'decisions/why-pile-data-carries-provenance', label: 'provenance must travel with the engineering observation' },
    ],
  },
  {
    path: 'second-brain/methods/maps-of-content-explain-how-engineering-notes-relate.md',
    slug: 'methods/maps-of-content-explain-how-engineering-notes-relate',
    resolved: [
      { slug: 'methods/atomic-notes-state-one-reusable-engineering-idea', label: 'how to set a reusable note boundary' },
      { slug: 'methods/contextual-links-state-why-engineering-concepts-connect', label: 'how to explain relationships inline' },
      { slug: 'methods/bottom-up-links-reveal-clusters-before-taxonomy', label: 'how repeated connections reveal an emerging cluster' },
      { slug: 'methods/graph-engineering', label: 'Graph engineering' },
    ],
  },
  {
    path: 'second-brain/methods/contextual-links-state-why-engineering-concepts-connect.md',
    slug: 'methods/contextual-links-state-why-engineering-concepts-connect',
    resolved: [
      { slug: 'decisions/why-pile-data-carries-provenance', label: 'the interpreted value retains its provenance' },
      { slug: 'methods/graph-engineering', label: 'the real-edge test from Graph engineering' },
      { slug: 'methods/atomic-notes-state-one-reusable-engineering-idea', label: 'the atomic note that owns that reusable idea' },
      { slug: 'methods/maps-of-content-explain-how-engineering-notes-relate', label: 'a Map of Content can narrate the route' },
    ],
  },
  {
    path: 'second-brain/methods/bottom-up-links-reveal-clusters-before-taxonomy.md',
    slug: 'methods/bottom-up-links-reveal-clusters-before-taxonomy',
    resolved: [
      { slug: 'methods/contextual-links-state-why-engineering-concepts-connect', label: 'the contextual-link method' },
      { slug: 'methods/atomic-notes-state-one-reusable-engineering-idea', label: 'one reusable engineering idea' },
      { slug: 'methods/maps-of-content-explain-how-engineering-notes-relate', label: 'a Map of Content can explain the emerging route' },
      { slug: 'methods/graph-engineering', label: 'Graph engineering distinguishes real dependencies from convenient ordering' },
    ],
  },
  {
    path: 'second-brain/methods/writing-an-engineering-knowledge-graph.md',
    slug: 'methods/writing-an-engineering-knowledge-graph',
    indexLabel: 'Writing an engineering knowledge graph',
    resolved: [
      { slug: 'methods/atomic-notes-state-one-reusable-engineering-idea', label: 'an atomic note that states one reusable engineering idea' },
      { slug: 'methods/contextual-links-state-why-engineering-concepts-connect', label: 'contextual links that state why engineering concepts connect' },
      { slug: 'methods/bottom-up-links-reveal-clusters-before-taxonomy', label: 'bottom-up links to reveal clusters before imposing taxonomy' },
      { slug: 'methods/maps-of-content-explain-how-engineering-notes-relate', label: 'a Map of Content that explains how the notes relate' },
      { slug: 'methods/graph-engineering', label: 'Graph engineering' },
      { slug: 'methods/second-brain-supercortex-swarm', label: 'the Second Brain supercortex swarm' },
      { slug: 'methods/reverse-prompting', label: 'Reverse prompting' },
    ],
  },
  {
    path: 'second-brain/learning/descriptive-titles-turn-links-into-readable-claims.md',
    slug: 'learning/descriptive-titles-turn-links-into-readable-claims',
    resolved: [
      { slug: 'methods/atomic-notes-state-one-reusable-engineering-idea', label: 'the one-idea test' },
      { slug: 'methods/contextual-links-state-why-engineering-concepts-connect', label: 'the sentence needs different display text' },
      { slug: 'methods/bottom-up-links-reveal-clusters-before-taxonomy', label: 'bottom-up links reveal a stable cluster' },
      { slug: 'methods/writing-an-engineering-knowledge-graph', label: 'the engineering knowledge-graph MOC' },
    ],
  },
];

const UPDATES = [
  {
    path: 'second-brain/learning/00-learning.md',
    slug: 'learning/00-learning',
    additionalResolved: [
      { slug: 'learning/descriptive-titles-turn-links-into-readable-claims', label: 'a descriptive title makes the resulting link readable as a claim' },
      { slug: 'methods/writing-an-engineering-knowledge-graph', label: 'the knowledge-graph writing MOC' },
    ],
  },
  {
    path: 'second-brain/methods/graph-engineering.md',
    slug: 'methods/graph-engineering',
    additionalResolved: [
      { slug: 'methods/atomic-notes-state-one-reusable-engineering-idea', label: 'an atomic note behaves like a bounded node' },
      { slug: 'methods/contextual-links-state-why-engineering-concepts-connect', label: 'a contextual link records the reason for an edge' },
    ],
  },
  {
    path: 'second-brain/methods/reverse-prompting.md',
    slug: 'methods/reverse-prompting',
    additionalResolved: [
      { slug: 'methods/atomic-notes-state-one-reusable-engineering-idea', label: 'one reusable idea per note' },
      { slug: 'methods/graph-engineering', label: 'the dependency graph' },
    ],
  },
  {
    path: 'second-brain/methods/second-brain-supercortex-swarm.md',
    slug: 'methods/second-brain-supercortex-swarm',
    additionalResolved: [
      { slug: 'methods/writing-an-engineering-knowledge-graph', label: 'the authoring MOC' },
    ],
  },
];

function splitMarkdown(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error('Expected one frontmatter block');
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!field) continue;
    const [, key, value] = field;
    data[key] = /^\[.*\]$/.test(value)
      ? value.slice(1, -1).split(',').map((item) => item.trim()).filter(Boolean)
      : value;
  }
  return { data, body: `\n${match[2].replace(/\s+$/, '')}\n` };
}

function plainText(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, label) => label || target)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_>#|\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const base = JSON.parse(
  execFileSync('git', ['show', `HEAD:${OUT}`], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  }),
);
const baseLinkCount = base.counts.links;
const baseResolvedCount = base.notes.reduce((sum, note) => sum + (note.resolved?.length ?? 0), 0);
const generatedLearningEdges = baseLinkCount - baseResolvedCount;
if (generatedLearningEdges < 0) {
  throw new Error('Base vault link count is smaller than its resolved-link total');
}
const indexSource = splitMarkdown(await readFile(INDEX_PATH, 'utf8'));
const indexNote = base.notes.find((note) => note.slug === '00-index');
if (!indexNote) throw new Error('Base vault has no 00-index note');

indexNote.body = indexSource.body;
indexNote.text = plainText(indexSource.body);

base.notes = base.notes.filter(
  (note) => !ADDITIONS.some((addition) => addition.slug === note.slug),
);

for (const addition of ADDITIONS) {
  const source = splitMarkdown(await readFile(addition.path, 'utf8'));
  if (addition.indexLabel && !indexNote.resolved.some((link) => link.slug === addition.slug)) {
    indexNote.resolved.push({ slug: addition.slug, label: addition.indexLabel });
  }

  base.notes.push({
    slug: addition.slug,
    path: addition.path.replace('second-brain/', ''),
    title: source.data.title,
    type: source.data.type,
    tags: source.data.tags ?? [],
    aliases: source.data.aliases ?? [],
    status: source.data.status,
    updated: source.data.updated,
    body: source.body,
    text: plainText(source.body),
    resolved: addition.resolved,
    backlinks: [],
  });
}

base.notes.sort((a, b) => a.slug.localeCompare(b.slug));

for (const update of UPDATES) {
  const source = splitMarkdown(await readFile(update.path, 'utf8'));
  const note = base.notes.find((candidate) => candidate.slug === update.slug);
  if (!note) throw new Error(`Missing note to update: ${update.slug}`);
  note.title = source.data.title;
  note.type = source.data.type;
  note.tags = source.data.tags ?? [];
  note.aliases = source.data.aliases ?? [];
  note.status = source.data.status;
  note.updated = source.data.updated;
  note.body = source.body;
  note.text = plainText(source.body);
  for (const link of update.additionalResolved) {
    if (!note.resolved.some((candidate) => candidate.slug === link.slug)) note.resolved.push(link);
  }
}

const noteSlugs = new Set(base.notes.map((note) => note.slug));
const unresolved = [];
for (const note of base.notes) {
  for (const link of note.resolved ?? []) {
    if (!noteSlugs.has(link.slug)) unresolved.push({ source: note.slug, ...link });
  }
}
if (unresolved.length) {
  throw new Error(`Refusing to publish ${unresolved.length} unresolved internal links`);
}

for (const note of base.notes) note.backlinks = [];
for (const note of base.notes) {
  for (const link of note.resolved ?? []) {
    const target = base.notes.find((candidate) => candidate.slug === link.slug);
    if (!target.backlinks.includes(note.slug)) target.backlinks.push(note.slug);
  }
}
for (const note of base.notes) note.backlinks.sort();

const tagCounts = new Map();
for (const note of base.notes) {
  for (const tag of note.tags ?? []) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
}
base.tags = [...tagCounts.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([tag, count]) => ({ tag, count }));
base.counts.notes = base.notes.length;
// The production index counts generated learning edges that are not represented
// in each note's `resolved` array. Preserve that validated total and add the
// all resolved source links introduced by the incremental additions and updates.
base.counts.links =
  generatedLearningEdges + base.notes.reduce((sum, note) => sum + (note.resolved?.length ?? 0), 0);
base.counts.tags = base.tags.length;
base.counts.unresolved = unresolved.length;
base.unresolved = unresolved;
base.generated = new Date().toISOString();

await writeFile(OUT, JSON.stringify(base, null, 1) + '\n');
console.log(
  `Augmented vault: ${base.counts.notes} notes, ${base.counts.links} links, ` +
    `${base.counts.tags} tags, ${base.counts.unresolved} unresolved`,
);
