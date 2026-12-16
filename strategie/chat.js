import { library, recommend } from '../studio/library.js';
import { steps, tasks } from '../studio/guide.js';
import { esc } from '../studio/graphic.js';

// Jede Runde klärt einen Aspekt. Die Auswahl erfolgt erst nach der ersten Antwort.
const paths = {
  journey: [
    'Wann verlieren die Menschen auf ihrem Weg die Orientierung?',
    'Was beobachtest du dort?',
    'Welche kleine Änderung könntest du an dieser Stelle testen?',
  ],
  touchpoints: [
    'Wo kommen Menschen mit deinem Angebot in Kontakt?',
    'Welche Information brauchen sie dort zuerst?',
    'Wie könntest du diese Information leichter zugänglich machen?',
  ],
  blueprint: [
    'Mit welcher Handlung beginnt der Ablauf?',
    'Was muss danach intern passieren?',
    'Wie erfährt die nächste Person, dass sie übernehmen kann?',
  ],
  jobs: [
    'In welcher konkreten Situation entsteht der Bedarf?',
    'Was würde die Person dann gerne schaffen?',
    'Woran würdest du erkennen, dass es ihr gelingt?',
  ],
  ideen: [
    'Welchen bisherigen Schritt könntest du weglassen?',
    'Wie würde der Ablauf ohne diesen Schritt aussehen?',
    'Wie lässt sich das im Kleinen ausprobieren?',
  ],
  matrix: [
    'Welche Lösung kommt als Erstes infrage?',
    'Welche Alternative möchtest du damit vergleichen?',
    'Welches Kriterium ist für die Wahl ausschlaggebend?',
    'Welche der beiden Lösungen erfüllt dieses Kriterium besser?',
  ],
  kosten: [
    'Welche Ausgabe beeinflusst deine Entscheidung am stärksten?',
    'Wie setzt sich der Betrag zusammen?',
    'Wo kannst du die Schätzung überprüfen?',
  ],
  premortem: [
    'Was könnte die Umsetzung am ehesten verhindern?',
    'Woran würdest du das frühzeitig erkennen?',
    'Was könntest du schon jetzt dagegen tun?',
  ],
  roadmap: [
    'Welches erste Ergebnis braucht ihr?',
    'Was muss vorher erledigt sein?',
    'Woran erkennt ihr, dass diese Etappe abgeschlossen ist?',
  ],
  smart: [
    'Was genau soll sich messbar verändern?',
    'Wie kannst du die Veränderung beobachten?',
    'Welchen Wert möchtest du bis wann erreichen?',
  ],
  message: [
    'Welchen Gedanken sollen die Menschen mitnehmen?',
    'Warum ist das für sie wichtig?',
    'Welches Beispiel macht die Aussage glaubwürdig?',
  ],
  raci: [
    'Welche Aufgabe braucht eine klare Zuständigkeit?',
    'Wer übernimmt diese Aufgabe im Alltag?',
    'Wer darf das Ergebnis freigeben?',
  ],
};
const labels = (id) =>
  id === 'matrix' ? ['Erste Option', 'Alternative', 'Maßstab', 'Bevorzugte Lösung'] : library[id].labels;
const proposal = (s, c) =>
  recommend({
    brief: s.beschreibung,
    facts: [c.focus, ...s.notizen.filter((n) => n.art === 'Beobachtung').map((n) => n.text)],
    decisions: s.notizen.filter((n) => n.art === 'Entscheidung').map((n) => n.text),
    ideas: s.notizen.filter((n) => n.art === 'Idee').map((n) => n.text),
    noCosts:
      Strategie.ohneBudget(s) ||
      /(?:ohne|keine?) (?:kosten|budget)|(?:kosten|budget) (?:ausklammern|ignorieren)/i.test(
        s.beschreibung + ' ' + c.focus,
      ),
  });
const short = (t) => Strategie.clip(t, 90);
function clarify(t) {
  if (/webseite|website|webflow|relaunch/i.test(t))
    return [
      'Was ist bei der Website gerade die wichtigste offene Frage?',
      'Zum Beispiel die Pflege der Inhalte, die Orientierung oder der Starttermin.',
    ];
  if (/besuch|eingang|orientier/i.test(t))
    return [
      'Was sollen Besucher künftig ohne Hilfe schaffen?',
      'Zum Beispiel vom Eingang zum richtigen Raum finden.',
    ];
  if (/kampagne|flyer|plakat|pitch/i.test(t))
    return ['Was sollen die Menschen danach tun?', 'Zum Beispiel sich für eine Veranstaltung anmelden.'];
  if (/team|ablauf|prozess/i.test(t))
    return [
      'An welcher Stelle kommt ihr im Team gerade nicht weiter?',
      'Zum Beispiel bei der Übergabe oder der Freigabe.',
    ];
  return [
    'Welche Entscheidung möchtest du am Ende dieses Gesprächs treffen?',
    'Zum Beispiel die Zielgruppe verstehen, Ideen vergleichen oder die Umsetzung planen.',
  ];
}
function question(s, c) {
  if (!s.chat) return ['Was hast du vor?', 'Ich möchte die Website unseres Vereins neu gestalten.'];
  if (!c.focus) return clarify(s.beschreibung);
  const i = c.answers.length,
    id = c.method;
  const example =
    id === 'matrix' ? ['Wegweiser', 'Lageplan', 'Ohne Smartphone nutzbar', 'Wegweiser'] : steps[id].slice(1);
  let title = paths[id][i];
  if (id === 'raci' && i === 0 && /website|webflow|webseite/i.test(s.beschreibung + ' ' + c.focus))
    title = 'Welche Aufgabe bei der Website-Pflege möchtest du zuerst verteilen?';
  if (id === 'raci' && i === 1 && c.answers[0]) title = 'Wer übernimmt diese Aufgabe im Alltag?';
  if (id === 'raci' && i === 2 && c.answers[1]) title = 'Wer entscheidet, ob das Ergebnis freigegeben wird?';
  if (
    id === 'journey' &&
    !/orientier|weg |find|such|eingang/i.test(s.beschreibung + ' ' + c.focus) &&
    i === 0
  )
    title = steps.journey[0];
  if (id === 'matrix' && i === 3 && c.answers[2])
    title = 'Welche Option passt besser zu „' + short(c.answers[2]) + '“?';
  return [title, 'Zum Beispiel „' + example[i] + '“'];
}
function options(s, c) {
  const hits = proposal(s, c);
  const ids = [...new Set([...hits.map((h) => h.id), 'jobs', 'ideen', 'roadmap'])];
  return ids.map((id) => ({ id, reason: hits.find((h) => h.id === id)?.reason || library[id].why }));
}
// Die Empfehlung bleibt getrennt von den wörtlichen Projektangaben.
function nextAction(c) {
  const [a, b, d, f] = c.answers.map((t) => '„' + short(t) + '“');
  switch (c.method) {
    case 'raci':
      return `Geht die Aufgabe ${a} einmal gemeinsam durch. ${b} übernimmt die Bearbeitung, ${d} prüft das Ergebnis. Vereinbart, wie die Freigabe mitgeteilt wird.`;
    case 'journey':
      return `Teste an der Station ${a} die Änderung ${d}. Beobachte anschließend, ob sich die Situation ${b} verbessert.`;
    case 'touchpoints':
      return `Probiere ${d} am Kontaktpunkt ${a} aus. Prüfe, ob die gesuchte Information ohne Hilfe auffindbar ist.`;
    case 'blueprint':
      return `Spielt den Ablauf von ${a} bis zur Übergabe durch. Prüft dabei, ob ${b} vor der Übergabe abgeschlossen ist.`;
    case 'jobs':
      return `Beobachte eine Person in der Situation ${a}. Prüfe, ob das gewünschte Ergebnis am Merkmal ${d} erkennbar ist.`;
    case 'ideen':
      return `Beginne mit dem Versuch ${d}. Vergleiche den neuen Ablauf mit dem bisherigen, bevor du ihn dauerhaft änderst.`;
    case 'matrix':
      return `Prüfe die vorläufige Wahl ${f} anhand des Maßstabs ${d}. Teste beide Optionen unter denselben Bedingungen.`;
    case 'kosten':
      return `Prüfe den Posten ${a} anhand der Quelle ${d}. Trenne einmalige und laufende Kosten, bevor du entscheidest.`;
    case 'premortem':
      return `Vereinbare, wer beim Warnsignal ${b} die Maßnahme ${d} einleitet.`;
    case 'roadmap':
      return `Kläre zuerst die Voraussetzung ${b}. Vereinbare für die Etappe ${a} die Abnahme anhand von ${d}.`;
    case 'smart':
      return `Erhebe zuerst den Ausgangswert mit der Methode ${b}. Wiederhole die Messung zum vereinbarten Zeitpunkt und prüfe das Ziel ${d}.`;
    case 'message':
      return `Zeige die Aussage ${a} zusammen mit dem Beleg ${d} einer Person aus der Zielgruppe. Lass sie die Botschaft in eigenen Worten wiedergeben.`;
  }
}
function blocks(s, c) {
  const lines = labels(c.method).map((l, i) => [l, c.answers[i]]);
  const gap = lines.find(([, value]) => !value);
  return [
    ['Vorhaben', s.beschreibung],
    ['Fokus', c.focus],
    ...lines,
    ['Nächster Schritt', gap ? 'Noch offen · ' + paths[c.method][lines.indexOf(gap)] : nextAction(c)],
  ];
}
const button = (action, text, cls = 'linkbtn') =>
  `<button type="button" class="${cls}" data-chat="${action}">${esc(text)}</button>`;
function view(s) {
  const c = s.chat || { answers: [] },
    start = !s.chat,
    done = c.method && c.answers.length === paths[c.method].length;
  const thread = c.history || [];
  const log = thread.map(
    ({ q, a }) => `<div class="turn"><p>${esc(q)}</p><div>${esc(a || 'Offen gelassen')}</div></div>`,
  );
  const history = log.length
    ? `${log.length > 1 ? `<details><summary>Bisheriges Gespräch</summary>${log.slice(0, -1).join('')}</details>` : ''}${log.at(-1)}`
    : '';
  let body;
  if (done) {
    body = `<div class="chatStep">Deine Zusammenfassung</div><h1>${esc(tasks[c.method])}</h1>
   <div class="chatResult">${blocks(s, c)
     .map(([label, value]) => `<div><b>${esc(label)}</b><p>${esc(value || 'Noch offen')}</p></div>`)
     .join('')}</div>
   <div class="actions">${button('download', 'Zusammenfassung herunterladen', 'btn primary')}${button('back', 'Antwort ändern')}</div>`;
  } else if (c.focus && !c.method) {
    const [first, ...rest] = options(s, c);
    body = `<div class="chatStep">Mein Vorschlag</div><h1>${esc(tasks[first.id])}</h1><p class="lead">${esc(first.reason)} Wir gehen das in ${paths[first.id].length === 3 ? 'drei' : 'vier'} kurzen Fragen durch.</p>
  <div class="actions">${button('choose:' + first.id, 'Gemeinsam ausarbeiten →', 'btn primary')} ${button('back', 'Antwort ändern')}</div>
  <details><summary>Anderen Ansatz wählen</summary>${rest.map((h) => button('choose:' + h.id, tasks[h.id])).join('')}</details>`;
  } else {
    const [title, hint] = question(s, c);
    body = `<div class="chatStep">${start ? 'Geführte Projektanalyse' : c.method ? esc(tasks[c.method]) + ' · ' + (c.answers.length + 1) + ' von ' + paths[c.method].length : 'Dein Ziel'}</div>
  <h1 id="chatPrompt">${esc(title)}</h1>
  ${start ? '<p class="lead">Beschreibe dein Projekt in einem Satz. Wir klären gemeinsam, wie du vorgehen kannst. Am Ende bekommst du eine Zusammenfassung.</p>' : ''}
  <form id="chatForm"><textarea aria-labelledby="chatPrompt" required rows="3" placeholder="${esc(start ? 'Zum Beispiel: ' + hint : hint)}">${esc(start ? s.beschreibung : c.draft || '')}</textarea>
  <div class="actions">${!start ? button('back', 'Zurück') : ''}${c.method ? button('skip', 'Offen lassen') : ''}<span class="spacer"></span><button class="btn primary">${start ? 'Analyse starten →' : c.method && c.answers.length === paths[c.method].length - 1 ? 'Zusammenfassen →' : 'Senden →'}</button></div></form>`;
  }
  return `<section class="chatFlow">${errorBox()}${done ? '' : history}<div aria-live="polite">${body}</div></section>`;
}
function update() {
  save();
  render();
  document.querySelector('#chatForm textarea')?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function advance(text) {
  const c = S.chat;
  const q = question(S, c || {})[0];
  if (!c) {
    S.beschreibung = text;
    S.titel = short(text);
    S.chat = { history: [{ q, a: text }], answers: [] };
  } else {
    if (!c.focus) c.focus = text;
    else c.answers.push(text);
    c.history.push({ q, a: text });
    c.draft = '';
  }
  update();
}
function handle(cmd) {
  const c = S.chat;
  if (cmd === 'more') {
    S.advanced = !S.advanced;
    if (S.advanced && c?.method && c.answers.length === paths[c.method].length) {
      // Manuell bearbeitete Notizen bleiben erhalten.
      S.notizen = S.notizen.filter((n) => !n.chat);
      for (const [label, value] of blocks(S, c).slice(1, -1))
        if (value)
          S.notizen.push({ art: 'Beobachtung', text: label + ' · ' + value, zeit: Date.now(), chat: true });
    }
    return update();
  }
  if (!c) return;
  if (cmd === 'skip') return advance('');
  if (cmd === 'download') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(
        [
          tasks[c.method] +
            '\n\n' +
            blocks(S, c)
              .map((pair) => pair.join('\n'))
              .join('\n\n'),
        ],
        { type: 'text/plain;charset=utf-8' },
      ),
    );
    a.download = 'Projektanalyse.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return;
  }
  if (cmd.startsWith('choose:')) c.method = cmd.split(':')[1];
  if (cmd === 'back') {
    if (c.answers.length) {
      c.draft = c.answers.pop();
      c.history.pop();
    } else if (c.method) {
      delete c.method;
      c.draft = '';
    } else if (c.focus) {
      c.draft = c.focus;
      delete c.focus;
      c.history.pop();
    } else delete S.chat;
  }
  update();
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-chat]');
  if (el && !ui.busy) handle(el.dataset.chat);
});
document.addEventListener('input', (ev) => {
  if (ev.target.form?.id !== 'chatForm') return;
  if (S.chat) S.chat.draft = ev.target.value;
  else S.beschreibung = ev.target.value;
  save();
});
document.addEventListener('submit', (ev) => {
  if (ev.target.id !== 'chatForm') return;
  ev.preventDefault();
  const text = ev.target.querySelector('textarea').value.trim();
  if (text) advance(text);
});
document.addEventListener('keydown', (ev) => {
  if (
    ev.target.form?.id === 'chatForm' &&
    ev.target.tagName === 'TEXTAREA' &&
    ev.key === 'Enter' &&
    !ev.shiftKey &&
    !ev.isComposing
  ) {
    ev.preventDefault();
    ev.target.form.requestSubmit();
  }
});
window.KurzChat = {
  view,
  progress: (c) =>
    c.method ? Math.round(((2 + c.answers.length) * 100) / (2 + paths[c.method].length)) : c.focus ? 30 : 15,
};
if (S.screen === 'start' && !ui.busy) render();
