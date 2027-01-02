/* Fußballrechner – Statistik aus allen gespeicherten Spielen: Vereinsbilanzen, ewige Tabellen,
   Meister, Rekorde, Serien, direkter Vergleich. Alles wird live berechnet. */
(function (FR) {
  'use strict';
  var cache = {};
  FR.statsReset = function () { cache = {}; };
  function memo(key, fn) { if (!(key in cache)) cache[key] = fn(); return cache[key]; }

  function seasonMatches(season) { return joined(season, rawMatches(season)); }
  function rawMatches(season) {
    var out = [];
    FR.leaguesOf(season).forEach(function (l) {
      FR.leagueGames(season, l.id).forEach(function (g) {
        if (g.hg == null) return;
        out.push({ y: season.year, c: 'L', lid: l.id, cn: l.name, level: l.level, rd: g.md + '. Spieltag', md: g.md, wk: g.wk, d: g.wd, t: g.time,
          h: g.h, a: g.a, hg: g.hg, ag: g.ag, w: g.hg > g.ag ? g.h : g.ag > g.hg ? g.a : null });
      });
    });
    Object.keys(season.decider || {}).forEach(function (lid) {
      season.decider[lid].forEach(function (t) {
        if (t.hg == null) return;
        out.push({ y: season.year, c: 'ENT', lid: lid, cn: 'Entscheidungsspiel ' + FR.L[lid].name, rd: 'Entscheidungsspiel', wk: FR.deciderWeek(season, lid), d: t.d, t: t.t,
          h: t.h, a: t.a, hg: t.hg, ag: t.ag, nv: !!t.nv || t.ph != null, ph: t.ph, pa: t.pa, w: FR.cupWinner(t), n: true });
      });
    });
    FR.relTies(season).forEach(function (e) {
      var target = e[0], tie = e[1];
      var winner = FR.tieWinner(tie);
      tie.legs.forEach(function (m, i) {
        if (!FR.played(m)) return;
        var rec = { y: season.year, c: 'REL', lid: target, cn: 'Relegation ' + FR.L[target].name, rd: i ? 'Rückspiel' : 'Hinspiel', wk: (season.relWeeks || [998, 999])[i], d: m[4], t: m[5],
          h: m[0], a: m[1], hg: m[2], ag: m[3], w: m[2] > m[3] ? m[0] : m[3] > m[2] ? m[1] : null };
        if (i === 1 && tie.ext) { rec.nv = !!tie.ext.nv || tie.ext.ph != null; rec.ph = tie.ext.ph; rec.pa = tie.ext.pa; rec.tieW = winner;
          if (rec.w == null && rec.ph != null) rec.w = winner; } // unentschiedenes Rückspiel: das Elfmeterschießen entscheidet, wie im Pokal
        out.push(rec);
      });
    });
    FR.cupList(season).forEach(function (cup) {
      cup.rounds.forEach(function (r, ri) {
        r.ties.forEach(function (t) {
          if (t.hg == null) return;
          out.push({ y: season.year, c: cup.key === 'dfb' ? 'DFB' : cup.key === 'dfl' ? 'DFL' : 'LP', ck: cup.key, cn: cup.name, rd: r.name, wk: cup.weeks ? cup.weeks[ri] : ri, d: t.d, t: t.t,
            h: t.h, a: t.a, hg: t.hg, ag: t.ag, nv: !!t.nv || t.ph != null, ph: t.ph, pa: t.pa, w: FR.cupWinner(t), n: !!t.n });
        });
      });
    });
    return out;
  }
  // Aufgelöste Vereine: ihre Spiele zählen beim Nachfolger; Spiele der beiden gegeneinander fallen weg. raw: Verein von damals
  function joined(season, list) {
    if (!Object.keys(FR.MERGED).some(function (id) { return FR.canon(id) !== id && season.year < FR.goneYear(id); })) return list;
    return list.filter(function (m) {
      var h = FR.canon(m.h), a = FR.canon(m.a);
      if (h === a) return false;
      if (h !== m.h) { m.raw = m.raw || {}; m.raw[h] = m.h; m.h = h; }
      if (a !== m.a) { m.raw = m.raw || {}; m.raw[a] = m.a; m.a = a; }
      if (m.w) m.w = FR.canon(m.w);
      if (m.tieW) m.tieW = FR.canon(m.tieW);
      return true;
    });
  }

  // Zeitliche Reihenfolge: Saison, Spielwoche, Wochentag, Anstoß
  FR.byMatchTime = function (a, b) {
    return a.y - b.y || a.wk - b.wk || (FR.WD_ORDER[a.d] || 9) - (FR.WD_ORDER[b.d] || 9) || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  };
  // Spiele abgeschlossener Saisons ändern sich nicht mehr: einmal sammeln und sortieren, dann nur die laufende dazu
  // je Saison sortiert (abgeschlossene im dauerhaften Zwischenspeicher), dann der Reihe nach angehängt
  function sortedSeason(s) {
    var f = function () { return seasonMatches(s).sort(FR.byMatchTime); };
    return s.status === 'closed' ? FR.perm('sm:' + s.year, f) : f();
  }
  function part(closed) {
    var out = [];
    FR.state.seasons.slice().sort(function (a, b) { return a.year - b.year; }).forEach(function (s) {
      if ((s.status === 'closed') !== closed) return;
      var list = sortedSeason(s);
      for (var i = 0; i < list.length; i++) out.push(list[i]);
    });
    return out;
  }
  function closedMatches() { return FR.perm('matches:closed', function () { return part(true); }); }
  function openMatches() { return memo('open', function () { return part(false); }); }
  function byClub(list) {
    var map = {};
    list.forEach(function (m) { (map[m.h] || (map[m.h] = [])).push(m); (map[m.a] || (map[m.a] = [])).push(m); });
    return map;
  }
  // Aufgelöster Verein: seine eigenen Spiele, wie sie waren (auch gegen den Nachfolger)
  function goneMatches(id) {
    return FR.perm('gone:' + id, function () {
      var out = [];
      FR.seasonsWith(id).sort(function (a, b) { return a.year - b.year; }).forEach(function (s) {
        out = out.concat(rawMatches(s).filter(function (m) { return m.h === id || m.a === id; }).sort(FR.byMatchTime));
      });
      return out;
    });
  }
  FR.allMatches = function () {
    return memo('all', function () { return closedMatches().concat(openMatches()); });
  };
  FR.clubMatches = function (id) {
    if (FR.isGone(id)) return goneMatches(id);
    var a = FR.perm('byClub:closed', function () { return byClub(closedMatches()); })[id] || [];
    var b = memo('byClub:open', function () { return byClub(openMatches()); })[id] || [];
    return b.length ? a.concat(b) : a;
  };
  FR.resultFor = function (m, id) {
    var home = m.h === id;
    var gf = home ? m.hg : m.ag, ga = home ? m.ag : m.hg;
    var res = m.w === id ? 'S' : m.w == null ? 'U' : 'N';
    return { home: home, opp: home ? m.a : m.h, gf: gf, ga: ga, res: res };
  };
  FR.compLabel = function (m) { return m.c === 'L' ? m.cn : m.c === 'DFB' ? 'DFB-Pokal' : m.c === 'DFL' ? 'DFL-Pokal' : m.c === 'LP' ? 'Landespokal' : m.c === 'ENT' ? FR.L[m.lid].name : 'Relegation'; };

  // Alle Spiele eines Vereins in einer Saison (geplant und gespielt), zeitlich sortiert
  FR.clubSchedule = function (season, id) {
    var list = [];
    FR.leaguesOf(season).forEach(function (l) {
      FR.leagueGames(season, l.id).forEach(function (g) { if (g.h === id || g.a === id) list.push({ y: 0, wk: g.wk, d: g.wd, t: g.time, comp: l.name, rd: g.md + '. Spieltag', h: g.h, a: g.a, hg: g.hg, ag: g.ag, go: '#/liga/' + l.id + '/tabelle/' + g.md }); });
    });
    Object.keys(season.decider || {}).forEach(function (k) {
      season.decider[k].forEach(function (t) { if (t.h === id || t.a === id) list.push({ y: 0, wk: FR.deciderWeek(season, k), d: t.d, t: t.t, comp: FR.L[k].name, rd: 'Entscheidungsspiel', h: t.h, a: t.a, hg: t.hg, ag: t.ag, score: FR.cupScoreFor(t, id), w: FR.cupWinner(t), n: true, go: '#/liga/' + k + '/tabelle' }); });
    });
    FR.relTies(season).forEach(function (e) {
      e[1].legs.forEach(function (m, i) { if (m[0] === id || m[1] === id) list.push({ y: 0, wk: season.relWeeks[i], d: m[4], t: m[5], comp: 'Relegation', rd: i ? 'Rückspiel' : 'Hinspiel', h: m[0], a: m[1], hg: m[2], ag: m[3], go: '#/liga/' + FR.RELEGATION[e[0]][0] + '/relegation' }); });
    });
    FR.cupList(season).forEach(function (cup) {
      cup.rounds.forEach(function (r, ri) {
        r.ties.forEach(function (t) { if (t.h === id || t.a === id) list.push({ y: 0, wk: cup.weeks[ri], d: t.d, t: t.t, comp: cup.key === 'dfb' ? 'DFB-Pokal' : cup.key === 'dfl' ? 'DFL-Pokal' : 'Landespokal', rd: r.name, h: t.h, a: t.a, hg: t.hg, ag: t.ag, score: FR.cupScoreFor(t, id), w: FR.cupWinner(t), n: !!t.n, go: '#/pokal/' + encodeURIComponent(cup.key) + '/runden/' + ri }); });
      });
    });
    return list.sort(FR.byMatchTime);
  };

  // Bilanz je Wettbewerb
  FR.clubSummary = function (id) {
    var by = {}, order = [];
    FR.clubMatches(id).forEach(function (m) {
      var key = m.c === 'L' ? m.lid : m.c;
      var name = m.c === 'L' ? m.cn : m.c === 'ENT' ? 'Entscheidungsspiel' : FR.compLabel(m);
      if (!by[key]) { by[key] = { key: key, name: name, sort: m.c === 'L' ? FR.L[m.lid].level : m.c === 'REL' || m.c === 'ENT' ? 6.5 : m.c === 'DFB' ? 7 : m.c === 'DFL' ? 7.5 : 8,
        sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0, hs: 0, as: 0 }; order.push(key); }
      var r = FR.resultFor(m, id), b = by[key];
      b.sp++; b.tg += r.gf; b.gt += r.ga;
      if (r.res === 'S') { b.s++; b.pkt += 3; } else if (r.res === 'U') { b.u++; b.pkt++; } else b.n++;
    });
    return order.map(function (k) { return by[k]; }).sort(function (a, b) { return a.sort - b.sort; });
  };

  // Saisonverlauf eines Vereins
  // Zeilen je Saison; die der abgeschlossenen Saisons bleiben im dauerhaften Zwischenspeicher (ändern sich nicht mehr)
  FR.clubSeasons = function (id) {
    return memo('seasons:' + id, function () {
      var closed = FR.perm('seasonsC:' + id, function () { return rowsFor(FR.seasonsWith(id).filter(function (s) { return s.status === 'closed'; })); });
      return closed.concat(rowsFor(FR.seasonsWith(id).filter(function (s) { return s.status !== 'closed'; })));
    });
    function rowsFor(list) {
      var out = [];
      list.forEach(function (s) {
        var ids = FR.idsIn(s, id), rows = ids.map(function (x) { return rowOf(s, x); }), row = rows[0];
        // zusammengelegt: die höhere Liga zählt, im Pokal das bessere Abschneiden
        rows.slice(1).forEach(function (r, i) {
          var best = r.level < row.level || (r.level === row.level && r.pl && r.pl < row.pl) ? r : row;
          ['dfb', 'dfl', 'land'].forEach(function (k) { if (FR.reachIndex(cupOf(s, k, id), r[k]) > FR.reachIndex(cupOf(s, k, id), row[k])) row[k] = r[k]; best[k] = row[k]; });
          if (best === r) r.as = ids[i + 1];
          row = best;
        });
        out.push(row);
      });
      return out;
    }
    function cupOf(s, k, x) { return k === 'land' ? s.cups.land && s.cups.land[FR.team(x).bl] : s.cups[k]; }
    function rowOf(s, id) {
        var lid = FR.leagueOf(s, id);
        var row = { y: s.year, name: s.name, lid: lid, level: lid ? FR.L[lid].level : FR.amLevel(s), league: lid ? FR.L[lid].name : FR.amName(id), live: s.status !== 'closed' };
        if (lid) {
          var tab = FR.table(s, lid);
          var r = tab.filter(function (x) { return x.id === id; })[0];
          row.pl = r.pl; row.n = tab.length; row.sp = r.sp; row.s = r.s; row.u = r.u; row.nn = r.n; row.tg = r.tg; row.gt = r.gt; row.pkt = r.pkt;
        }
        if (s.status === 'closed') {
          var plan = FR.transitionPlan(s);
          var mv = plan.moves.filter(function (m) { return m.id === id; })[0];
          if (mv) { row.move = mv.type; row.via = mv.via; }
        }
        var dfb = s.cups.dfb ? FR.cupReach(s.cups.dfb)[id] : null;
        var dfl = s.cups.dfl ? FR.cupReach(s.cups.dfl)[id] : null;
        var land = s.cups.land && s.cups.land[FR.team(id).bl] ? FR.cupReach(s.cups.land[FR.team(id).bl])[id] : null;
        row.dfb = dfb || ''; row.dfl = dfl || ''; row.land = land || '';
        return row;
    }
  };
  // Wie weit ist eine erreichte Runde (Sieger am weitesten)?
  FR.reachIndex = function (cup, name) { return !cup || !name ? -1 : name === 'Sieger' ? 99 : cup.names.indexOf(name); };
  // Liga und Pokalrunde eines Vereins in einer Saison, bei zusammengelegten Vereinen das Beste von beiden
  FR.clubLeagueIn = function (season, id) {
    return FR.idsIn(season, id).map(function (x) { return FR.leagueOf(season, x); }).filter(Boolean).sort(function (a, b) { return FR.L[a].level - FR.L[b].level; })[0] || null;
  };
  FR.clubReachIn = function (season, cup, id) {
    var reach = FR.cupReach(cup);
    return FR.idsIn(season, id).map(function (x) { return reach[x]; }).filter(Boolean).sort(function (a, b) { return FR.reachIndex(cup, b) - FR.reachIndex(cup, a); })[0];
  };

  // Titel zählen, sobald sie feststehen: Meister, wenn die Liga fertig gespielt ist, Pokale mit dem Endspiel
  function champOf(s, lid) { return s.leagues[lid] && (s.status === 'closed' || FR.leagueDone(s, lid)) ? FR.table(s, lid)[0].id : null; }
  // Titel und Erfolge
  FR.clubTitles = function (id) {
    var t = { leagues: {}, dfb: [], dfl: [], land: [], ups: 0, downs: 0 };
    var own = function (x) { return x && (FR.isGone(id) ? x : FR.canon(x)) === id; };
    FR.seasonsWith(id).forEach(function (s) {
      FR.leaguesOf(s).forEach(function (l) {
        if (own(champOf(s, l.id))) (t.leagues[l.id] || (t.leagues[l.id] = [])).push(s.name);
      });
      if (s.cups.dfb && own(FR.cupChampion(s.cups.dfb))) t.dfb.push(s.name);
      if (s.cups.dfl && own(FR.cupChampion(s.cups.dfl))) t.dfl.push(s.name);
      var lc = s.cups.land && s.cups.land[FR.team(id).bl];
      if (lc && own(FR.cupChampion(lc))) t.land.push(s.name);
    });
    FR.clubSeasons(id).forEach(function (r) { if (r.move === 'up') t.ups++; if (r.move === 'down') t.downs++; });
    return t;
  };

  // Meister einer Liga
  FR.champions = function (lid) {
    return FR.state.seasons.filter(function (s) { return champOf(s, lid); }).map(function (s) {
      var tab = FR.table(s, lid);
      return { y: s.year, name: s.name, id: FR.canon(tab[0].id), second: FR.canon(tab[1].id), pkt: tab[0].pkt };
    }).reverse();
  };
  FR.cupWinners = function (key) {
    return FR.state.seasons.map(function (s) {
      var cup = FR.cupByKey(s, key);
      if (!cup) return null;
      var champ = FR.cupChampion(cup);
      if (!champ) return null;
      var fin = cup.rounds[cup.rounds.length - 1].ties[0];
      return { y: s.year, name: s.name, id: FR.canon(champ), fin: FR.canon(FR.cupFinalist(cup)), score: FR.cupScore(fin), tie: fin, season: s, cup: cup };
    }).filter(Boolean).reverse();
  };

  // Saisons einer Liga für die Ewige Tabelle; die laufende zählt ab dem ersten Ergebnis
  FR.eternalSeasons = function (lid) {
    return FR.state.seasons.filter(function (s) { var L = s.leagues[lid]; return L && (s.status === 'closed' || L.days.some(function (d) { return d.some(FR.played); })); });
  };
  // Ewige Tabelle einer Liga; last: nur die letzten so vielen Saisons
  FR.eternalTable = function (lid, last) {
    return memo('ewig:' + lid + (last ? ':' + last : ''), function () {
      var rows = {};
      (last ? FR.eternalSeasons(lid).slice(-last) : FR.state.seasons).forEach(function (s) {
        var tab = FR.table(s, lid), done = !!champOf(s, lid);
        tab.forEach(function (r) {
          var cid = FR.canon(r.id), x = rows[cid] || (rows[cid] = { id: cid, j: 0, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0, best: 99, titles: 0 });
          if (x.last !== s.year) x.j++;
          x.last = Math.max(x.last || 0, s.year); x.sp += r.sp; x.s += r.s; x.u += r.u; x.n += r.n; x.tg += r.tg; x.gt += r.gt; x.pkt += r.pkt;
          if (done) { x.best = Math.min(x.best, r.pl); if (r.pl === 1) x.titles++; }
        });
      });
      var list = Object.keys(rows).map(function (k) { var r = rows[k]; r.td = r.tg - r.gt; return r; });
      list.sort(function (a, b) { return b.pkt - a.pkt || b.td - a.td || b.tg - a.tg; });
      list.forEach(function (r, i) { r.pl = i + 1; if (r.best === 99) r.best = null; });
      return list;
    });
  };

  // Noch nie aus der Bundesliga abgestiegen, nur im Rechner gezählt: abgeschlossene Saison in der Bundesliga, in der
  // nächsten nicht mehr dabei. Am Anfang sind es also alle Bundesligisten.
  FR.blNeverDown = function () {
    return memo('blNeverDown', function () {
      var down = {}, ss = FR.state.seasons;
      ss.forEach(function (s, i) {
        var nx = ss[i + 1];
        if (s.status !== 'closed' || !nx) return;
        s.leagues.BL.teams.forEach(function (id) { if (nx.leagues.BL.teams.indexOf(FR.canonIn(nx, id)) < 0) down[FR.canon(id)] = 1; });
      });
      var out = {};
      FR.eternalTable('BL').forEach(function (r) { if (!down[r.id]) out[r.id] = 1; });
      return out;
    });
  };

  // Direkter Vergleich
  FR.h2h = function (a, b) {
    var list = FR.clubMatches(a).filter(function (m) { return m.h === b || m.a === b; });
    var sum = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 };
    list.forEach(function (m) {
      var r = FR.resultFor(m, a);
      sum.sp++; sum.tg += r.gf; sum.gt += r.ga;
      if (r.res === 'S') sum.s++; else if (r.res === 'U') sum.u++; else sum.n++;
    });
    return { list: list.slice().reverse(), sum: sum };
  };
  FR.opponents = function (id) {
    var by = {};
    FR.clubMatches(id).forEach(function (m) {
      var r = FR.resultFor(m, id);
      var x = by[r.opp] || (by[r.opp] = { id: r.opp, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 });
      x.sp++; x.tg += r.gf; x.gt += r.ga;
      if (r.res === 'S') x.s++; else if (r.res === 'U') x.u++; else x.n++;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return y.sp - x.sp || FR.nameOf(x.id).localeCompare(FR.nameOf(y.id), 'de'); });
  };

  // Serien in Ligaspielen (über Saisons hinweg, ein Ligawechsel unterbricht nicht)
  FR.streaks = function (id) {
    var ms = FR.clubMatches(id).filter(function (m) { return m.c === 'L'; });
    var best = { S: null, U: null, N: null, unbeaten: null, winless: null };
    var cur = { S: [], U: [], N: [], unbeaten: [], winless: [] };
    function close(k) {
      var c = cur[k];
      if (c.length && (!best[k] || c.length > best[k].n)) best[k] = { n: c.length, from: c[0], to: c[c.length - 1] };
      cur[k] = [];
    }
    ms.forEach(function (m) {
      var r = FR.resultFor(m, id).res;
      ['S', 'U', 'N'].forEach(function (k) { if (r === k) cur[k].push(m); else close(k); });
      if (r !== 'N') cur.unbeaten.push(m); else close('unbeaten');
      if (r !== 'S') cur.winless.push(m); else close('winless');
    });
    ['S', 'U', 'N', 'unbeaten', 'winless'].forEach(close);
    return best;
  };

  // Die wievielte Teilnahme an diesem Pokal ist es in der Saison (im Rechner, diese Saison mitgezählt)? { Verein: Anzahl }
  FR.cupPart = function (season, key) {
    return memo('part:' + key + ':' + season.year, function () {
      var out = {};
      FR.state.seasons.forEach(function (s) {
        var c = s.year <= season.year && FR.cupByKey(s, key);
        var seen = {};
        if (c) c.teams.forEach(function (id) { id = FR.canonIn(season, id); if (!seen[id]) { seen[id] = 1; out[id] = (out[id] || 0) + 1; } });
      });
      return out;
    });
  };

  // Rekorde eines Wettbewerbs. scope: Liga-ID, 'DFB', 'DFL' oder 'LP:<Bundesland>'.
  // Liga: höchste Siege, torreichste Spiele, Saisonwerte (nur fertig gespielte Saisons) und Serien; eine Serie läuft
  // über das Saisonende weiter, solange der Verein in dieser Liga bleibt. Pokal: höchste Siege, torreichste Spiele,
  // Rekordsieger und Endspiele.
  FR.records = function (scope, limit) {
    limit = limit || 10;
    return memo('rec:' + scope + ':' + limit, function () {
      var cup = scope === 'DFB' || scope === 'DFL' || /^LP:/.test(scope);
      var ms = FR.allMatches().filter(function (m) {
        if (scope === 'DFB' || scope === 'DFL') return m.c === scope;
        if (/^LP:/.test(scope)) return m.c === 'LP' && m.ck === scope.slice(3);
        return m.c === 'L' && m.lid === scope;
      });
      var wins = ms.filter(function (m) { return m.hg !== m.ag; })
        .sort(function (a, b) { return Math.abs(b.hg - b.ag) - Math.abs(a.hg - a.ag) || Math.max(b.hg, b.ag) - Math.max(a.hg, a.ag) || a.y - b.y; }).slice(0, limit);
      var goals = ms.filter(function (m) { return m.hg + m.ag > 0; })
        .sort(function (a, b) { return (b.hg + b.ag) - (a.hg + a.ag) || Math.abs(b.hg - b.ag) - Math.abs(a.hg - a.ag) || a.y - b.y; }).slice(0, limit);
      var out = { cup: cup, games: ms.length, wins: wins, goals: goals };
      if (cup) return out;
      // Saisonwerte
      var seasons = [];
      FR.state.seasons.forEach(function (s) {
        if (!s.leagues[scope] || !FR.leagueDone(s, scope)) return;
        FR.table(s, scope).forEach(function (r) { seasons.push({ y: s.year, name: s.name, id: FR.canon(r.id), pl: r.pl, pkt: r.pkt, tg: r.tg, gt: r.gt, s: r.s, u: r.u, n: r.n }); });
      });
      var top = function (key, desc) { return seasons.slice().sort(function (a, b) { return (desc ? b[key] - a[key] : a[key] - b[key]) || a.y - b.y; }).slice(0, limit); };
      out.seasons = seasons.length; out.years = FR.state.seasons.filter(function (s) { return s.leagues[scope] && FR.leagueDone(s, scope); }).length;
      out.mostPts = top('pkt', true); out.fewestPts = top('pkt', false);
      out.mostGoals = top('tg', true); out.fewestGoals = top('tg', false);
      out.mostWins = top('s', true); out.fewestWins = top('s', false);
      out.mostLosses = top('n', true); out.fewestLosses = top('n', false);
      // Serien je Verein, saisonübergreifend innerhalb der Liga
      var by = {};
      ms.forEach(function (m) { [m.h, m.a].forEach(function (id) { (by[id] = by[id] || []).push(m); }); });
      var cur = FR.current(FR.state), runs = { S: [], U: [], N: [], unb: [] };
      Object.keys(by).forEach(function (id) {
        var list = by[id].sort(function (a, b) { return a.y - b.y || a.md - b.md; });
        var open = { S: null, U: null, N: null, unb: null }, prev = null;
        var close = function (k) { if (open[k] && open[k].n > 1) runs[k].push(open[k]); open[k] = null; };
        list.forEach(function (m) {
          if (prev && m.y > prev.y + 1) Object.keys(open).forEach(close);
          var gf = m.h === id ? m.hg : m.ag, ga = m.h === id ? m.ag : m.hg;
          var res = gf > ga ? 'S' : gf < ga ? 'N' : 'U';
          ['S', 'U', 'N', 'unb'].forEach(function (k) {
            var hit = k === 'unb' ? res !== 'N' : res === k;
            if (!hit) { close(k); return; }
            if (!open[k]) open[k] = { id: id, n: 0, from: m, to: m };
            open[k].n++; open[k].to = m;
          });
          prev = m;
        });
        // noch offene Serien: laufen sie in der aktuellen Saison noch?
        var last = list[list.length - 1], live = last && last.y === cur.year && FR.leagueOf(cur, id) === scope;
        Object.keys(open).forEach(function (k) { if (open[k]) { open[k].live = live; close(k); } });
      });
      Object.keys(runs).forEach(function (k) {
        runs[k] = runs[k].sort(function (a, b) { return b.n - a.n || a.from.y - b.from.y || a.from.md - b.from.md; }).slice(0, limit);
      });
      out.runs = runs;
      return out;
    });
  };

  // Rekordmeister / Titelsammler über alle Saisons
  FR.titleRanking = function (withReal) {
    return memo('titles:' + (withReal ? 1 : 0), function () {
      var by = {};
      var get = function (id) { id = FR.canon(id); return by[id] || (by[id] = { id: id, bl: 0, leagues: 0, dfb: 0, ddr: 0, fdgb: 0, land: 0, dfl: 0 }); };
      FR.state.seasons.forEach(function (s) {
        FR.leaguesOf(s).forEach(function (l) {
          var w = champOf(s, l.id);
          if (!w) return;
          get(w).leagues++;
          if (l.id === 'BL') get(w).bl++;
        });
        if (s.cups.dfb) { var d = FR.cupChampion(s.cups.dfb); if (d) get(d).dfb++; }
        if (s.cups.dfl) { var dl = FR.cupChampion(s.cups.dfl); if (dl) get(dl).dfl++; }
        Object.keys(s.cups.land || {}).forEach(function (k) { var w = FR.cupChampion(s.cups.land[k]); if (w) get(w).land++; });
      });
      if (withReal) FR.TEAM_LIST.forEach(function (t) {
        var r = FR.realTitles(t.id);
        if (!r.dm.length && !r.ddr.length && !r.dfb.length && !r.fdgb.length && !r.land.length) return;
        var g = get(t.id);
        g.bl += r.dm.length; g.ddr += r.ddr.length; g.dfb += r.dfb.length; g.fdgb += r.fdgb.length; g.land += r.land.length;
      });
      return Object.keys(by).map(function (k) { return by[k]; })
        .sort(function (a, b) { return b.bl - a.bl || b.dfb - a.dfb || b.ddr - a.ddr || b.fdgb - a.fdgb || b.leagues - a.leagues || b.dfl - a.dfl || b.land - a.land || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); });
    });
  };

  // Titel je Verein, getrennt: real (echte Geschichte) und im Rechner
  FR.titleSplit = function () {
    return memo('titlesplit', function () {
      var by = {};
      var get = function (id) { id = FR.canon(id); return by[id] || (by[id] = { id: id, real: { dm: 0, ddr: 0, dfb: 0, fdgb: 0, land: 0 }, calc: { bl: 0, dfb: 0, dfl: 0, land: 0, leagues: 0 } }); };
      FR.state.seasons.forEach(function (s) {
        FR.leaguesOf(s).forEach(function (l) { var w = champOf(s, l.id); if (!w) return; if (l.id === 'BL') get(w).calc.bl++; else get(w).calc.leagues++; });
        if (s.cups.dfb) { var d = FR.cupChampion(s.cups.dfb); if (d) get(d).calc.dfb++; }
        if (s.cups.dfl) { var dl = FR.cupChampion(s.cups.dfl); if (dl) get(dl).calc.dfl++; }
        Object.keys(s.cups.land || {}).forEach(function (k) { var w = FR.cupChampion(s.cups.land[k]); if (w) get(w).calc.land++; });
      });
      FR.TEAM_LIST.forEach(function (t) {
        var r = FR.realTitles(t.id);
        if (!r.dm.length && !r.ddr.length && !r.dfb.length && !r.fdgb.length && !r.land.length) return;
        var g = get(t.id).real;
        g.dm = r.dm.length; g.ddr = r.ddr.length; g.dfb = r.dfb.length; g.fdgb = r.fdgb.length; g.land = r.land.length;
      });
      return Object.keys(by).map(function (k) { return by[k]; });
    });
  };

  // Pokalüberraschungen: Der Sieger spielt mindestens eine Liga tiefer. Wert = Ligen Unterschied + Zuschlag fürs Ansehen zu Beginn der
  // Saison: +1, wenn der Verlierer zehnmal so viel hat, +2 (höchstens) beim Hundertfachen; hat der Sieger mehr, wird es bis zu 1 weniger.
  // Als Überraschung zählt es ab einem Wert von 2. scope: DFB oder DFL
  FR.UPSET = { min: 2, up: 2, down: -1, base: 100 };
  FR.upsetValue = function (leagues, repWin, repLose) {
    var U = FR.UPSET, b = Math.log((repLose + U.base) / (repWin + U.base)) / Math.LN10;
    return Math.round((leagues + Math.max(U.down, Math.min(U.up, b))) * 10) / 10;
  };
  FR.upsets = function (scope) {
    var one = function (s) {
      var M = memberMap(s), A = FR.ansehenAt(s.year), lv = function (id) { return M[id] ? FR.L[M[id]].level : FR.amLevel(s); };
      return sortedSeason(s).filter(function (m) { return m.w && (m.c === 'DFB' || m.c === 'DFL'); }).map(function (m) {
        var was = function (id) { return m.raw && m.raw[id] || id; }, lose = m.w === m.h ? m.a : m.h, d = lv(was(m.w)) - lv(was(lose));
        if (d < 1) return null;
        var rw = A[m.w] || 0, rl = A[lose] || 0, v = FR.upsetValue(d, rw, rl);
        return v < FR.UPSET.min ? null : { m: m, win: m.w, lose: lose, d: d, v: v, rw: rw, rl: rl, lw: M[was(m.w)] || null, ll: M[was(lose)] || null };
      }).filter(Boolean);
    };
    var all = memo('upsets', function () {
      return [].concat.apply([], FR.state.seasons.map(function (s) { return s.status === 'closed' ? FR.perm('upsets:' + s.year, function () { return one(s); }) : one(s); }));
    });
    return memo('upsets:' + scope, function () {
      var late = { 'Finale': 20, 'Halbfinale': 19, 'Viertelfinale': 18, 'Achtelfinale': 17 }, rank = function (m) { return late[m.rd] || parseInt(m.rd, 10) || 0; };
      var list = all.filter(function (x) { return x.m.c === scope; });
      var diff = function (x) { return Math.abs(x.m.hg - x.m.ag); };
      list = list.slice().sort(function (a, b) { return b.v - a.v || rank(b.m) - rank(a.m) || diff(b) - diff(a) || b.m.y - a.m.y || FR.nameOf(a.win).localeCompare(FR.nameOf(b.win), 'de'); });
      var by = {};
      list.forEach(function (x) { var c = by[x.win] || (by[x.win] = { id: x.win, n: 0, best: x }); c.n++; });
      return { list: list, clubs: Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n || b.best.v - a.best.v || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); }) };
    });
  };
  // Rückblick auf eine Saison (Archiv): je Liga Meister, weitere Aufsteiger und Absteiger, Europapokal, neue Vereine aus den Amateurligen,
  // größte Überraschungen in DFB- und DFL-Pokal, höchste Siege und torreichste enge Spiele (bis 2 Tore Unterschied) aller Wettbewerbe, Gewinner und Verlierer beim Ansehen.
  // Auf- und Abstieg erst, wenn alles gespielt ist (moved); beim Ansehen vor dem Saisonwechsel der Ausblick
  FR.seasonReview = function (s) {
    var build = function () {
      var all = s.status === 'closed' || FR.progress(s).done, plan = all ? FR.transitionPlan(s) : null, byPl = function (a, b) { return a.pl - b.pl; };
      var leagues = FR.leaguesOf(s).map(function (l) {
        var t = FR.table(s, l.id), done = !!champOf(s, l.id), pick = function (list, type) { return list.filter(function (m) { return m.from === l.id && (!type || m.type === type); }).sort(byPl); };
        return { lid: l.id, champ: done ? t[0].id : null, pkt: done ? t[0].pkt : null, ahead: done ? t[0].pkt - t[1].pkt : null,
          ups: plan ? pick(plan.moves, 'up').filter(function (m) { return m.id !== t[0].id; }) : [], start: plan ? pick(plan.start) : [], downs: plan ? pick(plan.moves, 'down') : [] };
      });
      var euro = null;
      if (all) {
        var pl = {}, eu;
        FR.table(s, 'BL').forEach(function (r) { pl[r.id] = r.pl; });
        eu = FR.euroSpots(pl, FR.cupChampion(s.cups.dfb)); euro = { cl: [], el: [], ecl: [] };
        Object.keys(eu).sort(function (a, b) { return (pl[a] || 99) - (pl[b] || 99); }).forEach(function (id) { if (euro[eu[id]] && id !== leagues[0].champ) euro[eu[id]].push(id); });
      }
      var M = sortedSeason(s).filter(function (m) { return m.hg != null; }), lv = function (m) { return m.c === 'L' ? FR.L[m.lid].level : m.c === 'DFB' ? 0 : m.c === 'DFL' ? 1 : 9; };
      var diff = function (m) { return Math.abs(m.hg - m.ag); }, sum = function (m) { return m.hg + m.ag; };
      var top = function (val, then, n) { return M.slice().sort(function (a, b) { return val(b) - val(a) || then(b) - then(a) || lv(a) - lv(b) || FR.byMatchTime(a, b); }).slice(0, n); };
      var before = FR.ansehenAt(s.year), after = s.status === 'closed' ? FR.ansehenAt(s.year + 1) : all ? FR.ansehenPreview(s) : null;
      var rep = after ? FR.TEAM_LIST.map(function (t) { return { id: t.id, a: after[t.id] || 0, d: Math.round((after[t.id] || 0) - (before[t.id] || 0)) }; }) : [];
      return { all: all, games: M.length, leagues: leagues, euro: euro, am: plan ? plan.moves.filter(function (m) { return m.from === 'AM'; }) : [],
        upsets: FR.upsets('DFB').list.concat(FR.upsets('DFL').list).filter(function (x) { return x.m.y === s.year; }).sort(function (a, b) { return b.v - a.v; }),
        wins: top(diff, sum, 10), goals: top(function (m) { return diff(m) > 2 ? -1 : sum(m); }, diff, 10).filter(function (m) { return diff(m) <= 2; }),
        up: rep.filter(function (x) { return x.d > 0; }).sort(function (a, b) { return b.d - a.d || b.a - a.a; }).slice(0, 10), down: rep.filter(function (x) { return x.d < 0; }).sort(function (a, b) { return a.d - b.d || b.a - a.a; }).slice(0, 10) };
    };
    return s.status === 'closed' ? FR.perm('review:' + s.year, build) : memo('review:' + s.year, build);
  };
  // Bundesländer im Wandel: wie viele Vereine je Land und Jahr in den Ligen bis zur Höhe max spielen. Vor dem Rechner die echten Ligen
  // seit 2000/01 (ohne zweite Mannschaften und Vereine, die es im Rechner nicht gibt). {years, first, by: {Land: [Zahl je Jahr]}}
  FR.landYears = function (max) {
    return memo('landyears:' + max, function () {
      var S = FR.state.seasons, first = S[0].year, years = [], by = {}, y;
      for (y = 2000; y <= S[S.length - 1].year; y++) years.push(y);
      FR.STATES.forEach(function (st) { by[st] = years.map(function () { return 0; }); });
      FR.TEAM_LIST.forEach(function (t) {
        var a = by[t.bl];
        if (a) FR.realHistory(t.id).forEach(function (r) { if (r.year >= 2000 && r.year < first && r.level <= max) a[r.year - 2000]++; });
      });
      S.forEach(function (s) {
        FR.leaguesOf(s).forEach(function (l) { if (l.level <= max) s.leagues[l.id].teams.forEach(function (id) { var a = by[FR.team(id).bl]; if (a) a[s.year - 2000]++; }); });
      });
      return { years: years, first: first, by: by };
    });
  };
  // Lieblingsgegner und Angstgegner: die meisten Siege mehr als Niederlagen (oder umgekehrt), bei gleich vielen die Tordifferenz;
  // ab drei Spielen gegeneinander
  FR.bestWorst = function (id) {
    var l = FR.opponents(id).filter(function (o) { return o.sp >= 3; });
    var pick = function (dir) {
      return l.filter(function (o) { return (o.s - o.n) * dir > 0; }).sort(function (a, b) { return dir * (b.s - b.n - a.s + a.n) || dir * (b.tg - b.gt - a.tg + a.gt) || b.sp - a.sp; })[0] || null;
    };
    return { best: pick(1), worst: pick(-1) };
  };

  // Herbstmeister einer Liga: Erster nach der Hinrunde, neueste Saison zuerst. pl: sein Platz am Ende (laufende Saison: jetzt),
  // done: Liga fertig gespielt, champ: der Meister
  FR.autumn = function (lid) {
    var one = function (s) {
      var half = s.leagues[lid].days.length / 2;
      if (!s.leagues[lid].days.slice(0, half).every(function (d) { return d.every(FR.played); })) return null;
      var top = FR.table(s, lid, { to: half }), done = s.status === 'closed' || FR.leagueDone(s, lid), end = FR.table(s, lid);
      return { y: s.year, name: s.name, id: top[0].id, pkt: top[0].pkt, lead: top[0].pkt - top[1].pkt, done: done, champ: end[0].id, second: top[1].id,
        pl: end.filter(function (r) { return r.id === top[0].id; })[0].pl };
    };
    return memo('autumn:' + lid, function () {
      return FR.state.seasons.filter(function (s) { return s.leagues[lid]; }).map(function (s) {
        return s.status === 'closed' ? FR.perm('autumn:' + lid + ':' + s.year, function () { return one(s); }) : one(s);
      }).filter(Boolean).reverse();
    });
  };

  // ---------- Werdegänge (Archiv) ----------
  // Aus den Wechseln aller abgeschlossenen Saisons. climbs/falls: je Verein sein größter Aufstieg und sein tiefster Absturz, also
  // die Strecke mit den meisten Aufstiegen (Abstiegen) mehr als Abstiegen (Aufstiegen), bei gleich vielen die kürzeste. yoyo: Auf-
  // und Abstiege zusammen. stays: ununterbrochene Zeiten in einer Liga. Ein Startplatz in der 4. Bundesliga ist kein Aufstieg.
  function memberMap(s) {
    var f = function () { var o = {}; FR.leaguesOf(s).forEach(function (l) { s.leagues[l.id].teams.forEach(function (id) { o[id] = l.id; }); }); return o; };
    return s.status === 'closed' ? FR.perm('member:' + s.year, f) : f();
  }
  FR.careers = function () {
    return memo('careers', function () {
      var S = FR.state.seasons, M = S.map(memberMap), step = {}, out = { climbs: [], falls: [], yoyo: [], stays: [] };
      for (var i = 0; i < S.length - 1; i++) FR.transitionPlan(S[i]).moves.forEach(function (m) {
        if (m.type !== 'up' && m.type !== 'down') return;
        (step[m.id] || (step[m.id] = {}))[i] = m.type === 'up' ? 1 : -1;
      });
      Object.keys(step).forEach(function (id) {
        var st = step[id], at = Object.keys(st).map(Number).sort(function (a, b) { return a - b; });
        var best = function (dir) {
          var b = null;
          at.forEach(function (a, x) {
            var sum = 0;
            if (st[a] !== dir) return;
            for (var z = x; z < at.length; z++) {
              sum += st[at[z]] * dir;
              var y = at[z] + 1 - a;
              if (!b || sum > b.n || (sum === b.n && y <= b.years)) b = { id: id, n: sum, years: y, a: a, z: at[z] + 1 };
            }
          });
          return b && { id: id, n: b.n, years: b.years, from: { y: S[b.a].year, lid: M[b.a][id] || null }, to: { y: S[b.z].year, lid: M[b.z][id] || null } };
        };
        var u = best(1), d = best(-1), ups = at.filter(function (a) { return st[a] > 0; }).length;
        if (u && u.n > 1) out.climbs.push(u);
        if (d && d.n > 1) out.falls.push(d);
        out.yoyo.push({ id: id, up: ups, down: at.length - ups, n: at.length });
      });
      // ununterbrochen in derselben Liga
      var open = {}, close = function (id) { out.stays.push(open[id]); delete open[id]; };
      S.forEach(function (s, k) {
        Object.keys(open).forEach(function (id) { if (M[k][id] !== open[id].lid) close(id); });
        Object.keys(M[k]).forEach(function (id) {
          if (!open[id]) open[id] = { id: id, lid: M[k][id], n: 0, from: s.year, to: s.year };
          open[id].n++; open[id].to = s.year;
        });
      });
      Object.keys(open).forEach(function (id) { open[id].live = true; close(id); });
      var lv = function (p) { return p.lid ? FR.L[p.lid].level : 9; }, name = function (a, b) { return FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); };
      out.climbs.sort(function (a, b) { return b.n - a.n || a.years - b.years || lv(a.to) - lv(b.to) || b.to.y - a.to.y || name(a, b); });
      out.falls.sort(function (a, b) { return b.n - a.n || a.years - b.years || lv(a.from) - lv(b.from) || b.to.y - a.to.y || name(a, b); });
      out.yoyo.sort(function (a, b) { return b.n - a.n || Math.min(b.up, b.down) - Math.min(a.up, a.down) || b.up - a.up || name(a, b); });
      out.stays.sort(function (a, b) { return b.n - a.n || !!b.live - !!a.live || a.from - b.from || name(a, b); });
      return out;
    });
  };

  // Tabellenverlauf: Platz je Spieltag
  FR.positionHistory = function (season, lid) {
    var days = season.leagues[lid].days.length;
    var games = FR.leagueGames(season, lid);
    var last = 0;
    games.forEach(function (g) { if (g.hg != null && g.md > last) last = g.md; });
    var out = {};
    season.leagues[lid].teams.forEach(function (id) { out[id] = []; });
    for (var md = 1; md <= Math.min(last, days); md++) {
      FR.computeTable(season.leagues[lid].teams, games, { to: md, dec: md === days ? FR.deciders(season, lid) : null }).forEach(function (r) { out[r.id].push(r.pl); });
    }
    return { days: Math.min(last, days), rows: out };
  };
})(globalThis.FR = globalThis.FR || {});
