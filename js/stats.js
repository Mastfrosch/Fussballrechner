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
    return out;
  }

  // Zeitliche Reihenfolge: Saison, Spielwoche, Wochentag, Anstoß
  FR.byMatchTime = function (a, b) {
    return a.y - b.y || a.wk - b.wk || (FR.WD_ORDER[a.d] || 9) - (FR.WD_ORDER[b.d] || 9) || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  };
  // Spiele abgeschlossener Saisons ändern sich nicht mehr: einmal sammeln und sortieren, dann nur die laufende dazu
  function part(closed) {
    var out = [];
    FR.state.seasons.forEach(function (s) { if ((s.status === 'closed') === closed) out = out.concat(seasonMatches(s)); });
    return out.sort(FR.byMatchTime);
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
  FR.compLabel = function (m) { return m.c === 'L' ? m.cn : m.c === 'DFB' ? 'DFB-Pokal' : m.c === 'LP' ? 'Landespokal' : 'Relegation'; };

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
    return list.sort(FR.byMatchTime);
  };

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
      var get = function (id) { return by[id] || (by[id] = { id: id, bl: 0, leagues: 0, dfb: 0, ddr: 0, fdgb: 0, land: 0 }); };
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
      if (withReal) FR.TEAM_LIST.forEach(function (t) {
        var r = FR.realTitles(t.id);
        if (!r.dm.length && !r.ddr.length && !r.dfb.length && !r.fdgb.length && !r.land.length) return;
        var g = get(t.id);
        g.bl += r.dm.length; g.ddr += r.ddr.length; g.dfb += r.dfb.length; g.fdgb += r.fdgb.length; g.land += r.land.length;
      });
      return Object.keys(by).map(function (k) { return by[k]; })
        .sort(function (a, b) { return b.bl - a.bl || b.dfb - a.dfb || b.ddr - a.ddr || b.fdgb - a.fdgb || b.leagues - a.leagues || b.land - a.land || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); });
    });
  };

  // Titel je Verein, getrennt: real (echte Geschichte) und im Rechner
  FR.titleSplit = function () {
    return memo('titlesplit', function () {
      var by = {};
      var get = function (id) { return by[id] || (by[id] = { id: id, real: { dm: 0, ddr: 0, dfb: 0, fdgb: 0, land: 0 }, calc: { bl: 0, dfb: 0, land: 0, leagues: 0 } }); };
      FR.state.seasons.forEach(function (s) {
        if (s.status !== 'closed') return;
        FR.LEAGUES.forEach(function (l) { var w = FR.table(s, l.id)[0].id; if (l.id === 'BL') get(w).calc.bl++; else get(w).calc.leagues++; });
        if (s.cups.dfb) { var d = FR.cupChampion(s.cups.dfb); if (d) get(d).calc.dfb++; }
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
  // Chronik einer Saison: Ereignisse je Liga und Wettbewerb in zeitlicher Reihenfolge.
  // Jedes Ereignis: {comp: Liga-ID | 'dfb' | 'land' | 'rel', kind, wk (interne Woche), at (Spieltag/Runde), id, text}
  FR.chronicle = function (season) {
    // Vereine stehen als {{id}} im Text; die Oberfläche setzt Wappen und Namen ein
    var N = function (id) { return '{{' + id + '}}'; };
    return memo('chron:' + season.year + ':' + FR.version, function () {
      var items = [];
      var push = function (o) { o.i = items.length; items.push(o); };
      FR.LEAGUES.forEach(function (l) {
        var pack = season.leagues[l.id], teams = pack.teams, n = teams.length;
        var games = FR.leagueGames(season, l.id);
        var total = (n - 1) * 2, half = total / 2;
        var lastMd = games.reduce(function (m, g) { return g.hg != null && g.md > m ? g.md : m; }, 0);
        var at = function (md) { return md + '. Spieltag'; };
        var wkOf = function (md) { return pack.weeks ? pack.weeks[md - 1] : md; };
        var done = { meister: false, up: {}, down: {} };
        var prevLeader = null;
        for (var md = 1; md <= lastMd; md++) {
          var tab = FR.computeTable(teams, games, { to: md });
          if (!tab.length || tab[0].sp === 0) continue;
          var ev = function (kind, id, text) { push({ comp: l.id, kind: kind, wk: wkOf(md), md: md, at: at(md), id: id, text: text }); };
          var max = {};
          tab.forEach(function (r) { max[r.id] = r.pkt + 3 * (total - r.sp); });
          var finished = tab.every(function (r) { return r.sp === total; });
          var pos = {};
          tab.forEach(function (r, k) { pos[r.id] = k + 1; });
          // Tabellenführung
          var leader = tab[0].id;
          if (leader !== prevLeader) ev('fuehrung', leader, prevLeader ? N(leader) + ' übernimmt die Tabellenführung von ' + N(prevLeader) + '.' : N(leader) + ' ist der erste Tabellenführer.');
          prevLeader = leader;
          if (md === half && tab.every(function (r) { return r.sp === half; })) ev('herbst', leader, N(leader) + ' ist Herbstmeister.');
          // Meister rechnerisch sicher
          if (!done.meister && (finished || tab.slice(1).every(function (r) { return max[r.id] < tab[0].pkt; }))) {
            done.meister = true;
            ev('meister', leader, N(leader) + (finished ? ' ist Meister der ' : ' ist vorzeitig Meister der ') + l.name + (l.level > 1 ? ' und steigt auf.' : '.'));
          }
          // Aufstiegsplätze sicher (ohne den Meister, der hat ein eigenes Ereignis)
          if (l.up > 1) tab.slice(0, l.up).forEach(function (r) {
            if (done.up[r.id] || (done.meister && r.id === leader)) return;
            var threats = tab.filter(function (o) { return o.id !== r.id && max[o.id] >= r.pkt; }).length;
            if (finished || threats < l.up) { done.up[r.id] = true; ev('aufstieg', r.id, N(r.id) + (finished ? ' steigt auf.' : ' steht als Aufsteiger fest.')); }
          });
          // Abstieg sicher (nur bei fester Absteigerzahl)
          if (typeof l.down === 'number' && l.down > 0) tab.slice(n - l.down).forEach(function (r) {
            if (done.down[r.id]) return;
            var safeAbove = tab.filter(function (o) { return o.id !== r.id && o.pkt > max[r.id]; }).length;
            if (finished || safeAbove >= n - l.down) { done.down[r.id] = true; ev('abstieg', r.id, N(r.id) + (finished ? ' steigt ab.' : ' steht als Absteiger fest.')); }
          });
        }
        // Kantersiege und Serien (nach Spieltag)
        var played = games.filter(function (g) { return g.hg != null; }).sort(function (a, b) { return a.md - b.md || a.i - b.i; });
        var run = {};
        played.forEach(function (g) {
          var w = g.hg > g.ag ? g.h : g.ag > g.hg ? g.a : null;
          if (Math.abs(g.hg - g.ag) >= 5) push({ comp: l.id, kind: 'kantersieg', wk: wkOf(g.md), md: g.md, at: at(g.md), id: w,
            text: 'Kantersieg: ' + N(g.h) + ' – ' + N(g.a) + ' ' + g.hg + ':' + g.ag + '.' });
          [g.h, g.a].forEach(function (id) {
            var r = run[id] = run[id] || { s: 0, x: 0 };
            if (w === id) { r.s++; r.x = 0; } else { r.s = 0; r.x++; }
            if (r.s === 5 || r.s === 10) push({ comp: l.id, kind: 'serie', wk: wkOf(g.md), md: g.md, at: at(g.md), id: id, text: N(id) + ' gewinnt zum ' + r.s + '. Mal in Folge.' });
            if (r.x === 10 || r.x === 20) push({ comp: l.id, kind: 'sieglos', wk: wkOf(g.md), md: g.md, at: at(g.md), id: id, text: N(id) + ' ist seit ' + r.x + ' Spielen ohne Sieg.' });
          });
        });
      });
      // Pokale
      FR.cupList(season).forEach(function (cup) {
        var comp = cup.key === 'dfb' ? 'dfb' : 'land', pre = cup.key === 'dfb' ? '' : cup.key + ': ';
        cup.rounds.forEach(function (r, ri) {
          r.ties.forEach(function (t) {
            var w = FR.cupWinner(t);
            if (!w) return;
            var loser = w === t.h ? t.a : t.h;
            // Sensation: Sieger hat mindestens 5.000 Ansehen weniger; Überraschung: Sieger spielt mindestens eine Liga tiefer
            var lw = FR.levelOf(season, w), ll = FR.levelOf(season, loser), rep = FR.ansehenAt(season.year);
            var sens = (rep[loser] || 0) - (rep[w] || 0) >= 5000, ueb = lw - ll >= 1;
            if ((sens || ueb) && r.name !== 'Finale') push({ comp: comp, kind: sens ? 'sensation' : 'ueberraschung', wk: cup.weeks[ri], at: r.name, id: w,
              text: pre + (sens ? 'Pokalsensation: ' : 'Pokalüberraschung: ') + N(w) + ' schlägt ' + N(loser) + ' ' + FR.cupScoreFor(t, w).replace(/\.$/, '') + '.' });
          });
          if (r.name === 'Finale' && r.ties[0]) {
            var f = r.ties[0];
            push({ comp: comp, kind: 'finale', wk: cup.weeks[ri], at: r.name, id: f.h, text: pre + 'Im Finale stehen ' + N(f.h) + ' und ' + N(f.a) + '.' });
            var champ = FR.cupWinner(f);
            if (champ) push({ comp: comp, kind: 'pokalsieg', wk: cup.weeks[ri], at: r.name, id: champ,
              text: N(champ) + ' gewinnt den ' + cup.name + ' (' + FR.cupScoreFor(f, champ) + ' gegen ' + N(champ === f.h ? f.a : f.h) + ').' });
          }
        });
      });
      // Relegation
      Object.keys(season.relegation || {}).forEach(function (target) {
        var tie = season.relegation[target], w = FR.tieWinner(tie);
        if (!w) return;
        var l1 = tie.legs[0], l2 = tie.legs[1], other = w === l1[0] ? l1[1] : l1[0];
        var x = tie.ext || {};
        var gw = (l1[0] === w ? l1[2] : l1[3]) + (l2[0] === w ? l2[2] : l2[3]), go = (l1[0] === w ? l1[3] : l1[2]) + (l2[0] === w ? l2[3] : l2[2]);
        var pens = x.ph != null ? ', ' + (l2[0] === w ? x.ph : x.pa) + ':' + (l2[0] === w ? x.pa : x.ph) + ' i.E.' : '';
        push({ comp: 'rel', kind: 'aufstieg', wk: (season.relWeeks || [0, 0])[1], at: 'Rückspiel', id: w,
          text: N(w) + ' setzt sich in der Relegation gegen ' + N(other) + ' durch (insgesamt ' + gw + ':' + go + pens + ') und steigt in die ' + FR.L[target].name + ' auf.' });
      });
      items.sort(function (a, b) { return (a.wk || 0) - (b.wk || 0) || a.i - b.i; });
      return items;
    });
  };
})(globalThis.FR = globalThis.FR || {});
