# Projekt-Kompass

## Geführte Projektanalyse

Die Website startet für neue Projekte mit einer einzigen Frage. Beschreibe dein Vorhaben, beantworte eine Rückfrage und wähle den vorgeschlagenen oder einen alternativen Ansatz. Der Kompass führt dich mit drei bis vier Fragen zur Zusammenfassung. Du kannst Antworten ändern, Punkte offenlassen und das Ergebnis als Text herunterladen.

Die Kurzversion arbeitet regelbasiert mit der Strategiebibliothek. Sie braucht kein KI-Modell. Der aktuelle Stand bleibt im Browser. Über **Erweitert** erreichst du das bisherige KI-Interview und die weiteren Werkzeuge. Bei einem abgeschlossenen Kurzgespräch übernimmt der Kompass die Antworten als Projektbeobachtungen in die erweiterte Ansicht.


Aus einem Satz entwickelt der Projekt-Kompass mit dir ein Umsetzungskonzept. Du kannst direkt mit einer geführten Analyse beginnen oder zuerst verschiedene Ideen mit einem ersten Versuch entwickeln. Für Gestaltungsprojekte gibt es zusätzlich das Design-Studio. Der Präsentationsgenerator übernimmt die Projektakte.

**Die App läuft im Browser.** Projekte liegen in deinem Browser. Anfragen gehen direkt an den ausgewählten KI-Server. Bei einem Cloud-Modell werden auch die mitgegebenen Projektinformationen an den Anbieter übertragen.

## Nutzen

1. Öffne die Anwendung und klicke in der Kopfzeile auf **KI**.
2. Wähle Ollama, MLX LM, LM Studio oder einen OpenAI-kompatiblen Server. Prüfe die Adresse, klicke auf **Verbinden** und wähle das Modell aus.
3. **Übernehmen** aktiviert die Verbindung für die nächste Anfrage. Du kannst das in jedem Arbeitsbereich tun. Beende oder stoppe einen laufenden KI-Aufruf vorher. Auf der Startseite wechselt die Auswahlliste das Modell direkt.
4. Wähle Begleitung, Kreativität und Analysetiefe. Ein kompakter Test mit fiktiven Daten läuft einmal pro lokalem Modell vor dem Interview. Auf anderen Servern ist der Test freiwillig. Über **KI** kannst du ihn für das aktive Modell wiederholen.

## Vom Gespräch zur Umsetzung

- Im Gespräch kannst du jeden Punkt überspringen, direkt bearbeiten oder bestätigen. Rechts unter **Projektwissen** siehst du die aktuelle Akte. Auf schmalen Bildschirmen führen Sprunglinks zu den Bereichen.
- **Methoden** bietet 17 Vertiefungen. Die Empfehlungen verwenden Begriffe aus deinen Angaben. Du kannst sie merken oder ausblenden. Unter **Kostenrahmen** kannst du Budgetfragen zurückstellen, ausklammern und später wieder aktivieren.
- Unter **Einträge** kannst du Beobachtungen, Ideen, Entscheidungen, Risiken und Quellen festhalten. Für kurze Textquellen bis 64 KB werden TXT, Markdown und CSV unterstützt. Aus längeren Texten wählt die App anhand gemeinsamer Begriffe einen Ausschnitt für den Modellkontext aus. Links werden nicht abgerufen. Prüfe Schlussfolgerungen anhand des Originals.
- Mit **Diesen Weg wählen** speicherst du deine Strategieentscheidung. Unter **Umsetzung begleiten** kannst du später neue Erfahrungen ergänzen und mit **Strategie anpassen** ein überarbeitetes Konzept erstellen. Bis zu acht frühere Konzepte einschließlich ihrer Checklisten sind wieder aufrufbar. Die Projektakte bleibt beim Wechsel des Konzepts aktuell.
- **Projekt speichern** aktualisiert die Kopie in der Projektliste. Unter **Projekte** kannst du zusätzlich eine Datei sichern. Die laufende Sitzung wird im Browser zwischengespeichert.

Tipp: Mit Chrome, Edge oder Firefox klappt es am zuverlässigsten. Safari blockiert die Verbindung von einer Website zu `localhost`.

### Mit Ollama

Ollama muss dieser Seite einmalig erlauben, dass sie es nutzen darf. Ersetze die Adresse durch die deiner Seite (ohne Pfad), und starte Ollama danach neu.

macOS:

```
launchctl setenv OLLAMA_ORIGINS "https://<dein-name>.github.io"
```

Windows:

```
setx OLLAMA_ORIGINS "https://<dein-name>.github.io"
```

Linux (systemd): `sudo systemctl edit ollama` und unter `[Service]` eintragen:

```
Environment="OLLAMA_ORIGINS=https://<dein-name>.github.io"
```

Danach ein Modell laden, zum Beispiel `ollama pull qwen3:14b`.

### Mit MLX LM

Starte beispielsweise `mlx_lm.server --model mlx-community/Qwen3-14B-4bit` in deiner MLX-Umgebung. Wähle **KI → MLX LM** und prüfe die Adresse (Vorgabe `http://localhost:8080`). Wenn der Webserver denselben Port belegt, wähle für eine der Anwendungen einen anderen. Bei fehlender Modellliste kannst du den Modellnamen manuell eintragen. Das Dialogfenster installiert keine Modelle.

### Mit LM Studio

Im Bereich **Developer** den Server starten und in den Server-Einstellungen **Enable CORS** einschalten. Ein Modell laden. Die Adresse ist meist `http://localhost:1234`.

### Mit einem anderen Server

Der Kompass unterstützt Server mit OpenAI-kompatiblem Chat-Streaming, etwa llama.cpp, Jan oder vLLM. Die Unterstützung strukturierter Antworten hängt vom Server und Modell ab. Der Server muss Anfragen von dieser Seite erlauben (CORS).

Auch Cloud-Anbieter wie `https://api.openai.com/v1` oder `https://openrouter.ai/api/v1` lassen sich mit einem eigenen API-Schlüssel nutzen. Dann werden deine Projektdaten allerdings an diesen Anbieter geschickt; die App weist darauf hin.

### Zugangsschlüssel

Verlangt dein Server einen Schlüssel, trägst du ihn unter **KI → Zugangsschlüssel** ein. Der Kompass merkt ihn sich pro Serveradresse. Er wird nur im Speicher deines Browsers abgelegt, nie in Projekten oder Exporten mitgegeben und nie in diesem Repository gespeichert.

### Vorbelegter Link

Du kannst einen Link teilen, der den Server schon auswählt, zum Beispiel:

```
https://<dein-name>.github.io/<repo-name>/#anbieter=lmstudio&server=http://localhost:1234
```

Mögliche Werte für `anbieter`: `ollama`, `mlx`, `lmstudio`, `openai`. Einen Schlüssel nimmt der Link absichtlich nicht entgegen.

## Veröffentlichen auf GitHub Pages

1. Neues Repository anlegen und den gesamten Inhalt dieses Ordners hochladen. Die App braucht `index.html` und den Ordner `strategie/`; der Präsentationsgenerator braucht zusätzlich die Ordner `praesentation/`, `prompts/`, `design-systems/`, `examples/` und `vendor/`, das Bild-Design im Design-Studio den Ordner `bildanalyse/`.
2. **Settings → Pages**: unter „Build and deployment“ als Quelle „Deploy from a branch“, Branch `main`, Ordner `/ (root)` wählen.
3. Nach ein, zwei Minuten ist die Seite unter `https://<dein-name>.github.io/<repo-name>/` erreichbar.

## Lokal nutzen, ohne GitHub

```
python3 -m http.server 8765
```

im Ordner mit `index.html` starten und `http://localhost:8765` öffnen. Ollama braucht dann keine zusätzliche Freigabe.

Ein Doppelklick auf `index.html` funktioniert für die Projektanalyse ebenfalls. Der Präsentationsgenerator braucht den kleinen Webserver, weil er Designsysteme und Prompts nachlädt.

### Mit Docker

```
docker compose up
```

startet die App unter `http://localhost:8080`. Der Ordner `design-systems/` ist eingebunden: Ein neues Designsystem dort ablegen und die Seite neu laden genügt. Den KI-Server stellst du oben unter **KI** ein, zum Beispiel Ollama auf deinem Rechner unter `http://localhost:11434`.

Für einen Server in der Cloud reicht jeder Dienst, der statische Dateien oder dieses Docker-Image ausliefert. Die App hat kein Backend. Liegt die Seite unter HTTPS, muss auch der KI-Server unter HTTPS erreichbar sein (oder auf dem eigenen Rechner unter `localhost` laufen).

## Präsentationsgenerator

Über **Präsentation** in der Kopfzeile:

1. **Thema** beschreiben, auf Wunsch mit dem geöffneten Projekt als Grundlage.
2. **Briefing:** Die KI fragt nach Ziel, Zielgruppe, Kernbotschaft, Umfang und dem, was sonst noch fehlt.
3. **Designsystem** wählen. Die KI schlägt eines vor.
4. **Folien** ansehen, Texte ändern, einzelne Folien neu schreiben lassen, Layout oder Designsystem wechseln und als PowerPoint speichern.

Die KI liefert nur Inhalt und Struktur. Farben, Schriften, Layouts und Logos kommen aus dem Designsystem. Zwei Demo-Systeme sind dabei; **Beispiel ansehen, ohne KI** zeigt sie sofort.

### Eigene PowerPoint-Vorlage

Unter **Designsysteme** lässt sich eine `.pptx` oder `.potx` importieren. Übernommen werden Layouts und Beispielfolien mit Hintergründen, Formen, Bildern und Textstilen, dazu Tabellenflächen und der Tabellenstil (Kopfzeile, Streifen). Gleich danach ordnet die KI jedes Layout ein: wofür die Vorlage es gedacht hat (Kapitel, Hervorhebung, Kennzahlen …) und ob es für neue Präsentationen taugt. Das lässt sich unter „Layouts“ prüfen, ändern und erneut anstoßen. Beispieltexte der Vorlage dienen beim Schreiben als Vorbild für Länge und Ton.

### Folien bearbeiten

Rechts neben der Folie: **Wirkung** (wie die Aussage wirken soll, mit Symbol und Erklärung), **Layout** (Vorschau der Folie in jedem passenden Layout), **Inhalt**, **Sprechernotizen** und **Mit KI neu schreiben**. Karten können je Punkt ein Symbol tragen.

### Material, das hinein muss

Fotos, Grafiken, Tabellen und Texte, die auf jeden Fall in die Präsentation gehören, ziehst du in das Feld **Material, das hinein muss**, fügst sie mit ⌘V ein oder schreibst sie hinein. Das geht vor dem Briefing, mitten im Gespräch, beim Designsystem und noch bei fertigen Folien.

- **Dateien:** Bilder, `.xlsx`, `.csv`, `.tsv`, `.docx`, `.pptx`, `.txt`, `.md`. Eine aus Excel oder Numbers kopierte Tabelle wird als Tabelle erkannt.
- **Im Briefing:** Was das Material schon belegt (Zahlen, Ergebnisse, Daten), fragt die KI nicht mehr. Die offene Frage wird an das Material angepasst.
- **Auf den Folien:** Jedes Stück bekommt sicher eine Folie. Fotos füllen die Bildfläche, Grafiken und Screenshots werden ganz gezeigt, Tabellen als echte PowerPoint-Tabelle, lange Tabellen auf mehrere Folien verteilt. Wer Material bei fertigen Folien hinzufügt, bekommt sofort eine Folie an passender Stelle.
- Zu jedem Stück kannst du einen Hinweis schreiben, zum Beispiel „auf die Abschlussfolie“ oder „zeigt das neue Team“.
- Bilder beschreibt ein Modell mit Bildverständnis. Ohne ein solches Modell kommen sie trotzdem auf die Folien, die KI kennt dann nur deinen Hinweis und den Dateinamen.

| Mehr dazu | |
|---|---|
| [docs/eigenes-designsystem.md](docs/eigenes-designsystem.md) | Eigenes Designsystem anlegen: im Editor, aus einer PowerPoint-Vorlage oder von Hand |
| [docs/architektur.md](docs/architektur.md) | Wie das Modul aufgebaut ist |
| [prompts/README.md](prompts/README.md) | Alle Prompts und der Ablauf der KI-Aufrufe |
| [design-systems/demo-corporate/README.md](design-systems/demo-corporate/README.md) | Welche Datei eines Designsystems wohin gehört |
| [examples/](examples/) | Beispiel-Slide-Spec und fertige `.pptx` in beiden Demo-Systemen |

### Tests

`http://localhost:8765/tests/` öffnen, oder ohne Browser `node tests/run.mjs`.

## Bild-Design

Über **Bild-Design** in der Kopfzeile oder auf der Startseite, ohne Projektanalyse. In einem laufenden Projekt liegt derselbe Bereich im Design-Studio neben dem Entwurf:

1. **Bild** hochladen und **Raster** wählen (2 × 2, 4 × 2, 4 × 4 oder eigene).
2. **Bild analysieren:** Die App misst je Kachel dominante Farben, Helligkeit, Kontrast, Schärfe und Freiraum für Text. Ein Vision-Modell beschreibt das Gesamtbild und jede Kachel.
3. **Debug-Vorschau** ansehen: Raster über dem Bild, Freiraum für Text grün, unscharfe Bereiche rot.
4. **Design-Vorschlag:** Die App sucht zusammenhängende ruhige Flächen und setzt Headline, Subline und CTA als einen Block mit fester Hierarchie hinein, mit geprüftem Kontrast und Abstand zu Rand und Motiv. Layout-Regeln zum Durchklicken: Automatisch, Drittel, Goldener Schnitt, Viertel und als Regelbruch Überlappen und Übergroß. Ein zweites Modell wählt auf Wunsch zwischen den Varianten und begründet die Wahl.
5. **Skizzen:** Das Vision-Modell sieht das Foto und entwirft frei; die App setzt das Ergebnis sauber (Texte im Bild, ohne Überdeckung, nicht auf dem Motiv, lesbar). Daneben liegen Grundskizzen aus dem Baukasten. Das Modell sieht sich jede fertige Skizze an, beurteilt sie und überarbeitet die besten anhand der Kritik. Ein freier Entwurf lässt sich von Hand verschieben und anpassen.
6. **Stil:** Farbwelt (Farbwähler, per Beschreibung oder aus der Projektanalyse), Farbflächen über dem Bild (Band, Sockel, Diagonale, Farbton), Schmuckelemente (Linien, Rahmen, Eckmarken, Akzente) und ein gestapeltes Datum, jeweils an- und abwählbar und anpassbar.
7. Als JSON, PNG oder HTML speichern oder, in einem Projekt, **in den Flyer übernehmen**.

Die Modelle wählst du im Bereich „Modelle“, alle Schwellwerte unter „Schwellwerte“. Einzelheiten, das JSON-Format und die Regeln stehen in [docs/bildanalyse.md](docs/bildanalyse.md).

## Gut zu wissen

- **Projekte** speichert der Browser getrennt für jede Adresse. Was du lokal unter `localhost` gespeichert hast, erscheint nicht automatisch auf der GitHub-Seite. Mit „Projekte → Als Datei“ und „Datei öffnen“ nimmst du Projekte mit, auch auf andere Rechner.
- Schriften im Design-Studio werden von Google Fonts geladen, im Präsentationsgenerator nur, wenn du die Wunschschrift eines Designsystems wählst. Alles andere liegt in diesem Repository.
- **Eigene Designsysteme**, die du im Editor anlegst oder hochlädst, speichert der Browser ebenfalls je Adresse. Mit „Als ZIP speichern“ nimmst du sie mit.
- Nutzt du einen Cloud-Anbieter als KI-Server, gehen auch Briefing und Folientexte dorthin.

### Wenn es nicht funktioniert und Der Port nicht gestattet wird

```javascript
launchctl setenv OLLAMA_ORIGINS "https://<dein-name>.github.io"
OLLAMA_ORIGINS="https://<dein-name>.github.io" ollama serve
```

## Browser-Test für den Designstrategen

Öffne `/tests/` über den lokalen Webserver für die Tests im Browser. Der optionale Ablauf-Test `node tests/strategie.browser.mjs` benötigt Google Chrome und `playwright-core` (z. B. `npm install --no-save --package-lock=false playwright-core`). Er führt die Browser-Suite aus und simuliert dann Ollama und MLX in einem isolierten Browserprofil. Er prüft unter anderem Modellwechsel im laufenden Projekt, Abbruch, Überarbeitung, Speicherung und Mobilansicht. Er bewertet keine echten Modellantworten.

## Strategiestudio

1. Beschreibe dein Projekt auf der Startseite des Kompasses und wähle **Strategiestudio ohne KI öffnen**. Im Interview findest du **Passende Übung öffnen** im Projektwissen. Ohne Projektbeschreibung öffnet sich ein Museumsbeispiel mit fiktiven Bewertungen.
2. Folge der Einstiegsfrage. Wenn du etwa die Website-Pflege klären möchtest, erfasse eine Aufgabe, die ausführende Person und die Freigabe. Die Grafik wird direkt aus deinen Einträgen aufgebaut. Du kannst sie anklicken und bearbeiten.
3. Über **Ins Projekt übernehmen** prüfst du den Text und speicherst ihn als Beobachtung, Idee, Risiko oder Entscheidung. Das Interview bleibt geöffnet. Bestehende Konzepte werden erst bei einer erneuten Generierung aktualisiert.

Das Studio aktualisiert beim Öffnen die Beschreibung, bestätigte Angaben, Ideen und Entscheidungen aus dem Kompass. Die Grafiken liegen separat im selben Browser. Ein Export der Projektdatei enthält die übernommenen Notizen, aber keine Studio-Grafiken. Starte für ein anderes Vorhaben **Neues Projekt**. Im separat geöffneten [Studio](studio/) kannst du auch unabhängig vom Kompass arbeiten.

- **Bibliothek** empfiehlt Methoden anhand deutscher Schlüsselbegriffe, Kombinationen von Projektsignalen und getroffenen Entscheidungen. Zum Beispiel erhält bei Website und Zuständigkeit die Rollenklärung Vorrang. Die Auswahl ist jederzeit manuell änderbar.
- **Ideenspeicher** sammelt Vorschläge je Projekt. „Ideen vergleichen“ kopiert sie als unbewertete Alternativen. Beim Bewerten gelten Werte von 1 bis 5. Die Matrix sortiert nach Wirkung minus Aufwand, die Risikobewertung nach Eintritt mal Schaden. Diese Regeln sind Orientierungshilfen. Fehlende Werte bleiben offen.
- **Arbeitsfläche** zeigt die Grafik der gewählten Methode. Über die seitlichen Schalter der Kopfzeile lassen sich Navigation und Begleiter ausblenden. Auf breiten Bildschirmen ändert der Regler die Breite des Begleiters.
- **SVG** exportiert eine einzelne Grafik mit Projektnamen. **Konzept** fasst die Einträge zusammen und lässt sich über den Druckdialog als PDF sichern. Alle Projekte bleiben lokal im Browser unter `kompass.studio.1`. Wer die Websitedaten löscht, verliert sie.

Methodenbeschreibungen liegen in `strategie/methoden.js`, Auswahlregeln, Arbeitsschritte und Auswertung in `studio/library.js`, SVG-Grafiken in `studio/graphic.js`. Die Tests unter `tests/` benötigen für alle Importfälle einen Browser.
