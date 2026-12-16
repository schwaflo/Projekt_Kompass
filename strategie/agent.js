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
    ...(kind==='kurzkonzept' || kind==='interviewfrage' ? {think:false}:{}),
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
  const eintragen = `updates: Übernimm auch konkrete Teilantworten als wörtliche Ausschnitte in die passenden Felder. Bewahre Zahlen, Orte und Namen. Fixierte Felder nicht ändern.
${annahme ? 'Schlage für das aktuelle Feld eine begründete Annahme vor, keine erfundenen Fakten. antwort_vage=false.' : 'antwort_vage nur dann true, wenn eine bestimmte Angabe für die nächste Entscheidung fehlt. Wenn true, frage in naechste_frage mit derselben Feld-ID gezielt nur nach dieser Lücke. Eine genannte Zuständigkeit ist bereits eine konkrete Antwort.'}`;
  const fragen = `${FRAGE_REGEL}
Stelle unter naechste_frage genau eine kurze, konkrete Frage zum wichtigsten offenen Feld. Keine SWOT-Abfrage. Leite Chancen und Risiken später selbst ab. Frage nur nach Zielen, Beobachtungen, Rahmenbedingungen oder Entscheidungen der Person. Leite Designempfehlungen und Fachwissen selbst als Impuls ab. Verlange niemals, dass die Person fremde Websites oder Marktdaten für dich analysiert. Alltagssprache, nur ein Gedanke, keine Fachwörter oder Sammelfragen. Greife ein Detail aus der letzten Antwort auf. Frage niemals pauschal nach einer konkreten Situation zu einem Feldnamen. Beispiel: Wenn die Lieferung der Inhalte bereits geklärt ist und noch die Freigabe fehlt, frage „Wer gibt die Inhalte vor der Veröffentlichung frei?“ Wähle die vorhandene Feld-ID. Bereits Geklärtes auslassen. Bei vager Antwort höchstens einmal zum selben Punkt nachhaken. Gib 2–3 unterschiedliche kurze Antwortbeispiele. Gibt es nichts mehr zu klären, lasse feld und frage leer.
Bei antwort_vage=true bleibe beim selben Feld und lasse den Impuls weg. Optional impuls mit art und text: ein präziser nächster Schritt, eine Idee oder ein Einwand, maximal zwei Sätze. Keine Floskeln. Bei fehlendem Mehrwert leer lassen.`;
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
    if (isOpen(f)) S.aktuell = frageAuftrag(f);
    else ui.editing = f.id;
  } else if (S.aktuell && (!isOpen(findField(S.aktuell.feld)) || Strategie.kosten.test(S.aktuell.frage))) {
    S.aktuell = naechsterAuftrag();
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

function frageErklaerung(f, q) {
  const hilfe = q.erklaerung || InterviewFragen.erklaerung(S, f, q);
  if (!hilfe) return '';
  return `<div class="impuls small" role="status">${esc(hilfe.text)}
    ${hilfe.beispiel ? `<div><b>Beispielantwort</b> · ${esc(hilfe.beispiel)}</div>` : ''}</div>`;
}

function erklaereFrage(eingetippt) {
  const q = S.aktuell,
    f = q && findField(q.feld);
  if (!f || ui.busy) return;
  if (eingetippt) delete S.entwuerfe?.[q.feld];
  if (q.hilfe && !eingetippt) {
    q.hilfe = false;
  } else if (q.erklaerung || InterviewFragen.erklaerung(S, f, q)) {
    q.hilfe = true;
  } else {
    return run('Die Frage wird erklärt …', async () => {
      const antwort = await strategieFrage(
        `Erkläre genau diese Frage in einem einfachen Satz: ${q.frage}
Projekt: ${strategieAkte(true)}
Schreibe in text, welche eine Angabe gebraucht wird und warum. Vermeide Fachbegriffe. Gib unter beispiel eine kurze, ausdrücklich hypothetische Beispielantwort. Die Person hat noch keine Antwort gegeben. Keine neuen Fragen.`,
        { type: 'object', properties: { text: S_STR, beispiel: S_STR }, required: ['text', 'beispiel'] },
        'hilfe'
      );
      if (
        !antwort.text.trim() ||
        (Strategie.ohneBudget(S) && Strategie.kosten.test(antwort.text + ' ' + antwort.beispiel))
      )
        throw new Error('Das Modell konnte diese Frage nicht erklären. Du kannst sie überspringen.');
      q.erklaerung = antwort;
      q.hilfe = true;
    });
  }
  save();
  render();
}

// Eine Fachfrage an den Kompass zurückgeben. Nur die spätere Auswahl der Person
// darf in die Projektakte, weder Recherchebitte noch Modellvorschlag.
async function fachvorschlag(q) {
  const thema = q.fachthema || q.frage;
  const schema = {
    type: 'object',
    properties: {
      empfehlung: S_STR,
      entscheidung: S_STR,
      optionen: { type: 'array', minItems: 2, maxItems: 3, items: S_STR }
    },
    required: ['empfehlung', 'entscheidung', 'optionen']
  };
  const antwort = await strategieFrage(
    `Projektstand: ${strategieAkte(true)}
Deine Beratungsaufgabe: ${thema}
Du hast keinen Internetzugang. Keine Behauptungen über andere Anbieter, aktuelle Zahlen oder angebliche Recherche. Gib in empfehlung eine fachliche Empfehlung für genau dieses Projekt mit einer kurzen Begründung aus Sicht der Zielgruppe. Bei Websites nenne zwei konkrete Gestaltungsmittel oder Funktionen und erkläre, welche Aufgabe sie erleichtern. Bei anderen Themen nenne passende Alternativen. Sind aktuelle Fakten nötig, sage genau, welche Quelle zur Prüfung fehlt. Maximal drei Sätze. Keine Quellen erfinden.
${FRAGE_REGEL}
Stelle in entscheidung eine einzige Frage, die nur die Person beantworten kann, etwa zu ihrem Ziel, ihren Prioritäten oder ihrer gewünschten Wirkung. Frage niemals nach Informationen über Dritte. Gib in optionen zwei oder drei unterschiedliche kurze mögliche Antworten auf diese Frage, die als persönliche Entscheidungen lesbar sind.`,
    schema,
    'beratung'
  );
  const f = findField(q.feld);
  if (!f || S.aktuell !== q) return;
  const erlaubt = (t) => t.trim() && (!Strategie.ohneBudget(S) || !Strategie.kosten.test(t));
  if (
    !erlaubt(antwort.empfehlung) ||
    /https?:\/\/|(?:habe|habe ich|ich habe).{0,70}(?:recherchiert|nachgeschaut|gefunden|untersucht)|laut (?:einer |der )?studie|die meisten (?:web|anbieter)/i.test(
      antwort.empfehlung
    )
  )
    throw new Error(
      'Diesen Vorschlag kann ich ohne Quellen nicht begründen. Du kannst einen eigenen Textauszug unter „Einträge“ ergänzen.'
    );
  if (
    q.fachthema &&
    InterviewFragen.passt(S, { frage: antwort.entscheidung }) &&
    !InterviewFragen.fachfrage(f, antwort.entscheidung) &&
    erlaubt(antwort.entscheidung)
  ) {
    const optionen = antwort.optionen.filter(erlaubt);
    if (optionen.length >= 2) {
      q.frage = antwort.entscheidung;
      if (!f.gesperrt && !f.wert) f.beschreibung = q.frage;
      q.vorschlaege = optionen;
      q.hilfe = false;
      delete q.erklaerung;
    }
  }
  q.tipp = antwort.empfehlung;
  q.individuell = true;
}
async function fachfrageAbfangen() {
  if (!InterviewFragen.vorbereiten(S) || S.aktuell.beobachtung) return;
  // Eine bereits verarbeitete Interviewantwort auch bei Abbruch der Beratung behalten.
  save();
  try {
    await fachvorschlag(S.aktuell);
  } catch (e) {
    ui.notice = 'Die individuelle Empfehlung ist ausgefallen. Du siehst eine allgemeine Orientierung.';
  }
}
function bittePruefen(eingetippt = false) {
  const q = S.aktuell;
  if (!q || ui.busy) return;
  if (eingetippt) delete S.entwuerfe?.[q.feld];
  if (!S.model || ui.conn === 'fehlt') return modellDialog();
  run('Der Kompass entwickelt einen Vorschlag …', () => fachvorschlag(q));
}

// Nach einem Abbruch am Limit kein zweiter Vollentwurf. Die Kurzfassung
// verwendet dieselbe Ergebnisansicht und übernimmt nur geprüfte Angaben.
async function kurzkonzept() {
  const basis = {ziel:S_STR,richtung:S_STR,idee:S_STR,grund:S_STR,risiko:S_STR,
    schritte:{type:'array',minItems:1,maxItems:3,items:S_STR}};
  let k;
  try {
    k=await strategieFrage(`Projekt: ${strategieAkte(true)}${konzeptKontext()}
Erstelle eine Kurzfassung. Eine Richtung, ein konkreter Vorschlag, eine Begründung, ein Risiko und bis zu drei umsetzbare Schritte. Pro Feld ein kurzer Satz. Keine erfundenen Fakten.`,
      {type:'object',properties:basis,required:Object.keys(basis)},'kurzkonzept');
  } catch(e) {
    if (!e.limit) throw e;
    if (S.ergebnis) throw new Error('Auch die Kurzfassung erreichte das Limit. Dein bisheriges Konzept bleibt erhalten.');
  }
  const fakt=id=>activeFields().find(f=>f.id===id && f.status==='bestaetigt')?.wert;
  const ziel=fakt('ziel')||k?.ziel||'Ziel noch festlegen';
  const idee=k?.idee||S.beschreibung;
  const name=k?.richtung||'Arbeitsstand';
  const schritte=k?.schritte||['Die offenen Punkte in der Projektakte prüfen','Einen ersten umsetzbaren Schritt festlegen'];
  const hinweis=k?'Kurzfassung nach erreichtem Ausgabelimit. Eine Strategie ohne zusätzliche Gestaltungsvarianten.':'Die KI erreichte erneut das Limit. Hier siehst du nur deine Projektangaben und allgemeine nächste Schritte.';
  ui.notice=hinweis;
  return {titel:S.titel,kurzbeschreibung:hinweis+' '+S.beschreibung,ziel_in_einem_satz:ziel,
    zielgruppe_kurz:fakt('zielgruppe')||'Noch offen',kernbotschaft:idee,erfolg_messbar:fakt('erfolg')||'Noch offen',
    strategien:[{name,idee,umsetzung:schritte,staerke:k?.grund||'Nicht bewertet',risiko:k?.risiko||'Nicht bewertet'}],
    empfehlung:{strategie:name,begruendung:k?.grund||'Keine Bewertung verfügbar.'},
    naechste_schritte:schritte.map(schritt=>({schritt,detail:''})),risiken:k?.risiko?[k.risiko]:[],
    offene_fragen:openFields().map(f=>f.label),leitfarbe:'#2F4BD8',schlagworte:[]};
}

const FRAGE_REGEL = `Prüfe zuerst, welche noch offene Entscheidung die Umsetzung am meisten verändert. Frage nach genau der fehlenden Angabe. Verwende in der Frage wörtlich einen konkreten Begriff aus der Projektbeschreibung oder einer bestätigten Antwort. Verknüpfe ihn mit einer Handlung oder Situation. Keine austauschbaren Fragen nach Ziel, Rahmen oder Wichtigkeit. Keine bereits beantworteten Punkte. Formuliere so, dass die Antwort eine konkrete Wahl zwischen möglichen nächsten Schritten ermöglicht.`;

function frageUmformulieren() {
  const alt = S.aktuell;
  if (!alt || ui.busy) return;
  if (!S.model || ui.conn === 'fehlt') return modellDialog();
  return run('Frage neu formulieren …', async () => {
    const neu = { ...alt, ...InterviewFragen.auftrag(findField(alt.feld), alt.frage) };
    S.aktuell = neu;
    await frageAbschliessen();
    if (S.aktuell === neu && neu.formulieren) {
      S.aktuell = alt;
      ui.notice = neu.pause;
    }
  });
}

function frageNeu() {
  const q = S.aktuell;
  if (!q?.formulieren || ui.busy) return;
  if (!S.model || ui.conn === 'fehlt') {
    q.pause = 'Verbinde ein Modell, um die Frage zu formulieren.';
    return modellDialog();
  }
  return run('Projektfrage formulieren …', () => frageAbschliessen());
}

// Einen fehlerhaften Entwurf isoliert korrigieren. Die abgeschlossene Interviewrunde
// darf auch bei Abbruch der Formulierung nicht erneut ausgeführt werden.
async function frageAbschliessen(limit = false) {
  const q = S.aktuell;
  const f = q && findField(q.feld);
  if (!f || !Strategie.erlaubt(S, f)) {
    if (q) S.aktuell = naechsterAuftrag();
    return;
  }
  if (!q.formulieren && !limit && InterviewFragen.fachfrage(f, q.frage) && !InterviewFragen.analysefrage(q.frage)) {
    await fachfrageAbfangen();
    if (q.individuell && InterviewFragen.bezogen(S, q)) return;
    Object.assign(q, InterviewFragen.auftrag(f, q.fachthema));
    q.pause = 'Aus dem Vergleich ergab sich noch keine konkrete Frage für dein Projekt.';
    return;
  }
  if (!q.formulieren && InterviewFragen.bezogen(S, q) && !InterviewFragen.fachfrage(f, q.frage)) return;
  if (!q.formulieren) Object.assign(q, InterviewFragen.auftrag(f, q.frage));
  q.pause = limit ? 'Die KI hat ihr Ausgabelimit erreicht. Deine Angaben bleiben erhalten.' :
    'Die KI konnte noch keine konkrete Frage zu diesem Punkt formulieren. Deine Angaben bleiben erhalten.';
  save();
  if (limit) return;
  const schema = {
    type:'object',
    properties:{bezug:S_STR, frage:S_STR, vorschlaege:{type:'array', maxItems:3, items:S_STR}},
    required:['bezug','frage','vorschlaege']
  };
  const zuletzt = S.verlauf.slice(-2).map(v => [Strategie.clip(v.frage,140), Strategie.clip(v.antwort,200)]);
  try {
    const neu = await strategieFrage(`Projektstand: ${strategieAkte(true)}
Letztes Gespräch: ${JSON.stringify(zuletzt)}
Offener Punkt: ${JSON.stringify([f.label, Strategie.clip(f.beschreibung,150)])}
${q.teil ? 'Ergänze nur die fehlende Information zu dieser Teilantwort: '+Strategie.clip(q.teil,200) : ''}
${q.entwurf ? 'Verworfener Entwurf (zu allgemein, fachfremd oder wiederholt): '+JSON.stringify(q.entwurf) : ''}
${FRAGE_REGEL}
Liefere nur eine kurze Frage zum offenen Punkt. Unter bezug genau einen markanten Begriff wörtlich aus der Beschreibung oder einer Nutzerantwort wählen und in frage verwenden. Keine Annahmen als Fakten. Frage nur nach Wissen der Person. Zwei kurze optionale Antwortbeispiele unter vorschlaege, sonst [].`, schema, 'interviewfrage');
    if (q !== S.aktuell || neu.frage.trim().toLowerCase() === q.entwurf?.trim().toLowerCase() ||
        !neu.bezug.trim() || !InterviewFragen.bezogen(S, neu, neu.bezug.trim()) ||
        InterviewFragen.fachfrage(f, neu.frage)) return;
    q.frage = neu.frage.trim();
    q.vorschlaege = neu.vorschlaege.filter(t => t.trim() && (!Strategie.ohneBudget(S) || !Strategie.kosten.test(t)));
    delete q.formulieren;
    delete q.pause;
    delete q.entwurf;
    delete q.erklaerung;
    q.hilfe = false;
  } catch (e) {
    q.pause = e.message;
  }
}
