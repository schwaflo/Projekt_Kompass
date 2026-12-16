// Beispiele werden als Hilfetext angezeigt und nie als Projektdaten eingetragen.
export const steps = {
  journey: [
    'Wo beginnt der Weg deiner Besucher?',
    'Ankunft',
    'Der Eingang ist von der Straße kaum sichtbar.',
    'Wegweiser an der Haltestelle testen.',
  ],
  touchpoints: [
    'Wo kommen Menschen mit deinem Angebot in Kontakt?',
    'Startseite',
    'Ist heute geöffnet?',
    'Öffnungszeiten im Kopfbereich zeigen.',
  ],
  blueprint: [
    'Welche Aktion löst intern Arbeit aus?',
    'Termin anfragen',
    'Verfügbarkeit prüfen',
    'Die Verwaltung bestätigt per E-Mail.',
  ],
  jobs: [
    'Wann tritt das Problem im Alltag auf?',
    'Vor dem ersten Besuch',
    'Den richtigen Eingang finden',
    'Die Person kommt ohne Nachfrage an.',
  ],
  ideen: [
    'Was könntest du vereinfachen?',
    'Einen Schritt weglassen',
    'Buchung ohne Konto',
    'Test mit einem Papierformular',
  ],
  matrix: [
    'Welche konkrete Lösung möchtest du vergleichen?',
    'Wegweiser am Eingang',
    'Schnell aufstellbar, hilft direkt vor Ort.',
    'Mit einem provisorischen Schild ausprobieren.',
  ],
  kosten: [
    'Welche Ausgabe kennst du bereits?',
    'Hosting',
    'Grundtarif für eine Website',
    'Angebot des Anbieters',
  ],
  premortem: [
    'Was könnte die Umsetzung verhindern?',
    'Freigabe verspätet sich',
    'Prüftermin fehlt',
    'Vertretung vereinbaren',
  ],
  roadmap: [
    'Welches erste Ergebnis braucht das Team?',
    'Prototyp',
    'Ablauf abgestimmt',
    'Eine Testperson kann den Ablauf abschließen.',
  ],
  smart: [
    'Welche Veränderung kannst du beobachten?',
    'Weniger Rückfragen am Empfang',
    'Wöchentliche Strichliste',
    'Nach vier Wochen zehn Prozent weniger',
  ],
  message: [
    'Welche Aussage soll im Gedächtnis bleiben?',
    'Ein Besuch ist ohne Anmeldung möglich.',
    'Der Eintritt ist frei zugänglich.',
    'Bestätigung der Veranstaltungsleitung',
  ],
  raci: [
    'Welche Aufgabe braucht eine klare Zuständigkeit?',
    'Öffnungszeiten aktualisieren',
    'Redaktion',
    'Leitung der Verwaltung',
  ],
};
export function summary(m, rows, axes) {
  const fields = [...m.labels, ...(m.id === 'raci' ? ['Einbeziehen', 'Informieren'] : []), ...axes];
  return [
    m.title,
    ...rows.map((r) => {
      const values = [r.a, r.b, r.c, ...(m.id === 'raci' ? [r.consult, r.inform] : []), ...r.values];
      return fields
        .map((label, i) => label + ' – ' + (values[i] === '' ? 'offen' : (values[i] ?? 'offen')))
        .join(' · ');
    }),
  ].join('\n');
}

export const tasks = {
  journey: 'Den Weg deiner Besucher verstehen',
  touchpoints: 'Kontaktpunkte verbessern',
  blueprint: 'Übergaben im Ablauf klären',
  jobs: 'Bedürfnisse verstehen',
  ideen: 'Lösungswege ausprobieren',
  matrix: 'Ideen vergleichen',
  kosten: 'Kosten im ersten Jahr planen',
  premortem: 'Risiken früh erkennen',
  roadmap: 'Die Umsetzung planen',
  smart: 'Erfolg messbar machen',
  message: 'Die Kernbotschaft formulieren',
  raci: 'Zuständigkeiten klären',
};
