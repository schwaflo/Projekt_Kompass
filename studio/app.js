import { steps, summary, tasks } from './guide.js';
import { library, axes, advice, recommend, evaluate } from './library.js';
import { graphic, esc as e } from './graphic.js';
const paths = {
  compass: 'M12 2a10 10 0 1 0 .01 0M16 7l-2.5 6.5L7 17l3.5-7Z',
  chart: 'M3 19V5M3 19h18M6 14l5-6 4 4 6-8',
  book: 'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 5v15',
  bulb: 'M9 18h6M10 21h4M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7Z',
  doc: 'M5 3h10l4 4v14H5ZM9 11h6M9 15h6',
  add: 'M12 5v14M5 12h14',
  right: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  panel: 'M3 4h18v16H3ZM15 4v16',
  save: 'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4',
  edit: 'M4 16L16 4l4 4L8 20H4ZM14 6l4 4',
  layers: 'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  star: 'M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z',
  check: 'M4 12l5 5L20 6',
  close: 'M6 6l12 12M6 18L18 6',
  down: 'M6 9l6 6 6-6',
  grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  route: 'M4 7a2 2 0 1 0 0-.01M8 7h8a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9M17 21a2 2 0 1 0 0-.01',
};
const icon = (k) =>
  !k
    ? ''
    : `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const btn = (a, t, k = '', cls = '') =>
  `<button type="button" class="${cls}" data-do="${a}" title="${e(t)}">${icon(k)}${cls.includes('square') ? '' : e(t)}</button>`;
const app = document.querySelector('#app'),
  dialog = document.querySelector('dialog'),
  status = document.querySelector('#status');
const key = 'kompass.studio.1';
function project(title, brief) {
  return { title, brief, facts: [], ideas: [], decisions: [], data: {}, active: 'journey', noCosts: false };
}
function sample() {
  const p = project(
    'Museumsbesuch',
    'Wie können wir Besucher vom ersten Kontakt bis zur Ausstellung besser durch das Museum führen?',
  );
  p.demo = true;
  p.data.journey = [
    ['Vorbereitung', 'Öffnungszeiten sind leicht zu finden.', 'Anfahrt auf derselben Seite zeigen.', 4],
    ['Ankunft', 'Der Eingang ist von der Straße kaum sichtbar.', 'Wegweiser ab der Haltestelle testen.', 3],
    [
      'Orientierung',
      'Gäste suchen nach der Kasse den richtigen Saal.',
      'Farblinie vom Foyer zum ersten Saal testen.',
      1,
    ],
    [
      'Ausstellung',
      'Kurze Audiobeiträge erleichtern den Einstieg.',
      'Hörstationen am Saaleingang markieren.',
      5,
    ],
    ['Abschluss', 'Der Ausgang ist gut ausgeschildert.', 'Feedback am Ausgang ermöglichen.', 4],
  ].map(([a, b, c, v]) => ({ a, b, c, values: [v] }));
  p.ideas = ['Farblinie durch das Foyer', 'Übersichtsplan auf dem Ticket'];
  return p;
}
let db;
try {
  db = JSON.parse(localStorage.getItem(key));
} catch {}
db ||= { projects: [sample()], index: 0 };
let p = db.projects[db.index],
  page = 'work',
  hidden = !!db.hidden,
  focused = false,
  saveError = false;
const bridge = window.frameElement?.studio;
const source = bridge?.project;
if (source) {
  let index = db.projects.findIndex((q) => q.sourceId === source.id);
  if (index < 0) {
    index = db.projects.push({ ...project(source.title, source.brief), sourceId: source.id }) - 1;
  }
  p = db.projects[(db.index = index)];
  p.title = source.title;
  p.brief = source.brief;
  p.noCosts = source.noCosts;
  p.context = { facts: source.facts, decisions: source.decisions, ideas: source.ideas };
  const requested = bridge.method;
  const previous = Object.keys(p.data).length && !(p.noCosts && p.active === 'kosten') && p.active;
  select(
    Object.hasOwn(library, requested) && !(p.noCosts && requested === 'kosten')
      ? requested
      : previous || recommend(p)[0].id,
  );
} else if (bridge) {
  p = db.projects.find((q) => q.demo);
  if (!p) {
    p = sample();
    db.projects.push(p);
  }
  db.index = db.projects.indexOf(p);
  select('journey');
}
const ideasForProject = () => [...new Set([...p.ideas, ...(p.context?.ideas || [])])];
const pages = {
  work: ['Grafik erstellen', 'grid'],
  ideas: ['Ideenspeicher', 'bulb'],
  library: ['Methode wählen', 'book'],
  concept: ['Ergebnisse ansehen', 'doc'],
};
const rows = () => p.data[p.active] || [];
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
    saveError = false;
    status.textContent = '';
  } catch {
    saveError = true;
    status.textContent = 'Speichern fehlgeschlagen. Exportiere dein Konzept vor dem Schließen.';
  }
}
const menu = (key, label, k, cls) => btn(key, label, k, 'nav ' + (cls ? 'on' : ''));
function render() {
  const m = library[p.active];
  if (db.width) document.body.style.setProperty('--coach', db.width + 'px');
  document.body.className = (hidden || page !== 'work' ? 'wide ' : '') + (focused ? 'focus' : '');
  app.innerHTML = `<aside>
 <div class="brand">${icon('compass')}Kompass</div>
 <button class="project" data-do="${bridge ? 'context' : 'projects'}"><i>${e(p.title.slice(0, 1).toUpperCase())}</i><span>${e(p.title)}</span>${icon('down')}</button>
 <nav>${Object.entries(pages)
   .map(([id, [label, k]]) =>
     menu(
       id,
       label + (id === 'ideas' && ideasForProject().length ? ' · ' + ideasForProject().length : ''),
       k,
       page === id,
     ),
   )
   .join('')}</nav>
 <div class="smallcap">Im Projekt</div>
 <nav>${Object.keys(p.data)
   .filter((id) => id !== 'kosten' || !p.noCosts)
   .map((id) => menu('method:' + id, tasks[id], '', page === 'work' && p.active === id))
   .join('')}</nav>
 <footer>${bridge ? btn('context', 'So funktioniert es', 'book', 'nav') + btn('back', 'Zurück zum Projekt', 'back', 'nav') : btn('new', 'Neues Projekt', 'add', 'nav') + '<a href="../">← Projekt-Kompass</a>'}</footer>
 </aside>
 <main><header>${btn('focus', 'Menü', 'panel', 'outline')}<button data-do="${bridge ? 'context' : 'projects'}" class="crumb">${e(p.title)}</button><span class="sep">/</span><strong>${pages[page][0]}</strong>${p.demo ? '<span class="tag">Beispiel</span>' : ''}<em></em><small>${saveError ? 'Nicht gespeichert' : icon('check') + ' Lokal gespeichert'}</small>${bridge ? btn('context', 'Anleitung', 'book', 'outline') : btn('project', 'Projekt bearbeiten', 'edit', 'square')}${page === 'work' ? btn('toggle', hidden ? 'Tipps zeigen' : 'Tipps ausblenden', '', 'plain tips') : ''}</header>
 <div class="workspace"><section>${page === 'work' ? work(m) : page === 'ideas' ? ideas() : page === 'library' ? collection() : concept()}</section>
 ${page === 'work' ? coach(m) : ''}</div></main>`;
}
const head = (tag, title, buttons = '') =>
  `<div class="over">${tag}</div><div class="row heading"><h1>${e(title)}</h1><em></em>${buttons}</div>`;
const entry = (r, i) =>
  `<button class="entry" data-edit="${i}"><b class="number">${String(i + 1).padStart(2, '0')}</b><div><strong>${e(r.a)}</strong><p>${e(r.b || 'Noch offen')}</p></div><div>${e(r.c || 'Noch offen')}</div><span class="editLabel">${icon('edit')} Bearbeiten</span></button>`;
function context() {
  const data = p.context;
  return `<p>Wähle in der Bibliothek eine Methode für deine offene Frage. Trage auf der Arbeitsfläche deine Beobachtungen ein. Die Grafik und der nächste Schritt passen sich direkt an.</p>
 ${data ? `<p>Unter „Ins Projekt übernehmen“ prüfst du den Text und bestimmst, wie er im Kompass abgelegt wird. Die Grafik bleibt im Studio.</p><h3>Aus dem Projekt-Kompass</h3><p>${e(p.brief)}</p>${[...data.facts, ...data.decisions, ...data.ideas].map((t) => '<blockquote>' + e(t) + '</blockquote>').join('')}` : '<p>Im Museum kannst du die Bewertungen ausprobieren. Gehe für dein eigenes Projekt zurück zum Kompass, beschreibe dein Vorhaben und öffne das Studio dort erneut.</p>'}`;
}
function walkthrough(m, list) {
  const [question] = steps[m.id];
  const hit = recommend(p).find((h) => h.id === m.id);
  if (p.demo && m.id === 'journey')
    return `<div class="walk"><div class="over">Zum Ausprobieren</div><h2>Wo verlieren die Gäste die Orientierung?</h2><p>Klicke auf das rote Gesicht bei „Orientierung“. Ändere das Erlebnis von 1 auf 4 und speichere. Schau, welche Station der Projektbegleiter jetzt empfiehlt.</p>${bridge ? btn('back', 'Eigenes Projekt im Kompass beschreiben', 'back', 'plain') : btn('new', 'Eigenes Projekt starten', 'add', 'plain')}</div>`;
  if (!list.length)
    return `<article class="canvas walk"><div class="over">${source ? 'Schritt 1 von 3' : 'Einstieg'} · ${e(m.title)}</div><h2>${e(hit?.frage || question)}</h2>
 <p>${e(hit?.reason || m.why)}</p>
 ${m.id === 'matrix' && ideasForProject().length ? btn('transfer', 'Gespeicherte Ideen zum Bewerten laden', 'grid', 'outline') : ''}
 <form id="firstRow">${inputFields(m, p.drafts?.[m.id] || { values: [] })}
 <div class="row"><button class="primary">Eintrag speichern und Grafik ansehen</button>${btn('library', 'Andere Methode wählen', '', 'plain')}</div></form>
 <p>${source ? 'Im nächsten Schritt prüfst du die Grafik und wählst aus, was ins Projektwissen kommt.' : 'Du kannst danach weitere Einträge ergänzen.'}</p></article>`;
  if (!source)
    return '<p class="lead">Wähle unten einen Eintrag zum Bearbeiten. Über „Grafik herunterladen“ erhältst du eine SVG-Datei.</p>';
  return `<div class="walk"><div class="over">Schritt 2 von 3 · Grafik prüfen</div><p>Klicke zum Ändern auf den Eintrag unter der Grafik. Über „Ins Projekt übernehmen“ kannst du den Text vor dem Speichern bearbeiten.</p>${btn('take', 'Ins Projekt übernehmen', 'check', 'primary')}</div>`;
}
function transfer(text) {
  modal(
    'Schritt 3 · Ins Projekt übernehmen',
    '<p>Prüfe den Text für „' +
      e(p.title) +
      '“. Der Eintrag steht dem Kompass bei der nächsten Analyse zur Verfügung.</p><label>Speichern als<select name="kind"><option>Beobachtung</option><option>Idee</option><option>Entscheidung</option><option>Risiko</option></select></label>' +
      field('text', 'Eintrag im Projektwissen', text, true, true),
    (v) => {
      if (!bridge.take(v.kind, v.text)) {
        alert('Eintrag konnte nicht übernommen werden. Bitte prüfe den Browserspeicher.');
        return false;
      }
    },
  );
  dialog.querySelector('textarea').rows = 8;
  dialog.querySelector('form>.primary').textContent = 'Speichern und zurück zum Projekt';
}
function work(m) {
  const list = rows(),
    journey = m.id === 'journey';
  const { missing } = evaluate(m.id, list);
  return (
    head(m.group, tasks[m.id], list.length ? btn('svg', 'Grafik herunterladen', 'save', 'outline') : '') +
    `<p class="lead">${e(p.brief)}</p>${walkthrough(m, list)}
 ${
   list.length
     ? `<article class="canvas"><div class="row"><h2>${journey ? 'Erlebnisverlauf' : m.chart === 'Matrix' ? axes(m.id).join(' × ') : m.chart === 'Kosten' ? 'Kosten im ersten Jahr' : m.title}</h2><em></em><small>${list.length} ${journey ? (list.length === 1 ? 'Station' : 'Stationen') : list.length === 1 ? 'Eintrag' : 'Einträge'}${missing ? ' · ' + missing + ' offen' : ''}</small></div>
 <div class="scroll">${graphic(m.id, list, p.title)}</div>${journey ? '<div class="legend"><span>1 · Frustrierend</span><span>3 · Neutral</span><span>5 · Sehr gut</span></div>' : ''}</article>`
     : ''
 }
 ${list.length && m.id === 'matrix' && ideasForProject().some((a) => !list.some((r) => r.a === a)) ? btn('transfer', 'Ideen zum Vergleich übernehmen', 'bulb', 'outline') : ''}
 ${
   list.length
     ? `<div class="row sub"><h2>${journey ? 'Stationen' : 'Einträge'}</h2><em></em>${btn('entry', journey ? 'Station hinzufügen' : 'Eintrag hinzufügen', 'add', 'primary')}</div>
 <div class="entries"><div class="labels"><span></span><span>${e(m.labels[0] + ' · ' + m.labels[1])}</span><span>${e(m.labels[2])}</span></div>${list.map(entry).join('')}</div>`
     : ''
 }`
  );
}
function coach(m) {
  const hits = recommend(p),
    hit = hits.find((h) => h.id === m.id);
  const next = [...new Set([m.next, ...hits.map((h) => h.id)])].filter((id) => id !== m.id).slice(0, 3);
  const { first, missing } = evaluate(m.id, rows());
  return `<aside class="guide"><label class="widthSetting">Breite der Tipps<input class="resize" type="range" min="265" max="435" aria-label="Breite des Begleiters" value="${db.width || 320}"></label><div class="row">${icon('compass')}<h2>Projektbegleiter</h2></div>
 <article class="tip"><div class="over">${icon('star')} Nächster Schritt</div>
 ${!missing && first && rows().length > 1 && m.id === 'journey' ? `<h3>${e(first.a)}</h3>` : ''}
 <p>${e(advice(m.id, rows()))}</p>
 ${first ? btn('edit:' + rows().indexOf(first), 'Eintrag bearbeiten', 'edit', 'plain') : ''}
 </article>
 <details ${rows().length ? 'open' : ''}><summary>Warum diese Methode?</summary><p>${e(hit?.reason || m.why)}</p>${hit ? `<blockquote>${e(hit.kontext)}</blockquote>` : '<small>Manuell ausgewählt</small>'}</details>
 ${rows().length ? '<details><summary>So gehst du vor</summary><p>' + e(m.guide) + '</p></details>' : ''}
 <h4>Weiterarbeiten</h4>${next.map((id) => `<button class="suggest" data-do="method:${id}">${icon(library[id].chart === 'Matrix' ? 'grid' : 'layers')}<div><strong>${e(tasks[id])}</strong><p>${e(library[id].why)}</p></div>${icon('right')}</button>`).join('')}
 ${btn('idea', 'Idee festhalten', 'bulb', 'outline')}${btn('decision', 'Entscheidung festhalten', 'check', 'outline')}</aside>`;
}
function collection() {
  const hits = recommend(p);
  return (
    head('Strategiebibliothek', 'Methoden') +
    `<p class="lead">${e(p.brief)}</p><h2>Passend zum Projekt</h2><div class="cards">${hits.map((h) => card(h.id, h.kontext, h.reason)).join('')}</div>` +
    [...new Set(Object.values(library).map((m) => m.group))]
      .map(
        (group) =>
          `<h2>${group}</h2><div class="cards">${Object.values(library)
            .filter((m) => m.group === group && !(m.id === 'kosten' && p.noCosts))
            .map((m) => card(m.id))
            .join('')}</div>`,
      )
      .join('')
  );
}
function card(id, context, reason) {
  const m = library[id];
  return `<button data-do="method:${id}" class="card ${context ? 'chosen' : ''}"><small>${m.chart} ${icon('right')}</small><h3>${e(tasks[id])}</h3><p>${e(reason || m.why)}</p>${context ? `<blockquote>${e(context)}</blockquote>` : ''}</button>`;
}
function notes(arr, action) {
  return arr
    .map(
      (t, i) =>
        `<div class="shareCard"><button class="card" data-do="${action}:${i}">${icon('edit')} ${e(t)}</button>${source ? btn('share:' + action + '-' + i, 'Ins Projekt übernehmen', 'back', 'plain') : ''}</div>`,
    )
    .join('');
}
function ideas() {
  return (
    head('Sammlung', 'Ideenspeicher', btn('idea', 'Neue Idee', 'add', 'primary')) +
    `<p class="lead">Sammle Varianten für ${e(p.title)}. Erst bei der Bewertung werden sie zu Optionen.</p><div class="cards">${(p.context?.ideas || []).map((t) => '<div class="card">Aus dem Kompass · ' + e(t) + '</div>').join('')}${notes(p.ideas, 'idea')}</div>` +
    (ideasForProject().length > 1 ? btn('transfer', 'Ideen vergleichen', 'grid', 'outline') : '')
  );
}
function concept() {
  return (
    head('Umsetzungskonzept', p.title, btn('print', 'Drucken / PDF', 'save', 'outline')) +
    `<p class="lead">${e(p.brief)}</p>
 ${p.context ? '<details><summary>Grundlage aus dem Projekt-Kompass</summary>' + context() + '</details>' : ''}<h2>Bestätigte Angaben</h2><div class="cards">${notes(p.facts, 'fact')}${btn('fact', 'Angabe ergänzen', 'add', 'outline')}</div>
 <h2>Entscheidungen</h2><div class="cards">${notes(p.decisions, 'decision')}${btn('decision', 'Entscheidung festhalten', 'add', 'outline')}</div>
 ${Object.entries(p.data)
   .filter(([id]) => id !== 'kosten' || !p.noCosts)
   .map(
     ([
       id,
       list,
     ]) => `<article class="canvas"><h2>${e(library[id].title)}</h2><p>${e(advice(id, list))}</p>${list.length ? graphic(id, list, p.title) : ''}
 ${list.map((r) => `<p><b>${e(r.a)}</b> · ${e(r.b)}<br>${e(library[id].labels[2])} · ${e(r.c || 'offen')}${id === 'raci' ? '<br>Einbeziehen · ' + e(r.consult || 'offen') + '<br>Informieren · ' + e(r.inform || 'offen') : ''}</p>`).join('')}${btn('method:' + id, 'Weiterarbeiten', 'right', 'plain')}</article>`,
   )
   .join('')}`
  );
}
function modal(title, html, done) {
  dialog.innerHTML = `<form><div class="row"><h2>${e(title)}</h2><em></em>${btn('close', 'Schließen', 'close', 'square')}</div>${html}${done ? '<button class="primary">Speichern</button>' : ''}</form>`;
  dialog.querySelector('form').onsubmit = (event) => {
    event.preventDefault();
    if (!done) return;
    const v = Object.fromEntries(new FormData(event.target));
    for (const field of event.target.querySelectorAll('textarea,input[type=text]')) {
      v[field.name] = field.value.trim();
      if (field.required && !v[field.name]) {
        field.focus();
        return;
      }
    }
    if (done(v) === false) return;
    dialog.close();
    save();
    render();
  };
  dialog.showModal();
}
const field = (name, label, value = '', required = false, multi = false) =>
  `<label>${e(label)}${multi ? `<textarea rows="3" name="${name}" ${required ? 'required' : ''}>${e(value)}</textarea>` : `<input type="text" name="${name}" value="${e(value)}" ${required ? 'required' : ''}>`}</label>`;
function select(id) {
  p.active = id;
  p.data[id] ||= [];
  page = 'work';
}
function newProject(q) {
  db.index = db.projects.push(q) - 1;
  p = q;
  select(recommend(p)[0].id);
  page = 'library';
}
function editProject(fresh) {
  const q = fresh ? project('', '') : p;
  modal(
    fresh ? 'Neues Projekt' : 'Projekt bearbeiten',
    field('title', 'Projektname', q.title, true) +
      field('brief', 'Was möchtest du für wen verändern?', q.brief, true, true) +
      `<label class="row"><input type="checkbox" name="exclude" ${q.noCosts ? 'checked' : ''}>Kosten ausklammern</label>`,
    (v) => {
      q.title = v.title;
      q.brief = v.brief;
      q.noCosts = !!v.exclude;
      if (fresh) newProject(q);
      else if (q.noCosts && q.active === 'kosten') select(recommend(q)[0].id);
    },
  );
}
function inputFields(m, r) {
  const examples = steps[m.id];
  const labels =
    m.id === 'raci'
      ? ['Welche Aufgabe fällt an?', 'Wer übernimmt die Arbeit?', 'Wer gibt das Ergebnis frei?']
      : m.labels;
  return (
    labels
      .map(
        (label, j) =>
          `<label>${e(label)}${j ? '' : ' *'}<input type="text" name="${'abc'[j]}" placeholder="z. B. ${e(examples[j + 1])}" value="${e(r['abc'[j]])}" ${j ? '' : 'required'}></label>`,
      )
      .join('') +
    axes(m.id)
      .map((t, j) =>
        m.id === 'kosten'
          ? `<label>${t}<input name="v${j}" type="number" placeholder="Offen" min="0" step="0.01" value="${r.values[j] ?? ''}"></label>`
          : `<label>${t}<select name="v${j}"><option value="">Noch nicht bewertet</option>${[1, 2, 3, 4, 5].map((v) => `<option value="${v}" ${v === r.values[j] ? 'selected' : ''}>${v} · ${(m.id === 'journey' ? ['Frustrierend', 'Schwierig', 'Neutral', 'Gut', 'Sehr gut'] : ['Sehr gering', 'Gering', 'Mittel', 'Hoch', 'Sehr hoch'])[v - 1]}</option>`).join('')}</select></label>`,
      )
      .join('') +
    (m.id === 'raci'
      ? `<details ${r.consult || r.inform ? 'open' : ''}><summary>Weitere Beteiligte ergänzen (optional)</summary>${field('consult', 'Wen fragst du vorab um Rat?', r.consult)}${field('inform', 'Wer braucht danach eine Nachricht?', r.inform)}</details>`
      : '') +
    '<small>* Pflichtfeld. Unbekannte Angaben kannst du offenlassen.</small>'
  );
}
function fromFields(m, v) {
  return {
    a: v.a.trim(),
    b: v.b.trim(),
    c: v.c.trim(),
    consult: v.consult,
    inform: v.inform,
    values: axes(m.id).map((_, j) => (v['v' + j] === '' ? null : Number(v['v' + j]))),
  };
}
app.addEventListener('input', (event) => {
  if (event.target.form?.id !== 'firstRow') return;
  (p.drafts ||= {})[p.active] = fromFields(
    library[p.active],
    Object.fromEntries(new FormData(event.target.form)),
  );
  save();
});
app.addEventListener('submit', (event) => {
  if (event.target.id !== 'firstRow') return;
  event.preventDefault();
  const first = fromFields(library[p.active], Object.fromEntries(new FormData(event.target)));
  if (!first.a) {
    event.target.elements.a.focus();
    return;
  }
  rows().push(first);
  if (p.drafts) delete p.drafts[p.active];
  save();
  render();
  window.scrollTo(0, 0);
});
function edit(i) {
  const list = rows(),
    r = list[i] || { values: [] },
    m = library[p.active];
  modal(
    m.labels[0] + (list[i] ? ' bearbeiten' : ' hinzufügen'),
    inputFields(m, r) +
      (list[i]
        ? `<label>Position<input type="number" name="pos" min="1" max="${list.length}" value="${i + 1}" required></label>${btn('remove:' + i, 'Eintrag entfernen', '', 'plain')}`
        : ''),
    (v) => {
      const entry = fromFields(m, v);
      if (list[i]) list.splice(i, 1);
      list.splice(v.pos ? v.pos - 1 : list.length, 0, entry);
    },
  );
}
function act(action) {
  const [cmd, arg] = action.split(':'),
    i = Number(arg);
  if (cmd === 'context') return modal('So funktioniert das Studio', context());
  if (cmd === 'back') return bridge.close();
  if (cmd === 'take' && source) return transfer(summary(library[p.active], rows(), axes(p.active)));
  if (cmd === 'share' && source) {
    const [type, n] = arg.split('-');
    transfer(p[type + 's'][n]);
    dialog.querySelector('select').value = { idea: 'Idee', decision: 'Entscheidung', fact: 'Beobachtung' }[
      type
    ];
    return;
  }
  if (cmd === 'close') return dialog.close();
  if (cmd === 'projects')
    return modal(
      'Projekte',
      db.projects
        .map((q, j) => btn('open:' + j, q.title + (q.demo ? ' · Beispiel' : ''), 'layers', 'outline'))
        .join('') +
        btn('new', 'Neues Projekt', 'add', 'primary') +
        btn('import', 'Aktuelle Analyse übernehmen', 'doc', 'outline'),
    );
  if (dialog.open) dialog.close();
  if (cmd === 'open') {
    p = db.projects[(db.index = i)];
    page = 'work';
  }
  if (cmd === 'import') {
    let s;
    try {
      s = JSON.parse(localStorage.getItem('projektkompass.v1'));
    } catch {}
    if (!s?.beschreibung)
      return modal(
        'Keine Analyse gefunden',
        '<p>Starte zuerst im Projekt-Kompass eine Analyse im selben Browser.</p>',
      );
    const q = project(s.titel || 'Projektanalyse', s.beschreibung);
    q.facts = s.phasen
      .flatMap((ph) => ph.felder)
      .filter((f) => f.status === 'bestaetigt' && f.wert && Strategie.erlaubt(s, f))
      .map((f) => f.label + ' · ' + f.wert);
    q.noCosts = Strategie.ohneBudget(s);
    q.decisions = (s.notizen || []).filter((n) => n.art === 'Entscheidung').map((n) => n.text);
    newProject(q);
  }
  if (cmd === 'toggle') db.hidden = hidden = !hidden;
  if (cmd === 'focus') focused = !focused;
  if (cmd === 'new' || cmd === 'project') return editProject(cmd === 'new');
  if (cmd === 'method') select(arg);
  if (cmd === 'transfer') {
    select('matrix');
    for (const a of ideasForProject())
      if (!rows().some((r) => r.a === a)) rows().push({ a, b: '', c: '', values: [null, null] });
  }
  if (cmd === 'edit' || cmd === 'entry') return edit(i);
  if (cmd === 'remove' && confirm('Diesen Eintrag entfernen?')) rows().splice(i, 1);
  if (['idea', 'decision', 'fact'].includes(cmd)) {
    const list = p[cmd + 's'],
      title = { idea: 'Idee', decision: 'Entscheidung', fact: 'Bestätigte Angabe' }[cmd];
    return modal(
      title,
      field('text', title, list[i], true, true) +
        (list[i] ? btn('delete:' + cmd + '-' + i, 'Entfernen', '', 'plain') : ''),
      (v) => (list[Number.isNaN(i) ? list.length : i] = v.text),
    );
  }
  if (cmd === 'delete' && confirm('Diesen Eintrag entfernen?')) {
    const [type, n] = arg.split('-');
    p[type + 's'].splice(+n, 1);
  }
  if (cmd === 'svg') {
    const template = document.createElement('template');
    template.innerHTML = graphic(p.active, rows(), p.title, true);
    const svg = template.content.firstElementChild;
    svg.removeAttribute('style');
    svg.setAttribute('width', svg.viewBox.baseVal.width);
    svg.setAttribute('height', svg.viewBox.baseVal.height);
    svg.querySelectorAll('[data-edit]').forEach((g) => {
      g.removeAttribute('role');
      g.removeAttribute('tabindex');
    });
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = p.title + '-' + p.active + '.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  if (cmd === 'print') return window.print();
  if (pages[cmd]) page = cmd;
  save();
  render();
  if (pages[cmd] || ['method', 'open', 'transfer'].includes(cmd)) window.scrollTo(0, 0);
}
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-do],[data-edit]');
  if (el) act(el.dataset.do || 'edit:' + el.dataset.edit);
});
document.addEventListener('input', (event) => {
  if (event.target.matches('.resize')) {
    db.width = event.target.valueAsNumber;
    document.body.style.setProperty('--coach', db.width + 'px');
    save();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.target.matches('g[data-edit]') && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    act('edit:' + event.target.dataset.edit);
  }
});
save();
render();
