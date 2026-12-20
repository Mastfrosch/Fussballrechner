# Fußballrechner

Deine eigene Fußballwelt: Du trägst alle Ergebnisse selbst ein, der Rechner führt Tabellen, Pokale, Auf- und Abstieg, Ansehen und die ganze Geschichte über die Jahre. Start: `index.html` öffnen. Der Spielstand wird im Browser gespeichert (Einstellungen: als Datei sichern oder laden).

## Hauptmenü und App

- Das Hauptmenü ist angelehnt an die Fußball-Manager um 2013: Hintergrund in den Farben von „Mein Verein“ (aus dem Wappen gelesen, unter Einstellungen änderbar), das Wappen groß als glänzende Plakette, das Menü als Fenster mit dunkler Titelleiste (Pfeiltasten hoch/runter wählen, Enter öffnet, Esc führt aus den Unterseiten zurück) und die Neuigkeiten auf einem Handy daneben.
- Beim Öffnen kommt das Hauptmenü: Fortsetzen (letzte Seite), Speichern & Laden, Neues Spiel, Einstellungen. Ein Klick auf „Fußballrechner“ oben links führt jederzeit zurück. Einstellungen gibt es nur im Hauptmenü: Datei sichern/laden, Farbe im Hauptmenü, Testwerkzeuge, Saisonwechsel zurücknehmen.
- Rechts im Menü steht „Neu im Rechner“: die letzten Änderungen mit Datum und Uhrzeit, „neu“ markiert alles seit dem letzten Öffnen; „Alle Änderungen“ zeigt die ganze Liste (`js/changelog.js`).
- Es gibt eine Fußballwelt. Unter „Speichern & Laden“ legst du von ihr beliebig viele Stände mit eigenem Namen ab und lädst sie später wieder (der jetzige Stand wird vor dem Laden gesichert). „Neues Spiel“ beginnt eine neue Welt und speichert die alte vorher als Stand; Mein Verein, Menüfarbe und Testwerkzeuge bleiben.
- Als App installierbar (Chrome, Edge: „Als App installieren“ im Menü oder das Symbol in der Adressleiste): eigenes Fenster, Symbol in der Taskleiste. Läuft dann auch ohne Internet; Updates kommen beim nächsten Öffnen mit Internet.
- Windows-App: `desktop/` (Electron). Eigenes Programm mit Installer (`Fussballrechner-Setup-….exe`), Symbol auf dem Desktop und im Startmenü, eigene Titelleiste (die Kopfleiste des Rechners mit den Windows-Knöpfen rechts; F11 Vollbild, Strg +/−/0 Zoom, beides wird gemerkt). Alle Dateien des Rechners sind in der App dabei, sie startet also sofort und auch ohne Internet. Fest in der .exe ist nur das Startprogramm `desktop/main.js`; die eigentliche App `desktop/shell.js` kommt wie der Rechner mit den Updates. Im Hintergrund prüft die App `files.json` auf GitHub Pages (Version und Prüfsummen, erzeugt von `tools/stamp.sh`), lädt nur geänderte Dateien und zeigt dann „Neue Version geladen“ (bei geänderter `shell.js` mit „Jetzt neu starten“). Startet eine geladene Version zweimal nicht, nimmt das Startprogramm die mitgelieferte, bis eine neuere da ist. Neu installieren muss man nur für ein neues Electron. Die Seite läuft in der App unter derselben Adresse wie im Browser; Spielstände liegen in `AppData\Roaming\Fußballrechner` und bleiben beim Deinstallieren erhalten. Bauen: `cd desktop && npm install && npm run build` (kopiert die Dateien nach `desktop/web`, braucht `makensis`).

## Ligen

| Liga | Vereine | Wechsel |
| --- | --- | --- |
| Bundesliga | 20 | 3 Absteiger |
| 2. Bundesliga | 20 | 3 Auf-, 3 Absteiger |
| 3. Bundesliga | 20 | 3 Auf-, 4 Absteiger in die 4. Liga ihrer Hälfte |
| 4. Liga Nordost, 4. Liga Südwest | je 18 | 2 Aufsteiger, Absteiger je nach 3. Bundesliga |
| Regionalliga Nord, Ost, West, Süd | je 16 | Meister steigt auf, die Zweiten spielen Relegation (Nord gegen Ost, West gegen Süd) |
| Amateurligen | Sammelbecken, je Bundesland eine (Amateurliga Bayern, Amateurliga Berlin …) | keine Ligaspiele; Aufsteiger wählst du im Saisonabschluss aus den Bundesländern der Regionalliga |

In den Tabellen steht hinter den Vereinen, was sie in der Saison davor erreicht haben: (M) Meister der Bundesliga (spielt damit Champions League, daher kein extra (CL)), (CL) (EL) (ECL) Europapokal, (P) DFB-Pokalsieger (spielt Europa League, wenn er nicht über die Liga in die Champions League kommt), (Auf) Aufsteiger, (Ab) Absteiger; erst ab der zweiten Saison, also nach einer Saison im Rechner. Im DFB-Pokal steht nur (P), im Spielplan der Ligen nichts. Fährt man im Spielplan über ein Spiel, sind die beiden Vereine in der Tabelle hervorgehoben.

Die erste Saison 2026/27 startet aus der realen Platzierung (Tabellen vom Dezember 2026). RB Leipzig und zweite Mannschaften sind nicht dabei, außer SSV Jeddeloh II. Greuther Fürth heißt SpVgg Fürth.

## Spielplan und Eintragen

Alle Tabellen mit Kopfzeile lassen sich sortieren: Klick auf den Spaltenkopf zeigt die höchsten Werte zuerst (Text A–Z), der zweite Klick die niedrigsten, der dritte wieder die normale Reihenfolge. Die Sortierung bleibt beim Eintragen und beim Blättern durch die Spieltage erhalten. Auf großen Bildschirmen wird der Inhalt in Stufen vergrößert, so weit Tabelle und Spieltag noch ohne Scrollen passen.

Es gibt keine Kalenderdaten, nur Anstoßzeiten (Fr, Sa, So; im Pokal auch Di, Mi). Unter Ligen steht neben jeder Tabelle der Spieltag in gleicher Größe. Über den Spielen steht mittig die Anstoßzeit, Topspiele golden, regionale Spiele (kurze Anreise) blau, an den letzten beiden Spieltagen (alle gleichzeitig) orange.

Vor dem Saisonstart steht die Tabelle in der Startaufstellung: in der Bundesliga oben die Europapokal-Teilnehmer (zuerst der Meister, dann CL, EL, ECL), in den anderen Ligen oben die Absteiger; unten die Aufsteiger, dazwischen nach Ansehen (in der ersten Saison alle nach Ansehen). Die Form-Spalte ist nur so breit wie fünf Spiele.

Im Spielplan steht unter jedem Verein klein sein Bundesland. Im Pokal steht außen am Namen zusätzlich der Name der Liga klein (beim Heimteam links, beim Gast rechts); im DFB-Pokal dunkelblau für den Profitopf, orange für den Amateurtopf. Im Landespokal fehlt das Bundesland (alle aus demselben Land). In den Siegerlisten steht bei Rechner-Endspielen ebenso die Liga der Saison dabei, im DFB-Pokal auch das Bundesland unter dem Namen. Beim Eintragen verschiebt sich keine Zeile: Kartenköpfe und Spielzeilen haben feste Höhen.

**Terminierung.** Die Anstoßzeiten werden wie im echten Fußball in Blöcken angesetzt: der 1.–6. Spieltag, danach je vier Spieltage; mit der Rückrunde beginnt es neu (in der Bundesliga 20.–23.). Angesetzt wird mit dem Knopf „Jetzt terminieren“ in der Spieltagsleiste: der erste Block zum Saisonstart, jeder weitere erst, wenn der Block davor fertig gespielt ist (mit der Tabelle von dann). Bis dahin steht im Spielplan „Termin noch offen“. Beim Auswürfeln (Testwerkzeug) terminiert der Rechner selbst. Die letzten beiden Spieltage sind in jeder Liga samstags alle gleichzeitig. Termine je Spieltag:

| Liga | Freitag | Samstag | Sonntag |
| --- | --- | --- | --- |
| Bundesliga | 20:30 Topspiel | 15:30 Konferenz (6), 18:30 Topspiel | 15:30 regional, 17:30 regional |
| 2. Bundesliga | 18:30 regional (2) | 13:30 Konferenz (4), 20:30 Topspiel | 13:30 Konferenz (3) |
| 3. Bundesliga | 19:00 regional | 14:00 Konferenz (5), 16:30 Topspiel | 13:30 regional, 16:30 regional, 19:30 regional |
| 4. Ligen | 19:00 regional (2) | 14:00 Konferenz (3), 17:00 Topspiel | 14:00 Konferenz (3) |
| Regionalligen | – | 14:00 Konferenz (4), 17:00 Topspiel | 14:00 Konferenz (3) |

Terminiert wird organisch und ohne Quoten, je Spieltag in dieser Reihenfolge: erst die Topspiele (das wichtigere zuerst) mit der attraktivsten Partie, dann die regionalen Termine (der späteste zuerst) mit der kürzesten Anreise, dann die Konferenz mit dem Rest. Anziehungskraft eines Vereins: Ansehen und sportlicher Erfolg (Tabellenplatz und Form beim Terminieren); zum Saisonstart zählt das Ansehen 80 %, bis zum Saisonende verschiebt es sich auf 80 % Erfolg. Am besten sind beide Vereine stark; Derbys und Spiele unter den ersten Drei zählen extra. Regional heißt kurze Anreise, möglichst gleiches Bundesland; je später der Anstoß, desto kürzer der Weg (So 19:30 nur die nächsten, etwa bis 120 km; So 13:30 auch weiter, etwa bis 300 km). Der Meister eröffnet die Saison am Freitag (ab der zweiten Saison). Grenzen: höchstens 3 Topspiele je Verein und Block (2 in Ligen mit nur einem Topspiel je Spieltag) und nie dreimal hintereinander derselbe Topspiel-Termin (zweimal Samstag, dann Freitag geht); wer an eine Grenze stößt, wird übersprungen und die nächste Partie rückt nach. In Konferenz und regional gibt es diese Grenze nicht. Der Reiter „Terminierung“ jeder Liga zeigt die Blöcke mit dem Knopf, für jeden terminierten Spieltag „Warum so terminiert?“ (links die Anziehungskraft der Vereine beim Terminieren aus Ansehen und Erfolg, rechts jedes Spiel mit Balken für Anziehung und Anreise samt Rang am Spieltag und dem Grund: attraktivste Partie, kürzeste Anreise, Termin fehlte noch, Verteilung, Eröffnungsspiel), alle Ansetzungsregeln der Liga im Detail, wie oft jeder Verein auf welchem Termin gespielt hat und wann. Über dem Ergebnis steht klein das Hinspiel, darunter die Entfernung in km. Ergebnisse trägst du mit Plus und Minus ein; Minus bei einem offenen Spiel trägt direkt 0:0 ein, Minus bei 0:0 leert das Ergebnis wieder. „Spieltag leeren“ rechts in der Spieltagsleiste löscht alle Ergebnisse des Spieltags. Im Pokal und im Rückspiel der Relegation steht über dem Ergebnis „n.V.“ (anklicken schaltet die Verlängerung an oder aus; das Ergebnis ist dann das nach 120 Minuten). Steht es unentschieden, steht dort „i.E.“: anklicken öffnet das Elfmeterschießen, ebenfalls mit Plus und Minus.

Intern läuft die Saison in fester Reihenfolge: Die 3. Bundesliga und die Ligen darunter starten früher, die 1. Runde im DFB-Pokal ist vor dem 1. Bundesliga-Spieltag, alle Ligen haben ihren letzten Spieltag gleichzeitig. Bei jeder Pokalrunde steht, nach welchem Bundesliga-Spieltag sie dran ist, und unter einem Spieltag, welche Pokalrunde danach kommt.

## Startseite

Die Startseite besteht aus Kacheln: Saison (Kennzahlen), Ligen (Top 3 jeder Liga, die ganze Zeile leicht eingefärbt: der Bundesliga-Meister golden, sonst Aufsteiger grün und Relegation orange), Chronik (füllt die Höhe neben den Kacheln links, die Liste scrollt innen), DFB-Pokal (Runde mit Fortschritt; breit alle Teilnehmer getrennt nach Profi- und Amateurtopf, die Ausgeschiedenen grau, beim Überfahren Runde, Ergebnis und Gegner; am Ende der Pokalsieger), Ansehen (Top 15 bis Top 50 mit Pfeil für gewonnene oder verlorene Plätze), Ruhmeshalle (die Vereine mit den meisten Titeln aus Rechner und echter Geschichte: Meister = Deutsche Meister seit 1903 mit Bundesliga und DDR-Meister, Pokal = DFB- und FDGB-Pokal, Landespokale zählen nur bei Gleichstand) sowie zum Hinzufügen Landespokale (Übersicht), Tabelle einer Liga, Spieltag einer Liga, ein einzelner Landespokal und eine Notiz (freier Text). Die Startseite ist ein freies Raster (12 Spalten, Zeilen zu 8 px): Jede Kachel lässt sich an beliebiger Stelle packen und hinziehen, wohin man will. Landet sie auf einer anderen, nimmt sie deren Platz ein und die andere rutscht darunter; auf freier Fläche bleibt sie genau dort. Die Ecke unten rechts ändert Breite und Höhe (Doppelklick: Höhe wieder automatisch). Mit fester Höhe zeigt eine Kachel so viel, wie hineinpasst (Ansehen und Ruhmeshalle weniger Zeilen, Ligen kompakter, Kennzahlen als schmale Zeile, Pokal ohne Wappen); was dann noch übersteht, scrollt innen. Legt man eine Kachel in eine Lücke, die schmaler ist als die Kachel (mindestens ¼), wird sie so breit wie die Lücke. Rechtsklick auf den Hintergrund öffnet ein Menü zum Hinzufügen an genau dieser Stelle; Rechtsklick auf eine Kachel: Breite (¼, ⅓, ½, ⅔, ganz), Höhe automatisch, Liga oder Bundesland wechseln, Entfernen; dazu „Startseite zurücksetzen“. Jede Kachel zeigt je nach Breite mehr oder weniger. Die Anordnung gehört zum Spielstand (`settings.start = { v: 2, items }`, `js/ui-start.js`).

## Spielrunde

Unter „Spielrunde“ steht alles, was gerade dran ist, auf einer Seite: die Spieltage aller Ligen, die in dieser Runde gespielt werden, dazu Pokalrunden und Relegation. Du trägst dort direkt ein, simulierst einzelne Ligen oder Pokale oder alle offenen Spiele der Runde und lost alle fälligen Pokalrunden mit einem Klick aus („Auslosen und alles simulieren“ macht beides). Mit „Vorherige“/„Nächste“ oder den Pfeiltasten ← → blätterst du durch die Saison, die Auswahlliste zeigt jede Runde mit ✓, wenn sie fertig ist. Die Startseite führt mit „Zur Spielrunde“ immer zur ersten Runde mit offenen Spielen.

## Mein Verein

Auf jeder Vereinsseite kannst du einen Verein als deinen merken (☆). Er steht dann auf der Startseite mit Platz, Form, letztem und nächstem Spiel („Eintragen“ führt in die passende Spielrunde) und ist in Tabellen und Spielen farbig hervorgehoben.

## Saisonwechsel

Der Saisonabschluss ist ein eigener Reiter neben Ansehen; er ist hervorgehoben, sobald alle Spiele gespielt sind.

Sind alle Spiele gespielt, zeigt der Saisonabschluss Meister, Auf- und Absteiger und wie sich das Ansehen ändert. Die Aufsteiger aus den Amateurligen wählst du selbst oder füllst die freien Plätze nach Ansehen auf („In die neue Saison“ in der Kopfleiste fragt danach). In der neuen Saison stehen Auf- und Absteiger mit einem kleinen ▲ oder ▼ in der Tabelle. Solange in der neuen Saison noch nichts eingetragen ist, lässt sich der Saisonwechsel zurücknehmen (Startseite oder Einstellungen im Hauptmenü).

## Sicherungen

Der Spielstand liegt im Browser (IndexedDB, gepackt) und wird laufend gespeichert. Von Hand gespeicherte Stände bleiben, bis du sie löschst. Zusätzlich legt der Rechner automatische Sicherungen an: vor jedem Saisonstart, vor „Alle Spiele simulieren“, vor dem Laden eines Stands oder einer Datei und einmal am Tag beim Öffnen; die neuesten 10 bleiben. Beides steht im Hauptmenü unter „Speichern & Laden“ (Laden, Herunterladen, gespeicherte auch Löschen).

## Pokale

Bei entschiedenen Pokalspielen ist der Verlierer leicht ausgegraut.

DFB-Pokal mit 64 Vereinen: die 40 aus Bundesliga und 2. Bundesliga, die besten 8 der 3. Bundesliga und die 16 Landespokalsieger (keine zweiten Startplätze; ist ein Sieger schon dabei, rückt der Finalist nach). In der 1. Runde treffen die 32 stärksten auf die übrigen 32: Im Amateurtopf sind die 16 Landespokalsieger und die 16 besten „Amateure“ über die Liga. Bis zum Halbfinale werden die Amateure (Amateurtopf) zuerst gelost, möglichst gegen einen Profi, und haben immer Heimrecht; Amateur gegen Amateur oder Profi gegen Profi: Zufall. Das Finale ist neutral (beim Datum steht „Neutral“) und zählt in der Bilanz weder als Heim- noch als Auswärtsspiel. In den Landespokalen hat immer die niedrigere Liga Heimrecht (Amateure, dann Regionalliga, 4. Liga …), auch im Finale; bei gleicher Liga das Los. Ist das Halbfinale gespielt, steht das Finale automatisch fest (solange im Finale nichts eingetragen ist, lässt sich das Halbfinale noch ändern). Anstoßzeiten im DFB-Pokal: 1. Runde Fr 18:00 6× regional, Sa 13:30 8× und Sa 16:30 8× Konferenz, Sa 20:30 2× Topspiel, So 14:00 8× Konferenz; 2. Runde Di und Mi je 6× 18:00 Konferenz und 2× 20:30 Topspiel; Achtelfinale Di und Mi je 2× 18:00 und 2× 20:30 Topspiel; Viertelfinale Di 20:00 2×, Mi 20:30 2×; Halbfinale Di und Mi 20:30; Finale Sa 20:45. Topspiele: bei mehreren abwechselnd die ausgeglichenste starke Paarung (Ansehen im Schnitt, abgewertet mit der Wurzel aus schwächer durch stärker) und die Paarung mit dem meisten Ansehen, damit Bayern kommen kann, aber nicht immer; bei nur einem Topspiel beides je zur Hälfte. Regional die mit der kürzesten Anreise. Landespokale: dieselben Muster auf die Zahl der Spiele umgerechnet, 1. Runde am Wochenende (bei bis zu 8 Spielen alle gleichzeitig Sa 16:30, nur das Topspiel Sa 20:30), danach unter der Woche, Finale am Samstag. Unter dem Vereinsnamen steht im DFB-Pokal das Bundesland und darunter die Liga (dunkelblau Profitopf, orange Amateurtopf), im Landespokal nur die Liga; ebenso in den Siegerlisten. Jeder Pokal hat einen Reiter „Terminierung“: Termine je Runde, Regeln und „Warum so terminiert?“ je Runde (Ansehen, Ausgeglichenheit, Anreise mit Rang, Grund). Wird das Finale automatisch gelost, springt die Seite dorthin. Beim Laden prüft der Rechner das Heimrecht aller offenen Pokalspiele und dreht falsche um. Im Pokal schaltest du wie bei den Spieltagen zwischen den Runden um (‹ Auswahl ›). In der Chronik ist ein Sieg gegen einen Verein aus einer höheren Liga eine Überraschung, ein Sieg gegen einen mit mindestens 5.000 Ansehen mehr eine Sensation. Landespokale je Bundesland mit den Vereinen ab der 3. Bundesliga abwärts. Neue Runden lost du nach jeder fertigen Runde aus, einzeln beim Pokal oder alle auf einmal in der Spielrunde.

## Ansehen

Ansehen ist Vereinserfolg. Jede Saison bringt Punkte für den Ligaplatz, dazu Europapokal, Pokalrunden und Titel. Aus der echten Geschichte zählen nur Ligaplätze (ab 2000/01) und Titel; Europapokal, DFB-Pokal-Runden und Landespokal-Runden gibt es erst aus Saisons im Rechner.

Die Seite Ansehen hat zwei Reiter. „Rangliste“: Platz mit Pfeil und Zahl für gewonnene oder verlorene Plätze gegenüber dem Stand vor einem Jahr (auch in der ersten Saison, verglichen mit der echten Vorsaison), Verein mit Bundesland darunter, Liga, das Ansehen aufgeteilt in Ligaplätze, Europapokal, DFB-Pokal, Landespokal und Titel, dazu die Änderung der Punkte. „So entsteht das Ansehen“: einfach erklärt mit Bildern aus den echten Zahlen (Zusammensetzung eines Vereins, Punkte je Ligahöhe, Pokalrunden, Gewicht nach Alter, Beispielrechnung).

- Ligaplatz nach Zonen, gleichmäßig innerhalb der Zone: Bundesliga Europapokalplätze 1–6 von 420 bis 360, Mittelfeld 336 bis 300, Abstieg ab 270; 2. Liga Mittelfeld 200 bis 174; 3. Liga 112 bis 86; 4. Liga 38 bis 28; Regionalliga 19 bis 14,4; real Ligahöhe 6 von 8 bis 6,5; Amateurliga im Rechner 6. Aufstiegsplätze liegen 15 % über dem Mittelfeld (2. Liga 230 bis 242), Abstiegsplätze 10 % darunter. Der Letzte einer Liga hat immer mehr als der Meister der Liga darunter. Im Rechner zählen die tatsächlichen Auf- und Absteiger, real feste Zonen je Ligahöhe.
- Meistertitel 180. Europapokal: Champions League 175, Europa League 130, Conference League 90. Im Rechner: 1–4 Champions League, 5–6 Europa League, 7 Conference League; der DFB-Pokalsieger spielt Europa League (steht er schon auf 1–6, spielt der 7. Europa League und der 8. Conference League). Aus der echten Geschichte gibt es keine Europapokal-Punkte.
- DFB-Pokal nach erreichter Runde: 40, 60, 80, 110, 140, Finale 170, Sieg 50 extra. Landespokal: Achtelfinale 2, Viertelfinale 5, Halbfinale 10, Finale 15, Sieg 10 extra.
- Gewicht: die letzten 5 Saisons zählen doppelt, die Saisons 6 bis 10 mal 1,5, die Saisons 11 bis 20 einfach; danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr behalten Saisons bis zur 3. Liga (Ligahöhe 1–3) und DFB-Pokal-Endspiele den Grundwert 0,25, alles andere zählt 0. Titel verblassen langsamer: nach 20 Jahren jedes Jahr 0,02 weniger, ab dem 50. Jahr bleiben 0,4.
- Real zählen außerdem alle Deutschen Meister seit 1903 und DDR-Meister 1950–1991 (vor 2000/01 auch als 1. Platz der Bundesliga) sowie die Titel: jeder DFB-Pokalsieg seit 1935, den Tschammerpokal eingeschlossen, jeder FDGB-Pokalsieg und jeder Landespokalsieg. Zweitvertretungen geben dem Verein keinen Titel.
- Das Ansehen zeigt, wie sich die Vereine entwickeln. Es ändert sich erst, wenn die neue Saison startet. Es bestimmt Topspiele bei den Anstoßzeiten, Pokaltöpfe und Landespokal-Teilnehmer. Beim Simulieren spielt es keine Rolle: Die Testergebnisse sind reiner Zufall.

Die reale Ligahistorie (Platz und Ligahöhe ab 2000/01, real bis 2007/08 Regionalliga = Ebene 3) steht auf jeder Vereinsseite unter den Saisons im Rechner. Der Platz ist farbig wie in der Tabelle: Aufstieg, Meister und Champions League grün, Europa League blau, Conference League lila, Relegation orange, Abstieg rot.

## Reale Historie

- DFB-Pokal → Siegerliste: alle Endspiele, oben die aus dem Rechner, 1949–1991 der FDGB-Pokal daneben.
- Bundesliga → Meister & Historie: alle Bundesliga-Meister und die Deutschen Meister vor der Bundesliga.
- Vereine, die es im Rechner nicht gibt, stehen ohne Wappen da. Historische Namen zeigen das Wappen des heutigen Vereins (z. B. VfB Leipzig → 1. FC Lokomotive Leipzig, Hertha BSC Amateure → Hertha BSC).
- Landespokale: keine Siegerliste, aber jeder Verein im Rechner hat seine realen Titel (Vereinsseite, Titelsammler im Archiv).

## Dateien

- `data.js`, `koordinaten.js`, `wappen/`: Vereine, Sitz, Stadion, Wappen
- `js/historie.js`, `js/start.js`: reale Platzierungen und Startaufstellung (erzeugt mit `tools/build-history.js` und `tools/build-start.js`)
- `js/titel.js`: reale Endspiele und Titel (erzeugt mit `tools/build-titles.js` aus `tools/landespokal-real.js`, `tools/meister-real.json` und `tools/ddr-meister-real.json`)
- `js/config.js` … `js/game.js`: Regeln, Spielpläne, Tabellen, Pokale, Ansehen, Statistik, Speichern
- `js/ui-*.js`, `css/app.css`: Oberfläche (`js/ui-runde.js`: Spielrunde, `js/ui-menu.js`: Hauptmenü, Speichern & Laden, Einstellungen, `js/changelog.js`: Neuigkeiten)
- `manifest.webmanifest`, `sw.js`, `icon-*.png`: Installation als App und Nutzung ohne Internet
- `tools/test-core.js`, `tools/test-ui.js`: Prüfungen mit Node (`node tools/test-core.js 5`)
