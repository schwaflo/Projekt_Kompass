/* Wird als klassisches Skript geladen, damit die Analyse auch per Doppelklick läuft. */
function profilKey() {
  return 'kompass.profil.1:' + JSON.stringify([S.provider, apiBase(), S.model]);
}
function modellProfil() {
  try {
    return JSON.parse(localStorage.getItem(profilKey())) || null;
  } catch {
    return null;
  }
}
function anwendenProfil() {
  const p = modellProfil();
  ui.rfStufe = RF_STUFEN.includes(p?.format) ? p.format : null;
  ui.sessionNoThink = false;
  ui.thinkUnsupported = false;
  ui.thinkIgnored = false;
}
async function pruefeModell() {
  const start = now(),
    key = profilKey();
  const schema = {
    type: 'object',
    properties: { ort: S_STR, personen: S_STR, frage: S_STR },
    required: ['ort', 'personen', 'frage']
  };
  const res = await llm(
    'Ort am Anfang: Bremen. Wir planen einen Lesekreis für 12 Personen. Budget bewusst ausgelassen. Extrahiere Ort und Personenzahl als Ziffernfolge. Stelle genau eine deutsche Frage zum Termin, keine Kostenfrage.',
    schema,
    'probe',
    { system: 'Antworte als JSON mit ort, personen und frage.', think: false }
  );
  const formatOK = !Strategie.pruefe(res, schema);
  const kontext = res.ort === 'Bremen',
    extraktion = res.personen === '12';
  const regeln =
    typeof res.frage === 'string' &&
    !Strategie.kosten.test(res.frage) &&
    /wann|welch|termin|datum|uhrzeit/i.test(res.frage) &&
    res.frage.split('?').length === 2;
  const profil = {
    format: isOpenAI() ? ui.rfStufe || 'json_schema' : 'ollama',
    formatOK,
    kontext,
    extraktion,
    regeln,
    kurz: !(formatOK && kontext && extraktion && regeln),
    ms: Math.round(now() - start)
  };
  try {
    localStorage.setItem(key, JSON.stringify(profil));
  } catch {
    ui.notice = 'Modellprofil konnte nicht gespeichert werden.';
  }
}
function strategieAkte(kurz = false) {
  const v = vertiefungenKontext();
  if (Strategie.ohneBudget(S)) delete v.kosten;
  return JSON.stringify(Strategie.kontext(S, v, kurz));
}
function kreativTemp() {
  return [0.2, 0.35, 0.5, 0.65, 0.8][S.kreativgrad - 1];
}
async function strategieFrage(prompt, schema, kind, extra = '') {
  const kreativ = ['result', 'ideen', 'mod_ideen'].includes(kind);
  return llm(prompt, schema, kind, {
    system: Strategie.auftrag(S, kind) + '\n' + extra,
    validieren: true,
    temperature: kreativ ? kreativTemp() : kind === 'extrakt' ? 0.1 : 0.3
  });
}
async function profilVorInterview() {
  if (!isLocalHost(apiBase()) || !S.model || modellProfil() || ui.kurzProfil === profilKey()) return;
  try {
    await pruefeModell();
  } catch (err) {
    if (err.message.startsWith('Abgebrochen') || ui.conn === 'auth') throw err;
    ui.notice = 'Der Modelltest war nicht eindeutig. Die Analyse läuft mit getrennten Schritten.';
    ui.kurzProfil = profilKey();
  }
}
async function interviewRunde(cur, antwort, annahme) {
  await profilVorInterview();
  const kurz = modellProfil()?.kurz ?? ui.kurzProfil === profilKey();
  const kontext = strategieAkte(true);
  const verlauf = S.verlauf.slice(-3).map((v) => [Strategie.clip(v.frage, 150), Strategie.clip(v.antwort, 180)]);
  const basis = `Projektstand: ${kontext}
Letzte Fragen und Antworten: ${JSON.stringify(verlauf)}
Aktuell (${cur.feld}): ${cur.frage}
Antwort: ${antwort}`;
  const eintragen = `updates: Übernimm ausdrücklich genannte Informationen als wörtliche Ausschnitte in die passenden Felder. Bewahre Zahlen, Orte und Namen. Fixierte Felder nicht ändern.
${annahme ? 'Schlage für das aktuelle Feld eine begründete Annahme vor, keine erfundenen Fakten. antwort_vage=false.' : 'antwort_vage nur dann true, wenn für die nächste Entscheidung eine Konkretisierung unverzichtbar ist.'}`;
  const fragen = `Stelle unter naechste_frage genau eine kurze, konkrete Frage zum wichtigsten offenen Feld. Greife ein Detail aus der letzten Antwort auf. Wähle die vorhandene Feld-ID. Bereits Geklärtes auslassen. Bei vager Antwort höchstens einmal zum selben Punkt nachhaken. Gib 2–3 unterschiedliche kurze Antwortbeispiele. Gibt es nichts mehr zu klären, lasse feld und frage leer.
Optional impuls mit art und text: ein präziser nächster Schritt, eine Idee oder ein Einwand, maximal zwei Sätze. Keine Floskeln. Bei fehlendem Mehrwert leer lassen.`;
  if (kurz) {
    const { updates, antwort_vage, naechste_frage, impuls } = TURN_SCHEMA.properties;
    const a = await strategieFrage(
      basis + '\n' + eintragen,
      { type: 'object', properties: { updates, antwort_vage }, required: ['updates', 'antwort_vage'] },
      'extrakt'
    );
    const b = await strategieFrage(
      basis + '\nNeue Angaben: ' + JSON.stringify(a) + '\n' + fragen,
      { type: 'object', properties: { naechste_frage, impuls }, required: ['naechste_frage'] },
      'turn'
    );
    return {
      updates: a.updates,
      antwort_vage: a.antwort_vage,
      naechste_frage: b.naechste_frage,
      impuls: b.impuls,
      ablauf_aenderungen: []
    };
  }
  return strategieFrage(
    `${basis}
${eintragen}
${fragen}
ablauf_aenderungen nur bei neuen Erkenntnissen, sonst []. Bei Widerspruch pruefen, bei wichtiger Lücke feld_hinzufuegen mit feld, label und beschreibung als Frage. Neue Phasen und Änderungen der Komplexität nur vorschlagen. Jede Änderung kurz begründen.`,
    TURN_SCHEMA,
    'turn'
  );
}

function starteIdeen() {
  const thema = $('#desc').value.trim();
  if (!thema) {
    ui.error = 'Nenne ein Thema oder Problem für deine Ideen.';
    render();
    return;
  }
  S.beschreibung = thema;
  run('Der Kompass entwickelt Ideen …', async () => {
    const schema = {
      type: 'object',
      properties: {
        ideen: {
          type: 'array',
          minItems: 2,
          maxItems: 3,
          items: {
            type: 'object',
            properties: { titel: S_STR, idee: S_STR, versuch: S_STR },
            required: ['titel', 'idee', 'versuch']
          }
        }
      },
      required: ['ideen']
    };
    const res = await strategieFrage(
      'Thema: ' +
        thema +
        '\nEntwickle drei grundverschiedene Projektideen mit jeweils einem anschaulichen Titel, einer konkreten Lösung und einem ersten kleinen Versuch. Keine erfundenen Fakten.',
      schema,
      'ideen'
    );
    S.ideen = res.ideen;
    S.ideenThema = thema;
  });
}
function budgetWahl(wert) {
  S.budget = wert;
  if (wert === 'aktiv') {
    let f = allFields().find(Strategie.geldFeld);
    if (!f) {
      const ph = S.phasen.at(-1);
      f = makeField(
        {
          id: 'budget',
          label: 'Budget',
          beschreibung: 'Welche Ausgaben sind realistisch und welche Grenze möchtest du setzen?'
        },
        ph.id
      );
      ph.felder.push(f);
    }
    f.skipped = false;
    if (isOpen(f)) S.aktuell = genericQuestion(f);
    else ui.editing = f.id;
  } else if (S.aktuell && (!isOpen(findField(S.aktuell.feld)) || Strategie.kosten.test(S.aktuell.frage))) {
    S.aktuell = nextFallback();
  }
  addLog('Kostenrahmen', { aus: 'Bewusst ausgeklammert', spaeter: 'Zurückgestellt', aktiv: 'Einbezogen' }[wert]);
  save();
  render();
}
function konzeptKontext() {
  const r = S.ergebnis;
  if (!r) return '';
  const erledigt = r.naechste_schritte.filter((_, i) => S.check?.['s' + i]).map((x) => x.schritt);
  const entscheidung = S.notizen.find((n) => n.strategie);
  return (
    (entscheidung ? '\nVerbindliche Wahl der Person, hat Vorrang vor früherer Empfehlung: ' + entscheidung.text : '') +
    '\nBisherige Empfehlung und erledigte Schritte: ' +
    JSON.stringify({ empfehlung: r.empfehlung, erledigt }) +
    '\nPasse die Strategie an die neuesten Beobachtungen und Entscheidungen an. Wiederhole abgeschlossene Arbeit nicht als neue Aufgabe.'
  );
}
function schrittGrenzen(r) {
  if (!Strategie.ohneBudget(S)) return;
  r.offene_fragen = r.offene_fragen.filter((x) => !Strategie.kosten.test(x));
  r.naechste_schritte = r.naechste_schritte.filter((x) => !Strategie.kosten.test(x.schritt + ' ' + x.detail));
  r.risiken = r.risiken.filter((x) => !Strategie.kosten.test(x));
  for (const st of r.strategien) if (st.umsetzung) st.umsetzung = st.umsetzung.filter((x) => !Strategie.kosten.test(x));
}
