#!/usr/bin/env node
/**
 * Build the web viewer's index from the Obsidian vault.
 *
 * The Markdown files are the single source of truth. This walks them, parses
 * frontmatter, resolves [[wikilinks]] against note titles and aliases, and
 * emits one JSON file the static viewer fetches. Anything the viewer needs that
 * cannot be derived from the Markdown is a design mistake — the vault has to
 * keep working in Obsidian with no build step at all.
 *
 *   node scripts/build-vault-index.mjs
 */

import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const VAULT = 'second-brain';
const OUT = 'cloudflare_site/brain/vault.json';
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Minimal YAML frontmatter reader: scalars, and [a, b] / - a lists. */
function parseFrontmatter(raw) {
  raw = raw.replace(/\r\n?/g, '\n');
  if (!raw.startsWith('---')) return { data: {}, body: raw };
  const end = raw.indexOf('\n---', 3);
  if (end === -1) return { data: {}, body: raw };
  const block = raw.slice(3, end).trim();
  const body = raw.slice(end + 4).replace(/^\n/, '');
  const data = {};
  let key = null;
  for (const line of block.split('\n')) {
    if (/^\s*-\s+/.test(line) && key) {
      (data[key] = Array.isArray(data[key]) ? data[key] : []).push(
        line.replace(/^\s*-\s+/, '').trim(),
      );
      continue;
    }
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) continue;
    key = m[1];
    const v = m[2].trim();
    if (v === '') data[key] = [];
    else if (v.startsWith('[') && v.endsWith(']'))
      data[key] = v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
    else data[key] = v.replace(/^["']|["']$/g, '');
  }
  return { data, body };
}

async function walk(dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => compareText(a.name, b.name));
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (extname(entry.name) === '.md') out.push(full);
  }
  return out;
}

/**
 * Links written inside code are examples, not real edges — Obsidian does not
 * link them either, so counting them would put phantom edges in the graph.
 * Fenced blocks and inline backticks both have to go.
 */
function stripFences(body) {
  return body.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}

function normaliseSectionTitle(title) {
  return title
    .replace(/[*_`]/g, '')
    .replace(/\s+#+\s*$/, '')
    .trim();
}

function sectionId(title, seen) {
  const base = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'section';
  const count = (seen.get(base) ?? 0) + 1;
  seen.set(base, count);
  return count === 1 ? base : `${base}-${count}`;
}

function h2Headings(body) {
  const headings = [];
  let offset = 0;
  let inFence = false;
  for (const line of body.split('\n')) {
    if (/^```/.test(line)) {
      inFence = !inFence;
    } else if (!inFence) {
      const match = line.match(/^##\s+(.+?)\s*#*\s*$/);
      if (match) {
        headings.push({
          title: normaliseSectionTitle(match[1]),
          headingStart: offset,
          contentStart: offset + line.length,
        });
      }
    }
    offset += line.length + 1;
  }
  return headings;
}

function extractSections(body) {
  const headings = h2Headings(body);

  if (!headings.length) {
    return [{ id: 'overview', title: 'Overview', order: 1, markdown: body.trim() }];
  }

  const seen = new Map();
  const sections = [];
  const overview = body
    .slice(0, headings[0].headingStart)
    .replace(/^#\s+.*(?:\n+|$)/, '')
    .trim();
  if (overview) {
    sections.push({
      id: sectionId('Overview', seen),
      title: 'Overview',
      order: sections.length + 1,
      markdown: overview,
    });
  }
  for (let index = 0; index < headings.length; index++) {
    const heading = headings[index];
    sections.push({
      id: sectionId(heading.title, seen),
      title: heading.title,
      order: sections.length + 1,
      markdown: body
        .slice(heading.contentStart, headings[index + 1]?.headingStart ?? body.length)
        .replace(/^\n/, '')
        .trimEnd(),
    });
  }
  return sections;
}

function sectionAt(body, offset) {
  let section = 'Overview';
  for (const heading of h2Headings(body)) {
    if (heading.headingStart >= offset) break;
    section = heading.title;
  }
  return section;
}

function extractLinksWithContext(body) {
  const links = [];
  const re = /\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    links.push({
      target: m[1].trim(),
      label: (m[2] ?? m[1]).trim(),
      section: sectionAt(body, m.index),
    });
  }
  return links;
}

function classifyEdge(sourceType, section) {
  if (sourceType === 'moc') return 'indexes';
  const value = section.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (['sources', 'references', 'authority'].includes(value)) return 'evidence';
  if (['prerequisites', 'before you start'].includes(value)) return 'prerequisite';
  if (['examples', 'where this exists'].includes(value)) return 'example';
  if (['related', 'see also'].includes(value)) return 'related';
  return 'mentions';
}

function classifyRelation(sourceType, section) {
  if (sourceType === 'moc') return 'indexes';
  const value = section.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (['evidence', 'sources', 'references', 'authority'].includes(value)) {
    return 'supported-by';
  }
  if (value === 'supports') return 'supports';
  if (['standards', 'requirements'].includes(value)) return 'governed-by';
  if (value === 'governs') return 'governs';
  if (['prerequisites', 'requires'].includes(value)) return 'requires';
  if (['examples', 'case studies'].includes(value)) return 'exemplified-by';
  if (value === 'inputs') return 'consumes';
  if (value === 'outputs') return 'produces';
  if (['contradictions', 'conflicts'].includes(value)) return 'conflicts-with';
  if (
    ['related', 'see also', 'related concepts', 'related decisions'].includes(value)
  ) {
    return 'related-to';
  }
  if (['conditions', 'condition'].includes(value)) return 'condition';
  if (['actions', 'action', 'applies to'].includes(value)) return 'applies-to';
  return 'mentions';
}

function extractExamples(body, file) {
  const examples = [];
  const counts = new Map();
  const openings = [...body.matchAll(/^```(graph-demo|prompt-demo)[ \t]*$/gm)];
  const re = /^```(graph-demo|prompt-demo)[ \t]*\n([\s\S]*?)^```[ \t]*$/gm;
  let match;
  while ((match = re.exec(body)) !== null) {
    const kind = match[1];
    const section = sectionAt(body, match.index);
    const number = (counts.get(kind) ?? 0) + 1;
    counts.set(kind, number);
    let data;
    try {
      data = JSON.parse(match[2]);
    } catch (error) {
      throw new Error(
        `${file}: malformed ${kind} JSON in section "${section}": ${error.message}`,
      );
    }
    if (data === null || typeof data !== 'object') {
      throw new Error(
        `${file}: ${kind} in section "${section}" must contain a JSON object or array`,
      );
    }
    examples.push({ id: `${kind}-${number}`, section, kind, data });
  }
  if (examples.length !== openings.length) {
    const unmatched = openings.find(
      (opening) => !examples.some((example) => example.kind === opening[1]),
    );
    throw new Error(
      `${file}: unclosed or malformed ${unmatched?.[1] ?? 'demo'} fence`,
    );
  }
  return examples;
}

function numericField(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function stringArray(...values) {
  const flattened = values.flatMap((value) =>
    value === undefined || value === null || value === ''
      ? []
      : Array.isArray(value)
        ? value
        : [value],
  );
  return [
    ...new Set(flattened.map((value) => String(value).trim()).filter(Boolean)),
  ];
}

const fallbackClassification = {
  moc: { graphLayer: 'navigation', nodeKind: 'index' },
  template: { graphLayer: 'navigation', nodeKind: 'template' },
  decision: { graphLayer: 'decision', nodeKind: 'decision-rule' },
  standard: { graphLayer: 'evidence', nodeKind: 'standard' },
  reference: { graphLayer: 'evidence', nodeKind: 'source' },
  material: { graphLayer: 'knowledge', nodeKind: 'material' },
  method: { graphLayer: 'knowledge', nodeKind: 'method' },
  note: { graphLayer: 'knowledge', nodeKind: 'concept' },
};

function classification(data, type) {
  const fallback = fallbackClassification[type] ?? {
    graphLayer: String(type).trim(),
    nodeKind: String(type).trim(),
  };
  return {
    graphLayer:
      data.graph_layer === undefined
        ? fallback.graphLayer
        : String(data.graph_layer).trim(),
    nodeKind:
      data.node_kind === undefined
        ? fallback.nodeKind
        : String(data.node_kind).trim(),
  };
}

const decisionFields = {
  decision_rule_id: 'id',
  decision_condition: 'condition',
  decision_outcome: 'outcome',
  decision_fallback: 'fallback',
  decision_basis: 'basis',
  decision_status: 'status',
  decision_impact: 'impact',
  decision_review: 'review',
};

function decisionRule(data) {
  if (!Object.keys(decisionFields).some((field) => data[field] !== undefined)) {
    return null;
  }
  return Object.fromEntries(
    Object.entries(decisionFields).map(([field, output]) => [
      output,
      data[field] === undefined || data[field] === ''
        ? null
        : String(data[field]).trim(),
    ]),
  );
}

function extractInlineTags(body) {
  const tags = new Set();
  // Skip headings (#) by requiring a non-space, non-# char after the hash.
  const re = /(^|\s)#([a-z0-9][a-z0-9/_-]{1,40})\b/gi;
  let m;
  while ((m = re.exec(body)) !== null) tags.add(m[2].toLowerCase());
  return [...tags];
}

const files = (await walk(VAULT)).filter((f) => !f.endsWith('README.md'));
const notes = [];

for (const file of files) {
  const raw = await readFile(file, 'utf8');
  const { data, body } = parseFrontmatter(raw);
  const rel = relative(VAULT, file).replace(/\\/g, '/');
  const slug = rel.replace(/\.md$/, '');
  const title =
    data.title || (body.match(/^#\s+(.+)$/m)?.[1] ?? slug.split('/').pop());
  const clean = stripFences(body);
  const type = data.type ?? 'note';
  const { graphLayer, nodeKind } = classification(data, type);
  const evidenceTypes = stringArray(data.evidence_types, data.evidence_type);
  const sourceLocators = stringArray(data.source_locators, data.source_locator);
  const provenanceStatus =
    data.provenance_status ?? data.evidence_status ?? 'unclassified';

  notes.push({
    slug,
    path: rel,
    title,
    type,
    status: data.status ?? null,
    graphLayer,
    nodeKind,
    evidenceTypes,
    sourceLocators,
    provenanceStatus,
    tags: [...new Set([...(data.tags ?? []), ...extractInlineTags(clean)])],
    aliases: data.aliases ?? [],
    updated: data.updated ?? null,
    learningPath: data.learning_path ?? null,
    learningStage: numericField(data.learning_stage),
    evidenceStatus: data.evidence_status ?? null,
    reviewed: data.reviewed ?? null,
    decisionRule: decisionRule(data),
    body,
    sections: extractSections(body),
    examples: extractExamples(body, rel),
    links: extractLinksWithContext(clean),
    // Plain text for search: no frontmatter, no markup noise.
    text: body
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, '$2$1')
      .replace(/[#*_>`|-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  });
}

/** Title and alias lookup, case-insensitive, matching Obsidian's behaviour. */
const bySlug = new Map(notes.map((n) => [n.slug, n]));
const byName = new Map();
for (const n of notes) {
  byName.set(n.title.toLowerCase(), n.slug);
  for (const a of n.aliases) byName.set(String(a).toLowerCase(), n.slug);
  byName.set(n.slug.toLowerCase(), n.slug);
  byName.set(n.slug.split('/').pop().toLowerCase(), n.slug);
}

const edges = [];
const unresolved = [];
for (const n of notes) {
  n.resolved = [];
  for (const l of n.links) {
    const target = byName.get(l.target.toLowerCase());
    if (target && target !== n.slug) {
      const kind = classifyEdge(n.type, l.section);
      const relation = classifyRelation(n.type, l.section);
      n.resolved.push({
        slug: target,
        label: l.label,
        section: l.section,
        kind,
        relation,
      });
      edges.push({
        from: n.slug,
        to: target,
        label: l.label,
        section: l.section,
        kind,
        relation,
      });
    } else if (!target) {
      unresolved.push({ from: n.slug, target: l.target });
    }
  }
  n.resolved = n.resolved.filter(
    (v, i, a) => a.findIndex((x) => x.slug === v.slug) === i,
  );
}

// Backlinks: who points here. This is the half Obsidian users actually live in.
for (const n of notes) n.backlinks = [];
for (const e of edges) {
  const t = bySlug.get(e.to);
  if (t && !t.backlinks.includes(e.from)) t.backlinks.push(e.from);
}

// Structural prominence within this vault. This is deliberately not a claim
// about authority, correctness, freshness, or engineering significance.
const neighboursBySlug = new Map(notes.map((n) => [n.slug, new Set()]));
for (const edge of edges) {
  neighboursBySlug.get(edge.from)?.add(edge.to);
  neighboursBySlug.get(edge.to)?.add(edge.from);
}

const structural = notes.map((note) => {
  const neighbours = neighboursBySlug.get(note.slug) ?? new Set();
  const neighbourTypes = new Set(
    [...neighbours].map((slug) => bySlug.get(slug)?.type).filter(Boolean),
  );
  return {
    note,
    backlinks: new Set(note.backlinks).size,
    neighbours: neighbours.size,
    neighbourTypes: neighbourTypes.size,
  };
});

const maxBacklinks = Math.max(0, ...structural.map((item) => item.backlinks));
const maxNeighbours = Math.max(0, ...structural.map((item) => item.neighbours));
const maxNeighbourTypes = Math.max(
  0,
  ...structural.map((item) => item.neighbourTypes),
);
const logNormalise = (value, maximum) =>
  maximum === 0 ? 0 : Math.log1p(value) / Math.log1p(maximum);
const normalise = (value, maximum) => (maximum === 0 ? 0 : value / maximum);

for (const item of structural) {
  item.note.importance = {
    score: Math.round(
      100 *
        (0.5 * logNormalise(item.backlinks, maxBacklinks) +
          0.3 * logNormalise(item.neighbours, maxNeighbours) +
          0.2 * normalise(item.neighbourTypes, maxNeighbourTypes)),
    ),
    backlinks: item.backlinks,
    neighbors: item.neighbours,
    neighborTypes: item.neighbourTypes,
  };
}

const tagCounts = {};
for (const n of notes) for (const t of n.tags) tagCounts[t] = (tagCounts[t] ?? 0) + 1;

const index = {
  schemaVersion: 2,
  generated: null, // deliberately unset: a timestamp would churn the diff every build
  vault: VAULT,
  counts: {
    notes: notes.length,
    links: edges.length,
    tags: Object.keys(tagCounts).length,
    unresolved: unresolved.length,
  },
  tags: Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1] || compareText(a[0], b[0]))
    .map(([tag, count]) => ({ tag, count })),
  unresolved,
  edges,
  notes: notes.map(({ links, ...rest }) => rest),
};

await mkdir('cloudflare_site/brain', { recursive: true });
await writeFile(OUT, JSON.stringify(index, null, 1));

console.log(
  `${index.counts.notes} notes, ${index.counts.links} links, ` +
    `${index.counts.tags} tags, ${index.counts.unresolved} unresolved -> ${OUT}`,
);
if (unresolved.length) {
  console.log('Unresolved links (these are broken in Obsidian too):');
  for (const u of unresolved) console.log(`  ${u.from} -> [[${u.target}]]`);
}
