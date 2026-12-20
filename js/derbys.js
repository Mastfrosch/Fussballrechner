/* Fußballrechner – Derbys und Duelle (Recherche Dezember 2026, noch zur Prüfung).
   Vorrang (es gilt immer das Engste): recherchiertes Derby/Stadtderby, Duell mit festem Namen, Stadtderby (gleiche Stadt),
   Duell der Region (Reihenfolge in FR.REGIONS), Landesduell, Ostduell. */
(function (FR) {
  'use strict';
  // [Verein, Verein, D = Derby | B = Duell mit festem Namen, Name, Quellen]
  FR.DERBYS = [
    ["t001", "t002", "B", "Der Klassiker", "en.wikipedia \"German football rivalries\""],
    ["t001", "t013", "B", "Nord-Süd-Gipfel", "en.wikipedia \"German football rivalries\"; de.wikipedia \"Derby\" (Nord-Süd-Derby)"],
    ["t001", "t005", "B", "Nord-Süd-Klassiker", "en.wikipedia \"German football rivalries\"; de.wikipedia \"SV Werder Bremen\""],
    ["t001", "t007", "D", "Südderby", "en.wikipedia \"German football rivalries\""],
    ["t001", "t028", "D", "Münchner Stadtderby", "de.wikipedia \"Derby\", \"FC Bayern München\", \"TSV 1860 München\""],
    ["t001", "t017", "D", "Fränkisch-bayerisches Derby", "de.wikipedia \"Derby\", \"1. FC Nürnberg\"; en.wikipedia \"German football rivalries\""],
    ["t017", "t022", "D", "Frankenderby", "de.wikipedia \"Frankenderby\", \"1. FC Nürnberg\", \"SpVgg Greuther Fürth\"; en.wikipedia \"German football rivalries\""],
    ["t017", "t055", "D", "Frankenderby", "de.wikipedia \"Frankenderby\" (manchmal)"],
    ["t017", "t075", "D", "Frankenderby", "de.wikipedia \"Frankenderby\" (manchmal); \"1. FC Schweinfurt 05\" (fränkischer Rivale)"],
    ["t017", "t082", "D", "Frankenderby", "de.wikipedia \"Frankenderby\" (manchmal)"],
    ["t022", "t075", "D", "Frankenderby", "de.wikipedia \"1. FC Schweinfurt 05\""],
    ["t075", "t055", "D", "", "de.wikipedia \"1. FC Schweinfurt 05\" (größte Rivalität der Fans)"],
    ["t055", "t249", "D", "Würzburger Stadtderby", "de.wikipedia \"Würzburger Kickers\""],
    ["t082", "t251", "D", "", "de.wikipedia \"SpVgg Bayreuth\" (ausgeprägteste Rivalität)"],
    ["t028", "t044", "D", "S-Bahn-Derby", "de.wikipedia \"TSV 1860 München\", \"SpVgg Unterhaching\""],
    ["t019", "t028", "D", "", "de.wikipedia \"FC Augsburg\" (Regionalderby Schwaben–Altbayern), \"TSV 1860 München\"; en.wikipedia \"German football rivalries\""],
    ["t019", "t032", "D", "", "de.wikipedia \"FC Augsburg\", \"FC Ingolstadt 04\"; en.wikipedia \"German football rivalries\""],
    ["t019", "t248", "D", "Augsburger Stadtderby", "de.wikipedia \"FC Augsburg\""],
    ["t019", "t007", "D", "Schwabenderby", "de.wikipedia \"FC Augsburg\""],
    ["t040", "t032", "D", "Donauderby", "de.wikipedia \"SSV Jahn Regensburg\", \"FC Ingolstadt 04\"; en.wikipedia \"German football rivalries\""],
    ["t040", "t052", "D", "Ostbayern-Derby", "de.wikipedia \"SSV Jahn Regensburg\", \"SV Wacker Burghausen\""],
    ["t108", "t612", "D", "Allgäu-Derby", "de.wikipedia \"FC Memmingen\""],
    ["t108", "t066", "D", "", "de.wikipedia \"FC Memmingen\" (Lokalrivale)"],
    ["t007", "t063", "D", "Stuttgarter Stadtderby", "de.wikipedia \"Derby\", \"VfB Stuttgart\", \"Stuttgarter Kickers\"; en.wikipedia \"German football rivalries\""],
    ["t025", "t007", "D", "Baden-Württemberg-Derby", "de.wikipedia \"Derby\", \"Karlsruher SC\", \"VfB Stuttgart\"; en.wikipedia \"German football rivalries\""],
    ["t025", "t010", "D", "Badisches Derby", "de.wikipedia \"SC Freiburg\"; en.wikipedia \"German football rivalries\""],
    ["t016", "t010", "D", "Baden-Derby", "tsg-hoffenheim.de, scfreiburg.com, sport1, Sky"],
    ["t010", "t007", "D", "Baden-Württemberg-Derby", "de.wikipedia \"SC Freiburg\" (größte Rivalität; Name aus Freiburger Sicht)"],
    ["t010", "t1969", "D", "Freiburger Stadtderby", "de.wikipedia \"SC Freiburg\" (Ortskonkurrent)"],
    ["t036", "t051", "D", "Ostalbderby", "de.wikipedia \"1. FC Heidenheim\", \"VfR Aalen\"; en.wikipedia \"German football rivalries\""],
    ["t036", "t066", "D", "", "de.wikipedia \"1. FC Heidenheim\", \"SSV Ulm 1846\""],
    ["t036", "t270", "D", "", "de.wikipedia \"1. FC Heidenheim\" (älteste Rivalität)"],
    ["t066", "t110", "D", "", "de.wikipedia \"SSV Ulm 1846\" (größte Rivalen; zugleich Fanfreundschaft)"],
    ["t063", "t110", "D", "", "de.wikipedia \"Stuttgarter Kickers\""],
    ["t063", "t066", "D", "", "de.wikipedia \"Stuttgarter Kickers\""],
    ["t063", "t051", "D", "", "de.wikipedia \"Stuttgarter Kickers\", \"VfR Aalen\""],
    ["t063", "t036", "D", "", "de.wikipedia \"Stuttgarter Kickers\""],
    ["t051", "t110", "D", "", "de.wikipedia \"VfR Aalen\""],
    ["t074", "t273", "D", "", "de.wikipedia \"SG Sonnenhof Großaspach\" (Lokalderby)"],
    ["t060", "t264", "D", "Mannheimer Stadtderby", "de.wikipedia \"SV Waldhof Mannheim\", \"VfR Mannheim\""],
    ["t025", "t021", "D", "", "de.wikipedia \"Karlsruher SC\", \"1. FC Kaiserslautern\""],
    ["t025", "t060", "D", "", "de.wikipedia \"Karlsruher SC\", \"SV Waldhof Mannheim\""],
    ["t021", "t045", "D", "Südwestderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"1. FC Kaiserslautern\""],
    ["t021", "t060", "D", "Südwestderby", "de.wikipedia \"SV Waldhof Mannheim\", \"1. FC Kaiserslautern\""],
    ["t012", "t021", "D", "Rheinland-Pfalz-Derby", "de.wikipedia \"1. FSV Mainz 05\"; rheinpfalz.de, goal.com"],
    ["t021", "t113", "D", "", "de.wikipedia \"FK Pirmasens\", \"1. FC Kaiserslautern\" (erste große Rivalität)"],
    ["t113", "t078", "D", "", "de.wikipedia \"FK Pirmasens\" (Derbycharakter)"],
    ["t113", "t045", "D", "", "de.wikipedia \"FK Pirmasens\" (Derbycharakter)"],
    ["t113", "t1844", "D", "", "de.wikipedia \"FK Pirmasens\" (Derbycharakter)"],
    ["t107", "t021", "D", "", "de.wikipedia \"VfR Wormatia Worms\""],
    ["t107", "t012", "D", "", "de.wikipedia \"VfR Wormatia Worms\""],
    ["t107", "t070", "D", "", "de.wikipedia \"VfR Wormatia Worms\""],
    ["t107", "t1895", "D", "Wormser Stadtderby", "de.wikipedia \"VfR Wormatia Worms\""],
    ["t045", "t078", "D", "Saarlandderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"FC 08 Homburg\""],
    ["t045", "t050", "D", "Saarlandderby", "dfb.de, rheinpfalz.de"],
    ["t009", "t054", "D", "Mainderby", "de.wikipedia \"Derby\", \"Eintracht Frankfurt\"; en.wikipedia \"German football rivalries\""],
    ["t009", "t035", "D", "Hessenderby", "de.wikipedia \"SV Darmstadt 98\", \"Eintracht Frankfurt\"; en.wikipedia \"German football rivalries\""],
    ["t009", "t049", "D", "Frankfurter Stadtderby", "de.wikipedia \"Eintracht Frankfurt\", \"FSV Frankfurt\" (heute eher freundschaftlich)"],
    ["t009", "t012", "D", "Rhein-Main-Derby", "de.wikipedia \"1. FSV Mainz 05\", \"Eintracht Frankfurt\" (vor allem Medien)"],
    ["t035", "t054", "D", "", "de.wikipedia \"SV Darmstadt 98\" (größte Rivalität)"],
    ["t041", "t054", "D", "Hessenderby", "de.wikipedia \"SV Wehen Wiesbaden\""],
    ["t049", "t054", "D", "", "de.wikipedia \"FSV Frankfurt\""],
    ["t049", "t041", "D", "", "de.wikipedia \"FSV Frankfurt\""],
    ["t035", "t077", "D", "", "de.wikipedia \"SV Darmstadt 98\""],
    ["t035", "t840", "D", "Darmstädter Stadtderby", "de.wikipedia \"SV Darmstadt 98\""],
    ["t008", "t014", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Borussia Mönchengladbach\", \"1. FC Köln\""],
    ["t014", "t003", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Bayer 04 Leverkusen\", \"1. FC Köln\""],
    ["t014", "t027", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\", \"1. FC Köln\""],
    ["t027", "t008", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\" (Niederrhein-Derby)"],
    ["t027", "t003", "D", "Rheinisches Derby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"Fortuna Düsseldorf\", \"Bayer 04 Leverkusen\""],
    ["t003", "t008", "D", "Rheinisches Derby", "en.wikipedia \"German football rivalries\""],
    ["t027", "t030", "D", "Niederrhein-Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\" (auch Straßenbahn-Derby)"],
    ["t027", "t048", "D", "Niederrhein-Derby", "de.wikipedia \"Fortuna Düsseldorf\""],
    ["t027", "t1469", "D", "Düsseldorfer Stadtderby", "de.wikipedia \"Fortuna Düsseldorf\""],
    ["t027", "t1655", "D", "Düsseldorfer Stadtderby", "de.wikipedia \"Fortuna Düsseldorf\""],
    ["t014", "t072", "D", "Kölner Stadtderby", "de.wikipedia \"Derby\", \"SC Fortuna Köln\"; en.wikipedia \"German football rivalries\""],
    ["t014", "t073", "D", "Kölner Stadtderby", "en.wikipedia \"German football rivalries\""],
    ["t073", "t072", "D", "Kölner Stadtderby", "de.wikipedia \"Derby\"; en.wikipedia \"German football rivalries\""],
    ["t003", "t101", "D", "", "de.wikipedia \"Bayer 04 Leverkusen\""],
    ["t101", "t1690", "D", "Krefelder Stadtderby", "de.wikipedia \"KFC Uerdingen 05\""],
    ["t014", "t043", "D", "", "de.wikipedia \"1. FC Köln\" (heute kaum noch)"],
    ["t118", "t1481", "D", "Bonner Stadtderby", "de.wikipedia \"Bonner SC\""],
    ["t002", "t006", "D", "Revierderby", "de.wikipedia \"Revierderby\", \"Borussia Dortmund\", \"FC Schalke 04\"; en.wikipedia \"German football rivalries\""],
    ["t018", "t109", "D", "Bochumer Stadtderby", "de.wikipedia \"Derby\", \"VfL Bochum\", \"SG Wattenscheid 09\"; en.wikipedia \"German football rivalries\""],
    ["t057", "t170", "D", "Essener Stadtderby", "de.wikipedia \"Rot-Weiss Essen\"; en.wikipedia \"German football rivalries\""],
    ["t002", "t741", "D", "Dortmunder Stadtderby", "en.wikipedia \"German football rivalries\""],
    ["t018", "t002", "D", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"Revierderby\""],
    ["t018", "t006", "D", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"Revierderby\""],
    ["t018", "t030", "D", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"MSV Duisburg\"; en.wikipedia \"German football rivalries\""],
    ["t018", "t057", "D", "kleines Revierderby", "en.wikipedia \"German football rivalries\""],
    ["t018", "t048", "D", "kleines Revierderby", "en.wikipedia \"German football rivalries\""],
    ["t030", "t057", "D", "kleines Revierderby", "de.wikipedia \"MSV Duisburg\", \"Rot-Weiss Essen\"; en.wikipedia \"German football rivalries\""],
    ["t030", "t048", "D", "kleines Revierderby", "de.wikipedia \"MSV Duisburg\", \"Rot-Weiß Oberhausen\"; en.wikipedia \"German football rivalries\""],
    ["t030", "t109", "D", "kleines Revierderby", "en.wikipedia \"German football rivalries\""],
    ["t030", "t006", "D", "kleines Revierderby", "de.wikipedia \"MSV Duisburg\""],
    ["t057", "t048", "D", "kleines Revierderby", "de.wikipedia \"Rot-Weiss Essen\", \"Rot-Weiß Oberhausen\"; en.wikipedia \"German football rivalries\""],
    ["t057", "t109", "D", "kleines Revierderby", "en.wikipedia \"German football rivalries\""],
    ["t048", "t109", "D", "kleines Revierderby", "en.wikipedia \"German football rivalries\""],
    ["t057", "t006", "D", "kleines Revierderby", "de.wikipedia \"Rot-Weiss Essen\" (größte Abneigung, 10 km)"],
    ["t057", "t027", "D", "", "de.wikipedia \"Rot-Weiss Essen\", \"Fortuna Düsseldorf\""],
    ["t067", "t057", "D", "", "de.wikipedia \"Wuppertaler SV\" (Erzrivale), \"Rot-Weiss Essen\""],
    ["t067", "t027", "D", "", "de.wikipedia \"Wuppertaler SV\", \"Fortuna Düsseldorf\""],
    ["t067", "t116", "D", "", "de.wikipedia \"Wuppertaler SV\" (Velbert sieht den WSV als Erzrivalen)"],
    ["t067", "t1493", "D", "", "de.wikipedia \"Wuppertaler SV\" (bergische Rivalen)"],
    ["t047", "t038", "D", "Grenzlandderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"VfL Osnabrück\"; en.wikipedia \"SC Preußen Münster\""],
    ["t024", "t047", "D", "Westfalenderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"DSC Arminia Bielefeld\""],
    ["t024", "t038", "D", "", "de.wikipedia \"DSC Arminia Bielefeld\" (Derby laut Fans und Medien; \"Derby-Dreieck\")"],
    ["t024", "t026", "D", "Ostwestfalenderby", "de.wikipedia \"DSC Arminia Bielefeld\""],
    ["t024", "t062", "D", "", "de.wikipedia \"SC Verl\" (Derbys)"],
    ["t168", "t062", "D", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\"; de.wikipedia \"SC Verl\""],
    ["t168", "t106", "D", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\""],
    ["t062", "t106", "D", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\""],
    ["t167", "t168", "D", "", "de.wikipedia \"SV Lippstadt 08\""],
    ["t080", "t767", "D", "Kreisderby", "de.wikipedia \"SV Rödinghausen\""],
    ["t104", "t294", "D", "", "de.wikipedia \"Sportfreunde Siegen\" (Nachbar-Derby)"],
    ["t015", "t031", "D", "Niedersachsenderby", "de.wikipedia \"Niedersachsenderby\", \"Hannover 96\", \"Eintracht Braunschweig\"; en.wikipedia \"German football rivalries\""],
    ["t004", "t015", "D", "Niedersachsenderby", "de.wikipedia \"VfL Wolfsburg\", \"Niedersachsenderby\" (vor allem Medien)"],
    ["t004", "t031", "D", "Niedersachsenderby", "de.wikipedia \"VfL Wolfsburg\", \"Niedersachsenderby\" (vor allem Medien)"],
    ["t015", "t081", "D", "", "de.wikipedia \"TSV Havelse\""],
    ["t068", "t038", "D", "", "de.wikipedia \"SV Meppen\" (Hauptrivale), \"VfL Osnabrück\"; t-online.de; en.wikipedia \"German football rivalries\""],
    ["t038", "t083", "D", "", "taz.de (Drittliga-Derby in Niedersachsen); de.wikipedia \"VfL Osnabrück\" (brisant)"],
    ["t015", "t038", "D", "Niedersachsenderby", "bundesliga.com; de.wikipedia \"Niedersachsenderby\" (manchmal)"],
    ["t071", "t297", "D", "Koblenzer Stadtderby", "fv-rheinland.de (Rheinlandpokal-Finale 2018)"],
    ["t068", "t083", "D", "", "de.wikipedia \"SV Meppen\" (Hauptrivale)"],
    ["t091", "t083", "D", "", "de.wikipedia \"BSV Kickers Emden\" (Hauptrivale)"],
    ["t091", "t131", "D", "", "de.wikipedia \"BSV Kickers Emden\" (Hauptrivale)"],
    ["t083", "t195", "D", "Oldenburger Stadtderby", "de.wikipedia \"VfB Oldenburg\"; en.wikipedia \"German football rivalries\""],
    ["t005", "t013", "D", "Nordderby", "de.wikipedia \"Nordderby\", \"Derby\", \"Hamburger SV\", \"SV Werder Bremen\"; en.wikipedia \"German football rivalries\""],
    ["t013", "t015", "D", "Nordderby", "de.wikipedia \"Nordderby\""],
    ["t005", "t015", "D", "Nordderby", "de.wikipedia \"Nordderby\""],
    ["t013", "t039", "D", "Nordderby", "sport1, web.de, goal.com"],
    ["t039", "t023", "D", "Nordderby", "t-online (dpa), taz, nau.ch, fcstpauli.com"],
    ["t029", "t013", "D", "Nordderby", "de.wikipedia \"F.C. Hansa Rostock\""],
    ["t029", "t023", "D", "Nordderby (politisch aufgeladen)", "de.wikipedia \"F.C. Hansa Rostock\", \"FC St. Pauli\"; en.wikipedia \"German football rivalries\""],
    ["t013", "t023", "D", "Hamburger Stadtderby", "de.wikipedia \"Derby\", \"Hamburger SV\", \"FC St. Pauli\"; en.wikipedia \"German football rivalries\""],
    ["t013", "t100", "D", "Hamburger Stadtderby", "de.wikipedia \"Altonaer FC von 1893\" (vor allem 1950er)"],
    ["t005", "t123", "D", "Bremer Stadtderby", "en.wikipedia \"German football rivalries\""],
    ["t061", "t039", "D", "Schleswig-Holstein-Derby", "de.wikipedia \"Nordderby\", \"VfB Lübeck\"; en.wikipedia \"German football rivalries\""],
    ["t061", "t128", "D", "Lübecker Stadtderby", "de.wikipedia \"VfB Lübeck\", \"1. FC Phönix Lübeck\""],
    ["t061", "t023", "D", "Nordderby", "de.wikipedia \"VfB Lübeck\", \"FC St. Pauli\""],
    ["t061", "t029", "D", "Ostsee-Derby", "de.wikipedia \"F.C. Hansa Rostock\""],
    ["t011", "t020", "D", "Berliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"Hertha BSC\""],
    ["t011", "t137", "D", "Berliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"Tennis Borussia Berlin\""],
    ["t020", "t085", "D", "Ostberliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"BFC Dynamo\"; en.wikipedia \"German football rivalries\""],
    ["t011", "t034", "D", "Berlin-Brandenburg-Derby", "de.wikipedia \"Derby\", \"Hertha BSC\"; volksstimme.de"],
    ["t034", "t065", "D", "Brandenburgderby", "de.wikipedia \"SV Babelsberg 03\" (Erzrivale); tagesspiegel.de, berliner-zeitung.de; en.wikipedia \"German football rivalries\""],
    ["t065", "t020", "D", "", "de.wikipedia \"SV Babelsberg 03\""],
    ["t011", "t029", "B", "Nordostderby", "de.wikipedia \"F.C. Hansa Rostock\", \"Hertha BSC\""],
    ["t033", "t037", "D", "Sachsenderby", "de.wikipedia \"FC Erzgebirge Aue\"; polizei.sachsen.de, dfb.de, sport1"],
    ["t033", "t069", "D", "Westsachsenderby", "polizei.sachsen.de, diefalsche9.de, freiepresse.de; de.wikipedia \"FSV Zwickau\" (größte Rivalität)"],
    ["t033", "t056", "D", "Westsachsenderby", "diefalsche9.de (Bezirksderby), freiepresse.de"],
    ["t056", "t069", "D", "Westsachsenderby", "freiepresse.de"],
    ["t084", "t139", "D", "Leipziger Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"1. FC Lokomotive Leipzig\"; l-iz.de, taz.de"],
    ["t037", "t136", "D", "Dresdner Stadtderby", "de.wikipedia \"Ostderby\" (früheres Stadtderby)"],
    ["t056", "t1400", "D", "Chemnitzer Stadtderby", "de.wikipedia \"Chemnitzer FC\" (historischer Stadtrivale)"],
    ["t093", "t098", "D", "Vogtlandderby", "freiepresse.de, vfc-plauen.de, volksstimme.de"],
    ["t046", "t059", "D", "Sachsen-Anhalt-Derby", "de.wikipedia \"Ostderby\", \"Hallescher FC\", \"1. FC Magdeburg\"; volksstimme.de"],
    ["t058", "t053", "D", "Thüringenderby", "de.wikipedia \"Derby\", \"Ostderby\", \"FC Carl Zeiss Jena\"; en.wikipedia \"German football rivalries\""],
    ["t029", "t418", "D", "Rostocker Stadtderby", "de.wikipedia \"F.C. Hansa Rostock\" (Lokalrivale, heute weniger Bedeutung)"],
    ["t046", "t037", "B", "Elbe-Clásico", "de.wikipedia \"Ostderby\", \"1. FC Magdeburg\"; bundesliga.de, volksstimme.de"]
  ];
  // Vereine aus derselben Stadt (aus Vereinsnamen und Stadionlage; Berlin, Hamburg, Bremen nach Bundesland, Bremerhaven eigene Stadt)
  FR.CITY_CLUBS = {
    "Ahlen": ["t064", "t1434"],
    "Amberg": ["t262", "t2227"],
    "Aschaffenburg": ["t111", "t630"],
    "Augsburg": ["t019", "t248", "t617", "t2151"],
    "Bamberg": ["t157", "t606"],
    "Baunatal": ["t169", "t1706"],
    "Bayreuth": ["t082", "t2115", "t2162"],
    "Bergisch Gladbach": ["t174", "t1594"],
    "Berlin": ["t011", "t020", "t085", "t087", "t088", "t096", "t137", "t140", "t147", "t218", "t220", "t226", "t228", "t229", "t230", "t485", "t487", "t489", "t491", "t498", "t500", "t501", "t504", "t507", "t511", "t514", "t520", "t521", "t522", "t525", "t535", "t536", "t539", "t543", "t544", "t546", "t547", "t548", "t1307", "t1308", "t1309", "t1310", "t1311", "t1312", "t1313", "t1314", "t1316", "t1318", "t1319", "t1320", "t1322", "t1324", "t1326", "t1327", "t1328"],
    "Bernau": ["t513", "t1337"],
    "Bochum": ["t018", "t109"],
    "Bonn": ["t118", "t1525", "t1547"],
    "Bottrop": ["t794", "t1468", "t1499", "t1532"],
    "Braunschweig": ["t031", "t198", "t1216", "t1284"],
    "Bremen": ["t005", "t121", "t123", "t187", "t192", "t197", "t311", "t316", "t318", "t319", "t321", "t326", "t331", "t332", "t336", "t337", "t338", "t339", "t341", "t347", "t350", "t362", "t371", "t372", "t379", "t385", "t389", "t1042", "t1043", "t1044", "t1045", "t1046", "t1048", "t1050"],
    "Bremerhaven": ["t189", "t194", "t327", "t340", "t366", "t1041", "t1047", "t1049"],
    "Celle": ["t322", "t1163"],
    "Chemnitz": ["t056", "t1398", "t1400"],
    "Cuxhaven": ["t384", "t1113"],
    "Dachau": ["t605", "t2107"],
    "Darmstadt": ["t035", "t840"],
    "Delmenhorst": ["t131", "t1201", "t1278"],
    "Dortmund": ["t002", "t288", "t741", "t808"],
    "Dresden": ["t037", "t136", "t145", "t587"],
    "Duisburg": ["t030", "t804", "t810", "t1470", "t1500", "t1577", "t1614", "t2325"],
    "Düren": ["t293", "t1570", "t1576", "t1621"],
    "Düsseldorf": ["t027", "t1469", "t1487", "t1526", "t1655"],
    "Emsdetten": ["t1445", "t1581"],
    "Erfurt": ["t053", "t1403"],
    "Erkelenz": ["t1484", "t1545"],
    "Erlangen": ["t260", "t2187", "t2305"],
    "Essen": ["t057", "t170", "t1673", "t1679"],
    "Flensburg": ["t079", "t201", "t922", "t929"],
    "Frankfurt": ["t009", "t049", "t823", "t909", "t1725", "t1728", "t1813"],
    "Freiburg": ["t010", "t1969"],
    "Fürth": ["t022", "t614"],
    "Fürth (Hessen)": ["t1713", "t1799"],
    "Garching": ["t2153", "t2319"],
    "Gera": ["t240", "t1404"],
    "Gifhorn": ["t312", "t1172"],
    "Göttingen": ["t323", "t329", "t1114", "t1127", "t1140"],
    "Halle": ["t059", "t150", "t555"],
    "Hamburg": ["t013", "t023", "t100", "t122", "t129", "t202", "t204", "t205", "t207", "t208", "t209", "t212", "t213", "t394", "t400", "t402", "t403", "t406", "t408", "t412", "t419", "t423", "t426", "t430", "t439", "t440", "t441", "t453", "t454", "t457", "t459", "t461", "t462", "t463", "t976", "t978", "t979", "t980", "t982", "t983", "t985", "t986", "t987", "t988", "t992", "t993", "t995", "t996", "t999", "t1001", "t1003", "t1005", "t1006", "t1007", "t1009", "t1010", "t1011", "t1013", "t1016", "t1018", "t1019", "t1022"],
    "Hanau": ["t815", "t837", "t1814", "t1828"],
    "Hannover": ["t015", "t133", "t188", "t364", "t378", "t390"],
    "Heilbronn": ["t1963", "t2090"],
    "Hildesheim": ["t127", "t1191", "t1202"],
    "Jena": ["t058", "t242", "t590"],
    "Kassel": ["t077", "t855", "t1708", "t1806"],
    "Kiel": ["t039", "t210", "t410", "t449", "t930", "t961", "t974"],
    "Koblenz": ["t071", "t297", "t824", "t1872"],
    "Krefeld": ["t101", "t1441", "t1454", "t1690", "t2326"],
    "Köln": ["t014", "t072", "t073", "t1466", "t1494", "t1542", "t1554"],
    "Leipzig": ["t084", "t139", "t574", "t591", "t1389"],
    "Leverkusen": ["t003", "t1604"],
    "Lohne": ["t186", "t1051"],
    "Lorsch": ["t1752", "t1827"],
    "Ludwigshafen": ["t309", "t1886"],
    "Lübeck": ["t061", "t128", "t416", "t460", "t482", "t484"],
    "Lüneburg": ["t126", "t355", "t1100"],
    "Magdeburg": ["t046", "t517", "t551"],
    "Mainz": ["t012", "t177", "t867", "t1869", "t1892"],
    "Mannheim": ["t060", "t264", "t1962", "t1968"],
    "Marburg": ["t306", "t874"],
    "Meerbusch": ["t290", "t1528"],
    "Mosbach": ["t733", "t1981"],
    "Mülheim": ["t773", "t1476", "t1527"],
    "München": ["t001", "t028", "t166", "t684", "t2135", "t2144", "t2170", "t2249"],
    "Münster": ["t047", "t1551"],
    "Neckarsulm": ["t701", "t2009"],
    "Neu-Isenburg": ["t870", "t878"],
    "Neu-Ulm": ["t678", "t2068"],
    "Neumünster": ["t125", "t211"],
    "Nordhorn": ["t092", "t342", "t1298"],
    "Ober-Roden": ["t820", "t1808"],
    "Oberhausen": ["t048", "t1540", "t1596"],
    "Offenbach": ["t054", "t1780"],
    "Oldenburg": ["t083", "t195", "t1092"],
    "Paderborn": ["t026", "t1617"],
    "Pinneberg": ["t458", "t1020"],
    "Potsdam": ["t065", "t545", "t553", "t1335"],
    "Regensburg": ["t040", "t619", "t2114", "t2136", "t2178"],
    "Reutlingen": ["t110", "t706", "t2022"],
    "Rhede": ["t771", "t1463"],
    "Rosenheim": ["t163", "t2172"],
    "Rostock": ["t029", "t418", "t427"],
    "Saarbrücken": ["t045", "t836", "t1908"],
    "Salzgitter": ["t1098", "t1203"],
    "Schweinfurt": ["t075", "t657"],
    "Schwerin": ["t409", "t422"],
    "Schwäbisch Hall": ["t724", "t2018"],
    "Singen": ["t276", "t1943", "t1960"],
    "Solingen": ["t1471", "t1633", "t1650"],
    "Straubing": ["t695", "t2165"],
    "Stuttgart": ["t007", "t063"],
    "Ulm": ["t066", "t1997", "t2016"],
    "Velbert": ["t116", "t1678", "t2324"],
    "Wiesbaden": ["t041", "t871", "t1732", "t1765", "t1786", "t1807"],
    "Wittlich": ["t857", "t2327"],
    "Wolfenbüttel": ["t320", "t1057"],
    "Wolfsburg": ["t004", "t134"],
    "Wuppertal": ["t067", "t1498", "t1501", "t1591"],
    "Wülfrath": ["t1438", "t1628"],
    "Würzburg": ["t055", "t249", "t2122"],
    "Zwickau": ["t069", "t583"]
  };
  FR.CITY_ADJ = {"München": "Münchner", "Dortmund": "Dortmunder", "Leverkusen": "Leverkusener", "Wolfsburg": "Wolfsburger", "Bremen": "Bremer", "Stuttgart": "Stuttgarter", "Frankfurt": "Frankfurter", "Freiburg": "Freiburger", "Berlin": "Berliner", "Mainz": "Mainzer", "Hamburg": "Hamburger", "Köln": "Kölner", "Hannover": "Hannoversches", "Bochum": "Bochumer", "Augsburg": "Augsburger", "Fürth": "Fürther", "Paderborn": "Paderborner", "Düsseldorf": "Düsseldorfer", "Rostock": "Rostocker", "Duisburg": "Duisburger", "Braunschweig": "Braunschweiger", "Darmstadt": "Darmstädter", "Dresden": "Dresdner", "Kiel": "Kieler", "Regensburg": "Regensburger", "Wiesbaden": "Wiesbadener", "Saarbrücken": "Saarbrückener", "Magdeburg": "Magdeburger", "Münster": "Münsteraner", "Oberhausen": "Oberhausener", "Erfurt": "Erfurter", "Offenbach": "Offenbacher", "Würzburg": "Würzburger", "Chemnitz": "Chemnitzer", "Essen": "Essener", "Jena": "Jenaer", "Halle": "Hallesches", "Mannheim": "Mannheimer", "Lübeck": "Lübecker", "Ahlen": "Ahlener", "Potsdam": "Potsdamer", "Ulm": "Ulmer", "Wuppertal": "Wuppertaler", "Zwickau": "Zwickauer", "Koblenz": "Koblenzer", "Schweinfurt": "Schweinfurter", "Kassel": "Kasseler", "Flensburg": "Flensburger", "Bayreuth": "Bayreuther", "Oldenburg": "Oldenburger", "Leipzig": "Leipziger", "Nordhorn": "Nordhorner", "Krefeld": "Krefelder", "Reutlingen": "Reutlinger", "Aschaffenburg": "Aschaffenburger", "Velbert": "Velberter", "Bonn": "Bonner", "Neumünster": "Neumünsteraner", "Lüneburg": "Lüneburger", "Hildesheim": "Hildesheimer", "Delmenhorst": "Delmenhorster", "Bamberg": "Bamberger", "Rosenheim": "Rosenheimer", "Baunatal": "Baunataler", "Bergisch Gladbach": "Bergisch Gladbacher", "Lohne": "Lohner", "Bremerhaven": "Bremerhavener", "Gera": "Geraer", "Erlangen": "Erlanger", "Amberg": "Amberger", "Singen": "Singener", "Meerbusch": "Meerbuscher", "Düren": "Dürener", "Marburg": "Marburger", "Ludwigshafen": "Ludwigshafener", "Gifhorn": "Gifhorner", "Wolfenbüttel": "Wolfenbütteler", "Celle": "Celler", "Göttingen": "Göttinger", "Cuxhaven": "Cuxhavener", "Schwerin": "Schweriner", "Pinneberg": "Pinneberger", "Bernau": "Bernauer", "Dachau": "Dachauer", "Neu-Ulm": "Neu-Ulmer", "Straubing": "Straubinger", "Neckarsulm": "Neckarsulmer", "Schwäbisch Hall": "Schwäbisch Haller", "Mosbach": "Mosbacher", "Rhede": "Rheder", "Mülheim": "Mülheimer", "Bottrop": "Bottroper", "Hanau": "Hanauer", "Ober-Roden": "Ober-Rodener", "Wittlich": "Wittlicher", "Neu-Isenburg": "Neu-Isenburger", "Salzgitter": "Salzgitteraner", "Wülfrath": "Wülfrather", "Emsdetten": "Emsdettener", "Solingen": "Solinger", "Erkelenz": "Erkelenzer", "Fürth (Hessen)": "Fürther", "Lorsch": "Lorscher", "Heilbronn": "Heilbronner", "Garching": "Garchinger"};
  // Regionen nach Lage des Stadions (Landkreis); Reihenfolge = Vorrang, die engste zuerst
  FR.REGIONS = [
    ["lausitz", "Lausitzer Duell", "Ober- und Niederlausitz (Sachsen und Brandenburg)", ["t034", "t099", "t144", "t148", "t215", "t231", "t534", "t541", "t566", "t569", "t1346", "t1348", "t1351", "t1378", "t1391", "t1401"]],
    ["revier", "Revierduell", "Ruhrgebiet", ["t002", "t006", "t018", "t030", "t048", "t057", "t109", "t170", "t279", "t280", "t284", "t286", "t288", "t289", "t292", "t741", "t747", "t749", "t750", "t752", "t756", "t759", "t768", "t770", "t772", "t773", "t774", "t775", "t780", "t784", "t787", "t791", "t794", "t796", "t797", "t800", "t803", "t804", "t807", "t808", "t810", "t813", "t1446", "t1450", "t1456", "t1457", "t1465", "t1468", "t1470", "t1473", "t1476", "t1477", "t1479", "t1482", "t1488", "t1489", "t1490", "t1499", "t1500", "t1509", "t1510", "t1511", "t1513", "t1514", "t1521", "t1523", "t1527", "t1530", "t1531", "t1532", "t1540", "t1561", "t1562", "t1567", "t1569", "t1577", "t1578", "t1587", "t1588", "t1589", "t1595", "t1596", "t1597", "t1600", "t1606", "t1608", "t1611", "t1614", "t1619", "t1626", "t1632", "t1634", "t1636", "t1639", "t1640", "t1657", "t1660", "t1662", "t1672", "t1673", "t1679", "t1682", "t1685", "t1696", "t1697", "t1700", "t1701", "t2325"]],
    ["franken", "Fränkisches Duell", "Ober-, Mittel- und Unterfranken", ["t017", "t022", "t055", "t075", "t082", "t111", "t115", "t156", "t157", "t159", "t162", "t247", "t249", "t250", "t251", "t260", "t261", "t604", "t606", "t609", "t613", "t614", "t615", "t621", "t623", "t626", "t630", "t633", "t635", "t636", "t638", "t639", "t643", "t646", "t647", "t648", "t651", "t652", "t653", "t656", "t657", "t659", "t663", "t666", "t667", "t669", "t671", "t674", "t677", "t683", "t686", "t689", "t690", "t691", "t692", "t696", "t697", "t699", "t2093", "t2094", "t2095", "t2096", "t2097", "t2099", "t2101", "t2103", "t2104", "t2105", "t2108", "t2109", "t2110", "t2113", "t2115", "t2116", "t2118", "t2119", "t2120", "t2122", "t2128", "t2129", "t2130", "t2133", "t2143", "t2148", "t2155", "t2161", "t2162", "t2164", "t2166", "t2167", "t2169", "t2173", "t2176", "t2179", "t2183", "t2184", "t2185", "t2186", "t2187", "t2188", "t2191", "t2195", "t2200", "t2202", "t2204", "t2205", "t2206", "t2208", "t2210", "t2213", "t2214", "t2222", "t2224", "t2228", "t2233", "t2243", "t2253", "t2254", "t2255", "t2258", "t2262", "t2265", "t2267", "t2269", "t2270", "t2271", "t2273", "t2276", "t2277", "t2280", "t2282", "t2283", "t2287", "t2288", "t2290", "t2292", "t2295", "t2297", "t2305", "t2307", "t2309", "t2316", "t2321", "t2323"]],
    ["obb", "Oberbayerisches Duell", "Oberbayern", ["t001", "t028", "t032", "t044", "t052", "t105", "t114", "t154", "t160", "t161", "t163", "t166", "t257", "t259", "t603", "t605", "t608", "t611", "t618", "t622", "t627", "t628", "t631", "t632", "t640", "t644", "t645", "t650", "t655", "t661", "t664", "t670", "t675", "t676", "t679", "t680", "t684", "t685", "t687", "t694", "t2098", "t2106", "t2107", "t2117", "t2124", "t2126", "t2132", "t2135", "t2139", "t2144", "t2152", "t2153", "t2170", "t2171", "t2172", "t2174", "t2177", "t2192", "t2193", "t2209", "t2211", "t2212", "t2217", "t2218", "t2219", "t2230", "t2232", "t2235", "t2237", "t2239", "t2240", "t2244", "t2245", "t2246", "t2247", "t2249", "t2256", "t2257", "t2260", "t2261", "t2263", "t2264", "t2286", "t2294", "t2299", "t2302", "t2303", "t2304", "t2318", "t2319"]],
    ["ndb", "Niederbayerisches Duell", "Niederbayern", ["t252", "t616", "t624", "t625", "t629", "t637", "t654", "t660", "t668", "t673", "t693", "t695", "t2111", "t2121", "t2127", "t2138", "t2141", "t2147", "t2149", "t2156", "t2160", "t2163", "t2165", "t2175", "t2189", "t2196", "t2198", "t2201", "t2215", "t2223", "t2226", "t2236", "t2241", "t2266", "t2275", "t2278", "t2281", "t2289", "t2291", "t2298", "t2301", "t2306", "t2312"]],
    ["opf", "Oberpfälzer Duell", "Oberpfalz", ["t040", "t117", "t164", "t254", "t256", "t258", "t262", "t602", "t607", "t619", "t634", "t641", "t642", "t662", "t665", "t681", "t698", "t700", "t2100", "t2102", "t2114", "t2131", "t2136", "t2140", "t2145", "t2146", "t2154", "t2157", "t2158", "t2178", "t2180", "t2190", "t2197", "t2199", "t2203", "t2207", "t2216", "t2221", "t2225", "t2227", "t2229", "t2234", "t2238", "t2242", "t2251", "t2252", "t2296", "t2310", "t2311", "t2313", "t2315"]],
    ["schwaben", "Schwäbisches Duell", "Württemberg, Hohenzollern und Bayerisch-Schwaben", ["t007", "t019", "t036", "t051", "t063", "t066", "t074", "t103", "t108", "t110", "t152", "t153", "t158", "t165", "t248", "t253", "t255", "t265", "t266", "t267", "t270", "t271", "t272", "t273", "t277", "t600", "t601", "t610", "t612", "t617", "t620", "t649", "t658", "t672", "t678", "t682", "t688", "t701", "t702", "t706", "t707", "t711", "t715", "t716", "t720", "t722", "t724", "t728", "t730", "t732", "t739", "t1935", "t1937", "t1940", "t1948", "t1951", "t1954", "t1956", "t1963", "t1965", "t1973", "t1979", "t1982", "t1984", "t1985", "t1986", "t1989", "t1993", "t1995", "t1997", "t1999", "t2001", "t2004", "t2006", "t2008", "t2009", "t2010", "t2016", "t2018", "t2020", "t2021", "t2022", "t2026", "t2030", "t2031", "t2034", "t2039", "t2041", "t2042", "t2045", "t2047", "t2050", "t2051", "t2052", "t2054", "t2057", "t2058", "t2060", "t2061", "t2062", "t2063", "t2064", "t2065", "t2066", "t2068", "t2069", "t2071", "t2072", "t2075", "t2076", "t2078", "t2086", "t2087", "t2088", "t2089", "t2090", "t2092", "t2112", "t2123", "t2125", "t2134", "t2137", "t2142", "t2150", "t2151", "t2159", "t2181", "t2182", "t2194", "t2220", "t2231", "t2248", "t2250", "t2259", "t2268", "t2272", "t2274", "t2279", "t2284", "t2285", "t2300", "t2308", "t2314", "t2317", "t2320", "t2328"]],
    ["baden", "Badisches Duell", "Baden", ["t010", "t016", "t025", "t042", "t060", "t112", "t151", "t264", "t268", "t269", "t274", "t275", "t276", "t278", "t703", "t704", "t705", "t708", "t709", "t710", "t712", "t713", "t714", "t717", "t718", "t719", "t721", "t723", "t726", "t729", "t731", "t733", "t734", "t735", "t736", "t737", "t738", "t1938", "t1939", "t1941", "t1943", "t1944", "t1946", "t1947", "t1949", "t1950", "t1952", "t1957", "t1958", "t1960", "t1961", "t1962", "t1964", "t1966", "t1967", "t1968", "t1969", "t1970", "t1971", "t1974", "t1975", "t1976", "t1977", "t1980", "t1981", "t1983", "t1987", "t1988", "t1990", "t1991", "t1992", "t1994", "t1996", "t1998", "t2000", "t2002", "t2003", "t2005", "t2007", "t2011", "t2014", "t2015", "t2017", "t2025", "t2027", "t2029", "t2032", "t2033", "t2035", "t2036", "t2037", "t2038", "t2040", "t2043", "t2044", "t2046", "t2049", "t2053", "t2059", "t2067", "t2073", "t2074", "t2077", "t2079", "t2080", "t2081", "t2082", "t2083", "t2084", "t2085", "t2091"]],
    ["pfalz", "Pfälzisches Duell", "Pfalz", ["t021", "t113", "t298", "t309", "t830", "t850", "t869", "t873", "t890", "t892", "t914", "t919", "t1832", "t1837", "t1838", "t1839", "t1840", "t1844", "t1862", "t1873", "t1878", "t1879", "t1880", "t1882", "t1884", "t1886", "t1893", "t1896", "t1900"]],
    ["rheinhessen", "Rheinhessisches Duell", "Rheinhessen", ["t012", "t107", "t177", "t303", "t858", "t866", "t867", "t1869", "t1871", "t1876", "t1892", "t1894", "t1895", "t1904"]],
    ["westfalen", "Westfälisches Duell", "Westfalen und Lippe", ["t002", "t006", "t018", "t024", "t026", "t047", "t062", "t064", "t076", "t080", "t104", "t106", "t109", "t167", "t168", "t172", "t178", "t280", "t284", "t288", "t292", "t294", "t741", "t747", "t750", "t752", "t753", "t754", "t755", "t756", "t759", "t761", "t764", "t765", "t767", "t769", "t770", "t771", "t774", "t775", "t776", "t778", "t782", "t783", "t786", "t787", "t790", "t791", "t792", "t793", "t794", "t796", "t798", "t799", "t801", "t802", "t803", "t805", "t807", "t808", "t809", "t811", "t813", "t1434", "t1444", "t1445", "t1447", "t1448", "t1450", "t1455", "t1463", "t1468", "t1477", "t1479", "t1480", "t1482", "t1489", "t1492", "t1499", "t1510", "t1514", "t1517", "t1518", "t1521", "t1523", "t1529", "t1532", "t1536", "t1537", "t1538", "t1541", "t1544", "t1551", "t1552", "t1563", "t1565", "t1569", "t1574", "t1578", "t1581", "t1584", "t1586", "t1598", "t1599", "t1603", "t1606", "t1609", "t1611", "t1617", "t1619", "t1626", "t1630", "t1632", "t1634", "t1636", "t1638", "t1639", "t1640", "t1642", "t1643", "t1648", "t1652", "t1659", "t1660", "t1661", "t1662", "t1665", "t1666", "t1669", "t1670", "t1684", "t1686", "t1697", "t1698", "t1699", "t1700", "t1701"]],
    ["rheinland", "Rheinisches Duell", "Rheinland (Nordrhein-Westfalen sowie Koblenz und Trier)", ["t003", "t008", "t014", "t027", "t030", "t043", "t048", "t057", "t067", "t070", "t071", "t072", "t073", "t101", "t116", "t118", "t170", "t171", "t173", "t174", "t180", "t279", "t281", "t282", "t283", "t285", "t286", "t287", "t289", "t290", "t291", "t293", "t296", "t297", "t300", "t307", "t740", "t742", "t743", "t744", "t745", "t746", "t748", "t749", "t751", "t757", "t758", "t760", "t762", "t763", "t766", "t768", "t772", "t773", "t777", "t779", "t780", "t781", "t784", "t785", "t788", "t789", "t795", "t797", "t800", "t804", "t806", "t810", "t812", "t814", "t817", "t822", "t824", "t826", "t851", "t853", "t857", "t859", "t860", "t862", "t868", "t876", "t880", "t882", "t883", "t885", "t888", "t894", "t900", "t902", "t906", "t916", "t1435", "t1436", "t1437", "t1438", "t1439", "t1440", "t1441", "t1442", "t1443", "t1446", "t1449", "t1451", "t1452", "t1453", "t1454", "t1456", "t1457", "t1458", "t1459", "t1460", "t1461", "t1462", "t1464", "t1465", "t1466", "t1467", "t1469", "t1470", "t1471", "t1472", "t1473", "t1475", "t1476", "t1478", "t1481", "t1483", "t1484", "t1485", "t1486", "t1487", "t1488", "t1490", "t1491", "t1493", "t1494", "t1495", "t1497", "t1498", "t1500", "t1501", "t1502", "t1503", "t1504", "t1505", "t1506", "t1507", "t1508", "t1509", "t1511", "t1512", "t1513", "t1515", "t1516", "t1519", "t1520", "t1522", "t1524", "t1525", "t1526", "t1527", "t1528", "t1530", "t1531", "t1533", "t1534", "t1535", "t1539", "t1540", "t1542", "t1543", "t1545", "t1546", "t1547", "t1548", "t1549", "t1550", "t1553", "t1554", "t1555", "t1557", "t1558", "t1559", "t1560", "t1561", "t1562", "t1564", "t1566", "t1567", "t1568", "t1570", "t1571", "t1572", "t1573", "t1575", "t1576", "t1577", "t1579", "t1580", "t1583", "t1585", "t1587", "t1588", "t1589", "t1590", "t1591", "t1592", "t1593", "t1594", "t1595", "t1596", "t1597", "t1600", "t1601", "t1602", "t1604", "t1605", "t1607", "t1608", "t1610", "t1612", "t1613", "t1614", "t1615", "t1616", "t1618", "t1620", "t1621", "t1622", "t1623", "t1624", "t1625", "t1627", "t1628", "t1629", "t1631", "t1633", "t1635", "t1637", "t1641", "t1644", "t1645", "t1646", "t1647", "t1649", "t1650", "t1651", "t1653", "t1654", "t1655", "t1656", "t1657", "t1658", "t1663", "t1664", "t1667", "t1668", "t1671", "t1672", "t1673", "t1674", "t1675", "t1676", "t1677", "t1678", "t1679", "t1680", "t1681", "t1682", "t1683", "t1685", "t1687", "t1688", "t1689", "t1690", "t1691", "t1692", "t1693", "t1694", "t1695", "t1696", "t1833", "t1834", "t1835", "t1836", "t1841", "t1842", "t1843", "t1846", "t1847", "t1848", "t1849", "t1850", "t1851", "t1852", "t1853", "t1854", "t1855", "t1856", "t1857", "t1858", "t1859", "t1860", "t1861", "t1863", "t1864", "t1865", "t1866", "t1867", "t1868", "t1872", "t1874", "t1875", "t1877", "t1881", "t1883", "t1885", "t1887", "t1888", "t1889", "t1890", "t1891", "t1897", "t1898", "t1899", "t1901", "t1902", "t1903", "t1905", "t2324", "t2325", "t2326", "t2327"]],
    ["nordhessen", "Nordhessisches Duell", "Regierungsbezirk Kassel", ["t077", "t169", "t176", "t299", "t302", "t305", "t821", "t831", "t842", "t844", "t848", "t855", "t856", "t861", "t863", "t864", "t886", "t889", "t897", "t898", "t918", "t1706", "t1708", "t1711", "t1720", "t1721", "t1733", "t1735", "t1737", "t1747", "t1749", "t1750", "t1754", "t1759", "t1761", "t1762", "t1763", "t1766", "t1768", "t1772", "t1773", "t1774", "t1775", "t1779", "t1781", "t1783", "t1785", "t1793", "t1802", "t1803", "t1804", "t1806", "t1810", "t1811", "t1812", "t1816", "t1819", "t1821", "t1822", "t1824", "t1825", "t1826"]],
    ["mittelhessen", "Mittelhessisches Duell", "Regierungsbezirk Gießen", ["t102", "t175", "t179", "t182", "t295", "t301", "t306", "t841", "t846", "t874", "t884", "t901", "t904", "t905", "t913", "t1709", "t1710", "t1734", "t1739", "t1740", "t1742", "t1744", "t1748", "t1751", "t1756", "t1764", "t1769", "t1776", "t1784", "t1796", "t1809", "t1815", "t1830"]],
    ["suedhessen", "Südhessisches Duell", "Regierungsbezirk Darmstadt", ["t009", "t035", "t041", "t049", "t054", "t304", "t815", "t816", "t818", "t819", "t820", "t823", "t825", "t827", "t828", "t832", "t833", "t837", "t840", "t845", "t847", "t849", "t854", "t865", "t870", "t871", "t875", "t878", "t879", "t887", "t899", "t909", "t917", "t1702", "t1703", "t1704", "t1705", "t1707", "t1712", "t1713", "t1714", "t1715", "t1716", "t1717", "t1718", "t1719", "t1722", "t1723", "t1724", "t1725", "t1726", "t1727", "t1728", "t1729", "t1730", "t1731", "t1732", "t1736", "t1738", "t1741", "t1743", "t1745", "t1752", "t1753", "t1757", "t1758", "t1765", "t1767", "t1770", "t1771", "t1777", "t1778", "t1780", "t1782", "t1786", "t1787", "t1788", "t1789", "t1790", "t1791", "t1792", "t1794", "t1795", "t1797", "t1798", "t1799", "t1800", "t1801", "t1807", "t1808", "t1813", "t1814", "t1817", "t1818", "t1820", "t1823", "t1827", "t1828", "t1829", "t2055"]],
    ["ostfriesland", "Ostfriesisches Duell", "Ostfriesland", ["t091", "t328", "t1076", "t1094", "t1142", "t1160", "t1162", "t1165", "t1173", "t1175", "t1197", "t1206", "t1229", "t1249", "t1255", "t1263", "t1266", "t1277", "t1288"]],
    ["oldenburg", "Oldenburger Duell", "Oldenburger Land", ["t083", "t094", "t095", "t131", "t186", "t195", "t357", "t358", "t367", "t370", "t373", "t391", "t1051", "t1052", "t1058", "t1066", "t1072", "t1074", "t1077", "t1092", "t1093", "t1095", "t1116", "t1130", "t1154", "t1157", "t1167", "t1176", "t1178", "t1179", "t1190", "t1200", "t1201", "t1213", "t1233", "t1254", "t1265", "t1267", "t1268", "t1278", "t1293", "t1295", "t1305"]],
    ["emsland", "Emsländisches Duell", "Emsland", ["t068", "t184", "t330", "t352", "t1054", "t1117", "t1129", "t1135", "t1147", "t1156", "t1161", "t1184", "t1189", "t1192"]],
    ["osnabrueck", "Osnabrücker Duell", "Osnabrücker Land", ["t038", "t193", "t351", "t386", "t1053", "t1120", "t1128", "t1144", "t1152", "t1153", "t1205", "t1243", "t1244", "t1250", "t1253", "t1261", "t1301", "t1303"]],
    ["braunschweig", "Braunschweiger Duell", "Braunschweiger Land", ["t004", "t031", "t134", "t196", "t198", "t312", "t317", "t320", "t345", "t348", "t353", "t376", "t381", "t383", "t1055", "t1057", "t1063", "t1068", "t1069", "t1078", "t1079", "t1083", "t1084", "t1088", "t1091", "t1097", "t1098", "t1107", "t1109", "t1119", "t1168", "t1172", "t1181", "t1185", "t1187", "t1193", "t1203", "t1207", "t1209", "t1216", "t1218", "t1227", "t1231", "t1234", "t1235", "t1239", "t1245", "t1247", "t1248", "t1257", "t1284", "t1290", "t1291", "t1294", "t1297", "t1302", "t1306", "t2329"]],
    ["hannover", "Hannoversches Duell", "Region Hannover", ["t015", "t081", "t124", "t133", "t188", "t313", "t324", "t344", "t360", "t363", "t364", "t368", "t378", "t380", "t390", "t1064", "t1075", "t1080", "t1105", "t1108", "t1126", "t1141", "t1143", "t1146", "t1150", "t1166", "t1169", "t1170", "t1171", "t1180", "t1223", "t1224", "t1225", "t1241", "t1252", "t1258", "t1279"]],
    ["vorpommern", "Vorpommersches Duell", "Vorpommern", ["t206", "t407", "t437", "t478", "t483", "t1024", "t1026", "t1027", "t1029", "t1034", "t1035", "t1040"]],
    ["mecklenburg", "Mecklenburgisches Duell", "Mecklenburg", ["t029", "t120", "t203", "t396", "t405", "t409", "t418", "t420", "t422", "t427", "t428", "t434", "t448", "t465", "t466", "t468", "t469", "t470", "t473", "t477", "t479", "t481", "t1025", "t1028", "t1030", "t1031", "t1032", "t1033", "t1037", "t1038", "t1039"]],
    ["westsachsen", "Westsächsisches Duell", "Westsachsen (Chemnitz, Zwickau, Vogtland, Erzgebirge)", ["t033", "t056", "t069", "t093", "t098", "t234", "t558", "t560", "t563", "t576", "t577", "t580", "t583", "t584", "t586", "t592", "t598", "t599", "t1379", "t1383", "t1387", "t1392", "t1395", "t1398", "t1399", "t1400"]],
    ["ostsachsen", "Ostsächsisches Duell", "Ostsachsen (Dresden, Oberlausitz)", ["t037", "t099", "t136", "t144", "t145", "t148", "t231", "t233", "t235", "t243", "t244", "t566", "t569", "t575", "t578", "t587", "t593", "t1377", "t1378", "t1380", "t1381", "t1384", "t1388", "t1390", "t1391", "t1397", "t1401"]]
  ];
  FR.OST_STATES = ['Brandenburg', 'Mecklenburg-Vorpommern', 'Sachsen', 'Sachsen-Anhalt', 'Thüringen'];
  FR.OST_BERLIN = ['t020', 't085', 't140', 't096', 't229', 't485', 't521', 't539', 't1313', 't1314', 't1316', 't1328', 't514'];
  FR.LAND_DUELL = {"Bayern": "Bayernduell", "Baden-Württemberg": "Baden-Württemberg-Duell", "Hessen": "Hessenduell", "Niedersachsen": "Niedersachsenduell", "Nordrhein-Westfalen": "NRW-Duell", "Rheinland-Pfalz": "Rheinland-Pfalz-Duell", "Saarland": "Saarlandduell", "Schleswig-Holstein": "Schleswig-Holstein-Duell", "Mecklenburg-Vorpommern": "Mecklenburg-Vorpommern-Duell", "Brandenburg": "Brandenburgduell", "Sachsen": "Sachsenduell", "Sachsen-Anhalt": "Sachsen-Anhalt-Duell", "Thüringen": "Thüringenduell", "Bremen": "Bremenduell"};

  var info = null, pairOf = null, pairsBy = null, ostSet = null;
  // je Verein: Stadt, Regionen (als Index in FR.REGIONS), Ost
  var prep = function () {
    if (info) return;
    info = {}; pairOf = {}; pairsBy = {}; ostSet = {};
    FR.TEAM_LIST.forEach(function (x) { if (FR.OST_STATES.indexOf(x.bl) >= 0) ostSet[x.id] = 1; });
    FR.OST_BERLIN.forEach(function (id) { ostSet[id] = 1; });
    var get = function (id) { return info[id] || (info[id] = { city: "", reg: {} }); };
    Object.keys(FR.CITY_CLUBS).forEach(function (c) { FR.CITY_CLUBS[c].forEach(function (id) { get(id).city = c; }); });
    FR.REGIONS.forEach(function (r, n) { r[3].forEach(function (id) { get(id).reg[n] = 1; }); });
    FR.DERBYS.forEach(function (p) {
      pairOf[p[0] + "|" + p[1]] = pairOf[p[1] + "|" + p[0]] = p;
      (pairsBy[p[0]] || (pairsBy[p[0]] = {}))[p[1]] = p; (pairsBy[p[1]] || (pairsBy[p[1]] = {}))[p[0]] = p;
    });
  };
  FR.cityOf = function (id) { prep(); return (info[id] && info[id].city) || ""; };
  FR.cityDerbyName = function (c) { return FR.CITY_ADJ[c] ? FR.CITY_ADJ[c] + " Stadtderby" : "Stadtderby " + c; };
  FR.regionsOf = function (id) { prep(); var r = info[id] ? info[id].reg : {}; return FR.REGIONS.filter(function (x, n) { return r[n]; }); };
  FR.isOst = function (id) { prep(); return !!ostSet[id]; };
  // Art und Name einer Paarung: { kind: "derby" | "duell", name, src } oder null
  FR.duelOf = function (a, b) {
    prep();
    var p = pairOf[a + "|" + b];
    if (p) return { kind: p[2] === "D" ? "derby" : "duell", name: p[3] || "Derby", src: p[4], researched: true };
    var ia = info[a], ib = info[b];
    if (ia && ib && ia.city && ia.city === ib.city) return { kind: "derby", name: FR.cityDerbyName(ia.city) };
    if (ia && ib) for (var n = 0; n < FR.REGIONS.length; n++) if (ia.reg[n] && ib.reg[n]) return { kind: "duell", name: FR.REGIONS[n][1] };
    var ta = FR.team(a), tb = FR.team(b);
    if (ta && tb && ta.bl === tb.bl && FR.LAND_DUELL[ta.bl]) return { kind: "duell", name: FR.LAND_DUELL[ta.bl] };
    if (FR.isOst(a) && FR.isOst(b)) return { kind: "duell", name: "Ostduell" };
    return null;
  };
  // Alle Gegner eines Vereins nach Art und Name gruppiert (schnell, für die Übersicht):
  // [{ kind, name, rank, src: {id: Quelle}, ids: [...] }], jeder Gegner steht nur unter dem engsten Namen
  FR.duelGroups = function (id) {
    prep();
    var me = info[id] || { city: "", reg: {} }, t = FR.team(id), ost = ostSet[id], mine = pairsBy[id] || {}, groups = {}, list = [];
    var myReg = Object.keys(me.reg).map(Number).sort(function (a, b) { return a - b; });
    var add = function (kind, name, rank, other, src) {
      var k = kind + "|" + name, g = groups[k];
      if (!g) { g = groups[k] = { kind: kind, name: name, rank: rank, src: {}, ids: [] }; list.push(g); }
      g.ids.push(other); if (src) g.src[other] = src;
    };
    FR.TEAM_LIST.forEach(function (x) {
      var o = x.id; if (o === id) return;
      var p = mine[o];
      if (p) { if (p[2] === "D") add("derby", p[3] || "Derby", 0, o, p[4]); else add("duell", p[3], 0, o, p[4]); return; }
      var io = info[o];
      if (io && me.city && io.city === me.city) { add("derby", FR.cityDerbyName(me.city), 1, o); return; }
      if (io) for (var n = 0; n < myReg.length; n++) if (io.reg[myReg[n]]) { add("duell", FR.REGIONS[myReg[n]][1], 10 + myReg[n], o); return; }
      if (x.bl === t.bl && FR.LAND_DUELL[t.bl]) { add("duell", FR.LAND_DUELL[t.bl], 100, o); return; }
      if (ost && ostSet[o]) add("duell", "Ostduell", 101, o);
    });
    return list.sort(function (a, b) { return a.rank - b.rank; });
  };
})(globalThis.FR = globalThis.FR || {});
