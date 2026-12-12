/* Fußballrechner – Spielstand anlegen, Ergebnisse eintragen, Testwerkzeuge. */
(function (FR) {
  'use strict';

  FR.newState = function () {
    var st = { v: FR.VERSION, created: new Date().toISOString(), settings: { landSize: 16, tools: false }, seasons: [] };
    FR.state = st;
    FR.invalidate();
    var start = (globalThis.window || globalThis).FR_START;
    st.seasons.push(FR.createSeason(start.year, start.leagues, null));
    FR.invalidate();
    return st;
  };

  // Ältere Spielstände auffrischen: Anstoßzeiten mit Art (Topspiel, regional) nachtragen
  FR.migrate = function (st) {
    st.seasons.forEach(function (season) {
      var rep = null;
      FR.LEAGUES.forEach(function (l) {
        var days = season.leagues[l.id].days, lastCount = l.level <= 3 ? 2 : 1;
        days.forEach(function (day, d) {
          if (day.every(function (m) { return m.length >= 7; })) return;
          rep = rep || FR.ansehenAt(season.year);
          var slots = FR.assignSlots(l.id, day.map(function (m) { return [m[0], m[1]]; }), d >= days.length - lastCount, rep);
          day.forEach(function (m, i) { m[4] = slots[i][0]; m[5] = slots[i][1]; m[6] = slots[i][2]; });
        });
      });
      FR.cupList(season).forEach(function (cup) {
        cup.rounds.forEach(function (r) {
          if (r.ties.every(function (t) { return t.k != null; })) return;
          rep = rep || FR.ansehenAt(season.year);
          FR.timeCupRound(cup, r.name, r.ties, rep);
        });
      });
      Object.keys(season.relegation || {}).forEach(function (k) { season.relegation[k].legs.forEach(function (m) { if (m.length < 7) m[6] = 'top'; }); });
    });
    return st;
  };

  function num(v) {
    if (v === '' || v == null) return null;
    var n = parseInt(v, 10);
    return isNaN(n) || n < 0 ? null : Math.min(n, 99);
  }
  FR.editable = function (season) { return season === FR.current(FR.state) && season.status !== 'closed'; };

  function changed(season) {
    FR.syncRelegation(season);
    var p = FR.progress(season);
    season.status = p.done ? 'done' : 'running';
    FR.invalidate();
    FR.save();
  }

  FR.setLeagueResult = function (season, lid, md, i, hg, ag) {
    if (!FR.editable(season)) return;
    var m = season.leagues[lid].days[md - 1][i];
    m[2] = num(hg); m[3] = num(ag);
    if (m[2] == null || m[3] == null) { m[2] = m[2] == null ? null : m[2]; m[3] = m[3] == null ? null : m[3]; }
    changed(season);
  };
  FR.setRelegationResult = function (season, target, leg, hg, ag) {
    if (!FR.editable(season)) return;
    var tie = season.relegation[target];
    tie.legs[leg][2] = num(hg); tie.legs[leg][3] = num(ag);
    if (!FR.tieNeedsExtra(tie)) tie.ext = {};
    changed(season);
  };
  FR.setRelegationExtra = function (season, target, field, v) {
    if (!FR.editable(season)) return;
    var tie = season.relegation[target];
    tie.ext = tie.ext || {};
    tie.ext[field] = num(v);
    changed(season);
  };
  // Pokal: field = hg|ag|eh|ea|ph|pa
  FR.setCupResult = function (season, key, ri, ti, field, v) {
    if (!FR.editable(season)) return;
    var cup = FR.cupByKey(season, key);
    if (ri !== cup.rounds.length - 1) return; // nur die laufende Runde
    var t = cup.rounds[ri].ties[ti];
    t[field] = num(v);
    if (t.hg == null || t.ag == null || t.hg !== t.ag) { delete t.eh; delete t.ea; delete t.ph; delete t.pa; }
    else if (t.eh == null || t.ea == null || t.eh !== t.ea) { delete t.ph; delete t.pa; }
    changed(season);
  };

  // Zwei Werte auf einmal setzen (für die Plus/Minus-Knöpfe). pre: '' regulär, 'e' nach Verlängerung, 'p' Elfmeterschießen
  FR.setCupPair = function (season, key, ri, ti, pre, h, a) {
    if (!FR.editable(season)) return;
    var cup = FR.cupByKey(season, key);
    if (ri !== cup.rounds.length - 1) return;
    var t = cup.rounds[ri].ties[ti];
    var f = pre === 'e' ? ['eh', 'ea'] : pre === 'p' ? ['ph', 'pa'] : ['hg', 'ag'];
    t[f[0]] = num(h); t[f[1]] = num(a);
    if (t.hg == null || t.ag == null || t.hg !== t.ag) { delete t.eh; delete t.ea; delete t.ph; delete t.pa; }
    else if (t.eh == null || t.ea == null || t.eh !== t.ea) { delete t.ph; delete t.pa; }
    changed(season);
  };
  FR.setRelegationExtraPair = function (season, target, pre, h, a) {
    if (!FR.editable(season)) return;
    var x = season.relegation[target].ext = season.relegation[target].ext || {};
    if (pre === 'e') { x.eh = num(h); x.ea = num(a); if (x.eh == null || x.eh !== x.ea) { delete x.ph; delete x.pa; } }
    else { x.ph = num(h); x.pa = num(a); }
    changed(season);
  };

  // ---------- Testwerkzeuge: Ergebnisse auswürfeln (nach Ansehen) ----------
  function poisson(l, rnd) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return Math.min(k - 1, 9); }
  FR.simGoals = function (h, a, rep, rnd) {
    var sh = (rep[h] || 0) + 300, sa = (rep[a] || 0) + 300;
    var r = Math.pow(sh / sa, 0.5);
    return [poisson(1.42 * r, rnd), poisson(1.12 / r, rnd)];
  };
  FR.simLeagues = function (season, onlyLid, onlyMd) {
    var rep = FR.ansehenAt(season.year), rnd = Math.random;
    FR.LEAGUES.forEach(function (l) {
      if (onlyLid && l.id !== onlyLid) return;
      season.leagues[l.id].days.forEach(function (day, d) {
        if (onlyMd && d + 1 !== onlyMd) return;
        day.forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(m[0], m[1], rep, rnd); m[2] = g[0]; m[3] = g[1]; } });
      });
    });
    changed(season);
  };
  function simTie(t, rep, rnd) {
    var g = FR.simGoals(t.h, t.a, rep, rnd); t.hg = g[0]; t.ag = g[1];
    if (t.hg === t.ag) {
      var e = FR.simGoals(t.h, t.a, rep, rnd);
      t.eh = t.hg + (e[0] > 1 ? 1 : 0); t.ea = t.ag + (e[1] > 1 ? 1 : 0);
      if (t.eh === t.ea) { t.ph = 3 + Math.floor(rnd() * 3); t.pa = t.ph + (rnd() < 0.5 ? 1 : -1); if (t.pa < 0) t.pa = t.ph + 1; }
    }
  }
  FR.simCups = function (season) {
    var rep = FR.ansehenAt(season.year), rnd = Math.random;
    FR.cupList(season).forEach(function (cup) {
      var guard = 0;
      while (guard++ < 10) {
        var r = cup.rounds[cup.rounds.length - 1];
        r.ties.forEach(function (t) { if (!FR.cupWinner(t)) { delete t.eh; delete t.ea; delete t.ph; delete t.pa; simTie(t, rep, rnd); } });
        if (!FR.drawNext(season, cup.key)) break;
      }
    });
    changed(season);
  };
  FR.simRelegation = function (season) {
    FR.syncRelegation(season);
    var rep = FR.ansehenAt(season.year), rnd = Math.random;
    Object.keys(season.relegation || {}).forEach(function (k) {
      var tie = season.relegation[k];
      tie.legs.forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(m[0], m[1], rep, rnd); m[2] = g[0]; m[3] = g[1]; } });
      if (FR.tieNeedsExtra(tie) && !FR.tieWinner(tie)) {
        var l2 = tie.legs[1];
        tie.ext = { eh: l2[2], ea: l2[3] + 1 };
      }
    });
    changed(season);
  };
  FR.simSeason = function (season) {
    FR.simLeagues(season);
    FR.simRelegation(season);
    FR.simCups(season);
  };
  // Test: Amateur-Aufsteiger automatisch nach Ansehen wählen
  FR.autoPicks = function (season) {
    var plan = FR.transitionPlan(season), rep = FR.ansehenAt(season.year);
    season.picks = season.picks || {};
    Object.keys(plan.need).forEach(function (rg) {
      season.picks[rg] = FR.amateurCandidates(season, rg).sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); }).slice(0, plan.need[rg]);
    });
    FR.invalidate();
    FR.save();
  };
})(globalThis.FR = globalThis.FR || {});
