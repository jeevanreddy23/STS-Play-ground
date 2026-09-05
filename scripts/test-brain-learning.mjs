import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const source = readFileSync(new URL('../cloudflare_site/brain/learn.js', import.meta.url), 'utf8');
function harness({ saved = null, blocked = false, writeBlocked = false, storage = new Map(saved === null ? [] : [['geoflow-study-v1', saved]]) } = {}) {
  const index = {
    'skills/a': { slug: 'skills/a', title: 'Skill A', type: 'skill', body: '', resolved: [], backlinks: [] },
    'skills/b': { slug: 'skills/b', title: 'Skill B', type: 'skill', body: '', resolved: [], backlinks: [] },
    'methods/c': { slug: 'methods/c', title: 'Method C', type: 'method', body: '', resolved: [], backlinks: [] },
  };
  const context = { VAULT: { index, names: { 'skill a': 'skills/a', 'skill b': 'skills/b', 'method c': 'methods/c' }, notes: Object.values(index) },
    addEventListener() {},
    localStorage: {
      getItem(k) { if (blocked) throw Error('disabled'); return storage.get(k); },
      setItem(k, v) { if (blocked || writeBlocked) throw Error('disabled or full'); storage.set(k, v); },
    },
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  };
  runInNewContext(source + '\nthis.api={saveStudy,markStudy,studyRecord,pathStages,connectionExcerpt,renderConnections,studyToolbar,learningPaths,studyLink,state:()=>studyState,storageOK:()=>studyStorageAvailable};', context);
  return { ...context, storage };
}

test('study marks are explicit, independent, reversible and persisted', () => {
  const h = harness();
  assert.equal(h.api.studyRecord('skills/a').studied, false);
  h.api.markStudy('skills/a', 'studied');
  h.api.markStudy('skills/a', 'revisit');
  assert.equal(h.api.studyRecord('skills/a').studied, true);
  assert.equal(h.api.studyRecord('skills/a').revisit, true);
  const resumed = harness({ saved: h.storage.get('geoflow-study-v1') });
  assert.equal(resumed.api.studyRecord('skills/a').studied, true);
  resumed.api.markStudy('skills/a', 'studied');
  assert.equal(resumed.api.studyRecord('skills/a').studied, false);
  assert.equal(resumed.api.studyRecord('skills/a').revisit, true);
});
test('unknown notes/fields cannot create progress; storage failure is graceful', () => {
  const h = harness({ blocked: true });
  h.api.markStudy('unknown', 'studied');
  h.api.markStudy('skills/a', 'mastered');
  assert.equal(Object.keys(h.api.state().notes).length, 0);
  h.api.markStudy('skills/a', 'studied');
  assert.equal(h.api.studyRecord('skills/a').studied, true);
  assert.equal(h.api.storageOK(), false);
  assert.match(h.api.studyToolbar(h.VAULT.index['skills/a']), /only for this session/);
});
test('stale tabs merge navigation and independent note marks without data loss', () => {
  const storage = new Map();
  const a = harness({ storage }), b = harness({ storage });
  a.api.markStudy('skills/a', 'studied');
  b.api.saveStudy({ last: 'skills/b' });
  assert.equal(JSON.parse(storage.get('geoflow-study-v1')).notes['skills/a'].studied, true);
  b.api.markStudy('skills/a', 'revisit');
  a.api.markStudy('skills/b', 'studied');
  const saved = JSON.parse(storage.get('geoflow-study-v1'));
  assert.deepEqual(saved.notes['skills/a'], { studied: true, revisit: true });
  assert.equal(saved.notes['skills/b'].studied, true);
  assert.equal(saved.last, 'skills/b');
});
test('quota failure preserves session-only changes through navigation and further toggles', () => {
  const h = harness({ writeBlocked: true });
  h.api.markStudy('skills/a', 'studied');
  h.api.saveStudy({ last: 'skills/b' });
  h.api.markStudy('skills/a', 'revisit');
  assert.equal(h.api.studyRecord('skills/a').studied, true);
  assert.equal(h.api.studyRecord('skills/a').revisit, true);
  assert.equal(h.api.state().last, 'skills/b');
  assert.equal(h.api.storageOK(), false);
});
test('pending quota-failed changes do not overwrite untouched persisted flags', () => {
  const storage = new Map([['geoflow-study-v1', '{"notes":{"skills/a":{"studied":false,"revisit":true}}}']]);
  const h = harness({ storage, writeBlocked: true });
  h.api.markStudy('skills/a', 'studied');
  h.api.saveStudy({ last: 'skills/b' });
  assert.equal(h.api.studyRecord('skills/a').studied, true);
  assert.equal(h.api.studyRecord('skills/a').revisit, true);
  storage.set('geoflow-study-v1', '{"notes":{"skills/a":{"studied":false,"revisit":false}}}');
  h.api.saveStudy({ path: 'learning/path-general' });
  assert.equal(h.api.studyRecord('skills/a').revisit, false);
  assert.equal(h.api.studyRecord('skills/a').studied, true);
});
test('corrupt and untrusted saved state is normalized', () => {
  assert.equal(harness({ saved: '{bad' }).api.storageOK(), false);
  const h = harness({ saved: '{"notes":{"__proto__":{"studied":true},"skills/a":{"studied":"yes","revisit":true}},"last":55}' });
  assert.equal(h.api.studyRecord('skills/a').studied, false);
  assert.equal(h.api.state().last, '');
  assert.equal(Object.hasOwn(h.api.state().notes, '__proto__'), false);
});
test('path stages preserve source order and exclude duplicate, non-skill and fenced links', () => {
  const h = harness();
  const stages = h.api.pathStages({ body: '## Start\r\n[[Skill A|a]] and [[Method C]]\r\n## Apply\r\n[[Skill A]]\r\n```md\r\n[[Skill B]]\r\n```\r\n[[Skill B]]' });
  assert.deepEqual(JSON.parse(JSON.stringify(stages)), [{ title: 'Start', slugs: ['skills/a'] }, { title: 'Apply', slugs: ['skills/b'] }]);
});
test('connection context uses actual linking prose and aliases, not code examples', () => {
  const h = harness();
  h.VAULT.index['skills/a'].body = '`Example [[Skill B]]`\n\n```md\n[[Skill B]]\n```\n\nSkill A depends on [[Skill B|the next skill]]\nwhen checking evidence.';
  const result = h.api.connectionExcerpt('skills/a', 'skills/b');
  assert.equal(result.contextual, true);
  assert.equal(result.text, 'Skill A depends on the next skill when checking evidence.');
});
test('listed references are labelled, missing context is not invented and text is escaped', () => {
  const h = harness();
  const a = h.VAULT.index['skills/a'];
  a.body = '- [[Skill B]] <img src=x onerror=alert(1)>';
  a.resolved = [{ slug: 'skills/b' }];
  assert.equal(h.api.connectionExcerpt('skills/a', 'skills/b').contextual, false);
  assert.match(h.api.renderConnections(a), /&lt;img/);
  assert.doesNotMatch(h.api.renderConnections(a), /<img/);
  assert.match(h.api.connectionExcerpt('skills/b', 'skills/a').text, /without an explanatory sentence/);
});
test('excerpts isolate a matching list item instead of unrelated preceding links', () => {
  const h = harness();
  h.VAULT.index['skills/a'].body = '- [[Method C]] unrelated\n- [[Skill B]] explains the next action.';
  const excerpt = h.api.connectionExcerpt('skills/a', 'skills/b');
  assert.equal(excerpt.text, '- Skill B explains the next action.');
  assert.equal(excerpt.contextual, true);
});
test('long paragraph excerpts retain the target link and its surrounding words', () => {
  const h = harness();
  h.VAULT.index['skills/a'].body = 'Earlier context. '.repeat(70) + 'Apply [[Skill B|the next skill]] to test this.';
  const excerpt = h.api.connectionExcerpt('skills/a', 'skills/b');
  assert.match(excerpt.text, /Apply the next skill to test this/);
  assert.ok(excerpt.text.length <= 332);
});
test('live learning paths contain resolvable skills and unique steps', () => {
  const h = harness();
  const vault = JSON.parse(readFileSync(new URL('../cloudflare_site/brain/vault.json', import.meta.url), 'utf8'));
  h.VAULT.notes = vault.notes;
  h.VAULT.index = Object.fromEntries(vault.notes.map(n => [n.slug, n]));
  h.VAULT.names = Object.fromEntries(vault.notes.flatMap(n => [n.title, n.slug, n.slug.split('/').pop(), ...n.aliases].map(s => [s.toLowerCase(), n.slug])));
  const paths = h.api.learningPaths();
  assert.equal(paths.length, 12);
  for (const path of paths) {
    assert.ok(path.stages.length > 0);
    assert.equal(new Set(path.slugs).size, path.slugs.length);
    for (const slug of path.slugs) assert.equal(h.VAULT.index[slug].type, 'skill');
  }
});
