/* Fußballrechner – feste Einstellungen: Ligapyramide, Regionen, Anstoßzeiten, Ansehen. */
(function (FR) {
  'use strict';

  // Ligapyramide. level: Spielklasse. up/down: feste Auf- und Abstiegsplätze, flexible Werte (flex) rechnet season.js
  // passend zur Ligagröße aus. Jede Saison hat ihre eigene Form (FR.leaguesOf):
  // früher: 4. Liga Nordost und Südwest über vier Regionalligen mit 16 Vereinen, dazu die Relegation der Zweiten
  // jetzt: eingleisige 4. Bundesliga, vier Regionalligen mit 16 und darunter vier Oberligen mit 14 Vereinen, ohne Relegation
  // Dazwischen liegt die Übergangssaison (season.umbau): noch die früheren Ligen, aber mit den Wechseln in die jetzige Form.
  // FR.LEAGUES_18: nur für Fußballwelten, die am 30.12.2026 begonnen haben (Regionalligen mit 18, noch ohne Oberligen).
  var BL = { id: 'BL', name: 'Bundesliga', short: 'BL', level: 1, size: 20, up: 0, down: 3 };
  var BL2 = { id: 'BL2', name: '2. Bundesliga', short: '2. BL', level: 2, size: 20, up: 3, down: 3 };
  var BL3 = { id: 'BL3', name: '3. Bundesliga', short: '3. BL', level: 3, size: 20, up: 3, down: 4 };
  var RG = [['RGN', 'Regionalliga Nord', 'RL N', 'NO', ['Niedersachsen', 'Bremen', 'Hamburg', 'Schleswig-Holstein', 'Mecklenburg-Vorpommern']],
    ['RGNO', 'Regionalliga Ost', 'RL O', 'NO', ['Berlin', 'Brandenburg', 'Sachsen-Anhalt', 'Sachsen', 'Thüringen']],
    ['RGW', 'Regionalliga West', 'RL W', 'SW', ['Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Saarland', 'Hessen']],
    ['RGS', 'Regionalliga Süd', 'RL S', 'SW', ['Bayern', 'Baden-Württemberg']]];
  var rgs = function (size) { return RG.map(function (r) { return { id: r[0], name: r[1], short: r[2], level: 5, size: size, up: 1, half: r[3], flex: true, states: r[4] }; }); };
  FR.LEAGUES_OLD = [BL, BL2, BL3,
    { id: 'L4NO', name: '4. Liga Nordost', short: '4. NO', level: 4, size: 18, up: 2, half: 'NO', flex: true },
    { id: 'L4SW', name: '4. Liga Südwest', short: '4. SW', level: 4, size: 18, up: 2, half: 'SW', flex: true }].concat(rgs(16));
  var bl4 = { id: 'BL4', name: '4. Bundesliga', short: '4. BL', level: 4, size: 20, up: 4, down: 4 };
  // Oberligen: je eine unter jeder Regionalliga, mit demselben Gebiet (rg: ihre Regionalliga)
  var ols = RG.map(function (r) { return { id: r[0].replace('RG', 'OL'), name: r[1].replace('Regionalliga', 'Oberliga'), short: r[2].replace('RL', 'OL'), level: 6, size: 14, half: r[3], flex: true, states: r[4], rg: r[0] }; });
  FR.LEAGUES_18 = [BL, BL2, BL3, bl4].concat(rgs(18));
  FR.LEAGUES_NEW = [BL, BL2, BL3, bl4].concat(rgs(16), ols);
  FR.RGS = RG.map(function (r) { return r[0]; });
  FR.OLS = ols.map(function (l) { return l.id; });
  FR.olOf = function (rg) { return rg.replace('RG', 'OL'); };
  // Ligen einer Saison (auch für eine Aufstellung {Liga: Vereine})
  FR.leaguesOf = function (season) { var x = season.leagues || season; return !x.BL4 ? FR.LEAGUES_OLD : x.OLN ? FR.LEAGUES_NEW : FR.LEAGUES_18; };
  // alle Ligen aller Formen, für alles über mehrere Saisons (Name, Höhe, Region sind überall gleich)
  FR.ALL_LEAGUES = FR.LEAGUES_NEW.slice(0, 4).concat(FR.LEAGUES_OLD.slice(3, 5), FR.LEAGUES_NEW.slice(4));
  FR.L = {};
  FR.ALL_LEAGUES.forEach(function (l) { FR.L[l.id] = l; });
  // Ligahöhe der Amateurligen: unter den Oberligen 7, in Saisons ohne Oberligen 6
  FR.amLevel = function (season) { return season.leagues.OLN ? 7 : 6; };

  // Aufgelöste Vereine und der Verein, in dem sie aufgehen (Historie zusammengelegt). In einem laufenden Spielstand gilt
  // das ab der nächsten Saison: state.gone[id] = erste Saison ohne den Verein (siehe core.js, „Aufgelöste Vereine“).
  // Seine Seite mit der eigenen Historie bleibt, gekennzeichnet als aufgelöst.
  FR.MERGED = { t723: 't2002' }; // SGK Heidelberg → SG HD-Kirchheim

  // Relegation zur 4. Liga (nur frühere Form, nicht mehr in der Übergangssaison): die beiden Zweiten einer Hälfte spielen
  // in Hin- und Rückspiel. FR.relOf: Relegationen einer Saison.
  FR.RELEGATION = { L4NO: ['RGN', 'RGNO'], L4SW: ['RGW', 'RGS'] };
  FR.relOf = function (season) { return season.umbau || season.leagues.BL4 ? {} : FR.RELEGATION; };

  // Bundesland -> Regionalliga
  FR.STATE_RG = {};
  RG.forEach(function (r) { r[4].forEach(function (s) { FR.STATE_RG[s] = r[0]; }); });
  FR.STATES = Object.keys(FR.STATE_RG).sort(function (a, b) { return a.localeCompare(b, 'de'); });
  FR.halfOfState = function (st) { var rg = FR.L[FR.STATE_RG[st]]; return rg ? rg.half : ''; };

  // Tabellenzonen (nur Anzeige). Europapokal in der Bundesliga: 1–4 CL, 5–6 EL, 7 ECL; der DFB-Pokalsieger spielt EL.
  // Steht er schon unter den ersten 6, bekommt die Liga einen EL-Platz mehr (5–7 EL, 8 ECL), siehe FR.euroSpots.
  // Zwischen 3. und 4. Bundesliga wechseln je vier Vereine. Saisons, die vor dem 31.12.2026 mit je drei abgeschlossen wurden, behalten
  // ihre drei (season.tausch = 3)
  FR.tausch = function (season) { return season.tausch || 4; };
  var UP3 = [1, 3, 'up', 'Aufstieg'], UP4 = [1, 4, 'up', 'Aufstieg'], DOWN3 = [18, 20, 'down', 'Abstieg'], DOWN4 = [17, 20, 'down', 'Abstieg'];
  FR.zonesOf = function (season, lid) {
    return { BL: [[1, 4, 'cl', 'Champions League'], [5, 6, 'el', 'Europa League'], [7, 7, 'ecl', 'Conference League'], DOWN3],
      BL2: [UP3, DOWN3], BL3: [UP3, FR.tausch(season) === 3 ? DOWN3 : DOWN4], BL4: [FR.tausch(season) === 3 ? UP3 : UP4, DOWN4] }[lid] || null;
  };

  // Anstoßzeiten je Liga: [Tag, Uhrzeit, Art, Anzahl, Gewicht]. Art: top (Topspiel), reg (regional, kurze Anreise),
  // konf (Konferenz: ein oder mehrere Spiele ohne besondere Regel). Gewicht: das wichtigere Topspiel bekommt 1.
  // final: alle gleichzeitig an den letzten beiden Spieltagen (Samstag). opener: Eröffnungsspiel mit dem Meister.
  FR.SLOTS = {
    BL:  { slots: [['Fr', '20:30', 'top', 1, 0.85], ['Sa', '15:30', 'konf', 6], ['Sa', '18:30', 'top', 1, 1], ['So', '15:30', 'reg', 1], ['So', '17:30', 'reg', 1]], final: ['Sa', '15:30'], opener: 'Fr|20:30' },
    BL2: { slots: [['Fr', '18:30', 'reg', 2], ['Sa', '13:30', 'konf', 4], ['Sa', '20:30', 'top', 1, 1], ['So', '13:30', 'konf', 3]], final: ['Sa', '13:30'] },
    BL3: { slots: [['Fr', '19:00', 'reg', 1], ['Sa', '14:00', 'konf', 5], ['Sa', '16:30', 'top', 1, 1], ['So', '13:30', 'reg', 1], ['So', '16:30', 'reg', 1], ['So', '19:30', 'reg', 1]], final: ['Sa', '14:00'] },
    BL4: { slots: [['Fr', '19:00', 'reg', 1], ['Sa', '14:00', 'konf', 5], ['Sa', '16:30', 'top', 1, 1], ['So', '13:30', 'reg', 1], ['So', '16:30', 'reg', 1], ['So', '19:30', 'reg', 1]], final: ['Sa', '14:00'] },
    L4:  { slots: [['Fr', '19:00', 'reg', 2], ['Sa', '14:00', 'konf', 3], ['Sa', '17:00', 'top', 1, 1], ['So', '14:00', 'konf', 3]], final: ['Sa', '14:00'] },
    RG:  { slots: [['Sa', '14:00', 'konf', 4], ['Sa', '17:00', 'top', 1, 1], ['So', '14:00', 'konf', 3]], final: ['Sa', '14:00'] },
    RG18: { slots: [['Sa', '14:00', 'konf', 5], ['Sa', '17:00', 'top', 1, 1], ['So', '14:00', 'konf', 3]], final: ['Sa', '14:00'] },
    OL:  { slots: [['Sa', '14:00', 'konf', 3], ['Sa', '17:00', 'top', 1, 1], ['So', '14:00', 'konf', 3]], final: ['Sa', '14:00'] }
  };
  // n: Vereine der Liga (die Regionalligen hatten kurz 18 statt 16)
  FR.slotsFor = function (lid, n) {
    if (FR.SLOTS[lid]) return FR.SLOTS[lid];
    return FR.L[lid].level === 6 ? FR.SLOTS.OL : FR.L[lid].level === 4 ? FR.SLOTS.L4 : n > 16 ? FR.SLOTS.RG18 : FR.SLOTS.RG;
  };
  // DFB-Pokal je Runde (Pokal unter der Woche: Di/Mi)
  // DFB-Pokal: Termine je Runde [Tag, Uhrzeit, Art, Anzahl]. Topspiel = Paarungen mit dem meisten Ansehen,
  // regional = kürzeste Anreise, Konferenz ohne Regel. Ab dem Viertelfinale sind alles Topspiele. Finale neutral.
  // Landespokale: dieselben Muster, auf die Zahl der Spiele umgerechnet; 1. Runde am Wochenende, danach unter der Woche,
  // Finale am Samstag (Finaltag der Amateure).
  FR.CUP_RULES = 2;
  FR.CUP_SLOTS = {
    '1. Runde': [['Fr', '18:00', 'reg', 6], ['Sa', '13:30', 'konf', 8], ['Sa', '16:30', 'konf', 8], ['Sa', '20:30', 'top', 2], ['So', '14:00', 'konf', 8]],
    '2. Runde': [['Di', '18:00', 'konf', 6], ['Di', '20:30', 'top', 2], ['Mi', '18:00', 'konf', 6], ['Mi', '20:30', 'top', 2]],
    'Achtelfinale': [['Di', '18:00', 'konf', 2], ['Di', '20:30', 'top', 2], ['Mi', '18:00', 'konf', 2], ['Mi', '20:30', 'top', 2]],
    'Viertelfinale': [['Di', '20:00', 'top', 2], ['Mi', '20:30', 'top', 2]],
    'Halbfinale': [['Di', '20:30', 'top', 1], ['Mi', '20:30', 'top', 1]],
    'Finale': [['Sa', '20:45', 'top', 1]]
  };
  // DFL-Pokal (96 Vereine): Termine wie im DFB-Pokal. 1. Runde an einem eigenen Wochenende
  // (Freitag bis Sonntag, wie die 1. Runde im DFB-Pokal), 2. Runde bis Halbfinale dienstags und mittwochs (die 2. Runde
  // hat doppelt so viele Spiele wie die 2. Runde im DFB-Pokal, die 3. Runde gleich viele), Finale am Samstag um 20:45,
  // neutral, an einem eigenen Wochenende nach der Saison.
  FR.DFL_SLOTS = {
    '1. Runde': FR.CUP_SLOTS['1. Runde'],
    '2. Runde': [['Di', '18:00', 'konf', 12], ['Di', '20:30', 'top', 4], ['Mi', '18:00', 'konf', 12], ['Mi', '20:30', 'top', 4]],
    '3. Runde': FR.CUP_SLOTS['2. Runde'],
    'Achtelfinale': FR.CUP_SLOTS.Achtelfinale,
    'Viertelfinale': FR.CUP_SLOTS.Viertelfinale,
    'Halbfinale': FR.CUP_SLOTS.Halbfinale,
    'Finale': FR.CUP_SLOTS.Finale
  };
  // frühere Formen des DFL-Pokals (alle Runden unter der Woche), nur für Pokale aus älteren Saisons
  FR.DFL_SLOTS_OLD = {
    gross: [['Di', '18:30', 'reg', 6], ['Di', '18:30', 'konf', 2], ['Di', '20:45', 'konf', 7], ['Di', '20:45', 'top', 1], ['Mi', '18:30', 'reg', 6], ['Mi', '18:30', 'konf', 2], ['Mi', '20:45', 'konf', 7], ['Mi', '20:45', 'top', 1]],
    mittel: [['Di', '18:30', 'konf', 4], ['Di', '20:45', 'konf', 3], ['Di', '20:45', 'top', 1], ['Mi', '18:30', 'konf', 4], ['Mi', '20:45', 'konf', 3], ['Mi', '20:45', 'top', 1]],
    'Achtelfinale': [['Di', '18:30', 'konf', 2], ['Di', '20:45', 'top', 2], ['Mi', '18:30', 'konf', 2], ['Mi', '20:45', 'top', 2]],
    'Viertelfinale': [['Di', '18:30', 'top', 1], ['Di', '20:45', 'top', 1], ['Mi', '18:30', 'top', 1], ['Mi', '20:45', 'top', 1]],
    'Halbfinale': [['Di', '20:45', 'top', 1], ['Mi', '20:45', 'top', 1]],
    'Finale': [['Mi', '20:45', 'top', 1]]
  };


  // DFL-Pokal: erreichte Runde (nicht aufaddiert), weniger als im DFB-Pokal; wer ein Freilos hat, beginnt in der 2. Runde. Gilt seit dem
  // 31.12.2026 für alle Saisons gleich, auch für die davor. Vorrunde: nur in Saisons einer früheren Form
  var DFL = { 'Vorrunde': 10, '1. Runde': 20, '2. Runde': 30, '3. Runde': 40, 'Achtelfinale': 70, 'Viertelfinale': 90, 'Halbfinale': 120, 'Finale': 160 }, DFL_SIEG = 35;
  // Ansehen = Vereinserfolg. Jede Saison bringt Punkte für den Ligaplatz, dazu Europapokal, Pokalrunden und Titel.
  // Ligaplatz nach Zonen: Mittelfeld von top (bester Platz) bis low (schlechtester), gleichmäßig dazwischen.
  // Aufstiegsplätze: 15 % über top, je Platz weiter oben + promo. Abstiegsplätze: 90 % von low, je Platz weiter unten − rel.
  // Bundesliga: Europapokalplätze (1–6) von euroTop bis euroLow, danach das Mittelfeld.
  // Der Letzte einer Liga hat immer mehr als der Meister der Liga darunter.
  FR.ANSEHEN = {
    levels: {
      1: { euro: 6, euroTop: 420, euroLow: 360, top: 336, low: 300, promo: 0, rel: 4 },
      2: { top: 200, low: 174, promo: 6, rel: 2 },
      3: { top: 112, low: 86, promo: 4, rel: 2 },
      4: { top: 38, low: 28, promo: 1, rel: 0.5 },
      5: { top: 19, low: 14.4, promo: 0, rel: 0.4 },
      6: { top: 8, low: 6.5, promo: 0.4, rel: 0.2 }
    },
    // Auf- und Absteiger in realen Tabellen je Ligahöhe (im Rechner zählen die tatsächlichen Wechsel)
    realZones: { 1: [0, 3], 2: [3, 3], 3: [3, 4], 4: [1, 3], 5: [1, 3], 6: [1, 2] },
    pool: 0, // Amateurliga im Rechner: kein Ansehen (Amateure sammeln es nur über die Pokale)
    meister: 180, // Meistertitel: Bundesliga, Deutscher Meister, DDR-Meister
    // Europapokal nach heutigem Schlüssel: 1–4 Champions League, 5 Europa League, 6 Conference League, Pokalsieger Europa League
    euro: { cl: 175, el: 130, ecl: 90 },
    // DFB-Pokal: erreichte Runde (nicht aufaddiert); der große Sprung ab dem Viertelfinale
    dfb: { '1. Runde': 40, '2. Runde': 55, 'Achtelfinale': 70, 'Viertelfinale': 120, 'Halbfinale': 150, 'Finale': 200 },
    dfbTitle: 50,
    dfl: DFL, dflTitle: DFL_SIEG,
    // Landespokal: Halbfinale, Finale und Titel überall gleich. Darunter je überstandener Runde perRound, gezählt ab der
    // 1. Runde (eine Vorrunde früherer Saisons zählt nicht): Mit 33–64 Vereinen 2. Runde 2, Achtelfinale 4, Viertelfinale 6 (auch mit Freilos).
    land: { perRound: 2, 'Halbfinale': 12, 'Finale': 18 },
    landTitle: 12,
    // Gewicht nach Alter: 1–5 ×2, 6–10 ×1,5, 11–20 ×1, danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr behalten nur
    // Saisons bis zur 3. Liga (Ligahöhe 1–3) und DFB-Pokal-Endspiele den Grundwert 0,25, alles andere zählt 0.
    weights: [[5, 2], [10, 1.5], [20, 1]], fade: 0.05, floor: 0.25, floorFrom: 35, keepLevel: 3,
    // Titel verblassen langsamer: bis 20 Jahre wie Saisons, danach jedes Jahr 0,02 weniger bis 0,4 (ab dem 50. Jahr).
    titleFade: 0.02, titleFloor: 0.4
  };

  // Werte für Saisons mit der 4. Bundesliga. Abstand vom Letzten einer Liga zum Meister der Liga darunter: Bundesliga zur 2. deutlich,
  // 2. zur 3. und 3. zur 4. klein, 4. Bundesliga zur Regionalliga und Regionalliga zur Oberliga wieder größer. Die Pokale gehen mit:
  // die späten Runden mit der Bundesliga, die Landespokale mit der Regionalliga; die ersten Runden bleiben.
  // Ältere Saisons und die echte Historie behalten die Werte oben (der DFL-Pokal ist überall gleich).
  FR.ANSEHEN_NEW = {
    levels: {
      1: { euro: 6, euroTop: 450, euroLow: 390, top: 366, low: 330, promo: 0, rel: 4 },
      2: { top: 200, low: 182, promo: 6, rel: 2 },
      3: { top: 128, low: 118, promo: 2, rel: 2 },
      4: { top: 78, low: 70, promo: 2, rel: 1 },
      5: { top: 33, low: 27, promo: 0, rel: 0.4 },
      6: { top: 11.5, low: 8, promo: 0.2, rel: 0.2 }
    },
    meister: 180, euro: { cl: 185, el: 140, ecl: 95 },
    dfb: { '1. Runde': 50, '2. Runde': 65, 'Achtelfinale': 85, 'Viertelfinale': 140, 'Halbfinale': 180, 'Finale': 240 }, dfbTitle: 60,
    dfl: DFL, dflTitle: DFL_SIEG,
    land: { '1. Runde': 2, '2. Runde': 4, 'Achtelfinale': 8, 'Viertelfinale': 13, 'Halbfinale': 20, 'Finale': 28 }, landTitle: 17
  };
  FR.ansehenWerte = function (season) { return season && season.leagues.BL4 ? FR.ANSEHEN_NEW : FR.ANSEHEN; };

  FR.VERSION = 2;
  FR.STORE_KEY = 'fussballrechner-neu';
})(globalThis.FR = globalThis.FR || {});
