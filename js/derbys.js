/* Fußballrechner – Derbys und Duelle (Recherche Dezember 2026).
   Vorrang: recherchiertes Derby (auch Stadtderby), Duell mit festem Namen, Stadtduell (gleiche Stadt), Landesduell (gleiches Bundesland), Ostduell. */
(function (FR) {
  'use strict';
  // [Verein, Verein, D = Derby | B = Duell mit festem Namen, Name, Quellen]
  FR.DERBYS = [
    ["t001", "t002", "B", "Der Klassiker", "en.wikipedia \"German football rivalries\""],
    ["t001", "t013", "B", "Nord-Süd-Gipfel", "en.wikipedia \"German football rivalries\"; de.wikipedia \"Derby\" (Nord-Süd-Derby)"],
    ["t001", "t005", "B", "Nord-Süd-Klassiker", "en.wikipedia \"German football rivalries\"; de.wikipedia \"SV Werder Bremen\""],
    ["t001", "t028", "D", "Münchner Stadtderby", "de.wikipedia \"Derby\", \"FC Bayern München\", \"TSV 1860 München\""],
    ["t017", "t022", "D", "Frankenderby", "de.wikipedia \"Frankenderby\", \"1. FC Nürnberg\", \"SpVgg Greuther Fürth\"; en.wikipedia \"German football rivalries\""],
    ["t075", "t055", "D", "", "de.wikipedia \"1. FC Schweinfurt 05\" (größte Rivalität der Fans)"],
    ["t055", "t249", "D", "Würzburger Stadtderby", "de.wikipedia \"Würzburger Kickers\""],
    ["t028", "t044", "D", "S-Bahn-Derby", "de.wikipedia \"TSV 1860 München\", \"SpVgg Unterhaching\""],
    ["t019", "t028", "D", "", "de.wikipedia \"FC Augsburg\" (Regionalderby Schwaben–Altbayern), \"TSV 1860 München\"; en.wikipedia \"German football rivalries\""],
    ["t019", "t032", "D", "", "de.wikipedia \"FC Augsburg\", \"FC Ingolstadt 04\"; en.wikipedia \"German football rivalries\""],
    ["t019", "t248", "D", "Augsburger Stadtderby", "de.wikipedia \"FC Augsburg\""],
    ["t040", "t032", "D", "Donauderby", "de.wikipedia \"SSV Jahn Regensburg\", \"FC Ingolstadt 04\"; en.wikipedia \"German football rivalries\""],
    ["t040", "t052", "D", "Ostbayern-Derby", "de.wikipedia \"SSV Jahn Regensburg\", \"SV Wacker Burghausen\""],
    ["t108", "t612", "D", "Allgäu-Derby", "de.wikipedia \"FC Memmingen\""],
    ["t007", "t063", "D", "Stuttgarter Stadtderby", "de.wikipedia \"Derby\", \"VfB Stuttgart\", \"Stuttgarter Kickers\"; en.wikipedia \"German football rivalries\""],
    ["t025", "t007", "D", "Baden-Württemberg-Derby", "de.wikipedia \"Derby\", \"Karlsruher SC\", \"VfB Stuttgart\"; en.wikipedia \"German football rivalries\""],
    ["t025", "t010", "D", "Badisches Derby", "de.wikipedia \"SC Freiburg\"; en.wikipedia \"German football rivalries\""],
    ["t016", "t010", "D", "Baden-Derby", "tsg-hoffenheim.de, scfreiburg.com, sport1, Sky"],
    ["t010", "t007", "D", "Baden-Württemberg-Derby", "de.wikipedia \"SC Freiburg\" (größte Rivalität; Name aus Freiburger Sicht)"],
    ["t036", "t051", "D", "Ostalbderby", "de.wikipedia \"1. FC Heidenheim\", \"VfR Aalen\"; en.wikipedia \"German football rivalries\""],
    ["t074", "t273", "D", "", "de.wikipedia \"SG Sonnenhof Großaspach\" (Lokalderby)"],
    ["t060", "t264", "D", "Mannheimer Stadtderby", "de.wikipedia \"SV Waldhof Mannheim\", \"VfR Mannheim\""],
    ["t025", "t021", "D", "", "de.wikipedia \"Karlsruher SC\", \"1. FC Kaiserslautern\""],
    ["t025", "t060", "D", "", "de.wikipedia \"Karlsruher SC\", \"SV Waldhof Mannheim\""],
    ["t021", "t045", "D", "Südwestderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"1. FC Kaiserslautern\""],
    ["t021", "t060", "D", "Südwestderby", "de.wikipedia \"SV Waldhof Mannheim\", \"1. FC Kaiserslautern\""],
    ["t012", "t021", "D", "Rheinland-Pfalz-Derby", "de.wikipedia \"1. FSV Mainz 05\"; rheinpfalz.de, goal.com"],
    ["t021", "t113", "D", "", "de.wikipedia \"FK Pirmasens\", \"1. FC Kaiserslautern\" (erste große Rivalität)"],
    ["t113", "t1844", "D", "", "de.wikipedia \"FK Pirmasens\" (Derbycharakter)"],
    ["t107", "t1895", "D", "Wormser Stadtderby", "de.wikipedia \"VfR Wormatia Worms\""],
    ["t045", "t078", "D", "Saarlandderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"FC 08 Homburg\""],
    ["t045", "t050", "D", "Saarlandderby", "dfb.de, rheinpfalz.de"],
    ["t009", "t054", "D", "Mainderby", "de.wikipedia \"Derby\", \"Eintracht Frankfurt\"; en.wikipedia \"German football rivalries\""],
    ["t009", "t035", "D", "Hessenderby", "de.wikipedia \"SV Darmstadt 98\", \"Eintracht Frankfurt\"; en.wikipedia \"German football rivalries\""],
    ["t009", "t049", "D", "Frankfurter Stadtderby", "de.wikipedia \"Eintracht Frankfurt\", \"FSV Frankfurt\" (heute eher freundschaftlich)"],
    ["t009", "t012", "D", "Rhein-Main-Derby", "de.wikipedia \"1. FSV Mainz 05\", \"Eintracht Frankfurt\" (vor allem Medien)"],
    ["t035", "t054", "D", "", "de.wikipedia \"SV Darmstadt 98\" (größte Rivalität)"],
    ["t049", "t054", "D", "", "de.wikipedia \"FSV Frankfurt\""],
    ["t008", "t014", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Borussia Mönchengladbach\", \"1. FC Köln\""],
    ["t014", "t003", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Bayer 04 Leverkusen\", \"1. FC Köln\""],
    ["t014", "t027", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\", \"1. FC Köln\""],
    ["t027", "t008", "D", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\" (Niederrhein-Derby)"],
    ["t027", "t003", "D", "Rheinisches Derby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"Fortuna Düsseldorf\", \"Bayer 04 Leverkusen\""],
    ["t003", "t008", "D", "Rheinisches Derby", "en.wikipedia \"German football rivalries\""],
    ["t027", "t030", "D", "Niederrhein-Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\" (auch Straßenbahn-Derby)"],
    ["t027", "t048", "D", "Niederrhein-Derby", "de.wikipedia \"Fortuna Düsseldorf\""],
    ["t014", "t072", "D", "Kölner Stadtderby", "de.wikipedia \"Derby\", \"SC Fortuna Köln\"; en.wikipedia \"German football rivalries\""],
    ["t073", "t072", "D", "Kölner Stadtderby", "de.wikipedia \"Derby\"; en.wikipedia \"German football rivalries\""],
    ["t101", "t1690", "D", "Krefelder Stadtderby", "de.wikipedia \"KFC Uerdingen 05\""],
    ["t118", "t1481", "D", "Bonner Stadtderby", "de.wikipedia \"Bonner SC\""],
    ["t002", "t006", "D", "Revierderby", "de.wikipedia \"Revierderby\", \"Borussia Dortmund\", \"FC Schalke 04\"; en.wikipedia \"German football rivalries\""],
    ["t018", "t109", "D", "Bochumer Stadtderby", "de.wikipedia \"Derby\", \"VfL Bochum\", \"SG Wattenscheid 09\"; en.wikipedia \"German football rivalries\""],
    ["t057", "t170", "D", "Essener Stadtderby", "de.wikipedia \"Rot-Weiss Essen\"; en.wikipedia \"German football rivalries\""],
    ["t018", "t002", "D", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"Revierderby\""],
    ["t018", "t006", "D", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"Revierderby\""],
    ["t018", "t030", "D", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"MSV Duisburg\"; en.wikipedia \"German football rivalries\""],
    ["t030", "t057", "D", "kleines Revierderby", "de.wikipedia \"MSV Duisburg\", \"Rot-Weiss Essen\"; en.wikipedia \"German football rivalries\""],
    ["t030", "t048", "D", "kleines Revierderby", "de.wikipedia \"MSV Duisburg\", \"Rot-Weiß Oberhausen\"; en.wikipedia \"German football rivalries\""],
    ["t057", "t048", "D", "kleines Revierderby", "de.wikipedia \"Rot-Weiss Essen\", \"Rot-Weiß Oberhausen\"; en.wikipedia \"German football rivalries\""],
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
    ["t168", "t062", "D", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\"; de.wikipedia \"SC Verl\""],
    ["t168", "t106", "D", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\""],
    ["t062", "t106", "D", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\""],
    ["t167", "t168", "D", "", "de.wikipedia \"SV Lippstadt 08\""],
    ["t080", "t767", "D", "Kreisderby", "de.wikipedia \"SV Rödinghausen\""],
    ["t104", "t294", "D", "", "de.wikipedia \"Sportfreunde Siegen\" (Nachbar-Derby)"],
    ["t015", "t031", "D", "Niedersachsenderby", "de.wikipedia \"Niedersachsenderby\", \"Hannover 96\", \"Eintracht Braunschweig\"; en.wikipedia \"German football rivalries\""],
    ["t068", "t038", "D", "", "de.wikipedia \"SV Meppen\" (Hauptrivale), \"VfL Osnabrück\"; t-online.de; en.wikipedia \"German football rivalries\""],
    ["t071", "t297", "D", "Koblenzer Stadtderby", "fv-rheinland.de (Rheinlandpokal-Finale 2018)"],
    ["t068", "t083", "D", "", "de.wikipedia \"SV Meppen\" (Hauptrivale)"],
    ["t091", "t083", "D", "", "de.wikipedia \"BSV Kickers Emden\" (Hauptrivale)"],
    ["t091", "t131", "D", "", "de.wikipedia \"BSV Kickers Emden\" (Hauptrivale)"],
    ["t083", "t195", "D", "Oldenburger Stadtderby", "de.wikipedia \"VfB Oldenburg\"; en.wikipedia \"German football rivalries\""],
    ["t005", "t013", "D", "Nordderby", "de.wikipedia \"Nordderby\", \"Derby\", \"Hamburger SV\", \"SV Werder Bremen\"; en.wikipedia \"German football rivalries\""],
    ["t029", "t023", "D", "Nordderby", "de.wikipedia \"F.C. Hansa Rostock\", \"FC St. Pauli\"; en.wikipedia \"German football rivalries\""],
    ["t013", "t023", "D", "Hamburger Stadtderby", "de.wikipedia \"Derby\", \"Hamburger SV\", \"FC St. Pauli\"; en.wikipedia \"German football rivalries\""],
    ["t061", "t039", "D", "Schleswig-Holstein-Derby", "de.wikipedia \"Nordderby\", \"VfB Lübeck\"; en.wikipedia \"German football rivalries\""],
    ["t061", "t128", "D", "Lübecker Stadtderby", "de.wikipedia \"VfB Lübeck\", \"1. FC Phönix Lübeck\""],
    ["t061", "t023", "D", "Nordderby", "de.wikipedia \"VfB Lübeck\", \"FC St. Pauli\""],
    ["t011", "t020", "D", "Berliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"Hertha BSC\""],
    ["t011", "t137", "D", "Berliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"Tennis Borussia Berlin\""],
    ["t020", "t085", "D", "Ostberliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"BFC Dynamo\"; en.wikipedia \"German football rivalries\""],
    ["t011", "t034", "D", "Berlin-Brandenburg-Derby", "de.wikipedia \"Derby\", \"Hertha BSC\"; volksstimme.de"],
    ["t034", "t065", "D", "Brandenburgderby", "de.wikipedia \"SV Babelsberg 03\" (Erzrivale); tagesspiegel.de, berliner-zeitung.de; en.wikipedia \"German football rivalries\""],
    ["t011", "t029", "D", "Nordostderby", "de.wikipedia \"F.C. Hansa Rostock\", \"Hertha BSC\""],
    ["t033", "t037", "D", "Sachsenderby", "de.wikipedia \"FC Erzgebirge Aue\"; polizei.sachsen.de, dfb.de, sport1"],
    ["t033", "t069", "D", "Westsachsenderby", "polizei.sachsen.de, diefalsche9.de, freiepresse.de; de.wikipedia \"FSV Zwickau\" (größte Rivalität)"],
    ["t033", "t056", "D", "Westsachsenderby", "diefalsche9.de (Bezirksderby), freiepresse.de"],
    ["t056", "t069", "D", "Westsachsenderby", "freiepresse.de"],
    ["t084", "t139", "D", "Leipziger Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"1. FC Lokomotive Leipzig\"; l-iz.de, taz.de"],
    ["t093", "t098", "D", "Vogtlandderby", "freiepresse.de, vfc-plauen.de, volksstimme.de"],
    ["t046", "t059", "D", "Sachsen-Anhalt-Derby", "de.wikipedia \"Ostderby\", \"Hallescher FC\", \"1. FC Magdeburg\"; volksstimme.de"],
    ["t058", "t053", "D", "Thüringenderby", "de.wikipedia \"Derby\", \"Ostderby\", \"FC Carl Zeiss Jena\"; en.wikipedia \"German football rivalries\""],
    ["t082", "t251", "D", "Oberfrankenderby", "Nutzerangabe; de.wikipedia \"SpVgg Bayreuth\" (ausgeprägteste Rivalität mit Bayern Hof)"],
    ["t082", "t157", "D", "Oberfrankenderby", "Nutzerangabe"],
    ["t103", "t108", "D", "", "de.wikipedia \"FV Illertissen\" (Derbyrivalität seit der Regionalliga)"],
    ["t087", "t085", "D", "Berliner politisches Derby", "en.wikipedia \"German football rivalries\""],
    ["t008", "t002", "D", "Borussen-Derby", "en.wikipedia \"German football rivalries\""],
    ["t066", "t036", "D", "", "de.wikipedia \"SSV Ulm 1846\" (größte Rivalen), \"1. FC Heidenheim\" (Rivalität)"],
    ["t144", "t231", "D", "Oberlausitz-Derby", "alles-lausitz.de (\"ultimatives Oberlausitz-Derby\"); vfc-plauen.de (VFC-Journal: Derby Bautzen–Bischofswerda)"],
    ["t217", "t528", "D", "Brandenburger Stadtderby", "en.wikipedia \"German football rivalries\""],
    ["t176", "t1749", "D", "Fuldaer Stadtderby", "de.wikipedia \"SG Barockstadt Fulda-Lehnerz\" (Lokalrivale Borussia Fulda)"],
    ["t001", "t007", "B", "Südgipfel", "en.wikipedia \"German football rivalries\" (Südderby, Südgipfel, Südschlager)"],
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
  FR.OST_STATES = ['Brandenburg', 'Mecklenburg-Vorpommern', 'Sachsen', 'Sachsen-Anhalt', 'Thüringen'];
  // Ostduell: beide aus den ostdeutschen Ländern oder dem früheren Ost-Berlin
  FR.OST_BERLIN = ['t020', 't085', 't140', 't096', 't229', 't485', 't521', 't539', 't1313', 't1314', 't1316', 't1328', 't514'];
  // Duell im selben Bundesland (Berlin und Hamburg sind Stadtduelle)
  FR.LAND_DUELL = {"Bayern": "Bayernduell", "Baden-Württemberg": "Baden-Württemberg-Duell", "Hessen": "Hessenduell", "Niedersachsen": "Niedersachsenduell", "Nordrhein-Westfalen": "NRW-Duell", "Rheinland-Pfalz": "Rheinland-Pfalz-Duell", "Saarland": "Saarlandduell", "Schleswig-Holstein": "Schleswig-Holstein-Duell", "Mecklenburg-Vorpommern": "Mecklenburg-Vorpommern-Duell", "Brandenburg": "Brandenburgduell", "Sachsen": "Sachsenduell", "Sachsen-Anhalt": "Sachsen-Anhalt-Duell", "Thüringen": "Thüringenduell", "Bremen": "Bremenduell"};

  var info = null, pairOf = null, pairsBy = null, ostSet = null;
  // je Verein: Stadt
  var prep = function () {
    if (info) return;
    info = {}; pairOf = {}; pairsBy = {}; ostSet = {};
    FR.TEAM_LIST.forEach(function (x) { if (FR.OST_STATES.indexOf(x.bl) >= 0) ostSet[x.id] = 1; });
    FR.OST_BERLIN.forEach(function (id) { ostSet[id] = 1; });
    var get = function (id) { return info[id] || (info[id] = { city: "" }); };
    Object.keys(FR.CITY_CLUBS).forEach(function (c) { FR.CITY_CLUBS[c].forEach(function (id) { get(id).city = c; }); });
    FR.DERBYS.forEach(function (p) {
      pairOf[p[0] + "|" + p[1]] = pairOf[p[1] + "|" + p[0]] = p;
      (pairsBy[p[0]] || (pairsBy[p[0]] = {}))[p[1]] = p; (pairsBy[p[1]] || (pairsBy[p[1]] = {}))[p[0]] = p;
    });
  };
  FR.cityOf = function (id) { prep(); return (info[id] && info[id].city) || ""; };
  FR.cityDuelName = function (c) { return FR.CITY_ADJ[c] ? FR.CITY_ADJ[c] + " Stadtduell" : "Stadtduell " + c; };
  FR.isOst = function (id) { prep(); return !!ostSet[id]; };
  // Art und Name einer Paarung: { kind: "derby" | "duell", name, src } oder null
  FR.duelOf = function (a, b) {
    prep();
    var p = pairOf[a + "|" + b];
    if (p) return { kind: p[2] === "D" ? "derby" : "duell", name: p[3] || "Derby", src: p[4], researched: true };
    var ia = info[a], ib = info[b];
    if (ia && ib && ia.city && ia.city === ib.city) return { kind: "duell", name: FR.cityDuelName(ia.city) };
    var ta = FR.team(a), tb = FR.team(b);
    if (ta && tb && ta.bl === tb.bl && FR.LAND_DUELL[ta.bl]) return { kind: "duell", name: FR.LAND_DUELL[ta.bl] };
    if (ostSet[a] && ostSet[b]) return { kind: "duell", name: "Ostduell" };
    return null;
  };
  // Alle Gegner eines Vereins nach Art und Name gruppiert (schnell, für die Übersicht):
  // [{ kind, name, rank, src: {id: Quelle}, ids: [...] }], jeder Gegner steht nur unter dem engsten Namen
  FR.duelGroups = function (id) {
    prep();
    var me = info[id] || { city: "" }, t = FR.team(id), ost = ostSet[id], mine = pairsBy[id] || {}, groups = {}, list = [];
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
      if (io && me.city && io.city === me.city) { add("duell", FR.cityDuelName(me.city), 1, o); return; }
      if (x.bl === t.bl && FR.LAND_DUELL[t.bl]) { add("duell", FR.LAND_DUELL[t.bl], 100, o); return; }
      if (ost && ostSet[o]) add("duell", "Ostduell", 101, o);
    });
    return list.sort(function (a, b) { return a.rank - b.rank; });
  };
})(globalThis.FR = globalThis.FR || {});
