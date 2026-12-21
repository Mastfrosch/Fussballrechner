/* Fußballrechner – Statistik aus allen gespeicherten Spielen: Vereinsbilanzen, ewige Tabellen,
   Meister, Rekorde, Serien, direkter Vergleich, Chronik. Alles wird live berechnet. */
(function (FR) {
  'use strict';
  var cache = {};
  FR.statsReset = function () { cache = {}; };
  function memo(key, fn) { if (!(key in cache)) cache[key] = fn(); return cache[key]; }

  function seasonMatches(season) {
    var out = [];
    FR.LEAGUES.forEach(function (l) {
      FR.leagueGames(season, l.id).forEach(function (g) {
        if (g.hg == null) return;
        out.push({ y: season.year, c: 'L', lid: l.id, cn: l.name, level: l.level, rd: g.md + '. Spieltag', md: g.md, wk: g.wk, d: g.wd, t: g.time,
          h: g.h, a: g.a, hg: g.hg, ag: g.ag, w: g.hg > g.ag ? g.h : g.ag > g.hg ? g.a : null });
      });
    });
    Object.keys(season.relegation || {}).forEach(function (target) {
      var tie = season.relegation[target];
      var winner = FR.tieWinner(tie);
      tie.legs.forEach(function (m, i) {
        if (!FR.played(m)) return;
        var rec = { y: season.year, c: 'REL', lid: target, cn: 'Relegation ' + FR.L[target].name, rd: i ? 'Rückspiel' : 'Hinspiel', wk: (season.relWeeks || [998, 999])[i], d: m[4], t: m[5],
          h: m[0], a: m[1], hg: m[2], ag: m[3], w: m[2] > m[3] ? m[0] : m[3] > m[2] ? m[1] : null };
        if (i === 1 && tie.ext) { rec.nv = !!tie.ext.nv || tie.ext.ph != null; rec.ph = tie.ext.ph; rec.pa = tie.ext.pa; rec.tieW = winner; }
        out.push(rec);
      });
    });
    FR.cupList(season).forEach(function (cup) {
      cup.rounds.forEach(function (r, ri) {
        r.ties.forEach(function (t) {
          if (t.hg == null) return;
          out.push({ y: season.year, c: cup.key === 'dfb' ? 'DFB' : 'LP', ck: cup.key, cn: cup.name, rd: r.name, wk: cup.weeks ? cup.weeks[ri] : ri, d: t.d, t: t.t,
            h: t.h, a: t.a, hg: t.hg, ag: t.ag, nv: !!t.nv || t.ph != null, ph: t.ph, pa: t.pa, w: FR.cupWinner(t), n: !!t.n });
        });
      });
    });
    if (season.bp && FR.bpGames) {
      FR.bpGames(season).forEach(function (g) {
        if (g.hg == null || g.ag == null) return;
        var rec = { y: season.year, c: 'BP', cn: 'Bundesland-Pokal', rd: g.name, k: g.k, wk: g.wk, d: g.wd, t: g.time, h: g.h, a: g.a, hg: g.hg, ag: g.ag,
          w: g.hg > g.ag ? g.h : g.ag > g.hg ? g.a : null };
        if (g.k === 'F') { rec.nv = !!g.tie.nv || g.tie.ph != null; rec.ph = g.tie.ph; rec.pa = g.tie.pa; rec.w = FR.cupWinner(g.tie); rec.n = true; }
        else if (g.tie && g.leg === 1 && g.tie.ext) { rec.nv = !!g.tie.ext.nv || g.tie.ext.ph != null; rec.ph = g.tie.ext.ph; rec.pa = g.tie.ext.pa; rec.tieW = FR.tieWinner(g.tie); }
        out.push(rec);
      });
    }
    return out;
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
  FR.allMatches = function () {
    return memo('all', function () { return closedMatches().concat(openMatches()); });
  };
  FR.clubMatches = function (id) {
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
  FR.compLabel = function (m) { return m.c === 'L' ? m.cn : m.c === 'DFB' ? 'DFB-Pokal' : m.c === 'LP' ? 'Landespokal' : m.c === 'BP' ? 'Bundesland-Pokal' : 'Relegation'; };

  // Alle Spiele eines Vereins in einer Saison (geplant und gespielt), zeitlich sortiert
  FR.clubSchedule = function (season, id) {
    var list = [];
    FR.LEAGUES.forEach(function (l) {
      FR.leagueGames(season, l.id).forEach(function (g) { if (g.h === id || g.a === id) list.push({ y: 0, wk: g.wk, d: g.wd, t: g.time, comp: l.name, rd: g.md + '. Spieltag', h: g.h, a: g.a, hg: g.hg, ag: g.ag, go: '#/liga/' + l.id + '/tabelle/' + g.md }); });
    });
    Object.keys(season.relegation || {}).forEach(function (k) {
      season.relegation[k].legs.forEach(function (m, i) { if (m[0] === id || m[1] === id) list.push({ y: 0, wk: season.relWeeks[i], d: m[4], t: m[5], comp: 'Relegation', rd: i ? 'Rückspiel' : 'Hinspiel', h: m[0], a: m[1], hg: m[2], ag: m[3], go: '#/liga/' + k + '/tabelle' }); });
    });
    FR.cupList(season).forEach(function (cup) {
      cup.rounds.forEach(function (r, ri) {
        r.ties.forEach(function (t) { if (t.h === id || t.a === id) list.push({ y: 0, wk: cup.weeks[ri], d: t.d, t: t.t, comp: cup.key === 'dfb' ? 'DFB-Pokal' : 'Landespokal', rd: r.name, h: t.h, a: t.a, hg: t.hg, ag: t.ag, score: FR.cupScoreFor(t, id), w: FR.cupWinner(t), n: !!t.n, go: '#/pokal/' + encodeURIComponent(cup.key) + '/runden/' + ri }); });
      });
    });
    if (season.bp && FR.bpGames) {
      FR.bpGames(season).forEach(function (g) {
        if (g.h !== id && g.a !== id) return;
        var x = { y: 0, wk: g.wk, d: g.wd, t: g.time, comp: 'Bundesland-Pokal', rd: g.name, h: g.h, a: g.a, hg: g.hg, ag: g.ag, go: '#/bp/' + (g.k === 'LP' ? 'ligaphase/' + g.md : g.k === 'F' || FR.BP.stages.indexOf(g.k) > 4 ? 'ko' : 'quali') };
        if (g.k === 'F') { x.score = FR.cupScoreFor(g.tie, id); x.w = FR.cupWinner(g.tie); x.n = true; }
        list.push(x);
      });
    }
    return list.sort(FR.byMatchTime);
  };

  // Bilanz je Wettbewerb
  FR.clubSummary = function (id) {
    var by = {}, order = [];
    FR.clubMatches(id).forEach(function (m) {
      var key = m.c === 'L' ? m.lid : m.c;
      var name = m.c === 'L' ? m.cn : FR.compLabel(m);
      if (!by[key]) { by[key] = { key: key, name: name, sort: m.c === 'L' ? FR.L[m.lid].level : m.c === 'REL' ? 6 : m.c === 'BP' ? 6.5 : m.c === 'DFB' ? 7 : 8,
        sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0, hs: 0, as: 0 }; order.push(key); }
      var r = FR.resultFor(m, id), b = by[key];
      b.sp++; b.tg += r.gf; b.gt += r.ga;
      if (r.res === 'S') { b.s++; b.pkt += 3; } else if (r.res === 'U') { b.u++; b.pkt++; } else b.n++;
    });
    return order.map(function (k) { return by[k]; }).sort(function (a, b) { return a.sort - b.sort; });
  };

  // Saisonverlauf eines Vereins
  FR.clubSeasons = function (id) {
    return memo('seasons:' + id, function () {
      var out = [];
      FR.state.seasons.forEach(function (s) {
        var lid = FR.leagueOf(s, id);
        var row = { y: s.year, name: s.name, lid: lid, level: lid ? FR.L[lid].level : FR.AMATEUR_LEVEL, league: lid ? FR.L[lid].name : FR.amName(id), live: s.status !== 'closed' };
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
        var land = s.cups.land && s.cups.land[FR.team(id).bl] ? FR.cupReach(s.cups.land[FR.team(id).bl])[id] : null;
        row.dfb = dfb || ''; row.land = land || '';
        var bpr = s.bp && s.bp.field[id] ? memo('bpr:' + s.year, function () { return FR.bpReach(s); })[id] : null;
        row.bp = bpr ? (bpr === 'W' ? 'Sieger' : FR.BP.shorts[bpr]) : '';
        out.push(row);
      });
      return out;
    });
  };

  // Titel und Erfolge
  FR.clubTitles = function (id) {
    var t = { leagues: {}, dfb: [], land: [], bp: [], ups: 0, downs: 0 };
    FR.state.seasons.forEach(function (s) {
      if (s.status !== 'closed') return;
      FR.LEAGUES.forEach(function (l) {
        var tab = FR.table(s, l.id);
        if (tab[0] && tab[0].id === id) (t.leagues[l.id] || (t.leagues[l.id] = [])).push(s.name);
      });
      if (s.cups.dfb && FR.cupChampion(s.cups.dfb) === id) t.dfb.push(s.name);
      var lc = s.cups.land && s.cups.land[FR.team(id).bl];
      if (lc && FR.cupChampion(lc) === id) t.land.push(s.name);
      if (s.bp && FR.bpChampion(s.bp) === id) t.bp.push(s.name);
    });
    FR.clubSeasons(id).forEach(function (r) { if (r.move === 'up') t.ups++; if (r.move === 'down') t.downs++; });
    return t;
  };

  // Meister einer Liga
  FR.champions = function (lid) {
    return FR.state.seasons.filter(function (s) { return s.status === 'closed'; }).map(function (s) {
      var tab = FR.table(s, lid);
      return { y: s.year, name: s.name, id: tab[0].id, second: tab[1].id, pkt: tab[0].pkt };
    }).reverse();
  };
  FR.cupWinners = function (key) {
    return FR.state.seasons.map(function (s) {
      var cup = FR.cupByKey(s, key);
      if (!cup) return null;
      var champ = FR.cupChampion(cup);
      if (!champ) return null;
      var fin = cup.rounds[cup.rounds.length - 1].ties[0];
      return { y: s.year, name: s.name, id: champ, fin: FR.cupFinalist(cup), score: FR.cupScore(fin), tie: fin, season: s, cup: cup };
    }).filter(Boolean).reverse();
  };

  // Ewige Tabelle einer Liga
  FR.eternalTable = function (lid) {
    return memo('ewig:' + lid, function () {
      var rows = {};
      var seasons = {};
      FR.state.seasons.forEach(function (s) {
        var pack = s.leagues[lid];
        pack.teams.forEach(function (id) { (seasons[id] || (seasons[id] = [])).push(s.year); });
        var tab = FR.table(s, lid);
        tab.forEach(function (r) {
          var x = rows[r.id] || (rows[r.id] = { id: r.id, j: 0, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0, best: 99, titles: 0 });
          x.j++; x.sp += r.sp; x.s += r.s; x.u += r.u; x.n += r.n; x.tg += r.tg; x.gt += r.gt; x.pkt += r.pkt;
          if (s.status === 'closed') { x.best = Math.min(x.best, r.pl); if (r.pl === 1) x.titles++; }
        });
      });
      var list = Object.keys(rows).map(function (k) { var r = rows[k]; r.td = r.tg - r.gt; return r; });
      list.sort(function (a, b) { return b.pkt - a.pkt || b.td - a.td || b.tg - a.tg; });
      list.forEach(function (r, i) { r.pl = i + 1; if (r.best === 99) r.best = null; });
      return list;
    });
  };

  // Vereine, die schon einmal aus der echten Bundesliga abgestiegen sind (1963/64 bis 2025/26): seit 2000 aus der
  // Ligahistorie, davor von Hand (Dortmund 1972, Münster, Saarbrücken, Tasmania, Neunkirchen, Essen, Offenbach,
  // Oberhausen, Wuppertal, Fortuna Köln, TeBe, Uerdingen, Waldhof, Stuttgarter Kickers, Homburg, Blau-Weiß 90,
  // Dresden, VfB Leipzig, Wattenscheid, Ulm 2000). Wer nie in der Bundesliga war, ist auch nie abgestiegen.
  FR.REAL_BL_ABSTIEG = ['t002', 't004', 't005', 't006', 't007', 't008', 't009', 't010', 't011', 't012', 't013', 't014', 't015', 't017', 't018',
    't021', 't022', 't023', 't024', 't025', 't026', 't027', 't028', 't029', 't030', 't031', 't032', 't034', 't035', 't036', 't037', 't039',
    't043', 't044', 't045', 't047', 't048', 't054', 't057', 't060', 't063', 't066', 't067', 't072', 't078', 't084', 't101', 't109', 't137',
    't181', 't220', 't226'];
  // Noch nie aus der Bundesliga abgestiegen: weder in echt noch im Rechner (abgeschlossene Saison in der Bundesliga,
  // in der nächsten nicht mehr). Ein Aufsteiger zählt also, solange er nicht wieder absteigt.
  FR.blNeverDown = function () {
    return memo('blNeverDown', function () {
      var down = {}, ss = FR.state.seasons;
      FR.REAL_BL_ABSTIEG.forEach(function (id) { down[id] = 1; });
      ss.forEach(function (s, i) {
        var nx = ss[i + 1];
        if (s.status !== 'closed' || !nx) return;
        s.leagues.BL.teams.forEach(function (id) { if (nx.leagues.BL.teams.indexOf(id) < 0) down[id] = 1; });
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

  // Rekorde. scope: Liga-ID, 'DFB' oder 'all'
  FR.records = function (scope, limit) {
    limit = limit || 10;
    return memo('rec:' + scope + ':' + limit, function () {
      var ms = FR.allMatches().filter(function (m) {
        if (scope === 'all') return m.c === 'L';
        if (scope === 'DFB') return m.c === 'DFB';
        return m.c === 'L' && m.lid === scope;
      });
      var wins = ms.filter(function (m) { return m.hg !== m.ag; }).slice()
        .sort(function (a, b) { return Math.abs(b.hg - b.ag) - Math.abs(a.hg - a.ag) || Math.max(b.hg, b.ag) - Math.max(a.hg, a.ag); }).slice(0, limit);
      var goals = ms.slice().sort(function (a, b) { return (b.hg + b.ag) - (a.hg + a.ag) || Math.abs(b.hg - b.ag) - Math.abs(a.hg - a.ag); }).slice(0, limit);
      var seasons = [];
      if (scope !== 'DFB') {
        FR.state.seasons.forEach(function (s) {
          FR.LEAGUES.forEach(function (l) {
            if (scope !== 'all' && l.id !== scope) return;
            if (!FR.leagueDone(s, l.id)) return;
            FR.table(s, l.id).forEach(function (r) {
              seasons.push({ y: s.year, name: s.name, lid: l.id, id: r.id, pl: r.pl, pkt: r.pkt, ppg: r.pkt / r.sp, tg: r.tg, gt: r.gt, s: r.s, n: r.n });
            });
          });
        });
      }
      var top = function (fn, desc) { return seasons.slice().sort(function (a, b) { return desc ? fn(b) - fn(a) : fn(a) - fn(b); }).slice(0, limit); };
      return { wins: wins, goals: goals,
        mostPts: top(function (r) { return r.ppg; }, true), fewestPts: top(function (r) { return r.ppg; }, false),
        mostGoals: top(function (r) { return r.tg; }, true), fewestAgainst: top(function (r) { return r.gt; }, false),
        mostAgainst: top(function (r) { return r.gt; }, true) };
    });
  };

  // Rekordmeister / Titelsammler über alle Saisons
  FR.titleRanking = function (withReal) {
    return memo('titles:' + (withReal ? 1 : 0), function () {
      var by = {};
      var get = function (id) { return by[id] || (by[id] = { id: id, bl: 0, leagues: 0, dfb: 0, ddr: 0, fdgb: 0, land: 0, bp: 0 }); };
      FR.state.seasons.forEach(function (s) {
        if (s.status !== 'closed') return;
        FR.LEAGUES.forEach(function (l) {
          var w = FR.table(s, l.id)[0].id;
          get(w).leagues++;
          if (l.id === 'BL') get(w).bl++;
        });
        if (s.cups.dfb) { var d = FR.cupChampion(s.cups.dfb); if (d) get(d).dfb++; }
        Object.keys(s.cups.land || {}).forEach(function (k) { var w = FR.cupChampion(s.cups.land[k]); if (w) get(w).land++; });
        if (s.bp && FR.bpChampion(s.bp)) get(FR.bpChampion(s.bp)).bp++;
      });
      if (withReal) FR.TEAM_LIST.forEach(function (t) {
        var r = FR.realTitles(t.id);
        if (!r.dm.length && !r.ddr.length && !r.dfb.length && !r.fdgb.length && !r.land.length) return;
        var g = get(t.id);
        g.bl += r.dm.length; g.ddr += r.ddr.length; g.dfb += r.dfb.length; g.fdgb += r.fdgb.length; g.land += r.land.length;
      });
      return Object.keys(by).map(function (k) { return by[k]; })
        .sort(function (a, b) { return b.bl - a.bl || b.bp - a.bp || b.dfb - a.dfb || b.ddr - a.ddr || b.fdgb - a.fdgb || b.leagues - a.leagues || b.land - a.land || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); });
    });
  };

  // Titel je Verein, getrennt: real (echte Geschichte) und im Rechner
  FR.titleSplit = function () {
    return memo('titlesplit', function () {
      var by = {};
      var get = function (id) { return by[id] || (by[id] = { id: id, real: { dm: 0, ddr: 0, dfb: 0, fdgb: 0, land: 0 }, calc: { bl: 0, bp: 0, dfb: 0, land: 0, leagues: 0 } }); };
      FR.state.seasons.forEach(function (s) {
        if (s.status !== 'closed') return;
        FR.LEAGUES.forEach(function (l) { var w = FR.table(s, l.id)[0].id; if (l.id === 'BL') get(w).calc.bl++; else get(w).calc.leagues++; });
        if (s.cups.dfb) { var d = FR.cupChampion(s.cups.dfb); if (d) get(d).calc.dfb++; }
        Object.keys(s.cups.land || {}).forEach(function (k) { var w = FR.cupChampion(s.cups.land[k]); if (w) get(w).calc.land++; });
        if (s.bp && FR.bpChampion(s.bp)) get(FR.bpChampion(s.bp)).calc.bp++;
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

  // Tabellenverlauf: Platz je Spieltag
  FR.positionHistory = function (season, lid) {
    var days = season.leagues[lid].days.length;
    var games = FR.leagueGames(season, lid);
    var last = 0;
    games.forEach(function (g) { if (g.hg != null && g.md > last) last = g.md; });
    var out = {};
    season.leagues[lid].teams.forEach(function (id) { out[id] = []; });
    for (var md = 1; md <= Math.min(last, days); md++) {
      FR.computeTable(season.leagues[lid].teams, games, { to: md }).forEach(function (r) { out[r.id].push(r.pl); });
    }
    return { days: Math.min(last, days), rows: out };
  };

  // ---------- Chronik ----------
  // Chronik einer Saison: Ereignisse je Liga und Wettbewerb in zeitlicher Reihenfolge.
  // Jedes Ereignis: {comp: Liga-ID | 'dfb' | 'land' | 'rel', kind, wk (interne Woche, nur zum Sortieren), at (Spieltag/Runde),
  //   id, text, go (Sprungziel), big (wichtig: Meister, Auf-/Abstieg, Pokalsieg)}
  var ORD = ['', 'ersten', 'zweiten', 'dritten', 'vierten', 'fünften', 'sechsten', 'siebten', 'achten', 'neunten', 'zehnten'];
  var ord = function (n) { return ORD[n] || n + '.'; };
  // „in der 2. Runde“, „im Achtelfinale“
  var inRound = function (name) { return (/finale$/i.test(name) ? 'im ' : 'in der ') + name; };
  // Rekorde einer Liga aus den abgeschlossenen Saisons vor diesem Jahr: höchster Sieg, meiste Tore, längste Siegesserie
  function leagueRecords(lid, year) {
    return FR.perm('rec:' + lid + ':' + year, function () {
      var rec = { margin: 0, goals: 0, streak: 0 };
      FR.state.seasons.forEach(function (s) {
        if (s.status !== 'closed' || s.year >= year || !s.leagues[lid]) return;
        var run = {};
        FR.leagueGames(s, lid).filter(function (g) { return g.hg != null; }).sort(function (x, y) { return x.md - y.md || x.i - y.i; }).forEach(function (g) {
          rec.margin = Math.max(rec.margin, Math.abs(g.hg - g.ag));
          rec.goals = Math.max(rec.goals, g.hg + g.ag);
          var w = g.hg > g.ag ? g.h : g.ag > g.hg ? g.a : null;
          [g.h, g.a].forEach(function (id) { run[id] = w === id ? (run[id] || 0) + 1 : 0; rec.streak = Math.max(rec.streak, run[id]); });
        });
      });
      return rec;
    });
  }
  // Letzte Saison (Startjahr), in der ein Verein auf dieser Ligahöhe spielte: Rechner und echte Geschichte seit 2000/01
  function lastAtLevel(id, level, year) {
    var last = null;
    FR.state.seasons.forEach(function (s) { if (s.year < year && FR.levelOf(s, id) === level) last = Math.max(last || 0, s.year); });
    FR.realHistory(id).forEach(function (r) { if (r.year < year && r.level === level && (level < 3 || r.year >= 2008)) last = Math.max(last || 0, r.year); });
    return last;
  }
  // Titel eines Vereins (Startjahr der Saison): Meister, DFB-Pokal, Landespokal; real und im Rechner (nur abgeschlossene Saisons)
  function titleYears(id, kind, cupKey, year) {
    var R = FR.REAL(), ys = [];
    if (kind === 'meister') R.meister.forEach(function (m) { if (m[3] === id) ys.push(m[0] - 1); });
    if (kind === 'dfb') R.dfb.forEach(function (f) { if (f[3] === id) ys.push(f[0] - 1); });
    if (kind === 'land') (R.land[id] || []).forEach(function (l) { ys.push(l[1] - 1); });
    FR.state.seasons.forEach(function (s) {
      if (s.year >= year || s.status !== 'closed') return;
      if (kind === 'meister' && FR.table(s, 'BL')[0].id === id) ys.push(s.year);
      if (kind === 'dfb' && s.cups.dfb && FR.cupChampion(s.cups.dfb) === id) ys.push(s.year);
      if (kind === 'land' && s.cups.land && s.cups.land[cupKey] && FR.cupChampion(s.cups.land[cupKey]) === id) ys.push(s.year);
      if (kind === 'bp' && s.bp && FR.bpChampion(s.bp) === id) ys.push(s.year);
    });
    return ys.filter(function (y) { return y < year; }).sort(function (a, b) { return b - a; });
  }
  // Zusatz zum Titel: „zum dritten Mal in Folge“ oder „der erste Titel seit 1992“ bzw. „überhaupt“ (Meister, DFB-Pokal)
  function titleNote(id, kind, cupKey, year) {
    var ys = titleYears(id, kind, cupKey, year), n = 1;
    while (ys.indexOf(year - n) >= 0) n++;
    if (n >= 2) return ', zum ' + ord(n) + ' Mal in Folge';
    if (!ys.length) return kind === 'land' ? '' : kind === 'meister' ? ', der erste Deutsche Meistertitel überhaupt' : kind === 'bp' ? ', der erste Titel in diesem Wettbewerb' : ', der erste DFB-Pokalsieg überhaupt';
    if (year - ys[0] >= (kind === 'land' ? 5 : 10)) return ', der erste Titel seit ' + FR.seasonName(ys[0]);
    return '';
  }
  // Zusatz zum Aufstieg: Rückkehr nach Jahren, erstmals in der Bundesliga
  function upNote(id, target, year) {
    var lv = FR.L[target].level;
    if (lv > 3) return '';
    var last = lastAtLevel(id, lv, year);
    if (lv === 1 && last == null && FR.BL_EVER && FR.BL_EVER.indexOf(id) < 0) return ', zum ersten Mal in der Bundesliga';
    if (last != null && year - last >= 3) return ', Rückkehr in die ' + FR.L[target].name.replace(/ (Nordost|Südwest|Nord|Ost|West|Süd)$/, '') + ' nach ' + (year - last) + ' Jahren';
    return '';
  }

  function bpChronicle(season, push, N, prevSeason) {
    var bp = season.bp, B = FR.BP, W = bp.weeks || {};
    var holder = bp.holder, rep = FR.ansehenAt(season.year);
    var wkOf = function (k, li) { var w = W[k]; return Array.isArray(w) ? w[li == null ? w.length - 1 : li] : w; };
    var ev = function (k, kind, id, text, big, go) { push({ comp: 'bp', kind: kind, wk: wkOf(k), at: B.names[k], id: id, text: text, go: go || ('#/bp/' + (k === 'LP' ? 'ligaphase' : B.stages.indexOf(k) < 4 ? 'quali' : 'ko')), big: !!big }); };
    var tieName = function (t) { return t.legs ? [t.legs[0][0], t.legs[0][1]] : [t.h, t.a]; };
    var score = function (t, w) {
      if (!t.legs) return FR.cupScoreFor(t, w);
      var a = t.legs[0], b = t.legs[1], gw = (a[0] === w ? a[2] : a[3]) + (b[0] === w ? b[2] : b[3]), gl = (a[0] === w ? a[3] : a[2]) + (b[0] === w ? b[3] : b[2]);
      var x = t.ext || {};
      return gw + ':' + gl + (x.ph != null ? ', ' + (b[0] === w ? x.ph : x.pa) + ':' + (b[0] === w ? x.pa : x.ph) + ' i.E.' : x.nv ? ' n.V.' : '');
    };
    B.stages.forEach(function (k) {
      var st = bp.st && bp.st[k];
      if (!st || k === 'LP') return;
      st.ties.forEach(function (t) {
        var w = FR.bpTieWinner(t);
        if (!w) return;
        var ids = tieName(t), lo = ids[0] === w ? ids[1] : ids[0];
        if (k === 'F') return;
        if (holder && lo === holder) ev(k, 'titelverteidiger', lo, 'Titelverteidiger ' + N(lo) + ' scheidet ' + (k === 'KP' ? 'in den K.-o.-Play-offs' : B.stages.indexOf(k) < 4 ? 'in der ' + B.names[k] : 'im ' + B.names[k]) + ' aus (' + score(t, lo) + ' gegen ' + N(w) + ').');
        else if ((rep[lo] || 0) - (rep[w] || 0) >= 5000 && B.stages.indexOf(k) > 4) ev(k, 'sensation', w, 'Überraschung: ' + N(w) + ' wirft ' + N(lo) + ' raus (' + score(t, w) + ').');
      });
      if (k === 'PO' && FR.bpStageDone(bp, 'PO')) {
        var q = st.ties.map(FR.bpTieWinner);
        ev(k, 'bpquali', q[0], 'Über die Qualifikation in die Ligaphase: ' + q.map(N).join(', ').replace(/, ([^,]*)$/, ' und $1') + '.');
      }
      if (k === 'F') {
        var f = st.ties[0];
        ev(k, 'finale', f.h, 'Im Finale stehen ' + N(f.h) + ' und ' + N(f.a) + '.', false, '#/bp/ko');
        var c = FR.cupWinner(f);
        if (c) ev(k, 'pokalsieg', c, N(c) + ' gewinnt den Bundesland-Pokal (' + FR.cupScoreFor(f, c) + ' gegen ' + N(c === f.h ? f.a : f.h) + ')' + titleNote(c, 'bp', null, season.year) + '.', true, '#/bp/sieger');
      }
    });
    if (FR.bpStageDone(bp, 'LP')) {
      var tab = FR.bpTable(season), top = tab[0];
      ev('LP', 'bpliga', top.id, N(top.id) + ' gewinnt die Ligaphase mit ' + top.pkt + ' Punkten.', false, '#/bp/ligaphase');
      ev('LP', 'bpweiter', tab[7].id, 'Direkt im Achtelfinale: ' + tab.slice(0, 8).map(function (r) { return N(r.id); }).join(', ').replace(/, ([^,]*)$/, ' und $1') + '.', false, '#/bp/ligaphase');
      if (holder && tab.slice(24).some(function (r) { return r.id === holder; })) ev('LP', 'titelverteidiger', holder, 'Titelverteidiger ' + N(holder) + ' scheidet schon in der Ligaphase aus.', false, '#/bp/ligaphase');
    }
  }
  FR.chronicle = function (season) {
    // Vereine stehen als {{id}} im Text; die Oberfläche setzt Wappen und Namen ein
    var N = function (id) { return '{{' + id + '}}'; };
    return memo('chron:' + season.year + ':' + FR.version, function () {
      var items = [];
      var push = function (o) { o.i = items.length; items.push(o); };
      var prevSeason = FR.state.seasons.filter(function (s) { return s.year === season.year - 1; })[0];
      FR.LEAGUES.forEach(function (l) {
        var pack = season.leagues[l.id], teams = pack.teams, n = teams.length;
        var games = FR.leagueGames(season, l.id);
        var total = (n - 1) * 2, half = total / 2;
        var lastMd = games.reduce(function (m, g) { return g.hg != null && g.md > m ? g.md : m; }, 0);
        var at = function (md) { return md + '. Spieltag'; };
        var wkOf = function (md) { return pack.weeks ? pack.weeks[md - 1] : md; };
        var go = function (md) { return '#/liga/' + l.id + '/tabelle/' + md; };
        // Spiel eines Vereins an einem Spieltag, als Zusatz: „nach 3:1 gegen X“, „trotz 0:2 bei Y“
        var byMd = {};
        games.forEach(function (g) { if (g.hg == null) return; var m = byMd[g.md] || (byMd[g.md] = {}); m[g.h] = g; m[g.a] = g; });
        var how = function (id, md, neg) {
          var g = byMd[md] && byMd[md][id];
          if (!g) return '';
          var home = g.h === id, f = home ? g.hg : g.ag, a = home ? g.ag : g.hg;
          return (f < a && !neg ? ' trotz ' : ' nach ') + f + ':' + a + (home ? ' gegen ' : ' bei ') + N(home ? g.a : g.h);
        };
        var done = { meister: false, up: {}, down: {}, cl: {} };
        var prevLeader = null, prevLast = null, prevZone = null;
        var fixedDown = typeof l.down === 'number' && l.down > 0;
        for (var md = 1; md <= lastMd; md++) {
          var tab = FR.computeTable(teams, games, { to: md });
          if (!tab.length || tab[0].sp === 0) continue;
          var ev = function (kind, id, text, big) { push({ comp: l.id, kind: kind, wk: wkOf(md), md: md, at: at(md), id: id, text: text, go: go(md), big: !!big }); };
          var max = {};
          tab.forEach(function (r) { max[r.id] = r.pkt + 3 * (total - r.sp); });
          var finished = tab.every(function (r) { return r.sp === total; });
          // Tabellenführung
          var leader = tab[0].id;
          if (leader !== prevLeader) ev('fuehrung', leader, prevLeader ? N(leader) + ' übernimmt die Tabellenführung von ' + N(prevLeader) + how(leader, md) + '.' : N(leader) + ' ist der erste Tabellenführer' + how(leader, md) + '.');
          prevLeader = leader;
          if (md === half && tab.every(function (r) { return r.sp === half; })) ev('herbst', leader, N(leader) + ' ist Herbstmeister.');
          // Rote Laterne: neuer Tabellenletzter (ab dem 5. Spieltag)
          var lastId = tab[n - 1].id;
          if (md >= 5 && prevLast && lastId !== prevLast && !finished) ev('laterne', lastId, N(lastId) + ' ist neuer Tabellenletzter' + how(lastId, md, true) + '.');
          prevLast = lastId;
          // Abstiegsplätze in der Rückrunde: wer hineinrutscht, wer herauskommt
          if (fixedDown) {
            var zone = {};
            tab.slice(n - l.down).forEach(function (r) { zone[r.id] = 1; });
            if (prevZone && md > half && !finished) {
              tab.forEach(function (r) {
                if (zone[r.id] && !prevZone[r.id] && !done.down[r.id]) ev('abstiegszone', r.id, N(r.id) + ' rutscht auf einen Abstiegsplatz' + how(r.id, md, true) + '.');
                if (!zone[r.id] && prevZone[r.id]) ev('rettung', r.id, N(r.id) + ' verlässt die Abstiegsplätze' + how(r.id, md) + '.');
              });
            }
            prevZone = zone;
          }
          // Meister rechnerisch sicher
          if (!done.meister && (finished || tab.slice(1).every(function (r) { return max[r.id] < tab[0].pkt; }))) {
            done.meister = true;
            var tn = l.level === 1 ? titleNote(leader, 'meister', null, season.year) : '';
            ev('meister', leader, N(leader) + (finished ? ' ist Meister der ' : ' ist vorzeitig Meister der ') + l.name + how(leader, md) + tn +
              (l.level > 1 ? ' und steigt auf' + upNote(leader, l.upTo, season.year) + '.' : '.'), true);
          }
          // Champions League sicher (Bundesliga: Platz 1–4)
          if (l.level === 1) tab.slice(0, 4).forEach(function (r) {
            if (done.cl[r.id] || finished) return;
            var threats = tab.filter(function (o) { return o.id !== r.id && max[o.id] >= r.pkt; }).length;
            if (threats < 4) { done.cl[r.id] = true; ev('cl', r.id, N(r.id) + ' hat die Champions League sicher' + how(r.id, md) + '.'); }
          });
          // Aufstiegsplätze sicher (ohne den Meister, der hat ein eigenes Ereignis)
          if (l.up > 1) tab.slice(0, l.up).forEach(function (r) {
            if (done.up[r.id] || (done.meister && r.id === leader)) return;
            var threats = tab.filter(function (o) { return o.id !== r.id && max[o.id] >= r.pkt; }).length;
            if (finished || threats < l.up) { done.up[r.id] = true; ev('aufstieg', r.id, N(r.id) + (finished ? ' steigt auf' : ' steht als Aufsteiger fest') + how(r.id, md) + upNote(r.id, l.upTo, season.year) + '.', true); }
          });
          // Abstieg sicher (nur bei fester Absteigerzahl)
          if (fixedDown) tab.slice(n - l.down).forEach(function (r) {
            if (done.down[r.id]) return;
            var safeAbove = tab.filter(function (o) { return o.id !== r.id && o.pkt > max[r.id]; }).length;
            if (finished || safeAbove >= n - l.down) { done.down[r.id] = true; ev('abstieg', r.id, N(r.id) + (finished ? ' steigt ab' : ' steht als Absteiger fest') + how(r.id, md, true) + '.', true); }
          });
        }
        // Spiel für Spiel: Kantersiege, Rekorde, Serien, erste Siege
        var played = games.filter(function (g) { return g.hg != null; }).sort(function (a, b) { return a.md - b.md || a.i - b.i; });
        var run = {}, rec = leagueRecords(l.id, season.year), short = l.name;
        played.forEach(function (g) {
          var w = g.hg > g.ag ? g.h : g.ag > g.hg ? g.a : null, md = g.md;
          var ev = function (kind, id, text) { push({ comp: l.id, kind: kind, wk: wkOf(md), md: md, at: at(md), id: id, text: text, go: go(md) }); };
          var margin = Math.abs(g.hg - g.ag), goals = g.hg + g.ag, score = N(g.h) + ' – ' + N(g.a) + ' ' + g.hg + ':' + g.ag;
          var recM = margin >= 5 && margin > rec.margin, recG = goals >= 8 && goals > rec.goals;
          if (recM) { rec.margin = margin; ev('rekord', w, 'Höchster Sieg der ' + short + ' im Rechner: ' + score + '.'); }
          else if (margin >= 5) ev('kantersieg', w, 'Kantersieg: ' + score + '.');
          if (recG) { rec.goals = goals; ev('rekord', w || g.h, 'Torreichstes Spiel der ' + short + ' im Rechner: ' + score + '.'); }
          [g.h, g.a].forEach(function (id) {
            var r = run[id] = run[id] || { s: 0, x: 0, ub: 0, sp: 0, aw: 0, won: false, awayWon: false, rec: false };
            var home = g.h === id, sc = (home ? g.hg + ':' + g.ag : g.ag + ':' + g.hg) + (home ? ' gegen ' : ' bei ') + N(home ? g.a : g.h);
            r.sp++; if (!home) r.aw++;
            if (w === id) { r.s++; r.x = 0; r.ub++; } else { r.s = 0; r.x++; r.rec = false; if (w) r.ub = 0; else r.ub++; }
            if (w === id && !r.won) { r.won = true; if (r.sp >= 4) ev('erstersieg', id, N(id) + ' feiert im ' + r.sp + '. Spiel den ersten Saisonsieg (' + sc + ').'); }
            if (w === id && !home && !r.awayWon) { r.awayWon = true; if (r.aw >= 5) ev('auswaerts', id, N(id) + ' gewinnt im ' + r.aw + '. Auswärtsspiel zum ersten Mal in der Fremde (' + sc + ').'); }
            if (r.s >= 8 && r.s > rec.streak && !r.rec) { r.rec = true; ev('rekord', id, N(id) + ' gewinnt zum ' + r.s + '. Mal in Folge: längste Siegesserie der ' + short + ' im Rechner.'); }
            if (r.s > rec.streak && r.s >= 8) rec.streak = r.s;
            else if (r.s === 5 || r.s === 10) ev('serie', id, N(id) + ' gewinnt zum ' + r.s + '. Mal in Folge.');
            if (r.ub === 10 || r.ub === 20 || r.ub === 30) ev('ungeschlagen', id, N(id) + ' ist seit ' + r.ub + ' Spielen ungeschlagen.');
            if (r.x === 10 || r.x === 20) ev('sieglos', id, N(id) + ' ist seit ' + r.x + ' Spielen ohne Sieg.');
          });
        });
      });
      // Pokale
      var amPot = season.cups.dfb && FR.dfbPots ? FR.dfbPots(season, season.cups.dfb).am : [];
      FR.cupList(season).forEach(function (cup) {
        var comp = cup.key === 'dfb' ? 'dfb' : 'land', pre = cup.key === 'dfb' ? '' : cup.key + ': ';
        var prevCup = prevSeason ? (cup.key === 'dfb' ? prevSeason.cups.dfb : prevSeason.cups.land && prevSeason.cups.land[cup.key]) : null;
        var holder = prevCup ? FR.cupChampion(prevCup) : null;
        var amLeft = cup.key === 'dfb' ? amPot.slice() : [];
        cup.rounds.forEach(function (r, ri) {
          var go = '#/pokal/' + encodeURIComponent(cup.key) + '/runden/' + ri;
          var ev = function (kind, id, text, big) { push({ comp: comp, kind: kind, wk: cup.weeks[ri], at: r.name, id: id, text: text, go: go, big: !!big }); };
          r.ties.forEach(function (t) {
            var w = FR.cupWinner(t);
            if (!w) return;
            var loser = w === t.h ? t.a : t.h;
            // Sensation: Sieger hat mindestens 5.000 Ansehen weniger; Überraschung: Sieger spielt mindestens eine Liga tiefer
            var lw = FR.levelOf(season, w), ll = FR.levelOf(season, loser), rep = FR.ansehenAt(season.year);
            var sens = (rep[loser] || 0) - (rep[w] || 0) >= 5000, ueb = lw - ll >= 1;
            if ((sens || ueb) && r.name !== 'Finale') ev(sens ? 'sensation' : 'ueberraschung', w,
              pre + (sens ? 'Pokalsensation: ' : 'Pokalüberraschung: ') + N(w) + ' schlägt ' + N(loser) + ' (' + FR.cupScoreFor(t, w) + ').');
            if (holder && loser === holder && r.name !== 'Finale') ev('titelverteidiger', loser, pre + 'Titelverteidiger ' + N(loser) + ' scheidet ' + inRound(r.name) + ' aus (' + FR.cupScoreFor(t, loser) + ' gegen ' + N(w) + ').');
          });
          // Letzter Amateur im DFB-Pokal ausgeschieden (sobald die Runde entschieden ist)
          if (amLeft.length && FR.cupRoundDone(r)) {
            var out = [];
            r.ties.forEach(function (t) { var w = FR.cupWinner(t), lo = w === t.h ? t.a : t.h; if (amLeft.indexOf(lo) >= 0) out.push(lo); });
            amLeft = amLeft.filter(function (id) { return out.indexOf(id) < 0; });
            if (!amLeft.length && out.length) ev('amateur', out[0], (out.length === 1 ? 'Mit ' + N(out[0]) + ' ist der letzte Amateur ausgeschieden' : 'Die letzten Amateure sind raus: ' + out.map(N).join(', ')) + ', ' + inRound(r.name) + '.');
          }
          if (r.name === 'Finale' && r.ties[0]) {
            var f = r.ties[0];
            ev('finale', f.h, pre + 'Im Finale stehen ' + N(f.h) + ' und ' + N(f.a) + '.');
            var champ = FR.cupWinner(f);
            if (champ) ev('pokalsieg', champ, N(champ) + ' gewinnt den ' + cup.name + ' (' + FR.cupScoreFor(f, champ) + ' gegen ' + N(champ === f.h ? f.a : f.h) + ')' +
              titleNote(champ, cup.key === 'dfb' ? 'dfb' : 'land', cup.key, season.year) + '.', true);
          }
        });
      });
      // Finaltag der Amateure: alle Landespokalsieger stehen fest
      var fins = FR.finaltagList ? FR.finaltagList(season) : [];
      if (fins.length && fins.every(function (x) { return x.t && FR.cupWinner(x.t); })) {
        var by = {};
        fins.forEach(function (x) { var w = FR.cupWinner(x.t), lid = FR.leagueOf(season, w), k = lid ? FR.L[lid].level : 6; by[k] = (by[k] || 0) + 1; });
        var LV = { 3: ['aus der 3. Bundesliga', 'aus der 3. Bundesliga'], 4: ['aus der 4. Liga', 'aus der 4. Liga'], 5: ['aus der Regionalliga', 'aus der Regionalliga'], 6: ['Amateur', 'Amateure'] };
        var parts = Object.keys(by).sort(function (a, b) { return b - a; }).map(function (k) { return by[k] + ' ' + (LV[k] ? LV[k][by[k] === 1 ? 0 : 1] : ''); });
        var x0 = fins[0];
        push({ comp: 'land', kind: 'finaltag', wk: x0.cup.weeks[x0.ri], at: 'Finale', id: FR.cupWinner(x0.t), go: '#/pokal/dfb/finaltag',
          text: 'Finaltag der Amateure: Alle ' + fins.length + ' Landespokalsieger stehen fest, ' + parts.join(', ').replace(/, ([^,]*)$/, ' und $1') + '.' });
      }
      // Bundesland-Pokal: Qualifikanten, Sieger der Ligaphase, Titelverteidiger raus, Überraschungen, Finale und Sieger
      if (season.bp && FR.bpGames) bpChronicle(season, push, N, prevSeason);
      // Relegation
      Object.keys(season.relegation || {}).forEach(function (target) {
        var tie = season.relegation[target], w = FR.tieWinner(tie);
        if (!w) return;
        var l1 = tie.legs[0], l2 = tie.legs[1], other = w === l1[0] ? l1[1] : l1[0];
        var x = tie.ext || {};
        var gw = (l1[0] === w ? l1[2] : l1[3]) + (l2[0] === w ? l2[2] : l2[3]), go = (l1[0] === w ? l1[3] : l1[2]) + (l2[0] === w ? l2[3] : l2[2]);
        var pens = x.ph != null ? ', ' + (l2[0] === w ? x.ph : x.pa) + ':' + (l2[0] === w ? x.pa : x.ph) + ' i.E.' : '';
        push({ comp: 'rel', kind: 'aufstieg', wk: (season.relWeeks || [0, 0])[1], at: 'Rückspiel', id: w, go: '#/liga/' + target + '/tabelle', big: true,
          text: N(w) + ' setzt sich in der Relegation gegen ' + N(other) + ' durch (insgesamt ' + gw + ':' + go + pens + ') und steigt in die ' + FR.L[target].name + ' auf' + upNote(w, target, season.year) + '.' });
      });
      items.sort(function (a, b) { return (a.wk || 0) - (b.wk || 0) || a.i - b.i; });
      return items;
    });
  };
})(globalThis.FR = globalThis.FR || {});
