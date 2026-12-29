// Baut js/titel.js: reale Titel und Endspiele (DFB-Pokal, FDGB-Pokal, Deutsche Meister, DDR-Meister, Landespokale).
// Aufruf: node tools/build-titles.js
// Quellen: DFB „Bisherige Sieger“, Wikipedia (Meister, FDGB-Pokal, Landespokale), Stand Dezember 2026.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = {};
require(path.join(root, 'data.js'));
const TEAMS = window.FR_TEAMS;
const LAND = require('./landespokal-real.js');
const { auswaerts: AUSW, ...LANDFIN } = require('./landesfinale-real.js');
const gast = (key, y) => (' ' + AUSW[key] + ' ').includes(' ' + y + ' ');

const norm = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[.\-\/']/g, ' ').replace(/\s+/g, ' ').trim();
const byName = {};
TEAMS.forEach(t => { byName[norm(t[1])] = t[0]; });

// Historische Namen, Umbenennungen, Fusionen und Traditionsnachfolger -> Verein im Rechner.
// '' heißt: Verein ist nicht im Rechner (nur Name, kein Wappen, kein Titel).
const ALIAS = {
  // DFB- und FDGB-Pokal
  'Werder Bremen': 't005', 'VfL Bochum': 't018', 'Meidericher SV': 't030', 'Energie Cottbus': 't034',
  'Alemannia Aachen': 't043', 'Arminia Bielefeld': 't024', 'Bayer 05 Uerdingen': 't101', 'VfB Leipzig': 't084',
  'Hertha BSC Amateure': 't011', 'SK Rapid Wien': '', 'First Vienna FC': '', 'Luftwaffen-SV Hamburg': '', 'RB Leipzig': '',
  'BSG Waggonbau Dessau': 't497', 'BSG Gera Süd': 't240', 'BSG EHW Thale': 't552', 'BSG KWU Erfurt': 't053',
  'SG Deutsche Volkspolizei Dresden': 't037', 'SC Chemie Halle-Leuna': 't059', 'BSG Einheit Pankow': '', 'ZSK Vorwärts Berlin': 't492', 'ZASK Vorwärts Berlin': 't492',
  'FC Vorwärts Berlin': 't492', 'FC Vorwärts Frankfurt': 't492', 'BSG Motor Zwickau': 't069', 'BSG Sachsenring Zwickau': 't069',
  'SC Wismut Karl-Marx-Stadt': 't033', 'SC Empor Rostock': 't029', 'SC Chemie Halle': 't059', 'SC Lokomotive Leipzig': 't084',
  'SC Einheit Dresden': 't136', 'SC Dynamo Berlin': 't085', 'SC Motor Jena': 't058', 'BSG Chemie Zeitz': '', 'SC Leipzig': 't084',
  'SC Aufbau Magdeburg': 't046', 'BSG Lokomotive Stendal': 't223', 'FC Karl-Marx-Stadt': 't056', 'Berliner FC Dynamo': 't085',
  'FC Rot-Weiß Erfurt': 't053', '1. FC Dynamo Dresden': 't037', 'PSV Schwerin': 't409', 'Eisenhüttenstädter FC Stahl': 't493',
  // Landespokale
  '1. FC Heidenheim': 't036', 'VfL Heidenheim': 't036', '1. FC Neubrandenburg': 't420', '1. FC Pforzheim': 't268',
  '1. FC Rielasingen-Arlen': 't278', '1. SC Norderstedt': 't089', '1. SSV Ulm 1928': 't066', 'SSV Ulm 1846': 't066',
  'BC Augsburg': 't019', 'BFC Hertha 92': 't011', 'BFC Preussen': 't218', 'BFC Viktoria 1889': 't088', 'BTuFC Viktoria 1889': 't088',
  'FC Viktoria 1889 Berlin': 't088', 'BSV Rehden': 't119', 'Berliner AK 07': 't087', 'Berliner SV 1892': 't1309',
  'Bischofswerdaer FV': 't231', 'Eintracht Singen': 't1960', 'Eintracht Trier': 't070', 'FC Altona 93': 't100',
  'FC Germania Metternich': 't1835', 'FC Kilia Kiel': 't210', 'FC Sachsen Leipzig': 't139', 'FC Stahl Brandenburg': 't528',
  'FSV Lok/Altmark Stendal': 't223', 'FV 09 Breidenbach': 't1744', 'FV 09 Weinheim': 't704', 'FV Lörrach': 't1980',
  'Germania Okriftel': 't1717', 'Germania Wiesbaden': 't1765', 'Kehler FV': 't1991', 'Kickers Emden': 't091',
  'LR Ahlen': 't064', 'Leher TS': 't327', 'Phönix Lübeck': 't128', 'Preußen Münster': 't047', 'Reinickendorfer Füchse': 't228',
  'Rostocker FC': 't427', 'Rot-Weiß Frankfurt': 't823', 'SC Concordia Hamburg': 't205', 'SC Tasmania 1900 Berlin': 't220',
  'SC Viktoria Köln': 't073', 'SC Wiedenbrück 2000': 't106', 'SG Düren 99': 't293', 'SG Eintracht Bad Kreuznach': 't814',
  'SG Heidelberg-Kirchheim': 't2002', 'SG Oberschöneweide': 't020', 'SSVg Velbert': 't116', 'SV Alemannia Waldalgesheim': 't826',
  'SV Elversberg': 't050', 'SV Germania Schöneiche': 't224', 'SV Hasborn': 't835', 'SV Viktoria Goch': 't762', 'SV Wehen': 't041',
  'SV Weil': 't2046', 'Saar 05 Saarbrücken': 't836', 'Schleswig 06': 't940', 'SpVgg Blau-Weiß 1890 Berlin': 't226',
  'SpVgg EGC Wirges': 't180', 'SpVgg Weiden': 't164', 'Spvgg Andernach': 't888', 'TSG 1899 Hoffenheim': 't016',
  'TSG Backnang 1919': 't273', 'TSV Steinbach': 't102', 'TuS Paderborn-Neuhaus': 't026', 'TuS Rot-Weiß Koblenz': 't297',
  'Türkgücü München': 't166', 'USC Paloma': 't394', 'VfL Halle 1896': 't150', 'VfR Wormatia Worms': 't107',
  'VfV Hildesheim': 't127', 'Viktoria Aschaffenburg': 't111', 'Weiche Flensburg': 't079', 'Würzburger Kickers': 't055',
  'VfB Wissen': 't1905', 'Einbecker SV 05': 't1211', 'SV 1910 Kahla': 't588',
  // Fusionen und Nachfolger (geprüft am 23.12.2026): der heutige Verein ist aus dem Pokalsieger oder dessen
  // Fußballabteilung hervorgegangen
  'Greifswalder SC': 't206', 'Torgelower SV Greif': 't1034', 'SV Blau-Weiß Parchim': 't1030', 'VfR Schwenningen': 't1942',
  'SV Waldkirch': 't1964', 'FC Konstanz': 't734', 'VfL Konstanz': 't734', 'Frisia Husum': 't395',
  'TSV Verden': 't346', 'Raspo Elmshorn': 't214', 'FC Bremerhaven': 't340', 'SV Mettlach': 't1917',
  'SC Neukirchen': 't1773', 'SpVgg Neckarsulm': 't2009', 'SG Wilmersdorf': 't1309', 'Hastedter TSV': 't326',
  'SpVgg Eintracht Höhr-Grenzhausen': 't1846', 'TSV Osterholz-Tenever': 't1043', 'TuSpo Ziegenhain': 't821', 'Wolfenbütteler SV': 't320',
  'SGO Bremen': 't1044', 'SSV Mülheim': 't853', 'Roland Delmenhorst': 't131',
  'VfB Gießen': 't182',
  // ausdrücklich nicht derselbe Verein
  'Eintracht Haiger': '', 'Karlsruher FV': '', '1. FC Wolfsburg': '', 'ESC Ulm': '',
  'Stuttgarter SC': '', 'Sportfreunde Lebenstedt': '', 'Sportfreunde Salzgitter': '', 'TuS Celle': '', 'ATSV 1860 Bremen': '', 'TSR Olympia Wilhelmshaven': '', 'SpVgg Bad Homburg': '',
  'SC Birkenfeld': '', 'VfL Hamm/Sieg': '', 'Borussia Kiel': '', 'VfB Kiel': '', 'SV 07 Nauheim': '', 'VfL Kirchheim/Teck': '',
  'Spandauer SV': '', 'SC Wacker 04 Berlin': '', 'FC Germania Friedrichsfeld': '', 'SV Saal a. d. Donau': '', 'ASV Landau': '',
  'SVN Zweibrücken': '', 'VfL Trier': '', 'Polizei SV Bremen': '', 'Wernigeröder SV Rot-Weiß': '',
  'SV Norden-Nordwest': '', 'Sportfreunde Herdorf': '', 'Fortuna Kottenheim': '',
  'FC Germania Dattenfeld': '', 'TSV Germania Windeck': '', 'SKV Mörfelden': '', 'Olympia Lampertheim': '', 
  'Borussia Hannover': '', 'Friesen Hänigsen': '', 'RSV Würges': '', 'SG Westend Frankfurt': '', 'SpVgg Lindau 1919': '',
  'SpVgg Preußen Hameln': '', 'Magdeburger SV 90 Preußen': '', 'SC 07 Bad Neuenahr': '',
  'ESV Lok Cottbus': '', '1. FC Gera 03': '', 'FC 1911 Horchheim': ''
};

// Nur für die Finalgegner der Landespokale (keine Titel): Schreibweisen, Umbenennungen, Nachfolger
const GEGNER = {
  'Wacker Burghausen': 't052', 'Würzburger FV': 't249', 'Hertha Zehlendorf': 't147', 'VfB Hermsdorf': 't1327', 'SFC Stern 1900': 't489',
  'Tasmania Berlin': 't220', 'SV Sparta Lichtenberg': 't485', 'Eintracht Mahlsdorf': 't229', 'Union Oberschöneweide': 't020',
  'Türkspor Berlin': 't525', 'SG Charlottenburg': 't491', 'FSV 63 Luckenwalde': 't142', 'FV Motor Eberswalde': 't1339', 'TSV Lesum': 't1048',
  'Bremerhaven 93': 't189', 'TuS Bremerhaven 93': 't189', 'Vatan Spor Bremen': 't316', 'Germania Schnelsen': 't406', 'KS Polonia Hamburg': 't1009',
  'SC Condor': 't400', 'SV Buchonia Flieden': 't299', 'Viktoria Griesheim': 't1753', 'Borussia Fulda': 't1749', 'FC Neubrandenburg': 't420',
  'Greifswalder SV 04': 't206', 'Torgelower FC Greif': 't1034', 'Lüneburger SK': 't126', 'Freie Turnerschaft Braunschweig': 't198',
  'Rot-Weiß Hasborn-Dautweiler': 't835', 'FC Wismut Aue': 't033', 'VfB Sangerhausen': 't523', 'SC Comet Kiel': 't961', 'Flensburg 08': 't079',
  'Husumer SV': 't395', 'FSV Wismut Gera': 't240', '1. Suhler SV': 't143', 'SSV Erfurt-Nord': 't239', 'Schönebecker SV 1861': 't1373'
};

const resolve = (name, miss) => {
  if (Object.prototype.hasOwnProperty.call(ALIAS, name)) return ALIAS[name];
  const id = byName[norm(name)];
  if (id) return id;
  if (miss) miss.add(name);
  return '';
};

// DFB-Pokal-Endspiele (Jahr des Endspiels, Sieger, Finalgegner, Ergebnis aus Sicht des Siegers)
const DFB = `2026|FC Bayern München|VfB Stuttgart|3:0
2025|VfB Stuttgart|Arminia Bielefeld|4:2
2024|Bayer 04 Leverkusen|1. FC Kaiserslautern|1:0
2023|RB Leipzig|Eintracht Frankfurt|2:0
2022|RB Leipzig|SC Freiburg|1:1 n.V., 4:2 i.E.
2021|Borussia Dortmund|RB Leipzig|4:1
2020|FC Bayern München|Bayer 04 Leverkusen|4:2
2019|FC Bayern München|RB Leipzig|3:0
2018|Eintracht Frankfurt|FC Bayern München|3:1
2017|Borussia Dortmund|Eintracht Frankfurt|2:1
2016|FC Bayern München|Borussia Dortmund|0:0 n.V., 4:3 i.E.
2015|VfL Wolfsburg|Borussia Dortmund|3:1
2014|FC Bayern München|Borussia Dortmund|2:0 n.V.
2013|FC Bayern München|VfB Stuttgart|3:2
2012|Borussia Dortmund|FC Bayern München|5:2
2011|FC Schalke 04|MSV Duisburg|5:0
2010|FC Bayern München|SV Werder Bremen|4:0
2009|SV Werder Bremen|Bayer 04 Leverkusen|1:0
2008|FC Bayern München|Borussia Dortmund|2:1 n.V.
2007|1. FC Nürnberg|VfB Stuttgart|3:2 n.V.
2006|FC Bayern München|Eintracht Frankfurt|1:0
2005|FC Bayern München|FC Schalke 04|2:1
2004|SV Werder Bremen|Alemannia Aachen|3:2
2003|FC Bayern München|1. FC Kaiserslautern|3:1
2002|FC Schalke 04|Bayer 04 Leverkusen|4:2
2001|FC Schalke 04|1. FC Union Berlin|2:0
2000|FC Bayern München|SV Werder Bremen|3:0
1999|SV Werder Bremen|FC Bayern München|1:1 n.V., 5:4 i.E.
1998|FC Bayern München|MSV Duisburg|2:1
1997|VfB Stuttgart|FC Energie Cottbus|2:0
1996|1. FC Kaiserslautern|Karlsruher SC|1:0
1995|Borussia Mönchengladbach|VfL Wolfsburg|3:0
1994|SV Werder Bremen|Rot-Weiss Essen|3:1
1993|Bayer 04 Leverkusen|Hertha BSC Amateure|1:0
1992|Hannover 96|Borussia Mönchengladbach|0:0 n.V., 4:3 i.E.
1991|SV Werder Bremen|1. FC Köln|1:1 n.V., 4:3 i.E.
1990|1. FC Kaiserslautern|SV Werder Bremen|3:2
1989|Borussia Dortmund|SV Werder Bremen|4:1
1988|Eintracht Frankfurt|VfL Bochum|1:0
1987|Hamburger SV|Stuttgarter Kickers|3:1
1986|FC Bayern München|VfB Stuttgart|5:2
1985|Bayer 05 Uerdingen|FC Bayern München|2:1
1984|FC Bayern München|Borussia Mönchengladbach|1:1 n.V., 7:6 i.E.
1983|1. FC Köln|SC Fortuna Köln|1:0
1982|FC Bayern München|1. FC Nürnberg|4:2
1981|Eintracht Frankfurt|1. FC Kaiserslautern|3:1
1980|Fortuna Düsseldorf|1. FC Köln|2:1
1979|Fortuna Düsseldorf|Hertha BSC|1:0 n.V.
1978|1. FC Köln|Fortuna Düsseldorf|2:0
1977|1. FC Köln|Hertha BSC|1:1 n.V., Wdh. 1:0
1976|Hamburger SV|1. FC Kaiserslautern|2:0
1975|Eintracht Frankfurt|MSV Duisburg|1:0
1974|Eintracht Frankfurt|Hamburger SV|3:1 n.V.
1973|Borussia Mönchengladbach|1. FC Köln|2:1 n.V.
1972|FC Schalke 04|1. FC Kaiserslautern|5:0
1971|FC Bayern München|1. FC Köln|2:1 n.V.
1970|Kickers Offenbach|1. FC Köln|2:1
1969|FC Bayern München|FC Schalke 04|2:1
1968|1. FC Köln|VfL Bochum|4:1
1967|FC Bayern München|Hamburger SV|4:0
1966|FC Bayern München|Meidericher SV|4:2
1965|Borussia Dortmund|Alemannia Aachen|2:0
1964|TSV 1860 München|Eintracht Frankfurt|2:0
1963|Hamburger SV|Borussia Dortmund|3:0
1962|1. FC Nürnberg|Fortuna Düsseldorf|2:1 n.V.
1961|SV Werder Bremen|1. FC Kaiserslautern|2:0
1960|Borussia Mönchengladbach|Karlsruher SC|3:2
1959|Schwarz-Weiß Essen|Borussia Neunkirchen|5:2
1958|VfB Stuttgart|Fortuna Düsseldorf|4:3 n.V.
1957|FC Bayern München|Fortuna Düsseldorf|1:0
1956|Karlsruher SC|Hamburger SV|3:1
1955|Karlsruher SC|FC Schalke 04|3:2
1954|VfB Stuttgart|1. FC Köln|1:0 n.V.
1953|Rot-Weiss Essen|Alemannia Aachen|2:1
1943|First Vienna FC|Luftwaffen-SV Hamburg|3:2 n.V.
1942|TSV 1860 München|FC Schalke 04|2:0
1941|Dresdner SC|FC Schalke 04|2:1
1940|Dresdner SC|1. FC Nürnberg|2:1 n.V.
1939|1. FC Nürnberg|SV Waldhof Mannheim|2:0
1938|SK Rapid Wien|FSV Frankfurt|3:1
1937|FC Schalke 04|Fortuna Düsseldorf|2:1
1936|VfB Leipzig|FC Schalke 04|2:1
1935|1. FC Nürnberg|FC Schalke 04|2:0`;

// FDGB-Pokal-Endspiele (Jahr des Endspiels, Spielzeit, Sieger, Finalgegner, Ergebnis)
const FDGB = `1991|1990/91|FC Hansa Rostock|Eisenhüttenstädter FC Stahl|1:0
1990|1989/90|1. FC Dynamo Dresden|PSV Schwerin|2:1
1989|1988/89|Berliner FC Dynamo|FC Karl-Marx-Stadt|1:0
1988|1987/88|Berliner FC Dynamo|FC Carl Zeiss Jena|2:0 n.V.
1987|1986/87|1. FC Lokomotive Leipzig|FC Hansa Rostock|4:1
1986|1985/86|1. FC Lokomotive Leipzig|1. FC Union Berlin|5:1
1985|1984/85|SG Dynamo Dresden|Berliner FC Dynamo|3:2
1984|1983/84|SG Dynamo Dresden|Berliner FC Dynamo|2:1
1983|1982/83|1. FC Magdeburg|FC Karl-Marx-Stadt|4:0
1982|1981/82|SG Dynamo Dresden|Berliner FC Dynamo|1:1 n.V., 5:4 i.E.
1981|1980/81|1. FC Lokomotive Leipzig|FC Vorwärts Frankfurt|4:1
1980|1979/80|FC Carl Zeiss Jena|FC Rot-Weiß Erfurt|3:1 n.V.
1979|1978/79|1. FC Magdeburg|Berliner FC Dynamo|1:0 n.V.
1978|1977/78|1. FC Magdeburg|SG Dynamo Dresden|1:0
1977|1976/77|SG Dynamo Dresden|1. FC Lokomotive Leipzig|3:2
1976|1975/76|1. FC Lokomotive Leipzig|FC Vorwärts Frankfurt|3:0
1975|1974/75|BSG Sachsenring Zwickau|SG Dynamo Dresden|2:2 n.V., 4:3 i.E.
1974|1973/74|FC Carl Zeiss Jena|SG Dynamo Dresden|3:1 n.V.
1973|1972/73|1. FC Magdeburg|1. FC Lokomotive Leipzig|3:2
1972|1971/72|FC Carl Zeiss Jena|SG Dynamo Dresden|2:1
1971|1970/71|SG Dynamo Dresden|Berliner FC Dynamo|2:1 n.V.
1970|1969/70|FC Vorwärts Berlin|1. FC Lokomotive Leipzig|4:2
1969|1968/69|1. FC Magdeburg|FC Karl-Marx-Stadt|4:0
1968|1967/68|1. FC Union Berlin|FC Carl Zeiss Jena|2:1
1967|1966/67|BSG Motor Zwickau|FC Hansa Rostock|3:0
1966|1965/66|BSG Chemie Leipzig|BSG Lokomotive Stendal|1:0
1965|1964/65|SC Aufbau Magdeburg|SC Motor Jena|2:1
1964|1963/64|SC Aufbau Magdeburg|SC Leipzig|3:2
1963|1962/63|BSG Motor Zwickau|BSG Chemie Zeitz|3:0
1962|1961/62|SC Chemie Halle|SC Dynamo Berlin|3:1
1960|1960|SC Motor Jena|SC Empor Rostock|3:2 n.V.
1959|1959|SC Dynamo Berlin|SC Wismut Karl-Marx-Stadt|0:0 n.V., Wdh. 3:2
1958|1958|SC Einheit Dresden|SC Lokomotive Leipzig|2:1 n.V.
1957|1957|SC Lokomotive Leipzig|SC Empor Rostock|2:1 n.V.
1956|1956|SC Chemie Halle-Leuna|ZASK Vorwärts Berlin|2:1
1955|1954/55|SC Wismut Karl-Marx-Stadt|SC Empor Rostock|3:2 n.V.
1954|1953/54|ZSK Vorwärts Berlin|BSG Motor Zwickau|2:1
1952|1951/52|SG Deutsche Volkspolizei Dresden|BSG Einheit Pankow|3:0
1950|1949/50|BSG EHW Thale|BSG KWU Erfurt|4:0
1949|1949|BSG Waggonbau Dessau|BSG Gera Süd|1:0`;

const miss = new Set();
const lab = y => (y - 1) + '/' + String(y).slice(-2);
const dfb = DFB.split('\n').map(l => {
  const [y, w, s, sc] = l.split('|');
  // Tschammerpokal 1935–1943: Wettbewerb je Kalenderjahr, deshalb nur das Jahr
  const row = [+y, +y <= 1943 ? y : lab(+y), w, resolve(w, miss), sc, s, resolve(s, miss)];
  if (/Amateure$/.test(s)) row.push(1); // Zweitvertretung: Wappen des Vereins, aber kein Titel
  if (gast('DFB', y)) row[8] = 1; // Sieger war Gast
  return row;
});
const fdgb = FDGB.split('\n').map(l => {
  const [y, sn, w, s, sc] = l.split('|');
  const row = [+y, sn, w, resolve(w, miss), sc, s, resolve(s, miss)];
  if (gast('FDGB', y)) row[8] = 1;
  return row;
});

// Deutsche Meister vor der Bundesliga und Bundesliga-Meister aus der geprüften Titelliste des alten Rechners
// tools/meister-real.json: [Jahr, de|bl, Name, Id] – Zuordnung mit Fusionen/Nachfolgern geprüft
const meister = JSON.parse(fs.readFileSync(path.join(__dirname, 'meister-real.json'), 'utf8'))
  .map(r => [r[0], lab(r[0]), r[2], r[3], r[1]]).sort((a, b) => b[0] - a[0]);

// DDR-Meister 1950–1991 (DDR-Oberliga, 1990/91 NOFV-Oberliga): tools/ddr-meister-real.json [Jahr, Name, Id].
// 1956–1960 Kalenderjahr-Saisons. Turbine Halle 1952 -> Hallescher FC (erste Mannschaft 1954 an SC Chemie Halle-Leuna,
// das DFB-Datencenter führt die Saison unter dem HFC). Vorwärts Berlin -> 1. FC Frankfurt (Oder), Umzug 1971.
const ddr = JSON.parse(fs.readFileSync(path.join(__dirname, 'ddr-meister-real.json'), 'utf8'))
  .map(r => [r[0], r[0] >= 1956 && r[0] <= 1960 ? String(r[0]) : lab(r[0]), r[1], r[2]]).sort((a, b) => b[0] - a[0]);

// Landespokale: nur Titel für Vereine im Rechner
const land = {};
let landAll = 0, landMapped = 0, landReserve = 0;
const landMiss = {};
Object.keys(LAND).forEach(assoc => {
  LAND[assoc].split(';').forEach(e => {
    const y = +e.slice(0, 4), name = e.slice(5).trim();
    landAll++;
    if (/\(II\)$/.test(name)) { landReserve++; return; }
    const id = resolve(name);
    if (!id) { (landMiss[assoc] = landMiss[assoc] || []).push(y + ' ' + name); return; }
    landMapped++;
    (land[id] = land[id] || []).push([assoc, y]);
  });
});
Object.keys(land).forEach(id => land[id].sort((a, b) => b[1] - a[1]));

// Endspiele der Landespokale (nur Länder, deren Pokal es in echt gibt), neueste zuerst:
// [Jahr, Sieger, Id, Ergebnis, Finalgegner, Id, Kennung, Hinweis]; Kennung: 1 = Sieger Zweitvertretung, 2 = Gegner
// Zweitvertretung, 4 = Niedersachsenpokal der Amateure, 8 = Sieger war Gast. Ergebnis immer aus Sicht des Siegers. Ergebnis/Gegner leer = nicht bekannt.
const landfin = {}, finMiss = {};
const side = (n, assoc) => {
  const two = /\((II)\)$/.test(n), full = n.replace(/\s*\(II\)$/, ''), base = two ? full.replace(/ (II|Amateure)$/, '') : full;
  const m = new Set(), id = GEGNER[base] || resolve(base, m);
  if (m.size) (finMiss[assoc] = finMiss[assoc] || new Set()).add(base);
  return { name: two && base === full ? full + ' II' : full, id, two };
};
Object.keys(LANDFIN).forEach(assoc => {
  const fin = {}, seen = {};
  LANDFIN[assoc].split(';').forEach(e => { const m = /^(\d{4}A?):([^|]*)\|?(.*)$/.exec(e); if (fin[m[1]]) throw new Error(assoc + ' doppelt ' + m[1]); fin[m[1]] = [m[2], m[3]]; });
  landfin[assoc] = LAND[assoc].split(';').map(e => {
    const y = e.slice(0, 4), key = seen[y] ? y + 'A' : y; seen[y] = 1;
    const w = side(e.slice(5).trim(), assoc), f = fin[key]; delete fin[key];
    const am = key.length > 4 ? 4 : 0;
    if (!f) return [+y, w.name, w.id, '', '', '', (w.two ? 1 : 0) + am, ''];
    if (f[0][0] === '!') return [+y, w.name, w.id, '', '', '', (w.two ? 1 : 0) + am, f[0].slice(1)];
    const l = side(f[0], assoc);
    return [+y, w.name, w.id, f[1] === '?' ? '' : f[1], l.name, l.id, (w.two ? 1 : 0) + (l.two ? 2 : 0) + am + (gast(assoc, key) ? 8 : 0), ''];
  }).sort((a, b) => b[0] - a[0] || (a[6] & 4) - (b[6] & 4));
  if (Object.keys(fin).length) throw new Error(assoc + ' ohne Sieger: ' + Object.keys(fin).join(', '));
});

const out = '/* Automatisch erzeugt mit tools/build-titles.js – reale Endspiele und Titel.\n' +
  '   dfb/fdgb: [Jahr des Endspiels, Spielzeit, Sieger, Id, Ergebnis, Finalgegner, Id, Zweitvertretung, Sieger war Gast]\n' +
  '   meister: [Jahr, Spielzeit, Verein, Id, de|bl]   ddr: [Jahr, Spielzeit, Verein, Id]   land: {Id: [[Verband, Jahr des Endspiels]]}\n' +
  '   landfin: {Land: [[Jahr, Sieger, Id, Ergebnis, Finalgegner, Id, Kennung (1 Sieger II, 2 Gegner II, 4 Amateurpokal, 8 Sieger war Gast), Hinweis]]} */\n' +
  'window.FR_REAL = ' + JSON.stringify({ dfb, fdgb, meister, ddr, land, landfin }) + ';\n';
fs.writeFileSync(path.join(root, 'js', 'titel.js'), out);

console.log('DFB', dfb.length, 'FDGB', fdgb.length, 'DDR-Meister', ddr.length, 'Meister', meister.length, '(ohne Id: ' + meister.filter(m => !m[3]).map(m => m[0] + ' ' + m[2]).join(', ') + ')');
console.log('Landespokal: ' + landAll + ' Sieger, ' + landMapped + ' im Rechner, ' + landReserve + ' Zweitvertretungen, ' + (landAll - landMapped - landReserve) + ' nicht im Rechner');
if (miss.size) console.log('Finale ohne Zuordnung:', [...miss].join(' | '));
if (process.argv.includes('-v')) Object.keys(landMiss).forEach(k => console.log(k + ': ' + landMiss[k].join(', ')));
console.log('Landespokal-Endspiele: ' + Object.keys(landfin).map(k => k + ' ' + landfin[k].filter(r => r[4]).length + '/' + landfin[k].length + ' (' + landfin[k].filter(r => r[4] && !r[3]).length + ' ohne Ergebnis)').join(', '));
if (process.argv.includes('-f')) Object.keys(finMiss).forEach(k => console.log('## ' + k + '\n' + [...finMiss[k]].map(n => {
  const w = norm(n).split(' ').filter(x => x.length > 3), c = TEAMS.map(t => [t, w.filter(x => norm(t[1]).split(' ').some(y => y === x || (x.length > 6 && y.startsWith(x.slice(0, 7))))).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return n + ' ? ' + c.map(x => x[0][0] + ' ' + x[0][1] + ' [' + x[0][2] + ']').join(' | ');
}).join('\n')));
