/* Fußballrechner – Seiten des Bundesland-Pokals: Übersicht (Ablauf und Länder), Qualifikation, Ligaphase, K.-o.-Runde
   mit Turnierbaum, Koeffizient, Siegerliste. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc, B = FR.BP;

  var TABS = [['uebersicht', 'Übersicht'], ['quali', 'Qualifikation'], ['ligaphase', 'Ligaphase'], ['ko', 'K.-o.-Runde'], ['koeffizient', 'Koeffizient'], ['sieger', 'Siegerliste']];
  var QK = ['Q1', 'Q2', 'Q3', 'PO'], KOK = ['KP', 'AF', 'VF', 'HF', 'F'];
  var ENTRY = { LP: 'direkt in der Ligaphase', PO: 'Play-off-Runde', Q3: '3. Qualifikationsrunde', Q2: '2. Qualifikationsrunde', Q1: '1. Qualifikationsrunde' };
  var ENTRY_SHORT = { LP: 'Ligaphase', PO: 'Play-off', Q3: '3. Quali', Q2: '2. Quali', Q1: '1. Quali' };

  UI.pages.bp = function (route) {
    var season = UI.viewSeason(), cur = FR.current(FR.state);
    var tab = TABS.some(function (t) { return t[0] === route[1]; }) ? route[1] : 'uebersicht';
    var bp = season.bp;
    var champ = bp && FR.bpChampion(bp);
    var head = '<div class="page-head"><h1>Bundesland-Pokal</h1><span class="sub">' + season.name + (bp ? ' · ' + bp.order.length + ' Vereine aus 16 Ländern · Ligaphase mit 32' : '') + '</span><span class="grow"></span>' +
      (champ ? '<span class="badge gold bp-win">Sieger: ' + esc(FR.nameOf(champ)) + '</span>' : bp && bp.holder ? '<span class="badge bp-holder">Titelverteidiger: ' + esc(FR.nameOf(bp.holder)) + '</span>' : '') + '</div>' +
      '<div class="tabs">' + TABS.map(function (t) { return '<a href="#/bp/' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
    if (tab === 'sieger') return head + UI.bpWinners();
    if (!bp) {
      if (season !== cur) return head + '<div class="card"><div class="empty">In der Saison ' + season.name + ' gab es den Bundesland-Pokal noch nicht.</div></div>';
      // Vorschau: der Wettbewerb beginnt mit der nächsten neuen Saison
      var next = season.year + 1, plan = FR.bpPlan(next, FR.ansehenAt(season.year), null);
      var info = '<div class="banner bp-banner"><strong>Neu: Der Bundesland-Pokal startet mit der Saison ' + FR.seasonName(next) + '.</strong><span class="grow"></span><span>Vorschau mit dem Ansehen von heute. Wer wirklich dabei ist, steht zu Beginn der neuen Saison fest.</span></div>';
      if (tab === 'koeffizient') return head + info + UI.bpCoefPage(null, plan, next);
      return head + info + '<div class="grid">' + flowCard(null, plan) + statesCard(null, plan) + '</div>';
    }
    if (tab === 'quali') return head + qualiPage(season, route);
    if (tab === 'ligaphase') return head + leaguePage(season, route);
    if (tab === 'ko') return head + koPage(season, route);
    if (tab === 'koeffizient') return head + UI.bpCoefPage(season, bp, season.year);
    return head + '<div class="grid">' + flowCard(season, bp) + statesCard(season, bp) + rulesCard() + '</div>';
  };

  // ---------- Übersicht: Ablauf ----------
  function flowCard(season, bp) {
    var fresh = {};
    bp.order.forEach(function (id) { var e = bp.field[id].entry; fresh[e] = (fresh[e] || 0) + 1; });
    var cur = season ? FR.bpCurrent(bp) : null, carry = 0;
    var box = function (k, n, lines, cls) {
      var st = season && season.bp.st[k], done = season && FR.bpStageDone(bp, k);
      var state = done ? 'done' : k === cur ? 'now' : '';
      return '<a class="bp-st ' + (cls || '') + ' ' + state + '" href="#/bp/' + (QK.indexOf(k) >= 0 ? 'quali/' + k : k === 'LP' ? 'ligaphase' : 'ko/' + k) + '"' + (st || !season ? '' : ' title="Noch nicht ausgelost"') + '>' +
        '<span class="bp-st-n">' + esc(B.shorts[k]) + (done ? ' <i>✓</i>' : k === cur ? ' <i class="now">läuft</i>' : '') + '</span><b>' + n + '</b><small>Vereine</small>' + lines.map(function (l) { return '<em>' + l + '</em>'; }).join('') + '</a>';
    };
    var arrow = '<span class="bp-arr">›</span>';
    var q = QK.map(function (k) {
      var n = (fresh[k] || 0) + carry, line = [];
      if (fresh[k]) line.push('+' + fresh[k] + ' steigen ein');
      if (carry) line.push(carry + ' aus der Runde davor');
      carry = n / 2;
      line.push('Hin- und Rückspiel');
      return box(k, n, line, 'q');
    }).join(arrow);
    var lp = box('LP', 32, [(fresh.LP || 0) + ' direkt, ' + carry + ' aus der Quali', '8 Spieltage, je 8 Gegner'], 'lp');
    var ko = [['KP', 16, ['Platz 9–24', 'Hin- und Rückspiel']], ['AF', 16, ['Platz 1–8 und 8 Sieger', 'Hin- und Rückspiel']], ['VF', 8, ['Hin- und Rückspiel']], ['HF', 4, ['Hin- und Rückspiel']], ['F', 2, ['ein Spiel, neutral']]]
      .map(function (x) { return box(x[0], x[1], x[2], 'ko'); }).join(arrow);
    return '<div class="card bp-flow-card"><div class="card-head"><h2>So läuft der Bundesland-Pokal</h2><span class="grow"></span><span class="muted">wie die Champions League: Qualifikation, Ligaphase mit 32 Vereinen, K.-o.-Runde</span></div>' +
      '<div class="bp-flow"><div class="bp-grp" style="flex:4"><span class="bp-grp-h">Qualifikation</span><div class="bp-row">' + q + '</div></div>' + arrow +
      '<div class="bp-grp" style="flex:1.25"><span class="bp-grp-h">Ligaphase</span><div class="bp-row">' + lp + '</div></div>' + arrow +
      '<div class="bp-grp" style="flex:5"><span class="bp-grp-h">K.-o.-Runde</span><div class="bp-row">' + ko + '</div></div></div>' +
      '<div class="legend bp-flow-leg"><span class="muted">Platz 25–32 der Ligaphase scheidet aus. Unter der Woche (Di/Mi): Qualifikation im Sommer, Ligaphase bis zur Winterpause, K.-o.-Runde im Frühjahr, Finale an einem Samstag nach den Pokalfinals.</span></div></div>';
  }

  // ---------- Übersicht: Länder, Koeffizient, Startplätze, Vereine ----------
  // Text zu einer Startliste, z. B. ['LP','LP','LP','Q2','Q1'] → „5 Vereine: 3 direkt in der Ligaphase, einer in die 2. Runde, einer in die 1. Runde“
  var ROUND_IN = { PO: 'Play-off-Runde', Q3: '3. Runde', Q2: '2. Runde', Q1: '1. Runde' };
  function accessText(entry) {
    var c = {};
    entry.forEach(function (e) { c[e] = (c[e] || 0) + 1; });
    var parts = [];
    if (c.LP) parts.push(c.LP + ' direkt in der Ligaphase');
    ['PO', 'Q3', 'Q2', 'Q1'].forEach(function (k) { if (c[k]) parts.push((c[k] === 1 ? 'einer' : c[k]) + ' in die ' + ROUND_IN[k]); });
    return entry.length + ' Vereine: ' + parts.join(', ');
  }
  UI.bpAccessText = accessText;
  function statesCard(season, bp) {
    var out = season ? FR.bpOutcome(season) : {};
    var max = Math.max.apply(null, bp.states.map(function (s) { return s.coef; }).concat([1]));
    var byState = {};
    bp.order.forEach(function (id) { (byState[bp.field[id].st] || (byState[bp.field[id].st] = [])).push(id); });
    // Gruppen: Länder mit derselben Startliste (aus den echten Teilnehmern, Tausch des Titelverteidigers eingeschlossen)
    var groups = [];
    bp.states.forEach(function (s) {
      var sig = (byState[s.st] || []).map(function (id) { return bp.field[id].entry; }).join(',');
      var g = groups[groups.length - 1];
      if (!g || g.sig !== sig) groups.push(g = { sig: sig, list: [] });
      g.list.push(s);
    });
    var rows = groups.map(function (g) {
      var a = g.list[0].rank, b = g.list[g.list.length - 1].rank;
      return '<div class="bp-tier"><b>Rang ' + a + (b > a ? '–' + b : '') + '</b> ' + esc(accessText(g.sig.split(','))) + '</div>' + g.list.map(function (s) {
        var clubs = (byState[s.st] || []).map(function (id) { return clubCell(season, bp, id, out[id]); }).join('');
        return '<div class="bp-state"><span class="bp-rk">' + s.rank + '.</span><span class="bp-sn"><b>' + esc(s.st) + '</b></span>' +
          '<span class="bp-coef" title="Landeskoeffizient: Punkte der letzten 5 Saisons"><i style="width:' + (100 * s.coef / max).toFixed(1) + '%"></i><b>' + UI.num1(s.coef) + '</b></span>' +
          '<span class="bp-clubs">' + clubs + '</span></div>';
      }).join('');
    }).join('');
    var legend = ['LP', 'PO', 'Q3', 'Q2', 'Q1'].map(function (k) { return '<span class="bp-ek e-' + k + '">' + ENTRY[k] + '</span>'; }).join('') +
      (season ? '<span class="bp-ek st-out">ausgeschieden</span><span class="bp-ek st-win">Sieger</span>' : '');
    return '<div class="card"><div class="card-head"><h2>Länder und Startplätze</h2><span class="grow"></span><span class="muted">Je Land die Vereine mit dem meisten Ansehen' + (bp.holder ? ', der Titelverteidiger immer als Erster seines Landes und immer direkt' : '') + '. Die Rangliste der Länder (Koeffizient) entscheidet, wie viele mitspielen und wo sie einsteigen.</span></div>' +
      '<div class="bp-states">' + rows + '</div><div class="legend bp-legend">' + legend + '</div></div>';
  }
  function clubCell(season, bp, id, o) {
    var f = bp.field[id], cls = 'bp-club e-' + f.entry, sub;
    if (!season) sub = ENTRY_SHORT[f.entry];
    else if (o.win) { cls += ' st-win'; sub = 'Sieger'; }
    else if (o.out) { cls += ' st-out'; sub = 'raus: ' + B.shorts[o.k] + (o.k === 'LP' && o.pl ? ' (' + o.pl + '.)' : ''); }
    else {
      sub = B.shorts[o.k];
      if (o.k === 'LP' && o.pl && FR.bpStageHasResults(bp, 'LP')) sub += ' · ' + o.pl + '.';
      if (!bp.st[o.k] && o.k !== 'LP') sub = 'ab ' + B.shorts[o.k];
      cls += ' st-in';
    }
    var tip = FR.nameOf(id) + ' · ' + f.cr + '. im Land nach Ansehen (' + FR.fmt(f.rep) + ') · Einstieg: ' + ENTRY[f.entry] + ' · Vereinskoeffizient ' + UI.num1(f.coef) + (bp.holder === id ? ' · Titelverteidiger' : '');
    return '<a class="' + cls + '" href="#/verein/' + id + '" title="' + esc(tip) + '">' + UI.crest(id) + '<span class="bp-cn"><b>' + esc(FR.shortName(id)) + (bp.holder === id ? ' <i class="tv">TV</i>' : '') + '</b><small>' + esc(sub) + '</small></span></a>';
  }
  function rulesCard() {
    var fl = FR.bpFlow();
    var acc = B.access.map(function (a) { return '<li><b>Rang ' + a.from + '–' + a.to + ':</b> ' + esc(accessText(a.entry)) + '</li>'; }).join('');
    return '<div class="card"><div class="card-head"><h2>Regeln</h2></div><div class="card-body bp-rules">' +
      '<p><b>Teilnehmer und Startplätze.</b> Wie bei der UEFA entscheidet die Rangliste der Länder (Koeffizient der letzten 5 Saisons), wie viele Vereine ein Land schickt und wo sie einsteigen. Es spielen die Vereine mit dem meisten Ansehen zu Saisonbeginn, egal in welcher Liga, die besten zuerst direkt.</p><ul class="bp-acc">' + acc + '</ul>' +
      '<p>Zusammen ' + (fl.direct + fl.rounds.reduce(function (a, r) { return a + r.fresh; }, 0)) + ' Vereine, ' + fl.direct + ' direkt in der Ligaphase, ' + fl.quali + ' über die Qualifikation: ' +
        fl.rounds.map(function (r) { return ROUND_IN[r.k].replace('Runde', 'Runde') + ' ' + (r.carry ? r.carry + ' + ' + r.fresh : r.fresh) + ' → ' + r.out; }).join(', ') + '. Der Titelverteidiger ist immer dabei und immer direkt (hat sein Land keinen direkten Platz, tauscht er mit dem direkten Verein des schwächsten Landes, das einen hat).</p>' +
      '<p><b>Nie zwei aus demselben Land</b> in der Qualifikation, in der Ligaphase und in den K.-o.-Play-offs. Ab dem Achtelfinale ist alles möglich.</p>' +
      '<p><b>Qualifikation.</b> Hin- und Rückspiel, gesetzt gegen ungesetzt (nach Vereinskoeffizient).</p>' +
      '<p><b>Ligaphase.</b> 4 Töpfe zu je 8 nach Vereinskoeffizient (der Titelverteidiger in Topf 1). Jeder spielt gegen 2 Vereine aus jedem Topf, einmal zu Hause, einmal auswärts: 8 Spiele, 4 Heimspiele. Höchstens 2 Gegner aus demselben Land. Jeder spielt streng abwechselnd zu Hause und auswärts (H-A-H-A oder A-H-A-H).</p>' +
      '<p><b>Tabelle.</b> Punkte, Tordifferenz, Tore, Auswärtstore, Siege, Auswärtssiege, Punkte der Gegner, deren Tordifferenz und Tore, dann der Vereinskoeffizient. Platz 1–8 direkt ins Achtelfinale, 9–24 in die K.-o.-Play-offs (9/10 gegen 23/24, 11/12 gegen 21/22 …; ginge das nur mit zwei Vereinen aus demselben Land, wird mit der Nachbargruppe getauscht), 25–32 ausgeschieden.</p>' +
      '<p><b>K.-o.-Runde.</b> Fester Turnierbaum wie in der Champions League: Platz 1 und 2 treffen im Achtelfinale auf die Sieger der Play-offs 15/16 gegen 17/18 usw. und können sich erst im Finale begegnen. Hin- und Rückspiel, keine Auswärtstorregel, bei Gleichstand Verlängerung und Elfmeterschießen. Das Rückspiel hat der in der Ligaphase Bessere zu Hause. Finale: ein Spiel, neutraler Platz.</p>' +
      '<p><b>Auslosung.</b> Ist eine Runde fertig gespielt, springt die Seite zur nächsten. Dort startet die Auslosung auf Knopfdruck und zieht Team für Team im eingestellten Tempo (Hauptmenü → Einstellungen); „Nächstes Team“ zieht einzeln, „Alles zeigen“ deckt alles auf, „Auslosung ansehen“ spielt sie später noch einmal ab.</p></div></div>';
  }

  // ---------- Duelle mit Hin- und Rückspiel ----------
  function tieGames(season, k, editable) {
    var st = season.bp.st[k];
    var legs = [0, 1].map(function (li) {
      return UI.slotList(st.ties.map(function (t, ti) {
        var m = t.legs[li], key = 'B|' + k + '|' + ti + '|' + li;
        var o = { h: m[0], a: m[1], hg: m[2], ag: m[3], key: key, editable: editable };
        if (li === 1) {
          var x = t.ext || {};
          o.flag = UI.koFlag(key, { level: FR.tieNeedsExtra(t), nv: x.nv, ph: x.ph, pa: x.pa }, editable);
          if (FR.played(t.legs[0])) o.bottom = 'Hinspiel ' + t.legs[0][3] + ':' + t.legs[0][2];
          o.winner = FR.tieWinner(t);
        }
        return { n: ti, wd: m[4], time: m[5], kind: m[6] || '', html: UI.gameRow(o) };
      }));
    });
    return '<div class="bp-legs"><div><div class="bp-leg-h">Hinspiele</div><div class="games">' + legs[0] + '</div></div><div><div class="bp-leg-h">Rückspiele</div><div class="games">' + legs[1] + '</div></div></div>';
  }
  function finalGame(season, editable) {
    var t = season.bp.st.F.ties[0], key = 'B|F|0|0';
    var o = { h: t.h, a: t.a, hg: t.hg, ag: t.ag, key: key, editable: editable, neutral: true, winner: FR.cupWinner(t),
      flag: UI.koFlag(key, { level: t.hg != null && t.ag != null && t.hg === t.ag, nv: t.nv, ph: t.ph, pa: t.pa }, editable), bottom: 'neutraler Platz' };
    return '<div class="games">' + UI.slotList([{ n: 0, wd: t.d, time: t.t, kind: 'top', neutral: true, html: UI.gameRow(o) }]) + '</div>';
  }
  // Runde mit Auswahl, Knöpfen und den Spielen
  function roundCard(season, keys, k, base) {
    var bp = season.bp, st = bp.st[k];
    var opts = keys.map(function (x) {
      var has = !!bp.st[x], done = has && FR.bpStageDone(bp, x);
      return '<option value="' + base + '/' + x + '"' + (x === k ? ' selected' : '') + (has ? '' : ' disabled') + '>' + esc(B.names[x]) + (done ? ' ✓' : has ? '' : ' (noch offen)') + '</option>';
    }).join('');
    var i = keys.indexOf(k), prev = keys[Math.max(0, i - 1)], next = keys[Math.min(keys.length - 1, i + 1)];
    var nav = '<a class="btn small" href="' + base + '/' + prev + '" aria-label="Vorherige Runde">‹</a><select class="field" data-nav>' + opts + '</select><a class="btn small" href="' + base + '/' + next + '" aria-label="Nächste Runde">›</a>';
    if (!st) return '<div class="card round"><div class="card-head">' + nav + '</div><div class="empty">' + esc(B.names[k]) + ': wird ausgelost, sobald ' + (k === 'KP' || k === 'AF' && !bp.st.KP ? 'die Ligaphase' : 'die Runde davor') + ' fertig ist.</div></div>';
    if (drawMode(season, k)) return drawCard(season, k, nav);
    var editable = FR.bpEditable(season, k), done = FR.bpStageDone(bp, k), btns = '';
    var n = st.ties.filter(function (t) { return FR.bpTieWinner(t); }).length;
    if (FR.bpHasDraw(k)) btns += '<button class="btn small" data-act="bpReplay" data-k="' + k + '" title="Die Auslosung noch einmal Los für Los ansehen">Auslosung ansehen</button>';
    if (editable && !FR.bpStageHasResults(bp, k) && FR.bpHasDraw(k)) btns += '<button class="btn small" data-act="bpRedraw" data-k="' + k + '">Neu auslosen</button>';
    if (editable && !done) btns += '<button class="btn small" data-act="bpSim" data-k="' + k + '" title="Alle offenen Spiele dieser Runde auswürfeln (reiner Zufall)">Runde simulieren</button>';
    var stale = st.stale ? '<div class="card-body note">Achtung: Die Runde davor hat sich geändert, die Paarungen passen nicht mehr. Lösche die Ergebnisse dieser Runde, dann wird neu ausgelost.</div>' : '';
    return '<div class="card round"><div class="card-head">' + nav + '<span class="tag">' + n + ' von ' + st.ties.length + ' entschieden</span><span class="grow"></span>' + btns + '</div>' +
      (k === 'F' ? finalGame(season, editable) : tieGames(season, k, editable)) + stale + '</div>';
  }

  // ---------- Auslosung zum Zuschauen ----------
  // Eine frisch ausgeloste Runde wird Los für Los aufgedeckt (Ergebnis steht schon fest, nur die Anzeige läuft).
  // Danach gilt sie als gezeigt; „Auslosung ansehen“ spielt sie noch einmal ab.
  function replayKey(season, k) { return 'bpdraw:' + season.year + ':' + k; }
  function drawMode(season, k) { return FR.bpDrawPending(season.bp, k) || !!UI.opts[replayKey(season, k)]; }
  UI.bpDrawMode = drawMode;
  UI.drawState = UI.drawState || {};
  function seq(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function showOrder(season, k, n) {
    return FR.shuffle(seq(n), FR.rng(FR.seedOf(season.year + ':bpshow:' + k + ':' + ((season.bp.reroll || {})[k] || 0))));
  }
  function potList(title, ids, label, note) {
    return '<div class="dr-pot"><div class="dr-pot-h"><b>' + title + '</b>' + (note ? '<span>' + note + '</span>' : '') + '</div>' + ids.map(function (id) {
      return '<span class="dr-t" data-id="' + id + '">' + UI.crest(id, 'sm') + '<b>' + esc(FR.shortName(id)) + '</b><small>' + esc(label(id)) + '</small></span>';
    }).join('') + '</div>';
  }
  function side(id, lab) { return '<span class="dr-c">' + UI.crest(id) + '<span><b>' + esc(FR.nameOf(id)) + '</b><small>' + esc(lab) + '</small></span></span>'; }
  function drawCard(season, k, nav) {
    var bp = season.bp, st = bp.st[k], f = bp.field, items = [], pots = '', hint = '', rank = {};
    if (bp.st.LP && k !== 'LP' && QK.indexOf(k) < 0) FR.bpTable(season).forEach(function (r) { rank[r.id] = r.pl; });
    var coefLab = function (id) { return f[id].st + ' · ' + UI.num1(f[id].coef); };
    var plLab = function (id) { return rank[id] + '. Platz · ' + f[id].st; };
    if (QK.indexOf(k) >= 0) {
      var half = st.entrants.length / 2;
      pots = potList('Gesetzt', st.entrants.slice(0, half), coefLab, 'Vereinskoeffizient') + potList('Ungesetzt', st.entrants.slice(half), coefLab, 'Vereinskoeffizient');
      hint = 'Je ein Gesetzter gegen einen Ungesetzten, nie zwei Vereine aus demselben Land. Wer links steht, hat das Hinspiel zu Hause.';
      items = showOrder(season, k, st.ties.length).map(function (ti) { var t = st.ties[ti]; return [t.legs[0][0], t.legs[0][1], coefLab]; });
    } else if (k === 'KP') {
      var hi = st.ties.map(function (t) { return t.legs[1][0]; }).sort(function (a, b) { return rank[a] - rank[b]; });
      var lo = st.ties.map(function (t) { return t.legs[0][0]; }).sort(function (a, b) { return rank[a] - rank[b]; });
      pots = potList('Platz 9–16', hi, plLab, 'Rückspiel zu Hause') + potList('Platz 17–24', lo, plLab, 'Hinspiel zu Hause');
      hint = '9/10 gegen 23/24, 11/12 gegen 21/22, 13/14 gegen 19/20, 15/16 gegen 17/18, nie zwei Vereine aus demselben Land (geht es in einer Gruppe nicht, wird mit der Nachbargruppe getauscht).';
      items = st.ties.slice().sort(function (a, b) { return rank[a.legs[1][0]] - rank[b.legs[1][0]]; }).map(function (t) { return [t.legs[0][0], t.legs[0][1], plLab]; });
    } else if (k === 'AF') {
      var top = FR.bpTable(season).slice(0, 8).map(function (r) { return r.id; });
      var kpw = bp.st.KP.ties.map(FR.bpTieWinner);
      pots = potList('Platz 1–8', top, plLab, 'Rückspiel zu Hause') + potList('Sieger der Play-offs', kpw, plLab, 'Hinspiel zu Hause');
      hint = 'Fester Turnierbaum: 1/2 gegen die Sieger aus 15/16–17/18, 3/4 gegen 13/14–19/20, 5/6 gegen 11/12–21/22, 7/8 gegen 9/10–23/24. Gelost wird nur, wer von beiden auf welchen trifft. Ab hier sind Duelle aus demselben Land möglich.';
      items = showOrder(season, k, st.ties.length).map(function (ti) { var t = st.ties[ti]; return [t.legs[0][0], t.legs[0][1], plLab]; });
    } else if (k === 'LP') return lpDrawCard(season, nav);
    // Team für Team: erst der eine, dann sein Gegner
    var list = items.map(function (x, i) {
      return '<div class="dr-i"><span class="dr-n">' + (i + 1) + '</span><span class="dr-p" data-ids="' + x[0] + '">' + side(x[0], x[2](x[0])) + '</span><span class="dr-vs">–</span><span class="dr-p" data-ids="' + x[1] + '">' + side(x[1], x[2](x[1])) + '</span></div>';
    }).join('');
    return drawFrame(season, k, nav, '<div class="dr-body"><div class="dr-pots two">' + pots + '</div><div class="dr-list">' + list + '</div></div>', hint, items.length * 2);
  }
  // Geschwindigkeit der Auslosung (Einstellungen im Hauptmenü): Sekunden je Los
  UI.DRAW_SPEEDS = [['langsam', 2200, 'Langsam'], ['normal', 1300, 'Normal'], ['schnell', 650, 'Schnell'], ['blitz', 300, 'Sehr schnell']];
  UI.drawMs = function () {
    var v = FR.state.settings.drawSpeed, x = UI.DRAW_SPEEDS.filter(function (d) { return d[0] === v; })[0] || UI.DRAW_SPEEDS[1];
    return x[1];
  };
  function drawFrame(season, k, nav, body, hint, n) {
    var key = replayKey(season, k) + ':' + ((season.bp.reroll || {})[k] || 0);
    UI.after = UI.drawPlay;
    return '<div class="card round dr" data-dr="' + key + '" data-k="' + k + '" data-y="' + season.year + '">' +
      '<div class="card-head">' + (nav || '<h2>' + esc(B.names[k]) + '</h2>') + '<span class="dr-badge">Auslosung</span><span class="grow"></span><span class="dr-count">0 von ' + n + '</span>' +
      '<button class="btn small pri" data-act="drPlay">Auslosung starten</button><button class="btn small" data-act="drNext" title="Ein Los ziehen">Nächstes Team</button><button class="btn small" data-act="drAll">Alles zeigen</button></div>' +
      '<div class="card-body note dr-hint">' + esc(hint) + ' Tempo: ' + esc(speedName()) + ' (einstellbar im Hauptmenü unter Einstellungen).</div>' + body +
      '<div class="dr-foot" hidden><span>Auslosung fertig.</span><button class="btn pri" data-act="drDone" data-k="' + k + '">Zu den Spielen</button></div></div>';
  }
  function speedName() { var v = UI.drawMs(); var x = UI.DRAW_SPEEDS.filter(function (d) { return d[1] === v; })[0]; return x[2] + ', ' + UI.num1(v / 1000) + ' s je Team'; }
  // Ligaphase: Topf für Topf wird jeder Verein gezogen und bekommt seine 8 Gegner (je 2 aus jedem Topf, H und A)
  function lpDrawCard(season, nav) {
    var bp = season.bp, lp = bp.st.LP, potOf = {}, opp = {};
    lp.pots.forEach(function (p, i) { p.forEach(function (id) { potOf[id] = i; }); });
    lp.teams.forEach(function (id) { opp[id] = [[], [], [], []]; });
    lp.days.forEach(function (d, di) { d.forEach(function (m) { opp[m[0]][potOf[m[1]]].push([m[1], 1, di]); opp[m[1]][potOf[m[0]]].push([m[0], 0, di]); }); });
    var pots = lp.pots.map(function (p, i) { return potList('Topf ' + (i + 1), p, function (id) { return bp.field[id].st; }); }).join('');
    var order = [];
    lp.pots.forEach(function (p, i) { showOrder(season, 'LP' + i, p.length).forEach(function (j) { order.push(p[j]); }); });
    var list = order.map(function (id, i) {
      var cells = opp[id].map(function (l, pi) {
        l.sort(function (a, b) { return b[1] - a[1]; });
        return '<span class="dr-op"><em>T' + (pi + 1) + '</em>' + l.map(function (o) {
          return '<span class="dr-o ' + (o[1] ? 'h' : 'a') + '" title="' + esc((o[1] ? 'Zu Hause gegen ' : 'Auswärts bei ') + FR.nameOf(o[0]) + ' (' + FR.team(o[0]).bl + '), ' + (o[2] + 1) + '. Spieltag') + '">' + UI.crest(o[0], 'sm') + '<small>' + (o[1] ? 'H' : 'A') + '</small></span>';
        }).join('') + '</span>';
      }).join('');
      return '<div class="dr-i dr-lp dr-p" data-ids="' + id + '"><span class="dr-n">' + (i + 1) + '</span><span class="dr-c">' + UI.crest(id) + '<span><b>' + esc(FR.nameOf(id)) + '</b><small>Topf ' + (potOf[id] + 1) + ' · ' + esc(bp.field[id].st) + '</small></span></span>' + cells + '</div>';
    }).join('');
    return drawFrame(season, 'LP', nav, '<div class="dr-body"><div class="dr-pots four">' + pots + '</div><div class="dr-list">' + list + '</div></div>',
      'Topf für Topf wird jeder Verein gezogen und bekommt seine 8 Gegner: je 2 aus jedem Topf, einer zu Hause (H), einer auswärts (A). Nie aus dem eigenen Land, höchstens 2 aus einem Land, und jeder spielt streng abwechselnd zu Hause und auswärts.', order.length);
  }
  // Abspielen: erst auf Knopfdruck. „Auslosung starten“ zieht Team für Team im eingestellten Tempo (Pause möglich),
  // „Nächstes Team“ zieht genau eins, „Alles zeigen“ deckt alles auf. Am Ende gilt die Auslosung als gezeigt.
  UI.drawPlay = function () {
    var el = document.querySelector('.dr[data-dr]');
    clearInterval(UI.drawTimer);
    if (!el) return;
    var key = el.getAttribute('data-dr'), k = el.getAttribute('data-k'), units = el.querySelectorAll('.dr-p'), n = units.length;
    var pots = el.querySelectorAll('.dr-t'), st = UI.drawState[key] || (UI.drawState[key] = { i: 0, run: false });
    var playBtn = el.querySelector('[data-act="drPlay"]');
    var show = function (upTo, scroll) {
      var gone = {}, cur = {};
      for (var j = 0; j < n; j++) {
        var on = j < upTo, item = units[j].closest('.dr-i');
        units[j].classList.toggle('on', on);
        if (on) units[j].getAttribute('data-ids').split(',').forEach(function (id) { gone[id] = 1; if (j === upTo - 1) cur[id] = 1; });
        if (item !== units[j]) item.classList.toggle('on', on || item.querySelector('.dr-p.on') != null);
        else item.classList.toggle('on', on);
        item.classList.toggle('cur', j === upTo - 1 || (item !== units[j] && units[upTo - 1] && units[upTo - 1].closest('.dr-i') === item));
      }
      Array.prototype.forEach.call(pots, function (p) { var id = p.getAttribute('data-id'); p.classList.toggle('gone', !!gone[id] && !cur[id]); p.classList.toggle('pick', !!cur[id]); });
      var c = el.querySelector('.dr-count'); if (c) c.textContent = Math.min(upTo, n) + ' von ' + n;
      if (scroll && upTo > 0 && upTo <= n) { var it = units[upTo - 1].closest('.dr-i'), r = it.getBoundingClientRect(); if (r.bottom > window.innerHeight || r.top < 0) it.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      if (playBtn) playBtn.textContent = upTo === 0 && !st.run ? 'Auslosung starten' : st.run ? 'Pause' : 'Weiter';
    };
    var finish = function () {
      st.run = false;
      el.querySelector('.dr-foot').hidden = false;
      Array.prototype.forEach.call(el.querySelectorAll('[data-act="drPlay"],[data-act="drNext"],[data-act="drAll"]'), function (b) { b.hidden = true; });
      var season = FR.current(FR.state);
      if (season.year === +el.getAttribute('data-y') && season.bp && FR.bpDrawPending(season.bp, k)) { FR.bpMarkShown(season.bp, k); FR.save(); }
    };
    show(st.i, false);
    if (st.i >= n) { finish(); return; }
    if (!st.run) return;
    UI.drawTimer = setInterval(function () {
      if (!document.body.contains(el)) { clearInterval(UI.drawTimer); return; }
      st.i++; show(st.i, true);
      if (st.i >= n) { clearInterval(UI.drawTimer); finish(); }
    }, UI.drawMs());
  };
  function drawEl() { return document.querySelector('.dr[data-dr]'); }
  function drawSt() { var el = drawEl(); return el && UI.drawState[el.getAttribute('data-dr')]; }
  UI.actions.drPlay = function () {
    var st = drawSt(); if (!st) return;
    // beim Start gleich das erste Los
    if (!st.run && st.i === 0) st.i = 1;
    st.run = !st.run; UI.drawPlay();
  };
  UI.actions.drNext = function () { var st = drawSt(); if (!st) return; st.run = false; st.i++; UI.drawPlay(); };
  UI.actions.drAll = function () { var st = drawSt(); if (!st) return; st.run = false; st.i = 1e9; UI.drawPlay(); };
  UI.actions.drDone = function (b) {
    var season = UI.viewSeason(), k = b.getAttribute('data-k');
    if (season.bp) FR.bpMarkShown(season.bp, k);
    delete UI.opts[replayKey(season, k)];
    FR.save();
    var y = window.scrollY; UI.render(); window.scrollTo(0, Math.min(y, 300));
  };
  UI.actions.bpReplay = function (b) {
    var season = UI.viewSeason(), k = b.getAttribute('data-k');
    UI.opts[replayKey(season, k)] = 1;
    delete UI.drawState[replayKey(season, k) + ':' + ((season.bp.reroll || {})[k] || 0)];
    UI.render();
  };

  // ---------- Töpfe der Ligaphase: warum wer wo ist ----------
  function potCard(season) {
    var bp = season.bp, lp = bp.st.LP, f = bp.field;
    var cc = FR.bpClubCoef(season.year, lp.teams), max = Math.max.apply(null, lp.teams.map(function (id) { return f[id].coef; }).concat([1]));
    var natural = lp.teams.slice().sort(function (a, b) { return (f[b].coef - f[a].coef) || (f[b].rep - f[a].rep) || (a < b ? -1 : 1); });
    var note = '';
    if (bp.holder && natural.indexOf(bp.holder) >= 0) {
      var at = natural.indexOf(bp.holder) + 1;
      note = at > 8 ? 'Titelverteidiger ' + FR.nameOf(bp.holder) + ' wäre nach Koeffizient nur ' + at + '., kommt aber immer in Topf 1; deshalb rutscht ' + FR.nameOf(natural[7]) + ' (8.) in Topf 2 und alle dahinter einen Platz nach hinten.'
        : 'Titelverteidiger ' + FR.nameOf(bp.holder) + ' (immer Topf 1) ist nach Koeffizient ohnehin unter den ersten 8.';
    }
    var n = 0;
    var cols = lp.pots.map(function (pot, pi) {
      var vals = pot.map(function (id) { return f[id].coef; });
      return '<div class="pt-col"><div class="pt-h"><b>Topf ' + (pi + 1) + '</b><span>Platz ' + (pi * 8 + 1) + '–' + (pi * 8 + 8) + ' · ' + UI.num1(Math.max.apply(null, vals)) + ' bis ' + UI.num1(Math.min.apply(null, vals)) + '</span></div>' +
        pot.map(function (id) {
          n++;
          var c = cc[id], tip = FR.nameOf(id) + ': ' + c.years.map(function (y) { return FR.seasonName(y.y) + ' ' + UI.num1(y.v) + (y.start ? ' (Startwert)' : ''); }).join(' · ') + ' = ' + UI.num1(c.own) + (c.floor ? ', angehoben auf 20 % des Landes' : '');
          return '<div class="pt-r' + (bp.holder === id ? ' tv' : '') + '" title="' + esc(tip) + '"><span class="pt-n">' + n + '.</span>' + UI.crest(id, 'sm') +
            '<span class="pt-name"><b>' + esc(FR.shortName(id)) + (bp.holder === id ? ' <i class="tv">TV</i>' : '') + '</b><small>' + esc(f[id].st) + (c.floor ? ' · 20 % vom Land' : '') + (f[id].entry !== 'LP' ? ' · über die Quali' : '') + '</small></span>' +
            '<span class="pt-bar"><i style="width:' + (100 * f[id].coef / max).toFixed(1) + '%"></i></span><b class="pt-v">' + UI.num1(f[id].coef) + '</b></div>';
        }).join('') + '</div>';
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Darum ist wer in welchem Topf</h2><span class="grow"></span><span class="muted">Alle 32 nach Vereinskoeffizient: Platz 1–8 Topf 1, 9–16 Topf 2, 17–24 Topf 3, 25–32 Topf 4</span></div>' +
      '<div class="pt-grid">' + cols + '</div><div class="card-body note">Vereinskoeffizient = eigene Punkte der letzten 5 Saisons (beim Überfahren je Saison), mindestens 20 % des Landeskoeffizienten; festgelegt zu Saisonbeginn. Gleichstand: mehr Ansehen. ' + esc(note) + '</div></div>';
  }

  // ---------- Qualifikation ----------
  function qualiPage(season, route) {
    var bp = season.bp, k = QK.indexOf(route[2]) >= 0 ? route[2] : (QK.filter(function (x) { return bp.st[x] && !FR.bpStageDone(bp, x); })[0] || 'PO');
    var card = roundCard(season, QK, k, '#/bp/quali');
    // Auslosung: wer gesetzt war (Vereinskoeffizient), wer neu einsteigt
    var st = bp.st[k], side = '';
    if (st && !drawMode(season, k)) {
      var half = st.entrants.length / 2, fresh = {};
      bp.order.forEach(function (id) { if (bp.field[id].entry === k) fresh[id] = 1; });
      var row = function (id) { return '<tr><td class="l team">' + UI.club(id, { cls: 'sm' }) + '</td><td class="l muted small">' + esc(bp.field[id].st) + '</td><td>' + (fresh[id] ? '<span class="comp-tag" title="Steigt in dieser Runde ein">neu</span>' : '') + '</td><td class="num">' + UI.num1(bp.field[id].coef) + '</td></tr>'; };
      var tbl = function (title, list) { return '<div><div class="bp-leg-h">' + title + '</div><table class="t"><tbody>' + list.map(row).join('') + '</tbody></table></div>'; };
      side = '<div class="card"><div class="card-head"><h2>Auslosung ' + esc(B.names[k]) + '</h2><span class="grow"></span><span class="muted">Gesetzt gegen ungesetzt nach Vereinskoeffizient (rechts), nie zwei Vereine aus demselben Land</span></div>' +
        '<div class="bp-legs">' + tbl('Gesetzt', st.entrants.slice(0, half)) + tbl('Ungesetzt', st.entrants.slice(half)) + '</div></div>';
    }
    return '<div class="grid">' + card + side + '</div>';
  }

  // ---------- Ligaphase ----------
  function leaguePage(season, route) {
    var bp = season.bp, lp = bp.st.LP;
    if (!lp) {
      var q = QK.filter(function (k) { return !FR.bpStageDone(bp, k); })[0];
      return '<div class="card"><div class="empty">Die Ligaphase wird ausgelost, sobald die Qualifikation fertig ist' + (q ? ' (offen: ' + esc(B.names[q]) + ')' : '') + '. <a href="#/bp/quali">Zur Qualifikation</a></div></div>';
    }
    if (drawMode(season, 'LP')) return potCard(season) + '<div style="margin-top:16px">' + drawCard(season, 'LP') + '</div>';
    var rows = FR.bpTable(season), editable = FR.bpEditable(season, 'LP');
    var key = 'bpmd:' + season.year;
    var md = +(route[2] || UI.opts[key] || 0);
    if (!md) { md = 1; for (var d = 0; d < 8; d++) if (lp.days[d].some(function (m) { return !FR.played(m); })) { md = d + 1; break; } else md = 8; }
    md = Math.max(1, Math.min(8, md));
    UI.opts[key] = md;
    var potOf = {};
    lp.pots.forEach(function (p, i) { p.forEach(function (id) { potOf[id] = i + 1; }); });
    var zone = function (pl) { return pl <= 8 ? 'z-af' : pl <= 24 ? 'z-kp' : 'z-out'; };
    var head = '<tr><th>#</th><th class="l">Verein</th><th class="l">Land</th><th title="Topf">T</th><th class="n">Sp</th><th class="n">S</th><th class="n">U</th><th class="n">N</th><th class="tgt">Tore</th><th class="df">Diff</th><th class="pk">Pkt</th><th class="l formc">Form</th></tr>';
    var body = rows.map(function (r) {
      return '<tr class="' + zone(r.pl) + (r.pl === 8 || r.pl === 24 ? ' bp-cut' : '') + '"><td class="pos">' + r.pl + '</td><td class="l team">' + UI.club(r.id) + (bp.holder === r.id ? ' <i class="tv" title="Titelverteidiger">TV</i>' : '') + '</td>' +
        '<td class="l muted small">' + esc(FR.team(r.id).bl) + '</td><td class="muted">' + potOf[r.id] + '</td><td class="n">' + r.sp + '</td><td class="n">' + r.s + '</td><td class="n">' + r.u + '</td><td class="n">' + r.n + '</td>' +
        '<td class="tgt">' + r.tg + ':' + r.gt + '</td><td class="df">' + FR.signed(r.td) + '</td><td class="pts">' + r.pkt + '</td><td class="l formc">' + UI.form(r.form) + '</td></tr>';
    }).join('');
    var left = '<div class="card"><div class="card-head"><h2>Tabelle der Ligaphase</h2></div><div class="card-body flush"><table class="t lt bp-lt"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="legend"><span style="--c:var(--green)">Platz 1–8: Achtelfinale</span><span style="--c:var(--blue)">Platz 9–24: K.-o.-Play-offs</span><span style="--c:var(--red)">Platz 25–32: ausgeschieden</span><span style="--c:transparent">T = Topf, TV = Titelverteidiger</span></div></div>';
    var opts = lp.days.map(function (d, i) { return '<option value="#/bp/ligaphase/' + (i + 1) + '"' + (i + 1 === md ? ' selected' : '') + '>' + (i + 1) + '. Spieltag' + (d.every(FR.played) ? ' ✓' : '') + '</option>'; }).join('');
    var day = lp.days[md - 1], btns = '';
    if (editable && day.some(function (m) { return !FR.played(m); })) btns += '<button class="btn small" data-act="bpSimDay" data-md="' + md + '" title="Alle offenen Spiele des Spieltags auswürfeln (reiner Zufall)">Spieltag simulieren</button>';
    btns += '<button class="btn small" data-act="bpReplay" data-k="LP" title="Die Auslosung noch einmal Verein für Verein ansehen">Auslosung ansehen</button>';
    if (editable && !FR.bpStageHasResults(bp, 'LP')) btns += '<button class="btn small" data-act="bpRedraw" data-k="LP">Neu auslosen</button>';
    var games = UI.slotList(day.map(function (m, i) {
      return { n: i, wd: m[4], time: m[5], kind: m[6] || '', html: UI.gameRow({ h: m[0], a: m[1], hg: m[2], ag: m[3], key: 'B|LP|' + (md - 1) + '|' + i, editable: editable }) };
    }));
    var right = '<div class="card md-card"><div class="card-head"><a class="btn small" href="#/bp/ligaphase/' + Math.max(1, md - 1) + '" aria-label="Vorheriger Spieltag">‹</a><select class="field" data-nav>' + opts + '</select>' +
      '<a class="btn small" href="#/bp/ligaphase/' + Math.min(8, md + 1) + '" aria-label="Nächster Spieltag">›</a><span class="grow"></span>' + btns + '</div><div class="games fill">' + games + '</div></div>';
    return '<div class="twin">' + left + right + '</div><div class="grid" style="margin-top:16px">' + potCard(season) + opponentsCard(season, rows) + '</div>';
  }
  // Gegner je Spieltag: Wappen des Gegners, grün zu Hause, grau auswärts; dazu die Töpfe
  function opponentsCard(season, rows) {
    var lp = season.bp.st.LP, seq = {}, potOf = {};
    lp.pots.forEach(function (p, i) { p.forEach(function (id) { potOf[id] = i; }); });
    lp.teams.forEach(function (id) { seq[id] = []; });
    lp.days.forEach(function (d, di) { d.forEach(function (m) { seq[m[0]][di] = { h: 1, m: m }; seq[m[1]][di] = { h: 0, m: m }; }); });
    var head = '<tr><th class="l">Verein</th>' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (d) { return '<th class="c">' + d + '.</th>'; }).join('') + '<th class="l">Gegner je Topf</th></tr>';
    var body = lp.pots.map(function (pot, pi) {
      return '<tr class="sec"><td colspan="10">Topf ' + (pi + 1) + '</td></tr>' + pot.map(function (id) {
        var s = seq[id], cells = '', byPot = [[], [], [], []];
        s.forEach(function (c, d) {
          var opp = c.h ? c.m[1] : c.m[0], same = d > 0 && s[d - 1].h === c.h;
          byPot[potOf[opp]].push(opp);
          var res = FR.played(c.m) ? (c.h ? c.m[2] + ':' + c.m[3] : c.m[3] + ':' + c.m[2]) : '';
          var r = res ? (c.m[2] === c.m[3] ? 'U' : (c.m[2] > c.m[3]) === !!c.h ? 'S' : 'N') : '';
          var tip = (d + 1) + '. Spieltag: ' + (c.h ? 'zu Hause gegen ' : 'auswärts bei ') + FR.nameOf(opp) + ' (Topf ' + (potOf[opp] + 1) + ', ' + FR.team(opp).bl + ')' + (res ? ' · ' + res : '');
          cells += '<td class="c"><a class="bp-opp ' + (c.h ? 'h' : 'a') + (same ? ' dbl' : '') + '" href="#/bp/ligaphase/' + (d + 1) + '" title="' + esc(tip) + '">' + UI.crest(opp, 'sm') + '<small class="' + r + '">' + (res || (c.h ? 'H' : 'A')) + '</small></a></td>';
        });
        return '<tr><td class="l team">' + UI.club(id, { cls: 'sm' }) + '</td>' + cells + '<td class="l bp-pots">' + byPot.map(function (l, i) { return '<span title="Topf ' + (i + 1) + '">' + l.map(function (o) { return UI.crest(o, 'sm'); }).join('') + '</span>'; }).join('') + '</td></tr>';
      }).join('');
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Töpfe, Gegner und Heim/Auswärts</h2><span class="grow"></span><span class="muted">Je 2 Gegner aus jedem Topf, einer zu Hause, einer auswärts; nie aus dem eigenen Land, höchstens 2 aus einem Land</span></div>' +
      '<div class="card-body flush scroll-x"><table class="t bp-opp-t"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="legend tlegend"><span class="bp-opp h"><small>H</small></span> zu Hause <span class="bp-opp a"><small>A</small></span> auswärts <span class="muted">· jeder spielt streng abwechselnd H-A-H-A bzw. A-H-A-H. Gespielt: das Ergebnis aus eigener Sicht. Rechts die Gegner nach Topf 1–4.</span></div></div>';
  }

  // ---------- K.-o.-Runde ----------
  // Turnierbaum: K.-o.-Play-offs links, dann Achtelfinale bis Finale. Achtelfinale in Baumreihenfolge:
  // 1/2, 7/8, 3/4, 5/6, 5/6, 3/4, 7/8, 1/2; die Play-off-Gruppe, die jeweils zuliefert: 15–18, 9/10–23/24, 13/14–19/20, 11/12–21/22
  var SLOT = [[1, 2, 3], [7, 8, 0], [3, 4, 2], [5, 6, 1], [5, 6, 1], [3, 4, 2], [7, 8, 0], [1, 2, 3]];
  var KPG = [[9, 10, 23, 24], [11, 12, 21, 22], [13, 14, 19, 20], [15, 16, 17, 18]];
  function koPage(season, route) {
    var bp = season.bp, k = KOK.indexOf(route[2]) >= 0 ? route[2] : (KOK.filter(function (x) { return bp.st[x] && !FR.bpStageDone(bp, x); })[0] || (bp.st.F ? 'F' : 'KP'));
    return '<div class="grid">' + treeCard(season) + roundCard(season, KOK, k, '#/bp/ko') + '</div>';
  }
  function treeCard(season) {
    var bp = season.bp, rank = {};
    if (bp.st.LP) FR.bpTable(season).forEach(function (r) { rank[r.id] = r.pl; });
    var lpDone = FR.bpStageDone(bp, 'LP');
    var line = function (id, goals, win, lose, ph, extra) {
      if (!id) return '<div class="bt-l ph"><span>' + esc(ph || '–') + '</span></div>';
      return '<div class="bt-l' + (win ? ' win' : lose ? ' lose' : '') + '">' + UI.crest(id, 'sm') + '<span class="bt-n" title="' + esc(FR.nameOf(id)) + '">' + esc(FR.shortName(id)) + '</span>' +
        (lpDone && rank[id] ? '<small class="bt-r" title="Platz in der Ligaphase">' + rank[id] + '.</small>' : '') + (extra ? '<small class="bt-x">' + extra + '</small>' : '') + '<b>' + (goals == null ? '' : goals) + '</b></div>';
    };
    // Duell als Kasten: oben der Bessere (Rückspiel zu Hause)
    var tieBox = function (t, ph1, ph2, cls, href) {
      if (!t) return '<div class="bt-box ' + (cls || '') + '">' + line(null, null, 0, 0, ph1) + line(null, null, 0, 0, ph2) + '</div>';
      var a, b, ga = null, gb = null, extra = '', w;
      if (t.legs) {
        a = t.legs[1][0]; b = t.legs[1][1];
        var l1 = t.legs[0], l2 = t.legs[1];
        if (FR.played(l1)) { ga = l1[3] + (FR.played(l2) ? l2[2] : 0); gb = l1[2] + (FR.played(l2) ? l2[3] : 0); }
        w = FR.tieWinner(t);
        var x = t.ext || {};
        if (w && x.ph != null) extra = x.ph + ':' + x.pa + ' i.E.'; else if (w && x.nv) extra = 'n.V.';
        var tip = FR.shortName(l1[0]) + ' – ' + FR.shortName(l1[1]) + ' ' + (FR.played(l1) ? l1[2] + ':' + l1[3] : '–:–') + ' · ' + FR.shortName(l2[0]) + ' – ' + FR.shortName(l2[1]) + ' ' + (FR.played(l2) ? l2[2] + ':' + l2[3] : '–:–');
      } else {
        a = t.h; b = t.a; ga = t.hg; gb = t.ag; w = FR.cupWinner(t);
        if (w && t.ph != null) extra = t.ph + ':' + t.pa + ' i.E.'; else if (w && t.nv) extra = 'n.V.';
      }
      return '<a class="bt-box ' + (cls || '') + (w ? ' done' : '') + '" href="' + href + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + line(a, ga, w === a, w && w !== a, null, w === a && extra) + line(b, gb, w === b, w && w !== b, null, w === b && extra) + '</a>';
    };
    var kp = bp.st.KP && !drawMode(season, 'KP') ? bp.st.KP.ties : [], af = bp.st.AF && !drawMode(season, 'AF') ? bp.st.AF.ties : null;
    var kpByG = [[], [], [], []];
    kp.forEach(function (t) { kpByG[t.g].push(t); });
    var used = [0, 0, 0, 0];
    var cells = '';
    SLOT.forEach(function (s, i) {
      var row = 'grid-row:' + (2 * i + 1) + ' / span 2';
      // zuliefernde Play-off-Paarung: nach der Auslosung des Achtelfinales die, deren Sieger hier spielt
      var kt = null;
      if (af) { var t0 = af[i], ids = [t0.legs[0][0], t0.legs[0][1]]; kt = kp.filter(function (t) { var w = FR.tieWinner(t); return w && ids.indexOf(w) >= 0; })[0]; }
      else kt = kpByG[s[2]][used[s[2]]++];
      var g = KPG[s[2]];
      cells += '<div class="bt-cell c1" style="' + row + '">' + tieBox(kt, 'Platz ' + g[0] + ' oder ' + g[1], 'Platz ' + g[2] + ' oder ' + g[3], 'kp', '#/bp/ko/KP') + '</div>';
      cells += '<div class="bt-cell c2" style="' + row + '">' + tieBox(af && af[i], 'Platz ' + s[0] + ' oder ' + s[1], 'Sieger Play-off', 'af', '#/bp/ko/AF') + '</div>';
    });
    var vf = bp.st.VF ? bp.st.VF.ties : null, hf = bp.st.HF ? bp.st.HF.ties : null, fi = bp.st.F ? bp.st.F.ties[0] : null;
    for (var j = 0; j < 4; j++) cells += '<div class="bt-cell c3" style="grid-row:' + (4 * j + 1) + ' / span 4">' + tieBox(vf && vf[j], 'Sieger', 'Sieger', 'vf', '#/bp/ko/VF') + '</div>';
    for (var h = 0; h < 2; h++) cells += '<div class="bt-cell c4" style="grid-row:' + (8 * h + 1) + ' / span 8">' + tieBox(hf && hf[h], 'Sieger', 'Sieger', 'hf', '#/bp/ko/HF') + '</div>';
    var champ = FR.bpChampion(bp);
    cells += '<div class="bt-cell c5" style="grid-row:1 / span 16">' + tieBox(fi, 'Sieger', 'Sieger', 'fin', '#/bp/ko/F') +
      (champ ? '<div class="bt-champ">' + UI.crest(champ) + '<b>' + esc(FR.nameOf(champ)) + '</b><small>Sieger ' + season.name + '</small></div>' : '') + '</div>';
    var heads = ['K.-o.-Play-offs', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'].map(function (x) { return '<span>' + x + '</span>'; }).join('');
    return '<div class="card"><div class="card-head"><h2>Turnierbaum</h2><span class="grow"></span><span class="muted">Ergebnis zusammen aus Hin- und Rückspiel; oben steht, wer das Rückspiel zu Hause hat. Zahl hinter dem Namen: Platz in der Ligaphase.</span></div>' +
      '<div class="card-body scroll-x"><div class="bt-heads">' + heads + '</div><div class="bt-tree">' + cells + '</div></div></div>';
  }

  // ---------- Koeffizient ----------
  // Oben die Punkte in groß, dann die Länder als Rangliste (5 Saisons als Säulen, Summe groß, Startplätze), unten die Vereine
  UI.bpCoefPage = function (season, bp, year) {
    var mode = UI.opts.bpCoef === 'next' && season ? 'next' : 'now';
    var states, clubs, ids = bp.order, yearFor = year;
    if (mode === 'next') {
      states = FR.bpStateRankingLive(season);
      clubs = FR.bpClubCoefLive(season, ids);
      yearFor = season.year + 1;
    } else {
      states = FR.bpStateRanking(year, bp.base);
      clubs = FR.bpClubCoef(year, ids);
    }
    var nowRank = {};
    bp.states.forEach(function (s) { nowRank[s.st] = s.rank; });
    var sw = season ? '<div class="inline" style="margin-bottom:12px">' + UI.seg('bpCoef', [['now', 'Für diese Saison (' + season.name + ')'], ['next', 'Vorläufig für die nächste (' + FR.seasonName(season.year + 1) + ')']], mode) +
      '<span class="note">' + (mode === 'next' ? 'Mit den Ergebnissen der laufenden Saison, ändert sich mit jedem Spiel.' : 'Damit wurden Teilnehmer und Startplätze dieser Saison festgelegt.') + '</span></div>' : '';
    var P = B.pts, n1 = function (v) { return UI.num1(v); };
    var tiles = [[P.win, 'Sieg', 'Ligaphase und K.-o.-Runde'], [P.draw, 'Unentschieden', 'Ligaphase und K.-o.-Runde'], [P.qWin, 'Sieg', 'in der Qualifikation'], [P.qDraw, 'Unentschieden', 'in der Qualifikation'],
      ['+' + P.league, 'Ligaphase', 'erreicht'], ['+' + P.top8, 'Platz 1–8', 'der Ligaphase'], ['+' + P.top16, 'Platz 9–16', 'der Ligaphase'], ['+' + P.round, 'je Runde', 'ab dem Achtelfinale']];
    var tileCard = '<div class="card"><div class="card-head"><h2>So gibt es Punkte</h2><span class="grow"></span><span class="muted">wie bei der UEFA; Elfmeterschießen zählt nicht, nur das Ergebnis nach 90 bzw. 120 Minuten</span></div>' +
      '<div class="cf-tiles">' + tiles.map(function (t, i) { return '<div class="cf-tile' + (i >= 4 ? ' bonus' : '') + '"><b>' + (typeof t[0] === 'number' ? n1(t[0]) : t[0]) + '</b><span>' + t[1] + '</span><small>' + t[2] + '</small></div>'; }).join('') + '</div>' +
      '<div class="cf-how"><div><b>Land</b><span>Je Saison: Punkte aller seiner Vereine geteilt durch ihre Zahl. Koeffizient = Summe der letzten 5 Saisons. Entscheidet, wie viele Vereine ein Land schickt und wo sie einsteigen.</span></div>' +
      '<div><b>Verein</b><span>Eigene Punkte der letzten 5 Saisons, mindestens 20 % des Landes. Entscheidet über Töpfe und Setzliste.</span></div>' +
      '<div><b>Start</b><span>Fehlen Jahre ohne Bundesland-Pokal, zählt ein Startwert aus dem Ansehen (hell). Jede gespielte Saison ersetzt einen.</span></div></div></div>';
    // Länder
    var yMax = 1;
    states.forEach(function (s) { s.years.forEach(function (y) { yMax = Math.max(yMax, y.v); }); });
    var tMax = Math.max.apply(null, states.map(function (s) { return s.coef; }).concat([1]));
    var groups = [];
    states.forEach(function (s) {
      var acc = FR.bpAccessOf(s.rank), sig = acc.join(','), g = groups[groups.length - 1];
      if (!g || g.sig !== sig) groups.push(g = { sig: sig, acc: acc, list: [] });
      g.list.push(s);
    });
    var yearsHead = states[0].years.map(function (y) { return '<span>' + FR.seasonName(y.y) + '</span>'; }).join('');
    var rows = groups.map(function (g) {
      var a = g.list[0].rank, b = g.list[g.list.length - 1].rank;
      return '<div class="cf-grp"><b>Rang ' + a + (b > a ? '–' + b : '') + '</b> ' + esc(accessText(g.acc)) + '</div>' + g.list.map(function (s) {
        var d = mode === 'next' && nowRank[s.st] ? nowRank[s.st] - s.rank : 0;
        var cols = s.years.map(function (y) {
          return '<span class="cf-y' + (y.start ? ' st' : '') + (y.live ? ' lv' : '') + '" title="' + esc(FR.seasonName(y.y) + ': ' + n1(y.v) + (y.start ? ' (Startwert aus dem Ansehen)' : y.live ? ' (laufende Saison)' : '')) + '"><b>' + n1(y.v) + '</b><i style="height:' + Math.max(2, Math.round(34 * y.v / yMax)) + 'px"></i></span>';
        }).join('');
        return '<div class="cf-row"><span class="cf-rk">' + s.rank + '</span><span class="cf-st"><b>' + esc(s.st) + '</b>' + (d ? '<small class="' + (d > 0 ? 'trend-up' : 'trend-down') + '">' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + ' gegenüber jetzt</small>' : '') + '</span>' +
          '<span class="cf-years">' + cols + '</span><span class="cf-tot"><b>' + n1(s.coef) + '</b><span class="cf-bar"><i style="width:' + (100 * s.coef / tMax).toFixed(1) + '%"></i></span></span>' +
          '<span class="bp-slots">' + g.acc.map(function (e) { return '<i class="e-' + e + '" title="' + ENTRY[e] + '">' + e + '</i>'; }).join('') + '</span></div>';
      }).join('');
    }).join('');
    var sCard = '<div class="card"><div class="card-head"><h2>Länderwertung</h2><span class="grow"></span><span class="muted">für ' + FR.seasonName(yearFor) + '</span></div>' +
      '<div class="cf-row cf-head"><span></span><span>Land</span><span class="cf-years">' + yearsHead + '</span><span>Koeffizient</span><span>Startplätze</span></div>' + rows +
      '<div class="legend bp-legend">' + ['LP', 'PO', 'Q3', 'Q2', 'Q1'].map(function (k) { return '<span class="bp-ek e-' + k + '">' + k + ' = ' + ENTRY[k] + '</span>'; }).join('') +
      '<span class="bp-ek cf-k-st">Startwert aus dem Ansehen</span>' + (mode === 'next' ? '<span class="bp-ek cf-k-lv">laufende Saison</span>' : '') + '</div></div>';
    // Vereine
    var list = ids.slice().sort(function (a, b) { return clubs[b].total - clubs[a].total || (bp.field[b].rep - bp.field[a].rep); });
    var cMax = Math.max.apply(null, list.map(function (id) { return clubs[id].total; }).concat([1]));
    var yh = states[0].years.map(function (y) { return '<th>' + FR.seasonName(y.y) + '</th>'; }).join('');
    var cBody = list.map(function (id, i) {
      var c = clubs[id];
      return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(id, { cls: 'sm' }) + '</td><td class="l muted small">' + esc(bp.field[id].st) + '</td>' +
        c.years.map(function (y) { return '<td class="' + (y.start ? 'bp-start' : y.live ? 'bp-live' : '') + '">' + n1(y.v) + '</td>'; }).join('') +
        '<td class="cf-ctot"' + (c.floor ? ' title="Eigene Punkte ' + n1(c.own) + ', angehoben auf 20 % des Landeskoeffizienten"' : '') + '><span class="cf-bar sm"><i style="width:' + (100 * c.total / cMax).toFixed(1) + '%"></i></span><b>' + n1(c.total) + '</b>' + (c.floor ? '<sup>*</sup>' : '') + '</td></tr>';
    }).join('');
    var cCard = '<div class="card"><div class="card-head"><h2>Vereinswertung</h2><span class="grow"></span><span class="muted">' + (season ? 'die ' + ids.length + ' Teilnehmer dieser Saison' : 'die ' + ids.length + ' Vereine der Vorschau') + '</span></div><div class="card-body flush scroll-x"><table class="t bp-coef-t"><thead><tr><th>#</th><th class="l">Verein</th><th class="l">Land</th>' + yh + '<th class="cf-ctot">Koeffizient</th></tr></thead><tbody>' + cBody + '</tbody></table></div>' +
      '<div class="legend"><span style="--c:transparent">* weniger eigene Punkte als 20 % des Landeskoeffizienten: dann zählen die 20 %</span><span class="bp-start-key">kursiv: Startwert aus dem Ansehen</span></div></div>';
    return sw + '<div class="grid">' + tileCard + sCard + cCard + '</div>';
  };

  // ---------- Siegerliste ----------
  UI.bpWinners = function () {
    var list = FR.state.seasons.filter(function (s) { return s.bp && FR.bpChampion(s.bp); }).reverse();
    if (!list.length) return '<div class="card"><div class="empty">Noch kein Sieger. Der erste steht nach dem ersten Finale fest.</div></div>';
    var rows = list.map(function (s) {
      var t = s.bp.st.F.ties[0], w = FR.bpChampion(s.bp), sc = UI.splitScore(FR.cupScoreFor(t, w));
      return '<tr><td class="l">' + s.name + '</td><td class="pair">' + UI.pairing(w, FR.bpFinalist(s.bp), sc[0], { extra: sc[1] }) + '</td><td class="l muted">' + esc(FR.team(w).bl) + '</td></tr>';
    }).join('');
    var byClub = {}, byState = {};
    list.forEach(function (s) { var w = FR.bpChampion(s.bp); byClub[w] = (byClub[w] || 0) + 1; byState[FR.team(w).bl] = (byState[FR.team(w).bl] || 0) + 1; });
    var tally = function (map, fn) {
      return Object.keys(map).sort(function (a, b) { return map[b] - map[a] || a.localeCompare(b, 'de'); }).map(function (k, i) { return '<tr><td class="pos">' + (i + 1) + '</td><td class="l">' + fn(k) + '</td><td class="pts">' + map[k] + '</td></tr>'; }).join('');
    };
    return '<div class="grid side"><div class="card"><div class="card-head"><h2>Endspiele</h2><span class="note">Ergebnis aus Sicht des Siegers</span></div><div class="card-body flush"><table class="t"><thead><tr><th class="l">Saison</th><th class="c">Sieger – Finalgegner</th><th class="l">Land</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="grid" style="align-content:start"><div class="card"><div class="card-head"><h2>Titel je Verein</h2></div><div class="card-body flush"><table class="t"><tbody>' + tally(byClub, function (id) { return UI.club(id); }) + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h2>Titel je Land</h2></div><div class="card-body flush"><table class="t"><tbody>' + tally(byState, esc) + '</tbody></table></div></div></div></div>';
  };

  // ---------- Aktionen ----------
  function after(season) { FR.invalidate(); FR.save(); var y = window.scrollY; UI.render(); window.scrollTo(0, y); }
  // Wohin nach einer fertigen Runde (k) bzw. einem fertigen Spieltag der Ligaphase (d, ab 0)? {to, msg} oder null
  UI.bpAfter = function (season, k, d) {
    var bp = season.bp;
    if (k === 'LP') {
      if (FR.bpStageDone(bp, 'LP')) return { to: '#/bp/ko/KP', msg: 'Ligaphase fertig: Auslosung der K.-o.-Play-offs' };
      var open = function (j) { return bp.st.LP.days[j].some(function (m) { return !FR.played(m); }); }, nx = -1;
      for (var j = d + 1; j < 8 && nx < 0; j++) if (open(j)) nx = j;
      for (j = 0; j < 8 && nx < 0; j++) if (open(j)) nx = j;
      return { to: '#/bp/ligaphase/' + (nx + 1), msg: (d + 1) + '. Spieltag komplett, weiter zum ' + (nx + 1) + '.' };
    }
    var next = B.stages[B.stages.indexOf(k) + 1];
    if (!next) { var c = FR.bpChampion(bp); return c ? { to: '#/bp/ko', msg: FR.nameOf(c) + ' gewinnt den Bundesland-Pokal' } : null; }
    if (!bp.st[next]) return null;
    return { to: QK.indexOf(next) >= 0 ? '#/bp/quali/' + next : next === 'LP' ? '#/bp/ligaphase' : '#/bp/ko/' + next,
      msg: B.names[k] + ' fertig' + (FR.bpHasDraw(next) ? ', jetzt die Auslosung: ' + B.names[next] : ', weiter: ' + B.names[next]) };
  };
  function jump(season, x) {
    FR.invalidate(); FR.save();
    if (!x) { after(season); return; }
    if (location.hash !== x.to) location.hash = x.to; else after(season);
    UI.toast(x.msg);
  }
  UI.actions.bpRedraw = function (b) {
    var season = FR.current(FR.state);
    if (FR.bpRedraw(season, b.getAttribute('data-k'))) { after(season); UI.toast('Neu ausgelost'); }
  };
  UI.actions.bpSim = function (b) {
    var season = FR.current(FR.state), k = b.getAttribute('data-k');
    if (FR.bpCurrent(season.bp) !== k) { UI.toast('Erst die Runde davor fertig spielen'); return; }
    FR.simBP(season, k);
    jump(season, FR.bpStageDone(season.bp, k) ? UI.bpAfter(season, k) : null);
  };
  UI.actions.bpSimDay = function (b) {
    var season = FR.current(FR.state), md = +b.getAttribute('data-md'), lp = season.bp.st.LP;
    if (!FR.bpEditable(season, 'LP') || !FR.bpStageDone(season.bp, 'PO')) return;
    lp.days[md - 1].forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(Math.random); m[2] = g[0]; m[3] = g[1]; } });
    FR.bpSync(season);
    season.status = FR.progress(season).done ? 'done' : 'running';
    jump(season, UI.bpAfter(season, 'LP', md - 1));
  };
})(globalThis.FR = globalThis.FR || {});
