// Optionaler End-to-End-Test mit Chrome in einem temporären Profil.
// Alle Seitenaufrufe und Modellanfragen werden lokal beantwortet.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');
import fs from 'node:fs/promises';
import { strict as assert } from 'node:assert';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1350, height: 940 }, serviceWorkers: 'block' });
page.setDefaultTimeout(10000);
const logs = [],
  errors = [];
page.on('pageerror', (err) => {
  errors.push(err.message);
  console.log('error', err.message, err.stack);
});
let grenzen = [], verbrauch = [];
let fail = false,
  rev = 0;
function reply(req, oa) {
  const body = req.postDataJSON();
  const schema = oa ? body.response_format.json_schema.schema : body.format;
  const props = schema.properties;
  const prompt = body.messages[1].content;
  logs.push({ prompt, schema, system: body.messages[0].content });
  const frage = {
    feld: 'zielgruppe',
    frage: 'Wer findet den Empfang besonders schwer?',
    vorschlaege: ['Gäste ohne Ortskenntnis', 'Externe Lieferanten']
  };
  if (props.bezug) {
    if (prompt.includes('Webflow')) return {
      bezug:'Webflow', frage:'Wer darf nach dem Start in Webflow Änderungen veröffentlichen?', vorschlaege:[]
    };
    return {bezug:'Empfang', frage:'Woran erkennt ihr, dass Gäste den Empfang ohne Hilfe finden?', vorschlaege:[]};
  }
  if (props.richtung) {
    const data=req.postDataJSON();
    verbrauch.push([data.options?.num_predict ?? data.max_tokens,data.think]);
    return {ziel:'Einstieg erleichtern',richtung:'Navigation',idee:'Direkteinstieg',grund:'Kurze Wege',risiko:'Ablenkung',schritte:['Weg prüfen']};
  }
  if (props.entscheidung)
    return {
      empfehlung:
        'Ich würde die Grabstellensuche und einen Lageplan direkt verbinden. So führt die Suche bis zum passenden Weg.',
      entscheidung: 'Welche Aufgabe soll auf eurer Startseite Vorrang haben?',
      optionen: ['Eine Grabstätte finden', 'Kontakt zur Verwaltung aufnehmen']
    };
  if (props.ort) return { ort: 'Bremen', personen: oa ? '1' : '12', frage: 'Wann treffen wir uns?' };
  if (props.ideen)
    return {
      ideen: ['Besucher mit Licht leiten', 'Wegmarken setzen', 'Gäste persönlich begleiten'].map((idee) => ({
        titel: idee,
        idee,
        versuch: 'Test im Foyer'
      }))
    };
  if (props.phasen)
    return {
      titel: 'Ankommen im Foyer',
      projekttyp: 'Besucherführung',
      kategorie: 'sonstiges',
      komplexitaet: 'quick',
      begruendung: 'Eingang verbessern',
      phasen: [
        {
          id: 'ausgang',
          titel: 'Ausgangslage',
          felder: ['problem', 'ziel', 'zielgruppe', 'budget', 'ort'].map((id, i) => ({
            id,
            label: ['Anlass', 'Ziel', 'Zielgruppe', 'Budget', 'Ort'][i],
            beschreibung: 'Was siehst du beim Betreten?',
            kern: i < 3
          }))
        }
      ],
      vorbefuellt: [{ feld: 'problem', wert: 'Besucher finden den Empfang nicht', status: 'bestaetigt' }],
      erste_frage: frage
    };
  if (props.zeilen)
    return {
      zusammenfassung: 'Sichtlinie prüfen.',
      annahmen: [],
      schaerfungsfragen: [],
      zeilen: ['Eingang', 'Flur'].map((a) => ({ a, b: 'Kein Schild', c: 'Leitsystem erproben' }))
    };
  if (props.strategien) {
    rev++;
    return {
      titel: 'Besucherführung ' + rev,
      kurzbeschreibung: 'Gäste erkennen die Anmeldung am Eingang.',
      ziel_in_einem_satz: 'Orientierung beim ersten Besuch.',
      zielgruppe_kurz: 'Gäste',
      kernbotschaft: 'Ein klarer Weg.',
      erfolg_messbar: 'Weniger Rückfragen',
      strategien: ['Sichtachse', 'Lichtspur'].map((name) => ({
        name,
        idee: 'Weg markieren',
        umsetzung: ['Aufstellen', 'Budget planen'],
        staerke: 'Einfach',
        risiko: 'Unauffällig'
      })),
      empfehlung: { strategie: 'Lichtspur', begruendung: 'Leicht zu erkennen' },
      naechste_schritte: [
        { schritt: 'Testlauf', detail: 'Mit Besuchern prüfen' },
        { schritt: 'Kosten ermitteln', detail: 'Preis ermitteln' }
      ],
      risiken: [],
      offene_fragen: ['Budget?'],
      leitfarbe: '#5544DD',
      schlagworte: ['Eingang']
    };
  }
  if (fail) {
    fail = false;
    return { foo: 'falsch' };
  }
  return {
    ...(props.updates
      ? {
          updates: [{ feld: 'zielgruppe', wert: 'Gäste ohne Ortskenntnis', status: 'bestaetigt' }],
          antwort_vage: false
        }
      : {}),
    ...(props.naechste_frage
      ? {
          naechste_frage: { feld: 'budget', frage: 'Welche Kosten?', vorschlaege: [] },
          impuls: { art: 'Idee', text: 'Lass einen Gast den Weg laut beschreiben.' },
          ablauf_aenderungen: []
        }
      : {})
  };
}
await page.route('**/*', async (r) => {
  const req = r.request(),
    url = new URL(req.url()),
    p = url.pathname;
  if (url.hostname === 'localhost') {
    if (url.port === '9999') return r.abort();
    const oa = p.startsWith('/v1');
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': '*'
    };
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 200, headers });
    if (p === '/api/tags' || p === '/v1/models')
      return r.fulfill({
        headers,
        json: oa
          ? { data: [{ id: 'mlx-test' }, { id: 'zweites-mlx' }] }
          : { models: [{ name: 'antwort-test' }, { name: 'zweites-modell' }] }
      });
    if (p.endsWith('chat') || p.endsWith('completions')) {
      if (grenzen.length) {
        const typ=grenzen.shift(), data=req.postDataJSON();
        verbrauch.push([data.options?.num_predict ?? data.max_tokens,data.think]);
        const msg=typ==='denken'?{thinking:'Weiter prüfen. '.repeat(180)}:{content:'{"titel":"Test'};
        const reason=typ==='denken'?'stop':'length';
        return r.fulfill({headers,contentType:oa?'text/event-stream':'application/x-ndjson',
          body:(oa?'data: '+JSON.stringify({choices:[{delta:{content:msg.content,reasoning_content:msg.thinking},finish_reason:reason}]}):JSON.stringify({message:msg,done:true,done_reason:reason}))+'\n'});
      }
      const content = JSON.stringify(reply(req, oa));
      return r.fulfill({
        headers,
        contentType: oa ? 'text/event-stream' : 'application/x-ndjson',
        body: oa
          ? 'data: ' + JSON.stringify({ choices: [{ delta: { content } }] }) + '\n\ndata: [DONE]\n\n'
          : JSON.stringify({ message: { content }, done: true }) + '\n'
      });
    }
    return r.fulfill({ headers, json: {} });
  }
  if (!['test.local', 'mlx.local'].includes(url.hostname)) return r.abort();
  if (p === '/design-systems/')
    return r.fulfill({
      json: [
        { name: 'demo-corporate', type: 'directory' },
        { name: 'demo-hell', type: 'directory' }
      ]
    });
  let file = '.' + (p.endsWith('/') ? p + 'index.html' : p);
  const c = {
    html: 'text/html',
    js: 'application/javascript',
    css: 'text/css',
    json: 'application/json',
    svg: 'image/svg+xml',
    md: 'text/plain'
  };
  try {
    return await r.fulfill({
      body: await fs.readFile(file),
      contentType: c[file.split('.').at(-1)] || 'application/octet-stream'
    });
  } catch {
    return r.fulfill({ status: 404 });
  }
});
const url = 'http://test.local/';
const click = (s) => page.locator(s).first().click();
const idle = () => page.waitForFunction(() => !ui.busy);
const snap = async (n) => {
  const [width, content, error] = await page.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
    ui.error
  ]);
  assert.equal(error, null, n);
  assert(content <= width, n + ' ragt über die Ansicht hinaus');
  if (process.env.KOMPASS_BILDER) await page.screenshot({ path: process.env.KOMPASS_BILDER + '/' + n + '.png' });
};
try {
  await page.goto(url + 'tests/');
  await page.waitForFunction(() => window.__tests, null, { timeout: 30000 });
  console.log(await page.locator('#summe').innerText());
  assert.deepEqual(await page.locator('.nein').allInnerTexts(), []);
  for (const mlx of [false, true]) {
    await page.goto(mlx ? 'http://mlx.local/' : url);
    await click('[data-chat=more]');
    await page.waitForSelector('#direktModell:enabled');
    if (mlx) {
      await click('#connPill');
      await click('[data-prov=mlx]');
      await page.waitForSelector('#model option', { state: 'attached' });
      await click('#modellOK');
    }
    await page.selectOption('#direktModell', mlx ? 'zweites-mlx' : 'zweites-modell');
    assert.equal(await page.evaluate(() => S.model), mlx ? 'zweites-mlx' : 'zweites-modell');
    await page.selectOption('#direktModell', mlx ? 'mlx-test' : 'antwort-test');
    await page.selectOption('#kreativgrad', '4');
    await page.fill('#desc', 'Besucher finden den Empfang nicht.');
    await snap('start');
    await click('[data-st=ideen]');
    await click('[data-st=idee]');
    await click('#go');
    await idle();
    await page.waitForSelector('#answer');
    await snap('gespraech');
    await page.fill('#answer', 'Gäste ohne Ortskenntnis');
    await click('#connPill');
    await snap('modellauswahl');
    await page.fill('#host', 'http://localhost:9999');
    await click('#recheck');
    await page.waitForSelector('.conn-help');
    await click('#modellAbbruch');
    assert.equal(await page.inputValue('#answer'), 'Gäste ohne Ortskenntnis');
    assert(!(await page.evaluate(() => S.host.includes('9999'))));
    await click('#connPill');
    const vorher = await page.inputValue('#model'),
      wechsel = mlx ? 'zweites-mlx' : 'zweites-modell';
    await page.selectOption('#model', wechsel);
    await click('#modellOK');
    assert.equal(await page.inputValue('#answer'), 'Gäste ohne Ortskenntnis');
    assert.equal(await page.evaluate(() => S.model), wechsel);
    await click('#connPill');
    await page.selectOption('#model', vorher);
    await click('#modellOK');
    await click('[data-wert=aus]');
    await click('[data-st=seite][data-id=methoden]');
    await click('[data-mod=journey]');
    await idle();
    await page.waitForSelector('.method-table');
    await click('[data-act=closemod]');
    assert.equal(await page.inputValue('#answer'), 'Gäste ohne Ortskenntnis');
    await page.selectOption('#rolle', 'kritik');
    fail = true;
    await click('[data-act=send]');
    await idle();
    await snap('antwort');
    assert.equal(await page.evaluate(() => S.aktuell.feld), 'ziel');
    assert.match(await page.innerText('.question'), /Gäste den Empfang/);
    assert(logs.at(-1).prompt.includes('Gäste ohne Ortskenntnis'));
    assert.equal(await page.evaluate(() => S.verlauf.length), 1);
    assert.equal(await page.evaluate(() => modellProfil().kurz), mlx);
    assert(logs.at(-1).system.includes('Experimentell'));
    await click('[data-st=impuls]');
    await click('[data-act=result]');
    await idle();
    await page.waitForSelector('.hero');
    await snap('konzept');
    await click('[data-st=wahl]');
    await click('[data-check=s0]');
    await click('[data-st=weiter]');
    await page.fill('#notiz', 'Der Empfang bleibt verdeckt.');
    await click('[data-st=anpassen]');
    await idle();
    assert(logs.at(-1).prompt.includes('Der Empfang bleibt verdeckt.'));
    assert(logs.at(-1).system.includes('Kritiker'));
    assert(logs.at(-1).prompt.includes('Gewählte Strategie „Sichtachse“'));
    assert.equal(await page.evaluate(() => S.ergebnis.naechste_schritte.length), 1);
    await click('#saveBtn');
    await page.waitForFunction(() => ui.projekte?.length);
    await page.reload();
    await page.waitForSelector('.hero');
    assert(
      await page.evaluate(() => S.staende.length === 1 && S.check.s0 && S.notizen.length === 3 && S.budget === 'aus')
    );
    await click('.weiter > details:last-child > summary');
    await click('[data-st=stand]');
    assert(
      await page.evaluate(() => S.ergebnis.titel.endsWith(String(Number(S.staende[0].ergebnis.titel.at(-1)) - 1)))
    );
    await page.setViewportSize({ width: 390, height: 870 });
    await snap('mobilErgebnis');
    await click('[data-act=back]');
    await snap('mobil');
    await click('[data-sprung=methoden]');
    assert.equal(await page.evaluate(() => ui.seite), 'methoden');
    await click('[data-sprung=gespraech]');
    await click('#connPill');
    await snap('mobilmodell');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1350, height: 940 });
    await click('#praesBtn');
    await page.waitForSelector('#pr-desc');
    await page.fill('#pr-desc', 'Ein Textentwurf');
    await click('#connPill');
    await page.selectOption('#model', wechsel);
    await click('#modellOK');
    assert.equal(await page.inputValue('#pr-desc'), 'Ein Textentwurf');
    await click('#bildBtn');
    await page.waitForSelector('[data-bdf=vlm]', { state: 'attached' });
    await click('#connPill');
    await page.selectOption('#model', vorher);
    await click('#modellOK');
    assert.equal(await page.evaluate(() => S.model), vorher);
    await page.evaluate(() => {
      S = freshState(S);
      S.screen = 'interview';
      S.phasen = [{ id: 'planung', titel: 'Planung', felder: [
        { id: 'marketing', label: 'Marketing', status: 'leer', wert: '' }
      ] }];
      S.aktuell = { feld: 'marketing', frage: 'Wie wird die neue Website beworben?', vorschlaege: [] };
      render();
    });
    const vorHilfe = logs.length;
    await page.fill('#answer', 'Meinst du durch mich beworben?');
    await click('[data-act=send]');
    await page.waitForSelector('.frageHilfe[aria-expanded=true]');
    assert.equal(logs.length, vorHilfe);
    assert.deepEqual(await page.evaluate(() => [S.verlauf.length, S.aktuell.feld, activeFields()[0].wert]), [0, 'marketing', '']);
    await page.evaluate(() => {
      S.beschreibung = 'Relaunch in Webflow';
      const f = activeFields()[0];
      f.label = 'Rahmen';
      S.aktuell = {feld:f.id, frage:'Was soll am Ende feststehen?', vorschlaege:[]};
      save();
    });
    await page.evaluate(() => run('Test', () => frageAbschliessen()));
    assert.match(await page.innerText('.question'), /Webflow/);
    await page.fill('#answer', 'Die Redaktion');
    await click('[data-act=umformulieren]');
    await idle();
    assert.equal(await page.inputValue('#answer'), 'Die Redaktion');
    assert.equal(await page.evaluate(() => S.verlauf.length), 0);
    await page.evaluate(() => {
      S.beschreibung = 'Relaunch im eigenen CMS';
      S.aktuell = frageAuftrag(activeFields()[0]);
      return run('Test', () => frageAbschliessen());
    });
    assert.equal(await page.locator('.question').count(), 0);
    assert.equal(await page.locator('[data-act=frageNeu]').count(), 1);
    // Reproduziert das gespeicherte Interview aus dem gemeldeten Fall.
    await page.evaluate(() => {
      S = freshState(S);
      const feld = 'stakeholder',
        antwort = 'Die Friedhofsverwaltung liefert die Inhalte';
      S.screen = 'interview';
      S.titel = 'Website überarbeiten';
      S.komplexitaet = 'quick';
      S.phasen = [
        {
          id: 'planung',
          titel: 'Planung',
          felder: [
            {
              id: feld,
              label: 'Stakeholder',
              status: 'leer',
              wert: '',
              beschreibung: 'Wer entscheidet, wer liefert Inhalte, wer blockiert?'
            }
          ]
        }
      ];
      S.aktuell = {
        feld,
        frage: 'Kannst du für „Stakeholder“ eine konkrete Situation beschreiben?',
        nachfrage: true,
        vorschlaege: []
      };
      S.verlauf = [{ feld, antwort, frage: 'Wer entscheidet, wer liefert Inhalte, wer blockiert?' }];
      save();
    });
    await page.reload();
    await page.waitForSelector('#answer');
    assert.equal(await page.innerText('.question'), 'Wer gibt die Inhalte vor der Veröffentlichung frei?');
    const anzahl = logs.length;
    await page.fill('#answer', 'Nein, was meinst du?');
    await click('[data-act=send]');
    await page.waitForSelector('.frageHilfe[aria-expanded=true]');
    assert.equal(logs.length, anzahl);
    assert.equal(await page.evaluate(() => S.verlauf.length), 1);
    await snap('erklaerung');
    await page.fill('#answer', 'Die Leitung gibt die Texte frei.');
    await click('.frageHilfe');
    assert.equal(await page.inputValue('#answer'), 'Die Leitung gibt die Texte frei.');
    if (mlx) await click('[data-act=skip]');
    else {
      await click('[data-act=send]');
      await idle();
    }
    assert.equal(
      await page.evaluate(() => activeFields()[0].wert),
      'Die Friedhofsverwaltung liefert die Inhalte' + (mlx ? '' : '\nDie Leitung gibt die Texte frei.')
    );
    assert.equal(await page.evaluate(() => S.aktuell), null);
    await page.evaluate(async () => {
      const feld = 'wettbewerb',
        frage = 'Welche Funktionen haben ähnliche Friedhof-Websites?';
      S.phasen[0].felder.push({ id: feld, label: 'Wettbewerb', beschreibung: frage, status: 'leer', wert: '' });
      S.aktuell = { feld, frage, vorschlaege: [] };
      S.beschreibung = 'Neue Website für unseren Friedhof';
      await fachfrageAbfangen();
      render();
    });
    await page.waitForSelector('.fachrat');
    assert((await page.innerText('.fachrat')).includes('Lageplan'));
    assert.equal(await page.innerText('.question'), 'Welche Aufgabe soll auf eurer Startseite Vorrang haben?');
    const vorherigeRunden = await page.evaluate(() => S.verlauf.length);
    await page.fill('#answer', 'Kannst du nachschauen?');
    await click('[data-act=send]');
    await idle();
    assert.equal(await page.evaluate(() => S.verlauf.length), vorherigeRunden);
    assert.equal(await page.evaluate(() => findField('wettbewerb').wert), '');
    assert.equal(await page.evaluate(() => S.aktuell.teil), undefined);
    assert.equal(await page.inputValue('#answer'), '');
    assert((await page.innerText('.fachrat')).includes('Ohne Live-Websuche'));
    await snap('fachrat');
    await click('[data-chip="0"]');
    await click('[data-act=send]');
    await idle();
    assert.equal(await page.evaluate(() => findField('wettbewerb').wert), 'Eine Grabstätte finden');
    await page.evaluate(()=>{
      S.think=false; ui.denktImmer={[S.model]:true};
      S.phasen[0].felder.push({id:'swot',label:'SWOT',wert:'',status:'leer'});
      S.aktuell={feld:'swot',frage:'Was sind die Chancen der aktuellen Website?',vorschlaege:['Moderne Technik'],nachfrage:true};
      render();
    });
    assert.match(await page.innerText('.question'),/Aufgabe/);
    verbrauch=[]; grenzen=['denken'];
    await page.fill('#answer','Besucher suchen den Eingang.');
    await click('[data-act=send]'); await idle();
    assert.equal(await page.evaluate(()=>findField('swot').wert),'Besucher suchen den Eingang.');
    assert.equal(verbrauch.length,1);
    verbrauch=[]; grenzen=mlx?['limit','limit']:['limit'];
    await click('[data-act=result]'); await idle();
    assert.deepEqual(verbrauch,[[3600,mlx?undefined:false],[1250,mlx?undefined:false]]);
    assert.match(await page.innerText('.hero'),mlx?/Projektangaben/:/Kurzfassung/);
    console.log(mlx ? 'MLX-Simulation bestanden' : 'Ollama-Simulation bestanden');
  }
  // Vom laufenden Interview in den Workshop und zurück, ohne Modellaufruf.
  const callsBefore = logs.length;
  await page.evaluate(() => {
    S = freshState(S);
    S.screen = 'interview';
    S.titel = 'Website';
    S.beschreibung = 'Wer soll die Pflege der Website in Webflow übernehmen?';
    S.phasen = [{id:'test',titel:'Planung',felder:[{id:'ziel',label:'Ziel',wert:'',status:'leer'}]}];
    S.aktuell = {feld:'ziel',frage:'Was soll auf der Website einfacher werden?',vorschlaege:[]};
    render();
  });
  await page.fill('#answer', 'Ein Entwurf');
  const studio = page.frameLocator('#studioDialog iframe');
  await click('.studioStart [data-studio]');
  assert.equal(await studio.locator('h1').innerText(), 'Zuständigkeiten klären');
  await snap('studio-einstieg');
  await studio.locator('#firstRow').waitFor();
  await studio.locator('[name=a]').fill('Öffnungszeiten aktualisieren');
  await studio.locator('[name=b]').fill('Verwaltung');
  await studio.locator('#firstRow .primary').click();
  await studio.locator('.entry').click();
  assert.equal(await studio.locator('dialog [name=b]').inputValue(),'Verwaltung');
  await studio.locator('[data-do=close]').click();
  await studio.locator('[data-do=take]').click();
  await studio.locator('select').selectOption({label:'Entscheidung'});
  await studio.locator('form .primary').click();
  await page.waitForSelector('#studioDialog',{state:'hidden'});
  assert.equal(await page.inputValue('#answer'),'Ein Entwurf');
  assert.match(await page.innerText('.fact-val'),/Verwaltung/);
  assert.equal(await page.evaluate(()=>S.notizen[0].art),'Entscheidung');
  await page.reload();
  await click('.top [data-studio]');
  assert.match(await studio.locator('.entry').innerText(),/Öffnungszeiten/);
  await click('#studioDialog button');
  await page.evaluate(()=>{ S=freshState(S); S.advanced=true; render(); });
  await click('.top [data-studio]');
  assert.match(await studio.locator('.walk').innerText(),/Ausprobieren/i);
  await click('#studioDialog button');
  await page.fill('#desc','Wir wollen Orientierung für Besucher am Eingang schaffen.');
  await click('.studioStart [data-studio]');
  assert.equal(await studio.locator('h1').innerText(),'Den Weg deiner Besucher verstehen');
  assert.equal(await studio.locator('.entry').count(),0);
  assert.equal(logs.length,callsBefore);
  console.log('Strategiestudio im Projekt bestanden');
  await click('#studioDialog button');
  // Einfacher Weg von der Idee zur fertigen Zusammenfassung
  await page.evaluate(()=>{ S=freshState(S); ui.notice=null; render(); });
  const send=async text=>{
    await page.fill('#chatForm textarea',text);
    await page.press('#chatForm textarea','Enter');
  };
  await snap('chat-start');
  await send('Wir möchten unsere Website in Webflow neu gestalten.');
  await send('Wer soll die Pflege der Inhalte übernehmen?');
  assert.equal(await page.innerText('.chatFlow h1'),'Zuständigkeiten klären');
  await click('[data-chat="choose:raci"]');
  await send('Öffnungszeiten aktualisieren');
  await page.fill('#chatForm textarea','Verwaltung');
  await page.reload();
  await page.waitForSelector('#chatForm');
  assert.equal(await page.inputValue('#chatForm textarea'),'Verwaltung');
  await snap('chat-step');
  await send('Verwaltung');
  await click('[data-chat=back]');
  await send('Redaktion');
  await send('Leitung');
  assert.match(await page.innerText('.chatResult'),/Redaktion/);
  assert.doesNotMatch(await page.innerText('.chatResult'),/Verwaltung/);
  await snap('chat-summary');
  await page.setViewportSize({width:390,height:844});
  await snap('chat-mobile');
  await click('[data-chat=back]');
  await click('[data-chat=skip]');
  assert.match(await page.innerText('.chatResult'),/Noch offen/);
  assert.equal(logs.length,callsBefore);
  await click('[data-chat=back]');
  await send('Vereinsleitung');
  const [exported] = await Promise.all([page.waitForEvent('download'),click('[data-chat=download]')]);
  assert.match(await fs.readFile(await exported.path(),'utf8'), /Vereinsleitung/);
  await click('[data-chat=more]');
  assert(await page.evaluate(()=>S.notizen.some(n=>n.chat && n.text.includes('Vereinsleitung'))));
  await click('[data-chat=more]');
  assert.match(await page.innerText('.chatResult'),/Vereinsleitung/);
  console.log('Geführter Chat und Export bestanden');
  assert.equal(errors.length, 0);
} catch (e) {
  console.error(e);
  console.log((await page.locator('body').innerText()).slice(0, 1500));
  process.exitCode = 1;
} finally {
  await browser.close();
}
