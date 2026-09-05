#!/usr/bin/env node
/** Run: node --test scripts/test-vault-index.mjs (or node scripts/test-vault-index.mjs).
 * No dependencies/network. Fixtures live ONLY in scripts/lib/.vault-index-test-*
 * and are removed afterward. Never builds the production vault.json.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, readdir, rm, stat } from 'node:fs/promises';
import { join, dirname, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { parseFrontmatter, validateMetadata, stripFences, extractLinks, extractInlineTags,
  plainText, createResolver, compileVault, serializeIndex, main } from './build-vault-index.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const BUILDER = join(HERE, 'build-vault-index.mjs');
const FORWARDER = join(HERE, 'augment-vault-with-swarm.mjs');
const quiet = { log() {}, error() {} };
const note = (title, body = '', extra = '') => `---\ntitle: ${JSON.stringify(title)}\ntype: note\ntags: [one]\n${extra}---\n${body}\n`;

async function fixture(t, files = {}) {
  const parent = join(HERE, 'lib');
  await mkdir(parent, { recursive: true });
  const root = await mkdtemp(join(parent, '.vault-index-test-'));
  const vaultDir = join(root, 'vault');
  await mkdir(vaultDir);
  t.after(async () => {
    const rel = relative(parent, resolve(root));
    assert.ok(rel.startsWith('.vault-index-test-') && !rel.includes(sep) && !isAbsolute(rel));
    await rm(root, { recursive: true, force: true });
  });
  for (const [path, raw] of Object.entries(files)) {
    await mkdir(dirname(join(vaultDir, path)), { recursive: true });
    await writeFile(join(vaultDir, path), raw);
  }
  return { root, vaultDir, out: join(root, 'output', 'vault.json') };
}

async function snapshot(root) {
  const entries = [];
  for (const entry of (await readdir(root, { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const path = join(root, entry.name), info = await stat(path);
    entries.push([path, info.mtimeMs, info.size, entry.isDirectory() ? null : createHash('sha256').update(await readFile(path)).digest('hex')]);
    if (entry.isDirectory()) entries.push(...await snapshot(path));
  }
  return entries;
}

test('BOM, LF/CRLF and JSON-quoted titles decode identically', () => {
  const title = 'Title: "quoted", C:\\core, \u03b1';
  const lf = note(title, '# Heading\n[[Target|a label]]', 'aliases: ["alias: with, commas", "A\\\\B"]\nupdated: 2026-09-05\n');
  const parsed = parseFrontmatter(lf);
  assert.deepEqual(parsed, parseFrontmatter('\uFEFF' + lf.replace(/\n/g, '\r\n')));
  assert.deepEqual(parsed.diagnostics, []);
  assert.equal(parsed.data.title, title);
  assert.deepEqual(parsed.data.tags, ['one']);
  assert.equal(parsed.data.updated, '2026-09-05');
  assert.deepEqual(parsed.data.aliases, ['alias: with, commas', 'A\\B']);
});

test('quoted commas, colons, hashes and apostrophes in inline/block arrays', () => {
  const fm = parseFrontmatter(`---\ntype: note\ntags: ['rock, soil', "AS 1726:2017", "a: b", '#literal', O'Brien]\naliases: # block list\n  - 'It''s quoted: a, b'\n  - ${JSON.stringify('one "two"')} # comment\n  - AS/NZS 1170.2:2011\nsource: 'document #1: page, figure'\nstatus: seed\nconfidence: 0.7\nreviewed: false\nempty: null\n---\nBody`);
  assert.deepEqual(fm.diagnostics, []);
  assert.deepEqual(fm.data.tags, ['rock, soil', 'AS 1726:2017', 'a: b', '#literal', "O'Brien"]);
  assert.deepEqual(fm.data.aliases, ["It's quoted: a, b", 'one "two"', 'AS/NZS 1170.2:2011']);
  assert.equal(fm.data.source, 'document #1: page, figure');
  assert.equal(fm.data.confidence, 0.7);
  assert.equal(fm.data.reviewed, false);
  assert.equal(fm.data.empty, null);
  assert.deepEqual(validateMetadata(fm.data), []);
});

test('indentless lists, empty arrays and trailing commas are supported', () => {
  const fm = parseFrontmatter('---\ntype: note\ntags:\n- alpha\n- beta\naliases: []\nstatuses: [seed, growing,]\n---');
  assert.deepEqual(fm.diagnostics, []);
  assert.deepEqual(fm.data.tags, ['alpha', 'beta']);
  assert.deepEqual(fm.data.statuses, ['seed', 'growing']);
  assert.deepEqual(validateMetadata(fm.data), []);
});

test('malformed/unsupported YAML cannot silently pass', async (t) => {
  for (const bad of ['title: unquoted: colon', 'aliases: [a: b]', 'aliases: ["a",, b]',
    'aliases: [unterminated', 'title: "bad\\q"', 'title: "no end', "title: 'no end",
    'title: "fine" junk', 'tags: [one]\ntags: [two]', 'source: {a: b}',
    'source: &anchor value', 'source: *anchor', 'title: >', 'title: |',
    'nested:\n  key: value', 'aliases:\n  - ok\n    - nested',
    'tags: [ok # comment, hidden]', 'garbage without a key']) {
    await t.test(bad, () => assert.ok(parseFrontmatter(`---\n${bad}\n---\n`).diagnostics.length));
  }
  assert.ok(parseFrontmatter('# No frontmatter').diagnostics.length);
  assert.ok(parseFrontmatter('---\ntitle: Unclosed').diagnostics.length);
});

test('schema enforces arrays and preserves typed optional metadata', () => {
  for (const data of [{}, { type: [], tags: [] }, { type: 'note', tags: 'one' },
    { type: 'note', tags: [true] }, { type: 'note', tags: [], aliases: 'Alias' },
    { type: 'note', tags: [], title: false }, { type: 'note', tags: [], status: [] },
    { type: 'note', tags: [], source: 5 }, { type: 'note', tags: [], confidence: false }]) {
    assert.ok(validateMetadata(data).length, JSON.stringify(data));
  }
  assert.deepEqual(validateMetadata({ type: 'note', tags: [], aliases: [], status: null, source: ['one', 'two'], confidence: 'high' }), []);
});

test('empty mapping values are null, not invented empty lists', () => {
  const fm = parseFrontmatter('---\ntype: note\ntags:\naliases: []\nsource: # not specified\n---\n');
  assert.deepEqual(fm.diagnostics, []);
  assert.equal(fm.data.tags, null);
  assert.equal(fm.data.source, null);
  assert.deepEqual(fm.data.aliases, []);
  assert.ok(validateMetadata(fm.data).some((d) => d.message.startsWith('tags:')));
});

test('multiline wikilink labels, anchors, escaped openers and embeds', () => {
  const links = extractLinks('[[Target#Heading|label\ncontinued]]\n![[Other.md#^block]]\n[[#Local]]\n\\[[escaped]]', { bodyLine: 10 });
  assert.deepEqual(links.map(({ target, label, fragment, line }) => ({ target, label, fragment, line })), [
    { target: 'Target', label: 'label continued', fragment: 'Heading', line: 10 },
    { target: 'Other.md', label: 'Other.md#^block', fragment: '^block', line: 12 },
    { target: '', label: '#Local', fragment: 'Local', line: 13 },
  ]);
});

test('backtick/tilde fences, longer delimiters and inline code exclude examples', () => {
  const body = [
    '[[Real]] #visible', '```md', '[[Fake1]] #fake', '```',
    '~~~~', '[[Fake2]]', '~~~', '[[Fake3]]', '~~~~',
    '````', '```', '[[Fake4]]', '````',
    '`[[Fake5]]` and `` a ` [[Fake6]] `` and `multi', '[[Fake7]]`',
    '> ```', '> [[Fake8]]', '> ```', '<!-- [[Fake9]] -->',
    '[[Final]]', '``` unclosed', '[[Fake10]]',
  ].join('\n');
  assert.deepEqual(extractLinks(body).map((l) => l.target), ['Real', 'Final']);
  assert.deepEqual(extractInlineTags(body), ['visible']);
  assert.equal(stripFences(body).length, body.length);
  assert.equal(stripFences(body).split('\n').length, body.split('\n').length);
});

test('unmatched inline ticks do not swallow later paragraphs', () => {
  assert.deepEqual(extractLinks('a `literal [[One]]\n\n[[Two]] later `').map((l) => l.target), ['One', 'Two']);
  assert.deepEqual(extractLinks('a \\` [[One]]').map((l) => l.target), ['One']);
});

test('plain search text uses wikilink display text once, not target+label', () => {
  assert.equal(plainText('[[Hidden target|Visible\nwords]] and `ignore` [[Plain]]'), 'Visible words and Plain');
});

test('resolver supports titles, aliases, paths, extensions and normalization', () => {
  const resolveLink = createResolver([
    { slug: 'folder/file', title: 'Human title', aliases: ['Alias', 'ALIAS', 'Human title'] },
    { slug: 'standards/a', title: 'AS/NZS 1170.2:2011', aliases: ['Caf\u00e9'] },
  ]);
  for (const target of ['human TITLE', 'alias', 'file', 'folder/file', 'folder/file.md', '../folder/file', './file.md']) {
    assert.deepEqual(resolveLink(target, 'folder/source'), { kind: 'resolved', slug: 'folder/file' }, target);
  }
  assert.equal(resolveLink('AS/NZS 1170.2:2011', 'x').slug, 'standards/a');
  assert.equal(resolveLink('Cafe\u0301', 'x').slug, 'standards/a');
  assert.deepEqual(resolveLink('unknown', 'x'), { kind: 'unresolved' });
});

test('duplicate title/alias/basename resolution is deterministic, never last-writer wins', () => {
  const notes = [
    { slug: 'a/same', title: 'Shared title', aliases: ['Alias', 'same'] },
    { slug: 'b/same', title: 'Other', aliases: ['Shared title', 'Alias'] },
  ];
  for (const order of [notes, [...notes].reverse()]) {
    const lookup = createResolver(order);
    for (const key of ['shared TITLE', 'Alias', 'same']) assert.deepEqual(lookup(key, 'origin'), { kind: 'ambiguous', candidates: ['a/same', 'b/same'] });
    assert.deepEqual(lookup('a/same', 'origin'), { kind: 'resolved', slug: 'a/same' });
    assert.deepEqual(lookup('../b/same.md', 'a/source'), { kind: 'resolved', slug: 'b/same' });
  }
});

test('unique directed edges, repeated mentions, selflinks, metadata and context', async (t) => {
  const f = await fixture(t, {
    'a.md': note('Alpha', 'Uses [[Beta|the original\nprose]]. Again [[Bee]].\n[[Alpha]] and [[#Heading]].', 'status: growing\nsource: ["Book: p. 3", local]\nconfidence: high\naliases: [Alpha]\n'),
    'b.md': note('Beta', 'Back to [[Alpha]].', 'aliases: [Bee]\nconfidence: 0.8\ncustom: true\n'),
    'README.md': '[[Ignored]]', 'OPEN-IN-OBSIDIAN.md': 'not frontmatter',
  });
  const result = await compileVault(f);
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.valid, true);
  assert.deepEqual(result.index.counts, { notes: 2, links: 2, tags: 1, linkMentions: 5, resolvedLinkMentions: 5, selfLinkMentions: 2, unresolved: 0, ambiguous: 0 });
  const [a, b] = result.index.notes;
  assert.equal(a.resolved.length, 1);
  assert.equal(a.resolved[0].linkMentions, 2);
  assert.equal(a.resolved[0].label, 'the original prose');
  assert.ok(a.resolved[0].context.startsWith('Uses [['));
  assert.deepEqual(a.backlinks, ['b']);
  assert.equal(a.status, 'growing');
  assert.deepEqual(a.source, ['Book: p. 3', 'local']);
  assert.equal(a.confidence, 'high');
  assert.equal(b.confidence, 0.8);
  assert.equal(b.metadata.custom, true);
  assert.equal(serializeIndex(result.index), serializeIndex((await compileVault(f)).index));
});

test('H1 and filename fallbacks do not lose the viewer fields', async (t) => {
  const f = await fixture(t, { 'first.md': '---\ntype: note\ntags: []\n---\n# From heading\n', 'second.md': '---\ntype: note\ntags: []\n---\nText\n' });
  const { index, valid } = await compileVault(f);
  assert.ok(valid);
  assert.deepEqual(index.notes.map((n) => n.title), ['From heading', 'second']);
  for (const n of index.notes) for (const key of ['slug', 'path', 'title', 'type', 'tags', 'aliases', 'updated', 'body', 'text', 'resolved', 'backlinks']) assert.ok(Object.hasOwn(n, key));
});

test('unresolved and ambiguous diagnostics have original file/line evidence', async (t) => {
  const f = await fixture(t, { 'a.md': note('Alpha', '[[Shared]]\n[[Missing]]'), 'b.md': note('Shared'), 'c.md': note('Shared') });
  const result = await compileVault(f);
  assert.equal(result.valid, false);
  assert.equal(result.index.counts.ambiguous, 1);
  assert.equal(result.index.counts.unresolved, 1);
  assert.deepEqual(result.index.ambiguous[0], { from: 'a', target: 'Shared', line: 6, candidates: ['b', 'c'] });
  assert.deepEqual(result.diagnostics.map((d) => [d.kind, d.path, d.line]), [['ambiguous', 'a.md', 6], ['unresolved', 'a.md', 7]]);
});

test('--check is non-destructive for missing, matching and stale artifacts', async (t) => {
  const f = await fixture(t, { 'a.md': note('Alpha', 'A valid note.') });
  const args = ['--vault', f.vaultDir, '--out', f.out];
  let before = await snapshot(f.root);
  assert.equal(await main([...args, '--check'], quiet), 1);
  assert.deepEqual(await snapshot(f.root), before); // no output directory even
  assert.equal(await main(args, quiet), 0);
  before = await snapshot(f.root);
  assert.equal(await main([...args, '--check'], quiet), 0);
  assert.deepEqual(await snapshot(f.root), before);
  await writeFile(f.out, (await readFile(f.out, 'utf8')) + '\n'); // exact bytes matter
  before = await snapshot(f.root);
  assert.equal(await main([...args, '--check'], quiet), 1);
  assert.deepEqual(await snapshot(f.root), before);
});

test('normal builds and checks refuse invalid sources before modifying any output', async (t) => {
  for (const invalid of [note('Alpha', '[[Missing]]'), '---\ntitle: Bad: title\ntype: note\ntags: []\n---\n# Bad: title\n', note('Alpha', '', 'aliases: scalar\n')]) {
    const f = await fixture(t, { 'a.md': invalid });
    const args = ['--vault', f.vaultDir, '--out', f.out];
    let before = await snapshot(f.root);
    assert.equal(await main(args, quiet), 1);
    assert.deepEqual(await snapshot(f.root), before);
    await mkdir(dirname(f.out));
    await writeFile(f.out, 'DO NOT OVERWRITE\n');
    before = await snapshot(f.root);
    assert.equal(await main(args, quiet), 1);
    assert.equal(await main([...args, '--check'], quiet), 1);
    assert.deepEqual(await snapshot(f.root), before);
  }
});

test('ambiguous links block normal writes, even with an existing artifact', async (t) => {
  const f = await fixture(t, { 'a.md': note('Origin', '[[Duplicate]]'), 'b.md': note('Duplicate'), 'c.md': note('Duplicate') });
  await mkdir(dirname(f.out)); await writeFile(f.out, 'preserve');
  const before = await snapshot(f.root);
  assert.equal(await main(['--vault', f.vaultDir, '--out', f.out], quiet), 1);
  assert.deepEqual(await snapshot(f.root), before);
});

test('output cannot overwrite a source file or enter the vault', async (t) => {
  const f = await fixture(t, { 'a.md': note('Alpha') });
  const before = await snapshot(f.root);
  for (const out of [join(f.vaultDir, 'a.md'), join(f.vaultDir, 'new.json'), join(f.root, 'new.md')]) {
    assert.equal(await main(['--vault', f.vaultDir, '--out', out], quiet), 1);
  }
  assert.deepEqual(await snapshot(f.root), before);
});

test('an empty vault cannot replace a published artifact', async (t) => {
  const f = await fixture(t, { 'README.md': 'Documentation only' });
  const before = await snapshot(f.root);
  assert.equal(await main(['--vault', f.vaultDir, '--out', f.out], quiet), 1);
  assert.deepEqual(await snapshot(f.root), before);
});

test('CLI works from another cwd; forwarder shares bytes, validation and exit status', async (t) => {
  const f = await fixture(t, { 'a.md': note('Alpha') });
  const args = ['--vault', f.vaultDir, '--out', f.out];
  const run = (script, extra = []) => spawnSync(process.execPath, [script, ...args, ...extra], { cwd: f.root, encoding: 'utf8' });
  let result = run(BUILDER);
  assert.equal(result.status, 0, result.stderr);
  const bytes = await readFile(f.out, 'utf8');
  result = run(FORWARDER);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(await readFile(f.out, 'utf8'), bytes);
  const before = await snapshot(f.root);
  assert.equal(run(FORWARDER, ['--check']).status, 0);
  assert.deepEqual(await snapshot(f.root), before);
  await writeFile(join(f.vaultDir, 'a.md'), note('Alpha', '[[Missing]]'));
  assert.equal(run(FORWARDER, ['--check']).status, 1);
  assert.equal(run(FORWARDER).status, 1);
  assert.equal(await readFile(f.out, 'utf8'), bytes);
});

test('importing either entry point is side-effect free', async (t) => {
  const f = await fixture(t);
  const before = await snapshot(f.root);
  const code = `await import(${JSON.stringify(new URL('./build-vault-index.mjs', import.meta.url).href)}); await import(${JSON.stringify(new URL('./augment-vault-with-swarm.mjs', import.meta.url).href)});`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: f.root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
  assert.deepEqual(await snapshot(f.root), before);
});
