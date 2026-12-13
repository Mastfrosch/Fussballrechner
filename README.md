# Fußballrechner

Deine eigene Fußballwelt: Du trägst alle Ergebnisse selbst ein, der Rechner führt Tabellen, Pokale, Auf- und Abstieg, Ansehen und die ganze Geschichte über die Jahre. Start: `index.html` öffnen. Der Spielstand wird im Browser gespeichert (Einstellungen: als Datei sichern oder laden).

## Ligen

| Liga | Vereine | Wechsel |
| --- | --- | --- |
| Bundesliga | 20 | 3 Absteiger |
| 2. Bundesliga | 20 | 3 Auf-, 3 Absteiger |
| 3. Bundesliga | 20 | 3 Auf-, 4 Absteiger in die 4. Liga ihrer Hälfte |
| 4. Liga Nordost, 4. Liga Südwest | je 18 | 2 Aufsteiger, Absteiger je nach 3. Bundesliga |
| Regionalliga Nord, Ost, West, Süd | je 16 | Meister steigt auf, die Zweiten spielen Relegation (Nord gegen Ost, West gegen Süd) |
| Amateurliga | Sammelbecken | keine Ligaspiele; Aufsteiger wählst du im Saisonabschluss aus den Bundesländern der Regionalliga |

Die erste Saison 2026/27 startet aus der realen Platzierung (Tabellen vom Dezember 2026). RB Leipzig und zweite Mannschaften sind nicht dabei, außer SSV Jeddeloh II. Greuther Fürth heißt SpVgg Fürth.

## Spielplan und Eintragen

Es gibt keine Kalenderdaten, nur Anstoßzeiten (Fr, Sa, So; im Pokal auch Di, Mi). Unter Ligen steht neben jeder Tabelle der Spieltag in gleicher Größe. Über den Spielen steht mittig die Anstoßzeit, Topspiele golden, regionale Spiele (kurze Anreise) blau, am letzten Spieltag (alle gleichzeitig) orange. Über dem Ergebnis steht klein das Hinspiel, darunter die Entfernung in km. Ergebnisse trägst du mit Plus und Minus ein; Minus bei 0:0 leert das Ergebnis wieder. Im Pokal und im Rückspiel der Relegation steht über dem Ergebnis „n.V.“ (anklicken schaltet die Verlängerung an oder aus; das Ergebnis ist dann das nach 120 Minuten). Steht es unentschieden, steht dort „i.E.“: anklicken öffnet das Elfmeterschießen, ebenfalls mit Plus und Minus.

Intern läuft die Saison in fester Reihenfolge: Die 3. Bundesliga und die Ligen darunter starten früher, die 1. Runde im DFB-Pokal ist vor dem 1. Bundesliga-Spieltag, alle Ligen haben ihren letzten Spieltag gleichzeitig. Bei jeder Pokalrunde steht, nach welchem Bundesliga-Spieltag sie dran ist, und unter einem Spieltag, welche Pokalrunde danach kommt.

## Pokale

DFB-Pokal mit 64 Vereinen: Bundesliga und 2. Bundesliga, die besten der 3. Bundesliga und die Landespokalsieger. In der 1. Runde treffen die 32 stärksten auf die übrigen 32. Landespokale je Bundesland mit den Vereinen ab der 3. Bundesliga abwärts (Größe in den Einstellungen). Neue Runden lost du nach jeder fertigen Runde aus.

## Ansehen

Punkte je Saison nach Spielklasse, Platz, Titeln und Pokalrunden. Die letzte abgeschlossene Saison zählt voll, jede ältere 18 % weniger, nach zehn Jahren bleiben 4 % als Tradition. Zum Start zählen die realen Platzierungen seit 2000/01. Das Ansehen ändert sich erst, wenn die neue Saison startet. Es bestimmt Topspiele bei den Anstoßzeiten, Pokaltöpfe und Landespokal-Teilnehmer.

## Dateien

- `data.js`, `koordinaten.js`, `wappen/`: Vereine, Sitz, Stadion, Wappen
- `js/historie.js`, `js/start.js`: reale Platzierungen und Startaufstellung (erzeugt mit `tools/build-history.js` und `tools/build-start.js`)
- `js/config.js` … `js/game.js`: Regeln, Spielpläne, Tabellen, Pokale, Ansehen, Statistik, Speichern
- `js/ui-*.js`, `css/app.css`: Oberfläche
- `tools/test-core.js`, `tools/test-ui.js`: Prüfungen mit Node (`node tools/test-core.js 5`)
