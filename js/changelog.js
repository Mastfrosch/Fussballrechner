/* Fußballrechner – Neuigkeiten fürs Hauptmenü, neueste oben.
   Bei jeder Änderung oben einen Eintrag ergänzen: d = Datum, t = Uhrzeit, titel (optional), punkte = kurz und knapp. */
(function (FR) {
  'use strict';
  FR.CHANGELOG = [
    { d: '2027-01-02', t: '08:10', titel: 'Sicherung als Datei, Saisonrückblick, Ewige Tabelle nach Zeitraum', punkte: [
      'Sicherung als Datei: Die Windows-App legt bei jedem Saisonwechsel automatisch eine Datei in „Dokumente\\Fußballrechner“ ab, die erste gleich nach dem Neustart; Knöpfe dazu unter „Speichern & Laden“',
      'Archiv: Ein Klick auf eine Saison zeigt zuerst den Rückblick auf einer Seite: Meister, Auf- und Absteiger, Europapokal, Pokalsieger, Überraschungen, höchste Siege, Gewinner und Verlierer beim Ansehen',
      'Ewige Tabelle: umschaltbar auf die letzten 10 oder 5 Saisons; daneben steht der Platz über alle Saisons'
    ] },
    { d: '2027-01-01', t: '23:40', titel: 'Erst wählen, dann neue Saison', punkte: [
      '„In die neue Saison“ oben bleibt grau, bis im Saisonabschluss alle Aufsteiger aus den Amateurligen gewählt sind'
    ] },
    { d: '2027-01-01', t: '22:33', titel: '„Schon entschieden“ verbessert', punkte: [
      'Es stehen auch Vereine da, deren Platz sicher ist, bei denen aber noch offen ist, ob er zum Abstieg oder zur Relegation reicht, zum Beispiel „11. Heimstetten, je nach Relegation“',
      'Die möglichen Plätze sind jetzt immer genau; bisher waren es bei vielen offenen Spielen manchmal ein oder zwei zu viel',
      'In Regionalliga und Oberliga steht der Spieltag jetzt bei jedem dabei, beim Aufstieg über die Relegation der Gegner'
    ] },
    { d: '2027-01-01', t: '21:38', titel: '„Rest auffüllen“ ist weg', punkte: [
      'Die Aufsteiger aus den Amateurligen wählst du alle selbst, der Rechner füllt nichts mehr auf'
    ] },
    { d: '2027-01-01', t: '21:14', titel: 'Oberligen: neue Anstoßzeiten', punkte: [
      'Alles am Samstag: ein regionales Spiel um 12:30 Uhr, vier Spiele in der Konferenz um 14:00 Uhr, das Topspiel um 16:00 Uhr',
      'Gilt schon für diese Saison; was in der Oberliga Nord schon terminiert war, ist neu angesetzt'
    ] },
    { d: '2027-01-01', t: '20:44', titel: 'Aufsteiger aus den Amateurligen frei wählen', punkte: [
      'Im Saisonabschluss gibt es keine Begrenzung je Bundesland mehr: Du kannst alle Plätze einer Oberliga mit Vereinen aus demselben Land besetzen'
    ] },
    { d: '2027-01-01', t: '20:39', titel: 'Acht Oberligen mit je 12 Vereinen', punkte: [
      'Jede Regionalliga hat jetzt zwei Oberligen: Nord und Niedersachsen, Ost Staffel Nord und Ost Staffel Süd, Nordrhein-Westfalen und Südwest, Bayern und Baden-Württemberg',
      'Schon in der laufenden Saison: Die 56 Oberligisten bleiben und spielen in der Oberliga ihres Bundeslands, die 40 freien Plätze besetzt du selbst mit Amateurvereinen. Beim Öffnen kommt dafür eine eigene Seite, umgestellt wird erst danach (auch wenn der Rechner kurz vorher schon von selbst umgestellt hatte)',
      'Je Oberliga ein fester Aufsteiger und ein fester Absteiger, der Rest je nachdem, wie viele von oben kommen',
      'Ist die Zahl der Aufsteiger ungerade, spielen die beiden Zweiten in Hin- und Rückspiel Relegation (neuer Reiter in der Oberliga)',
      'Je Spieltag drei Spiele am Samstag (eins davon das Topspiel) und drei am Sonntag',
      'In den Pokalen dieser Saison stehen überall die neuen Liganamen, auch in den schon gespielten Runden'
    ] },
    { d: '2027-01-01', t: '19:59', titel: 'Wappen im Spielplan nicht mehr anklickbar', punkte: [
      'Wo du Ergebnisse einträgst, führt das Wappen neben Plus und Minus nicht mehr zum Verein. Der Name führt weiter hin, sonst überall auch das Wappen'
    ] },
    { d: '2027-01-01', t: '17:14', titel: '„Schon entschieden“: mögliche Plätze immer sichtbar', punkte: [
      'Solange ein Platz rechnerisch noch möglich ist, steht er da (zum Beispiel „18–20“), auch in einem schmaleren Fenster'
    ] },
    { d: '2027-01-01', t: '15:44', titel: 'Echte Pokalsiege mit denselben Punkten', punkte: [
      'Echte Titel zählen beim Ansehen jetzt so viel wie im Rechner: DFB-Pokal (und FDGB-Pokal) 150, Landespokal 15, Meister wie bisher 180. Je älter, desto weniger'
    ] },
    { d: '2027-01-01', t: '15:34', titel: 'Landespokale mit 64 oder 32 Vereinen, neue Pokalpunkte', punkte: [
      'Ab der nächsten Saison: Bayern, Baden-Württemberg, Hessen, Niedersachsen, Nordrhein-Westfalen und Rheinland-Pfalz spielen mit 64 Vereinen (16 gelost), alle anderen Länder mit 32 (8 gelost)',
      'Zuerst sind alle aus einer Liga dabei, dann geht es nach Ansehen. Kommen viele über die Liga, wird weniger gelost. Die laufende Saison bleibt, wie sie ist',
      'DFL-Pokal: 30, 35, 45, 75, 95, 130, 170, Sieg +80',
      'DFB-Pokal: 50, 70, 90, 150, 180, 250, Sieg +150',
      'Landespokal: 4, 8, 12, 16, 20, 35, Sieg +15',
      'Die neuen Punkte gelten für alle Saisons im Rechner, das Ansehen ist schon neu gerechnet'
    ] },
    { d: '2026-12-31', t: '22:58', titel: 'Überraschungen je Saison', punkte: [
      'DFB-Pokal und DFL-Pokal → Überraschungen: rechts alle aus der gewählten Saison, mit den Pfeilen blätterst du in die vergangenen'
    ] },
    { d: '2026-12-31', t: '22:54', titel: '„Schon entschieden“ mit Plätzen', punkte: [
      'Vor jedem Verein steht sein Platz, sobald er sicher ist (zum Beispiel „18.“ beim Abstieg)',
      'Ist der genaue Platz noch offen, stehen grau die Plätze da, die noch möglich sind (zum Beispiel „18–20“)'
    ] },
    { d: '2026-12-31', t: '22:51', titel: 'Überraschungen als eigener Reiter', punkte: [
      'DFB-Pokal und DFL-Pokal haben einen Reiter „Überraschungen“ mit den Top 15; bei den Rekorden sind sie wieder raus',
      'Wechselst du oben den Pokal, bleibst du jetzt auch bei „Rekorde“ im gleichen Reiter'
    ] },
    { d: '2026-12-31', t: '22:47', titel: 'Pokalüberraschungen, Bundesländer im Wandel, Lieblingsgegner', punkte: [
      'Pokale → Rekorde (und Archiv → Rekorde): die größten Überraschungen und wer es am häufigsten schafft. Es zählen die Ligen dazwischen und das Ansehen',
      'Bundesländer → Im Wandel: Liniendiagramm, wie viele Vereine jedes Land seit 2000/01 in den oberen Ligen hatte; ein Klick auf ein Land hebt es hervor',
      'Vereinsseite → Bilanz: Lieblingsgegner und Angstgegner',
      '„Schon entschieden“ in der Bundesliga auch mit Europa League und Conference League. Der DFB-Pokal zählt mit: Der Sieger spielt Europa League, und ist er schon über die Liga dabei, rückt der nächste Platz nach'
    ] },
    { d: '2026-12-31', t: '22:26', titel: 'Ansehen: neue Punkte im DFL-Pokal', punkte: [
      '1. Runde 20, 2. Runde 30, 3. Runde 40, Achtelfinale 70, Viertelfinale 90, Halbfinale 120, Finale 160, für den Sieg 35 dazu (zusammen 195)',
      'Gilt sofort für alle Vereine und alle Saisons, auch die schon gespielten'
    ] },
    { d: '2026-12-31', t: '22:22', titel: 'Schon entschieden, Herbstmeister, Werdegänge', punkte: [
      'Unter Tabelle und Spieltag steht „Schon entschieden“: wer rechnerisch sicher Meister ist, in der Champions League spielt, auf- oder absteigt, und seit welchem Spieltag. Alles passt weiter auf eine Seite',
      'Hin-/Rückrunde: rechts die Herbstmeister aller Saisons und auf welchem Platz sie am Ende standen',
      'Archiv → Werdegänge: größte Aufstiege, tiefste Abstürze, wer am häufigsten auf- und abgestiegen ist und wer am längsten ununterbrochen in einer Liga spielt'
    ] },
    { d: '2026-12-31', t: '20:10', titel: 'Je vier Wechsel zwischen 3. und 4. Bundesliga', punkte: [
      '3. Bundesliga: 4 Absteiger (statt 3)',
      '4. Bundesliga: 4 Aufsteiger (statt 3)',
      'Gilt ab der laufenden Saison mit der 4. Bundesliga; schon abgeschlossene Saisons bleiben, wie sie sind'
    ] },
    { d: '2026-12-31', t: '07:25', titel: 'Oberliga: drei Spiele samstags, drei sonntags', punkte: [
      'Konferenz in den Oberligen: 3 Spiele am Samstag um 14:00 Uhr und 3 am Sonntag um 14:00 Uhr, dazu das Topspiel am Samstag um 17:00 Uhr',
      'Schon terminierte Spieltage sind umgestellt, Paarungen und Ergebnisse bleiben gleich'
    ] },
    { d: '2026-12-31', t: '07:13', titel: 'Regionalliga und Oberliga: Abstiegsplätze nach jetzigem Stand', punkte: [
      'Die gelben Plätze („gefährdet“) sind weg. Rot sind einfach so viele Plätze, wie es nach dem jetzigen Stand der Liga darüber sind, und es ändert sich mit jedem Ergebnis',
      'Ebenso in der Oberliga oben: Die Aufstiegsplätze stehen nach jetzigem Stand grün da, „Aufstieg möglich“ gibt es nicht mehr',
      'In der Übergangssaison richtet sich die Regionalliga genauso nach den beiden 4. Ligen'
    ] },
    { d: '2026-12-31', t: '06:49', titel: 'Jahr im Rechner', punkte: [
      'Oben neben der Saison steht, das wievielte Jahr im Rechner sie ist, zum Beispiel „Jahr 9“. Wer in den Jahren zurückgeht, sieht das Jahr der gewählten Saison'
    ] },
    { d: '2026-12-31', t: '03:44', titel: '4. Ligen als Vorgeschichte der 4. Bundesliga', punkte: [
      'Wer bei der 4. Bundesliga ist und in den Jahren zurückgeht, sieht dort beide 4. Ligen auf einer Seite: Tabellen und Spieltage nebeneinander, in allen Reitern',
      'Vor in die Jahre mit der 4. Bundesliga geht es ohne Umweg zurück zu ihr',
      '4. Bundesliga → Meister & Historie: darunter die Meister der 4. Liga Nordost und Südwest',
      'Rekorde, Statistik, Titel und Ewige Tabelle führt jede der drei Ligen für sich',
      'Ansehen: In den Jahren davor lassen sich auch beide 4. Ligen zusammen auswählen'
    ] },
    { d: '2026-12-30', t: '23:49', titel: 'Übergangssaison: jeder in seiner Region', punkte: [
      'Die Absteiger der 4. Ligen spielen alle in der Regionalliga ihrer Region, niemand muss mehr in die Nachbarregion',
      'Aus einer Regionalliga steigen dafür so viele in die neue Oberliga ab, wie von oben kommen (einer weniger, weil der Meister aufsteigt); nur in diesem einen Jahr',
      'Den Rest jeder Oberliga füllst du mit Amateurvereinen, zusammen weiterhin 40',
      'Wie in den 4. Ligen gibt es in diesem Jahr auch in den Regionalligen keinen Abzug beim Ansehen für den Abstieg'
    ] },
    { d: '2026-12-30', t: '23:43', titel: 'Weniger unter der Tabelle', punkte: [
      'Unter den Tabellen der Regional- und Oberligen steht nicht mehr, wer gerade aus der Liga darüber käme'
    ] },
    { d: '2026-12-30', t: '23:33', titel: 'Ansehen: Abstände zwischen den Ligen', punkte: [
      'Gilt ab der ersten Saison mit der 4. Bundesliga, alles davor behält seine Punkte',
      'Bundesliga bringt mehr: Meister 450 statt 420, Letzter 289 statt 262',
      '2., 3. und 4. Bundesliga liegen nah beieinander, zur Regionalliga und von dort zur Oberliga ist der Abstand größer',
      'Regionalliga: Meister 38, Mittelfeld 33 bis 27. Oberliga: Meister 13, Mittelfeld 11,5 bis 8',
      'Die Pokale gehen mit: DFB- und DFL-Pokal bringen ab dem Achtelfinale mehr (Sieger 300 und 180), die Landespokale ab dem Viertelfinale (Sieger 45), der Europapokal ebenfalls',
      'Alle Werte stehen unter Ansehen → So entsteht das Ansehen; dort sind die Beschriftungen der Titel jetzt kürzer'
    ] },
    { d: '2026-12-30', t: '23:10', titel: 'Vier neue Oberligen', punkte: [
      'Zusammen mit der 4. Bundesliga starten die Oberliga Nord, Ost, West und Süd mit je 14 Vereinen, je eine unter jeder Regionalliga',
      'Die Regionalligen behalten 16 Vereine: 1 Aufsteiger, 2 Absteiger in die Oberliga; kommen aus der 4. Bundesliga 3 oder 4 Vereine in dieselbe Region, steigen 3 oder 4 ab',
      'Oberliga: 1 Aufsteiger und 2 Absteiger; kommt von oben nur einer oder keiner, steigen 2 oder 3 auf. Die Amateurvereine, die du auswählst, rücken jetzt in die Oberliga nach',
      'Übergangssaison: Aus jeder Regionalliga gehen die letzten 4 in die neue Oberliga, dazu wählst du je 10 Amateurvereine (oder „Rest auffüllen“)',
      'Oberligen haben alles, was die anderen Ligen haben: Tabelle, Termine, Karte, Rekorde, Startseite, Bundesländer, Verlauf',
      'Ansehen in der Oberliga: Meister 16, Mittelfeld 14 bis 10, Absteiger 9'
    ] },
    { d: '2026-12-30', t: '16:17', titel: 'Alles nachgeprüft', punkte: [
      'Wechsel zur 4. Bundesliga, Pokale und Ansehen mit mehreren Spielständen durchgerechnet; nur ein Schreibfehler unter der Regionalliga-Tabelle war zu korrigieren'
    ] },
    { d: '2026-12-30', t: '08:38', titel: 'Amateure auch in der Übergangssaison', punkte: [
      'Auch beim Wechsel zur 4. Bundesliga steigt in jede Regionalliga ein Amateurverein auf, weiter mit höchstens 4 Absteigern'
    ] },
    { d: '2026-12-30', t: '08:27', titel: 'Die 4. Bundesliga kommt', punkte: [
      'Deine laufende Saison endet ganz normal. Die nächste ist die Übergangssaison, danach startet die eingleisige 4. Bundesliga mit 20 Vereinen (3 Auf-, 4 Absteiger); aus der 3. Bundesliga steigen dann 3 ab',
      'Übergangssaison: Platz 1–2 der 4. Ligen steigt auf, Platz 3–8 kommt in die 4. Bundesliga, ab Platz 9 geht es in die Regionalliga; die vier Regionalliga-Meister steigen direkt auf, ohne Relegation',
      'Nie mehr als 4 Absteiger je Regionalliga, auch in der Übergangssaison: Kämen zu viele Vereine in dieselbe, spielen einzelne in der Nachbarregion',
      'Regionalligen danach mit 18 Vereinen: 1 Aufsteiger, 2 bis 4 Absteiger. Unter der Tabelle steht, wer von oben käme und wie viele deshalb absteigen',
      'DFL-Pokal: die besten 96 der Vorsaison, also die vier Bundesligen und die ersten Vier jeder Regionalliga (blau markiert)',
      'Neue Punkte fürs Ansehen ab der ersten Saison der 4. Bundesliga; alle Saisons davor behalten ihre',
      'Die 4. Liga Nordost und Südwest und die Relegation bleiben abrufbar: alte Saison oben auswählen, dann auch unter Archiv → Frühere Ligen',
      'Ansehen: zusätzlich nach Bundesland filtern, auch zusammen mit der Liga',
      'Bundesländer: Zahl aller Vereine je Land; Landespokale: „64 Teilnehmer von 372 möglichen“',
      'Neue Fußballwelten starten gleich mit der 4. Bundesliga'
    ] },
    { d: '2026-12-29', t: '17:40', titel: 'SGK Heidelberg bleibt als aufgelöster Verein', punkte: [
      'SGK Heidelberg behält seine eigene Seite mit seiner Historie und ist dort als „Aufgelöst“ gekennzeichnet',
      'Ab der nächsten Saison spielt der Verein in keiner Liga und keinem Pokal mehr und steht in keiner Rangliste; die Historie zählt bei SG HD-Kirchheim mit',
      'Zu finden über die Suche und unter Vereine mit dem Filter „Aufgelöst“'
    ] },
    { d: '2026-12-29', t: '17:35', titel: 'Platzierungen: jede Liga, jeder Platz', punkte: [
      'Verlauf der Platzierungen: alle sechs Ligaebenen stehen immer da, jeder Platz hat seine eigene Linie und Zahl, jede Saison ihre Spalte',
      'Das Diagramm ist kleiner und passt ganz auf den Bildschirm; Liganamen werden nicht mehr abgeschnitten',
      'SGK Heidelberg und SG HD-Kirchheim: die echte Historie ist zusammengelegt und steht bei SG HD-Kirchheim',
      'Ab der nächsten Saison gibt es nur noch SG HD-Kirchheim; Ligaplatz, Spiele, Titel und Ansehen von SGK Heidelberg gehen mit über'
    ] },
    { d: '2026-12-29', t: '17:11', titel: 'Liniendiagramme und geprüfte Historien', punkte: [
      'Vereinsinfo, Übersicht: Verlauf der Platzierungen als Liniendiagramm, alle Ligen übereinander, jede Saison seit 2000/01',
      'Vereinsinfo, Ansehen: Liniendiagramm statt der Balken, mit Rang und Veränderung je Saison',
      'In beide Diagramme lässt sich ein zweiter Verein zum Vergleichen legen; ein Klick auf eine Saison im Rechner öffnet die Tabelle',
      'Echte Ligahistorie mit einer zweiten Quelle abgeglichen: über 100 Plätze berichtigt, 361 fehlende Saisons ergänzt, Liganamen vereinheitlicht',
      'Dadurch ändert sich das Ansehen mancher Vereine leicht, vor allem in den unteren Ligen'
    ] },
    { d: '2026-12-29', t: '07:13', titel: 'Landespokale: neue Regeln schon in dieser Saison', punkte: [
      'Die laufende Saison ist umgestellt: höchstens 64 Vereine, 16 davon gelost, keine Vorrunde',
      'Schon ausgeloste Landespokale ohne Ergebnis bitte neu auslosen; Pokale mit Ergebnissen bleiben, wie sie sind'
    ] },
    { d: '2026-12-29', t: '07:11', titel: 'Landespokale: 16 geloste Plätze', punkte: [
      'Ab der nächsten Saison werden 16 statt 8 der 64 Plätze unter den übrigen Amateuren gelost; davor wie immer erst Liga, dann Ansehen'
    ] },
    { d: '2026-12-29', t: '05:55', titel: 'Vereine ohne Wappen in der App', punkte: [
      'Siegerlisten und Rekorde: Namen ohne Wappen werden in der App nicht mehr umgebrochen'
    ] },
    { d: '2026-12-29', t: '05:52', titel: 'Vereine ohne Wappen', punkte: [
      'Siegerlisten und Rekorde: Namen ohne Wappen stehen jetzt genau auf einer Linie mit den anderen'
    ] },
    { d: '2026-12-29', t: '05:17', titel: 'Ansehen: alle Jahre', punkte: [
      'Vereinsinfo, Reiter Ansehen: Jede Saison ab 2000/01 steht in der Liste, auch die ohne Punkte (mit 0)'
    ] },
    { d: '2026-12-29', t: '01:16', titel: 'Endspiele mit Heim und Auswärts', punkte: [
      'Siegerlisten: Echte Endspiele stehen mit Heim links und Gast rechts, das Ergebnis wie gespielt (DFB-Pokal, FDGB-Pokal, Landespokale)',
      'Ist das Heimteam nicht bekannt (vor allem ältere Landespokale), steht der Sieger links',
      'Mehr echte Endspiele: Niedersachsen ab 1996 und Schleswig-Holstein ab 1995 vollständig'
    ] },
    { d: '2026-12-29', t: '01:09', titel: 'Verlierer ausgegraut', punkte: [
      'Siegerlisten: Bei den echten Endspielen ist der Verlierer jetzt genauso blass wie bei denen aus dem Rechner (DFB-Pokal, FDGB-Pokal, Landespokale)'
    ] },
    { d: '2026-12-29', t: '01:07', titel: 'Echte Landespokal-Endspiele', punkte: [
      'Siegerliste der Landespokale: zu den echten Siegern jetzt auch Finalgegner und Ergebnis; Niedersachsen und Schleswig-Holstein nur teilweise bekannt',
      'Rekorde: verlorene echte Endspiele zählen als Finalteilnahme',
      'Fehlende und falsche Sieger berichtigt: Berlin 1932–1934 und 1963, Hamburg 1955, 1956, 1973 und 1982, Bremen 1993'
    ] },
    { d: '2026-12-29', t: '00:58', titel: 'Finalteilnahmen in den Landespokalen', punkte: [
      'Rekorde: Echte Landespokalsiege zählen jetzt auch als Finalteilnahme (egal ob Sieg oder Niederlage)'
    ] },
    { d: '2026-12-29', t: '00:56', titel: 'Pfeile an der Saisonauswahl', punkte: [
      'Oben neben der Saison: mit ‹ und › eine Saison zurück oder vor, die Seite bleibt dieselbe'
    ] },
    { d: '2026-12-29', t: '00:40', titel: 'Rekorde und Teilnahmen in allen Pokalen', punkte: [
      'Neuer Reiter „Rekorde“ bei jedem Pokal: meiste Pokalsiege, meiste Finalteilnahmen, höchster Sieg, torreichstes Spiel, je Top 10',
      'Qualifikation: Bei jedem Verein steht, die wievielte Teilnahme im Rechner es ist',
      'DFB-Pokal: In der Qualifikation steht jetzt auch der Profitopf'
    ] },
    { d: '2026-12-28', t: '18:14', titel: 'Landespokale ohne Vorrunde', punkte: [
      'Ab der nächsten Saison beginnt jeder Landespokal mit der 1. Runde, auch in den kleineren Ländern; dort haben die Besten Freilos',
      'Ansehen überall gleich: 2. Runde 2, Achtelfinale 4, Viertelfinale 6, ein Freilos zählt wie ein Sieg'
    ] },
    { d: '2026-12-28', t: '18:10', titel: 'Landespokale mit höchstens 64 Vereinen', punkte: [
      'Ab der nächsten Saison: höchstens 64 Vereine je Landespokal, das ist die 1. Runde',
      'Wie immer zuerst die Vereine aus einer Liga, dann nach Ansehen; 8 Plätze werden unter den übrigen Amateuren gelost',
      'Länder mit weniger als 64 Vereinen spielen wie bisher mit Vorrunde; die laufende Saison bleibt, wie sie ist'
    ] },
    { d: '2026-12-27', t: '22:46', titel: 'Ansehen der Ligen ohne Vorsaison', punkte: [
      'Die Spalte mit der Vorsaison ist weg; die Änderung steht weiter klein unter der Zahl'
    ] },
    { d: '2026-12-27', t: '22:27', titel: 'Ansehen für jede Saison', punkte: [
      'Ansehen richtet sich jetzt nach der oben gewählten Saison: Rangliste, + / − und Ligen zeigen den Stand von damals',
      'Ligen: Gesamtansehen der Vorsaison und der gewählten Saison nebeneinander, dazu der Schnitt',
      '„Ansehen + / −“ steht jetzt direkt neben der Rangliste'
    ] },
    { d: '2026-12-27', t: '22:20', titel: 'Ansehen der Ligen', punkte: [
      'Ansehen: neuer Reiter „Ligen“ mit dem Gesamtansehen jeder Liga, dem Schnitt je Verein, der Änderung zur Vorsaison und dem stärksten und schwächsten Verein'
    ] },
    { d: '2026-12-27', t: '19:44', titel: 'Zurück an dieselbe Stelle', punkte: [
      'Gehst du auf eine andere Seite und dann zurück, steht die Seite wieder dort, wo du warst, auch mit deinem Suchtext',
      'Ansehen-Rangliste: die Pfeile verschieben die Platzzahl nicht mehr'
    ] },
    { d: '2026-12-27', t: '19:38', titel: 'Ansehen: alle Vereine', punkte: [
      'Die Rangliste zeigt jetzt alle Vereine statt nur die ersten 300; auch die Suche findet jeden'
    ] },
    { d: '2026-12-27', t: '18:05', titel: 'Elfmeterschießen: nichts mehr markiert', punkte: [
      'Beim Öffnen des Fensters ist keine Zahl mehr markiert'
    ] },
    { d: '2026-12-27', t: '17:56', titel: 'Jahresauswahl lesbar', punkte: [
      'Behoben: In der aufgeklappten Jahresauswahl oben war die Schrift bei dunkler Leiste weiß auf weiß'
    ] },
    { d: '2026-12-27', t: '16:43', titel: 'Wettbewerbe anklicken', punkte: [
      'Ein Klick auf Liga, Pokal, Runde oder Saison öffnet den Wettbewerb in genau diesem Jahr: Vereinsinfo, Bilanz, Rekorde, Erfolge, Ansehen, Siegerlisten und Archiv',
      'Übersicht eines Vereins: ein Klick auf die Zeile einer Saison öffnet die Liga von damals',
      'Der Zurück-Pfeil oben links führt wieder in die Saison, in der du vorher warst'
    ] },
    { d: '2026-12-27', t: '16:36', titel: 'Vereinsinfo: Pfeile zum nächsten Verein', punkte: [
      'Oben rechts blättern zwei Pfeile durch die Vereine, in der Reihenfolge der Tabelle, aus der du kommst; auch mit den Pfeiltasten',
      'Der Reiter bleibt offen, so lassen sich Vereine leicht vergleichen'
    ] },
    { d: '2026-12-27', t: '02:28', titel: 'Landespokal überall ohne Bundesland', punkte: [
      'Vereinsinfo unter „Spiele“, Siegerlisten und Saisonabschluss: beim Landespokal steht nur noch die Liga unter den Vereinen'
    ] },
    { d: '2026-12-27', t: '02:26', titel: 'Bilanz: Landespokal nur mit Liga', punkte: [
      'Im direkten Vergleich steht bei Landespokalspielen nur noch die Liga unter den Vereinen, ohne Bundesland'
    ] },
    { d: '2026-12-26', t: '21:30', titel: 'Bilanz: Pokalspiele mit Bundesland und Liga', punkte: [
      'Im direkten Vergleich stehen bei Pokalspielen Bundesland und damalige Liga unter den Vereinen, wie im Pokal selbst'
    ] },
    { d: '2026-12-26', t: '21:09', titel: 'Bilanz: Elfmeterschießen in der Relegation', punkte: [
      'Endet das Rückspiel unentschieden, zählt das Elfmeterschießen in der Bilanz als Sieg oder Niederlage, wie schon in allen Pokalen'
    ] },
    { d: '2026-12-26', t: '20:21', titel: 'Wieder das alte Aussehen', punkte: [
      'Das neue Aussehen ist wieder weg, alles sieht aus wie vorher',
      'Die Einstellung für die Spalten der Ligatabelle bleibt'
    ] },
    { d: '2026-12-26', t: '20:19', titel: 'Ligatabelle anpassen', punkte: [
      'Hauptmenü → Einstellungen → Ligatabelle: Spalten mit der Maus verschieben und einzeln ausblenden, mit Vorschau',
      'Gilt für alle Ligen, auch Heim/Auswärts und Hin-/Rückrunde; „Standard“ stellt alles zurück'
    ] },
    { d: '2026-12-26', t: '20:08', titel: 'Offene Spiele und Hervorhebung', punkte: [
      'Offene Spiele haben dasselbe rote Kästchen wie gespielte',
      'Maus über einem Spiel: die beiden Vereine stehen in der Tabelle schwarz mit weißer Schrift'
    ] },
    { d: '2026-12-26', t: '20:05', titel: 'Spiele ohne Farbstreifen', punkte: [
      'Die Vereinsfarben am Rand der Spiele sind weg, in Liga und Pokal'
    ] },
    { d: '2026-12-26', t: '20:02', titel: 'Neues Aussehen', punkte: [
      'Der ganze Rechner im Stil einer Spielstandsanzeige aus dem Fernsehen: silberne Zeilen, schwarze Köpfe, schmale Großbuchstaben, Rot statt Orange',
      'Tabellen: Punkte im roten Kästchen',
      'Spiele in Liga und Pokal: jedes Spiel ein silberner Balken mit den Vereinsfarben an den Seiten und dem Ergebnis im roten Kästchen; offene Spiele sind grau',
      'Farben und Schrift lassen sich weiter unter Einstellungen ändern, auch zurück auf Open Sans'
    ] },
    { d: '2026-12-26', t: '15:30', titel: 'Punktgleichheit wie in der echten Bundesliga', punkte: [
      'In allen Ligen: Tordifferenz, Tore, direkter Vergleich, Auswärtstore im direkten Vergleich, alle Auswärtstore, zuletzt ein Entscheidungsspiel auf neutralem Platz',
      'Das Entscheidungsspiel erscheint über der Tabelle, sobald die Liga fertig ist und zwei Vereine in allem gleich sind; Verlängerung und Elfmeterschießen wie im Pokal'
    ] },
    { d: '2026-12-26', t: '07:10', titel: 'Vereinsinfo: Saisonrekorde ohne Platz', punkte: [
      'Hinter den Saisonrekorden stehen nur noch Saison und Liga'
    ] },
    { d: '2026-12-26', t: '07:08', titel: 'Vereinsinfo: Saisonrekorde vollständig', punkte: [
      'Immer als Paar, erst das Meiste, darunter das Wenigste: Punkte, Siege, Unentschieden, Niederlagen, Tore, Gegentore, dazu beste und schlechteste Tordifferenz',
      'Es zählen nur fertig gespielte Saisons; vorher konnte die angefangene Saison als „Wenigste Punkte“ dastehen'
    ] },
    { d: '2026-12-25', t: '18:36', titel: 'Spielplan der Vereine: Verein hervorgehoben', punkte: [
      'Im Spielplan auf der Vereinsseite steht der Verein selbst fett und der Gegner normal, so sieht man sofort, ob er daheim oder auswärts spielt'
    ] },
    { d: '2026-12-25', t: '17:45', titel: 'Ewige Tabelle: Zuletzt in Worten', punkte: [
      '„Zuletzt“ steht jetzt als „letzte Saison“, „vor 2 Jahren“ und so weiter da, mit der Saison dahinter'
    ] },
    { d: '2026-12-25', t: '17:32', titel: 'Ewige Tabelle: Zuletzt', punkte: [
      'Hinter den Punkten steht, in welcher Saison der Verein zuletzt in der Liga gespielt hat'
    ] },
    { d: '2026-12-25', t: '15:00', titel: 'Ansehen nach Plätzen, Titelverteidiger, Ewige Tabelle', punkte: [
      'Ansehen + / −: Umschalter „Nach Plätzen“ zeigt, wer wie viele Plätze gutgemacht oder verloren hat, mit Platz vorher und Platz jetzt',
      'Landespokale: (P) steht wie im DFB-Pokal hinter dem Sieger der Saison davor, wenn er wieder dabei ist, auch bei den Freilosen',
      'Ewige Tabelle: Spalte „Aktuell“ zeigt, wo der Verein gerade spielt; wer in der Liga ist, steht kräftig da'
    ] },
    { d: '2026-12-24', t: '15:15', titel: 'Regionalligen: Ausgang der Relegation in der Tabelle', punkte: [
      'Ist die Relegation entschieden, ist Platz 2 grün, wenn der Verein aufgestiegen ist, sonst ein normaler Platz; vorher bleibt er gelb'
    ] },
    { d: '2026-12-24', t: '14:07', titel: 'n.V. wird nicht mehr mitgeschleppt', punkte: [
      '„n.V.“ ist immer da; bei Unentschieden wird daraus wie gewohnt „i.E.“',
      'Ein gedrücktes „n.V.“ ist weg, sobald es unentschieden stand, zum Beispiel auf dem Weg von 2:1 zu 2:3'
    ] },
    { d: '2026-12-24', t: '13:58', titel: 'Endspiele wie gespielt', punkte: [
      'Siegerlisten und Saisonabschluss: Das Endspiel steht so da, wie es gespielt wurde (2:5 bleibt 2:5), auch in allen bisherigen Saisons; der Sieger steht kräftig, der Verlierer blasser'
    ] },
    { d: '2026-12-24', t: '03:44', titel: 'Simulieren statt Auswürfeln', punkte: [
      '„Auswürfeln“ heißt jetzt überall „simulieren“, zum Beispiel „Pokalrunde simulieren“; das Auslosen der Pokale gehört nicht zu den Schaltern und bleibt immer da'
    ] },
    { d: '2026-12-24', t: '03:42', titel: 'Knöpfe zum Simulieren ein und aus', punkte: [
      'Hauptmenü → Einstellungen: Jeden Knopf zum Simulieren einzeln oder alle auf einmal ein- und ausschalten'
    ] },
    { d: '2026-12-24', t: '03:29', titel: 'Pokale: 1. Runde selbst auslosen', punkte: [
      'Zum Saisonstart stehen in allen Pokalen nur die Teilnehmer fest; die 1. Runde (oder Vorrunde) kommt erst mit „Auslosen“',
      'DFB- und DFL-Pokal lassen sich auch auf der Startseite auslosen, die Landespokale einzeln oder alle auf einmal'
    ] },
    { d: '2026-12-24', t: '03:25', titel: 'DFB-Pokal: Töpfe nach der Vorsaison', punkte: [
      'Im Amateurtopf sind jetzt Platz 13 bis 20 der 2. Bundesliga, Platz 1 bis 8 der 3. Bundesliga und die 16 aus den Landespokalen, alles nach der Vorsaison',
      'Die laufende Saison wird beim Öffnen berichtigt, in allen Spielen der 1. Runde ohne Ergebnis'
    ] },
    { d: '2026-12-24', t: '03:21', titel: 'Vereinsinfo Ansehen: Landespokal', punkte: [
      'Die Spalte Landespokal ist in der Zusammensetzung immer zu sehen, auch wenn der Verein nur die 1. Runde erreicht hat (0 Punkte) oder ein Freilos hatte'
    ] },
    { d: '2026-12-24', t: '03:16', titel: 'DFB-Pokal: Absteiger der 2. Bundesliga dabei', punkte: [
      'Behoben: Die letzten drei der 2. Bundesliga fehlten in der nächsten Saison im DFB-Pokal. Jetzt zählt wie in echt die abgelaufene Saison: alle 40 aus 1. und 2. Bundesliga und die besten 8 der 3. Bundesliga',
      'In der ersten Saison 2026/27 gilt das echte Teilnehmerfeld, weil dort 2025/26 die Vorsaison ist',
      'Die laufende Saison wird beim Öffnen berichtigt, solange die Spiele der 1. Runde noch kein Ergebnis haben; Ergebnisse bleiben unverändert'
    ] },
    { d: '2026-12-24', t: '03:10', titel: 'DFB-Pokal: Qualifikation übersichtlicher', punkte: [
      'Über das Landespokal-Finale: Der Sieger, der schon dabei ist, steht mit Wappen neben dem Nachrücker',
      '„Über die Liga“ ist nach dem Abschluss der Vorsaison sortiert, die Landespokale nach Bundesland',
      'Bundesland oder Ligaplatz stehen klein unter dem Vereinsnamen, die Liga rechts'
    ] },
    { d: '2026-12-24', t: '02:59', titel: 'Relegation: Gesamtergebnis', punkte: [
      'Unter dem Rückspiel steht klein auch das Gesamtergebnis aus beiden Spielen'
    ] },
    { d: '2026-12-24', t: '02:32', titel: 'Bundesländer: Ligaspiele entfernt', punkte: [
      'Die Tabelle „Ligaspiele“ auf der Seite Bundesländer ist weg'
    ] },
    { d: '2026-12-24', t: '01:16', titel: 'Vereinsinfo Ansehen: laufende Saison', punkte: [
      'Die laufende Saison steht jetzt oben in der Zusammensetzung, mit dem Stand jetzt',
      'Darüber steht, welches Ansehen und welcher Rang sich daraus zur nächsten Saison ergäben'
    ] },
    { d: '2026-12-24', t: '01:14', titel: 'Spielplan der Vereine: farbige Ergebnisse', punkte: [
      'Im Spielplan eines Vereins ist das Ergebnis grün, grau oder rot hinterlegt; S, U und N am Rand sind weg'
    ] },
    { d: '2026-12-24', t: '01:13', titel: 'Pokale: Zeile entfernt', punkte: [
      'Die Zeile „Noch auszulosen“ über den Runden ist weg'
    ] },
    { d: '2026-12-24', t: '01:08', titel: 'Pokale: kein Sprung ins Finale mehr', punkte: [
      'Ist das Halbfinale entschieden, wird das Finale wie bisher gleich ausgelost, aber die Seite bleibt beim Halbfinale stehen; das gilt für alle Pokale',
      'Der Knopf „Zum Finale“ führt weiter, sobald es feststeht'
    ] },
    { d: '2026-12-24', t: '00:11', titel: '10 Slots für Spielstände', punkte: [
      'Speichern & Laden hat jetzt 10 Slots; der laufende wird ständig überschrieben, die anderen bleiben, wie sie sind',
      '„Separat speichern“ legt eine Kopie mit eigenem Namen in einen freien Slot, du spielst im bisherigen weiter',
      'Jeder Slot hat seinen eigenen Zwischenspeicher mit den neuesten 10 automatischen Sicherungen; du kannst zurückgehen oder einen davon als eigenen Spielstand ablegen',
      'Laden wechselt den Slot, ohne etwas zu verlieren; „Neues Spiel“ beginnt in einem freien Slot',
      'Deine bisher von Hand gespeicherten Stände sind jetzt Slots'
    ] },
    { d: '2026-12-23', t: '23:47', titel: 'Spielstände, Ausblick beim Ansehen, letzte Spieltage', punkte: [
      'Speichern & Laden neu: Namen direkt eingeben, Spielstände umbenennen, mehrere ankreuzen und auf einmal löschen',
      'Automatische Sicherungen haben einen eigenen Reiter; mit „Behalten“ wird eine zum eigenen Spielstand mit Namen',
      'Behoben: Das Speichern von Hand ging seit dem 20.12. nicht mehr',
      'Ansehen + / −: Umschalter „Ausblick“ zeigt, wie das Ansehen zur nächsten Saison aussähe, wenn die laufende jetzt so enden würde (auch auf der Startseite)',
      'Terminierung: Die letzten beiden Spieltage sind immer ein eigener Block, der Spieltag davor gehört zum Block davor'
    ] },
    { d: '2026-12-23', t: '20:53', titel: 'Bundesländer: Stärkster Verein als Rangliste', punkte: [
      '„Stärkster Verein“ ist jetzt eine eigene Liste neben dem Vergleich: das höchste Ansehen oben, das Bundesland unter dem Vereinsnamen'
    ] },
    { d: '2026-12-23', t: '20:44', titel: 'Zahlen mittig, Bundesländer aufgeräumt', punkte: [
      'In allen Tabellen stehen die Zahlen mittig unter ihrer Überschrift',
      'Bundesländer: neben „Stärkster Verein“ steht jetzt das Ansehen dieses Vereins (vorher die Summe aller Vereine des Landes)',
      'Bundesländer: „Gegen andere Bundesländer“ entfernt'
    ] },
    { d: '2026-12-23', t: '20:38', titel: 'Bundesländer: Top 10 je Land', punkte: [
      'Klick auf ein Bundesland in der Karte zeigt rechts seine zehn Vereine mit dem meisten Ansehen, mit Liga',
      'Nochmal klicken oder ✕ hebt die Auswahl auf; die Seite des Landes öffnet sich über den Namen in der Tabelle, die Leiste oben oder den Knopf unter der Liste'
    ] },
    { d: '2026-12-23', t: '20:19', titel: 'Bundesländer und Ligakarten', punkte: [
      'Neu zwischen Vereine und Archiv: Bundesländer, mit Vergleich aller 16 Länder (Vereine je Liga, Meister, DFB-Pokal, DFL-Pokal, stärkster Verein, Ansehen, Ligaspiele der Saison)',
      'Karte dazu: Wert auswählen, Klick auf ein Land öffnet es',
      'Seite je Bundesland: Vereine in den Ligen mit Platz, Titel je Verein, Bilanz gegen die anderen Länder und Karte',
      'Titel umschaltbar: Gesamt, Im Rechner, In echt (Landespokale zählen hier nicht)',
      'Jede Liga hat wieder ihren Reiter Karte: Zoomen mit dem Mausrad, Verschieben mit der Maus, Klick auf ein Wappen öffnet den Verein'
    ] },
    { d: '2026-12-23', t: '20:04', titel: 'Landespokale: zweite Prüfung', punkte: [
      'Fünf weitere Siege nachgetragen: SVGO Bremen (1958, 1966, 1975), SG Mülheim-Kärlich (1967) und SV Atlas Delmenhorst (1968)'
    ] },
    { d: '2026-12-23', t: '19:47', titel: 'Landespokale geprüft, 35 Siege nachgetragen', punkte: [
      'Alle Landespokalsieger mit einer zweiten Quelle verglichen: Die Siegerlisten stimmen',
      '19 Vereine bekommen Siege ihrer Vorgänger gutgeschrieben, z. B. Greifswalder FC (1993–1996), SC Konstanz-Wollmatingen, SpVgg Torgelow Ueckermünde, FC Sparta Bremerhaven, SG Neukirchen / Röllshausen; das zählt auch im Ansehen'
    ] },
    { d: '2026-12-23', t: '19:39', titel: 'Ligen nach Ansehen, Titel geprüft', punkte: [
      'Neues Spiel: Alle Vereine sind nach ihrem Ansehen auf die Ligen verteilt, nicht mehr nach den echten Tabellen; der laufende Spielstand bleibt unverändert',
      'Nationale Titel geprüft: Deutsche Meister, DDR-Meister, DFB-Pokal und FDGB-Pokal stimmen bei allen Vereinen, auch die Punkte im Ansehen'
    ] },
    { d: '2026-12-23', t: '02:47', titel: 'Nichts mehr abgeschnitten, Erfolge neu', punkte: [
      'Überall: Buchstaben wie g und p sind unten nicht mehr abgeschnitten, lange Vereinsnamen brechen um statt mit „…“ zu enden',
      'Vereinsseite: Erfolge neu gestaltet, Kacheln mit der Gesamtzahl und alle Jahre getrennt nach Rechner und echt; die Titel oben im Kopf sind weg',
      'Vereinsseite, Bilanz: links alle Gegner und darunter der direkte Vergleich, rechts die Bilanz nach Wettbewerb',
      'Saisonabschluss: Übersicht steht über der Auswahl der Aufsteiger, kein Landespokal mehr bei den Vereinen, Pokalsieger beginnen mit DFB- und DFL-Pokal',
      'Archiv, Rekorde: alle Rekorde untereinander mit vollen Namen',
      'Ansehen, Rangliste: breit genug, kein Schieberegler mehr'
    ] },
    { d: '2026-12-23', t: '02:27', titel: 'Aussehen selbst einstellen', punkte: [
      'Hauptmenü → Einstellungen → Aussehen: Farben, Hintergrund (auch Verlauf, Muster oder eigenes Bild), Schriftart und -größe, Ecken, Schatten, Zeilenhöhe und Wappengröße, mit Vorschau daneben',
      'Start: „Ansehen + / −“ öffnet die ganze Liste aller Gewinner und Verlierer, mit Suche und Liga-Auswahl',
      'Ewige Tabelle Bundesliga: Golden zählt nur noch der Rechner, nicht mehr die echte Geschichte',
      'Vereinsseite neu geordnet: Übersicht, Spiele, Bilanz (jetzt mit Gegnern und direktem Vergleich), Rekorde & Serien, Erfolge, Ansehen'
    ] },
    { d: '2026-12-22', t: '23:00', titel: 'Darkmode entfernt, Wappen nachgebessert', punkte: [
      'Der Darkmode und der Umschalter sind weg, es gibt nur noch das helle Aussehen',
      'Rund 100 Wappen nachgebessert: bei Bayer Leverkusen ist das Weiß an den Löwen weg, auch Köln, Bielefeld, Paderborn, Altona 93 und viele runde Wappen sind jetzt sauber',
      'Hauptmenü → Wappen: eine Einstellung je Verein'
    ] },
    { d: '2026-12-22', t: '20:38', titel: 'Alle Wappen überarbeitet', punkte: [
      'Alle 2.291 Wappen doppelt so groß gespeichert (192 statt 96 Pixel), dadurch überall scharf',
      'Rund 1.300 Wappen neu ausgeschnitten: keine weißen Ecken, keine Krümel, fehlendes Weiß im Wappen ist wieder da',
      'Neues Wappen: Inter Türkspor Kiel, VfB Friedrichshafen, SV Curslack-Neuengamme, SC Kirchheim, Blau-Weiß Lohne, VfL Vichttal',
      'Hauptmenü → Wappen: Darkmode und Whitemode nebeneinander einstellen; alle Amateurvereine auf einmal, nach Bundesland oder Name'
    ] },
    { d: '2026-12-22', t: '19:31', titel: 'Wappen pur, Hintergrund selbst wählen', punkte: [
      'Alle automatischen Hintergründe und Ränder an den Wappen sind weg',
      'Neu im Hauptmenü: „Wappen“. Dort bekommt jeder Verein auf Wunsch einen kleinen Hintergrund (weiß, schwarz oder eigene Farbe), getrennt für Whitemode und Darkmode',
      'Vereinsseite: Die Saisonhistorie ist rechts nicht mehr abgeschnitten'
    ] },
    { d: '2026-12-22', t: '19:28', titel: 'Darkmode: weißer Grund nur wo nötig', punkte: [
      'Nur noch 18 (fast) schwarze Wappen bekommen im Darkmode einen weißen Grund, vorher waren es 243'
    ] },
    { d: '2026-12-22', t: '19:23', titel: 'Whitemode und Darkmode überarbeitet', punkte: [
      'Umschalter jetzt auch auf jeder Seite in der Leiste oben; „Individuell“ ist weg',
      'Darkmode ist dunkel statt schwarz, Whitemode hell statt weiß; die Leiste oben und das Hauptmenü ziehen mit',
      'Dunkle Wappen (z. B. Preußen Berlin) bekommen im Darkmode einen weißen Grund, ganz weiße im Whitemode einen schwarzen'
    ] },
    { d: '2026-12-22', t: '16:28', titel: 'Whitemode, Darkmode und eigene Farben', punkte: [
      'Hauptmenü oben rechts: Whitemode, Darkmode oder Individuell; gilt für alle Seiten und auch fürs Hauptmenü',
      'Individuell: Hintergrund, Kacheln, Hervorhebung und Leiste selbst wählen; die Schrift passt sich an und bleibt lesbar',
      'Klick auf „Neu im Rechner“ öffnet die Seite mit allen Änderungen'
    ] },
    { d: '2026-12-22', t: '14:21', titel: 'T/GT überall, schmalere Tabellen', punkte: [
      'Start: Ligen zeigen je die ersten 5 und die letzten 5',
      'Tore und Gegentore heißen überall T/GT; die Doppelpunkte stehen genau untereinander, ebenso S-U-N',
      'Bilanz nach Wettbewerb, Ewige Tabelle, Ansehen-Rangliste, Archiv und Titelsammler: schmaler, Zahlen dichter beieinander'
    ] },
    { d: '2026-12-22', t: '13:59', titel: 'Startseite geglättet, Landespokale mit eigenen Fenstern', punkte: [
      'Start: kein leerer Platz mehr in den Kacheln; Standardgröße 80 % statt auf eine Seite gepresst',
      'Start: für jeden Landespokal ein kleines Fenster; DFB- und DFL-Pokal je halbe Breite mit größeren Wappen',
      'Pokalsieger stehen wieder im Saisonabschluss, jetzt in zwei Spalten'
    ] },
    { d: '2026-12-22', t: '13:37', titel: 'Pokalsieger und Ansehen + / − auf der Startseite', punkte: [
      'Neue Kacheln: Pokalsieger (alle Pokale auf einen Blick) und Ansehen + / − (größte Gewinner und Verlierer); beides steht nicht mehr im Saisonabschluss',
      'Größen angepasst: je drei Kacheln in einer Reihe, Kacheln nebeneinander sind gleich hoch'
    ] },
    { d: '2026-12-22', t: '13:15', titel: 'Startseite verkleinerbar, Aufsteiger je Bundesland, Spiele ausgerichtet', punkte: [
      'Start: „− / +“ und „Auf eine Seite“; Kacheln lassen sich kleiner ziehen, ohne dass sich der Inhalt verschiebt',
      'Start: DFB- und DFL-Pokal gleich groß (auch die Wappen), DFL-Pokal nach Ligen',
      'Saisonabschluss: neue Auswahl der Aufsteiger, gleichmäßig auf die Bundesländer verteilt; Klick tauscht, wenn alles voll ist',
      'FdA (Finaltag der Amateure) oben neben dem DFL-Pokal',
      'Siegerlisten aller Pokale im selben Aufbau wie im DFB-Pokal; Wappen und Ergebnis stehen überall untereinander',
      'Vereinsseite, Spiele: mittig, im Pokal mit Bundesland und Liga, n.V. und i.E. unter dem Ergebnis',
      'Statistik nachgerechnet: Titel zählen jetzt sofort, wenn sie feststehen; DFL-Pokal auch in der Ruhmeshalle'
    ] },
    { d: '2026-12-22', t: '03:24', titel: 'DFL-Pokal zufällig, Start, Relegation, Rekorde, schneller', punkte: [
      'DFL-Pokal: Auslosung komplett zufällig (jeder gegen jeden, Heimrecht per Los); Ansehen 20 / 30 / 45 / 65 / 80 / 100 / 140, Sieg +25; „Wer steigt wo ein?“ unter den Tabellen',
      'Start: DFL-Pokal-Kachel dabei; Pokal-Kacheln mit fester Höhe füllen den Platz mit größeren Wappen; Ligen immer erste und letzte vier, mit Tordifferenz',
      'Relegation als eigener Reiter bei den Regionalligen, nicht mehr bei der 4. Liga',
      'Ewige Tabelle ohne „Beste“; Vereinsseite: beste und schlechteste Platzierung im Rechner',
      'Landespokal: gleichnamige echte Titel zählen zusammen, in Baden-Württemberg, NRW und Rheinland-Pfalz ist er ein neuer Titel',
      'Rekorde: je Karte nur der Rekord, ein Klick zeigt die Top 10',
      'Überlappende Schrift auf allen Seiten behoben (auch bei schmalerem Fenster)',
      'Schneller nach vielen Saisons: abgeschlossene Saisons werden fürs Speichern und für Vereinszeilen nur einmal aufbereitet'
    ] },
    { d: '2026-12-22', t: '02:41', titel: 'Rekorde je Wettbewerb, DFL-Pokal wie der DFB-Pokal, Vereinsseite', punkte: [
      'Chronik der Saison entfernt',
      'Start: je Liga die ersten vier und die letzten vier (Abstiegsplätze rot)',
      'Statistik: Höchste Siege erst ab 3 Toren Unterschied, Torreichste Spiele erst ab 5 Toren',
      'Meister & Historie: Zeilen wieder an ihrem Platz, ohne Punkte (das gleiche Problem verschob die Saisonhistorie auf der Vereinsseite)',
      'Pokale: keine Schiebeleiste mehr oben; Siegerliste in allen Pokalen gleich (Endspiele, Pokalsiege je Verein)',
      'DFL-Pokal: 1., 2., 3. Runde statt Vorrunde; Termine wie im DFB-Pokal (1. Runde am Wochenende, Finale Samstag); Rangfolge genau nach der letzten Saison; Qualifikation zeigt, ab welchem Platz man gesetzt ist',
      'Verein: Alle Gegner mit Bilanzbalken und Siegquote, Klick auf die Zeile zeigt den direkten Vergleich, dort eine Linie zwischen den Saisons; Ansehen mit Aufteilungsbalken',
      'Archiv: Rekorde je Liga und Pokal (Siege, Tore, Punkte, Serien, Rekordsieger, Finalteilnahmen); Saisons mit DFL-Pokalsieger; Reiter Meister und Pokalsieger entfernt'
    ] },
    { d: '2026-12-21', t: '23:04', titel: 'DFL-Pokal: Vorrunde mit 64', punkte: [
      'Vorrunde mit den letzten 64 der Rangfolge, die besten 32 haben Freilos',
      '1. Runde: jeder der 32 Sieger wird einem der 32 Gesetzten zugelost (64 Vereine), danach frei weiter',
      '7 Runden statt 8 (Vorrunde, 1. Runde, 2. Runde, Achtelfinale bis Finale); Ansehen: 1. Runde 12, 2. Runde 20',
      'Ein DFL-Pokal ohne Ergebnis wird beim Laden einmal neu in dieser Form ausgelost'
    ] },
    { d: '2026-12-21', t: '20:53', titel: 'DFL-Pokal: Vorrunde', punkte: [
      'Die Letzten steigen zuerst ein: Vorrunde nur mit den letzten 32 (4. Ligen), 1. Runde mit deren Siegern und den nächsten 16 (4. Liga, 3. Bundesliga), 2. Runde mit den besten 48, ab dort 64',
      'Teilnehmer sind immer die Vereine der laufenden Saison: wer in die 4. Liga aufsteigt, ist gleich dabei (steht jetzt auch unter Qualifikation)',
      'Ein DFL-Pokal ohne Ergebnis wird beim Laden einmal neu in dieser Form ausgelost',
      'Ansehen: Vorrunde 6'
    ] },
    { d: '2026-12-21', t: '19:49', titel: 'DFL-Pokal', punkte: [
      'Neuer Pokal: alle 96 Vereine von der Bundesliga bis zu den beiden 4. Ligen, ab der nächsten neu angelegten Saison',
      'Die besten 32 nach Platzierung (Liga, dann Platz der Vorsaison) haben Freilos, die schlechtesten 64 spielen die 1. Runde; ab der 2. Runde 64 Vereine',
      'Freie Auslosung: der Verein aus der niedrigeren Liga wird zuerst gezogen und hat Heimrecht; Finale neutral',
      'Alle Runden unter der Woche (Di/Mi), eigene Wochen; Reiter Qualifikation mit der Rangfolge',
      'Eigene Spalten in Chronik, Vereinsseite, Titelsammler, Rekorden und Ansehen (kleiner als im DFB-Pokal); Startseiten-Kachel per Rechtsklick'
    ] },
    { d: '2026-12-21', t: '19:33', punkte: [
      'Bundesland-Pokal wieder entfernt, mit allem, was dazugehörte (Seite, Auslosung, Koeffizient, Ansehen, Statistik, Kachel, Einstellung); Reste in Spielständen werden beim Laden gelöscht',
      'Nach dem letzten Spiel springt die Seite nicht mehr von selbst zur nächsten Runde oder zum nächsten Spieltag',
      'Behoben: Die Chronik zeigte bei einem leeren Reiter einen Fehler'
    ] },
    { d: '2026-12-21', t: '14:08', punkte: [
      'Oben links Pfeile zurück und vor zwischen den Seiten (auch Alt + Pfeil und Maustasten), der Schriftzug ist weg, das Logo bleibt',
      'Spielplan möglichst H-A-H-A: höchstens einmal je Halbserie und einmal an der Wende zweimal dasselbe, nie dreimal; der Meister eröffnet immer zu Hause am Freitag (ab der nächsten neuen Saison)',
      'Terminierung: neue Übersicht „Heim und Auswärts“ je Verein und Spieltag',
      'Tabellenverlauf: zu Beginn alle Linien aus; Statistik: jede Kachel zeigt die ersten 10',
      'Ewige Tabelle Bundesliga: noch nie abgestiegen = leicht golden',
      'Meister & Historie: je Platz Wappen, Name und Punkte zusammen',
      'Heimteam überall rechtsbündig, Gast linksbündig: Name, Bundesland und Liga stehen direkt am Wappen'
    ] },
    { d: '2026-12-21', t: '13:35', punkte: [
      'Bundesländer mit den amtlichen Gemeindegrenzen (BKG VG250) abgeglichen: nur drei Vereine spielen außerhalb ihres eingetragenen Landes',
      'Oststeinbeker SV liegt jetzt in Oststeinbek (Schleswig-Holstein) statt knapp auf der Hamburger Seite'
    ] },
    { d: '2026-12-21', t: '13:19', punkte: [
      'Standorte aller 2.291 Vereine geprüft (Bundesland, Ort, Spielstätte); 18 korrigiert',
      'Ausweichstadien: VSG Altglienicke spielt in Fürstenwalde (Spree-Arena), RSV Eintracht im Preussenstadion in Berlin-Lankwitz',
      'Falscher Ort korrigiert u. a. bei SSV Ehingen-Süd, TuSpo Petershütte, TSV Kirchdorf, Binningen, Oberg, Barchfeld, Rotenberg, Holtensen, Steinbach, Bösingen, SV Zimmern'
    ] },
    { d: '2026-12-21', t: '00:33', punkte: [
      'Bundesliga-Tabelle: Platz 1 nur noch vorne golden markiert, die Zeile bleibt weiß'
    ] },
    { d: '2026-12-21', t: '00:21', punkte: [
      '„Jahr simulieren“ geht ohne Rückfrage direkt los',
      'Der Meister der Vorsaison eröffnet die Bundesliga immer am Freitag, in der ersten Saison der echte Meister',
      '„Mein Verein“ ist weg (Knopf auf der Vereinsseite, Hervorhebung, Kopf im Hauptmenü, Chronik-Filter); das Hauptmenü ist ohne eigene Farbe dunkelblau',
      'Bundesliga-Farben überall gleich: Platz 1 golden, 2–4 blau (Champions League), 5–6 orange (Europa League, 5–7, wenn der Pokalsieger schon oben steht), 7 dunkelgrün (Conference League, dann 8)'
    ] },
    { d: '2026-12-20', t: '23:44', punkte: [
      'Oben „Jahr simulieren“ (zum Testen): Saison auswürfeln, Aufsteiger automatisch wählen, direkt in die neue Saison',
      'Terminierung: In der Rückrunde zählt der Erfolg mehr, vor allem in den letzten Blöcken (Bundesliga je Block 20, 30, 37, 44, 54, 63, 72, 80, 88 % Erfolg, bisher bis 80 %)',
      '„Jeder Termin mindestens einmal“ zählt erst ab dem zweiten Block; im ersten geht es ums Ansehen, dort steht auch kein „zum ersten Mal“ mehr',
      'In Ligen mit nur einem Topspiel je Spieltag achtet die Auswahl für den Block schon darauf, dass kein Verein dreimal hintereinander im Topspiel wäre',
      'Nach 500 Testsaisons: viel schneller bei vielen Saisons (Ansehen, Saisonwechsel, Siegerliste DFB-Pokal, Startseite, Vereinsseite Ansehen)'
    ] },
    { d: '2026-12-20', t: '21:32', punkte: [
      'Beim Spieltag: „Spieltag simulieren“ und „Spielblock simulieren“ (alle offenen Spiele des Blocks, z. B. 1.–6. Spieltag)',
      'Was du angeklickt hast, bleibt: der Reiter beim Wechsel von Liga, Pokal und Verein; Ligen, Pokale, Archiv und Ansehen oben führen dorthin zurück, wo du zuletzt warst',
      'Behoben: Pfeile und Auswahl (Spieltag, Runde) springen nicht mehr nach oben'
    ] },
    { d: '2026-12-20', t: '21:11', punkte: [
      'Terminierung: Jeder Verein bekommt jeden Termin mindestens einmal in der Saison, organisch: Wer einen Termin noch nicht hatte, hat bei passenden Partien einen Vorteil, der mit der Saison wächst und deutlich wird, wenn die passenden Gelegenheiten knapp werden (Topspiel gegen die obere Hälfte oder im Derby, regional bei kurzer Anreise)',
      'Reiter Terminierung: je Block Gewichtung Ansehen/Erfolg, Grundlage und neue Termine; Grafik zum Verlauf der Gewichtung über die Saison; „Jeder Termin mindestens einmal“ mit den Vereinen, die noch fehlen; fehlende Termine in „Wie oft“ rot',
      '„Warum so terminiert?“ sagt jetzt auch, wenn eine Partie ins Topspiel oder in einen regionalen Termin kam, weil ein Verein ihn noch nicht hatte'
    ] },
    { d: '2026-12-20', t: '20:57', punkte: [
      'Terminierung: Topspiele mit der Balance aus dem DFB-Pokal. Eine Partie zählt halb nach der Anziehungskraft beider und halb danach, wie ausgeglichen sie ist. So wird 2. gegen 5. eher Topspiel als 1. gegen 19., und Bayern bekommt kaum noch Topspiele gegen Vereine von ganz unten',
      'Gilt ab dem nächsten Block, den du terminierst'
    ] },
    { d: '2026-12-20', t: '20:49', punkte: [
      'Terminierung: Die Topspiele werden jetzt für den ganzen Block ausgewählt. Der Rechner schaut sich alle Partien des Blocks an, und ein Verein wie Bayern bekommt seine Topspiele bei seinen attraktivsten Partien statt immer an den ersten drei Spieltagen',
      'Gilt ab dem nächsten Block, den du terminierst; schon angesetzte Spieltage bleiben. „Warum so terminiert?“ zeigt, an welchen Spieltagen ein Verein seine Topspiele des Blocks hat'
    ] },
    { d: '2026-12-20', t: '20:18', punkte: [
      'Derbys entfernt: der Reiter unter Vereine und alles dazu ist wieder raus'
    ] },
    { d: '2026-12-20', t: '18:04', punkte: [
      'Chronik ausgebaut: Herbstmeister, Rote Laterne, Abstiegskampf und Rettung, Rekorde, Serien, Kantersiege, erste Saisonsiege, Titelverteidiger raus, letzter Amateur, Finaltag; nach Wettbewerb gruppiert, „Nur Wichtiges“ und „Mein Verein“, Klick führt zum Spiel'
    ] },
    { d: '2026-12-20', t: '15:36', punkte: [
      'Amateurligen bringen kein Ansehen mehr (0); Amateure sammeln es nur über die Pokale',
      'Behoben: Nach „Alle Spiele simulieren“ sprang Tabelle & Spieltag auseinander (Markierung beim Überfahren hat eine Zeile zerlegt)',
      'Aufgeräumt: alte Spielstand-, Startseiten-, Menü- und Spielrunden-Reste entfernt'
    ] },
    { d: '2026-12-20', t: '15:11', punkte: [
      '„So entsteht das Ansehen“ neu: alles auf einen Blick, Ligabereiche mit Plätzen und Punkten, DFB-Pokal, Landespokal je Größe, Europapokal und Titel als Balken'
    ] },
    { d: '2026-12-20', t: '15:00', punkte: [
      'Tabelle: Zahlen mittig unter der Überschrift; T/GT wieder in normaler Schrift',
      'Finaltag der Amateure: 4× 12:30 regional, 2× 14:00 Topspiel, 8× 16:30 Konferenz, 2× 18:00 Topspiel',
      'Ansehen DFB-Pokal: 40, 55, 70, Viertelfinale 120, Halbfinale 150, Finale 200, Sieg +50',
      'Ansehen Landespokal: Halbfinale 12, Finale 18, Sieg +12 überall gleich; darunter 2 je Runde, große Landespokale bringen dadurch mehr'
    ] },
    { d: '2026-12-20', t: '14:21', punkte: [
      'Spielrunde entfernt: Spieltage und Pokalrunden in eigener Reihenfolge, keine Angaben wie „nach dem 4. Bundesliga-Spieltag“ mehr',
      'Tabelle wieder in alter Größe; Sp, S, U, N, T/GT feste Breite, Tabelle & Spieltag ohne Scrollen',
      'Landespokale: Reiter „Qualifikation“ (Liga, Ansehen, Auslosung, mit Rang und Vorrunde/Freilos)'
    ] },
    { d: '2026-12-20', t: '12:55', punkte: [
      'Neues Logo: Fußball mit N; Hauptmenü schlicht schwarz, Einträge groß und linksbündig',
      'Einstellungen: Farbe der Leiste oben wählbar; bei den Testwerkzeugen steht, was das Häkchen einblendet',
      'Start: Pokal-Kacheln verkleinern die Wappen statt die Vereine auszublenden',
      'Spielplan: Hinweiskasten weg, Knopf „Jetzt Sp. 1–6 terminieren“; jede Saison und jede neue Welt bekommt einen eigenen Spielplan',
      'Tabelle: höhere Zeilen; beim Überfahren von Form, S, U, N und T/GT stehen die Spiele bzw. die Top-10-Gegner',
      'Tabellenverlauf mit Wappen rechts; Statistik-Kacheln zeigen per Klick die ganze Liste; Ewige Tabelle ohne Titel',
      'Meister & Historie: Bundesliga mit den ersten Vier, sonst Meister, Aufsteiger und Relegationssieger',
      'Landespokale ab der nächsten Saison: kleine Länder alle Vereine mit Vorrunde, große Länder 128 (20 Amateure gelost), neue Termine',
      'DFB-Pokal: neuer Reiter „Finaltag der Amateure“ mit allen Landespokal-Endspielen (12:30 regional, 15:00, 17:30 Topspiele)'
    ] },
    { d: '2026-12-20', t: '03:06', punkte: [
      'Terminierung: nie dreimal hintereinander gilt nur noch für Topspiel-Termine; Konferenz und regional beliebig oft',
      'Amateurligen je Bundesland (Amateurliga Bayern, Amateurliga Berlin …), so auch im DFB-Pokal, auf den Vereinsseiten und im Ansehen',
      'Saisonhistorie: Spalte „Wechsel“ entfernt, dafür ist der Platz farbig (Aufstieg/Meister grün, Abstieg rot usw.)'
    ] },
    { d: '2026-12-20', t: '02:46', punkte: [
      'Terminierung ohne Quoten: Topspiel = attraktivste erlaubte Partie, regional = kürzeste Anreise, dann Konferenz',
      'Grenzen: höchstens 3 Topspiele je Verein und Block (2 bei nur einem Topspiel), nie 3× hintereinander derselbe Termin',
      'Anziehungskraft: zum Saisonstart zählt das Ansehen mehr, mit der Saison immer mehr der Erfolg',
      'Pokal: Topspiele abwechselnd ausgeglichen und nach Ansehen; neuer Reiter „Terminierung“ mit „Warum so terminiert?“',
      'Pokal: Liga unter dem Namen (DFB unter dem Bundesland, Landespokal nur die Liga); nach dem Halbfinale springt die Seite ins Finale',
      'Heimrecht in offenen Pokalspielen wird beim Laden geprüft (Landespokal: immer die niedrigere Liga)'
    ] },
    { d: '2026-12-19', t: '23:05', punkte: [
      'Terminierung: neue Grafik „Warum so terminiert?“ je Spieltag (Anziehungskraft, Anreise, Gründe)',
      'Normale Termine sind jetzt regional; je später der Anstoß, desto kürzer der Weg (So 19:30 nur die nächsten)',
      'Pokal-Topspiele nach Ansehen, aber ausgeglichen; Landespokal mit wenigen Spielen: 1. Runde gleichzeitig, nur das Topspiel extra',
      'Pokal und Siegerlisten: Liga ganz außen am Rand',
      'Startseite: Kacheln passen sich ihrer Größe an statt abgeschnitten zu werden; in eine schmale Lücke gelegt, werden sie schmaler'
    ] },
    { d: '2026-12-19', t: '22:26', punkte: [
      'Startseite frei: Kacheln überallhin ziehen, Ecke unten rechts für die Größe, Rechtsklick zum Hinzufügen (Tabelle, Spieltag, Landespokal, Notiz …), Breite, Entfernen',
      'DFB-Pokal: neue Anstoßzeiten je Runde, Topspiele nach Ansehen, regional nach Anreise; Landespokale passend zur Größe',
      'Heimrecht: im DFB-Pokal Amateure bis zum Halbfinale (zuerst gelost), im Landespokal immer die niedrigere Liga; DFB-Finale neutral',
      'Finale wird automatisch gelost, sobald das Halbfinale gespielt ist',
      'Pokal und Siegerlisten: Liganame klein in der Topf-Farbe statt (2), im DFB-Pokal Bundesland unter dem Namen',
      'Titelsammler: alle Zahlen mittig'
    ] },
    { d: '2026-12-19', t: '20:24', punkte: [
      'Terminierung per Knopf „Jetzt terminieren“ (nächster Block erst, wenn der davor fertig ist); normal und Konferenz zusammengelegt; alle Regeln im Reiter Terminierung',
      'Pokal: Runden wie Spieltage umschalten; Liga als Zahl am Namen (blau Profitopf, orange Amateurtopf); Bundesland unter dem Namen, auch in der Liga',
      'Nichts verschiebt sich mehr beim Eintragen; Form-Spalte nur so breit wie 5 Spiele',
      'Start: ausgeschiedene Pokalvereine grau, beim Überfahren Runde, Ergebnis, Gegner',
      'Chronik: Überraschung = Sieg gegen höhere Liga, Sensation = 5.000 Ansehen Unterschied',
      'DFB-Pokal: keine zweiten Startplätze, dafür 8 aus der 3. Bundesliga',
      '1. Saison ohne (M), (CL) usw.; Ansehen ohne echte Europapokal-, DFB-Pokal- und Landespokal-Punkte',
      'Titelsammler: Rechner-Spalten wieder schlicht'
    ] },
    { d: '2026-12-19', t: '19:54', punkte: [
      'Europapokal: 1–4 CL, 5–6 EL, 7 ECL, Pokalsieger EL (ist er schon unter den ersten 6: 7. EL, 8. ECL)',
      'Tabelle vor dem Start: Europapokal bzw. Absteiger oben, Aufsteiger unten, dazwischen nach Ansehen',
      'Neue Terminierung in Blöcken (1.–6., dann je 4, Rückrunde neu), neue Anstoßzeiten je Liga, letzte 2 Spieltage alle gleichzeitig',
      'Topspiele nach Ansehen und aktuellem Erfolg, regional nach Anreise; jeder Verein hat jeden Termin mindestens einmal',
      'Neuer Reiter „Terminierung“ in jeder Liga: Blöcke, wie oft und wann'
    ] },
    { d: '2026-12-19', t: '17:53', punkte: [
      'Meister nur noch mit (M), ohne extra (CL)',
      'Pokalsieger mit (EL) (P), wenn er nicht über die Liga in die Champions League kommt'
    ] },
    { d: '2026-12-19', t: '17:08', punkte: [
      'Tabellen: (M) Meister, (P) Pokalsieger, (CL) (EL) (ECL), (Auf) und (Ab) aus der Saison davor hinter den Vereinen; im DFB-Pokal nur (P)',
      'Spiel im Spielplan überfahren: die beiden Vereine sind in der Tabelle hervorgehoben',
      'Titelsammler: Deutscher Meister (Bundesliga, DDR, Rechner), Deutscher Pokal (DFB, FDGB, Rechner), Landespokal; „andere Ligatitel“ entfernt'
    ] },
    { d: '2026-12-19', t: '16:51', punkte: [
      'Titelsammler: je Titel links real, rechts im Rechner (Deutscher Meister, DFB-Pokal, Landespokal); DDR und FDGB nur real',
      'Startseite: nur der Bundesliga-Meister golden, sonst nur Aufsteiger und Relegation farbig',
      'Saisonabschluss als eigener Reiter neben Ansehen, Hinweis auf der Startseite entfernt'
    ] },
    { d: '2026-12-19', t: '16:28', titel: 'Startseite', punkte: [
      'Neue Kachel Ruhmeshalle: Top 50 nach Titeln (Meister mit DM und DDR, DFB- und FDGB-Pokal, Landespokale)',
      'Mein Verein von der Startseite entfernt, die Chronik füllt jetzt die Höhe rechts',
      'DFB-Pokal: Vereine, die noch dabei sind, nach Profi- und Amateurtopf getrennt',
      'Ansehen Top 50 übersichtlicher: Kopf je Spalte, Streifen, Trennlinien'
    ] },
    { d: '2026-12-19', t: '16:14', punkte: [
      'Startseite: Schild „Mein Verein“ neben dem Vereinsnamen entfernt'
    ] },
    { d: '2026-12-19', t: '16:10', titel: 'Startseite', punkte: [
      'Startseite selbst anpassen: Kacheln verschieben, Breite wählen, ausblenden; Inhalte passen sich der Breite an',
      'Ligen: ganze Zeile leicht eingefärbt (Platz 1 golden, Champions League blau, Aufstieg grün, Relegation orange)',
      'DFB-Pokal unter den Ligen, neu gestaltet; Ansehen als Top 50 unten über die ganze Breite'
    ] },
    { d: '2026-12-19', t: '15:52', punkte: [
      'Startseite: Zonen (Europapokal, Aufstieg, Relegation) farbig vor den Top 3 jeder Liga, Ansehen Top 20 oben rechts, „Als Nächstes dran“ entfernt',
      'Ansehen: Pfeil mit Zahl für gewonnene oder verlorene Plätze, Bundesland klein unter dem Namen',
      'Ansehen aufgeteilt in Ligaplätze, Europapokal, DFB-Pokal, Landespokal und Titel',
      'Neuer Reiter „So entsteht das Ansehen“, einfach erklärt mit Bildern'
    ] },
    { d: '2026-12-19', t: '15:38', punkte: [
      'Hauptmenü: „Speichern & Laden“ statt Spielstände, den Stand beliebig oft unter eigenem Namen speichern',
      'Einstellungen nur noch im Hauptmenü (eigene Seite), Teilnehmerzahl der Landespokale entfernt',
      'Laufband unten im Hauptmenü entfernt'
    ] },
    { d: '2026-12-19', t: '15:17', titel: 'Neues Hauptmenü', punkte: [
      'Hauptmenü wie bei den Fußball-Managern um 2013: Vereinsfarben, großes Wappen, Fenster, Handy mit den Neuigkeiten',
      'Farbe im Hauptmenü kommt aus dem Wappen von „Mein Verein“, in den Einstellungen änderbar'
    ] },
    { d: '2026-12-19', t: '15:00', titel: 'Retro-Menü', punkte: [
      'Hauptmenü im Stil der Fußballspiele um 2005, mit Laufband unten (Pfeiltasten wählen)',
      'Tabellen sortieren: Klick auf den Spaltenkopf (höchste, niedrigste, normal)',
      'Pokal: Verlierer leicht ausgegraut statt Sieger grün',
      'Alles größer auf großen Bildschirmen, Tabelle und Spieltag passen ohne Scrollen',
      'Umschalter Gesamt/Heim/… und „Danach: …“ unter dem Spieltag entfernt'
    ] },
    { d: '2026-12-19', t: '14:41', punkte: [
      'Neuigkeiten im Hauptmenü: hier steht nach jedem Update, was neu ist'
    ] },
    { d: '2026-12-19', t: '14:33', punkte: [
      'Wappen flackern beim Eintragen nicht mehr (App)',
      '„gespeichert“ oben verschiebt die Kopfleiste nicht mehr',
      'Minus bei einem offenen Spiel trägt direkt 0:0 ein',
      '„Spieltag leeren“ rechts in der Spieltagsleiste'
    ] },
    { d: '2026-12-19', t: '14:13', titel: 'Windows-App 1.2', punkte: [
      'Eigene Titelleiste: die Kopfleiste mit den Windows-Knöpfen',
      'Wie ein Programm: kein Markieren, keine Hand als Mauszeiger',
      'Vollbild (F11) und Zoom werden gemerkt',
      'Updates auch für die App selbst, ohne Neuinstallation'
    ] },
    { d: '2026-12-17', t: '16:01', titel: 'Windows-App 1.1', punkte: [
      'App startet sofort, auch ohne Internet',
      'Updates kommen im Hintergrund („Neue Version geladen“)'
    ] },
    { d: '2026-12-17', t: '15:17', punkte: [
      'Startbildschirm mit Fortsetzen, Neues Spiel und Spielständen',
      'Mehrere Spielstände nebeneinander',
      'Windows-App mit Installer'
    ] },
    { d: '2026-12-15', t: '18:24', punkte: [
      'Ansehen: altes und neues System verbunden',
      'Simulation ohne Vereinsstärken, reiner Zufall zum Testen',
      'Vereinsseite: Ligaspielplan und Pokale getrennt, Ansehen als eine Zeile je Saison'
    ] },
    { d: '2026-12-15', t: '15:48', punkte: [
      'Daten geprüft und korrigiert: Pokalendspiele, Landespokale, Ligahistorie, Stadien'
    ] }
  ];
})(globalThis.FR = globalThis.FR || {});
