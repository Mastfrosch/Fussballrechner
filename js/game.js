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
      // früheres Modell mit eigenem Ergebnis nach Verlängerung (eh/ea) umstellen
      FR.cupList(season).forEach(function (cup) {
        cup.rounds.forEach(function (r) {
          r.ties.forEach(function (t) {
            if (t.eh != null && t.ea != null) { t.hg = t.eh; t.ag = t.ea; t.nv = true; }
            if (t.hg == null || t.hg !== t.ag) { delete t.ph; delete t.pa; }
            delete t.eh; delete t.ea;
          });
        });
      });
      Object.keys(season.relegation || {}).forEach(function (k) {
        var tie = season.relegation[k], x = tie.ext || {};
        if (x.eh != null && x.ea != null) { tie.legs[1][2] = x.eh; tie.legs[1][3] = x.ea; x.nv = true; }
        delete x.eh; delete x.ea;
        tie.ext = x;
      });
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
    tie.ext = tie.ext || {};
    if (!FR.tieNeedsExtra(tie)) { delete tie.ext.ph; delete tie.ext.pa; }
    changed(season);
  };
  FR.setRelegationFlag = function (season, target, nv) {
    if (!FR.editable(season)) return;
    var tie = season.relegation[target];
    tie.ext = tie.ext || {};
    tie.ext.nv = !!nv;
    changed(season);
  };
  FR.setRelegationPens = function (season, target, ph, pa) {
    if (!FR.editable(season)) return;
    var tie = season.relegation[target];
    tie.ext = tie.ext || {};
    tie.ext.ph = num(ph); tie.ext.pa = num(pa);
    if (tie.ext.ph == null || tie.ext.pa == null) { delete tie.ext.ph; delete tie.ext.pa; }
    changed(season);
  };
  function cupTie(season, key, ri, ti) {
    var cup = FR.cupByKey(season, key);
    if (!FR.editable(season) || ri !== cup.rounds.length - 1) return null; // nur die laufende Runde
    return cup.rounds[ri].ties[ti];
  }
  // Pokal: Endergebnis setzen; bei Sieg entfällt ein Elfmeterschießen
  FR.setCupPair = function (season, key, ri, ti, pre, h, a) {
    var t = cupTie(season, key, ri, ti);
    if (!t) return;
    t.hg = num(h); t.ag = num(a);
    if (t.hg == null || t.ag == null || t.hg !== t.ag) { delete t.ph; delete t.pa; }
    changed(season);
  };
  FR.setCupFlag = function (season, key, ri, ti, nv) {
    var t = cupTie(season, key, ri, ti);
    if (!t) return;
    if (nv) t.nv = true; else delete t.nv;
    changed(season);
  };
  FR.setCupPens = function (season, key, ri, ti, ph, pa) {
    var t = cupTie(season, key, ri, ti);
    if (!t) return;
    t.ph = num(ph); t.pa = num(pa);
    if (t.ph == null || t.pa == null) { delete t.ph; delete t.pa; }
    else t.nv = true;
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
  // Pokalspiel auswürfeln: bei Gleichstand Verlängerung, dann Elfmeterschießen
  FR.simCupTie = function (t, rep, rnd) {
    rnd = rnd || Math.random;
    var g = FR.simGoals(t.h, t.a, rep, rnd); t.hg = g[0]; t.ag = g[1];
    delete t.nv; delete t.ph; delete t.pa;
    if (t.hg === t.ag) {
      t.nv = true;
      var e = FR.simGoals(t.h, t.a, rep, rnd);
      if (e[0] > 1 && e[1] <= 1) t.hg++; else if (e[1] > 1 && e[0] <= 1) t.ag++;
      if (t.hg === t.ag) { t.ph = 3 + Math.floor(rnd() * 3); t.pa = t.ph + (rnd() < 0.5 ? 1 : -1); if (t.pa < 0) t.pa = t.ph + 1; }
    }
  };
  var simTie = FR.simCupTie;
  FR.simCups = function (season) {
    var rep = FR.ansehenAt(season.year), rnd = Math.random;
    FR.cupList(season).forEach(function (cup) {
      var guard = 0;
      while (guard++ < 10) {
        var r = cup.rounds[cup.rounds.length - 1];
        r.ties.forEach(function (t) { if (!FR.cupWinner(t)) simTie(t, rep, rnd); });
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
      if (FR.tieNeedsExtra(tie) && !FR.tieWinner(tie)) tie.ext = { nv: true, ph: 5, pa: 4 };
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
