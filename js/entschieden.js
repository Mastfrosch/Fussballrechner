/* Fußballrechner – Was steht rechnerisch schon fest? Meister, Europapokal (mit DFB-Pokal), Aufstieg, DFL-Pokal und Abstieg je Liga, dazu seit
   welchem Spieltag. Gerechnet wird exakt: ein Platz ist erst sicher, wenn es keine Möglichkeit mehr gibt, wie die offenen
   Spiele ausgehen könnten und er noch verloren geht. Dabei zählt, dass die Konkurrenten auch noch gegeneinander spielen.
   Punktgleichheit gilt als offen, solange noch jemand spielt (die Tordifferenz kann sich beliebig ändern). */
(function (FR) {
  'use strict';
  var MAX_TRY = 3000, MAX_NODES = 20000; // wird es mehr, gilt der Platz vorsichtshalber als noch offen

  // Stand nach Spieltag md (Ergebnisse späterer Spieltage zählen nicht). games: [{h, a, hg, ag, md}]; dec: Entscheidungsspiele
  FR.tableLock = function (teams, games, md, dec) {
    var N = teams.length, ix = {}, P = [], L = [], V = [], R = [], pos = [], i, j;
    teams.forEach(function (id, k) { ix[id] = k; });
    for (i = 0; i < N; i++) { P[i] = 0; L[i] = 0; V[i] = []; for (j = 0; j < N; j++) V[i][j] = 0; }
    FR.computeTable(teams, games, { to: md, dec: dec }).forEach(function (r) { var k = ix[r.id]; P[k] = r.pkt; R[k] = r; pos[k] = r.pl; });
    games.forEach(function (g) {
      if (g.hg != null && g.ag != null && g.md <= md) return;
      var h = ix[g.h], a = ix[g.a];
      L[h]++; L[a]++; V[h][a]++; V[a][h]++;
    });
    // beide sind fertig: Ist y vor x? 1 ja, 0 nein, 0.5 noch offen (in allem gleich, Entscheidungsspiel fehlt)
    var before = function (y, x) {
      var a = R[y], b = R[x];
      if (a.pkt === b.pkt && a.td === b.td && a.tg === b.tg) {
        var d = (dec || []).filter(function (t) { return (ix[t.h] === y && ix[t.a] === x) || (ix[t.h] === x && ix[t.a] === y); })[0];
        if (d ? !FR.cupWinner(d) : L.some(function (n) { return n > 0; })) return 0.5;
      }
      return pos[y] < pos[x] ? 1 : 0;
    };
    // Lassen sich die Spiele der Gruppe untereinander so verteilen, dass es für alle reicht?
    // want > 0: jeder holt mindestens lim[i] Punkte; want < 0: jeder holt höchstens lim[i]
    // Jedes Spiel sind zwei Hälften: Sieg = beide (3 Punkte), Unentschieden = jeder eine (1 Punkt). Zuerst werden nur die Hälften verteilt
    // (Flussproblem): Geht schon das nicht, geht es gar nicht. Geht es, passen aber die Punkte noch nicht, wird ein strittiges Spiel der
    // Reihe nach auf seine drei Ausgänge festgelegt und neu verteilt
    var spread = function (S, lim, want) {
      var K = S.length, g = [], of = S.map(function () { return []; }), nodes = 0, a, b, c;
      for (a = 0; a < K; a++) for (b = a + 1; b < K; b++) for (c = 0; c < V[S[a]][S[b]]; c++) { of[a].push(g.length); of[b].push(g.length); g.push({ t: [a, b], x: [0, 0], on: true }); }
      var side = function (e, i) { return g[e].t[0] === i ? 0 : 1; };
      var go = function () {
        var goal = [], load = [], i, e, m, k, ok = true;
        for (i = 0; i < K; i++) {
          for (m = 0, k = 0; k < of[i].length; k++) if (g[of[i][k]].on) m++;
          var w = lim[i];
          if (want > 0) {
            goal[i] = w <= 0 ? 0 : 2 * Math.floor(w / 3) + w % 3; load[i] = 0;
            if (w > 3 * m) return false;
            if (w > 0) ok = false;
          } else {
            if (w < 0) return false;
            goal[i] = w <= m ? w : m + Math.min(m, (w - m) >> 1); load[i] = m;
            if (w < 3 * m) ok = false;
          }
        }
        if (ok) return true;
        g.forEach(function (q) { q.x[0] = q.x[1] = want > 0 ? 0 : 1; });
        for (i = 0; i < K; i++) while (want > 0 ? load[i] < goal[i] : load[i] > goal[i]) {
          // Weg suchen, auf dem i eine Hälfte mehr (want > 0) oder weniger bekommt
          var from = [], via = [], seen = [], queue = [i], end = -1, last = -1;
          seen[i] = true;
          for (var qi = 0; qi < queue.length && end < 0; qi++) {
            var u = queue[qi];
            for (k = 0; k < of[u].length; k++) {
              e = of[u][k]; var q = g[e], s = side(e, u), v = q.t[1 - s];
              if (!q.on) continue;
              if (want > 0) {
                if (q.x[s] > 1) continue;
                if (q.x[0] + q.x[1] < 2) { end = u; last = e; break; }
              } else {
                if (q.x[s] < 1) continue;
                if (load[v] < goal[v]) { end = u; last = e; load[v]++; break; }
              }
              if (!seen[v]) { seen[v] = true; from[v] = u; via[v] = e; queue.push(v); }
            }
          }
          if (end < 0) return false;
          var d = want > 0 ? 1 : -1, t = end;
          g[last].x[side(last, t)] += d; if (want < 0) g[last].x[1 - side(last, t)]++;
          while (t !== i) { e = via[t]; g[e].x[side(e, t)] -= d; g[e].x[side(e, from[t])] += d; t = from[t]; }
          load[i] += d;
        }
        // Punkte nachrechnen
        var pts = S.map(function () { return 0; }), free = [];
        g.forEach(function (q, n) {
          if (!q.on) return;
          var x = q.x[0], y = q.x[1];
          if (x && y) { pts[q.t[0]]++; pts[q.t[1]]++; } else if (x) pts[q.t[0]] += 3; else if (y) pts[q.t[1]] += 3; else free.push(n);
        });
        free.forEach(function (n) { var t = g[n].t; pts[pts[t[0]] < lim[t[0]] ? t[0] : t[1]] += 3; });
        for (i = 0; i < K; i++) if (want > 0 ? pts[i] < lim[i] : pts[i] > lim[i]) break;
        if (i === K) return true;
        if (++nodes > MAX_NODES) return true;
        e = of[i].filter(function (n) { var q = g[n]; return q.on && (want > 0 ? q.x[0] === 1 && q.x[1] === 1 : q.x[side(n, i)] === 2); })[0];
        var j = g[e].t[1 - side(e, i)], res = want > 0 ? [[3, 0], [0, 3], [1, 1]] : [[1, 1], [0, 3], [3, 0]], hit = false;
        g[e].on = false;
        for (m = 0; m < 3 && !hit; m++) {
          lim[i] -= res[m][0]; lim[j] -= res[m][1];
          hit = go();
          lim[i] += res[m][0]; lim[j] += res[m][1];
        }
        g[e].on = true;
        return hit;
      };
      return go();
    };
    // Gibt es k aus den Kandidaten, die es zusammen schaffen? Die aussichtsreichsten zuerst; schaffen es ein paar schon ohne die
    // übrigen nicht, braucht man keine weiteren dazuzunehmen
    var some = function (cand, k, test) {
      var tries = 0, pick = [], cut = false;
      var go = function (from) {
        if (pick.length === k) { if (++tries > MAX_TRY || test(pick)) return true; cut = true; return false; }
        if (cut && pick.length > 1 && !test(pick)) return false;
        for (var q = from; q <= cand.length - (k - pick.length); q++) {
          pick.push(cand[q]);
          if (go(q + 1)) return true;
          pick.pop();
        }
        return false;
      };
      return go(0);
    };
    var inner = function (S, i) { return S.reduce(function (s, o) { return s + V[i][o]; }, 0); };
    var lock = {
      points: P, left: L,
      // sicher unter den ersten n: auch wenn er alles verliert, können ihn keine n anderen zusammen einholen
      top: function (id, n) {
        var x = ix[id], T = P[x], sure = 0, cand = [];
        if (n < 1) return false;
        if (n >= N) return true;
        for (var y = 0; y < N; y++) {
          if (y === x) continue;
          if (!L[x] && !L[y]) { if (before(y, x)) sure++; }
          else if (P[y] >= T) sure++;
          else if (P[y] + 3 * L[y] >= T) cand.push(y);
        }
        if (sure >= n) return false;
        if (sure + cand.length < n) return true;
        cand.sort(function (a, b) { return P[b] + 3 * L[b] - P[a] - 3 * L[a]; });
        return !some(cand, n - sure, function (S) { return spread(S, S.map(function (i) { return T - P[i] - 3 * (L[i] - inner(S, i)); }), 1); });
      },
      // sicher unter den letzten n: auch wenn er alles gewinnt, können keine n anderen zusammen hinter ihm landen
      bottom: function (id, n) {
        var x = ix[id], M = P[x] + 3 * L[x], sure = 0, cand = [];
        if (n < 1) return false;
        if (n >= N) return true;
        for (var y = 0; y < N; y++) {
          if (y === x) continue;
          if (!L[x] && !L[y]) { if (before(y, x) < 1) sure++; }
          else if (P[y] + 3 * (L[y] - V[x][y]) <= M) sure++;
          else if (P[y] <= M) cand.push(y);
        }
        if (sure >= n) return false;
        if (sure + cand.length < n) return true;
        cand.sort(function (a, b) { return P[a] - P[b] || L[a] - L[b]; });
        return !some(cand, n - sure, function (S) { return spread(S, S.map(function (i) { return M - P[i]; }), -1); });
      },
      // der beste und der schlechteste Platz, der noch möglich ist: [von, bis]; steht der Platz fest, sind beide gleich
      range: function (id) {
        var least = function (dir) { var lo = 1, hi = N; while (lo < hi) { var mid = (lo + hi) >> 1; if (lock[dir](id, mid)) hi = mid; else lo = mid + 1; } return lo; };
        return [N + 1 - least('bottom'), least('top')];
      }
    };
    return lock;
  };

  // Zwischenspeicher: laufende Saison bis zur nächsten Änderung, abgeschlossene dauerhaft
  var cache = {}, ver = -1;
  function memo(season, key, fn) {
    key = 'fest:' + season.year + ':' + key;
    if (season.status === 'closed') return FR.perm(key, fn);
    if (ver !== FR.version) { cache = {}; ver = FR.version; }
    if (!(key in cache)) cache[key] = fn();
    return cache[key];
  }
  function lockAt(season, lid, md) {
    return memo(season, 'st:' + lid + ':' + md, function () {
      return FR.tableLock(season.leagues[lid].teams, FR.leagueGames(season, lid), md, md >= season.leagues[lid].days.length ? FR.deciders(season, lid) : null);
    });
  }
  var last = function (season, lid) { return season.leagues[lid].days.length; };
  function sureIds(season, lid, dir, n) {
    return memo(season, 'ids:' + lid + ':' + dir + n, function () {
      var st = lockAt(season, lid, last(season, lid));
      return FR.table(season, lid).map(function (r) { return r.id; }).filter(function (id) { return st[dir](id, n); });
    });
  }
  // Wie viele Vereine kommen am Saisonende mindestens und höchstens von oben in eine Regionalliga? [von, bis]
  function fromAbove(season, rg) {
    return memo(season, 'k:' + rg, function () {
      var neu = !!season.leagues.BL4, lids = neu ? ['BL4'] : [FR.L[rg].half === 'NO' ? 'L4NO' : 'L4SW'], down = neu ? 4 : 10, lo = 0, hi = 0;
      lids.forEach(function (lid) {
        var size = season.leagues[lid].teams.length, sure = sureIds(season, lid, 'bottom', down), safe = sureIds(season, lid, 'top', size - down);
        // wer nicht zur Hälfte seiner 4. Liga gehört, spielt danach in der Regionalliga Nord oder West (wie im Plan)
        var home = function (id) { var r = FR.rgOfTeam(id); return neu || (r && FR.L[r].half === FR.L[lid].half) ? r : FR.L[lid].half === 'NO' ? 'RGN' : 'RGW'; };
        var mine = function (id) { return home(id) === rg; }, open = season.leagues[lid].teams.filter(function (id) { return sure.indexOf(id) < 0 && safe.indexOf(id) < 0; });
        lo += sure.filter(mine).length;
        hi += sure.filter(mine).length + Math.min(open.filter(mine).length, down - sure.length);
        // so viele Plätze müssen am Ende aus der Region kommen, weil es sonst nicht genug andere gibt
        lo += Math.max(0, down - sure.length - open.filter(function (id) { return !mine(id); }).length);
      });
      return [lo, hi];
    });
  }

  // Absteiger einer Regionalliga, wenn k Vereine von oben kommen (wie im Plan für den Saisonwechsel): beim Start der Oberligen alle, die zu viel
  // sind; mit zwei Oberligen so viele, dass Platz für ihre Aufsteiger ist; mit einer so viele, wie von oben kommen, mindestens zwei
  function rgDowns(season, rg, k) {
    var ols = FR.olsOf(season);
    return !ols.length ? Math.max(0, season.leagues[rg].teams.length - 1 + k - FR.L[rg].size) : ols === FR.OLS ? k + FR.olUps(k) - 1 : Math.max(2, k);
  }
  // Wie viele Vereine kommen mindestens und höchstens aus der Regionalliga in eine der beiden Oberligen darunter? [von, bis]
  function fromRg(season, ol) {
    return memo(season, 'c:' + ol, function () {
      var rg = FR.L[ol].rg, d = fromAbove(season, rg).map(function (k) { return rgDowns(season, rg, k); }), size = season.leagues[rg].teams.length;
      var mine = function (id) { return FR.olOfTeam(id) === ol; }, sure = sureIds(season, rg, 'bottom', d[0]), safe = sureIds(season, rg, 'top', size - d[1]);
      var may = season.leagues[rg].teams.filter(function (id) { return safe.indexOf(id) < 0; }), own = may.filter(mine).length;
      return [Math.max(sure.filter(mine).length, d[0] - (may.length - own)), Math.min(own, d[1])];
    });
  }

  // Wer den DFB-Pokal noch gewinnen kann; nach dem Endspiel nur der Sieger
  function cupAlive(season) {
    var c = season.cups && season.cups.dfb, out = {};
    if (!c) return [];
    c.teams.forEach(function (id) { out[id] = 1; });
    c.rounds.forEach(function (r) { r.ties.forEach(function (t) { var w = FR.cupWinner(t); if (w) delete out[w === t.h ? t.a : t.h]; }); });
    return Object.keys(out);
  }
  // Mindestens Europa League (n = 6) oder mindestens Conference League (n = 7), so wie es FR.euroSpots verteilt: unter den ersten n
  // reicht immer, als Pokalsieger auch. Einen Platz dahinter reicht es, wenn der Pokalsieger selbst sicher so weit vorne steht und
  // sein Platz deshalb nachrückt; solange der Pokal läuft, muss das für jeden gelten, der ihn noch gewinnen kann. Der Pokalsieger
  // kann auch aus einer unteren Liga kommen
  function euroSure(season, n) {
    var st = lockAt(season, 'BL', last(season, 'BL')), alive = cupAlive(season), inBl = {};
    season.leagues.BL.teams.forEach(function (id) { inBl[id] = 1; });
    var help = alive.length && alive.every(function (w) { return inBl[w] && st.top(w, n + 1); });
    var out = FR.table(season, 'BL').map(function (r) { return r.id; }).filter(function (id) {
      return st.top(id, n) || (alive.length === 1 && alive[0] === id) || (st.top(id, n + 1) && (help || alive.every(function (w) { return w === id || (inBl[w] && st.top(w, n + 1)); }) && alive.length));
    });
    return alive.length === 1 && !inBl[alive[0]] ? out.concat(alive) : out;
  }

  // Zonen einer Liga: dir top/bottom (euro: siehe euroSure), n = Plätze, die sicher dazugehören; max = höchstens so viele; why = woran es liegt,
  // wenn es noch mehr werden können; base = beim Europapokal die Plätze, die auch ohne den DFB-Pokal reichen
  function zonesOf(season, lid) {
    var L = FR.L[lid], neu = !!season.leagues.BL4, umbau = !neu && !!season.umbau, out = [];
    var top = function (key, name, n, max, why) { out.push({ key: key, name: name, dir: 'top', n: n, max: max || n, why: why }); };
    var bottom = function (key, name, n, max, why) { out.push({ key: key, name: name, dir: 'bottom', n: n, max: max || n, why: why }); };
    if (lid === 'BL') { top('champ', 'Meister', 1); top('cl', 'Champions League', 4); out.push({ key: 'el', name: 'Europa League', dir: 'euro', n: 7, max: 7, base: 6 }, { key: 'ecl', name: 'Conference League', dir: 'euro', n: 8, max: 8, base: 7, why: 'DFB-Pokal' }); bottom('down', 'Abstieg', 3); return out; }
    if (L.level <= 3 || lid === 'BL4') {
      var cnt = {};
      FR.zonesOf(season, lid).forEach(function (z) { cnt[z[2]] = z[1] - z[0] + 1; });
      top('champ', 'Meister', 1); top('up', 'Aufstieg', cnt.up); bottom('down', 'Abstieg', cnt.down);
      return out;
    }
    // darunter hängt die Zahl der Auf- und Absteiger von den Ligen darüber ab
    var done = season.status === 'closed' || FR.progress(season).done, plan = done ? FR.transitionPlan(season) : null;
    var moved = function (from, type) { return plan.moves.filter(function (m) { return m.from === from && m.type === type; }).length; };
    if (L.level === 4) {
      top('champ', 'Meister', 1); top('up', 'Aufstieg', 2);
      if (umbau) { top('start', '4. Bundesliga', 8); bottom('down', 'Regionalliga', 10); }
      else if (done) bottom('down', 'Abstieg', moved(lid, 'down'));
      return out;
    }
    var rg = L.level === 6 ? L.rg : lid, two = FR.olsOf(season) === FR.OLS, a = neu || umbau ? fromAbove(season, rg) : null, d, u;
    if (L.level === 6 && two) {
      // zwei Oberligen: der Meister steigt auf; kommt niemand aus der 4. Bundesliga, spielen die Zweiten eine Relegation um den dritten Platz
      var tie = FR.relTies(season).filter(function (x) { return x[0] === rg; }).map(function (x) { return x[1]; })[0], w = tie && !tie.stale ? FR.tieWinner(tie) : null;
      var won = w && season.leagues[lid].teams.indexOf(w) >= 0, c = fromRg(season, lid);
      u = [won ? 2 : 1, won || (a[0] === 0 && !w) ? 2 : 1];
      top('up', 'Meister und Aufsteiger', 1);
      if (won) { top('win', 'Aufstieg nach Relegation', 2); out[1].rel = tie.legs[0][0] === w ? tie.legs[0][1] : tie.legs[0][0]; }
      else if (a[0] === 0) top('rel', 'Relegation', a[1] === 0 ? 2 : 1, 2, '4. Bundesliga');
      bottom('down', 'Abstieg', Math.max(1, c[0] + 1 - u[1]), Math.max(1, c[1] + 1 - u[0]), c[0] === c[1] ? 'Relegation' : 'Regionalliga');
      return out;
    }
    if (L.level === 5) {
      top('up', 'Meister und Aufsteiger', 1);
      if (neu) top('dfl', 'DFL-Pokal', 4);
      else if (!umbau) top('rel', 'Relegation', 2);
    } else top('champ', 'Meister', 1);
    if (done) { d = [moved(lid, 'down'), moved(lid, 'down')]; u = [moved(lid, 'up'), moved(lid, 'up')]; }
    else if (a) {
      d = a.map(function (k) { return rgDowns(season, rg, k); });
      u = [Math.max(1, 3 - a[1]), Math.max(1, 3 - a[0])];
    } else return out;
    if (L.level === 6) top('up', 'Aufstieg', u[0], u[1], '4. Bundesliga');
    bottom('down', 'Abstieg', d[0], d[1], neu ? '4. Bundesliga' : '4. Liga');
    return out;
  }

  // Was schon entschieden ist: [{key, name, ids: [{id, md, pl}], n, max}] in der Reihenfolge der Tabelle. pl: [bester, schlechtester Platz],
  // der noch möglich ist (null beim Pokalsieger aus einer anderen Liga). md: seit diesem Spieltag;
  // null, wenn es am DFB-Pokal (cup) oder an der Relegation lag (rel: der Gegner). Hängt die Zahl der Plätze an der Liga darüber und steht
  // sie schon fest, zählt der Spieltag, seit dem es in der eigenen Liga für so viele Plätze reicht.
  // may: [{id, pl}], wer sicher auf einem Platz steht, der noch dazukommen kann (n bis max, woran es liegt: why).
  // Wer schon in einer besseren Gruppe steht, fehlt in den nächsten.
  FR.decided = function (season, lid) {
    return memo(season, 'dec:' + lid, function () {
      var N = last(season, lid), size = season.leagues[lid].teams.length, seen = {}, had = 0, before = 0;
      return zonesOf(season, lid).map(function (z) {
        var down = z.dir === 'bottom', euro = z.dir === 'euro', need = euro ? z.base : z.n, all = !(z.n > 0 && z.n < size) ? [] : euro ? euroSure(season, need) : sureIds(season, lid, z.dir, z.n);
        var ids = all.filter(function (id) { return down || !seen[id]; });
        // loose: davor ist noch nicht alles vergeben, wer hier steht, kann also noch weiter nach oben kommen
        var g = { key: z.key, name: z.name, n: down ? z.n : z.n - had, max: down ? z.max : z.max - had, of: need, why: z.why, loose: euro && had < before };
        g.ids = ids.map(function (id) {
          var ok = function (md) { return lockAt(season, lid, md)[euro ? 'top' : z.dir](id, need); };
          // cup: nur durch den DFB-Pokal, als Sieger oder weil der Platz des Siegers nachrückt
          if (euro && (season.leagues.BL.teams.indexOf(id) < 0 || !ok(N))) return { id: id, md: null, cup: FR.cupChampion(season.cups.dfb) === id ? 'sieg' : 'nach' };
          if (z.rel) return { id: id, md: null, rel: z.rel };
          var lo = 1, hi = N; // steht es einmal fest, bleibt es dabei: Halbierungssuche
          while (lo < hi) { var mid = (lo + hi) >> 1; if (ok(mid)) hi = mid; else lo = mid + 1; }
          return { id: id, md: lo };
        });
        g.may = !z.why || z.max <= need || z.max >= size ? [] : sureIds(season, lid, down ? 'bottom' : 'top', z.max).filter(function (id) { return ids.indexOf(id) < 0 && (down || !seen[id]); }).map(function (id) { return { id: id }; });
        g.ids.concat(g.may).forEach(function (x) { x.pl = season.leagues[lid].teams.indexOf(x.id) < 0 ? null : lockAt(season, lid, N).range(x.id); });
        if (!down) { ids.forEach(function (id) { seen[id] = 1; }); had += ids.length; before = z.n; }
        return g;
      });
    });
  };
})(globalThis.FR = globalThis.FR || {});
