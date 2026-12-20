/* Fußballrechner – Derbys (Recherche Dezember 2026) und eigene Derbys.
   Nur Derbys, keine Duelle: die bekannten, irgendwo belegten Derbys (auch echte Stadtderbys) und die eigenen,
   die man unter Vereine → Derbys selbst hinzufügt (FR.state.settings.ownDerbys = [[Verein, Verein, Name], …]). */
(function (FR) {
  'use strict';
  // [Verein, Verein, Name ("" = einfach Derby), Quellen]
  FR.DERBYS = [
    ["t001", "t028", "Münchner Stadtderby", "de.wikipedia \"Derby\", \"FC Bayern München\", \"TSV 1860 München\""],
    ["t017", "t022", "Frankenderby", "de.wikipedia \"Frankenderby\", \"1. FC Nürnberg\", \"SpVgg Greuther Fürth\"; en.wikipedia \"German football rivalries\""],
    ["t075", "t055", "", "de.wikipedia \"1. FC Schweinfurt 05\" (größte Rivalität der Fans)"],
    ["t055", "t249", "Würzburger Stadtderby", "de.wikipedia \"Würzburger Kickers\""],
    ["t028", "t044", "S-Bahn-Derby", "de.wikipedia \"TSV 1860 München\", \"SpVgg Unterhaching\""],
    ["t019", "t028", "", "de.wikipedia \"FC Augsburg\" (Regionalderby Schwaben–Altbayern), \"TSV 1860 München\"; en.wikipedia \"German football rivalries\""],
    ["t019", "t032", "", "de.wikipedia \"FC Augsburg\", \"FC Ingolstadt 04\"; en.wikipedia \"German football rivalries\""],
    ["t019", "t248", "Augsburger Stadtderby", "de.wikipedia \"FC Augsburg\""],
    ["t040", "t032", "Donauderby", "de.wikipedia \"SSV Jahn Regensburg\", \"FC Ingolstadt 04\"; en.wikipedia \"German football rivalries\""],
    ["t040", "t052", "Ostbayern-Derby", "de.wikipedia \"SSV Jahn Regensburg\", \"SV Wacker Burghausen\""],
    ["t108", "t612", "Allgäu-Derby", "de.wikipedia \"FC Memmingen\""],
    ["t007", "t063", "Stuttgarter Stadtderby", "de.wikipedia \"Derby\", \"VfB Stuttgart\", \"Stuttgarter Kickers\"; en.wikipedia \"German football rivalries\""],
    ["t025", "t007", "Baden-Württemberg-Derby", "de.wikipedia \"Derby\", \"Karlsruher SC\", \"VfB Stuttgart\"; en.wikipedia \"German football rivalries\""],
    ["t025", "t010", "Badisches Derby", "de.wikipedia \"SC Freiburg\"; en.wikipedia \"German football rivalries\""],
    ["t016", "t010", "Baden-Derby", "tsg-hoffenheim.de, scfreiburg.com, sport1, Sky"],
    ["t010", "t007", "Baden-Württemberg-Derby", "de.wikipedia \"SC Freiburg\" (größte Rivalität; Name aus Freiburger Sicht)"],
    ["t036", "t051", "Ostalbderby", "de.wikipedia \"1. FC Heidenheim\", \"VfR Aalen\"; en.wikipedia \"German football rivalries\""],
    ["t074", "t273", "", "de.wikipedia \"SG Sonnenhof Großaspach\" (Lokalderby)"],
    ["t060", "t264", "Mannheimer Stadtderby", "de.wikipedia \"SV Waldhof Mannheim\", \"VfR Mannheim\""],
    ["t025", "t021", "", "de.wikipedia \"Karlsruher SC\", \"1. FC Kaiserslautern\""],
    ["t025", "t060", "", "de.wikipedia \"Karlsruher SC\", \"SV Waldhof Mannheim\""],
    ["t021", "t045", "Südwestderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"1. FC Kaiserslautern\""],
    ["t021", "t060", "Südwestderby", "de.wikipedia \"SV Waldhof Mannheim\", \"1. FC Kaiserslautern\""],
    ["t012", "t021", "Rheinland-Pfalz-Derby", "de.wikipedia \"1. FSV Mainz 05\"; rheinpfalz.de, goal.com"],
    ["t021", "t113", "", "de.wikipedia \"FK Pirmasens\", \"1. FC Kaiserslautern\" (erste große Rivalität)"],
    ["t113", "t1844", "", "de.wikipedia \"FK Pirmasens\" (Derbycharakter)"],
    ["t107", "t1895", "Wormser Stadtderby", "de.wikipedia \"VfR Wormatia Worms\""],
    ["t045", "t078", "Saarlandderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"FC 08 Homburg\""],
    ["t045", "t050", "Saarlandderby", "dfb.de, rheinpfalz.de"],
    ["t009", "t054", "Mainderby", "de.wikipedia \"Derby\", \"Eintracht Frankfurt\"; en.wikipedia \"German football rivalries\""],
    ["t009", "t035", "Hessenderby", "de.wikipedia \"SV Darmstadt 98\", \"Eintracht Frankfurt\"; en.wikipedia \"German football rivalries\""],
    ["t009", "t049", "Frankfurter Stadtderby", "de.wikipedia \"Eintracht Frankfurt\", \"FSV Frankfurt\" (heute eher freundschaftlich)"],
    ["t009", "t012", "Rhein-Main-Derby", "de.wikipedia \"1. FSV Mainz 05\", \"Eintracht Frankfurt\" (vor allem Medien)"],
    ["t035", "t054", "", "de.wikipedia \"SV Darmstadt 98\" (größte Rivalität)"],
    ["t049", "t054", "", "de.wikipedia \"FSV Frankfurt\""],
    ["t008", "t014", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Borussia Mönchengladbach\", \"1. FC Köln\""],
    ["t014", "t003", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Bayer 04 Leverkusen\", \"1. FC Köln\""],
    ["t014", "t027", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\", \"1. FC Köln\""],
    ["t027", "t008", "Rheinisches Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\" (Niederrhein-Derby)"],
    ["t027", "t003", "Rheinisches Derby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"Fortuna Düsseldorf\", \"Bayer 04 Leverkusen\""],
    ["t003", "t008", "Rheinisches Derby", "en.wikipedia \"German football rivalries\""],
    ["t027", "t030", "Niederrhein-Derby", "de.wikipedia \"Rheinisches Derby\", \"Fortuna Düsseldorf\" (auch Straßenbahn-Derby)"],
    ["t027", "t048", "Niederrhein-Derby", "de.wikipedia \"Fortuna Düsseldorf\""],
    ["t014", "t072", "Kölner Stadtderby", "de.wikipedia \"Derby\", \"SC Fortuna Köln\"; en.wikipedia \"German football rivalries\""],
    ["t073", "t072", "Kölner Stadtderby", "de.wikipedia \"Derby\"; en.wikipedia \"German football rivalries\""],
    ["t101", "t1690", "Krefelder Stadtderby", "de.wikipedia \"KFC Uerdingen 05\""],
    ["t118", "t1481", "Bonner Stadtderby", "de.wikipedia \"Bonner SC\""],
    ["t002", "t006", "Revierderby", "de.wikipedia \"Revierderby\", \"Borussia Dortmund\", \"FC Schalke 04\"; en.wikipedia \"German football rivalries\""],
    ["t018", "t109", "Bochumer Stadtderby", "de.wikipedia \"Derby\", \"VfL Bochum\", \"SG Wattenscheid 09\"; en.wikipedia \"German football rivalries\""],
    ["t057", "t170", "Essener Stadtderby", "de.wikipedia \"Rot-Weiss Essen\"; en.wikipedia \"German football rivalries\""],
    ["t018", "t002", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"Revierderby\""],
    ["t018", "t006", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"Revierderby\""],
    ["t018", "t030", "kleines Revierderby", "de.wikipedia \"VfL Bochum\", \"MSV Duisburg\"; en.wikipedia \"German football rivalries\""],
    ["t030", "t057", "kleines Revierderby", "de.wikipedia \"MSV Duisburg\", \"Rot-Weiss Essen\"; en.wikipedia \"German football rivalries\""],
    ["t030", "t048", "kleines Revierderby", "de.wikipedia \"MSV Duisburg\", \"Rot-Weiß Oberhausen\"; en.wikipedia \"German football rivalries\""],
    ["t057", "t048", "kleines Revierderby", "de.wikipedia \"Rot-Weiss Essen\", \"Rot-Weiß Oberhausen\"; en.wikipedia \"German football rivalries\""],
    ["t057", "t006", "kleines Revierderby", "de.wikipedia \"Rot-Weiss Essen\" (größte Abneigung, 10 km)"],
    ["t057", "t027", "", "de.wikipedia \"Rot-Weiss Essen\", \"Fortuna Düsseldorf\""],
    ["t067", "t057", "", "de.wikipedia \"Wuppertaler SV\" (Erzrivale), \"Rot-Weiss Essen\""],
    ["t067", "t027", "", "de.wikipedia \"Wuppertaler SV\", \"Fortuna Düsseldorf\""],
    ["t067", "t116", "", "de.wikipedia \"Wuppertaler SV\" (Velbert sieht den WSV als Erzrivalen)"],
    ["t067", "t1493", "", "de.wikipedia \"Wuppertaler SV\" (bergische Rivalen)"],
    ["t047", "t038", "Grenzlandderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"VfL Osnabrück\"; en.wikipedia \"SC Preußen Münster\""],
    ["t024", "t047", "Westfalenderby", "en.wikipedia \"German football rivalries\"; de.wikipedia \"DSC Arminia Bielefeld\""],
    ["t024", "t038", "", "de.wikipedia \"DSC Arminia Bielefeld\" (Derby laut Fans und Medien; \"Derby-Dreieck\")"],
    ["t024", "t026", "Ostwestfalenderby", "de.wikipedia \"DSC Arminia Bielefeld\""],
    ["t168", "t062", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\"; de.wikipedia \"SC Verl\""],
    ["t168", "t106", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\""],
    ["t062", "t106", "Kreisderby Gütersloh", "en.wikipedia \"German football rivalries\""],
    ["t167", "t168", "", "de.wikipedia \"SV Lippstadt 08\""],
    ["t080", "t767", "Kreisderby", "de.wikipedia \"SV Rödinghausen\""],
    ["t104", "t294", "", "de.wikipedia \"Sportfreunde Siegen\" (Nachbar-Derby)"],
    ["t015", "t031", "Niedersachsenderby", "de.wikipedia \"Niedersachsenderby\", \"Hannover 96\", \"Eintracht Braunschweig\"; en.wikipedia \"German football rivalries\""],
    ["t068", "t038", "", "de.wikipedia \"SV Meppen\" (Hauptrivale), \"VfL Osnabrück\"; t-online.de; en.wikipedia \"German football rivalries\""],
    ["t071", "t297", "Koblenzer Stadtderby", "fv-rheinland.de (Rheinlandpokal-Finale 2018)"],
    ["t068", "t083", "", "de.wikipedia \"SV Meppen\" (Hauptrivale)"],
    ["t091", "t083", "", "de.wikipedia \"BSV Kickers Emden\" (Hauptrivale)"],
    ["t091", "t131", "", "de.wikipedia \"BSV Kickers Emden\" (Hauptrivale)"],
    ["t083", "t195", "Oldenburger Stadtderby", "de.wikipedia \"VfB Oldenburg\"; en.wikipedia \"German football rivalries\""],
    ["t005", "t013", "Nordderby", "de.wikipedia \"Nordderby\", \"Derby\", \"Hamburger SV\", \"SV Werder Bremen\"; en.wikipedia \"German football rivalries\""],
    ["t029", "t023", "Nordderby", "de.wikipedia \"F.C. Hansa Rostock\", \"FC St. Pauli\"; en.wikipedia \"German football rivalries\""],
    ["t013", "t023", "Hamburger Stadtderby", "de.wikipedia \"Derby\", \"Hamburger SV\", \"FC St. Pauli\"; en.wikipedia \"German football rivalries\""],
    ["t061", "t039", "Schleswig-Holstein-Derby", "de.wikipedia \"Nordderby\", \"VfB Lübeck\"; en.wikipedia \"German football rivalries\""],
    ["t061", "t128", "Lübecker Stadtderby", "de.wikipedia \"VfB Lübeck\", \"1. FC Phönix Lübeck\""],
    ["t061", "t023", "Nordderby", "de.wikipedia \"VfB Lübeck\", \"FC St. Pauli\""],
    ["t011", "t020", "Berliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"Hertha BSC\""],
    ["t011", "t137", "Berliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"Tennis Borussia Berlin\""],
    ["t020", "t085", "Ostberliner Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"BFC Dynamo\"; en.wikipedia \"German football rivalries\""],
    ["t011", "t034", "Berlin-Brandenburg-Derby", "de.wikipedia \"Derby\", \"Hertha BSC\"; volksstimme.de"],
    ["t034", "t065", "Brandenburgderby", "de.wikipedia \"SV Babelsberg 03\" (Erzrivale); tagesspiegel.de, berliner-zeitung.de; en.wikipedia \"German football rivalries\""],
    ["t011", "t029", "Nordostderby", "de.wikipedia \"F.C. Hansa Rostock\", \"Hertha BSC\""],
    ["t033", "t037", "Sachsenderby", "de.wikipedia \"FC Erzgebirge Aue\"; polizei.sachsen.de, dfb.de, sport1"],
    ["t033", "t069", "Westsachsenderby", "polizei.sachsen.de, diefalsche9.de, freiepresse.de; de.wikipedia \"FSV Zwickau\" (größte Rivalität)"],
    ["t033", "t056", "Westsachsenderby", "diefalsche9.de (Bezirksderby), freiepresse.de"],
    ["t056", "t069", "Westsachsenderby", "freiepresse.de"],
    ["t084", "t139", "Leipziger Stadtderby", "de.wikipedia \"Derby\", \"Ostderby\", \"1. FC Lokomotive Leipzig\"; l-iz.de, taz.de"],
    ["t093", "t098", "Vogtlandderby", "freiepresse.de, vfc-plauen.de, volksstimme.de"],
    ["t046", "t059", "Sachsen-Anhalt-Derby", "de.wikipedia \"Ostderby\", \"Hallescher FC\", \"1. FC Magdeburg\"; volksstimme.de"],
    ["t058", "t053", "Thüringenderby", "de.wikipedia \"Derby\", \"Ostderby\", \"FC Carl Zeiss Jena\"; en.wikipedia \"German football rivalries\""],
    ["t082", "t251", "Oberfrankenderby", "Nutzerangabe; de.wikipedia \"SpVgg Bayreuth\" (ausgeprägteste Rivalität mit Bayern Hof)"],
    ["t082", "t157", "Oberfrankenderby", "Nutzerangabe"],
    ["t103", "t108", "", "de.wikipedia \"FV Illertissen\" (Derbyrivalität seit der Regionalliga)"],
    ["t087", "t085", "Berliner politisches Derby", "en.wikipedia \"German football rivalries\""],
    ["t008", "t002", "Borussen-Derby", "en.wikipedia \"German football rivalries\""],
    ["t066", "t036", "", "de.wikipedia \"SSV Ulm 1846\" (größte Rivalen), \"1. FC Heidenheim\" (Rivalität)"],
    ["t144", "t231", "Oberlausitz-Derby", "alles-lausitz.de (\"ultimatives Oberlausitz-Derby\"); vfc-plauen.de (VFC-Journal: Derby Bautzen–Bischofswerda)"],
    ["t217", "t528", "Brandenburger Stadtderby", "en.wikipedia \"German football rivalries\""],
    ["t176", "t1749", "Fuldaer Stadtderby", "de.wikipedia \"SG Barockstadt Fulda-Lehnerz\" (Lokalrivale Borussia Fulda)"]
  ];

  FR.ownDerbys = function () { var s = FR.state && FR.state.settings; return (s && s.ownDerbys) || []; };
  var cache = null, cacheSig = null;
  // Paare je Verein; wird neu gebaut, sobald sich die eigenen Derbys ändern
  var prep = function () {
    var own = FR.ownDerbys(), sig = JSON.stringify(own);
    if (cache && sig === cacheSig) return cache;
    var by = {}, pair = {};
    var put = function (a, b, d) { pair[a + "|" + b] = pair[b + "|" + a] = d; (by[a] || (by[a] = {}))[b] = d; (by[b] || (by[b] = {}))[a] = d; };
    FR.DERBYS.forEach(function (p) { put(p[0], p[1], { name: p[2] || "Derby", src: p[3], own: false }); });
    own.forEach(function (o, i) { if (FR.TEAMS[o[0]] && FR.TEAMS[o[1]] && o[0] !== o[1]) put(o[0], o[1], { name: o[2] || "Derby", src: "", own: true, index: i }); });
    cacheSig = sig;
    return (cache = { by: by, pair: pair });
  };
  // Derby zweier Vereine: { name, src, own } oder null
  FR.derbyOf = function (a, b) { return prep().pair[a + "|" + b] || null; };
  // Alle Derbys eines Vereins nach Namen: [{ name, ids, src: {id: Quelle}, own: {id: true} }]
  FR.derbyGroups = function (id) {
    var mine = prep().by[id] || {}, groups = {}, list = [];
    Object.keys(mine).forEach(function (o) {
      var d = mine[o], g = groups[d.name];
      if (!g) { g = groups[d.name] = { name: d.name, ids: [], src: {}, own: {} }; list.push(g); }
      g.ids.push(o); if (d.src) g.src[o] = d.src; if (d.own) g.own[o] = true;
    });
    return list;
  };
  FR.hasDerby = function (id) { return !!prep().by[id]; };
})(globalThis.FR = globalThis.FR || {});
