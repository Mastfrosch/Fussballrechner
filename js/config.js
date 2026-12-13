/* Fußballrechner – feste Einstellungen: Ligapyramide, Regionen, Anstoßzeiten, Ansehen. */
(function (FR) {
  'use strict';

  // Ligapyramide. level: Spielklasse. up/down: feste Auf- und Abstiegsplätze,
  // flexible Werte (L4, Regionalligen) rechnet season.js passend zur Ligagröße aus.
  FR.LEAGUES = [
    { id: 'BL',   name: 'Bundesliga',        short: 'BL',    level: 1, size: 20, up: 0, down: 3, downTo: 'BL2' },
    { id: 'BL2',  name: '2. Bundesliga',     short: '2. BL', level: 2, size: 20, up: 3, down: 3, upTo: 'BL',  downTo: 'BL3' },
    { id: 'BL3',  name: '3. Bundesliga',     short: '3. BL', level: 3, size: 20, up: 3, down: 4, upTo: 'BL2', downTo: 'L4' },
    { id: 'L4NO', name: '4. Liga Nordost',   short: '4. NO', level: 4, size: 18, up: 2, half: 'NO', upTo: 'BL3', flex: true },
    { id: 'L4SW', name: '4. Liga Südwest',   short: '4. SW', level: 4, size: 18, up: 2, half: 'SW', upTo: 'BL3', flex: true },
    { id: 'RGN',  name: 'Regionalliga Nord', short: 'RL N',  level: 5, size: 16, up: 1, half: 'NO', upTo: 'L4NO', flex: true,
      states: ['Niedersachsen', 'Bremen', 'Hamburg', 'Schleswig-Holstein', 'Mecklenburg-Vorpommern'] },
    { id: 'RGNO', name: 'Regionalliga Ost',  short: 'RL O',  level: 5, size: 16, up: 1, half: 'NO', upTo: 'L4NO', flex: true,
      states: ['Berlin', 'Brandenburg', 'Sachsen-Anhalt', 'Sachsen', 'Thüringen'] },
    { id: 'RGW',  name: 'Regionalliga West', short: 'RL W',  level: 5, size: 16, up: 1, half: 'SW', upTo: 'L4SW', flex: true,
      states: ['Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Saarland', 'Hessen'] },
    { id: 'RGS',  name: 'Regionalliga Süd',  short: 'RL S',  level: 5, size: 16, up: 1, half: 'SW', upTo: 'L4SW', flex: true,
      states: ['Bayern', 'Baden-Württemberg'] }
  ];
  FR.L = {};
  FR.LEAGUES.forEach(function (l) { FR.L[l.id] = l; });
  FR.AMATEUR_LEVEL = 6;

  // Relegation zur 4. Liga: die beiden Zweiten einer Hälfte spielen in Hin- und Rückspiel.
  FR.RELEGATION = { L4NO: ['RGN', 'RGNO'], L4SW: ['RGW', 'RGS'] };

  // Bundesland -> Regionalliga
  FR.STATE_RG = {};
  FR.LEAGUES.forEach(function (l) { (l.states || []).forEach(function (s) { FR.STATE_RG[s] = l.id; }); });
  FR.STATES = Object.keys(FR.STATE_RG).sort(function (a, b) { return a.localeCompare(b, 'de'); });
  FR.halfOfState = function (st) { var rg = FR.L[FR.STATE_RG[st]]; return rg ? rg.half : ''; };

  // Tabellenzonen (nur Anzeige)
  FR.ZONES = {
    BL:  [[1, 4, 'cl', 'Champions League'], [5, 5, 'el', 'Europa League'], [6, 6, 'ecl', 'Conference League'], [18, 20, 'down', 'Abstieg']],
    BL2: [[1, 3, 'up', 'Aufstieg'], [18, 20, 'down', 'Abstieg']],
    BL3: [[1, 3, 'up', 'Aufstieg'], [17, 20, 'down', 'Abstieg']]
  };

  // Anstoßzeiten je Liga: [Tag, Uhrzeit, Art, Anzahl]. Art: top (Topspiel), reg (regional, kurze Anreise),
  // konf (Konferenz) oder leer. Topspiele in der Reihenfolge ihrer Wichtigkeit. final: Zeit am letzten Spieltag (alle gleichzeitig).
  FR.SLOTS = {
    BL:  { slots: [['Sa', '18:30', 'top', 1], ['Fr', '20:30', 'top', 1], ['Sa', '15:30', 'konf', 6], ['So', '15:30', 'reg', 1], ['So', '17:30', 'reg', 1]], final: ['Sa', '15:30'] },
    BL2: { slots: [['Sa', '20:30', 'top', 1], ['Fr', '18:30', 'reg', 2], ['Sa', '13:30', 'konf', 4], ['So', '13:30', 'konf', 3]], final: ['So', '15:30'] },
    BL3: { slots: [['Sa', '16:30', 'top', 1], ['Fr', '19:00', 'top', 1], ['Sa', '14:00', 'konf', 5], ['So', '13:30', 'reg', 1], ['So', '16:30', 'reg', 1], ['So', '19:30', 'reg', 1]], final: ['Sa', '14:00'] },
    L4:  { slots: [['Sa', '18:00', 'top', 1], ['Fr', '19:00', 'reg', 2], ['Sa', '14:00', 'konf', 4], ['So', '13:30', 'reg', 2]], final: ['Sa', '14:00'] },
    RG:  { slots: [['Sa', '16:00', 'top', 1], ['Fr', '18:00', 'reg', 2], ['Sa', '13:00', 'konf', 3], ['So', '13:00', '', 2]], final: ['Sa', '14:00'] }
  };
  FR.slotsFor = function (lid) {
    if (FR.SLOTS[lid]) return FR.SLOTS[lid];
    return FR.L[lid].level === 4 ? FR.SLOTS.L4 : FR.SLOTS.RG;
  };
  // DFB-Pokal je Runde (Pokal unter der Woche: Di/Mi)
  FR.CUP_SLOTS = {
    '1. Runde': [['Sa', '20:30', 'top', 2], ['Fr', '18:00', 'reg', 6], ['So', '16:30', 'reg', 4], ['Sa', '13:30', 'konf', 8], ['Sa', '16:30', 'konf', 8], ['So', '13:30', 'konf', 4]],
    '2. Runde': [['Di', '20:45', 'top', 2], ['Mi', '20:45', 'top', 2], ['Di', '18:00', '', 6], ['Mi', '18:00', '', 6]],
    'Achtelfinale': [['Di', '20:45', 'top', 2], ['Mi', '20:45', 'top', 2], ['Di', '18:00', '', 2], ['Mi', '18:00', '', 2]],
    'Viertelfinale': [['Di', '20:45', 'top', 2], ['Mi', '20:45', 'top', 2]],
    'Halbfinale': [['Di', '20:45', 'top', 1], ['Mi', '20:45', 'top', 1]],
    'Finale': [['Sa', '20:00', 'top', 1]]
  };
  FR.LAND_SLOTS = [['Mi', '19:30', 'top', 1], ['Di', '19:00', 'reg', 2], ['Mi', '19:00', '', 64]];

  // Ansehen: Punkte je Saison nach Spielklasse, Platzierung, Titel und Pokal.
  // Gewichtung nach Alter: letzte Saison voll, dann 18 Prozent weniger je Jahr, älter als 10 Jahre bleibt Tradition.
  // Ansehen: Punkte je Saison nach Spielklasse (Ligahöhe) und Platz. [Meister, Letzter], dazwischen gleichmäßig.
  // Zählt ab 2000/01 (real) und alle Saisons im Rechner, die jüngsten am stärksten; alte Saisons behalten einen Grundwert.
  FR.ANSEHEN = {
    // Der Letzte einer Liga hat immer mehr als der Meister der Liga darunter
    levels: { 1: [100, 51], 2: [50, 31], 3: [30, 19], 4: [18, 12], 5: [11, 8], 6: [7, 5], 7: [4, 3], 8: [2, 1] },
    pool: 6, // Amateurliga im Rechner (ohne Platz)
    // Gewicht nach Alter: 1–5 ×2, 6–10 ×1,5, 11–20 ×1, danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr behalten nur
    // Saisons bis zur 3. Liga (Ligahöhe 1–3), DFB-Pokal-Finale/-Sieg und Landespokal-Sieg den Grundwert 0,25, alles andere zählt 0.
    weights: [[5, 2], [10, 1.5], [20, 1]], fade: 0.05, floor: 0.25, floorFrom: 35, keepLevel: 3, keepDfb: ['Finale', 'Sieger'], keepLand: ['Sieger'],
    // nur im Rechner: Pokalrunden
    dfb: { '1. Runde': 1, '2. Runde': 2, 'Achtelfinale': 4, 'Viertelfinale': 6, 'Halbfinale': 9, 'Finale': 12, 'Sieger': 16 },
    land: { 'Halbfinale': 1, 'Finale': 2, 'Sieger': 3 }
  };

  FR.WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  FR.VERSION = 2;
  FR.STORE_KEY = 'fussballrechner-neu';
})(globalThis.FR = globalThis.FR || {});
