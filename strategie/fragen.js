/* Regeln für verständliche Fragen, auch wenn ein Modell keine passende Nachfrage liefert. */
globalThis.InterviewFragen = (() => {
  const hilfe =
    /^(?:(?:nein|ähm|sorry|hä)[\s,.:!-]+)?(?:(?:(?:was |wie )?(?:genau )?meinst du|beziehst du dich auf|geht es (?:dir )?um) [^?]+\?|was (?:genau )?meinst du(?: (?:genau|damit|damit genau|mit der frage))?|was (?:heißt|bedeutet) das(?: genau)?|(?:ich )?verstehe? (?:ich )?(?:das |die frage )?nicht|ich verstehe (?:die frage|das) nicht|(?:kannst du )?(?:das |die frage )?(?:bitte )?(?:einfacher (?:sagen|formulieren)|anders formulieren|erklären)|wie ist das gemeint|frage unklar|hä)[\s?!.]*$/i;
  // Bitten um Unterstützung sind keine Angaben über das Projekt.
  const nachsehen =
    /^(?:(?:ich )?(?:weiß ich nicht|weiß es nicht|keine ahnung|nein|ja|bitte)[,.\s]+)?(?:(?:kannst|könntest|würdest) du (?:das |da |dazu |für mich |mir |bitte |selbst |mal |kurz |im internet |online )*(?:nachschauen|nachsehen|nachgucken|recherchieren|rausfinden|herausfinden|prüfen|suchen|was vorschlagen|einen vorschlag machen)|(?:schau|sieh|guck) (?:das |bitte |mal |selbst |online )*nach|recherchier(?:e)?(?: das)?(?: bitte)?|was (?:würdest du (?:empfehlen|vorschlagen)|empfiehlst du|schlägst du vor))[\s?!.]*$/i;
  const vergleich = /wettbewerb|konkurren|mitbewerber|benchmark|branchenvergleich|marktanalyse|vergleichsseiten/i;
  const extern =
    /(?:andere[nrs]?|ähnliche[nrs]?|vergleichbare[nrs]?|führende[nrs]?)\s+(?:[\p{L}-]+[\s-]+){0,3}(?:websites?|webseiten?|seiten|internetauftritte|portale?|anbieter|unternehmen|organisationen|projekte|firmen|produkte|apps?)\b|branchenüblich|best practices|marktstandard/iu;
  const persoenlich =
    /(?:gefällt|gefallen|magst|bevorzugst|wünschst|kennst du|kennst ihr|kennt ihr|inspirier|als vorbild|unterscheiden|abheben|dir wichtig|euch wichtig|für dich|für euch|eure? erfahrung|deine erfahrung|ihr schon|du schon|möchtest du|wollt ihr)/i;
  function analysefrage(t) {
    return /\bswot\b|(?:was|welche|wo).{0,35}\b(?:chancen|stärken|schwächen|potenziale)\b/i.test(t);
  }
  function fachfrage(f, frage) {
    if (!frage || persoenlich.test(frage)) return false;
    return (
      analysefrage(frage) || extern.test(frage) ||
      vergleich.test(frage) ||
      (vergleich.test(thema(f)) && /(?:andere|ähnlich|vergleichbar|üblich|standard|typisch|wie machen)/i.test(frage))
    );
  }

  // Lokale Orientierung ist sofort verfügbar, auch beim Öffnen eines älteren Interviews.
  function orientierung(s, frage) {
    const web = /web(?:site|seite|design)|homepage|internetauftritt|relaunch/i.test(
      [frage, s.beschreibung, s.typ].join(' ')
    );
    if (analysefrage(frage)) {
      return web ? {
        frage:'Bei welcher Aufgabe brauchen Besucher der Website heute am häufigsten Hilfe?',
        tipp:'Ich würde mit den häufigsten Rückfragen beginnen. Wenn zum Beispiel viele Anrufe die Anfahrt betreffen, wäre eine gut sichtbare Wegbeschreibung ein erster Ansatz.',
        vorschlaege:[]
      } : {
        frage:'Was funktioniert heute bereits so gut, dass du es beibehalten möchtest?',
        tipp:'Ich würde zuerst festhalten, was sich in der Praxis bewährt hat. Daraus kann ich später Stärken und mögliche Verbesserungen ableiten.',
        vorschlaege:[]
      };
    }
    if (web && /gestaltung|design|aussehen|farb|optik|layout|gestaltet|visuell|typografie/i.test(frage)) {
      return {
        frage: 'Welchen Eindruck soll eure Website beim ersten Besuch vermitteln?',
        tipp: 'Ich würde die wichtigste Aufgabe direkt auf der Startseite sichtbar machen. Mit klaren Überschriften, gut lesbarer Schrift und einer Akzentfarbe für die wichtigste Aktion lässt sich der Blick gezielt führen.',
        vorschlaege: ['Ruhig und vertrauenswürdig', 'Persönlich und einladend', 'Sachlich und übersichtlich']
      };
    }
    if (web) {
      return {
        frage: 'Was sollen Besucher auf eurer Website als Erstes erledigen können?',
        tipp: 'Ich würde den häufigsten Besuchsgrund als direkten Einstieg anbieten und die wichtigsten Kontaktmöglichkeiten auch auf dem Handy leicht erreichbar machen.',
        vorschlaege: [
          'Eine Information finden',
          'Die richtige Ansprechperson erreichen',
          'Einen Vorgang online erledigen'
        ]
      };
    }
    return {
      frage: 'Was soll für die Menschen, die du erreichen willst, einfacher werden?',
      tipp: 'Ich würde die häufigste Schwierigkeit als Ausgangspunkt nehmen und zwei Lösungswege daran vergleichen, wie viel Aufwand sie den Betroffenen ersparen.',
      vorschlaege: []
    };
  }
  function vorbereiten(s) {
    const q = s.aktuell;
    if (!q || q.fachthema) return false;
    const f = s.phasen.flatMap((p) => p.felder).find((x) => x.id === q.feld);
    if (!f || !Strategie.erlaubt(s, f) || !fachfrage(f, q.frage)) return false;
    q.fachthema = q.frage;
    if (analysefrage(q.frage)) {
      q.beobachtung = true;
      if (f.wert && !f.gesperrt) q.teil = f.wert;
    }
    Object.assign(q, orientierung(s, q.frage), { nachfrage: false, hilfe: false });
    delete q.erklaerung;
    if (!f.wert && !f.gesperrt) {
      f.beschreibung = q.frage;
      if (q.beobachtung) f.label = 'Erfahrungen aus der Praxis';
      else if (vergleich.test(f.label)) f.label = 'Eigene Prioritäten';
    }
    return true;
  }
  function bitteBereinigen(s) {
    for (const f of s.phasen.flatMap((p) => p.felder)) {
      if (!f.gesperrt && nachsehen.test(f.wert?.trim() || '')) {
        f.wert = '';
        f.status = 'leer';
      }
    }
    const q = s.aktuell;
    if (q && nachsehen.test(q.teil?.trim() || '')) {
      delete q.teil;
      q.nachfrage = false;
    }
    s.verlauf = s.verlauf.filter((v) => !nachsehen.test(v.antwort?.trim() || ''));
    vorbereiten(s);
  }

  const floskel =
    /(?:was soll bei .+ am ende feststehen|eine konkrete situation beschreiben|was ist bei .+ für dein vorhaben entscheidend|was weißt du schon zu|kannst du (?:das|dies) (?:konkretisieren|genauer|näher)|kannst du (?:mir )?mehr (?:dazu|darüber) (?:sagen|erzählen)|was meinst du damit|was genau meinst du|was ist dir dabei wichtig)/i;
  const rollen = /stakeholder|beteiligte|zuständigkeit|verantwortliche|entscheidungsträger|freigabe/i;
  const freigabe =
    /entscheidet|entscheidungsrecht|genehmigt|gibt .{0,80}frei\b|gibt .{0,40}freigabe|freigabe (?:macht|erteilt|durch|liegt|übernimmt)|letzte wort/i;
  const lieferung = /liefert|stellt .{0,40}bereit|schreibt|erstellt|inhalte kommen|inhalte liefert/i;
  const inhalte = /inhalte|texte|artikel|webseite|website|bilder|redaktion/i;
  const thema = (f) => f.id + ' ' + f.label;
  const istaussage = (a) =>
    !!a &&
    !hilfe.test(a.trim()) &&
    !nachsehen.test(a.trim()) &&
    !/^(?:alle|egal|irgendwie|weiß ich nicht|keine ahnung|keine angabe|unklar|noch offen)[.!\s]*$/i.test(a.trim());
  function klar(t) {
    return (
      typeof t === 'string' &&
      !floskel.test(t) &&
      !/\bstakeholder\b/i.test(t) &&
      /^[^?]+\?$/.test(t.trim()) &&
      !/(?:,|\bund\b|\bsowie\b)\s*(?:wer|wem|wen|was|wann|wo|wie|warum|welche\w*|woran|womit|wieviel)\b/i.test(t)
    );
  }
  function passt(s, q) {
    return klar(q?.frage) && Strategie.frageOK(s, q);
  }
  function bereich(s, f, antwort = '') {
    const feld = thema(f);
    if (rollen.test(feld)) {
      if (inhalte.test(antwort) && lieferung.test(antwort) && !freigabe.test(antwort)) {
        return [
          'Wer gibt die Inhalte vor der Veröffentlichung frei?',
          'Du hast schon gesagt, wer die Inhalte liefert. Jetzt geht es darum, wer am Ende Ja oder Nein sagen darf.',
          'Die Leitung prüft die Texte und gibt sie frei.'
        ];
      }
      if (freigabe.test(antwort)) {
        if (lieferung.test(antwort)) return null;
        return [
          'Wer übernimmt die praktische Umsetzung?',
          'Die Entscheidung ist geklärt. Hier geht es um die Person oder das Team, das die Arbeit übernimmt.',
          'Unser Team übernimmt die Umsetzung.'
        ];
      }
      return [
        'Wer hat bei diesem Projekt das letzte Wort?',
        'Gesucht ist die Person oder Stelle, die am Ende über das Ergebnis entscheidet. Eine Rolle genügt.',
        'Die Leitung gibt das Ergebnis frei.'
      ];
    }
    const regeln = [
      [
        /werbung|bewerbung der website|bekanntmachung|vermarktung|marketing|öffentlichkeitsarbeit/i,
        'Wie sollen die ersten Menschen von eurem Angebot erfahren?',
        'Gemeint ist der Weg, über den Menschen davon erfahren. Wer die Werbung übernimmt, kann noch offenbleiben.',
        'Wir weisen im nächsten Newsletter darauf hin.'
      ],
      [
        /zielgruppe|adressat|publikum|nutzende/i,
        'Wem soll das Projekt zuerst helfen?',
        'Nenne eine Gruppe, für die sich etwas verbessern soll.',
        'Menschen, die zum ersten Mal zu uns kommen.'
      ],
      [
        /erfolg|messung|kennzahl/i,
        'Woran würdest du merken, dass das Projekt funktioniert?',
        'Eine beobachtbare Veränderung reicht. Du brauchst noch keine Messwerte.',
        'Es gibt weniger Rückfragen.'
      ],
      [
        /problem|anlass|hürde|ausgangslage/i,
        'Was klappt heute noch nicht so, wie du es dir wünschst?',
        'Beschreibe eine Schwierigkeit aus dem Alltag. Die Lösung kann offenbleiben.',
        'Wichtige Informationen sind schwer zu finden.'
      ],
      [
        /budget|kosten|finanzierung/i,
        'Wie viel Geld darf das Projekt höchstens kosten?',
        'Eine grobe Grenze reicht. Du kannst diese Frage auch auslassen.',
        'Die Obergrenze ist noch offen.'
      ],
      [
        /termin|zeitplan|deadline|frist/i,
        'Bis wann brauchst du das erste nutzbare Ergebnis?',
        'Nenne einen Zeitpunkt oder einen Anlass, an dem das Ergebnis gebraucht wird.',
        'Vor dem nächsten Teamtreffen.'
      ],
      [
        /umfang|scope|abgrenzung/i,
        'Was muss bei der ersten Version unbedingt dabei sein?',
        'Wähle die eine Sache, ohne die das Ergebnis unbrauchbar wäre.',
        'Die wichtigsten Informationen müssen direkt sichtbar sein.'
      ],
      [
        /inhalt|redaktion/i,
        'Welche Information darf auf keinen Fall fehlen?',
        'Nenne zuerst die wichtigste Information für die Menschen, die du erreichen willst.',
        'Wie man die richtige Ansprechperson erreicht.'
      ],
      [
        /ziel|wirkung/i,
        'Was soll sich durch das Projekt konkret verändern?',
        'Beschreibe den Unterschied zwischen heute und dem gewünschten Ergebnis.',
        'Menschen finden die gesuchte Information ohne Hilfe.'
      ],
      [
        /rahmen|vorgaben|einschränkungen|bedingungen/i,
        'Welche feste Vorgabe müssen wir bei der Umsetzung beachten?',
        'Gemeint ist etwas, das ihr nicht frei entscheiden könnt, etwa ein vorgegebenes System oder ein fester Termin.',
        'Wir müssen das vorhandene System weiterverwenden.'
      ]
    ];
    const regel = regeln.find(([m]) => m.test(feld));
    return regel && regel.slice(1);
  }
  // Nur Aussagen der Person können den Bezug belegen. Feldnamen und KI-Vorschläge
  // würden sonst ihre eigene Frage legitimieren.
  function bezuege(s) {
    return [
      s.beschreibung,
      ...s.phasen.flatMap(p => p.felder)
        .filter(f => f.status === 'bestaetigt' && Strategie.erlaubt(s, f)).map(f => f.wert),
      ...s.notizen.filter(n => n.art === 'Entscheidung').map(n => n.text),
      ...s.verlauf.slice(-3).map(v => v.antwort)
    ].filter(Boolean);
  }
  const allgemein = new Set(('welche welcher welchen welches welchem wann warum wieviel woran womit wodurch wofür damit durch ' +
    'dies diese dieser diesem dieses diesen einen einem eine einer dein deine deiner deinen deinem euer eure eurer euren ' +
    'soll sollen sollte sollten muss müssen kann können wäre wird werden willst wollt möchtest möchtet ' +
    'hast habt gibt braucht brauchen wichtig heute schon noch zuerst genau konkret beim nach oder auch sich mehr ' +
    'projekt projekts vorhaben ziel ziele rahmen thema ende frage steht feststehen').split(' '));
  function begriffe(t) {
    return (t.toLowerCase().match(/[\p{L}\d-]+/gu) || [])
      .filter(w => !allgemein.has(w) && (w.length >= 4 || /^(app|cms|ki|it|ux|\d+)$/.test(w)));
  }
  function bezogen(s, q, quelle = '') {
    if (!passt(s, q) || /beim thema „|was soll sich durch das projekt|welche feste vorgabe müssen wir/i.test(q.frage)) return false;
    const daten = bezuege(s);
    if (quelle && !daten.some(t => t.toLowerCase().includes(quelle.toLowerCase()))) return false;
    const woerter = new Set(begriffe(quelle || daten.join(' ')));
    return begriffe(q.frage).some(w => woerter.has(w));
  }
  function auftrag(f, entwurf = '') {
    return { feld: f.id, frage: '', vorschlaege: [], formulieren: true, entwurf: Strategie.clip(entwurf, 180) };
  }
  function nachfrage(s, f, cur, antwort, q) {
    if (!f || cur.nachfrage || f.gesperrt || !Strategie.erlaubt(s, f)) return null;
    const rolle = rollen.test(thema(f));
    if (rolle && freigabe.test(antwort) && lieferung.test(antwort)) return null;
    const wiederholt =
      rolle &&
      ((lieferung.test(antwort) && lieferung.test(q?.frage)) || (freigabe.test(antwort) && freigabe.test(q?.frage)));
    if (!wiederholt && q?.feld === f.id && passt(s, q))
      return { feld: f.id, frage: q.frage, vorschlaege: q.vorschlaege || [] };
    return auftrag(f, q?.feld === f.id ? q.frage : '');
  }
  function auswahl(q, antwort) {
    const n = /^(?:beide|alle zwei)[.!]?$/i.test(antwort) ? 2 :
      /^alle (?:drei|3)[.!]?$/i.test(antwort) ? 3 : 0;
    const optionen = q.vorschlaege;
    if (!n || optionen?.length !== n || !optionen.every(t => typeof t === 'string' && t.trim())) return antwort;
    return optionen.join(', ');
  }
  function teilMerken(f, cur, antwort) {
    if (!f.gesperrt && !f.wert && istaussage(antwort)) {
      f.wert = antwort.trim();
      f.status = 'bestaetigt';
      cur.teil = f.wert;
    }
  }
  function reparieren(s) {
    bitteBereinigen(s);
    const q = s.aktuell;
    if (!q || q.formulieren || (!floskel.test(q.frage) && !/beim thema „|welche feste vorgabe müssen wir/i.test(q.frage))) return;
    const f = s.phasen.flatMap((p) => p.felder).find((x) => x.id === q.feld);
    if (!q.nachfrage && f) {
      delete q.erklaerung;
      Object.assign(q, auftrag(f, q.frage));
      return;
    }
    const v = s.verlauf.at(-1);
    if (!f || !v || v.feld !== q.feld || !Strategie.erlaubt(s, f)) return;
    // Nur bereits gespeicherte, eindeutig geklärte Inhaltslieferung lokal migrieren.
    const freigabeOffen = rollen.test(thema(f)) && inhalte.test(v.antwort) && lieferung.test(v.antwort) && !freigabe.test(v.antwort);
    Object.assign(q, freigabeOffen ? {frage:bereich(s, f, v.antwort)[0], vorschlaege:[]} : auftrag(f, q.frage));
    teilMerken(f, q, v.antwort);
    if (hilfe.test(s.entwuerfe?.[q.feld]?.trim() || '')) {
      delete s.entwuerfe[q.feld];
      q.hilfe = !!erklaerung(s, f, q);
    }
  }
  function erklaerung(s, f, q) {
    if (/^wie (?:soll|wird) .+ beworben(?: werden)?\?$/i.test(q.frage))
      return {
        text: 'Es geht darum, wie Menschen davon erfahren. Das kann auch jemand anderes übernehmen. Ein geplanter Kanal genügt.',
        beispiel: 'Die Verwaltung informiert über ihren Newsletter.'
      };
    if (q.beobachtung) return {text:'Eine eigene Beobachtung reicht. Die strategische Einordnung übernehme ich. Wenn du dazu keine Rückmeldung hast, kannst du die Frage auslassen.',beispiel:''};
    const b = bereich(s, f, q.teil);
    if (b && (b[0] === q.frage || (rollen.test(thema(f)) && /freig|frei\b|entscheid|letzte wort/i.test(q.frage))))
      return { text: b[1], beispiel: b[2] };
    return null;
  }
  return {
    hilfe,
    nachsehen,
    fachfrage,
    analysefrage,
    vorbereiten,
    klar,
    passt,
    auftrag,
    bezogen,
    nachfrage,
    auswahl,
    teilMerken,
    reparieren,
    erklaerung
  };
})();
