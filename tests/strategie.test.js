import { test, gleich, assert } from './harness.js';
import '../strategie/kern.js';
import '../strategie/methoden.js';

const K = globalThis.Strategie;
const neu = (felder = []) =>
  K.init({ beschreibung: 'Besucher finden den Empfang nicht.', phasen: [{ felder }], verlauf: [] });
test('Strategie: alte Projektakte behält Felder und erhält gültige Einstellungen', () => {
  const s = neu([{ id: 'ziel', wert: 'Start' }]);
  s.rolle = 'falsch';
  s.kreativgrad = 18;
  K.init(s);
  gleich([s.phasen[0].felder[0].wert, s.rolle, s.kreativgrad], ['Start', 'stratege', 3]);
});
test('Strategie: Rolle und Kreativität ändern den Auftrag separat', () => {
  const s = neu();
  s.rolle = 'moderator';
  s.kreativgrad = 5;
  assert(K.auftrag(s, 'result').includes('Moderator') && K.auftrag(s, 'result').includes('Radikal'));
  assert(!K.auftrag(s, 'extrakt').includes('Radikal'));
});
test('Strategie: Empfehlungen reagieren auf Beobachtungen, Merken und Ablehnen', () => {
  const s = neu();
  const ids = () => StrategieMethoden.empfehlungen(s).map((e) => e.id);
  gleich(ids(), ['journey', 'touchpoints']);
  s.notizen.push({ art: 'Beobachtung', text: 'Die Übergabe klappt nicht.' });
  s.gemerkt.push('journey');
  s.abgelehnt.push('touchpoints');
  gleich(ids(), ['blueprint', 'premortem']);
  s.module = { blueprint: { data: {} } };
  gleich(ids(), ['premortem']);
});
test('Strategie: ausgeklammertes Budget entfällt in Fragen, Impulsen und Empfehlungen', () => {
  const s = neu([{ id: 'budget', label: 'Preis', wert: '500 Euro' }]);
  s.beschreibung = 'Kosten klären';
  s.budget = 'aus';
  gleich(K.kontext(s).felder, []);
  gleich(StrategieMethoden.empfehlungen(s), []);
  assert(!K.frageOK(s, { frage: 'Wie hoch sind die Kosten?' }));
  assert(!K.vorschlag(s, { art: 'Hinweis', text: 'Budget festlegen' }));
  s.budget = 'aktiv';
  gleich(K.kontext(s).felder.length, 1);
});
test('Strategie: Fragen und Impulse wiederholen sich nicht wortgleich', () => {
  const s = neu();
  s.verlauf.push({ frage: 'Wo ist der Eingang?' });
  assert(!K.frageOK(s, { frage: 'Wo ist der Eingang !!' }));
  assert(K.vorschlag(s, { art: 'Idee', text: 'Weg ablaufen' }));
  assert(!K.vorschlag(s, { art: 'Idee', text: 'Weg ablaufen.' }));
});
test('Strategie: Annahmen, bestätigte Angaben und Sperren bleiben getrennt', () => {
  const s = neu(),
    f = { id: 'ziel' },
    u = { wert: '300 Gäste', status: 'bestaetigt' };
  K.update(s, f, u, 'Ein Empfang', false, false);
  gleich(f.status, 'annahme');
  K.update(s, f, u, '300 Gäste', true, true);
  gleich(f.status, 'annahme');
  K.update(s, f, u, 'Zugang vereinfachen', true, false);
  gleich(f.wert, 'Zugang vereinfachen');
  assert(!K.update(s, f, u, '300 Gäste', false, false));
  f.gesperrt = true;
  assert(!K.update(s, f, u, '300 Gäste', true, false));
});
test('Strategie: kurzer Modellkontext priorisiert das aktuelle Feld und begrenzt lange Akten', () => {
  const s = neu(Array.from({ length: 50 }, (_, i) => ({ id: 'f' + i, wert: 'x'.repeat(10000) })));
  s.aktuell = { feld: 'f49' };
  s.notizen.push({ art: 'Entscheidung', text: 'Nur vorhandene Flächen verwenden' });
  const data = K.kontext(s, { journey: 'x'.repeat(5000) }, true);
  gleich(data.felder[0].id, 'f49');
  gleich(data.notizen.length, 1);
  assert(JSON.stringify(data).length < 4000);
});
test('Strategie: Versionswechsel ordnet Aufgaben nach Inhalt statt Position zu', () => {
  const s = neu();
  const stand = (arr) => ({ naechste_schritte: arr.map((schritt) => ({ schritt })) });
  K.fortschreiben(s, stand(['A', 'B']));
  s.check.s0 = true;
  K.fortschreiben(s, stand(['B', 'A']));
  gleich(s.check, { s1: true });
  gleich(s.staende[0].check, { s0: true });
});
test('Strategie: Strukturprüfung erkennt fehlende und ungültige verschachtelte Felder', () => {
  const spec = {
    type: 'array',
    minItems: 1,
    items: { type: 'object', properties: { a: { type: 'string', enum: ['ja'] } }, required: ['a'] }
  };
  gleich(K.pruefe([], spec), 'Antwort');
  gleich(K.pruefe([{ a: 'nein' }], spec), 'Antwort[0].a');
  gleich(K.pruefe([{}], spec), 'Antwort[0].a');
  gleich(K.pruefe([{ a: 'ja' }], spec), '');
});
test('Strategie: Quellen mit passenden Begriffen am Textende berücksichtigen', () => {
  const s = neu();
  s.notizen.push({
    art: 'Quelle',
    text: 'Fremdes Material. '.repeat(500) + 'Besucher sehen den Empfang erst nach dem Aufzug.'
  });
  const kontext = K.kontext(s, {}, true);
  assert(kontext.notizen[0][1].includes('Empfang'));
  assert(kontext.notizen[0][1].length <= 135);
});
test('Strategie: neueste Beobachtung geht auch bei vielen Entscheidungen mit', () => {
  const s = neu();
  s.notizen = Array.from({ length: 15 }, () => ({ art: 'Entscheidung', text: 'A'.repeat(500) }));
  s.notizen.push({ art: 'Beobachtung', text: 'Empfang verdeckt' });
  const daten = K.kontext(s, {}, true);
  gleich(daten.notizen[0], ['Beobachtung', 'Empfang verdeckt']);
  assert(daten.auswahl);
});

import '../strategie/fragen.js';
const fragen = globalThis.InterviewFragen;
const beteiligte = () => ({
  id: 'stakeholder',
  label: 'Stakeholder',
  beschreibung: 'Wer entscheidet, wer liefert Inhalte, wer blockiert?',
  wert: ''
});
const lieferant = 'Die Friedhofsverwaltung liefert die Inhalte';
const vorher = 'Kannst du für „Stakeholder“ eine konkrete Situation beschreiben?';

test('Interview: unklare Nachfrage und Sammelfrage brauchen einen neuen Modellentwurf', () => {
  const f = beteiligte(),
    s = neu([f]);
  assert(!fragen.klar(vorher) && !fragen.klar(f.beschreibung));
  assert(fragen.auftrag(f).formulieren);
  for (const nf of [
    { feld: 'ziel', frage: 'Was ist das Ziel?' },
    { feld: f.id, frage: 'Wer liefert die Inhalte?' },
    { feld: f.id, frage: vorher }
  ]) {
    const q = fragen.nachfrage(s, f, { feld: f.id }, lieferant, nf);
    assert(q.formulieren && !q.frage && q.feld === f.id);
  }
});
test('Interview: eine gezielte Nachfrage des Modells bleibt erhalten, eine zweite entfällt', () => {
  const f = beteiligte(),
    s = neu([f]),
    q = { feld: f.id, frage: 'Wer prüft die Texte auf fachliche Fehler?', vorschlaege: [] };
  gleich(fragen.nachfrage(s, f, { feld: f.id }, lieferant, q), q);
  gleich(fragen.nachfrage(s, f, { feld: f.id, nachfrage: true }, lieferant, q), null);
  gleich(fragen.nachfrage(s, f, { feld: f.id }, lieferant + ' und die Leitung entscheidet.', {}), null);
});
test('Interview: Erklärungswünsche von Projektantworten unterscheiden', () => {
  for (const t of [
    'Nein, was meinst du?',
    'Was genau meinst du damit?',
    'Ich verstehe die Frage nicht.',
    'Kannst du das bitte erklären?'
  ])
    assert(fragen.hilfe.test(t), t);
  for (const t of [
    'Nein',
    'Ich verstehe die Auswertung nicht.',
    'Was meinst du mit dem Projekt? Wir planen eine Website.'
  ])
    assert(!fragen.hilfe.test(t));
});
test('Interview: alte Rückfrage behält Teilantwort und echte Entwürfe', () => {
  const f = beteiligte(),
    s = neu([f]);
  s.aktuell = { feld: f.id, frage: vorher, nachfrage: true, vorschlaege: [] };
  s.verlauf = [{ feld: f.id, antwort: lieferant }];
  s.entwuerfe = { stakeholder: 'Die Leiterin' };
  fragen.reparieren(s);
  gleich(s.aktuell.teil, lieferant);
  gleich(f.wert, lieferant);
  gleich(s.entwuerfe.stakeholder, 'Die Leiterin');
  assert(fragen.erklaerung(s, f, s.aktuell).text.includes('wer die Inhalte liefert'));
});
test('Interview: unbekannte Themen erhalten keine abgeschnittene Sammelfrage', () => {
  const f = { id: 'transport', label: 'Transport', beschreibung: 'Wo steht der Anhänger, wer fährt ihn?' };
  gleich(fragen.auftrag(f).frage, '');
});

test('Interview: fremde Seiten einordnen, Wünsche zu Vorbildern beim Nutzer belassen', () => {
  const feld = { id: 'wettbewerb', label: 'Wettbewerb' };
  for (const text of [
    'Welche Funktionen haben ähnliche Friedhof-Websites?',
    'Wie ist das Design bei anderen Websites?',
    'Wie machen es andere?',
    'Was bietet die Konkurrenz?'
  ])
    assert(fragen.fachfrage(feld, text), text);
  for (const text of [
    'Welche anderen Websites gefallen dir?',
    'Wodurch wollt ihr euch von der Konkurrenz abheben?',
    'Welche Funktionen braucht ihr?'
  ])
    assert(!fragen.fachfrage(feld, text), text);
});
test('Interview: Nachschauen und eigene Angaben auseinanderhalten', () => {
  for (const t of [
    'Kannst du nachschauen?',
    'Könntest du das bitte recherchieren?',
    'Schau bitte mal nach',
    'Was würdest du empfehlen?'
  ])
    assert(fragen.nachsehen.test(t), t);
  for (const t of ['Ich kann nachschauen.', 'Die Verwaltung wird das recherchieren.', 'Wir suchen eine Designerin.'])
    assert(!fragen.nachsehen.test(t), t);
});
test('Interview: alte Recherchebitte aus der Projektakte nehmen und echte Antwort erhalten', () => {
  const f = { id: 'wettbewerb', label: 'Wettbewerb', wert: 'Kannst du nachschauen?', status: 'bestaetigt' };
  const s = neu([f]);
  s.aktuell = {
    feld: f.id,
    teil: f.wert,
    frage: 'Wie ist das Design bei anderen Websites?',
    nachfrage: true,
    vorschlaege: []
  };
  s.verlauf = [
    { feld: 'ziel', antwort: 'Orientierung' },
    { feld: f.id, antwort: f.wert }
  ];
  fragen.reparieren(s);
  gleich(f.status, 'leer');
  gleich(f.wert, '');
  gleich(s.aktuell.teil, undefined);
  gleich(
    s.verlauf.map((v) => v.antwort),
    ['Orientierung']
  );
  assert(s.aktuell.tipp.includes('Akzentfarbe') && s.aktuell.frage.includes('Eindruck'));
  assert(!fragen.vorbereiten(s));
});

test('Interview: alte Rahmen-Frage beim Laden zur Neuformulierung vormerken', () => {
  const f = { id: 'rahmen', label: 'Rahmen', beschreibung: 'Vorgaben und Einschränkungen' };
  const s = neu([f]);
  s.aktuell = { feld: f.id, frage: 'Was soll bei „Rahmen“ am Ende feststehen?', erklaerung: {text:'alt'} };
  assert(!fragen.passt(s, s.aktuell));
  fragen.reparieren(s);
  assert(s.aktuell.formulieren && !s.aktuell.frage && !s.aktuell.erklaerung);
});
test('Interview: Rückfrage zur Werbung direkt erklären', () => {
  const q = { frage: 'Wie wird die neue Website beworben?' };
  assert(fragen.hilfe.test('Meinst du durch mich beworben?'));
  assert(!fragen.hilfe.test('Meinst du durch mich beworben? Das übernimmt die Verwaltung.'));
  assert(fragen.erklaerung(neu(), {}, q).text.includes('jemand anderes'));
});
test('Interview: Sammelantworten nur bei passender Anzahl auflösen', () => {
  const q = { vorschlaege: ['Gäste', 'Angehörige', 'Verwaltung'] };
  gleich(fragen.auswahl(q, 'Alle drei'), 'Gäste, Angehörige, Verwaltung');
  gleich(fragen.auswahl(q, 'Beide'), 'Beide');
  gleich(fragen.auswahl(q, 'Alle drei außer Gäste'), 'Alle drei außer Gäste');
  gleich(fragen.auswahl({}, 'Alle drei'), 'Alle drei');
});
test('Interview: Projektbezug kommt aus Angaben, nicht aus Feldnamen oder Annahmen', () => {
  const f = {id:'technik',label:'Webflow',wert:'Webflow',status:'annahme'};
  const s = neu([f]);
  const q = {frage:'Wer darf Änderungen in Webflow veröffentlichen?'};
  assert(!fragen.bezogen(s,q,'Webflow'));
  f.status = 'bestaetigt';
  assert(fragen.bezogen(s,q,'Webflow'));
  assert(!fragen.bezogen(s,q,'Empfang'));
  assert(!fragen.bezogen(s,{frage:'Was ist das Ziel des Projekts?'}));
  s.verlauf.push(q);
  assert(!fragen.bezogen(s,q));
});
