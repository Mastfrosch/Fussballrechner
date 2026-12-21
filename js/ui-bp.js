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
  var TIER_TEXT = ['alle 4 direkt in der Ligaphase', '2 direkt · der Dritte in der Play-off-Runde · der Vierte in der 3. Qualifikationsrunde',
    '1 direkt · 3 in der 2. Qualifikationsrunde', '1 direkt · 3 in der 1. Qualifikationsrunde'];
  function statesCard(season, bp) {
    var out = season ? FR.bpOutcome(season) : {};
    var max = Math.max.apply(null, bp.states.map(function (s) { return s.coef; }).concat([1]));
    var byState = {};
    bp.order.forEach(function (id) { (byState[bp.field[id].st] || (byState[bp.field[id].st] = [])).push(id); });
    var rows = '';
    bp.states.forEach(function (s) {
      var ti = B.tiers.map(function (t) { return t.from; }).indexOf(s.rank);
      if (ti >= 0) rows += '<div class="bp-tier"><b>Rang ' + B.tiers[ti].from + '–' + B.tiers[ti].to + '</b> ' + TIER_TEXT[ti] + '</div>';
      var clubs = (byState[s.st] || []).map(function (id) { return clubCell(season, bp, id, out[id]); }).join('');
      rows += '<div class="bp-state"><span class="bp-rk">' + s.rank + '.</span><span class="bp-sn"><b>' + esc(s.st) + '</b></span>' +
        '<span class="bp-coef" title="Landeskoeffizient: Punkte der letzten 5 Saisons"><i style="width:' + (100 * s.coef / max).toFixed(1) + '%"></i><b>' + UI.num1(s.coef) + '</b></span>' +
        '<span class="bp-clubs">' + clubs + '</span></div>';
    });
    var legend = ['LP', 'PO', 'Q3', 'Q2', 'Q1'].map(function (k) { return '<span class="bp-ek e-' + k + '">' + ENTRY[k] + '</span>'; }).join('') +
      (season ? '<span class="bp-ek st-out">ausgeschieden</span><span class="bp-ek st-win">Sieger</span>' : '');
    return '<div class="card"><div class="card-head"><h2>Länder und Startplätze</h2><span class="grow"></span><span class="muted">Je Land die 4 Vereine mit dem meisten Ansehen' + (bp.holder ? ', der Titelverteidiger immer als Erster seines Landes' : '') + '. Die Rangliste der Länder (Koeffizient) entscheidet, wie viele direkt in die Ligaphase kommen.</span></div>' +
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
    return '<div class="card"><div class="card-head"><h2>Regeln</h2></div><div class="card-body bp-rules">' +
      '<p><b>Teilnehmer.</b> Aus jedem Bundesland die 4 Vereine mit dem meisten Ansehen zu Saisonbeginn, egal in welcher Liga. Der Titelverteidiger ist immer dabei und zählt als Erster seines Landes.</p>' +
      '<p><b>Startplätze.</b> Wie bei der UEFA entscheidet die Rangliste der Länder (Koeffizient der letzten 5 Saisons). Rang 1–2: alle direkt in die Ligaphase. Rang 3–6: zwei direkt, der Dritte in die Play-off-Runde, der Vierte in die 3. Qualifikationsrunde. Rang 7–12: einer direkt, drei in die 2. Runde. Rang 13–16: einer direkt, drei in die 1. Runde. So ist jedes Land in der Ligaphase vertreten (26 direkt, 6 über die Qualifikation).</p>' +
      '<p><b>Qualifikation.</b> Hin- und Rückspiel. Gesetzt (nach Vereinskoeffizient) gegen ungesetzt, nie zwei Vereine aus demselben Land.</p>' +
      '<p><b>Ligaphase.</b> 4 Töpfe zu je 8 nach Vereinskoeffizient (der Titelverteidiger in Topf 1). Jeder spielt gegen 2 Vereine aus jedem Topf, einmal zu Hause, einmal auswärts: 8 Spiele, 4 Heimspiele. Nie gegen einen Verein aus dem eigenen Land, höchstens 2 Gegner aus demselben Land. Jeder spielt streng abwechselnd zu Hause und auswärts (H-A-H-A oder A-H-A-H).</p>' +
      '<p><b>Tabelle.</b> Punkte, Tordifferenz, Tore, Auswärtstore, Siege, Auswärtssiege, Punkte der Gegner, deren Tordifferenz und Tore, dann der Vereinskoeffizient. Platz 1–8 direkt ins Achtelfinale, 9–24 in die K.-o.-Play-offs (9/10 gegen 23/24, 11/12 gegen 21/22 …), 25–32 ausgeschieden.</p>' +
      '<p><b>K.-o.-Runde.</b> Fester Turnierbaum wie in der Champions League: Platz 1 und 2 treffen im Achtelfinale auf die Sieger der Play-offs 15/16 gegen 17/18 usw. und können sich erst im Finale begegnen. Hin- und Rückspiel, keine Auswärtstorregel, bei Gleichstand Verlängerung und Elfmeterschießen. Das Rückspiel hat der in der Ligaphase Bessere zu Hause. Finale: ein Spiel, neutraler Platz.</p></div></div>';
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
    var editable = FR.bpEditable(season, k), done = FR.bpStageDone(bp, k), btns = '';
    var n = st.ties.filter(function (t) { return FR.bpTieWinner(t); }).length;
    if (editable && !FR.bpStageHasResults(bp, k) && k !== 'F' && !(k === 'VF' || k === 'HF')) btns += '<button class="btn small" data-act="bpRedraw" data-k="' + k + '">Neu auslosen</button>';
    if (editable && !done) btns += '<button class="btn small" data-act="bpSim" data-k="' + k + '" title="Alle offenen Spiele dieser Runde auswürfeln (reiner Zufall)">Runde simulieren</button>';
    var stale = st.stale ? '<div class="card-body note">Achtung: Die Runde davor hat sich geändert, die Paarungen passen nicht mehr. Lösche die Ergebnisse dieser Runde, dann wird neu ausgelost.</div>' : '';
    return '<div class="card round"><div class="card-head">' + nav + '<span class="tag">' + n + ' von ' + st.ties.length + ' entschieden</span><span class="grow"></span>' + btns + '</div>' +
      (k === 'F' ? finalGame(season, editable) : tieGames(season, k, editable)) + stale + '</div>';
  }

  // ---------- Qualifikation ----------
  function qualiPage(season, route) {
    var bp = season.bp, k = QK.indexOf(route[2]) >= 0 ? route[2] : (QK.filter(function (x) { return bp.st[x] && !FR.bpStageDone(bp, x); })[0] || 'PO');
    var card = roundCard(season, QK, k, '#/bp/quali');
    // Auslosung: wer gesetzt war (Vereinskoeffizient), wer neu einsteigt
    var st = bp.st[k], side = '';
    if (st) {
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
    if (editable && !FR.bpStageHasResults(bp, 'LP')) btns += '<button class="btn small" data-act="bpRedraw" data-k="LP">Neu auslosen</button>';
    var games = UI.slotList(day.map(function (m, i) {
      return { n: i, wd: m[4], time: m[5], kind: m[6] || '', html: UI.gameRow({ h: m[0], a: m[1], hg: m[2], ag: m[3], key: 'B|LP|' + (md - 1) + '|' + i, editable: editable }) };
    }));
    var right = '<div class="card md-card"><div class="card-head"><a class="btn small" href="#/bp/ligaphase/' + Math.max(1, md - 1) + '" aria-label="Vorheriger Spieltag">‹</a><select class="field" data-nav>' + opts + '</select>' +
      '<a class="btn small" href="#/bp/ligaphase/' + Math.min(8, md + 1) + '" aria-label="Nächster Spieltag">›</a><span class="grow"></span>' + btns + '</div><div class="games fill">' + games + '</div></div>';
    return '<div class="twin">' + left + right + '</div><div style="margin-top:16px">' + opponentsCard(season, rows) + '</div>';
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
    var kp = bp.st.KP ? bp.st.KP.ties : [], af = bp.st.AF ? bp.st.AF.ties : null;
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
      '<span class="note">' + (mode === 'next' ? 'Mit den Ergebnissen der laufenden Saison, ändert sich mit jedem Spiel.' : 'Damit wurden die Startplätze dieser Saison verteilt.') + '</span></div>' : '';
    var yrs = states[0].years.map(function (y) { return y.y; });
    var val = function (y) { return '<td class="' + (y.start ? 'bp-start' : y.live ? 'bp-live' : '') + '"' + (y.start ? ' title="Startwert aus dem Ansehen (noch keine Saison mit Bundesland-Pokal)"' : y.live ? ' title="Laufende Saison"' : '') + '>' + UI.num1(y.v) + '</td>'; };
    var yh = yrs.map(function (y) { return '<th>' + FR.seasonName(y) + '</th>'; }).join('');
    var tierCls = function (r) { return r <= 2 ? 't1' : r <= 6 ? 't2' : r <= 12 ? 't3' : 't4'; };
    var slots = function (r) { var t = FR.bpTierOf(r); return '<span class="bp-slots">' + [0, 1, 2, 3].map(function (i) { var e = i < t.direct ? 'LP' : t.entry[i - t.direct]; return '<i class="e-' + e + '" title="' + (i + 1) + '. Verein: ' + ENTRY[e] + '">' + e + '</i>'; }).join('') + '</span>'; };
    var sBody = states.map(function (s) {
      var d = mode === 'next' && nowRank[s.st] ? nowRank[s.st] - s.rank : 0;
      return '<tr class="' + tierCls(s.rank) + '"><td class="pos">' + s.rank + '</td><td class="l"><b>' + esc(s.st) + '</b>' + (d ? ' <span class="' + (d > 0 ? 'trend-up' : 'trend-down') + '">' + (d > 0 ? '▲' : '▼') + Math.abs(d) + '</span>' : '') + '</td>' +
        s.years.map(val).join('') + '<td class="pts">' + UI.num1(s.coef) + '</td><td class="l">' + slots(s.rank) + '</td></tr>';
    }).join('');
    var sTable = '<div class="card"><div class="card-head"><h2>Länderwertung</h2><span class="grow"></span><span class="muted">für ' + FR.seasonName(yearFor) + '</span></div><div class="card-body flush scroll-x"><table class="t bp-coef-t"><thead><tr><th>#</th><th class="l">Land</th>' + yh + '<th>Gesamt</th><th class="l">Startplätze</th></tr></thead><tbody>' + sBody + '</tbody></table></div>' +
      '<div class="legend bp-legend"><span class="bp-start-key">kursiv: Startwert aus dem Ansehen</span>' + (mode === 'next' ? '<span class="bp-live-key">laufende Saison</span>' : '') + ['LP', 'PO', 'Q3', 'Q2', 'Q1'].map(function (k) { return '<span class="bp-ek e-' + k + '">' + k + ' = ' + ENTRY[k] + '</span>'; }).join('') + '</div></div>';
    var list = ids.slice().sort(function (a, b) { return clubs[b].total - clubs[a].total || (bp.field[b].rep - bp.field[a].rep); });
    var cBody = list.map(function (id, i) {
      var c = clubs[id];
      return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(id, { cls: 'sm' }) + '</td><td class="l muted small">' + esc(bp.field[id].st) + '</td>' + c.years.map(val).join('') +
        '<td class="pts"' + (c.floor ? ' title="Eigene Punkte ' + UI.num1(c.own) + ', angehoben auf 20 % des Landeskoeffizienten"' : '') + '>' + UI.num1(c.total) + (c.floor ? '<sup>*</sup>' : '') + '</td></tr>';
    }).join('');
    var cTable = '<div class="card"><div class="card-head"><h2>Vereinswertung</h2><span class="grow"></span><span class="muted">' + (season ? 'die ' + ids.length + ' Teilnehmer dieser Saison' : 'die ' + ids.length + ' Vereine der Vorschau') + '</span></div><div class="card-body flush scroll-x"><table class="t bp-coef-t"><thead><tr><th>#</th><th class="l">Verein</th><th class="l">Land</th>' + yh + '<th>Gesamt</th></tr></thead><tbody>' + cBody + '</tbody></table></div>' +
      '<div class="legend"><span style="--c:transparent">* weniger eigene Punkte als 20 % des Landeskoeffizienten: dann zählen die 20 %</span></div></div>';
    var P = B.pts;
    var how = '<div class="card"><div class="card-head"><h2>So wird gerechnet</h2></div><div class="card-body bp-rules">' +
      '<p><b>Punkte je Spiel.</b> Sieg ' + P.win + ', Unentschieden ' + P.draw + ' (in der Qualifikation die Hälfte: ' + UI.num1(P.qWin) + ' und ' + UI.num1(P.qDraw) + '). Elfmeterschießen zählt nicht, nur das Ergebnis nach 90 bzw. 120 Minuten.</p>' +
      '<p><b>Bonus.</b> Teilnahme an der Ligaphase ' + P.league + ', Platz 1–8 der Ligaphase noch ' + P.top8 + ', Platz 9–16 noch ' + P.top16 + ', jede erreichte Runde ab dem Achtelfinale ' + P.round + ' (Achtelfinale, Viertelfinale, Halbfinale, Finale).</p>' +
      '<p><b>Land.</b> Je Saison die Punkte aller vier Vereine des Landes, geteilt durch 4. Der Landeskoeffizient ist die Summe der letzten 5 Saisons und entscheidet über die Startplätze (Rang 1–2, 3–6, 7–12, 13–16). Gleichstand: das jüngste Jahr, dann das Ansehen der vier Besten.</p>' +
      '<p><b>Verein.</b> Seine eigenen Punkte der letzten 5 Saisons, mindestens aber 20 % des Landeskoeffizienten. Danach richten sich die Töpfe der Ligaphase und wer in der Qualifikation gesetzt ist.</p>' +
      '<p><b>Start.</b> Solange es noch keine 5 Jahre Bundesland-Pokal gibt, stehen für die fehlenden Jahre Startwerte aus dem Ansehen (je Land aus den vier Besten, je Verein aus seinem eigenen). Jedes gespielte Jahr ersetzt einen Startwert, nach 5 Jahren zählt nur noch der Bundesland-Pokal.</p></div></div>';
    return sw + '<div class="grid cols-2">' + sTable + how + '</div><div style="margin-top:16px">' + cTable + '</div>';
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
  UI.actions.bpRedraw = function (b) {
    var season = FR.current(FR.state);
    if (FR.bpRedraw(season, b.getAttribute('data-k'))) { after(season); UI.toast('Neu ausgelost'); }
  };
  UI.actions.bpSim = function (b) {
    var season = FR.current(FR.state), k = b.getAttribute('data-k');
    if (FR.bpCurrent(season.bp) !== k) { UI.toast('Erst die Runde davor fertig spielen'); return; }
    FR.simBP(season, k); after(season);
  };
  UI.actions.bpSimDay = function (b) {
    var season = FR.current(FR.state), md = +b.getAttribute('data-md'), lp = season.bp.st.LP;
    if (!FR.bpEditable(season, 'LP') || !FR.bpStageDone(season.bp, 'PO')) return;
    lp.days[md - 1].forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(Math.random); m[2] = g[0]; m[3] = g[1]; } });
    FR.bpSync(season);
    season.status = FR.progress(season).done ? 'done' : 'running';
    after(season);
  };
})(globalThis.FR = globalThis.FR || {});
