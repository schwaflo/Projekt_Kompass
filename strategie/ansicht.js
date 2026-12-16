/* Ansicht im bestehenden Projekt-Kompass. Keine eigene Projektablage. */
const notizArten = ['Beobachtung', 'Entscheidung', 'Idee', 'Risiko', 'Quelle'];
const geldStatus = {
  offen: 'Noch offen',
  aktiv: 'Einbezogen',
  spaeter: 'Zurückgestellt',
  aus: 'Bewusst ausgeklammert'
};
const tagDatum = (zeit) => (zeit ? new Date(zeit).toLocaleDateString('de-DE') : 'Früherer Stand');

function begleitInfo() {
  const rolle = {
    stratege: 'Verbindet Beobachtungen mit konkreten nächsten Schritten.',
    moderator: 'Ordnet deine Gedanken mit neutralen Fragen.',
    kreativ: 'Bringt neue Perspektiven und kleine Experimente ein.',
    kritik: 'Prüft Annahmen und zeigt mögliche Schwachstellen.',
    berater: 'Achtet auf Machbarkeit und Abhängigkeiten.'
  };
  const grad = [
    'Bewährte Lösungen mit vorhandenen Mitteln.',
    'Gezielte Verbesserungen am Bestand.',
    'Vertraute Lösungen und neue Ansätze.',
    'Ungewohnte Ideen im kleinen Maßstab.',
    'Grundlegende Alternativen mit einem ersten Test.'
  ];
  return rolle[S.rolle] + ' ' + grad[S.kreativgrad - 1];
}
function begleitung() {
  return `<div class="begleitung">
    <label>Begleitung<select class="input" id="rolle">${Object.entries(Strategie.rollen)
      .map(([id, [titel]]) => `<option value="${id}" ${id === S.rolle ? 'selected' : ''}>${titel}</option>`)
      .join('')}</select></label>
    <label>Kreativität<select class="input" id="kreativgrad">${Strategie.stufen
      .map(
        ([titel], i) =>
          `<option value="${i + 1}" ${i + 1 === S.kreativgrad ? 'selected' : ''}>${i + 1} · ${titel}</option>`
      )
      .join('')}</select></label>
    <div class="begleit-info muted" id="rolleninfo">${begleitInfo()}</div>
  </div>`;
}
function profilAnzeige() {
  const p = modellProfil();
  return `<div class="probe small">${
    p
      ? `<b>${p.kurz ? 'Getrennte Interviewschritte' : 'Kombinierte Interviewschritte'}</b>
    <div>${[
      ['Format', p.formatOK],
      ['Ortsangabe', p.kontext],
      ['Zahl', p.extraktion],
      ['Frage', p.regeln]
    ]
      .map(([k, ok]) => k + ' ' + (ok ? '✓' : '–'))
      .join(' · ')}</div>
    <span class="muted">${(p.ms / 1000).toFixed(1)} s im Kurztest · ${esc(p.format)}</span>`
      : `<span class="muted">Ein kurzer Test mit Beispieldaten prüft die Antwortstruktur. ${isLocalHost(apiBase()) ? 'Läuft einmal vor der ersten Analyse.' : 'Nur auf Wunsch.'}</span>`
  }
    <button class="linkbtn" data-st="probe" ${!S.model || ui.busy ? 'disabled' : ''}>Modell ${p ? 'erneut ' : ''}prüfen</button></div>`;
}
function ideenAnzeige() {
  if (!S.ideen?.length) return '';
  return `<section class="ideas"><h2>Projektideen</h2>${S.ideen
    .map(
      (x, i) => `<article>
    <h3>${esc(x.titel)}</h3><p>${esc(x.idee)}</p><p class="small"><b>Erster Versuch</b> · ${esc(x.versuch)}</p>
    <button class="linkbtn" data-st="idee" data-i="${i}">Als Ausgangspunkt übernehmen →</button></article>`
    )
    .join('')}</section>`;
}
function gespraech() {
  const runden = S.verlauf;
  if (!runden.length) return '';
  const zeile = (v) =>
    `<div class="dialogzeile"><div class="muted">${esc(v.frage)}</div><p>${esc(v.antwort)}</p></div>`;
  return `<div class="rueckblick small">${runden.length > 1 ? `<details><summary>Bisheriges Gespräch · ${runden.length - 1} frühere Antworten</summary>${runden.slice(0, -1).map(zeile).join('')}</details>` : ''}
    ${zeile(runden.at(-1))}</div>`;
}
function impulsAnzeige() {
  const i = S.impulse.findLastIndex(
    (x) => x.status === 'neu' && (!Strategie.ohneBudget(S) || !Strategie.kosten.test(x.text))
  );
  if (i < 0) return '';
  const v = S.impulse[i];
  return `<div class="impuls small"><b>${esc(v.art)}</b> · ${esc(v.text)}
    <div class="fact-tools"><button class="linkbtn" data-st="impuls" data-i="${i}">Als ${v.art === 'Risiko' ? 'Risiko' : 'Idee'} merken</button>
    <button class="linkbtn" data-st="verwerfen" data-i="${i}">Verwerfen</button></div></div>`;
}
function kostenHinweis() {
  const hatBudget = activeFields().some((f) => Strategie.geldFeld(f) && f.wert);
  return `<div class="kosten small"><b>Kostenrahmen</b> · ${hatBudget ? 'Erfasst' : geldStatus[S.budget]}
    ${S.budget === 'offen' && !hatBudget ? '<p>Welche Lösung umsetzbar ist, hängt auch von laufenden Ausgaben und Zeitaufwand ab.</p>' : ''}
    <div class="fact-tools">${[
      ['aktiv', 'Budget klären'],
      ['spaeter', 'Später'],
      ['aus', 'Ausklammern']
    ]
      .filter(([k]) => k !== S.budget || k === 'aktiv')
      .map(([k, t]) => `<button class="linkbtn" data-st="budget" data-wert="${k}">${t}</button>`)
      .join('')}</div></div>`;
}
function anregung(e) {
  if (!e) return '';
  return `<section class="empfehlung small"><div class="phase-title">Passend zu „${esc(e.kontext)}“</div>
    <h3>${esc(MODULE[e.id].name)}</h3><p>${esc(e.frage)}</p>
    <div class="fact-tools"><button class="linkbtn" data-mod="${e.id}">Mit KI untersuchen</button>${StrategieMethoden.katalog[e.id]?'<button class="linkbtn" data-studio="'+e.id+'">Als Grafik erarbeiten</button>':''}<button class="linkbtn" data-st="merken" data-id="${e.id}">Merken</button><button class="linkbtn" data-st="ablehnen" data-id="${e.id}">Ausblenden</button></div></section>`;
}
function methodenSeite() {
  const rec = StrategieMethoden.empfehlungen(S);
  return `<div>${rec.map(anregung).join('')}<h3>Methodenbibliothek</h3>
    ${methodenListe()
      .filter((id) => !rec.some((x) => x.id === id))
      .map(
        (id) => `<button class="methodlink" data-mod="${id}">
      <b>${esc(MODULE[id].name)}</b> ${modDone(id) ? '✓' : S.gemerkt.includes(id) ? '· gemerkt' : ''}
      <span class="muted">${esc(S.module[id]?.data?.zusammenfassung || MODULE[id].kurz)}</span></button>`
      )
      .join('')}
    ${S.abgelehnt.some((id) => Object.hasOwn(MODULE, id)) ? '<button class="linkbtn" data-st="zeigen">Ausgeblendete Empfehlungen wieder zulassen</button>' : ''}</div>`;
}
function notizEditor(fortsetzung = false) {
  return `<div class="notizen">
    <label class="small">Eintrag als<select id="notizart" class="input">${notizArten.map((a) => `<option ${S.notizArt === a ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
    <textarea id="notiz" aria-label="Neuer Eintrag" class="answer" placeholder="${fortsetzung ? 'Was habt ihr ausprobiert? Was ist dabei passiert?' : 'Zum Beispiel eine Entscheidung oder einen Auszug mit Quellenangabe …'}">${esc(S.notizEntwurf || '')}</textarea>
    <div class="actions"><button class="btn tiny" data-st="notiz">${S.notizIndex != null ? 'Änderung speichern' : 'Eintrag speichern'}</button>
      ${S.notizIndex != null ? '<button class="linkbtn" data-st="verlassen">Abbrechen</button>' : ''}
      ${fortsetzung ? '<button class="btn primary" data-st="anpassen">Strategie anpassen</button>' : ''}
    </div>
    <details class="small muted"><summary>Quelle einbeziehen</summary>
      <p>Text mit Quellenangabe einfügen oder eine kurze Textdatei laden. Aus längeren Quellen wählt der Kompass für die Analyse einen Abschnitt mit passenden Begriffen aus. Prüfe den Text vor dem Speichern. Einträge gehen mit der nächsten Analyse an <span data-ki-ziel>${esc(S.model || 'das gewählte Modell')} auf ${esc(apiBase())}</span>. Links werden nicht abgerufen.</p>
      <input id="quelle" type="file" accept=".txt,.md,.csv,text/plain"></details></div>`;
}
function notizListe() {
  return [...S.notizen]
    .reverse()
    .map(
      (
        n,
        i
      ) => `<article class="fact"><div class="fact-top"><b class="fact-label">${esc(n.art)}</b><span class="muted small">${tagDatum(n.zeit)}</span></div>
    <p class="fact-val">${esc(n.text)}</p><button class="linkbtn" data-st="korrektur" data-i="${S.notizen.length - i - 1}">Bearbeiten</button></article>`
    )
    .join('');
}
function weiterarbeiten() {
  return `<section class="rs weiter"><div class="rs-head"><h2>Umsetzung begleiten</h2>
    <span class="small muted">Stand vom ${tagDatum(S.ergebnisZeit)}</span></div>
    <p>Halte fest, was sich verändert hat. Beim Anpassen bleiben frühere Konzepte und ihre erledigten Schritte erhalten.</p>
    ${begleitung()}${notizEditor(true)}
    ${S.notizen.length ? `<details><summary>Projektwissen · ${S.notizen.length} Einträge</summary>${notizListe()}</details>` : ''}
    ${
      S.staende.length
        ? `<details><summary>Frühere Konzepte · ${S.staende.length} von maximal 8</summary>
      ${S.staende
        .map(
          ({ ergebnis: r, zeit, check }, i) => `<article class="fact"><b>${tagDatum(zeit)} · ${esc(r.titel)}</b>
        <p>${esc(r.empfehlung.strategie)} · ${esc(r.empfehlung.begruendung)}</p>
        <ol>${r.naechste_schritte.map((x, j) => `<li>${check['s' + j] ? '✓ ' : ''}${esc(x.schritt)}</li>`).join('')}</ol>
        <button class="btn tiny" data-st="stand" data-i="${i}">Als aktuellen Stand übernehmen</button></article>`
        )
        .reverse()
        .join('')}</details>`
        : ''
    }
    </section>`;
}
function notizSpeichern(art, text) {
  if (!text.trim()) return false;
  const eintrag = { art, text: text.trim(), zeit: Date.now() };
  if (S.notizIndex != null && S.notizen[S.notizIndex]) S.notizen[S.notizIndex] = eintrag;
  else S.notizen.push(eintrag);
  delete S.notizIndex;
  delete S.notizEntwurf;
  delete S.notizArt;
  save();
  return true;
}
function strategieKlick(d) {
  const i = Number(d.i);
  switch (d.st) {
    case 'weiter':
      document.querySelector('.weiter').scrollIntoView({ block: 'start' });
      return document.getElementById('notiz').focus({ preventScroll: true });
    case 'wahl': {
      const st = S.ergebnis.strategien[i];
      S.notizen = S.notizen.filter((n) => !n.strategie);
      S.notizen.push({
        art: 'Entscheidung',
        text: `Gewählte Strategie „${st.name}“. ${st.idee}`,
        strategie: st.name,
        zeit: Date.now()
      });
      delete S.notizIndex;
      save();
      render();
      toast(
        'Als Entscheidung gespeichert. Über „Strategie anpassen“ kannst du die nächsten Schritte darauf abstimmen.'
      );
      return;
    }
    case 'ideen':
      return starteIdeen();
    case 'idee':
      S.beschreibung = S.ideenThema + '\n' + S.ideen[i].idee;
      break;
    case 'seite':
      ui.seite = d.id;
      ui.editing = null;
      break;
    case 'budget':
      return budgetWahl(d.wert);
    case 'impuls': {
      const v = S.impulse[i];
      v.status = 'gemerkt';
      S.notizen.push({ art: v.art === 'Risiko' ? 'Risiko' : 'Idee', text: v.text, zeit: Date.now() });
      ui.seite = 'notizen';
      break;
    }
    case 'verwerfen':
      S.impulse[i].status = 'verworfen';
      break;
    case 'merken':
      S.gemerkt.push(d.id);
      break;
    case 'ablehnen':
      S.abgelehnt.push(d.id);
      break;
    case 'zeigen':
      S.abgelehnt = S.abgelehnt.filter((id) => !Object.hasOwn(MODULE, id));
      break;
    case 'korrektur':
      if (S.notizEntwurf && !confirm('Den aktuellen Entwurf durch diesen Eintrag ersetzen?')) return;
      S.notizIndex = i;
      S.notizArt = S.notizen[i].art;
      S.notizEntwurf = S.notizen[i].text;
      render();
      $('#notiz').focus();
      return;
    case 'verlassen':
      delete S.notizIndex;
      delete S.notizEntwurf;
      delete S.notizArt;
      break;
    case 'notiz':
    case 'anpassen':
      if (!notizSpeichern($('#notizart').value, $('#notiz').value) && d.st === 'notiz') {
        $('#notiz').focus();
        return;
      }
      if (d.st === 'anpassen') return buildResult();
      break;
    case 'stand': {
      const [alt] = S.staende.splice(i, 1);
      Strategie.fortschreiben(S, alt.ergebnis);
      S.check = alt.check;
      S.ergebnisZeit = alt.zeit;
      ui.tab = null;
      break;
    }
  }
  save();
  render();
}
function strategieBind() {
  for (const id of ['rolle', 'kreativgrad']) {
    const feld = document.getElementById(id);
    if (feld)
      feld.onchange = () => {
        S[id] = id === 'kreativgrad' ? Number(feld.value) : feld.value;
        $('#rolleninfo').textContent = begleitInfo();
        save();
      };
  }
  if ($('#notiz')) {
    $('#notiz').oninput = (e) => {
      S.notizEntwurf = e.target.value;
      save();
    };
    $('#notizart').onchange = (e) => {
      S.notizArt = e.target.value;
      save();
    };
    $('#quelle').onchange = async (e) => {
      const datei = e.target.files[0],
        projekt = S;
      if (!datei) return;
      if (datei.size > 64000) return toast('Bitte einen kürzeren Auszug bis 64 KB auswählen.');
      try {
        const text = await datei.text();
        if (S !== projekt || !$('#notiz')) return;
        S.notizArt = $('#notizart').value = 'Quelle';
        S.notizEntwurf = $('#notiz').value = [S.notizEntwurf, datei.name, text].filter(Boolean).join('\n');
        save();
        $('#notiz').focus();
      } catch {
        toast('Die Datei ließ sich nicht als Text lesen.');
      }
    };
  }
  if ($('#answer') && S.aktuell) {
    const feld = S.aktuell.feld;
    $('#answer').value = S.entwuerfe?.[feld] || '';
    $('#answer').oninput = (e) => {
      (S.entwuerfe ||= {})[feld] = e.target.value;
      save();
    };
  }
}
