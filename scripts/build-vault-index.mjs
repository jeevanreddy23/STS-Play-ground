#!/usr/bin/env node
/**
 * Deterministic Markdown -> viewer compiler; Node built-ins only.
 *
 *   node scripts/build-vault-index.mjs [--check] [--vault DIR] [--out FILE]
 * Defaults are relative to this repository, NOT the caller's current directory.
 * --check never creates directories/files: validate sources AND compare exact
 * serialized bytes. A normal build also validates everything before writing.
 * Importing this module has no side effects. compileVault() never writes.
 *
 * Declared frontmatter subset (not a general YAML implementation): one top-level
 * mapping; bare scalars, JSON double-quoted strings, YAML single-quoted strings
 * ('' escapes an apostrophe), one-line flow lists, and block scalar lists (with
 * consistent space indentation, including YAML's indentless list form). Blank
 * lines and comments are allowed. Dates stay strings; bare true/false, null/~,
 * and decimal numbers have their JSON types. An empty key is null unless followed
 * by list items; use [] for an empty array. Quote commas in flow-list items
 * and ': ' / ' #' inside strings. Colons without following space are allowed.
 * Nested collections, mappings in lists, anchors, YAML tags, block/multiline
 * scalars, multiline flow lists, duplicate keys and unknown syntax are ERRORS,
 * never silently discarded. UTF-8 BOM and CRLF/LF are normalized before parsing.
 *
 * Source schema: frontmatter, nonempty type and tags:string[] required. title
 * is an optional nonempty string (fallback: H1, then filename); aliases and
 * statuses are optional string[]. status/updated are optional strings/null;
 * source/sources are string|string[]|null; confidence is string|number|null.
 * Other subset-compatible metadata survives under `metadata`. Status vocabulary
 * and engineering confidence are source assertions, not inferred by this tool.
 *
 * Graph: links = unique directed NON-SELF note pairs; linkMentions = every
 * parsed wikilink occurrence outside code/comments, including repeats, self,
 * unresolved and ambiguous mentions. resolvedLinkMentions includes selflinks;
 * selfLinkMentions is explicit. Per-edge linkMentions counts repeats. Backlinks
 * and resolved arrays are unique. No generated/inferred relationships exist.
 * Lookup is NFC/case-insensitive: explicit vault/relative paths take precedence;
 * otherwise title, alias, basename and slug candidates are unioned. Multiple
 * candidates are ambiguous, regardless of traversal order (no last-writer win).
 * Heading/block anchors are removed for note resolution, not anchor-validated.
 */

import { readdir, readFile, writeFile, mkdir, rename, unlink, lstat, realpath } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, posix, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const DEFAULT_VAULT = join(ROOT, 'second-brain');
export const DEFAULT_OUT = join(ROOT, 'cloudflare_site/brain/vault.json');
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const normalize = (s) => s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const nameKey = (s) => s.normalize('NFC').trim().toLowerCase();
const nonempty = (s) => typeof s === 'string' && !!s.trim() && !/[\u0000-\u001f]/.test(s);
const stringList = (v) => Array.isArray(v) && v.every(nonempty);
const excluded = (p) => /^(README|OPEN-IN-OBSIDIAN)\.md$/i.test(basename(p));

function scalar(input) {
  const value = input.trim();
  if (value.startsWith('"')) {
    const quoted = value.match(/^"(?:[^"\\]|\\.)*"/);
    if (!quoted || !/^\s*(?:#.*)?$/.test(value.slice(quoted[0].length))) throw new Error('Invalid double-quoted scalar; use JSON string syntax');
    try { return JSON.parse(quoted[0]); } catch { throw new Error('Invalid JSON string escape'); }
  }
  if (value.startsWith("'")) {
    const quoted = value.match(/^'(?:[^']|'')*'/);
    if (!quoted || !/^\s*(?:#.*)?$/.test(value.slice(quoted[0].length))) throw new Error('Invalid single-quoted scalar');
    return quoted[0].slice(1, -1).replace(/''/g, "'");
  }
  const plain = value.replace(/(?:^|\s+)#.*$/, '').trim();
  if (!plain || /^(?:null|~)$/i.test(plain)) return null;
  if (/^[\[\]{}&*!|>@`%"']|^(?:-|\?|:)(?:\s|$)|:\s|:$/.test(plain)) {
    throw new Error("Unsupported YAML scalar or unquoted ': '; quote the entire value");
  }
  if (/^(true|false)$/i.test(plain)) return plain.toLowerCase() === 'true';
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(plain)) {
    const number = Number(plain);
    if (!Number.isFinite(number)) throw new Error('Non-finite number');
    return number;
  }
  return plain;
}

function flowList(input) {
  const values = [];
  let start = 1, quote = null;
  for (let i = 1; i < input.length; i++) {
    const c = input[i];
    if (quote) {
      if (quote === '"' && c === '\\') { i++; continue; }
      if (quote === "'" && c === "'" && input[i + 1] === "'") { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if ((c === '"' || c === "'") && !input.slice(start, i).trim()) { quote = c; continue; }
    if (c === '#' && /\s/.test(input[i - 1])) throw new Error('A comment cannot precede the closing bracket of a one-line flow list');
    if (c === '[' || c === '{' || c === '}') throw new Error('Nested YAML collections are not supported');
    if (c === ',' || c === ']') {
      const part = input.slice(start, i).trim();
      if (part) values.push(scalar(part));
      else if (c === ',') throw new Error('Empty flow-list item');
      start = i + 1;
      if (c === ']') {
        if (!/^\s*(?:#.*)?$/.test(input.slice(start))) throw new Error('Unexpected content after flow list');
        return values;
      }
    }
  }
  throw new Error('Unclosed flow list or quoted item (flow lists must occupy one line)');
}

/** Returns partial data AND diagnostics; callers must never publish on errors. */
export function parseFrontmatter(raw, path = '<input>') {
  const lines = normalize(raw).split('\n');
  const diagnostics = [];
  const data = Object.create(null), fieldLines = Object.create(null);
  const issue = (line, message) => diagnostics.push({ kind: 'schema', path, line, message });
  if (!/^---[ \t]*$/.test(lines[0])) {
    issue(1, 'Missing opening frontmatter delimiter');
    return { data, body: lines.join('\n'), bodyLine: 1, fieldLines, diagnostics };
  }
  const end = lines.findIndex((line, i) => i > 0 && /^---[ \t]*$/.test(line));
  if (end < 0) {
    issue(1, 'Unclosed frontmatter block');
    return { data, body: '', bodyLine: lines.length + 1, fieldLines, diagnostics };
  }
  let active = null;
  for (let i = 1; i < end; i++) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const item = line.match(/^( *)-\s+(.*)$/);
    if (item) {
      if (!active || !active.list) { issue(i + 1, 'List item without an empty list key'); continue; }
      if (active.indent !== null && active.indent !== item[1].length) {
        issue(i + 1, 'Inconsistent block-list indentation'); continue;
      }
      active.indent = item[1].length;
      if (data[active.key] === null) data[active.key] = [];
      try { data[active.key].push(scalar(item[2])); } catch (error) { issue(i + 1, error.message); }
      continue;
    }
    const field = line.match(/^([A-Za-z_][\w.-]*):(?:[ \t]+(.*))?$/);
    active = null;
    if (!field) { issue(i + 1, 'Unsupported YAML syntax (expected a top-level key: value or scalar list item)'); continue; }
    const [, key, input = ''] = field;
    if (Object.hasOwn(fieldLines, key)) { issue(i + 1, `Duplicate frontmatter key: ${key}`); continue; }
    fieldLines[key] = i + 1;
    if (!input.trim() || /^\s*#/.test(input)) {
      data[key] = null;
      active = { key, list: true, indent: null };
      continue;
    }
    try { data[key] = input.trimStart().startsWith('[') ? flowList(input.trim()) : scalar(input); }
    catch (error) { issue(i + 1, `${key}: ${error.message}`); }
  }
  return { data, body: lines.slice(end + 1).join('\n'), bodyLine: end + 2, fieldLines, diagnostics };
}

export function validateMetadata(data, path = '<input>', fieldLines = {}) {
  const diagnostics = [];
  const issue = (key, rule) => diagnostics.push({ kind: 'schema', path, line: fieldLines[key] ?? 1, message: `${key}: expected ${rule}` });
  if (!nonempty(data.type)) issue('type', 'a nonempty string');
  if (!stringList(data.tags)) issue('tags', 'an array of nonempty strings');
  if (Object.hasOwn(data, 'title') && !nonempty(data.title)) issue('title', 'a nonempty string');
  for (const key of ['aliases', 'statuses']) if (Object.hasOwn(data, key) && !stringList(data[key])) issue(key, 'an array of nonempty strings');
  for (const key of ['status', 'updated']) if (data[key] != null && !nonempty(data[key])) issue(key, 'a string or null');
  for (const key of ['source', 'sources']) if (data[key] != null && !nonempty(data[key]) && !stringList(data[key])) issue(key, 'a string, string array, or null');
  if (data.confidence != null && !nonempty(data.confidence) && !(typeof data.confidence === 'number' && Number.isFinite(data.confidence))) issue('confidence', 'a string, finite number, or null');
  return diagnostics;
}

const mask = (s) => s.replace(/[^\n]/g, ' ');
function escapedAt(text, offset) {
  let count = 0;
  while (offset > 0 && text[--offset] === '\\') count++;
  return count % 2 === 1;
}

/** Masks (rather than deletes) code/comments to retain original source offsets. */
export function stripFences(body) {
  let fence = null;
  let clean = body.split('\n').map((line) => {
    // Also recognize fenced examples nested in a Markdown blockquote.
    const content = line.replace(/^(?: {0,3}>[ \t]?)+/, '');
    const run = content.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (run && run[1][0] === fence.char && run[1].length >= fence.length && !run[2].trim()) fence = null;
      return mask(line);
    }
    if (run && !(run[1][0] === '`' && run[2].includes('`'))) {
      fence = { char: run[1][0], length: run[1].length };
      return mask(line);
    }
    return line;
  }).join('\n');
  // Match exact backtick run lengths; multiline code spans are legal Markdown.
  const spans = /`+/g;
  let opening;
  while ((opening = spans.exec(clean))) {
    if (escapedAt(clean, opening.index)) continue;
    const closingRuns = /`+/g;
    closingRuns.lastIndex = spans.lastIndex;
    let closing;
    while ((closing = closingRuns.exec(clean))) {
      if (/\n\s*\n/.test(clean.slice(spans.lastIndex, closing.index))) break;
      if (closing[0].length !== opening[0].length) continue;
      const end = closingRuns.lastIndex;
      clean = clean.slice(0, opening.index) + mask(clean.slice(opening.index, end)) + clean.slice(end);
      spans.lastIndex = end;
      break;
    }
  }
  return clean.replace(/<!--[\s\S]*?(?:-->|$)/g, mask);
}

/** bodyLine lets diagnostics refer to the original Markdown file, not the body. */
export function extractLinks(body, { bodyLine = 1 } = {}) {
  const clean = stripFences(body);
  const links = [];
  const re = /\[\[([^\[\]]+?)\]\]/g;
  let match;
  while ((match = re.exec(clean))) {
    if (escapedAt(clean, match.index)) continue;
    const pipe = match[1].indexOf('|');
    const destination = (pipe < 0 ? match[1] : match[1].slice(0, pipe)).trim();
    const hash = destination.indexOf('#');
    const target = (hash < 0 ? destination : destination.slice(0, hash)).trim();
    const fragment = hash < 0 ? null : destination.slice(hash + 1).trim();
    const label = (pipe < 0 ? destination : match[1].slice(pipe + 1)).trim().replace(/\s+/g, ' ');
    links.push({ target, label, fragment, offset: match.index, end: re.lastIndex,
      line: bodyLine + body.slice(0, match.index).split('\n').length - 1 });
  }
  return links;
}

export function extractInlineTags(body) {
  const tags = new Set();
  for (const match of stripFences(body).matchAll(/(^|\s)#([\p{L}\p{N}_][\p{L}\p{N}_/-]*)/gu)) {
    if (/[\p{L}_-]/u.test(match[2])) tags.add(match[2].toLowerCase());
  }
  return [...tags].sort(compare);
}

export function plainText(body) {
  let clean = stripFences(body);
  for (const link of extractLinks(body).reverse()) clean = clean.slice(0, link.offset) + link.label + clean.slice(link.end);
  return clean.replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#*_>`|]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function createResolver(notes) {
  const names = new Map(), paths = new Map();
  const add = (map, name, slug) => {
    const key = nameKey(name);
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(slug);
  };
  for (const n of notes) {
    add(paths, n.slug, n.slug);
    for (const name of [n.title, n.slug, posix.basename(n.slug), ...n.aliases]) add(names, name, n.slug);
  }
  return (target, sourceSlug) => {
    if (!target) return { kind: 'resolved', slug: sourceSlug }; // [[#heading]]
    const normalized = target.replace(/\\/g, '/').replace(/\.md$/i, '');
    let candidates;
    if (/^\.\.?\//.test(normalized)) {
      candidates = paths.get(nameKey(posix.normalize(posix.join(posix.dirname(sourceSlug), normalized))));
    } else if (normalized.includes('/')) {
      candidates = paths.get(nameKey(posix.normalize(normalized.replace(/^\//, ''))));
      if (!candidates?.size) candidates = names.get(nameKey(target)); // e.g. AS/NZS title
    } else if (/\.md$/i.test(target)) candidates = paths.get(nameKey(normalized));
    else candidates = names.get(nameKey(target));
    const found = [...(candidates ?? [])].sort(compare);
    if (found.length === 1) return { kind: 'resolved', slug: found[0] };
    return found.length ? { kind: 'ambiguous', candidates: found } : { kind: 'unresolved' };
  };
}

export async function walkVault(dir) {
  const files = [];
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => compare(a.name, b.name))) {
    const full = join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Symlinks are not supported in the vault: ${full}`);
    if (entry.isDirectory() && !entry.name.startsWith('.')) files.push(...await walkVault(full));
    else if (entry.isFile() && extname(entry.name).toLowerCase() === '.md' && !excluded(full)) files.push(full);
  }
  return files;
}

/** In-memory diagnostics even for invalid sources; index is publishable iff valid. */
export async function compileVault({ vaultDir = DEFAULT_VAULT, vaultName = basename(resolve(vaultDir)) } = {}) {
  const notes = [], diagnostics = [], noteLinks = new Map();
  for (const file of await walkVault(vaultDir)) {
    const path = relative(vaultDir, file).split(sep).join('/');
    const slug = path.replace(/\.md$/i, '');
    const parsed = parseFrontmatter(await readFile(file, 'utf8'), path);
    const { data, body, bodyLine } = parsed;
    diagnostics.push(...parsed.diagnostics, ...validateMetadata(data, path, parsed.fieldLines));
    const title = nonempty(data.title) ? data.title : (stripFences(body).match(/^#\s+(.+)$/m)?.[1].trim() ?? posix.basename(slug));
    const metadata = Object.fromEntries(Object.keys(data).sort(compare).map((key) => [key, data[key]]));
    notes.push({ slug, path, title, type: nonempty(data.type) ? data.type : 'note',
      tags: [...new Set([...(stringList(data.tags) ? data.tags : []), ...extractInlineTags(body)])].sort(compare),
      aliases: [...new Set(stringList(data.aliases) ? data.aliases : [])].sort(compare),
      updated: data.updated ?? null, status: data.status ?? null,
      source: data.source ?? null, confidence: data.confidence ?? null,
      ...(data.statuses === undefined ? {} : { statuses: data.statuses }),
      ...(data.sources === undefined ? {} : { sources: data.sources }),
      metadata, body, text: plainText(body), resolved: [], backlinks: [], linkMentions: 0 });
    noteLinks.set(slug, extractLinks(body, { bodyLine }));
  }
  if (!notes.length) diagnostics.push({ kind: 'schema', path: '.', line: 1, message: 'Vault has no publishable Markdown notes' });
  notes.sort((a, b) => compare(a.slug, b.slug));
  const bySlug = new Map(notes.map((n) => [n.slug, n]));
  const canonicalPaths = new Map();
  for (const n of notes) {
    const key = nameKey(n.slug);
    if (canonicalPaths.has(key)) diagnostics.push({ kind: 'schema', path: n.path, line: 1, message: `Case/Unicode-colliding path: ${canonicalPaths.get(key)}` });
    canonicalPaths.set(key, n.path);
  }
  const resolveLink = createResolver(notes);
  const unresolved = [], ambiguous = [];
  let linkMentions = 0, resolvedLinkMentions = 0, selfLinkMentions = 0;
  for (const note of notes) {
    const edges = new Map();
    for (const link of noteLinks.get(note.slug)) {
      linkMentions++; note.linkMentions++;
      const resolution = link.target || link.fragment !== null ? resolveLink(link.target, note.slug) : { kind: 'unresolved' };
      if (resolution.kind !== 'resolved') {
        const record = { from: note.slug, target: link.target, line: link.line,
          ...(resolution.candidates ? { candidates: resolution.candidates } : {}) };
        (resolution.kind === 'ambiguous' ? ambiguous : unresolved).push(record);
        diagnostics.push({ kind: resolution.kind, path: note.path, line: link.line,
          message: `[[${link.target}]]${resolution.candidates ? ` matches: ${resolution.candidates.join(', ')}` : ' has no published target'}` });
        continue;
      }
      resolvedLinkMentions++;
      if (resolution.slug === note.slug) { selfLinkMentions++; continue; }
      if (edges.has(resolution.slug)) { edges.get(resolution.slug).linkMentions++; continue; }
      edges.set(resolution.slug, { slug: resolution.slug, label: link.label, linkMentions: 1,
        // Bounded authored source window (whitespace folded), not inference.
        // Never duplicate a whole 300-link MOC paragraph on every edge.
        context: note.body.slice(Math.max(0, link.offset - 120), link.end + 200).trim().replace(/\s+/g, ' '),
        line: link.line });
    }
    note.resolved = [...edges.values()].sort((a, b) => compare(a.slug, b.slug));
    for (const edge of note.resolved) bySlug.get(edge.slug).backlinks.push(note.slug);
  }
  const tagCounts = new Map();
  for (const note of notes) {
    note.backlinks.sort(compare);
    for (const tag of note.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }
  const tags = [...tagCounts].sort((a, b) => b[1] - a[1] || compare(a[0], b[0])).map(([tag, count]) => ({ tag, count }));
  diagnostics.sort((a, b) => compare(a.path, b.path) || a.line - b.line || compare(a.message, b.message));
  const index = { generated: null, vault: vaultName,
    counts: { notes: notes.length, links: notes.reduce((sum, n) => sum + n.resolved.length, 0), tags: tags.length,
      linkMentions, resolvedLinkMentions, selfLinkMentions, unresolved: unresolved.length, ambiguous: ambiguous.length },
    tags, unresolved, ambiguous, notes };
  return { index, diagnostics, valid: diagnostics.length === 0 };
}

export function serializeIndex(index) { return JSON.stringify(index, null, 1) + '\n'; }

async function validateOutputPath(vaultDir, outputPath) {
  const vault = await realpath(vaultDir);
  const output = resolve(outputPath);
  let parent = dirname(output), tail = basename(output);
  while (true) {
    try { parent = await realpath(parent); break; }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      tail = join(basename(parent), tail);
      const next = dirname(parent);
      if (next === parent) throw error;
      parent = next;
    }
  }
  const target = join(parent, tail), rel = relative(vault, target);
  if (!rel || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))) throw new Error('Output must be outside the source vault');
  if (extname(target).toLowerCase() !== '.json') throw new Error('Output must be a .json file');
  try { if (!(await lstat(output)).isFile()) throw new Error('Output must be a regular file, not a symlink/directory'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

/** Atomic replacement after validation; never truncate an existing artifact. */
async function writeArtifact(path, serialized) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  let created = false;
  try {
    await writeFile(temporary, serialized, { flag: 'wx' });
    created = true;
    await rename(temporary, path);
  } finally {
    if (created) await unlink(temporary).catch((error) => { if (error.code !== 'ENOENT') throw error; });
  }
}

export async function main(argv = process.argv.slice(2), { log = console.log, error = console.error } = {}) {
  try {
    let check = false, vaultDir = DEFAULT_VAULT, outputPath = DEFAULT_OUT;
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i];
      if (arg === '--check') check = true;
      else if (arg === '--help' || arg === '-h') { log('Usage: node scripts/build-vault-index.mjs [--check] [--vault DIR] [--out FILE]'); return 0; }
      else if (arg === '--vault' || arg === '--out') {
        if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw new Error(`${arg} requires a path`);
        if (arg === '--vault') vaultDir = resolve(argv[++i]); else outputPath = resolve(argv[++i]);
      } else throw new Error(`Unknown argument: ${arg}`);
    }
    await validateOutputPath(vaultDir, outputPath);
    const { index, diagnostics, valid } = await compileVault({ vaultDir });
    const c = index.counts;
    log(`${valid ? '' : 'INVALID SOURCE (diagnostic counts only): '}${c.notes} notes, ${c.links} unique directed links, ${c.linkMentions} link mentions, ${c.tags} tags, ${c.selfLinkMentions} self mentions, ${c.unresolved} unresolved, ${c.ambiguous} ambiguous`);
    for (const d of diagnostics) error(`${d.path}:${d.line} [${d.kind}] ${d.message}`);
    const expected = serializeIndex(index);
    if (check) {
      let actual;
      try { actual = await readFile(outputPath, 'utf8'); }
      catch (err) { if (err.code !== 'ENOENT') throw err; }
      if (actual !== expected) {
        error(`${actual === undefined ? 'Missing' : 'Stale'} artifact: ${outputPath}${valid ? '' : ' (sources must be repaired before rebuilding)'}. No files changed.`);
        return 1;
      }
      if (!valid) return 1;
      log('Check passed: sources valid; artifact matches byte-for-byte. No files changed.');
    } else {
      if (!valid) { error('Build refused: source validation failed. Artifact untouched.'); return 1; }
      await writeArtifact(outputPath, expected);
      log(`Built ${outputPath}`);
    }
    return valid ? 0 : 1;
  } catch (err) { error(err.message); return 1; }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
