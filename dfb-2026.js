/* 1. Hauptrunde DFB-Pokal 2026/2027.
   Quellen: https://www.dfb.de/news/erste-pokalrunde-osnabrueck-gegen-bayern-hebc-hamburg-gegen-bvb/
            https://de.wikipedia.org/wiki/DFB-Pokal_2026/27
   Stand 7.12.2026. Das Feld der realen 64 Vereine, soweit sie im Rechner stehen.
   Ein Bundesligist aus dieser Runde ist im Rechner gesperrt und fehlt hier.
   Der Rechner füllt den freien Platz nach der bestehenden Reihung aus Bundesliga und 2. Bundesliga.
   Wege laut Teilnehmerliste von diefalsche9.de (Stand Juni 2026). */
window.FR_DFB_2627={
  checked:'2026-12-07',
  sources:[
    'https://www.dfb.de/news/erste-pokalrunde-osnabrueck-gegen-bayern-hebc-hamburg-gegen-bvb/',
    'https://de.wikipedia.org/wiki/DFB-Pokal_2026/27'
  ],
  // Weg in den Pokal für Vereine außerhalb von Bundesliga und 2. Bundesliga 2025/26 (liga, sieger, finale)
  via:{
    "t038": ["liga", "3. Liga 2025/26, Platz 1"],
    "t034": ["liga", "3. Liga 2025/26, Platz 2"],
    "t057": ["liga", "3. Liga 2025/26, Platz 3"],
    "t030": ["liga", "3. Liga 2025/26, Platz 4"],
    "t055": ["liga", "Regionalliga Bayern 2025/26, bester Amateurverein"],
    "t280": ["liga", "Meister Oberliga Westfalen 2025/26"],
    "t060": ["sieger", "Baden"],
    "t096": ["sieger", "Berlin"],
    "t215": ["sieger", "Brandenburg"],
    "t321": ["sieger", "Bremen"],
    "t403": ["sieger", "Hamburg"],
    "t041": ["sieger", "Hessen"],
    "t029": ["sieger", "Mecklenburg-Vorpommern"],
    "t073": ["sieger", "Mittelrhein"],
    "t126": ["sieger", "Niedersachsen (Amateure)"],
    "t095": ["sieger", "Niedersachsen"],
    "t070": ["sieger", "Rheinland"],
    "t045": ["sieger", "Saarland"],
    "t033": ["sieger", "Sachsen"],
    "t059": ["sieger", "Sachsen-Anhalt"],
    "t062": ["sieger", "Westfalen"],
    "t128": ["sieger", "Schleswig-Holstein"],
    "t151": ["sieger", "Südbaden"],
    "t177": ["sieger", "Südwest"],
    "t058": ["sieger", "Thüringen"],
    "t074": ["sieger", "Württemberg"],
    "t028": ["finale", "Bayern – Sieger Würzburger Kickers schon über die Liga dabei"],
    "t751": ["finale", "Niederrhein – Sieger MSV Duisburg schon über die 3. Liga dabei"]},
  ids:[
    't038','t001','t403','t002','t070','t029','t007','t033','t016','t041',
    't003','t027','t010','t751','t009','t034','t019','t215','t012','t031',
    't020','t177','t008','t062','t013','t055','t014','t126','t005','t059',
    't006','t030','t050','t128','t026','t096','t004','t095','t036','t057',
    't023','t321','t015','t058','t035','t060','t021','t045','t011','t073',
    't017','t022','t018','t047','t025','t280','t037','t028','t039','t074',
    't024','t151','t046'
  ]
};
