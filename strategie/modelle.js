/* Das Dialogfenster arbeitet mit einem Entwurf. Die aktive Verbindung ändert
   sich erst beim Übernehmen. Das Projekt-DOM bleibt dabei erhalten. */
function serverBasis(host) {
  return String(host || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/v1$/, '');
}
async function modellListe(provider, host, key, signal) {
  const basis = serverBasis(host),
    oa = ANBIETER[provider].openai;
  if (!/^https?:\/\//i.test(basis)) return { conn: 'adresse', models: [] };
  if (location.protocol === 'https:' && /^http:/i.test(basis) && !isLocalHost(basis))
    return { conn: 'mixed', models: [] };
  try {
    const r = await fetch(basis + (oa ? '/v1/models' : '/api/tags'), {
      headers: key ? { Authorization: 'Bearer ' + key } : {},
      signal
    });
    if (r.status === 401 || r.status === 403) return { conn: 'auth', models: [] };
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const models = (oa ? d.data : d.models)
      .map((m) => (oa ? m.id : m.name))
      .filter((m) => typeof m === 'string' && m)
      .sort();
    return { conn: 'on', models };
  } catch (e) {
    return { conn: 'off', models: [], connMsg: e.message };
  }
}
function serverMerken() {
  try {
    localStorage.setItem('kompass.server.' + S.provider, JSON.stringify({ host: S.host, model: S.model }));
  } catch {}
}
function letzterServer(provider) {
  try {
    return JSON.parse(localStorage.getItem('kompass.server.' + provider)) || {};
  } catch {
    return {};
  }
}
let verbindungNr = 0;
async function checkServer() {
  const nr = ++verbindungNr;
  const status = await modellListe(S.provider, S.host, getKey(), AbortSignal.timeout(10000));
  if (nr !== verbindungNr) return;
  Object.assign(ui, status);
  if (!S.model && ui.models.length) S.model = ui.models[0];
  if (ui.models.length && !ui.models.includes(S.model)) ui.conn = 'fehlt';
  anwendenProfil();
  renderConn();
  if (S.screen === 'start') aktualisiereStartModell();
}
function aktualisiereStartModell() {
  const el = document.querySelector('#startModell');
  if (!el) return;
  const hilfe = {
    fehlt: 'Dein bisheriges Modell ist nicht mehr gelistet.',
    auth: 'Zugangsschlüssel prüfen.',
    off: 'Der Server antwortet nicht.',
    unknown: 'Verbindung wird geprüft …',
    on: 'Keine Modelle gefunden.',
    manuell: 'Manuell eingerichtet · ' + S.model
  };
  el.innerHTML = `<div class="side-head"><h3>KI-Modell</h3><span class="muted small">${esc(ANBIETER[S.provider].name)}</span></div>
    ${
      ui.conn === 'on' && ui.models.length
        ? `<select id="direktModell" aria-label="Aktives KI-Modell" class="input">
    ${optionen(ui.models, S.model)}</select>`
        : `<p class="small">${esc(hilfe[ui.conn] || 'Bitte die Serveradresse prüfen.')}</p>`
    }
    <button class="${ui.conn === 'on' && S.model ? 'linkbtn' : 'btn primary'}" data-act="modell">${ui.conn === 'on' && S.model ? 'Server und Modelle verwalten' : 'KI verbinden'}</button>`;
  const direkt = $('#direktModell');
  if (direkt) {
    direkt.disabled = ui.busy;
    direkt.onchange = () => {
      if (ui.busy) return;
      S.model = direkt.value;
      serverMerken();
      anwendenProfil();
      save();
      renderConn();
      toast('Aktiv ab der nächsten Anfrage · ' + S.model);
    };
  }
}
function optionen(modelle, modell) {
  const aktuell = modelle.includes(modell);
  return (
    (!aktuell && modell ? `<option selected disabled value="">${esc(modell)} · nicht gelistet</option>` : '') +
    modelle.map((m) => `<option ${m === modell ? 'selected' : ''}>${esc(m)}</option>`).join('')
  );
}
function modellDialog() {
  if (ui.busy) return toast('Bitte den laufenden KI-Aufruf erst beenden oder abbrechen.');
  const dialog = $('#modellDialog');
  let provider = S.provider,
    host = S.host,
    key = getKey(),
    modell = S.model,
    think = S.think,
    status = { conn: ui.conn, models: ui.models };
  let lauf,
    testet = false;
  const verbindungGleich = () => provider === S.provider && host === S.host && key === getKey();
  function anzeigen() {
    const aktiv = verbindungGleich() && modell === S.model;
    const verbunden = status.conn === 'on' || status.conn === 'fehlt';
    dialog.innerHTML = `<div class="modellkopf"><h2 id="modellTitel">KI-Modell wählen</h2>
      <button class="btn tiny" id="modellZu" aria-label="Schließen">✕</button></div>
      <div class="modellInhalt">
        <p class="muted small">Der Wechsel gilt ab der nächsten Anfrage. Dein Projekt bleibt geöffnet.</p>
        <div class="srv-seg" role="group" aria-label="Server">
          ${Object.entries(ANBIETER)
            .map(
              ([id, a]) =>
                `<button data-prov="${id}" aria-pressed="${provider === id}" title="${esc(a.info)}">${esc(a.name)}</button>`
            )
            .join('')}
        </div>
        <label for="model">Modell</label>
        ${
          verbunden && status.models.length
            ? `<select class="input" id="model">${optionen(status.models, modell)}</select>`
            : `<input class="input" id="model" placeholder="Modellname manuell eingeben" value="${esc(modell)}">`
        }
        <div class="modellStatus small" role="status">${
          status.conn === 'laden'
            ? 'Suche Modelle …'
            : verbunden
              ? status.models.length
                ? status.models.length + ' verfügbar'
                : 'Keine Modelle gefunden. Lade ein Modell oder gib den Namen ein.'
              : status.conn === 'adresse'
                ? 'Gib eine vollständige Adresse mit http:// oder https:// ein.'
                : status.conn === 'unknown'
                  ? 'Mit „Verbinden“ die Modellliste laden.'
                  : 'Die Verbindung konnte nicht geprüft werden.'
        }</div>
        ${provider === 'ollama' ? `<label class="row"><input type="checkbox" id="think" ${think ? 'checked' : ''}>Denkphase erlauben</label>` : ''}
        <label for="host">Serveradresse</label>
        <div class="row"><input class="input" id="host" value="${esc(host)}" spellcheck="false" autocomplete="off">
          <button class="btn" id="recheck">Verbinden</button></div>
        <details ${status.conn === 'auth' ? 'open' : ''}><summary>Zugangsschlüssel ${key ? '· gespeichert' : '· optional'}</summary>
          <div class="row"><input id="apikey" class="input" type="password" aria-label="Zugangsschlüssel" autocomplete="off" placeholder="Lokal meist leer">
          <button id="keyforget" class="btn tiny">Leeren</button></div>
          <p class="small muted">Der Schlüssel bleibt in diesem Browser, gebunden an die Serveradresse. Änderungen gelten nach dem Übernehmen.</p></details>
        <div id="serverHilfe">${viewConnHelp(provider, host, status.conn)}</div>
        <div id="modellProbe">${aktiv && verbunden && modell ? profilAnzeige() : ''}</div>
        ${S.screen === 'design' && S.design?.modus === 'bild' ? '<p class="small muted">Für Bilder kannst du unter „Modelle“ zusätzlich ein eigenes Vision- und Design-Modell einstellen.</p>' : ''}
      </div>
      <div class="modellFuss"><button class="btn ghost" id="modellAbbruch">Abbrechen</button>
        <button class="btn primary" id="modellOK">Übernehmen</button></div>`;
    $('#apikey').value = key;
    if (!isLocalHost(host) && !verbunden) {
      const hinweis = document.createElement('p');
      hinweis.className = 'conn-note warn';
      hinweis.textContent = 'Bei Nutzung dieser Adresse gehen deine Anfragen an ' + host + '.';
      $('#serverHilfe').prepend(hinweis);
    }
    $('#modellZu').onclick = $('#modellAbbruch').onclick = () => dialog.close();
    for (const b of dialog.querySelectorAll('[data-prov]'))
      b.onclick = () => {
        if (provider === b.dataset.prov) return;
        lauf?.abort();
        provider = b.dataset.prov;
        const letzte = letzterServer(provider);
        host = provider === S.provider ? S.host : letzte.host || ANBIETER[provider].host;
        key = getKey(host);
        modell = provider === S.provider ? S.model : letzte.model || '';
        status = provider === S.provider ? { conn: ui.conn, models: ui.models } : { conn: 'unknown', models: [] };
        anzeigen();
        if (isLocalHost(host) && provider !== S.provider) verbinden();
      };
    function pruefbar() {
      $('#modellOK').disabled =
        !$('#model').value.trim() ||
        !/^https?:\/\/[^/]+/i.test(host) ||
        ['laden', 'auth', 'mixed'].includes(status.conn);
    }
    function geaendert() {
      lauf?.abort();
      lauf = null;
      status = { conn: 'unknown', models: [] };
      if ($('#model').tagName === 'SELECT') {
        const input = document.createElement('input');
        input.id = 'model';
        input.className = 'input';
        input.placeholder = 'Modellname manuell eingeben';
        input.oninput = $('#model').oninput;
        $('#model').replaceWith(input);
      }
      $('#modellProbe').replaceChildren();
      $('#serverHilfe').replaceChildren();
      if (host && !isLocalHost(host))
        $('#serverHilfe').textContent = 'Bei Nutzung dieser Adresse gehen deine Anfragen an ' + host + '.';
      dialog.querySelector('.modellStatus').textContent = 'Bitte erneut verbinden.';
      modell = '';
      $('#model').value = '';
      pruefbar();
    }
    $('#host').oninput = (e) => {
      host = e.target.value.trim();
      key = getKey(host);
      $('#apikey').value = key;
      geaendert();
    };
    $('#apikey').oninput = (e) => {
      key = e.target.value.trim();
      geaendert();
    };
    $('#keyforget').onclick = () => {
      key = '';
      $('#apikey').value = '';
      geaendert();
    };
    for (const id of ['#host', '#apikey'])
      $(id).onkeydown = (e) => {
        if (e.key === 'Enter') verbinden();
      };
    $('#model').oninput = (e) => {
      modell = e.target.value.trim();
      $('#modellProbe').replaceChildren();
      pruefbar();
    };
    if ($('#think'))
      $('#think').onchange = (e) => {
        think = e.target.checked;
      };
    $('#recheck').onclick = verbinden;
    const probe = dialog.querySelector('[data-st="probe"]');
    if (probe)
      probe.onclick = async () => {
        testet = true;
        for (const b of dialog.querySelectorAll('button,select,input')) b.disabled = true;
        probe.textContent = 'Beispieldaten werden geprüft …';
        $('#modellAbbruch').disabled = false;
        $('#modellAbbruch').onclick = () => ui.cancel?.();
        try {
          await pruefeModell();
          anzeigen();
        } catch (e) {
          anzeigen();
          $('#modellProbe').textContent = e.message;
        } finally {
          testet = false;
          ui.live = null;
          ui.cancel = null;
        }
      };
    $('#modellOK').onclick = () => {
      ++verbindungNr;
      const wechsel = !verbindungGleich();
      serverMerken();
      Object.assign(S, { provider, host, think, model: modell });
      setKey(key);
      serverMerken();
      Object.assign(ui, status);
      if (ui.conn !== 'on') ui.conn = status.models.length ? 'on' : 'manuell';
      if (wechsel) {
        ui.modellInfo = {};
        ui.denktImmer = {};
        modellInfoLauf = null;
      }
      anwendenProfil();
      save();
      renderConn();
      aktualisiereStartModell();
      dialog.close();
      document.querySelectorAll('[data-ki-ziel]').forEach((el) => {
        el.textContent = S.model + ' auf ' + apiBase();
      });
      window.dispatchEvent(new Event('kompass-modell'));
      toast('Aktiv ab der nächsten Anfrage · ' + modell);
    };
    pruefbar();
  }
  async function verbinden() {
    lauf?.abort();
    const ctrl = (lauf = new AbortController());
    status = { conn: 'laden', models: [] };
    anzeigen();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    const neu = await modellListe(provider, host, key, ctrl.signal);
    clearTimeout(timer);
    if (ctrl !== lauf || !dialog.open) return;
    status = neu;
    if (neu.models.length && !neu.models.includes(modell)) modell = neu.models[0];
    anzeigen();
    $('#model').focus();
  }
  dialog.oncancel = (e) => {
    if (testet) {
      e.preventDefault();
      ui.cancel?.();
    }
  };
  dialog.onclose = () => {
    lauf?.abort();
    if (!dialog.open) dialog.replaceChildren();
  };
  anzeigen();
  dialog.showModal();
  if (status.conn === 'unknown') verbinden();
}
