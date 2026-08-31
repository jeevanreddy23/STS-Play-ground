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
  if (!indexNote.resolved.some((link) => link.slug === addition.slug)) {
    indexNote.resolved.push({ slug: addition.slug, label: addition.indexLabel });
  }

  base.notes.push({
    slug: addition.slug,
    path: addition.path.replace('second-brain/', ''),
    title: source.data.title,
    type: source.data.type,
    tags: source.data.tags,
    aliases: source.data.aliases,
    status: source.data.status,
    updated: source.data.updated,
    body: source.body,
    text: plainText(source.body),
    resolved: addition.resolved,
    backlinks: ['00-index'],
  });
}

base.notes.sort((a, b) => a.slug.localeCompare(b.slug));

for (const addition of ADDITIONS) {
  for (const link of addition.resolved) {
    const target = base.notes.find((note) => note.slug === link.slug);
    if (!target) throw new Error(`Missing target note: ${link.slug}`);
    target.backlinks ??= [];
    if (!target.backlinks.includes(addition.slug)) target.backlinks.push(addition.slug);
    target.backlinks.sort();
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
// outbound note links plus their two index links introduced here.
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
