#!/usr/bin/env node

import { readFile } from 'node:fs/promises';

const file = process.argv[2] ?? 'cloudflare_site/brain/vault.json';
const index = JSON.parse(await readFile(file, 'utf8'));
const failures = [];
const fail = (message) => failures.push(message);
const edgeKinds = new Set([
  'indexes',
  'evidence',
  'prerequisite',
  'example',
  'related',
  'mentions',
]);
const edgeRelations = new Set([
  'indexes',
  'supported-by',
  'supports',
  'governed-by',
  'governs',
  'requires',
  'exemplified-by',
  'consumes',
  'produces',
  'conflicts-with',
  'related-to',
  'condition',
  'applies-to',
  'mentions',
]);
const graphLayers = new Set([
  'knowledge',
  'evidence',
  'decision',
  'workflow',
  'navigation',
]);
const nodeKinds = new Set([
  'concept',
  'standard',
  'source',
  'material',
  'method',
  'field-test',
  'equipment',
  'project',
  'observation',
  'media',
  'decision-rule',
  'workflow',
  'index',
  'template',
]);
const evidenceTypes = new Set([
  'standard',
  'report',
  'drawing',
  'ags',
  'field-record',
  'photo',
  'video',
  'paper',
  'book',
  'spreadsheet',
  'email',
  'web',
  'repository',
  'synthetic',
]);
const provenanceStatuses = new Set([
  'unclassified',
  'unverified',
  'source-located',
  'source-derived',
  'source-checked',
  'corroborated',
  'conflicting',
  'repository-demonstrated',
  'vendor-verified',
  'synthetic-example',
]);
const decisionBases = new Set([
  'standard',
  'project-requirement',
  'company-practice',
  'engineering-judgement',
  'repository-behaviour',
]);
const decisionStatuses = new Set([
  'draft',
  'review-required',
  'reviewed',
  'approved',
  'superseded',
]);
const decisionImpacts = new Set([
  'none',
  'advisory',
  'design',
  'compliance',
  'issued-report',
]);
const decisionReviews = new Set(['required', 'not-required']);
const demoKinds = new Set(['graph-demo', 'prompt-demo']);
const dangerousKeys = new Set(['__proto__', 'prototype', 'constructor']);
const isoDate = /^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/;

if (index.schemaVersion !== 2) {
  fail(`schemaVersion must be 2 (found ${index.schemaVersion ?? 'missing'})`);
}

if (!Array.isArray(index.unresolved) || index.unresolved.length !== 0) {
  fail(`unresolved must be an empty array (found ${index.unresolved?.length ?? 'invalid'})`);
}
if (!Array.isArray(index.notes)) fail('notes must be an array');
if (!Array.isArray(index.edges)) fail('edges must be an array');

const notes = Array.isArray(index.notes) ? index.notes : [];
const edges = Array.isArray(index.edges) ? index.edges : [];
const bySlug = new Map(notes.map((note) => [note.slug, note]));
const edgeKeys = new Set();

for (const [position, edge] of edges.entries()) {
  for (const field of ['from', 'to', 'label', 'section', 'kind', 'relation']) {
    if (typeof edge[field] !== 'string' || edge[field].length === 0) {
      fail(`edge ${position} has invalid ${field}`);
    }
  }
  if (!edgeKinds.has(edge.kind)) fail(`edge ${position} has unknown kind ${edge.kind}`);
  if (!edgeRelations.has(edge.relation)) {
    fail(`edge ${position} has unknown relation ${edge.relation}`);
  }
  const edgeKey = JSON.stringify([edge.from, edge.to, edge.relation, edge.section]);
  if (edgeKeys.has(edgeKey)) {
    fail(
      `edge ${position} duplicates ${edge.from} -> ${edge.to} (${edge.relation}, ${edge.section})`,
    );
  }
  edgeKeys.add(edgeKey);
  if (!bySlug.has(edge.from)) fail(`edge ${position} has unknown source ${edge.from}`);
  if (!bySlug.has(edge.to)) fail(`edge ${position} has unknown target ${edge.to}`);
  const source = bySlug.get(edge.from);
  if (source && !source.sections?.some((section) => section.title === edge.section)) {
    fail(`edge ${position} references missing section ${edge.from}#${edge.section}`);
  }
}

if (index.counts?.notes !== notes.length) {
  fail(`counts.notes ${index.counts?.notes} does not match ${notes.length}`);
}
if (index.counts?.links !== edges.length) {
  fail(`counts.links ${index.counts?.links} does not match ${edges.length}`);
}
if (index.counts?.unresolved !== 0) {
  fail(`counts.unresolved must be 0 (found ${index.counts?.unresolved})`);
}

function assertDeclarative(value, context) {
  if (value === null || typeof value !== 'object') {
    fail(`${context} data must be a JSON object or array`);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (dangerousKeys.has(key)) fail(`${context} contains forbidden key ${key}`);
    if (child !== null && typeof child === 'object') {
      assertDeclarative(child, context);
    } else if (!['string', 'number', 'boolean'].includes(typeof child)) {
      fail(`${context}.${key} is not declarative JSON data`);
    }
  }
}

function validateStringArray(value, allowed, context) {
  if (!Array.isArray(value)) {
    fail(`${context} must be an array`);
    return [];
  }
  const seen = new Set();
  for (const [position, item] of value.entries()) {
    if (typeof item !== 'string' || item.trim().length === 0) {
      fail(`${context}[${position}] must be a non-empty string`);
      continue;
    }
    if (seen.has(item)) fail(`${context} contains duplicate value ${item}`);
    seen.add(item);
    if (allowed && !allowed.has(item)) fail(`${context} has unknown value ${item}`);
  }
  return value;
}

function validReviewedDate(value) {
  if (typeof value !== 'string' || !isoDate.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

for (const note of notes) {
  if (!graphLayers.has(note.graphLayer)) {
    fail(`${note.slug}: graphLayer has unknown value ${note.graphLayer}`);
  }
  if (!nodeKinds.has(note.nodeKind)) {
    fail(`${note.slug}: nodeKind has unknown value ${note.nodeKind}`);
  }
  if (note.status !== null && note.status !== undefined) {
    if (typeof note.status !== 'string' || note.status.trim().length === 0) {
      fail(`${note.slug}: status must be null or a non-empty string`);
    }
  }
  const noteEvidenceTypes = validateStringArray(
    note.evidenceTypes,
    evidenceTypes,
    `${note.slug}: evidenceTypes`,
  );
  const noteSourceLocators = validateStringArray(
    note.sourceLocators,
    null,
    `${note.slug}: sourceLocators`,
  );
  if (!provenanceStatuses.has(note.provenanceStatus)) {
    fail(`${note.slug}: provenanceStatus has unknown value ${note.provenanceStatus}`);
  }
  if (note.evidenceStatus !== null && note.evidenceStatus !== undefined) {
    if (
      typeof note.evidenceStatus !== 'string' ||
      !provenanceStatuses.has(note.evidenceStatus)
    ) {
      fail(`${note.slug}: evidenceStatus has unknown value ${note.evidenceStatus}`);
    }
  }
  if (
    note.reviewed !== null &&
    note.reviewed !== undefined &&
    !validReviewedDate(note.reviewed)
  ) {
    fail(`${note.slug}: reviewed must be YYYY-MM-DD when present`);
  }

  const requiresLocatorAndType = new Set([
    'source-located',
    'source-derived',
    'source-checked',
    'vendor-verified',
  ]);
  if (requiresLocatorAndType.has(note.provenanceStatus)) {
    if (noteSourceLocators.length < 1) {
      fail(`${note.slug}: ${note.provenanceStatus} requires a source locator`);
    }
    if (noteEvidenceTypes.length < 1) {
      fail(`${note.slug}: ${note.provenanceStatus} requires an evidence type`);
    }
  }
  if (['source-checked', 'vendor-verified'].includes(note.provenanceStatus)) {
    if (!validReviewedDate(note.reviewed)) {
      fail(`${note.slug}: ${note.provenanceStatus} requires reviewed YYYY-MM-DD`);
    }
  }
  if (['corroborated', 'conflicting'].includes(note.provenanceStatus)) {
    if (noteSourceLocators.length < 2) {
      fail(`${note.slug}: ${note.provenanceStatus} requires at least two source locators`);
    }
    if (!validReviewedDate(note.reviewed)) {
      fail(`${note.slug}: ${note.provenanceStatus} requires reviewed YYYY-MM-DD`);
    }
  }
  if (note.provenanceStatus === 'repository-demonstrated') {
    if (!validReviewedDate(note.reviewed)) {
      fail(`${note.slug}: repository-demonstrated requires reviewed YYYY-MM-DD`);
    }
  }
  if (
    note.provenanceStatus === 'synthetic-example' &&
    !noteEvidenceTypes.includes('synthetic')
  ) {
    fail(`${note.slug}: synthetic-example requires evidence type synthetic`);
  }

  if (note.decisionRule !== null && note.decisionRule !== undefined) {
    if (typeof note.decisionRule !== 'object' || Array.isArray(note.decisionRule)) {
      fail(`${note.slug}: decisionRule must be an object or null`);
    } else {
      const rule = note.decisionRule;
      for (const field of ['id', 'condition', 'outcome', 'basis', 'status', 'impact', 'review']) {
        if (typeof rule[field] !== 'string' || rule[field].trim().length === 0) {
          fail(`${note.slug}: decisionRule.${field} is required`);
        }
      }
      if (!decisionBases.has(rule.basis)) {
        fail(`${note.slug}: decisionRule.basis has unknown value ${rule.basis}`);
      }
      if (!decisionStatuses.has(rule.status)) {
        fail(`${note.slug}: decisionRule.status has unknown value ${rule.status}`);
      }
      if (!decisionImpacts.has(rule.impact)) {
        fail(`${note.slug}: decisionRule.impact has unknown value ${rule.impact}`);
      }
      if (!decisionReviews.has(rule.review)) {
        fail(`${note.slug}: decisionRule.review has unknown value ${rule.review}`);
      }
      if (
        ['design', 'compliance', 'issued-report'].includes(rule.impact) &&
        rule.review !== 'required'
      ) {
        fail(`${note.slug}: decision impact ${rule.impact} requires review required`);
      }
      if (rule.status === 'approved') {
        if (!validReviewedDate(note.reviewed)) {
          fail(`${note.slug}: approved decisionRule requires reviewed YYYY-MM-DD`);
        }
        if (noteSourceLocators.length < 1) {
          fail(`${note.slug}: approved decisionRule requires a source locator`);
        }
        if (
          !['source-checked', 'corroborated', 'vendor-verified'].includes(
            note.provenanceStatus,
          )
        ) {
          fail(`${note.slug}: approved decisionRule requires checked provenance`);
        }
      }
    }
  }

  if (!Array.isArray(note.sections) || note.sections.length === 0) {
    fail(`${note.slug}: sections must be a non-empty array`);
  } else {
    const ids = new Set();
    note.sections.forEach((section, index) => {
      if (!section.id || ids.has(section.id)) fail(`${note.slug}: duplicate/empty section id`);
      ids.add(section.id);
      if (section.order !== index + 1) fail(`${note.slug}: section order is not contiguous`);
      if (typeof section.title !== 'string' || typeof section.markdown !== 'string') {
        fail(`${note.slug}: section ${index + 1} has invalid title or markdown`);
      }
    });
  }

  if (!Array.isArray(note.examples)) {
    fail(`${note.slug}: examples must be an array`);
    continue;
  }
  const exampleIds = new Set();
  for (const example of note.examples) {
    const context = `${note.slug}:${example.id ?? 'unknown-demo'}`;
    if (!demoKinds.has(example.kind)) fail(`${context} has unsupported kind ${example.kind}`);
    if (!example.id || exampleIds.has(example.id)) fail(`${context} has duplicate/empty id`);
    exampleIds.add(example.id);
    if (typeof example.section !== 'string' || !example.section) {
      fail(`${context} has invalid section`);
    } else if (!note.sections?.some((section) => section.title === example.section)) {
      fail(`${context} references missing section ${example.section}`);
    }
    assertDeclarative(example.data, context);
  }
}

const neighboursBySlug = new Map(notes.map((note) => [note.slug, new Set()]));
const backlinksBySlug = new Map(notes.map((note) => [note.slug, new Set()]));
for (const edge of edges) {
  neighboursBySlug.get(edge.from)?.add(edge.to);
  neighboursBySlug.get(edge.to)?.add(edge.from);
  backlinksBySlug.get(edge.to)?.add(edge.from);
}

const structural = notes.map((note) => {
  const neighbours = neighboursBySlug.get(note.slug) ?? new Set();
  return {
    note,
    backlinks: backlinksBySlug.get(note.slug)?.size ?? 0,
    neighbors: neighbours.size,
    neighborTypes: new Set(
      [...neighbours].map((slug) => bySlug.get(slug)?.type).filter(Boolean),
    ).size,
  };
});
const maxBacklinks = Math.max(0, ...structural.map((item) => item.backlinks));
const maxNeighbors = Math.max(0, ...structural.map((item) => item.neighbors));
const maxNeighborTypes = Math.max(0, ...structural.map((item) => item.neighborTypes));
const logNormalise = (value, maximum) =>
  maximum === 0 ? 0 : Math.log1p(value) / Math.log1p(maximum);
const normalise = (value, maximum) => (maximum === 0 ? 0 : value / maximum);

for (const item of structural) {
  const expected = {
    score: Math.round(
      100 *
        (0.5 * logNormalise(item.backlinks, maxBacklinks) +
          0.3 * logNormalise(item.neighbors, maxNeighbors) +
          0.2 * normalise(item.neighborTypes, maxNeighborTypes)),
    ),
    backlinks: item.backlinks,
    neighbors: item.neighbors,
    neighborTypes: item.neighborTypes,
  };
  for (const [field, value] of Object.entries(expected)) {
    if (item.note.importance?.[field] !== value) {
      fail(
        `${item.note.slug}: importance.${field} is ${item.note.importance?.[field]}, expected ${value}`,
      );
    }
  }
}

const learningPaths = new Map();
for (const note of notes) {
  const paths = Array.isArray(note.learningPath)
    ? note.learningPath
    : note.learningPath
      ? [note.learningPath]
      : [];
  for (const path of paths) {
    if (!learningPaths.has(path)) learningPaths.set(path, []);
    learningPaths.get(path).push({ slug: note.slug, stage: note.learningStage });
  }
}
for (const [path, members] of learningPaths) {
  const stages = members.map((member) => member.stage);
  if (stages.some((stage) => !Number.isInteger(stage) || stage < 1)) {
    fail(`learning path ${path} has a missing or non-positive integer stage`);
    continue;
  }
  if (new Set(stages).size !== stages.length) {
    fail(`learning path ${path} has duplicate stages`);
  }
  const ordered = [...stages].sort((a, b) => a - b);
  if (ordered.some((stage, index) => stage !== index + 1)) {
    fail(`learning path ${path} stages must be contiguous from 1`);
  }
}

if (failures.length) {
  console.error(`Vault index verification failed (${failures.length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `Vault index verified: ${notes.length} notes, ${edges.length} edges, ` +
      `${learningPaths.size} learning paths`,
  );
}
