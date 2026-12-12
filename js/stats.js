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
        if (i === 1 && tie.ext && tie.ext.eh != null) { rec.eh = tie.ext.eh; rec.ea = tie.ext.ea; rec.ph = tie.ext.ph; rec.pa = tie.ext.pa; rec.tieW = winner; }
        out.push(rec);
      });
    });
    FR.cupList(season).forEach(function (cup) {
      cup.rounds.forEach(function (r, ri) {
        r.ties.forEach(function (t) {
          if (t.hg == null) return;
          out.push({ y: season.year, c: cup.key === 'dfb' ? 'DFB' : 'LP', ck: cup.key, cn: cup.name, rd: r.name, wk: cup.weeks ? cup.weeks[ri] : ri, d: t.d, t: t.t,
            h: t.h, a: t.a, hg: t.hg, ag: t.ag, eh: t.eh, ea: t.ea, ph: t.ph, pa: t.pa, w: FR.cupWinner(t), n: !!t.n });
        });
      });
    });
    return out;
  }

  // Zeitliche Reihenfolge: Saison, Spielwoche, Wochentag, Anstoß
  FR.byMatchTime = function (a, b) {
    return a.y - b.y || a.wk - b.wk || (FR.WD_ORDER[a.d] || 9) - (FR.WD_ORDER[b.d] || 9) || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  };
  FR.allMatches = function () {
    return memo('all', function () {
      var out = [];
      FR.state.seasons.forEach(function (s) { out = out.concat(seasonMatches(s)); });
      out.sort(FR.byMatchTime);
      return out;
    });
  };
  FR.clubMatches = function (id) {
    var idx = memo('byClub', function () {
      var map = {};
      FR.allMatches().forEach(function (m) { (map[m.h] || (map[m.h] = [])).push(m); (map[m.a] || (map[m.a] = [])).push(m); });
      return map;
    });
    return idx[id] || [];
  };
  FR.resultFor = function (m, id) {
    var home = m.h === id;
    var gf = home ? m.hg : m.ag, ga = home ? m.ag : m.hg;
    var res = m.w === id ? 'S' : m.w == null ? 'U' : 'N';
    return { home: home, opp: home ? m.a : m.h, gf: gf, ga: ga, res: res };
  };
  FR.compLabel = function (m) { return m.c === 'L' ? m.cn : m.c === 'DFB' ? 'DFB-Pokal' : m.c === 'LP' ? 'Landespokal' : 'Relegation'; };

  // Bilanz je Wettbewerb
  FR.clubSummary = function (id) {
    var by = {}, order = [];
    FR.clubMatches(id).forEach(function (m) {
      var key = m.c === 'L' ? m.lid : m.c;
      var name = m.c === 'L' ? m.cn : FR.compLabel(m);
      if (!by[key]) { by[key] = { key: key, name: name, sort: m.c === 'L' ? FR.L[m.lid].level : m.c === 'REL' ? 6 : m.c === 'DFB' ? 7 : 8,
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
        var row = { y: s.year, name: s.name, lid: lid, level: lid ? FR.L[lid].level : FR.AMATEUR_LEVEL, league: lid ? FR.L[lid].name : 'Amateurliga', live: s.status !== 'closed' };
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
        out.push(row);
      });
      return out;
    });
  };

  // Titel und Erfolge
  FR.clubTitles = function (id) {
    var t = { leagues: {}, dfb: [], land: [], ups: 0, downs: 0 };
    FR.state.seasons.forEach(function (s) {
      if (s.status !== 'closed') return;
      FR.LEAGUES.forEach(function (l) {
        var tab = FR.table(s, l.id);
        if (tab[0] && tab[0].id === id) (t.leagues[l.id] || (t.leagues[l.id] = [])).push(s.name);
      });
      if (s.cups.dfb && FR.cupChampion(s.cups.dfb) === id) t.dfb.push(s.name);
      var lc = s.cups.land && s.cups.land[FR.team(id).bl];
      if (lc && FR.cupChampion(lc) === id) t.land.push(s.name);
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
      return { y: s.year, name: s.name, id: champ, fin: FR.cupFinalist(cup), score: FR.cupScore(fin), tie: fin };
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
  FR.titleRanking = function () {
    return memo('titles', function () {
      var by = {};
      var get = function (id) { return by[id] || (by[id] = { id: id, bl: 0, leagues: 0, dfb: 0, land: 0 }); };
      FR.state.seasons.forEach(function (s) {
        if (s.status !== 'closed') return;
        FR.LEAGUES.forEach(function (l) {
          var w = FR.table(s, l.id)[0].id;
          get(w).leagues++;
          if (l.id === 'BL') get(w).bl++;
        });
        if (s.cups.dfb) { var d = FR.cupChampion(s.cups.dfb); if (d) get(d).dfb++; }
        Object.keys(s.cups.land || {}).forEach(function (k) { var w = FR.cupChampion(s.cups.land[k]); if (w) get(w).land++; });
      });
      return Object.keys(by).map(function (k) { return by[k]; })
        .sort(function (a, b) { return b.bl - a.bl || b.dfb - a.dfb || b.leagues - a.leagues || b.land - a.land; });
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

  // Chronik: auffällige Ereignisse einer Saison
  FR.chronicle = function (season) {
    return memo('chron:' + season.year + ':' + FR.version, function () {
      var items = [];
      FR.LEAGUES.forEach(function (l) {
        var tab = FR.table(season, l.id);
        var left = season.leagues[l.id].days.length - 0;
        var games = FR.leagueGames(season, l.id);
        var remain = {};
        games.forEach(function (g) { if (g.hg == null) { remain[g.h] = (remain[g.h] || 0) + 1; remain[g.a] = (remain[g.a] || 0) + 1; } });
        if (tab.length > 1 && tab[0].sp > 0) {
          var maxSecond = tab[1].pkt + 3 * (remain[tab[1].id] || 0);
          var lastWk = games.reduce(function (m, g) { return g.hg != null && g.wk > m ? g.wk : m; }, 0);
          if (tab[0].pkt > maxSecond) items.push({ kind: 'meister', lid: l.id, wk: lastWk, id: tab[0].id, text: FR.nameOf(tab[0].id) + ' ist Meister der ' + l.name + '.' });
        }
        var big = games.filter(function (g) { return g.hg != null && Math.abs(g.hg - g.ag) >= 5; });
        big.forEach(function (g) { items.push({ kind: 'kantersieg', lid: l.id, wk: g.wk, id: g.hg > g.ag ? g.h : g.a,
          text: 'Kantersieg: ' + FR.nameOf(g.h) + ' – ' + FR.nameOf(g.a) + ' ' + g.hg + ':' + g.ag + ' (' + l.short + ', ' + g.md + '. Spieltag)' }); });
        void left;
      });
      FR.cupList(season).forEach(function (cup) {
        cup.rounds.forEach(function (r, ri) {
          r.ties.forEach(function (t) {
            var w = FR.cupWinner(t);
            if (!w) return;
            var loser = w === t.h ? t.a : t.h;
            var lw = FR.levelOf(season, w), ll = FR.levelOf(season, loser);
            if (lw - ll >= 2) items.push({ kind: 'sensation', wk: cup.weeks[ri], id: w,
              text: 'Pokalsensation im ' + cup.name + ' (' + r.name + '): ' + FR.nameOf(w) + ' schlägt ' + FR.nameOf(loser) + ' ' + FR.cupScore(t) + '.' });
          });
        });
        var champ = FR.cupChampion(cup);
        if (champ) items.push({ kind: 'pokalsieg', wk: cup.weeks[cup.weeks.length - 1], id: champ, text: FR.nameOf(champ) + ' gewinnt den ' + cup.name + '.' });
      });
      items.forEach(function (it, i) { it.i = i; });
      items.sort(function (a, b) { return (a.wk || 0) - (b.wk || 0) || a.i - b.i; });
      return items;
    });
  };
})(globalThis.FR = globalThis.FR || {});
