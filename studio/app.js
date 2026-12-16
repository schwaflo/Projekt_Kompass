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
const pages = {
  work: ['Arbeitsfläche', 'grid'],
  ideas: ['Ideenspeicher', 'bulb'],
  library: ['Bibliothek', 'book'],
  concept: ['Konzept', 'doc'],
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
 <button class="project" data-do="projects"><i>${e(p.title.slice(0, 1).toUpperCase())}</i><span>${e(p.title)}</span>${icon('down')}</button>
 <nav>${Object.entries(pages)
   .map(([id, [label, k]]) =>
     menu(id, label + (id === 'ideas' && p.ideas.length ? ' · ' + p.ideas.length : ''), k, page === id),
   )
   .join('')}</nav>
 <div class="smallcap">Im Projekt</div>
 <nav>${Object.keys(p.data)
   .filter((id) => id !== 'kosten' || !p.noCosts)
   .map((id) => menu('method:' + id, library[id].title, '', page === 'work' && p.active === id))
   .join('')}${btn('library', 'Methode wählen', 'add', 'nav')}</nav>
 <footer>${btn('new', 'Neues Projekt', 'add', 'nav')}<a href="../">${icon('back')} Projekt-Kompass</a></footer>
 </aside>
 <main><header>${btn('focus', 'Navigation umschalten', 'panel', 'square')}<button data-do="projects" class="crumb">${e(p.title)}</button><span class="sep">/</span><strong>${pages[page][0]}</strong>${p.demo ? '<span class="tag">Beispiel</span>' : ''}<em></em><small>${saveError ? 'Nicht gespeichert' : icon('check') + ' Lokal gespeichert'}</small>${btn('project', 'Projekt bearbeiten', 'edit', 'square')}${page === 'work' ? btn('toggle', 'Begleiter umschalten', 'panel', 'square') : ''}</header>
 <div class="workspace"><section>${page === 'work' ? work(m) : page === 'ideas' ? ideas() : page === 'library' ? collection() : concept()}</section>
 ${page === 'work' ? coach(m) : ''}</div></main>`;
}
const head = (tag, title, buttons = '') =>
  `<div class="over">${tag}</div><div class="row heading"><h1>${e(title)}</h1><em></em>${buttons}</div>`;
const entry = (r, i) =>
  `<button class="entry" data-edit="${i}"><b class="number">${String(i + 1).padStart(2, '0')}</b><div><strong>${e(r.a)}</strong><p>${e(r.b || 'Noch offen')}</p></div><div>${e(r.c || 'Noch offen')}</div>${icon('edit')}</button>`;
function work(m) {
  const list = rows(),
    journey = m.id === 'journey';
  const { missing } = evaluate(m.id, list);
  return (
    head(m.group, m.title, list.length ? btn('svg', 'SVG', 'save', 'outline') : '') +
    `<p class="lead">${e(p.brief)}</p>
 <article class="canvas"><div class="row"><h2>${journey ? 'Erlebnisverlauf' : m.chart === 'Matrix' ? axes(m.id).join(' × ') : m.chart === 'Kosten' ? 'Kosten im ersten Jahr' : m.title}</h2><em></em><small>${list.length} ${journey ? (list.length === 1 ? 'Station' : 'Stationen') : list.length === 1 ? 'Eintrag' : 'Einträge'}${missing ? ' · ' + missing + ' offen' : ''}</small></div>
 ${list.length ? `<div class="scroll">${graphic(m.id, list, p.title)}</div>${journey ? '<div class="legend"><span>1 · Frustrierend</span><span>3 · Neutral</span><span>5 · Sehr gut</span></div>' : ''}` : `<div class="empty">${icon('layers')}<h2>${e(m.labels[0])} erfassen</h2><p>${e(m.guide)}</p>${btn('entry', 'Eintrag hinzufügen', 'add', 'primary')}</div>`}</article>
 ${m.id === 'matrix' && p.ideas.some((a) => !list.some((r) => r.a === a)) ? btn('transfer', 'Ideen zum Vergleich übernehmen', 'bulb', 'outline') : ''}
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
  return `<aside class="guide"><input class="resize" type="range" min="265" max="435" aria-label="Breite des Begleiters" value="${db.width || 320}"><div class="row">${icon('compass')}<h2>Projektbegleiter</h2></div>
 <article class="tip"><div class="over">${icon('star')} Nächster Schritt</div>
 ${!missing && first && rows().length > 1 && m.id === 'journey' ? `<h3>${e(first.a)}</h3>` : ''}
 <p>${e(!rows().length && hit?.frage ? hit.frage : advice(m.id, rows()))}</p>
 ${first ? btn('edit:' + rows().indexOf(first), 'Eintrag bearbeiten', 'edit', 'plain') : ''}
 </article>
 <details open><summary>Warum diese Methode?</summary><p>${e(hit?.reason || m.why)}</p>${hit ? `<blockquote>${e(hit.kontext)}</blockquote>` : '<small>Manuell ausgewählt</small>'}</details>
 <details><summary>So gehst du vor</summary><p>${e(m.guide)}</p></details>
 <h4>Weiterarbeiten</h4>${next.map((id) => `<button class="suggest" data-do="method:${id}">${icon(library[id].chart === 'Matrix' ? 'grid' : 'layers')}<div><strong>${e(library[id].title)}</strong><p>${e(library[id].why)}</p></div>${icon('right')}</button>`).join('')}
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
  return `<button data-do="method:${id}" class="card ${context ? 'chosen' : ''}"><small>${m.chart} ${icon('right')}</small><h3>${e(m.title)}</h3><p>${e(reason || m.why)}</p>${context ? `<blockquote>${e(context)}</blockquote>` : ''}</button>`;
}
function notes(arr, action) {
  return arr
    .map((t, i) => `<button class="card" data-do="${action}:${i}">${icon('edit')} ${e(t)}</button>`)
    .join('');
}
function ideas() {
  return (
    head('Sammlung', 'Ideenspeicher', btn('idea', 'Neue Idee', 'add', 'primary')) +
    `<p class="lead">Sammle Varianten für ${e(p.title)}. Erst bei der Bewertung werden sie zu Optionen.</p><div class="cards">${notes(p.ideas, 'idea')}</div>` +
    (p.ideas.length > 1 ? btn('transfer', 'Ideen vergleichen', 'grid', 'outline') : '')
  );
}
function concept() {
  return (
    head('Umsetzungskonzept', p.title, btn('print', 'Drucken / PDF', 'save', 'outline')) +
    `<p class="lead">${e(p.brief)}</p>
 <h2>Bestätigte Angaben</h2><div class="cards">${notes(p.facts, 'fact')}${btn('fact', 'Angabe ergänzen', 'add', 'outline')}</div>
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
    done(v);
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
function edit(i) {
  const list = rows(),
    r = list[i] || { values: [] },
    m = library[p.active];
  modal(
    m.labels[0] + (list[i] ? ' bearbeiten' : ' hinzufügen'),
    `<p>${e(m.guide)}</p>` +
      m.labels.map((t, j) => field('abc'[j], t, r['abc'[j]], !j, !!j)).join('') +
      axes(m.id)
        .map(
          (t, j) =>
            `<label>${t}<input name="v${j}" type="number" placeholder="Offen" ${m.id === 'kosten' ? 'min="0" step="0.01"' : 'min="1" max="5" step="1"'} value="${r.values[j] ?? ''}"></label>`,
        )
        .join('') +
      (m.id === 'raci'
        ? field('consult', 'Einbeziehen', r.consult) + field('inform', 'Informieren', r.inform)
        : '') +
      (list[i]
        ? `<label>Position<input type="number" name="pos" min="1" max="${list.length}" value="${i + 1}" required></label>${btn('remove:' + i, 'Eintrag entfernen', '', 'plain')}`
        : ''),
    (v) => {
      const entry = {
        a: v.a,
        b: v.b,
        c: v.c,
        consult: v.consult,
        inform: v.inform,
        values: axes(m.id).map((_, j) => (v['v' + j] === '' ? null : Number(v['v' + j]))),
      };
      if (list[i]) list.splice(i, 1);
      list.splice(v.pos ? v.pos - 1 : list.length, 0, entry);
    },
  );
}
function act(action) {
  const [cmd, arg] = action.split(':'),
    i = Number(arg);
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
    for (const a of p.ideas)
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
