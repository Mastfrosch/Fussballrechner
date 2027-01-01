/* Fußballrechner – Saison: Tabellen, Fortschritt, Relegation, Auf- und Abstieg, Saisonwechsel, Wechsel zur 4. Bundesliga. */
(function (FR) {
  'use strict';

  FR.played = function (m) { return m[2] != null && m[3] != null; };

  // Alle Ligaspiele als Objekte (md ab 1)
  FR.leagueGames = function (season, lid) {
    var pack = season.leagues[lid];
    var out = [];
    if (!pack) return out;
    pack.days.forEach(function (day, d) {
      day.forEach(function (m, i) {
        out.push({ md: d + 1, i: i, h: m[0], a: m[1], hg: m[2], ag: m[3], wd: m[4], time: m[5], kind: m[6] || '', wk: pack.weeks ? pack.weeks[d] : d, lid: lid });
      });
    });
    return out;
  };

  function blank(id) { return { id: id, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0, ag: 0, form: [] }; }
  function book(r, gf, ga, away) {
    r.sp++; r.tg += gf; r.gt += ga; if (away) r.ag += gf;
    if (gf > ga) { r.s++; r.pkt += 3; r.form.push('S'); }
    else if (gf === ga) { r.u++; r.pkt += 1; r.form.push('U'); }
    else { r.n++; r.form.push('N'); }
  }

  // Tabelle. opts: {side:'all'|'home'|'away', from, to (Spieltage), dec: Entscheidungsspiele, ties: Liste, in die Gruppen völlig
  // gleicher Vereine geschrieben werden}. Reihenfolge wie in der Bundesliga: Punkte, Tordifferenz, Tore, direkter Vergleich (Punkte,
  // Tordifferenz), Auswärtstore im direkten Vergleich, alle Auswärtstore, Entscheidungsspiel auf neutralem Platz.
  FR.computeTable = function (teams, games, opts) {
    opts = opts || {};
    var side = opts.side || 'all', from = opts.from || 1, to = opts.to || 999;
    var rows = {};
    teams.forEach(function (id) { rows[id] = blank(id); });
    var used = [];
    games.forEach(function (g) {
      if (g.hg == null || g.ag == null || g.md < from || g.md > to) return;
      if (!rows[g.h] || !rows[g.a]) return;
      used.push(g);
      if (side !== 'away') book(rows[g.h], g.hg, g.ag, false);
      if (side !== 'home') book(rows[g.a], g.ag, g.hg, true);
    });
    var seed = {};
    teams.forEach(function (id, k) { seed[id] = k; });
    var list = teams.map(function (id) { return rows[id]; });
    list.forEach(function (r) { r.td = r.tg - r.gt; });
    var base = function (a, b) { return b.pkt - a.pkt || b.td - a.td || b.tg - a.tg; };
    list.sort(base);
    // Direkter Vergleich für Gleichstand nach Punkten, Tordifferenz und Toren
    var out = [], i = 0;
    while (i < list.length) {
      var j = i + 1;
      while (j < list.length && base(list[i], list[j]) === 0) j++;
      var group = list.slice(i, j);
      if (group.length > 1) {
        var ids = group.map(function (r) { return r.id; });
        var mini = {};
        ids.forEach(function (id) { mini[id] = blank(id); });
        used.forEach(function (g) {
          if (mini[g.h] && mini[g.a]) { book(mini[g.h], g.hg, g.ag, false); book(mini[g.a], g.ag, g.hg, true); }
        });
        var full = function (a, b) {
          var x = mini[a.id], y = mini[b.id];
          return y.pkt - x.pkt || (y.tg - y.gt) - (x.tg - x.gt) || y.ag - x.ag || b.ag - a.ag;
        };
        // bis das Entscheidungsspiel gespielt ist, gilt die Reihenfolge der Startaufstellung
        group.sort(function (a, b) { return full(a, b) || seed[a.id] - seed[b.id]; });
        if (opts.dec || opts.ties) for (var p = 0, q; p < group.length; p = q) {
          for (q = p + 1; q < group.length && full(group[p], group[q]) === 0;) q++;
          if (q - p < 2) continue;
          var same = group.slice(p, q), wins = {};
          if (opts.ties) opts.ties.push(same.map(function (r) { return r.id; }));
          same.forEach(function (r) { wins[r.id] = 0; });
          (opts.dec || []).forEach(function (t) { var w = FR.cupWinner(t); if (w && wins[t.h] != null && wins[t.a] != null) wins[w]++; });
          same.sort(function (a, b) { return wins[b.id] - wins[a.id] || seed[a.id] - seed[b.id]; });
          for (var z = p; z < q; z++) group[z] = same[z - p];
        }
      }
      out = out.concat(group);
      i = j;
    }
    out.forEach(function (r, k) { r.pl = k + 1; r.form = r.form.slice(-5); });
    return out;
  };

  FR.table = function (season, lid, opts) {
    var pack = season.leagues[lid];
    if (!pack) return [];
    if (season.status === 'closed' && !opts && FR.perm) {
      return FR.perm('tab:' + season.year + ':' + lid, function () { return FR.computeTable(pack.teams, FR.leagueGames(season, lid), { dec: FR.deciders(season, lid) }); });
    }
    return FR.computeTable(pack.teams, FR.leagueGames(season, lid), opts || { dec: FR.deciders(season, lid) });
  };

  FR.leagueCount = function (season, lid) {
    var n = 0, p = 0;
    season.leagues[lid].days.forEach(function (d) { d.forEach(function (m) { n++; if (FR.played(m)) p++; }); });
    return { played: p, total: n };
  };
  // Fertig: alle Ligaspiele gespielt und, falls nötig, das Entscheidungsspiel entschieden
  FR.leagueDone = function (season, lid) { var c = FR.leagueCount(season, lid); return c.played === c.total && FR.deciders(season, lid).every(FR.cupWinner); };

  // ---------- Entscheidungsspiel ----------
  // Sind Vereine am Saisonende in allen Kriterien gleich, spielen sie auf neutralem Platz um den besseren Platz (bei drei oder vier
  // Vereinen jeder gegen jeden). season.decider = { Liga: [{h, a, hg, ag, nv, ph, pa, d, t}] }; zählt nicht für Punkte und Tore der Tabelle.
  FR.deciders = function (season, lid) { return (season.decider && season.decider[lid]) || []; };
  FR.syncDeciders = function (season) {
    var all = {};
    FR.leaguesOf(season).forEach(function (l) {
      var c = FR.leagueCount(season, l.id), ties = [], old = FR.deciders(season, l.id), list = [];
      if (c.played !== c.total) return;
      FR.computeTable(season.leagues[l.id].teams, FR.leagueGames(season, l.id), { ties: ties });
      ties.forEach(function (g) {
        if (g.length > 4) return; // nur mit erfundenen Ergebnissen möglich: Startaufstellung
        for (var i = 0; i < g.length; i++) for (var j = i + 1; j < g.length; j++) {
          var was = old.filter(function (t) { return (t.h === g[i] && t.a === g[j]) || (t.h === g[j] && t.a === g[i]); })[0];
          list.push(was || { h: g[i], a: g[j], hg: null, ag: null, d: 'Di', t: '20:30' });
        }
      });
      if (list.length) all[l.id] = list;
    });
    if (Object.keys(all).length) season.decider = all; else delete season.decider;
  };
  FR.openDeciders = function (season) {
    return FR.leaguesOf(season).map(function (l) { return l.id; }).filter(function (lid) { return !FR.deciders(season, lid).every(FR.cupWinner); });
  };
  // Woche des Entscheidungsspiels: nach dem letzten Spieltag, vor der Relegation
  FR.deciderWeek = function (season, lid) { var w = season.leagues[lid].weeks; return (w ? w[w.length - 1] : season.leagues[lid].days.length) + 0.5; };

  // Letzter Spieltag, an dem schon gespielt wurde (für die Startansicht)
  FR.currentMatchday = function (season, lid) {
    var days = season.leagues[lid].days;
    for (var d = 0; d < days.length; d++) {
      if (days[d].some(function (m) { return !FR.played(m); })) return d + 1;
    }
    return days.length;
  };

  // ---------- Relegation ----------
  // Wie viele Vereine steigen aus den beiden Oberligen einer Regionalliga auf? k: Vereine, die aus der 4. Bundesliga kommen. Der Meister
  // jeder Oberliga ist fest dabei; kommt keiner von oben, sind es drei, und die beiden Zweiten spielen um den dritten Platz
  FR.olUps = function (k) { return Math.max(2, 3 - k); };
  // Relegationen einer Saison: {Ziel-Liga: [Liga, Liga]}, gespielt von den beiden Zweiten. Unter den Regionalligen nach dem jetzigen
  // Stand der 4. Bundesliga; er steht fest, wenn sie fertig ist
  FR.relOf = function (season) {
    var out = {}, R = FR.RELEGATION;
    if (!season.leagues.BL4) return season.umbau ? out : { L4NO: R.L4NO, L4SW: R.L4SW };
    if (FR.olsOf(season) !== FR.OLS) return out;
    var down = FR.table(season, 'BL4').slice(-4).map(function (x) { return FR.rgOfTeam(x.id); });
    FR.RGS.forEach(function (rg) { if (FR.olUps(down.filter(function (x) { return x === rg; }).length) % 2) out[rg] = R[rg]; });
    return out;
  };
  // Angesetzte Duelle, die gelten: [[Ziel-Liga, Duell]]. Ändert sich nachträglich, wer absteigt, kann eins überflüssig werden
  FR.relTies = function (season) {
    var keys = Object.keys(season.relegation || {}), R = keys.length ? FR.relOf(season) : {};
    return keys.filter(function (t) { return R[t]; }).map(function (t) { return [t, season.relegation[t]]; });
  };
  // Ein Duell: legs = [[h,a,hg,ag,wochentag,zeit,art],[...]]. Das Rückspiel ist das Endergebnis (nach Verlängerung,
  // wenn ext.nv). Steht es insgesamt unentschieden (Auswärtstore zählen nicht), entscheidet das Elfmeterschießen ext.ph/ext.pa.
  FR.tieWinner = function (tie) {
    if (!tie || !tie.legs || tie.legs.length < 2) return null;
    var l1 = tie.legs[0], l2 = tie.legs[1];
    if (!FR.played(l1) || !FR.played(l2)) return null;
    var a = l1[0], b = l1[1];
    var ga = l1[2] + l2[3], gb = l1[3] + l2[2];
    if (ga !== gb) return ga > gb ? a : b;
    var x = tie.ext || {};
    if (x.ph != null && x.pa != null && x.ph !== x.pa) return x.ph > x.pa ? l2[0] : l2[1];
    return null;
  };
  FR.tieNeedsExtra = function (tie) {
    var l1 = tie.legs[0], l2 = tie.legs[1];
    if (!FR.played(l1) || !FR.played(l2)) return false;
    return l1[2] + l2[3] === l1[3] + l2[2];
  };

  // Relegation anlegen bzw. auffrischen, sobald beide Ligen fertig sind (bei den Oberligen auch die 4. Bundesliga).
  FR.syncRelegation = function (season) {
    FR.syncDeciders(season);
    season.relegation = season.relegation || {};
    var REL = FR.relOf(season);
    Object.keys(season.relegation).forEach(function (t) { if (!REL[t] && !season.relegation[t].legs.some(FR.played)) delete season.relegation[t]; });
    Object.keys(REL).forEach(function (target) {
      var pair = REL[target];
      var ready = pair.concat(season.leagues.BL4 ? ['BL4'] : []).every(function (lid) { return FR.leagueDone(season, lid); });
      var cur = season.relegation[target];
      if (!ready) {
        if (cur && !cur.legs.some(FR.played)) delete season.relegation[target];
        return;
      }
      var a = FR.table(season, pair[0])[1].id, b = FR.table(season, pair[1])[1].id;
      if (cur && cur.a === a && cur.b === b) return;
      if (cur && cur.legs.some(FR.played)) { cur.stale = true; return; }
      // Hinspiel beim Zweiten der kleineren Ansehenssumme? Einfach: Losentscheid mit festem Startwert
      var flip = FR.rng(FR.seedOf(target + season.year))() < 0.5;
      var h = flip ? b : a, g = flip ? a : b;
      season.relegation[target] = { a: a, b: b, legs: [
        [h, g, null, null, 'Mi', '19:00', 'top'],
        [g, h, null, null, 'So', '15:00', 'top']
      ], ext: {} };
    });
  };
  FR.relegationDone = function (season) {
    return Object.keys(FR.relOf(season)).every(function (t) {
      var r = season.relegation && season.relegation[t];
      return r && FR.tieWinner(r) && !r.stale;
    });
  };

  // ---------- Fortschritt ----------
  FR.progress = function (season) {
    var leagues = 0, leaguesTotal = 0;
    FR.leaguesOf(season).forEach(function (l) { var c = FR.leagueCount(season, l.id); leagues += c.played; leaguesTotal += c.total; });
    var cups = FR.cupProgress ? FR.cupProgress(season) : { played: 0, total: 0, done: true };
    var allLeagues = leagues === leaguesTotal && !FR.openDeciders(season).length;
    var rel = allLeagues && FR.relegationDone(season);
    return { leagues: leagues, leaguesTotal: leaguesTotal, cups: cups, relegation: rel,
      done: allLeagues && rel && cups.done };
  };

  // ---------- Auf- und Abstieg ----------
  FR.poolOf = function (season) {
    var inLeague = {};
    FR.leaguesOf(season).forEach(function (l) { season.leagues[l.id].teams.forEach(function (id) { inLeague[id] = l.id; }); });
    return FR.TEAM_LIST.filter(function (t) { return !inLeague[t.id]; }).map(function (t) { return t.id; });
  };
  FR.leagueOf = function (season, id) {
    for (var i = 0, L = FR.leaguesOf(season); i < L.length; i++) {
      if (season.leagues[L[i].id].teams.indexOf(id) >= 0) return L[i].id;
    }
    return null;
  };
  FR.levelOf = function (season, id) { var l = FR.leagueOf(season, id); return l ? FR.L[l].level : FR.amLevel(season); };

  function rgForHalf(id, half) {
    var rg = FR.rgOfTeam(id);
    if (rg && FR.L[rg].half === half) return rg;
    return half === 'NO' ? 'RGN' : 'RGW';
  }

  // Plan für den Wechsel in die nächste Saison. Setzt fertige Tabellen voraus.
  FR.transitionPlan = function (season) {
    if (season.status === 'closed' && FR.perm) return FR.perm('plan:' + season.year, function () { return buildPlan(season); });
    var plan = buildPlan(season);
    if (plan.complete && !FR.picksBalanced(season, plan)) { plan.complete = false; plan.unbalanced = true; }
    return plan;
  };
  // moves: Auf- und Absteiger; next: Vereine je Liga der nächsten Saison; need: Plätze für Amateurvereine je Oberliga (früher
  // je Regionalliga); k: Vereine, die von oben in jede Regionalliga kommen; rgDown: Absteiger je Regional- und Oberliga;
  // olUp: Aufsteiger je Oberliga; direct: Amateurvereine, die beim Start der Oberligen gleich in die Regionalliga kommen; ols: Oberligen der
  // nächsten Saison, toOl: gibt es dann welche;
  // start: Startplätze in der 4. Bundesliga am Ende der Übergangssaison ([{id, from, pl}], weder Auf- noch Abstieg)
  // Oberligen der nächsten Saison, [] wenn es keine gibt. Ist sie schon angelegt, zählt ihre Form. Eine Saison mit den früheren vier
  // Oberligen wird nach deren Regeln abgeschlossen, danach teilt FR.splitOls sie auf
  FR.olNext = function (season) {
    var l = FR.state ? FR.state.seasons : [], nx = l[l.indexOf(season) + 1];
    if (!season.leagues.BL4 && !season.umbau) return [];
    if (FR.olsOf(season) === FR.OLS14) return FR.OLS14;
    return l.indexOf(season) >= 0 && nx ? FR.olsOf(nx) : FR.OLS;
  };
  function buildPlan(season) {
    var t = {}, neu = !!season.leagues.BL4, umbau = !neu && !!season.umbau, ols = FR.olNext(season), toOl = ols.length > 0;
    FR.leaguesOf(season).forEach(function (l) { t[l.id] = FR.table(season, l.id).map(function (r) { return r.id; }); });
    var moves = [], next = {}, start = [];
    FR.leaguesOf(season).forEach(function (l) { next[l.id] = t[l.id].slice(); });
    if (umbau) next.BL4 = [];
    ols.forEach(function (o) { next[o] = next[o] || []; });
    function shift(id, from, to) { next[from].splice(next[from].indexOf(id), 1); if (to) next[to].push(id); }
    function move(id, from, to, type, via) {
      shift(id, from, to);
      moves.push({ id: id, from: from, to: to || 'AM', type: type, pl: t[from].indexOf(id) + 1, via: via || '' });
    }
    var down = function (lid, n) { return t[lid].slice(-n); };
    var top = function (lid, n) { return t[lid].slice(0, n); };
    var need = {}, k = { RGN: 0, RGNO: 0, RGW: 0, RGS: 0 }, rgDown = {}, olUp = {}, direct = {};
    var toRg = function (id, from, rg, via) { k[rg]++; move(id, from, rg, 'down', via); };
    // Absteiger: die letzten n, in die Oberliga darunter oder in die Amateurligen
    var rgOut = function (lid, n, to) {
      rgDown[lid] = n;
      if (!n) return;
      down(lid, n).forEach(function (id) { if (next[lid].indexOf(id) >= 0) move(id, lid, to || null, 'down', to ? '' : FR.amName(id)); });
    };
    // Regionalligen und Oberligen seit der 4. Bundesliga. k Vereine kommen von oben, der Meister steigt auf
    var below = function () { FR.RGS.forEach(ols === FR.OLS ? twoOls : ols.length ? oneOl : noOl); };
    // Zwei Oberligen je Regionalliga. Jede hat einen festen Aufsteiger und einen festen Absteiger, der Rest hängt davon ab, wie viele von
    // oben kommen: Kommt keiner aus der 4. Bundesliga, steigen drei auf (der dritte nach einer Relegation der Zweiten), sonst zwei. Aus der
    // Regionalliga steigen so viele ab, dass es wieder 16 sind (2, 2, 3, 4 oder 5), jeder in die Oberliga seines Bundeslands. Von dort
    // steigen so viele ab, wie mehr kommen als aufsteigen und dazu einer, der einem Amateurverein Platz macht
    var twoOls = function (lid) {
      var pair = FR.olsUnder(lid), n = t[lid].length, size = FR.L[lid].size, c = {}, d, u;
      move(t[lid][0], lid, 'BL4', 'up');
      pair.forEach(function (o) { c[o] = 0; });
      var fall = function () { rgDown[lid] = d; if (d) down(lid, d).forEach(function (id) { var o = FR.olOfTeam(id); c[o]++; move(id, lid, o, 'down'); }); };
      if (!t[pair[0]]) {
        // die Oberligen entstehen erst: mit den Absteigern der Regionalliga (alle, die zu viel sind) und Amateurvereinen. Kommt
        // niemand von oben, fehlt in der Regionalliga ein Verein: der Amateurverein mit dem meisten Ansehen beginnt gleich dort
        d = Math.max(0, n - 1 + k[lid] - size); fall();
        pair.forEach(function (o) { need[o] = FR.L[o].size - c[o]; });
        var free = size - (n - 1 + k[lid] - d);
        if (free) { var first = startsIn(pair, c); direct[first] = free; need[first] += free; }
        return;
      }
      u = FR.olUps(k[lid]); d = k[lid] + u - 1; fall();
      var tie = u % 2 && season.relegation && season.relegation[lid], w = tie && !tie.stale ? FR.tieWinner(tie) : null, sure = Math.floor(u / 2);
      pair.forEach(function (o) {
        top(o, sure).forEach(function (id) { move(id, o, lid, 'up'); });
        olUp[o] = sure;
        if (w && t[o].indexOf(w) >= sure) { olUp[o]++; move(w, o, lid, 'up', 'Relegation'); }
        var out = Math.max(1, c[o] + 1 - olUp[o]);
        need[o] = out + olUp[o] - c[o];
        rgOut(o, out);
      });
    };
    // Aus welcher der beiden Oberligen kommt der Amateurverein, der gleich in der Regionalliga beginnt? Nachträglich: wo einer mehr gewählt ist
    var startsIn = function (pair, c) {
      var full = pair.filter(function (o) { return ((season.picks || {})[o] || []).length > FR.L[o].size - c[o]; })[0];
      if (season.status === 'closed' && full) return full;
      var rep = FR.ansehenAt(season.year), best = {};
      FR.poolOf(season).forEach(function (id) { var o = FR.olOfTeam(id); best[o] = Math.max(best[o] || 0, rep[id] || 0); });
      return best[pair[1]] > best[pair[0]] ? pair[1] : pair[0];
    };
    // Wechsel vom 30.12.2026 in Regionalligen mit 18 Vereinen ohne Oberligen
    var noOl = function (lid) {
      var n = t[lid].length, d = Math.min(4, Math.max(2, umbau ? k[lid] - 2 : k[lid] + 1));
      move(t[lid][0], lid, 'BL4', 'up');
      need[lid] = 18 - (n - 1 + k[lid] - d);
      rgOut(lid, d);
    };
    // Frühere Form mit einer Oberliga je Regionalliga (14 Vereine): so viele Absteiger, wie von oben kommen, mindestens 2; aus der Oberliga
    // steigen dann 3, 2, 1, 1 oder 1 Vereine auf und gleich viele ab, und gleich viele Amateurvereine rücken nach
    var oneOl = function (lid) {
      var o = FR.olOf(lid), n = t[lid].length, d;
      move(t[lid][0], lid, 'BL4', 'up');
      if (!t[o]) {
        d = Math.max(0, n - 1 + k[lid] - FR.L[lid].size);
        direct[o] = FR.L[lid].size - (n - 1 + k[lid] - d);
        need[o] = FR.L[o].size - d + direct[o];
        return rgOut(lid, d, o);
      }
      d = Math.max(2, k[lid]);
      olUp[o] = need[o] = d - k[lid] + 1;
      rgOut(lid, d, o);
      top(o, olUp[o]).forEach(function (id) { move(id, o, lid, 'up'); });
      rgOut(o, d);
    };
    // feste Wechsel oben
    down('BL', 3).forEach(function (id) { move(id, 'BL', 'BL2', 'down'); });
    top('BL2', 3).forEach(function (id) { move(id, 'BL2', 'BL', 'up'); });
    down('BL2', 3).forEach(function (id) { move(id, 'BL2', 'BL3', 'down'); });
    top('BL3', 3).forEach(function (id) { move(id, 'BL3', 'BL2', 'up'); });
    if (neu) {
      // 4. Bundesliga: 4 hoch, 4 runter in die Regionalliga ihrer Region
      down('BL3', FR.tausch(season)).forEach(function (id) { move(id, 'BL3', 'BL4', 'down'); });
      top('BL4', FR.tausch(season)).forEach(function (id) { move(id, 'BL4', 'BL3', 'up'); });
      down('BL4', 4).forEach(function (id) { toRg(id, 'BL4', FR.rgOfTeam(id)); });
      below();
    } else if (umbau) {
      // Übergangssaison: die 4. Bundesliga entsteht aus den vier Absteigern der 3. Bundesliga, Platz 3–8 beider 4. Ligen und
      // den vier Regionalliga-Meistern. Platz 9–18 geht in die Regionalliga ihrer Region. Von dort steigen so viele in die neue
      // Oberliga ab, wie von oben kommen (einer weniger, weil der Meister aufsteigt); den Rest der Oberliga füllen Amateurvereine
      down('BL3', 4).forEach(function (id) { move(id, 'BL3', 'BL4', 'down'); });
      ['L4NO', 'L4SW'].forEach(function (lid) {
        top(lid, 2).forEach(function (id) { move(id, lid, 'BL3', 'up'); });
        t[lid].slice(2, 8).forEach(function (id, i) { shift(id, lid, 'BL4'); start.push({ id: id, from: lid, pl: i + 3 }); });
        // nur beim Wechsel vom 30.12.2026 ohne Oberligen: höchstens 6 in dieselbe Regionalliga, die übrigen in die Nachbarregion
        var cap = toOl ? 99 : 6, out = t[lid].slice(8), rgs = FR.RGS.filter(function (r) { return FR.L[r].half === FR.L[lid].half; }), to = {}, away = {};
        out.forEach(function (id) { to[id] = rgForHalf(id, FR.L[lid].half); });
        rgs.forEach(function (r, i) {
          var other = rgs[1 - i], list = out.filter(function (id) { return to[id] === r; });
          var way = function (id) { return t[other].reduce(function (n, x) { return n + (FR.km(id, x) || 0); }, 0); };
          list.sort(function (x, y) { return way(x) - way(y); }).slice(0, Math.max(0, list.length - cap)).forEach(function (id) { to[id] = other; away[id] = 1; });
        });
        out.forEach(function (id) { toRg(id, lid, to[id], away[id] ? 'Nachbarregion' : ''); });
        delete next[lid];
      });
      below();
    } else {
      var fromBL3 = { NO: 0, SW: 0 };
      down('BL3', 4).forEach(function (id) {
        var half = FR.halfOfTeam(id) || 'SW';
        fromBL3[half]++;
        move(id, 'BL3', half === 'NO' ? 'L4NO' : 'L4SW', 'down');
      });
      // 4. Ligen
      ['L4NO', 'L4SW'].forEach(function (lid) {
        var half = FR.L[lid].half;
        top(lid, 2).forEach(function (id) { move(id, lid, 'BL3', 'up'); });
        down(lid, fromBL3[half] + 1).forEach(function (id) { toRg(id, lid, rgForHalf(id, half)); });
      });
      // Regionalligen: Meister direkt, Relegationssieger
      var ups = { RGN: 1, RGNO: 1, RGW: 1, RGS: 1 };
      FR.RGS.forEach(function (lid) { move(t[lid][0], lid, FR.L[lid].half === 'NO' ? 'L4NO' : 'L4SW', 'up'); });
      ['L4NO', 'L4SW'].forEach(function (target) {
        var tie = season.relegation && season.relegation[target];
        var w = tie && FR.tieWinner(tie);
        if (!w) return;
        var from = FR.RELEGATION[target].filter(function (lid) { return t[lid].indexOf(w) >= 0; })[0];
        if (!from) return;
        ups[from]++;
        move(w, from, target, 'up', 'Relegation');
      });
      FR.RGS.forEach(function (lid) {
        var u = ups[lid], d = Math.max(2, u + k[lid] - 1);
        need[lid] = u + d - k[lid];
        rgOut(lid, d);
      });
    }
    // Aufgelöste Vereine gehen zur neuen Saison in ihrem Nachfolger auf: er übernimmt den Ligaplatz. Haben beide einen, bleibt
    // der höhere; auf den freien rückt der beste Absteiger dieser Liga zurück (und so weiter nach unten)
    FR.mergeDue(season).forEach(function (old) {
      var heir = FR.MERGED[old], where = function (id) { return Object.keys(next).filter(function (l) { return next[l].indexOf(id) >= 0; })[0]; };
      var lo = where(old), lh = where(heir);
      if (!lo) return;
      if (!lh) { next[lo][next[lo].indexOf(old)] = heir; return; }
      var free = FR.L[lo].level < FR.L[lh].level ? lh : lo;
      next[lh].splice(next[lh].indexOf(heir), 1);
      next[lo].splice(next[lo].indexOf(old), 1);
      next[free === lo ? lh : lo].push(heir);
      while (free) {
        var back = moves.filter(function (m) { return m.from === free && m.type === 'down' && m.id !== old && m.id !== heir; }).sort(function (a, b) { return a.pl - b.pl; })[0];
        if (!back) { if (need[free] != null) need[free]++; break; } // neue Oberliga: ein Amateurverein mehr
        moves.splice(moves.indexOf(back), 1);
        next[free].push(back.id);
        free = back.to === 'AM' ? null : back.to;
        if (free) next[free].splice(next[free].indexOf(back.id), 1);
      }
    });
    // Amateur-Aufsteiger aus der Auswahl
    var picks = season.picks || {};
    var ok = true;
    Object.keys(need).forEach(function (lid) {
      var list = (picks[lid] || []).filter(function (id) { return FR.TEAMS[id]; });
      if (list.length !== need[lid]) { ok = false; return; }
      var rep = direct[lid] ? FR.ansehenAt(season.year) : null;
      if (rep) list.sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
      list.forEach(function (id, i) {
        var to = i < direct[lid] ? FR.L[lid].rg : lid;
        next[to].push(id);
        moves.push({ id: id, from: 'AM', to: to, type: 'up', pl: null, via: FR.amName(id) });
      });
    });
    return { moves: moves, next: next, need: need, complete: ok, k: k, rgDown: rgDown, olUp: olUp, direct: direct, start: start, toOl: toOl, ols: ols };
  }

  // Amateur-Kandidaten für eine Ober- bzw. Regionalliga: Sammelbecken der Bundesländer dieser Region
  FR.amateurCandidates = function (season, rg, plan) {
    plan = plan || FR.transitionPlan(season);
    var relegated = plan.moves.filter(function (m) { return m.to === 'AM'; }).map(function (m) { return m.id; });
    var states = FR.L[rg].states, no = {};
    // wer aufgelöst wird, steigt nicht mehr auf; steht er in einer Liga, bekommt der Nachfolger diesen Platz
    FR.mergeDue(season).forEach(function (old) { no[old] = 1; if (FR.leagueOf(season, old)) no[FR.MERGED[old]] = 1; });
    return FR.poolOf(season).filter(function (id) {
      return !no[id] && states.indexOf(FR.team(id).bl) >= 0 && relegated.indexOf(id) < 0;
    });
  };

  // Verteilung der Aufsteiger auf die Bundesländer einer Region, so gleichmäßig wie möglich: 3 Plätze bei 5 Ländern
  // = je Land höchstens 1; 5 Plätze bei 2 Ländern = 3 und 2. max: höchstens so viele je Land; extra: so viele Länder
  // dürfen auf max kommen, die übrigen einen weniger. Hat ein Land zu wenige Kandidaten, geht sein Platz an die anderen.
  // Seit dem 01.01.2027 gilt das nur noch für die einmalige Auswahl bei der Umstellung auf acht Oberligen (plan.fixed). Im
  // Saisonabschluss wählt der Nutzer frei (rule.free): beliebig viele aus einem Bundesland der Liga, solange Plätze da sind
  FR.pickRule = function (season, rg, plan) {
    plan = plan || FR.transitionPlan(season);
    var rule = FR.spreadRule(plan.need[rg], FR.L[rg].states, FR.amateurCandidates(season, rg, plan));
    if (!plan.fixed) { rule.free = true; rule.ok = function (list) { return list.length <= rule.need; }; }
    return rule;
  };
  FR.spreadRule = function (need, states, cands) {
    var cap = {}, max = 0, sum;
    states.forEach(function (st) { cap[st] = 0; });
    cands.forEach(function (id) { cap[FR.team(id).bl]++; });
    var filled = function (n) { return states.reduce(function (x, st) { return x + Math.min(cap[st], n); }, 0); };
    do { max++; sum = filled(max); } while (sum < need && filled(max + 1) > sum);
    var rule = { need: need, max: max, extra: need - filled(max - 1), cap: cap, states: states };
    // Ist diese Auswahl (auch eine unvollständige) erlaubt?
    rule.ok = function (list) {
      var n = {}, full = 0;
      list.forEach(function (id) { var st = FR.team(id).bl; n[st] = (n[st] || 0) + 1; });
      return list.length <= need && Object.keys(n).every(function (st) {
        if (n[st] === max) full++;
        return n[st] <= max;
      }) && full <= rule.extra;
    };
    return rule;
  };
  FR.picksBalanced = function (season, plan) {
    return Object.keys(plan.need).every(function (rg) { return FR.pickRule(season, rg, plan).ok((season.picks || {})[rg] || []); });
  };

  // ---------- Saison anlegen ----------
  // Startaufstellung und Spielplan einer Liga, ihre Vereine stehen schon in season.leagues
  function setUp(season, lid, tags, rep, cal) {
    var teams = FR.startOrder(lid, season.leagues[lid].teams, tags, rep);
    season.leagues[lid] = { teams: teams };
    // der Meister eröffnet die Saison mit einem Heimspiel (am Freitag, siehe Terminierung)
    var champ = FR.openerClub ? FR.openerClub(season, lid, tags) : null;
    season.leagues[lid] = { teams: teams, weeks: cal.leagues[lid], days: FR.buildLeagueSchedule(lid, teams, season.year, season.salt, champ), fixed: 0, bl: 2 };
  }
  // Aus vier Oberligen mit 14 Vereinen werden acht mit 12: Jeder Verein kommt in die Oberliga seines Bundeslands (sind es dort zu viele,
  // bleiben die mit dem meisten Ansehen), den Rest füllen Amateurvereine nach Ansehen, gleichmäßig auf die Bundesländer verteilt wie
  // sonst im Saisonabschluss, oder die, die der Nutzer gewählt hat (picks: {Oberliga: Vereine}). comp: {Liga: Vereine}
  FR.splitOls = function (comp, year, picks) {
    var out = {}, rep = FR.ansehenAt(year), used = {}, best = function (a, b) { return (rep[b] || 0) - (rep[a] || 0); };
    FR.OLS.forEach(function (o) { out[o] = []; });
    FR.OLS14.forEach(function (l) { comp[l].forEach(function (id) { out[FR.olOfTeam(id)].push(id); }); });
    FR.OLS.forEach(function (o) { out[o] = out[o].sort(best).slice(0, FR.L[o].size); });
    Object.keys(comp).forEach(function (l) { if (FR.OLS14.indexOf(l) < 0) out[l] = comp[l]; });
    Object.keys(out).forEach(function (l) { out[l].forEach(function (id) { used[id] = 1; }); });
    FR.OLS.forEach(function (o) {
      var cands = FR.TEAM_LIST.filter(function (x) { return !used[x.id] && FR.STATE_OL[x.bl] === o; }).map(function (x) { return x.id; }).sort(best);
      var rule = FR.spreadRule(FR.L[o].size - out[o].length, FR.L[o].states, cands), add = ((picks || {})[o] || []).filter(function (id) { return cands.indexOf(id) >= 0; }).slice(0, rule.need);
      if (add.length < rule.need) cands.forEach(function (id) { if (add.length < rule.need && rule.ok(add.concat(id))) add.push(id); });
      out[o] = out[o].concat(add);
    });
    return out;
  };
  // Die laufende Saison auf acht Oberligen umstellen, solange in den vier bisherigen noch nichts eingetragen ist (01.01.2027). Die neuen
  // Amateurvereine wählt der Nutzer vorher selbst (Seite #/oberligen, gespeichert in season.picks; was fehlt, füllt das Ansehen). Alles andere
  // bleibt: Ligen darüber, Pokale, Ansehen. Auch die Auswahl der Amateurvereine aus der Saison davor wird auf die neuen Oberligen verteilt,
  // damit Aufstieg und Herkunft stimmen
  FR.olsDue = function (state) {
    var s = FR.current(state);
    return !!s && s.status !== 'closed' && FR.olsOf(s) === FR.OLS14 &&
      !FR.OLS14.some(function (l) { return s.leagues[l].days.some(function (d) { return d.some(function (m) { return m[2] != null || m[3] != null; }); }); });
  };
  // Die Fassung vom 01.01.2027, 20:29 Uhr hat beim Öffnen von selbst umgestellt, ohne Auswahl (olsWahl fehlt). Solange in den acht
  // Oberligen nichts eingetragen ist, kommen die bisherigen aus der Sicherung davor zurück; alles andere bleibt auf dem jetzigen Stand
  FR.olsAuto = function (state) {
    var s = FR.current(state), prev = state.seasons[state.seasons.length - 2];
    return !!(s && prev && s.status !== 'closed' && !s.olsWahl && FR.olsOf(s) === FR.OLS && !FR.olsOf(prev).length &&
      !FR.OLS.some(function (l) { return s.leagues[l].days.some(function (d) { return d.some(function (m) { return m[2] != null || m[3] != null; }); }); }));
  };
  FR.olsBack = function (state, old) {
    var s = FR.current(state), b = FR.current(old), n = state.seasons.length;
    if (!FR.olsAuto(state) || !b || b.year !== s.year || b.salt !== s.salt || !FR.olsDue(old)) return false;
    FR.OLS.forEach(function (l) { delete s.leagues[l]; });
    FR.OLS14.forEach(function (l) { s.leagues[l] = b.leagues[l]; });
    state.seasons[n - 2].picks = old.seasons[n - 2].picks;
    s.relWeeks = b.relWeeks; s.picks = {}; s.relegation = {};
    FR.invalidateAll();
    return true;
  };
  // Auswahl der Amateurvereine dafür, in der Form des Plans für den Saisonwechsel. fixed: wer in jeder neuen Oberliga schon feststeht
  FR.olsPlan = function (state) {
    var s = FR.current(state), rep = FR.ansehenAt(s.year), fixed = {}, need = {};
    FR.OLS.forEach(function (o) {
      fixed[o] = [].concat.apply([], FR.OLS14.map(function (l) { return s.leagues[l].teams; })).filter(function (id) { return FR.olOfTeam(id) === o; })
        .sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); }).slice(0, FR.L[o].size);
      need[o] = FR.L[o].size - fixed[o].length;
    });
    return { ols: FR.OLS, toOl: true, direct: {}, moves: [], need: need, fixed: fixed };
  };
  FR.newOls = function (state) {
    var s = FR.current(state), prev = state.seasons[state.seasons.length - 2] || null, comp = {};
    if (!FR.olsDue(state)) return false;
    FR.leaguesOf(s).forEach(function (l) { comp[l.id] = s.leagues[l.id].teams; });
    comp = FR.splitOls(comp, s.year, s.picks);
    FR.OLS14.forEach(function (l) { delete s.leagues[l]; });
    FR.OLS.forEach(function (o) { s.leagues[o] = { teams: comp[o] }; });
    if (prev && !FR.olsOf(prev).length) {
      prev.picks = {};
      FR.OLS.forEach(function (o) { prev.picks[o] = []; });
      FR.OLS.concat(FR.RGS).forEach(function (l) { s.leagues[l].teams.forEach(function (id) { if (!FR.leagueOf(prev, id)) prev.picks[FR.olOfTeam(id)].push(id); }); });
    }
    FR.invalidateAll();
    var cal = FR.buildCalendar(FR.LEAGUES_NEW, true), tags = FR.seasonTags(s, prev), rep = FR.ansehenAt(s.year), fin = s.weeks.length - 1;
    FR.OLS.forEach(function (o) { setUp(s, o, tags, rep, cal); });
    s.relWeeks = [fin - 0.6, fin - 0.4]; // zwischen DFL-Pokalfinale und Pokalfinals, ohne die Wochen der Pokale zu verschieben
    s.picks = {};
    FR.invalidateAll();
    return true;
  };
  FR.createSeason = function (y, compositions, prev) {
    var rep = FR.ansehenAt ? FR.ansehenAt(y) : {};
    // Form der Ligen: Folgt auf eine Saison der früheren Form noch eine, ist das die Übergangssaison; danach kommt die
    // jetzige Form mit der 4. Bundesliga. Neue Fußballwelten beginnen gleich in der jetzigen Form
    var L = FR.leaguesOf(compositions), umbau = !compositions.BL4 && !!prev;
    var cal = FR.buildCalendar(L, (!compositions.BL4 && !umbau) || FR.olsOf(compositions) === FR.OLS);
    // salt: Zufallszahl je Saison, damit nicht jede Fußballwelt denselben Spielplan und dieselben Auslosungen bekommt
    var season = { year: y, name: FR.seasonName(y), status: 'running', startOrder: FR.START_ORDER, cupRules: FR.CUP_RULES, weeks: cal.weeks, relWeeks: cal.rel,
      salt: String(Math.floor(Math.random() * 1e9)),
      leagues: {}, relegation: {}, picks: {}, cups: {} };
    if (umbau) season.umbau = true;
    // Startaufstellung: Europapokal bzw. Absteiger oben, Aufsteiger unten, dazwischen nach Ansehen
    L.forEach(function (l) { season.leagues[l.id] = { teams: compositions[l.id].slice() }; });
    var tags = FR.seasonTags ? FR.seasonTags(season, prev || null) : {};
    L.forEach(function (l) { setUp(season, l.id, tags, rep, cal); });
    if (FR.setupCups) FR.setupCups(season, prev, rep, cal);
    return season;
  };

  FR.nextSeason = function (state) {
    var cur = FR.current(state);
    var plan = FR.transitionPlan(cur);
    if (!FR.progress(cur).done || !plan.complete) return null;
    FR.leaguesOf(plan.next).forEach(function (l) {
      if (plan.next[l.id].length !== l.size) throw new Error('Ligagröße ' + l.id + ' ' + plan.next[l.id].length);
    });
    var due = FR.mergeDue(cur);
    cur.status = 'closed';
    if (due.length) {
      state.gone = state.gone || {};
      due.forEach(function (id) { state.gone[id] = cur.year + 1; });
      FR.refreshTeams();
    }
    FR.invalidateAll(!due.length);
    var next = FR.olsOf(plan.next) === FR.OLS14 ? FR.splitOls(plan.next, cur.year + 1) : plan.next;
    var season = FR.createSeason(cur.year + 1, next, cur);
    state.seasons.push(season);
    FR.invalidate();
    return season;
  };

  // Saisonwechsel zurücknehmen: geht, solange in der neuen Saison noch nichts eingetragen oder ausgelost ist
  FR.canUndoSeason = function (state) {
    if (!state || state.seasons.length < 2) return false;
    var s = FR.current(state);
    if (FR.leaguesOf(s).some(function (l) { return s.leagues[l.id].days.some(function (d) { return d.some(FR.played); }); })) return false;
    if (FR.cupList(s).some(function (c) { return c.rounds.length > 1 || c.rounds.some(function (r) { return r.ties.some(function (t) { return t.hg != null; }); }); })) return false;
    return !Object.keys(s.relegation || {}).length;
  };
  FR.undoSeason = function (state) {
    if (!FR.canUndoSeason(state)) return null;
    state.seasons.pop();
    var prev = FR.current(state);
    prev.status = 'running';
    delete prev.tausch; // für die wieder laufende Saison gilt die jetzige Zahl der Auf- und Absteiger
    Object.keys(state.gone || {}).forEach(function (id) { if (state.gone[id] > prev.year) delete state.gone[id]; });
    FR.refreshTeams();
    FR.invalidateAll();
    prev.status = FR.progress(prev).done ? 'done' : 'running';
    FR.invalidate();
    return prev;
  };

  FR.current = function (state) { return state.seasons[state.seasons.length - 1]; };
})(globalThis.FR = globalThis.FR || {});
