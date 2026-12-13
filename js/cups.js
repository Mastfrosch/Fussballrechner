/* Fußballrechner – DFB-Pokal und Landespokale: Teilnehmer, Auslosung, Runden, Sieger. */
(function (FR) {
  'use strict';

  var DFB_ROUNDS = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];

  FR.roundNames = function (size) {
    var all = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
    var k = Math.round(Math.log(size) / Math.LN2);
    if (k >= 6) return all.slice();
    if (k === 5) return ['1. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
    return all.slice(6 - k);
  };

  // Pokalspiel: hg/ag ist das Endergebnis (nach Verlängerung, wenn nv), ph/pa das Elfmeterschießen bei Gleichstand
  FR.cupWinner = function (t) {
    if (!t || t.hg == null || t.ag == null) return null;
    if (t.hg !== t.ag) return t.hg > t.ag ? t.h : t.a;
    if (t.ph != null && t.pa != null && t.ph !== t.pa) return t.ph > t.pa ? t.h : t.a;
    return null;
  };
  // Ergebnis aus Sicht eines Vereins (seine Tore zuerst)
  // Ergebnis mit Zusatz: nur "n.V." oder nur das Elfmeterschießen ("2:2, 4:3 i.E.")
  FR.cupScoreFor = function (t, id) {
    if (t.hg == null) return '–:–';
    var home = t.h === id, a = home ? t.hg : t.ag, b = home ? t.ag : t.hg;
    var s = a + ':' + b;
    if (t.hg === t.ag && t.ph != null && t.pa != null) s += ', ' + (home ? t.ph : t.pa) + ':' + (home ? t.pa : t.ph) + ' i.E.';
    else if (t.nv) s += ' n.V.';
    return s;
  };
  FR.cupScore = function (t) {
    if (t.hg == null) return '–:–';
    var s = t.hg + ':' + t.ag;
    if (t.hg === t.ag && t.ph != null && t.pa != null) s += ', ' + t.ph + ':' + t.pa + ' i.E.';
    else if (t.nv) s += ' n.V.';
    return s;
  };

  FR.cupList = function (season) {
    var out = [];
    if (season.cups.dfb) out.push(season.cups.dfb);
    FR.STATES.forEach(function (st) { if (season.cups.land && season.cups.land[st]) out.push(season.cups.land[st]); });
    return out;
  };
  FR.cupByKey = function (season, key) { return key === 'dfb' ? season.cups.dfb : (season.cups.land || {})[key]; };

  FR.cupRoundDone = function (round) { return round.ties.every(function (t) { return FR.cupWinner(t); }); };
  FR.cupChampion = function (cup) {
    var last = cup.rounds[cup.rounds.length - 1];
    if (!last || last.name !== 'Finale' || !last.ties.length) return null;
    return FR.cupWinner(last.ties[0]);
  };
  FR.cupFinalist = function (cup) {
    var last = cup.rounds[cup.rounds.length - 1];
    if (!last || last.name !== 'Finale' || !last.ties.length) return null;
    var w = FR.cupWinner(last.ties[0]);
    if (!w) return null;
    return w === last.ties[0].h ? last.ties[0].a : last.ties[0].h;
  };

  FR.cupProgress = function (season) {
    var played = 0, total = 0, done = true, open = [];
    FR.cupList(season).forEach(function (cup) {
      cup.rounds.forEach(function (r) { r.ties.forEach(function (t) { total++; if (FR.cupWinner(t)) played++; }); });
      if (!FR.cupChampion(cup)) { done = false; open.push(cup.key); }
    });
    return { played: played, total: total, done: done, open: open };
  };

  // ---------- Anstoßzeiten ----------
  // Anstoßzeiten: 1. Runde am Wochenende, danach Di/Mi, Finale am Samstag. Art wie in der Liga (top, reg, konf).
  FR.timeCupRound = function (cup, name, ties, rep) {
    var finTime = ['12:15', '13:30', '14:45', '16:00'][FR.seedOf(cup.key) % 4]; // Finaltag der Amateure, je Land eigene Zeit
    var list = cup.key === 'dfb' ? FR.CUP_SLOTS[name] : name === 'Finale' ? [['Sa', finTime, 'top', 1]] : FR.LAND_SLOTS;
    var games = ties.map(function (t) { return [t.h, t.a]; });
    var res = FR.fillSlots(games, list, rep);
    ties.forEach(function (t, i) { t.d = res[i][0]; t.t = res[i][1]; t.k = res[i][2]; if (name === 'Finale' && cup.key === 'dfb') t.n = true; });
  };

  // ---------- Auslosung ----------
  // DFB-Pokal: stärkste Vereine nach Liga, bei gleicher Liga nach Ansehen
  FR.dfbSort = function (season, teams, rep) {
    rep = rep || FR.ansehenAt(season.year);
    return teams.slice().sort(function (a, b) {
      return FR.levelOf(season, a) - FR.levelOf(season, b) || (rep[b] || 0) - (rep[a] || 0);
    });
  };
  // Töpfe der 1. Runde: Profitopf (die besten 32) und Amateurtopf, aus der echten Auslosung, sonst neu berechnet
  FR.dfbPots = function (season, cup) {
    var r = cup.rounds[0], n = cup.teams.length / 2;
    var pots = r && r.ties.length === n ? { pro: r.ties.map(function (t) { return t.a; }), am: r.ties.map(function (t) { return t.h; }) } : null;
    if (!pots) { var all = FR.dfbSort(season, cup.teams); pots = { pro: all.slice(0, n), am: all.slice(n) }; }
    return { pro: FR.dfbSort(season, pots.pro), am: FR.dfbSort(season, pots.am) };
  };
  function lowerHome(a, b, season) {
    var la = FR.levelOf(season, a), lb = FR.levelOf(season, b);
    if (lb > la && lb >= 3) return [b, a];
    return [a, b];
  }
  FR.drawRound = function (season, cup, teams, roundIdx) {
    var rep = FR.ansehenAt(season.year);
    var name = cup.names[roundIdx];
    var rnd = FR.rng(FR.seedOf(season.year + cup.key + roundIdx + ':' + (cup.reroll || 0)));
    var ties = [];
    if (cup.key === 'dfb' && roundIdx === 0) {
      var sorted = FR.dfbSort(season, teams, rep);
      var potA = FR.shuffle(sorted.slice(0, teams.length / 2), rnd);
      var potB = FR.shuffle(sorted.slice(teams.length / 2), rnd);
      potA.forEach(function (a, i) { ties.push({ h: potB[i], a: a }); });
    } else {
      var pool = FR.shuffle(teams, rnd);
      var late = name === 'Halbfinale' || name === 'Finale';
      for (var i = 0; i < pool.length; i += 2) {
        var pair = [pool[i], pool[i + 1]];
        if (!(cup.key === 'dfb' && late)) pair = lowerHome(pair[0], pair[1], season);
        ties.push({ h: pair[0], a: pair[1] });
      }
    }
    ties.forEach(function (t) { t.hg = null; t.ag = null; });
    FR.timeCupRound(cup, name, ties, rep);
    return { name: name, ties: ties };
  };

  // Nächste Runde auslosen, wenn die aktuelle komplett ist
  FR.drawNext = function (season, key) {
    var cup = FR.cupByKey(season, key);
    var last = cup.rounds[cup.rounds.length - 1];
    if (!last || !FR.cupRoundDone(last) || last.name === 'Finale') return false;
    var winners = last.ties.map(FR.cupWinner);
    cup.rounds.push(FR.drawRound(season, cup, winners, cup.rounds.length));
    return true;
  };
  // Erste Runde neu auslosen, solange noch kein Ergebnis drin ist
  FR.redraw = function (season, key) {
    var cup = FR.cupByKey(season, key);
    var r = cup.rounds[cup.rounds.length - 1];
    if (!r || r.ties.some(function (t) { return t.hg != null; })) return false;
    var teams = cup.rounds.length === 1 ? cup.teams : cup.rounds[cup.rounds.length - 2].ties.map(FR.cupWinner);
    cup.reroll = (cup.reroll || 0) + 1;
    cup.rounds[cup.rounds.length - 1] = FR.drawRound(season, cup, teams, cup.rounds.length - 1);
    return true;
  };

  // ---------- Teilnehmer ----------
  function byStrength(season, rep) {
    return function (a, b) { return FR.levelOf(season, a) - FR.levelOf(season, b) || (rep[b] || 0) - (rep[a] || 0); };
  }
  FR.landField = function (season, st, rep, size) {
    var cand = FR.TEAM_LIST.filter(function (t) { return t.bl === st && FR.levelOf(season, t.id) >= 3; }).map(function (t) { return t.id; });
    cand.sort(byStrength(season, rep));
    var n = size;
    while (n > cand.length && n > 2) n /= 2;
    return cand.slice(0, n);
  };

  FR.dfbField = function (season, prev, rep) {
    var field = [], has = {};
    var add = function (id) { if (id && FR.TEAMS[id] && !has[id] && field.length < 64) { has[id] = 1; field.push(id); } };
    var pros = season.leagues.BL.teams.concat(season.leagues.BL2.teams);
    if (!prev) {
      ((globalThis.window || globalThis).FR_DFB_2627 || { ids: [] }).ids.forEach(add);
      pros.slice().sort(byStrength(season, rep)).forEach(add);
    } else {
      pros.forEach(add);
      FR.table(prev, 'BL3').forEach(function (r) { if (field.length < 44 && !has[r.id]) add(r.id); });
      var extra = ['Bayern', 'Nordrhein-Westfalen', 'Niedersachsen', 'Baden-Württemberg'];
      FR.STATES.forEach(function (st) {
        var cup = prev.cups.land && prev.cups.land[st];
        var picks = cup ? [FR.cupChampion(cup), FR.cupFinalist(cup)] : [];
        var need = extra.indexOf(st) >= 0 ? 2 : 1;
        var got = 0;
        picks.forEach(function (id) { if (got < need && id && !has[id]) { add(id); got++; } });
        if (got < need) {
          FR.TEAM_LIST.filter(function (t) { return t.bl === st && !has[t.id]; }).map(function (t) { return t.id; })
            .sort(byStrength(season, rep)).slice(0, need - got).forEach(add);
        }
      });
    }
    FR.TEAM_LIST.map(function (t) { return t.id; }).sort(byStrength(season, rep)).forEach(add);
    return field;
  };

  // Weg in den DFB-Pokal je Verein: {t: liga|sieger|finale|nach, d: Text}. Folgt der Reihenfolge von FR.dfbField.
  FR.dfbVia = function (season) {
    var cup = season.cups.dfb, out = {};
    if (!cup) return out;
    var idx = FR.state.seasons.indexOf(season), prev = idx > 0 ? FR.state.seasons[idx - 1] : null;
    var inField = {};
    cup.teams.forEach(function (id) { inField[id] = 1; });
    var set = function (id, t, d, n) { if (inField[id] && !out[id]) out[id] = { t: t, d: d, n: n || '' }; };
    if (!prev) {
      var R = (globalThis.window || globalThis).FR_DFB_2627 || { ids: [], via: {} };
      var real = {};
      R.ids.forEach(function (id) { real[id] = 1; });
      var H = (globalThis.window || globalThis).FR_HIST;
      cup.teams.forEach(function (id) {
        var v = (R.via || {})[id];
        if (v) { var part = v[1].split(' – '); return set(id, v[0], part[0], part[1]); }
        var h = H && (H.rows[id] || []).filter(function (r) { return r[0] === season.year - 1; })[0];
        if (real[id] && h && h[1] <= 2) return set(id, 'liga', (h[1] === 1 ? 'Bundesliga ' : '2. Bundesliga ') + FR.seasonName(season.year - 1));
        set(id, 'nach', real[id] ? 'reales Teilnehmerfeld' : 'für einen Verein, den es im Rechner nicht gibt');
      });
      return out;
    }
    season.leagues.BL.teams.forEach(function (id) { set(id, 'liga', FR.L.BL.name + ' ' + season.name); });
    season.leagues.BL2.teams.forEach(function (id) { set(id, 'liga', FR.L.BL2.name + ' ' + season.name); });
    var n = Object.keys(out).length;
    FR.table(prev, 'BL3').forEach(function (r) {
      if (n < 44 && inField[r.id] && !out[r.id]) { set(r.id, 'liga', FR.L.BL3.name + ' ' + prev.name + ', Platz ' + r.pl); n++; }
    });
    var extra = ['Bayern', 'Nordrhein-Westfalen', 'Niedersachsen', 'Baden-Württemberg'];
    FR.STATES.forEach(function (st) {
      var lc = prev.cups.land && prev.cups.land[st];
      if (!lc) return;
      var champ = FR.cupChampion(lc), fin = FR.cupFinalist(lc), need = extra.indexOf(st) >= 0 ? 2 : 1, got = 0;
      [champ, fin].forEach(function (id) {
        if (got >= need || !id || !inField[id] || out[id]) return;
        if (id === champ) set(id, 'sieger', st);
        else set(id, 'finale', st, out[champ] && out[champ].t !== 'sieger' ? 'Sieger ' + FR.nameOf(champ) + ' schon dabei' : 'zweiter Startplatz des Landes');
        got++;
      });
    });
    cup.teams.forEach(function (id) { set(id, 'nach', 'freier Platz, nach Liga und Ansehen'); });
    return out;
  };

  FR.setupCups = function (season, prev, rep, cal) {
    cal = cal || FR.buildCalendar();
    var dfbTeams = FR.dfbField(season, prev, rep);
    season.cups.dfb = { key: 'dfb', name: 'DFB-Pokal', teams: dfbTeams, names: DFB_ROUNDS.slice(),
      weeks: cal.dfb.slice(), rounds: [] };
    season.cups.dfb.rounds.push(FR.drawRound(season, season.cups.dfb, dfbTeams, 0));
    season.cups.land = {};
    var size = (FR.state && FR.state.settings && FR.state.settings.landSize) || 16;
    FR.STATES.forEach(function (st) {
      var teams = FR.landField(season, st, rep, size);
      if (teams.length < 2) return;
      var names = FR.roundNames(teams.length);
      var cup = { key: st, name: 'Landespokal ' + st, teams: teams, names: names,
        weeks: cal.land.slice(-names.length), rounds: [] };
      cup.rounds.push(FR.drawRound(season, cup, teams, 0));
      season.cups.land[st] = cup;
    });
  };

  // Wie weit kam ein Verein? Für Ansehen und Statistik.
  FR.cupReach = function (cup) {
    var reach = {};
    cup.rounds.forEach(function (r, i) {
      r.ties.forEach(function (t) { reach[t.h] = r.name; reach[t.a] = r.name; });
    });
    var champ = FR.cupChampion(cup);
    if (champ) reach[champ] = 'Sieger';
    return reach;
  };
})(globalThis.FR = globalThis.FR || {});
