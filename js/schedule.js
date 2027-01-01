/* Fußballrechner – Spielplan: Hin- und Rückrunde, Anstoßzeiten, Saisonablauf. Keine Kalenderdaten:
   intern ist die Saison eine Folge von Wochen, damit Ligen und Pokalrunden in der richtigen Reihenfolge stehen. */
(function (FR) {
  'use strict';

  // Spielplan nach dem Kreisverfahren (kanonische Paarungen), Rückrunde gespiegelt wie in der Bundesliga.
  // Heimrecht so, dass jeder Verein möglichst H-A-H-A spielt: in der Hinrunde höchstens einmal zweimal hintereinander
  // Heim oder Auswärts, dazu höchstens einmal an der Wende zur Rückrunde (mehr geht mit gespiegelter Rückrunde nicht),
  // zwei Vereine wechseln die ganze Saison sauber, nie dreimal hintereinander dasselbe.
  // homeFirst (z. B. der Meister) bekommt am 1. Spieltag ein Heimspiel. Liefert Runden als Listen von [heim, gast].
  FR.roundRobin = function (teams, seed, homeFirst) {
    var rnd = FR.rng(seed);
    var arr = FR.shuffle(teams, rnd);
    if (arr.length % 2) arr.push(null);
    var m = arr.length, N = m - 1, base = [], r, k;
    for (r = 0; r < N; r++) {
      var g = [r % 2 === 0 ? [N, r] : [r, N]];
      for (k = 1; k < m / 2; k++) {
        var x = (r + k) % N, y = (r - k + N) % N;
        g.push(k % 2 === 1 ? [x, y] : [y, x]);
      }
      base.push(g);
    }
    // um eine ungerade Zahl von Runden (3 … m-3) verschieben: dann hat niemand drei gleiche hintereinander
    var nShift = m / 2 - 2, shift = nShift > 0 ? 3 + 2 * Math.floor(rnd() * nShift) : 0;
    var lab = base.slice(shift).concat(base.slice(0, shift));
    // Heimrecht am 1. Spieltag: homeFirst auf einen Platz setzen, der zum Auftakt zu Hause spielt
    if (homeFirst != null) {
      var at = arr.indexOf(homeFirst);
      if (at >= 0 && !lab[0].some(function (p) { return p[0] === at && arr[p[1]] != null; })) {
        var to = lab[0].filter(function (p) { return arr[p[1]] != null && arr[p[0]] != null; })[0];
        if (to) { var t = arr[to[0]]; arr[to[0]] = homeFirst; arr[at] = t; }
      }
    }
    var rounds = lab.map(function (gs) {
      return gs.filter(function (p) { return arr[p[0]] != null && arr[p[1]] != null; }).map(function (p) { return [arr[p[0]], arr[p[1]]]; });
    });
    var back = rounds.map(function (gs) { return gs.map(function (p) { return [p[1], p[0]]; }); });
    return rounds.concat(back);
  };

  // Reihenfolge der Wochentage innerhalb einer Spielwoche
  FR.WD_ORDER = { Di: 1, Mi: 2, Do: 3, Fr: 4, Sa: 5, So: 6, Mo: 7 };
  FR.WD_LONG = { Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag', Mo: 'Montag' };
  FR.byKickoff = function (a, b) {
    return (FR.WD_ORDER[a.wd] || 9) - (FR.WD_ORDER[b.wd] || 9) || (a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
  };

  // ---------- Saisonablauf ----------
  // 42 Wochenenden. Am 4. Wochenende ist die 1. Runde im DFB-Pokal, dann starten die Bundesliga.
  // Die 3. Bundesliga, 4. Ligen und Regionalligen haben dann schon 3 Spieltage, die 2. Bundesliga 2.
  // Alle Ligen haben ihren letzten Spieltag am 42. Wochenende. Wer weniger Spieltage hat, ist dazwischen ab und zu spielfrei.
  FR.CAL = {
    weekends: 42,
    cupWeekend: 4,
    start: { BL: 5, BL2: 2 }, // alle anderen am 1. Wochenende
    // Pokalwochen unter der Woche: [nach Wochenende, Wettbewerb]; Landespokal: Viertel- und Halbfinale;
    // DFL-Pokal: 2. Runde bis Halbfinale
    midweeks: [[11, 'dfb'], [13, 'dfl'], [18, 'dfb'], [21, 'dfl'], [25, 'dfl'], [27, 'dfb'], [29, 'dfl'], [31, 'land'], [33, 'dfl'], [35, 'dfb'], [38, 'land']],
    // DFL-Pokal: 1. Runde an einem eigenen Wochenende nach diesem Liga-Wochenende (wie die 1. Runde im DFB-Pokal);
    // das Finale bekommt ein eigenes Wochenende nach der Saison
    dflWeekend: 6,
    // Wochenenden nur für die Landespokale (Vorrunde bis Achtelfinale), jeweils nach diesem Liga-Wochenende
    landWeekends: [1, 8, 15, 23]
  };

  // Liefert {weeks:[{type,label}], leagues:{lid:[Woche je Spieltag]}, dfb:[Woche je Runde], land:[alle Landespokal-Wochen],
  // landWE:[4 Wochenenden], landMW:[Viertel-, Halbfinale], landFin, rel:[Hin, Rück], dfl:[Woche je Runde]}
  // list: Ligen der Saison; withRel: mit den beiden Terminen für die Relegation (nur frühere Form)
  FR.buildCalendar = function (list, withRel) {
    var C = FR.CAL, weeks = [], weIdx = {}, dfb = [], land = [], landWE = [], landMW = [], dfl = [];
    for (var w = 1; w <= C.weekends; w++) {
      weIdx[w] = weeks.length;
      if (w === C.cupWeekend) { dfb.push(weeks.length); weeks.push({ type: 'WE', label: 'Pokalwochenende' }); }
      else weeks.push({ type: 'WE' });
      C.midweeks.forEach(function (m) {
        if (m[0] !== w) return;
        if (m[1] === 'dfb') dfb.push(weeks.length); else if (m[1] === 'dfl') dfl.push(weeks.length); else { land.push(weeks.length); landMW.push(weeks.length); }
        weeks.push({ type: 'MW', label: m[1] === 'dfb' ? 'DFB-Pokal' : m[1] === 'dfl' ? 'DFL-Pokal' : 'Landespokale' });
      });
      if (C.landWeekends.indexOf(w) >= 0) { land.push(weeks.length); landWE.push(weeks.length); weeks.push({ type: 'WE', label: 'Landespokale' }); }
      if (w === C.dflWeekend) { dfl.push(weeks.length); weeks.push({ type: 'WE', label: 'DFL-Pokal' }); }
    }
    dfl.push(weeks.length);
    weeks.push({ type: 'WE', label: 'DFL-Pokalfinale' });
    var rel = [];
    if (withRel) ['MW', 'WE'].forEach(function (t) { rel.push(weeks.length); weeks.push({ type: t, label: 'Relegation' }); });
    var fin = weeks.length;
    weeks.push({ type: 'WE', label: 'Pokalfinals' });
    dfb.push(fin); land.push(fin);

    var leagues = {};
    list.forEach(function (l) {
      var days = (l.size - 1) * 2;
      var avail = [];
      for (var w = C.start[l.id] || 1; w <= C.weekends; w++) if (w !== C.cupWeekend) avail.push(w);
      var pauses = avail.length - days, skip = {};
      if (pauses > 0) {
        // spielfreie Wochenenden gleichmäßig verteilen, nicht am Anfang und nicht in den letzten Wochen
        var lo = 3, hi = avail.length - 5;
        for (var i = 0; i < pauses; i++) skip[avail[lo + Math.floor((i + 0.5) * (hi - lo) / pauses)]] = true;
      }
      var list = avail.filter(function (w) { return !skip[w]; }).slice(-days);
      leagues[l.id] = list.map(function (w) { return weIdx[w]; });
    });
    return { weeks: weeks, leagues: leagues, dfb: dfb, land: land, landWE: landWE, landMW: landMW, landFin: fin, rel: rel, dfl: dfl };
  };

  // Entfernung in km (Luftlinie) zwischen den Sitzen zweier Vereine, null wenn unbekannt
  FR.km = function (a, b) {
    var A = FR.team(a), B = FR.team(b);
    if (A.lat == null || B.lat == null) return null;
    var R = 6371, rad = Math.PI / 180, dLat = (B.lat - A.lat) * rad, dLon = (B.lon - A.lon) * rad;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(A.lat * rad) * Math.cos(B.lat * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(x))));
  };
  // ---------- Terminierung der Ligen ----------
  // Die Anstoßzeiten werden wie im echten Fußball in Blöcken angesetzt: 1.–6. Spieltag, danach je vier Spieltage,
  // mit der Rückrunde beginnt es neu (Rest von einem Spieltag hängt am Block davor). Angesetzt wird mit dem Knopf
  // „Jetzt terminieren“: der erste Block zum Saisonstart, jeder weitere, sobald der Block davor fertig gespielt ist
  // (mit der Tabelle von dann). Die letzten beiden Spieltage sind ein eigener Block, in jeder Liga samstags alle gleichzeitig.
  // Spiele ohne Termin: Art 'offen'.
  FR.FINAL_DAYS = 2;
  // Die letzten beiden Spieltage sind immer ein eigener Block; ihre Termine stehen von Anfang an fest.
  // rule: 2 = so; fehlt sie, gilt die frühere Einteilung (abgeschlossene Saisons: der letzte Block enthielt auch die
  // Spieltage davor); 1 = frühere Einteilung, nur der letzte Block ist geteilt (Saison war bei der Umstellung schon so weit)
  FR.blocksOf = function (n, rule) {
    var half = Math.ceil(n / 2), fin = n - FR.FINAL_DAYS, out = [];
    [[0, half, 6], [half, rule === 2 ? fin : n, 4]].forEach(function (h) {
      var s = h[0], len = h[2];
      while (s < h[1]) {
        var e = Math.min(h[1], s + len);
        if (h[1] - e > 0 && h[1] - e < 2) e = h[1];
        out.push([s, e]);
        s = e; len = 4;
      }
    });
    if (rule === 1) out[out.length - 1][1] = fin;
    if (rule) out.push([fin, n]);
    return out;
  };
  FR.packBlocks = function (pack) { return FR.blocksOf(pack.days.length, pack.bl); };
  // Laufende Saison auf die neue Einteilung umstellen, ohne schon angesetzte Termine zu ändern
  FR.splitFinalBlock = function (pack) {
    if (pack.fixed == null || pack.bl) return;
    var n = pack.days.length, old = FR.blocksOf(n), neu = FR.blocksOf(n, 2), i = 0;
    if (pack.fixed >= old.length) return; // schon alles angesetzt
    while (i < old.length && neu[i] && old[i][1] === neu[i][1]) i++;
    pack.bl = pack.fixed <= i ? 2 : 1;
  };
  // Nach welchem Spieltag (ab 1) ein Block angesetzt werden kann: wenn der Block davor fertig ist; 0 = zum Saisonstart
  FR.blockDueAfter = function (blk) { return blk[0]; };

  function slotObjs(lid, n) {
    var cfg = FR.slotsFor(lid, n), main = -1, best = 0;
    var list = cfg.slots.map(function (x, k) {
      if (x[2] === 'konf' && x[3] > best) { best = x[3]; main = k; }
      return { k: k, wd: x[0], time: x[1], kind: x[2], cap: x[3] || 1, w: x[4] || 1, key: x[0] + '|' + x[1] };
    });
    list.forEach(function (o) { o.main = o.k === main; o.opener = cfg.opener === o.key; o.strict = FR.regStrict(o.time); });
    return list;
  }
  FR.slotObjs = slotObjs;

  // Kompletter Ligaspielplan: Liste von Spieltagen, je Spiel [h, a, hg, ag, wochentag, zeit, art].
  // Termine setzt „Jetzt terminieren“; hier nur die letzten beiden Spieltage (alle gleichzeitig).
  FR.buildLeagueSchedule = function (lid, teams, y, salt, homeFirst) {
    var rounds = FR.roundRobin(teams, FR.seedOf(lid + y + (salt ? ':' + salt : '')), homeFirst), fin = FR.slotsFor(lid, teams.length).final;
    return rounds.map(function (games, md) {
      var last = md >= rounds.length - FR.FINAL_DAYS;
      return games.map(function (g) { return last ? [g[0], g[1], null, null, fin[0], fin[1], 'gleich'] : [g[0], g[1], null, null, null, null, 'offen']; });
    });
  };

  function dayDone(day) { return day.every(function (m) { return m[2] != null && m[3] != null; }); }
  function blockReady(pack, blocks, b) {
    if (b === 0) return true;
    for (var d = blocks[b - 1][0]; d < blocks[b - 1][1]; d++) if (!dayDone(pack.days[d])) return false;
    return true;
  }
  function blockHasResults(pack, blk) {
    for (var d = blk[0]; d < blk[1]; d++) if (pack.days[d].some(function (m) { return m[2] != null || m[3] != null; })) return true;
    return false;
  }
  // Stand der Terminierung einer Liga: nächster Block, ob er jetzt angesetzt werden kann
  FR.terminState = function (season, lid) {
    var pack = season.leagues[lid];
    if (!pack || pack.fixed == null) return null;
    var blocks = FR.packBlocks(pack), b = pack.fixed;
    if (b >= blocks.length) return { done: true };
    return { b: b, from: blocks[b][0] + 1, to: blocks[b][1], after: FR.blockDueAfter(blocks[b]),
      ready: season.status !== 'closed' && blockReady(pack, blocks, b) };
  };
  // „Jetzt terminieren“: den nächsten Block einer Liga ansetzen, wenn der Block davor fertig ist
  FR.terminNext = function (season, lid, prev) {
    var pack = season.leagues[lid], st = FR.terminState(season, lid);
    if (!st || st.done || !st.ready) return false;
    scheduleBlock(season, lid, FR.packBlocks(pack)[st.b], prev);
    pack.fixed++;
    // die letzten beiden Spieltage brauchen kein eigenes Ansetzen
    if (pack.bl && pack.fixed === FR.packBlocks(pack).length - 1) pack.fixed++;
    return true;
  };
  // Beim Auswürfeln (Testwerkzeug) und Umstellen: fällige Blöcke bis einschließlich Spieltag d selbst ansetzen
  FR.autoTermin = function (season, lid, d, prev) {
    var pack = season.leagues[lid];
    if (!pack || pack.fixed == null) return;
    var blocks = FR.packBlocks(pack);
    while (pack.fixed < blocks.length && blocks[pack.fixed][0] <= d && FR.terminNext(season, lid, prev)) { /* weiter */ }
  };
  // Spielplan einer laufenden Saison auf die Blöcke umstellen: alle Termine neu; Blöcke mit Ergebnissen
  // werden der Reihe nach angesetzt, der nächste wartet auf „Jetzt terminieren“
  FR.resetSchedule = function (season, prev) {
    FR.leaguesOf(season).forEach(function (l) {
      var pack = season.leagues[l.id], fin = FR.slotsFor(l.id, pack.teams.length).final, n = pack.days.length;
      pack.days.forEach(function (day, d) {
        day.forEach(function (m) {
          if (d >= n - FR.FINAL_DAYS) { m[4] = fin[0]; m[5] = fin[1]; m[6] = 'gleich'; } else { m[4] = null; m[5] = null; m[6] = 'offen'; }
        });
      });
      pack.fixed = 0; pack.bl = 2;
      var blocks = FR.packBlocks(pack);
      while (pack.fixed < blocks.length && blockHasResults(pack, blocks[pack.fixed]) && FR.terminNext(season, l.id, prev)) { /* weiter */ }
    });
  };

  // Schon angesetzte Spieltage an eine geänderte Zahl von Konferenzspielen je Termin anpassen (Oberligen seit dem 31.12.2026:
  // drei am Samstag, drei am Sonntag statt vier und zwei). Paarungen, Ergebnisse, Topspiele und Schlussspieltage bleiben.
  // Verlegt wird zuerst, wer den anderen Termin noch nicht hatte
  FR.evenKonf = function (season, lid) {
    var pack = season.leagues[lid], ks = slotObjs(lid, pack.teams.length).filter(function (o) { return o.kind === 'konf'; }), n = {}, moved = 0;
    if (ks.length !== 2) return 0;
    var had = function (id) { return n[id] || 0; };
    pack.days.forEach(function (day) {
      var on = function (o) { return day.filter(function (m) { return m[6] === 'konf' && m[4] === o.wd && m[5] === o.time; }); };
      var from = on(ks[0]), to = on(ks[1]);
      while (from.length > ks[0].cap && to.length < ks[1].cap) {
        var m = from.slice().sort(function (a, b) {
          return (!had(b[0]) + !had(b[1])) - (!had(a[0]) + !had(a[1])) || had(a[0]) + had(a[1]) - had(b[0]) - had(b[1]); })[0];
        m[4] = ks[1].wd; m[5] = ks[1].time; moved++;
        from = on(ks[0]); to = on(ks[1]);
      }
      to.forEach(function (m) { n[m[0]] = had(m[0]) + 1; n[m[1]] = had(m[1]) + 1; });
    });
    return moved;
  };

  // Haben angesetzte Spieltage Termine, die es in der Liga nicht mehr gibt (Oberligen: bis zum 01.01.2027 auch am Sonntag), werden
  // alle angesetzten Blöcke der laufenden Saison neu angesetzt. Paarungen und Ergebnisse bleiben, offene Blöcke bleiben offen
  FR.newSlots = function (season, lid, prev) {
    var pack = season.leagues[lid], keys = slotObjs(lid, pack.teams.length).map(function (o) { return o.key; }), was = pack.fixed, end = pack.days.length - FR.FINAL_DAYS;
    if (!was || !pack.days.some(function (day, d) { return d < end && day.some(function (m) { return m[6] !== 'offen' && keys.indexOf(m[4] + '|' + m[5]) < 0; }); })) return false;
    pack.days.forEach(function (day, d) { if (d < end) day.forEach(function (m) { m[4] = null; m[5] = null; m[6] = 'offen'; }); });
    pack.fixed = 0;
    while (pack.fixed < was && FR.terminNext(season, lid, prev)) { /* weiter */ }
    return true;
  };

  // Gewichte der Ansetzung (Kosten werden minimiert)
  FR.TERMIN_W = { top: 9, reg: 5, noise: 0.05, opener: 8 };

  // Anziehungskraft der Vereine zu Blockbeginn: Ansehen (in der Liga) oder sportlicher Erfolg, je nachdem was höher ist.
  // Erfolg: Tabellenplatz und Form nach dem Spieltag vor der Ansetzung; zum Saisonstart die Saison davor.
  function clubPull(season, lid, blk, prev) {
    var pack = season.leagues[lid], teams = pack.teams, n = teams.length;
    var rep = FR.ansehenAt(season.year), A = {}, S = {}, pos = {}, out = {};
    var byRep = teams.slice().sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
    var vmax = rep[byRep[0]] || 0, vmin = rep[byRep[n - 1]] || 0;
    byRep.forEach(function (id, r) {
      A[id] = 0.5 * (1 - r / Math.max(1, n - 1)) + 0.5 * (vmax > vmin ? ((rep[id] || 0) - vmin) / (vmax - vmin) : 0.5);
    });
    var upTo = blk[0], tab = null;
    if (upTo > 0) {
      tab = FR.computeTable(teams, FR.leagueGames(season, lid), { to: upTo });
      if (!tab.some(function (r) { return r.sp > 0; })) tab = null;
    }
    if (tab) {
      tab.forEach(function (r) {
        var pct = 1 - (r.pl - 1) / Math.max(1, n - 1);
        var fp = r.form.reduce(function (s, f) { return s + (f === 'S' ? 3 : f === 'U' ? 1 : 0); }, 0) / Math.max(3, r.form.length * 3);
        S[r.id] = 0.7 * Math.pow(pct, 1.3) + 0.3 * fp;
        pos[r.id] = r.pl;
      });
    } else {
      if (prev === undefined) { var idx = FR.state.seasons.indexOf(season); prev = idx > 0 ? FR.state.seasons[idx - 1] : null; }
      var tags = FR.seasonTags(season, prev), prevPl = {};
      if (prev && prev.leagues[lid]) {
        var pt = FR.table(prev, lid), pn = pt.length;
        pt.forEach(function (r) { prevPl[r.id] = 1 - (r.pl - 1) / Math.max(1, pn - 1); });
      }
      var TAGV = { M: 1, CL: 0.92, EL: 0.82, P: 0.8, ECL: 0.74, Auf: 0.62, Ab: 0.45 };
      teams.forEach(function (id) {
        var t = tags[id] || [], v = null;
        t.forEach(function (x) { if (TAGV[x] != null && (v == null || TAGV[x] > v)) v = TAGV[x]; });
        S[id] = prevPl[id] != null ? Math.max(prevPl[id], v || 0) : v != null ? v : A[id];
      });
    }
    // zum Saisonstart zählt das Ansehen mehr, je weiter die Saison, desto mehr der sportliche Erfolg
    var ws = FR.successWeight(blk[0], pack.days.length);
    teams.forEach(function (id) { out[id] = (1 - ws) * A[id] + ws * S[id]; });
    return { pull: out, pos: tab ? pos : null, A: A, S: S, fromTable: !!tab, ws: ws };
  }
  // Anteil des sportlichen Erfolgs an der Anziehungskraft: 20 % zum Saisonstart, in der Hinrunde gleichmäßig bis 50 %,
  // in der Rückrunde schneller (vor allem in den letzten Blöcken) bis rund 80 % im letzten Block vor den beiden Schlussspieltagen.
  // Bundesliga je Block: 20, 30, 37, 44 | 54, 63, 72, 80 %
  FR.successWeight = function (startDay, nDays) {
    var t = Math.min(1, startDay / Math.max(1, nDays - FR.FINAL_DAYS - 1));
    return t <= 0.5 ? 0.2 + 0.6 * t : 0.5 + 0.38 * Math.pow((t - 0.5) / 0.5, 0.9);
  };
  // Grenzen: höchstens so viele Topspiele je Verein und Block (3, in Ligen mit nur einem Topspiel je Spieltag 2);
  // nie dreimal hintereinander derselbe Termin
  FR.topCap = function (lid) { return slotObjs(lid).filter(function (o) { return o.kind === 'top'; }).reduce(function (s, o) { return s + o.cap; }, 0) >= 2 ? 3 : 2; };
  function sameState(h, a) { var x = FR.team(h).bl; return !!x && x === FR.team(a).bl; }
  // Wert einer Partie fürs Topspiel, mit der Balance aus dem DFB-Pokal (FR.cupTopValue): halb die Anziehungskraft beider
  // im Schnitt, halb abgewertet mit der Wurzel aus schwächer durch stärker. So ist 2. gegen 5. eher ein Topspiel als
  // 1. gegen 19.; Bayern gegen einen aus dem Mittelfeld kann es noch sein, gegen einen von ganz unten kaum.
  function topValue(h, a, P) {
    var x = P.pull[h] || 0, y = P.pull[a] || 0, hi = Math.max(x, y), lo = Math.min(x, y), km = FR.km(h, a);
    var v = (x + y) / 2 * (0.5 + 0.5 * (hi > 0 ? Math.sqrt(lo / hi) : 0));
    if (km != null && km < 60) v += 0.1; else if (sameState(h, a)) v += 0.04;
    if (P.pos && P.pos[h] <= 3 && P.pos[a] <= 3) v += 0.08;
    return v;
  }
  // Regionale Termine: je später der Anstoß, desto kürzer muss die Anreise sein (So 19:30 nur die nächsten,
  // So 13:30 darf weiter sein). strict 0..1, maxKm von etwa 300 km (früh) bis 120 km (spät)
  FR.regStrict = function (time) {
    var p = String(time || '15:00').split(':'), h = +p[0] + (+p[1] || 0) / 60;
    return Math.max(0.1, Math.min(1, (h - 13) / 6.5));
  };
  FR.regMaxKm = function (strict) { return Math.round(320 - 200 * strict); };
  function regValueAt(h, a, strict) {
    var km = FR.km(h, a), max = FR.regMaxKm(strict);
    if (km == null) return 0;
    return km <= max ? 1 - km / max + (sameState(h, a) ? 0.25 : 0) : -(km - max) / 100;
  }
  function regValue(h, a) {
    var km = FR.km(h, a);
    if (km == null) return 0;
    return km <= 300 ? 1 - km / 300 + (sameState(h, a) ? 0.25 : 0) : -(km - 300) / 100;
  }

  // Ungarische Methode: günstigste Zuordnung Zeilen -> Spalten einer quadratischen Kostenmatrix
  function hungarian(c) {
    var n = c.length, INF = 1e15, u = [], v = [], p = [], way = [], i, j;
    for (j = 0; j <= n; j++) { u[j] = 0; v[j] = 0; p[j] = 0; way[j] = 0; }
    for (i = 1; i <= n; i++) {
      p[0] = i;
      var j0 = 0, minv = [], used = [];
      for (j = 0; j <= n; j++) { minv[j] = INF; used[j] = false; }
      do {
        used[j0] = true;
        var i0 = p[j0], delta = INF, j1 = 0;
        for (j = 1; j <= n; j++) {
          if (used[j]) continue;
          var cur = c[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
          if (minv[j] < delta) { delta = minv[j]; j1 = j; }
        }
        for (j = 0; j <= n; j++) { if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta; }
        j0 = j1;
      } while (p[j0] !== 0);
      do { var j2 = way[j0]; p[j0] = p[j2]; j0 = j2; } while (j0);
    }
    var res = [];
    for (j = 1; j <= n; j++) if (p[j]) res[p[j] - 1] = j - 1;
    return res;
  }
  FR.hungarian = hungarian;

  // Stand je Verein vor dem Spieltag d: wie oft auf welchem Termin, zuletzt welcher Termin
  function slotCounts(pack, slots, d) {
    var idx = {}, cnt = {}, hist = {};
    slots.forEach(function (o) { idx[o.key] = o.k; });
    pack.teams.forEach(function (id) { cnt[id] = slots.map(function () { return 0; }); hist[id] = []; });
    for (var x = 0; x < d; x++) {
      pack.days[x].forEach(function (m) {
        var k = idx[m[4] + '|' + m[5]];
        if (m[6] === 'gleich' || m[6] === 'offen' || k == null) return;
        [m[0], m[1]].forEach(function (id) { if (cnt[id]) { cnt[id][k]++; hist[id][x] = k; } });
      });
    }
    return { cnt: cnt, hist: hist };
  }

  // Einen Block ansetzen:
  //   0. Topspiele für den ganzen Block auswählen (FR.pickBlockTops): der Rechner schaut sich alle Partien des Blocks an
  //      und nimmt die Auswahl mit der größten Anziehungskraft insgesamt, so viele je Spieltag wie Topspiel-Termine,
  //      höchstens 3 je Verein (2 bei nur einem Topspiel je Spieltag). Ein Verein bekommt seine Topspiele also bei seinen
  //      attraktivsten Partien des Blocks, nicht einfach an den ersten Spieltagen. Am 1. Spieltag eröffnet der Meister.
  //   Dann je Spieltag:
  //   1. Die ausgewählten Topspiele auf die Topspiel-Termine (das attraktivere aufs wichtigere), nie dreimal
  //      hintereinander derselbe Topspiel-Termin; passt keins, rückt die nächste Partie nach.
  //   2. Regionale Termine (der späteste zuerst): die kürzeste Anreise.
  //   3. Konferenz: der Rest.
  // Keine Quoten.
  var HARD = 1000;
  function dayCols(slots, n) {
    var cols = [];
    slots.forEach(function (o) { for (var i = 0; i < o.cap; i++) cols.push(o); });
    while (cols.length > n) {
      var drop = -1;
      for (var q = cols.length - 1; q >= 0; q--) if (cols[q].main) { drop = q; break; }
      if (drop < 0) drop = cols.length - 1;
      cols.splice(drop, 1);
    }
    while (cols.length < n) cols.push(slots.filter(function (o) { return o.main; })[0] || slots[0]);
    return cols;
  }
  // Jeder Verein soll jeden Termin mindestens einmal in der Saison haben, organisch: Wer einen Termin noch nicht hatte,
  // bekommt dafür einen Vorteil, der mit der Saison wächst. Der Rechner zählt dazu, wie viele passende Gelegenheiten bis
  // zum Saisonende noch kommen (Topspiel: gegen einen Gegner aus der oberen Hälfte, selbst obere Hälfte oder Derby unter
  // 60 km; regional: kurze Anreise, für Vereine ohne nahe Gegner die nächsten drei; Konferenz: jedes Spiel). Werden die
  // Gelegenheiten knapp, wächst der Vorteil deutlich; so landet ein Verein im Topspiel, wenn er gegen einen starken Gegner
  // oder im Derby spielt, und im regionalen Termin, wenn die Anreise kurz ist, statt am Ende irgendwo hineingeschoben
  // zu werden.
  //   base: von Anfang an, grow: wächst bis zum Saisonende, press: wie viele Vereine den Termin noch brauchen im Verhältnis
  //   zu den Plätzen, die bis zum Saisonende auf diesem Termin noch frei sind (Ligen mit nur einem Topspiel je Spieltag
  //   müssen früher anfangen), urg: wenn für den Verein nur noch wenige passende Gelegenheiten kommen
  //   (Vorteil urg × (1 / Gelegenheiten − slack))
  FR.TERMIN_COV = { base: 0.04, grow: 0.2, press: 0.8, urg: 1.5, slack: 0.2 };
  // Gelegenheiten je Verein und Termin für den Rest der Saison; liefert covBonus(id, k, d)
  function coverage(pack, slots, st, P, fromDay, finalFrom) {
    var C = FR.TERMIN_COV, games = {}, near = {}, cache = {}, press = {};
    // Druck je Termin: Vereine ohne diesen Termin / freie Plätze bis zum Saisonende (zwei Vereine je Spiel)
    slots.forEach(function (o) {
      var needN = pack.teams.filter(function (id) { return st.cnt[id] && !st.cnt[id][o.k]; }).length;
      press[o.k] = needN / Math.max(1, (finalFrom - fromDay) * o.cap * 2);
    });
    pack.teams.forEach(function (id) { games[id] = []; });
    for (var d = fromDay; d < finalFrom; d++) pack.days[d].forEach(function (m) {
      games[m[0]] && games[m[0]].push([d, m[1]]); games[m[1]] && games[m[1]].push([d, m[0]]);
    });
    // Bezug für „kurze Anreise“: die drittnächste Entfernung zu einem Gegner der Liga
    pack.teams.forEach(function (id) {
      var ks = pack.teams.filter(function (x) { return x !== id; }).map(function (x) { return FR.km(id, x); }).filter(function (x) { return x != null; }).sort(function (x, y) { return x - y; });
      near[id] = ks.length ? ks[Math.min(2, ks.length - 1)] : 0;
    });
    // obere Hälfte nach Anziehungskraft zum Blockbeginn
    var upper = {};
    pack.teams.slice().sort(function (a, b) { return (P.pull[b] || 0) - (P.pull[a] || 0); }).forEach(function (id, i, arr) { if (i < arr.length / 2) upper[id] = true; });
    var fits = function (id, opp, o) {
      var km = FR.km(id, opp);
      if (o.kind === 'top') return upper[id] || upper[opp] || (km != null && km < 60);
      if (o.kind === 'reg') return km != null && km <= Math.max(FR.regMaxKm(o.strict), near[id] * 1.15);
      return true;
    };
    // Vorteil [gesamt, davon Dringlichkeit]
    var parts = function (id, k, d) {
      var c = st.cnt[id];
      if (!c || c[k] > 0) return [0, 0];
      var key = id + '|' + k + '|' + d;
      if (cache[key]) return cache[key];
      var o = slots[k], n = (games[id] || []).filter(function (g) { return g[0] >= d && fits(id, g[1], o); }).length;
      var u = C.urg * Math.max(0, 1 / Math.max(1, n) - C.slack);
      return (cache[key] = [C.base + C.grow * Math.min(1, d / Math.max(1, finalFrom - 1)) + C.press * press[k] + u, u, n]);
    };
    var off = fromDay === 0;
    return { bonus: function (id, k, d) { return off ? 0 : parts(id, k, d)[0]; }, urgent: function (id, k, d) { return off ? 0 : parts(id, k, d)[1]; }, near: near,
      // passt die Partie für den Verein? Kommt keine passende Gelegenheit mehr, zählt jede (nur dann)
      fits: function (id, opp, o, d) { return fits(id, opp, o) || (!off && d != null && o.k != null && st.cnt[id] && !st.cnt[id][o.k] && parts(id, o.k, d)[2] === 0); } };
  }
  // Auswahl der Topspiele eines Blocks. items: [{ d, gi, h, a, v, fh, fa }], need: {d: Zahl der Topspiele}, forced: Liste
  // von items, die fest dabei sind (Eröffnungsspiel), cov: { B: {id: Vorteil}, n: {id: wie viele Topspiel-Termine fehlen
  // noch} }. fh/fa: ob die Partie für den Heim- bzw. Gastverein als Topspiel passt (Gegner aus der oberen Hälfte, selbst
  // obere Hälfte oder Derby). Ziel: Summe der Anziehungskraft plus der Vorteil für Vereine, die noch kein Topspiel auf einem
  // Termin hatten, nur bei passenden Partien (je Verein höchstens so oft, wie ihm Topspiel-Termine fehlen). Erst gierig, dann Tausch, solange es besser wird: eine Partie gegen
  // eine andere desselben Spieltags oder zwei Partien über zwei Spieltage hinweg (so wandert ein Topspiel eines Vereins
  // dorthin, wo es am meisten bringt). Ergebnis: Liste der ausgewählten items.
  // three: in Ligen mit nur einem Topspiel-Termin {id: [Spieltage vor dem Block mit Topspiel]}; dann nie drei Spieltage
  // hintereinander im Topspiel (sonst ließe sich die Partie später nicht ansetzen)
  FR.pickBlockTops = function (items, need, cap, forced, cov, three) {
    var cnt = {}, fit = {}, dayN = {}, chosen = [], on = new Set();
    var step = function (it, s) {
      cnt[it.h] = (cnt[it.h] || 0) + s; cnt[it.a] = (cnt[it.a] || 0) + s; dayN[it.d] = (dayN[it.d] || 0) + s;
      if (it.fh) fit[it.h] = (fit[it.h] || 0) + s;
      if (it.fa) fit[it.a] = (fit[it.a] || 0) + s;
    };
    var add = function (it) { on.add(it); chosen.push(it); step(it, 1); };
    var del = function (it) { on.delete(it); chosen.splice(chosen.indexOf(it), 1); step(it, -1); };
    // Gewinn, wenn out raus und inn rein; null, wenn ein Verein über die Grenze käme
    var gain = function (out, inn) {
      var g = 0, dl = {}, df = {};
      var walk = function (x, s) {
        g += s * x.v; dl[x.h] = (dl[x.h] || 0) + s; dl[x.a] = (dl[x.a] || 0) + s;
        if (x.fh) df[x.h] = (df[x.h] || 0) + s;
        if (x.fa) df[x.a] = (df[x.a] || 0) + s;
      };
      out.forEach(function (x) { walk(x, -1); });
      inn.forEach(function (x) { walk(x, 1); });
      for (var id in dl) if (dl[id] > 0 && (cnt[id] || 0) + dl[id] > cap) return null;
      if (three) for (var t = 0; t < inn.length; t++) [inn[t].h, inn[t].a].forEach(function (cid) {
        if (g === null) return;
        var ds = {};
        (three[cid] || []).forEach(function (x) { ds[x] = 1; });
        chosen.forEach(function (x) { if ((x.h === cid || x.a === cid) && out.indexOf(x) < 0) ds[x.d] = 1; });
        inn.forEach(function (x) { if (x.h === cid || x.a === cid) ds[x.d] = 1; });
        for (var dd in ds) { dd = +dd; if (ds[dd + 1] && ds[dd + 2]) { g = null; return; } }
      });
      if (g === null) return null;
      if (cov) for (var j in df) {
        if (!cov.B[j] || !cov.n[j]) continue;
        var f0 = fit[j] || 0, f1 = f0 + df[j];
        g += cov.B[j] * (Math.min(f1, cov.n[j]) - Math.min(f0, cov.n[j]));
      }
      return g;
    };
    (forced || []).forEach(add);
    // gierig: immer die Partie mit dem größten Gewinn, solange ein Spieltag noch Topspiele braucht
    for (;;) {
      var best = null, bg = -1e9;
      items.forEach(function (it) {
        if (on.has(it) || (dayN[it.d] || 0) >= (need[it.d] || 0)) return;
        var g = gain([], [it]);
        if (g != null && g > bg) { bg = g; best = it; }
      });
      if (!best) break;
      add(best);
    }
    // Spieltage, an denen jede Partie an die Grenze stößt: die attraktivste trotzdem (wie bisher „rückt nach“)
    items.slice().sort(function (x, y) { return y.v - x.v; }).forEach(function (it) { if (!on.has(it) && (dayN[it.d] || 0) < (need[it.d] || 0)) add(it); });
    var fixed = new Set(forced || []);
    for (var round = 0; round < 80; round++) {
      var mv = null, mg = 1e-9;
      var free = items.filter(function (x) { return !on.has(x); }), movable = chosen.filter(function (x) { return !fixed.has(x); });
      var freeBy = {};
      free.forEach(function (u) { (freeBy[u.d] || (freeBy[u.d] = [])).push(u); });
      movable.forEach(function (s) {
        // eine gegen eine am selben Spieltag
        (freeBy[s.d] || []).forEach(function (u) {
          var g = gain([s], [u]);
          if (g != null && g > mg) { mg = g; mv = [[s], [u]]; }
        });
        // zwei über zwei Spieltage: s (Tag 1) raus, u (Tag 2) rein, s2 (Tag 2) raus, u2 (Tag 1) rein
        free.forEach(function (u) {
          if (u.d === s.d) return;
          if (!(u.h === s.h || u.h === s.a || u.a === s.h || u.a === s.a)) return; // nur sinnvoll, wenn ein Verein wandert
          movable.forEach(function (s2) {
            if (s2 === s || s2.d !== u.d) return;
            (freeBy[s.d] || []).forEach(function (u2) {
              if (u2 === u) return;
              var g = gain([s, s2], [u, u2]);
              if (g != null && g > mg) { mg = g; mv = [[s, s2], [u, u2]]; }
            });
          });
        });
      });
      if (!mv) break;
      mv[0].forEach(del); mv[1].forEach(add);
    }
    return chosen;
  };
  // Alle Zuordnungen von bis zu n Partien auf n Termine (n klein): die beste nach score(Partie, Termin); null = verboten
  function bestPerm(games, cols, score) {
    var best = null, bs = -1e9, used = [];
    var go = function (i, acc, s) {
      if (i === cols.length) { if (s > bs) { bs = s; best = acc.slice(); } return; }
      var any = false;
      games.forEach(function (g, j) {
        if (used[j]) return;
        var v = score(g, cols[i]);
        if (v == null) return;
        any = true; used[j] = true; acc.push(g); go(i + 1, acc, s + v); acc.pop(); used[j] = false;
      });
      acc.push(null); go(i + 1, acc, s); acc.pop(); // Termin bleibt frei (dann rückt eine andere Partie nach)
    };
    go(0, [], 0);
    return best || cols.map(function () { return null; });
  }
  // Wer am 1. Spieltag am Freitag eröffnet: der Meister der Saison davor (in der ersten Saison der echte Meister)
  FR.openerClub = function (season, lid, tags) {
    var pack = season.leagues[lid], id = Object.keys(tags || {}).filter(function (x) { return tags[x].indexOf('M') >= 0; })[0];
    if (!id && lid === 'BL' && FR.REAL) {
      var rm = (FR.REAL().meister || []).filter(function (m) { return m[0] === season.year; })[0];
      if (rm && rm[3]) id = rm[3];
    }
    return id && pack.teams.indexOf(id) >= 0 ? id : null;
  };
  function scheduleBlock(season, lid, blk, prev) {
    var W = FR.TERMIN_W, pack = season.leagues[lid], days = pack.days, nd = days.length, finalFrom = nd - FR.FINAL_DAYS;
    var slots = slotObjs(lid, pack.teams.length), P = clubPull(season, lid, blk, prev), st = slotCounts(pack, slots, blk[0]), cap = FR.topCap(lid);
    var tags = blk[0] === 0 ? FR.seasonTags(season, prev === undefined ? (function () { var i = FR.state.seasons.indexOf(season); return i > 0 ? FR.state.seasons[i - 1] : null; })() : prev) : {};
    var champ = FR.openerClub(season, lid, tags);
    var end = Math.min(blk[1], finalFrom), info = {}, items = [], need = {}, forced = [], d;
    // „Jeder Termin mindestens einmal“ zählt erst ab dem zweiten Block: im ersten geht es ums Ansehen
    var CV = coverage(pack, slots, st, P, blk[0], finalFrom), cov = CV.bonus, topO = slots.filter(function (o) { return o.kind === 'top'; })[0] || { kind: 'top' };
    // 0. Topspiele für den ganzen Block
    for (d = blk[0]; d < end; d++) {
      var g0 = days[d], rnd0 = FR.rng(FR.seedOf(lid + season.year + ':' + d + (season.salt ? ':' + season.salt : '')));
      var cols0 = dayCols(slots, g0.length), tie0 = g0.map(function () { return rnd0() * 1e-6; });
      info[d] = { rnd: rnd0, cols: cols0, tie: tie0, items: [] };
      need[d] = cols0.filter(function (o) { return o.kind === 'top'; }).length;
      g0.forEach(function (m, gi) {
        var it = { d: d, gi: gi, h: m[0], a: m[1], v: topValue(m[0], m[1], P) + tie0[gi] };
        it.fh = CV.fits(m[0], m[1], topO, d); it.fa = CV.fits(m[1], m[0], topO, d);
        items.push(it); info[d].items[gi] = it;
      });
    }
    // Wird eine Partie Topspiel, fehlt sie als Gelegenheit für einen regionalen Termin. Wird die knapp (Dringlichkeit),
    // zählt das gegen das Topspiel.
    var regKs = slots.filter(function (o) { return o.kind === 'reg'; });
    items.forEach(function (it) {
      [[it.h, it.a], [it.a, it.h]].forEach(function (x) {
        var u = 0;
        regKs.forEach(function (o) { if (CV.fits(x[0], x[1], o, it.d)) u = Math.max(u, CV.urgent(x[0], o.k, it.d)); });
        it.v -= u;
      });
    });
    var opener = null;
    if (blk[0] === 0 && champ && info[0] && slots.some(function (o) { return o.kind === 'top' && o.opener; })) {
      var cg = days[0].map(function (m) { return m[0] === champ || m[1] === champ; }).indexOf(true);
      if (cg >= 0) { opener = info[0].items[cg]; forced.push(opener); }
    }
    // Vorteil je Verein, dem noch Topspiel-Termine fehlen (Stand zum Blockbeginn)
    var topKs = slots.filter(function (o) { return o.kind === 'top'; }).map(function (o) { return o.k; }), C = { B: {}, n: {} };
    pack.teams.forEach(function (id) {
      var miss = topKs.filter(function (k) { return st.cnt[id] && !st.cnt[id][k]; });
      if (miss.length) { C.n[id] = miss.length; C.B[id] = Math.max.apply(null, miss.map(function (k) { return cov(id, k, blk[0]); })); }
    });
    var three = null;
    if (topKs.length === 1) {
      three = {};
      pack.teams.forEach(function (id) { var h = st.hist[id] || []; three[id] = [blk[0] - 2, blk[0] - 1].filter(function (x) { return x >= 0 && h[x] === topKs[0]; }); });
    }
    var picked = FR.pickBlockTops(items, need, cap, forced, C, three), sel = new Set(picked);
    var tops = {}; // Topspiele je Verein in diesem Block (beim Verteilen)
    for (d = blk[0]; d < end; d++) {
      var games = days[d], I = info[d], rnd = I.rnd, cols = I.cols, tie = I.tie, at = games.map(function () { return null; });
      // nie dreimal hintereinander derselbe Topspiel-Termin; Konferenz und regional ohne Grenze
      var twice = function (id, o) { var h = st.hist[id]; return o.kind === 'top' && !!h && h[d - 1] === o.k && h[d - 2] === o.k; };
      // Topspiele, die für spätere Spieltage des Blocks schon ausgewählt sind, zählen bei der Grenze mit
      var later = {};
      picked.forEach(function (it) { if (it.d > d) { later[it.h] = (later[it.h] || 0) + 1; later[it.a] = (later[it.a] || 0) + 1; } });
      var ok = function (gi, o) {
        return [games[gi][0], games[gi][1]].every(function (id) { return !(o.kind === 'top' && (tops[id] || 0) + (later[id] || 0) >= cap) && !twice(id, o); });
      };
      // Vorteil für Vereine, denen der Termin fehlt; im Topspiel nur, wenn die Partie für sie passt
      var gCov = function (gi, o) {
        var h = games[gi][0], a = games[gi][1];
        if (o.kind !== 'top') return cov(h, o.k, d) + cov(a, o.k, d);
        return (CV.fits(h, a, o, d) ? cov(h, o.k, d) : 0) + (CV.fits(a, h, o, d) ? cov(a, o.k, d) : 0);
      };
      var pick = function (o, score) {
        var free = games.map(function (m, gi) { return gi; }).filter(function (gi) { return !at[gi]; });
        free.sort(function (x, y) { return score(y) + tie[y] - score(x) - tie[x]; });
        var gi = free.filter(function (x) { return ok(x, o); })[0];
        if (gi == null) gi = free[0];
        if (gi != null) at[gi] = o;
      };
      // 1. Topspiele: die für den Block ausgewählten auf die Topspiel-Termine, die attraktivere aufs wichtigere,
      //    wer einen Topspiel-Termin noch nicht hatte, bekommt eher diesen
      var topCols = cols.filter(function (o) { return o.kind === 'top'; }).sort(function (x, y) { return y.w - x.w; });
      if (opener && opener.d === d) topCols.forEach(function (o) {
        if (!o.opener || at[opener.gi]) return;
        at[opener.gi] = o; topCols = topCols.filter(function (x) { return x !== o; });
      });
      var mine = I.items.filter(function (it) { return sel.has(it) && !at[it.gi]; });
      var perm = bestPerm(mine, topCols, function (it, o) {
        if ([it.h, it.a].some(function (id) { return twice(id, o); })) return null;
        return it.v * o.w + gCov(it.gi, o);
      });
      topCols.forEach(function (o, i) { if (perm[i]) at[perm[i].gi] = o; });
      topCols.forEach(function (o, i) { if (!perm[i]) pick(o, function (gi) { return topValue(games[gi][0], games[gi][1], P) + gCov(gi, o); }); });
      // 2. Regional: kurze Anreise (je später der Anstoß, desto kürzer); alle regionalen Termine des Spieltags zusammen
      //    vergeben, damit zwei Vereine, die beide noch einen regionalen Termin brauchen, nicht um denselben streiten.
      //    Fehlt einem der beiden der Termin und ist es für ihn eine kurze Anreise (für Vereine ohne nahe Gegner: einer der
      //    nächsten drei), zählt der Vorteil voll, sonst nur wenig.
      var regCols = cols.filter(function (o) { return o.kind === 'reg'; });
      var regScore = function (gi, o) {
        var h = games[gi][0], a = games[gi][1], r = regValueAt(h, a, o.strict), b = 0;
        [[h, a], [a, h]].forEach(function (x) { var c = cov(x[0], o.k, d); if (c) { if (CV.fits(x[0], x[1], o, d)) { b += c; r = Math.max(r, 0.15); } else b += 0.25 * c; } });
        return r + b;
      };
      var freeG = games.map(function (m, gi) { return gi; }).filter(function (gi) { return !at[gi]; });
      if (regCols.length && freeG.length) {
        var nr = Math.min(regCols.length, freeG.length);
        var rc = freeG.map(function (gi) {
          return freeG.map(function (x, j) { return j < nr ? -(regScore(gi, regCols[j]) + 100) - tie[gi] : 0; });
        });
        var ra = hungarian(rc);
        freeG.forEach(function (gi, i) { if (ra[i] < nr) at[gi] = regCols[ra[i]]; });
      }
      // 3. Konferenz: der Rest, zufällig auf die Konferenz-Termine verteilt; wer einen noch nicht hatte, eher dorthin
      var restG = games.map(function (m, gi) { return gi; }).filter(function (gi) { return !at[gi]; });
      var restC = cols.filter(function (o) { return o.kind !== 'top' && o.kind !== 'reg'; });
      // falls Top-/Regional-Plätze leer blieben (zu wenige Spiele), bleiben sie leer; restC hat genau so viele Plätze wie übrig
      restC = restC.slice(0, restG.length);
      while (restC.length < restG.length) restC.push(slots.filter(function (o) { return o.main; })[0] || slots[0]);
      if (restG.length) {
        var cost = restG.map(function (gi) {
          return restC.map(function (o) { return rnd() * W.noise - gCov(gi, o) + (ok(gi, o) ? 0 : HARD); });
        });
        var asg = hungarian(cost);
        restG.forEach(function (gi, j) { at[gi] = restC[asg[j]]; });
      }
      games.forEach(function (m, gi) {
        var o = at[gi];
        m[4] = o.wd; m[5] = o.time; m[6] = o.kind;
        [m[0], m[1]].forEach(function (id) {
          if (st.cnt[id]) { st.cnt[id][o.k]++; st.hist[id][d] = o.k; }
          if (o.kind === 'top') tops[id] = (tops[id] || 0) + 1;
        });
      });
    }
  }

  // Warum so terminiert? Für einen angesetzten Block je Spiel: Anziehungskraft (Topspiel-Wert) mit Rang am Spieltag,
  // Entfernung mit Rang, an welchen Spieltagen des Blocks ein Verein seine Topspiele hat, Eröffnungsspiel. Wird aus dem gespeicherten
  // Spielplan und der Tabelle vor dem Block nachgerechnet.
  FR.terminWhy = function (season, lid, b) {
    var pack = season.leagues[lid], days = pack.days, blocks = FR.packBlocks(pack), blk = blocks[b];
    if (!blk || pack.fixed == null || b >= pack.fixed) return null;
    var slots = slotObjs(lid, pack.teams.length), idx = {}, P = clubPull(season, lid, blk), st = slotCounts(pack, slots, blk[0]), finalFrom = days.length - FR.FINAL_DAYS;
    slots.forEach(function (o) { idx[o.key] = o.k; });
    var tags = blk[0] === 0 ? FR.seasonTags(season) : {}, champ = blk[0] === 0 ? FR.openerClub(season, lid, tags) : null;
    var out = { block: b, from: blk[0] + 1, to: blk[1], upTo: blk[0], fromTable: P.fromTable, ws: P.ws, cap: FR.topCap(lid), pull: {}, slots: slots, days: [], topDays: {} };
    pack.teams.forEach(function (id) { out.pull[id] = { A: P.A[id], S: P.S[id], v: P.pull[id] }; });
    // Topspiele je Verein im ganzen Block (Spieltage), denn ausgewählt wird für den ganzen Block
    for (var d0 = blk[0]; d0 < Math.min(blk[1], finalFrom); d0++) days[d0].forEach(function (m) {
      var k = idx[m[4] + '|' + m[5]];
      if (k != null && slots[k].kind === 'top') [m[0], m[1]].forEach(function (id) { (out.topDays[id] || (out.topDays[id] = [])).push(d0 + 1); });
    });
    for (var d = blk[0]; d < blk[1]; d++) {
      var games = days[d].map(function (m, i) {
        var k = idx[m[4] + '|' + m[5]];
        return { i: i, m: m, k: k, kind: d >= finalFrom ? 'gleich' : k != null ? slots[k].kind : m[6], tv: topValue(m[0], m[1], P), km: FR.km(m[0], m[1]), same: sameState(m[0], m[1]) };
      });
      var byTv = games.slice().sort(function (x, y) { return y.tv - x.tv; }), byKm = games.slice().sort(function (x, y) { return (x.km == null ? 9e9 : x.km) - (y.km == null ? 9e9 : y.km); });
      games.forEach(function (g) {
        g.tvRank = byTv.indexOf(g) + 1; g.kmRank = byKm.indexOf(g) + 1;
        // Grenzen: Verein hat seine Topspiele des Blocks schon (an anderen Spieltagen), zweimal hintereinander derselbe Topspiel-Termin
        g.capped = g.kind === 'top' ? [] : [g.m[0], g.m[1]].filter(function (id) { return (out.topDays[id] || []).length >= out.cap; });
        g.twice = [g.m[0], g.m[1]].map(function (id) { var h = st.hist[id] || []; return h[d - 1] != null && h[d - 1] === h[d - 2] && slots[h[d - 1]].kind === 'top' ? { id: id, k: h[d - 1] } : null; }).filter(Boolean);
        g.opener = d === 0 && g.k != null && slots[g.k].opener && champ && (g.m[0] === champ || g.m[1] === champ);
        // Vereine, die diesen Termin in der Saison zum ersten Mal haben
        g.first = g.k == null || d >= finalFrom || blk[0] === 0 ? [] : [g.m[0], g.m[1]].filter(function (id) { return st.cnt[id] && !st.cnt[id][g.k]; });
        if (g.k != null && g.kind === 'reg') { g.strict = slots[g.k].strict; g.maxKm = FR.regMaxKm(g.strict); }
      });
      games.forEach(function (g) {
        if (g.k == null || d >= finalFrom) return;
        [g.m[0], g.m[1]].forEach(function (id) {
          if (st.cnt[id]) { st.cnt[id][g.k]++; st.hist[id][d] = g.k; }
        });
      });
      out.days.push({ d: d, md: d + 1, games: games, maxTv: byTv[0] ? byTv[0].tv : 1, maxKm: Math.max.apply(null, games.map(function (g) { return g.km || 0; }).concat([1])) });
    }
    return out;
  };

  // Reihenfolge vor dem Saisonstart (Startaufstellung): in der Bundesliga zuerst die Europapokal-Teilnehmer
  // (CL, EL, ECL), in den anderen Ligen zuerst die Absteiger; zuletzt die Aufsteiger, dazwischen nach Ansehen.
  // Innerhalb der Gruppen bleibt die Reihenfolge der Saison davor (Platz).
  FR.START_ORDER = 2;
  FR.startOrder = function (lid, teams, tags, rep) {
    var idx = {}, top = FR.L[lid].level === 1;
    teams.forEach(function (id, k) { idx[id] = k; });
    var has = function (id, t) { return (tags[id] || []).indexOf(t) >= 0; };
    var group = function (id) {
      if (top) {
        if (has(id, 'M')) return -1;
        if (has(id, 'CL')) return 0;
        if (has(id, 'EL')) return 1;
        if (has(id, 'ECL')) return 2;
        return has(id, 'Auf') ? 5 : 4;
      }
      return has(id, 'Ab') ? 0 : has(id, 'Auf') ? 5 : 4;
    };
    return teams.slice().sort(function (a, b) {
      var ga = group(a), gb = group(b);
      if (ga !== gb) return ga - gb;
      if (ga === 4) return (rep[b] || 0) - (rep[a] || 0) || idx[a] - idx[b];
      return idx[a] - idx[b];
    });
  };


  // Übersicht für den Reiter Terminierung: je Verein und Termin gespielt und angesetzt, dazu die Blöcke
  FR.slotStats = function (season, lid) {
    var pack = season.leagues[lid], cols = slotObjs(lid, pack.teams.length).map(function (o) { return { key: o.key, wd: o.wd, time: o.time, kind: o.kind }; });
    var idx = {}, rows = {};
    cols.forEach(function (c, k) { idx[c.key] = k; });
    pack.days.forEach(function (day) {
      day.forEach(function (m) {
        if (m[6] === 'gleich' || m[6] === 'offen' || m[4] == null) return;
        var key = m[4] + '|' + m[5];
        if (idx[key] == null) { idx[key] = cols.length; cols.push({ key: key, wd: m[4], time: m[5], kind: m[6] || '' }); }
      });
    });
    var order = cols.map(function (c, k) { return k; }).sort(function (a, b) { return FR.byKickoff(cols[a], cols[b]); });
    var pos = {}; order.forEach(function (k, i) { pos[k] = i; });
    cols = order.map(function (k) { return cols[k]; });
    pack.teams.forEach(function (id) { rows[id] = { id: id, n: cols.map(function () { return 0; }), p: cols.map(function () { return 0; }), gleich: 0, offen: 0, days: [] }; });
    pack.days.forEach(function (day, d) {
      day.forEach(function (m) {
        var played = m[2] != null && m[3] != null;
        [m[0], m[1]].forEach(function (id, side) {
          var r = rows[id];
          if (!r) return;
          var cell = { d: d, m: m, home: side === 0, played: played };
          if (m[6] === 'gleich') { r.gleich++; cell.k = 'gleich'; }
          else if (m[6] === 'offen' || m[4] == null) { r.offen++; cell.k = 'offen'; }
          else { var k = pos[idx[m[4] + '|' + m[5]]]; (played ? r.n : r.p)[k]++; cell.k = k; }
          r.days[d] = cell;
        });
      });
    });
    var blocks = pack.fixed == null ? [] : FR.packBlocks(pack).map(function (b, i) { return { from: b[0] + 1, to: b[1], fixed: i < pack.fixed, after: FR.blockDueAfter(b) }; });
    return { cols: cols, rows: rows, blocks: blocks, final: FR.slotsFor(lid, pack.teams.length).final, finalFrom: pack.days.length - FR.FINAL_DAYS + 1 };
  };
})(globalThis.FR = globalThis.FR || {});
