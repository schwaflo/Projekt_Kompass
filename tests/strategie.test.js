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
