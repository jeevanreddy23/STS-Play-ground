/* Personal study state belongs to this browser. The vault remains portable Markdown. */
const STUDY_KEY = 'geoflow-study-v1';
let studyStorageAvailable = true;
let studyState = { notes: {}, path: '', last: '' };
let pendingStudy = { notes: {} };
function normalizeStudy(saved) {
  const state = { notes: {}, path: '', last: '' };
  if (saved && typeof saved === 'object') {
    state.path = typeof saved.path === 'string' ? saved.path : '';
    state.last = typeof saved.last === 'string' ? saved.last : '';
    for (const [slug, value] of Object.entries(saved.notes || {})) {
      if (value && typeof value === 'object' && !['__proto__', 'constructor', 'prototype'].includes(slug)) {
        state.notes[slug] = { studied: value.studied === true, revisit: value.revisit === true };
      }
    }
  }
  return state;
}
function readStudy() {
  try { return mergeStudy(normalizeStudy(JSON.parse(localStorage.getItem(STUDY_KEY) || 'null')), pendingStudy); }
  catch { studyStorageAvailable = false; return studyState; }
}
studyState = readStudy();

function mergeStudy(latest, patch, sparse = false) {
  const merged = { ...latest, ...patch, notes: { ...latest.notes } };
  for (const [slug, fields] of Object.entries(patch.notes || {})) {
    if (['__proto__', 'constructor', 'prototype'].includes(slug)) continue;
    merged.notes[slug] = { ...(sparse ? {} : { studied: false, revisit: false }), ...latest.notes[slug], ...fields };
  }
  return merged;
}
function saveStudy(patch = {}) {
  // Merge changed fields and preserve unsaved changes if storage is full.
  studyState = mergeStudy(readStudy(), patch);
  try {
    localStorage.setItem(STUDY_KEY, JSON.stringify(studyState));
    studyStorageAvailable = true; pendingStudy = { notes: {} };
  }
  catch { studyStorageAvailable = false; pendingStudy = mergeStudy(pendingStudy, patch, true); }
}
function studyRecord(slug) { return studyState.notes[slug] || { studied: false, revisit: false }; }
function markStudy(slug, field) {
  if (!VAULT.index[slug] || !['studied', 'revisit'].includes(field)) return;
  studyState = readStudy();
  const record = studyRecord(slug);
  saveStudy({ notes: { [slug]: { [field]: !record[field] } } });
}
addEventListener('storage', e => {
  if (e.key !== STUDY_KEY && e.key !== null) return;
  try { studyState = mergeStudy(normalizeStudy(JSON.parse(e.newValue || 'null')), pendingStudy); }
  catch { return; }
  if (typeof VAULT === 'undefined' || !VAULT) return;
  if (view === 'learn' && !query) renderLearn(false, false);
  else if (view === 'note' && current && !query) {
    const toolbar = document.querySelector('.study-tools');
    const focused = document.activeElement?.dataset.study;
    if (toolbar) toolbar.outerHTML = studyToolbar(VAULT.index[current]);
    if (focused) document.querySelector('[data-study="' + focused + '"]')?.focus({ preventScroll: true });
  }
});
function pathStages(note) {
  const stages = [];
  const seen = new Set();
  let stage = null;
  let fence = false;
  for (const line of note.body.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    if (/^##\s/.test(line)) {
      stage = { title: line.replace(/^##\s+/, '').trim(), slugs: [] };
      stages.push(stage);
    }
    if (!stage) continue;
    for (const m of line.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)) {
      const slug = VAULT.names[m[1].trim().toLowerCase()];
      if (slug && VAULT.index[slug]?.type === 'skill' && !seen.has(slug)) {
        seen.add(slug); stage.slugs.push(slug);
      }
    }
  }
  return stages.filter(s => s.slugs.length);
}
function learningPaths() {
  return VAULT.notes.filter(n => n.slug.startsWith('learning/path-')).map(note => {
    const stages = pathStages(note);
    const slugs = stages.flatMap(s => s.slugs);
    return { note, stages, slugs, done: slugs.filter(s => studyRecord(s).studied).length };
  }).filter(p => p.slugs.length);
}
function studyLink(slug, label, className = '') {
  return '<a class="' + className + '" href="#' + encodeURIComponent(slug) + '" data-go="' + esc(slug) + '">' + esc(label || VAULT.index[slug]?.title || slug) + '</a>';
}
function studyToolbar(note) {
  const s = studyRecord(note.slug);
  return '<div class="study-tools" aria-label="Personal study controls">' +
    '<button class="btn" data-study="studied" aria-pressed="' + s.studied + '">' + (s.studied ? '✓ Studied' : 'Mark studied') + '</button>' +
    '<button class="btn" data-study="revisit" aria-pressed="' + s.revisit + '">' + (s.revisit ? '✓ In revisit queue' : 'Revisit later') + '</button>' +
    '<button class="btn" data-learn-home>Learning workspace</button>' +
    '<button class="btn" data-local-graph>Explore connections</button>' +
    '<p class="study-note" role="status">' + (studyStorageAvailable ? 'Your reading marks stay in this browser.' : 'Browser storage is unavailable; marks last only for this session.') + '</p></div>';
}
function connectionExcerpt(from, target) {
  const note = VAULT.index[from];
  if (!note) return { text: '', contextual: false };
  const blocks = note.body.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, '').split(/\n\s*\n|\n(?=\s*(?:[-*]\s|\d+\.\s|\|))/);
  const plain = text => text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t, l) => l || t)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_>#]/g, '').replace(/\s+/g, ' ').trim();
  for (const block of blocks) {
    const prose = block.replace(/`[^`]*`/g, s => ' '.repeat(s.length));
    const match = [...prose.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)]
      .find(m => VAULT.names[m[1].trim().toLowerCase()] === target);
    if (!match) continue;
    const text = plain(block);
    const at = plain(block.slice(0, match.index)).length;
    const start = text.length > 330 ? Math.max(0, at - 80) : 0;
    const contextual = prose.replace(/\[\[[\s\S]*?\]\]/g, '').replace(/<[^>]+>/g, '').replace(/[\s\d.*\-|]/g, '').length > 0;
    return { text: (start ? '…' : '') + text.slice(start, start + 330) + (text.length > start + 330 ? '…' : ''), contextual };
  }
  return { text: 'The source note links here without an explanatory sentence.', contextual: false };
}
function renderConnections(note) {
  const card = (slug, from, to) => {
    const quote = connectionExcerpt(from, to);
    return '<div class="connection-card">' + studyLink(slug) +
      '<small>' + (quote.contextual ? 'Context from the linking note' : 'Listed reference · relationship not explained') +
      '</small><p>' + esc(quote.text) + '</p></div>';
  };
  const section = (title, slugs, incoming) => {
    if (!slugs.length) return '<p class="hint">No ' + title.toLowerCase() + ' recorded.</p>';
    return '<details class="connection-section"' + (slugs.length <= 8 ? ' open' : '') + '><summary>' +
      title + ' (' + slugs.length + ')</summary><div class="connection-grid">' +
      slugs.map(s => card(s, incoming ? s : note.slug, incoming ? note.slug : s)).join('') + '</div></details>';
  };
  return '<section aria-label="Connections with context"><h2>Follow the connections</h2>' +
    '<p class="hint">Read the surrounding words from each linking note to understand the connection.</p>' +
    section('This note links to', note.resolved.map(r => r.slug), false) +
    section('Notes that link here', note.backlinks, true) + '</section>';
}
function renderLearn(navigate = true, focus = true) {
  view = 'learn'; syncViewSeg();
  document.body.classList.add('learning-view');
  if (navigate && hashSlug() !== 'learn') location.hash = 'learn';
  const paths = learningPaths();
  const selected = paths.find(p => p.note.slug === studyState.path);
  const records = Object.entries(studyState.notes).filter(([s]) => VAULT.index[s]);
  const studied = records.filter(([, r]) => r.studied).length;
  const queue = records.filter(([, r]) => r.revisit).map(([s]) => s);
  const last = VAULT.index[studyState.last];
  const storageText = studyStorageAvailable ? 'Progress is saved in this browser. “Studied” records reading activity.' : 'Browser storage is unavailable. Progress will last only for this session.';
  let html = '<div class="learn-shell"><p class="learn-eyebrow">Geo Brain / your learning workspace</p>' +
    '<div class="learn-hero"><div><h2>Build understanding,<br>one connection at a time.</h2>' +
    '<p>Choose a topic, follow a skill through its evidence, and keep track of what you want to revisit.</p></div>' +
    '<div class="learn-actions">' + studyLink('00-index', 'Browse the vault', 'btn') +
    '<a class="btn" href="pso/">Open PSO lab ↗</a></div></div>' +
    '<div class="learn-metrics"><div class="learn-metric"><strong>' + paths.length + '</strong><span>learning paths</span></div>' +
    '<div class="learn-metric"><strong>' + studied + '</strong><span>notes marked studied</span></div>' +
    '<div class="learn-metric"><strong>' + queue.length + '</strong><span>saved to revisit</span></div></div>' +
    '<p class="hint" role="status">' + storageText + '</p>';
  if (last) html += '<div class="learn-banner">Continue where you left off: ' + studyLink(last.slug) + '</div>';

  if (selected) {
    const next = selected.slugs.find(s => studyRecord(s).revisit) || selected.slugs.find(s => !studyRecord(s).studied);
    let number = 0;
    html += '<div class="learn-actions"><button class="btn" data-all-paths>← All topics</button>' +
      studyLink(selected.note.slug, 'Read the original path', 'btn') + '</div>' +
      '<h2 class="learn-section-title">' + esc(selected.note.title.replace(/^Learning path - /, '')) + '</h2>' +
      '<p class="hint">' + selected.done + ' / ' + selected.slugs.length + ' skills marked studied. Existing reading order; you can open any step.</p>' +
      '<div class="learn-columns"><div>' + selected.stages.map((stage, i) => '<details class="learn-stage"' + (i === 0 || stage.slugs.includes(next) ? ' open' : '') +
        '><summary>' + esc(stage.title) + '<span>' + stage.slugs.filter(s => studyRecord(s).studied).length + '/' + stage.slugs.length + '</span></summary>' +
        stage.slugs.map(s => {
          const mark = studyRecord(s);
          return '<div class="learn-step"><span class="step-number">' + String(++number).padStart(2, '0') + '</span>' +
            studyLink(s) + '<span class="learn-status' + (mark.studied ? ' done' : '') + '">' +
            (mark.revisit ? 'Revisit' : mark.studied ? 'Studied' : 'To read') + '</span></div>';
        }).join('') + '</details>').join('') + '</div><aside class="learn-card learn-next">' +
      '<p class="learn-eyebrow">' + (next ? 'Suggested next step' : 'Path reviewed') + '</p>' +
      '<h3>' + (next ? esc(VAULT.index[next].title) : 'All steps marked studied') + '</h3>' +
      '<p>' + (next ? studyRecord(next).revisit ? 'You saved this skill for another look.' : 'The next unmarked skill in this path.' : 'Apply a skill, check your result, and capture anything that changes your understanding.') + '</p>' +
      (next ? studyLink(next, 'Open skill →', 'btn primary') : studyLink('learning/00-learning', 'Continue the learning loop', 'btn')) +
      '</aside></div>';
  } else {
    html += '<h2 class="learn-section-title">Choose a learning path</h2><div class="learn-grid">' +
      paths.map(p => '<section class="learn-card"><h3>' + esc(p.note.title.replace(/^Learning path - /, '')) +
        '</h3><p>' + p.stages.length + ' stages · ' + p.slugs.length + ' linked skills</p>' +
        '<progress class="learn-progress" value="' + p.done + '" max="' + p.slugs.length + '" aria-label="' + esc(p.note.title) + ' study progress"></progress>' +
        '<p>' + p.done + ' of ' + p.slugs.length + ' marked studied</p>' +
        '<button class="btn" data-path="' + esc(p.note.slug) + '">Explore ' + esc(p.note.title.replace(/^Learning path - /, '')) + ' →</button></section>').join('') + '</div>';
  }
  html += '<h2 class="learn-section-title">Your revisit queue</h2>' + (queue.length
    ? '<ul class="learn-list">' + queue.map(s => '<li>' + studyLink(s) + '</li>').join('') + '</ul>'
    : '<p class="hint">Open a note and choose “Revisit later” when you want to return to it. Your choices appear here.</p>') +
    '<div class="learn-banner">' + studyLink('learning/study-a-skill-by-reading-applying-and-revisiting-it', 'How to use this learning loop') +
    ' · ' + studyLink('methods/writing-an-engineering-knowledge-graph', 'Write a connected note') + '</div></div>';
  $('main').innerHTML = html;
  if (focus) {
    $('main').scrollTop = 0;
    focusHeading(selected ? '.learn-section-title' : '.learn-hero h2');
  }
}
function focusHeading(selector) {
  const heading = $('main').querySelector(selector);
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}
