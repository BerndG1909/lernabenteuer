# Vulkan-Abenteuer – Lese- & Rechenspiel für 6-Jährige

Ein interaktives, werbefreies und kindgerechtes Browser-Lernspiel rund um **Vulkane, Lava, Kristalle und Entdecker** auf Deutsch (für Vorschule & 1. Klasse, ca. 6 Jahre). Es läuft komplett lokal im Browser – ohne Installation und ohne Internetverbindung.

## Schnellstart

1. Öffne einfach `index.html` per Doppelklick im Browser (Chrome, Edge, Firefox, Safari) – oder starte einen lokalen Webserver im Projektordner:
   ```powershell
   npx serve .
   ```
2. Wähle eine Spielwelt (**Lese-Vulkan**, **Kristall-Höhle** oder **Vulkan-Expedition**) und sammle **Lava-Kristalle** für deine Vulkan-Schatzkammer!

## Enthaltene Spielmodi

### 🌋 Lese-Vulkan (Deutsch)
- **Anlaut-Detektiv**: Welcher Anfangsbuchstabe gehört zum Bild?
- **Wörter lesen**: 47 Wörter inkl. Vulkan- & Forscherwörtern (`Lava`, `Glut`, `Vulkan`, `Magma`, `Krater`, `Kristall`, `Drache`, `Insel`, …) mit optionaler **Silbenfärbung** in Rot/Blau.
- **Wort-Baumeister**: Buchstaben in der richtigen Reihenfolge zu Wörtern zusammensetzen.
- **Mini-Sätze**: 16 kurze Vulkan- & Entdecker-Sätze dem richtigen Bild zuordnen.

### 💎 Kristall-Höhle (Mathe)
- **Steine zählen**: Vulkan-Objekte bis 12 im übersichtlichen 5er-Raster antippen & zählen.
- **Rechnen bis 10 & bis 20**: Plus und Minus mit visueller **Punktefeld-Hilfe** (Zehner-/Zwanzigerfeld).
- **Zahlen-Detektiv**: Vergleichen (`Welche Zahl ist größer?`) und einfache Lückenaufgaben (`3 + ? = 7`).

### 🦖 Vulkan-Expedition (Abenteuer-Mix)
- Lesen und Rechnen im Wechsel – klettere Station für Station bis zum brodelnden Vulkangipfel!

### 🏎️ Lava-Rallye (Autorennen)
- Wähle eines von 4 Rennautos (**Feuer-Flitzer**, **Kristall-Blitz**, **Dino-Buggy**, **Gold-Rakete**) und entscheide, ob im Rennen **Mix**, **Nur Lesen** oder **Nur Rechnen** gespielt wird.
- Jede richtige Aufgabe gibt einen animierten **Turbo-Schub** auf der Vulkan-Rennstrecke – bei 3 richtigen Antworten in Folge zündet **⚡ MEGA-NITRO**!
- Gewonnene **Lava-Kristalle** zählen direkt mit für die Vulkan-Schatzkammer.

## Kindgerechte Extras & Eltern-Einstellungen (⚙️)

- **Silbenfarben (Rot/Blau)** & **GROSSBUCHSTABEN** jederzeit umschaltbar
- **Rechenhilfe (Punktefeld)** ein- und ausblendbar
- **Deutsche Vorlese-Stimme** (Web Speech API) & **Sound-Effekte** (Web Audio API)
- **Vulkan-Schatzkammer**: 12 freischaltbare Vulkan-Schätze (`Lava-Stein`, `Feuer-Funke`, `Vulkan-Dino`, `Glitzer-Kristall`, `Feuerdrache`, `Spuck-Vulkan`, `Vulkan-König`, …)

## Projektstruktur

```text
lernabenteuer/
├── index.html          # Hauptseite mit animierter Vulkan-Landschaft & Maskottchen
├── styles.css          # Vulkan-Farbwelt, aufsteigende Funken, Animationen & Tablet-Layout
├── js/
│   ├── data.js         # Vulkan-Wörter (mit Silben), Sätze, Schätze & Lob-Texte
│   ├── audio.js        # Synthetisierte Sound-Effekte & deutsche Vorlesefunktion
│   ├── generators.js   # Aufgabengeneratoren für Lesen & Rechnen
│   └── app.js          # Spielsteuerung, Gipfel-Fortschritt, Funken-Konfetti & Einstellungen
└── README.md
```
