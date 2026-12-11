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

  // Anstoßzeiten je Liga. Reihenfolge = Attraktivität (erster Platz bekommt das Topspiel).
  // d: Tag relativ zum Freitag des Spieltags (0 Fr, 1 Sa, 2 So, 3 Mo).
  FR.SLOTS = {
    BL:  { normal: [[1, '18:30'], [2, '17:30'], [0, '20:30'], [2, '15:30'], [2, '19:30'], [1, '15:30'], [1, '15:30'], [1, '15:30'], [1, '15:30'], [1, '15:30']],
           final: [1, '15:30'] },
    BL2: { normal: [[1, '20:30'], [0, '18:30'], [0, '18:30'], [2, '13:30'], [2, '13:30'], [1, '13:00'], [1, '13:00'], [1, '13:00'], [2, '13:30'], [2, '13:30']],
           final: [2, '15:30'] },
    BL3: { normal: [[1, '16:30'], [0, '19:00'], [2, '16:30'], [1, '16:30'], [2, '13:30'], [1, '14:00'], [1, '14:00'], [1, '14:00'], [1, '14:00'], [1, '14:00']],
           final: [1, '13:30'] },
    L4:  { normal: [[0, '19:00'], [1, '14:00'], [2, '14:00'], [1, '14:00'], [2, '14:00'], [1, '14:00'], [1, '14:00'], [1, '14:00'], [1, '14:00']],
           final: [1, '14:00'] },
    RG:  { normal: [[0, '19:30'], [1, '14:00'], [2, '14:00'], [1, '14:00'], [2, '14:00'], [1, '14:00'], [1, '14:00'], [1, '14:00']],
           final: [1, '14:00'] }
  };
  FR.slotsFor = function (lid) {
    if (FR.SLOTS[lid]) return FR.SLOTS[lid];
    return FR.L[lid].level === 4 ? FR.SLOTS.L4 : FR.SLOTS.RG;
  };

  // Ansehen: Punkte je Saison nach Spielklasse, Platzierung, Titel und Pokal.
  // Gewichtung nach Alter: letzte Saison voll, dann 18 Prozent weniger je Jahr, älter als 10 Jahre bleibt Tradition.
  FR.ANSEHEN = {
    base: { 1: 1000, 2: 560, 3: 320, 4: 190, 5: 110, 6: 60, 7: 32, 8: 16, 9: 8, 10: 4 },
    champion: { 1: 600, 2: 160, 3: 100, 4: 70, 5: 45, 6: 20, 7: 10 },
    dfb: { r1: 15, r2: 35, af: 70, vf: 120, hf: 190, final: 280, win: 450 },
    land: { hf: 15, final: 30, win: 60 },
    decay: 0.82,
    window: 10,
    tradition: 0.04
  };

  FR.WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  FR.VERSION = 1;
  FR.STORE_KEY = 'fussballrechner-neu';
})(globalThis.FR = globalThis.FR || {});
