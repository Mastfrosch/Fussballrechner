/* Fußballrechner – Spielplan: Hin- und Rückrunde, Anstoßzeiten, Saisonablauf. Keine Kalenderdaten:
   intern ist die Saison eine Folge von Wochen, damit Ligen und Pokalrunden in der richtigen Reihenfolge stehen. */
(function (FR) {
  'use strict';

  // Spielplan nach dem Kreisverfahren. Liefert Runden als Listen von [heim, gast].
  FR.roundRobin = function (teams, seed) {
    var rnd = FR.rng(seed);
    var arr = FR.shuffle(teams, rnd);
    if (arr.length % 2) arr.push(null);
    var n = arr.length, rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var games = [];
      for (var i = 0; i < n / 2; i++) {
        var a = arr[i], b = arr[n - 1 - i];
        if (a == null || b == null) continue;
        // Heimrecht wechselt mit jeder Runde. Wer die Seite wechselt, hat einmal zwei Heim- oder Auswärtsspiele hintereinander.
        var homeA = r % 2 === 0;
        games.push(homeA ? [a, b] : [b, a]);
      }
      rounds.push(games);
      arr.splice(1, 0, arr.pop());
    }
    var back = rounds.map(function (g) { return g.map(function (p) { return [p[1], p[0]]; }); });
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
    start: { BL: 5, BL2: 2, BL3: 1, L4NO: 1, L4SW: 1, RGN: 1, RGNO: 1, RGW: 1, RGS: 1 },
    // Pokalwochen unter der Woche: [nach Wochenende, Wettbewerb]
    midweeks: [[7, 'land'], [11, 'dfb'], [14, 'land'], [18, 'dfb'], [22, 'land'], [27, 'dfb'], [31, 'land'], [35, 'dfb'], [38, 'land']]
  };

  // Liefert {weeks:[{type,label}], leagues:{lid:[Woche je Spieltag]}, dfb:[Woche je Runde], land:[6 Wochen], rel:[Hin, Rück]}
  // landRounds: Runden des größten Landespokals; unbenutzte Landespokal-Wochen fallen weg.
  FR.buildCalendar = function (landRounds) {
    var C = FR.CAL, weeks = [], weIdx = {}, dfb = [], land = [];
    var landMw = C.midweeks.filter(function (m) { return m[1] === 'land'; });
    var useLand = landMw.slice(Math.max(0, landMw.length - Math.max(0, (landRounds || 4) - 1)));
    for (var w = 1; w <= C.weekends; w++) {
      weIdx[w] = weeks.length;
      if (w === C.cupWeekend) { dfb.push(weeks.length); weeks.push({ type: 'WE', label: 'Pokalwochenende' }); }
      else weeks.push({ type: 'WE' });
      C.midweeks.forEach(function (m) {
        if (m[0] !== w || (m[1] === 'land' && useLand.indexOf(m) < 0)) return;
        (m[1] === 'dfb' ? dfb : land).push(weeks.length);
        weeks.push({ type: 'MW', label: m[1] === 'dfb' ? 'DFB-Pokal' : 'Landespokale' });
      });
    }
    var rel = [weeks.length, weeks.length + 1];
    weeks.push({ type: 'MW', label: 'Relegation' });
    weeks.push({ type: 'WE', label: 'Relegation' });
    var fin = weeks.length;
    weeks.push({ type: 'WE', label: 'Pokalfinals' });
    dfb.push(fin); land.push(fin);

    var leagues = {};
    FR.LEAGUES.forEach(function (l) {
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
    return { weeks: weeks, leagues: leagues, dfb: dfb, land: land, rel: rel };
  };

  // Entfernung in km (Luftlinie) zwischen den Sitzen zweier Vereine, null wenn unbekannt
  FR.km = function (a, b) {
    var A = FR.team(a), B = FR.team(b);
    if (A.lat == null || B.lat == null) return null;
    var R = 6371, rad = Math.PI / 180, dLat = (B.lat - A.lat) * rad, dLon = (B.lon - A.lon) * rad;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(A.lat * rad) * Math.cos(B.lat * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(x))));
  };
  function attract(g, rep) {
    var s = (rep[g[0]] || 0) + (rep[g[1]] || 0);
    if (FR.team(g[0]).bl && FR.team(g[0]).bl === FR.team(g[1]).bl) s *= 1.15;
    return s;
  }
  // Spiele auf Anstoßzeiten verteilen: die attraktivsten auf die Topspiel-Plätze, die mit der kürzesten
  // Anreise auf die regionalen Plätze, der Rest auf Konferenz und übrige Zeiten. Liefert je Spiel [Tag, Zeit, Art].
  FR.fillSlots = function (games, slotList, rep) {
    var slots = [];
    slotList.forEach(function (s) { for (var i = 0; i < (s[3] || 1); i++) slots.push(s); });
    var out = new Array(games.length);
    var left = games.map(function (g, i) { return { i: i, g: g, a: attract(g, rep), km: FR.km(g[0], g[1]) }; })
      .sort(function (x, y) { return y.a - x.a || x.i - y.i; });
    var take = function (kind, pick) {
      slots.filter(function (s) { return s[2] === kind; }).forEach(function (s) {
        if (!left.length) return;
        var k = pick();
        var x = left.splice(k, 1)[0];
        out[x.i] = [s[0], s[1], kind];
      });
    };
    take('top', function () { return 0; });
    take('reg', function () {
      var best = 0;
      left.forEach(function (x, k) { if ((x.km == null ? 9999 : x.km) < (left[best].km == null ? 9999 : left[best].km)) best = k; });
      return best;
    });
    var rest = slots.filter(function (s) { return s[2] !== 'top' && s[2] !== 'reg'; });
    left.forEach(function (x, k) { var s = rest[k] || rest[rest.length - 1] || ['Sa', '15:30', '']; out[x.i] = [s[0], s[1], s[2]]; });
    return out;
  };
  // ---------- Terminierung der Ligen ----------
  // Die Anstoßzeiten werden wie im echten Fußball in Blöcken angesetzt: 1.–6. Spieltag, danach je vier Spieltage,
  // mit der Rückrunde beginnt es neu (Rest von einem Spieltag hängt am Block davor). Angesetzt wird mit dem Knopf
  // „Jetzt terminieren“: der erste Block zum Saisonstart, jeder weitere, sobald der Block davor fertig gespielt ist
  // (mit der Tabelle von dann). Die letzten beiden Spieltage sind in jeder Liga samstags alle gleichzeitig.
  // Spiele ohne Termin: Art 'offen'.
  FR.FINAL_DAYS = 2;
  FR.blocksOf = function (n) {
    var half = Math.ceil(n / 2), out = [];
    [[0, half, 6], [half, n, 4]].forEach(function (h) {
      var s = h[0], len = h[2];
      while (s < h[1]) {
        var e = Math.min(h[1], s + len);
        if (h[1] - e > 0 && h[1] - e < 2) e = h[1];
        out.push([s, e]);
        s = e; len = 4;
      }
    });
    return out;
  };
  // Nach welchem Spieltag (ab 1) ein Block angesetzt werden kann: wenn der Block davor fertig ist; 0 = zum Saisonstart
  FR.blockDueAfter = function (blk) { return blk[0]; };

  function slotObjs(lid) {
    var cfg = FR.slotsFor(lid), main = -1, best = 0;
    var list = cfg.slots.map(function (x, k) {
      if (x[2] === 'konf' && x[3] > best) { best = x[3]; main = k; }
      return { k: k, wd: x[0], time: x[1], kind: x[2], cap: x[3] || 1, w: x[4] || 1, key: x[0] + '|' + x[1] };
    });
    list.forEach(function (o) { o.main = o.k === main; o.opener = cfg.opener === o.key; });
    return list;
  }
  FR.slotObjs = slotObjs;

  // Kompletter Ligaspielplan: Liste von Spieltagen, je Spiel [h, a, hg, ag, wochentag, zeit, art].
  // Termine setzt „Jetzt terminieren“; hier nur die letzten beiden Spieltage (alle gleichzeitig).
  FR.buildLeagueSchedule = function (lid, teams, y) {
    var rounds = FR.roundRobin(teams, FR.seedOf(lid + y)), fin = FR.slotsFor(lid).final;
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
    var blocks = FR.blocksOf(pack.days.length), b = pack.fixed;
    if (b >= blocks.length) return { done: true };
    return { b: b, from: blocks[b][0] + 1, to: blocks[b][1], after: FR.blockDueAfter(blocks[b]),
      ready: season.status !== 'closed' && blockReady(pack, blocks, b) };
  };
  // „Jetzt terminieren“: den nächsten Block einer Liga ansetzen, wenn der Block davor fertig ist
  FR.terminNext = function (season, lid, prev) {
    var pack = season.leagues[lid], st = FR.terminState(season, lid);
    if (!st || st.done || !st.ready) return false;
    scheduleBlock(season, lid, FR.blocksOf(pack.days.length)[st.b], prev);
    pack.fixed++;
    return true;
  };
  // Beim Auswürfeln (Testwerkzeug) und Umstellen: fällige Blöcke bis einschließlich Spieltag d selbst ansetzen
  FR.autoTermin = function (season, lid, d, prev) {
    var pack = season.leagues[lid];
    if (!pack || pack.fixed == null) return;
    var blocks = FR.blocksOf(pack.days.length);
    while (pack.fixed < blocks.length && blocks[pack.fixed][0] <= d && FR.terminNext(season, lid, prev)) { /* weiter */ }
  };
  // Spielplan einer laufenden Saison auf die Blöcke umstellen: alle Termine neu; Blöcke mit Ergebnissen
  // werden der Reihe nach angesetzt, der nächste wartet auf „Jetzt terminieren“
  FR.resetSchedule = function (season, prev) {
    FR.LEAGUES.forEach(function (l) {
      var pack = season.leagues[l.id], fin = FR.slotsFor(l.id).final, n = pack.days.length;
      pack.days.forEach(function (day, d) {
        day.forEach(function (m) {
          if (d >= n - FR.FINAL_DAYS) { m[4] = fin[0]; m[5] = fin[1]; m[6] = 'gleich'; } else { m[4] = null; m[5] = null; m[6] = 'offen'; }
        });
      });
      pack.fixed = 0;
      var blocks = FR.blocksOf(n);
      while (pack.fixed < blocks.length && blockHasResults(pack, blocks[pack.fixed]) && FR.terminNext(season, l.id, prev)) { /* weiter */ }
    });
  };

  // Gewichte der Ansetzung (Kosten werden minimiert)
  FR.TERMIN_W = { top: 9, reg: 5, fair: 1.6, consec: 1.4, qBase: 0.8, qPress: 20, qHard: 40, fitPow: 3, noise: 0.35, opener: 8, topShare: 2.4 };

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
    teams.forEach(function (id) { out[id] = 0.65 * Math.max(A[id], S[id]) + 0.35 * (A[id] + S[id]) / 2; });
    return { pull: out, pos: tab ? pos : null };
  }
  function sameState(h, a) { var x = FR.team(h).bl; return !!x && x === FR.team(a).bl; }
  function topValue(h, a, P) {
    var x = P.pull[h], y = P.pull[a], v = 0.55 * Math.max(x, y) + 0.45 * Math.min(x, y), km = FR.km(h, a);
    if (km != null && km < 60) v += 0.1; else if (sameState(h, a)) v += 0.04;
    if (P.pos && P.pos[h] <= 3 && P.pos[a] <= 3) v += 0.08;
    return v;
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

  // Einen Block ansetzen: je Spieltag die beste Zuordnung Spiele -> Termine (ungarische Methode).
  // Kosten: Topspiel nach Anziehungskraft, regional nach Entfernung, dazu Verteilung (kein Verein ständig auf
  // demselben Termin, nicht mehrmals hintereinander) und: jeder Verein soll jeden Termin mindestens einmal haben.
  // Dafür bekommt ein Verein, dem ein Termin noch fehlt, Vorrang bei seinen passendsten Spielen (beim Topspiel das
  // attraktivste, regional das kürzeste); je weniger Spieltage übrig sind, desto stärker.
  function scheduleBlock(season, lid, blk, prev) {
    var W = FR.TERMIN_W, pack = season.leagues[lid], days = pack.days, nd = days.length, finalFrom = nd - FR.FINAL_DAYS;
    var slots = slotObjs(lid), P = clubPull(season, lid, blk, prev), st = slotCounts(pack, slots, blk[0]);
    var tags = blk[0] === 0 ? FR.seasonTags(season, prev === undefined ? (function () { var i = FR.state.seasons.indexOf(season); return i > 0 ? FR.state.seasons[i - 1] : null; })() : prev) : {};
    var champ = Object.keys(tags).filter(function (id) { return tags[id].indexOf('M') >= 0; })[0];
    // beste Gelegenheit je Verein über den Rest der Saison (für den Vorrang bei fehlenden Terminen)
    var bestTop = {}, bestReg = {};
    for (var x = blk[0]; x < finalFrom; x++) {
      days[x].forEach(function (m) {
        var tv = topValue(m[0], m[1], P), rv = regValue(m[0], m[1]);
        [m[0], m[1]].forEach(function (id) {
          if (!(bestTop[id] >= tv)) bestTop[id] = tv;
          if (!(bestReg[id] >= rv)) bestReg[id] = rv;
        });
      });
    }
    for (var d = blk[0]; d < Math.min(blk[1], finalFrom); d++) {
      var games = days[d], n = games.length, rnd = FR.rng(FR.seedOf(lid + season.year + ':' + d));
      // Termin-Plätze passend zur Zahl der Spiele (überzählige zuerst aus der großen Konferenz)
      var cols = [];
      slots.forEach(function (o) { for (var i = 0; i < o.cap; i++) cols.push(o); });
      while (cols.length > n) {
        var drop = -1;
        for (var q = cols.length - 1; q >= 0; q--) if (cols[q].main) { drop = q; break; }
        if (drop < 0) drop = cols.length - 1;
        cols.splice(drop, 1);
      }
      while (cols.length < n) cols.push(slots.filter(function (o) { return o.main; })[0] || slots[0]);
      var left = finalFrom - d;
      var missing = {}, needK = slots.map(function () { return 0; });
      pack.teams.forEach(function (id) {
        missing[id] = 0;
        st.cnt[id].forEach(function (v, k) { if (v === 0) { missing[id]++; needK[k]++; } });
      });
      var cost = games.map(function (m) {
        var h = m[0], a = m[1], tv = topValue(h, a, P), rv = regValue(h, a);
        return cols.map(function (o) {
          var c = rnd() * W.noise;
          if (o.kind === 'top') c -= W.top * o.w * tv;
          if (o.kind === 'reg') c -= W.reg * rv;
          if (o.opener && d === 0 && champ && (h === champ || a === champ)) c -= W.opener;
          [h, a].forEach(function (id) {
            var cnt = st.cnt[id][o.k];
            if (!o.main) {
              var exp = o.cap / n * (o.kind === 'top' ? W.topShare : 1.2) * (d + 1);
              var over = cnt + 1 - exp;
              if (over > 0.75) c += W.fair * (over - 0.75);
              if (st.hist[id][d - 1] === o.k) c += W.consec * (o.kind === 'top' ? 0.5 : 1) * (st.hist[id][d - 2] === o.k ? 2 : 1);
            }
            if (cnt === 0) {
              // Druck: wie viele Termine dem Verein noch fehlen und wie viele Vereine diesen Termin noch brauchen,
              // gemessen an den übrigen Spieltagen
              var press = Math.max(missing[id] / Math.max(1, left), needK[o.k] / (2 * o.cap * Math.max(1, left)) * 1.3);
              press = Math.min(1.5, press);
              var urg = W.qBase + W.qPress * press * press + (press > 0.45 ? W.qHard * (press - 0.45) : 0);
              var fit = 1;
              if (o.kind === 'top') fit = Math.max(0, Math.min(1, tv / (bestTop[id] || tv || 1)));
              else if (o.kind === 'reg') fit = Math.max(0, Math.min(1, (rv + 1) / ((bestReg[id] || 0) + 1)));
              fit = Math.pow(fit, W.fitPow);
              fit = fit + (1 - fit) * Math.min(1, press * 1.5);
              c -= urg * fit;
            }
          });
          return c;
        });
      });
      var asg = hungarian(cost);
      games.forEach(function (m, gi) {
        var o = cols[asg[gi]];
        m[4] = o.wd; m[5] = o.time; m[6] = o.kind;
        [m[0], m[1]].forEach(function (id) { if (st.cnt[id]) { st.cnt[id][o.k]++; st.hist[id][d] = o.k; } });
      });
    }
  }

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

  // Ist ein Spieltag schon angesetzt? Sonst {from, to, after}: Block und nach welchem Spieltag er angesetzt wird
  FR.dayOpen = function (season, lid, md) {
    var pack = season.leagues[lid];
    if (pack.fixed == null) return null;
    var blocks = FR.blocksOf(pack.days.length);
    for (var b = 0; b < blocks.length; b++) {
      if (md - 1 >= blocks[b][0] && md - 1 < blocks[b][1]) return b < pack.fixed ? null : { from: blocks[b][0] + 1, to: blocks[b][1], after: FR.blockDueAfter(blocks[b]) };
    }
    return null;
  };

  // Übersicht für den Reiter Terminierung: je Verein und Termin gespielt und angesetzt, dazu die Blöcke
  FR.slotStats = function (season, lid) {
    var pack = season.leagues[lid], cols = slotObjs(lid).map(function (o) { return { key: o.key, wd: o.wd, time: o.time, kind: o.kind }; });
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
    var blocks = pack.fixed == null ? [] : FR.blocksOf(pack.days.length).map(function (b, i) { return { from: b[0] + 1, to: b[1], fixed: i < pack.fixed, after: FR.blockDueAfter(b) }; });
    return { cols: cols, rows: rows, blocks: blocks, final: FR.slotsFor(lid).final, finalFrom: pack.days.length - FR.FINAL_DAYS + 1 };
  };
})(globalThis.FR = globalThis.FR || {});
