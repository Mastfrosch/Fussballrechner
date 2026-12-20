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

  // Ältere Spielstände auffrischen. Die laufende Saison einmalig auf die Terminierung in Blöcken umstellen
  // (alle Ligatermine neu) und die Startaufstellung neu ordnen; abgeschlossene Saisons behalten ihre Termine.
  FR.migrate = function (st) {
    st.seasons.forEach(function (season, si) {
      var rep = null, prev = si > 0 ? st.seasons[si - 1] : null;
      // Startaufstellung (einmalig je Regelstand) neu ordnen
      if (season.status !== 'closed' && season.startOrder !== FR.START_ORDER) {
        var r0 = FR.ansehenAt(season.year), tags = FR.seasonTags(season, prev);
        FR.LEAGUES.forEach(function (l) { var pack = season.leagues[l.id]; pack.teams = FR.startOrder(l.id, pack.teams, tags, r0); });
        season.startOrder = FR.START_ORDER;
        FR.invalidateAll();
      }
      if (season.status !== 'closed' && FR.LEAGUES.some(function (l) { return season.leagues[l.id].fixed == null; })) FR.resetSchedule(season, prev);
      FR.LEAGUES.forEach(function (l) {
        season.leagues[l.id].days.forEach(function (day) { day.forEach(function (m) { if (m.length < 7) { m[4] = m[4] || 'Sa'; m[5] = m[5] || '15:30'; m[6] = ''; } }); });
        // Art der Termine wie in der Ligaeinstellung (früher „normal“, jetzt regional)
        if (season.status !== 'closed' && season.leagues[l.id].fixed != null) {
          var kinds = {};
          FR.slotsFor(l.id).slots.forEach(function (x) { kinds[x[0] + '|' + x[1]] = x[2]; });
          season.leagues[l.id].days.forEach(function (day) { day.forEach(function (m) { if (m[6] !== 'gleich' && m[6] !== 'offen' && kinds[m[4] + '|' + m[5]]) m[6] = kinds[m[4] + '|' + m[5]]; }); });
        }
      });
      // Pokale der laufenden Saison einmalig auf die neuen Termine und das Heimrecht umstellen (nur offene Spiele drehen)
      var cupV = season.status !== 'closed' && season.cupRules !== FR.CUP_RULES;
      FR.cupList(season).forEach(function (cup) {
        var am = {};
        if (cupV && cup.key === 'dfb' && cup.rounds[0]) FR.dfbPots(season, cup).am.forEach(function (id) { am[id] = 1; });
        cup.rounds.forEach(function (r, ri) {
          if (!cupV && r.ties.every(function (t) { return t.k != null; })) return;
          rep = rep || FR.ansehenAt(season.year);
          if (cupV) r.ties.forEach(function (t) {
            if (t.hg != null || t.ag != null) return;
            var swap = cup.key === 'dfb' ? r.name !== 'Finale' && am[t.a] && !am[t.h] : FR.levelOf(season, t.a) > FR.levelOf(season, t.h);
            if (swap) { var x = t.h; t.h = t.a; t.a = x; }
          });
          FR.timeCupRound(cup, r.name, r.ties, rep, ri);
        });
      });
      if (cupV) { season.cupRules = FR.CUP_RULES; FR.syncFinals(season); }
      if (season.status !== 'closed') { FR.fixHomeRights(season); FR.timeFinaltag(season); }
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
    FR.syncFinals(season);
    var p = FR.progress(season);
    season.status = p.done ? 'done' : 'running';
    FR.invalidate();
    FR.save();
  }

  FR.terminieren = function (season, lid) {
    if (!FR.editable(season) || !FR.terminNext(season, lid)) return false;
    FR.invalidate();
    FR.save();
    return true;
  };
  FR.setLeagueResult = function (season, lid, md, i, hg, ag) {
    if (!FR.editable(season)) return;
    var m = season.leagues[lid].days[md - 1][i];
    m[2] = num(hg); m[3] = num(ag);
    if (m[2] == null || m[3] == null) { m[2] = m[2] == null ? null : m[2]; m[3] = m[3] == null ? null : m[3]; }
    changed(season);
  };
  // alle Ergebnisse eines Spieltags löschen; gibt die Zahl der gelöschten Ergebnisse zurück
  FR.clearLeagueDay = function (season, lid, md) {
    if (!FR.editable(season)) return 0;
    var n = 0;
    season.leagues[lid].days[md - 1].forEach(function (m) { if (m[2] != null || m[3] != null) n++; m[2] = null; m[3] = null; });
    if (n) changed(season);
    return n;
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
    if (!FR.editable(season) || !FR.cupRoundEditable(cup, ri)) return null; // nur die laufende Runde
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

  // ---------- Testwerkzeuge: Ergebnisse auswürfeln ----------
  // Reiner Zufall zum Testen, ohne Vereinsstärke: Tore nach Poisson mit üblichen Mittelwerten (Heim 1,42, Gast 1,12)
  function poisson(l, rnd) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return Math.min(k - 1, 9); }
  FR.simGoals = function (rnd) {
    rnd = rnd || Math.random;
    return [poisson(1.42, rnd), poisson(1.12, rnd)];
  };
  FR.simLeagues = function (season, onlyLid, onlyMd) {
    var rnd = Math.random;
    FR.LEAGUES.forEach(function (l) {
      if (onlyLid && l.id !== onlyLid) return;
      season.leagues[l.id].days.forEach(function (day, d) {
        if (onlyMd && d + 1 !== onlyMd) return;
        FR.autoTermin(season, l.id, d);
        day.forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; } });
      });
    });
    changed(season);
  };
  // Pokalspiel auswürfeln: bei Gleichstand Verlängerung, dann Elfmeterschießen
  FR.simCupTie = function (t, rnd) {
    rnd = rnd || Math.random;
    var g = FR.simGoals(rnd); t.hg = g[0]; t.ag = g[1];
    delete t.nv; delete t.ph; delete t.pa;
    if (t.hg === t.ag) {
      t.nv = true;
      var e = FR.simGoals(rnd);
      if (e[0] > 1 && e[1] <= 1) t.hg++; else if (e[1] > 1 && e[0] <= 1) t.ag++;
      if (t.hg === t.ag) { t.ph = 3 + Math.floor(rnd() * 3); t.pa = t.ph + (rnd() < 0.5 ? 1 : -1); if (t.pa < 0) t.pa = t.ph + 1; }
    }
  };
  var simTie = FR.simCupTie;
  FR.simCups = function (season) {
    var rnd = Math.random;
    FR.cupList(season).forEach(function (cup) {
      var guard = 0;
      while (guard++ < 10) {
        var r = cup.rounds[cup.rounds.length - 1];
        r.ties.forEach(function (t) { if (!FR.cupWinner(t)) simTie(t, rnd); });
        if (!FR.drawNext(season, cup.key)) break;
      }
    });
    changed(season);
  };
  FR.simRelegation = function (season) {
    FR.syncRelegation(season);
    var rnd = Math.random;
    Object.keys(season.relegation || {}).forEach(function (k) {
      var tie = season.relegation[k];
      tie.legs.forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; } });
      if (FR.tieNeedsExtra(tie) && !FR.tieWinner(tie)) tie.ext = { nv: true, ph: 5, pa: 4 };
    });
    changed(season);
  };
  // Offenes Pokalspiel auswürfeln. Steht schon ein Unentschieden drin, kommt nur das Elfmeterschießen dazu.
  function simCupOpen(t, rnd) {
    if (FR.cupWinner(t)) return 0;
    if (t.hg != null && t.ag != null) { t.nv = true; t.ph = 3 + Math.floor(rnd() * 3); t.pa = t.ph + (rnd() < 0.5 ? 1 : -1); return 1; }
    FR.simCupTie(t, rnd);
    return 1;
  }
  function simLegs(season, k, legs, rnd) {
    var tie = season.relegation[k], n = 0;
    tie.legs.forEach(function (m, i) {
      if (legs.indexOf(i) < 0 || FR.played(m)) return;
      var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; n++;
    });
    if (legs.indexOf(1) >= 0 && FR.tieNeedsExtra(tie) && !FR.tieWinner(tie)) {
      var ph = 3 + Math.floor(rnd() * 3);
      tie.ext = { nv: true, ph: ph, pa: ph + (rnd() < 0.5 ? 1 : -1) };
      n++;
    }
    return n;
  }
  // Laufende Runde eines Pokals auswürfeln
  FR.simCupRound = function (season, key) {
    var cup = FR.cupByKey(season, key), n = 0;
    cup.rounds[cup.rounds.length - 1].ties.forEach(function (t) { n += simCupOpen(t, Math.random); });
    changed(season);
    return n;
  };
  // Alle offenen Spiele einer Spielwoche (Runde) auswürfeln: Ligen, ausgeloste Pokalrunden, Relegation
  FR.simWeek = function (season, wk) {
    var rnd = Math.random, n = 0;
    FR.LEAGUES.forEach(function (l) {
      var pack = season.leagues[l.id];
      pack.weeks.forEach(function (w, d) {
        if (w !== wk) return;
        FR.autoTermin(season, l.id, d);
        pack.days[d].forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; n++; } });
      });
    });
    FR.cupList(season).forEach(function (cup) {
      cup.weeks.forEach(function (w, ri) {
        var r = cup.rounds[ri];
        if (w !== wk || !r || ri !== cup.rounds.length - 1) return;
        r.ties.forEach(function (t) { n += simCupOpen(t, rnd); });
      });
    });
    FR.syncRelegation(season);
    var legs = [];
    (season.relWeeks || []).forEach(function (w, leg) { if (w === wk) legs.push(leg); });
    if (legs.length) Object.keys(season.relegation || {}).forEach(function (k) { n += simLegs(season, k, legs, rnd); });
    changed(season);
    return n;
  };
  // Alle Pokalrunden einer Spielwoche auslosen, deren Runde davor fertig ist
  FR.drawWeek = function (season, wk) {
    var n = 0;
    FR.cupList(season).forEach(function (cup) {
      var ri = cup.rounds.length;
      if (cup.weeks[ri] === wk && FR.drawNext(season, cup.key)) n++;
    });
    FR.invalidate();
    FR.save();
    return n;
  };

  FR.simSeason = function (season) {
    FR.simLeagues(season);
    FR.simRelegation(season);
    FR.simCups(season);
  };
  // Offene Plätze der Amateur-Aufsteiger nach Ansehen auffüllen, schon Gewähltes bleibt. Liefert die Zahl der neuen.
  FR.fillPicks = function (season) {
    var plan = FR.transitionPlan(season), rep = FR.ansehenAt(season.year), n = 0;
    season.picks = season.picks || {};
    Object.keys(plan.need).forEach(function (rg) {
      var list = (season.picks[rg] || []).filter(function (id) { return FR.TEAMS[id]; }).slice(0, plan.need[rg]);
      FR.amateurCandidates(season, rg).sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); }).forEach(function (id) {
        if (list.length < plan.need[rg] && list.indexOf(id) < 0) { list.push(id); n++; }
      });
      season.picks[rg] = list;
    });
    FR.invalidate();
    FR.save();
    return n;
  };
  FR.openPicks = function (season) {
    var plan = FR.transitionPlan(season), n = 0;
    Object.keys(plan.need).forEach(function (rg) { n += Math.max(0, plan.need[rg] - ((season.picks || {})[rg] || []).length); });
    return n;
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
