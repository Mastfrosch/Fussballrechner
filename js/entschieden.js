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
    var spread = function (S, lim, want) {
      var g = [], left = S.map(function () { return 0; }), nodes = 0, a, b, c;
      for (a = 0; a < S.length; a++) for (b = a + 1; b < S.length; b++) for (c = 0; c < V[S[a]][S[b]]; c++) { g.push([a, b]); left[a]++; left[b]++; }
      var go = function (k) {
        var sum = 0, ok = true, m;
        for (m = 0; m < S.length; m++) {
          if (want > 0) { if (lim[m] > 0) { ok = false; sum += lim[m]; if (lim[m] > 3 * left[m]) return false; } }
          else { if (lim[m] < 0) return false; sum += lim[m]; if (lim[m] < 3 * left[m]) ok = false; }
        }
        if (ok) return true;
        if (want > 0 ? sum > 3 * (g.length - k) : sum < 2 * (g.length - k)) return false;
        if (k === g.length) return want < 0;
        if (++nodes > MAX_NODES) return true;
        var x = g[k][0], y = g[k][1], xf = lim[x] >= lim[y], res = xf ? [[3, 0], [1, 1], [0, 3]] : [[0, 3], [1, 1], [3, 0]], hit = false;
        left[x]--; left[y]--;
        for (m = 0; m < 3 && !hit; m++) {
          lim[x] -= res[m][0]; lim[y] -= res[m][1];
          hit = go(k + 1);
          lim[x] += res[m][0]; lim[y] += res[m][1];
        }
        left[x]++; left[y]++;
        return hit;
      };
      return go(0);
    };
    // Gibt es k aus den Kandidaten, die es zusammen schaffen? Die aussichtsreichsten zuerst
    var some = function (cand, k, test) {
      var tries = 0, pick = [];
      var go = function (from) {
        if (pick.length === k) return ++tries > MAX_TRY || test(pick);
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

  // Zonen einer Liga: dir top/bottom (euro: siehe euroSure), n = Plätze, die sicher dazugehören; max = höchstens so viele; base = so viele sind es immer
  // (dafür lässt sich sagen, seit welchem Spieltag es feststeht)
  function zonesOf(season, lid) {
    var L = FR.L[lid], neu = !!season.leagues.BL4, umbau = !neu && !!season.umbau, out = [];
    var top = function (key, name, n, max, base) { out.push({ key: key, name: name, dir: 'top', n: n, max: max || n, base: base == null ? n : base }); };
    var bottom = function (key, name, n, max, base) { out.push({ key: key, name: name, dir: 'bottom', n: n, max: max || n, base: base == null ? n : base }); };
    if (lid === 'BL') { top('champ', 'Meister', 1); top('cl', 'Champions League', 4); out.push({ key: 'el', name: 'Europa League', dir: 'euro', n: 7, max: 7, base: 6 }, { key: 'ecl', name: 'Conference League', dir: 'euro', n: 8, max: 8, base: 7 }); bottom('down', 'Abstieg', 3); return out; }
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
      else if (done) bottom('down', 'Abstieg', moved(lid, 'down'), 0, 1);
      return out;
    }
    var rg = L.level === 6 ? L.rg : lid, two = FR.olsOf(season) === FR.OLS, a = neu || umbau ? fromAbove(season, rg) : null, d, u;
    if (L.level === 6 && two) {
      // zwei Oberligen: der Meister steigt auf; kommt niemand aus der 4. Bundesliga, spielen die Zweiten eine Relegation um den dritten Platz
      var tie = FR.relTies(season).filter(function (x) { return x[0] === rg; }).map(function (x) { return x[1]; })[0], w = tie && !tie.stale ? FR.tieWinner(tie) : null;
      var won = w && season.leagues[lid].teams.indexOf(w) >= 0, c = fromRg(season, lid);
      u = [won ? 2 : 1, won || (a[0] === 0 && !w) ? 2 : 1];
      top('up', 'Meister und Aufsteiger', 1);
      if (won) top('win', 'Aufstieg nach Relegation', 2, 2, 0);
      else if (a[0] === 0) top('rel', 'Relegation', a[1] === 0 ? 2 : 1, 2, 0);
      bottom('down', 'Abstieg', Math.max(1, c[0] + 1 - u[1]), Math.max(1, c[1] + 1 - u[0]), 1);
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
    if (L.level === 6) top('up', 'Aufstieg', u[0], u[1], 1);
    bottom('down', 'Abstieg', d[0], d[1], neu ? 2 : 0);
    return out;
  }

  // Was schon entschieden ist: [{key, name, ids: [{id, md, pl}], n, max}] in der Reihenfolge der Tabelle. pl: [bester, schlechtester Platz],
  // der noch möglich ist (null beim Pokalsieger aus einer anderen Liga). md: seit diesem Spieltag;
  // null, wenn es auch an der Liga darüber oder am DFB-Pokal lag (cup). Wer schon in einer besseren Gruppe steht, fehlt in den nächsten.
  FR.decided = function (season, lid) {
    return memo(season, 'dec:' + lid, function () {
      var N = last(season, lid), size = season.leagues[lid].teams.length, seen = {}, had = 0, before = 0;
      return zonesOf(season, lid).map(function (z) {
        var down = z.dir === 'bottom', euro = z.dir === 'euro', all = !(z.n > 0 && z.n < size) ? [] : euro ? euroSure(season, z.base) : sureIds(season, lid, z.dir, z.n);
        var ids = all.filter(function (id) { return down || !seen[id]; });
        // loose: davor ist noch nicht alles vergeben, wer hier steht, kann also noch weiter nach oben kommen
        var g = { key: z.key, name: z.name, n: down ? z.n : z.n - had, max: down ? z.max : z.max - had, loose: euro && had < before };
        g.ids = ids.map(function (id) {
          var ok = function (md) { return lockAt(season, lid, md)[euro ? 'top' : z.dir](id, z.base); };
          // cup: nur durch den DFB-Pokal, als Sieger oder weil der Platz des Siegers nachrückt
          if (euro && (season.leagues.BL.teams.indexOf(id) < 0 || !ok(N))) return { id: id, md: null, cup: FR.cupChampion(season.cups.dfb) === id ? 'sieg' : 'nach' };
          if (!z.base || !ok(N)) return { id: id, md: null };
          var lo = 1, hi = N; // steht es einmal fest, bleibt es dabei: Halbierungssuche
          while (lo < hi) { var mid = (lo + hi) >> 1; if (ok(mid)) hi = mid; else lo = mid + 1; }
          return { id: id, md: lo };
        });
        g.ids.forEach(function (x) { x.pl = season.leagues[lid].teams.indexOf(x.id) < 0 ? null : lockAt(season, lid, N).range(x.id); });
        if (!down) { ids.forEach(function (id) { seen[id] = 1; }); had += ids.length; before = z.n; }
        return g;
      });
    });
  };
})(globalThis.FR = globalThis.FR || {});
