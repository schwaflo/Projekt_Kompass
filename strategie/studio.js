// Das Interview bleibt während des Workshops geöffnet. Nur die für die
// Methodenwahl benötigten Angaben werden an das Studio übergeben.
function studioOeffnen(method) {
  if (ui.busy) return;
  const dialog = document.getElementById('studioDialog');
  if (dialog.open) return;
  const beschreibung = (document.getElementById('desc')?.value ?? S.beschreibung).trim();
  const linked = !!beschreibung;
  if (linked) {
    S.beschreibung = beschreibung;
    S.studioId ||= S.projektId || crypto.getRandomValues(new Uint32Array(4)).join('-');
    save();
    renderConn();
  }
  const frame = document.createElement('iframe');
  frame.title = 'Strategiestudio';
  const state = S;
  frame.studio = {
    method,
    project: linked
      ? {
          id: S.studioId,
          title: S.titel || Strategie.clip(beschreibung, 52),
          brief: beschreibung,
          facts: activeFields()
            .filter((f) => f.status === 'bestaetigt' && f.wert)
            .map((f) => f.label + ' · ' + f.wert),
          decisions: S.notizen.filter((n) => n.art === 'Entscheidung').map((n) => n.text),
          ideas: S.notizen.filter((n) => n.art === 'Idee').map((n) => n.text),
          noCosts: Strategie.ohneBudget(S),
        }
      : null,
    close() {
      dialog.close();
    },
    take(art, text) {
      if (!linked || S !== state || !dialog.open || !notizArten.includes(art) || !text.trim()) return false;
      const note = { art, text: text.trim(), zeit: Date.now(), studio: true };
      if (!S.notizen.some((n) => n.art === art && n.text === note.text)) {
        S.notizen.push(note);
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify(S));
        } catch {
          S.notizen.pop();
          return false;
        }
      }
      ui.seite = 'notizen';
      ui.notice =
        'Im Projektwissen gespeichert. ' +
        (S.ergebnis
          ? 'Beim nächsten Erstellen fließt der Eintrag ins Konzept ein.'
          : 'Du kannst mit dem Projekt weitermachen.');
      dialog.close();
      render();
      if (S.projektId) saveProject(true);
      return true;
    },
  };
  frame.src = './studio/';
  dialog.querySelector('span').textContent = linked
    ? 'Strategiestudio · ' + frame.studio.project.title
    : 'Strategiestudio · Beispiel ausprobieren';
  dialog.append(frame);
  dialog.onclose = () => frame.remove();
  dialog.showModal();
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-studio]');
  if (button) studioOeffnen(button.dataset.studio);
});
