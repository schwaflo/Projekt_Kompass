// Eine Zeile ist eine Station, eine Alternative oder eine prüfbare Aussage.
// Die letzten beiden Felder sind Handlungsregel und mögliche Anschlussmethode.
const rules = {
  journey: [
    'Erlebnis analysieren',
    'Weg',
    'Station',
    'Beobachtung',
    'Verbesserung',
    'Ordne die Stationen in Besuchsreihenfolge. Bewerte das Erlebnis aus Sicht der betroffenen Person von 1 (frustrierend) bis 5 (sehr gut). Lass unklare Werte offen.',
    'Teste die schwächste Station zuerst. Beobachte, ob die Person ohne Hilfe weiterkommt.',
    'touchpoints',
  ],
  touchpoints: [
    'Erlebnis analysieren',
    'Kette',
    'Kontaktpunkt',
    'Informationsbedarf',
    'Änderung',
    'Folge einer einzelnen Person vom ersten Kontakt bis zur Handlung. Unterscheide vor Ort, digital und persönlich.',
    'Prüfe direkt am Kontaktpunkt, ob die Information vor der Entscheidung sichtbar ist.',
    'blueprint',
  ],
  blueprint: [
    'Erlebnis analysieren',
    'Kette',
    'Sichtbare Aktion',
    'Interner Ablauf',
    'Übergabe',
    'Für jede Aktion muss klar sein, wie die Information intern weitergeht und wer sie erhält.',
    'Gehe die Übergabe mit beiden Beteiligten durch. Prüfe, wie ein Ausfall auffällt.',
    'raci',
  ],
  jobs: [
    'Erlebnis analysieren',
    'Kette',
    'Situation',
    'Gewünschte Veränderung',
    'Erfolgssignal',
    'Beschreibe einen konkreten Anlass aus dem Alltag. Formuliere den Bedarf ohne eine bestimmte Lösung vorauszusetzen.',
    'Frage eine betroffene Person nach dem letzten tatsächlichen Vorfall. Vergleiche ihn mit der Annahme.',
    'ideen',
  ],
  ideen: [
    'Lösungen entwickeln',
    'Kette',
    'Ansatz',
    'Veränderung',
    'Kleinster Test',
    'Ersetze ein Element, kombiniere zwei Schritte oder kehre die Abfolge um. Entwickle je Variante einen günstigen Test.',
    'Teste Varianten unter denselben Bedingungen, bevor du sie bewertest.',
    'matrix',
  ],
  matrix: [
    'Entscheiden',
    'Matrix',
    'Option',
    'Begründung',
    'Nächster Versuch',
    'Vergleiche Alternativen für dasselbe Ziel. Bewerte Aufwand und Wirkung von 1 (gering) bis 5 (hoch) für denselben Zeitraum.',
    'Prüfe die stärkste offene Annahme mit einem kleinen Versuch, bevor du Ressourcen bindest.',
    'roadmap',
  ],
  kosten: [
    'Entscheiden',
    'Kosten',
    'Kostenposition',
    'Berechnungsgrundlage',
    'Quelle',
    'Erfasse einmalige und monatliche Ausgaben in Euro. Setze nur bestätigte Nullbeträge auf 0. Die Grafik vergleicht das erste Jahr.',
    'Prüfe zuerst den größten Kostenblock anhand eines Angebots. Laufende Ausgaben wirken auch nach dem ersten Jahr.',
    'matrix',
  ],
  premortem: [
    'Entscheiden',
    'Matrix',
    'Risiko',
    'Frühwarnsignal',
    'Gegenmaßnahme',
    'Stelle dir vor, das Projekt sei gescheitert. Schätze Eintritt und Schadenshöhe je Ursache auf einer Skala von 1 bis 5 ein.',
    'Lege fest, wer beim ersten Warnsignal handelt. Auch seltene Risiken mit großem Schaden separat prüfen.',
    'raci',
  ],
  roadmap: [
    'Umsetzen',
    'Etappen',
    'Etappe',
    'Voraussetzung',
    'Abnahmekriterium',
    'Ordne Etappen nach ihren Abhängigkeiten. Jede Etappe braucht ein überprüfbares Ergebnis, bevor die nächste beginnt.',
    'Prüfe die Voraussetzung der ersten Etappe und vereinbare die Abnahme.',
    'raci',
  ],
  smart: [
    'Umsetzen',
    'Kette',
    'Konkretes Ziel',
    'Messmethode',
    'Zielwert und Termin',
    'Definiere eine beobachtbare Veränderung. Prüfe, ob Ausgangswert und Zielwert mit derselben Methode messbar sind.',
    'Erhebe den Ausgangswert vor Projektbeginn und lege den zweiten Messzeitpunkt fest.',
    'roadmap',
  ],
  message: [
    'Lösungen entwickeln',
    'Botschaften',
    'Kernaussage',
    'Begründung',
    'Beleg',
    'Formuliere pro Karte eine Aussage aus Sicht der Zielgruppe. Ordne jeder Aussage eine überprüfbare Quelle zu.',
    'Lass eine Person nach kurzer Betrachtung die Hauptaussage wiedergeben.',
    'touchpoints',
  ],
  raci: [
    'Umsetzen',
    'Rollen',
    'Aufgabe',
    'Ausführung',
    'Freigabe',
    'Benenne pro Aufgabe genau eine freigebende Stelle. Trenne sie von Ausführung, Beratung und Information.',
    'Lass die genannten Personen die Rollen und den Übergabeweg bestätigen.',
    'roadmap',
  ],
};
export const library = Object.fromEntries(
  Object.entries(rules).map(([id, [group, chart, a, b, c, guide, action, next]]) => {
    const [title, why] = StrategieMethoden.katalog[id];
    return [id, { id, title, why, group, chart, labels: [a, b, c], guide, action, next }];
  }),
);
export const axes = (id) =>
  ({
    journey: ['Erlebnis'],
    matrix: ['Aufwand', 'Wirkung'],
    premortem: ['Eintritt', 'Schaden'],
    kosten: ['Einmalig (€)', 'Monatlich (€)'],
  })[id] || [];
export const complete = (id, r) => axes(id).every((_, i) => Number.isFinite(r.values[i]));
export function evaluate(id, rows) {
  const known = rows.filter((r) => complete(id, r));
  const missing = rows.length - known.length;
  const score = (r) => {
    const [a, b] = r.values;
    return id === 'journey' ? -a : id === 'kosten' ? a + 12 * b : id === 'matrix' ? b - a : a * b;
  };
  const first = axes(id).length ? [...known].sort((a, b) => score(b) - score(a))[0] : rows[0];
  return {
    missing,
    first,
    total: id === 'kosten' && !missing && known.length ? known.reduce((sum, r) => sum + score(r), 0) : null,
  };
}
export function recommend(p) {
  // Keine Ideen oder unbestätigten Modellannahmen als Projektbelege verwenden.
  const texts = [
    p.brief,
    ...p.facts,
    ...p.decisions,
    ...(p.context?.facts || []),
    ...(p.context?.decisions || []),
  ].filter(Boolean);
  const eligible = Object.keys(library).filter((id) => id !== 'kosten' || !p.noCosts);
  const hits = new Map();
  for (const text of texts) {
    const s = Strategie.init({ beschreibung: text, phasen: [], budget: p.noCosts ? 'aus' : 'aktiv' });
    s.abgelehnt = ['problem', 'zielgruppe', 'inhalte', 'stakeholder', 'swot'];
    for (const h of StrategieMethoden.empfehlungen(s)) {
      const old = hits.get(h.id);
      hits.set(h.id, { ...h, score: (old?.score || 0) + 2 });
    }
  }
  const extra = {
    message: /plakat|flyer|broschür|redaktion|inhalt/i,
    journey: /website|webseite|shop|buchung|anmeldung/i,
    blueprint: /pflege|webflow|cms/i,
    premortem: /risiko|gefahr/i,
    jobs: /zielgruppe|problem|idee/i,
    roadmap: /zeitplan|launch/i,
  };
  for (const id of eligible) {
    const kontext = texts.find((t) => extra[id]?.test(t));
    if (kontext && !hits.has(id)) hits.set(id, { id, kontext, score: 1 });
  }
  // Konkrete Entscheidungen haben Vorrang vor allgemeinen Projekttypen.
  const profiles = [
    [
      'raci',
      /wer (soll|darf|kann|wird|übernimmt|pflegt|entscheidet|gibt)|zuständig|verantwort|freigabe/i,
      /pflege|redaktion|inhalt|cms|website|webflow/i,
      'Inhaltspflege und Veröffentlichung können bei verschiedenen Personen liegen. Trenne beide Rechte.',
      'Wer bearbeitet die Inhalte und wer gibt die Änderungen vor der Veröffentlichung frei?',
    ],
    [
      'raci',
      /verantwort|wer übernimmt|zuständig|freigabe/i,
      /team|abteilung|partner|aufgabe|rolle/i,
      'Unklare Zuständigkeiten können die Übergabe blockieren. Benenne pro Aufgabe eine entscheidende Stelle.',
      'Wer entscheidet bei einer offenen Übergabe verbindlich?',
    ],
    [
      'blueprint',
      /übergab|prozess|wartezeit|ablauf/i,
      /intern|abteilung|team|service|antrag/i,
      'Ein sichtbarer Engpass kann durch eine interne Übergabe entstehen. Verfolge einen Fall über beide Seiten.',
      'An welcher Stelle wartet der nächste Bearbeiter auf Informationen?',
    ],
    [
      'journey',
      /besuch|gäste|kunden|patient|nutzer/i,
      /orientier|verirr|nicht finden|finden .{0,30}nicht|eingang|weg |anreise/i,
      'Bei der Orientierung zählt die Reihenfolge der Entscheidungen. Vergleiche die Stationen vor und nach der ersten Hürde.',
      'Wo müssen Menschen zum ersten Mal selbst entscheiden, welchen Weg sie nehmen?',
    ],
    [
      'matrix',
      /auswahl|abwägen|prioris|vergleich|entschei/i,
      /varianten|ideen|alternative|oder |optionen/i,
      'Die Alternativen brauchen einen gemeinsamen Maßstab. Trenne erwarteten Nutzen und nötigen Einsatz.',
      'Welche Wirkung sollen alle Optionen im selben Zeitraum erreichen?',
    ],
    [
      'kosten',
      /kosten|budget|finanzier/i,
      /monat|laufend|einmalig|lizenz|anschaffung|betrieb/i,
      'Einmalige und wiederkehrende Ausgaben lassen sich über das erste Jahr vergleichen.',
      'Welche Gebühren fallen auch nach dem Start jeden Monat an?',
    ],
    [
      'roadmap',
      /frist|termin|bis |deadline/i,
      /start|launch|eröffnung|veranstaltung|pilot/i,
      'Der Starttermin setzt eine Grenze. Plane rückwärts von der letzten notwendigen Freigabe.',
      'Welches Ergebnis muss vor dem Start abgenommen sein?',
    ],
    [
      'premortem',
      /ausfall|fehler|riskant|risiko/i,
      /betrieb|sicher|abhängig|liefer|system/i,
      'Eine Störung kann den Betrieb betreffen. Bewerte Häufigkeit und Folgen getrennt.',
      'Woran erkennt das Team einen drohenden Ausfall frühzeitig?',
    ],
    [
      'message',
      /kampagne|flyer|pitch|botschaft|plakat/i,
      /überzeug|informier|kommunizier|erreich|aufmerksam/i,
      'Die Zielgruppe soll eine zentrale Aussage behalten. Verknüpfe diese mit einem belastbaren Beleg.',
      'Welche Aussage muss nach einem kurzen Blick hängen bleiben?',
    ],
  ];
  for (const [id, a, b, reason, question] of profiles) {
    if (!eligible.includes(id) || hits.get(id)?.reason) continue;
    const first = texts.find((t) => a.test(t)),
      second = texts.find((t) => b.test(t));
    if (first && second)
      hits.set(id, {
        id,
        reason,
        frage: question,
        kontext: [...new Set([first, second])].join(' · '),
        score: 10 + (hits.get(id)?.score || 0),
      });
  }
  const count = new Set([...p.ideas, ...(p.context?.ideas || [])]).size;
  if (count >= 2 && !hits.get('matrix')?.reason)
    hits.set('matrix', {
      id: 'matrix',
      kontext: count + ' gespeicherte Ideen zum Vergleichen',
      score: 4,
    });
  if (!hits.size) hits.set('jobs', { id: 'jobs', kontext: p.brief, score: 1 });
  return [...hits.values()].filter((h) => eligible.includes(h.id)).sort((a, b) => b.score - a.score);
}
export function advice(id, rows) {
  const m = library[id],
    { first, missing } = evaluate(id, rows);
  if (!rows.length) return m.guide;
  if (missing)
    return (
      'Bei ' +
      missing +
      ' von ' +
      rows.length +
      ' Einträgen fehlen Werte. Ergänze sie erst, wenn du eine Grundlage dafür hast.'
    );
  if (id === 'matrix' && rows.length < 2)
    return 'Für einen Vergleich brauchst du eine zweite Option mit demselben Ziel.';
  if (id === 'raci' && rows.some((r) => !r.consult || !r.inform))
    return 'Kläre, wer vorab einbezogen und wer nach der Entscheidung informiert wird. Sind keine weiteren Rollen nötig, trage „niemand“ ein.';
  const gap = rows.find((r) => !r.b || !r.c);
  if (gap) return 'Ergänze bei „' + gap.a + '“ noch das Feld „' + m.labels[gap.b ? 2 : 1] + '“. ' + m.action;
  const focus = {
    journey: 'Niedrigste Bewertung',
    matrix: 'Größte Differenz aus Wirkung und Aufwand',
    kosten: 'Höchste Kosten im ersten Jahr',
    premortem: 'Höchstes Produkt aus Eintritt und Schaden',
  };
  return (focus[id] ? focus[id] + ' bei „' + first.a + '“. ' : '') + m.action;
}
