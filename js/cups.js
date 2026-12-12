/* Fußballrechner – DFB-Pokal und Landespokale: Teilnehmer, Auslosung, Runden, Sieger. */
(function (FR) {
  'use strict';

  var DFB_ROUNDS = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
  var DFB_KEYS = ['r1', 'r2', 'af', 'vf', 'hf', 'final'];

  FR.roundNames = function (size) {
    var all = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
    var k = Math.round(Math.log(size) / Math.LN2);
    if (k >= 6) return all.slice();
    if (k === 5) return ['1. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
    return all.slice(6 - k);
  };

  // Sieger eines Pokalspiels (90 Min., Verlängerung, Elfmeterschießen)
  FR.cupWinner = function (t) {
    if (!t || t.hg == null || t.ag == null) return null;
    if (t.hg !== t.ag) return t.hg > t.ag ? t.h : t.a;
    if (t.eh != null && t.ea != null && t.eh !== t.ea) return t.eh > t.ea ? t.h : t.a;
    if (t.eh != null && t.ea != null && t.ph != null && t.pa != null && t.ph !== t.pa) return t.ph > t.pa ? t.h : t.a;
    return null;
  };
  FR.cupScore = function (t) {
    if (t.hg == null) return '–:–';
    var s = t.hg + ':' + t.ag;
    if (t.hg === t.ag && t.eh != null) {
      s = t.eh + ':' + t.ea + ' n.V.';
      if (t.eh === t.ea && t.ph != null) s += ', ' + t.ph + ':' + t.pa + ' i.E.';
    }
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
  function attractive(ties, rep) {
    return ties.map(function (t, i) { return { t: t, s: (rep[t.h] || 0) + (rep[t.a] || 0), i: i }; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; });
  }
  // Wochentage: 1. Runde am Wochenende (Fr bis Mo), danach Di/Mi, Finale am Samstag
  function timeDfb(ties, key, rep) {
    var order = attractive(ties, rep);
    if (key === 'r1') {
      var slots = [['Fr', '20:45'], ['Sa', '18:30'], ['So', '18:30'], ['Mo', '20:45'], ['Fr', '18:00'], ['Fr', '18:00'], ['Mo', '18:00'], ['Mo', '18:00']];
      for (var i = 0; i < 12; i++) slots.push(['Sa', '15:30']);
      for (var j = 0; j < 8; j++) slots.push(['So', '15:30']);
      for (var k = 0; k < 4; k++) slots.push(['Sa', '13:00']);
      order.forEach(function (o, n) { var s = slots[n] || ['Sa', '15:30']; o.t.d = s[0]; o.t.t = s[1]; });
    } else if (key === 'final') {
      order.forEach(function (o) { o.t.d = 'Sa'; o.t.t = '20:00'; o.t.n = true; });
    } else {
      order.forEach(function (o, n) {
        o.t.d = n % 2 === 0 ? 'Mi' : 'Di';
        o.t.t = n < 2 || n % 4 < 2 ? '20:45' : '18:00';
      });
    }
  }
  function timeLand(ties, name, rep) {
    var order = attractive(ties, rep);
    order.forEach(function (o, n) {
      if (name === 'Finale') { o.t.d = 'Sa'; o.t.t = ['12:15', '13:30', '14:45', '16:00'][FR.seedOf(o.t.h) % 4]; }
      else { o.t.d = 'Mi'; o.t.t = n === 0 ? '19:30' : '19:00'; }
    });
  }

  // ---------- Auslosung ----------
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
      var sorted = teams.slice().sort(function (a, b) {
        return FR.levelOf(season, a) - FR.levelOf(season, b) || (rep[b] || 0) - (rep[a] || 0);
      });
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
    if (cup.key === 'dfb') timeDfb(ties, DFB_KEYS[DFB_ROUNDS.indexOf(name)], rep);
    else timeLand(ties, name, rep);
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
