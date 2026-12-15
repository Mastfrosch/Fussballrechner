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

## Spielrunde

Unter „Spielrunde“ steht alles, was gerade dran ist, auf einer Seite: die Spieltage aller Ligen, die in dieser Runde gespielt werden, dazu Pokalrunden und Relegation. Du trägst dort direkt ein, simulierst einzelne Ligen oder Pokale oder alle offenen Spiele der Runde und lost alle fälligen Pokalrunden mit einem Klick aus („Auslosen und alles simulieren“ macht beides). Mit „Vorherige“/„Nächste“ oder den Pfeiltasten ← → blätterst du durch die Saison, die Auswahlliste zeigt jede Runde mit ✓, wenn sie fertig ist. Die Startseite führt mit „Zur Spielrunde“ immer zur ersten Runde mit offenen Spielen.

## Mein Verein

Auf jeder Vereinsseite kannst du einen Verein als deinen merken (☆). Er steht dann oben rechts auf der Startseite mit Platz, Form, letztem und nächstem Spiel („Eintragen“ führt in die passende Spielrunde) und ist in Tabellen und Spielen farbig hervorgehoben.

## Saisonwechsel

Sind alle Spiele gespielt, zeigt der Saisonabschluss Meister, Auf- und Absteiger und wie sich das Ansehen ändert. Die Aufsteiger aus der Amateurliga wählst du selbst oder füllst die freien Plätze nach Ansehen auf („In die neue Saison“ in der Kopfleiste fragt danach). In der neuen Saison stehen Auf- und Absteiger mit einem kleinen ▲ oder ▼ in der Tabelle. Solange in der neuen Saison noch nichts eingetragen ist, lässt sich der Saisonwechsel zurücknehmen (Startseite oder Einstellungen).

## Sicherungen

Der Spielstand liegt im Browser (IndexedDB, gepackt). Zusätzlich legt der Rechner Sicherungen im Browser an: vor jedem Saisonstart, vor „Alle Spiele simulieren“, vor dem Laden einer Datei oder dem Löschen und einmal am Tag beim Öffnen. Die neuesten 10 stehen unter Einstellungen zum Wiederherstellen oder Herunterladen. Abgeschlossene Saisons werden intern zwischengespeichert, damit der Rechner auch nach vielen Jahren schnell bleibt.

## Pokale

DFB-Pokal mit 64 Vereinen: Bundesliga und 2. Bundesliga, die besten der 3. Bundesliga und die Landespokalsieger. In der 1. Runde treffen die 32 stärksten auf die übrigen 32. Landespokale je Bundesland mit den Vereinen ab der 3. Bundesliga abwärts (Größe in den Einstellungen). Neue Runden lost du nach jeder fertigen Runde aus, einzeln beim Pokal oder alle auf einmal in der Spielrunde.

## Ansehen

Jede Saison bringt Punkte nach Ligahöhe und Platz, real ab 2000/01 und jede Saison im Rechner: Ligahöhe 1 von 100 (Meister) bis 51 (Letzter), 2 von 50 bis 31, 3 von 30 bis 19, 4 von 18 bis 12, 5 von 11 bis 8, 6 von 7 bis 5; Amateurliga im Rechner 6. Der Letzte einer Liga hat immer mehr als der Meister der Liga darunter. Im Rechner zählen dazu Pokalrunden (DFB-Pokal bis 16, Landespokal bis 3). Die letzten 5 Saisons zählen doppelt, die Saisons 6 bis 10 mal 1,5, die Saisons 11 bis 20 einfach; danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr behalten Saisons bis zur 3. Liga (Ligahöhe 1–3) DFB-Pokal-Finale/-Sieg und Landespokal-Sieg den Grundwert 0,25, alles andere zählt 0. Das Ansehen ändert sich erst, wenn die neue Saison startet. Es bestimmt Topspiele bei den Anstoßzeiten, Pokaltöpfe und Landespokal-Teilnehmer.

Die reale Ligahistorie (Platz und Ligahöhe ab 2000/01, real bis 2007/08 Regionalliga = Ebene 3) steht auf jeder Vereinsseite unter den Saisons im Rechner.

Reale Titel zählen mit demselben Altersgewicht: jedes DFB-Pokal-Endspiel seit 1935, den Tschammerpokal eingeschlossen (Finale 12, Sieg 16), der FDGB-Pokal der DDR genauso, jeder Landespokalsieg (3) und jede Deutsche Meisterschaft vor 2000/01 wie ein 1. Platz in der Bundesliga (100). Zweitvertretungen geben dem Verein keinen Titel.

## Reale Historie

- DFB-Pokal → Siegerliste: alle Endspiele, oben die aus dem Rechner, 1949–1991 der FDGB-Pokal daneben.
- Bundesliga → Meister & Historie: alle Bundesliga-Meister und die Deutschen Meister vor der Bundesliga.
- Vereine, die es im Rechner nicht gibt, stehen ohne Wappen da. Historische Namen zeigen das Wappen des heutigen Vereins (z. B. VfB Leipzig → 1. FC Lokomotive Leipzig, Hertha BSC Amateure → Hertha BSC).
- Landespokale: keine Siegerliste, aber jeder Verein im Rechner hat seine realen Titel (Vereinsseite, Titelsammler im Archiv).

## Dateien

- `data.js`, `koordinaten.js`, `wappen/`: Vereine, Sitz, Stadion, Wappen
- `js/historie.js`, `js/start.js`: reale Platzierungen und Startaufstellung (erzeugt mit `tools/build-history.js` und `tools/build-start.js`)
- `js/titel.js`: reale Endspiele und Titel (erzeugt mit `tools/build-titles.js` aus `tools/landespokal-real.js` und `tools/meister-real.json`)
- `js/config.js` … `js/game.js`: Regeln, Spielpläne, Tabellen, Pokale, Ansehen, Statistik, Speichern
- `js/ui-*.js`, `css/app.css`: Oberfläche (`js/ui-runde.js`: Spielrunde)
- `tools/test-core.js`, `tools/test-ui.js`: Prüfungen mit Node (`node tools/test-core.js 5`)
