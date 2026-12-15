/* Jede zusätzliche Methode definiert Arbeitsauftrag und Ergebnis-Spalten.
   Das Projekt selbst bleibt frei beschreibbar. */
globalThis.StrategieMethoden = (() => {
  const katalog = {
    journey: [
      'Customer Journey',
      'Den Weg vom ersten Kontakt bis zum Ziel aus Sicht der Betroffenen durchgehen.',
      'Ordne 3–6 Stationen zeitlich. Je Station eine beobachtbare Hürde und eine überprüfbare Veränderung. Vermutungen kenntlich machen.',
      ['Station', 'Erlebnis und Hürde', 'Verbesserung und Test']
    ],
    touchpoints: [
      'Touchpoint-Analyse',
      'Prüfen, welche Kontaktpunkte Orientierung geben und wo Lücken entstehen.',
      'Unterscheide physische, digitale und persönliche Kontakte. Welche Information braucht es jeweils? Priorisiere die wichtigsten Eingriffe.',
      ['Kontaktpunkt', 'Informationsbedarf', 'Konkrete Änderung']
    ],
    blueprint: [
      'Service Blueprint',
      'Sichtbare Abläufe mit internen Aufgaben und Übergaben verbinden.',
      'Gehe den Service chronologisch durch. Verknüpfe die sichtbare Interaktion mit dem dahinterliegenden Prozess und einer kritischen Übergabe.',
      ['Interaktion', 'Interner Ablauf', 'Übergabe absichern']
    ],
    jobs: [
      'Jobs to be Done',
      'Verstehen, in welcher Situation Menschen welche Veränderung erreichen wollen.',
      'Formuliere pro Situation einen funktionalen, sozialen oder emotionalen Bedarf mit beobachtbarem Erfolg. Formuliere lösungsoffen.',
      ['Situation', 'Gewünschter Fortschritt', 'Erfolgssignal']
    ],
    ideen: [
      'Ideenwerkstatt · SCAMPER',
      'Neue Ansätze entwickeln und mit kleinen Versuchen prüfen.',
      'Generiere drei deutlich verschiedene Lösungsideen. Verwende je einen anderen SCAMPER-Hebel wie ersetzen, kombinieren, umkehren oder weglassen. Respektiere Ausschlüsse. Je ein kleinster Versuch.',
      ['Hebel', 'Idee', 'Erster Versuch']
    ],
    matrix: [
      'Wirkung und Aufwand',
      'Entscheiden, welche Maßnahme zuerst den größten Unterschied macht.',
      'Vergleiche realistische Alternativen mit demselben Maßstab. Begründe jeweils Wirkung und Aufwand qualitativ. Sortiere nach Priorität und nenne einen ersten Schritt.',
      ['Option', 'Wirkung und Aufwand', 'Priorität und Schritt']
    ],
    kosten: [
      'Kosten und Nutzen',
      'Aufwand, laufende Ausgaben und mögliche Einsparungen gegenüberstellen.',
      'Trenne einmalige und laufende Kosten, indirekten Aufwand und erwarteten Nutzen. Verwende nur bestätigte Zahlen, sonst benenne Erhebungsbedarf.',
      ['Kostenart', 'Aufwand und Nutzen', 'Was ist zu klären?']
    ],
    premortem: [
      'Pre-Mortem',
      'Ein mögliches Scheitern vorausdenken und Warnzeichen erkennen.',
      'Stelle dir vor, das Vorhaben ist gescheitert. Beschreibe je eine plausible Ursache als Hypothese, ein frühes Warnsignal und eine realistische Gegenmaßnahme.',
      ['Mögliche Ursache', 'Frühes Warnsignal', 'Vorbeugung']
    ],
    roadmap: [
      'Roadmap',
      'Abhängigkeiten und Etappen in eine sinnvolle Reihenfolge bringen.',
      'Gliedere die Umsetzung in 3–5 aufeinander aufbauende Etappen mit konkreten Ergebnissen, Voraussetzungen und Abnahmekriterien.',
      ['Etappe', 'Voraussetzungen und Aufgaben', 'Abnahmekriterium']
    ],
    smart: [
      'SMART-Ziele',
      'Eine Absicht in beobachtbare Ziele und Prüfpunkte übersetzen.',
      'Arbeite konkrete, realistische Ziele heraus. Trenne bekannte Zielwerte und Zeitpunkte von offenen Entscheidungen. Schlage eine Messmethode vor.',
      ['Ziel', 'Messmethode', 'Zeitpunkt und offene Werte']
    ],
    message: [
      'Message House',
      'Kernbotschaft, Begründungen und Belege aufeinander abstimmen.',
      'Beginne mit einer tragenden Botschaft und entwickle zwei bis drei stützende Aussagen. Nenne Belege aus dem Projekt oder kennzeichne fehlende Nachweise.',
      ['Funktion', 'Botschaft', 'Beleg oder Lücke']
    ],
    raci: [
      'RACI',
      'Verantwortung für die Umsetzung klar verteilen.',
      'Zeige je Aufgabe ausführende und genau eine entscheidende Rolle sowie zu konsultierende und zu informierende Rollen. Fehlende Zuordnungen als Vorschlag markieren.',
      ['Aufgabe', 'Ausführung und Entscheidung', 'Konsultieren und informieren']
    ]
  };
  const signale = [
    [
      'journey',
      /besuch|anreise|anmeld|an komm|ankomm|onboarding|kundenerlebnis|patient|nutzerweg|customer journey/i,
      'Wo entstehen auf dem Weg zum Ziel Hürden?'
    ],
    [
      'touchpoints',
      /orientier|wegweis|schild|empfang|eingang|kontaktpunkt|kanäle/i,
      'Welche Information fehlt am entscheidenden Kontaktpunkt?'
    ],
    [
      'blueprint',
      /service|übergab|prozess|wartezeit|ablauf|zuständig/i,
      'Wo hakt die Übergabe zwischen den Beteiligten?'
    ],
    ['jobs', /bedürf|akzeptanz|produkt|nutzung|kund|nutzend/i, 'Welchen Fortschritt erwarten die Menschen wirklich?'],
    [
      'ideen',
      /kreativ|ideen?|innovation|inspiration|alternativ|neuartig/i,
      'Welche andere Lösung wäre einen Versuch wert?'
    ],
    [
      'matrix',
      /prioris|abwäg|entschei|auswahl|vergleich|alternative|knapp/i,
      'Welche Option hat bei verfügbarem Aufwand die größte Wirkung?'
    ],
    ['kosten', Strategie.kosten, 'Welcher Aufwand beeinflusst die Entscheidung?'],
    [
      'premortem',
      /scheiter|missling|gescheitert|klappt nicht|funktioniert nicht|ausfall|fehler|schief|unsicher/i,
      'Welches frühe Signal würde vor dem Scheitern warnen?'
    ],
    [
      'roadmap',
      /frist|termin|deadline|einführ|umsetz|meilenstein|planen|pilot/i,
      'Welche Voraussetzung muss zuerst erfüllt sein?'
    ],
    ['smart', /messen|erfolg|steigern|senken|erhöhen|reduzieren|kennzahl/i, 'Woran wäre die Veränderung erkennbar?'],
    ['message', /kampagne|kommuni|botschaft|überzeug|pitch|marke/i, 'Welche Aussage trägt das Vorhaben?'],
    ['raci', /rolle|team|verantwort|arbeitsteilung|abteilung/i, 'Wer führt aus und wer entscheidet?'],
    [
      'problem',
      /problem|ursache|schwierig|unzufrieden|unklar|warum/i,
      'Was ist die Ursache hinter dem sichtbaren Problem?'
    ],
    ['zielgruppe', /zielgruppe|publikum|mitglied|teilnehm|gäste|jugend|eltern/i, 'Wessen Bedürfnisse haben Vorrang?'],
    [
      'inhalte',
      /flyer|plakat|website|broschüre|redaktion|inhalt/i,
      'Welche Informationen gehören an die erste Stelle?'
    ],
    [
      'stakeholder',
      /freigabe|geschäftsleitung|vorstand|politik|beteiligt|genehmigung/i,
      'Wessen Zustimmung ist entscheidend?'
    ],
    ['swot', /wettbewerb|strategie|risik|stärke|chance|konkurrenz/i, 'Wie wirken Umfeld und eigene Stärken zusammen?']
  ];
  function empfehlungen(s) {
    const texte = [
      s.beschreibung,
      ...s.phasen
        .flatMap((p) => p.felder)
        .filter((f) => Strategie.erlaubt(s, f) && f.status === 'bestaetigt')
        .map((f) => f.wert),
      ...s.notizen.filter((n) => n.art !== 'Idee').map((n) => n.text)
    ];
    const treffer = [];
    for (const [id, regex, frage] of signale) {
      if (
        s.abgelehnt.includes(id) ||
        s.gemerkt.includes(id) ||
        s.module?.[id]?.data ||
        (id === 'kosten' && Strategie.ohneBudget(s))
      )
        continue;
      const belege = texte.filter((t) => t && regex.test(t));
      if (!belege.length) continue;
      const t = belege.at(-1),
        i = t.search(regex);
      const links = t
        .slice(0, i)
        .split(/[.!?\n]/)
        .at(-1);
      const rechts = t.slice(i).split(/[.!?\n]/)[0];
      const kontext =
        (links.length > 50 ? '… ' + links.slice(-50).replace(/^\S*\s/, '') : links) +
        (rechts.length > 60 ? rechts.slice(0, 60).replace(/\s\S*$/, '') + '…' : rechts);
      treffer.push({ id, frage, kontext: kontext.trim(), gewicht: belege.length + (t === texte.at(-1) ? 1 : 0) });
    }
    return treffer.sort((a, b) => b.gewicht - a.gewicht).slice(0, 3);
  }
  return { katalog, empfehlungen };
})();
