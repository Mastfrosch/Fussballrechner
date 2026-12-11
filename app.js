(function(){
'use strict';

const TEAMS={};
(window.FR_TEAMS||[]).forEach(function(row){
  TEAMS[row[0]]={id:row[0], name:row[1], bl:row[2]||'', crest:'wappen/'+row[4]};
});
const COMP={de:'Deutsche Meisterschaft', bl:'Bundesliga', dfb:'DFB-Pokal', ddr:'DDR-Meisterschaft', fdgb:'FDGB-Pokal', land:'Landespokal'};
const PY=[
  {id:'BL', name:'Bundesliga', level:1, size:20, up:0, down:3},
  {id:'BL2', name:'2. Bundesliga', level:2, size:20, up:3, down:3, upTo:'BL'},
  {id:'BL3', name:'3. Bundesliga', level:3, size:20, up:3, down:4, upTo:'BL2'},
  {id:'L4NO', name:'4. Liga Nordost', level:4, size:18, up:2, down:2, upTo:'BL3', half:'NO', flex:true},
  {id:'L4SW', name:'4. Liga Südwest', level:4, size:18, up:2, down:2, upTo:'BL3', half:'SW', flex:true},
  {id:'RGN', name:'Regionalliga Nord', level:5, size:16, up:1, down:1, upTo:'L4NO', half:'NO', flex:true, share:true, states:['Niedersachsen','Bremen','Hamburg','Schleswig-Holstein','Mecklenburg-Vorpommern']},
  {id:'RGNO', name:'Regionalliga Ost', level:5, size:16, up:1, down:1, upTo:'L4NO', half:'NO', flex:true, share:true, states:['Berlin','Brandenburg','Sachsen-Anhalt','Sachsen','Thüringen']},
  {id:'RGW', name:'Regionalliga West', level:5, size:16, up:1, down:1, upTo:'L4SW', half:'SW', flex:true, share:true, states:['Nordrhein-Westfalen','Rheinland-Pfalz','Saarland','Hessen']},
  {id:'RGS', name:'Regionalliga Süd', level:5, size:16, up:1, down:1, upTo:'L4SW', half:'SW', flex:true, share:true, states:['Bayern','Baden-Württemberg']}
];
const L={}; PY.forEach(function(l){ L[l.id]=l; });
const STATE_RG={};
PY.filter(function(l){ return l.states; }).forEach(function(l){ l.states.forEach(function(st){ STATE_RG[st]=l.id; }); });
const NAV=[
  {id:'PK', label:'Pokal'},
  {id:'BL', label:'Bundesliga'},
  {id:'BL2', label:'2. Bundesliga'},
  {id:'BL3', label:'3. Bundesliga'},
  {id:'L4NO', label:'4. Liga NO'},
  {id:'L4SW', label:'4. Liga SW'},
  {id:'RGN', label:'Regionalliga N'},
  {id:'RGNO', label:'Regionalliga O'},
  {id:'RGW', label:'Regionalliga W'},
  {id:'RGS', label:'Regionalliga S'},
  {id:'AM', label:'Amateurliga'},
  {id:'AN', label:'Ansehen'},
  {id:'VI', label:'Vereinsinfo'},
  {id:'IN', label:'Info'},
  {id:'REG', label:'Regeln'}
];

function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function secondTeam(name){
  const s=String(name||'');
  if (s==='SSV Jeddeloh II') return false;
  if (/\b(II|III|IV)\b/.test(s)) return true;
  if (/\bU\s?(19|21|23)\b/i.test(s)) return true;
  if (/\bReserve\b/i.test(s)) return true;
  if (/\bzwei(te|ten)?\b/i.test(s)) return true;
  if (/\bAmateure\b/i.test(s) && s!=='SC Berliner Amateure') return true;
  if (/(?:^|\s)2\.$/.test(s) || /\s2$/.test(s)) return true;
  if (/\s[Bb]$/.test(s)) return true;
  return false;
}
function blocked(name){
  const s=String(name||'').toLowerCase();
  return s.indexOf('rb leipzig')>=0 || s.indexOf('rasenballsport')>=0 || s.indexOf('red bull leipzig')>=0;
}
function hidden(team){ return !team || blocked(team.name) || secondTeam(team.name); }
function showName(name){
  if (/greuther\s+f[uü]rth/i.test(String(name||''))) return 'SpVgg Fürth';
  return name||'';
}
function coordOf(id){
  const c=window.FR_COORDS&&window.FR_COORDS[id];
  if (!c) return null;
  return {lat:+c[0], lon:+c[1], stadion:c[2]||''};
}
function regionOf(id){ return STATE_RG[TEAMS[id]&&TEAMS[id].bl]||''; }
function halfOf(id){ const rg=L[regionOf(id)]; return rg?rg.half:''; }
function realLevel(){
  const map={};
  ((window.FR_REAL&&window.FR_REAL.levels)||[]).forEach(function(level){
    (level.leagues||[]).forEach(function(lg){ (lg.ids||[]).forEach(function(id){ map[id]=level.level; }); });
  });
  return map;
}
function yearOf(season){ return parseInt(String(season).slice(0,4),10)||0; }
function ansehenValue(id){ return window.FR_AN.value(id); }
function ansehenBuckets(id){
  const info=window.FR_AN.info(id);
  const b={liga:0, dfb:0, land:0, titel:0, euro:0, aufstieg:0, sum:info.value, end:info.end};
  (info.lines||[]).forEach(function(l){
    if (b[l.kind]!=null) b[l.kind]+=l.today||0;
  });
  return b;
}
function de1(n){ return (Math.round((+n||0)*10)/10).toFixed(1).replace('.', ','); }
function de2(n){ return (Math.round((+n||0)*100)/100).toFixed(2).replace('.', ','); }
function ansehenTd(id){ return '<td class="num an-val">'+de2(ansehenValue(id))+'</td>'; }
function historyRows(id){
  const H=window.FR_HISTORY;
  if (!H||!H.rows||!H.rows[id]) return [];
  return H.rows[id].map(function(r){
    return {season:H.seasons[r[0]]||'', liga:H.ligas[r[1]]||'', ebene:r[2], n:r[3], pl:r[4]};
  }).filter(function(r){ return r.season&&r.pl!=null; });
}
// Echte Ligen, die vor der Umbenennung der Pyramide als Name stehen blieben.
const HIST_LEAGUE={
  'Bundesliga':1,'2. Bundesliga':1,'3. Liga':1,'3. Bundesliga':1,'4. Bundesliga':1,
  '5. Liga Nordost':1,'5. Liga Südwest':1,
  'Regionalliga Nord':1,'Regionalliga Nordost':1,'Regionalliga West':1,'Regionalliga Süd':1
};
function shownLeague(name){
  const text=String(name||'');
  if (!text) return '';
  if (HIST_LEAGUE[text]) return text;
  if (PY.some(function(l){ return l.name===text; })) return text;
  return 'Amateurliga';
}
function ligaLabel(name, ebene){
  const text=shownLeague(name);
  if (!text) return '';
  if (text==='Amateurliga') return 'Amateurliga';
  if (ebene==null || ebene==='') return text;
  return text+' ('+ebene+')';
}
function seasonLigaLabel(name, level, src){
  const text=String(name||'').trim();
  let base=text;
  if (src==='rechner' && (!base || base==='Amateurliga' || base.indexOf('Amateurliga ')===0)) base='Amateurliga';
  if (!base) return '';
  if (level==null || level==='') return base;
  return base+' ('+level+')';
}
function historyNameGaps(){
  const H=window.FR_HISTORY;
  const out=[];
  if (!H||!H.rows) return out;
  Object.keys(H.rows).forEach(function(id){
    (H.rows[id]||[]).forEach(function(r){
      const liga=H.ligas?H.ligas[r[1]]:'';
      const season=H.seasons?H.seasons[r[0]]:'';
      if (!liga || !String(liga).trim()) out.push(id+' '+season);
    });
  });
  return out;
}
function liveHistoryRow(id){
  const season=cur();
  if (!season || season.status==='done') return null;
  let hit=null;
  PY.forEach(function(l){
    const teams=(season.leagues[l.id]&&season.leagues[l.id].teams)||[];
    const i=teams.indexOf(id);
    if (i<0) return;
    const table=(season.tables&&season.tables[l.id])||[];
    const row=table.filter(function(r){ return r.id===id; })[0];
    hit={season:season.name, liga:l.name, ebene:l.level, pl:row?row.pl:(i+1), lid:l.id, n:teams.length};
  });
  if (hit) return hit;
  (season.unter||[]).forEach(function(u){
    const teams=u.teams||[];
    const i=teams.indexOf(id);
    if (i<0) return;
    const row=(u.table||[]).filter(function(r){ return r.id===id; })[0];
    hit={season:season.name, liga:u.name, ebene:u.level, pl:row?row.pl:(i+1), lid:'', n:teams.length};
  });
  return hit;
}
function realHome(){
  const map={};
  ((window.FR_REAL&&window.FR_REAL.levels)||[]).forEach(function(level){
    if (level.level<6) return;
    (level.leagues||[]).forEach(function(lg, i){
      const key=level.level+':'+i;
      (lg.ids||[]).forEach(function(id){ if (!map[id]) map[id]={key:key, name:lg.name, level:level.level}; });
    });
  });
  return map;
}
function ansehenRank(ids){
  const levels=realLevel();
  ids.sort(function(a, b){
    const d=ansehenValue(b)-ansehenValue(a);
    if (d) return d;
    const la=levels[a]||99, lb=levels[b]||99;
    if (la!==lb) return la-lb;
    return showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de');
  });
  return ids;
}
function buildWorld(){
  // Start 2026/27 nach Ansehen. Gleichstand: reale Ebene, dann Name.
  // 1–20 Bundesliga, 21–40 2. Bundesliga, 41–60 3. Bundesliga.
  // Ab der 4. Liga gilt die Hälfte, darunter die Region.
  const order=ansehenRank(Object.keys(TEAMS).filter(function(id){ return id!=='t697' && !hidden(TEAMS[id]); }));
  const leagues={};
  PY.forEach(function(l){ leagues[l.id]=[]; });
  const taken={};
  let i=0;
  ['BL','BL2','BL3'].forEach(function(id){
    while (leagues[id].length<L[id].size && i<order.length){ leagues[id].push(order[i]); taken[order[i]]=1; i++; }
  });
  function fillHalf(half, l5, rgs){
    const pool=ansehenRank(order.filter(function(id){ return !taken[id] && halfOf(id)===half; }));
    pool.slice(0, L[l5].size).forEach(function(id){ leagues[l5].push(id); taken[id]=1; });
    rgs.forEach(function(rg){
      const sub=ansehenRank(order.filter(function(id){ return !taken[id] && regionOf(id)===rg; }));
      sub.slice(0, L[rg].size).forEach(function(id){ leagues[rg].push(id); taken[id]=1; });
    });
  }
  fillHalf('NO','L4NO',['RGN','RGNO']);
  fillHalf('SW','L4SW',['RGW','RGS']);
  const home=realHome();
  const unterMap={};
  Object.keys(home).forEach(function(id){
    if (taken[id]||hidden(TEAMS[id])||id==='t697') return;
    const h=home[id];
    if (!unterMap[h.key]) unterMap[h.key]={id:h.key, name:h.name, level:h.level, teams:[]};
    unterMap[h.key].teams.push(id);
  });
  const unter=Object.keys(unterMap).map(function(k){ return unterMap[k]; }).filter(function(u){ return u.teams.length>=2; });
  unter.forEach(function(u){
    const count={};
    u.teams.forEach(function(id){ const rg=regionOf(id)||''; count[rg]=(count[rg]||0)+1; });
    let best='', n=0;
    Object.keys(count).forEach(function(rg){ if (count[rg]>n){ best=rg; n=count[rg]; } });
    u.parent=best;
  });
  const placed={};
  Object.keys(taken).forEach(function(id){ placed[id]=1; });
  unter.forEach(function(u){ u.teams.forEach(function(id){ placed[id]=1; }); });
  const amateur={};
  Object.keys(TEAMS).forEach(function(id){
    if (placed[id]||hidden(TEAMS[id])||id==='t697') return;
    const bl=TEAMS[id].bl;
    const rg=regionOf(id);
    if (!bl||!rg) return;
    if (!amateur[bl]) amateur[bl]={id:'AM:'+bl, name:'Amateurliga '+bl, level:7, parent:rg, teams:[]};
    amateur[bl].teams.push(id);
  });
  Object.keys(amateur).sort(function(a,b){ return a.localeCompare(b,'de'); }).forEach(function(bl){
    if (amateur[bl].teams.length) unter.push(amateur[bl]);
  });
  return {leagues:leagues, unter:unter};
}
function poisson(l){ const L0=Math.exp(-l); let k=0, p=1; do{ k++; p*=Math.random(); }while(p>L0); return k-1; }
function roundRobin(ids){
  const src=ids.slice();
  if (src.length<2) return [];
  if (src.length%2) src.push(null);
  const n=src.length, rounds=[];
  const arr=src.slice();
  for (let r=0;r<n-1;r++){
    const pairs=[];
    for (let i=0;i<n/2;i++){
      const a=arr[i], b=arr[n-1-i];
      if (a&&b) pairs.push(r%2?[b,a]:[a,b]);
    }
    rounds.push(pairs);
    const rest=arr.slice(1);
    rest.unshift(rest.pop());
    arr.length=0; arr.push(src[0]); rest.forEach(function(x){ arr.push(x); });
  }
  return rounds.concat(rounds.map(function(rd){ return rd.map(function(p){ return [p[1], p[0]]; }); }));
}
function playMatch(h, a){
  return {h:h, a:a, hg:Math.min(8, poisson(1.45)), ag:Math.min(8, poisson(1.15))};
}
function addSide(r, mine, opp){
  r.sp++; r.tg+=mine; r.gt+=opp;
  if (mine>opp){ r.s++; r.pkt+=3; }
  else if (mine<opp) r.n++;
  else { r.u++; r.pkt++; }
}
function decidedWinner(m){
  if (!m || m.hg==null || m.ag==null || +m.hg!==+m.ag) return '';
  if (m.ph!=null && m.pa!=null && +m.ph!==+m.pa) return +m.ph>+m.pa?m.h:m.a;
  if (m.winner===m.h || m.winner===m.a) return m.winner;
  return '';
}
function sideCode(m, id){
  const pen=decidedWinner(m);
  if (pen) return pen===id?'s':'n';
  const gf=m.h===id?+m.hg:+m.ag, ga=m.h===id?+m.ag:+m.hg;
  if (gf>ga) return 's';
  if (gf<ga) return 'n';
  return 'u';
}
function resultLetter(m, id){
  const code=sideCode(m, id);
  return code==='s'?'S':code==='n'?'N':'U';
}
function tableOf(ids, matches, mode){
  const seed={};
  const row={};
  ids.forEach(function(id, i){ seed[id]=i; row[id]={id:id, sp:0, s:0, u:0, n:0, tg:0, gt:0, pkt:0}; });
  (matches||[]).forEach(function(m){
    if (!row[m.h]||!row[m.a]||m.hg==null) return;
    if (mode!=='away') addSide(row[m.h], m.hg, m.ag);
    if (mode!=='home') addSide(row[m.a], m.ag, m.hg);
  });
  const list=ids.map(function(id){ return row[id]; });
  list.sort(function(a,b){
    if (b.pkt!==a.pkt) return b.pkt-a.pkt;
    const gd=(b.tg-b.gt)-(a.tg-a.gt); if (gd) return gd;
    if (b.tg!==a.tg) return b.tg-a.tg;
    if (!a.sp && !b.sp) return seed[a.id]-seed[b.id];
    return showName(TEAMS[a.id].name).localeCompare(showName(TEAMS[b.id].name),'de');
  });
  list.forEach(function(r,i){ r.pl=i+1; r.ppg=r.sp?r.pkt/r.sp:0; });
  return list;
}
function buildFixtures(ids){
  const matches=[];
  roundRobin(ids).forEach(function(rd, ri){
    rd.forEach(function(p){ matches.push({h:p[0], a:p[1], hg:null, ag:null, md:ri+1}); });
  });
  return matches;
}
// Gespeicherte Hinrunden aus dem alten Rechner, d544d10 app.js BREAK_HALF_SRC.
// 16, 20 und 22: genau drei Breaks. 18: keine Dreierserie. Die Rückrunde spiegelt.
const BREAK_HALF_SRC={
  16:'7,8;6,9;0,14;1,15;2,12;3,13;5,11;4,10|8,6;9,7;15,0;14,3;12,1;13,2;10,5;11,4|1,0;8,9;7,10;6,11;3,15;2,14;5,12;4,13|1,2;0,3;10,8;11,9;15,4;14,5;12,7;13,6|2,0;3,1;9,10;8,11;5,15;7,13;4,12;6,14|2,3;11,10;1,4;12,9;0,5;13,8;15,6;14,7|4,2;5,3;11,13;10,12;6,1;9,14;7,0;8,15|3,4;2,5;13,10;12,11;0,6;1,7;14,8;15,9|6,3;4,0;5,1;11,14;8,12;9,13;7,2;10,15|4,5;13,12;2,6;3,7;14,10;15,11;0,9;1,8|6,5;7,4;12,14;13,15;11,0;10,1;8,2;9,3|4,6;5,7;14,13;15,12;0,10;1,11;3,8;2,9|7,6;14,15;8,5;9,4;12,0;13,1;11,2;10,3|4,8;5,9;6,10;7,11;2,15;1,14;0,13;3,12|8,0;9,1;10,2;11,3;15,7;13,5;12,6;14,4',
  18:'17,0;16,1;2,15;14,3;4,13;12,5;6,11;10,7;8,9|1,17;0,2;3,16;15,4;5,14;13,6;7,12;11,8;9,10|17,2;1,3;4,0;16,5;6,15;14,7;8,13;12,9;10,11|3,17;2,4;5,1;0,6;7,16;15,8;9,14;13,10;11,12|17,4;3,5;6,2;1,7;8,0;16,9;10,15;14,11;12,13|5,17;4,6;7,3;2,8;9,1;0,10;11,16;15,12;13,14|17,6;5,7;8,4;3,9;10,2;1,11;12,0;16,13;14,15|7,17;6,8;9,5;4,10;11,3;2,12;13,1;0,14;15,16|17,8;7,9;10,6;5,11;12,4;3,13;14,2;1,15;16,0|9,17;8,10;11,7;6,12;13,5;4,14;15,3;2,16;0,1|17,10;9,11;12,8;7,13;14,6;5,15;16,4;3,0;1,2|11,17;10,12;13,9;8,14;15,7;6,16;0,5;4,1;2,3|17,12;11,13;14,10;9,15;16,8;7,0;1,6;5,2;3,4|13,17;12,14;15,11;10,16;0,9;8,1;2,7;6,3;4,5|17,14;13,15;16,12;11,0;1,10;9,2;3,8;7,4;5,6|17,15;14,16;0,13;12,1;2,11;10,3;4,9;8,5;6,7|16,17;15,0;1,14;13,2;3,12;11,4;5,10;9,6;7,8',
  20:'8,11;9,10;0,18;1,19;7,13;6,12;2,16;3,17;5,14;4,15|11,9;10,8;19,0;18,1;12,7;13,6;16,3;17,2;14,4;15,5|1,0;10,11;9,12;8,13;7,14;2,19;3,18;4,17;5,16;6,15|1,2;0,3;12,10;13,11;14,9;18,4;19,5;16,8;15,7;17,6|2,0;3,1;11,12;10,13;9,15;8,14;4,19;5,18;6,16;7,17|2,3;13,12;1,4;14,11;16,10;0,9;18,6;15,8;17,5;19,7|4,3;13,14;5,2;12,15;6,1;11,16;10,17;8,0;7,18;9,19|2,4;14,12;15,13;3,6;1,5;17,11;18,10;0,7;16,9;19,8|13,16;4,0;5,3;6,2;10,14;11,15;7,1;12,19;8,17;9,18|15,14;4,6;16,12;3,7;17,13;0,5;2,9;1,8;18,11;19,10|14,16;5,4;7,2;6,0;10,15;12,17;8,3;9,1;13,18;11,19|5,6;16,15;4,7;17,14;2,8;3,9;19,13;18,12;0,11;1,10|7,5;15,17;8,6;16,18;9,4;14,19;13,0;10,3;12,1;11,2|6,7;17,16;5,9;19,15;4,8;18,14;0,12;1,13;3,11;2,10|8,7;17,18;9,6;16,19;11,5;10,4;15,1;14,0;13,2;12,3|7,9;19,17;5,8;18,15;6,10;4,11;0,16;1,14;2,12;3,13|9,8;18,19;10,7;11,6;17,0;16,1;12,5;13,4;15,3;14,2|8,12;9,13;7,11;5,10;1,17;0,15;3,19;2,18;6,14;4,16|13,5;12,4;19,6;14,3;15,2;16,7;17,9;18,8;10,0;11,1'
};
function parsedHalf(n){
  const src=BREAK_HALF_SRC[n];
  if (!src) return null;
  return src.split('|').map(function(round){
    return round.split(';').map(function(p){
      const c=p.split(',');
      return [+c[0], +c[1]];
    });
  });
}
function leagueFixtures(ids){
  const rounds=parsedHalf(ids.length);
  if (!rounds) return buildFixtures(ids);
  const n=ids.length;
  const appeal=ids.map(function(id){ try{ return ansehenValue(id)||0; }catch(e){ return 0; } });
  let best=null, bestScore=-1;
  for (let t=0;t<360;t++){
    const perm=[];
    for (let i=0;i<n;i++) perm.push(i);
    for (let i=n-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      const tmp=perm[i]; perm[i]=perm[j]; perm[j]=tmp;
    }
    const flip=Math.random()<0.5;
    let score=0;
    rounds.forEach(function(ps, r){
      ps.forEach(function(p){
        let H=perm[p[0]], A=perm[p[1]];
        if (flip){ const swap=H; H=A; A=swap; }
        score+=(r+1)*Math.min(appeal[H]||0, appeal[A]||0);
      });
    });
    if (score>bestScore){ bestScore=score; best={perm:perm.slice(), flip:flip}; }
  }
  const hin=rounds.map(function(ps){
    return ps.map(function(p){
      let H=best.perm[p[0]], A=best.perm[p[1]];
      if (best.flip){ const swap=H; H=A; A=swap; }
      return {h:ids[H], a:ids[A]};
    });
  });
  const all=hin.concat(hin.map(function(ps){ return ps.map(function(m){ return {h:m.a, a:m.h}; }); }));
  const matches=[];
  all.forEach(function(ps, ri){
    ps.forEach(function(m){ matches.push({h:m.h, a:m.a, hg:null, ag:null, md:ri+1}); });
  });
  return matches;
}
function simLeague(ids){
  const matches=buildFixtures(ids);
  matches.forEach(function(m){
    const s=playMatch(m.h, m.a);
    m.hg=s.hg; m.ag=s.ag;
  });
  return {matches:matches, table:tableOf(ids, matches)};
}
function roundLabel(n){
  if (n<=2) return 'Finale';
  if (n<=4) return 'Halbfinale';
  if (n<=8) return 'Viertelfinale';
  if (n<=16) return 'Achtelfinale';
  if (n<=32) return '2. Runde';
  return '1. Runde';
}
function shuffleIds(ids){
  const a=ids.slice();
  for (let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const t=a[i]; a[i]=a[j]; a[j]=t;
  }
  return a;
}
function penaltyPair(homeWins){
  let win=4+Math.floor(Math.random()*3);
  let lose=win-1;
  if (Math.random()<0.25) lose=Math.max(0, win-2);
  if (Math.random()<0.2){ win+=1; lose=win-1; }
  return homeWins?[win, lose]:[lose, win];
}
function decideMatch(h, a){
  const m=playMatch(h, a);
  if (m.hg===m.ag){
    const homeWins=Math.random()<0.5;
    const pen=penaltyPair(homeWins);
    m.ph=pen[0];
    m.pa=pen[1];
    m.winner=homeWins?h:a;
    m.nv=true;
  } else {
    m.winner=m.hg>m.ag?h:a;
    m.nv=false;
    m.ph=null;
    m.pa=null;
  }
  return m;
}
function cupWinnerOf(m){
  if (!m || m.hg==null || m.ag==null) return '';
  if (+m.hg!==+m.ag) return +m.hg>+m.ag?m.h:m.a;
  return decidedWinner(m);
}
function cupPhase(m){
  if (!m || m.hg==null || m.ag==null) return 'open';
  if (+m.hg!==+m.ag) return m.nv?'nv':'score';
  if (m.ph==null || m.pa==null || +m.ph===+m.pa) return 'ie';
  return 'ie-won';
}
function playPairs(pairs){
  const played=[], next=[];
  pairs.forEach(function(pair){
    const h=pair[0], a=pair[1];
    if (!h || !a){ next.push(h||a); return; }
    const m=decideMatch(h, a);
    played.push(m);
    next.push(m.winner);
  });
  return {played:played, next:next};
}
function pairRandom(ids){
  const s=shuffleIds(ids);
  const pairs=[];
  for (let i=0;i<s.length;i+=2){
    if (!s[i+1]) pairs.push([s[i], null]);
    else pairs.push(Math.random()<0.5?[s[i], s[i+1]]:[s[i+1], s[i]]);
  }
  return pairs;
}
function nextPow2(n){
  let p=1;
  while (p<n) p*=2;
  return p;
}
function landRoundName(n){
  if (n<=2) return 'Finale';
  if (n<=4) return 'Halbfinale';
  if (n<=8) return 'Viertelfinale';
  if (n<=16) return 'Achtelfinale';
  return 'Runde der '+n;
}
let realLandRankCache=null;
function realLandRank(id){
  if (!realLandRankCache){
    realLandRankCache={};
    ((window.FR_REAL&&window.FR_REAL.levels)||[]).forEach(function(lv){
      let rank=0;
      if (lv.level===3) rank=3;
      else if (lv.level===4) rank=5;
      if (!rank) return;
      (lv.leagues||[]).forEach(function(lg){
        (lg.ids||[]).forEach(function(tid){ if (realLandRankCache[tid]==null) realLandRankCache[tid]=rank; });
      });
    });
  }
  return realLandRankCache[id]||6;
}
function landClass(id, season){
  const here=season||cur();
  let py=0;
  if (here&&here.leagues) PY.forEach(function(l){
    if (l.level<3||l.level>5) return;
    const teams=here.leagues[l.id]&&here.leagues[l.id].teams||[];
    if (teams.indexOf(id)>=0) py=l.level;
  });
  if (py) return py;
  return realLandRank(id);
}
function landHomePair(a, b, season){
  const ca=landClass(a, season), cb=landClass(b, season);
  if (ca!==cb) return ca>cb?[a, b]:[b, a];
  return Math.random()<0.5?[a, b]:[b, a];
}
function swapLandSides(m){
  const h=m.h; m.h=m.a; m.a=h;
  if (m.hg!=null||m.ag!=null){ const g=m.hg; m.hg=m.ag; m.ag=g; }
  if (m.ph!=null||m.pa!=null){ const p=m.ph; m.ph=m.pa; m.pa=p; }
}
function landFixHome(season, cup){
  let n=0;
  (cup&&cup.rounds||[]).forEach(function(r){
    (r.played||[]).forEach(function(m){
      if (!m||!m.h||!m.a) return;
      if (landClass(m.a, season)<=landClass(m.h, season)) return;
      swapLandSides(m);
      n++;
    });
  });
  if (n) refreshCupWinner(cup);
  return n;
}
function planLandRoundNames(n){
  const byeN=nextPow2(n)-n;
  const names=[];
  let left;
  if (byeN>0){
    names.push('Vorrunde');
    left=nextPow2(n)/2;
  } else {
    names.push(landRoundName(n));
    left=n/2;
  }
  while (left>=2){
    names.push(landRoundName(left));
    left=left/2;
  }
  names.reverse();
  return names;
}
function landShell(ids, fill){
  const entrants=ids.filter(Boolean);
  const names=planLandRoundNames(entrants.length);
  const byeN=nextPow2(entrants.length)-entrants.length;
  const ranked=entrants.slice().sort(function(a,b){ return ansehenValue(b)-ansehenValue(a); });
  const rounds=names.map(function(name){ return {name:name, drawn:false, played:[], byes:[]}; });
  const first=rounds[rounds.length-1];
  if (first) first.byes=ranked.slice(0, byeN);
  return {winner:'', rounds:rounds, entrants:entrants, byes:byeN, fill:fill||null};
}
function pairFinal(ids){
  if (!ids[1]) return [[ids[0], null]];
  return Math.random()<0.5?[[ids[0], ids[1]]]:[[ids[1], ids[0]]];
}
function pairAmateurHome(ids, am){
  const amateurs=[], pros=[];
  ids.forEach(function(id){ (am[id]?amateurs:pros).push(id); });
  const A=shuffleIds(amateurs), P=shuffleIds(pros);
  const pairs=[];
  while (A.length && P.length) pairs.push([A.pop(), P.pop()]);
  const rest=shuffleIds(A.concat(P));
  for (let i=0;i<rest.length;i+=2){
    if (!rest[i+1]) pairs.push([rest[i], null]);
    else pairs.push(Math.random()<0.5?[rest[i], rest[i+1]]:[rest[i+1], rest[i]]);
  }
  return pairs;
}
function dfbRoundNames(){
  return ['Finale','Halbfinale','Viertelfinale','Achtelfinale','2. Runde','1. Runde'];
}
function dfbShellFrom(qual, seeded){
  return {
    winner:'',
    rounds:dfbRoundNames().map(function(name){ return {name:name, drawn:false, played:[], byes:[]}; }),
    entrants:(qual.pro||[]).concat(qual.amateur||[]),
    pots:{pro:(qual.pro||[]).slice(), amateur:(qual.amateur||[]).slice()},
    slots:qual.slots||[],
    reasons:qual.reasons||{},
    seeded:!!seeded
  };
}
function stateNames(){
  const seen={};
  Object.keys(TEAMS).forEach(function(id){
    const bl=TEAMS[id]&&TEAMS[id].bl;
    if (bl) seen[bl]=1;
  });
  return Object.keys(seen).sort(function(a,b){ return a.localeCompare(b,'de'); });
}
function pyramidRank(season){
  const out=[];
  PY.forEach(function(l){
    const table=season.tables&&season.tables[l.id];
    const ids=table&&table.length?table.map(function(r){ return r.id; }):((season.leagues[l.id]&&season.leagues[l.id].teams)||[]);
    ids.forEach(function(id){ if (out.indexOf(id)<0) out.push(id); });
  });
  return out;
}
function statePools(season, bl){
  const league=[], amateur=[], top=[], seen={};
  function ok(id){
    return TEAMS[id] && TEAMS[id].bl===bl && !seen[id] && !hidden(TEAMS[id]) && id!=='t697';
  }
  function take(id, bucket){
    if (!ok(id)) return;
    seen[id]=1;
    bucket.push(id);
  }
  PY.forEach(function(l){
    const table=season.tables&&season.tables[l.id];
    const ids=table&&table.length?table.map(function(r){ return r.id; }):((season.leagues[l.id]&&season.leagues[l.id].teams)||[]);
    const bucket=l.level<=2?top:(l.level<=5?league:amateur);
    ids.forEach(function(id){ take(id, bucket); });
  });
  (season.unter||[]).forEach(function(u){
    const ids=u.table&&u.table.length?u.table.map(function(r){ return r.id; }):(u.teams||[]);
    ids.forEach(function(id){ take(id, amateur); });
  });
  amateur.sort(function(a,b){ return ansehenValue(b)-ansehenValue(a); });
  return {league:league, amateur:amateur, top:top};
}
const LAND_CAP=128;
// 5 Prozent, kaufmännisch, ab 0,5 aufwärts. 128 Plätze sind 6,4 und werden 6.
function landLosQuota(field){
  const n=Math.max(0, field|0);
  return Math.floor((n*5+50)/100);
}
function landSeatPlan(leagueN, amateurN){
  const ligaAll=Math.max(0, leagueN|0), amAll=Math.max(0, amateurN|0);
  const liga=Math.min(ligaAll, LAND_CAP);
  const take=Math.min(LAND_CAP-liga, amAll);
  const field=liga+take;
  const los=Math.min(landLosQuota(field), take);
  return {liga:liga, ansehen:take-los, los:los, field:field, all:ligaAll+amAll<=LAND_CAP};
}
function landField(season, bl){
  const pools=statePools(season, bl);
  const plan=landSeatPlan(pools.league.length, pools.amateur.length);
  const leagueIn=pools.league.slice(0, plan.liga);
  const byAn=pools.amateur.slice(0, plan.ansehen);
  const drawn=shuffleIds(pools.amateur.slice(plan.ansehen)).slice(0, plan.los);
  return {ids:leagueIn.concat(byAn, drawn), fill:plan};
}
function cupEnds(cup){
  const rounds=(cup&&cup.rounds)||[];
  let fin=null;
  rounds.forEach(function(r){ if (r&&r.name==='Finale') fin=r; });
  const m=fin&&fin.played&&fin.played[0];
  if (!m) return {winner:(cup&&cup.winner)||'', finalist:''};
  return {winner:m.winner, finalist:m.winner===m.h?m.a:m.h};
}
function seasonLeagues(season){
  const out={};
  PY.forEach(function(l){
    out[l.id]=(season&&season.leagues&&season.leagues[l.id]&&season.leagues[l.id].teams)||[];
  });
  return out;
}
function cupPlayer(id){
  return !!(TEAMS[id] && !hidden(TEAMS[id]) && id!=='t697');
}
function dfbOrder(prev, leagues){
  const tier={}, place={};
  if (prev&&prev.tables){
    PY.forEach(function(l){
      (prev.tables[l.id]||[]).forEach(function(r){
        if (!r||!r.id||tier[r.id]!=null) return;
        tier[r.id]=l.level;
        place[r.id]=r.pl||999;
      });
    });
  } else {
    PY.forEach(function(l){
      (leagues[l.id]||[]).forEach(function(id, i){
        if (tier[id]!=null) return;
        tier[id]=l.level;
        place[id]=i+1;
      });
    });
  }
  return function(a, b){
    const ta=tier[a]==null?9:tier[a], tb=tier[b]==null?9:tier[b];
    if (ta!==tb) return ta-tb;
    const pa=place[a]==null?999:place[a], pb=place[b]==null?999:place[b];
    if (pa!==pb) return pa-pb;
    const d=ansehenValue(b)-ansehenValue(a);
    if (d) return d;
    return showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de');
  };
}
function dfbQualify(prev, leagues, landCups){
  const rank=dfbOrder(prev, leagues);
  const reasons={};
  const taken={};
  function claim(id, how){
    if (!id||taken[id]||!cupPlayer(id)) return '';
    taken[id]=1;
    reasons[id]=how;
    return id;
  }
  const proPool=(leagues.BL||[]).concat(leagues.BL2||[]).filter(cupPlayer);
  proPool.sort(rank);
  const pro=[];
  proPool.forEach(function(id){ if (pro.length<32 && claim(id, 'profitopf')) pro.push(id); });
  const ligaPool=[];
  (leagues.BL2||[]).forEach(function(id){ if (!taken[id] && cupPlayer(id)) ligaPool.push(id); });
  (leagues.BL3||[]).forEach(function(id){ if (!taken[id] && cupPlayer(id)) ligaPool.push(id); });
  ligaPool.sort(rank);
  const liga=[];
  ligaPool.forEach(function(id){
    if (liga.length>=16) return;
    const how=(leagues.BL3||[]).indexOf(id)>=0?'liga-bl3':'liga-bl2';
    if (claim(id, how)) liga.push(id);
  });
  const bl3=(leagues.BL3||[]).filter(function(id){ return !taken[id] && cupPlayer(id); });
  bl3.sort(rank);
  const region=['RGN','RGNO','RGW','RGS'].reduce(function(acc, lid){ return acc.concat(leagues[lid]||[]); }, []).filter(function(id){ return !taken[id] && cupPlayer(id); });
  region.sort(function(a, b){
    const d=ansehenValue(b)-ansehenValue(a);
    if (d) return d;
    return showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de');
  });
  const slots=[];
  stateNames().forEach(function(st){
    const ends=landCups&&landCups[st]?cupEnds(landCups[st]):{winner:'', finalist:''};
    let id='', how='';
    if (ends.winner && !taken[ends.winner] && cupPlayer(ends.winner)){ id=ends.winner; how='land-sieger'; }
    else if (ends.finalist && !taken[ends.finalist] && cupPlayer(ends.finalist)){ id=ends.finalist; how='land-finalist'; }
    else {
      while (bl3.length && taken[bl3[0]]) bl3.shift();
      if (bl3.length){ id=bl3.shift(); how='land-bl3'; }
      else {
        while (region.length && taken[region[0]]) region.shift();
        if (region.length){ id=region.shift(); how='land-region'; }
      }
    }
    if (!claim(id, how)) return;
    slots.push({bl:st, id:id, how:how});
  });
  return {pro:pro, amateur:liga.concat(slots.map(function(s){ return s.id; })), slots:slots, reasons:reasons};
}
function dfbSeedQualify(leagues){
  const listed=(window.FR_DFB_2627&&window.FR_DFB_2627.ids)||[];
  const have={}, ids=[], reasons={};
  listed.forEach(function(id){
    if (!cupPlayer(id) || have[id]) return;
    have[id]=1;
    ids.push(id);
    reasons[id]='feld-2026';
  });
  const rank=dfbOrder(null, leagues);
  const region=['RGN','RGNO','RGW','RGS'].reduce(function(acc, lid){ return acc.concat(leagues[lid]||[]); }, []).filter(cupPlayer);
  region.sort(function(a, b){
    const d=ansehenValue(b)-ansehenValue(a);
    if (d) return d;
    return showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de');
  });
  const order=(leagues.BL||[]).concat(leagues.BL2||[]).concat((leagues.BL3||[]).slice().sort(rank)).concat(region);
  order.forEach(function(id){
    if (ids.length>=64 || !cupPlayer(id) || have[id]) return;
    have[id]=1;
    ids.push(id);
    reasons[id]='nachruecker';
  });
  const proPool=ids.filter(function(id){
    return (leagues.BL||[]).indexOf(id)>=0 || (leagues.BL2||[]).indexOf(id)>=0;
  }).sort(rank);
  const pro=proPool.slice(0, 32);
  const proSet={};
  pro.forEach(function(id){ proSet[id]=1; });
  const amateur=ids.filter(function(id){ return !proSet[id]; });
  return {pro:pro, amateur:amateur, slots:[], reasons:reasons, seeded:true};
}
function collectLandShells(season){
  const lands={};
  stateNames().forEach(function(st){
    const field=landField(season, st);
    if (field.ids.length<2) return;
    lands[st]=landShell(field.ids, field.fill);
  });
  return lands;
}
function makeDfbShell(season){
  const idx=(S.seasons||[]).indexOf(season);
  const prev=idx>0?S.seasons[idx-1]:null;
  const usePrev=prev&&prev.status==='done'&&prev.cups?prev:null;
  if (!usePrev && yearOf(season.name)===2026) return dfbShellFrom(dfbSeedQualify(seasonLeagues(season)), true);
  const qual=dfbQualify(usePrev, seasonLeagues(season), usePrev&&usePrev.cups&&usePrev.cups.land);
  return dfbShellFrom(qual, false);
}
function prepareCups(season){
  season.cups={dfb:makeDfbShell(season), land:collectLandShells(season)};
  return season.cups;
}
function roundDrawn(round){
  if (!round) return false;
  if (round.drawn) return true;
  return !!(round.played && round.played.length);
}
function roundComplete(round){
  if (!roundDrawn(round)) return false;
  return (round.played||[]).every(function(m){ return !!cupWinnerOf(m); });
}
function nextDrawIndex(cup){
  const rounds=cup&&cup.rounds||[];
  for (let i=rounds.length-1;i>=0;i--){
    if (roundDrawn(rounds[i])) continue;
    if (i<rounds.length-1 && !roundComplete(rounds[i+1])) return -1;
    return i;
  }
  return -1;
}
function roundEntrants(cup, i){
  if (i===cup.rounds.length-1) return (cup.entrants||[]).slice();
  const prev=cup.rounds[i+1];
  const ids=[];
  (prev&&prev.played||[]).forEach(function(m){
    const w=cupWinnerOf(m);
    if (w) ids.push(w);
  });
  (prev&&prev.byes||[]).forEach(function(id){ if (id && ids.indexOf(id)<0) ids.push(id); });
  return ids;
}
function refreshCupWinner(cup){
  const fin=cup&&cup.rounds&&cup.rounds[0];
  if (!fin || fin.name!=='Finale' || !roundDrawn(fin) || !fin.played || !fin.played[0]){ if (cup) cup.winner=''; return; }
  cup.winner=cupWinnerOf(fin.played[0])||'';
}
function drawCupRound(season, cup, kind){
  const ri=nextDrawIndex(cup);
  if (ri<0 || !cup) return -1;
  const round=cup.rounds[ri];
  let field;
  if (ri===cup.rounds.length-1){
    const bye={};
    (round.byes||[]).forEach(function(id){ bye[id]=1; });
    field=(cup.entrants||[]).filter(function(id){ return !bye[id]; });
  } else field=roundEntrants(cup, ri);
  let pairs;
  if (kind==='dfb'){
    const am={};
    ((cup.pots&&cup.pots.amateur)||[]).forEach(function(id){ am[id]=1; });
    pairs=round.name==='Finale'?pairFinal(field):pairAmateurHome(field, am);
  } else {
    pairs=[];
    const bag=shuffleIds(field);
    for (let i=0;i<bag.length;i+=2){
      if (!bag[i+1]) continue;
      pairs.push(landHomePair(bag[i], bag[i+1], season));
    }
  }
  const matches=[];
  pairs.forEach(function(p){
    if (!p || !p[0] || !p[1]) return;
    const m={h:p[0], a:p[1], hg:null, ag:null, nv:false, ph:null, pa:null, winner:''};
    if (kind==='dfb' && round.name==='Finale') m.neutral=true;
    matches.push(m);
  });
  const plan=kind==='dfb'?DFB_SLOT_PLANS[round.name]:landSlotPlan(matches.length);
  round.played=matches;
  if (kind!=='dfb') landFixHome(season, cup);
  if (plan) assignCupSlots(matches, plan);
  stampRoundDates(season, cup, round, kind, ri);
  round.drawn=true;
  refreshCupWinner(cup);
  return ri;
}
function simRound(round){
  (round&&round.played||[]).forEach(function(m){
    if (cupWinnerOf(m)) return;
    const s=decideMatch(m.h, m.a);
    m.hg=s.hg; m.ag=s.ag; m.ph=s.ph==null?null:s.ph; m.pa=s.pa==null?null:s.pa; m.nv=!!s.nv; m.winner=s.winner||'';
  });
}
function playPreparedCup(season, cup, kind){
  let guard=0;
  while (guard++<16){
    const ri=drawCupRound(season, cup, kind);
    if (ri<0) break;
    simRound(cup.rounds[ri]);
    refreshCupWinner(cup);
  }
}
function buildCups(season){
  prepareCups(season);
  playPreparedCup(season, season.cups.dfb, 'dfb');
  Object.keys(season.cups.land||{}).forEach(function(st){ playPreparedCup(season, season.cups.land[st], 'land'); });
}
function ensureRunningCups(){
  const list=S.seasons||[];
  if (!list.length) return false;
  const idx=list.length-1;
  const season=list[idx];
  if (!season || season.status!=='running') return false;
  const cups=season.cups||{};
  const hasLand=!!(cups.land && Object.keys(cups.land).length);
  const hasDfb=!!(cups.dfb && ((cups.dfb.rounds && cups.dfb.rounds.length) || cups.dfb.winner));
  if (hasLand && hasDfb) return false;
  const prevView=S.view;
  S.view=idx;
  if (!season.cups || typeof season.cups!=='object') season.cups={};
  if (!hasLand) season.cups.land=collectLandShells(season);
  if (!hasDfb) season.cups.dfb=makeDfbShell(season);
  S.view=prevView;
  return true;
}
const DFB_SLOT_PLANS={
  '1. Runde':[{dow:'Fr',time:'18:00',kind:'regional',n:6},{dow:'Sa',time:'13:30',kind:'konferenz',n:8},{dow:'Sa',time:'16:30',kind:'konferenz',n:8},{dow:'Sa',time:'20:30',kind:'top',n:2},{dow:'So',time:'13:30',kind:'konferenz',n:4},{dow:'So',time:'16:30',kind:'regional',n:4}],
  '2. Runde':[{dow:'Mi',time:'18:00',n:6},{dow:'Mi',time:'20:30',kind:'top',n:2},{dow:'Do',time:'18:00',n:6},{dow:'Do',time:'20:30',kind:'top',n:2}],
  'Achtelfinale':[{dow:'Mi',time:'18:00',n:2},{dow:'Mi',time:'20:30',kind:'top',n:2},{dow:'Do',time:'18:00',n:2},{dow:'Do',time:'20:30',kind:'top',n:2}],
  'Viertelfinale':[{dow:'Mi',time:'20:30',kind:'top',n:2},{dow:'Do',time:'20:30',kind:'top',n:2}],
  'Halbfinale':[{dow:'Mi',time:'20:30',kind:'top',n:1},{dow:'Do',time:'20:30',kind:'top',n:1}],
  'Finale':[{dow:'Sa',time:'20:45',kind:'top',n:1}]
};
function landSlotPlan(n){
  return [{dow:'Sa', time:'15:00', n:Math.max(1, n||1)}];
}
const CUP_DOW_OFF={Fr:0, Sa:1, So:2, Mi:3, Do:4};
function dfbRoundFriday(seasonName, roundName){
  const anchor=seasonFriday(seasonName);
  const md19=addDays(anchor, 18*7);
  const after=addDays(fridayOf(38, 19, anchor), 7);
  if (roundName==='1. Runde') return addDays(anchor, -7);
  if (roundName==='2. Runde') return addDays(md19, 14);
  if (roundName==='Achtelfinale') return addDays(md19, 21);
  if (roundName==='Viertelfinale') return addDays(md19, 28);
  if (roundName==='Halbfinale') return after;
  if (roundName==='Finale') return addDays(after, 7);
  return anchor;
}
function landSaturdays(seasonName){
  const anchor=seasonFriday(seasonName);
  const md19=addDays(anchor, 18*7);
  const last=fridayOf(38, 19, anchor);
  const out=[addDays(anchor, -13)];
  [7, 14, 21, 28].forEach(function(d){ out.push(addDays(md19, d+1)); });
  const finalSat=addDays(dfbRoundFriday(seasonName, 'Finale'), 1);
  let sat=addDays(last, 8);
  while (out.length<12){
    if (sat!==finalSat) out.push(sat);
    sat=addDays(sat, 7);
  }
  return out;
}
function leagueDateSet(season, id){
  const set={};
  if (!season) return set;
  PY.forEach(function(l){
    const pack=season.leagues&&season.leagues[l.id];
    (pack&&pack.matches||[]).forEach(function(m){
      if (!m.when||!m.when.date) return;
      if (m.h===id||m.a===id) set[m.when.date]=1;
    });
  });
  return set;
}
function shiftCupFriday(season, matches, friday){
  let fri=friday;
  for (let n=0;n<8;n++){
    const hit=(matches||[]).some(function(m){
      const date=addDays(fri, CUP_DOW_OFF[m.slot&&m.slot.dow]||0);
      const home=leagueDateSet(season, m.h), away=leagueDateSet(season, m.a);
      return home[date]||away[date];
    });
    if (!hit) return fri;
    fri=addDays(fri, 7);
  }
  return fri;
}
function stampRoundDates(season, cup, round, kind, ri){
  const chrono=(cup.rounds||[]).length-1-ri;
  let friday=kind==='dfb'?dfbRoundFriday(season.name, round.name):addDays(landSaturdays(season.name)[Math.min(chrono, landSaturdays(season.name).length-1)]||seasonFriday(season.name), -1);
  friday=shiftCupFriday(season, round&&round.played, friday);
  if (kind!=='dfb'){
    const sat=landSaturdays(season.name)[Math.min(chrono, 11)];
    let date=sat;
    for (let n=0;n<8;n++){
      const hit=(round.played||[]).some(function(m){
        const home=leagueDateSet(season, m.h), away=leagueDateSet(season, m.a);
        return home[date]||away[date];
      });
      if (!hit) break;
      date=addDays(date, 7);
    }
    (round.played||[]).forEach(function(m){
      if (!m.slot) m.slot={dow:'Sa', time:'15:00', kind:''};
      m.slot.date=date;
      m.slot.dow='Sa';
      m.slot.time='15:00';
    });
    return;
  }
  (round.played||[]).forEach(function(m){
    if (!m.slot) return;
    m.slot.date=addDays(friday, CUP_DOW_OFF[m.slot.dow]||0);
  });
}
function cupDateOf(season, cup, ri, m, kind){
  if (m&&m.slot&&m.slot.date) return m.slot.date;
  if (!season||!cup||!m||!m.slot) return '';
  const chrono=(cup.rounds||[]).length-1-ri;
  if (kind!=='dfb'){
    const list=landSaturdays(season.name);
    return list[Math.min(Math.max(chrono, 0), list.length-1)]||'';
  }
  return addDays(dfbRoundFriday(season.name, (cup.rounds[ri]&&cup.rounds[ri].name)||''), CUP_DOW_OFF[m.slot.dow]||0);
}
function cupLevel(id){
  const season=cur();
  let level=7;
  if (!season||!season.leagues) return level;
  PY.forEach(function(l){
    const teams=season.leagues[l.id]&&season.leagues[l.id].teams||[];
    if (teams.indexOf(id)>=0) level=l.level;
  });
  return level;
}
function assignCupSlots(matches, plan){
  const slots=expandSlots(plan);
  if (!matches || !slots.length || slots.length!==matches.length) return false;
  const ids=[];
  matches.forEach(function(m){
    if (ids.indexOf(m.h)<0) ids.push(m.h);
    if (ids.indexOf(m.a)<0) ids.push(m.a);
  });
  const unit=ansehenScale(ids);
  const info=matches.map(function(m, i){
    const hs=cupLevel(m.h), as=cupLevel(m.a);
    let both=0;
    if (hs<=1 && as<=1) both=160;
    else if (hs<=2 && as<=2) both=90;
    else if (hs<=3 && as<=3) both=35;
    const score=(8-hs)*28+(8-as)*28+((unit[m.h]||0)+(unit[m.a]||0))*0.35+both;
    return {i:i, score:score, km:kmBetween(m.h, m.a)};
  });
  const takenM={}, takenS={};
  const byAppeal=info.slice().sort(function(a, b){ return b.score-a.score || a.i-b.i; });
  slots.forEach(function(slot, si){
    if (slot.time!=='20:30' && slot.time!=='20:45') return;
    const m=byAppeal.filter(function(o){ return !takenM[o.i]; })[0];
    if (!m) return;
    matches[m.i].slot={dow:slot.dow, time:slot.time, kind:slot.kind||''};
    takenM[m.i]=1; takenS[si]=1;
  });
  const byKm=info.slice().sort(function(a, b){ return a.km-b.km || a.i-b.i; });
  slots.forEach(function(slot, si){
    if (takenS[si] || slot.kind!=='regional') return;
    const m=byKm.filter(function(o){ return !takenM[o.i]; })[0];
    if (!m) return;
    matches[m.i].slot={dow:slot.dow, time:slot.time, kind:slot.kind||''};
    takenM[m.i]=1; takenS[si]=1;
  });
  const restS=[], restM=[];
  slots.forEach(function(s, i){ if (!takenS[i]) restS.push(s); });
  info.forEach(function(o){ if (!takenM[o.i]) restM.push(o.i); });
  restM.forEach(function(mi, k){ if (restS[k]) matches[mi].slot={dow:restS[k].dow, time:restS[k].time, kind:restS[k].kind||''}; });
  return true;
}
function stampCupSlots(cup, kind){
  const season=cur();
  (cup&&cup.rounds||[]).forEach(function(r, ri){
    const played=r.played||[];
    if (!played.length) return;
    const plan=kind==='dfb'?DFB_SLOT_PLANS[r.name]:landSlotPlan(played.length);
    if (plan && played.some(function(m){ return !m.slot; })) assignCupSlots(played, plan);
    if (played.some(function(m){ return m.slot && !m.slot.date; })) stampRoundDates(season, cup, r, kind, ri);
  });
}

let S={seasons:[], view:0, book:null};
function freshSeason(name, leagues, unter){
  const pack={name:name, status:'running', leagues:{}, unter:unter, tables:{}, cups:null, relegation:{}};
  PY.forEach(function(l){ pack.leagues[l.id]={teams:leagues[l.id].slice(), matches:leagueFixtures(leagues[l.id])}; });
  return pack;
}
function ensureSeason(){
  if (S.seasons.length) return;
  const world=buildWorld();
  S.seasons.push(freshSeason('2026/27', world.leagues, world.unter));
  S.view=0;
}
function cur(){ return S.seasons[S.view]; }
function nextName(name){ const y=yearOf(name)+1; return y+'/'+String((y+1)%100).padStart(2,'0'); }

function belongsHere(lid, id){
  const lg=L[lid];
  if (!lg) return false;
  if (lg.states) return regionOf(id)===lid;
  if (lg.half) return halfOf(id)===lg.half;
  return false;
}
function arrivalsFromAbove(season, lid){
  const lg=L[lid];
  const tables=season.tables||{};
  if (!lg||!lg.upTo) return 0;
  const d=downCount(season, lg.upTo);
  return (tables[lg.upTo]||[]).slice(-d).filter(function(r){ return belongsHere(lid, r.id); }).length;
}
function liveRows(season, lid){
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return [];
  return tableOf(pack.teams, playedMatches(pack.matches||[]));
}
function matchesLeft(season, lid){
  const left={};
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return left;
  (pack.teams||[]).forEach(function(id){ left[id]=0; });
  (pack.matches||[]).forEach(function(m){
    if (m.hg!=null&&m.ag!=null) return;
    left[m.h]=(left[m.h]||0)+1;
    left[m.a]=(left[m.a]||0)+1;
  });
  return left;
}
function leagueDone(season, lid){
  const pack=season.leagues&&season.leagues[lid];
  return !!(pack&&pack.matches&&pack.matches.length&&pack.matches.every(function(m){ return m.hg!=null&&m.ag!=null; }));
}
function arrivalsNow(season, lid){
  const lg=L[lid];
  if (!lg||!lg.upTo) return 0;
  const parent=L[lg.upTo];
  if (!parent) return 0;
  const d=parent.flex?Math.max(parent.down||0, arrivalsNow(season, parent.id)):(parent.down||0);
  if (!d) return 0;
  return liveRows(season, parent.id).slice(-d).filter(function(r){ return belongsHere(lid, r.id); }).length;
}
function downNow(season, lid){
  const lg=L[lid];
  if (!lg) return 0;
  if (!lg.flex) return lg.down||0;
  return Math.max(lg.down||0, arrivalsNow(season, lid));
}
function promoNow(season, lid){
  const lg=L[lid];
  if (!lg||!lg.share) return lg&&lg.up||0;
  const parent=L[lg.upTo];
  const kids=childIds(lg.upTo);
  if (!parent||!kids.length) return lg.up||0;
  const need=parentNeed(season, lg.upTo, true);
  if (need<=0) return 0;
  return Math.floor(need/kids.length);
}
function gamesQuiet(season, lid){
  const left=matchesLeft(season, lid);
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return true;
  return (pack.teams||[]).every(function(id){ return !(left[id]); });
}
function downSure(season, lid){
  const lg=L[lid];
  const now=downNow(season, lid);
  if (!lg||!lg.flex) return {now:now, sure:now};
  const b=intakeBound(season, lid);
  return {now:now, sure:Math.max(lg.down||0, b.min)};
}
function upSure(season, lid){
  const lg=L[lid];
  const now=lg&&lg.share?promoNow(season, lid):(lg&&lg.up||0);
  if (!lg||!lg.share) return {now:now, sure:now};
  const parent=L[lg.upTo];
  const kids=childIds(lg.upTo);
  if (!parent||!kids.length) return {now:now, sure:Math.max(lg.up||0, now)};
  const above=intakeBound(season, parent.id);
  let sure=Infinity;
  for (let A=above.min; A<=above.max; A++){
    const need=(parent.up||0)+Math.max(parent.down||0, A)-A;
    const base=Math.floor(Math.max(0, need)/kids.length);
    if (base<sure) sure=base;
  }
  if (!isFinite(sure)) sure=lg.up||0;
  return {now:now, sure:Math.max(lg.up||0, sure)};
}
function relegatedBound(season, lid, down, pred){
  if (leagueDone(season, lid)){
    const rows=liveRows(season, lid);
    const n=rows.slice(-down).filter(function(r){ return pred(r.id); }).length;
    return {min:n, max:n, fixed:true};
  }
  const rows=liveRows(season, lid);
  const n=rows.length;
  if (!n||down<=0) return {min:0, max:0, fixed:true};
  const left=matchesLeft(season, lid);
  const maxP={};
  rows.forEach(function(r){ maxP[r.id]=r.pkt+3*(left[r.id]||0); });
  const certain=[], uncertain=[];
  rows.forEach(function(r){
    const above=rows.filter(function(o){ return o.id!==r.id && o.pkt>maxP[r.id]; }).length;
    if (above>=n-down) certain.push(r);
    else {
      const below=rows.filter(function(o){ return o.id!==r.id && maxP[o.id]<r.pkt; }).length;
      if (below<down) uncertain.push(r);
    }
  });
  const open=Math.max(0, Math.min(down-certain.length, uncertain.length));
  const here=function(r){ return pred(r.id); };
  const uHere=uncertain.filter(here).length;
  const uElse=uncertain.length-uHere;
  const cHere=certain.filter(here).length;
  const min=cHere+Math.max(0, open-uElse);
  const max=cHere+Math.min(open, uHere);
  return {min:min, max:Math.max(min, max), fixed:min===max};
}
function intakeBound(season, lid){
  const lg=L[lid];
  if (!lg||!lg.flex||!lg.upTo) return {min:0, max:0, fixed:true};
  const parent=L[lg.upTo];
  const pred=function(id){ return belongsHere(lid, id); };
  if (!parent.flex) return relegatedBound(season, parent.id, parent.down||0, pred);
  const above=intakeBound(season, parent.id);
  const dMin=Math.max(parent.down||0, above.min), dMax=Math.max(parent.down||0, above.max);
  if (above.fixed && leagueDone(season, parent.id)){
    const n=liveRows(season, parent.id).slice(-dMin).filter(function(r){ return pred(r.id); }).length;
    return {min:n, max:n, fixed:true};
  }
  const lo=relegatedBound(season, parent.id, dMin, pred);
  const hi=relegatedBound(season, parent.id, dMax, pred);
  const min=lo.min, max=Math.min(dMax, hi.max);
  return {min:min, max:Math.max(min, max), fixed:min===max&&dMin===dMax&&above.fixed};
}
function promoBound(season, lid){
  const lg=L[lid];
  if (!lg||!lg.share){ const u=lg&&lg.up||0; return {min:u, max:u, fixed:true}; }
  const parent=L[lg.upTo];
  const above=intakeBound(season, parent.id);
  const needOf=function(A){ return (parent.up||0)+Math.max(parent.down||0, A)-A; };
  const needMin=needOf(above.max), needMax=needOf(above.min);
  const kids=childIds(parent.id);
  if (!kids.length) return {min:lg.up, max:lg.up, fixed:true};
  if (needMin!==needMax) return {min:Math.floor(needMin/kids.length), max:Math.ceil(needMax/kids.length), fixed:false};
  const base=Math.floor(needMin/kids.length);
  const rem=needMin%kids.length;
  if (!rem) return {min:base, max:base, fixed:true};
  const ranges=kids.map(function(id){ return placePpgBound(season, id, base); }).filter(Boolean);
  const mine=ranges.filter(function(r){ return r.lid===lid; })[0];
  const others=ranges.filter(function(r){ return r.lid!==lid; });
  if (!mine||!others.length) return {min:base, max:base+1, fixed:false};
  if (ranges.every(function(r){ return r.left===0; })){
    const best=ranges.slice().sort(betterPick)[0];
    const share=base+(best.lid===lid?1:0);
    return {min:share, max:share, fixed:true};
  }
  const ahead=mine.min>Math.max.apply(null, others.map(function(r){ return r.max; }));
  const behind=mine.max<Math.min.apply(null, others.map(function(r){ return r.min; }));
  if (ahead) return {min:base+1, max:base+1, fixed:true};
  if (behind) return {min:base, max:base, fixed:true};
  return {min:base, max:base+1, fixed:false};
}
function kthHigh(vals, k){
  if (k<1) return Infinity;
  const s=vals.slice().sort(function(a,b){ return b-a; });
  return k>s.length?-Infinity:s[k-1];
}
function placePpgBound(season, lid, index){
  const rows=liveRows(season, lid);
  const K=index+1;
  const n=rows.length;
  if (!n||index<0||index>=n) return null;
  if (leagueDone(season, lid)){
    const row=rows[index];
    const ppg=row.ppg||0;
    return {lid:lid, id:row.id, pl:row.pl, ppg:ppg, tg:row.tg||0, left:0, min:ppg, max:ppg};
  }
  const leftMap=matchesLeft(season, lid);
  const maxP={};
  rows.forEach(function(r){ maxP[r.id]=r.pkt+3*(leftMap[r.id]||0); });
  let min=Infinity, max=-Infinity, left=0, any=false;
  rows.forEach(function(r){
    const others=rows.filter(function(o){ return o.id!==r.id; });
    const barrier=kthHigh(others.map(function(o){ return o.pkt; }), K);
    const cap=kthHigh(others.map(function(o){ return maxP[o.id]; }), K-1);
    const ownMax=maxP[r.id];
    const minPts=Math.max(r.pkt, barrier);
    const maxPts=Math.min(ownMax, cap);
    if (!(minPts<=maxPts)) return;
    const den=(r.sp||0)+(leftMap[r.id]||0);
    if (!den) return;
    const lo=minPts/den, hi=maxPts/den;
    if (lo<min) min=lo;
    if (hi>max) max=hi;
    left+=leftMap[r.id]||0;
    any=true;
  });
  const cur=rows[index];
  if (!any){
    const ppg=cur.ppg||0;
    return {lid:lid, id:cur.id, pl:cur.pl, ppg:ppg, tg:cur.tg||0, left:leftMap[cur.id]||0, min:ppg, max:ppg};
  }
  return {lid:lid, id:cur.id, pl:cur.pl, ppg:cur.ppg||0, tg:cur.tg||0, left:left, min:min, max:max};
}
function downCount(season, lid){
  const lg=L[lid];
  if (!lg) return 0;
  if (!lg.flex) return lg.down||0;
  return Math.max(lg.down||0, arrivalsFromAbove(season, lid));
}
function childIds(parentId){
  return PY.filter(function(l){ return l.upTo===parentId; }).map(function(l){ return l.id; });
}
function legacyShare(season, lid){
  const lg=L[lid];
  if (!lg||!lg.share) return lg&&lg.up||0;
  const parent=L[lg.upTo];
  const kids=childIds(lg.upTo);
  const A=arrivalsFromAbove(season, lg.upTo);
  const D=downCount(season, lg.upTo);
  const need=(parent.up||0)+D-A;
  const base=Math.floor(need/kids.length);
  let rem=need-base*kids.length;
  const extra={};
  if (rem){
    kids.map(function(id){
      const row=(season.tables[id]||[])[base];
      return row?{id:id, ppg:row.ppg||0, tg:row.tg||0, pl:row.pl}:{id:id, ppg:-1, tg:0, pl:99};
    }).sort(betterPick).forEach(function(c){
      if (rem){ extra[c.id]=1; rem--; }
    });
  }
  return base+(extra[lid]||0);
}
function promoShare(season, lid){
  const lg=L[lid];
  if (!lg||!lg.share) return lg&&lg.up||0;
  if (!season || !Object.prototype.hasOwnProperty.call(season, 'relegation')) return legacyShare(season, lid);
  const kids=childIds(lg.upTo);
  const need=parentNeed(season, lg.upTo, false);
  if (!kids.length || need<=0) return 0;
  const base=Math.floor(need/kids.length);
  const rem=need-base*kids.length;
  if (!rem) return base;
  const tie=season.relegation && season.relegation[lg.upTo];
  if (!tie || !tie.winner || !tieMatches(season, lg.upTo, tie)) return base;
  const rows=(season.tables && season.tables[lid])||[];
  return base+(rows.some(function(r){ return r.id===tie.winner; })?1:0);
}
function unterNeed(season, rg){
  return promoShare(season, rg)+downCount(season, rg)-arrivalsFromAbove(season, rg);
}
function pickEven(groups, n){
  const chosen=[];
  const used={};
  if (!groups.length||n<=0) return chosen;
  const base=Math.floor(n/groups.length);
  let rem=n-base*groups.length;
  function take(row, name){
    if (!row||used[row.id]) return false;
    used[row.id]=1;
    chosen.push({id:row.id, ppg:row.ppg||0, tg:row.tg||0, pl:row.pl, from:name});
    return true;
  }
  groups.forEach(function(g){
    for (let i=0;i<base;i++) take(g.rows[i], g.name);
  });
  let depth=base;
  while (rem>0 && depth<80){
    const next=[];
    groups.forEach(function(g){
      const row=g.rows[depth];
      if (row&&!used[row.id]) next.push({row:row, name:g.name, ppg:row.ppg||0, tg:row.tg||0, pl:row.pl, id:row.id});
    });
    if (!next.length) break;
    next.sort(betterPick);
    next.forEach(function(c){ if (rem && take(c.row, c.name)) rem--; });
    depth++;
  }
  return chosen;
}
function betterPick(a, b){
  if (b.ppg!==a.ppg) return b.ppg-a.ppg;
  if ((b.tg||0)!==(a.tg||0)) return (b.tg||0)-(a.tg||0);
  const ta=TEAMS[a.id], tb=TEAMS[b.id];
  if (ta && tb){
    const an=ansehenValue(b.id)-ansehenValue(a.id);
    if (an) return an;
    return showName(ta.name).localeCompare(showName(tb.name), 'de');
  }
  return String(a.id||'').localeCompare(String(b.id||''), 'de');
}
function parentNeed(season, lid, live){
  const parent=L[lid];
  if (!parent) return 0;
  const A=live?arrivalsNow(season, lid):arrivalsFromAbove(season, lid);
  const D=live?Math.max(parent.down||0, A):downCount(season, lid);
  return (parent.up||0)+D-A;
}
function playoffRankOf(need, kids){
  const n=kids||2;
  if (need<=0 || n<2) return 0;
  const base=Math.floor(need/n);
  const rem=need-base*n;
  return rem===1?base+1:0;
}
function playoffMark(season, lid){
  const lg=L[lid];
  if (!lg||!lg.share||!season) return {rank:0, solid:false};
  const parent=L[lg.upTo];
  const kids=childIds(lg.upTo);
  if (!parent||kids.length<2) return {rank:0, solid:false};
  const above=intakeBound(season, parent.id);
  const nowA=arrivalsNow(season, parent.id);
  const now=playoffRankOf(parentNeed(season, parent.id, true), kids.length);
  if (!now) return {rank:0, solid:false};
  // Satt nur, wenn A in der 3. Bundesliga fest bei 1 liegt. Vorher bleibt der Platz hell.
  const solid=above.min===1 && above.max===1 && nowA===1;
  return {rank:now, solid:solid};
}
function playoffRows(season, parentId, live){
  const kids=childIds(parentId);
  const need=parentNeed(season, parentId, live);
  const rank=playoffRankOf(need, kids.length);
  if (!rank) return null;
  const rows=kids.map(function(id){
    const list=live?liveRows(season, id):((season.tables&&season.tables[id])||[]);
    return list[rank-1]?{id:list[rank-1].id, tg:list[rank-1].tg||0, lid:id, pl:rank}:null;
  });
  if (rows.some(function(r){ return !r||!r.id; })) return {rank:rank, rows:null, need:need};
  return {rank:rank, rows:rows, need:need};
}
function orderPlayoff(rows){
  const a=rows[0], b=rows[1];
  function cmp(x, y){
    const an=ansehenValue(x.id)-ansehenValue(y.id);
    if (an) return an;
    if ((x.tg||0)!==(y.tg||0)) return (x.tg||0)-(y.tg||0);
    const nx=TEAMS[x.id]?showName(TEAMS[x.id].name):String(x.id);
    const ny=TEAMS[y.id]?showName(TEAMS[y.id].name):String(y.id);
    return ny.localeCompare(nx, 'de');
  }
  const low=cmp(a, b)>0?b:a;
  const high=low===a?b:a;
  return {home:low.id, away:high.id};
}
function blankTie(home, away){
  return {
    home:home, away:away,
    legs:[
      {h:home, a:away, hg:null, ag:null},
      {h:away, a:home, hg:null, ag:null}
    ],
    nv:false, ph:null, pa:null, winner:null
  };
}
function tieGoals(tie){
  if (!tie||!tie.legs||tie.legs.length<2) return null;
  const hin=tie.legs[0], ruck=tie.legs[1];
  if (hin.hg==null||hin.ag==null||ruck.hg==null||ruck.ag==null) return null;
  return {gf:hin.hg+ruck.ag, ga:hin.ag+ruck.hg};
}
function tieNormalize(tie){
  if (!tie) return tie;
  const g=tieGoals(tie);
  if (!g){ tie.winner=null; return tie; }
  if (g.gf!==g.ga){
    tie.ph=null; tie.pa=null;
    tie.winner=g.gf>g.ga?tie.home:tie.away;
    return tie;
  }
  if (tie.ph!=null && tie.pa!=null && tie.ph===tie.pa){ tie.ph=null; tie.pa=null; }
  if (tie.ph==null||tie.pa==null){ tie.winner=null; return tie; }
  const home=tie.legs[1].h, away=tie.legs[1].a;
  tie.winner=tie.ph>tie.pa?home:away;
  return tie;
}
function tiePhase(tie){
  const g=tieGoals(tie);
  if (!g) return 'open';
  if (g.gf!==g.ga) return tie.nv?'nv':'agg';
  if (tie.ph==null||tie.pa==null||tie.ph===tie.pa) return 'ie';
  return 'ie-won';
}
function tieMatches(season, parentId, tie){
  const spec=playoffRows(season, parentId, false);
  if (!spec||!spec.rows||!tie) return false;
  const want=spec.rows.map(function(r){ return r.id; }).slice().sort();
  const got=[tie.home, tie.away].slice().sort();
  return want[0]===got[0] && want[1]===got[1];
}
function fillTieRandom(tie){
  const hin=playMatch(tie.home, tie.away);
  const ruck=playMatch(tie.away, tie.home);
  tie.legs[0].hg=hin.hg; tie.legs[0].ag=hin.ag;
  tie.legs[1].hg=ruck.hg; tie.legs[1].ag=ruck.ag;
  tie.nv=false; tie.ph=null; tie.pa=null;
  let g=tieGoals(tie);
  if (g && g.gf===g.ga){
    const roomH=Math.max(0, 8-tie.legs[1].hg), roomA=Math.max(0, 8-tie.legs[1].ag);
    tie.legs[1].hg+=Math.min(roomH, poisson(0.45));
    tie.legs[1].ag+=Math.min(roomA, poisson(0.35));
    g=tieGoals(tie);
    tie.nv=true;
    if (!(g && g.gf!==g.ga)){
      const homeWins=Math.random()<0.5;
      const pen=penaltyPair(true);
      tie.ph=homeWins?pen[0]:pen[1];
      tie.pa=homeWins?pen[1]:pen[0];
    }
  }
  tieNormalize(tie);
  return tie;
}
function ensureTie(season, parentId, sim){
  if (!season) return null;
  if (!season.relegation || typeof season.relegation!=='object') season.relegation={};
  const live=!leagueDone(season, childIds(parentId)[0]) || !leagueDone(season, childIds(parentId)[1]);
  const spec=playoffRows(season, parentId, live);
  if (!spec||!spec.rows){ season.relegation[parentId]=null; return null; }
  const ends=orderPlayoff(spec.rows);
  let tie=season.relegation[parentId];
  if (!tie || tie.home!==ends.home || tie.away!==ends.away) tie=blankTie(ends.home, ends.away);
  if (sim) fillTieRandom(tie);
  else tieNormalize(tie);
  season.relegation[parentId]=tie;
  return tie;
}
function relegationPending(season){
  if (!season || !Object.prototype.hasOwnProperty.call(season, 'relegation')) return false;
  return ['L4NO','L4SW'].some(function(id){
    if (!L[id] || !season.tables) return false;
    const need=parentNeed(season, id, false);
    if (need%2===0) return false;
    const tie=season.relegation && season.relegation[id];
    return !tie || !tie.winner || !tieMatches(season, id, tie);
  });
}
function loadSeason(raw){
  const season=JSON.parse(JSON.stringify(raw||{}));
  if (!season.leagues || typeof season.leagues!=='object') season.leagues={};
  if (!season.tables || typeof season.tables!=='object') season.tables={};
  if (!season.unter) season.unter=[];
  if (season.relegation!=null && typeof season.relegation!=='object') season.relegation={};
  return season;
}
let decOpen=null, decErr='';
function decisionKind(opt){
  const level=!!(opt && opt.played && opt.level);
  const pens=opt && opt.ph!=null && opt.pa!=null && opt.ph!==opt.pa;
  if (level && pens) return {kind:'pen', label:opt.ph+':'+opt.pa, on:true};
  if (level) return {kind:'ie', label:'i.E.', on:true};
  return {kind:opt&&opt.nv?'nv-on':'nv-off', label:'n.V.', on:!!(opt&&opt.nv)};
}
function decisionApply(tie, rawH, rawA){
  const h=penValue(rawH), a=penValue(rawA);
  if (!tie || h==null || a==null || h===a) return false;
  const g=tieGoals(tie);
  if (!g || g.gf!==g.ga) return false;
  tie.ph=h; tie.pa=a;
  tieNormalize(tie);
  return tie.winner!=null;
}
function decisionHTML(opt){
  if (!opt) return '';
  const k=decisionKind(opt);
  const key=esc(opt.key||'');
  const cls='ko-flag'+(k.on?' is-on':' is-off')+(k.kind==='ie'?' is-ie':'')+(k.kind==='pen'?' is-pen':'');
  const face=opt.live
    ? '<button type="button" class="'+cls+'" data-dec="label" data-key="'+key+'">'+esc(k.label)+'</button>'
    : '<span class="'+cls+'">'+esc(k.label)+'</span>';
  let pop='';
  if (opt.live && opt.open && (k.kind==='ie' || k.kind==='pen')) pop=decisionPopup(opt);
  return '<span class="ko-decide">'+face+'</span>'+pop;
}
function penBump(side, dir, label){
  return '<button type="button" class="goal" data-dec="bump" data-side="'+side+'" data-dir="'+dir+'" aria-label="'+label+'">'+(dir>0?'+':'−')+'</button>';
}
function penCol(side, more, less){
  return '<span class="goal-col">'+penBump(side, 1, more)+penBump(side, -1, less)+'</span>';
}
function decisionPopup(opt){
  const ph=opt.ph==null?'':String(opt.ph);
  const pa=opt.pa==null?'':String(opt.pa);
  const err=opt.error?'<p class="ko-err">'+esc(opt.error)+'</p>':'';
  const home=opt.homeName||'Heim';
  const away=opt.awayName||'Gast';
  return '<div class="ko-modal" data-dec="backdrop"><div class="ko-dialog" data-dec="dialog" role="dialog" aria-label="Elfmeterschießen"><p class="ko-pop-title">Elfmeterschießen</p><div class="ko-pen-row"><span class="ko-pen-name">'+esc(home)+'</span>'+penCol('h','Heimelfmeter mehr','Heimelfmeter weniger')+'<input class="ko-pen-in" data-dec="ph" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="Elfmeter '+esc(home)+'" value="'+esc(ph)+'"><span class="ko-colon">:</span><input class="ko-pen-in" data-dec="pa" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="Elfmeter '+esc(away)+'" value="'+esc(pa)+'">'+penCol('a','Gastelfmeter mehr','Gastelfmeter weniger')+'<span class="ko-pen-name">'+esc(away)+'</span></div>'+err+'<div class="ko-pop-acts"><button type="button" data-dec="apply">Übernehmen</button><button type="button" data-dec="cancel">Abbrechen</button></div></div></div>';
}
function penValue(raw){
  const s=String(raw==null?'':raw).replace(/\s/g, '');
  if (!s) return null;
  if (!/^\d{1,2}$/.test(s)) return null;
  return +s;
}
function penStep(raw, dir){
  const cur=penValue(raw);
  const base=cur==null?0:cur;
  const step=dir>0?1:dir<0?-1:0;
  return Math.max(0, Math.min(99, base+step));
}
function unterPicks(season){
  const by={};
  (season.unter||[]).forEach(function(u){
    if (!u.parent||!u.table||!u.table.length) return;
    (by[u.parent]||(by[u.parent]=[])).push(u);
  });
  const picks={};
  Object.keys(by).forEach(function(rg){
    if (!L[rg]) return;
    const groups=by[rg].map(function(u){ return {name:u.name, rows:u.table||[]}; });
    picks[rg]=pickEven(groups, unterNeed(season, rg));
  });
  return picks;
}
function transition(season){
  const tables=season.tables;
  const champs=unterPicks(season);
  const moves=[];
  const next={};
  PY.forEach(function(l){ next[l.id]=[]; });
  const unterTeams={};
  (season.unter||[]).forEach(function(u){ unterTeams[u.id]=(u.table||[]).map(function(r){ return r.id; }); });
  function sendDown(id, from, to, pl){
    moves.push({id:id, from:from, to:to, type:'ab', pl:pl});
    if (L[to]) next[to].push(id);
    else {
      const home=realHome()[id];
      const bl=TEAMS[id]&&TEAMS[id].bl;
      let key=home&&unterTeams[home.key]?home.key:null;
      if (!key && bl && unterTeams['AM:'+bl]) key='AM:'+bl;
      if (!key) key=Object.keys(unterTeams).filter(function(k){
        return (season.unter.find(function(u){ return u.id===k; })||{}).parent===regionOf(id);
      })[0];
      if (key) unterTeams[key].push(id);
    }
  }
  PY.forEach(function(l){
    const table=tables[l.id]||[];
    const d=downCount(season, l.id);
    const ups=l.share?promoShare(season, l.id):(l.up||0);
    const replayRank=l.share?playoffRankOf(parentNeed(season, l.upTo, false), childIds(l.upTo).length):0;
    const tie=l.share&&season.relegation?season.relegation[l.upTo]:null;
    const downIds={};
    (d>0?table.slice(-d):[]).forEach(function(r){ downIds[r.id]=r.pl; });
    table.forEach(function(r){
      if (ups && r.pl<=ups){
        next[l.upTo].push(r.id);
        moves.push({id:r.id, from:l.id, to:l.upTo, type:'auf', pl:r.pl, relegation:!!(tie && tie.winner===r.id && replayRank && r.pl===replayRank)});
      }
      else if (downIds[r.id]){
        sendDown(r.id, l.id, sinkOf(l.id, r.id), r.pl);
      } else next[l.id].push(r.id);
    });
  });
  Object.keys(champs).forEach(function(rg){
    (champs[rg]||[]).forEach(function(c){
      next[rg].push(c.id);
      moves.push({id:c.id, from:c.from, to:rg, type:'auf', pl:c.pl, unter:true});
      Object.keys(unterTeams).forEach(function(k){
        const i=unterTeams[k].indexOf(c.id);
        if (i>=0) unterTeams[k].splice(i,1);
      });
    });
  });
  return {moves:moves, next:next, unterTeams:unterTeams, champs:champs};
}
function sinkOf(lid, id){
  if (lid==='BL') return 'BL2';
  if (lid==='BL2') return 'BL3';
  const lg=L[lid];
  if (lg&&lg.states) return 'unter';
  if (lg&&lg.half&&!lg.states) return regionOf(id)||'unter';
  const half=halfOf(id);
  const dest=PY.filter(function(l){ return l.upTo===lid && l.half===half && !l.states; })[0];
  return dest?dest.id:'unter';
}
const TERM_SLOTS={
  BL:[{dow:'Fr',time:'20:30',kind:'top'},{dow:'Sa',time:'15:30',kind:'konferenz',n:6},{dow:'Sa',time:'18:30',kind:'top'},{dow:'So',time:'15:30',kind:'regional'},{dow:'So',time:'17:30',kind:'regional'}],
  BL2:[{dow:'Fr',time:'18:30',kind:'regional',n:2},{dow:'Sa',time:'13:30',kind:'konferenz',n:4},{dow:'Sa',time:'20:30',kind:'top'},{dow:'So',time:'13:30',kind:'konferenz',n:3}],
  BL3:[{dow:'Fr',time:'19:00',kind:'top'},{dow:'Sa',time:'14:00',kind:'konferenz',n:5},{dow:'Sa',time:'16:30',kind:'top'},{dow:'So',time:'13:30',kind:'regional'},{dow:'So',time:'16:30',kind:'regional'},{dow:'So',time:'19:30',kind:'regional'}],
  // Neun Spiele, zwischen 3. Bundesliga und Regionalliga. Sonntag 13:30 ist der späte regionale Platz.
  L4:[{dow:'Fr',time:'19:00',kind:'regional',n:2},{dow:'Sa',time:'14:00',kind:'konferenz',n:4},{dow:'Sa',time:'18:00',kind:'top'},{dow:'So',time:'13:30',kind:'regional',n:2}],
  // Acht Spiele. Sonntag 13:00 ohne Art, deshalb kein später Sonntag.
  RG:[{dow:'Fr',time:'18:00',kind:'regional',n:2},{dow:'Sa',time:'13:00',kind:'konferenz',n:3},{dow:'Sa',time:'16:00',kind:'top'},{dow:'So',time:'13:00',n:2}]
};
function expandSlots(list){
  const out=[];
  list.forEach(function(s){ for (let i=0;i<(s.n||1);i++) out.push({dow:s.dow, time:s.time, kind:s.kind||''}); });
  return out;
}
function slotsFor(lid){
  const lg=L[lid];
  if (!lg) return [];
  if (lid==='BL') return expandSlots(TERM_SLOTS.BL);
  if (lid==='BL2') return expandSlots(TERM_SLOTS.BL2);
  if (lid==='BL3') return expandSlots(TERM_SLOTS.BL3);
  if (lg.level===4) return expandSlots(TERM_SLOTS.L4);
  if (lg.level===5) return expandSlots(TERM_SLOTS.RG);
  return [];
}
function termBlocks(total){
  const blocks=[];
  const half=total/2;
  let from=1;
  while (from<=total){
    const halfEnd=from<=half?half:total;
    const len=from===1?6:4;
    const to=Math.min(from+len-1, halfEnd);
    blocks.push([from, to]);
    from=to+1;
  }
  return blocks;
}
function addDays(iso, n){
  const d=new Date(iso+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
function seasonFriday(name){
  const y=yearOf(name)||2026;
  const target=new Date(Date.UTC(y, 7, 14, 12));
  target.setUTCDate(14-((target.getUTCDay()+2)%7));
  return target.toISOString().slice(0,10);
}
function fridayOf(md, half, anchor){
  return addDays(anchor||seasonFriday('2026/27'), (md-1)*7+(md>half?28:0));
}
function maxMd(matches){
  return (matches||[]).reduce(function(n,m){ return Math.max(n, m.md||0); }, 0);
}
function closingSlot(lid){
  const hit=slotsFor(lid).filter(function(s){ return s.dow==='Sa' && s.kind==='konferenz'; })[0];
  return hit?{dow:hit.dow, time:hit.time, kind:'konferenz'}:{dow:'Sa', time:'15:30', kind:'konferenz'};
}
function isClosingMd(total, md){ return total>1 && md>=total-1; }
function timeKey(s){ return (s.dow||'')+' '+(s.time||''); }
function confQuota(total){
  const n=Math.max(0, total|0);
  return Math.floor((n*4+9)/10);
}
function termCheckpoints(total){
  const n=Math.max(1, total|0);
  return {c1:Math.max(1, Math.round(19*n/38)), c2:Math.max(1, Math.round(27*n/38))};
}
function minPull(have, md, total){
  if ((have||0)>=2) return 0;
  const cp=termCheckpoints(total||38);
  const day=md||1;
  const firstAt=Math.max(4, Math.round(cp.c1*0.3));
  const secondAt=Math.max(firstAt+1, Math.round(cp.c1*0.85));
  if (have<1){
    if (day>=firstAt) return 130000;
    return day>=3?5000:0;
  }
  if (day>cp.c2) return 130000;
  if (day>=secondAt) return 110000;
  if (day>=Math.round(cp.c1*0.6)) return 24000;
  return 0;
}
function lateSunday(lid, slot){
  if (!slot || slot.kind!=='regional' || slot.dow!=='So') return false;
  let best='';
  slotsFor(lid).forEach(function(s){ if (s.dow==='So' && s.kind==='regional' && String(s.time)>best) best=s.time; });
  return !!best && slot.time===best;
}
function knownKm(v){ return v!=null && v<9000; }
function lateAllows(kms, km){
  const known=(kms||[]).filter(knownKm);
  if (!known.length || !knownKm(km)) return true;
  if (known.some(function(v){ return v<=300; })) return km<=300;
  const sorted=known.slice().sort(function(a, b){ return a-b; });
  return km<=sorted[Math.floor((sorted.length-1)/2)];
}
function kmBetween(a, b){
  const A=coordOf(a), B=coordOf(b);
  if (!A || !B) return 9999;
  const R=6371, rad=Math.PI/180, dLat=(B.lat-A.lat)*rad, dLon=(B.lon-A.lon)*rad;
  const s=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(A.lat*rad)*Math.cos(B.lat*rad)*Math.sin(dLon/2)*Math.sin(dLon/2);
  return Math.round(2*R*Math.asin(Math.min(1, Math.sqrt(s))));
}
function ansehenScale(ids){
  let lo=Infinity, hi=-Infinity;
  const raw={};
  ids.forEach(function(id){
    let v=0;
    try{ v=ansehenValue(id)||0; }catch(e){ v=0; }
    raw[id]=v;
    if (v<lo) lo=v;
    if (v>hi) hi=v;
  });
  const span=hi-lo, unit={};
  ids.forEach(function(id){ unit[id]=span>0?(raw[id]-lo)/span*100:50; });
  return unit;
}
function histOf(unit, h, a){
  const hv=unit[h]||0, av=unit[a]||0;
  return 0.4*((hv+av)/2)+0.6*Math.min(hv, av);
}
function emptyKick(){ return {conf:0, regional:0, by:{}}; }
function bumpKick(c, slot){
  const k=timeKey(slot);
  c.by[k]=(c.by[k]||0)+1;
  if (slot.kind==='konferenz') c.conf++;
  if (slot.kind==='regional') c.regional++;
}
function hungarian(cost){
  const n=cost.length;
  if (!n) return [];
  const u=Array(n+1).fill(0), v=Array(n+1).fill(0), p=Array(n+1).fill(0), way=Array(n+1).fill(0);
  for (let i=1;i<=n;i++){
    p[0]=i;
    let j0=0;
    const minv=Array(n+1).fill(Infinity), used=Array(n+1).fill(false);
    let spins=0;
    do {
      if (++spins>n*n+8){
        const plain=[];
        for (let k=0;k<n;k++) plain[k]=k;
        return plain;
      }
      used[j0]=true;
      const i0=p[j0];
      let delta=Infinity, j1=0;
      for (let j=1;j<=n;j++) if (!used[j]){
        const cur=cost[i0-1][j-1]-u[i0]-v[j];
        if (cur<minv[j]){ minv[j]=cur; way[j]=j0; }
        if (minv[j]<delta){ delta=minv[j]; j1=j; }
      }
      for (let j=0;j<=n;j++){
        if (used[j]){ u[p[j]]+=delta; v[j]-=delta; }
        else minv[j]-=delta;
      }
      j0=j1;
    } while (p[j0]!==0);
    do {
      const j1=way[j0];
      p[j0]=p[j1];
      j0=j1;
    } while (j0);
  }
  const assign=Array(n).fill(0);
  for (let j=1;j<=n;j++) if (p[j]>0) assign[p[j]-1]=j-1;
  return assign;
}
function stampWhen(m, slot, total, sim, anchor){
  const half=total/2;
  const off={Fr:0, Sa:1, So:2, Mi:3, Do:4};
  const fri=fridayOf(m.md, half, anchor);
  m.when={dow:slot.dow, time:slot.time, kind:slot.kind||'', simultaneous:!!sim, date:addDays(fri, off[slot.dow]||0)};
}
function kickTally(matches, teams){
  const c={};
  teams.forEach(function(id){ c[id]=emptyKick(); });
  (matches||[]).forEach(function(m){
    if (!m.when) return;
    [m.h, m.a].forEach(function(id){ if (c[id]) bumpKick(c[id], m.when); });
  });
  return c;
}
function lateLimit(kms){
  const known=(kms||[]).filter(knownKm);
  if (!known.length) return null;
  if (known.some(function(v){ return v<=300; })) return 300;
  const sorted=known.slice().sort(function(a, b){ return a-b; });
  return sorted[Math.floor((sorted.length-1)/2)];
}
function slotCostParts(m, s, ctx){
  let c=0;
  const parts=[];
  const k=timeKey(s);
  [m.h, m.a].forEach(function(id){
    const cnt=ctx.counts[id];
    if (!cnt) return;
    const have=cnt.by[k]||0;
    const ahead=k===ctx.closeKey?ctx.closeLeft:0;
    const deficit=2-have-ahead;
    let add=0;
    if (deficit>ctx.regularLeft-1) add=-100000;
    else if (deficit>0) add=-2500*deficit;
    else if (s.kind!=='top') add=(have+ahead-2)*40;
    c+=add;
    parts.push({t:'zeit', id:id, key:k, have:have, ahead:ahead, deficit:deficit, left:ctx.regularLeft, add:add});
    const confDef=ctx.quota-cnt.conf-ctx.closeLeft;
    let confAdd=0;
    if (s.kind==='konferenz'){
      if (confDef>ctx.regularLeft-1) confAdd=-80000;
      else if (confDef>ctx.regularLeft*0.45) confAdd=-500*confDef;
    } else if (confDef>ctx.regularLeft-1) confAdd=80000;
    else if (confDef>0 && s.kind!=='top' && (s.kind!=='regional' || regionalTier(ctx.km)>=2)) confAdd=70000;
    c+=confAdd;
    parts.push({t:'konf', id:id, conf:cnt.conf, quota:ctx.quota, def:confDef, left:ctx.regularLeft, add:confAdd, kind:s.kind||''});
    if (ctx.level<=4 && s.kind==='regional' && cnt.regional>ctx.regAvg+1.5){
      c+=220;
      parts.push({t:'reg', id:id, regional:cnt.regional, avg:ctx.regAvg, add:220});
    }
  });
  if (s.kind==='top'){
    const kTop=timeKey(s);
    let blocked=false;
    [m.h, m.a].forEach(function(id){
      if ((ctx.blockTop&&ctx.blockTop[id]||0)>=3) blocked=true;
      if ((ctx.topRun&&ctx.topRun[id]||0)>=2) blocked=true;
    });
    if (blocked){
      c+=5000000;
      parts.push({t:'topcap', add:5000000});
    }
    const topAdd=-(ctx.worth||0)*800;
    c+=topAdd;
    parts.push({t:'top', worth:ctx.worth||0, add:topAdd});
    if (!blocked && ctx.scarce && (ctx.scarce[m.h+'|'+kTop]||ctx.scarce[m.a+'|'+kTop])){
      c-=6000;
      parts.push({t:'knapp', add:-6000, key:kTop});
    }
    if (!blocked){
      let pace=0;
      const ids=[];
      [m.h, m.a].forEach(function(id){
        const cnt=ctx.counts[id];
        if (!cnt) return;
        const have=cnt.by[kTop]||0;
        const pull=minPull(have, ctx.md||1, ctx.total||38);
        if (pull){ pace-=pull; ids.push(id); }
      });
      if (pace){
        c+=pace;
        parts.push({t:'tempo', add:pace, ids:ids, key:kTop});
      }
    }
  }
  if (s.kind==='regional'){
    const known=knownKm(ctx.km);
    const tier=regionalTier(ctx.km);
    const tierAdd=regionalTierAdd(ctx.km);
    const kmAdd=(known?ctx.km:400)*8;
    const early=s.time!=='13:30'?(known?ctx.km:400)*24:0;
    const near=tier===1?-8000:0;
    c+=tierAdd+kmAdd+early+near;
    parts.push({t:'km', km:ctx.km, known:!!known, add:kmAdd+early+near, tier:tier, tierAdd:tierAdd});
  }
  if (!isFinite(c)) c=1e9;
  return {cost:Math.round(c), parts:parts};
}
function termRepairLine(from, to, club, need){
  const what=need==='conf'?'die Konferenzquote':'die Uhrzeit '+need;
  return 'Reparatur im letzten Block: von '+termSlotLabel(from)+' auf '+termSlotLabel(to)+', weil '+termWho(club)+' '+what+' sonst unter der Mindestzahl bliebe. Die Grenze der anderen Vereine und der späte Sonntag bleiben gehalten.';
}
function termNoteRepair(row, from, club, need){
  const to={dow:row.when.dow, time:row.when.time, kind:row.when.kind||''};
  if (row.term&&row.term.slot){
    const line=termRepairLine(from, to, club, need);
    row.term.fix=row.term.fix?row.term.fix+'\n'+line:line;
    if (!row.term.repairs) row.term.repairs=[];
    row.term.repairs.push({from:{dow:from.dow, time:from.time, kind:from.kind||''}, to:to, club:club, need:need});
    return;
  }
  if (!row.term) row.term={how:'kosten', repairs:[], swaps:[]};
  if (!row.term.repairs) row.term.repairs=[];
  row.term.repairs.push({from:from, to:to, club:club, need:need});
}
function termCode(s){ return s?(s.dow+';'+s.time+';'+(s.kind||'')):''; }
function termParse(code){
  if (!code) return null;
  const p=code.split(';');
  return {dow:p[0], time:p[1], kind:p[2]||''};
}
function termPin(m, how, value, slot, was, ok){
  const now=termCode(slot);
  const prev=was?termCode(was):'';
  m.term={ok:ok?1:0, how:how, total:value.total, sport:value.sport, note:value.note||'',
    ph:value.ph==null?null:value.ph, pa:value.pa==null?null:value.pa, slot:now, was:prev&&prev!==now?prev:''};
}
function termStory(season, lid){
  const pack=season.leagues&&season.leagues[lid];
  const story={};
  if (!pack) return story;
  const matches=pack.matches||[];
  const teams=pack.teams||[];
  const total=maxMd(matches);
  const slots=slotsFor(lid);
  const close=closingSlot(lid);
  const closeKey=timeKey(close);
  const level=L[lid]?L[lid].level:9;
  const quota=confQuota(total);
  const counts={};
  const fullKick=kickTally(matches, teams);
  teams.forEach(function(id){ counts[id]=emptyKick(); });
  if (!pack.scale) pack.scale=ansehenScale(teams);
  function speak(m, rich){
    const saved=m.term;
    m.term=rich;
    const glance=termGlance(m);
    m.term=saved;
    if (saved&&saved.fix){
      glance.tag='Reparatur';
      glance.tip=(saved.fix.split('\n')[0]||'').replace(/\s+/g,' ').trim();
    }
    glance.line=termReasonLine(m, rich, saved, lid);
    story[m.md+'|'+m.h+'|'+m.a]=glance;
  }
  const cp=termCheckpoints(total);
  const topKeys=topKeysOf(lid);
  termBlocks(total).forEach(function(block){
    const snap=termSnap(season, lid, block[0]);
    const worthCache={};
    const blockTop={}, topRun={};
    teams.forEach(function(id){ blockTop[id]=0; topRun[id]=runBefore(matches, id, block[0]); });
    for (let md=block[0]; md<=block[1]; md++){
      const day=matches.filter(function(m){ return m.md===md; });
      if (!day.length) continue;
      if (isClosingMd(total, md)){
        day.forEach(function(m){
          if (!m.term){ story[m.md+'|'+m.h+'|'+m.a]=termOpenInfo(m); return; }
          speak(m, {how:'schluss', value:termValue(m.h, m.a, snap, md-1), km:kmBetween(m.h, m.a), block:[block[0], block[1]],
            pick:{dow:close.dow, time:close.time, kind:close.kind||''}, swaps:[], repairs:[]});
        });
        day.forEach(function(m){
          const s=termParse(m.term&&m.term.slot)||close;
          [m.h, m.a].forEach(function(id){
            topRun[id]=0;
            if (counts[id]) bumpKick(counts[id], s);
          });
        });
        continue;
      }
      const use=slots.slice();
      if (use.length!==day.length){
        day.forEach(function(m){ story[m.md+'|'+m.h+'|'+m.a]=termOpenInfo(m); });
        continue;
      }
      const regularLeft=(total-2)-md+1;
      const closeLeft=2;
      let regSum=0;
      teams.forEach(function(id){ regSum+=(counts[id]&&counts[id].regional)||0; });
      const regAvg=teams.length?regSum/teams.length:0;
      const km=day.map(function(m){ return kmBetween(m.h, m.a); });
      const values=day.map(function(m){ return termValue(m.h, m.a, snap, md-1); });
      const scarce=scarceMap(matches, teams, snap, total, md, counts, worthCache, topKeys);
      day.forEach(function(m, i){
        if (!m.term||!m.term.slot){ story[m.md+'|'+m.h+'|'+m.a]=termOpenInfo(m); return; }
        const value=values[i];
        const landed=termParse(m.term.slot);
        const pick=landed;
        const ctx={counts:counts, closeKey:closeKey, closeLeft:closeLeft, regularLeft:regularLeft, quota:quota, level:level, regAvg:regAvg, kmDay:km, lid:lid, worth:value.total, km:km[i], blockTop:blockTop, topRun:topRun, md:md, total:total, c1:cp.c1, c2:cp.c2, scarce:scarce};
        const detail=slotCostParts(m, pick, ctx);
        let best=null, bestCost=Infinity;
        use.forEach(function(s){
          const c=slotCostParts(m, s, ctx).cost;
          if (c<bestCost){ bestCost=c; best=s; }
        });
        const swaps=[];
        const origin=m.term.was?termParse(m.term.was):null;
        if (origin && origin.kind!==landed.kind && (origin.kind==='top'||landed.kind==='top')){
          const partner=day.filter(function(o){
            return o!==m && o.term && (o.term.slot===m.term.was || o.term.was===m.term.slot);
          })[0];
          const pv=partner?values[day.indexOf(partner)]:value;
          const gave=origin.kind==='top';
          swaps.push({pass:1,
            giveH:gave?m.h:(partner?partner.h:m.h), giveA:gave?m.a:(partner?partner.a:m.a), giveV:gave?value.total:(pv?pv.total:value.total),
            takeH:gave&&partner?partner.h:m.h, takeA:gave&&partner?partner.a:m.a, takeV:gave&&pv?pv.total:value.total,
            from:gave?origin:(partner&&partner.term&&partner.term.was?termParse(partner.term.was):origin),
            to:gave?landed:(partner?termParse(partner.term.slot):landed)});
        }
        const force=regionalWhy(day, i, {counts:fullKick, regularLeft:regularLeft, quota:quota, closeKey:closeKey, closeLeft:closeLeft, blockTop:blockTop, topRun:topRun, final:true, matches:matches, total:total, md:md});
        speak(m, {how:'kosten', value:value, km:km[i], kmDay:km, force:force, block:[block[0], block[1]],
          pick:{dow:pick.dow, time:pick.time, kind:pick.kind||'', cost:detail.cost, parts:detail.parts},
          best:best && termCode(best)!==termCode(pick) && bestCost<detail.cost?{dow:best.dow, time:best.time, kind:best.kind||'', cost:bestCost}:null,
          swaps:swaps, repairs:[]});
      });
      day.forEach(function(m){
        const s=termParse(m.term&&m.term.slot);
        if (!s) return;
        const top=s.kind==='top';
        [m.h, m.a].forEach(function(id){
          if (top){ topRun[id]=(topRun[id]||0)+1; blockTop[id]=(blockTop[id]||0)+1; }
          else topRun[id]=0;
          if (counts[id]) bumpKick(counts[id], s);
        });
      });
    }
  });
  return story;
}
function topShapeFail(matches, id, total, extra){
  const on={};
  for (let i=0;i<matches.length;i++){
    const m=matches[i];
    if ((m.h===id||m.a===id) && m.when && m.when.kind==='top') on[m.md]=1;
  }
  if (extra) Object.keys(extra).forEach(function(md){ if (extra[md]) on[md]=1; else delete on[md]; });
  const blocks=termBlocks(total);
  for (let b=0;b<blocks.length;b++){
    let n=0;
    for (let md=blocks[b][0]; md<=blocks[b][1]; md++) if (on[md]) n++;
    if (n>3) return 'Topspiel-Block';
  }
  let run=0;
  for (let md=1; md<=total; md++){
    if (on[md]){ run++; if (run>2) return 'Topspiel-Folge'; }
    else run=0;
  }
  return '';
}
function clubTopShapeOk(matches, id, total){
  return !topShapeFail(matches, id, total);
}
function shapeOf(day, placed, ctx, ids){
  if (!ctx || !ctx.matches) return '';
  let fail='';
  const total=ctx.total||maxMd(ctx.matches);
  (ids||[]).forEach(function(id){
    if (fail) return;
    const extra={};
    day.forEach(function(m, i){
      if (m.h!==id && m.a!==id) return;
      extra[m.md]=!!(placed[i] && placed[i].kind==='top');
    });
    fail=topShapeFail(ctx.matches, id, total, extra);
  });
  return fail;
}
function repairKickoffs(matches, teams, lid, anchor){
  const total=maxMd(matches);
  const quota=confQuota(total);
  const keys={};
  slotsFor(lid).forEach(function(s){ keys[timeKey(s)]=1; });
  keys[timeKey(closingSlot(lid))]=1;
  for (let guard=0; guard<500; guard++){
    const c=kickTally(matches, teams);
    let badId='', badKey='';
    teams.forEach(function(id){
      if (badId) return;
      Object.keys(keys).forEach(function(k){
        if (!badId && (c[id].by[k]||0)<2){ badId=id; badKey=k; }
      });
      if (!badId && c[id].conf<quota){ badId=id; badKey='conf'; }
    });
    if (!badId) return true;
    const days={};
    matches.forEach(function(m){ if (m.when) (days[m.md]=days[m.md]||[]).push(m); });
    let swapped=false;
    Object.keys(days).forEach(function(key){
      if (swapped) return;
      const md=+key;
      if (isClosingMd(total, md)) return;
      const day=days[md];
      const mine=day.filter(function(m){ return m.h===badId || m.a===badId; })[0];
      if (!mine || !mine.when) return;
      if (badKey!=='conf' && timeKey(mine.when)===badKey) return;
      if (badKey==='conf' && mine.when.kind==='konferenz') return;
      day.forEach(function(other){
        if (swapped || other===mine || !other.when) return;
        const gives=badKey==='conf'?other.when.kind==='konferenz':timeKey(other.when)===badKey;
        if (!gives) return;
        let ok=true;
        [other.h, other.a].forEach(function(id){
          if (!c[id]) return;
          if (badKey==='conf'){ if (c[id].conf-1<quota) ok=false; }
          else if ((c[id].by[badKey]||0)-1<2) ok=false;
        });
        const mineKey=timeKey(mine.when);
        [mine.h, mine.a].forEach(function(id){
          if (!c[id]) return;
          if ((c[id].by[mineKey]||0)-1<2) ok=false;
          if (mine.when.kind==='konferenz' && c[id].conf-1<quota) ok=false;
        });
        if (!ok) return;
        const holdA=mine.when, holdB=other.when;
        mine.when=holdB;
        other.when=holdA;
        let shape=true;
        [mine.h, mine.a, other.h, other.a].forEach(function(id){
          if (shape && !clubTopShapeOk(matches, id, total)) shape=false;
        });
        mine.when=holdA;
        other.when=holdB;
        if (!shape) return;
        const a=mine.when, b=other.when;
        const fromA={dow:a.dow, time:a.time, kind:a.kind||''};
        const fromB={dow:b.dow, time:b.time, kind:b.kind||''};
        stampWhen(mine, b, total, false, anchor);
        stampWhen(other, a, total, false, anchor);
        termNoteRepair(mine, fromA, badId, badKey);
        termNoteRepair(other, fromB, badId, badKey);
        swapped=true;
      });
    });
    if (!swapped) return false;
  }
  return false;
}
function harmsDistance(slotOwner, incoming){
  if (!slotOwner || !slotOwner.when || slotOwner.when.kind!=='regional') return false;
  const inn=kmBetween(incoming.h, incoming.a);
  const out=kmBetween(slotOwner.h, slotOwner.a);
  const innFar=!knownKm(inn) || inn>300;
  const outShort=knownKm(out) && out<=300;
  return innFar && outShort;
}
function lengthensEarly(slotOwner, incoming){
  if (!slotOwner || !slotOwner.when || slotOwner.when.kind!=='regional' || slotOwner.when.time==='13:30') return false;
  const inn=kmBetween(incoming.h, incoming.a);
  const out=kmBetween(slotOwner.h, slotOwner.a);
  return knownKm(inn) && knownKm(out) && inn>out;
}
function finishSupply(matches, teams, lid, anchor){
  const total=maxMd(matches);
  const quota=confQuota(total);
  const keys={};
  slotsFor(lid).forEach(function(s){ keys[timeKey(s)]=1; });
  keys[timeKey(closingSlot(lid))]=1;
  function daysOf(){
    const days={};
    matches.forEach(function(m){
      if (!m.when || isClosingMd(total, m.md) || m.when.simultaneous) return;
      (days[m.md]=days[m.md]||[]).push(m);
    });
    return days;
  }
  function spare(cnt, slot){
    if (!cnt || !slot) return false;
    if ((cnt.by[timeKey(slot)]||0)-1<2) return false;
    if (slot.kind==='konferenz' && (cnt.conf||0)-1<quota) return false;
    return true;
  }
  function gives(slot, key){
    if (!slot) return false;
    if (key==='conf') return slot.kind==='konferenz';
    return timeKey(slot)===key;
  }
  function shapeOk(list){
    let ok=true;
    const ids={};
    list.forEach(function(m){ ids[m.h]=1; ids[m.a]=1; });
    Object.keys(ids).forEach(function(id){ if (ok && !clubTopShapeOk(matches, id, total)) ok=false; });
    return ok;
  }
  function commit(a, b, need, id){
    const fromA={dow:a.when.dow, time:a.when.time, kind:a.when.kind||''};
    const fromB={dow:b.when.dow, time:b.when.time, kind:b.when.kind||''};
    const sa=a.when, sb=b.when;
    stampWhen(a, sb, total, false, anchor);
    stampWhen(b, sa, total, false, anchor);
    termNoteRepair(a, fromA, id, need);
    termNoteRepair(b, fromB, id, need);
  }
  function tryDirect(cnt, id, key, allowLong){
    const days=daysOf();
    const mds=Object.keys(days);
    for (let di=0; di<mds.length; di++){
      const day=days[mds[di]];
      const mine=day.filter(function(m){ return m.h===id || m.a===id; })[0];
      if (!mine || gives(mine.when, key) || !spare(cnt[id], mine.when)) continue;
      if (key==='conf' && mine.when.kind==='top') continue;
      for (let oi=0; oi<day.length; oi++){
        const other=day[oi];
        if (other===mine || !gives(other.when, key)) continue;
        if (key==='conf' && other.when.kind==='top') continue;
        let ok=true;
        [other.h, other.a].forEach(function(pid){
          if (!spare(cnt[pid], other.when)) ok=false;
          if (key!=='conf' && (cnt[pid].by[key]||0)-1<2) ok=false;
        });
        if (!ok || harmsDistance(mine, other) || harmsDistance(other, mine)) continue;
        if (!allowLong && lengthensEarly(mine, other)) continue;
        const sa=mine.when, sb=other.when;
        const work=cloneCnt(cnt);
        [mine.h, mine.a].forEach(function(pid){ shiftCount(work, pid, sa, sb); });
        [other.h, other.a].forEach(function(pid){ shiftCount(work, pid, sb, sa); });
        if (countHoles(work)>=countHoles(cnt)) continue;
        const beforeIssues=legalIssues(cnt);
        mine.when=sb; other.when=sa;
        const shape=shapeOk([mine, other]);
        const afterIssues=legalIssues(work);
        mine.when=sa; other.when=sb;
        if (!shape || afterIssues>beforeIssues) continue;
        [mine.h, mine.a].forEach(function(pid){ shiftCount(cnt, pid, sa, sb); });
        [other.h, other.a].forEach(function(pid){ shiftCount(cnt, pid, sb, sa); });
        commit(mine, other, key, id);
        return true;
      }
    }
    return false;
  }
  function findRefill(cnt, club, key, avoidMd, used, allowLong){
    const days=daysOf();
    const mds=Object.keys(days);
    for (let bi=0; bi<mds.length; bi++){
      if (+mds[bi]===avoidMd) continue;
      const day=days[mds[bi]];
      const back=day.filter(function(m){ return m.h===club || m.a===club; })[0];
      if (!back || gives(back.when, key) || !spare(cnt[club], back.when)) continue;
      for (let di=0; di<day.length; di++){
        const donor=day[di];
        if (donor===back || !gives(donor.when, key) || used[donor.md+'|'+donor.h+'|'+donor.a]) continue;
        if (donor.h===club || donor.a===club) continue;
        if (key==='conf' && donor.when.kind==='top') continue;
        let ok=true;
        [donor.h, donor.a].forEach(function(did){
          if (!spare(cnt[did], donor.when)) ok=false;
          if (key!=='conf' && (cnt[did].by[key]||0)-1<2) ok=false;
        });
        if (!ok || harmsDistance(back, donor) || harmsDistance(donor, back)) continue;
        if (!allowLong && lengthensEarly(back, donor)) continue;
        return {back:back, donor:donor};
      }
    }
    return null;
  }
  function tryRelay(cnt, id, key, allowLong){
    const days=daysOf();
    const mds=Object.keys(days);
    for (let ai=0; ai<mds.length; ai++){
      const dayA=days[mds[ai]];
      const mine=dayA.filter(function(m){ return m.h===id || m.a===id; })[0];
      if (!mine || gives(mine.when, key)) continue;
      if (key==='conf' && mine.when.kind==='top') continue;
      for (let pi=0; pi<dayA.length; pi++){
        const mid=dayA[pi];
        if (mid===mine || !gives(mid.when, key)) continue;
        if (key==='conf' && mid.when.kind==='top') continue;
        if (harmsDistance(mine, mid) || harmsDistance(mid, mine)) continue;
        if (!allowLong && lengthensEarly(mine, mid)) continue;
        const used={};
        const refs=[];
        const work=cloneCnt(cnt);
        let missing=false;
        [mine.h, mine.a].forEach(function(club){
          if (missing || spare(work[club], mine.when)) return;
          if (refs.some(function(ref){ return ref.back.h===club || ref.back.a===club; })) return;
          const ref=findRefill(work, club, timeKey(mine.when), mine.md, used, allowLong);
          if (!ref){ missing=true; return; }
          [ref.back.h, ref.back.a].forEach(function(xid){ shiftCount(work, xid, ref.back.when, ref.donor.when); });
          [ref.donor.h, ref.donor.a].forEach(function(xid){ shiftCount(work, xid, ref.donor.when, ref.back.when); });
          used[ref.donor.md+'|'+ref.donor.h+'|'+ref.donor.a]=1;
          used[ref.back.md+'|'+ref.back.h+'|'+ref.back.a]=1;
          refs.push(ref);
        });
        if (missing) continue;
        [mid.h, mid.a].forEach(function(club){
          if (missing || spare(work[club], mid.when)) return;
          if (refs.some(function(ref){ return ref.back.h===club || ref.back.a===club; })) return;
          const ref=findRefill(work, club, key, mine.md, used, allowLong);
          if (!ref){ missing=true; return; }
          [ref.back.h, ref.back.a].forEach(function(xid){ shiftCount(work, xid, ref.back.when, ref.donor.when); });
          [ref.donor.h, ref.donor.a].forEach(function(xid){ shiftCount(work, xid, ref.donor.when, ref.back.when); });
          used[ref.donor.md+'|'+ref.donor.h+'|'+ref.donor.a]=1;
          used[ref.back.md+'|'+ref.back.h+'|'+ref.back.a]=1;
          refs.push(ref);
        });
        if (missing) continue;
        const sm=mine.when, sp=mid.when;
        [mine.h, mine.a].forEach(function(xid){ shiftCount(work, xid, sm, sp); });
        [mid.h, mid.a].forEach(function(xid){ shiftCount(work, xid, sp, sm); });
        if (countHoles(work)>=countHoles(cnt)) continue;
        const touched=[mine, mid];
        refs.forEach(function(ref){ touched.push(ref.back, ref.donor); });
        const prev=touched.map(function(m){ return m.when; });
        const beforeIssues=legalIssues(cnt);
        refs.forEach(function(ref){ const s=ref.back.when; ref.back.when=ref.donor.when; ref.donor.when=s; });
        mine.when=sp; mid.when=sm;
        const shape=shapeOk(touched);
        const afterIssues=legalIssues(work);
        touched.forEach(function(m, i){ m.when=prev[i]; });
        if (!shape || afterIssues>beforeIssues) continue;
        refs.forEach(function(ref){
          const sb=ref.back.when, sd=ref.donor.when;
          [ref.back.h, ref.back.a].forEach(function(xid){ shiftCount(cnt, xid, sb, sd); });
          [ref.donor.h, ref.donor.a].forEach(function(xid){ shiftCount(cnt, xid, sd, sb); });
          commit(ref.back, ref.donor, key, id);
        });
        [mine.h, mine.a].forEach(function(xid){ shiftCount(cnt, xid, sm, sp); });
        [mid.h, mid.a].forEach(function(xid){ shiftCount(cnt, xid, sp, sm); });
        commit(mine, mid, key, id);
        return true;
      }
    }
    return false;
  }
  function cloneCnt(src){
    const out={};
    Object.keys(src).forEach(function(id){
      out[id]={conf:src[id].conf, regional:src[id].regional, by:Object.assign({}, src[id].by)};
    });
    return out;
  }
  function legalIssues(tally){
    const issueCtx={counts:tally, quota:quota, closeKey:timeKey(closingSlot(lid)), closeLeft:0, blockTop:{}, topRun:{}, final:true, matches:matches, total:total};
    const days=daysOf();
    let n=0;
    Object.keys(days).forEach(function(md){
      const list=days[md];
      const pl=list.map(function(m){ return m.when; });
      const kk=list.map(function(m){ return kmBetween(m.h, m.a); });
      issueCtx.md=+md;
      list.forEach(function(m, ii){
        if (!pl[ii]) return;
        if (pl[ii].kind==='regional' && regionalTier(kk[ii])>=3 && farPlan(list, ii, pl, kk, null, issueCtx).j!=null) n+=100;
        if (pl[ii].kind==='top' || pl[ii].kind==='regional' || regionalTier(kk[ii])!==1) return;
        list.forEach(function(o, k){
          if (!pl[k] || pl[k].kind!=='regional' || regionalTier(kk[k])<=1) return;
          if (!swapBlock(list, k, ii, pl, kk, issueCtx).length) n++;
        });
      });
    });
    return n;
  }
  function countHoles(c){
    let n=0;
    teams.forEach(function(id){
      if (!c[id]) return;
      if ((c[id].conf||0)<quota) n++;
      Object.keys(keys).forEach(function(k){ if ((c[id].by[k]||0)<2) n++; });
    });
    return n;
  }
  function repairHoles(){
    for (let guard=0; guard<400; guard++){
      const cnt=kickTally(matches, teams);
      let badId='', badKey='';
      teams.forEach(function(id){
        if (badId) return;
        Object.keys(keys).forEach(function(k){
          if (!badId && (cnt[id].by[k]||0)<2){ badId=id; badKey=k; }
        });
        if (!badId && cnt[id].conf<quota){ badId=id; badKey='conf'; }
      });
      if (!badId) return;
      if (tryDirect(cnt, badId, badKey, false) || tryRelay(cnt, badId, badKey, false) || tryDirect(cnt, badId, badKey, true) || tryRelay(cnt, badId, badKey, true)) continue;
      return;
    }
  }
  repairHoles();
  const snap=matches.map(function(m){ return m.when?{dow:m.when.dow, time:m.when.time, kind:m.when.kind||'', simultaneous:!!m.when.simultaneous, date:m.when.date||''}:null; });
  function holes(){
    const c=kickTally(matches, teams);
    let n=0;
    teams.forEach(function(id){
      if ((c[id].conf||0)<quota) n++;
      Object.keys(keys).forEach(function(k){ if ((c[id].by[k]||0)<2) n++; });
    });
    return n;
  }
  const baseHoles=holes();
  for (let guard=0; guard<40; guard++){
    const cnt=kickTally(matches, teams);
    const days=daysOf();
    const ctx={counts:cnt, quota:quota, closeKey:timeKey(closingSlot(lid)), closeLeft:0, blockTop:{}, topRun:{}, final:true, matches:matches, total:total};
    let moved=false;
    Object.keys(days).forEach(function(md){
      if (moved) return;
      const day=days[md];
      const placed=day.map(function(m){ return m.when; });
      const km=day.map(function(m){ return kmBetween(m.h, m.a); });
      function meanOf(pred){
        const ks=[];
        day.forEach(function(m, i){ if (pred(m) && knownKm(km[i])) ks.push(km[i]); });
        if (!ks.length) return null;
        return ks.reduce(function(s, v){ return s+v; }, 0)/ks.length;
      }
      const early=meanOf(function(m){ return m.when && m.when.kind==='regional' && m.when.time!=='13:30'; });
      const rest=meanOf(function(m){ return m.when && m.when.kind!=='regional' && m.when.kind!=='top'; });
      if (early==null || rest==null || early<=rest) return;
      function issues(){
        let avoid=0, tier=0;
        day.forEach(function(m, i){
          if (!placed[i]) return;
          if (placed[i].kind==='regional' && regionalTier(km[i])>=3 && farPlan(day, i, placed, km, null, ctx).j!=null) avoid++;
          if (placed[i].kind==='top' || placed[i].kind==='regional' || regionalTier(km[i])!==1) return;
          let can=false;
          day.forEach(function(o, k){
            if (!placed[k] || placed[k].kind!=='regional' || regionalTier(km[k])<=1) return;
            if (!swapBlock(day, k, i, placed, km, ctx).length) can=true;
          });
          if (can) tier++;
        });
        return avoid*100+tier;
      }
      const before=issues();
      let longI=-1, longKm=-1;
      day.forEach(function(m, i){
        if (!m.when || m.when.kind!=='regional' || m.when.time==='13:30' || !knownKm(km[i]) || km[i]<=longKm) return;
        longI=i; longKm=km[i];
      });
      if (longI<0) return;
      let best=-1, bestKm=longKm;
      ctx.md=+md;
      day.forEach(function(m, i){
        if (i===longI || !m.when || m.when.kind!=='regional' || m.when.time!=='13:30' || !knownKm(km[i]) || km[i]>=bestKm) return;
        if (swapBlock(day, longI, i, placed, km, ctx).length) return;
        const hold=placed[longI]; placed[longI]=placed[i]; placed[i]=hold;
        const worse=issues()>before;
        placed[i]=placed[longI]; placed[longI]=hold;
        if (worse) return;
        best=i; bestKm=km[i];
      });
      if (best>=0){
        commit(day[longI], day[best], 'km', day[longI].h);
        moved=true;
        return;
      }
      const reg=day[longI];
      let picked=null, pickedRefs=null, pickedKm=longKm;
      day.forEach(function(other, i){
        if (other===reg || !other.when || other.when.kind==='top' || other.when.kind==='regional') return;
        const okm=km[i];
        if (!knownKm(okm) || okm>=pickedKm) return;
        if (harmsDistance(reg, other) || harmsDistance(other, reg)) return;
        const used={};
        const refs=[];
        const work=cloneCnt(cnt);
        let ok=true;
        function reserve(club, slot){
          if (!ok || spare(work[club], slot)) return;
          if (refs.some(function(ref){ return ref.back.h===club || ref.back.a===club; })) return;
          const key=slot.kind==='konferenz'?'conf':timeKey(slot);
          const ref=findRefill(work, club, key, reg.md, used, false);
          if (!ref){ ok=false; return; }
          [ref.back.h, ref.back.a].forEach(function(id){ shiftCount(work, id, ref.back.when, ref.donor.when); });
          [ref.donor.h, ref.donor.a].forEach(function(id){ shiftCount(work, id, ref.donor.when, ref.back.when); });
          used[ref.donor.md+'|'+ref.donor.h+'|'+ref.donor.a]=1;
          used[ref.back.md+'|'+ref.back.h+'|'+ref.back.a]=1;
          refs.push(ref);
        }
        reserve(reg.h, reg.when); reserve(reg.a, reg.when);
        reserve(other.h, other.when); reserve(other.a, other.when);
        if (!ok) return;
        [reg.h, reg.a].forEach(function(id){ shiftCount(work, id, reg.when, other.when); });
        [other.h, other.a].forEach(function(id){ shiftCount(work, id, other.when, reg.when); });
        if (countHoles(work)>countHoles(cnt)) return;
        const touched=[reg, other];
        refs.forEach(function(ref){ touched.push(ref.back, ref.donor); });
        const prev=touched.map(function(m){ return m.when; });
        function seasonIssues(tally){
          const saved=ctx.counts;
          ctx.counts=tally;
          let n=0;
          Object.keys(days).forEach(function(key){
            const list=days[key];
            const pl=list.map(function(m){ return m.when; });
            const kk=list.map(function(m){ return kmBetween(m.h, m.a); });
            list.forEach(function(m, ii){
              if (!pl[ii]) return;
              if (pl[ii].kind==='regional' && regionalTier(kk[ii])>=3 && farPlan(list, ii, pl, kk, null, ctx).j!=null) n+=100;
              if (pl[ii].kind==='top' || pl[ii].kind==='regional' || regionalTier(kk[ii])!==1) return;
              list.forEach(function(o, k){
                if (!pl[k] || pl[k].kind!=='regional' || regionalTier(kk[k])<=1) return;
                if (!swapBlock(list, k, ii, pl, kk, ctx).length) n++;
              });
            });
          });
          ctx.counts=saved;
          return n;
        }
        const prior=seasonIssues(cnt);
        refs.forEach(function(ref){ const s=ref.back.when; ref.back.when=ref.donor.when; ref.donor.when=s; });
        const sa0=reg.when, sb0=other.when;
        reg.when=sb0; other.when=sa0;
        const fine=shapeOk(touched) && seasonIssues(work)<=prior;
        touched.forEach(function(m, ix){ m.when=prev[ix]; });
        if (!fine) return;
        picked=other; pickedRefs=refs; pickedKm=okm;
      });
      if (!picked) return;
      (pickedRefs||[]).forEach(function(ref){ commit(ref.back, ref.donor, 'km', reg.h); });
      commit(reg, picked, 'km', reg.h);
      moved=true;
    });
    if (!moved) break;
  }
  if (holes()>baseHoles) matches.forEach(function(m, i){ m.when=snap[i]; });
}
function sportSignal(pkt, sp){
  if (!(sp>0)) return null;
  const ppg=Math.max(0, Math.min(3, pkt/sp))/3;
  const trust=Math.min(1, sp/5);
  return 0.5*(1-trust)+ppg*trust;
}
function phaseWeights(total, mi){
  const n=Math.max(1, total|0);
  const md=Math.max(1, Math.min(n, (mi|0)+1));
  const bands=[[6,1,0],[10,0.8,0.2],[14,0.65,0.35],[19,0.5,0.5],[23,0.4,0.6],[27,0.3,0.7],[31,0.2,0.8],[36,0.1,0.9]];
  const pos=md/n;
  let prev=0;
  for (let i=0;i<bands.length;i++){
    const end=bands[i][0]/38;
    if (pos<=end+1e-12){
      let to=md;
      for (let d=md; d<=n; d++){ if (d/n<=end+1e-12) to=d; else break; }
      return {h:bands[i][1], s:bands[i][2], from:prev+1, to:to};
    }
    let last=prev;
    for (let d=prev+1; d<=n; d++){ if (d/n<=end+1e-12) last=d; else break; }
    prev=last;
  }
  return {h:0.1, s:0.9, from:Math.max(1, prev+1), to:n};
}
function formEdge(row){
  const f=row&&row.form;
  if (!f||!f.length) return 0;
  let sum=0;
  f.forEach(function(x){ sum+=x==='S'?1:x==='U'?0.5:0; });
  return sum/f.length;
}
function pktByPlace(table, pl){
  const row=(table||[]).filter(function(r){ return r.pl===pl; })[0];
  return row?row.pkt:null;
}
function clubStake(row, snap){
  if (!row || !(row.sp>0) || row.sportPlace==null) return {stake:0, why:'', alive:0};
  const z=snap.zones||{};
  const n=z.n||0;
  const pl=row.sportPlace;
  const rem=Math.max(1, snap.rem||1);
  const swing=3*rem;
  const trust=Math.min(1, row.sp/4);
  function lifeAt(otherPl){
    const pkt=pktByPlace(snap.table, otherPl);
    if (pkt==null) return 0.72;
    const gap=Math.abs((row.pkt||0)-pkt);
    return Math.max(0, Math.min(1, 1-gap/swing));
  }
  let best=0, why='', alive=0;
  function take(label, base, life){
    const live=Math.max(0, Math.min(1, life));
    const stake=base*(0.6+0.4*live)*trust;
    if (stake>best){ best=stake; why=label; alive=live; }
  }
  if (pl<=3){
    const life=pl===1?Math.max(lifeAt(2), 0.62):lifeAt(1);
    take('Meisterschaft', 100-(pl-1)*7, life);
  }
  if (z.cl && pl<=z.cl) take(pl===1?'Meisterschaft':'Champions League', 86-(pl-1)*3, Math.max(0.5, lifeAt(Math.min(n, z.cl+1))));
  else if (z.cl && pl<=z.cl+2) take('Champions League', 58, lifeAt(z.cl));
  if (z.el && pl<=z.el && pl>(z.cl||0)) take('Europa League', 68, Math.max(0.42, lifeAt(Math.min(n, z.el+1))));
  else if (z.el && pl>(z.cl||0) && Math.abs(pl-z.el)<=2) take('Europa League', 50, lifeAt(z.el));
  if (z.uecl && pl<=z.uecl && pl>(z.el||z.cl||0)) take('Conference League', 56, Math.max(0.4, lifeAt(Math.min(n, z.uecl+1))));
  else if (z.uecl && Math.abs(pl-z.uecl)<=2) take('Conference League', 44, lifeAt(z.uecl));
  if (z.up){
    if (pl<=z.up) take('Aufstieg', 86-(pl-1)*4, Math.max(0.5, lifeAt(Math.min(n, z.up+1))));
    else if (pl<=z.up+2) take('Aufstieg', 58, lifeAt(z.up));
  }
  if (z.down && n){
    const line=n-z.down;
    if (pl>line){
      const depth=Math.min(1, (pl-line)/Math.max(1, z.down));
      take('Abstieg', 76+16*depth, Math.max(0.5, lifeAt(line)));
    } else if (pl>=line-2) take('Abstieg', 72-(line-pl)*6, lifeAt(line+1));
  }
  return {stake:Math.max(0, Math.min(100, best)), why:why, alive:alive};
}
function sportPair(h, a, snap){
  const H=snap.info[h], A=snap.info[a];
  if (!H || !A || !(H.sp>0) || !(A.sp>0)) return {score:0, note:'noch keine Tabelle', zone:'', heatH:0, heatA:0, duel:0, same:false, formH:0, formA:0};
  const sh=clubStake(H, snap), sa=clubStake(A, snap);
  const hi=Math.max(sh.stake, sa.stake), lo=Math.min(sh.stake, sa.stake);
  const progress=snap.total>1?(snap.mdIndex||0)/Math.max(1, snap.total-1):0;
  const grow=0.4+0.6*progress;
  const same=!!(sh.why && sh.why===sa.why && hi>0);
  const gapPl=Math.abs((H.sportPlace||0)-(A.sportPlace||0));
  let score=0;
  if (hi>0){
    score=hi*0.86+lo*0.14;
    if (sh.why==='Meisterschaft' || sa.why==='Meisterschaft') score+=16;
    if (same){
      score+=8;
      if (gapPl<=4) score+=12*(0.35+0.65*Math.max(sh.alive, sa.alive));
    }
    score*=grow;
    score+=(formEdge(H)+formEdge(A)-1)*3*progress;
  }
  score=Math.max(0, Math.min(100, score));
  const zone=same?sh.why:(hi<=0?'':(sh.stake>=sa.stake?sh.why:sa.why));
  const note=!zone?'kein Ziel':(same?zone+' · beide':zone+(lo>30?' · eine Seite':' · eine Seite'));
  const pktGap=Math.abs((H.pkt||0)-(A.pkt||0));
  const swing=3*Math.max(1, snap.rem||1);
  return {score:score, note:note, zone:zone, heatH:sh.stake/100, heatA:sa.stake/100, duel:Math.max(0, 1-pktGap/swing), same:same, formH:formEdge(H), formA:formEdge(A)};
}
function termValue(h, a, snap, mi){
  const phase=phaseWeights(snap.total||1, mi);
  const H=snap.info&&snap.info[h], A=snap.info&&snap.info[a];
  const hv=H&&H.ansehen!=null?H.ansehen:0, av=A&&A.ansehen!=null?A.ansehen:0;
  const hist=0.4*((hv+av)/2)+0.6*Math.min(hv, av);
  const ctx={info:snap.info, table:snap.table, zones:snap.zones, total:snap.total, rem:Math.max(1,(snap.total||1)-mi), mdIndex:mi};
  const sport=sportPair(h, a, ctx);
  let total=phase.h*hist+phase.s*sport.score;
  total=Math.max(0, Math.min(100, total));
  return {total:Math.round(total*10)/10, hist:Math.round(hist*10)/10, sport:Math.round(sport.score*10)/10, wh:phase.h, ws:phase.s, note:sport.note,
    zone:sport.zone||'', hv:hv, av:av, base:total, rH:0, rA:0, topPart:0, inPlay:false, late8:false, mix:total,
    lifted:false,
    heatH:sport.heatH||0, heatA:sport.heatA||0, duel:sport.duel||0, same:!!sport.same, formH:sport.formH||0, formA:sport.formA||0,
    ph:H&&H.sp?H.sportPlace:null, pa:A&&A.sp?A.sportPlace:null, pktH:H?H.pkt||0:0, pktA:A?A.pkt||0:0, spH:H?H.sp||0:0, spA:A?A.sp||0:0,
    from:phase.from, to:phase.to};
}
function termZones(season, lid, n){
  const lg=L[lid]||{};
  let down=lg.down||0, up=lg.up||0;
  try{ down=downCount(season, lid); }catch(e){ down=lg.down||0; }
  if (lg.level===6){ try{ up=promoShare(season, lid); }catch(e){ up=lg.up||0; } }
  const zones={n:n, up:up, down:down, meister:1, cl:0, el:0, uecl:0};
  if (lid==='BL'){ zones.cl=4; zones.el=6; zones.uecl=7; }
  return zones;
}
function termSnap(season, lid, beforeMd){
  const pack=season.leagues[lid];
  const teams=pack.teams||[];
  const played=(pack.matches||[]).filter(function(m){ return m.md<beforeMd && m.hg!=null && m.ag!=null; });
  const table=tableOf(teams, played);
  const by={};
  table.forEach(function(r){ by[r.id]=r; });
  const unit=(pack&&pack.scale)||ansehenScale(teams);
  const form={};
  teams.forEach(function(id){ form[id]=[]; });
  played.slice().sort(function(a, b){ return a.md-b.md; }).forEach(function(m){
    form[m.h].push(m.hg>m.ag?'S':m.hg<m.ag?'N':'U');
    form[m.a].push(m.ag>m.hg?'S':m.ag<m.hg?'N':'U');
  });
  const info={};
  teams.forEach(function(id){
    const r=by[id]||{pkt:0, sp:0, tg:0, gt:0, pl:null};
    info[id]={id:id, pkt:r.pkt||0, sp:r.sp||0, sportPlace:r.sp?r.pl:null, ansehen:unit[id], sport:sportSignal(r.pkt||0, r.sp||0), form:form[id], tg:r.tg||0};
  });
  return {info:info, total:maxMd(pack.matches), table:table, zones:termZones(season, lid, teams.length), form:form};
}
function topKeysOf(lid){
  const seen={}, out=[];
  slotsFor(lid).forEach(function(s){
    if (s.kind!=='top' || seen[timeKey(s)]) return;
    seen[timeKey(s)]=1;
    out.push(timeKey(s));
  });
  return out;
}
function cachedWorth(snap, m, cache){
  const k=m.md+'|'+m.h+'|'+m.a;
  if (cache[k]==null) cache[k]=termValue(m.h, m.a, snap, m.md-1).total;
  return cache[k];
}
function scarceMap(matches, teams, snap, total, md, counts, cache, topKeys){
  const out={};
  teams.forEach(function(id){
    const list=[];
    let today=null;
    matches.forEach(function(m){
      if (m.md<md || m.md>total-2 || (m.h!==id && m.a!==id)) return;
      const w=cachedWorth(snap, m, cache);
      list.push(w);
      if (m.md===md) today=w;
    });
    if (today==null || !list.length) return;
    let best=list[0];
    for (let i=1;i<list.length;i++) if (list[i]>best) best=list[i];
    if (best<30) return;
    const floor=best-12;
    if (today<floor) return;
    let ok=0;
    for (let i=0;i<list.length;i++) if (list[i]>=floor) ok++;
    topKeys.forEach(function(key){
      const have=counts[id]?(counts[id].by[key]||0):0;
      if (2-have>0 && ok<=2-have) out[id+'|'+key]=1;
    });
  });
  return out;
}
function minTrace(season, lid){
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return null;
  const keys=topKeysOf(lid);
  const md=Math.max(1, Math.round(28*maxMd(pack.matches||[])/38));
  const counts={};
  (pack.teams||[]).forEach(function(id){ counts[id]=emptyKick(); });
  (pack.matches||[]).forEach(function(m){
    if (!m.when||m.md>=md) return;
    [m.h, m.a].forEach(function(id){ if (counts[id]) bumpKick(counts[id], m.when); });
  });
  const rows=[];
  (pack.teams||[]).forEach(function(id){
    const miss=[];
    keys.forEach(function(k){ const n=counts[id].by[k]||0; if (n<2) miss.push(k+' '+n); });
    if (miss.length) rows.push({name:showName(TEAMS[id].name), miss:miss});
  });
  return {md:md, rows:rows};
}
function regionalTier(km){
  if (!knownKm(km)) return 3;
  if (km<=100) return 1;
  if (km<=300) return 2;
  return 3;
}
function regionalTierAdd(km){
  const tier=regionalTier(km);
  if (tier===1) return 0;
  if (tier===2) return 60000;
  return 500000;
}
function regionalKeep(slot, incomingKm, outgoingKm){
  if (!slot || slot.kind!=='regional') return true;
  if (regionalTier(incomingKm)>regionalTier(outgoingKm)) return false;
  if (slot.time!=='13:30' && knownKm(incomingKm) && knownKm(outgoingKm) && incomingKm>outgoingKm) return false;
  return true;
}
function regionalBuckets(matches){
  const out={n:0, near:0, mid:0, far:0, farCases:[], whyNo:0, whyBound:0};
  const days={};
  (matches||[]).forEach(function(m){
    if (!m.when||isClosingMd(maxMd(matches), m.md)) return;
    (days[m.md]=days[m.md]||[]).push(m);
  });
  Object.keys(days).forEach(function(md){
    const day=days[md];
    const kms=day.map(function(m){ return kmBetween(m.h, m.a); });
    const anyShort=kms.some(function(km){ return knownKm(km)&&km<=300; });
    day.forEach(function(m, i){
      if (!m.when||m.when.kind!=='regional') return;
      const km=kms[i];
      out.n++;
      const tier=regionalTier(km);
      if (tier===1) out.near++;
      else if (tier===2) out.mid++;
      else {
        out.far++;
        if (!knownKm(km) || !anyShort) out.whyNo++;
        else out.whyBound++;
        if (out.farCases.length<8){
          const why=!knownKm(km)?'Strecke unbekannt':anyShort?'kürzere Begegnung an andere verbindliche Anstoßzeit gebunden':'keine Begegnung dieses Spieltags mit bekannter Strecke bis 300 km';
          out.farCases.push({md:+md, km:knownKm(km)?km:null, home:showName(TEAMS[m.h].name), away:showName(TEAMS[m.a].name), why:why});
        }
      }
    });
  });
  return out;
}
function minOpenAt(season, lid, md){
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return 0;
  const matches=pack.matches||[];
  const teams=pack.teams||[];
  const keys=topKeysOf(lid);
  const counts={};
  teams.forEach(function(id){ counts[id]=emptyKick(); });
  matches.forEach(function(m){
    if (!m.when||m.md>=md) return;
    [m.h, m.a].forEach(function(id){ if (counts[id]) bumpKick(counts[id], m.when); });
  });
  let open=0;
  teams.forEach(function(id){
    keys.forEach(function(k){ if ((counts[id].by[k]||0)<2) open++; });
  });
  return open;
}
function lateForcedTops(season, lid){
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return 0;
  const matches=pack.matches||[];
  const teams=pack.teams||[];
  const total=maxMd(matches);
  const from=Math.max(1, Math.round(28*total/38));
  let n=0;
  termBlocks(total).forEach(function(block){
    if (block[1]<from) return;
    const snap=termSnap(season, lid, block[0]);
    const cache={};
    for (let md=Math.max(block[0], from); md<=block[1]; md++){
      if (isClosingMd(total, md)) continue;
      const day=matches.filter(function(m){ return m.md===md; });
      if (!day.length) continue;
      const counts={};
      teams.forEach(function(id){ counts[id]=emptyKick(); });
      matches.forEach(function(m){
        if (!m.when||m.md>=md) return;
        [m.h, m.a].forEach(function(id){ if (counts[id]) bumpKick(counts[id], m.when); });
      });
      const worth=day.map(function(m){ return cachedWorth(snap, m, cache); });
      day.forEach(function(m, i){
        if (!m.when||m.when.kind!=='top') return;
        const key=timeKey(m.when);
        let needy=false;
        [m.h, m.a].forEach(function(id){
          if (counts[id] && (counts[id].by[key]||0)<2) needy=true;
        });
        if (!needy) return;
        let better=false;
        day.forEach(function(o, j){
          if (j!==i && o.when && o.when.kind!=='top' && worth[j]>worth[i]+2) better=true;
        });
        if (better) n++;
      });
    }
  });
  return n;
}
function topNeedOf(m, slot, counts){
  if (!slot || slot.kind!=='top') return 0;
  const k=timeKey(slot);
  let n=0;
  [m.h, m.a].forEach(function(id){
    const have=counts[id]?(counts[id].by[k]||0):0;
    if (have<2) n+=2-have;
  });
  return n;
}
function preferSwap(dWorth, nBefore, nAfter){
  if (dWorth>2) return true;
  if (dWorth<-2) return false;
  if (nAfter!==nBefore) return nAfter>nBefore;
  return dWorth>0.05;
}
function lossOk(id, lose, gain, counts, regularLeft, quota, closeKey, closeLeft){
  const cnt=counts[id];
  if (!cnt || !lose || !gain) return true;
  const lk=timeKey(lose), gk=timeKey(gain);
  if (lk!==gk){
    const ahead=lk===closeKey?closeLeft:0;
    if ((cnt.by[lk]||0)+ahead+Math.max(0, regularLeft-1)<2) return false;
  }
  if (lose.kind==='konferenz' && gain.kind!=='konferenz'){
    if ((cnt.conf||0)+(closeLeft||0)-1<quota) return false;
  }
  return true;
}
function gainTopOk(id, lose, gain, blockTop, topRun){
  if (!gain || gain.kind!=='top' || (lose && lose.kind==='top')) return true;
  if ((blockTop[id]||0)>=3) return false;
  if ((topRun[id]||0)>=2) return false;
  return true;
}
function fewestHave(m, key, counts){
  let low=99;
  [m.h, m.a].forEach(function(id){
    const h=counts[id]?(counts[id].by[key]||0):99;
    if (h<low) low=h;
  });
  return low;
}
function coverDay(day, placed, values, km, ctx){
  const total=ctx.total||38;
  const md=ctx.md||1;
  const cp=termCheckpoints(total);
  if (md>cp.c2) return;
  for (let pass=0; pass<12; pass++){
    let moved=false;
    for (let i=0;i<day.length;i++){
      if (!placed[i] || placed[i].kind!=='top') continue;
      const key=timeKey(placed[i]);
      const hold=fewestHave(day[i], key, ctx.counts);
      let best=-1, bestLow=hold, bestW=-1;
      for (let j=0;j<day.length;j++){
        if (j===i || !placed[j] || placed[j].kind==='top') continue;
        const low=fewestHave(day[j], key, ctx.counts);
        if (low>=2 || low>=hold) continue;
        if (best>=0 && (low>bestLow || (low===bestLow && values[j]<=bestW))) continue;
        if (!regionalKeep(placed[i], km[j], km[i])) continue;
        if (!regionalKeep(placed[j], km[i], km[j])) continue;
        let ok=true;
        [day[j].h, day[j].a].forEach(function(id){
          const cnt=ctx.counts[id];
          if (!cnt) return;
          if ((cnt.by[timeKey(placed[j])]||0)<2) ok=false;
          if (placed[j].kind==='konferenz' && cnt.conf<ctx.quota) ok=false;
        });
        if (!ok) continue;
        [day[i].h, day[i].a].forEach(function(id){
          if (!lossOk(id, placed[i], placed[j], ctx.counts, ctx.regularLeft, ctx.quota, ctx.closeKey, ctx.closeLeft)) ok=false;
          if (!gainTopOk(id, placed[i], placed[j], ctx.blockTop, ctx.topRun)) ok=false;
        });
        [day[j].h, day[j].a].forEach(function(id){
          if (!lossOk(id, placed[j], placed[i], ctx.counts, ctx.regularLeft, ctx.quota, ctx.closeKey, ctx.closeLeft)) ok=false;
          if (!gainTopOk(id, placed[j], placed[i], ctx.blockTop, ctx.topRun)) ok=false;
        });
        if (!ok) continue;
        best=j; bestLow=low; bestW=values[j];
      }
      if (best>=0){
        const tmp=placed[i]; placed[i]=placed[best]; placed[best]=tmp;
        moved=true;
      }
    }
    if (!moved) break;
  }
}
function swapBlock(day, regI, donI, placed, km, ctx){
  const reasons=[];
  const regSlot=placed[regI], donSlot=placed[donI];
  function needTime(id, slot, label){
    const cnt=ctx.counts&&ctx.counts[id];
    if (!cnt || !slot) return;
    const k=timeKey(slot);
    const ahead=k===ctx.closeKey?ctx.closeLeft:0;
    if (ctx.final){
      if ((cnt.by[k]||0)-1<2) reasons.push(label);
      if (slot.kind==='konferenz' && (cnt.conf||0)-1<(ctx.quota||0)) reasons.push('Konferenzquote');
      return;
    }
    if (ctx.banked){
      if ((cnt.by[k]||0)+ahead-1<2) reasons.push(label);
      if (slot.kind==='konferenz' && (cnt.conf||0)+(ctx.closeLeft||0)-1<(ctx.quota||0)) reasons.push('Konferenzquote');
      return;
    }
    if ((cnt.by[k]||0)+ahead+Math.max(0,(ctx.regularLeft||1)-1)<2) reasons.push(label);
    if (slot.kind==='konferenz' && (cnt.conf||0)+Math.max(0,(ctx.regularLeft||1)-1)+(ctx.closeLeft||0)<(ctx.quota||0)) reasons.push('Konferenzquote');
  }
  [day[donI].h, day[donI].a].forEach(function(id){
    needTime(id, donSlot, donSlot&&donSlot.kind==='top'?'Topspiel-Mindestzahl':'Mindestanzahl Uhrzeit');
  });
  [day[regI].h, day[regI].a].forEach(function(id){
    needTime(id, regSlot, 'Mindestanzahl Uhrzeit');
  });
  if (donSlot && donSlot.kind==='top'){
    if (ctx.matches){
      const trial=placed.slice();
      const tmp=trial[regI]; trial[regI]=trial[donI]; trial[donI]=tmp;
      const fail=shapeOf(day, trial, ctx, [day[regI].h, day[regI].a]);
      if (fail) reasons.push(fail);
    } else {
      [day[regI].h, day[regI].a].forEach(function(id){
        if ((ctx.blockTop&&ctx.blockTop[id]||0)>=3) reasons.push('Topspiel-Block');
        if ((ctx.topRun&&ctx.topRun[id]||0)>=2) reasons.push('Topspiel-Folge');
      });
    }
  }
  const uniq=[];
  reasons.forEach(function(r){ if (uniq.indexOf(r)<0) uniq.push(r); });
  return uniq;
}
function pushUniq(list, items){
  (items||[]).forEach(function(r){ if (list.indexOf(r)<0) list.push(r); });
}
function leaveReasons(ids, slot, ctx, label){
  const reasons=[];
  if (!slot) return reasons;
  ids.forEach(function(id){
    const cnt=ctx.counts&&ctx.counts[id];
    if (!cnt) return;
    const k=timeKey(slot);
    const ahead=k===ctx.closeKey?ctx.closeLeft:0;
    if (ctx.final){
      if ((cnt.by[k]||0)-1<2) reasons.push(label);
      if (slot.kind==='konferenz' && (cnt.conf||0)-1<(ctx.quota||0)) reasons.push('Konferenzquote');
      return;
    }
    if (ctx.banked){
      if ((cnt.by[k]||0)+ahead-1<2) reasons.push(label);
      if (slot.kind==='konferenz' && (cnt.conf||0)+(ctx.closeLeft||0)-1<(ctx.quota||0)) reasons.push('Konferenzquote');
      return;
    }
    if ((cnt.by[k]||0)+ahead+Math.max(0,(ctx.regularLeft||1)-1)<2) reasons.push(label);
    if (slot.kind==='konferenz' && (cnt.conf||0)+Math.max(0,(ctx.regularLeft||1)-1)+(ctx.closeLeft||0)<(ctx.quota||0)) reasons.push('Konferenzquote');
  });
  return reasons;
}
function topGainReasons(ids, ctx){
  const reasons=[];
  ids.forEach(function(id){
    if ((ctx.blockTop&&ctx.blockTop[id]||0)>=3) reasons.push('Topspiel-Block');
    if ((ctx.topRun&&ctx.topRun[id]||0)>=2) reasons.push('Topspiel-Folge');
  });
  return reasons;
}
function farPlan(day, i, placed, km, values, ctx){
  let best=null;
  const blocked=[];
  let any=false;
  for (let j=0;j<day.length;j++){
    if (j===i || !placed[j] || placed[j].kind==='regional' || regionalTier(km[j])>=3) continue;
    any=true;
    const direct=swapBlock(day, i, j, placed, km, ctx);
    if (!direct.length){
      const rank=placed[j].kind==='top'?1:0;
      const tier=regionalTier(km[j]);
      if (!best || rank<best.rank || (rank===best.rank && tier<best.tier)) best={j:j, m:null, rank:rank, tier:tier};
      continue;
    }
    pushUniq(blocked, direct);
    if (placed[j].kind!=='top') continue;
    let mid=-1, midV=-1;
    for (let m=0;m<day.length;m++){
      if (m===i || m===j || !placed[m] || placed[m].kind==='regional' || placed[m].kind==='top') continue;
      const reasons=[];
      pushUniq(reasons, leaveReasons([day[j].h, day[j].a], placed[j], ctx, 'Topspiel-Mindestzahl'));
      pushUniq(reasons, leaveReasons([day[m].h, day[m].a], placed[m], ctx, 'Mindestanzahl Uhrzeit'));
      pushUniq(reasons, topGainReasons([day[m].h, day[m].a], ctx));
      pushUniq(reasons, leaveReasons([day[i].h, day[i].a], placed[i], ctx, 'Mindestanzahl Uhrzeit'));
      if (!reasons.length && ctx.matches){
        const trial=placed.slice();
        const slotR=trial[i], slotJ=trial[j], slotM=trial[m];
        trial[j]=slotR; trial[i]=slotM; trial[m]=slotJ;
        const fail=shapeOf(day, trial, ctx, [day[m].h, day[m].a]);
        if (fail) reasons.push(fail);
      }
      if (reasons.length){ pushUniq(blocked, reasons); continue; }
      const worth=values?values[m]:0;
      if (mid>=0 && worth<=midV) continue;
      mid=m; midV=worth;
    }
    if (mid>=0 && (!best || best.rank>2)) best={j:j, m:mid, rank:2, tier:regionalTier(km[j])};
  }
  if (best) return best;
  return {j:null, reasons:any?blocked:null, none:!any};
}
function applyFar(placed, i, plan){
  const top=placed[plan.j]&&placed[plan.j].kind==='top';
  if (plan.m==null){
    const tmp=placed[i]; placed[i]=placed[plan.j]; placed[plan.j]=tmp;
  } else {
    const slotR=placed[i], slotJ=placed[plan.j], slotM=placed[plan.m];
    placed[plan.j]=slotR;
    placed[i]=slotM;
    placed[plan.m]=slotJ;
  }
  return top?1:0;
}
function settleRegional(day, placed, values, km, ctx){
  const tops=[];
  function clearFar(){
    for (let pass=0; pass<16; pass++){
      let moved=false;
      for (let i=0;i<day.length;i++){
        if (!placed[i] || placed[i].kind!=='regional' || regionalTier(km[i])<3) continue;
        const plan=farPlan(day, i, placed, km, values, ctx);
        if (plan.j==null) continue;
        if (placed[plan.j] && placed[plan.j].kind==='top') tops.push(plan.j);
        applyFar(placed, i, plan);
        moved=true;
      }
      if (!moved) break;
    }
  }
  function fillShort(){
    for (let pass=0; pass<16; pass++){
      let moved=false;
      for (let i=0;i<day.length;i++){
        if (!placed[i] || placed[i].kind!=='regional') continue;
        let best=-1, bestTier=regionalTier(km[i]);
        for (let j=0;j<day.length;j++){
          if (j===i || !placed[j] || placed[j].kind==='regional' || placed[j].kind==='top') continue;
          const tier=regionalTier(km[j]);
          if (tier>bestTier) continue;
          if (tier===bestTier){
            if (!ctx.final || placed[i].time==='13:30') continue;
            if (!(knownKm(km[j]) && knownKm(km[i]) && km[j]<km[i])) continue;
          }
          if (swapBlock(day, i, j, placed, km, ctx).length) continue;
          best=j; bestTier=tier;
        }
        if (best>=0){
          const tmp=placed[i]; placed[i]=placed[best]; placed[best]=tmp;
          moved=true;
        }
      }
      if (!moved) break;
    }
  }
  clearFar();
  fillShort();
  for (let pass=0; pass<12; pass++){
    let moved=false;
    for (let i=0;i<day.length;i++){
      if (!placed[i] || placed[i].kind!=='top') continue;
      for (let j=0;j<day.length;j++){
        if (j===i || !placed[j] || placed[j].kind==='top') continue;
        if (!(values[j]>values[i]+0.2)) continue;
        if (placed[j].kind==='regional' && (regionalTier(km[i])===3 || km[i]>km[j])) continue;
        const openCtx={};
        Object.keys(ctx).forEach(function(k){ openCtx[k]=ctx[k]; });
        openCtx.banked=ctx.md===1 && !ctx.final ? false : true;
        if (swapBlock(day, j, i, placed, km, openCtx).length) continue;
        const tmp=placed[i]; placed[i]=placed[j]; placed[j]=tmp;
        moved=true;
        break;
      }
    }
    if (!moved) break;
  }
  fillShort();
  clearFar();
  fillShort();
  return tops;
}
function polishDay(day, placed, values, km, ctx){
  const seen={};
  for (let pass=0; pass<24; pass++){
    const sig=placed.map(function(s){ return s?timeKey(s)+';'+(s.kind||''):''; }).join(',');
    if (seen[sig]) break;
    seen[sig]=1;
    let moved=false;
    for (let i=0;i<day.length;i++){
      if (!placed[i] || placed[i].kind!=='top') continue;
      for (let j=0;j<day.length;j++){
        if (j===i || !placed[j]) continue;
        const before=(placed[i].kind==='top'?values[i]:0)+(placed[j].kind==='top'?values[j]:0);
        const after=(placed[j].kind==='top'?values[i]:0)+(placed[i].kind==='top'?values[j]:0);
        const nBefore=topNeedOf(day[i], placed[i], ctx.counts)+topNeedOf(day[j], placed[j], ctx.counts);
        const nAfter=topNeedOf(day[i], placed[j], ctx.counts)+topNeedOf(day[j], placed[i], ctx.counts);
        if (!preferSwap(after-before, nBefore, nAfter)) continue;
        if (holdsMinimum(day[i], placed[i], ctx.counts) && !holdsMinimum(day[j], placed[i], ctx.counts)) continue;
        if (placed[j].kind==='top' && holdsMinimum(day[j], placed[j], ctx.counts) && !holdsMinimum(day[i], placed[j], ctx.counts)) continue;
        if (!regionalKeep(placed[j], km[i], km[j])) continue;
        if (!regionalKeep(placed[i], km[j], km[i])) continue;
        let ok=true;
        [day[i].h, day[i].a].forEach(function(id){
          if (!lossOk(id, placed[i], placed[j], ctx.counts, ctx.regularLeft, ctx.quota, ctx.closeKey, ctx.closeLeft)) ok=false;
          if (!gainTopOk(id, placed[i], placed[j], ctx.blockTop, ctx.topRun)) ok=false;
        });
        [day[j].h, day[j].a].forEach(function(id){
          if (!lossOk(id, placed[j], placed[i], ctx.counts, ctx.regularLeft, ctx.quota, ctx.closeKey, ctx.closeLeft)) ok=false;
          if (!gainTopOk(id, placed[j], placed[i], ctx.blockTop, ctx.topRun)) ok=false;
        });
        if (!ok) continue;
        const tmp=placed[i]; placed[i]=placed[j]; placed[j]=tmp;
        moved=true;
      }
    }
    if (!moved) break;
  }
}
function holdsMinimum(m, slot, counts){
  if (!m || !slot || slot.kind!=='top') return false;
  const k=timeKey(slot);
  let yes=false;
  [m.h, m.a].forEach(function(id){
    const have=counts[id]?(counts[id].by[k]||0):0;
    if (have<2) yes=true;
  });
  return yes;
}
function topSurplus(m, lose, gain, counts){
  if (!lose || !m) return true;
  const lk=timeKey(lose), gk=gain?timeKey(gain):'';
  if (lk===gk || lose.kind!=='top') return true;
  let ok=true;
  [m.h, m.a].forEach(function(id){
    const have=counts[id]?(counts[id].by[lk]||0):0;
    if (have-1<2) ok=false;
  });
  return ok;
}
function canDropScheduled(id, slot, counts, futureRegular, quota, closeKey, closeLeft){
  const cnt=counts[id];
  if (!cnt || !slot) return true;
  const k=timeKey(slot);
  const ahead=k===closeKey?closeLeft:0;
  if ((cnt.by[k]||0)-1+ahead+futureRegular<2) return false;
  if (slot.kind==='konferenz' && (cnt.conf||0)-1+closeLeft<quota) return false;
  return true;
}
function shiftCount(counts, id, from, to){
  const c=counts[id];
  if (!c || !from || !to) return;
  const fk=timeKey(from), tk=timeKey(to);
  if (fk!==tk){
    c.by[fk]=(c.by[fk]||0)-1;
    c.by[tk]=(c.by[tk]||0)+1;
  }
  if (from.kind==='konferenz' && to.kind!=='konferenz') c.conf--;
  else if (from.kind!=='konferenz' && to.kind==='konferenz') c.conf++;
  if (from.kind==='regional' && to.kind!=='regional') c.regional--;
  else if (from.kind!=='regional' && to.kind==='regional') c.regional++;
}
function noteSlotMove(m, prev){
  if (!m.term) return;
  const now=termCode(m.when);
  const before=termCode(prev);
  if (!m.term.was){ if (before!==now) m.term.was=before; }
  else if (m.term.was===now) m.term.was='';
  m.term.slot=now;
}
function improveBlockTops(matches, teams, lid, block, total, anchor, counts){
  const futureRegular=Math.max(0, (total-2)-block[1]);
  const closeLeft=block[1]>=total?0:2;
  const closeKey=timeKey(closingSlot(lid));
  const quota=confQuota(total);
  const days=[];
  for (let md=block[0]; md<=block[1]; md++){
    if (isClosingMd(total, md)) continue;
    const day=matches.filter(function(m){ return m.md===md && m.when; });
    if (day.length) days.push(day);
  }
  if (!days.length) return;
  const seen={};
  for (let pass=0; pass<8; pass++){
    let best=null;
    for (let ai=0; ai<days.length; ai++){
      for (let bi=ai; bi<days.length; bi++){
        if (ai!==bi) continue;
        const dayA=days[ai], dayB=days[bi];
        for (let i=0;i<dayA.length;i++){
          for (let j=0;j<dayB.length;j++){
            if (ai===bi && j<=i) continue;
            const A=dayA[i], B=dayB[j];
            if (!A.when||!B.when||!A.term||!B.term) continue;
            if (A.when.kind!=='top' && B.when.kind!=='top') continue;
            const va=A.term.total||0, vb=B.term.total||0;
            const before=(A.when.kind==='top'?va:0)+(B.when.kind==='top'?vb:0);
            const after=(B.when.kind==='top'?va:0)+(A.when.kind==='top'?vb:0);
            const nBefore=topNeedOf(A, A.when, counts)+topNeedOf(B, B.when, counts);
            const nAfter=topNeedOf(A, B.when, counts)+topNeedOf(B, A.when, counts);
            const dWorth=after-before;
            if (dWorth<-0.2) continue;
            if (!preferSwap(dWorth, nBefore, nAfter)) continue;
            if (!topSurplus(A, A.when, B.when, counts) || !topSurplus(B, B.when, A.when, counts)) continue;
            const score=(after-before)*1000+(nAfter-nBefore);
            if (best && score<=best.score) continue;
            let ok=true;
            [A.h, A.a].forEach(function(id){ if (!canDropScheduled(id, A.when, counts, futureRegular, quota, closeKey, closeLeft)) ok=false; });
            [B.h, B.a].forEach(function(id){ if (!canDropScheduled(id, B.when, counts, futureRegular, quota, closeKey, closeLeft)) ok=false; });
            if (!ok) continue;
            const kmA=dayA.map(function(m){ return kmBetween(m.h, m.a); });
            const kmB=dayA===dayB?kmA:dayB.map(function(m){ return kmBetween(m.h, m.a); });
            if (!regionalKeep(B.when, kmA[i], kmB[j])) continue;
            if (!regionalKeep(A.when, kmB[j], kmA[i])) continue;
            const wa=A.when, wb=B.when;
            A.when=wb; B.when=wa;
            let shape=true;
            const ids={};
            [A.h, A.a, B.h, B.a].forEach(function(id){ ids[id]=1; });
            Object.keys(ids).forEach(function(id){ if (shape && !clubTopShapeOk(matches, id, total)) shape=false; });
            A.when=wa; B.when=wb;
            if (!shape) continue;
            best={A:A, B:B, score:score};
          }
        }
      }
    }
    if (!best) break;
    const sig=best.A.md+'|'+best.A.h+'|'+best.B.md+'|'+best.B.h+'|'+timeKey(best.A.when)+'|'+timeKey(best.B.when);
    if (seen[sig]) break;
    seen[sig]=1;
    const A=best.A, B=best.B;
    const wa={dow:A.when.dow, time:A.when.time, kind:A.when.kind||''};
    const wb={dow:B.when.dow, time:B.when.time, kind:B.when.kind||''};
    [A.h, A.a].forEach(function(id){ shiftCount(counts, id, A.when, B.when); });
    [B.h, B.a].forEach(function(id){ shiftCount(counts, id, B.when, A.when); });
    stampWhen(A, wb, total, false, anchor);
    stampWhen(B, wa, total, false, anchor);
    noteSlotMove(A, wa);
    noteSlotMove(B, wb);
  }
}
function runBefore(matches, id, md){
  let run=0;
  for (let d=md-1; d>=1; d--){
    let hit=null;
    for (let i=0;i<matches.length;i++){
      const m=matches[i];
      if (m.md===d && (m.h===id||m.a===id)){ hit=m; break; }
    }
    if (!hit || !hit.when || hit.when.kind!=='top') break;
    run++;
  }
  return run;
}
function scheduleBlock(season, lid, block){
  const pack=season.leagues[lid];
  const matches=pack&&pack.matches||[];
  const teams=pack&&pack.teams||[];
  const total=maxMd(matches);
  const slots=slotsFor(lid);
  const close=closingSlot(lid);
  const closeKey=timeKey(close);
  const level=L[lid]?L[lid].level:9;
  const quota=confQuota(total);
  const cp=termCheckpoints(total);
  const topKeys=topKeysOf(lid);
  if (pack && !pack.scale) pack.scale=ansehenScale(teams);
  const snap=termSnap(season, lid, block[0]);
  const anchor=seasonFriday(season&&season.name);
  const worthCache={};
  matches.forEach(function(m){ if (m.md>=block[0] && m.md<=block[1]){ m.when=null; m.term=null; } });
  const counts=kickTally(matches, teams);
  const blockTop={};
  const topRun={};
  teams.forEach(function(id){ blockTop[id]=0; topRun[id]=runBefore(matches, id, block[0]); });
  for (let md=block[0]; md<=block[1]; md++){
    const day=matches.filter(function(m){ return m.md===md; });
    if (!day.length) continue;
    if (isClosingMd(total, md)){
      day.forEach(function(m){
        stampWhen(m, close, total, true, anchor);
        termPin(m, 'schluss', termValue(m.h, m.a, snap, md-1), close, null, true);
        [m.h, m.a].forEach(function(id){ topRun[id]=0; if (counts[id]) bumpKick(counts[id], m.when); });
      });
      continue;
    }
    const use=slots.slice();
    if (use.length!==day.length) continue;
    const regularLeft=(total-2)-md+1;
    const closeLeft=2;
    let regSum=0;
    teams.forEach(function(id){ regSum+=counts[id].regional; });
    const regAvg=teams.length?regSum/teams.length:0;
    const km=day.map(function(m){ return kmBetween(m.h, m.a); });
    const values=day.map(function(m){ return cachedWorth(snap, m, worthCache); });
    const scarce=scarceMap(matches, teams, snap, total, md, counts, worthCache, topKeys);
    const cost=day.map(function(m, i){
      return use.map(function(s){
        return slotCostParts(m, s, {counts:counts, closeKey:closeKey, closeLeft:closeLeft, regularLeft:regularLeft, quota:quota, level:level, regAvg:regAvg, kmDay:km, lid:lid, worth:values[i], km:km[i], blockTop:blockTop, topRun:topRun, md:md, total:total, c1:cp.c1, c2:cp.c2, scarce:scarce}).cost;
      });
    });
    const assign=hungarian(cost);
    const placed=assign.map(function(col){ return use[col]; });
    const firstCol=assign.slice();
    const first=placed.slice();
    const dayCtx={counts:counts, closeKey:closeKey, closeLeft:closeLeft, regularLeft:regularLeft, quota:quota, lid:lid, blockTop:blockTop, topRun:topRun, md:md, total:total, matches:matches, banked:true};
    polishDay(day, placed, values, km, dayCtx);
    coverDay(day, placed, values, km, dayCtx);
    if (block[0]===1 && md===block[0]) pack.regionalTopSwaps=0;
    const farTops=settleRegional(day, placed, values, km, dayCtx);
    rememberTopSwaps(pack, day, farTops);
    const ctxBase={counts:counts, closeKey:closeKey, closeLeft:closeLeft, regularLeft:regularLeft, quota:quota, level:level, regAvg:regAvg, kmDay:km, lid:lid, blockTop:blockTop, topRun:topRun, md:md, c1:cp.c1, c2:cp.c2, scarce:scarce};
    day.forEach(function(m, i){
      const s=placed[i];
      if (!s) return;
      stampWhen(m, s, total, false, anchor);
      const value=termValue(m.h, m.a, snap, md-1);
      const detail=slotCostParts(m, first[i], {counts:ctxBase.counts, closeKey:ctxBase.closeKey, closeLeft:ctxBase.closeLeft, regularLeft:ctxBase.regularLeft, quota:ctxBase.quota, level:ctxBase.level, regAvg:ctxBase.regAvg, kmDay:ctxBase.kmDay, lid:ctxBase.lid, worth:values[i], km:km[i], blockTop:blockTop, topRun:topRun, md:md, total:total, c1:cp.c1, c2:cp.c2, scarce:scarce});
      termPin(m, 'kosten', value, s, first[i], detail.cost===cost[i][firstCol[i]]);
      const top=s.kind==='top';
      [m.h, m.a].forEach(function(id){
        if (top){ topRun[id]=(topRun[id]||0)+1; blockTop[id]=(blockTop[id]||0)+1; }
        else topRun[id]=0;
        if (counts[id]) bumpKick(counts[id], m.when);
      });
    });
  }
  improveBlockTops(matches, teams, lid, block, total, anchor, counts);
  if (block[1]>=total){
    repairKickoffs(matches, teams, lid, anchor);
    for (let pass=0; pass<4; pass++) resettleDistance(matches, teams, lid, anchor, pack);
    finishSupply(matches, teams, lid, anchor);
  }
}
function rememberTopSwaps(pack, day, indexes){
  if (!pack || !pack.regionalTopSet){ if (pack) pack.regionalTopSet={}; }
  (indexes||[]).forEach(function(i){
    const m=day[i];
    if (!m) return;
    pack.regionalTopSet[m.md+'|'+m.h+'|'+m.a]=1;
  });
  pack.regionalTopSwaps=Object.keys(pack.regionalTopSet).length;
}
function pruneTopSwaps(pack, matches){
  const keep={};
  Object.keys(pack.regionalTopSet||{}).forEach(function(k){
    const p=k.split('|');
    const m=(matches||[]).filter(function(x){ return String(x.md)===p[0] && x.h===p[1] && x.a===p[2]; })[0];
    if (m && m.when && m.when.kind!=='top') keep[k]=1;
  });
  pack.regionalTopSet=keep;
  pack.regionalTopSwaps=Object.keys(keep).length;
}
function resettleDistance(matches, teams, lid, anchor, pack){
  pruneTopSwaps(pack, matches);
  const total=maxMd(matches);
  const counts=kickTally(matches, teams);
  const blockTop={};
  const topRun={};
  teams.forEach(function(id){ blockTop[id]=0; topRun[id]=0; });
  const blocks=termBlocks(total);
  const quota=confQuota(total);
  const closeKey=timeKey(closingSlot(lid));
  for (let md=1; md<=total; md++){
    if (isClosingMd(total, md)){
      matches.forEach(function(m){
        if (m.md!==md || !m.when) return;
        [m.h, m.a].forEach(function(id){ topRun[id]=0; });
      });
      continue;
    }
    const block=blocks.filter(function(b){ return md>=b[0] && md<=b[1]; })[0];
    if (block && md===block[0]) teams.forEach(function(id){ blockTop[id]=0; });
    const day=matches.filter(function(m){ return m.md===md && m.when; });
    if (!day.length) continue;
    const placed=day.map(function(m){ return {dow:m.when.dow, time:m.when.time, kind:m.when.kind||''}; });
    const km=day.map(function(m){ return kmBetween(m.h, m.a); });
    const values=day.map(function(m){ return m.term&&m.term.total||0; });
    const ctx={counts:counts, regularLeft:(total-2)-md+1, quota:quota, closeKey:closeKey, closeLeft:2, blockTop:blockTop, topRun:topRun, final:true, matches:matches, total:total, md:md};
    const farTops=settleRegional(day, placed, values, km, ctx);
    rememberTopSwaps(pack, day, farTops);
    day.forEach(function(m, i){
      const s=placed[i];
      if (!s) return;
      if (termCode(s)!==termCode(m.when)){
        const prev={dow:m.when.dow, time:m.when.time, kind:m.when.kind||''};
        [m.h, m.a].forEach(function(id){ shiftCount(counts, id, m.when, s); });
        stampWhen(m, s, total, false, anchor);
        noteSlotMove(m, prev);
      }
    });
    day.forEach(function(m){
      const top=m.when.kind==='top';
      [m.h, m.a].forEach(function(id){
        if (top){ topRun[id]=(topRun[id]||0)+1; blockTop[id]=(blockTop[id]||0)+1; }
        else topRun[id]=0;
      });
    });
  }
  pruneTopSwaps(pack, matches);
}
function scheduledMax(matches){
  return (matches||[]).reduce(function(n,m){ return m.when?Math.max(n, m.md||0):n; }, 0);
}
function scheduleFirst(lid){
  const season=cur();
  const pack=season.leagues[lid];
  if (!pack||scheduledMax(pack.matches)) return;
  scheduleBlock(season, lid, termBlocks(maxMd(pack.matches))[0]);
}
function maybeAdvance(season, lid){
  const matches=season.leagues[lid]&&season.leagues[lid].matches;
  if (!matches) return;
  const blocks=termBlocks(maxMd(matches));
  const doneUpto=scheduledMax(matches);
  if (!doneUpto) return;
  const current=blocks.filter(function(b){ return b[1]<=doneUpto; }).pop();
  if (!current||current[1]!==doneUpto) return;
  const ready=matches.filter(function(m){ return m.md>=current[0]&&m.md<=current[1]; }).every(function(m){ return m.hg!=null&&m.ag!=null; });
  if (!ready) return;
  const next=blocks[blocks.indexOf(current)+1];
  if (next) scheduleBlock(season, lid, next);
}
function pickMatchday(matches, prefer){
  const days=maxMd(matches);
  function has(md){
    return matches.some(function(m){ return m.md===md && m.hg==null && m.ag==null; });
  }
  const from=prefer>0?prefer:1;
  if (from<=days && has(from)) return from;
  for (let md=from+1; md<=days; md++) if (has(md)) return md;
  for (let md=1; md<from; md++) if (has(md)) return md;
  return 0;
}
function ensureMatchdayScheduled(season, lid, md){
  const pack=season.leagues[lid];
  const matches=pack&&pack.matches||[];
  if (!matches.some(function(m){ return m.md===md && !m.when; })) return;
  const blocks=termBlocks(maxMd(matches));
  const target=blocks.filter(function(b){ return md>=b[0] && md<=b[1]; })[0];
  if (!target) return;
  blocks.forEach(function(b){
    if (b[0]>target[0]) return;
    if (matches.some(function(m){ return m.md>=b[0] && m.md<=b[1] && !m.when; })) scheduleBlock(season, lid, b);
  });
}
function simulateMatchday(lid){
  if (!liveHere() || !L[lid]) return;
  const season=cur();
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return;
  const matches=materializeLeague(pack);
  const md=pickMatchday(matches, view.md||1);
  if (!md) return;
  ensureMatchdayScheduled(season, lid, md);
  let played=false;
  matches.forEach(function(m){
    if (m.md!==md || m.hg!=null || m.ag!=null) return;
    const s=playMatch(m.h, m.a);
    m.hg=s.hg;
    m.ag=s.ag;
    played=true;
  });
  if (!played) return;
  view.md=md;
  if (!season.tables || typeof season.tables!=='object') season.tables={};
  season.tables[lid]=tableOf(pack.teams, playedMatches(matches));
  maybeAdvance(season, lid);
  if (season.status==='done') reviseDone(season);
  else noteChange();
}
function simulateCurrent(){
  const season=cur();
  if (season.status==='done') return;
  season.tables={};
  PY.forEach(function(l){
    let matches=season.leagues[l.id].matches;
    if (!matches||!matches.length||!matches[0].md) matches=leagueFixtures(season.leagues[l.id].teams);
    const blocks=termBlocks(maxMd(matches));
    blocks.forEach(function(block){
      scheduleBlock(season, l.id, block);
      matches.forEach(function(m){
        if (m.md<block[0]||m.md>block[1]) return;
        const s=playMatch(m.h, m.a);
        m.hg=s.hg; m.ag=s.ag;
      });
    });
    season.leagues[l.id].matches=matches;
    season.tables[l.id]=tableOf(season.leagues[l.id].teams, matches);
  });
  (season.unter||[]).forEach(function(u){
    const sim=simLeague(u.teams);
    u.table=sim.table;
    u.matches=sim.matches;
  });
  buildCups(season);
  if (!season.relegation || typeof season.relegation!=='object') season.relegation={};
  ['L4NO','L4SW'].forEach(function(id){ ensureTie(season, id, true); });
  if (relegationPending(season)) return;
  season.status='done';
  foldSeason(season);
  publishAnsehen();
  sealSeason(season);
  noteChange();
}
function kernCup(cup){
  if (!cup) return null;
  const rounds=(cup.rounds||[]).map(function(r){
    return {name:r.name, drawn:true, matches:(r.played||[]).map(function(m){
      const draw=m.hg===m.ag;
      return {h:m.h, a:m.a, hg:m.hg, ag:m.ag, peh:draw?(m.ph!=null?m.ph:(m.winner===m.h?1:0)):null, pea:draw?(m.pa!=null?m.pa:(m.winner===m.a?1:0)):null};
    })};
  });
  const entrants=[];
  if (cup.entrants&&cup.entrants.length) cup.entrants.forEach(function(id){ if (id&&entrants.indexOf(id)<0) entrants.push(id); });
  else rounds.forEach(function(r){ r.matches.forEach(function(m){ if (entrants.indexOf(m.h)<0) entrants.push(m.h); if (entrants.indexOf(m.a)<0) entrants.push(m.a); }); });
  return {rounds:rounds, entrants:entrants, roundNames:rounds.map(function(r){ return r.name; })};
}
function cupRuns(season, comp, cup, bl){
  const order=['Vorrunde','Runde der 128','Runde der 64','Runde der 32','1. Runde','2. Runde','Achtelfinale','Viertelfinale','Halbfinale','Finale'];
  const best={};
  (cup.rounds||[]).forEach(function(round){
    (round.played||[]).forEach(function(m){
      [m.h, m.a].forEach(function(id){
        if (!id) return;
        const prev=best[id];
        if (!prev || order.indexOf(round.name)>order.indexOf(prev)) best[id]=round.name;
      });
    });
  });
  return Object.keys(best).map(function(id){
    return {season:season.name, id:id, comp:comp, bl:bl||'', round:best[id], won:id===cup.winner};
  });
}
let pubCache=[];
function publishOne(season){
  if (!season || season.status!=='done') return {pack:{name:season?season.name:'', status:'running', leagues:{}, cups:{}}, chronicle:[], runs:[]};
  const leagues={}, downOf={}, upOf={}, tables={};
  const chronicle=[], runs=[];
  const plan=transition(season);
  PY.forEach(function(l){
    const pack=season.leagues&&season.leagues[l.id];
    if (!pack||!pack.teams) return;
    const rows=((season.tables&&season.tables[l.id])||[]).map(function(r){ return {id:r.id, pl:r.pl}; });
    leagues[l.id]={teams:pack.teams.slice(), tables:{all:rows}};
    tables[l.id]=rows;
    downOf[l.id]=downCount(season, l.id);
    upOf[l.id]=l.share?promoShare(season, l.id):(l.up||0);
    rows.forEach(function(r){ chronicle.push({season:season.name, id:r.id, liga:l.name, ebene:l.level, n:rows.length, pl:r.pl, pts:0}); });
  });
  const moves=plan.moves.filter(function(m){ return m.type==='auf' && !m.unter; });
  const picks={};
  plan.moves.forEach(function(m){ if (m.unter) (picks[m.to]||(picks[m.to]=[])).push(m.id); });
  if (season.cups&&season.cups.dfb) cupRuns(season, 'dfb', season.cups.dfb, '').forEach(function(r){ runs.push(r); });
  const land={};
  Object.keys((season.cups&&season.cups.land)||{}).forEach(function(bl){
    land[bl]=kernCup(season.cups.land[bl]);
    cupRuns(season, 'land', season.cups.land[bl], bl).forEach(function(r){ runs.push(r); });
  });
  return {pack:{name:season.name, status:'done', leagues:leagues, cups:{dfb:kernCup(season.cups&&season.cups.dfb), land:land}, endData:{tables:tables, downOf:downOf, upOf:upOf, moves:moves, picks:picks}}, chronicle:chronicle, runs:runs};
}
function publishAnsehen(){
  const kern=window.FR_AN;
  const snap=kern.snapshotRaw?kern.snapshotRaw():null;
  const seasons=[], chronicle=[], runs=[], next=[];
  (S.seasons||[]).forEach(function(season, i){
    const prev=pubCache[i];
    let one;
    if (prev && prev.name===season.name && prev.status==='done' && season.status==='done') one=prev.one;
    else one=publishOne(season);
    seasons.push(one.pack);
    one.chronicle.forEach(function(c){ chronicle.push(c); });
    one.runs.forEach(function(r){ runs.push(r); });
    next.push({name:season.name, status:season.status, one:one});
  });
  pubCache=next;
  kern.S.seasons=seasons;
  kern.S.view=S.view;
  kern.S.chronicle=chronicle;
  kern.S.pokalRuns=runs;
  kern.touch();
  if (snap && kern.restoreRaw) kern.restoreRaw(snap, null);
}
function absorbUnter(list){
  function ensureAmateur(bl, parent){
    let row=list.filter(function(u){ return u.id==='AM:'+bl; })[0];
    if (!row){
      row={id:'AM:'+bl, name:'Amateurliga '+bl, level:7, parent:parent||'', teams:[]};
      list.push(row);
    }
    return row;
  }
  function moveTo(src, dest){
    if (!dest||dest===src||!src.teams.length) return false;
    const id=src.teams[0];
    if (dest.teams.indexOf(id)<0) dest.teams.push(id);
    src.teams=[];
    return true;
  }
  let guard=0;
  while (guard++<list.length+8){
    const small=list.filter(function(u){ return u.teams.length===1; });
    if (!small.length) break;
    let moved=false;
    small.forEach(function(u){
      if (u.teams.length!==1) return;
      const id=u.teams[0];
      const bl=TEAMS[id]&&TEAMS[id].bl;
      const rg=regionOf(id)||u.parent;
      let dest=null;
      if (bl && u.id!=='AM:'+bl) dest=ensureAmateur(bl, rg);
      if (!dest||dest===u){
        const others=list.filter(function(x){
          return x!==u && x.teams.some(function(tid){ return TEAMS[tid]&&TEAMS[tid].bl===bl; });
        });
        const higher=others.filter(function(x){ return x.level<u.level; }).sort(function(a,b){ return b.level-a.level; });
        dest=higher[0]||others[0]||null;
      }
      if (!dest||dest===u){
        const kin=list.filter(function(x){ return x!==u && x.parent===u.parent && x.teams.length; });
        kin.sort(function(a,b){ return a.level-b.level||b.teams.length-a.teams.length; });
        dest=kin[0]||null;
      }
      if (moveTo(u, dest)) moved=true;
    });
    if (!moved) break;
  }
  list.filter(function(u){ return u.teams.length===1; }).forEach(function(u){
    if (u.teams.length!==1) return;
    const id=u.teams[0];
    const rg=regionOf(id)||u.parent;
    const mate=list.filter(function(x){ return x!==u && x.teams.length===1 && (regionOf(x.teams[0])||x.parent)===rg; })[0];
    if (mate){ u.teams.push(mate.teams[0]); mate.teams=[]; return; }
    const kin=list.filter(function(x){ return x!==u && x.parent===rg && x.teams.length>=2; });
    kin.sort(function(a,b){ return b.teams.length-a.teams.length; });
    moveTo(u, kin[0]);
  });
  return list.filter(function(u){ return u.teams.length>=2; });
}
function applyTransition(){
  const season=cur();
  if (season.status!=='done' || relegationPending(season)) return;
  const plan=transition(season);
  const unter=absorbUnter((season.unter||[]).map(function(u){
    return {id:u.id, name:u.name, level:u.level, parent:u.parent, teams:(plan.unterTeams[u.id]||[]).slice()};
  }));
  const leagues={};
  PY.forEach(function(l){ leagues[l.id]=plan.next[l.id].slice(); });
  S.seasons.push(freshSeason(nextName(season.name), leagues, unter));
  S.view=S.seasons.length-1;
  publishAnsehen();
  noteChange();
}

const view={mode:'BL', sub:0, club:null, md:1, sheet:'all', vi:null, tab:'info', seen:null, anClub:null, anGuide:'1', clubTab:'ueb', opp:null};
function parseHash(){
  const h=(location.hash||'').replace(/^#/,'');
  const info=h.match(/^i(?:\/([A-Za-z0-9]+)(?:\/(info|hist|stat|ueb|vgl|rek|arch))?)?$/);
  if (info){
    view.mode='VI'; view.vi=info[1]||null; view.club=null;
    const tab=info[2]||'ueb';
    view.tab=(tab==='info'||tab==='hist'||tab==='stat')?'ueb':tab;
    return;
  }
  view.vi=null;
  const club=h.match(/^v\/([A-Za-z0-9]+)(?:\/(ueb|titel|vgl|rek|an))?(?:\/([A-Za-z0-9]+))?$/);
  if (club){
    view.club=club[1];
    view.clubTab=club[2]||'ueb';
    const opp=club[3];
    view.opp=opp&&opp!==club[1]&&TEAMS[opp]&&!hidden(TEAMS[opp])?opp:null;
    return;
  }
  view.club=null;
  view.opp=null;
  const an=h.match(/^m\/AN(?:\/(liste|wertung))?(?:\/([A-Za-z0-9]+))?$/);
  if (an){
    view.mode='AN'; view.sub=0; view.sheet=an[1]==='wertung'?'wertung':'liste';
    view.anClub=an[2]&&TEAMS[an[2]]&&!hidden(TEAMS[an[2]])?an[2]:null;
    return;
  }
  view.anClub=null;
  const m=h.match(/^m\/([^/]+)(?:\/(\d+))?(?:\/(hin|heim|ewig|karte|rekorde|sieger|wechsel|termin|relegation))?$/);
  if (m){ view.mode=m[1]; view.sub=+m[2]||0; view.sheet=m[3]||'all'; }
}
function go(hash){ if (location.hash===hash) render(); else location.hash=hash; }
function sheetTail(){
  const s=view.sheet;
  return (s && /^(hin|heim|ewig|karte|rekorde|sieger|wechsel|termin|relegation)$/.test(s))?'/'+s:'';
}
function shown(){
  const list=S.seasons||[];
  if (view.seen==null || view.seen<0 || view.seen>=list.length) return cur();
  return list[view.seen]||cur();
}
function liveHere(){ return shown()===cur(); }
function seasonsThrough(){
  const list=S.seasons||[];
  const i=list.indexOf(shown());
  return i<0?list.slice():list.slice(0, i+1);
}
function seasonSelectHTML(){
  const list=S.seasons||[];
  const here=list.indexOf(shown());
  const opts=list.map(function(s,i){
    return '<option value="'+i+'"'+(i===here?' selected':'')+'>'+esc(expandSeason(s.name))+'</option>';
  }).join('');
  return '<label class="season-label">Saison <select id="seasonSelect" aria-label="Saison">'+opts+'</select></label>';
}
function zone(lid, pl, n, season){
  const lg=L[lid];
  if (!lg) return '';
  if (!season) season=shown();
  if (lid==='BL'){
    if (pl>n-3) return 'ab';
    if (pl===1) return 'meister';
    if (pl<=4) return 'cl';
    if (pl<=6) return 'el';
    if (pl===7) return 'ecl';
    return '';
  }
  if (!lg.flex){
    if (lg.up && pl<=lg.up) return 'auf';
    if (lg.down && pl>n-lg.down) return 'ab';
    return '';
  }
  // Feste Plätze bleiben voll. Ein Zusatzplatz wird voll, sobald die Zahl ihn nicht mehr kippen kann.
  // Ein ungerader Rest ist keine direkte Farbe, sondern die Relegation der beiden Zweitplatzierten.
  let upMin=lg.up||0, upMax=lg.up||0;
  if (lg.share){
    const up=upSure(season, lid);
    upMin=Math.min(up.now, up.sure);
    upMax=Math.max(upMin, up.now);
  }
  if (pl<=upMin) return 'auf';
  if (pl<=upMax) return 'auf-extra';
  if (lg.share){
    const po=playoffMark(season, lid);
    if (po.rank && pl===po.rank) return po.solid?'rel':'rel-open';
  }
  const d=downSure(season, lid);
  const dSolid=Math.min(d.now, d.sure), dReach=Math.max(dSolid, d.now);
  if (pl>n-dSolid) return 'ab';
  if (pl>n-dReach) return 'ab-extra';
  return '';
}
function legend(lid){
  const bits=[];
  const sw=function(z, t){ return '<span><i class="sw-'+z+'"></i>'+t+'</span>'; };
  if (lid==='BL'){
    bits.push(sw('meister','Meister'), sw('cl','Champions League'), sw('el','Europa League'), sw('ecl','Conference League'), sw('ab','Abstieg'));
  } else if (L[lid] && L[lid].flex){
    bits.push(sw('auf', 'Aufstieg'));
    if (L[lid].share) bits.push(sw('auf-extra', 'Zusatzaufstieg'));
    if (L[lid].share) bits.push('<span><i class="sw-rel-open"></i><i class="sw-rel"></i>Relegation</span>');
    bits.push(sw('ab', 'Abstieg'));
    bits.push(sw('ab-extra', 'Zusatzabstieg'));
  } else if (L[lid]){
    bits.push(sw('auf', 'Aufstieg'), sw('ab', 'Abstieg'));
  }
  return '<div class="legend">'+bits.join('')+'</div>';
}
function currentLid(){
  const item=NAV.find(function(n){ return n.id===view.mode; });
  if (item&&item.ids) return item.ids[view.sub]||item.ids[0];
  return L[view.mode]?view.mode:'';
}
function playedMatches(matches){
  return (matches||[]).filter(function(m){ return m.hg!=null&&m.ag!=null; });
}
function latestMd(matches){
  let n=0;
  playedMatches(matches).forEach(function(m){ if (m.md>n) n=m.md; });
  return n;
}
function placeMap(rows){
  const map={};
  (rows||[]).forEach(function(r){ map[r.id]=r.pl; });
  return map;
}
function trendHTML(id, pl, prev){
  if (!prev||prev[id]==null) return '<span class="trend-same">–</span>';
  const d=prev[id]-pl;
  if (d>0) return '<span class="trend-up">▲'+d+'</span>';
  if (d<0) return '<span class="trend-down">▼'+(-d)+'</span>';
  return '<span class="trend-same">–</span>';
}
function formHTML(id, matches){
  const list=playedMatches(matches).filter(function(m){ return m.h===id||m.a===id; }).sort(function(a,b){ return a.md-b.md; }).slice(-5);
  if (!list.length) return '<span class="trend-same">–</span>';
  return '<span class="form">'+list.map(function(m){
    const mine=m.h===id?m.hg:m.ag, opp=m.h===id?m.ag:m.hg;
    const k=mine>opp?'s':mine<opp?'n':'u';
    const t=k==='s'?'S':k==='n'?'N':'U';
    return '<i class="'+k+'">'+t+'</i>';
  }).join('')+'</span>';
}
function spieltagHTML(lid, matches){
  const days=matches.reduce(function(n,m){ return Math.max(n, m.md||0); }, 0)||1;
  if (view.md<1||view.md>days) view.md=1;
  const rows=matches.filter(function(m){ return m.md===view.md; });
  const line=function(m){
    const i=matches.indexOf(m);
    const ht=TEAMS[m.h], at=TEAMS[m.a];
    const score=m.hg==null||m.ag==null?'–:–':(m.hg+':'+m.ag);
    const half=maxMd(matches)/2;
    const leg=m.md>half?matches.filter(function(x){ return x.md<=half && x.h===m.a && x.a===m.h; })[0]:null;
    const hin=leg?'<span class="md-hin">'+(leg.hg==null||leg.ag==null?'–:–':(leg.hg+':'+leg.ag))+'</span>':'';
    const km=kmBetween(m.h, m.a);
    const dist='<span class="md-km" title="Luftlinie">'+(knownKm(km)?km+' km':'–')+'</span>';
    const side=function(id, team, home){
      return '<button type="button" class="club-link '+(home?'md-home':'md-away')+'" data-club="'+id+'"><span class="md-name">'+esc(showName(team.name))+'</span><span class="md-bl">'+esc(team.bl||'')+'</span></button>';
    };
    const crest=function(team){ return '<img loading="lazy" class="md-crest" src="'+esc(team.crest)+'" alt="" title="'+esc(showName(team.name))+'">'; };
    const bump=function(sideKey, dir, label){
      return '<button type="button" class="goal" data-goal="'+i+'" data-side="'+sideKey+'" data-dir="'+dir+'" aria-label="'+label+'">'+(dir>0?'+':'−')+'</button>';
    };
    const stack=function(sideKey, more, less){ return '<span class="goal-col">'+bump(sideKey,1,more)+bump(sideKey,-1,less)+'</span>'; };
    const result='<span class="md-stack">'+hin+'<span class="md-score">'+score+'</span>'+dist+'</span>';
    const mid=liveHere()
      ? stack('h','Heimtor mehr','Heimtor weniger')+'<span class="md-rule"></span>'+result+'<span class="md-rule"></span>'+stack('a','Gasttor mehr','Gasttor weniger')
      : '<span></span><span class="md-rule"></span>'+result+'<span class="md-rule"></span><span></span>';
    return '<div class="md-row" data-home="'+m.h+'" data-away="'+m.a+'"><div class="md-side md-left">'+side(m.h, ht, true)+crest(ht)+'</div><div class="md-mid">'+mid+'</div><div class="md-side md-right">'+crest(at)+side(m.a, at, false)+'</div></div>';
  };
  const groups=[];
  rows.forEach(function(m){
    const key=m.when?m.when.date+'|'+m.when.time+'|'+m.when.kind:'offen';
    let g=null;
    for (let i=0;i<groups.length;i++) if (groups[i].key===key) g=groups[i];
    if (!g){ g={key:key, when:m.when, items:[]}; groups.push(g); }
    g.items.push(m);
  });
  groups.sort(function(a,b){
    if (!a.when) return 1;
    if (!b.when) return -1;
    return (a.when.date+a.when.time)<(b.when.date+b.when.time)?-1:1;
  });
  const dow={Fr:'Fr', Sa:'Sa', So:'So'};
  const body=groups.map(function(g){
    const w=g.when;
    const kind=!w||w.simultaneous?'':w.kind==='top'?' · Topspiel':w.kind==='konferenz'?' · Konferenz':w.kind==='regional'?' · Regional':'';
    const sim=w&&w.simultaneous?' · alle gleichzeitig':'';
    const label=w?(dow[w.dow]||w.dow)+' '+w.date.slice(8,10)+'.'+w.date.slice(5,7)+'. · '+w.time+kind+sim:'Noch nicht terminiert';
    return '<div class="slot-head">'+esc(label)+'</div>'+g.items.map(line).join('');
  }).join('');
  return '<div class="md-head"><button type="button" class="sq" data-md="-1"'+(view.md<=1?' disabled':'')+' aria-label="Vorheriger Spieltag">‹</button><h2>'+view.md+'. Spieltag</h2><button type="button" class="sq" data-md="1"'+(view.md>=days?' disabled':'')+' aria-label="Nächster Spieltag">›</button></div><div class="md-body">'+body+'</div>';
}
function changeRel(parentId, leg, side, dir){
  if (!liveHere()) return;
  const tie=ensureTie(cur(), parentId, false);
  if (!tie || !tie.legs[leg]) return;
  const m=tie.legs[leg];
  const key=side==='h'?'hg':'ag';
  const other=side==='h'?'ag':'hg';
  let v=m[key]==null?0:m[key];
  v=Math.max(0, Math.min(8, v+dir));
  m[key]=v;
  if (m[other]==null) m[other]=0;
  tieNormalize(tie);
  const g=tieGoals(tie);
  if (decOpen===parentId && (!g || g.gf!==g.ga)){ decOpen=null; decErr=''; }
  touchSeason();
}
function cupMatchByKey(season, key){
  const p=String(key||'').split('|');
  if (p[0]!=='cup'||p.length!==4||!season||!season.cups) return null;
  const ri=+p[2], mi=+p[3];
  const cup=p[1]==='dfb'?season.cups.dfb:(season.cups.land&&season.cups.land[p[1]]);
  const round=cup&&cup.rounds&&cup.rounds[ri];
  const m=round&&round.played&&round.played[mi];
  if (!m) return null;
  return {cup:cup, m:m, ri:ri, final:round.name==='Finale'};
}
function replaceCupId(cup, ri, oldId, newId){
  if (!oldId||!newId||oldId===newId) return;
  for (let i=ri-1;i>=0;i--){
    ((cup.rounds[i]&&cup.rounds[i].played)||[]).forEach(function(x){
      if (x.h===oldId) x.h=newId;
      if (x.a===oldId) x.a=newId;
      if (x.winner===oldId) x.winner=newId;
    });
  }
  if (cup.winner===oldId) cup.winner=newId;
}
function resealCups(season){
  if (!season||!season.cups||!season.cups.cx) return;
  const dfb=season.cups.dfb;
  const land=season.cups.land||{};
  const plain={dfb:dfb, land:{}};
  Object.keys(land).forEach(function(st){ plain.land[st]=land[st]; });
  season.cups=plain;
  if (season.status==='done') sealSeason(season);
}
function clearLaterCup(cup, ri){
  for (let j=0;j<ri;j++){
    if (!cup.rounds[j]) continue;
    cup.rounds[j].drawn=false;
    cup.rounds[j].played=[];
  }
  cup.winner='';
}
function handleCupDecision(el, key){
  const season=cur();
  const act=el.getAttribute('data-dec');
  if (act==='cancel'||act==='backdrop'){ decOpen=null; decErr=''; render(); return true; }
  if (!liveHere() || season.status==='done') return false;
  const found=cupMatchByKey(season, key);
  if (!found) return false;
  if (act==='label'){
    if (found.m.hg==null||found.m.ag==null) return false;
    if (+found.m.hg!==+found.m.ag){
      found.m.nv=!found.m.nv;
      if (!found.m.nv){ found.m.ph=null; found.m.pa=null; }
      found.m.winner=cupWinnerOf(found.m);
      decOpen=null; decErr='';
      noteChange();
    } else {
      decOpen=key; decErr='';
    }
    render();
    return true;
  }
  if (act==='apply'){
    const h=document.querySelector('.ko-dialog [data-dec="ph"]');
    const a=document.querySelector('.ko-dialog [data-dec="pa"]');
    const ph=penValue(h?h.value:''), pa=penValue(a?a.value:'');
    if (ph==null||pa==null||ph===pa||found.m.hg==null||+found.m.hg!==+found.m.ag){
      decErr='Unentschieden gilt nicht.';
      render();
      return true;
    }
    const champ=found.cup.winner;
    found.m.nv=true;
    found.m.ph=ph; found.m.pa=pa;
    found.m.winner=ph>pa?found.m.h:found.m.a;
    clearLaterCup(found.cup, found.ri);
    refreshCupWinner(found.cup);
    decOpen=null; decErr='';
    resealCups(season);
    if (season.status==='done'&&found.cup.winner!==champ) publishAnsehen();
    noteChange();
    render();
    return true;
  }
  return false;
}
function changeCupGoal(key, side, dir){
  if (!liveHere() || cur().status==='done') return;
  const found=cupMatchByKey(cur(), key);
  if (!found) return;
  const m=found.m;
  const field=side==='h'?'hg':'ag';
  const other=side==='h'?'ag':'hg';
  let v=m[field]==null?0:+m[field];
  v=Math.max(0, Math.min(30, v+dir));
  m[field]=v;
  if (m[other]==null) m[other]=0;
  if (+m.hg!==+m.ag){ m.ph=null; m.pa=null; }
  m.winner=cupWinnerOf(m);
  clearLaterCup(found.cup, found.ri);
  refreshCupWinner(found.cup);
  if (decOpen===key && +m.hg!==+m.ag){ decOpen=null; decErr=''; }
  noteChange();
}
function drawCupKey(key){
  if (!liveHere() || cur().status==='done') return;
  const season=cur();
  const cup=key==='dfb'?(season.cups&&season.cups.dfb):(season.cups&&season.cups.land&&season.cups.land[key]);
  if (!cup) return;
  if (drawCupRound(season, cup, key==='dfb'?'dfb':'land')<0) return;
  noteChange();
}
function handleDecision(el){
  const act=el.getAttribute('data-dec');
  const cupKey=el.getAttribute('data-cup')||(String(decOpen||'').indexOf('cup|')===0?decOpen:'');
  if (cupKey&&(el.hasAttribute('data-cup')||act==='bump'||act==='apply'||act==='cancel'||act==='backdrop'||act==='dialog'||act==='ph'||act==='pa')){
    if (!liveHere()) return false;
    if (act==='bump'){
      const side=el.getAttribute('data-side')==='h'?'ph':'pa';
      const input=document.querySelector('.ko-dialog [data-dec="'+side+'"]');
      if (input) input.value=String(penStep(input.value, +el.getAttribute('data-dir')||0));
      return true;
    }
    if (act==='dialog'||act==='ph'||act==='pa') return true;
    return handleCupDecision(el, el.getAttribute('data-cup')||cupKey);
  }
  if (!liveHere()) return false;
  if (act==='bump'){
    const side=el.getAttribute('data-side')==='h'?'ph':'pa';
    const input=document.querySelector('.ko-dialog [data-dec="'+side+'"]');
    if (input) input.value=String(penStep(input.value, +el.getAttribute('data-dir')||0));
    return true;
  }
  if (act==='dialog' || act==='ph' || act==='pa') return true;
  const key=el.getAttribute('data-key')||decOpen;
  const tie=cur().relegation && cur().relegation[key];
  if (act==='cancel' || act==='backdrop'){ decOpen=null; decErr=''; render(); return true; }
  if (!tie) return false;
  if (act==='label'){
    const g=tieGoals(tie);
    const level=!!(g && g.gf===g.ga);
    if (!level){
      tie.nv=!tie.nv;
      if (!tie.nv){ tie.ph=null; tie.pa=null; }
      tieNormalize(tie);
      decOpen=null; decErr='';
      touchSeason();
    } else {
      decOpen=key; decErr='';
    }
    render();
    return true;
  }
  if (act==='apply'){
    const h=document.querySelector('.ko-dialog [data-dec="ph"]');
    const a=document.querySelector('.ko-dialog [data-dec="pa"]');
    if (!decisionApply(tie, h?h.value:'', a?a.value:'')){
      decErr='Unentschieden gilt nicht.';
      render();
      const again=document.querySelector('.ko-dialog [data-dec="ph"]');
      if (again) again.focus();
      return true;
    }
    decOpen=null; decErr='';
    touchSeason();
    render();
    return true;
  }
  return false;
}
function changeGoal(index, side, dir){
  if (!liveHere()) return;
  const lid=currentLid();
  const season=cur();
  const pack=season.leagues[lid];
  const matches=materializeLeague(pack);
  if (!matches[index]) return;
  const m=matches[index];
  const key=side==='h'?'hg':'ag';
  const other=side==='h'?'ag':'hg';
  let v=m[key]==null?0:m[key];
  v=Math.max(0, v+dir);
  m[key]=v;
  if (m[other]==null) m[other]=0;
  if (!season.tables || typeof season.tables!=='object') season.tables={};
  season.tables[lid]=tableOf(pack.teams, playedMatches(matches));
  maybeAdvance(season, lid);
  touchSeason();
}
function tableHTML(lid){
  const season=shown();
  const lg=L[lid];
  if (!lg || !season.leagues || !season.leagues[lid]) return '<p class="empty">Diese Liga gibt es in '+esc(expandSeason(season.name))+' nicht.</p>';
  const ids=season.leagues[lid].teams;
  const matches=season.leagues[lid].matches||[];
  const parked=!matches.length && season.tables && season.tables[lid] && season.tables[lid].length?season.tables[lid].filter(function(r){ return r && TEAMS[r.id] && !hidden(TEAMS[r.id]); }):null;
  const rows=parked && parked.length?parked:tableOf(ids, playedMatches(matches));
  const last=latestMd(matches);
  const prev=last?placeMap(tableOf(ids, playedMatches(matches).filter(function(m){ return m.md<last; }))):null;
  const body=rows.map(function(r){
    const t=TEAMS[r.id];
    const z=zone(lid, r.pl, rows.length);
    const d=r.tg-r.gt;
    const diffCls=d>0?'diff-pos':d<0?'diff-neg':'';
    return '<tr data-team="'+r.id+'"><td class="pl num'+(z?' z-'+z:'')+'">'+r.pl+'</td><td class="trend">'+trendHTML(r.id, r.pl, prev)+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</button></td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td><td class="num '+diffCls+'">'+(d>0?'+'+d:d)+'</td><td class="formcell">'+formHTML(r.id, matches)+'</td><td class="pkt num">'+r.pkt+'</td>'+ansehenTd(r.id)+'</tr>';
  }).join('');
  const sheet=view.sheet||'all';
  const head='<div class="league-head"><h1>'+esc(lg.name)+'</h1><p>'+esc(expandSeason(season.name))+'</p></div>'+sheetBar();
  if (sheet==='hin') return head+twinHTML(lid, 'Hinrunde', splitMatches(matches, 'hin'), 'Rückrunde', splitMatches(matches, 'rueck'));
  if (sheet==='heim') return head+twinHTML(lid, 'Heimtabelle', matches, 'Auswärtstabelle', matches, 'home', 'away');
  if (sheet==='ewig') return head+ewigHTML(lid);
  if (sheet==='karte') return head+mapTab(ids, lg.name, leagueStates(lid));
  if (sheet==='rekorde') return head+'<div class="tab-scroll">'+leagueRecordsHTML(lid)+'</div>';
  if (sheet==='sieger') return head+'<div class="tab-scroll">'+leagueWinnersHTML(lid)+'</div>';
  if (sheet==='wechsel') return head+'<div class="tab-scroll">'+movesHTML()+'</div>';
  if (sheet==='relegation') return head+relegationHTML(lid);
  if (sheet==='termin') return head+terminHTML(lid);
  const termBtn=liveHere()&&!scheduledMax(matches)?'<button type="button" class="term-btn" data-term="1">Ersten Spieltag terminieren</button>':'';
  const mdSimBtn=liveHere()&&matches.length?'<button type="button" class="term-btn md-sim" data-mdsim="1"'+(pickMatchday(matches, view.md)?'':' disabled')+'>Spieltag simulieren</button>':'';
  return head+'<div class="league-board"><section class="panel"><table class="tbl stand"><thead><tr><th>Pl.</th><th class="trend"></th><th class="l">Verein</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="formcell">Letzte 5</th><th class="pkt-h">Pkt.</th><th class="an-h">Ansehen</th></tr></thead><tbody>'+body+'</tbody></table>'+legend(lid)+'</section><div class="md-wrap">'+termBtn+mdSimBtn+'<section class="panel md-panel">'+spieltagHTML(lid, matches)+'</section></div></div>';
}
function sheetBar(){
  const sheets=[['all','Tabelle'],['hin','Hin/Rückrunde'],['heim','Heim/Auswärts'],['ewig','Ewige Tabelle'],['karte','Karte'],['rekorde','Rekorde'],['sieger','Siegerliste']];
  const lid=currentLid();
  if (L[lid] && L[lid].share) sheets.push(['relegation','Relegation']);
  if (cur().status==='done') sheets.push(['wechsel','Wechsel']);
  sheets.push(['termin','Terminierung']);
  return '<div class="sheets">'+sheets.map(function(s){
    return '<button type="button" class="sheet'+( (view.sheet||'all')===s[0]?' on':'')+'" data-sheet="'+s[0]+'">'+s[1]+'</button>';
  }).join('')+'</div>';
}
function deNum(n){
  const v=Math.round((+n||0)*10)/10;
  if (Math.abs(v-Math.round(v))<1e-9) return String(Math.round(v));
  return v.toFixed(1).replace('.', ',');
}
function deInt(n){
  const v=Math.round(+n||0);
  const sign=v<0?'−':'';
  return sign+String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
function termSlotLabel(s){
  if (!s) return 'ohne Platz';
  return regelnDow(s.dow)+' '+s.time+' · '+regelnKind(s.kind||'');
}
function termWho(id){ return TEAMS[id]?showName(TEAMS[id].name):String(id||''); }
function termKmText(km){ return knownKm(km)?km+' km':'unbekannt'; }
function termDowShort(dow){
  return {Fr:'Fr',Sa:'Sa',So:'So',Mi:'Mi',Do:'Do'}[dow]||dow||'';
}
function termGlance(m){
  const t=m.term;
  const w=m.when;
  if (!t||!w) return {tag:'offen', tip:''};
  const v=t.value||{};
  const kind=w.kind||'';
  const places=v.ph!=null&&v.pa!=null?'Platz '+v.ph+' gg. '+v.pa:'';
  if (t.how==='schluss'||w.simultaneous) return {tag:'Schlusskonferenz', tip:''};
  if (t.swaps&&t.swaps.length){
    const sw=t.swaps[0];
    const give=sw.giveH===m.h&&sw.giveA===m.a;
    if (!give&&kind==='top') return {tag:'Topspiel-Tausch', tip:'Wert '+de1(sw.takeV)};
    return {tag:'Tausch', tip:''};
  }
  if (kind==='top'){
    if (v.lifted||(v.same&&v.zone==='Abstieg')) return {tag:'Abstiegskampf', tip:places};
    if (v.same&&v.zone==='Meisterschaft') return {tag:'Meisterschaft', tip:places};
    if (v.same&&v.zone==='Aufstieg') return {tag:'Aufstiegskampf', tip:places};
    if (places){
      const tip=v.note&&v.note!=='kein gemeinsamer Zielkampf'?v.note:'';
      return {tag:'Topspiel: '+places, tip:tip};
    }
    return {tag:'höchstes Ansehen', tip:''};
  }
  if (kind==='regional'){
    if (knownKm(t.km)&&t.km<=100) return {tag:'Derby', tip:t.km+' km'};
    if (knownKm(t.km)) return {tag:t.km+' km', tip:''};
    return {tag:'Regional', tip:''};
  }
  const parts=(t.pick&&t.pick.parts)||[];
  let forced='';
  parts.forEach(function(part){
    if (forced) return;
    if (part.t==='zeit'&&part.add<0&&part.deficit>0) forced=(part.key||'Uhrzeit')+' fehlt';
    else if (part.t==='konf'&&part.add<0&&part.kind==='konferenz') forced='Konferenzquote';
  });
  if (forced) return {tag:forced, tip:''};
  if (kind==='konferenz') return {tag:'Konferenz', tip:''};
  if (!kind) return {tag:'ohne Art', tip:''};
  return {tag:regelnKind(kind), tip:''};
}
function termFlat(text){
  return String(text||'').replace(/\s+/g,' ').trim();
}
function termRepairLast(fix){
  const lines=String(fix||'').split('\n').map(termFlat).filter(Boolean);
  return lines.length?lines[lines.length-1]:'';
}
function termOpenInfo(m){
  if (m&&m.when) return {tag:'offen', tip:'', line:'Angesetzt auf '+termSlotLabel(m.when)+'.'};
  return {tag:'offen', tip:'', line:'noch nicht terminiert'};
}
function termZeitLine(part, slot){
  const who=termWho(part.id);
  const label=termSlotLabel(slot);
  const have=part.have||0;
  const ahead=part.ahead?' Die zwei Schlusstermine dieser Uhrzeit sind schon mitgezählt.':'';
  if (part.add<0){
    const mal=have===0?'noch nicht hatte':have===1?'erst einmal hatte':'erst '+have+'-mal hatte';
    return label+', weil '+who+' diese Anstoßzeit '+mal+' und die Mindestzahl zwei noch offen ist.';
  }
  const mal=have===1?'schon einmal':'schon '+have+'-mal';
  return label+', '+who+' hat diese Anstoßzeit '+mal+', jeder weitere Einsatz liegt über der Mindestzahl zwei.'+ahead;
}
function termKonfLine(part, slot){
  const who=termWho(part.id);
  const conf=part.conf||0;
  const quota=part.quota||0;
  if (part.add<0) return 'Konferenz, weil '+who+' erst '+conf+' von '+quota+' Konferenzspielen hat und die Quote noch offen ist.';
  return termSlotLabel(slot)+', weil '+who+' sonst die Konferenzquote von '+quota+' nicht mehr erreicht (jetzt '+conf+').';
}
function regionalForceText(km, reasons){
  if (regionalTier(km)<3) return '';
  if (!reasons || !reasons.length){
    if (!knownKm(km)) return 'Unvermeidbar über 300 km: die Strecke ist unbekannt, und keine Begegnung dieses Spieltags hat eine bekannte Strecke bis 300 km.';
    return 'Unvermeidbar über 300 km: keine Begegnung dieses Spieltags hat eine bekannte Strecke bis 300 km.';
  }
  return 'Unvermeidbar über 300 km: '+reasons.join(', ')+'.';
}
function regionalWhy(day, idx, ctx){
  const km=day.map(function(m){ return kmBetween(m.h, m.a); });
  if (!day[idx] || !day[idx].when || day[idx].when.kind!=='regional' || regionalTier(km[idx])<3) return '';
  const placed=day.map(function(m){ return m.when; });
  const plan=farPlan(day, idx, placed, km, null, ctx||{});
  if (plan.j!=null) return '';
  return regionalForceText(km[idx], plan.reasons);
}
function termKmLine(part, force){
  const tier=part.tier||regionalTier(part.known?part.km:9999);
  const label=tier===1?'Stufe 1, bis 100 km':tier===2?'Stufe 2, 101 bis 300 km':'Stufe 3, über 300 km';
  let line=part.known
    ? 'Regionalplatz, '+part.km+' km, '+label+'. Innerhalb der Stufe zählt die Strecke mit Faktor 8.'
    : 'Regionalplatz, die Strecke ist unbekannt und zählt als Stufe 3, über 300 km.';
  if (force) line+=' '+force;
  return line;
}
function termTopLine(rich){
  const v=rich.value||{};
  const hp=Math.round((v.wh||0)*100), spct=Math.round((v.ws||0)*100);
  let why='Topspiel, Spielwert '+de1(v.total)+', Ansehen '+de1(v.hist||0)+' zu '+hp+' Prozent und sportliche Bedeutung '+de1(v.sport||0)+' zu '+spct+' Prozent';
  if (v.same&&v.zone) why+=', gemeinsamer Zielkampf '+v.zone;
  else if (v.zone) why+=', sportliche Bedeutung '+v.zone+' für mindestens einen Verein';
  else if (!(v.sport>0)) why+=', noch ohne sportliche Bedeutung';
  if (v.ph!=null&&v.pa!=null) why+=', Platz '+v.ph+' gegen '+v.pa;
  return why+'.';
}
function termFactorLine(m, rich, lid){
  const slot=rich.pick||(m.when?{dow:m.when.dow, time:m.when.time, kind:m.when.kind||''}:null);
  const parts=(rich.pick&&rich.pick.parts)||[];
  const kind=(slot&&slot.kind)||'';
  if (kind==='top'){
    const topPart=parts.filter(function(p){ return p.t==='top'; })[0];
    const zeit=parts.filter(function(p){ return p.t==='zeit'&&p.add<0; }).sort(function(a,b){ return a.add-b.add; })[0];
    const knapp=parts.filter(function(p){ return p.t==='knapp'; })[0];
    const tempo=parts.filter(function(p){ return p.t==='tempo'&&p.add<0; })[0];
    let line=termTopLine(rich).replace(/\.$/,'');
    if (knapp) line+=', früh vergeben, damit die Mindestzahl nicht an einem unattraktiven Resttermin hängen bleibt';
    else if (tempo){
      const who=(tempo.ids||[]).map(termWho).join(' und ');
      if (who) line+=', bevorzugt weil '+who+' diese Topspielzeit noch nicht zweimal hat';
    }
    line+='.';
    if (zeit&&(!topPart||Math.abs(zeit.add)>Math.abs((topPart&&topPart.add)||0))&&Math.abs(zeit.add)>Math.abs((knapp&&knapp.add)||0)) return termFlat(termZeitLine(zeit, slot).replace(/\.$/,'')+', zugleich '+line);
    return line;
  }
  let best=null;
  parts.forEach(function(p){
    if (!p||!p.add) return;
    if (!best||Math.abs(p.add)>Math.abs(best.add)) best=p;
  });
  if (best&&best.add<0&&best.t==='zeit'){
    const kmPart=parts.filter(function(p){ return p.t==='km'; })[0];
    if (kind==='regional' && kmPart) return termFlat(termZeitLine(best, slot).replace(/\.$/,'')+', zugleich '+termKmLine(kmPart, rich&&rich.force));
    return termZeitLine(best, slot);
  }
  if (best&&best.add<0&&best.t==='konf') return termKonfLine(best, slot);
  if (best&&best.t==='spaet'&&best.add>0){
    const limit=best.limit!=null?' von '+best.limit+' km':'';
    return 'Später Sonntag mit Aufschlag 5000000, die Strecke liegt über der Grenze'+limit+'.';
  }
  if (best&&best.t==='reg') return 'Regionalplatz mit Aufschlag 220, weil '+termWho(best.id)+' schon '+best.regional+' Regionalspiele hat und der Schnitt bei '+de1(best.avg)+' liegt.';
  if (best&&best.t==='km') return termKmLine(best, rich&&rich.force);
  if (lateSunday(lid, slot)){
    const spaet=parts.filter(function(p){ return p.t==='spaet'; })[0];
    if (spaet&&spaet.allowed){
      const limit=spaet.limit!=null?' von '+spaet.limit+' km':'';
      return termSlotLabel(slot)+', der späte Sonntag ist erlaubt, die Strecke hält die Grenze'+limit+'.';
    }
  }
  if (kind==='regional'){
    const kmPart=parts.filter(function(p){ return p.t==='km'; })[0];
    if (kmPart) return termKmLine(kmPart, rich&&rich.force);
    return 'Regionalplatz '+termSlotLabel(slot)+'.';
  }
  if (best&&best.add>0&&best.t==='zeit') return termZeitLine(best, slot);
  if (best&&best.add>0&&best.t==='konf') return termKonfLine(best, slot);
  return termQuietLine(slot, parts);
}
function termQuietLine(slot, parts){
  const zeit=(parts||[]).filter(function(p){ return p.t==='zeit'; });
  const covered=zeit.length&&zeit.every(function(p){ return (p.ahead||0)>0 && (p.have||0)+(p.ahead||0)>=2 && !(p.add<0); });
  if (slot&&slot.kind==='konferenz'&&covered) return termSlotLabel(slot)+', die Mindestzahl zwei ist durch die beiden Schlusstermine schon gedeckt und die Konferenzquote zieht noch keinen Extra-Abzug.';
  if (slot&&slot.kind==='konferenz') return termSlotLabel(slot)+', Mindestzahl und Konferenzquote ziehen keinen Extra-Abzug.';
  if (slot) return termSlotLabel(slot)+'.';
  return 'Angesetzt.';
}
function termSwapLine(m, rich){
  const sw=rich.swaps&&rich.swaps[0];
  if (!sw) return '';
  const give=sw.giveH===m.h&&sw.giveA===m.a;
  const own=give?sw.giveV:sw.takeV;
  const other=give?sw.takeV:sw.giveV;
  if (typeof own!=='number'||typeof other!=='number') return 'Tausch der Anstoßzeit innerhalb des Spieltags.';
  if (Math.abs(own-other)<=2){
    if (!give) return 'Topspiel nach Tausch bei ähnlichem Spielwert '+de1(own)+' gegenüber '+de1(other)+', die Mindestzahl gibt den Ausschlag.';
    return 'Bei ähnlichem Spielwert geht der Topspiel-Platz an das Paar mit '+de1(other)+' statt '+de1(own)+'.';
  }
  if (!give) return 'Topspiel nach Tausch: der Spielwert '+de1(own)+' liegt über dem ursprünglichen Topspiel ('+de1(other)+').';
  return 'Der Topspiel-Platz geht an das Paar mit Spielwert '+de1(other)+', über '+de1(own)+'.';
}
function termReasonLine(m, rich, saved, lid){
  try{
    if (saved&&saved.fix){
      const last=termRepairLast(saved.fix);
      if (last) return rich&&rich.force?termFlat(last+' '+rich.force):last;
    }
    if (!m.when&&!(saved&&saved.slot)&&!(rich&&rich.pick)) return 'noch nicht terminiert';
    if (rich&&rich.how==='schluss'){
      const p=rich.pick||{};
      return 'Fester Slot: die beiden letzten Spieltage laufen gleichzeitig, '+termSlotLabel(p)+'.';
    }
    if (rich&&(rich.pick||rich.how==='kosten')){
      let line=termFactorLine(m, rich, lid);
      if (rich.swaps&&rich.swaps.length){
        const extra=termSwapLine(m, rich);
        if (extra) line=termFlat(line+' '+extra);
      }
      return line;
    }
    if (m.when) return 'Angesetzt auf '+termSlotLabel(m.when)+'.';
    return 'noch nicht terminiert';
  }catch(e){
    if (m&&m.when) return 'Angesetzt auf '+termSlotLabel(m.when)+'.';
    return 'noch nicht terminiert';
  }
}
function termSide(id, home){
  const t=TEAMS[id];
  const name=esc(termWho(id));
  const img=t?'<img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+name+'">':'';
  const body=home?'<span class="term-name">'+name+'</span>'+img:img+'<span class="term-name">'+name+'</span>';
  return '<button type="button" class="club-link term-side" data-club="'+id+'">'+body+'</button>';
}
function termKickText(m){
  const w=m.when;
  if (!w) return 'offen';
  return termDowShort(w.dow)+' '+w.time;
}
function termGameHTML(m, info){
  const top=!!(m.when&&m.when.kind==='top');
  const tag=info&&info.tag?info.tag:'offen';
  const tip=info&&info.tip?info.tip:'';
  const score=m.hg==null||m.ag==null?'–:–':(m.hg+':'+m.ag);
  const mark='<span class="term-tag'+(top?' is-top':'')+'"'+(tip?' title="'+esc(tip)+'"':'')+'>'+esc(tag)+'</span>';
  return '<article class="term-game'+(top?' is-top':'')+'"'+(top?' data-term-top="1"':'')+'><div class="term-line">'+termSide(m.h, true)+'<span class="term-score">'+score+'</span>'+termSide(m.a, false)+'<span class="term-kick">'+esc(termKickText(m))+'</span>'+mark+'</div></article>';
}
function terminMatchesHTML(lid, season, story){
  const matches=(season.leagues[lid]&&season.leagues[lid].matches)||[];
  const total=maxMd(matches)||0;
  const by={};
  matches.forEach(function(m){ (by[m.md]=by[m.md]||[]).push(m); });
  let html='';
  for (let md=1;md<=total;md++){
    const day=(by[md]||[]).slice().sort(function(a, b){
      const aw=a.when, bw=b.when;
      if (!aw&&!bw) return 0;
      if (!aw) return 1;
      if (!bw) return -1;
      const ka=aw.date+aw.time+(aw.kind||''), kb=bw.date+bw.time+(bw.kind||'');
      return ka<kb?-1:ka>kb?1:0;
    });
    html+='<h3 class="term-md">'+md+'. Spieltag</h3>'+(day.length?day.map(function(m){ return termGameHTML(m, story[m.md+'|'+m.h+'|'+m.a]); }).join(''):'<p class="term-open">Keine Spiele.</p>');
  }
  return html||'<p class="term-open">Keine Spiele.</p>';
}
function terminFairHTML(lid, season){
  const pack=season.leagues[lid];
  const teams=pack.teams||[];
  const matches=pack.matches||[];
  const table=tableOf(teams, playedMatches(matches));
  const unit=(season.leagues[lid]&&season.leagues[lid].scale)||ansehenScale(teams);
  const groups=regelnSlotGroups(lid);
  const total=maxMd(matches);
  const quota=confQuota(total);
  const hasPlain=groups.some(function(g){ return !g.kind; });
  const hasLate=groups.some(function(g){ return lateSunday(lid, g); });
  const full=!!(matches.length&&matches.every(function(m){ return m.when; }));
  const tally=kickTally(matches, teams);
  const acc={};
  teams.forEach(function(id){ acc[id]={sum:0, n:0, km:0, kmN:0, regKm:0, regN:0, late:0, top:0, conf:0, regional:0, plain:0, sp:0}; });
  matches.forEach(function(m){
    if (!m.when) return;
    const km=m.term&&m.term.km!=null?m.term.km:kmBetween(m.h, m.a);
    [m.h, m.a].forEach(function(id){
      const a=acc[id];
      if (!a) return;
      a.sp++;
      const pl=m.term?(id===m.h?m.term.ph:m.term.pa):null;
      if (pl!=null){ a.sum+=pl; a.n++; }
      if (knownKm(km)){
        a.km+=km; a.kmN++;
        if (m.when.kind==='regional'){ a.regKm+=km; a.regN++; }
      }
      if (lateSunday(lid, m.when)) a.late++;
      if (m.when.kind==='top') a.top++;
      else if (m.when.kind==='konferenz') a.conf++;
      else if (m.when.kind==='regional') a.regional++;
      else a.plain++;
    });
  });
  function ruleOf(id){
    if (!full) return {text:'offen', sort:0};
    const bad=[];
    groups.forEach(function(g){
      const n=(tally[id]&&tally[id].by[g.dow+' '+g.time])||0;
      if (n<2) bad.push(g.dow+' '+g.time+' nur '+n);
    });
    const conf=(tally[id]&&tally[id].conf)||0;
    if (conf<quota) bad.push('Konferenz '+conf+'/'+quota);
    if (!bad.length) return {text:'hält', sort:1};
    return {text:bad.join(', '), sort:-bad.length};
  }
  const heads=['<th>Pl.</th>','<th class="l">Verein</th>','<th>Ansehen</th>','<th title="Ansehen in dieser Liga, auf 0 bis 100 gestreckt">Skala</th>','<th title="Tabellenplatz zu Beginn des Blocks, Mittel über die terminierten Spiele">Ø Platz</th>','<th>Sp.</th>','<th>Topspiel</th>','<th>Konferenz</th>','<th>Regional</th>'];
  if (hasPlain) heads.push('<th>ohne Art</th>');
  groups.forEach(function(g){ heads.push('<th title="'+esc(regelnKind(g.kind))+'">'+g.dow+' '+g.time+'</th>'); });
  if (hasLate) heads.push('<th>Später Sonntag</th>');
  heads.push('<th title="Mittlere Luftlinie der terminierten Spiele">Ø km</th>','<th title="Mittlere Luftlinie der Regionalplätze">Ø km regional</th>','<th title="Mindestens zwei Spiele je Uhrzeit und die Konferenzquote">Regel</th>');
  const body=table.map(function(r){
    const id=r.id, a=acc[id], t=TEAMS[id];
    const avg=a.n?a.sum/a.n:null;
    const km=a.kmN?Math.round(a.km/a.kmN):null;
    const reg=a.regN?Math.round(a.regKm/a.regN):null;
    const rule=ruleOf(id);
    let cells='<td class="pl num" data-sort="'+r.pl+'">'+r.pl+'</td>';
    cells+='<td class="l"><button type="button" class="club-link" data-club="'+id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(termWho(id))+'"><span class="term-name">'+esc(termWho(id))+'</span></button></td>';
    cells+='<td class="num" data-sort="'+ansehenValue(id)+'">'+de2(ansehenValue(id))+'</td>';
    cells+='<td class="num" data-sort="'+(unit[id]||0)+'">'+de1(unit[id]||0)+'</td>';
    cells+='<td class="num" data-sort="'+(avg==null?'':avg)+'">'+(avg==null?'–':de1(avg))+'</td>';
    cells+='<td class="num" data-sort="'+a.sp+'">'+a.sp+'</td>';
    cells+='<td class="num" data-sort="'+a.top+'">'+a.top+'</td>';
    cells+='<td class="num" data-sort="'+a.conf+'">'+a.conf+'</td>';
    cells+='<td class="num" data-sort="'+a.regional+'">'+a.regional+'</td>';
    if (hasPlain) cells+='<td class="num" data-sort="'+a.plain+'">'+a.plain+'</td>';
    groups.forEach(function(g){
      const n=(tally[id]&&tally[id].by[g.dow+' '+g.time])||0;
      cells+='<td class="num" data-sort="'+n+'">'+n+'</td>';
    });
    if (hasLate) cells+='<td class="num" data-sort="'+a.late+'">'+a.late+'</td>';
    cells+='<td class="num" data-sort="'+(km==null?'':km)+'">'+(km==null?'–':km)+'</td>';
    cells+='<td class="num" data-sort="'+(reg==null?'':reg)+'">'+(reg==null?'–':reg)+'</td>';
    cells+='<td data-sort="'+rule.sort+'">'+esc(rule.text)+'</td>';
    return '<tr data-team="'+id+'">'+cells+'</tr>';
  }).join('');
  const note='Saison '+expandSeason(season.name)+'. Ansehen ist der heutige Wert. Die Skala streckt ihn in dieser Liga auf 0 bis 100, so liest ihn die Terminierung. Ø Platz ist der Tabellenplatz zu Beginn des Blocks, gemittelt über die terminierten Spiele. Die Konferenzquote ist '+quota+', mindestens 40 Prozent der Spieltage, aufgerundet. Jede Uhrzeit, auch jede Topspielzeit, mindestens zweimal. Höchstens drei Topspiele je Block und höchstens zwei an aufeinanderfolgenden Spieltagen. Die Spalte Regel gilt, sobald alle Spieltage terminiert sind.';
  return '<p class="term-note">'+esc(note)+'</p><div class="term-scroll"><table class="tbl stand term-table"><thead><tr>'+heads.join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
}
function termSubBar(){
  const here=view.termSub==='grund'?'grund':'tabelle';
  const tabs=[['tabelle','Terminierungstabelle'],['grund','Begründung']];
  return '<div class="sheets term-subs">'+tabs.map(function(s){
    return '<button type="button" class="sheet'+(here===s[0]?' on':'')+'" data-termsub="'+s[0]+'">'+s[1]+'</button>';
  }).join('')+'</div>';
}
function termGrundRow(m, line){
  const ht=TEAMS[m.h], at=TEAMS[m.a];
  const side=function(id, team, home){
    if (!team) return '';
    return '<button type="button" class="club-link '+(home?'md-home':'md-away')+'" data-club="'+id+'"><span class="md-name">'+esc(showName(team.name))+'</span><span class="md-bl">'+esc(team.bl||'')+'</span></button>';
  };
  const crest=function(team){
    if (!team) return '';
    return '<img loading="lazy" class="md-crest" src="'+esc(team.crest)+'" alt="" title="'+esc(showName(team.name))+'">';
  };
  const score=m.hg==null||m.ag==null?'':(m.hg+':'+m.ag);
  const kick=m.when?termDowShort(m.when.dow)+' '+m.when.time:'offen';
  const main=score||kick;
  const sub=score&&m.when?kick:'';
  const mid='<span></span><span class="md-rule"></span><span class="md-stack">'+(sub?'<span class="md-hin">'+esc(sub)+'</span>':'')+'<span class="md-score">'+esc(main)+'</span></span><span class="md-rule"></span><span></span>';
  const why=line||(m.when?'Angesetzt auf '+termSlotLabel(m.when)+'.':'noch nicht terminiert');
  return '<div class="term-grund-game"><div class="md-row" data-home="'+m.h+'" data-away="'+m.a+'"><div class="md-side md-left">'+side(m.h, ht, true)+crest(ht)+'</div><div class="md-mid">'+mid+'</div><div class="md-side md-right">'+crest(at)+side(m.a, at, false)+'</div></div><p class="term-grund-why">'+esc(why)+'</p></div>';
}
function terminGrundHTML(lid, season){
  const matches=(season.leagues[lid]&&season.leagues[lid].matches)||[];
  const days=maxMd(matches)||1;
  if (view.md<1||view.md>days) view.md=1;
  let story={};
  try{ story=termStory(season, lid); }catch(e){ story={}; }
  const rows=matches.filter(function(m){ return m.md===view.md; });
  const groups=[];
  rows.forEach(function(m){
    const key=m.when?m.when.date+'|'+m.when.time+'|'+m.when.kind:'offen';
    let g=null;
    for (let i=0;i<groups.length;i++) if (groups[i].key===key) g=groups[i];
    if (!g){ g={key:key, when:m.when, items:[]}; groups.push(g); }
    g.items.push(m);
  });
  groups.sort(function(a,b){
    if (!a.when) return 1;
    if (!b.when) return -1;
    return (a.when.date+a.when.time)<(b.when.date+b.when.time)?-1:1;
  });
  const dow={Fr:'Fr', Sa:'Sa', So:'So', Mi:'Mi', Do:'Do'};
  const body=groups.map(function(g){
    const w=g.when;
    const kind=!w||w.simultaneous?'':w.kind==='top'?' · Topspiel':w.kind==='konferenz'?' · Konferenz':w.kind==='regional'?' · Regional':'';
    const sim=w&&w.simultaneous?' · alle gleichzeitig':'';
    const label=w?(dow[w.dow]||w.dow)+' '+w.date.slice(8,10)+'.'+w.date.slice(5,7)+'. · '+w.time+kind+sim:'noch nicht terminiert';
    return '<div class="slot-head">'+esc(label)+'</div>'+g.items.map(function(m){
      const info=story[m.md+'|'+m.h+'|'+m.a]||{};
      return termGrundRow(m, info.line);
    }).join('');
  }).join('');
  const head='<div class="md-head"><button type="button" class="sq" data-md="-1"'+(view.md<=1?' disabled':'')+' aria-label="Vorheriger Spieltag">‹</button><h2>'+view.md+'. Spieltag</h2><button type="button" class="sq" data-md="1"'+(view.md>=days?' disabled':'')+' aria-label="Nächster Spieltag">›</button></div>';
  return '<div class="term-page term-grund" data-termin="1">'+head+'<div class="term-scroll">'+(body||'<p class="term-open">Keine Spiele.</p>')+'</div></div>';
}
function terminHTML(lid, season){
  season=season||shown();
  if (!season.leagues||!season.leagues[lid]) return '<p class="empty">Keine Terminierung.</p>';
  const bar=termSubBar();
  if (view.termSub==='grund') return bar+terminGrundHTML(lid, season);
  return bar+'<div class="term-page" data-termin="1"><section class="term-pane term-fair"><h2>Verteilung</h2>'+terminFairHTML(lid, season)+'</section></div>';
}
function splitMatches(matches, half){
  const days=matches.reduce(function(n,m){ return Math.max(n, m.md||0); }, 0);
  const cut=Math.ceil(days/2);
  return matches.filter(function(m){ return half==='hin' ? m.md<=cut : m.md>cut; });
}
function miniTable(lid, title, matches, mode){
  const ids=shown().leagues[lid].teams;
  const played=playedMatches(matches);
  const rows=tableOf(ids, played, mode);
  const body=rows.map(function(r){
    const t=TEAMS[r.id];
    const z=zone(lid, r.pl, rows.length);
    const d=r.tg-r.gt;
    return '<tr><td class="pl num'+(z?' z-'+z:'')+'">'+r.pl+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</button></td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td><td class="num '+(d>0?'diff-pos':d<0?'diff-neg':'')+'">'+(d>0?'+'+d:d)+'</td><td class="pkt num">'+r.pkt+'</td>'+ansehenTd(r.id)+'</tr>';
  }).join('');
  return '<section class="panel"><h2 class="mini-title">'+esc(title)+'</h2><table class="tbl stand mini"><thead><tr><th>Pl.</th><th class="l">Verein</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="pkt-h">Pkt.</th><th class="an-h">Ansehen</th></tr></thead><tbody>'+body+'</tbody></table></section>';
}
function twinHTML(lid, aTitle, aMatches, bTitle, bMatches, aMode, bMode){
  return '<div class="twin">'+miniTable(lid, aTitle, aMatches, aMode)+miniTable(lid, bTitle, bMatches, bMode)+'</div>';
}
function loyalIds(){
  const marked={}, banned={};
  const seasons=S.seasons||[];
  const first=seasons[0]&&seasons[0].leagues&&seasons[0].leagues.BL;
  if (!first) return marked;
  first.teams.forEach(function(id){ marked[id]=1; });
  seasons.forEach(function(season){
    if (season.status!=='done') return;
    transition(season).moves.forEach(function(m){
      if (m.from==='BL'&&m.type==='ab'){ banned[m.id]=1; delete marked[m.id]; }
      if (m.to==='BL'&&m.type==='auf'&&!banned[m.id]) marked[m.id]=1;
    });
  });
  return marked;
}
function ewigHTML(lid){
  const agg={}, seasons={};
  seasonsThrough().forEach(function(season){
    const pack=season.leagues&&season.leagues[lid];
    if (!pack) return;
    const rows=tableOf(pack.teams, playedMatches(pack.matches||[]));
    const seen={};
    rows.forEach(function(r){
      if (seen[r.id]) return;
      seen[r.id]=1;
      if (!r.sp) return;
      seasons[r.id]=(seasons[r.id]||0)+1;
      const a=agg[r.id]||(agg[r.id]={id:r.id, sp:0, s:0, u:0, n:0, tg:0, gt:0, pkt:0});
      ['sp','s','u','n','tg','gt','pkt'].forEach(function(k){ a[k]+=r[k]||0; });
    });
  });
  const rows=Object.keys(agg).map(function(id){ return agg[id]; });
  rows.sort(function(a,b){
    if (b.pkt!==a.pkt) return b.pkt-a.pkt;
    const gd=(b.tg-b.gt)-(a.tg-a.gt); if (gd) return gd;
    if (b.tg!==a.tg) return b.tg-a.tg;
    return showName(TEAMS[a.id].name).localeCompare(showName(TEAMS[b.id].name),'de');
  });
  const loyal=lid==='BL'?loyalIds():null;
  const body=rows.map(function(r,i){
    const t=TEAMS[r.id];
    const d=r.tg-r.gt;
    return '<tr'+(loyal&&loyal[r.id]?' class="loyal"':'')+'><td class="num">'+(i+1)+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</button></td><td class="num">'+(seasons[r.id]||0)+'</td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td><td class="num '+(d>0?'diff-pos':d<0?'diff-neg':'')+'">'+(d>0?'+'+d:d)+'</td><td class="pkt num">'+r.pkt+'</td>'+ansehenTd(r.id)+'</tr>';
  }).join('')||'<tr><td class="l" colspan="11">Noch keine gespielten Partien.</td></tr>';
  const note=lid==='BL'?' Hervorgehoben sind Vereine, die seit ihrem Eintritt nie aus der Bundesliga abgestiegen sind. Die Vereine der ersten Saison zählen als nie abgestiegen. Nach dem ersten Abstieg bleibt die Markierung weg.':'';
  return '<section class="panel"><p class="note">Alle Spiele aller Saisons in dieser Liga, auch der laufenden, nach der Drei-Punkte-Regel.'+note+'</p><table class="tbl stand"><thead><tr><th>Pl.</th><th class="l">Verein</th><th>Saisons</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="pkt-h">Pkt.</th><th class="an-h">Ansehen</th></tr></thead><tbody>'+body+'</tbody></table></section>';
}
function donutHTML(parts){
  const sum=parts.reduce(function(s,p){ return s+Math.max(0,p.value); }, 0)||1;
  let at=0;
  const stops=parts.map(function(p){
    const pct=Math.max(0,p.value)/sum*100;
    const bit=p.color+' '+at.toFixed(2)+'% '+(at+pct).toFixed(2)+'%';
    at+=pct;
    return bit;
  }).join(',');
  const legs=parts.map(function(p){
    return '<span><i style="background:'+p.color+'"></i>'+esc(p.label)+' '+de2(p.value)+'</span>';
  }).join('');
  return '<div class="donut-wrap"><div class="donut" style="background:conic-gradient('+stops+')"><span>'+de2(sum)+'</span></div><div class="donut-legs">'+legs+'</div></div>';
}
function navHTML(){
  return NAV.map(function(item){
    const on=view.mode===item.id && !view.club;
    return '<button type="button" class="nav-link'+(on?' active':'')+'" data-mode="'+item.id+'">'+esc(item.label)+'</button>';
  }).join('');
}
function staffelHTML(){
  const item=NAV.find(function(n){ return n.id===view.mode; });
  if (view.mode==='AM'){
    const list=amateurStates();
    const opts=list.map(function(g,i){ return '<option value="'+i+'"'+(i===view.sub?' selected':'')+'>'+esc(g.name)+'</option>'; }).join('');
    const here=list[view.sub]||list[0];
    return '<select id="staffelSelect" aria-label="Bundesland">'+opts+'</select><span class="staffel-count">'+(here?here.ids.length:0)+' Vereine</span>'+seasonSelectHTML();
  }
  if (view.mode==='RE'){
    const list=realFlat();
    let level='';
    const opts=list.map(function(g,i){
      const open=g.level!==level?(level&&'</optgroup>')+'<optgroup label="'+esc(g.level)+'">':'';
      level=g.level;
      return open+'<option value="'+i+'"'+(i===view.sub?' selected':'')+'>'+esc(g.name)+'</option>';
    }).join('')+(list.length?'</optgroup>':'');
    const here=list[view.sub]||list[0];
    return '<select id="staffelSelect" aria-label="Echte Liga">'+opts+'</select><span class="staffel-count">'+(here?here.ids.length:0)+' Vereine</span>'+seasonSelectHTML();
  }
  if (view.mode==='VI') return viComboHTML();
  if (view.mode==='IN') return '<span class="staffel-count">'+infoGroups().n+' Vereine</span>'+seasonSelectHTML();
  if (view.mode==='AN') return '<span class="staffel-count">Stand '+esc(ansehenStandText())+'</span>';
  if (view.mode==='REG') return '<span class="staffel-count">Regeln des Rechners</span>';
  if (view.mode==='PK'){
    const list=pokalList();
    const opts=list.map(function(g,i){ return '<option value="'+i+'"'+(i===view.sub?' selected':'')+'>'+esc(g.name)+'</option>'; }).join('');
    return '<select id="staffelSelect" aria-label="Pokal">'+opts+'</select>'+seasonSelectHTML();
  }
  if (item&&item.ids){
    const opts=item.ids.map(function(id,i){ return '<option value="'+i+'"'+(i===view.sub?' selected':'')+'>'+esc(L[id].name)+'</option>'; }).join('');
    return '<select id="staffelSelect">'+opts+'</select><span class="staffel-count">'+L[item.ids[view.sub]||item.ids[0]].size+' Vereine</span>'+seasonSelectHTML();
  }
  if (L[view.mode]) return seasonSelectHTML();
  return '<span class="staffel-count">'+esc(expandSeason(shown().name))+'</span>';
}
function relSide(id, home){
  const t=TEAMS[id];
  if (!t) return '';
  const name=showName(t.name);
  const btn='<button type="button" class="club-link '+(home?'md-home':'md-away')+'" data-club="'+id+'"><span class="md-name">'+esc(name)+'</span><span class="md-bl">'+esc(t.bl||'')+'</span></button>';
  const crest='<img loading="lazy" class="md-crest" src="'+esc(t.crest)+'" alt="" title="'+esc(name)+'">';
  return home?btn+crest:crest+btn;
}
function relRowHTML(tie, leg, parentId, live){
  const m=tie.legs[leg];
  const score=m.hg==null||m.ag==null?'–:–':(m.hg+':'+m.ag);
  const g=tieGoals(tie);
  const dec=leg===1?decisionHTML({
    key:parentId, live:live, played:!!g, level:!!(g && g.gf===g.ga),
    nv:!!tie.nv, ph:tie.ph, pa:tie.pa, open:decOpen===parentId, error:decOpen===parentId?decErr:'',
    homeName:TEAMS[m.h]?showName(TEAMS[m.h].name):'',
    awayName:TEAMS[m.a]?showName(TEAMS[m.a].name):''
  }):'';
  const bump=function(side, dir, label){
    return '<button type="button" class="goal" data-rel-parent="'+parentId+'" data-rel-leg="'+leg+'" data-rel-side="'+side+'" data-rel-dir="'+dir+'" aria-label="'+label+'">'+(dir>0?'+':'−')+'</button>';
  };
  const stack=function(side, more, less){ return '<span class="goal-col">'+bump(side,1,more)+bump(side,-1,less)+'</span>'; };
  const above=leg===1?(dec||''):'';
  const result='<span class="md-stack">'+above+'<span class="md-score">'+score+'</span></span>';
  const mid=live
    ? stack('h','Heimtor mehr','Heimtor weniger')+'<span class="md-rule"></span>'+result+'<span class="md-rule"></span>'+stack('a','Gasttor mehr','Gasttor weniger')
    : '<span></span><span class="md-rule"></span>'+result+'<span class="md-rule"></span><span></span>';
  const title=leg?'Rückspiel':'Hinspiel';
  return '<div class="slot-head">'+title+'</div><div class="md-row" data-home="'+m.h+'" data-away="'+m.a+'"><div class="md-side md-left">'+relSide(m.h, true)+'</div><div class="md-mid">'+mid+'</div><div class="md-side md-right">'+relSide(m.a, false)+'</div></div>';
}
function relegationHTML(lid){
  const season=shown();
  const lg=L[lid];
  if (!lg||!lg.share) return '<p class="note">Diese Liga spielt keine Relegation.</p>';
  const parentId=lg.upTo;
  const kids=childIds(parentId);
  const live=liveHere();
  const open=!leagueDone(season, kids[0]) || !leagueDone(season, kids[1]);
  const spec=playoffRows(season, parentId, open);
  if (!spec){
    return '<div class="rel-page"><p class="note">Gerade Aufsteigerzahl. Keine Relegation.</p></div>';
  }
  if (!spec.rows) return '<div class="rel-page"><p class="note">Die Paarung steht noch nicht.</p></div>';
  if (!Object.prototype.hasOwnProperty.call(season, 'relegation')){
    return '<div class="rel-page"><p class="note">Dieser Speicherstand hat keine Relegationsdaten.</p></div>';
  }
  const tie=live&&season.status!=='done'?ensureTie(season, parentId, false):(season.relegation&&season.relegation[parentId]);
  if (!tie) return '<div class="rel-page"><p class="note">Die Paarung steht noch nicht.</p></div>';
  const phase=tiePhase(tie);
  const end=tie.winner&&TEAMS[tie.winner]?'<p class="note">Sieger '+esc(showName(TEAMS[tie.winner].name))+(phase==='nv'?' n.V.':phase==='ie-won'?' i.E.':'')+'.</p>':'';
  return '<div class="rel-page"><p class="note">Hinspiel beim niedrigeren Ansehen. Kein Auswärtstor.</p>'+
    '<div class="rel-board">'+relRowHTML(tie, 0, parentId, live)+relRowHTML(tie, 1, parentId, live)+'</div>'+end+'</div>';
}
function movesHTML(){
  const season=cur();
  if (season.status!=='done') return '<div class="league-head"><h1>Auf- und Abstieg</h1></div><p class="note">Die Saison ist noch nicht gespielt. Eine offene Relegation der Regionalligen steht im Reiter Relegation.</p>';
  const plan=transition(season);
  const by={};
  plan.moves.forEach(function(m){
    const key=L[m.from]?m.from:m.to;
    (by[key]||(by[key]=[])).push(m);
  });
  const amateur=PY.filter(function(l){ return l.share; }).map(function(l){
    const picks=(plan.champs[l.id]||[]);
    return '<span data-amateur="'+l.id+'" data-n="'+picks.length+'"><b>'+esc(l.name)+': '+picks.length+'</b>'+(picks.length?' '+picks.map(function(c){ return esc(showName(TEAMS[c.id].name)); }).join(', '):'')+'</span>';
  }).join(' · ');
  const cards=PY.map(function(l){
    const list=by[l.id]||[];
    const up=list.filter(function(m){ return m.type==='auf' && m.from===l.id; });
    const down=list.filter(function(m){ return m.type==='ab' && m.from===l.id; });
    const inn=list.filter(function(m){ return m.to===l.id && m.unter; });
    const count=l.share?'<p class="note">Amateur-Aufsteiger: '+inn.length+'</p>':'';
    return '<article class="py-card"><h3>'+esc(l.name)+'</h3>'+count+'<ul>'+
      up.map(function(m){ return '<li class="up">'+esc(showName(TEAMS[m.id].name))+' ↑</li>'; }).join('')+
      down.map(function(m){ return '<li class="down">'+esc(showName(TEAMS[m.id].name))+' ↓</li>'; }).join('')+
      inn.map(function(m){ return '<li class="up">'+esc(showName(TEAMS[m.id].name))+' aus der Amateurliga</li>'; }).join('')+
      '</ul></article>';
  }).join('');
  const relays=['L4NO','L4SW'].map(function(id){
    const tie=season.relegation && season.relegation[id];
    const kids=childIds(id).map(function(k){ return L[k].name; }).join(' / ');
    if (!tie || !tie.winner || !TEAMS[tie.home] || !TEAMS[tie.away] || !TEAMS[tie.winner]) return '<span><b>'+esc(L[id].name)+'</b> '+esc(kids)+': keine Relegation</span>';
    const g=tieGoals(tie);
    const score=g?('Gesamt '+g.gf+':'+g.ga):'';
    const how=tie.ph!=null&&tie.pa!=null?(' '+tie.ph+':'+tie.pa+' i.E.'):(tie.nv?' n.V.':'');
    return '<span><b>'+esc(L[id].name)+'</b> '+esc(kids)+': '+esc(showName(TEAMS[tie.home].name))+' '+esc(score)+' '+esc(showName(TEAMS[tie.away].name))+esc(how)+', Sieger '+esc(showName(TEAMS[tie.winner].name))+'</span>';
  }).join(' · ');
  return '<div class="league-head"><h1>Auf- und Abstieg '+esc(expandSeason(season.name))+'</h1></div>'+
    '<p class="note">Die 3. Bundesliga gibt vier Vereine ab. Sie gehen in die 4. Liga ihrer Hälfte. Liegen in einer Hälfte mehr als zwei, steigt die 4. Liga mit ebenso vielen ab. Ist die Zahl der Regionalliga-Aufsteiger ungerade, spielen die beiden Zweitplatzierten die Relegation. Bei gerader Zahl steigen sie direkt auf. Jede Regionalliga gibt mindestens einen ab, mehr, wenn mehr aus ihrem Gebiet kommen. Die frei werdenden Plätze füllt die Amateurliga.</p>'+
    '<p class="note" data-relegation="1">'+relays+'</p>'+
    '<p class="note" data-amateur-sum="1">Amateur-Aufsteiger. '+amateur+'</p>'+
    '<div class="py"><div class="py-row">'+cards+'</div></div>';
}
function ansehenSheets(sec){
  const tabs=[['liste','Rangliste'],['wertung','Wertung']];
  return '<div class="sheets">'+tabs.map(function(s){
    return '<button type="button" class="sheet'+(sec===s[0]?' on':'')+'" data-an="'+s[0]+'">'+s[1]+'</button>';
  }).join('')+'</div>';
}
function ansehenFrame(sec, body){
  return '<div class="an-page"><div class="league-head"><h1>Ansehen</h1><p>Stand '+esc(ansehenStandText())+'</p></div>'+ansehenSheets(sec)+'<div class="tab-scroll">'+body+'</div></div>';
}
function ansehenRankHTML(){
  const end=window.FR_AN.end();
  const prevEnd=end-1;
  const ids=Object.keys(TEAMS).filter(function(id){ return !hidden(TEAMS[id]); });
  const rows=ids.map(function(id){
    const info=window.FR_AN.info(id, end);
    const prev=window.FR_AN.info(id, prevEnd).value;
    const p=ansehenBuckets(id);
    return {id:id, info:info, prev:prev, parts:p, liga:clubLeagueNow(id)||'Amateurliga', bl:TEAMS[id].bl||''};
  });
  rows.sort(function(a,b){ return b.info.value-a.info.value || showName(TEAMS[a.id].name).localeCompare(showName(TEAMS[b.id].name),'de'); });
  const rank={};
  rows.forEach(function(r,i){ rank[r.id]=i+1; });
  const prevRows=rows.map(function(r){ return {id:r.id, value:r.prev}; }).sort(function(a,b){ return b.value-a.value || showName(TEAMS[a.id].name).localeCompare(showName(TEAMS[b.id].name),'de'); });
  const prevRank={};
  prevRows.forEach(function(r,i){ prevRank[r.id]=i+1; });
  const ligaOpts=[''].concat(PY.map(function(l){ return l.name; })).concat(['Amateurliga']);
  const bls=[];
  rows.forEach(function(r){ if (r.bl && bls.indexOf(r.bl)<0) bls.push(r.bl); });
  bls.sort(function(a,b){ return a.localeCompare(b,'de'); });
  const tools='<div class="an-tools"><input id="anSearch" type="text" placeholder="Verein suchen" autocomplete="off" spellcheck="false"><select id="anLiga" aria-label="Liga"><option value="">Alle Ligen</option>'+ligaOpts.filter(Boolean).map(function(n){ return '<option>'+esc(n)+'</option>'; }).join('')+'</select><select id="anBl" aria-label="Bundesland"><option value="">Alle Bundesländer</option>'+bls.map(function(b){ return '<option>'+esc(b)+'</option>'; }).join('')+'</select><span class="muted" id="anCount">'+rows.length+' Vereine</span></div>';
  const body=rows.map(function(r){
    const t=TEAMS[r.id];
    const name=showName(t.name);
    const p=r.parts;
    const d=prevRank[r.id]-rank[r.id];
    const delta=d>0?'<span class="trend-up">▲'+d+'</span>':(d<0?'<span class="trend-down">▼'+(-d)+'</span>':'<span class="trend-same">–</span>');
    return '<tr class="an-row" data-anclub="'+r.id+'" data-name="'+esc(name.toLowerCase())+'" data-liga="'+esc(r.liga)+'" data-bl="'+esc(r.bl)+'"><td class="num">'+rank[r.id]+'</td><td class="num" data-sort="'+d+'">'+delta+'</td><td class="l"><button type="button" class="club-link" data-anclub="'+r.id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(name)+'"><span>'+esc(name)+'</span></button></td><td class="num">'+de2(p.liga)+'</td><td class="num">'+de2(p.dfb)+'</td><td class="num">'+de2(p.land)+'</td><td class="num">'+de2(p.titel)+'</td><td class="num">'+de2(p.aufstieg)+'</td><td class="num">'+de2(p.euro)+'</td><td class="num"><b>'+de2(p.sum)+'</b></td><td class="l liga-name">'+esc(r.liga)+'</td></tr>';
  }).join('');
  const note='<p class="note">'+esc(ansehenStageSentence())+'. Summe aus Liga, DFB-Pokal, Landespokal, Titeln und Europa. Der Amateur-Aufstieg steckt mit 4 Punkten in der Liga, ein Aufstiegsplatz einer gespielten Liga ebenfalls. Die Spalte Aufstieg bleibt deshalb leer. Ein Klick öffnet die Aufschlüsselung.</p>';
  return tools+note+'<table class="tbl stand" id="anList"><thead><tr><th>Rang</th><th class="trend" aria-label="Trend"></th><th class="l">Verein</th><th>Liga</th><th>DFB-Pokal</th><th>Landespokal</th><th>Titel</th><th>Aufstieg</th><th>Europa</th><th>Gesamt</th><th class="l">Aktuelle Liga</th></tr></thead><tbody>'+body+'</tbody></table>';
}
function ansehenGuideHTML(){
  const look=window.FR_AN.look;
  const names=look.names;
  const guide=view.anGuide||'1';
  const tabs=[['1','Bundesliga'],['2','2. Bundesliga'],['3','3. Liga'],['4','4. Liga'],['5','Regionalliga'],['6','Oberliga'],['7','Amateurliga'],['dfb','DFB-Pokal'],['alter','Alter']];
  const bar='<div class="an-switch">'+tabs.map(function(s){
    return '<button type="button" data-anguide="'+s[0]+'" class="'+(guide===s[0]?'on':'')+'">'+s[1]+'</button>';
  }).join('')+'</div>';
  let body='';
  if (guide==='dfb'){
    const rounds=['1. Runde','2. Runde','Achtelfinale','Viertelfinale','Halbfinale','Finale'];
    const dfb=rounds.map(function(r){ return '<tr><td class="l">'+r+'</td><td class="num">'+de2(look.A.dfb[r])+'</td></tr>'; }).join('');
    body='<div class="an-card"><h3>DFB-Pokal</h3><p class="note">Gezählt wird nur die erreichte Runde. Der Titel ist ein eigener Posten. Der FDGB-Pokal hat denselben Titelwert, ohne erfundene Runden. Europa steht extra: CL '+de2(look.A.euro.CL)+', EL '+de2(look.A.euro.EL)+', UECL '+de2(look.A.euro.UECL)+'. Supercup '+de2(look.A.supercup.title)+'.</p><table class="tbl"><thead><tr><th class="l">Runde</th><th>Punkte</th></tr></thead><tbody>'+dfb+'<tr><td class="l">Titel extra</td><td class="num">'+de2(look.A.dfb.title)+'</td></tr><tr><td class="l">Sieger insgesamt</td><td class="num">'+de2(look.A.dfb.Finale+look.A.dfb.title)+'</td></tr></tbody></table></div>';
  } else if (guide==='alter'){
    body='<div class="an-card"><h3>Stufen</h3><p class="note">Jahr 1 ist die jüngste abgeschlossene Saison. Jahr 1–5 und Jahr 6–10 sind feste Faktoren. Ab Jahr 11 fällt der Faktor jedes Jahr gleichmäßig bis zum Boden, die Stufe zeigt die Spanne. Ab Jahr 50 bleiben Rechner und importierte Platzierungen bei ×0,12. Titel verlieren jedes Jahr 1 Prozent und bleiben ab Jahr 60 bei ×0,40.</p></div>';
  } else if (guide==='7'){
    body='<div class="an-card"><h3>Amateurliga</h3><p class="note">Die Amateurliga wird nicht gespielt. Wer bleibt, bekommt keine Platzpunkte. Wer tatsächlich aufsteigt, bekommt einmal '+de2(look.A.amateurUp)+' Ligapunkte, ohne Meistertitel.</p></div>';
  } else {
    const level=+guide||1;
    const sample=look.sample(level);
    const n=sample?sample.size:18;
    const z=look.zone(level, n);
    let rows='';
    for (let pl=1; pl<=n; pl++){
      const liga=look.place(level, n, pl);
      const euro=look.euro(level, pl, false);
      const title=pl===1&&look.A.levels[level]?look.A.levels[level].title:0;
      let zone='Mittelfeld';
      if (z.up && pl<=z.up) zone='Aufstieg';
      else if (z.down && pl>z.safeLast) zone='Abstieg';
      else if (level===1 && pl<=7) zone='Europa';
      const euroCell=euro?euro.key+' '+de2(euro.pts):'–';
      rows+='<tr><td class="num">'+pl+'</td><td class="l">'+zone+'</td><td class="num">'+de2(liga)+'</td><td class="num">'+euroCell+'</td><td class="num">'+(title?de2(title):'–')+'</td><td class="num">'+de2(liga+(euro?euro.pts:0)+title)+'</td></tr>';
    }
    body='<div class="an-card"><h3>Ebene '+level+' · '+esc(names[level]||'')+'</h3><p class="note">Beispielstaffel mit '+n+' Plätzen. Historische Ligen nutzen die gespeicherte Ebene und ihre eigene Mannschaftszahl. Ein Aufstiegsplatz liegt 15 Prozent über dem besten Platz dahinter, ein Abstiegsplatz 10 Prozent unter dem letzten sicheren Platz. Platz 1 bekommt einen Meisterbonus, abgestuft nach Ebene und deutlich unter dem Bundesliga-Titel.</p><table class="tbl"><thead><tr><th>Platz</th><th class="l">Zone</th><th>Liga</th><th>Europa</th><th>Titel</th><th>Gesamt</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }
  return ansehenStageHTML()+bar+body;
}
function ansehenStandText(){
  const end=window.FR_AN.end();
  const y=end-window.FR_AN.base(end);
  const yy=String((y+1)%100).padStart(2,'0');
  return expandSeason(y+'/'+yy);
}
function ansehenStageBands(){
  const look=window.FR_AN.look;
  const end=window.FR_AN.end();
  const base=window.FR_AN.base(end);
  const bands=[[1,5,'Jahr 1–5'],[6,10,'Jahr 6–10'],[11,20,'Jahr 11–20'],[21,49,'Jahr 21–49'],[50,80,'Ab Jahr 50']];
  return bands.map(function(b){
    let rLo=Infinity, rHi=-Infinity, iLo=Infinity, iHi=-Infinity, tLo=Infinity, tHi=-Infinity;
    for (let jahr=b[0]; jahr<=b[1]; jahr++){
      const age=base+jahr-1;
      const rechner=look.seasonFactor(age, true, end);
      const importer=look.seasonFactor(age, false, end);
      const titel=look.titleFactor(age, true);
      if (rechner<rLo) rLo=rechner; if (rechner>rHi) rHi=rechner;
      if (importer<iLo) iLo=importer; if (importer>iHi) iHi=importer;
      if (titel<tLo) tLo=titel; if (titel>tHi) tHi=titel;
    }
    return {label:b[2], rechner:[rHi,rLo], importer:[iHi,iLo], titel:[tHi,tLo]};
  });
}
function ansehenFactorSpan(pair){
  const fmt=function(n){ return n===0?'×0':window.FR_AN.look.formatFactor(n); };
  const a=fmt(pair[0]), b=fmt(pair[1]);
  return a===b?a:(a+'–'+b);
}
function ansehenStageSentence(){
  return ansehenStageBands().map(function(r){
    const liga=ansehenFactorSpan(r.rechner);
    const importer=ansehenFactorSpan(r.importer);
    return r.label+' '+(liga===importer?liga:('Rechner '+liga+', Import '+importer));
  }).join(' · ');
}
function ansehenStageHTML(){
  const cards=ansehenStageBands().map(function(r){
    const liga=ansehenFactorSpan(r.rechner);
    const importer=ansehenFactorSpan(r.importer);
    const ligaLine=liga===importer
      ? '<span>Liga, Pokal, Europa <b>'+esc(liga)+'</b></span>'
      : '<span>Rechner <b>'+esc(liga)+'</b></span><span>Import <b>'+esc(importer)+'</b></span>';
    return '<div class="an-step"><b>'+esc(r.label)+'</b>'+ligaLine+'<span>Titel <b>'+esc(ansehenFactorSpan(r.titel))+'</b></span></div>';
  }).join('');
  return '<div class="an-steps">'+cards+'</div><p class="note">Jahr 1 ist die jüngste abgeschlossene Saison. Jahr 1–5 und Jahr 6–10 sind feste Faktoren. Ab Jahr 11 fällt der Faktor jedes Jahr, die Stufe zeigt die Spanne.</p>';
}
function ansehenClosedLines(lines){
  const end=window.FR_AN.end();
  const base=window.FR_AN.base(end);
  return (lines||[]).filter(function(l){
    if (base && l.age<base) return false;
    const y=parseInt(String(l.season).slice(0,4),10)||0;
    return !(base && y===end);
  });
}
function ansehenSeasonLabel(name){
  return /^\d{4}\/\d{2,4}$/.test(String(name||''))?expandSeason(name):String(name||'');
}
function ansehenShownLabel(label){
  const text=String(label||'');
  const m=text.match(/^(.*?)(\s+\d+\.(?:\/\d+)?)$/);
  if (!m || !m[1]) return text;
  return shownLeague(m[1])+m[2];
}
function ansehenDetailHTML(id){
  const info=window.FR_AN.info(id);
  const t=TEAMS[id];
  const p=ansehenBuckets(id);
  const kept=ansehenClosedLines(info.lines);
  const chart=donutHTML([
    {label:'Liga', value:p.liga, color:'#1d6b45'},
    {label:'Titel', value:p.titel, color:'#c4a15a'},
    {label:'DFB-Pokal', value:p.dfb, color:'#2f6f9f'},
    {label:'Landespokal', value:p.land, color:'#6d8f78'},
    {label:'Europa', value:p.euro, color:'#8a5a9a'}
  ]);
  const by={};
  const order=[];
  kept.forEach(function(l){
    if (!by[l.season]){ by[l.season]={season:l.season, liga:0, dfb:0, land:0, titel:0, euro:0, lines:[]}; order.push(l.season); }
    const row=by[l.season];
    if (row[l.kind]!=null) row[l.kind]+=l.today||0;
    row.lines.push(l);
  });
  const seasonRows=order.map(function(key){
    const r=by[key];
    r.sum=r.liga+r.dfb+r.land+r.titel+r.euro;
    const plain=r.lines.filter(function(l){ return l.kind!=='titel'; });
    const liga=plain.filter(function(l){ return l.kind==='liga'; })[0];
    r.factor=(liga||plain[0]||r.lines[0]||{}).factor;
    return r;
  });
  const seasons=seasonRows.map(function(r){
    const mark=window.FR_AN.look.formatFactor(r.factor==null?0:r.factor);
    return '<tr><td class="l">'+esc(ansehenSeasonLabel(r.season))+' <span class="w-mark">'+esc(mark)+'</span></td><td class="num">'+de2(r.liga)+'</td><td class="num">'+de2(r.dfb)+'</td><td class="num">'+de2(r.land)+'</td><td class="num">'+de2(r.titel)+'</td><td class="num">'+de2(r.euro)+'</td><td class="num"><b>'+de2(r.sum)+'</b></td></tr>';
  }).join('');
  const lines=kept.map(function(l){
    return '<tr><td class="l">'+esc(ansehenSeasonLabel(l.season))+'</td><td class="l">'+(l.src==='rechner'?'Rechner':'Import')+'</td><td class="l liga-name">'+esc(ansehenShownLabel(l.label))+'</td><td class="num">'+de2(l.original)+'</td><td class="num">'+l.age+'</td><td class="num">'+esc(window.FR_AN.look.formatFactor(l.factor))+'</td><td class="num">'+de2(l.today)+'</td></tr>';
  }).join('');
  return '<button type="button" class="bfv-back" data-anback="1">Zurück zur Rangliste</button><div class="an-hero"><div><div class="bfv-kicker">'+esc(showName(t.name))+'</div><div class="an-total">'+de2(info.value)+'</div><p class="note">Eine Zeile ist eine abgeschlossene Saison. Liga, DFB-Pokal und Landespokal sind die Platz- und Rundenpunkte. Titel stehen extra. Der Faktor steht hinter der Saison und in der Einzelposten-Tabelle.</p></div>'+chart+'</div>'+ansehenStageHTML()+'<h3>Saisons</h3><table class="tbl"><thead><tr><th class="l">Saison</th><th>Liga</th><th>DFB</th><th>Land</th><th>Titel</th><th>Europa</th><th>Summe</th></tr></thead><tbody>'+(seasons||'<tr><td class="l" colspan="7">Keine gespeicherten Erfolge.</td></tr>')+'</tbody></table><h3>Einzelposten</h3><table class="tbl"><thead><tr><th class="l">Saison</th><th class="l">Quelle</th><th class="l">Erfolg</th><th>Ursprung</th><th>Alter</th><th>Faktor</th><th>Beitrag</th></tr></thead><tbody>'+(lines||'<tr><td colspan="7">Keine Posten.</td></tr>')+'</tbody></table>';
}
function ansehenHTML(){
  const club=view.anClub;
  const sec=club?'liste':(view.sheet==='wertung'?'wertung':'liste');
  const body=club?ansehenDetailHTML(club):(sec==='wertung'?ansehenGuideHTML():ansehenRankHTML());
  return ansehenFrame(sec, body);
}
function pokalList(){
  return [{key:'dfb', name:'DFB-Pokal'}].concat(stateNames().map(function(st){ return {key:st, name:'Landespokal '+st}; }));
}
function crestTag(team, title){
  if (!team||!team.crest||team.crest.indexOf('undefined')>=0||!/\.\w+$/.test(team.crest)) return '';
  return '<img loading="lazy" class="rec-crest" src="'+esc(team.crest)+'" alt=""'+(title?' title="'+esc(title)+'"':'')+' onerror="this.remove()">';
}
function clubBit(id, crestAfter){
  const t=TEAMS[id];
  if (!t) return '';
  const name=showName(t.name);
  const crest=crestTag(t);
  const label='<span class="rec-name">'+esc(name)+'</span>';
  return '<button type="button" class="club-link rec-link" data-club="'+id+'">'+(crestAfter?label+crest:crest+label)+'</button>';
}
function panelHead(title){
  return '<h2 class="mini-title">'+esc(title)+'</h2>';
}
function leagueMatches(lid){
  const out=[];
  seasonsThrough().forEach(function(season){
    const pack=season.leagues&&season.leagues[lid];
    if (!pack) return;
    (pack.matches||[]).forEach(function(m){
      if (m.hg==null||m.ag==null) return;
      out.push({season:season.name, h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, md:m.md||0});
    });
  });
  return out;
}
function seasonStatRows(lid){
  const rows=[];
  seasonsThrough().forEach(function(season){
    const pack=season.leagues&&season.leagues[lid];
    if (!pack) return;
    tableOf(pack.teams, playedMatches(pack.matches||[])).forEach(function(r){
      if (!r.sp) return;
      rows.push({id:r.id, season:season.name, tg:r.tg, gt:r.gt, pkt:r.pkt});
    });
  });
  return rows;
}
function takeExtreme(list, score, high){
  let best=null, rows=[];
  list.forEach(function(row){
    const s=score(row);
    if (s==null || !isFinite(s)) return;
    if (best==null || (high?s>best:s<best)){ best=s; rows=[row]; }
    else if (s===best) rows.push(row);
  });
  return rows;
}
function streakTable(seasons){
  const open={}, best={S:[], U:[], N:[]};
  function close(id){
    const o=open[id];
    if (!o||!o.n) return;
    delete open[id];
    const row={id:id, len:o.n, season:o.start, endSeason:o.end, fromMd:o.fromMd, toMd:o.toMd};
    const bag=best[o.k];
    const same=function(r){ return r.id===id && r.season===o.start && r.endSeason===o.end && r.fromMd===o.fromMd && r.toMd===o.toMd; };
    if (!bag.length || o.n>bag[0].len) best[o.k]=[row];
    else if (o.n===bag[0].len && !bag.some(same)) bag.push(row);
  }
  (seasons||[]).forEach(function(season){
    const roster={};
    (season.teams||[]).forEach(function(id){ roster[id]=1; });
    Object.keys(open).forEach(function(id){ if (!roster[id]) close(id); });
    const steps={};
    (season.matches||[]).forEach(function(m){
      if (m.hg==null||m.ag==null) return;
      (steps[m.h]||(steps[m.h]=[])).push({k:resultLetter(m, m.h), md:m.md||0});
      (steps[m.a]||(steps[m.a]=[])).push({k:resultLetter(m, m.a), md:m.md||0});
    });
    Object.keys(steps).forEach(function(id){
      steps[id].sort(function(a,b){ return a.md-b.md || 0; });
      steps[id].forEach(function(step){
        const prev=open[id];
        if (prev && prev.k===step.k){ prev.n++; prev.end=season.name; prev.toMd=step.md; }
        else {
          if (prev) close(id);
          open[id]={k:step.k, n:1, start:season.name, end:season.name, fromMd:step.md, toMd:step.md};
        }
      });
    });
  });
  Object.keys(open).forEach(close);
  return best;
}
function leagueStreaks(lid){
  return streakTable(seasonsThrough().map(function(season){
    const pack=season.leagues&&season.leagues[lid];
    if (!pack) return null;
    return {name:season.name, teams:pack.teams||[], matches:(pack.matches||[]).filter(function(m){ return m.hg!=null&&m.ag!=null; })};
  }).filter(Boolean));
}
function holderBits(rows){
  const seen={};
  return rows.filter(function(r){ if (!r.id||seen[r.id]||!TEAMS[r.id]) return false; seen[r.id]=1; return true; }).map(function(r){ return clubBit(r.id); }).join('');
}
function recordTable(rows, note){
  if (!rows.length) return '<p class="muted rec-empty">Noch keine Spiele.</p>';
  return '<table class="tbl rec-tbl"><thead><tr><th>Rekord</th><th class="l">Verein</th><th>Wert</th></tr></thead><tbody>'+rows.map(function(r){
    return '<tr><td class="l">'+esc(r.label)+'</td><td class="l">'+r.who+'</td><td>'+r.value+'</td></tr>';
  }).join('')+'</tbody></table>'+(note?'<p class="rec-note">'+esc(note)+'</p>':'');
}
function matchValue(m){
  const d=Math.abs(m.hg-m.ag);
  const win=Math.max(m.hg, m.ag);
  return expandSeason(m.season)+' · '+m.hg+':'+m.ag+(d?(' · '+d+' Tore Unterschied'):'');
}
function streakLabel(r){
  const n=r.len||0;
  const a=expandSeason(r.season);
  const b=expandSeason(r.endSeason||r.season);
  const head=a+' ('+n+' '+(n===1?'Spiel':'Spiele')+'), Spieltag '+(r.fromMd||0);
  if (a===b) return head+' → Spieltag '+(r.toMd||0)+':';
  return head+' → '+b+', Spieltag '+(r.toMd||0)+':';
}
function matchPhrase(m){
  const md=(m.md||0)+'. Spieltag';
  return '<span class="rec-phrase"><span class="rec-lead">'+esc(expandSeason(m.season)+', '+md+':')+'</span>'+clubBit(m.h, true)+'<b class="rec-score">'+m.hg+':'+m.ag+'</b>'+clubBit(m.a, false)+'</span>';
}
function countPhrase(r, n){
  return '<span class="rec-phrase"><span class="rec-lead">'+esc(expandSeason(r.season)+': ('+n+')')+'</span>'+clubBit(r.id, false)+'</span>';
}
function streakPhrase(r){
  return '<span class="rec-phrase"><span class="rec-lead">'+esc(streakLabel(r))+'</span>'+clubBit(r.id, false)+'</span>';
}
function leagueRecordHTML(matches, stats, streaks, note, clubId, partsOnly){
  function block(label, html){
    if (!html) return '';
    return '<section class="rec-item"><h3 class="rec-label">'+esc(label)+'</h3><div class="rec-body">'+html+'</div></section>';
  }
  const win=partsOnly?[]:(clubId
    ? takeExtreme(matches, function(m){
        const pen=decidedWinner(m);
        const gf=m.h===clubId?m.hg:m.ag, ga=m.h===clubId?m.ag:m.hg;
        if (pen) return pen===clubId?gf:null;
        if (gf<=ga) return null;
        return (gf-ga)*1000+gf;
      }, true)
    : takeExtreme(matches.filter(function(m){ return m.hg!==m.ag || decidedWinner(m); }), function(m){ return Math.abs(m.hg-m.ag)*1000+Math.max(m.hg, m.ag); }, true));
  const rich=partsOnly?[]:takeExtreme(matches, function(m){ return m.hg+m.ag; }, true);
  function teamBlock(label, list, render){
    return block(label, list.map(render).join(''));
  }
  const html=''
    +(partsOnly?'':block('Höchster Sieg', win.map(matchPhrase).join(''))+block('Torreichstes Spiel', rich.map(matchPhrase).join('')))
    +teamBlock('Meiste Tore', takeExtreme(stats, function(r){ return r.tg; }, true), function(r){ return countPhrase(r, r.tg); })
    +teamBlock('Wenigste Tore', takeExtreme(stats, function(r){ return r.tg; }, false), function(r){ return countPhrase(r, r.tg); })
    +teamBlock('Meiste Gegentore', takeExtreme(stats, function(r){ return r.gt; }, true), function(r){ return countPhrase(r, r.gt); })
    +teamBlock('Wenigste Gegentore', takeExtreme(stats, function(r){ return r.gt; }, false), function(r){ return countPhrase(r, r.gt); })
    +teamBlock('Meiste Punkte', takeExtreme(stats, function(r){ return r.pkt; }, true), function(r){ return countPhrase(r, r.pkt); })
    +teamBlock('Wenigste Punkte', takeExtreme(stats, function(r){ return r.pkt; }, false), function(r){ return countPhrase(r, r.pkt); })
    +teamBlock('Längste Siegesserie', streaks.S||[], streakPhrase)
    +teamBlock('Längste Unentschieden-Serie', streaks.U||[], streakPhrase)
    +teamBlock('Längste Niederlagenserie', streaks.N||[], streakPhrase);
  if (partsOnly) return html;
  if (!html) return '<p class="muted rec-empty">Noch keine Spiele.</p>';
  return '<div class="rec-list">'+html+'</div>'+(note?'<p class="rec-note">'+esc(note)+'</p>':'');
}
function leagueRecordsHTML(lid){
  const note='Punkte sind die Ligapunkte, drei pro Sieg. Serien zählen nur die Spieltage dieser Liga und können über die Saison gehen. Ein Wechsel in eine andere Liga beendet die Serie. Fehlt der Verein eine Saison in dieser Liga, endet die Serie. Pokale zählen nicht.';
  return panelHead('Rekorde')+leagueRecordHTML(leagueMatches(lid), seasonStatRows(lid), leagueStreaks(lid), note);
}
function recordRows(matches, stats, streaks){
  const win=takeExtreme(matches.filter(function(m){ return m.hg!==m.ag || decidedWinner(m); }), function(m){ return Math.abs(m.hg-m.ag)*1000+Math.max(m.hg, m.ag); }, true);
  const rich=takeExtreme(matches, function(m){ return m.hg+m.ag; }, true);
  function teamRows(label, list, text){
    if (!list.length) return [];
    return [{label:label, who:holderBits(list), value:text(list[0])}];
  }
  return []
    .concat(win.length?[{label:'Höchster Sieg', who:holderBits(win.map(function(m){ return {id:decidedWinner(m)||(m.hg>m.ag?m.h:m.a)}; })), value:matchValue(win[0])}]:[])
    .concat(rich.length?[{label:'Torreichstes Spiel', who:holderBits([{id:rich[0].h},{id:rich[0].a}]), value:matchValue(rich[0])}]:[])
    .concat(teamRows('Meiste Tore', takeExtreme(stats, function(r){ return r.tg; }, true), function(r){ return r.tg+' Tore · '+expandSeason(r.season); }))
    .concat(teamRows('Wenigste Tore', takeExtreme(stats, function(r){ return r.tg; }, false), function(r){ return r.tg+' Tore · '+expandSeason(r.season); }))
    .concat(teamRows('Meiste Gegentore', takeExtreme(stats, function(r){ return r.gt; }, true), function(r){ return r.gt+' Gegentore · '+expandSeason(r.season); }))
    .concat(teamRows('Wenigste Gegentore', takeExtreme(stats, function(r){ return r.gt; }, false), function(r){ return r.gt+' Gegentore · '+expandSeason(r.season); }))
    .concat(teamRows('Meiste Punkte', takeExtreme(stats, function(r){ return r.pkt; }, true), function(r){ return r.pkt+' Punkte · '+expandSeason(r.season); }))
    .concat(teamRows('Wenigste Punkte', takeExtreme(stats, function(r){ return r.pkt; }, false), function(r){ return r.pkt+' Punkte · '+expandSeason(r.season); }))
    .concat(teamRows('Längste Siegesserie', streaks.S, function(r){ return r.len+' Siege · bis '+expandSeason(r.season); }))
    .concat(teamRows('Längste Unentschieden-Serie', streaks.U, function(r){ return r.len+' Unentschieden · bis '+expandSeason(r.season); }))
    .concat(teamRows('Längste Niederlagenserie', streaks.N, function(r){ return r.len+' Niederlagen · bis '+expandSeason(r.season); }));
}
function cupMatchList(key){
  const out=[];
  seasonsThrough().forEach(function(season){
    const cup=key==='dfb'?(season.cups&&season.cups.dfb):(season.cups&&season.cups.land&&season.cups.land[key]);
    (cup&&cup.rounds||[]).forEach(function(r){
      (r.played||[]).forEach(function(m){
        if (m.hg==null||m.ag==null) return;
        out.push({season:season.name, h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, ph:m.ph==null?null:m.ph, pa:m.pa==null?null:m.pa, winner:m.winner||''});
      });
    });
  });
  return out;
}
function cupChampionRows(key, liveOnly){
  const rows=[];
  if (key==='dfb'){
    ((window.FR_TITEL&&window.FR_TITEL.rows)||[]).forEach(function(r){
      if (!r||r.comp!=='dfb'||!r.id||!TEAMS[r.id]||hidden(TEAMS[r.id])) return;
      rows.push({season:titleSeasonLabel(r), id:r.id, sort:r.year||0, src:'echt'});
    });
  } else if (!liveOnly){
    ((window.FR_SCHAU&&window.FR_SCHAU.rows)||[]).forEach(function(r){
      if (!r||r.land!==key||r.assign===false||!r.id||!TEAMS[r.id]||hidden(TEAMS[r.id])) return;
      rows.push({season:r.season?expandSeason(r.season):titleSeasonLabel(r), id:r.id, sort:r.year||0, src:'echt'});
    });
  }
  seasonsThrough().forEach(function(season){
    if (!season.cups) return;
    const cup=key==='dfb'?season.cups.dfb:season.cups.land&&season.cups.land[key];
    if (cup&&cup.winner&&TEAMS[cup.winner]&&!hidden(TEAMS[cup.winner])) rows.push({season:expandSeason(season.name), id:cup.winner, sort:yearOf(season.name)+1, src:'rechner'});
  });
  rows.sort(function(a,b){ return b.sort-a.sort || String(b.season).localeCompare(String(a.season)); });
  return rows;
}
function cupFinalRows(key){
  const bag={};
  function add(id, season){
    if (!id||!TEAMS[id]||hidden(TEAMS[id])) return;
    const row=bag[id]||(bag[id]={id:id, n:0, seasons:[]});
    row.n++;
    if (row.seasons.indexOf(season)<0) row.seasons.push(season);
  }
  cupChampionRows(key).forEach(function(r){ add(r.id, r.season); });
  seasonsThrough().forEach(function(season){
    const cup=key==='dfb'?(season.cups&&season.cups.dfb):(season.cups&&season.cups.land&&season.cups.land[key]);
    const ends=cup?cupEnds(cup):null;
    if (ends&&ends.finalist) add(ends.finalist, expandSeason(season.name));
  });
  return Object.keys(bag).map(function(id){ return bag[id]; });
}
function cupRecordsHTML(key, title){
  const matches=cupMatchList(key);
  const win=takeExtreme(matches.filter(function(m){ return m.hg!==m.ag || decidedWinner(m); }), function(m){ return Math.abs(m.hg-m.ag)*1000+Math.max(m.hg, m.ag); }, true);
  const rich=takeExtreme(matches, function(m){ return m.hg+m.ag; }, true);
  const champs=cupChampionRows(key);
  const counts={};
  champs.forEach(function(r){ counts[r.id]=(counts[r.id]||0)+1; });
  const best=takeExtreme(Object.keys(counts).map(function(id){ return {id:id, n:counts[id]}; }), function(r){ return r.n; }, true);
  const fins=takeExtreme(cupFinalRows(key), function(r){ return r.n; }, true);
  const rows=[]
    .concat(win.length?[{label:'Höchster Sieg', who:holderBits(win.map(function(m){ return {id:decidedWinner(m)||(m.hg>m.ag?m.h:m.a)}; })), value:matchValue(win[0])}]:[])
    .concat(rich.length?[{label:'Torreichstes Spiel', who:holderBits([{id:rich[0].h},{id:rich[0].a}]), value:matchValue(rich[0])}]:[])
    .concat(best.length?[{label:'Rekordsieger', who:holderBits(best), value:best[0].n+' Titel'}]:[])
    .concat(fins.length?[{label:'Meiste Finalteilnahmen', who:holderBits(fins), value:String(fins[0].n)}]:[]);
  return panelHead('Rekorde')+recordTable(rows, title==='DFB-Pokal'
    ? 'Spielrekorde aus den ausgespielten Pokalspielen. Historische Sieger ohne Gegner zählen beim Titel, nicht beim Spielrekord. Der FDGB-Pokal bleibt eine eigene Liste.'
    : 'Spielrekorde aus den gespeicherten Spielen. Historische Sieger dieses Landes zählen beim Titel, wenn sie dem Verein zugeordnet sind.');
}
const CLUB_ALIAS={
  'Werder Bremen':'SV Werder Bremen',
  'Borussia M.Gladbach':'Borussia Mönchengladbach',
  'Meidericher SV':'MSV Duisburg',
  'SpVgg Greuther Fürth':'SpVgg Fürth',
  'Energie Cottbus':'FC Energie Cottbus',
  'TSG 1899 Hoffenheim':'TSG Hoffenheim',
  'Hansa Rostock':'FC Hansa Rostock',
  'SC Lokomotive Leipzig':'1. FC Lokomotive Leipzig',
  'Bayer 05 Uerdingen':'KFC Uerdingen 05',
  'Arminia Bielefeld':'DSC Arminia Bielefeld',
  'Alemannia Aachen':'TSV Alemannia Aachen',
  '1. FC Heidenheim':'1. FC Heidenheim 1846',
  'Dynamo Dresden':'SG Dynamo Dresden',
  'SV Elversberg':'SV 07 Elversberg',
  'VfL Bochum':'VfL Bochum 1848',
  'Würzburger Kickers':'FC Würzburger Kickers',
  'Preußen Münster':'SC Preußen Münster',
  'Eintracht Trier':'SV Eintracht Trier',
  'Wormatia Worms':'VfR Wormatia 08 Worms',
  'VfR Wormatia Worms':'VfR Wormatia 08 Worms',
  'SSVg Velbert':'SSVg Velbert 02',
  'BSV Rehden':'BSV Schwarz-Weiß Rehden',
  'BFC Preussen':'BFC Preussen 1894',
  'FC Germania Metternich':'FC Germania Metternich 1912',
  'Kehler FV':'Kehler FV 07',
  'Kickers Emden':'BSV Kickers Emden',
  'SSV Reutlingen':'SSV Reutlingen 05',
  'SV Weil':'SV Weil 1910',
  'TSG Backnang 1919':'TSG Backnang',
  'VfB Wissen':'VfB Wissen 1914',
  'SV Alemannia Waldalgesheim':'Alemannia Waldalgesheim',
  'SV Arminia Hannover':'Arminia Hannover',
  'SV Viktoria Goch':'Viktoria Goch',
  'Viktoria Aschaffenburg':'SV Viktoria Aschaffenburg',
  'Wacker Burghausen':'SV Wacker Burghausen',
  'Borussia Fulda':'SC Borussia Fulda',
  'Hertha Zehlendorf':'FC Hertha 03 Zehlendorf',
  'Türkgücü München':'SV Türkgücü München',
  '1. FC Rielasingen-Arlen':'FC Rielasingen-Arlen',
  'SC Wiedenbrück 2000':'SC Wiedenbrück',
  'SpVgg EGC Wirges':'SpVgg Eintracht Glas-Chemie Wirges',
  'Berliner FC Dynamo':'BFC Dynamo',
  'FC Rot-Weiß Erfurt':'Rot-Weiß Erfurt',
  'USC Paloma':'USC Paloma Hamburg',
  'SV Falkensee-Finkenkrug':'SV Falkensee Finkenkrug',
  'SC Weiche Flensburg':'SC Weiche Flensburg 08',
  'Rostocker FC':'Rostocker FC 1895',
  'Rot-Weiß Hasborn-Dautweiler':'Rot-Weiß Hasborn',
  'FC Berlin':'BFC Dynamo',
  'SV Wehen':'SV Wehen Wiesbaden',
  'LR Ahlen':'Rot Weiss Ahlen',
  'TuS Paderborn-Neuhaus':'SC Paderborn 07',
  'Hertha BSC Amateure':''
};
const CLUB_RENAME={
  'Meidericher SV':1,
  'SC Lokomotive Leipzig':1,
  'Bayer 05 Uerdingen':1,
  'SC Wiedenbrück 2000':1,
  'FC Berlin':1,
  'SV Wehen':1,
  'LR Ahlen':1,
  'TuS Paderborn-Neuhaus':1
};
function normClub(s){
  return String(s||'').toLowerCase().replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^a-z0-9]+/g,' ').trim();
}
let clubByNorm=null;
function resolveClub(name){
  if (!name || blocked(name)) return '';
  const alias=Object.keys(CLUB_ALIAS).filter(function(k){ return normClub(k)===normClub(name); })[0];
  if (alias!=null){
    if (!CLUB_ALIAS[alias]) return '';
    name=CLUB_ALIAS[alias];
  }
  if (!clubByNorm){
    clubByNorm={};
    Object.keys(TEAMS).forEach(function(id){
      const t=TEAMS[id];
      if (!t || hidden(t)) return;
      clubByNorm[normClub(t.name)]=id;
      clubByNorm[normClub(showName(t.name))]=id;
    });
  }
  const id=clubByNorm[normClub(name)]||'';
  if (!id || !TEAMS[id] || hidden(TEAMS[id])) return '';
  if (secondTeam(TEAMS[id].name)) return '';
  return id;
}
const CREST_BORROW={'hertha bsc amateure':'t011'};
function crestBorrow(name){
  const id=CREST_BORROW[normClub(name)];
  const t=id&&TEAMS[id];
  return t&&t.crest&&!blocked(t.name)?t:null;
}
function borrowedCrest(name, cls){
  const t=crestBorrow(name);
  if (!t) return '';
  return '<img loading="lazy" class="'+(cls||'rec-crest')+'" src="'+esc(t.crest)+'" alt="" title="'+esc(name)+'">';
}
function personHTML(name){
  if (!name || blocked(name)) return '';
  const id=resolveClub(name);
  if (id) return clubBit(id);
  return '<span class="sieger-name">'+borrowedCrest(name)+esc(name)+'</span>';
}
function listSeason(y){
  const s=String(y||'');
  if (s.indexOf('/')>=0) return expandSeason(s);
  return s;
}
function formerName(thenName, club){
  if (!thenName || !club) return '';
  const n=normClub(thenName);
  if (n===normClub(club.name) || n===normClub(showName(club.name))) return '';
  const key=Object.keys(CLUB_ALIAS).filter(function(k){ return normClub(k)===n; })[0];
  if (key && CLUB_ALIAS[key] && !CLUB_RENAME[key]) return '';
  return thenName;
}
function disputedName(name){
  const n=normClub(name);
  return n==='vfb leipzig' || n==='blau weiss 90 berlin' || n==='blau weiss 90'
    || n==='1 sc norderstedt' || n==='sc norderstedt'
    || n==='sc tasmania 1900 berlin' || n==='tasmania 1900 berlin' || n==='sv tasmania 1900 berlin'
    || n==='lueneburger sk'
    || n==='fc sachsen leipzig'
    || n==='eisenhuettenstaedter fc stahl' || n==='eisenhuettenstaedter stahl'
    || n==='fc bremerhaven' || n==='bremerhaven 93'
    || n==='tus celle fc' || n==='tus celle'
    || n==='sg wilmersdorf'
    || n==='fsv lok altmark stendal'
    || n==='hallescher fc'
    || n==='turbine halle' || n==='bsg turbine halle' || n==='sc turbine halle';
}
function legacySplit(name, season){
  const n=normClub(name);
  const y=parseInt(String(season||'').slice(0,4),10)||0;
  if (!y) return false;
  if ((n==='1 sc goettingen 05' || n==='goettingen 05' || n==='spvgg weiden' || n==='spvgg sv weiden') && y<2012) return true;
  if (n==='ssv ulm 1846' && y<2008) return true;
  if ((n==='kickers emden' || n==='bsv kickers emden') && y<2008) return true;
  return false;
}
function seasonStartYear(season){
  const y=parseInt(String(season||'').slice(0,4),10)||0;
  return y;
}
const OPEN_FROM={
  t555:1954,
  t059:1966,
  t220:1973,
  t089:2003,
  t126:2008,
  t493:1990,
  t189:1972,
  t226:1992
};
function openBefore(id, season){
  const from=OPEN_FROM[id];
  if (!from) return false;
  const y=seasonStartYear(season);
  return y>0 && y<from;
}
function heldBack(name, club, season, id){
  if (legacySplit(name, season) || openBefore(id, season)) return true;
  if (!disputedName(name)) return false;
  if (!club) return true;
  const n=normClub(name);
  const c=normClub(club.name);
  if (n===c) return false;
  return true;
}
function clubTitleRows(id){
  const t=TEAMS[id];
  if (!t || hidden(t) || id==='t697') return [];
  const rows=[];
  const seen={};
  function add(sort, season, comp, thenName){
    const key=season+'|'+comp;
    if (!season || !comp || seen[key]) return;
    seen[key]=1;
    rows.push({sort:sort, season:season, comp:comp, then:formerName(thenName, t), src:'echt'});
  }
  ((window.FR_TITEL&&window.FR_TITEL.rows)||[]).forEach(function(r){
    if (!r || r.id!==id || heldBack(r.original, t, r.year, id)) return;
    add(r.year||0, titleSeasonLabel(r), COMP[r.comp]||r.comp, r.original);
  });
  ((window.FR_SCHAU&&window.FR_SCHAU.rows)||[]).forEach(function(r){
    if (!r || r.id!==id || r.assign===false) return;
    if (heldBack(r.original, t, r.season, id) || secondTeam(r.original||'')) return;
    const comp=r.cupName||('Landespokal '+(r.land||''));
    add(r.year||0, r.season?expandSeason(r.season):titleSeasonLabel(r), comp, r.original);
  });
  const H=window.FR_HISTORY;
  if (H && H.rows && H.rows[id]){
    H.rows[id].forEach(function(r){
      if (+r[4]!==1) return;
      const liga=H.ligas[r[1]]||'';
      if (!liga || liga==='Bundesliga') return;
      if (legacySplit(t.name, H.seasons[r[0]]) || openBefore(id, H.seasons[r[0]])) return;
      add(yearOf(H.seasons[r[0]])+1, expandSeason(H.seasons[r[0]]), liga, '');
    });
  }
  ((window.FR_LISTEN&&window.FR_LISTEN.meister2)||[]).forEach(function(r){
    if (!r || heldBack(r.team, t, r.season, id) || secondTeam(r.team)) return;
    if (resolveClub(r.team)!==id) return;
    if (yearOf(r.season)>=2000) return;
    add(yearOf(r.season)+1, expandSeason(r.season), r.liga, '');
  });
  ((window.FR_ALT&&window.FR_ALT.rows)||[]).forEach(function(r){
    if (!r || (r.side && r.side!=='herren') || heldBack(r.team, t, r.season, id) || secondTeam(r.team) || resolveClub(r.team)!==id) return;
    const season=String(r.season).indexOf('/')>=0?expandSeason(r.season):r.season;
    const sort=String(r.season).indexOf('/')>=0?yearOf(r.season)+1:yearOf(r.season);
    add(sort, season, r.comp, r.team);
  });
  rows.sort(function(a,b){ return b.sort-a.sort || String(b.season).localeCompare(String(a.season)); });
  return rows;
}
function rechnerTitleRows(id){
  if (!TEAMS[id] || hidden(TEAMS[id]) || id==='t697') return [];
  const rows=[];
  seasonsThrough().forEach(function(season){
    if (!season || season.status!=='done') return;
    const seasonLabel=expandSeason(season.name);
    const sort=yearOf(season.name)+1;
    PY.forEach(function(l){
      const table=season.tables&&season.tables[l.id];
      if (!table || !table.some(function(r){ return r && r.id===id && r.pl===1 && r.sp; })) return;
      rows.push({sort:sort, season:seasonLabel, comp:l.name, src:'rechner'});
    });
    const cups=season.cups||{};
    if (cups.dfb && cups.dfb.winner===id) rows.push({sort:sort, season:seasonLabel, comp:'DFB-Pokal', src:'rechner'});
    Object.keys(cups.land||{}).forEach(function(st){
      const cup=cups.land[st];
      if (cup && cup.winner===id) rows.push({sort:sort, season:seasonLabel, comp:'Landespokal '+st, src:'rechner'});
    });
  });
  rows.sort(function(a,b){ return b.sort-a.sort || String(b.season).localeCompare(String(a.season)); });
  return rows;
}
function titleShares(comp){
  return comp==='Bundesliga' || comp==='2. Bundesliga' || comp==='DFB-Pokal' || String(comp).indexOf('Landespokal')===0;
}
function titleBucket(row){
  if (titleShares(row.comp)) return row.comp;
  return (row.src==='rechner'?'Rechner · ':'')+row.comp;
}
function titleSummary(id){
  const bag={};
  clubTitleRows(id).concat(rechnerTitleRows(id)).forEach(function(row){
    const label=titleBucket(row);
    const item=bag[label]||(bag[label]={label:label, n:0, seasons:[], cup:/Pokal/.test(label)});
    const mark=row.season+'|'+row.sort;
    if (item.seasons.some(function(s){ return s.mark===mark; })) return;
    item.seasons.push({season:row.season, sort:row.sort, mark:mark});
    item.n++;
  });
  const first=['Deutsche Meisterschaft','Bundesliga','2. Bundesliga','3. Bundesliga','4. Liga Nordost','4. Liga Südwest','Regionalliga Ost','DFB-Pokal','DDR-Meisterschaft','FDGB-Pokal'];
  return Object.keys(bag).map(function(k){ return bag[k]; }).sort(function(a,b){
    const ia=first.indexOf(a.label), ib=first.indexOf(b.label);
    if (ia>=0 || ib>=0) return (ia<0?99:ia)-(ib<0?99:ib);
    if (b.n!==a.n) return b.n-a.n;
    return a.label.localeCompare(b.label, 'de');
  });
}
function titleIcon(cup){
  if (cup) return '<svg class="title-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 1.5h6v3.2a3 3 0 0 1-6 0V1.5z" fill="none" stroke="#111" stroke-width="1.2"/><path d="M5 3H3.2a2.2 2.2 0 0 0 1.8 3.2M11 3h1.8A2.2 2.2 0 0 1 11 6.2" fill="none" stroke="#c6a43a" stroke-width="1.2"/><path d="M8 7.6v2.2M5.2 13.2h5.6" fill="none" stroke="#111" stroke-width="1.2"/></svg>';
  return '<svg class="title-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 1.6h9.6v2.2a4.8 4.8 0 0 1-9.6 0V1.6z" fill="#c6a43a" stroke="#111" stroke-width="1"/><path d="M8 8.6v2.1M5 13.4h6" fill="none" stroke="#111" stroke-width="1.2"/></svg>';
}
function titleCompShown(comp, keepPlayed){
  const n=String(comp||'');
  if (!n || /pokal|meisterschaft|supercup/i.test(n)) return n;
  if (n.indexOf('Rechner · ')===0) return n;
  if (n==='Bundesliga'||n==='2. Bundesliga'||n==='3. Liga'||n==='3. Bundesliga'||n==='4. Bundesliga'||n==='5. Liga Nordost'||n==='5. Liga Südwest') return n;
  if (keepPlayed && shownLeague(n)===n) return n;
  return 'Amateurliga';
}
function titleBagHTML(id){
  const merged={};
  const order=[];
  titleSummary(id).forEach(function(item){
    const label=titleCompShown(item.label, false);
    let dest=merged[label];
    if (!dest){
      dest={label:label, n:0, seasons:[], seen:{}, cup:/Pokal|Meisterschaft|Supercup/i.test(label)};
      merged[label]=dest;
      order.push(label);
    }
    item.seasons.forEach(function(s){
      if (dest.seen[s.mark]) return;
      dest.seen[s.mark]=1;
      dest.seasons.push(s);
      dest.n++;
    });
  });
  const items=order.map(function(k){ return merged[k]; }).filter(function(item){ return item.n; });
  if (!items.length) return '<p class="muted">Keine Titel.</p>';
  return '<div class="title-bag">'+items.map(function(item){
    const years=item.seasons.slice().sort(function(a,b){ return a.sort-b.sort || String(a.season).localeCompare(String(b.season)); }).map(function(s){ return s.season; });
    return '<span class="title-chip" tabindex="0">'+titleIcon(item.cup)+'<span class="title-n">'+item.n+'×</span><span class="title-name">'+esc(item.label)+'</span><span class="title-tip" role="tooltip">'+years.map(function(y){ return '<span class="title-yearbit">'+esc(y)+'</span>'; }).join('')+'</span></span>';
  }).join('')+'</div>';
}
function titleBoardHTML(id){
  const live=rechnerTitleRows(id);
  const real=clubTitleRows(id);
  return '<section class="title-sec"><h3>Rechner-Titel</h3>'+(live.length?titleYearHTML(live, true):'<p class="muted">Noch kein Titel im Rechner.</p>')+'</section>'
    +'<section class="title-sec"><h3>Echte Titel</h3>'+titleYearHTML(real, false)+'</section>'
    +'<section class="title-sec title-bag-sec"><h3>Titelsammlung</h3>'+titleBagHTML(id)+'</section>';
}
function promotedIds(season, lid){
  if (!season || season.status!=='done') return [];
  return transition(season).moves.filter(function(m){
    return m.type==='auf' && m.from===lid && !m.unter && TEAMS[m.id] && !hidden(TEAMS[m.id]);
  }).map(function(m){ return m.id; });
}
function winnerBlock(season, sort, places, src){
  return {season:season, sort:sort, places:places, src:src||''};
}
function winnerDepth(season, lid){
  if (lid==='BL') return 4;
  const l=L[lid];
  if (!l) return 1;
  if (l.share && season && season.tables){
    const n=promoShare(season, lid);
    return n>0?n:1;
  }
  return Math.max(1, l.up||1);
}
function tablePlaces(table, n){
  return (table||[]).filter(function(r){
    return r && r.sp && r.pl>=1 && r.pl<=n && TEAMS[r.id] && !hidden(TEAMS[r.id]);
  }).slice(0, n).map(function(r){ return {id:r.id, pl:r.pl}; });
}
function leagueWinnersHTML(lid){
  const blocks=[];
  const H=window.FR_HISTORY;
  if (lid==='BL' && H && H.ligas){
    const li=H.ligas.indexOf('Bundesliga');
    const by={};
    if (li>=0){
      Object.keys(H.rows||{}).forEach(function(id){
        if (!TEAMS[id]||hidden(TEAMS[id])) return;
        H.rows[id].forEach(function(r){
          if (r[1]!==li) return;
          const pl=+r[4];
          if (pl<1||pl>4) return;
          const season=H.seasons[r[0]];
          (by[season]||(by[season]=[])).push({id:id, pl:pl});
        });
      });
    }
    Object.keys(by).sort().forEach(function(season){
      blocks.push(winnerBlock(expandSeason(season), yearOf(season), by[season].sort(function(a,b){ return a.pl-b.pl; }), 'echt'));
    });
    ((window.FR_LISTEN&&window.FR_LISTEN.bl4)||[]).forEach(function(row){
      const places=(row.places||[]).filter(function(p){ return p && p.team && !blocked(p.team); }).map(function(p){
        return {name:p.team, pl:p.pl};
      });
      if (places.length) blocks.push(winnerBlock(expandSeason(row.season), yearOf(row.season), places, 'echt'));
    });
  } else if (lid==='BL2'){
    ((window.FR_LISTEN&&window.FR_LISTEN.auf2)||[]).forEach(function(row){
      const places=row.teams.map(function(name, i){ return {name:name, pl:i+1}; }).filter(function(p){ return p.name && !blocked(p.name); });
      if (places.length) blocks.push(winnerBlock(expandSeason(row.season), yearOf(row.season), places, 'echt'));
    });
  }
  seasonsThrough().forEach(function(season){
    if (season.status!=='done') return;
    const table=season.tables&&season.tables[lid];
    if (!table||!table.some(function(r){ return r.sp; })) return;
    const n=winnerDepth(season, lid);
    let places=tablePlaces(table, n);
    if (lid==='BL2'){
      const ids=promotedIds(season, lid);
      if (ids.length){
        const byId={};
        places.forEach(function(p){ byId[p.id]=p; });
        places=ids.map(function(id, i){
          return byId[id]||{id:id, pl:i+1};
        });
      }
    }
    if (!places.length) return;
    blocks.push(winnerBlock(expandSeason(season.name), yearOf(season.name), places, 'rechner'));
  });
  blocks.sort(function(a,b){ return b.sort-a.sort; });
  const hint=lid==='BL'?'':'Ältere Meister stehen hier, sobald sie vorliegen.';
  return panelHead('Siegerliste')+(blocks.length?winnerLines(blocks):'<p class="muted rec-empty">Noch keine Einträge.</p>')+(lid==='BL'?'':(hint&&!blocks.length?'<p class="rec-note">'+esc(hint)+'</p>':''));
}
function winnerMark(id, name){
  const t=id&&TEAMS[id];
  const label=name||(t?showName(t.name):'');
  if (!label || blocked(label)) return '';
  const crest=t?crestTag(t, label):'';
  if (t && crest) return '<button type="button" class="club-link sieger-crest" data-club="'+t.id+'" title="'+esc(label)+'">'+crest+'<span class="sieger-club">'+esc(label)+'</span><span class="sieger-tip">'+esc(label)+'</span></button>';
  if (t) return '<button type="button" class="club-link rec-link" data-club="'+t.id+'"><span class="rec-name">'+esc(label)+'</span></button>';
  return '<span class="sieger-name">'+borrowedCrest(label)+esc(label)+'</span>';
}
function winnerWho(p){
  if (p.id) return winnerMark(p.id);
  if (!p.name || blocked(p.name)) return '';
  const id=resolveClub(p.name);
  if (id) return winnerMark(id);
  return winnerMark('', p.name);
}
function winnerLines(blocks){
  // Feste Spalten je Platz, damit die Wappen über alle Jahre untereinander stehen
  const keyOf=function(p){ return p.pl?'p'+p.pl:'m'+(p.mark||''); };
  const cols=[], seen={};
  blocks.forEach(function(b){
    (b.places||[]).forEach(function(p){
      const k=keyOf(p);
      if (!seen[k]){ seen[k]={k:k, pl:+p.pl||0, n:cols.length}; cols.push(seen[k]); }
    });
  });
  cols.sort(function(a, b){
    if (a.pl&&b.pl) return a.pl-b.pl;
    if (a.pl||b.pl) return a.pl?-1:1;
    return a.n-b.n;
  });
  const rows=[];
  blocks.forEach(function(b){
    const cells={};
    let any=false;
    (b.places||[]).forEach(function(p){
      const who=winnerWho(p);
      if (!who) return;
      const k=keyOf(p);
      const pl=p.pl?String(p.pl)+'.':(p.mark||'');
      cells[k]=(cells[k]||'')+'<span class="sieger-bit">'+(pl?'<span class="sieger-pl">'+esc(pl)+'</span>':'')+who+'</span>';
      any=true;
    });
    if (!any) return;
    const real=b.src==='echt'?' hist-real':'';
    rows.push('<li class="sieger-line'+real+'" data-season="'+esc(b.season)+'" data-src="'+(b.src||'')+'"><span class="sieger-season">'+esc(b.season)+':</span>'+cols.map(function(c){
      return '<span class="sieger-cell">'+(cells[c.k]||'')+'</span>';
    }).join('')+'</li>');
  });
  if (!rows.length) return '<p class="muted rec-empty">Noch keine Einträge.</p>';
  return '<ol class="sieger-list" style="--sieger-cols:'+cols.length+'">'+rows.join('')+'</ol>';
}
function winnerTable(blocks){
  const rows=[];
  blocks.forEach(function(b){
    (b.places||[]).forEach(function(p){
      const pl=p.mark||(p.pl?String(p.pl):((p.id||p.name)?'Aufstieg':''));
      const who=p.id?clubBit(p.id):personHTML(p.name);
      if (!who && !pl) return;
      rows.push('<tr'+(b.src==='echt'?' class="hist-real"':'')+'><td data-sort="'+b.sort+'">'+esc(b.season)+'</td><td data-sort="'+(p.pl||(p.mark?0:99))+'">'+esc(pl)+'</td><td class="l">'+who+'</td></tr>');
    });
  });
  if (!rows.length) return '<p class="muted rec-empty">Noch keine Einträge.</p>';
  return '<table class="tbl stand sieger-tbl"><thead><tr><th>Saison</th><th>Platz</th><th class="l">Verein</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>';
}
function finalSide(name, home, forceId){
  if (!name || blocked(name)) return '';
  const id=forceId||resolveClub(name);
  const label=id?showName(TEAMS[id].name):name;
  const crest=id?'<img loading="lazy" class="ko-crest" src="'+esc(TEAMS[id].crest)+'" alt="">':borrowedCrest(name, 'ko-crest');
  const text='<span class="sieger-name">'+esc(label)+'</span>';
  const inner=home?text+crest:crest+text;
  const cls='final-side '+(home?'home':'away');
  if (id) return '<button type="button" class="club-link '+cls+'" data-club="'+id+'">'+inner+'</button>';
  return '<span class="'+cls+'">'+inner+'</span>';
}
function finalScore(r){
  if (r.h==null || r.a==null) return '';
  const nv=r.nv && !r.pen?' n.V.':'';
  const main='<b class="ko-score">'+r.h+':'+r.a+nv+'</b>';
  if (r.rh!=null && r.ra!=null){
    return main+'<span class="ko-pen">Wiederholung</span><b class="ko-score">'+r.rh+':'+r.ra+'</b>';
  }
  const pen=r.pen?'<span class="ko-pen">'+esc(r.pen)+' i.E.</span>':'';
  return pen+main;
}
function finalLi(r, winnerId){
  const played=r.s && !blocked(r.s) && r.h!=null;
  const home=finalSide(r.w, true, winnerId);
  const score=played?finalScore(r):'';
  const away=played?finalSide(r.s, false):'';
  const season=listSeason(r.y);
  const year=parseInt(String(season).slice(0,4),10)||0;
  const real=r.src==='rechner'?'':' hist-real';
  return '<li class="final-row'+real+'" data-sort0="'+year+'" data-sort1="'+esc(r.w||'')+'"><span class="top4-pl">'+esc(season)+'</span>'+home+'<span class="final-score'+(score?'':' is-empty')+'">'+score+'</span>'+away+'</li>';
}
function sortBlock(heads, listHtml){
  const bar='<div class="sortbar">'+heads.map(function(h,i){
    return '<button type="button" class="sort-th" data-listcol="'+i+'">'+h+'</button>';
  }).join('')+'</div>';
  return '<div class="sort-block">'+bar+listHtml+'</div>';
}
function titledId(comp, season, name){
  const hit=((window.FR_TITEL&&window.FR_TITEL.rows)||[]).filter(function(r){
    return r && r.comp===comp && titleSeasonLabel(r)===listSeason(season) && normClub(r.original)===normClub(name);
  })[0];
  if (!hit || !hit.id || disputedName(hit.original) || !TEAMS[hit.id] || hidden(TEAMS[hit.id])) return '';
  return hit.id;
}
function cupSiegerHTML(key){
  let body='';
  if (key==='dfb'){
    const finals=((window.FR_LISTEN&&window.FR_LISTEN.dfb)||[]).slice().reverse();
    let lis=finals.map(function(r){ return finalLi(r); }).join('');
    seasonsThrough().forEach(function(season){
      const cup=season.cups&&season.cups.dfb;
      if (!cup||!cup.winner||blocked(TEAMS[cup.winner]&&TEAMS[cup.winner].name)) return;
      const ends=cupEnds(cup);
      const rounds=(cup.rounds||[]);
      let fin=null;
      rounds.forEach(function(r){ if (r&&r.name==='Finale') fin=r; });
      const m=fin&&fin.played&&fin.played[0];
      const rec={y:season.name, w:showName(TEAMS[cup.winner].name), s:ends.finalist&&TEAMS[ends.finalist]?showName(TEAMS[ends.finalist].name):'', src:'rechner'};
      if (m && m.hg!=null){
        rec.h=m.hg; rec.a=m.ag;
        if (m.ph!=null && m.pa!=null) rec.pen=m.ph+':'+m.pa;
      }
      if (blocked(rec.s)){ rec.s=''; delete rec.h; delete rec.a; delete rec.pen; }
      lis=finalLi(rec)+lis;
    });
    body=lis?sortBlock(['Saison','Sieger'], '<ol class="top4">'+lis+'</ol>'):'';
  } else {
    const rows=cupChampionRows(key, true);
    body=rows.length?winnerTable(rows.map(function(r){ return {season:r.season, sort:r.sort, src:r.src, places:[{id:r.id, mark:'Sieger'}]}; })):'';
  }
  let extra='';
  if (key==='dfb'){
    const finals=((window.FR_LISTEN&&window.FR_LISTEN.fdgb)||[]).slice().reverse();
    extra='<h3 class="rec-season">FDGB-Pokal</h3>'+(finals.length?sortBlock(['Saison','Sieger'], '<ol class="top4">'+finals.map(function(r){
      const season=listSeason(r.y);
      return finalLi(r, titledId('fdgb', season, r.w));
    }).join('')+'</ol>'):'<p class="muted rec-empty">Keine zugeordneten Sieger.</p>');
  }
  return panelHead('Siegerliste')+(body||'<p class="muted rec-empty">Noch kein Sieger.</p>')+extra;
}
function leagueStates(lid){
  const lg=L[lid];
  if (!lg) return null;
  if (lg.states) return lg.states.slice();
  if (lg.half){
    const names=[];
    PY.forEach(function(l){
      if (l.half===lg.half && l.states) l.states.forEach(function(st){ if (names.indexOf(st)<0) names.push(st); });
    });
    return names;
  }
  return null;
}
function stateFeatures(names){
  const all=(window.FR_STATES&&window.FR_STATES.features)||[];
  if (!names) return all;
  const want={};
  names.forEach(function(n){ want[n]=1; });
  return all.filter(function(f){ return f.properties && want[f.properties.name]; });
}
function featureRings(feature){
  const g=feature&&feature.geometry;
  if (!g) return [];
  if (g.type==='Polygon') return g.coordinates||[];
  if (g.type==='MultiPolygon') return (g.coordinates||[]).reduce(function(acc, poly){ return acc.concat(poly||[]); }, []);
  return [];
}
function mapMany(ids, label, states){
  const feats=stateFeatures(states);
  const use=feats.length?feats:((window.FR_STATES&&window.FR_STATES.features)||[]);
  if (!use.length) return '<p class="empty">Kartendaten fehlen.</p>';
  const lat0=51.2, cos=Math.cos(lat0*Math.PI/180);
  const xy=function(lon, lat){ return [(lon-10.4)*cos, -(lat-lat0)]; };
  let minX=Infinity, minY=Infinity, maxX=-Infinity, maxY=-Infinity;
  use.forEach(function(f){
    featureRings(f).forEach(function(ring){
      ring.forEach(function(p){
        const point=xy(p[0], p[1]);
        if (point[0]<minX) minX=point[0];
        if (point[1]<minY) minY=point[1];
        if (point[0]>maxX) maxX=point[0];
        if (point[1]>maxY) maxY=point[1];
      });
    });
  });
  const W=640, H=760, pad=18;
  const sc=Math.min((W-2*pad)/(maxX-minX), (H-2*pad)/(maxY-minY));
  const px=function(lon, lat){
    const point=xy(lon, lat);
    return [(point[0]-minX)*sc+pad, (point[1]-minY)*sc+pad];
  };
  const paths=use.map(function(f){
    let d='';
    const g=f.geometry;
    const polys=g.type==='MultiPolygon'?g.coordinates:[g.coordinates];
    polys.forEach(function(poly){
      poly.forEach(function(ring){
        ring.forEach(function(p,i){
          const point=px(p[0], p[1]);
          d+=(i?'L':'M')+point[0].toFixed(1)+' '+point[1].toFixed(1);
        });
        d+='Z';
      });
    });
    return '<path d="'+d+'"><title>'+esc(f.properties.name)+'</title></path>';
  }).join('');
  const marks=[];
  (ids||[]).forEach(function(id){
    const c=coordOf(id);
    const t=TEAMS[id];
    if (!c||!t) return;
    const point=px(c.lon, c.lat);
    marks.push({x:point[0], y:point[1], name:showName(t.name), crest:t.crest});
  });
  const size=36;
  marks.forEach(function(m){ m.x0=m.x; m.y0=m.y; });
  // südliche Wappen liegen oben, so stapeln sie sich wie Stecknadeln
  marks.sort(function(a, b){ return a.y0-b.y0; });
  mapSpread(marks, size*mapGap(1), {x0:pad, y0:pad, x1:W-pad, y1:H-pad}, size);
  const crests=marks.map(function(m){
    const tip=esc(m.name);
    return '<g class="crest"><title>'+tip+'</title><image href="'+esc(m.crest)+'" data-x0="'+m.x0.toFixed(1)+'" data-y0="'+m.y0.toFixed(1)+'" x="'+(m.x-size/2).toFixed(1)+'" y="'+(m.y-size/2).toFixed(1)+'" width="'+size+'" height="'+size+'"></image></g>';
  }).join('');
  const tools='<div class="map-zoom"><button type="button" data-mapzoom="in" title="Hineinzoomen">+</button><button type="button" data-mapzoom="out" title="Herauszoomen">−</button><button type="button" data-mapzoom="reset" title="Ganze Karte">⤢</button></div>';
  return '<div class="map-fit"><svg class="de-map liga-map" viewBox="0 0 '+W+' '+H+'" data-w="'+W+'" data-h="'+H+'" data-size="'+size+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Karte '+esc(label||'')+'">'+paths+crests+'</svg>'+tools+'</div>';
}
// Wappen auseinanderschieben, bis sie sich nicht mehr überdecken (Startpunkt: echte Lage)
function mapSpread(marks, minD, box, size){
  marks.forEach(function(m){ m.x=m.x0; m.y=m.y0; });
  for (let n=0;n<30;n++){
    let moved=false;
    for (let i=0;i<marks.length;i++){
      for (let j=i+1;j<marks.length;j++){
        let dx=marks[j].x-marks[i].x, dy=marks[j].y-marks[i].y;
        if (Math.abs(dx)>=minD||Math.abs(dy)>=minD) continue;
        const dist=Math.sqrt(dx*dx+dy*dy)||0.01;
        if (dist>=minD) continue;
        const push=(minD-dist)/2;
        dx/=dist; dy/=dist;
        marks[i].x-=dx*push; marks[i].y-=dy*push;
        marks[j].x+=dx*push; marks[j].y+=dy*push;
        moved=true;
      }
    }
    if (!moved) break;
  }
  marks.forEach(function(m){
    m.x=Math.max(box.x0+size/2, Math.min(box.x1-size/2, m.x));
    m.y=Math.max(box.y0+size/2, Math.min(box.y1-size/2, m.y));
  });
}
// Zoomen und Verschieben der Ligakarten: Mausrad, Ziehen, Doppelklick, Knöpfe.
// Zoom gleitet weich zum Ziel. Die Wappen behalten ihre Größe auf dem Bildschirm,
// werden also im Verhältnis zur Karte kleiner und rücken an ihre echte Lage.
const MAP_ZOOM_MAX=24, MAP_PAN_SLACK=0.15;
function mapClamp(svg, v){
  const W=+svg.dataset.w, H=+svg.dataset.h;
  const w=Math.max(W/MAP_ZOOM_MAX, Math.min(W, v.w));
  const h=w*H/W;
  const mx=w*MAP_PAN_SLACK, my=h*MAP_PAN_SLACK;
  return {
    x:Math.max(-mx, Math.min(W-w+mx, v.x)),
    y:Math.max(-my, Math.min(H-h+my, v.y)),
    w:w
  };
}
function mapCur(svg){
  if (!svg._mapCur) svg._mapCur={x:0, y:0, w:+svg.dataset.w};
  return svg._mapCur;
}
function mapApply(svg, v, final){
  const W=+svg.dataset.w, H=+svg.dataset.h;
  svg._mapCur={x:v.x, y:v.y, w:v.w};
  svg.setAttribute('viewBox', v.x.toFixed(2)+' '+v.y.toFixed(2)+' '+v.w.toFixed(2)+' '+(v.w*H/W).toFixed(2));
  const k=W/v.w;
  // Wappen nur neu anordnen, wenn sich der Zoom merklich geändert hat (oder am Ende)
  if (final || !svg._mapK || Math.abs(k/svg._mapK-1)>0.04){
    if (svg._mapK!==k) mapRelayout(svg, k);
    svg._mapK=k;
  } else {
    mapResize(svg, k);
  }
  const box=svg.parentNode;
  if (box) box.classList.toggle('is-zoomed', k>1.001);
}
function mapMarks(svg){
  if (!svg._mapMarks){
    svg._mapMarks=Array.prototype.map.call(svg.querySelectorAll('.crest image'), function(el){
      return {el:el, x0:+el.dataset.x0, y0:+el.dataset.y0, x:+el.dataset.x0, y:+el.dataset.y0};
    });
  }
  return svg._mapMarks;
}
// Abstand der Wappen in Wappenbreiten: ganz herausgezoomt dürfen sie sich zur Hälfte
// überlappen, ab 4-fach Zoom stehen sie frei nebeneinander.
function mapGap(k){ return Math.min(1.07, 0.5+0.57*Math.max(0, k-1)/3); }
// Wappen sind auf dem Bildschirm immer gleich groß
function mapSizeAt(svg, k){ return (+svg.dataset.size||36)/k; }
function mapRelayout(svg, k){
  const size=mapSizeAt(svg, k);
  const marks=mapMarks(svg);
  mapSpread(marks, size*mapGap(k), {x0:0, y0:0, x1:+svg.dataset.w, y1:+svg.dataset.h}, size);
  mapResize(svg, k);
}
function mapResize(svg, k){
  const size=mapSizeAt(svg, k);
  mapMarks(svg).forEach(function(m){
    m.el.setAttribute('x', (m.x-size/2).toFixed(2));
    m.el.setAttribute('y', (m.y-size/2).toFixed(2));
    m.el.setAttribute('width', size.toFixed(2));
    m.el.setAttribute('height', size.toFixed(2));
  });
}
function mapAnimate(svg){
  if (svg._mapAnim) return;
  const step=function(){
    const c=mapCur(svg), t=svg._mapTarget;
    if (!t || !svg.isConnected){ svg._mapAnim=0; return; }
    const n={x:c.x+(t.x-c.x)*0.22, y:c.y+(t.y-c.y)*0.22, w:c.w*Math.pow(t.w/c.w, 0.22)};
    const done=Math.abs(t.w-n.w)<0.05 && Math.abs(t.x-n.x)<0.05 && Math.abs(t.y-n.y)<0.05;
    mapApply(svg, done?t:n, done);
    svg._mapAnim=done?0:requestAnimationFrame(step);
  };
  svg._mapAnim=requestAnimationFrame(step);
}
function mapGo(svg, v, smooth){
  const t=mapClamp(svg, v);
  svg._mapTarget=t;
  if (smooth) mapAnimate(svg);
  else { if (svg._mapAnim){ cancelAnimationFrame(svg._mapAnim); svg._mapAnim=0; } mapApply(svg, t, true); }
}
function mapPoint(svg, cx, cy){
  const m=svg.getScreenCTM();
  if (!m) return null;
  const pt=svg.createSVGPoint();
  pt.x=cx; pt.y=cy;
  return pt.matrixTransform(m.inverse());
}
function mapZoomAt(svg, factor, cx, cy){
  const c=mapCur(svg);
  const t=svg._mapTarget||c;
  // Punkt unter der Maus: aus der gerade gezeigten Ansicht in die Zielansicht umrechnen
  let p;
  if (cx==null) p={x:t.x+t.w/2, y:t.y+t.w*(+svg.dataset.h)/(+svg.dataset.w)/2};
  else {
    const q=mapPoint(svg, cx, cy);
    if (!q) return;
    const r=t.w/c.w;
    p={x:t.x+(q.x-c.x)*r, y:t.y+(q.y-c.y)*r};
  }
  const W=+svg.dataset.w;
  const w=Math.max(W/MAP_ZOOM_MAX, Math.min(W, t.w/factor));
  const f=w/t.w;
  mapGo(svg, {x:p.x-(p.x-t.x)*f, y:p.y-(p.y-t.y)*f, w:w}, true);
}
let mapDrag=null;
// Wappen unter der Maus nach vorne holen
document.addEventListener('mouseover', function(ev){
  const g=ev.target.closest&&ev.target.closest('svg.liga-map .crest');
  if (g && g.parentNode && g.parentNode.lastElementChild!==g) g.parentNode.appendChild(g);
});
document.addEventListener('wheel', function(ev){
  const svg=ev.target.closest&&ev.target.closest('svg.liga-map');
  if (!svg) return;
  ev.preventDefault();
  const dy=ev.deltaMode===1?ev.deltaY*16:ev.deltaY;
  mapZoomAt(svg, Math.pow(1.0018, -dy), ev.clientX, ev.clientY);
}, {passive:false});
document.addEventListener('dblclick', function(ev){
  const svg=ev.target.closest&&ev.target.closest('svg.liga-map');
  if (!svg) return;
  ev.preventDefault();
  mapZoomAt(svg, ev.shiftKey?0.5:2, ev.clientX, ev.clientY);
});
document.addEventListener('pointerdown', function(ev){
  const svg=ev.target.closest&&ev.target.closest('svg.liga-map');
  if (!svg||ev.button!==0) return;
  const c=mapCur(svg);
  mapDrag={svg:svg, id:ev.pointerId, px:ev.clientX, py:ev.clientY, x:c.x, y:c.y, w:(svg._mapTarget||c).w};
  svg.classList.add('is-dragging');
});
document.addEventListener('pointermove', function(ev){
  if (!mapDrag||ev.pointerId!==mapDrag.id) return;
  const d=mapDrag, svg=d.svg;
  const r=svg.getBoundingClientRect();
  const W=+svg.dataset.w, H=+svg.dataset.h;
  const c=mapCur(svg);
  const s=Math.max(c.w/r.width, (c.w*H/W)/r.height);
  mapGo(svg, {x:d.x-(ev.clientX-d.px)*s, y:d.y-(ev.clientY-d.py)*s, w:c.w}, false);
});
function mapDragEnd(ev){
  if (!mapDrag||ev.pointerId!==mapDrag.id) return;
  mapDrag.svg.classList.remove('is-dragging');
  mapDrag=null;
}
document.addEventListener('pointerup', mapDragEnd);
document.addEventListener('pointercancel', mapDragEnd);
document.addEventListener('click', function(ev){
  const btn=ev.target.closest&&ev.target.closest('[data-mapzoom]');
  if (!btn) return;
  const svg=btn.closest('.map-fit')&&btn.closest('.map-fit').querySelector('svg.liga-map');
  if (!svg) return;
  const how=btn.dataset.mapzoom;
  if (how==='reset') mapGo(svg, {x:0, y:0, w:+svg.dataset.w}, true);
  else mapZoomAt(svg, how==='in'?1.6:1/1.6);
});
function mapTab(ids, label, states){
  return '<div class="map-only">'+mapMany(ids, label, states)+'</div>';
}
function fillNote(cup){
  const f=cup&&cup.fill;
  if (!f) return '';
  const bye=cup.byes||0;
  const los=f.los?(' '+f.los+' Plätze sind das Los, 5 Prozent kaufmännisch gerundet, aus der Amateurliga. 128 Plätze ergeben 6.'):'';
  const vor=bye?(' '+bye+' Freilose für das höchste Ansehen, der Rest spielt die Vorrunde. Danach steht die nächstkleinere Zweierpotenz.'):(pow2(f.field)?' Das Feld ist eine Zweierpotenz.':'');
  return f.field+' Vereine. Bundesliga und 2. Bundesliga fehlen. 3. Liga, 4. Liga und Regionalliga '+f.liga+', Ansehen '+f.ansehen+', Los '+f.los+'.'+(f.all?' Alle Kandidaten des Landes sind dabei.':' Höchstens 128.')+los+vor;
}
function pow2(n){ return n>0 && (n&(n-1))===0; }
function dfbSeeded(cup){
  if (!cup) return false;
  if (cup.seeded) return true;
  const why=cup.reasons||{};
  return Object.keys(why).some(function(id){ return why[id]==='feld-2026'||why[id]==='nachruecker'; });
}
function dfbNote(cup){
  if (dfbSeeded(cup)) return 'Erste Saison: die Vereine der realen 1. Hauptrunde 2026/2027. Ein gesperrter Bundesligist fehlt, den Platz füllt der bestplatzierte noch freie Verein aus Bundesliga und 2. Bundesliga. Die Auslosung ist zufällig. Amateure haben bis zum Halbfinale Heimrecht gegen einen Profi. Das Finale ist Samstag 20:45 in Berlin, das Heimrecht dort zufällig.';
  if (cup&&cup.reasons) return 'Profitopf: die 32 besten Vereine aus Bundesliga und 2. Bundesliga der neuen Saison, gereiht nach der Abschlusstabelle der Vorsaison. Amateurtopf: 16 Landespokal-Plätze der Vorsaison und 16 weitere Plätze aus 2. Liga und 3. Liga. Amateure haben bis zum Halbfinale Heimrecht gegen einen Profi. Das Finale ist Samstag 20:45 in Berlin, das Heimrecht dort zufällig.';
  return 'Profitopf: Plätze 1 bis 32 der Pyramide, in der ersten Runde auswärts. Amateurtopf: die 16 Landespokal-Plätze und die Plätze 33 bis 48. Amateure haben bis zum Halbfinale Heimrecht gegen einen Profi. Das Finale ist Samstag 20:45 in Berlin, das Heimrecht dort zufällig.';
}
function koSide(id, home){
  const t=TEAMS[id];
  if (!t) return '';
  const name=showName(t.name);
  const crest='<img loading="lazy" class="ko-crest" src="'+esc(t.crest)+'" alt="" title="'+esc(name)+'">';
  const label='<span class="ko-name">'+esc(name)+'</span>';
  return '<div class="ko-side '+(home?'ko-home':'ko-away')+'">'+(home?label+crest:crest+label)+'</div>';
}
function koLine(m, key){
  const drawn=m.hg!=null&&m.ag!=null&&+m.hg===+m.ag;
  let pen='';
  if (drawn&&m.ph!=null&&m.pa!=null){
    const label=m.ph+':'+m.pa+' i.E.';
    if (key&&liveHere()){
      pen='<button type="button" class="ko-flag is-on is-pen" data-dec="label" data-cup="'+esc(key)+'">'+esc(label)+'</button>';
      if (decOpen===key){
        const home=TEAMS[m.h]?showName(TEAMS[m.h].name):'';
        const away=TEAMS[m.a]?showName(TEAMS[m.a].name):'';
        pen+=decisionPopup({ph:m.ph, pa:m.pa, error:decErr, homeName:home, awayName:away});
      }
    } else pen='<span class="ko-pen">'+esc(label)+'</span>';
  } else if (drawn&&key&&liveHere()){
    pen='<button type="button" class="ko-flag is-on is-ie" data-dec="label" data-cup="'+esc(key)+'">i.E.</button>';
  }
  return '<div class="ko-line">'+koSide(m.h, true)+'<span class="ko-mid">'+pen+'<b class="ko-score">'+(m.hg+':'+m.ag)+'</b></span>'+koSide(m.a, false)+'</div>';
}
function cupSlotText(slot, dfbFinal, date){
  const day=date?date.slice(8,10)+'.'+date.slice(5,7)+'.':'';
  if (dfbFinal) return 'Sa'+(day?' '+day:'')+' · 20:45 · Finale in Berlin';
  if (!slot) return '';
  const k=slot.kind==='top'?' · Topspiel':slot.kind==='konferenz'?' · Konferenz':slot.kind==='regional'?' · Regional':'';
  return slot.dow+(day?' '+day:'')+' · '+slot.time+k;
}
function cupCanEdit(){ return liveHere() && cur().status!=='done'; }
function cupClassLabel(id){
  const c=landClass(id, shown());
  if (c===3) return '3. Liga';
  if (c===4) return '4. Liga';
  if (c===5) return 'Regionalliga';
  return 'Amateurliga';
}
function cupRowHTML(m, key, live, klass){
  const ht=TEAMS[m.h], at=TEAMS[m.a];
  if (!ht||!at) return '';
  const score=m.hg==null||m.ag==null?'–:–':(m.hg+':'+m.ag);
  const opt={played:m.hg!=null&&m.ag!=null, level:m.hg!=null&&+m.hg===+m.ag, nv:!!m.nv, ph:m.ph, pa:m.pa};
  const k=decisionKind(opt);
  const label=k.kind==='pen'?k.label+' i.E.':k.label;
  const cls='ko-flag'+(k.on?' is-on':' is-off')+(k.kind==='ie'?' is-ie':'')+(k.kind==='pen'?' is-pen':'');
  const face=live
    ? '<button type="button" class="'+cls+'" data-dec="label" data-cup="'+esc(key)+'">'+esc(label)+'</button>'
    : '<span class="'+cls+'">'+esc(label)+'</span>';
  let pop='';
  if (live && decOpen===key && (k.kind==='ie'||k.kind==='pen')){
    pop=decisionPopup({ph:m.ph, pa:m.pa, error:decErr, homeName:showName(ht.name), awayName:showName(at.name)});
  }
  const dec='<span class="ko-decide">'+face+'</span>'+pop;
  const bump=function(side, dir, text){
    return '<button type="button" class="goal" data-cup-goal="'+esc(key)+'" data-side="'+side+'" data-dir="'+dir+'" aria-label="'+text+'">'+(dir>0?'+':'−')+'</button>';
  };
  const stack=function(side, more, less){ return '<span class="goal-col">'+bump(side,1,more)+bump(side,-1,less)+'</span>'; };
  const side=function(id, team, home){
    const sub=klass?cupClassLabel(id):(team.bl||'');
    return '<button type="button" class="club-link '+(home?'md-home':'md-away')+'" data-club="'+id+'"><span class="md-name">'+esc(showName(team.name))+'</span><span class="md-bl">'+esc(sub)+'</span></button>';
  };
  const crest=function(team){ return '<img loading="lazy" class="md-crest" src="'+esc(team.crest)+'" alt="" title="'+esc(showName(team.name))+'">'; };
  const result='<span class="md-stack">'+dec+'<span class="md-score">'+score+'</span></span>';
  const mid=live
    ? stack('h','Heimtor mehr','Heimtor weniger')+'<span class="md-rule"></span>'+result+'<span class="md-rule"></span>'+stack('a','Gasttor mehr','Gasttor weniger')
    : '<span></span><span class="md-rule"></span>'+result+'<span class="md-rule"></span><span></span>';
  const season=shown();
  const liga=function(id){ return '<span class="md-liga">'+esc(cupFieldLeague(season, id).name)+'</span>'; };
  return '<div class="md-row cup-row" data-home="'+m.h+'" data-away="'+m.a+'"><div class="md-side md-left">'+liga(m.h)+side(m.h, ht, true)+crest(ht)+'</div><div class="md-mid">'+mid+'</div><div class="md-side md-right">'+crest(at)+side(m.a, at, false)+liga(m.a)+'</div></div>';
}
function cupFieldLeague(season, id){
  // Liga des Vereins in der gezeigten Saison: Reihenfolge der Pyramide, darunter Unterbau
  if (season && season.leagues){
    for (let i=0;i<PY.length;i++){
      const pack=season.leagues[PY[i].id];
      if (pack && (pack.teams||[]).indexOf(id)>=0) return {key:PY[i].id, name:PY[i].name, order:i};
    }
  }
  // Unterbau: eine Gruppe je Bundesland, alphabetisch nach den Regionalligen
  const unter=(season&&season.unter)||[];
  for (let j=0;j<unter.length;j++){
    if ((unter[j].teams||[]).indexOf(id)>=0){
      const bl=(TEAMS[id]&&TEAMS[id].bl)||'';
      return bl?{key:'AM:'+bl, name:'Amateurliga '+bl, order:1000, sub:bl}:{key:'U'+j, name:shownLeague(unter[j].name), order:1001};
    }
  }
  return {key:'-', name:'Ohne Liga', order:99999};
}
function cupFieldGroup(season, ids){
  const groups={}, list=[];
  ids.forEach(function(id){
    if (!TEAMS[id]) return;
    const lg=cupFieldLeague(season, id);
    if (!groups[lg.key]){ groups[lg.key]={name:lg.name, order:lg.order, ids:[]}; list.push(groups[lg.key]); }
    groups[lg.key].ids.push(id);
  });
  list.sort(function(a,b){ return a.order-b.order || a.name.localeCompare(b.name,'de'); });
  return list.map(function(g){
    return '<div class="cf-liga"><h4 class="cf-liga-head">'+esc(g.name)+'<span class="cf-count">'+g.ids.length+'</span></h4><div class="cf-grid">'+g.ids.map(function(id){
      const t=TEAMS[id];
      return '<button type="button" class="club-link cf-club" data-club="'+id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt=""><span>'+esc(showName(t.name))+'</span></button>';
    }).join('')+'</div></div>';
  }).join('');
}
function cupFieldHTML(ids, cup){
  const season=shown();
  const all=(ids||[]).filter(function(id){ return TEAMS[id]; });
  if (!all.length) return '';
  const pots=cup&&cup.pots;
  if (pots && (pots.pro||[]).length && (pots.amateur||[]).length){
    const pro=pots.pro.filter(function(id){ return all.indexOf(id)>=0; });
    const am=all.filter(function(id){ return pro.indexOf(id)<0; });
    return '<div class="cf-pots">'
      +'<section class="cf-pot cf-pro"><h3 class="cf-pot-head">Profis<span class="cf-count">'+pro.length+'</span></h3>'+cupFieldGroup(season, pro)+'</section>'
      +'<section class="cf-pot cf-am"><h3 class="cf-pot-head">Amateure<span class="cf-count">'+am.length+'</span></h3>'+cupFieldGroup(season, am)+'</section>'
      +'</div>';
  }
  return '<div class="cf-pots cf-single"><section class="cf-pot"><h3 class="cf-pot-head">Teilnehmer<span class="cf-count">'+all.length+'</span></h3>'+cupFieldGroup(season, all)+'</section></div>';
}
function roundsHTML(cup, title, key){
  if (!cup) return panelHead(title)+'<p class="muted rec-empty">In dieser Saison ist der Pokal noch nicht ausgespielt.</p>';
  const season=shown();
  const kind=key==='dfb'?'dfb':'land';
  const live=cupCanEdit();
  const rounds=(cup.rounds||[]).map(function(r, i){ return {r:r, i:i}; }).reverse();
  const dowOrder={Fr:0, Sa:1, So:2, Mi:3, Do:4};
  const anyDrawn=rounds.some(function(pack){ return roundDrawn(pack.r); });
  const body=rounds.map(function(pack){
    const r=pack.r;
    if (!roundDrawn(r)) return '';
    const dfbFinal=key==='dfb' && r.name==='Finale';
    const groups=[];
    (r.played||[]).forEach(function(m, mi){
      const date=cupDateOf(season, cup, pack.i, m, kind);
      const label=cupSlotText(m.slot, dfbFinal, date);
      let g=null;
      for (let i=0;i<groups.length;i++) if (groups[i].label===label) g=groups[i];
      if (!g){ g={label:label, slot:m.slot, items:[]}; groups.push(g); }
      g.items.push({m:m, mi:mi});
    });
    groups.sort(function(a, b){
      const as=a.slot, bs=b.slot;
      if (!as) return 1;
      if (!bs) return -1;
      return (dowOrder[as.dow]-dowOrder[bs.dow]) || String(as.time).localeCompare(String(bs.time)) || String(as.kind||'').localeCompare(String(bs.kind||''));
    });
    const byes=(r.byes||[]).filter(function(id){ return TEAMS[id]; });
    const byeLine=byes.length?'<p class="note">Freilos: '+byes.map(function(id){ return esc(showName(TEAMS[id].name)); }).join(', ')+'</p>':'';
    const lines=groups.map(function(g){
      return (g.label?'<div class="slot-head">'+esc(g.label)+'</div>':'')+g.items.map(function(it){
        return cupRowHTML(it.m, 'cup|'+key+'|'+pack.i+'|'+it.mi, live, key!=='dfb');
      }).join('');
    }).join('');
    return '<h3 class="rec-season">'+esc(r.name)+'</h3>'+byeLine+lines;
  }).join('');
  const next=live?nextDrawIndex(cup):-1;
  const drawBtn=next>=0?'<p class="cup-actions"><button type="button" class="term-btn cup-draw" data-cupdraw="'+esc(key)+'">'+esc(cup.rounds[next].name)+' auslosen</button></p>':'';
  const field=!anyDrawn?cupFieldHTML(cup.entrants, cup):'';
  const note=key==='dfb'?dfbNote(cup):fillNote(cup)+' Jede Runde wird einzeln ausgelost. Der klassentiefere Verein hat Heimrecht, bei gleicher Klasse entscheidet das Los. Anstoß ist Samstag 15:00.';
  const ends=cupEnds(cup);
  const winner=ends.winner&&TEAMS[ends.winner]?clubBit(ends.winner):'';
  return panelHead(title)+(winner?'<p class="ko-winner">Sieger '+winner+'</p>':'')+'<p class="rec-note">'+esc(note)+'</p>'+drawBtn+field+'<div class="cup-board">'+body+'</div>';
}
function pokalHTML(){
  if (shown()===cur() && cur().status==='running') ensureRunningCups();
  const list=pokalList();
  const item=list[view.sub]||list[0];
  const season=shown();
  const cup=item.key==='dfb'?(season.cups&&season.cups.dfb):(season.cups&&season.cups.land&&season.cups.land[item.key]);
  const ids=cup&&cup.entrants?cup.entrants:[];
  const sheets=[['all','Paarungen'],['karte','Karte'],['rekorde','Rekorde'],['sieger','Siegerliste']];
  const bar='<div class="sheets">'+sheets.map(function(s){
    return '<button type="button" class="sheet'+((view.sheet||'all')===s[0]?' on':'')+'" data-sheet="'+s[0]+'">'+s[1]+'</button>';
  }).join('')+'</div>';
  const head='<div class="league-head"><h1>'+esc(item.name)+'</h1><p>'+esc(expandSeason(season.name))+'</p></div>'+bar;
  const sheet=view.sheet||'all';
  if (sheet==='karte') return head+mapTab(ids, item.name, item.key==='dfb'?null:[item.key]);
  if (sheet==='rekorde') return head+'<div class="tab-scroll">'+cupRecordsHTML(item.key, item.name)+'</div>';
  if (sheet==='sieger') return head+'<div class="tab-scroll">'+cupSiegerHTML(item.key)+'</div>';
  return head+'<div class="tab-scroll">'+roundsHTML(cup, item.name+' · '+expandSeason(season.name), item.key)+'</div>';
}
function unterHTML(){
  const u=(cur().unter||[])[view.sub];
  if (!u) return '<p class="empty">Keine Unterbau-Liga.</p>';
  const rows=(cur().status==='done'&&u.table?u.table:u.teams.map(function(id,i){ return {id:id, pl:i+1, sp:0, pkt:0, tg:0, gt:0}; }));
  const body=rows.map(function(r){
    const t=TEAMS[r.id];
    return '<tr><td>'+r.pl+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt="">'+esc(showName(t.name))+'</button></td><td>'+(r.sp||0)+'</td><td>'+(r.pkt||0)+'</td>'+ansehenTd(r.id)+'</tr>';
  }).join('');
  return '<div class="league-head"><h1>Amateurliga</h1><p>'+esc((L[u.parent]&&L[u.parent].name)||'')+'</p></div><table class="tbl stand"><thead><tr><th>Pl.</th><th class="l">Verein</th><th>Sp.</th><th>Pkt.</th><th class="an-h">Ansehen</th></tr></thead><tbody>'+body+'</tbody></table>';
}
function titleSeasonLabel(r){
  const y=+r.year||0;
  if (r.season && /^\d{4}\/\d{2,4}$/.test(String(r.season))) return expandSeason(r.season);
  if (!y) return '';
  const single=(r.comp==='ddr' && y>=1956 && y<=1960)
    || (r.comp==='fdgb' && [1949,1950,1955,1956,1957,1958,1959,1960].indexOf(y)>=0)
    || (r.comp==='dfb' && (y<=1943 || (y>=1956 && y<=1963)));
  if (single) return String(y);
  return (y-1)+'/'+y;
}
function expandSeason(s){
  const m=String(s||'').match(/^(\d{4})\/(\d{2,4})$/);
  if (!m) return s||'';
  const start=+m[1];
  let end=+m[2];
  if (end<100){
    end=Math.floor(start/100)*100+end;
    if (end<=start) end+=100;
  }
  return start+'/'+end;
}
function titleYearHTML(titles, keepPlayed){
  if (!titles.length) return '<p class="muted">Keine gespeicherten Titel.</p>';
  const groups=[];
  const index={};
  titles.forEach(function(r){
    const key=r.season;
    if (!index[key]){
      index[key]={season:key, sort:r.sort||0, items:[]};
      groups.push(index[key]);
    }
    index[key].items.push(r);
    if ((r.sort||0)>index[key].sort) index[key].sort=r.sort;
  });
  groups.sort(function(a,b){ return b.sort-a.sort || String(b.season).localeCompare(String(a.season),'de'); });
  return '<ul class="title-years">'+groups.map(function(g){
    const seen={};
    const bits=g.items.filter(function(r){
      const key=titleCompShown(r.comp, keepPlayed)+(r.then?'|'+r.then:'');
      if (seen[key]) return false;
      seen[key]=1;
      return true;
    }).map(function(r){
      return '<span class="title-comp">'+esc(titleCompShown(r.comp, keepPlayed))+(r.then?' ('+esc(r.then)+')':'')+'</span>';
    }).join('<span class="title-dot"> · </span>');
    return '<li class="title-year"><span class="title-season">'+esc(g.season)+'</span><span class="title-dot"> · </span>'+bits+'</li>';
  }).join('')+'</ul>';
}
function displayLiga(name, lid){
  if (lid && L[lid]) return L[lid].name;
  return shownLeague(name);
}
function clubBackHash(){
  if (view.mode==='VI') return view.vi?'#i/'+view.vi+'/'+(view.tab||'ueb'):'#i';
  if (view.mode==='AN') return '#m/AN/'+(view.sheet==='wertung'?'wertung':'liste')+(view.anClub?'/'+view.anClub:'');
  if (view.mode==='IN') return '#m/IN/0';
  if (view.mode==='REG') return '#m/REG/0';
  if (view.mode==='RE' || view.mode==='AM' || view.mode==='PK') return '#m/'+view.mode+'/'+(view.sub||0);
  if (L[view.mode] || (NAV.find(function(n){ return n.id===view.mode && n.ids; }))) return '#m/'+view.mode+'/'+(view.sub||0);
  return '#m/BL/0';
}
function clubCrest(team, cls){
  if (!team || !team.crest) return '';
  return '<img loading="lazy" class="'+(cls||'')+'" src="'+esc(team.crest)+'" alt="" title="'+esc(showName(team.name))+'" onerror="this.remove()">';
}
function faceHTML(id, home){
  const t=TEAMS[id];
  const name=t?showName(t.name):'';
  const label='<span class="face-name">'+esc(name)+'</span>';
  const img=t&&t.crest&&!hidden(t)?clubCrest(t):'';
  const inner=home?label+img:img+label;
  if (!t || hidden(t)) return '<span class="face '+(home?'face-home':'face-away')+'">'+label+'</span>';
  return '<button type="button" class="club-link face '+(home?'face-home':'face-away')+'" data-club="'+id+'">'+inner+'</button>';
}
function faceLine(m){
  return '<span class="face-line">'+faceHTML(m.h, true)+'<b class="face-score">'+m.hg+':'+m.ag+'</b>'+faceHTML(m.a, false)+'</span>';
}
function playedPlace(teams, matches, id){
  const row=tableOf(teams||[], playedMatches(matches||[])).filter(function(r){ return r.id===id; })[0];
  if (!row||!row.sp) return null;
  return row.pl;
}
function unterFixtures(u){
  if (u.matches&&u.matches.length) return u.matches;
  return (u.pack||[]).map(function(m){
    if (!m||m.length<4) return null;
    return {h:m[0], a:m[1], hg:m[2], ag:m[3], md:+m[4]||0};
  }).filter(Boolean);
}
function clubShownZone(z){
  if (z==='auf-extra') return 'auf';
  if (z==='ab-extra') return 'ab';
  return z||'';
}
function historyZone(row, next){
  if (row.pl==null) return '';
  let z='';
  if (row.lid && L[row.lid] && row.n && row.seasonObj) z=zone(row.lid, row.pl, row.n, row.seasonObj);
  else if (row.liga==='Bundesliga' && row.n) z=zone('BL', row.pl, row.n);
  else if (row.liga==='2. Bundesliga' && row.n) z=zone('BL2', row.pl, row.n);
  else if ((row.liga==='3. Liga' || row.liga==='3. Bundesliga') && row.n) z=zone('BL3', row.pl, row.n);
  else if (row.liga==='4. Liga Nordost' && row.n) z=zone('L4NO', row.pl, row.n);
  else if (row.liga==='4. Liga Südwest' && row.n) z=zone('L4SW', row.pl, row.n);
  else if (row.liga==='Regionalliga Ost' && row.n) z=zone('RGNO', row.pl, row.n);
  if (z) return z;
  if (next && row.level!=null && next.level!=null && +next.level!==+row.level) return +next.level<+row.level?'auf':'ab';
  return '';
}
function clubHistory(id){
  const by={};
  historyRows(id).forEach(function(r){
    by[r.season]={season:r.season, liga:r.liga, lid:'', level:r.ebene, n:r.n, pl:r.pl, src:'hist'};
  });
  seasonsThrough().forEach(function(season){
    let hit=null;
    PY.forEach(function(l){
      const pack=season.leagues&&season.leagues[l.id];
      const teams=(pack&&pack.teams)||[];
      if (teams.indexOf(id)<0) return;
      hit={season:season.name, liga:l.name, lid:l.id, level:l.level, n:teams.length, pl:playedPlace(teams, pack.matches||[], id), src:'rechner', seasonObj:season};
    });
    if (!hit) (season.unter||[]).forEach(function(u){
      const teams=u.teams||[];
      if (teams.indexOf(id)<0) return;
      hit={season:season.name, liga:u.name, lid:'', level:u.level||7, n:teams.length, pl:playedPlace(teams, unterFixtures(u), id), src:'rechner', seasonObj:season};
    });
    if (hit) by[hit.season]=hit;
  });
  const rows=Object.keys(by).map(function(k){ return by[k]; });
  const byYear={};
  rows.forEach(function(r){ byYear[yearOf(r.season)]=r; });
  rows.forEach(function(r){ r.zone=historyZone(r, byYear[yearOf(r.season)+1]||null); });
  rows.sort(function(a,b){ return a.season<b.season?1:-1; });
  return rows;
}
function clubNow(id){
  const season=cur();
  let hit=null;
  PY.forEach(function(l){
    const teams=(season.leagues&&season.leagues[l.id]&&season.leagues[l.id].teams)||[];
    if (teams.indexOf(id)>=0) hit={name:l.name, lid:l.id, level:l.level};
  });
  if (hit) return hit;
  (season.unter||[]).forEach(function(u){
    if ((u.teams||[]).indexOf(id)>=0) hit={name:u.name, lid:'', level:u.level||7};
  });
  return hit;
}
function seasonPlayed(season){
  const ev=[];
  if (!season) return ev;
  PY.forEach(function(l){
    const pack=season.leagues&&season.leagues[l.id];
    if (!pack) return;
    (pack.matches||[]).forEach(function(m){
      if (m.hg==null||m.ag==null) return;
      ev.push({comp:l.id, name:l.name, league:true, lid:l.id, level:l.level, md:+m.md||0, h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, season:season.name});
    });
  });
  (season.unter||[]).forEach(function(u){
    const list=[];
    if (u.matches&&u.matches.length) u.matches.forEach(function(m){
      if (m.hg==null||m.ag==null) return;
      list.push({h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, md:+m.md||0});
    });
    else (u.pack||[]).forEach(function(m){
      if (!m||m[2]==null||m[3]==null) return;
      list.push({h:m[0], a:m[1], hg:+m[2], ag:+m[3], md:+m[4]||0});
    });
    list.forEach(function(m){
      ev.push({comp:'u:'+(u.id||u.name), name:u.name, league:true, lid:'', level:u.level||7, md:m.md, h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, season:season.name, amateur:true});
    });
  });
  function cups(cup, comp, name){
    (cup&&cup.rounds||[]).forEach(function(r, ri){
      (r.played||[]).forEach(function(m){
        if (m.hg==null||m.ag==null) return;
        ev.push({comp:comp, name:name, league:false, lid:'', level:null, md:ri+1, round:r.name||'', h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, ph:m.ph==null?null:m.ph, pa:m.pa==null?null:m.pa, winner:m.winner||'', season:season.name});
      });
    });
  }
  if (season.cups){
    cups(season.cups.dfb, 'dfb', 'DFB-Pokal');
    Object.keys(season.cups.land||{}).forEach(function(st){
      cups(season.cups.land[st], 'land:'+st, 'Landespokal '+st);
    });
  }
  ['L4NO','L4SW'].forEach(function(id){
    const tie=season.relegation && season.relegation[id];
    (tie&&tie.legs||[]).forEach(function(m, i){
      if (!m || m.hg==null || m.ag==null) return;
      const g=tieGoals(tie);
      const pens=i===1 && g && g.gf===g.ga && +m.hg===+m.ag && tie.ph!=null && tie.pa!=null && +tie.ph!==+tie.pa;
      ev.push({comp:'rel:'+id, name:'Relegation', league:false, relegation:true, lid:'', level:null, md:i+1, round:i?'Rückspiel':'Hinspiel', h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, ph:pens?tie.ph:null, pa:pens?tie.pa:null, winner:pens?(tie.winner||''):'', season:season.name});
    });
  });
  return ev;
}
function sideTally(events, id){
  const b={sp:0, s:0, u:0, n:0, tg:0, gt:0};
  (events||[]).forEach(function(ev){
    const home=ev.h===id;
    const gf=home?+ev.hg:+ev.ag, ga=home?+ev.ag:+ev.hg;
    b.sp++; b.tg+=gf; b.gt+=ga;
    const res=sideCode(ev, id);
    if (res==='s') b.s++;
    else if (res==='n') b.n++;
    else b.u++;
  });
  return b;
}
function addTally(into, row){
  into.sp+=row.sp; into.s+=row.s; into.u+=row.u; into.n+=row.n; into.tg+=row.tg; into.gt+=row.gt;
}
function meetings(id, opp){
  const rows=[];
  seasonsThrough().forEach(function(season){
    seasonPlayed(season).forEach(function(ev){
      if ((ev.h===id&&ev.a===opp)||(ev.a===id&&ev.h===opp)) rows.push(ev);
    });
  });
  rows.sort(function(a,b){
    if (a.season!==b.season) return a.season<b.season?1:-1;
    return (b.md||0)-(a.md||0);
  });
  return rows;
}
function eventLigaName(ev){
  if (!ev.league) return ev.name||'';
  return displayLiga(ev.name, ev.lid, ev.level);
}
function h2hGroups(id, opp){
  const events=meetings(id, opp);
  const bag={};
  const order=[];
  events.forEach(function(ev){
    const label=ev.relegation?'Relegation':eventLigaName(ev);
    const key=(ev.relegation?'rel:':(ev.league?'liga:':'pokal:'))+label;
    if (!bag[key]){
      bag[key]={key:key, name:label, league:!!ev.league && !ev.relegation, relegation:!!ev.relegation, sp:0, s:0, u:0, n:0, tg:0, gt:0};
      order.push(key);
    }
    addTally(bag[key], sideTally([ev], id));
  });
  const comps=order.map(function(k){ return bag[k]; }).sort(function(a,b){
    const rank=function(r){ return r.relegation?1:(r.league?0:2); };
    const d=rank(a)-rank(b);
    if (d) return d;
    return a.name.localeCompare(b.name, 'de');
  });
  const liga={name:'Liga gesamt', league:true, sp:0, s:0, u:0, n:0, tg:0, gt:0};
  const pokal={name:'Pokal gesamt', league:false, sp:0, s:0, u:0, n:0, tg:0, gt:0};
  const all={name:'Gesamt', sp:0, s:0, u:0, n:0, tg:0, gt:0};
  comps.forEach(function(r){
    if (!r.relegation) addTally(r.league?liga:pokal, r);
    addTally(all, r);
  });
  return {events:events, comps:comps, liga:liga, pokal:pokal, all:all};
}
function tallyCells(r){
  return '<td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td>';
}
function h2hFilter(q){
  const list=document.getElementById('h2hList');
  const input=document.getElementById('h2hSearch');
  if (!list||!input) return;
  const needle=String(q||'').trim().toLowerCase();
  Array.prototype.forEach.call(list.children, function(li){
    li.hidden=!!needle && li.textContent.toLowerCase().indexOf(needle)<0;
  });
  list.hidden=false;
}
function h2hClose(){
  const list=document.getElementById('h2hList');
  if (list) list.hidden=true;
}
function h2hPicker(id, opp){
  const cur=opp&&TEAMS[opp]?TEAMS[opp]:null;
  const items=clubList().filter(function(oid){ return oid!==id; }).map(function(oid){
    const t=TEAMS[oid];
    const name=showName(t.name);
    return '<li><button type="button" class="vi-opt" data-h2h-pick="'+oid+'">'+clubCrest(t)+'<span>'+esc(name)+'</span></button></li>';
  }).join('');
  return '<div class="vi-combo h2h-combo" id="h2hCombo">'+clubCrest(cur, 'vi-combo-crest')+'<input id="h2hSearch" class="vi-search" type="text" autocomplete="off" spellcheck="false" placeholder="Gegner suchen" value="'+(cur?esc(showName(cur.name)):'')+'"><ul id="h2hList" class="vi-list" hidden>'+items+'</ul></div>';
}
function clubCompareHTML(id){
  const opp=view.opp;
  let body=h2hPicker(id, opp);
  if (!opp) body+='<p class="note">Einen anderen Verein wählen. Die Bilanz zählt Liga und Pokal, aufgeschlüsselt und gesamt.</p>';
  else {
    const g=h2hGroups(id, opp);
    if (!g.events.length) body+='<p class="note">Noch keine Spiele gegen '+esc(showName(TEAMS[opp].name))+'.</p>';
    else {
      const head='<tr><th class="l">Wettbewerb</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th></tr>';
      const rows=g.comps.map(function(r){
        return '<tr data-h2h="'+esc(r.key)+'"><td class="l">'+esc(r.name)+'</td>'+tallyCells(r)+'</tr>';
      }).join('');
      const sums=[g.liga, g.pokal, g.all].map(function(r){
        const key=r.name==='Liga gesamt'?'liga':r.name==='Pokal gesamt'?'pokal':'gesamt';
        return '<tr class="h2h-sum" data-h2h="'+key+'"><td class="l">'+esc(r.name)+'</td>'+tallyCells(r)+'</tr>';
      }).join('');
      const games=g.events.map(function(ev){
        const when=ev.league?((ev.md||0)+'. Spieltag'):(ev.round||'Pokal');
        const comp=ev.relegation?'Relegation':eventLigaName(ev);
        const line='<span class="face-line h2h-line">'+faceHTML(ev.h, true)+'<b class="face-score">'+ev.hg+':'+ev.ag+'</b>'+faceHTML(ev.a, false)+'</span>';
        return '<tr><td>'+esc(expandSeason(ev.season))+'</td><td class="l h2h-comp">'+esc(comp)+'</td><td>'+esc(when)+'</td><td class="h2h-meet">'+line+'</td></tr>';
      }).join('');
      body+='<table class="tbl stand vi-table h2h-bal"><thead>'+head+'</thead><tbody>'+rows+sums+'</tbody></table>';
      body+='<h3 class="mini-title">Spiele</h3><table class="tbl stand vi-table h2h-games"><thead><tr><th>Saison</th><th class="l">Wettbewerb</th><th>Spieltag / Runde</th><th class="l">Begegnung</th></tr></thead><tbody>'+games+'</tbody></table>';
    }
  }
  return '<div class="club-pad">'+body+'</div>';
}
function clubLeagueSeasons(id){
  const out=[];
  seasonsThrough().forEach(function(season){
    let hit=null;
    PY.forEach(function(l){
      const pack=season.leagues&&season.leagues[l.id];
      if (!pack||(pack.teams||[]).indexOf(id)<0) return;
      const matches=(pack.matches||[]).filter(function(m){ return m.hg!=null&&m.ag!=null&&(m.h===id||m.a===id); }).map(function(m){
        return {h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, md:+m.md||0, season:season.name};
      });
      const row=((season.tables&&season.tables[l.id])||[]).filter(function(r){ return r.id===id; })[0];
      const live=sideTally(matches, id);
      hit={key:l.id, season:season.name, level:l.level, matches:matches, tg:row&&row.sp?row.tg:live.tg, gt:row&&row.sp?row.gt:live.gt, pkt:row&&row.sp?row.pkt:live.s*3+live.u, sp:row&&row.sp?row.sp:live.sp};
    });
    if (!hit) (season.unter||[]).forEach(function(u){
      if ((u.teams||[]).indexOf(id)<0) return;
      const matches=[];
      if (u.matches&&u.matches.length) u.matches.forEach(function(m){
        if (m.hg==null||m.ag==null||(m.h!==id&&m.a!==id)) return;
        matches.push({h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, md:+m.md||0, season:season.name});
      });
      else (u.pack||[]).forEach(function(m){
        if (!m||m[2]==null||m[3]==null||(m[0]!==id&&m[1]!==id)) return;
        matches.push({h:m[0], a:m[1], hg:+m[2], ag:+m[3], md:+m[4]||0, season:season.name});
      });
      const row=(u.table||[]).filter(function(r){ return r.id===id; })[0];
      const live=sideTally(matches, id);
      hit={key:'u:'+(u.id||u.name), season:season.name, level:u.level||7, matches:matches, tg:row&&row.sp?row.tg:live.tg, gt:row&&row.sp?row.gt:live.gt, pkt:row&&row.sp?row.pkt:live.s*3+live.u, sp:row&&row.sp?row.sp:live.sp};
    });
    if (hit&&hit.sp) out.push(hit);
  });
  return out;
}
function clubStreakBest(seasons, id){
  const best={S:null, U:null, N:null};
  let open=null, prev=null;
  function close(){
    if (!open) return;
    const cur=best[open.k];
    if (!cur||open.n>cur.n||(open.n===cur.n&&open.order>cur.order)) best[open.k]=open;
    open=null;
  }
  seasons.forEach(function(s){
    if (prev&&(prev.key!==s.key||yearOf(s.season)!==yearOf(prev.season)+1)) close();
    const steps=s.matches.slice().sort(function(a,b){ return a.md-b.md; }).map(function(m){
      return {k:resultLetter(m, id), md:m.md, season:s.season};
    });
    if (!steps.length){ close(); prev=s; return; }
    steps.forEach(function(step){
      if (open&&open.k===step.k){
        open.n++; open.toSeason=step.season; open.toMd=step.md; open.order=yearOf(step.season)*1000+step.md;
      } else {
        close();
        open={k:step.k, n:1, fromSeason:step.season, fromMd:step.md, toSeason:step.season, toMd:step.md, order:yearOf(step.season)*1000+step.md};
      }
    });
    prev=s;
  });
  close();
  return best;
}
function recordEntryHTML(entry){
  if (!entry) return '';
  if (entry.kind==='match') return '<span class="rec-bit">'+esc(expandSeason(entry.season))+', Spieltag '+entry.md+': '+faceLine(entry)+'</span>';
  if (entry.kind==='count') return '<span class="rec-bit">'+esc(expandSeason(entry.season))+': ('+entry.n+')</span>';
  const from=expandSeason(entry.fromSeason), to=expandSeason(entry.toSeason);
  const n=entry.n||0;
  const head=from+' ('+n+' '+(n===1?'Spiel':'Spiele')+'), Spieltag '+entry.fromMd;
  const text=from===to?head+' → Spieltag '+entry.toMd+':':head+' → '+to+', Spieltag '+entry.toMd+':';
  return '<span class="rec-bit">'+esc(text)+'</span>';
}
function recordSheetHTML(rows, note){
  if (!rows||!rows.length) return '<p class="muted rec-empty">Noch keine Spiele.</p>';
  const body=rows.map(function(r){
    const value=(r.entries||[]).map(recordEntryHTML).join('');
    return '<tr'+(r.key?' data-rec="'+esc(r.key)+'"':'')+'><td class="l">'+esc(r.label)+'</td><td class="l rec-val">'+value+'</td></tr>';
  }).join('');
  return '<table class="tbl rec-tbl club-rec"><thead><tr><th>Rekord</th><th class="l">Eintrag</th></tr></thead><tbody>'+body+'</tbody></table>'+(note?'<p class="rec-note">'+esc(note)+'</p>':'');
}
function countEntries(list, field){
  return list.map(function(r){ return {kind:'count', season:r.season, n:r[field]}; });
}
function clubRecordRows(id){
  const seasons=clubLeagueSeasons(id);
  const matches=[];
  seasons.forEach(function(s){ s.matches.forEach(function(m){ matches.push(m); }); });
  const wins=takeExtreme(matches, function(m){
    const home=m.h===id;
    const gf=home?m.hg:m.ag, ga=home?m.ag:m.hg;
    if (gf<=ga) return null;
    return (gf-ga)*1000+gf;
  }, true);
  const rich=takeExtreme(matches, function(m){ return m.hg+m.ag; }, true);
  const stats=seasons.map(function(s){ return {season:s.season, tg:s.tg, gt:s.gt, pkt:s.pkt}; });
  const streaks=clubStreakBest(seasons, id);
  function matchRow(key, label, list){
    if (!list.length) return null;
    return {key:key, label:label, entries:list.map(function(m){ return {kind:'match', season:m.season, md:m.md, h:m.h, a:m.a, hg:m.hg, ag:m.ag}; })};
  }
  function countRow(key, label, list, field){
    if (!list.length) return null;
    return {key:key, label:label, entries:countEntries(list, field)};
  }
  function streakRow(key, label, st){
    if (!st) return null;
    return {key:key, label:label, entries:[{kind:'streak', n:st.n, fromSeason:st.fromSeason, fromMd:st.fromMd, toSeason:st.toSeason, toMd:st.toMd}]};
  }
  return []
    .concat(matchRow('sieg', 'Höchster Sieg', wins)||[])
    .concat(matchRow('tore', 'Torreichstes Spiel', rich)||[])
    .concat(countRow('meiste-tore', 'Meiste Tore', takeExtreme(stats, function(r){ return r.tg; }, true), 'tg')||[])
    .concat(countRow('wenigste-tore', 'Wenigste Tore', takeExtreme(stats, function(r){ return r.tg; }, false), 'tg')||[])
    .concat(countRow('meiste-gegentore', 'Meiste Gegentore', takeExtreme(stats, function(r){ return r.gt; }, true), 'gt')||[])
    .concat(countRow('wenigste-gegentore', 'Wenigste Gegentore', takeExtreme(stats, function(r){ return r.gt; }, false), 'gt')||[])
    .concat(countRow('meiste-punkte', 'Meiste Punkte', takeExtreme(stats, function(r){ return r.pkt; }, true), 'pkt')||[])
    .concat(countRow('wenigste-punkte', 'Wenigste Punkte', takeExtreme(stats, function(r){ return r.pkt; }, false), 'pkt')||[])
    .concat(streakRow('serie-s', 'Längste Siegesserie', streaks.S)||[])
    .concat(streakRow('serie-u', 'Längste Unentschieden-Serie', streaks.U)||[])
    .concat(streakRow('serie-n', 'Längste Niederlagenserie', streaks.N)||[]);
}
function clubStreakList(st, id){
  if (!st) return [];
  return [{id:id, len:st.n, season:st.fromSeason, endSeason:st.toSeason, fromMd:st.fromMd, toMd:st.toMd}];
}
function pickMatchRecord(list, id, kind){
  let best=null, bestKey=null;
  (list||[]).forEach(function(m){
    if (!m || m.hg==null || m.ag==null || (m.h!==id && m.a!==id)) return;
    const gf=m.h===id?+m.hg:+m.ag, ga=m.h===id?+m.ag:+m.hg;
    const pen=decidedWinner(m);
    const won=pen?pen===id:gf>ga;
    const lost=pen?pen!==id:ga>gf;
    let primary, secondary;
    if (kind==='win'){
      if (!won) return;
      primary=pen?0:gf-ga; secondary=gf;
    } else if (kind==='loss'){
      if (!lost) return;
      primary=pen?0:ga-gf; secondary=ga;
    } else {
      primary=gf+ga; secondary=Math.max(+m.hg, +m.ag);
    }
    const order=m.order!=null?m.order:0;
    const key=[primary, secondary, -order];
    if (!bestKey || key[0]>bestKey[0] || (key[0]===bestKey[0] && (key[1]>bestKey[1] || (key[1]===bestKey[1] && key[2]>bestKey[2])))){
      best=m; bestKey=key;
    }
  });
  return best;
}
function realFinalMatches(id){
  const out=[];
  const listen=window.FR_LISTEN||{};
  ['dfb','fdgb'].forEach(function(key){
    (listen[key]||[]).forEach(function(r){
      if (!r || r.h==null || r.a==null || !r.w || !r.s) return;
      const wid=resolveClub(r.w), lid=resolveClub(r.s);
      if (!wid || !lid || (wid!==id && lid!==id)) return;
      const season=listSeason(r.y);
      const base=(seasonStartYear(season)||0)*100000+900;
      const compName=key==='fdgb'?'FDGB-Pokal':'DFB-Pokal';
      const pens=r.pen && r.rh==null && +r.h===+r.a;
      out.push({season:season, h:wid, a:lid, hg:+r.h, ag:+r.a, md:0, league:false, round:'Finale', comp:compName, src:'echt', order:base, ph:pens?1:null, pa:pens?0:null, winner:pens?wid:''});
      if (r.rh!=null && r.ra!=null) out.push({season:season, h:wid, a:lid, hg:+r.rh, ag:+r.ra, md:0, league:false, round:'Finale', comp:compName, src:'echt', order:base+1});
    });
  });
  return out;
}
function clubNotableMatches(id){
  const out=[];
  seasonsThrough().forEach(function(season){
    seasonPlayed(season).forEach(function(ev){
      if (ev.h!==id && ev.a!==id) return;
      const md=+ev.md||0;
      const y=yearOf(season.name)||0;
      out.push({
        season:season.name, h:ev.h, a:ev.a, hg:+ev.hg, ag:+ev.ag, md:md,
        league:!!ev.league, relegation:!!ev.relegation, round:ev.league?'':(ev.round||''),
        comp:ev.relegation?'Relegation':eventLigaName(ev), src:'rechner',
        ph:ev.ph==null?null:ev.ph, pa:ev.pa==null?null:ev.pa, winner:ev.winner||'',
        order:y*100000+(ev.relegation?700+md:(ev.league?md:(500+md)))
      });
    });
  });
  realFinalMatches(id).forEach(function(m){ out.push(m); });
  return out;
}
function clubMatchPhrase(m){
  const when=m.league?((m.md||0)+'. Spieltag'):(m.round||'Pokal');
  const comp=m.comp||'';
  const lead=expandSeason(m.season)+(comp?', '+comp:'')+', '+when+':';
  return '<span class="rec-phrase" data-src="'+(m.src==='echt'?'echt':'rechner')+'"><span class="rec-lead">'+esc(lead)+'</span>'+clubBit(m.h, true)+'<b class="rec-score">'+m.hg+':'+m.ag+'</b>'+clubBit(m.a, false)+'</span>';
}
function clubRecordsHTML(id){
  const note='Punkte sind die Ligapunkte dieses Vereins, drei pro Sieg. Serien zählen die Spieltage seiner Liga und können über die Saison gehen. Ein Ligawechsel beendet die Serie. Höchster Sieg, Höchste Niederlage und Torreichstes Spiel zählen jedes Liga- und Pokalspiel, auch echte Endspiele mit Ergebnis, und nennen nur das eine Spiel. Punkte und Serien zählen Pokale nicht.';
  const seasons=clubLeagueSeasons(id);
  const matches=[];
  seasons.forEach(function(s){ s.matches.forEach(function(m){ matches.push(m); }); });
  const stats=seasons.map(function(s){ return {id:id, season:s.season, tg:s.tg, gt:s.gt, pkt:s.pkt}; });
  const best=clubStreakBest(seasons, id);
  const streaks={S:clubStreakList(best.S, id), U:clubStreakList(best.U, id), N:clubStreakList(best.N, id)};
  const notable=clubNotableMatches(id);
  function one(label, m){
    if (!m) return '';
    return '<section class="rec-item"><h3 class="rec-label">'+esc(label)+'</h3><div class="rec-body">'+clubMatchPhrase(m)+'</div></section>';
  }
  const top=one('Höchster Sieg', pickMatchRecord(notable, id, 'win'))
    +one('Höchste Niederlage', pickMatchRecord(notable, id, 'loss'))
    +one('Torreichstes Spiel', pickMatchRecord(notable, id, 'goals'));
  const tail=leagueRecordHTML(matches, stats, streaks, '', id, true);
  const html=top+tail;
  const body=html?'<div class="rec-list">'+html+'</div><p class="rec-note">'+esc(note)+'</p>':'<p class="muted rec-empty">Noch keine Spiele.</p>';
  return '<div class="club-pad">'+panelHead('Rekorde')+body+'</div>';
}
function ansehenSeasonParts(id){
  const info=window.FR_AN.info(id);
  const kept=ansehenClosedLines(info.lines);
  const by={}, order=[];
  kept.forEach(function(l){
    if (!by[l.season]){ by[l.season]={season:l.season, liga:0, dfb:0, land:0, titel:0, euro:0, lines:[]}; order.push(l.season); }
    const row=by[l.season];
    if (row[l.kind]!=null) row[l.kind]+=l.today||0;
    row.lines.push(l);
  });
  const rows=order.map(function(key){
    const r=by[key];
    r.sum=r.lines.reduce(function(s,l){ return s+(l.today||0); }, 0);
    const plain=r.lines.filter(function(l){ return l.kind!=='titel'; });
    const liga=plain.filter(function(l){ return l.kind==='liga'; })[0];
    r.factor=(liga||plain[0]||r.lines[0]||{}).factor;
    return r;
  });
  rows.sort(function(a,b){ return a.season<b.season?-1:1; });
  return {info:info, rows:rows};
}
function ansehenCourse(id, rows){
  const years=[];
  rows.forEach(function(r){
    const y=yearOf(r.season);
    if (y&&years.indexOf(y)<0) years.push(y);
  });
  years.sort(function(a,b){ return a-b; });
  return years.map(function(y){
    return {year:y, season:y+'/'+(y+1), value:window.FR_AN.info(id, y).value};
  });
}
function clubAnsehenHTML(id){
  const parts=ansehenSeasonParts(id);
  const info=parts.info;
  const course=ansehenCourse(id, parts.rows);
  const max=course.reduce(function(m,r){ return Math.max(m, r.value); }, 0)||1;
  const bars=course.slice().sort(function(a,b){ return b.year-a.year; }).map(function(r){
    const w=Math.max(0, Math.round(r.value/max*1000)/10);
    return '<div class="an-course-row"><span class="an-course-y">'+esc(expandSeason(r.season))+'</span><span class="an-course-track"><span class="an-course-bar" style="width:'+w+'%"></span></span><span class="an-course-n">'+de2(r.value)+'</span></div>';
  }).join('');
  const table=parts.rows.slice().sort(function(a,b){ return a.season<b.season?1:-1; }).map(function(r){
    const mark=window.FR_AN.look.formatFactor(r.factor==null?0:r.factor);
    return '<tr data-anseason="'+esc(r.season)+'"><td class="l">'+esc(ansehenSeasonLabel(r.season))+' <span class="w-mark">'+esc(mark)+'</span></td><td class="num">'+de2(r.liga)+'</td><td class="num">'+de2(r.dfb)+'</td><td class="num">'+de2(r.land)+'</td><td class="num">'+de2(r.titel)+'</td><td class="num">'+de2(r.euro)+'</td><td class="num"><b>'+de2(r.sum)+'</b></td></tr>';
  }).join('');
  const chart=bars?'<div class="an-course" aria-label="Verlauf des Ansehens">'+bars+'</div>':'<p class="muted">Noch kein Ansehen.</p>';
  const seasonTable='<table class="tbl stand vi-table"><thead><tr><th class="l">Saison</th><th>Liga</th><th>DFB</th><th>Land</th><th>Titel</th><th>Europa</th><th>Summe</th></tr></thead><tbody>'+(table||'<tr><td class="l" colspan="7">Keine abgeschlossene Saison.</td></tr>')+'</tbody></table>';
  return '<div class="club-pad an-fill"><div class="an-hero"><div><div class="bfv-kicker">Ansehen</div><div class="an-total" data-ansehen="'+esc(String(info.value))+'">'+de2(info.value)+'</div><p class="note">Der Balken ist das Ansehen am Ende der Saison. Die Tabelle ist der heutige Beitrag dieser Saison, mit demselben Faktor wie in der Ansehen-Wertung.</p></div></div><div class="an-split"><section class="an-pane"><h3 class="mini-title">Verlauf</h3><div class="an-pane-scroll">'+chart+'</div></section><section class="an-pane"><h3 class="mini-title">Beitrag je Saison</h3><div class="an-pane-scroll">'+seasonTable+'</div></section></div></div>';
}
function clubOverviewHTML(id){
  const t=TEAMS[id];
  const c=coordOf(id);
  const now=clubNow(id);
  const liga=now?displayLiga(now.name, now.lid, now.level):'keine Liga';
  const hist=clubHistory(id);
  const rows=hist.map(function(r){
    const shown=r.pl!=null?clubShownZone(r.zone):'';
    const z=shown?' z-'+shown:'';
    const place=r.pl==null?'–':String(r.pl);
    const src=r.src==='rechner'?'rechner':'echt';
    return '<tr'+(src==='echt'?' class="hist-real"':'')+' data-season="'+esc(r.season)+'" data-src="'+src+'"><td data-sort="'+yearOf(r.season)+'">'+esc(expandSeason(r.season))+'</td><td class="l">'+esc(seasonLigaLabel(r.liga, r.level, r.src))+'</td><td class="pl num'+z+'" data-sort="'+(r.pl==null?'':r.pl)+'">'+place+'</td></tr>';
  }).join('');
  const table=rows?'<table class="tbl stand vi-table club-hist"><thead><tr><th>Saison</th><th class="l">Liga</th><th>Platz</th></tr></thead><tbody>'+rows+'</tbody></table>':'<p class="muted">Keine Ligahistorie gespeichert.</p>';
  const legend='<p class="legend club-legend"><span><i class="sw-meister"></i>Meister</span><span><i class="sw-cl"></i>Champions League</span><span><i class="sw-el"></i>Europa League</span><span><i class="sw-ecl"></i>Conference League</span><span><i class="sw-auf"></i>Aufstieg</span><span><i class="sw-rel-open"></i><i class="sw-rel"></i>Relegation</span><span><i class="sw-ab"></i>Abstieg</span></p>';
  return '<div class="club-pad club-fill"><dl class="club-facts"><div><dt>Bundesland</dt><dd>'+esc(t.bl||'–')+'</dd></div><div><dt>Stadion</dt><dd>'+esc(c&&c.stadion||'–')+'</dd></div><div><dt>Aktuelle Liga</dt><dd data-now="'+esc(liga)+'">'+esc(liga)+'</dd></div></dl><section class="hist-pane"><h3 class="mini-title">Historie</h3>'+legend+'<div class="hist-scroll">'+table+'</div></section></div>';
}
function clubShell(id, body){
  const t=TEAMS[id];
  const tabs=[['ueb','Übersicht'],['titel','Titel'],['vgl','Direkter Vergleich'],['rek','Rekorde'],['an','Ansehen']];
  const here=view.clubTab||'ueb';
  const bar='<div class="sheets">'+tabs.map(function(tab){
    return '<button type="button" class="sheet'+(here===tab[0]?' on':'')+'" data-clubtab="'+tab[0]+'">'+tab[1]+'</button>';
  }).join('')+'</div>';
  return '<div class="club-page"><header class="club-head"><div class="club-id">'+clubCrest(t, 'club-crest')+'<div><h1>'+esc(showName(t.name))+'</h1><button type="button" class="bfv-back" data-go="'+esc(clubBackHash())+'">Zurück</button></div></div>'+bar+'</header><div class="club-body">'+body+'</div></div>';
}
function infoHTML(id){
  const t=TEAMS[id];
  if (!t||hidden(t)) return '<p class="empty">Dieser Verein wird nicht angezeigt.</p>';
  const tab=view.clubTab||'ueb';
  const body=tab==='titel'?'<div class="club-pad"><div class="title-board">'+titleBoardHTML(id)+'</div></div>'
    :tab==='vgl'?clubCompareHTML(id)
    :tab==='rek'?clubRecordsHTML(id)
    :tab==='an'?clubAnsehenHTML(id)
    :clubOverviewHTML(id);
  return clubShell(id, body);
}
function profileTaken(){
  const taken={};
  PY.forEach(function(l){
    ((cur().leagues[l.id]&&cur().leagues[l.id].teams)||[]).forEach(function(id){ taken[id]=1; });
  });
  return taken;
}
function amateurStates(){
  const taken=profileTaken();
  const groups={};
  Object.keys(TEAMS).forEach(function(id){
    if (taken[id]||hidden(TEAMS[id])) return;
    const bl=TEAMS[id].bl||'ohne Bundesland';
    (groups[bl]||(groups[bl]=[])).push(id);
  });
  return Object.keys(groups).sort(function(a,b){ return a.localeCompare(b,'de'); }).map(function(bl){
    groups[bl].sort(function(a,b){ return showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name),'de'); });
    return {name:bl, ids:groups[bl]};
  });
}
function realFlat(){
  const out=[];
  ((window.FR_REAL&&window.FR_REAL.levels)||[]).forEach(function(level){
    (level.leagues||[]).forEach(function(lg){
      const ids=(lg.ids||[]).filter(function(id){ return TEAMS[id]&&!hidden(TEAMS[id]); });
      if (ids.length) out.push({level:level.label, name:lg.name, ids:ids});
    });
  });
  const unknown=((window.FR_REAL&&window.FR_REAL.unknown)||[]).filter(function(id){ return TEAMS[id]&&!hidden(TEAMS[id]); });
  if (unknown.length) out.push({level:'ohne Zuordnung', name:'ohne Zuordnung', ids:unknown});
  return out;
}
function peopleHTML(title, sub, ids){
  return '<div class="league-head"><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div><div class="club-grid">'+ids.map(function(id){
    const t=TEAMS[id];
    return '<button type="button" class="club-row" data-club="'+id+'"><img loading="lazy" class="crest" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'"><span><span class="club-name">'+esc(showName(t.name))+'</span><span class="club-meta">'+esc(t.bl||'–')+'</span></span></button>';
  }).join('')+'</div>';
}
function amateurHTML(){
  const list=amateurStates();
  const here=list[view.sub]||list[0];
  if (!here) return '<p class="empty">Keine Vereine außerhalb der Ligen oberhalb.</p>';
  const sheets=[['all','Vereine'],['karte','Karte'],['rekorde','Rekorde'],['sieger','Siegerliste']];
  const bar='<div class="sheets">'+sheets.map(function(s){
    return '<button type="button" class="sheet'+((view.sheet||'all')===s[0]?' on':'')+'" data-sheet="'+s[0]+'">'+s[1]+'</button>';
  }).join('')+'</div>';
  const head='<div class="league-head"><h1>Amateurliga</h1><p>'+esc(here.name)+' · '+esc(expandSeason(shown().name))+'</p></div>'+bar;
  const sheet=view.sheet||'all';
  if (sheet==='karte') return head+mapTab(here.ids, 'Amateurliga', [here.name]);
  if (sheet==='rekorde') return head+'<div class="tab-scroll">'+amateurRecordsHTML(here.name)+'</div>';
  if (sheet==='sieger') return head+'<div class="tab-scroll">'+amateurWinnersHTML(here.name)+'</div>';
  return head+'<div class="tab-scroll"><div class="club-grid">'+here.ids.map(function(id){
    const t=TEAMS[id];
    return '<button type="button" class="club-row" data-club="'+id+'"><img loading="lazy" class="crest" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'"><span><span class="club-name">'+esc(showName(t.name))+'</span><span class="club-meta">'+esc(t.bl||'–')+'</span></span></button>';
  }).join('')+'</div></div>';
}
function amateurSeasons(state){
  const rows=[];
  seasonsThrough().forEach(function(season){
    const u=(season.unter||[]).filter(function(x){ return x.id==='AM:'+state || x.name==='Amateurliga '+state; })[0];
    if (!u) return;
    let matches=[];
    if (u.matches&&u.matches.length) matches=u.matches.filter(function(m){ return m.hg!=null&&m.ag!=null; }).map(function(m){ return {season:season.name, h:m.h, a:m.a, hg:+m.hg, ag:+m.ag, md:m.md||0}; });
    else if (u.pack&&u.pack.length) matches=u.pack.map(function(m){ return {season:season.name, h:m[0], a:m[1], hg:+m[2], ag:+m[3], md:m[4]||0}; });
    rows.push({name:season.name, teams:u.teams||[], table:u.table||[], matches:matches});
  });
  return rows;
}
function amateurParts(state){
  const rows=amateurSeasons(state);
  const matches=[];
  const stats=[];
  rows.forEach(function(r){
    r.matches.forEach(function(m){ matches.push(m); });
    (r.table||[]).forEach(function(row){
      if (!row.sp) return;
      stats.push({id:row.id, season:r.name, tg:row.tg, gt:row.gt, pkt:row.pkt});
    });
  });
  const streaks=streakTable(rows.map(function(r){ return {name:r.name, teams:r.teams, matches:r.matches}; }));
  const note='Punkte sind die Ligapunkte der Amateurliga, drei pro Sieg. Serien zählen nur die Spieltage dieser Liga und können über die Saison gehen. Ein Wechsel in eine andere Liga beendet die Serie. Fehlt der Verein eine Saison in dieser Liga, endet die Serie.';
  const blocks=[];
  seasonsThrough().forEach(function(season){
    if (!season || season.status!=='done') return;
    const u=(season.unter||[]).filter(function(x){ return x.id==='AM:'+state || x.name==='Amateurliga '+state; })[0];
    if (!u || !(u.table||[]).some(function(row){ return row.sp; })) return;
    const seen={};
    const places=[];
    function add(id, pl){
      if (!id || seen[id] || !TEAMS[id] || hidden(TEAMS[id])) return;
      seen[id]=1;
      places.push({id:id, pl:pl||1});
    }
    const champ=(u.table||[]).filter(function(row){ return row.pl===1 && row.sp; })[0];
    if (champ) add(champ.id, 1);
    transition(season).moves.forEach(function(m){
      if (m.unter && m.from===u.name && m.type==='auf') add(m.id, m.pl||1);
    });
    places.sort(function(a,b){ return a.pl-b.pl; });
    if (places.length) blocks.push({season:expandSeason(season.name), sort:yearOf(season.name), places:places});
  });
  blocks.sort(function(a,b){ return b.sort-a.sort; });
  const winners=panelHead('Siegerliste')+(blocks.length?winnerLines(blocks):'<p class="muted rec-empty">Noch keine Einträge.</p>')+'<p class="rec-note">Ältere Meister stehen hier, sobald sie vorliegen.</p>';
  return {records:panelHead('Rekorde')+leagueRecordHTML(matches, stats, streaks, note), winners:winners};
}
function amateurRecordsHTML(state){ return amateurParts(state).records; }
function amateurWinnersHTML(state){ return amateurParts(state).winners; }
function realHTML(){
  const list=realFlat();
  const here=list[view.sub]||list[0];
  if (!here) return '<p class="empty">Keine reale Zuordnung gespeichert.</p>';
  return peopleHTML(here.name, here.level+' · Saison '+(window.FR_REAL&&window.FR_REAL.season||''), here.ids);
}
// Umriss: Natural Earth 50m, public domain.
const DE_RINGS=[[[9.52402,47.5242],[9.35,47.5989],[9.18281,47.6707],[9.12754,47.6707],[8.88115,47.6564],[8.87402,47.6627],[8.83115,47.7036],[8.79307,47.7166],[8.77012,47.7099],[8.75479,47.698],[8.72832,47.7],[8.61787,47.7661],[8.57266,47.7756],[8.50986,47.7669],[8.43574,47.7313],[8.40342,47.6878],[8.41328,47.6627],[8.45176,47.6518],[8.55234,47.6591],[8.56709,47.6519],[8.57051,47.6378],[8.55947,47.624],[8.47764,47.6127],[8.454,47.5962],[8.43008,47.5921],[8.41475,47.5896],[8.32783,47.6069],[8.19824,47.6069],[8.09375,47.5762],[7.92705,47.5639],[7.69805,47.5699],[7.61562,47.5927],[7.56543,47.6065],[7.5294,47.6739],[7.53857,47.7736],[7.59326,47.9057],[7.6085,48.0026],[7.58418,48.0643],[7.6166,48.1568],[7.70566,48.28],[7.76514,48.41],[7.79482,48.5468],[7.83799,48.636],[7.92275,48.6985],[8.12402,48.8733],[8.14033,48.8864],[8.13486,48.9736],[8.08066,48.9859],[8.00127,49.0109],[7.79922,49.0419],[7.61094,49.0618],[7.52549,49.0864],[7.45059,49.1522],[7.4042,49.1531],[7.31338,49.1295],[7.1999,49.1136],[7.11738,49.1275],[7.06572,49.1249],[7.03672,49.1127],[7.02217,49.1234],[7.00146,49.1799],[6.9583,49.1946],[6.89121,49.2075],[6.84951,49.202],[6.8207,49.1739],[6.77627,49.1542],[6.73545,49.1606],[6.60762,49.2909],[6.57471,49.3197],[6.56631,49.3462],[6.53428,49.3947],[6.4581,49.4429],[6.38223,49.4582],[6.34434,49.4527],[6.34844,49.5127],[6.37832,49.5996],[6.40674,49.645],[6.44463,49.682],[6.48477,49.7078],[6.49375,49.7544],[6.48731,49.7985],[6.44092,49.8053],[6.32461,49.8379],[6.25605,49.8722],[6.20488,49.9151],[6.13818,49.9743],[6.10977,50.0344],[6.1083,50.0942],[6.1165,50.121],[6.12129,50.1394],[6.1751,50.2327],[6.36445,50.3162],[6.34365,50.4002],[6.34092,50.4518],[6.29492,50.4855],[6.20303,50.4991],[6.17871,50.5225],[6.16846,50.5454],[6.23594,50.5967],[6.15449,50.6373],[6.11943,50.6792],[6.00596,50.7322],[5.99395,50.7504],[6.04844,50.9049],[6.00684,50.95],[5.95508,50.9729],[5.89473,50.9842],[5.86719,51.0057],[5.85752,51.0301],[5.86836,51.0453],[5.93926,51.0408],[5.96103,51.0567],[6.12998,51.1474],[6.13691,51.1648],[6.11338,51.1747],[6.08242,51.18],[6.0748,51.199],[6.07588,51.2241],[6.16621,51.3548],[6.19287,51.4106],[6.19883,51.45],[6.19326,51.4889],[6.1416,51.5501],[6.09111,51.5989],[6.08936,51.6378],[6.05273,51.6583],[5.94853,51.7624],[5.94873,51.8027],[6.00762,51.834],[6.08984,51.854],[6.11719,51.8704],[6.1665,51.8808],[6.29707,51.8507],[6.35566,51.8247],[6.37217,51.83],[6.425,51.8584],[6.51758,51.854],[6.7418,51.9109],[6.7752,51.9383],[6.80039,51.9674],[6.80244,51.9802],[6.71563,52.0362],[6.71299,52.0569],[6.72451,52.0802],[6.74902,52.0987],[6.80039,52.1112],[6.85508,52.1358],[6.97725,52.2055],[7.01963,52.266],[7.03262,52.3315],[7.03516,52.3802],[7.00185,52.419],[6.96816,52.4441],[6.92207,52.4403],[6.83252,52.4423],[6.74883,52.464],[6.70293,52.4992],[6.6916,52.5302],[6.7124,52.5497],[6.71875,52.5736],[6.70537,52.5977],[6.71074,52.6179],[6.74844,52.6341],[7.01318,52.6335],[7.03301,52.6514],[7.05088,52.7448],[7.11709,52.887],[7.17949,52.9662],[7.18994,52.9995],[7.18896,53.1872],[7.19727,53.2823],[7.15205,53.327],[7.05332,53.3758],[7.07432,53.4776],[7.10713,53.557],[7.20645,53.6545],[7.28525,53.6813],[7.6292,53.6973],[8.00928,53.6907],[8.16709,53.5434],[8.1085,53.4677],[8.20078,53.4324],[8.24521,53.4453],[8.279,53.5112],[8.30156,53.5841],[8.33389,53.6062],[8.45137,53.5517],[8.49268,53.5144],[8.49521,53.3942],[8.53848,53.5569],[8.50625,53.6708],[8.52842,53.7811],[8.57559,53.8385],[8.61895,53.875],[8.89775,53.8357],[9.20557,53.856],[9.32197,53.8135],[9.58535,53.6005],[9.67314,53.5656],[9.78398,53.5546],[9.63125,53.6002],[9.31201,53.8591],[9.21641,53.8912],[9.06963,53.9009],[8.97813,53.9262],[8.92041,53.9653],[8.90352,54.0003],[8.90664,54.2608],[8.85156,54.2996],[8.78037,54.313],[8.73603,54.2952],[8.64492,54.295],[8.62578,54.354],[8.64805,54.3977],[8.83115,54.4275],[8.95186,54.4676],[8.95723,54.5383],[8.88096,54.5939],[8.78965,54.6959],[8.68232,54.7918],[8.67031,54.9034],[8.6707,54.9033],[8.85723,54.9011],[8.90293,54.8969],[9.18584,54.8447],[9.25498,54.808],[9.34199,54.8063],[9.49873,54.8404],[9.61582,54.8554],[9.66123,54.8344],[9.725,54.8255],[9.73975,54.8255],[9.7459,54.8072],[9.89228,54.7806],[9.95381,54.7383],[10.0222,54.6739],[10.0288,54.5813],[9.94131,54.5146],[9.86865,54.4725],[10.1435,54.4884],[10.1708,54.4502],[10.2124,54.4089],[10.3604,54.4383],[10.7315,54.3163],[10.956,54.3757],[11.0134,54.3792],[11.0644,54.2805],[11.0086,54.1812],[10.8107,54.0751],[10.8546,54.0098],[10.9178,53.9953],[11.1043,54.0092],[11.3996,53.9446],[11.4611,53.9647],[11.7006,54.1135],[11.7963,54.1455],[12.1113,54.1683],[12.1687,54.2259],[12.2963,54.2838],[12.3785,54.347],[12.5754,54.4674],[12.7791,54.4457],[12.898,54.4227],[13.0286,54.411],[13.1475,54.2827],[13.448,54.1409],[13.7242,54.1532],[13.8223,54.019],[13.8655,53.8534],[13.9504,53.8014],[14.025,53.7674],[14.25,53.7319],[14.2589,53.7296],[14.2661,53.7071],[14.2799,53.6248],[14.2987,53.5564],[14.4146,53.2835],[14.4123,53.2167],[14.4109,53.199],[14.3686,53.1056],[14.2932,53.0268],[14.1937,52.9823],[14.1389,52.9329],[14.1286,52.8782],[14.2537,52.7825],[14.5141,52.6456],[14.6194,52.5285],[14.5697,52.4311],[14.5546,52.3597],[14.5739,52.3142],[14.6156,52.2776],[14.6799,52.25],[14.7054,52.2075],[14.6924,52.15],[14.7046,52.1102],[14.7525,52.0818],[14.7481,52.0708],[14.7248,52.0309],[14.693,51.958],[14.6749,51.9048],[14.6017,51.8324],[14.6239,51.7708],[14.6813,51.6982],[14.7249,51.6617],[14.7387,51.6271],[14.7109,51.5449],[14.7247,51.5239],[14.906,51.4633],[14.9355,51.4354],[14.9531,51.3771],[15.0166,51.2527],[14.9639,51.0951],[14.9175,51.0087],[14.8143,50.8716],[14.8094,50.859],[14.7975,50.8423],[14.7665,50.8183],[14.7233,50.8147],[14.6582,50.8326],[14.6136,50.8556],[14.6238,50.9147],[14.5952,50.9186],[14.5597,50.9549],[14.5457,50.9939],[14.5073,51.0099],[14.3673,51.0263],[14.3197,51.0378],[14.2832,51.0295],[14.2559,51.0019],[14.2733,50.9769],[14.2994,50.9526],[14.3771,50.9141],[14.369,50.8987],[14.2018,50.8612],[14.0965,50.8228],[13.9984,50.8011],[13.8985,50.7613],[13.7014,50.7165],[13.5567,50.7046],[13.5266,50.6928],[13.4726,50.6169],[13.4361,50.6011],[13.4012,50.6093],[13.3746,50.6217],[13.341,50.6114],[13.3061,50.5863],[13.2695,50.5764],[13.2377,50.5768],[13.1812,50.5105],[13.0164,50.4904],[12.9971,50.4561],[12.9668,50.4162],[12.9427,50.4064],[12.8683,50.4222],[12.7654,50.431],[12.7064,50.4091],[12.6355,50.3971],[12.549,50.3934],[12.4526,50.3498],[12.3586,50.2732],[12.3057,50.2057],[12.2773,50.1814],[12.2312,50.2449],[12.1748,50.2884],[12.1349,50.3109],[12.0992,50.311],[12.0898,50.3018],[12.0897,50.2686],[12.1278,50.2134],[12.175,50.1758],[12.1825,50.148],[12.2078,50.0975],[12.2765,50.0423],[12.3842,49.9986],[12.4576,49.9555],[12.512,49.8958],[12.5125,49.8774],[12.4976,49.8531],[12.4719,49.8301],[12.4502,49.8001],[12.3905,49.7396],[12.4082,49.7132],[12.457,49.6798],[12.5003,49.6397],[12.5558,49.5749],[12.632,49.4612],[12.6812,49.4145],[12.7479,49.3662],[12.8134,49.3293],[12.9167,49.3305],[13.0237,49.2601],[13.1405,49.1583],[13.2278,49.1117],[13.2888,49.0975],[13.3391,49.0608],[13.3837,49.0081],[13.4012,48.9776],[13.4407,48.9556],[13.5477,48.9597],[13.685,48.8767],[13.7699,48.816],[13.8147,48.7669],[13.8029,48.7475],[13.7975,48.6864],[13.7988,48.6217],[13.7854,48.5875],[13.7239,48.5424],[13.6922,48.5328],[13.6752,48.523],[13.4866,48.5818],[13.4717,48.5718],[13.4599,48.5646],[13.4094,48.3941],[13.3746,48.3614],[13.3229,48.3312],[13.2152,48.3019],[13.1404,48.2899],[13.0821,48.2751],[12.8975,48.2037],[12.8143,48.1608],[12.7604,48.107],[12.7601,48.076],[12.8499,47.9848],[12.9535,47.8906],[12.9542,47.8078],[12.9083,47.7458],[12.8977,47.7219],[12.9281,47.7128],[12.9855,47.7094],[13.0336,47.6987],[13.0541,47.6551],[13.0479,47.5791],[13.0315,47.508],[13.0144,47.4781],[12.9681,47.4757],[12.8789,47.5064],[12.8094,47.5422],[12.7828,47.5642],[12.7812,47.5904],[12.7962,47.607],[12.7714,47.6394],[12.6858,47.6693],[12.5942,47.6563],[12.5266,47.6361],[12.4829,47.6373],[12.4357,47.6661],[12.3632,47.6882],[12.2684,47.7027],[12.2093,47.7183],[12.1969,47.7091],[12.2038,47.6467],[12.1856,47.6195],[11.7168,47.5835],[11.5739,47.5498],[11.4699,47.5061],[11.393,47.4872],[11.3741,47.4603],[11.2979,47.4249],[11.2119,47.4136],[11.1912,47.4252],[11.136,47.4089],[11.042,47.3931],[10.9809,47.3981],[10.9521,47.4267],[10.8939,47.4705],[10.8706,47.5008],[10.873,47.5202],[10.7416,47.5241],[10.6587,47.5472],[10.4828,47.5418],[10.4395,47.5516],[10.4304,47.5411],[10.4039,47.417],[10.3691,47.3661],[10.3128,47.3134],[10.2406,47.2841],[10.183,47.2788],[10.1857,47.3172],[10.2003,47.3634],[10.1588,47.3743],[10.0965,47.3796],[10.0663,47.3934],[10.0742,47.4285],[10.0599,47.4491],[10.0341,47.4736],[9.97158,47.5053],[9.83916,47.5523],[9.74893,47.5755],[9.71514,47.5508],[9.65059,47.5259],[9.54893,47.534]],[[13.7092,54.3827],[13.7342,54.3154],[13.7073,54.2812],[13.5949,54.3382],[13.482,54.3374],[13.4146,54.2496],[13.3644,54.2458],[13.19,54.3256],[13.1621,54.3646],[13.1563,54.3969],[13.1813,54.509],[13.1767,54.5442],[13.2314,54.5828],[13.2399,54.6384],[13.3368,54.6971],[13.4228,54.6993],[13.4501,54.6496],[13.4912,54.6154],[13.636,54.577],[13.6576,54.5596],[13.6707,54.5354],[13.6033,54.4882],[13.5805,54.464],[13.6019,54.4251]],[[14.2114,53.9503],[14.1982,53.919],[14.2137,53.8708],[14.1722,53.8744],[14.0483,53.8631],[13.9258,53.8791],[13.9021,53.939],[13.9217,53.9966],[13.8725,54.0363],[13.8271,54.0596],[13.8204,54.0928],[13.8277,54.1272],[14.0389,54.0346]],[[11.2828,54.418],[11.1293,54.416],[11.0707,54.456],[11.0117,54.4662],[11.0435,54.5155],[11.085,54.5334],[11.2336,54.5013],[11.2803,54.4384]],[[8.30771,54.787],[8.28467,54.7671],[8.2957,54.9083],[8.40518,55.0587],[8.45147,55.0554],[8.4041,55.0147],[8.39043,54.9863],[8.37119,54.9294],[8.37988,54.8999],[8.62959,54.8917],[8.60059,54.8654],[8.34736,54.8476]],[[8.58789,54.7127],[8.54893,54.6882],[8.45381,54.6911],[8.40039,54.7141],[8.41768,54.7387],[8.46816,54.7574],[8.50996,54.7603],[8.57344,54.7487]]];
function mercX(lon){ return lon*Math.PI/180; }
function mercY(lat){
  const r=lat*Math.PI/180;
  return Math.log(Math.tan(Math.PI/4+r/2));
}
function mapFrame(){
  if (mapFrame.box) return mapFrame.box;
  let minX=Infinity, maxX=-Infinity, minY=Infinity, maxY=-Infinity;
  DE_RINGS.forEach(function(ring){
    ring.forEach(function(p){
      const x=mercX(p[0]), y=mercY(p[1]);
      if (x<minX) minX=x;
      if (x>maxX) maxX=x;
      if (y<minY) minY=y;
      if (y>maxY) maxY=y;
    });
  });
  const dx=(maxX-minX)*0.04, dy=(maxY-minY)*0.04;
  mapFrame.box={minX:minX-dx, maxX:maxX+dx, minY:minY-dy, maxY:maxY+dy, w:240, h:240*((maxY-minY+2*dy)/(maxX-minX+2*dx))};
  return mapFrame.box;
}
function mapXY(lat, lon){
  const f=mapFrame();
  const x=mercX(lon), y=mercY(lat);
  return [(x-f.minX)/(f.maxX-f.minX)*f.w, (f.maxY-y)/(f.maxY-f.minY)*f.h];
}
function ringHolds(ring, lon, lat){
  let inside=false;
  for (let i=0, j=ring.length-1; i<ring.length; j=i++){
    const xi=ring[i][0], yi=ring[i][1], xj=ring[j][0], yj=ring[j][1];
    if (((yi>lat)!==(yj>lat)) && (lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)) inside=!inside;
  }
  return inside;
}
function mapSVG(lat, lon){
  const f=mapFrame();
  const paths=DE_RINGS.map(function(ring){
    const d=ring.map(function(p,i){
      const xy=mapXY(p[1], p[0]);
      return (i?'L':'M')+xy[0].toFixed(1)+' '+xy[1].toFixed(1);
    }).join('')+'Z';
    return '<path d="'+d+'" fill="#fff" stroke="#9aaac2" stroke-width="1.2"></path>';
  }).join('');
  let mark='';
  if (lat!=null&&lon!=null){
    const xy=mapXY(lat, lon);
    mark='<circle cx="'+xy[0].toFixed(1)+'" cy="'+xy[1].toFixed(1)+'" r="4.5" fill="#ff8000" stroke="#111" stroke-width="1.4"></circle>';
  }
  return '<svg class="vi-map" viewBox="0 0 '+f.w.toFixed(1)+' '+f.h.toFixed(1)+'" role="img" aria-label="Deutschlandkarte"><rect width="'+f.w.toFixed(1)+'" height="'+f.h.toFixed(1)+'" fill="#e7edf4"></rect>'+paths+mark+'</svg>';
}
function ensureBook(){
  if (!S.book) S.book={folded:{}, clubs:{}};
  return S.book;
}
function emptySink(){
  return {comps:{}, opps:{}, rec:{win:null, loss:null, goals:null, sw:null, sd:null, sn:null}, arch:{win:[], loss:[], goals:[], sw:[], sd:[], sn:[]}};
}
function clubList(){
  return Object.keys(TEAMS).filter(function(id){ return !hidden(TEAMS[id]); }).sort(function(a,b){
    return showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de');
  });
}
function viComboHTML(){
  const cur=view.vi&&TEAMS[view.vi]&&!hidden(TEAMS[view.vi])?TEAMS[view.vi]:null;
  const crest=cur?'<img loading="lazy" class="vi-combo-crest" src="'+esc(cur.crest)+'" alt="" title="'+esc(showName(cur.name))+'">':'';
  const items=clubList().map(function(id){
    const t=TEAMS[id];
    const name=showName(t.name);
    return '<li><button type="button" class="vi-opt" role="option" data-vi-pick="'+id+'"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(name)+'"><span>'+esc(name)+'</span></button></li>';
  }).join('');
  return '<div class="vi-combo" id="viCombo">'+crest+'<input id="viSearch" class="vi-search" type="text" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="viList" placeholder="Verein suchen" value="'+(cur?esc(showName(cur.name)):'')+'"><ul id="viList" class="vi-list" role="listbox" hidden>'+items+'</ul></div>';
}
let viHi=-1;
function viChoices(){
  const list=document.getElementById('viList');
  if (!list) return [];
  return Array.prototype.filter.call(list.querySelectorAll('.vi-opt'), function(btn){ return !btn.parentNode.hidden; });
}
function viMark(){
  const items=viChoices();
  items.forEach(function(btn, i){ btn.classList.toggle('on', i===viHi); });
  const cur=items[viHi];
  if (cur && cur.scrollIntoView) cur.scrollIntoView({block:'nearest'});
}
function viFilter(q){
  const list=document.getElementById('viList');
  const input=document.getElementById('viSearch');
  if (!list||!input) return;
  const needle=String(q||'').trim().toLowerCase();
  Array.prototype.forEach.call(list.children, function(li){
    const name=li.textContent.toLowerCase();
    li.hidden=!!needle && name.indexOf(needle)<0;
  });
  list.hidden=false;
  input.setAttribute('aria-expanded', 'true');
  viHi=-1;
  viMark();
}
function viClose(restore){
  const list=document.getElementById('viList');
  const input=document.getElementById('viSearch');
  if (list) list.hidden=true;
  if (input) input.setAttribute('aria-expanded', 'false');
  viHi=-1;
  if (restore && input){
    const cur=view.vi&&TEAMS[view.vi];
    input.value=cur?showName(cur.name):'';
  }
}
function viPick(id){
  if (!id||!TEAMS[id]||hidden(TEAMS[id])) return;
  go('#i/'+id+'/'+(view.tab||'ueb'));
}
function clubLeagueNow(id){
  const season=cur();
  let name='';
  PY.forEach(function(l){
    if ((season.leagues[l.id].teams||[]).indexOf(id)>=0) name=l.name;
  });
  if (name) return name;
  (season.unter||[]).forEach(function(u){
    if ((u.teams||[]).indexOf(id)>=0) name=shownLeague(u.name);
  });
  return name;
}
function whenText(ev){
  if (ev.when&&ev.when.date){
    const d=ev.when.date;
    return (ev.when.dow?ev.when.dow+' ':'')+d.slice(8,10)+'.'+d.slice(5,7)+'.'+(ev.when.time?' '+ev.when.time:'');
  }
  return ev.md?ev.md+'. Spieltag':'';
}
function seasonEvents(season){
  const ev=[];
  if (!season) return ev;
  PY.forEach(function(l){
    const pack=season.leagues&&season.leagues[l.id];
    if (!pack) return;
    (pack.matches||[]).forEach(function(m){
      if (m.hg==null||m.ag==null) return;
      ev.push({comp:l.id, name:l.name, sort:l.level*100, league:true, md:m.md||0, h:m.h, a:m.a, hg:m.hg, ag:m.ag, when:m.when||null, season:season.name});
    });
  });
  (season.unter||[]).forEach(function(u){
    (u.matches||[]).forEach(function(m){
      if (m.hg==null||m.ag==null) return;
      ev.push({comp:'u:'+(u.id||u.name), name:'Amateurliga', sort:(u.level||7)*100+1, league:true, md:m.md||0, h:m.h, a:m.a, hg:m.hg, ag:m.ag, when:m.when||null, season:season.name});
    });
  });
  function cupEvents(cup, comp, name, sort){
    (cup&&cup.rounds||[]).forEach(function(r, ri){
      (r.played||[]).forEach(function(m){
        if (m.hg==null||m.ag==null) return;
        ev.push({comp:comp, name:name, sort:sort, league:false, md:ri+1, h:m.h, a:m.a, hg:m.hg, ag:m.ag, ph:m.ph==null?null:m.ph, pa:m.pa==null?null:m.pa, winner:m.winner||'', when:null, season:season.name});
      });
    });
  }
  if (season.cups){
    cupEvents(season.cups.dfb, 'dfb', 'DFB-Pokal', 800);
    Object.keys(season.cups.land||{}).forEach(function(st){
      cupEvents(season.cups.land[st], 'land:'+st, 'Landespokal '+st, 900);
    });
  }
  return ev;
}
function beatsRecord(kind, a, b){
  if (kind==='sw'||kind==='sd'||kind==='sn'){
    if (a.len!==b.len) return a.len>b.len;
    return a.order>b.order;
  }
  if (kind==='goals'){
    const at=a.gf+a.ga, bt=b.gf+b.ga;
    if (at!==bt) return at>bt;
    return a.order>b.order;
  }
  const ad=kind==='win'?a.gf-a.ga:a.ga-a.gf;
  const bd=kind==='win'?b.gf-b.ga:b.ga-b.gf;
  if (ad!==bd) return ad>bd;
  if ((a.gf+a.ga)!==(b.gf+b.ga)) return (a.gf+a.ga)>(b.gf+b.ga);
  return a.order>b.order;
}
function offerRecord(sink, kind, cand){
  const cur=sink.rec[kind];
  if (!cur||beatsRecord(kind, cand, cur)){
    if (cur) sink.arch[kind].push(cur);
    sink.rec[kind]=cand;
  }
}
function streakBest(list){
  const best={s:null, u:null, n:null};
  let run=null;
  function close(){
    if (!run) return;
    const cand={len:run.len, order:run.order, from:run.from, to:run.to, season:run.season, comp:run.comp, when:run.when};
    const cur=best[run.res];
    if (!cur||cand.len>cur.len||(cand.len===cur.len&&cand.order>cur.order)) best[run.res]=cand;
    run=null;
  }
  list.forEach(function(m){
    if (!run||run.res!==m.res){
      close();
      run={res:m.res, len:1, from:m.md, to:m.md, order:m.order, season:m.season, comp:m.comp, when:m.when};
    } else {
      run.len++; run.to=m.md; run.order=m.order; run.when=m.when;
    }
  });
  close();
  return best;
}
function applyClub(sink, events, id, seasonName){
  const groups={};
  events.forEach(function(ev){
    if (ev.h!==id&&ev.a!==id) return;
    const home=ev.h===id;
    const gf=home?ev.hg:ev.ag, ga=home?ev.ag:ev.hg;
    const opp=home?ev.a:ev.h;
    const res=sideCode(ev, id);
    const comp=sink.comps[ev.comp]||(sink.comps[ev.comp]={name:ev.name, sort:ev.sort, sp:0, s:0, u:0, n:0, tg:0, gt:0, pkt:0});
    comp.sp++; comp.tg+=gf; comp.gt+=ga;
    const row=sink.opps[opp]||(sink.opps[opp]={sp:0, s:0, u:0, n:0, tg:0, gt:0, pkt:0});
    row.sp++; row.tg+=gf; row.gt+=ga;
    if (res==='s'){ comp.s++; comp.pkt+=3; row.s++; row.pkt+=3; }
    else if (res==='u'){ comp.u++; comp.pkt++; row.u++; row.pkt++; }
    else { comp.n++; row.n++; }
    if (!ev.league) return;
    const item={gf:gf, ga:ga, opp:opp, res:res, md:ev.md||0, order:yearOf(seasonName)*1000+(ev.md||0), season:seasonName, comp:ev.name, when:whenText(ev)};
    (groups[ev.comp]||(groups[ev.comp]=[])).push(item);
  });
  Object.keys(groups).forEach(function(key){
    const list=groups[key].slice().sort(function(a,b){ return a.order-b.order; });
    list.forEach(function(m){
      if (m.res==='s') offerRecord(sink, 'win', m);
      if (m.res==='n') offerRecord(sink, 'loss', m);
      offerRecord(sink, 'goals', m);
    });
    const st=streakBest(list);
    if (st.s) offerRecord(sink, 'sw', st.s);
    if (st.u) offerRecord(sink, 'sd', st.u);
    if (st.n) offerRecord(sink, 'sn', st.n);
  });
}
function foldSeason(season){
  if (!season||season.status!=='done') return;
  const book=ensureBook();
  if (book.folded[season.name]) return;
  const events=seasonEvents(season);
  const by={};
  events.forEach(function(ev){
    [ev.h, ev.a].forEach(function(id){
      if (!id||!TEAMS[id]||hidden(TEAMS[id])) return;
      (by[id]||(by[id]=[])).push(ev);
    });
  });
  Object.keys(by).forEach(function(id){ applyClub(clubSink(id), by[id], id, season.name); });
  book.folded[season.name]=1;
}
function clubSink(id){
  const book=ensureBook();
  if (!book.clubs[id]) book.clubs[id]=emptySink();
  return book.clubs[id];
}
function clubModel(id){
  const book=ensureBook();
  const sink=book.clubs[id]?JSON.parse(JSON.stringify(book.clubs[id])):emptySink();
  (S.seasons||[]).forEach(function(season){
    if (book.folded[season.name]) return;
    applyClub(sink, seasonEvents(season), id, season.name);
  });
  return sink;
}
function clubPast(id){
  const rows=[];
  (S.seasons||[]).forEach(function(season){
    if (season.status!=='done') return;
    let hit=null;
    PY.forEach(function(l){
      const row=((season.tables&&season.tables[l.id])||[]).filter(function(r){ return r.id===id; })[0];
      if (row) hit={season:season.name, liga:l.name, pl:row.pl, ebene:l.level, sort:l.level, lid:l.id, n:((season.leagues[l.id]&&season.leagues[l.id].teams)||[]).length};
    });
    if (!hit) (season.unter||[]).forEach(function(u){
      const row=(u.table||[]).filter(function(r){ return r.id===id; })[0];
      if (row) hit={season:season.name, liga:u.name, pl:row.pl, ebene:u.level, sort:u.level||7, lid:'', n:(u.teams||[]).length};
    });
    if (hit) rows.push(hit);
  });
  rows.sort(function(a,b){ return a.season<b.season?1:-1; });
  return rows;
}
function softBreak(s){
  return esc(s==null?'':s).replace(/[\/-]/g, function(ch){ return ch+'<wbr>'; });
}
function numDiff(tg, gt){
  const d=tg-gt;
  return '<td class="num '+(d>0?'diff-pos':d<0?'diff-neg':'')+'">'+(d>0?'+'+d:d)+'</td>';
}
function viHead(id){
  const tabs=[['ueb','Übersicht'],['vgl','Direkter Vergleich'],['rek','Rekorde'],['arch','Rekordarchiv']];
  const here=view.tab||'ueb';
  const bar='<div class="sheets">'+tabs.map(function(t){
    return '<button type="button" class="sheet'+(here===t[0]?' on':'')+'" data-vi="'+t[0]+'">'+t[1]+'</button>';
  }).join('')+'</div>';
  const title=id&&TEAMS[id]?showName(TEAMS[id].name):'Vereinsinfo';
  return '<div class="league-head"><h1>'+esc(title)+'</h1><p>Vereinsinfo</p></div>'+bar;
}
function viOver(id){
  const t=TEAMS[id];
  const c=coordOf(id);
  const liga=clubLeagueNow(id);
  const past=clubPast(id);
  const live=liveHistoryRow(id);
  if (live && !past.some(function(r){ return r.season===live.season; })) past.unshift(live);
  const hist=past.length?'<table class="tbl stand vi-table"><thead><tr><th>Saison</th><th class="l">Liga</th><th>Platz</th></tr></thead><tbody>'+past.map(function(r){
    return '<tr><td class="num">'+esc(expandSeason(r.season))+'</td><td class="l">'+esc(seasonLigaLabel(r.liga, r.ebene!=null?r.ebene:r.sort, 'rechner'))+'</td><td class="num">'+r.pl+'</td></tr>';
  }).join('')+'</tbody></table>':'<p class="muted">Noch keine abgeschlossene Saison.</p>';
  const sink=clubModel(id);
  const comps=Object.keys(sink.comps).map(function(k){ return sink.comps[k]; }).sort(function(a,b){
    if (a.sort!==b.sort) return a.sort-b.sort;
    return a.name.localeCompare(b.name, 'de');
  });
  const stat=comps.length?'<table class="tbl stand vi-table"><thead><tr><th class="l">Wettbewerb</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="pkt-h">Pkt.</th></tr></thead><tbody>'+comps.map(function(r){
    return '<tr><td class="l">'+esc(r.name)+'</td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td>'+numDiff(r.tg, r.gt)+'<td class="pkt num">'+r.pkt+'</td></tr>';
  }).join('')+'</tbody></table>':'<p class="muted">Noch keine gespielten Wettbewerbe.</p>';
  const map=c?mapSVG(c.lat, c.lon):'<p class="muted">kein Standort</p>';
  return '<div class="vi-over"><section class="panel vi-side"><div class="vi-id" lang="de"><div class="vi-who"><img loading="lazy" class="vi-crest" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'"><h2 lang="de">'+softBreak(showName(t.name))+'</h2></div><dl class="vi-dl"><div><dt>Bundesland</dt><dd lang="de">'+softBreak(t.bl||'')+'</dd></div><div><dt>Stadion</dt><dd lang="de">'+softBreak(c&&c.stadion||'')+'</dd></div><div><dt>Aktuelle Liga</dt><dd lang="de">'+softBreak(liga||'keine Liga')+'</dd></div></dl></div><div class="vi-mapbox">'+map+'</div></section><section class="panel vi-col"><h3 class="mini-title">Historie</h3><div class="vi-scroll">'+hist+'</div></section><section class="panel vi-col"><h3 class="mini-title">Statistik</h3><div class="vi-scroll">'+stat+'</div></section></div>';
}
function oppLine(r){
  const t=TEAMS[r.id];
  return '<tr><td class="l"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'–'+r.u+'–'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td></tr>';
}
function viVs(id){
  const sink=clubModel(id);
  const rows=Object.keys(sink.opps).filter(function(oid){ return TEAMS[oid]&&!hidden(TEAMS[oid]); }).map(function(oid){
    return Object.assign({id:oid}, sink.opps[oid]);
  });
  if (!rows.length) return '<p class="note">Noch keine Gegner.</p>';
  const byName=function(a,b){ return showName(TEAMS[a.id].name).localeCompare(showName(TEAMS[b.id].name), 'de'); };
  const freq=rows.slice().sort(function(a,b){ return b.sp-a.sp||byName(a,b); }).slice(0, 10);
  const best=rows.slice().sort(function(a,b){
    if (b.pkt!==a.pkt) return b.pkt-a.pkt;
    const gd=(b.tg-b.gt)-(a.tg-a.gt); if (gd) return gd;
    if (b.s!==a.s) return b.s-a.s;
    return byName(a,b);
  }).slice(0, 10);
  const worst=rows.slice().sort(function(a,b){
    if (a.pkt!==b.pkt) return a.pkt-b.pkt;
    const gd=(a.tg-a.gt)-(b.tg-b.gt); if (gd) return gd;
    if (a.n!==b.n) return b.n-a.n;
    return byName(a,b);
  }).slice(0, 10);
  const head='<tr><th class="l">Verein</th><th>Sp.</th><th>S–U–N</th><th>Tore</th></tr>';
  const box=function(title, list){
    return '<section class="panel"><h3 class="mini-title">'+title+'</h3><table class="tbl stand vi-table"><thead>'+head+'</thead><tbody>'+list.map(oppLine).join('')+'</tbody></table></section>';
  };
  return '<div class="vi-cols">'+box('10 häufigste Gegner', freq)+box('10 beste Bilanzen', best)+box('10 schlechteste Bilanzen', worst)+'</div>';
}
function recWhen(r){
  if (!r) return '';
  if (r.len) return r.from===r.to?r.from+'. Spieltag':r.from+'.–'+r.to+'. Spieltag';
  return r.when||(r.md?r.md+'. Spieltag':'');
}
function recText(kind, r){
  if (!r) return '–';
  if (kind==='sw'||kind==='sd'||kind==='sn'){
    const word=kind==='sw'?'Siege':kind==='sd'?'Unentschieden':'Niederlagen';
    return r.len+' '+word+' · '+esc(displayLiga(r.comp,''))+' · '+esc(r.season)+' · '+esc(recWhen(r));
  }
  const opp=r.opp&&TEAMS[r.opp]?showName(TEAMS[r.opp].name):'';
  return r.gf+':'+r.ga+(opp?' gegen '+esc(opp):'')+' · '+esc(displayLiga(r.comp,''))+' · '+esc(r.season)+' · '+esc(recWhen(r));
}
function viRec(id){
  const sink=clubModel(id);
  const kinds=[['win','Höchster Sieg'],['loss','Höchste Niederlage'],['goals','Torreichstes Spiel'],['sw','Längste Siegesserie'],['sd','Längste Unentschiedenserie'],['sn','Längste Niederlagenserie']];
  const cards=kinds.map(function(k){
    return '<article class="panel vi-rec"><h3>'+k[1]+'</h3><p>'+recText(k[0], sink.rec[k[0]])+'</p></article>';
  }).join('');
  return '<div class="vi-cols vi-recgrid">'+cards+'</div>';
}
function viArch(id){
  const sink=clubModel(id);
  const kinds=[['win','Höchster Sieg'],['loss','Höchste Niederlage'],['goals','Torreichstes Spiel'],['sw','Längste Siegesserie'],['sd','Längste Unentschiedenserie'],['sn','Längste Niederlagenserie']];
  const arch=[];
  kinds.forEach(function(k){
    (sink.arch[k[0]]||[]).slice().reverse().forEach(function(r){
      arch.push('<tr><td class="l">'+k[1]+'</td><td class="l">'+recText(k[0], r)+'</td></tr>');
    });
  });
  const archive=arch.length?'<table class="tbl stand vi-table"><thead><tr><th class="l">Rekord</th><th class="l">Eintrag</th></tr></thead><tbody>'+arch.join('')+'</tbody></table>':'<p class="muted">Noch kein älterer Rekord.</p>';
  return '<div class="vi-rekpage"><section class="panel vi-archbox">'+archive+'</section></div>';
}
function viHTML(){
  const id=view.vi;
  if (!id||!TEAMS[id]||hidden(TEAMS[id])) return viHead(null)+'<p class="note">Verein suchen oder aus der Liste wählen.</p>';
  const body=view.tab==='vgl'?viVs(id):view.tab==='rek'?viRec(id):view.tab==='arch'?viArch(id):viOver(id);
  return viHead(id)+body;
}
function historySpan(){
  const H=window.FR_HISTORY;
  return ((H&&H.seasons)||[]).filter(function(s){ return yearOf(s)>=2000; });
}
function historyBySeason(id){
  const H=window.FR_HISTORY;
  const by={};
  if (!H||!H.rows||!H.rows[id]) return by;
  H.rows[id].forEach(function(r){
    const season=H.seasons[r[0]]||'';
    if (!season||yearOf(season)<2000||r[4]==null||by[season]) return;
    by[season]={season:season, liga:H.ligas[r[1]]||'', ebene:r[2], pl:r[4]};
  });
  return by;
}
let infoCache=null;
function infoGroups(){
  if (infoCache) return infoCache;
  const span=historySpan();
  const y=span.length;
  const taken={};
  const buckets=[];
  const byKey={};
  function bucket(name, level){
    const key=name+'|'+(level==null?'':level);
    if (!byKey[key]){
      const row={name:name, level:level, ids:[]};
      byKey[key]=row;
      buckets.push(row);
    }
    return byKey[key];
  }
  ((window.FR_REAL&&window.FR_REAL.levels)||[]).forEach(function(level){
    const amateur=level.level>=5;
    const name=amateur?'Amateurliga':(level.label||'');
    const lv=amateur?7:level.level;
    (level.leagues||[]).forEach(function(lg){
      (lg.ids||[]).forEach(function(id){
        if (!TEAMS[id]||hidden(TEAMS[id])||taken[id]) return;
        taken[id]=1;
        bucket(name, lv).ids.push(id);
      });
    });
  });
  Object.keys(TEAMS).forEach(function(id){ if (!taken[id]) bucket('Ohne Liga', null).ids.push(id); });
  const groups=[];
  buckets.sort(function(a,b){
    if (a.level==null) return 1;
    if (b.level==null) return -1;
    return a.level-b.level || a.name.localeCompare(b.name, 'de');
  });
  buckets.forEach(function(b){
    const items=b.ids.filter(function(id){ return TEAMS[id]&&!hidden(TEAMS[id]); }).map(function(id){
      const by=historyBySeason(id);
      let x=0;
      span.forEach(function(s){ if (by[s]) x++; });
      return {id:id, x:x, name:showName(TEAMS[id].name)};
    });
    items.sort(function(a,c){
      if (c.x!==a.x) return c.x-a.x;
      return a.name.localeCompare(c.name, 'de');
    });
    if (items.length) groups.push({name:b.name, level:b.level, items:items});
  });
  const n=groups.reduce(function(s,g){ return s+g.items.length; }, 0);
  infoCache={groups:groups, y:y, n:n};
  return infoCache;
}
function infoSeasonHTML(id){
  const by=historyBySeason(id);
  const rows=historySpan().slice().reverse().map(function(s){
    const r=by[s];
    const label=esc(expandSeason(s));
    if (!r) return '<tr class="info-gap"><td>'+label+'</td><td colspan="2">Lücke</td></tr>';
    const shown=seasonLigaLabel(r.liga, r.ebene, 'echt');
    return '<tr><td>'+label+'</td><td class="liga-name">'+esc(shown)+'</td><td class="num">'+r.pl+'</td></tr>';
  }).join('');
  return '<table class="tbl info-hist"><thead><tr><th>Saison</th><th>Liga</th><th>Platz</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function infoPageHTML(){
  const data=infoGroups();
  const body=data.groups.map(function(g){
    const title=g.name==='Amateurliga'||g.level==null?g.name:ligaLabel(g.name, g.level);
    const rows=g.items.map(function(item){
      const t=TEAMS[item.id];
      return '<li class="info-item"><button type="button" class="info-club" data-info="'+item.id+'" aria-expanded="false"><img loading="lazy" src="'+esc(t.crest)+'" alt="" title="'+esc(item.name)+'"><span class="info-name">'+esc(item.name)+'</span><span class="info-xy">'+item.x+'/'+data.y+'</span></button><div class="info-detail" hidden></div></li>';
    }).join('');
    return '<section><h2 class="info-league">'+esc(title)+'</h2><ul class="info-list">'+rows+'</ul></section>';
  }).join('');
  return '<div class="info-page"><div class="league-head"><h1>Info</h1></div><div class="sheets"><span class="sheet on">Historie</span></div><div class="info-scroll">'+body+'</div></div>';
}
function regelnDeDate(iso){
  return iso.slice(8,10)+'.'+iso.slice(5,7)+'.'+iso.slice(0,4);
}
function regelnKind(kind){
  if (kind==='top') return 'Topspiel';
  if (kind==='konferenz') return 'Konferenz';
  if (kind==='regional') return 'Regional';
  return 'ohne Art';
}
function regelnDow(dow){
  return {Fr:'Freitag',Sa:'Samstag',So:'Sonntag',Mi:'Mittwoch',Do:'Donnerstag'}[dow]||dow;
}
function regelnHead(cells){
  return '<tr class="regeln-head">'+cells.map(function(c){ return '<td>'+c+'</td>'; }).join('')+'</tr>';
}
function regelnRanges(nums){
  if (!nums.length) return '–';
  const out=[];
  let a=nums[0], b=nums[0];
  for (let i=1;i<nums.length;i++){
    if (nums[i]===b+1) b=nums[i];
    else { out.push(a===b?String(a):(a+'–'+b)); a=b=nums[i]; }
  }
  out.push(a===b?String(a):(a+'–'+b));
  return out.join(', ');
}
function regelnSlotGroups(lid){
  const groups=[];
  slotsFor(lid).forEach(function(s){
    const key=s.dow+'|'+s.time+'|'+(s.kind||'');
    const last=groups[groups.length-1];
    if (last&&last.key===key) last.n++;
    else groups.push({key:key, dow:s.dow, time:s.time, kind:s.kind||'', n:1});
  });
  return groups;
}
function regelnSlotTable(lid){
  const rows=regelnSlotGroups(lid).map(function(s){
    return '<tr data-slot="'+lid+'|'+s.dow+'|'+s.time+'|'+s.kind+'"><td>'+regelnDow(s.dow)+'</td><td class="num">'+s.time+'</td><td>'+regelnKind(s.kind)+'</td><td class="num">'+s.n+'</td></tr>';
  }).join('');
  return '<table class="tbl regeln-tbl" data-slots="'+lid+'"><tbody>'+regelnHead(['Tag','Uhrzeit','Art','Spiele'])+rows+'</tbody></table>';
}
function regelnCover(start, end){
  let at=0;
  const parts=[];
  PY.forEach(function(l){
    const lo=at+1, hi=at+l.size;
    const a=Math.max(lo, start), b=Math.min(hi, end);
    if (a<=b){
      const pa=a-lo+1, pb=b-lo+1;
      parts.push(pa===1&&pb===l.size?l.name+' komplett':l.name+' Platz '+(pa===pb?String(pa):(pa+'–'+pb)));
    }
    at=hi;
  });
  return parts.join(', ');
}
function regelnNeed(A){
  const up=L.L4NO.up, core=L.L4NO.down;
  const D=Math.max(core, A);
  return {A:A, D:D, need:up+D-A};
}
function regelnPhaseRows(total){
  const rows=[];
  const open=Math.max(1, total-2);
  let from=1;
  let prev=phaseWeights(total, 0);
  for (let md=2; md<=open; md++){
    const w=phaseWeights(total, md-1);
    if (w.h!==prev.h||w.s!==prev.s){
      rows.push({from:from, to:md-1, h:prev.h, s:prev.s, closed:false});
      from=md;
      prev=w;
    }
  }
  rows.push({from:from, to:open, h:prev.h, s:prev.s, closed:false});
  if (total>open) rows.push({from:open+1, to:total, h:0, s:0, closed:true});
  return rows;
}
function regelnPhaseTable(total){
  const rows=regelnPhaseRows(total).map(function(r){
    const span=r.from===r.to?String(r.from):(r.from+'–'+r.to);
    if (r.closed) return '<tr><td class="num">'+span+'</td><td colspan="2">keine Topspiele</td></tr>';
    return '<tr><td class="num">'+span+'</td><td class="num">'+Math.round(r.h*100)+'</td><td class="num">'+Math.round(r.s*100)+'</td></tr>';
  }).join('');
  return '<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Spieltag bei '+total,'Ansehen in Prozent','Sport in Prozent'])+rows+'</tbody></table>';
}
function regelnPlaceZone(level, n, pl, down, up){
  const z=window.FR_AN.look.zone(level, n, down, up);
  if (z.up&&pl<=z.up) return 'Aufstieg';
  if (z.down&&pl>z.safeLast) return 'Abstieg';
  if (level===1&&pl<=(window.FR_AN.look.A.levels[1].euroUntil||7)) return 'Europa';
  return 'Mittelfeld';
}
function regelnPlaceTable(level, n, down, up, caption){
  const look=window.FR_AN.look;
  const spec=look.A.levels[level];
  let rows='';
  for (let pl=1; pl<=n; pl++){
    const liga=look.place(level, n, pl, down, up);
    const euro=look.euro(level, pl, false);
    const title=pl===1&&spec?spec.title:0;
    const euroText=euro?euro.key+' '+de2(euro.pts):'–';
    const sum=liga+(euro?euro.pts:0)+title;
    rows+='<tr><td class="num">'+pl+'</td><td>'+regelnPlaceZone(level, n, pl, down, up)+'</td><td class="num"'+((level===1&&pl===1)?' data-pts="BL-1"':'')+'>'+de2(liga)+'</td><td class="num">'+euroText+'</td><td class="num">'+(title?de2(title):'–')+'</td><td class="num">'+de2(sum)+'</td></tr>';
  }
  return '<h3>'+esc(caption)+'</h3><table class="tbl regeln-tbl"><tbody>'+regelnHead(['Platz','Zone','Liga','Europa','Titel','Ursprung'])+rows+'</tbody></table>';
}
function regelnLiga(){
  const alex=TEAMS.t697;
  const rows=PY.map(function(l){
    const ziel=l.upTo&&L[l.upTo]?L[l.upTo].name:'–';
    const half=l.half==='NO'?L.L4NO.name:(l.half==='SW'?L.L4SW.name:'–');
    const down=l.down==null?'berechnet':String(l.down);
    const states=l.states?l.states.join(', '):'–';
    return '<tr data-liga="'+l.id+'" data-size="'+l.size+'"><td>'+esc(l.name)+'</td><td class="num">'+l.level+'</td><td class="num">'+l.size+'</td><td class="num">'+l.up+'</td><td>'+down+'</td><td>'+esc(ziel)+'</td><td>'+esc(half)+'</td><td>'+esc(states)+'</td></tr>';
  }).join('');
  return '<h2>Ligasystem</h2>'
    +'<p>Der Rechner hat neun Ligen mit festem Kader und darunter einen Unterbau. Auf- und Abstieg lesen die Tabelle. Die einzige Relegation ist die der Regionalliga-Zweiten, wenn eine 4. Liga eine ungerade Zahl an Aufsteigern vergibt.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Liga','Ebene','Vereine','Aufstieg im Gerüst','Abstieg im Gerüst','Ziel nach oben','Hälfte','Bundesländer'])+rows+'</tbody></table>'
    +'<p>Die Hälfte NO ist '+esc(L.L4NO.name)+', die Hälfte SW ist '+esc(L.L4SW.name)+'. '+esc(L.L4NO.name)+' speist '+childIds('L4NO').map(function(id){ return L[id].name; }).join(' und ')+'. '+esc(L.L4SW.name)+' speist '+childIds('L4SW').map(function(id){ return L[id].name; }).join(' und ')+'.</p>'
    +'<p>Die erste Saison heißt '+esc(expandSeason('2026/27'))+'. Die Setzliste sortiert nach Ansehen, absteigend. Bei gleichem Ansehen steht die bisherige reale Ebene vorn, eine fehlende Ebene zählt als 99. Danach entscheidet der angezeigte Name, deutsch sortiert. Gesperrte Namen und zweite Mannschaften fehlen. '+esc(alex?alex.name:'')+' bleibt ohne Liga. Ausnahme unter den zweiten Mannschaften: SSV Jeddeloh II. Ein Name mit Greuther Fürth wird als SpVgg Fürth gezeigt.</p>'
    +'<p>Zweite Mannschaft ist ein Name mit II, III oder IV als Wort, mit U19, U21 oder U23, mit Reserve, mit zweite oder zweiten, mit Amateure außer SC Berliner Amateure, oder ein Name, der auf 2., auf 2 oder auf B endet.</p>'
    +'<p>Die ersten 20 der Setzliste bilden die Bundesliga, die nächsten 20 die 2. Bundesliga, dann 20 die 3. Bundesliga. Ab der 4. Liga zählt das Bundesland. Je Hälfte kommen die bestplatzierten übrigen Vereine dieser Hälfte: 18 in die 4. Liga, danach je 16 in die beiden Regionalligen der Hälfte, wieder nach derselben Setzliste.</p>'
    +'<p>Wer dann noch eine echte Liga ab der sechsten Ebene hat, bildet mit den anderen noch freien Vereinen dieser echten Liga eine Unterbau-Gruppe, sobald mindestens zwei beisammen sind. Die Gruppe hängt an der Region, der die meisten ihrer Vereine angehören. Bei Gleichstand bleibt die zuerst gezählte Region. Alle übrigen Vereine mit Bundesland und Region kommen in die Amateurliga ihres Bundeslandes, Ebene 7, aufgehängt an derselben Region.</p>';
}
function regelnAufstieg(){
  const needs=[0,1,2,3,4].map(function(A){
    const row=regelnNeed(A);
    const kids=childIds('L4NO').length;
    const base=Math.floor(row.need/kids);
    const rem=row.need-base*kids;
    const other=regelnNeed(4-A);
    return '<tr><td class="num">'+A+':'+(4-A)+'</td><td class="num">'+row.D+'</td><td class="num">'+other.D+'</td><td class="num">'+row.need+'</td><td class="num">'+base+'</td><td class="num">'+rem+'</td></tr>';
  }).join('');
  return '<h2>Auf- und Abstieg</h2>'
    +'<p>Nach der Saison entscheiden die Plätze. Ein Verein auf einem Aufstiegsplatz geht in die Liga darüber. Ein Verein auf einem Abstiegsplatz geht in die Liga darunter. Alle anderen bleiben. Bundesliga, 2. Bundesliga und 3. Bundesliga bleiben bei 20 Vereinen, die 4. Liga bei 18, die Regionalliga bei 16.</p>'
    +'<p>Bundesliga und 2. Bundesliga tauschen je drei Aufsteiger und drei Absteiger. Die 3. Bundesliga gibt drei nach oben ab und vier nach unten. Die vier Absteiger gehen in die '+esc(L.L4SW.name)+', wenn ihre Hälfte SW ist, sonst in die '+esc(L.L4NO.name)+'. Die Verteilung kann 4:0, 3:1, 2:2, 1:3 oder 0:4 sein.</p>'
    +'<p>Jede 4. Liga steigt mit den zwei Plätzen aus dem Gerüst auf. Sie steigt mit D Vereinen ab. D ist mindestens 2 und sonst die Zahl A der Absteiger aus der 3. Bundesliga, die in diese Hälfte fallen. D = max(2, A). Die Absteiger gehen in die Regionalliga ihres Bundeslandes.</p>'
    +'<p>Damit die 4. Liga bei 18 Vereinen bleibt, müssen die beiden Regionalligen der Hälfte zusammen so viele Vereine nachrücken, wie die 4. Liga nach oben abgibt plus D minus A. Das ist der Aufstieg 2 plus der Überschuss, wenn A unter 2 liegt. Die zwei Regionalligen teilen diese Zahl. Jede bekommt den ganzzahligen Anteil direkt. Ist die Zahl gerade, gibt es keinen Rest: bei 4 Plätzen steigen beide Meister und beide Zweitplatzierten direkt auf, bei 2 Plätzen nur die Meister. Ist die Zahl ungerade, in der Praxis bei A gleich 1 also 3 Plätze, steigen beide Meister direkt auf. Die beiden Vereine auf dem ersten Platz hinter diesem Anteil spielen die Relegation über Hin- und Rückspiel um den letzten Platz.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['A Nordost zu Südwest','Abstieg Nordost','Abstieg Südwest','Nachrücker der Hälfte mit A links','Grundanteil je Regionalliga','Restplätze'])+needs+'</tbody></table>'
    +'<p>Ein Restplatz von 1 ist die Relegation, kein direkter Vergleich. Das Hinspiel bestreitet der Verein mit dem niedrigeren Ansehen, das Rückspiel der mit dem höheren. Bei gleichem Ansehen entscheiden die erzielten Saisontore, dann der angezeigte Name. Auswärtstore zählen nicht. Über dem Rückspiel steht n.V. Ein Klick schaltet die Verlängerung an oder aus. Ist das Gesamtergebnis unentschieden, steht dort i.E. Ein Klick öffnet das Elfmeterschießen, ein Gleichstand wird abgelehnt. Die Tore der Verlängerung zählen im Rückspiel.  Die Saison ist erst abgeschlossen, wenn diese Relegation einen Sieger hat. Ein älterer Speicherstand ohne Relegationsdaten bleibt lesbar. Sein Wechsel benutzt dann noch den früheren Vergleich: Punktschnitt, erzielte Tore, Ansehen, Name.</p>'
    +'<p>Jede Regionalliga gibt mindestens einen Verein ab. Kommen aus der 4. Liga darüber K Vereine in ihr Gebiet, gibt sie max(1, K) ab. Die Letzten dieser Zahl steigen in den Unterbau: zuerst in die echte Herkunftsliga, wenn die noch geführt wird, sonst in die Amateurliga des Bundeslandes, sonst in eine Unterbau-Gruppe derselben Region. Die festen letzten Plätze sind rot. Ein Zusatzplatz bleibt hellrot, solange die Punktespanne ihn noch kippen kann, und wird rot, sobald er rechnerisch feststeht.</p>'
    +'<p>Die frei werdenden Plätze der Regionalliga füllen Aufsteiger aus dem Unterbau, im Kern einer je Regionalliga. Ihre Zahl ist der eigene Aufstieg plus der eigene Abstieg minus K. Bekommt eine Regionalliga viele Absteiger aus der 4. Liga, steigt sie mit ebenso vielen ab. Bekommt die andere keine, rückt dort zusätzlich aus der Amateurliga nach, weil sie ihren einen Absteiger und ihren Aufstieg sonst nicht ersetzt. Die Unterbau-Gruppen dieser Region geben die Plätze gleichmäßig ab: jede Gruppe dieselbe Zahl von oben, den Rest Platz für Platz an den jeweils besten Vergleich. Beim Saisonwechsel steht die Zahl je Regionalliga im Reiter Wechsel, mit den Vereinsnamen.</p>'
    +'<p>Ein Unterbau mit nur einem Verein wird beim Wechsel in die nächste Saison aufgelöst. Liegt er nicht schon in der Amateurliga seines Landes, geht er dorthin. Sonst in eine andere Gruppe desselben Landes, zuerst in die nächsthöhere vorhandene Ebene. Findet sich keine, in eine Gruppe derselben Region, höhere Ebene zuerst und bei Gleichstand die größere Gruppe. Bleibt er allein, bildet er mit einem anderen Einzelverein derselben Region eine neue Gruppe oder geht in die größte Gruppe derselben Region mit mindestens zwei Vereinen. Gruppen unter zwei Vereinen entfallen.</p>';
}
function regelnPokale(){
  return '<h2>Pokale</h2>'
    +'<p>Jede Runde wird mit dem Knopf ausgelost, erst wenn die vorige Runde in jedem Spiel einen Sieger hat. Die Paarung ist zufällig. Über dem Ergebnis steht n.V. Ein Klick schaltet die Verlängerung an oder aus. Ist das Spiel unentschieden, steht dort i.E. Ein Klick öffnet das Elfmeterschießen, ein Gleichstand wird abgelehnt. Der Sieger zieht in die nächste Runde. Die Simulation lost die offenen Runden aus und trägt die Ergebnisse ein. Ligaspieltage können unentschieden enden. Im Pokal entscheidet bei Gleichstand ein Elfmeterschießen. Das Heimrecht gewinnt es mit Wahrscheinlichkeit ein halb. Die Siegerzahl beginnt bei 4, 5 oder 6, der Verlierer einen Treffer dahinter. Danach liegt er mit Wahrscheinlichkeit ein viertel zwei Treffer zurück, mindestens bei 0. Danach steigt mit Wahrscheinlichkeit ein fünftel die Siegerzahl um eins, und der Verlierer liegt wieder genau einen Treffer zurück.</p>'
    +'<h3>DFB-Pokal</h3>'
    +'<p>Der DFB-Pokal einer Saison wird aus der Vorsaison gesetzt. Die Liga zählt in der neuen Saison. Die Reihung „bester Verein“ liest die Abschlusstabelle der Vorsaison: Bundesliga vor 2. Bundesliga vor 3. Liga, darin der bessere Tabellenplatz. Ein Auf- oder Absteiger behält die Liga, die er gerade beendet hat, und wandert in den Topf seiner neuen Liga. Das Finale ist in Berlin.</p>'
    +'<p>Der Profitopf sind die 32 besten Vereine, die in der neuen Saison in der Bundesliga oder der 2. Bundesliga spielen. Der Amateurtopf hat 32 Vereine. 16 davon sind die übrigen Vereine der 2. Bundesliga, die nicht im Profitopf stehen, und danach die besten der 3. Liga. Die anderen 16 sind die Landespokale der Vorsaison, ein Platz je Land. Den Platz bekommt der Sieger. Steht er schon über die Liga im Feld, bekommt ihn der andere Finalist. Stehen beide schon im Feld, bekommt ihn der nächste noch freie Verein der 3. Liga. Fehlt auch der, folgt der ansehenstärkste noch freie Verein der Regionalliga.</p>'
    +'<p>Die erste Saison hat keine Vorsaison. Ihr DFB-Pokal nimmt die Vereine der realen 1. Hauptrunde 2026/2027. Fehlt einer im Rechner, rückt der nächste Verein nach der bestehenden Reihung nach: Bundesliga, 2. Bundesliga, dann 3. Liga, dann die Regionalliga nach Ansehen. Ab der zweiten Saison gelten die Töpfe aus der Vorsaison.</p>'
    +'<p>In der ersten Runde steht jeder Verein des Amateurtopfs zu Hause gegen einen Verein des Profitopfs. Beide Töpfe werden gemischt und dann gepaart. Bis einschließlich des Halbfinales hat in einem gemischten Paar der Amateurtopf Heimrecht. Treffen zwei Vereine desselben Topfes aufeinander, ist das Heimrecht zufällig. Im Finale ist das Heimrecht immer zufällig.</p>'
    +'<p>Die Runde heißt nach der Zahl der noch beteiligten Vereine: mehr als 32 ist die 1. Runde, bis 32 die 2. Runde, bis 16 das Achtelfinale, bis 8 das Viertelfinale, bis 4 das Halbfinale, bis 2 das Finale.</p>'
    +'<h3>Landespokal</h3>'
    +'<p>Jedes Bundesland spielt seinen Landespokal. Die Vereine stehen im Bundesland ihres Spielorts. Bundesliga und 2. Bundesliga spielen nicht mit. Ligisten sind nur die Vereine der 3. Liga, der 4. Liga und der Regionalliga. Wer im Unterbau steht, zählt zur Amateurliga, auch wenn seine echte Liga Bayernliga, Oberliga oder Landesliga heißt. Höchstens '+LAND_CAP+' Vereine.</p>'
    +'<p>Zuerst kommen die Ligisten. Die übrigen Plätze füllt die Amateurliga, die ansehenstärksten zuerst. 5 Prozent der Teilnehmerplätze werden unter den übrigen Amateuren gelost, kaufmännisch gerundet, ab 0,5 aufwärts. Aus 128 Plätzen werden 6. Die Ansehen-Plätze werden um diese Loszahl gekürzt. Hat das Land Amateurvereine und die Quote ist mindestens eins, gibt es dieses Los. Reichen die Amateurplätze nicht, wird das Los gekürzt.</p>'
    +'<p>Ist die Teilnehmerzahl keine Zweierpotenz, gibt es eine Vorrunde. Die Freilose gehen an das höchste Ansehen, so viele, dass die nächste Runde die nächstkleinere Zweierpotenz erreicht. Danach heißt eine Runde mit höchstens 2 Vereinen Finale, mit höchstens 4 Halbfinale, mit höchstens 8 Viertelfinale, mit höchstens 16 Achtelfinale, sonst Runde der jeweiligen Vereinszahl. Die Auslosung bleibt zufällig. Heimrecht hat der klassentiefere Verein, 3. Liga vor 4. Liga vor Regionalliga vor Amateurliga. Bei gleicher Klasse entscheidet das Los. Jedes Landespokalspiel liegt am Samstag um 15:00. Bei Gleichstand entscheidet das Elfmeterschießen. Die Anzeige i.E. ist anklickbar und öffnet dieselbe Wertung wie die Relegation.</p>';
}
function regelnAnsehen(){
  const A=window.FR_AN.look.A;
  const look=window.FR_AN.look;
  const end=window.FR_AN.end();
  const base=window.FR_AN.base(end);
  const levels=[1,2,3,4,5,6].map(function(level){
    const s=A.levels[level];
    const anfang=level===1?('Europa '+de2(s.euroFirst)+', Mitte '+de2(s.midFirst)):(s.safeFirst!=null?de2(s.safeFirst):'–');
    const ende=level===1?('Europa '+de2(s.euroLast)+', Mitte '+de2(s.midLast)):(s.safeLast!=null?de2(s.safeLast):'–');
    return '<tr><td class="num">'+level+'</td><td>'+esc(look.names[level]||'')+'</td><td class="num" data-an-title="'+level+'">'+de2(s.title)+'</td><td>'+anfang+'</td><td>'+ende+'</td><td class="num">'+(s.promoStep!=null?de2(s.promoStep):'–')+'</td><td class="num">'+(s.relStep!=null?de2(s.relStep):'–')+'</td></tr>';
  }).join('');
  const ages=[];
  for (let age=base; age<=base+10; age++) ages.push(age);
  [20,49,50,60].forEach(function(offset){ const age=base+offset-1; if (ages.indexOf(age)<0) ages.push(age); });
  const factorRows=ages.map(function(age){
    const jahr=age-base+1;
    return '<tr><td class="num">'+jahr+'</td><td class="num">'+age+'</td><td class="num">'+esc(look.formatFactor(look.seasonFactor(age, true, end)))+'</td><td class="num">'+esc(look.formatFactor(look.titleFactor(age, true)))+'</td></tr>';
  }).join('');
  const euro8=look.euro(1, 8, true);
  const dfbRounds=['1. Runde','2. Runde','Achtelfinale','Viertelfinale','Halbfinale','Finale'];
  const dfbRows=dfbRounds.map(function(name){
    return '<tr data-dfb-round="'+esc(name)+'"><td>'+esc(name)+'</td><td class="num">'+de2(A.dfb[name])+'</td></tr>';
  }).join('');
  const landRows=[1,2,3,4,5,6,7].map(function(level){
    return '<tr><td class="num">'+level+'</td><td>'+esc(look.names[level]||'')+'</td><td class="num">'+de2(A.land.levelW[level])+'</td></tr>';
  }).join('');
  return '<h2>Ansehen</h2>'
    +'<p>Ansehen ist die Summe der auf heute gerechneten Erfolge, keine Spielstärke. Jede Zeile hat einen Ursprungswert und einen Faktor. Der Beitrag ist Ursprung mal Faktor, auf zwei Nachkommastellen gerundet. Die Summe dieser Beiträge wird noch einmal auf zwei Nachkommastellen gerundet. Eine laufende Saison zählt nicht.</p>'
    +'<p>Bezugsjahr ist das Startjahr der angezeigten Saison. Das Alter einer Zeile ist Bezugsjahr minus Startjahr der Zeile. Ist diese Saison nicht abgeschlossen, zählt sie selbst nicht: Jahr 1 ist die Saison davor. Ist sie abgeschlossen, ist sie selbst Jahr 1. Zum aktuellen Stand ist das Bezugsjahr '+end+', das Fenster beginnt bei Alter '+base+'.</p>'
    +'<p>Liga, Pokalrunde, Europa und der Amateur-Aufstieg nutzen den Saisonfaktor. Jahr 1 bis 5 zählen mal 2, Jahr 6 bis 10 mal 1,5. Ab Jahr 11 fällt der Faktor gleichmäßig von 1,5 bis zum Boden '+de2(A.rechnerFloorW)+' bei Jahr 50. Die Spanne dieser 40 Schritte ist Jahr minus 10, geteilt durch 40. Ab Jahr 50 bleibt der Faktor bei '+de2(A.rechnerFloorW)+', für importierte und für im Rechner gespielte Zeilen gleich. Titel nutzen einen anderen Faktor: jedes Jahr ein Hundertstel weniger, auf zwei Stellen gerundet, mindestens '+de2(0.4)+' ab Alter 60. Diese Titel bleiben dauerhaft, sie fallen nicht auf null.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Jahr','Alter','Saisonfaktor','Titelfaktor'])+factorRows+'</tbody></table>'
    +'<h3>Ligapunkte</h3>'
    +'<p>Platzpunkte gibt es auf den Ebenen 1 bis 6. Ab Ebene 7 ist der Ligaplatz null. Ein Aufstiegsplatz liegt 15 Prozent über dem besten Platz dahinter. Von dort aus addiert jeder bessere Aufstiegsplatz den Aufstiegsschritt. Ein Abstiegsplatz liegt 10 Prozent unter dem letzten sicheren Platz und verliert je weiterem Platz den Abstiegsschritt. Dazwischen wird linear vom ersten zum letzten sicheren Wert verteilt. In der Bundesliga sind die Europa-Plätze 1 bis '+A.levels[1].euroUntil+' linear von '+de2(A.levels[1].euroFirst)+' bis '+de2(A.levels[1].euroLast)+', das Mittelfeld danach linear von '+de2(A.levels[1].midFirst)+' bis '+de2(A.levels[1].midLast)+'. Der Abstieg rechnet dort vom Mittelfeld-Ende aus.</p>'
    +'<p>Platz 1 bekommt zusätzlich den Meistertitel der Ebene, als eigene Titelzeile. Historische Ligen nutzen die gespeicherte Ebene und ihre eigene Mannschaftszahl. Importierte Ebene 4 rechnet mit 2 Aufsteigern und 1 Absteiger, importierte Ebene 5 mit 1 Aufsteiger und 2 Absteigern, importierte Ebene 6 mit 2 Aufsteigern und keinem Abstieg. Eine abgeschlossene Rechner-Saison übergibt den tatsächlich gezählten Auf- und Abstieg, auch wenn er über dem Kern liegt.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Ebene','Name','Meistertitel','Sicherer Anfang','Sicheres Ende','Aufstiegsschritt','Abstiegsschritt'])+levels+'</tbody></table>'
    +'<p>Die folgenden Tafeln sind die Ursprungswerte vor dem Altersfaktor, mit dem Kern aus dem Gerüst. Wird der Abstieg einer 4. Liga oder Regionalliga größer, verschiebt dieselbe Funktion die Abstiegsplätze. Die Kurven bleiben an der Ebenennummer: die 4. Liga nutzt Ebene 4, die Regionalliga Ebene 5. Importierte Zeilen behalten ihre gespeicherte Ebene.</p>'
    +regelnPlaceTable(1, 20, 3, 0, 'Bundesliga, 20 Plätze, 3 Absteiger')
    +regelnPlaceTable(2, 20, 3, 3, '2. Bundesliga, 20 Plätze, 3 Auf- und 3 Absteiger')
    +regelnPlaceTable(3, 20, 4, 3, '3. Bundesliga, 20 Plätze, 3 Auf- und 4 Absteiger')
    +regelnPlaceTable(4, 18, 2, 2, '4. Liga, 18 Plätze, Aufstieg 2, Mindestabstieg 2')
    +regelnPlaceTable(5, 16, 1, 1, 'Regionalliga, 16 Plätze, Aufstieg 1, Mindestabstieg 1')
    +regelnPlaceTable(6, 18, 0, 2, 'Importierte Ebene 6, 18 Plätze, 2 Aufsteiger, kein Abstieg')
    +'<h3>Europa, Pokale, Aufstieg</h3>'
    +'<p>Europa gibt es nur für abgeschlossene Rechner-Saisons der Bundesliga, und nur den höchsten Wettbewerb. Platz 1 bis 4 ist CL mit '+de2(A.euro.CL)+', Platz 5 und 6 EL mit '+de2(A.euro.EL)+', Platz 7 UECL mit '+de2(A.euro.UECL)+'. Platz 8 bekommt ebenfalls UECL mit '+de2(euro8?euro8.pts:0)+', wenn der Pokalsieger in den Plätzen 1 bis 7 steht. Steht der Sieger selbst außerhalb dieser Plätze, bekommt er UECL, auch ohne Bundesliga-Zeile. Ein höherer Ligaplatz bleibt erhalten. Die Tabellenfarbe markiert Platz 8 nicht.</p>'
    +'<p>Beim DFB-Pokal zählt nur die erreichte Runde, nicht die Summe der Runden. Der Titel ist eine eigene Zeile. Der FDGB-Pokal hat denselben Titelwert und keine erfundenen Rundenpunkte. Deutsche Meisterschaft, Bundesliga-Meistertitel und DDR-Meisterschaft nutzen den Bundesliga-Titelwert '+de2(A.levels[1].title)+'.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['DFB-Runde','Ursprung'])+dfbRows+'<tr><td>Titel extra</td><td class="num">'+de2(A.dfb.title)+'</td></tr></tbody></table>'
    +'<p>Der Landespokal hängt am Feld. Jeder Teilnehmer bringt das Gewicht seiner Ebene, ein unbekannter Verein oder eine unbekannte Ebene das Gewicht '+de2(A.land.unknownW)+'. Das Rohbudget ist das Feld geteilt durch 8, mal 1 plus '+de2(A.land.roundK)+' je weiterer Runde nach der ersten. Die Siegersumme aus Budget und Titel bleibt bei höchstens '+A.land.winnerCap+'. Der Titel ist Budget mal '+de2(A.land.titleShare)+'. Normalerweise wird das Budget auf den Cent angehoben, dessen Siegersumme 10 ergibt, wenn sie sonst darunter läge. Die erreichte Runde ist Budget mal Rundenindex geteilt durch die Rundenzahl, das Finale also das ganze Budget. Gespeichert wird nur diese beste Runde. Der Sieger bekommt den Titel dazu.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Ebene','Name','Feldgewicht'])+landRows+'</tbody></table>'
    +'<p>Historische Landespokal-Titel ohne gespeichertes Feld rechnen mit 32 Teilnehmern ohne bekannte Liga, sechs Runden von der Vorrunde bis zum Finale und derselben Titelquote. Die Anhebung auf 10 entfällt dort. Ein in einer Saison gespeichertes Supercup-Ergebnis gibt dem Sieger '+de2(A.supercup.title)+' Titelpunkte. Historische Supercup-Siege zählen nicht.</p>'
    +'<p>Wer aus der Amateurliga tatsächlich aufsteigt und in dieser Saison keine andere Ligazeile hat, bekommt einmal '+de2(A.amateurUp)+' Ligapunkte und keinen Meistertitel. Wer nicht aufsteigt, hat aus der Amateurliga keinen Wert. Ein Aufstieg aus einer gezählten Liga steckt in den Platzpunkten, einschließlich der 15 Prozent auf dem Aufstiegsplatz. Dafür gibt es keine zweite Zeile.</p>';
}
function regelnTermin(){
  const blocks=[38,34,30].map(function(n){
    const text=termBlocks(n).map(function(b){ return b[0]+'–'+b[1]; }).join(', ');
    return '<tr><td class="num">'+n+'</td><td>'+esc(text)+'</td></tr>';
  }).join('');
  const fri=seasonFriday('2026/27');
  const gap=Math.round((new Date(fridayOf(20, 19)+'T12:00:00Z')-new Date(fridayOf(19, 19)+'T12:00:00Z'))/86400000);
  const open2040=seasonFriday('2040/41');
  const end2040=fridayOf(38, 19, open2040);
  return '<h2>Terminierung</h2>'
    +'<p>Jede Liga mit 16, 18 oder 20 Vereinen benutzt einen gespeicherten Hinrundenplan. 16 und 20 haben je Verein genau drei Breaks, also zwei gleiche Heim- oder Auswärtsfolgen hintereinander, und keine Dreierfolge. Genau einer der drei Breaks liegt in der Hinrunde. Die ersten beiden Spieltage wechseln die Seite, die letzten beiden der Hinrunde auch. Der letzte Hinrundentag und der erste Rückrundentag sind dieselbe Seite. Bei 18 Vereinen gibt es keine Dreierfolge, je Verein höchstens einen Break in der Hinrunde, zusammen 16 solche Breaks. Die Rückrunde spiegelt immer Heim und Gast.</p>'
    +'<p>Die Vereine werden 360-mal zufällig auf diesen Plan gelegt. Die Wertung eines Versuchs ist je Hinrundenpaar die Rundenzahl mal dem kleineren der beiden Ansehen. Die höchste Summe bleibt. Mit Wahrscheinlichkeit ein halb wird das Heimrecht des ganzen Plans getauscht. Andere Mannschaftszahlen, auch der Unterbau, nutzen ein Kreisverfahren: bei ungerader Zahl ein Freilos, dann die Rückrunde mit getauschtem Heimrecht. Jeder spielt gegen jeden zu Hause und auswärts. Die Spieltage sind (Mannschaftszahl minus 1) mal 2, bei ungerader Zahl Mannschaftszahl mal 2.</p>'
    +'<p>Der erste Freitag einer Saison ist der Freitag, der auf den 14. August des Startjahres fällt, oder der Freitag davor. Jeder weitere Spieltag liegt sieben Tage später. Liegt der Spieltag in der Rückrunde, kommen 28 Tage Winterpause dazu. Die Rückrunde beginnt nach der Hälfte der Spieltage. In '+esc(expandSeason('2026/27'))+' ist der erste Freitag der '+regelnDeDate(fri)+'. Zwischen dem Freitag des 19. und des 20. Spieltags liegen '+gap+' Tage. In '+esc(expandSeason('2040/41'))+' ist der erste Freitag der '+regelnDeDate(open2040)+', der 38. Spieltag fällt auf einen Freitag im Jahr '+end2040.slice(0,4)+'. So läuft der Kalender auch nach '+esc(expandSeason('2034/35'))+' weiter. Freitag ist dieser Tag, Samstag einen Tag später, Sonntag zwei, Mittwoch drei, Donnerstag vier.</p>'
    +'<p>Die Anstoßzeiten werden in Blöcken vergeben. Der erste Block hat sechs Spieltage, jeder weitere vier, abgeschnitten an der Hinrundengrenze und am Saisonende.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Spieltage','Blöcke'])+blocks+'</tbody></table>'
    +'<p>Zu Beginn hat kein Spiel eine Uhrzeit. Der Knopf für den ersten Spieltag setzt nur den ersten Block der gerade geöffneten Liga, und nur solange noch nichts terminiert ist. Sind alle Spiele eines Blocks eingetragen, kommt der nächste Block. Die sportliche Bewertung eines Blocks steht am ersten Spieltag dieses Blocks fest und ändert sich innerhalb des Blocks nicht. Die Simulation arbeitet die Blöcke der Reihe nach ab, spielt sie und terminiert erst danach den nächsten, damit die Tabelle weiterzählt. Bereits terminierte Spieltage bleiben stehen.</p>'
    +'<p>Ein Topspiel misst nur zwei Dinge: das bestehende Gesamtansehen der beiden Vereine und die aktuelle sportliche Bedeutung der Begegnung. Die Vorsaison kommt nicht extra dazu. Das Ansehen wird in der Liga auf 0 bis 100 gestreckt, der niedrigste Wert auf 0 und der höchste auf 100. Sind alle gleich, steht jeder bei 50. Das Ansehen eines Paares ist 0,4 mal dem Mittel der beiden Werte plus 0,6 mal dem kleineren Wert. Die sportliche Bedeutung ist 0, solange einer der beiden noch kein Spiel hat. Danach genügt es, dass es für mindestens einen Verein um etwas geht: Meisterschaft, Europa oder Aufstieg, Relegation oder Abstieg. Steht ein Verein in so einer Zone oder höchstens zwei Plätze davor, zählt seine Linie. Ein Spitzenreiter behält Gewicht, auch wenn der Titel nicht mehr eng ist. Liegen beide in derselben Linie, steigt der Wert, und noch einmal, wenn sie höchstens vier Plätze auseinanderliegen. Der Punkteabstand zur nächsten Linie wird an dem gemessen, was in den restlichen Spieltagen noch holbar ist, drei Punkte je offenem Spieltag. Die Form, alle Ergebnisse bis zum Block, Sieg 1, Remis 0,5, Niederlage 0, verschiebt den Wert nur leicht. Mit dem Saisonfortschritt wird die Bedeutung voller. Der Spielwert ist Ansehen mal seinem Gewicht plus Sport mal seinem Gewicht, auf eine Nachkommastelle gerundet, höchstens 100.</p>'
    +'<p>Die Gewichte folgen bei 38 Spieltagen dieser Staffel. Ansehen steht vorn, der aktuelle sportliche Stand gewinnt im Lauf der Saison. Die letzten beiden Spieltage haben keine Topspiele.</p>'
    +regelnPhaseTable(38)
    +'<p>Ligen mit weniger Spieltagen übernehmen dieselbe Entwicklung proportional: der Spieltag geteilt durch die Saisonlänge trifft dieselbe Stelle wie in der Staffel von 38. Bei 34 und bei 30 Spieltagen sieht das so aus.</p>'
    +regelnPhaseTable(34)
    +regelnPhaseTable(30)
    +'<p>Jeder Verein braucht von jeder vorhandenen Topspiel-Anstoßzeit seiner Liga mindestens zwei Spiele in der Saison. Das ist dieselbe Mindestzahl wie bei jeder anderen Uhrzeit, eine zusätzliche Obergrenze für die Saison gibt es nicht. In einem Terminierungsblock hat ein Verein höchstens drei Topspiele. An unmittelbar aufeinanderfolgenden Spieltagen hat er höchstens zwei, auch über die Blockgrenze hinweg und unabhängig davon, welche Topspielzeit es ist. Topspiele werden nicht künstlich gleichverteilt. Wer die Mindestzahl schon hat, bekommt dafür keinen Malus auf der Topspielzeit. Unter den verbindlichen Regeln gewinnt immer die attraktivere Begegnung. Sind zwei Begegnungen ähnlich attraktiv, höchstens zwei Spielwertpunkte auseinander, geht der Platz an den Verein, dem die Topspielzeit noch fehlt. Der Block wird gemeinsam nachjustiert, nicht nur Spieltag für Spieltag.</p>'
    +'<p>Die Mindestversorgung wird bei jeder Terminierung vorausgeschaut. Orientierungsziele, keine festen Sperren: bis Spieltag '+termCheckpoints(38).c1+' möglichst ein Einsatz je Topspielzeit, bis Spieltag '+termCheckpoints(38).c2+' möglichst zwei, zum Saisonende verpflichtend zwei. Bei 34 Spieltagen liegen die Ziele bei Spieltag '+termCheckpoints(34).c1+' und '+termCheckpoints(34).c2+', bei 30 Spieltagen bei '+termCheckpoints(30).c1+' und '+termCheckpoints(30).c2+'. Der Druck wächst, je knapper die restlichen Spieltage bis zum nächsten Ziel werden, und er wirkt vor dem Ziel, nicht erst in den letzten Blöcken. Offene Mindesteinsätze werden deshalb in den frühen Blöcken gelegt, solange das Ansehen die Wertung trägt und die Abstände klein sind. Ab Spieltag 28, in kürzeren Ligen an der entsprechenden Stelle, soll die Mindestzahl schon stehen. Reicht der Restplan rechnerisch nicht mehr, setzt die Mindestzahl den Platz fest.</p>'
    +'<p>Regionalplätze gehen zuerst an Duelle bis 100 km, dann an 101 bis 300 km. Über 300 km nur, wenn keine Begegnung bis 300 km den Platz unter den verbindlichen Regeln erreichen kann. Die Stufen stehen im Abschnitt Regionale Spiele.</p>';
}
function regelnTop(){
  return '<h2>Topspiele</h2>'
    +'<p>Die Wertung, die Gewichte und die Grenzen der Topspiele stehen im Abschnitt Terminierung. Hier nur die Zählung: Ein Topspiel ist jede Anstoßzeit mit der Art Topspiel. Die beiden letzten Spieltage sind keine Topspiele, sie laufen als Konferenz. Ein Verein zählt je Spieltag höchstens ein Topspiel, auch wenn die Liga mehrere Topspielzeiten hat. Drei Topspiele in einem Block oder drei an aufeinanderfolgenden Spieltagen sind nicht erlaubt. Eine Saisonobergrenze darüber hinaus gibt es nicht, und wer zwei Einsätze einer Topspielzeit schon hat, wird auf dieser Zeit nicht schlechter gestellt.</p>'
    +'<p>Verbindlich bleiben außerdem die Mindestzahl zwei je Uhrzeit, die Konferenzquote, die Regionalität und die 300-Kilometer-Regel. Attraktivität entscheidet erst danach. Bei einem Abstand von höchstens zwei Spielwertpunkten entscheidet die fehlende Mindestzahl.</p>';
}
function regelnRegional(){
  return '<h2>Regionale Spiele</h2>'
    +'<p>Jeder Regionalplatz aller Ligen bevorzugt kurze Duelle. Die Strecke ist der Großkreis mit Radius 6371 km, auf volle Kilometer gerundet. Fehlen Koordinaten, ist die Strecke unbekannt und zählt wie über 300 km. Die Auswahl hat drei Stufen. Stufe 1 sind Duelle bis 100 km und wird zuerst genommen. Stufe 2 sind 101 bis 300 km. Stufe 3, über 300 km, gibt es nur, wenn keine Begegnung bis 300 km den Platz übernehmen kann, ohne eine verbindliche Regel zu verletzen: Mindestanzahl je Uhrzeit, Konferenzquote, Mindesteinsätze je Topspielzeit, höchstens drei Topspiele im Block, höchstens zwei an aufeinanderfolgenden Spieltagen, die letzten beiden Spieltage und das Anstoßraster. Ein Topspiel ist dabei ein zulässiger Tauschpartner. Liegt eine Begegnung bis 300 km nur wegen des höheren Spielwerts auf einem Topspiel, übernimmt sie den Regionalplatz, und das Topspiel geht an die nächstbeste regelkonforme Begegnung. Zwischen Stufe 1 und Stufe 2 bleiben Topspiele unangetastet, dort bleibt die Attraktivität vorn. Gegen Konferenz und die übrigen Plätze geht Stufe 1 vor Stufe 2 und vor dem Spielwert. Innerhalb einer Stufe zählt eine bekannte Strecke zusätzlich mit dem Faktor 8. Ist ein Weg über 300 km unvermeidbar, nennt die Begründung die Regel, die den Tausch verhindert.</p>'
    +'<p>In den Ligen der Ebenen 1 bis 4 kostet ein weiterer Regionalplatz 220, wenn der Verein schon mehr als 1,5 Regionalspiele über dem bisherigen Schnitt aller Vereine liegt. Ein unvermeidbares Spiel über 300 km steht in der Begründung mit dem Grund.</p>';
}
function regelnAnstoss(){
  const leagues=[['BL','Bundesliga'],['BL2','2. Bundesliga'],['BL3','3. Bundesliga'],['L4NO','4. Liga'],['RGN','Regionalliga']];
  const blocks=leagues.map(function(pair){
    const close=closingSlot(pair[0]);
    return '<h3>'+esc(pair[1])+'</h3><p>Die beiden letzten Spieltage laufen gleichzeitig am Samstag um '+close.time+' als Konferenz.</p>'+regelnSlotTable(pair[0]);
  }).join('');
  return '<h2>Anstoßzeiten</h2>'
    +'<p>Die 4. Liga hat neun Anstöße, die Regionalliga acht. Sonntag 13:00 der Regionalliga hat keine Art. Jeder Verein braucht von jeder vorkommenden Uhrzeit mindestens zwei Spiele, einschließlich der Schlusszeit und einschließlich jeder Topspielzeit. Außerdem braucht er mindestens die Konferenzquote: mindestens 40 Prozent der Spieltage, auf volle Spiele aufgerundet. Bei 38 Spieltagen sind das '+confQuota(38)+', bei 34 sind es '+confQuota(34)+', bei 30 sind es '+confQuota(30)+'.</p>'
    +blocks
    +'<p>Die beiden letzten Spieltage laufen alle gleichzeitig auf dem ersten Samstagsplatz der Konferenz. Sie zählen für diese Uhrzeit und für die Konferenzquote mit. An den übrigen Spieltagen minimiert die Kostenrechnung die Summe, für beide Vereine. Fehlen einer Uhrzeit noch Einsätze und wäre die Zwei ohne den heutigen Platz nicht mehr erreichbar, bekommt dieser Platz 100.000 Abzug. Sonst gibt jeder fehlende Einsatz 2.500 Abzug. Ist die Zwei schon erreicht, kostet jeder weitere Einsatz über dieser Zwei 40, außer auf einer Topspielzeit: dort gibt es keinen Ausgleich und keinen Malus. Die Schlusszeit rechnet die beiden letzten Spieltage schon ein, ein zusätzlicher Einsatz kostet 40 je schon vorhandenem. Fehlt die Konferenzquote und ist sie ohne den heutigen Konferenzplatz nicht mehr zu schaffen, bekommt ein Konferenzplatz 80.000 Abzug und ein anderer Platz 80.000 Aufschlag. Liegt das Konferenzdefizit über 45 Prozent der restlichen normalen Spieltage, gibt es 500 Abzug je fehlendem Konferenzspiel. Ein Topspiel, das die drei je Block oder die zwei aufeinanderfolgenden Spieltage sprengen würde, ist gesperrt.</p>'
    +'<p>Im letzten Block werden Verstöße gegen diese Mindestzahlen getauscht, nur innerhalb eines Spieltags und nie an den beiden letzten Tagen. Ein Tausch darf keinen der beiden Vereine unter die Grenze drücken und darf die 300-Kilometer-Regel nicht brechen. Gibt es keinen solchen Tausch mehr, bleibt der Stand stehen.</p>';
}
function regelnKm(){
  const lids=[['BL','Bundesliga'],['BL2','2. Bundesliga'],['BL3','3. Bundesliga'],['L4NO','4. Liga'],['RGN','Regionalliga']];
  const rows=lids.map(function(pair){
    let late=null;
    slotsFor(pair[0]).forEach(function(s){ if (lateSunday(pair[0], s)) late=s; });
    return '<tr><td>'+esc(pair[1])+'</td><td>'+(late?regelnDow(late.dow)+' '+late.time:'keiner')+'</td></tr>';
  }).join('');
  return '<h2>300-Kilometer-Regel</h2>'
    +'<p>Die Grenze von 300 km gilt für jeden Regionalplatz, nicht nur für den spätesten Sonntag. Über 300 km wird ein Regionalplatz nur, wenn keine Begegnung des Spieltags mit bekannter Strecke bis 300 km den Platz unter den verbindlichen Regeln übernehmen kann. Der späteste regionale Sonntag steht in der Tabelle, er unterliegt derselben Stufenregel wie die übrigen Regionalplätze.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Liga','Spätester regionaler Sonntag'])+rows+'</tbody></table>'
    +'<p>Stufe 1 bis 100 km geht vor Stufe 2 von 101 bis 300 km. Eine unbekannte Strecke, auch 9999 km ohne Koordinaten, steht in Stufe 3. Dieselbe Prüfung gilt beim Tausch der Anstoßzeiten. Ist ein Weg über 300 km unvermeidbar, nennt die Begründung den Grund.</p>';
}
function regelnPokalzeit(){
  const order=['1. Runde','2. Runde','Achtelfinale','Viertelfinale','Halbfinale','Finale'];
  const rows=order.map(function(name){
    const plan=DFB_SLOT_PLANS[name]||[];
    const text=plan.map(function(s){
      return s.n+'× '+regelnDow(s.dow)+' '+s.time+' '+regelnKind(s.kind||'');
    }).join(', ');
    return '<tr data-dfb-plan="'+esc(name)+'"><td>'+esc(name)+'</td><td>'+esc(text)+'</td></tr>';
  }).join('');
  const land8=landSlotPlan(8, false).map(function(s){ return s.n+'× '+regelnDow(s.dow)+' '+s.time; }).join(', ');
  const landFin=landSlotPlan(1, true).map(function(s){ return regelnDow(s.dow)+' '+s.time; }).join(', ');
  return '<h2>Pokaltermine</h2>'
    +'<p>Die Wochentage und Anstoßzeiten des DFB-Pokals sind die des alten Rechners. Die 1. Runde liegt in der Woche vor dem ersten Spieltag, die 2. Runde, das Achtelfinale und das Viertelfinale in der Winterpause, Halbfinale und Finale nach dem letzten Spieltag. Der Anker ist der Freitag der Bundesliga mit 38 Spieltagen. Freitag ist dieser Tag, Samstag einen Tag später, Sonntag zwei, Mittwoch drei, Donnerstag vier. Liegt ein Verein an diesem Tag schon in der Liga, rückt die Runde um sieben Tage. Zuerst gehen die Plätze um 20:30 und 20:45 an die attraktivsten Paare. Die Wertung ist 28 Punkte je Ebene Abstand von 8, für Heim und Gast, plus 0,35 mal der Summe der in der Runde auf 0 bis 100 gestreckten Ansehen, plus ein Zuschlag, wenn beide hoch spielen: 160 wenn beide höchstens Ebene 1 sind, 90 bei höchstens Ebene 2, 35 bei höchstens Ebene 3. Vereine außerhalb der neun Ligen zählen als Ebene 7. Danach gehen die Regionalplätze an die kürzesten Strecken. Der Rest füllt die übrigen Plätze in der Reihenfolge des Plans.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['DFB-Runde','Plätze'])+rows+'</tbody></table>'
    +'<p>Das DFB-Finale wird als Samstag 20:45, Finale in Berlin, gezeigt. Jedes Landespokalspiel liegt am Samstag um 15:00, auch das Finale. Das Datum ist der Samstag vor der Saison, danach die freien Samstage der Winterpause und die Samstage nach dem letzten Spieltag. Der Samstag des DFB-Finales bleibt frei. Acht Spiele sind '+esc(land8)+'. Das Finale ist '+esc(landFin)+'.</p>';
}
function regelnMarken(){
  const names={meister:'Meister', cl:'Champions League', el:'Europa League', ecl:'Conference League', auf:'Aufstieg', 'auf-extra':'Zusatzaufstieg', 'rel-open':'Relegation offen', rel:'Relegation', ab:'Abstieg', 'ab-extra':'Zusatzabstieg', keine:'ohne Farbe'};
  const order=['meister','cl','el','ecl','auf','auf-extra','rel-open','rel','ab','ab-extra','keine'];
  const body=PY.map(function(l){
    const groups={};
    order.forEach(function(k){ groups[k]=[]; });
    for (let pl=1; pl<=l.size; pl++){
      const z=zone(l.id, pl, l.size)||'keine';
      if (!groups[z]) groups[z]=[];
      groups[z].push(pl);
    }
    const cells=order.map(function(k){ return '<td>'+esc(regelnRanges(groups[k]||[]))+'</td>'; }).join('');
    return '<tr><td>'+esc(l.name)+'</td>'+cells+'</tr>';
  }).join('');
  return '<h2>Tabellenmarkierung</h2>'
    +'<p>Gefärbt wird nur die Platzziffer. In der Bundesliga sind die letzten drei Plätze Abstieg, Platz 1 Meister, Platz 2 bis 4 Champions League, Platz 5 und 6 Europa League, Platz 7 Conference League. Die 2. und die 3. Bundesliga färben die Aufstiegsplätze aus dem Gerüst grün und die Abstiegsplätze aus dem Gerüst rot. Die 3. Bundesliga färbt vier Abstiegsplätze. In der 4. Liga sind zwei Aufstiegsplätze fest grün und zwei Abstiegsplätze fest rot. Weitere Abstiegsplätze sind hellrot, solange noch offen ist, wie viele Absteiger der 3. Bundesliga in die Hälfte fallen. In der Regionalliga ist ein Aufstiegsplatz fest grün. Der Platz dahinter ist bei gerader, noch offener Aufsteigerzahl hellgrün und wird grün, sobald die Zahl fest bei 4 liegt. Liegt die Zahl nach dem aktuellen Stand bei 3, ist derselbe Platz hellorange, die Relegation. Satt orange wird er erst, wenn A in der 3. Bundesliga fest bei 1 liegt. Ein Abstiegsplatz ist fest rot, weitere sind hellrot, bis die Punktespanne der 4. Liga sie festmacht. Steht die Zahl fest, verschwindet die hellere Farbe.</p>'
    +'<div class="regeln-swatches"><span><i class="sw-meister"></i>Meister</span><span><i class="sw-cl"></i>Champions League</span><span><i class="sw-el"></i>Europa League</span><span><i class="sw-ecl"></i>Conference League</span><span><i class="sw-auf"></i>Aufstieg</span><span><i class="sw-auf-extra"></i>Zusatzaufstieg</span><span><i class="sw-rel-open"></i><i class="sw-rel"></i>Relegation</span><span><i class="sw-ab"></i>Abstieg</span><span><i class="sw-ab-extra"></i>Zusatzabstieg</span></div>'
    +'<p>So färbt die angezeigte Saison '+esc(expandSeason(shown().name))+' eine volle Tabelle. Die Zahlen sind die Plätze.</p>'
    +'<table class="tbl regeln-tbl"><tbody>'+regelnHead(['Liga'].concat(order.map(function(k){ return names[k]; })))+body+'</tbody></table>'
    +'<table class="tbl stand regeln-sample"><tbody>'
    +'<tr><td class="pl z-meister">1</td><td class="l">Meister</td></tr>'
    +'<tr><td class="pl z-cl">2</td><td class="l">Champions League</td></tr>'
    +'<tr><td class="pl z-el">5</td><td class="l">Europa League</td></tr>'
    +'<tr><td class="pl z-ecl">7</td><td class="l">Conference League</td></tr>'
    +'<tr><td class="pl z-auf">1</td><td class="l">Aufstieg</td></tr>'
    +'<tr><td class="pl z-auf-extra">2</td><td class="l">Zusatzaufstieg</td></tr>'
    +'<tr><td class="pl z-rel-open">2</td><td class="l">Relegation offen</td></tr>'
    +'<tr><td class="pl z-rel">2</td><td class="l">Relegation</td></tr>'
    +'<tr><td class="pl z-ab">18</td><td class="l">Abstieg</td></tr>'
    +'<tr><td class="pl z-ab-extra">14</td><td class="l">Zusatzabstieg</td></tr>'
    +'<tr class="loyal"><td class="l" colspan="2">Ewige Bundesliga: nie abgestiegen</td></tr>'
    +'</tbody></table>'
    +'<p>Die Trendspalte vergleicht mit der Tabelle vor dem letzten schon gespielten Spieltag. Ein besserer Platz ist ein grünes Dreieck nach oben, ein schlechterer ein rotes nach unten, Gleichstand ein Strich. Vor dem ersten Spieltag steht der Strich. Die Form zeigt die letzten fünf Spiele, Sieg grün mit S, Remis grau mit U, Niederlage rot mit N. Die Tordifferenz ist grün, wenn sie positiv ist, und rot, wenn sie negativ ist. Der Spaltenkopf der Punkte ist orange.</p>'
    +'<p>In der ewigen Bundesliga-Tabelle sind die Vereine hell markiert, die seit ihrem Eintritt nie abgestiegen sind. Die Vereine der ersten Saison gelten als nie abgestiegen. Nach dem ersten Abstieg bleibt die Markierung aus, auch wenn der Verein zurückkehrt. Die ewige Tabelle zählt alle gespielten Partien aller Saisons einschließlich der laufenden, drei Punkte für einen Sieg.</p>';
}
function regelnSort(){
  return '<h2>Sortierung</h2>'
    +'<p>Die sportliche Tabelle sortiert nach Punkten, absteigend. Ein Sieg gibt 3, ein Remis 1. Danach die Tordifferenz, dann die erzielten Tore. Haben beide noch kein Spiel, bleibt die bisherige Reihenfolge der Liste. Sonst entscheidet der angezeigte Name, deutsch sortiert. Dieselbe Folge gilt für Heim- und Auswärtstabelle, für Hin- und Rückrunde und für die ewige Tabelle. Die Hinrunde geht bis zur Hälfte der Spieltage, bei ungerader Zahl aufgerundet. Heim zählt nur die Heimspiele, auswärts nur die Auswärtsspiele.</p>'
    +'<p>Ein Klick auf einen Spaltenkopf sortiert die sichtbaren Zeilen neu, zuerst absteigend mit Pfeil nach unten, der zweite Klick aufsteigend mit Pfeil nach oben. Eine leere Zelle und ein Strich stehen hinten. Eine Zahl liest das Komma als Dezimalstelle und ignoriert Punkte als Tausender. Ein Ergebnis mit Doppelpunkt wird als Tore mal 10.000 plus die zweite Zahl gelesen. Text sortiert deutsch, Zahlen im Text zählen als Zahlen. Gleiche Werte behalten die bisherige Reihenfolge. Eine Zeile mit einer einzigen, über die ganze Breite gezogenen Zelle bleibt unten. Die Pfeile und die neue Reihenfolge gelten, bis die Ansicht neu aufgebaut wird. Dieselbe Klickfolge gilt für die Sortierknöpfe über den Siegerlisten. Die Regeltabellen haben keine solchen Köpfe.</p>';
}
function regelnSim(){
  return '<h2>Simulation</h2>'
    +'<p>Der Knopf spielt die laufende Saison zu Ende. In jeder der neun Ligen werden die Blöcke nacheinander terminiert und sofort gespielt, damit der nächste Block die neue Tabelle sieht. Tore zieht eine Poisson-Verteilung, Heim mit 1,45 und Gast mit 1,15, unabhängig voneinander, höchstens 8 je Seite. Ansehen und Tabellenplatz ändern die Tore nicht. Der Unterbau spielt denselben Torwurf über das Kreisverfahren, ohne gespeicherten Break-Plan und ohne Anstoßzeiten, alle Spiele auf einmal. Ist die Aufsteigerzahl einer 4. Liga ungerade, spielt derselbe Knopf danach die Relegation: Hinspiel, Rückspiel, bei Gleichstand eine Verlängerung und, wenn es danach noch gleichsteht, ein Elfmeterschießen. Die Saison wird erst danach abgeschlossen. Danach folgen die Pokale. Das Ansehen wird neu gerechnet.</p>'
    +'<p>In der laufenden Saison ändern die Plus- und Minus-Knöpfe neben dem Ergebnis die Tore, nie unter null. Ist die andere Seite noch leer, wird sie null. Ist ein Block vollständig eingetragen, wird der nächste Block terminiert. Ist die Saison abgeschlossen, legt derselbe Knopf die nächste Saison an. Auf '+esc(expandSeason('2026/27'))+' folgt '+esc(expandSeason(nextName('2026/27')))+'. Der Kurzname im Datenstand wird beim Anzeigen immer zur vollen Jahreszahl ergänzt.</p>'
    +'<p>Der Knopf Spieltag simulieren steht über dem Spielplan. Er trägt die noch offenen Spiele des angezeigten Spieltags ein. Ist der Spieltag schon voll, nimmt er den nächsten offenen. Der Torwurf ist derselbe wie bei der Saison. Fehlt die Anstoßzeit, wird der Block vorher terminiert. Danach bleibt jedes Ergebnis über die Plus- und Minus-Knöpfe änderbar, auch wenn die Saison schon simuliert wurde. Tabelle, Statistik, Auf- und Abstieg und die Relegation rechnen dann neu.</p>';
}
function regelnSections(){
  return [
    {id:'liga', label:'Ligasystem', html:regelnLiga()},
    {id:'aufstieg', label:'Auf- und Abstieg', html:regelnAufstieg()},
    {id:'pokale', label:'Pokale', html:regelnPokale()},
    {id:'ansehen', label:'Ansehen', html:regelnAnsehen()},
    {id:'termin', label:'Terminierung', html:regelnTermin()},
    {id:'top', label:'Topspiele', html:regelnTop()},
    {id:'regional', label:'Regionale Spiele', html:regelnRegional()},
    {id:'anstoss', label:'Anstoßzeiten', html:regelnAnstoss()},
    {id:'km', label:'300-Kilometer-Regel', html:regelnKm()},
    {id:'pokalzeit', label:'Pokaltermine', html:regelnPokalzeit()},
    {id:'marken', label:'Tabellenmarkierung', html:regelnMarken()},
    {id:'sort', label:'Sortierung', html:regelnSort()},
    {id:'sim', label:'Simulation', html:regelnSim()}
  ];
}
function regelnHTML(){
  const secs=regelnSections();
  const nav=secs.map(function(s, i){
    return '<button type="button" data-regel="'+s.id+'"'+(i?'':' class="on" aria-current="true"')+'>'+esc(s.label)+'</button>';
  }).join('');
  const body=secs.map(function(s){ return '<section id="regel-'+s.id+'">'+s.html+'</section>'; }).join('');
  return '<div class="regeln-page" data-regeln="1"><nav class="regeln-nav" aria-label="Abschnitte">'+nav+'</nav><div class="regeln-body">'+body+'</div></div>';
}
function regelnSpy(){
  const pane=document.querySelector('.regeln-body');
  if (!pane) return;
  const secs=[].slice.call(pane.querySelectorAll('section[id^="regel-"]'));
  if (!secs.length) return;
  const paneTop=pane.getBoundingClientRect().top;
  let current=secs[0];
  secs.forEach(function(sec){
    if (sec.getBoundingClientRect().top-paneTop<=12) current=sec;
  });
  const id=current.id.replace(/^regel-/,'');
  [].slice.call(document.querySelectorAll('.regeln-nav button')).forEach(function(b){
    const on=b.getAttribute('data-regel')===id;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current','true');
    else b.removeAttribute('aria-current');
  });
}
function regelnProof(){
  const fails=[];
  const html=regelnHTML();
  const lower=html.toLowerCase();
  ['rb leipzig','rasenballsport','red bull leipzig','zuschauer','spieler'].forEach(function(needle){
    if (lower.indexOf(needle)>=0) fails.push('verboten '+needle);
  });
  const host=document.createElement('div');
  host.innerHTML=html;
  document.body.appendChild(host);
  try{
    const text=host.textContent||'';
    if (/\d{4}\/\d{2}(?!\d)/.test(text)) fails.push('Kurzsaison');
    if (text.indexOf(expandSeason('2026/27'))<0||text.indexOf(expandSeason('2040/41'))<0) fails.push('Langsaison');
    if (navHTML().indexOf('data-mode="REG"')<0||navHTML().indexOf('>Regeln<')<0) fails.push('Reiter');
    const mode=view.mode;
    view.mode='REG';
    const bar=staffelHTML();
    view.mode=mode;
    if (bar.indexOf('Regeln des Rechners')<0) fails.push('Leiste');
    const nav=host.querySelectorAll('.regeln-nav button');
    const pane=host.querySelector('.regeln-body');
    const page=host.querySelector('.regeln-page');
    if (nav.length!==13||!pane||!page) fails.push('Aufbau');
    const btn=nav[0];
    if (!btn||getComputedStyle(btn).cursor!=='pointer') fails.push('Regeln Hand');
    const sel=getComputedStyle(btn).userSelect||getComputedStyle(btn).webkitUserSelect;
    if (sel!=='none') fails.push('Regeln markierbar '+sel);
    const pageCss=getComputedStyle(page);
    const paneCss=getComputedStyle(pane);
    const navCss=getComputedStyle(host.querySelector('.regeln-nav'));
    if (pageCss.overflowX!=='hidden'&&pageCss.overflow!=='hidden') fails.push('Seitenkasten '+pageCss.overflow);
    if (paneCss.overflowY!=='auto'&&paneCss.overflowY!=='scroll') fails.push('Inhalt '+paneCss.overflowY);
    if (navCss.overflowY==='auto'||navCss.overflowY==='scroll') fails.push('Navigation scrollt');
    PY.forEach(function(l){
      const row=host.querySelector('[data-liga="'+l.id+'"]');
      if (!row||row.getAttribute('data-size')!==String(l.size)||row.cells[2].textContent!==String(l.size)) fails.push('Liga '+l.id);
    });
    ['BL','BL2','BL3','L4NO','RGN'].forEach(function(lid){
      const table=host.querySelector('[data-slots="'+lid+'"]');
      const dom={};
      if (!table){ fails.push('Slot-Tabelle '+lid); return; }
      [].slice.call(table.querySelectorAll('[data-slot]')).forEach(function(tr){
        const parts=tr.getAttribute('data-slot').split('|');
        const key=parts[1]+'|'+parts[2]+'|'+parts[3];
        if (tr.cells[3].textContent!==String(+tr.cells[3].textContent)) fails.push('Slotzahl '+lid);
        dom[key]=(dom[key]||0)+(+tr.cells[3].textContent);
      });
      const expect={};
      slotsFor(lid).forEach(function(s){
        const key=s.dow+'|'+s.time+'|'+(s.kind||'');
        expect[key]=(expect[key]||0)+1;
      });
      Object.keys(expect).forEach(function(key){ if (dom[key]!==expect[key]) fails.push('Slot '+lid+' '+key); });
      Object.keys(dom).forEach(function(key){ if (expect[key]!==dom[key]) fails.push('Slot extra '+lid+' '+key); });
    });
    if (slotsFor('L4NO').length!==9 || JSON.stringify(slotsFor('L4SW'))!==JSON.stringify(slotsFor('L4NO'))) fails.push('4. Liga Anstoß');
    const look=window.FR_AN.look;
    const cell=host.querySelector('[data-pts="BL-1"]');
    if (!cell||cell.textContent!==de2(look.place(1, 20, 1, 3, 0))) fails.push('Platzpunkte');
    [1,2,3,4,5,6].forEach(function(level){
      const title=host.querySelector('[data-an-title="'+level+'"]');
      if (!title||title.textContent!==de2(look.A.levels[level].title)) fails.push('Titel '+level);
    });
    ['1. Runde','Finale'].forEach(function(name){
      const row=host.querySelector('[data-dfb-round="'+name+'"]');
      if (!row||row.cells[1].textContent!==de2(look.A.dfb[name])) fails.push('DFB '+name);
    });
    if (text.indexOf('1,45')<0||text.indexOf('1,15')<0||text.indexOf('300')<0) fails.push('Kennzahl');
    if (text.indexOf('Hin- und Rückspiel')<0||text.indexOf('i.E.')<0||text.indexOf('Finale in Berlin')<0) fails.push('Satz');
    if (confQuota(38)!==16||confQuota(34)!==14||confQuota(30)!==12) fails.push('Quote');
    if (text.indexOf('aufgerundet')<0||text.indexOf('mindestens 40 Prozent')<0) fails.push('Quote Text');
    if (!host.querySelector('.z-meister')||!host.querySelector('.z-ab-extra')||!host.querySelector('tr.loyal')) fails.push('Farben');
  }finally{
    host.remove();
  }
  return fails;
}

function render(){
  ensureSeason();
  parseHash();
  if (view.mode==='AM'){
    const n=amateurStates().length;
    if (view.sub<0||view.sub>=n) view.sub=0;
  } else if (view.mode==='RE'){
    const n=realFlat().length;
    if (view.sub<0||view.sub>=n) view.sub=0;
  } else if (view.mode==='PK'){
    const n=pokalList().length;
    if (view.sub<0||view.sub>=n) view.sub=0;
  }
  if (view.mode==='L4'){ view.mode=(view.sub===1?'L4SW':'L4NO'); view.sub=0; }
  if (view.mode==='RG'){
    const ids=['RGN','RGNO','RGW','RGS'];
    view.mode=ids[view.sub]||ids[0];
    view.sub=0;
  }
  let item=NAV.find(function(n){ return n.id===view.mode; });
  if (!item && !L[view.mode]){ view.mode='BL'; view.sub=0; view.sheet='all'; item=NAV.find(function(n){ return n.id==='BL'; }); }
  if (item&&item.ids && (view.sub<0||view.sub>=item.ids.length)) view.sub=0;
  document.getElementById('leagueNav').innerHTML=navHTML();
  document.getElementById('staffelBar').innerHTML=staffelHTML();
  const btn=document.getElementById('simBtn');
  btn.textContent='Saison simulieren';
  let html='';
  if (view.club) html=infoHTML(view.club);
  else if (view.mode==='VI') html=viHTML();
  else if (view.mode==='IN') html=infoPageHTML();
  else if (view.mode==='AM') html=amateurHTML();
  else if (view.mode==='RE') html=realHTML();
  else if (view.mode==='PK') html=pokalHTML();
  else if (view.mode==='AN') html=ansehenHTML();
  else if (view.mode==='REG') html=regelnHTML();
  else if (item&&item.ids) html=tableHTML(item.ids[view.sub]||item.ids[0]);
  else html=tableHTML(view.mode);
  // Mitgenommener Reiter existiert auf dieser Seite nicht: auf den ersten Reiter zurück
  if (!view.club && view.sheet && view.sheet!=='all' && view.mode!=='AN' && html.indexOf('data-sheet="')>=0 && html.indexOf('data-sheet="'+view.sheet+'"')<0){
    try{ history.replaceState(null, '', '#m/'+view.mode+'/'+(view.sub||0)); }catch(e){ location.hash='#m/'+view.mode+'/'+(view.sub||0); return; }
    return render();
  }
  pairRendering=true;
  document.getElementById('view').innerHTML=html;
  pairRendering=false;
  remarkPair();
  if (view.mode==='REG'){
    const pane=document.querySelector('.regeln-body');
    if (pane) pane.addEventListener('scroll', regelnSpy);
    regelnSpy();
  }
  fitTitleLists();
  refitTitleListsAfterFonts();
  fitTermScrolls();
}
function fitTermScrolls(){
  [].slice.call(document.querySelectorAll('.term-scroll')).forEach(function(sc){
    sc.style.flex='';
    sc.style.height='';
    sc.style.maxHeight='';
    const max=sc.clientHeight;
    if (max<40) return;
    const table=sc.querySelector('table');
    const nodes=[];
    if (table&&table.tBodies[0]){
      const head=table.querySelector('thead');
      if (head) nodes.push(head);
      [].slice.call(table.tBodies[0].rows).forEach(function(tr){ nodes.push(tr); });
    } else {
      [].slice.call(sc.children).forEach(function(el){ nodes.push(el); });
    }
    let used=0, all=true;
    for (let i=0;i<nodes.length;i++){
      const h=nodes[i].getBoundingClientRect().height;
      if (!h) continue;
      if (used+h>max+0.5){ all=false; break; }
      used+=h;
    }
    if (!all && used>=24 && used<max-0.5){
      const chrome=sc.offsetHeight-sc.clientHeight;
      const px=Math.ceil(used+chrome);
      sc.style.flex='0 0 auto';
      sc.style.height=px+'px';
      sc.style.maxHeight=px+'px';
    }
  });
}
function fitTitleLists(){
  const cap=360;
  document.querySelectorAll('.title-years').forEach(function(list){
    list.style.overflowY='auto';
    list.style.overflowX='hidden';
    list.style.scrollbarGutter='stable';
    list.style.maxHeight=cap+'px';
    let h=0;
    [...list.children].forEach(function(li){
      const next=h+li.offsetHeight;
      if (next<=cap) h=next;
    });
    if (!h || list.scrollHeight<=h){
      list.style.maxHeight='none';
      list.style.overflow='visible';
      return;
    }
    list.style.maxHeight=h+'px';
  });
}
let titleFontFitArmed=false;
function refitTitleListsAfterFonts(){
  if (titleFontFitArmed) return;
  const fonts=document.fonts;
  if (!fonts || !fonts.ready || typeof fonts.ready.then!=='function') return;
  titleFontFitArmed=true;
  fonts.ready.then(function(){ fitTitleLists(); });
}
function ansehenFilter(){
  const search=document.getElementById('anSearch');
  const liga=document.getElementById('anLiga');
  const bl=document.getElementById('anBl');
  if (!search || !liga || !bl) return;
  const q=(search.value||'').toLowerCase();
  let n=0;
  document.querySelectorAll('#anList tbody tr').forEach(function(tr){
    const ok=(!q || (tr.getAttribute('data-name')||'').indexOf(q)>=0) && (!liga.value || tr.getAttribute('data-liga')===liga.value) && (!bl.value || tr.getAttribute('data-bl')===bl.value);
    tr.hidden=!ok;
    if (ok) n++;
  });
  const count=document.getElementById('anCount');
  if (count) count.textContent=n+' Vereine';
}
document.addEventListener('input', ansehenFilter);
document.addEventListener('change', ansehenFilter);
function sortStored(raw){
  if (raw==null) return null;
  const text=String(raw).trim();
  if (!text) return null;
  const n=+text;
  return text!=='' && !isNaN(n) ? n : text;
}
function sortKeyOf(cell){
  if (!cell) return null;
  if (cell.hasAttribute('data-sort')) return sortStored(cell.getAttribute('data-sort'));
  let t=(cell.textContent||'').replace(/\s+/g,' ').trim();
  if (!t || t==='–' || t==='-') return null;
  const trend=t.match(/^[▲▼]\s*(\d+)$/);
  if (trend) return (t.charAt(0)==='▲'?1:-1)*(+trend[1]);
  const score=t.match(/^(\d+)\s*:\s*(\d+)$/);
  if (score) return (+score[1])*10000+(+score[2]);
  const num=t.replace(/\s/g,'').replace(/^\+/,'').replace(/\./g,'').replace(',','.').replace(/\.$/,'');
  if (/^-?\d+(\.\d+)?$/.test(num)) return +num;
  return t;
}
function compareSort(a, b, dir){
  if (a==null && b==null) return 0;
  if (a==null) return 1;
  if (b==null) return -1;
  const c=(typeof a==='number' && typeof b==='number') ? a-b : String(a).localeCompare(String(b), 'de', {numeric:true, sensitivity:'base'});
  return c*dir;
}
function paintSort(heads, active, dir){
  heads.forEach(function(h){
    h.classList.remove('sort-on');
    const old=h.querySelector('.sort-arrow');
    if (old) old.remove();
  });
  if (!active) return;
  active.classList.add('sort-on');
  const arrow=document.createElement('span');
  arrow.className='sort-arrow';
  arrow.setAttribute('aria-hidden','true');
  arrow.textContent=dir<0?'▼':'▲';
  active.appendChild(arrow);
}
function sortHeader(th){
  const table=th.closest('table');
  const body=table&&table.tBodies&&table.tBodies[0];
  if (!body) return;
  const col=[...th.parentNode.children].indexOf(th);
  if (col<0) return;
  const prevCol=table.dataset.sortCol;
  const prevDir=+table.dataset.sortDir||0;
  const dir=(prevCol===String(col) && prevDir===-1)?1:-1;
  table.dataset.sortCol=String(col);
  table.dataset.sortDir=String(dir);
  const data=[], tail=[];
  [...body.rows].forEach(function(row, i){
    if (row.cells.length===1 && row.cells[0].colSpan>1) tail.push(row);
    else data.push({row:row, i:i});
  });
  data.sort(function(a, b){
    return compareSort(sortKeyOf(a.row.cells[col]), sortKeyOf(b.row.cells[col]), dir) || a.i-b.i;
  });
  data.forEach(function(item){ body.appendChild(item.row); });
  tail.forEach(function(row){ body.appendChild(row); });
  paintSort([...table.querySelectorAll('thead th')], th, dir);
}
function sortListHeader(btn){
  const block=btn.closest('.sort-block');
  const list=block&&block.querySelector('ol');
  if (!list) return;
  const col=btn.getAttribute('data-listcol')||'0';
  const prevDir=+block.dataset.sortDir||0;
  const dir=(block.dataset.sortCol===col && prevDir===-1)?1:-1;
  block.dataset.sortCol=col;
  block.dataset.sortDir=String(dir);
  const items=[...list.children].filter(function(el){ return el.tagName==='LI'; }).map(function(el, i){
    return {el:el, i:i, v:sortStored(el.getAttribute('data-sort'+col))};
  });
  items.sort(function(a, b){ return compareSort(a.v, b.v, dir) || a.i-b.i; });
  items.forEach(function(item){ list.appendChild(item.el); });
  paintSort([...block.querySelectorAll('.sort-th')], btn, dir);
}
let openSiegerTipEl=null;
function closeSiegerTip(){
  if (!openSiegerTipEl) return;
  const tip=openSiegerTipEl;
  const btn=tip._btn;
  tip.classList.remove('is-open');
  tip.style.left='';
  tip.style.top='';
  if (btn && tip.parentNode!==btn) btn.appendChild(tip);
  openSiegerTipEl=null;
}
function openSiegerTip(btn){
  const tip=btn&&btn.querySelector&&btn.querySelector('.sieger-tip');
  if (!tip) return;
  if (openSiegerTipEl && openSiegerTipEl!==tip) closeSiegerTip();
  tip._btn=btn;
  if (tip.parentNode!==document.body) document.body.appendChild(tip);
  tip.classList.add('is-open');
  tip.style.left='0px';
  tip.style.top='0px';
  const margin=4;
  const tw=tip.offsetWidth;
  const th=tip.offsetHeight;
  const r=btn.getBoundingClientRect();
  let top=r.bottom+4;
  if (top+th>window.innerHeight-margin) top=r.top-th-4;
  if (top<margin) top=Math.min(r.bottom+4, Math.max(margin, window.innerHeight-th-margin));
  let left=r.left+r.width/2-tw/2;
  left=Math.max(margin, Math.min(left, window.innerWidth-tw-margin));
  tip.style.left=Math.round(left)+'px';
  tip.style.top=Math.round(top)+'px';
  openSiegerTipEl=tip;
}
let openTitleTipEl=null;
function closeTitleTip(){
  if (!openTitleTipEl) return;
  const tip=openTitleTipEl;
  const chip=tip._chip;
  tip.classList.remove('is-open');
  tip.style.left='';
  tip.style.top='';
  tip.style.maxWidth='';
  if (chip && tip.parentNode!==chip) chip.appendChild(tip);
  openTitleTipEl=null;
}
function openTitleTip(chip){
  const tip=chip.querySelector('.title-tip');
  if (!tip) return;
  if (openTitleTipEl && openTitleTipEl!==tip) closeTitleTip();
  tip._chip=chip;
  if (tip.parentNode!==document.body) document.body.appendChild(tip);
  tip.classList.add('is-open');
  const margin=12;
  const maxW=Math.max(160, Math.min(840, window.innerWidth-margin*2));
  tip.style.maxWidth=maxW+'px';
  tip.style.left='0px';
  tip.style.top='0px';
  const tw=tip.offsetWidth;
  const th=tip.offsetHeight;
  const r=chip.getBoundingClientRect();
  let left=Math.min(Math.max(margin, r.left), Math.max(margin, window.innerWidth-tw-margin));
  let top=r.bottom+8;
  if (top+th>window.innerHeight-margin) top=r.top-th-8;
  if (top<margin) top=margin;
  if (top+th>window.innerHeight-margin) top=Math.max(margin, window.innerHeight-th-margin);
  tip.style.left=Math.round(left)+'px';
  tip.style.top=Math.round(top)+'px';
  openTitleTipEl=tip;
}
let pairHot=null, pairRendering=false;
function markClubs(h, a){
  document.querySelectorAll('#view tr.pair').forEach(function(tr){ tr.classList.remove('pair'); });
  if (!h||!a) return false;
  const row=document.querySelector('.md-row[data-home="'+h+'"][data-away="'+a+'"]');
  const host=row&&(row.closest('.league-board')||row.closest('.rel-page'));
  const table=host&&host.querySelector('table.stand tbody');
  if (!table) return false;
  let n=0;
  [h, a].forEach(function(id){
    const tr=table.querySelector('tr[data-team="'+id+'"]');
    if (tr){ tr.classList.add('pair'); n++; }
  });
  return n>0;
}
function remarkPair(){
  if (!pairHot) return;
  if (!markClubs(pairHot.h, pairHot.a)) pairHot=null;
}
document.addEventListener('mouseover', function(ev){
  const row=ev.target.closest&&ev.target.closest('.md-row[data-home]');
  if (!row||!row.getAttribute('data-away')) return;
  const h=row.getAttribute('data-home'), a=row.getAttribute('data-away');
  if (pairHot&&pairHot.via==='pointer'&&pairHot.h===h&&pairHot.a===a) return;
  pairHot={h:h, a:a, via:'pointer'};
  if (!markClubs(h, a)) pairHot=null;
});
document.addEventListener('mouseout', function(ev){
  if (pairRendering) return;
  const row=ev.target.closest&&ev.target.closest('.md-row[data-home]');
  if (!row||!row.isConnected||!pairHot||pairHot.via!=='pointer') return;
  if (pairHot.h!==row.getAttribute('data-home')||pairHot.a!==row.getAttribute('data-away')) return;
  const to=ev.relatedTarget;
  if (to&&row.contains(to)) return;
  pairHot=null;
  markClubs('','');
});
document.addEventListener('focusin', function(ev){
  const row=ev.target.closest&&ev.target.closest('.md-row[data-home]');
  if (!row||!row.getAttribute('data-away')) return;
  const h=row.getAttribute('data-home'), a=row.getAttribute('data-away');
  if (pairHot&&pairHot.via==='pointer') return;
  if (pairHot&&pairHot.via==='focus'&&pairHot.h===h&&pairHot.a===a) return;
  pairHot={h:h, a:a, via:'focus'};
  if (!markClubs(h, a)) pairHot=null;
});
document.addEventListener('focusout', function(ev){
  if (pairRendering) return;
  const row=ev.target.closest&&ev.target.closest('.md-row[data-home]');
  if (!row||!row.isConnected||!pairHot||pairHot.via!=='focus') return;
  if (pairHot.h!==row.getAttribute('data-home')||pairHot.a!==row.getAttribute('data-away')) return;
  const to=ev.relatedTarget;
  if (to&&row.contains(to)) return;
  pairHot=null;
  markClubs('','');
});
document.addEventListener('mouseover', function(ev){
  const chip=ev.target.closest && ev.target.closest('.title-chip');
  if (chip) openTitleTip(chip);
  const crest=ev.target.closest && ev.target.closest('.sieger-crest');
  if (crest) openSiegerTip(crest);
});
document.addEventListener('mouseout', function(ev){
  const chip=ev.target.closest && ev.target.closest('.title-chip');
  if (chip){
    const to=ev.relatedTarget;
    if (!(to && chip.contains(to))) closeTitleTip();
  }
  const crest=ev.target.closest && ev.target.closest('.sieger-crest');
  if (!crest) return;
  const to=ev.relatedTarget;
  if (to && crest.contains(to)) return;
  closeSiegerTip();
});
document.addEventListener('focusin', function(ev){
  const chip=ev.target.closest && ev.target.closest('.title-chip');
  if (chip) openTitleTip(chip);
  const crest=ev.target.closest && ev.target.closest('.sieger-crest');
  if (crest) openSiegerTip(crest);
});
document.addEventListener('focusout', function(ev){
  const chip=ev.target.closest && ev.target.closest('.title-chip');
  if (chip && !(ev.relatedTarget && chip.contains(ev.relatedTarget))) closeTitleTip();
  const crest=ev.target.closest && ev.target.closest('.sieger-crest');
  if (!crest) return;
  if (ev.relatedTarget && crest.contains(ev.relatedTarget)) return;
  closeSiegerTip();
});
document.addEventListener('scroll', function(){ closeSiegerTip(); }, true);
document.addEventListener('click', function(ev){
  if (ev.target.id==='exportBtn'){ exportFile(); return; }
  if (ev.target.id==='importBtn'){ const input=document.getElementById('importFile'); if (input) input.click(); return; }
  if (ev.target.id==='resetBtn'){
    importPending=null;
    openDialog('Das setzt alles auf die erste Saison zurück und löscht den gespeicherten Spielstand. Das lässt sich nicht rückgängig machen. Exportiere den Spielstand vorher, wenn du ihn behalten willst.', 'Zurücksetzen', 'reset');
    return;
  }
  if (ev.target.id==='standYes'){ confirmDialog(); return; }
  if (ev.target.id==='standNo'){ importPending=null; dialogMode=''; closeDialog(); return; }
  const jump=ev.target.closest('[data-regel]');
  if (jump && jump.closest('.regeln-nav')){
    const pane=document.querySelector('.regeln-body');
    const sec=document.getElementById('regel-'+jump.getAttribute('data-regel'));
    if (pane && sec){
      pane.scrollTop=sec.getBoundingClientRect().top-pane.getBoundingClientRect().top+pane.scrollTop;
    }
    regelnSpy();
    return;
  }
  const th=ev.target.closest('thead th');
  if (th && th.closest('#view')){ sortHeader(th); return; }
  const sortBtn=ev.target.closest('.sort-th');
  if (sortBtn){ sortListHeader(sortBtn); return; }
  const term=ev.target.closest('[data-term]');
  if (term){ if (liveHere()) scheduleFirst(currentLid()); render(); return; }
  const mdsim=ev.target.closest('[data-mdsim]');
  if (mdsim){ if (!mdsim.disabled && liveHere()) simulateMatchday(currentLid()); render(); return; }
  const cupDraw=ev.target.closest('[data-cupdraw]');
  if (cupDraw){
    drawCupKey(cupDraw.getAttribute('data-cupdraw'));
    render();
    return;
  }
  const cupGoal=ev.target.closest('[data-cup-goal]');
  if (cupGoal){
    changeCupGoal(cupGoal.getAttribute('data-cup-goal'), cupGoal.getAttribute('data-side'), +cupGoal.getAttribute('data-dir')||0);
    render();
    const again=document.querySelector('.goal[data-cup-goal="'+cupGoal.getAttribute('data-cup-goal')+'"][data-side="'+cupGoal.getAttribute('data-side')+'"][data-dir="'+cupGoal.getAttribute('data-dir')+'"]');
    if (again) again.focus({preventScroll:true});
    return;
  }
  const goal=ev.target.closest('[data-goal]');
  if (goal){
    const grow=goal.closest('.md-row');
    const spec={i:goal.getAttribute('data-goal'), side:goal.getAttribute('data-side'), dir:goal.getAttribute('data-dir')};
    if (grow && grow.hasAttribute('data-home')) pairHot={h:grow.getAttribute('data-home'), a:grow.getAttribute('data-away'), via:(ev.screenX||ev.screenY)?'pointer':'focus'};
    changeGoal(+spec.i, spec.side, +spec.dir);
    render();
    const again=document.querySelector('.goal[data-goal="'+spec.i+'"][data-side="'+spec.side+'"][data-dir="'+spec.dir+'"]');
    if (again) again.focus({preventScroll:true});
    return;
  }
  const decEl=ev.target.closest('[data-dec]');
  if (decEl && handleDecision(decEl)) return;
  const rel=ev.target.closest('[data-rel-leg]');
  if (rel){
    changeRel(rel.getAttribute('data-rel-parent'), +rel.getAttribute('data-rel-leg'), rel.getAttribute('data-rel-side'), +rel.getAttribute('data-rel-dir'));
    render();
    return;
  }
  const step=ev.target.closest('[data-md]');
  if (step && !step.disabled){
    const lid=currentLid();
    const matches=lid&&cur().leagues[lid]?cur().leagues[lid].matches||[]:[];
    const days=matches.reduce(function(n,m){ return Math.max(n, m.md||0); }, 1);
    view.md=Math.max(1, Math.min(days, (view.md||1)+(+step.getAttribute('data-md'))));
    render();
    return;
  }
  const anTab=ev.target.closest('[data-an]');
  if (anTab){ go('#m/AN/'+anTab.getAttribute('data-an')); return; }
  const anClub=ev.target.closest('[data-anclub]');
  if (anClub){ go('#m/AN/liste/'+anClub.getAttribute('data-anclub')); return; }
  if (ev.target.closest('[data-anback]')){ go('#m/AN/liste'); return; }
  const anGuide=ev.target.closest('[data-anguide]');
  if (anGuide){ view.anGuide=anGuide.getAttribute('data-anguide'); render(); return; }
  const termSubBtn=ev.target.closest('[data-termsub]');
  if (termSubBtn){
    view.termSub=termSubBtn.getAttribute('data-termsub')==='grund'?'grund':'tabelle';
    render();
    return;
  }
  const sheet=ev.target.closest('[data-sheet]');
  if (sheet){
    const name=sheet.getAttribute('data-sheet');
    go('#m/'+view.mode+'/'+view.sub+(name==='all'?'':'/'+name));
    return;
  }
  const clubTab=ev.target.closest('[data-clubtab]');
  if (clubTab && view.club){
    const tab=clubTab.getAttribute('data-clubtab');
    const opp=tab==='vgl'&&view.opp?'/'+view.opp:'';
    go('#v/'+view.club+'/'+tab+opp);
    return;
  }
  const h2hPick=ev.target.closest('[data-h2h-pick]');
  if (h2hPick && view.club){ go('#v/'+view.club+'/vgl/'+h2hPick.getAttribute('data-h2h-pick')); return; }
  const vi=ev.target.closest('[data-vi]');
  if (vi && view.vi){ go('#i/'+view.vi+'/'+vi.getAttribute('data-vi')); return; }
  const infoBtn=ev.target.closest('[data-info]');
  if (infoBtn){
    const box=infoBtn.nextElementSibling;
    const open=infoBtn.getAttribute('aria-expanded')==='true';
    if (open){
      infoBtn.setAttribute('aria-expanded', 'false');
      if (box) box.hidden=true;
    } else if (box){
      if (!box.dataset.ready){
        box.innerHTML=infoSeasonHTML(infoBtn.getAttribute('data-info'));
        box.dataset.ready='1';
      }
      infoBtn.setAttribute('aria-expanded', 'true');
      box.hidden=false;
    }
    return;
  }
  const pick=ev.target.closest('[data-vi-pick]');
  if (pick){ viPick(pick.getAttribute('data-vi-pick')); return; }
  const mode=ev.target.closest('[data-mode]');
  if (mode){
    // Reiter (Karte, Siegerliste …) beim Ligawechsel behalten, falls es ihn dort gibt
    const tail=sheetTail();
    view.sub=0; view.md=1; view.sheet='all'; view.vi=null;
    const id=mode.getAttribute('data-mode');
    go(id==='VI'?'#i':'#m/'+id+'/0'+(id==='AN'||id==='IN'||id==='REG'?'':tail));
    return;
  }
  const club=ev.target.closest('[data-club]');
  if (club){ go('#v/'+club.getAttribute('data-club')); return; }
  const back=ev.target.closest('[data-go]');
  if (back){ go(back.getAttribute('data-go')); return; }
  if (ev.target.id==='simBtn'){
    if (cur().status==='done') applyTransition();
    else simulateCurrent();
    render();
  }
  if (!ev.target.closest('#viCombo')) viClose(false);
  if (!ev.target.closest('#h2hCombo')) h2hClose();
});
document.addEventListener('mousedown', function(ev){
  if (ev.target.closest('[data-vi-pick]') || ev.target.closest('[data-h2h-pick]')) ev.preventDefault();
});
document.addEventListener('input', function(ev){
  if (ev.target.id==='h2hSearch') h2hFilter(ev.target.value);
  if (ev.target.id!=='viSearch') return;
  viFilter(ev.target.value);
});
document.addEventListener('keydown', function(ev){
  const dialog=document.getElementById('standDialog');
  if (dialog && !dialog.hidden && ev.key==='Escape'){ importPending=null; dialogMode=''; closeDialog(); return; }
  if (decOpen && ev.key==='Escape'){ decOpen=null; decErr=''; render(); return; }
  const h2h=document.getElementById('h2hSearch');
  if (h2h && document.activeElement===h2h){
    if (ev.key==='Escape'){ h2hClose(); return; }
    if (ev.key==='Enter'){
      ev.preventDefault();
      const list=document.getElementById('h2hList');
      const open=list?[].filter.call(list.querySelectorAll('[data-h2h-pick]'), function(btn){ return !btn.parentNode.hidden; }):[];
      const q=h2h.value.trim().toLowerCase();
      let choice=open.filter(function(b){ return b.textContent.toLowerCase()===q; })[0];
      if (!choice && open.length===1) choice=open[0];
      if (choice && view.club) go('#v/'+view.club+'/vgl/'+choice.getAttribute('data-h2h-pick'));
    }
    return;
  }
  const input=document.getElementById('viSearch');
  if (!input || document.activeElement!==input) return;
  const items=viChoices();
  if (ev.key==='ArrowDown' || ev.key==='ArrowUp'){
    ev.preventDefault();
    const list=document.getElementById('viList');
    if (list && list.hidden) viFilter(input.value);
    const n=viChoices().length;
    if (!n) return;
    viHi=ev.key==='ArrowDown'?(viHi+1+n)%n:(viHi-1+n)%n;
    viMark();
  } else if (ev.key==='Enter'){
    ev.preventDefault();
    let choice=viHi>=0?viChoices()[viHi]:null;
    if (!choice){
      const q=input.value.trim().toLowerCase();
      const all=viChoices();
      choice=all.filter(function(b){ return b.textContent.toLowerCase()===q; })[0];
      if (!choice && all.length===1) choice=all[0];
    }
    if (choice) viPick(choice.getAttribute('data-vi-pick'));
  } else if (ev.key==='Escape'){
    viClose(true);
  }
});
document.addEventListener('focusin', function(ev){
  if (ev.target.id==='h2hSearch'){ ev.target.select(); h2hFilter(''); return; }
  if (ev.target.id!=='viSearch') return;
  ev.target.select();
  viFilter('');
});
document.addEventListener('change', function(ev){
  if (ev.target.id==='importFile'){
    const file=ev.target.files&&ev.target.files[0];
    ev.target.value='';
    readImport(file);
    return;
  }
  if (ev.target.id==='seasonSelect'){
    const i=+ev.target.value;
    const last=(S.seasons||[]).length-1;
    view.seen=i===last?null:i;
    view.md=1;
    render();
    return;
  }
  if (ev.target.id!=='staffelSelect') return;
  view.md=1;
  go('#m/'+view.mode+'/'+ev.target.value+sheetTail());
});
window.addEventListener('hashchange', render);

function clubBookProof(){
  const fails=[];
  const keep=S.book;
  try{
    const six={gf:6, ga:2, order:2};
    const five={gf:5, ga:1, order:3};
    const older={gf:6, ga:2, order:1};
    if (!beatsRecord('win', six, five)) fails.push('6:2 vor 5:1');
    if (beatsRecord('win', five, six)) fails.push('5:1 schlägt 6:2');
    if (!beatsRecord('win', six, older)) fails.push('gleiches Ergebnis neu');
    if (beatsRecord('win', older, six)) fails.push('älteres Ergebnis bleibt');
    const gNew={gf:3, ga:3, order:4}, gOld={gf:4, ga:2, order:1}, gMore={gf:5, ga:3, order:1};
    if (!beatsRecord('goals', gNew, gOld)) fails.push('Torreich gleich neu');
    if (!beatsRecord('goals', gMore, gNew)) fails.push('Torreich mehr Tore');
    const lossBig={gf:2, ga:6, order:1}, lossSmall={gf:0, ga:4, order:2};
    if (!beatsRecord('loss', lossBig, lossSmall)) fails.push('Niederlage mehr Tore');
    const sink=emptySink();
    const mk=function(gf, ga, md, comp){
      return {comp:comp, name:comp, sort:1, league:true, md:md, h:'t001', a:'t002', hg:gf, ag:ga, when:null, season:'2090/91'};
    };
    applyClub(sink, [mk(1,0,1,'BL'), mk(1,0,2,'BL'), mk(1,0,3,'BL'), mk(0,1,4,'BL')], 't001', '2090/91');
    applyClub(sink, [mk(1,0,1,'BL'), mk(1,0,2,'BL')], 't001', '2091/92');
    if (!sink.rec.sw || sink.rec.sw.len!==3) fails.push('Serie über Saisons '+(sink.rec.sw&&sink.rec.sw.len));
    const split=emptySink();
    applyClub(split, [mk(1,0,1,'BL'), mk(1,0,2,'BL'), mk(1,0,3,'BL'), mk(2,0,1,'BL2'), mk(2,0,2,'BL2'), mk(2,0,3,'BL2')], 't001', '2090/91');
    if (!split.rec.sw || split.rec.sw.len!==3) fails.push('Serie über Ligen '+(split.rec.sw&&split.rec.sw.len));
    S.book={folded:{}, clubs:{}};
    const toy={name:'2099/00', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
      {h:'t001', a:'t002', hg:6, ag:2, md:1},
      {h:'t001', a:'t002', hg:6, ag:2, md:8}
    ]}}, unter:[], cups:null, tables:{}};
    foldSeason(toy);
    toy.leagues.BL.matches=[];
    foldSeason(toy);
    const model=clubSink('t001');
    const comp=model.comps.BL;
    if (!comp || comp.sp!==2 || comp.s!==2 || comp.pkt!==6 || comp.tg!==12) fails.push('Bestand '+(comp&&comp.sp));
    if (!model.rec.win || model.rec.win.md!==8) fails.push('neuester Rekord');
    if (!model.arch.win || model.arch.win.length!==1 || model.arch.win[0].md!==1) fails.push('Archiv');
    S.book.folded[cur().name]=1;
    const shown=clubModel('t001');
    if (!shown.comps.BL || shown.comps.BL.sp!==2) fails.push('doppelt '+(shown.comps.BL&&shown.comps.BL.sp));
    if (clubLeagueNow('t697')) fails.push('t697 Liga');
    if (!ringHolds(DE_RINGS[0], 8.83768, 53.06647)) fails.push('Weserstadion');
    if (!ringHolds(DE_RINGS[0], 11.6247, 48.21879)) fails.push('Allianz Arena');
    if (!ringHolds(DE_RINGS[0], 12.01987, 50.0119)) fails.push('Alexandersbad');
    if (DE_RINGS.some(function(r){ return ringHolds(r, 16, 52.2); })) fails.push('Karte ausserhalb');
  }catch(e){ fails.push(String(e&&e.message||e)); }
  S.book=keep;
  return fails;
}
function mapProof(){
  const fails=[];
  const rgn=leagueStates('RGN');
  ['Niedersachsen','Bremen','Hamburg','Schleswig-Holstein','Mecklenburg-Vorpommern'].forEach(function(st){
    if (!rgn||rgn.indexOf(st)<0) fails.push('Karte Nord '+st);
  });
  if (rgn&&rgn.indexOf('Bayern')>=0) fails.push('Karte Nord Bayern');
  if (leagueStates('BL')||leagueStates('BL3')) fails.push('Karte Bund');
  const no=leagueStates('L4NO')||[];
  if (no.indexOf('Niedersachsen')<0||no.indexOf('Sachsen')<0||no.indexOf('Bayern')>=0) fails.push('Karte Nordost');
  const feats=stateFeatures(['Bayern']);
  if (feats.length!==1||feats[0].properties.name!=='Bayern') fails.push('Grenze Bayern');
  if (stateFeatures(null).length<16) fails.push('Grenzen');
  for (let i=0;i<12;i++){
    const home=i%2===0;
    const pen=penaltyPair(home);
    if (home&&!(pen[0]>pen[1])) fails.push('Elfmeter Heim');
    if (!home&&!(pen[1]>pen[0])) fails.push('Elfmeter Gast');
  }
  const line=koLine({h:'t001', a:'t022', hg:1, ag:1, ph:5, pa:6, winner:'t022'});
  if (line.indexOf('5:6 i.E.')<0||line.indexOf('>1:1<')<0) fails.push('Elfmeter Zeile');
  const homeAt=line.indexOf('ko-home'), crestAt=line.indexOf('ko-crest'), scoreAt=line.indexOf('ko-score');
  if (!(homeAt>=0&&homeAt<crestAt&&crestAt<scoreAt)) fails.push('Name Wappen Ergebnis');
  if (line.indexOf('Greuther')>=0||line.indexOf('SpVgg Fürth')<0) fails.push('Fürth Pokalzeile');
  const map=mapMany(['t001'], 'Bayern', ['Bayern']);
  if (map.indexOf('<image')<0||map.indexOf('circle')>=0) fails.push('Wappen Karte');
  return fails;
}
function titleProof(){
  const fails=[];
  const bayern=clubTitleRows('t001').map(function(r){ return r.comp+' '+r.season; }).join('|');
  if (bayern.indexOf('Deutsche Meisterschaft')<0||bayern.indexOf('DFB-Pokal')<0) fails.push('Bayern Titel');
  const anKeep={sheet:view.sheet, anClub:view.anClub, anGuide:view.anGuide};
  view.sheet='all';
  const blTab=tableHTML('BL');
  const rgTab=tableHTML('RGN');
  if (blTab.indexOf('>Ansehen<')<0 || blTab.indexOf('>'+de2(ansehenValue('t001'))+'<')<0) fails.push('Ansehen Spalte');
  if (rgTab.indexOf('>Ansehen<')<0 || rgTab.indexOf('class="an-h"')<0) fails.push('Ansehen Regionalliga');
  view.sheet='liste'; view.anClub=null;
  const rankHTML=ansehenHTML();
  if (rankHTML.indexOf('Rangliste')<0 || rankHTML.indexOf('data-anclub="t001"')<0) fails.push('Ansehen Rangliste');
  view.anClub='t001';
  const detailHTML=ansehenHTML();
  if (detailHTML.indexOf('Einzelposten')<0 || detailHTML.indexOf('2019/2020')<0 || detailHTML.indexOf('Meistertitel Bundesliga')<0 || detailHTML.indexOf('DFB-Pokal-Titel')<0 || detailHTML.indexOf('Faktor')<0) fails.push('Ansehen Aufschlüsselung');
  if (detailHTML.indexOf('Offene Saison')>=0 || detailHTML.indexOf('2026/2027')>=0 || detailHTML.indexOf('Jahr 1–5')<0 || detailHTML.indexOf('Jahr 11–20')<0) fails.push('Ansehen Stufen');
  view.anClub=null; view.sheet='wertung'; view.anGuide='1';
  const wertHTML=ansehenHTML();
  if (wertHTML.indexOf('Jahr 1–5')<0 || wertHTML.indexOf('Jahr 6–10')<0 || wertHTML.indexOf('Offene Saison')>=0 || wertHTML.indexOf('2026/2027')>=0) fails.push('Ansehen Wertung');
  view.anGuide='alter';
  if (ansehenHTML().indexOf('Offene Saison')>=0) fails.push('Ansehen Alter');
  view.sheet=anKeep.sheet; view.anClub=anKeep.anClub; view.anGuide=anKeep.anGuide;
  if (clubTitleRows('t697').length) fails.push('Alexandersbad Titel');
  const bayernBag=titleSummary('t001');
  const bayernBl=bayernBag.filter(function(x){ return x.label==='Bundesliga'; })[0];
  const bayernDm=bayernBag.filter(function(x){ return x.label==='Deutsche Meisterschaft'; })[0];
  if (!bayernBl || bayernBl.n!==34) fails.push('Bayern Bundesliga '+(bayernBl&&bayernBl.n));
  if (!bayernDm || bayernDm.n!==1) fails.push('Bayern Meisterschaft '+(bayernDm&&bayernDm.n));
  if (bayernBl && bayernBl.seasons.some(function(s){ return String(s.season).indexOf('1932')>=0; })) fails.push('Meisterschaft in der Bundesliga');
  const unionBag=titleSummary('t020');
  if (!unionBag.some(function(x){ return x.label==='3. Liga'; })) fails.push('Union 3. Liga');
  if (unionBag.some(function(x){ return x.label==='3. Bundesliga' || x.label==='Rechner · 3. Liga'; })) fails.push('Union Rechnerliga');
  const anBefore=window.FR_AN.value('t001');
  const keepSeasons=S.seasons, keepView=S.view, keepSeen=view.seen;
  S.seasons=(S.seasons||[]).concat([{name:'2098/99', status:'done', tables:{BL:[{id:'t001', pl:1, sp:34}], BL3:[{id:'t045', pl:1, sp:38}], RGN:[{id:'t095', pl:1, sp:34}]}, leagues:{}, cups:{dfb:{winner:'t001'}, land:{Bayern:{winner:'t075'}}}, unter:[]}]);
  S.view=S.seasons.length-1; view.seen=null;
  const liveBayern=rechnerTitleRows('t001');
  if (!liveBayern.some(function(r){ return r.comp==='Bundesliga' && r.season==='2098/2099'; })) fails.push('Rechner Meister');
  if (!liveBayern.some(function(r){ return r.comp==='DFB-Pokal' && r.season==='2098/2099'; })) fails.push('Rechner Pokal');
  if (liveBayern.some(function(r){ return r.comp==='3. Bundesliga'; })) fails.push('Bayern 3. Bundesliga');
  const summed=titleSummary('t001').filter(function(x){ return x.label==='Bundesliga'; })[0];
  if (!summed || summed.n!==35 || summed.seasons.map(function(s){ return s.season; }).indexOf('2098/2099')<0) fails.push('Summe Bundesliga '+(summed&&summed.n));
  if (summed && summed.seasons.some(function(s){ return /^\d{4}\/\d{2}$/.test(s.season); })) fails.push('Saison kurz');
  const dmAfter=titleSummary('t001').filter(function(x){ return x.label==='Deutsche Meisterschaft'; })[0];
  if (!dmAfter || dmAfter.n!==1) fails.push('Meisterschaft bleibt');
  const schal=titleSummary('t075').filter(function(x){ return x.label==='Landespokal Bayern'; })[0];
  if (!schal || schal.n<3 || schal.seasons.map(function(s){ return s.season; }).indexOf('2098/2099')<0) fails.push('Landespokal zusammen '+(schal&&schal.n));
  const jedLive=titleSummary('t095').filter(function(x){ return x.label==='Rechner · Regionalliga Nord'; })[0];
  if (!jedLive || jedLive.n!==1) fails.push('Jeddeloh Regionalliga');
  if (titleSummary('t095').some(function(x){ return x.label==='Regionalliga Nord' && x.seasons.some(function(s){ return s.season==='2098/2099'; }); })) fails.push('Regionalliga vermischt');
  const tabKeep=view.clubTab;
  view.clubTab='titel';
  const page=infoHTML('t001');
  view.clubTab=tabKeep||'ueb';
  if (page.indexOf('Rechner-Titel')<0 || page.indexOf('Echte Titel')<0 || page.indexOf('Titelsammlung')<0 || page.indexOf('title-tip')<0 || page.indexOf('2098/2099')<0) fails.push('Drei Bereiche');
  if (page.indexOf('data-clubtab="titel"')<0 || page.indexOf('sheet on')<0) fails.push('Titelreiter');
  const bl3live=leagueWinnersHTML('BL3');
  if (bl3live.indexOf('2098/2099')<0 || bl3live.indexOf('t045')<0) fails.push('Sieger 3. Bundesliga');
  if (window.FR_AN.value('t001')!==anBefore) fails.push('Ansehen verändert');
  S.seasons=keepSeasons; S.view=keepView; view.seen=keepSeen;
  const dfb=cupSiegerHTML('dfb');
  if (dfb.indexOf('1935')<0||dfb.indexOf('FC Schalke 04')<0||dfb.indexOf('2:0')<0) fails.push('DFB Finale 1935');
  if (/RB Leipzig|Rasenballsport|Red Bull/i.test(dfb) || dfb.indexOf('2021/2022')>=0 || dfb.indexOf('2022/2023')>=0) fails.push('RB Finale');
  const y36=(dfb.split('>1936<')[1]||'').split('final-row')[0];
  if (y36.indexOf('VfB Leipzig')<0 || y36.indexOf('t084')>=0) fails.push('VfB Leipzig');
  const y77=(dfb.split('1976/1977')[1]||'').split('final-row')[0];
  if (y77.indexOf('1:1 n.V.')<0 || y77.indexOf('Wiederholung')<0 || y77.indexOf('1:0')<0) fails.push('Wiederholung 1977');
  if (dfb.indexOf('4:3 i.E.')<0) fails.push('Elfmeterschießen');
  const y91=(dfb.split('1990/1991')[1]||'').split('final-row')[0];
  if (y91.indexOf('4:3 i.E.')<0 || y91.indexOf('n.V.')>=0) fails.push('i.E. ohne n.V.');
  const y40=(dfb.split('>1940<')[1]||'').split('final-row')[0];
  if (y40.indexOf('n.V.')<0 || y40.indexOf('i.E.')>=0) fails.push('n.V. ohne i.E.');
  if (dfb.indexOf('SpVgg Fürth')>=0 && dfb.indexOf('Greuther')>=0) fails.push('Fürth Finale');
  function winnerLine(html, season){
    return (html.split('data-season="'+season+'"')[1]||'').split('sieger-line')[0];
  }
  const bl2=leagueWinnersHTML('BL2');
  const four=winnerLine(bl2, '1974/1975');
  if (bl2.indexOf('1974/1975')<0 || (four.match(/sieger-pl/g)||[]).length!==3) fails.push('Aufstieg 2. Liga');
  const y86=winnerLine(bl2, '1985/1986');
  if (y86.indexOf('t226')>=0 || y86.indexOf('Blau-Weiß 90 Berlin')<0) fails.push('Blau-Weiß');
  const bl=leagueWinnersHTML('BL');
  const y64=winnerLine(bl, '1963/1964');
  if (bl.indexOf('1963/1964')<0 || y64.indexOf('1. FC Köln')<0 || y64.indexOf('MSV Duisburg')<0 || (y64.match(/sieger-pl/g)||[]).length!==4) fails.push('BL 1964');
  const bl3=leagueWinnersHTML('BL3');
  if (bl3.indexOf('2008/2009')>=0 || bl3.indexOf('2013/2014')>=0 || bl3.indexOf('SC Paderborn 07')>=0) fails.push('3. Liga bleibt draußen');
  const land=cupSiegerHTML('Bayern');
  if (land.indexOf('1955/1956')>=0) fails.push('Landespokal Historie');
  const schweinfurt=clubTitleRows('t075');
  const schweinfurtCups=schweinfurt.filter(function(r){ return r.comp==='Landespokal Bayern'; });
  if (schweinfurtCups.length!==2 || !schweinfurt.some(function(r){ return r.comp==='Bayernliga'; })) fails.push('Schweinfurt Titel');
  const lokRows=clubTitleRows('t084');
  const lok=lokRows.some(function(r){ return r.comp==='FDGB-Pokal' && r.then && r.then.indexOf('Lokomotive')>=0; });
  if (!lok) fails.push('Lok 1957');
  if (lokRows.some(function(r){ return r.comp==='Deutsche Meisterschaft' && String(r.season).indexOf('1903')>=0; })) fails.push('Lok VfB');
  if (!clubTitleRows('t082').some(function(r){ return r.comp==='Bayernliga'; })) fails.push('Bayreuth');
  if (!clubTitleRows('t017').some(function(r){ return r.comp==='Regionalliga Süd'; })) fails.push('Nürnberg');
  const nuernCups=clubTitleRows('t017').filter(function(r){ return r.comp==='Landespokal Bayern'; });
  if (nuernCups.some(function(r){ return /2001|2013|2014|2015/.test(r.season); })) fails.push('Nürnberg Frauenpokal');
  if (clubTitleRows('t005').some(function(r){ return r.comp==='Oberliga Nord' && /1981|1983/.test(r.season); })) fails.push('Werder Amateure');
  if (clubTitleRows('t022').some(function(r){ return r.comp==='Landespokal Bayern' && r.season.indexOf('2024')>=0; })) fails.push('Fürth Frauenpokal');
  if (clubTitleRows('t055').map(function(r){ return r.season; }).join('|').indexOf('2013/2014')<0) fails.push('Kickers Pokal');
  const seenCup={};
  ((window.FR_ALT&&window.FR_ALT.rows)||[]).forEach(function(r){
    if (!r || r.side!=='herren') { fails.push('Titel-Nebenfeld'); return; }
    const season=String(r.season||'');
    if (/^202[6-9]\//.test(season)) fails.push('Titel-Zukunft '+season+' '+r.comp);
    const id=resolveClub(r.team);
    const parked=legacySplit(r.team, r.season) || disputedName(r.team);
    if (parked) {
      if (!r.nameOnly) fails.push('Altverein '+r.team+' '+r.season);
    } else {
      if (id && r.nameOnly) fails.push('NameOnly '+r.team);
      if (!id && r.nameOnly!==true) fails.push('Ohne Verein '+r.team+' '+r.comp);
    }
    if (String(r.comp||'').indexOf('Landespokal')===0){
      const key=season+'|'+r.comp;
      if (seenCup[key]) fails.push('Doppel '+key);
      seenCup[key]=1;
    }
  });
  if (clubTitleRows('t293').some(function(r){ return r.comp==='Landespokal Mittelrhein' && r.season==='2019/2020'; })===false) fails.push('Düren Saison');
  if (!clubTitleRows('t068').some(function(r){ return r.comp==='Landespokal Niedersachsen' && r.season==='2020/2021'; })) fails.push('Meppen Pokal');
  if (!clubTitleRows('t038').some(function(r){ return r.comp==='Landespokal Niedersachsen' && r.season==='2022/2023'; })) fails.push('Osnabrück Pokal');
  if (clubTitleRows('t008').some(function(r){ return r.comp==='Landespokal Niederrhein' && /1996|1997/.test(r.season); })) fails.push('Gladbach Amateure');
  function bareYear(season, comp){
    if (!/^\d{4}$/.test(String(season||''))) return false;
    const y=+season;
    if (y<1945) return false;
    const c=String(comp||'');
    if (c==='dfb' || c==='DFB-Pokal') return !(y<=1943 || (y>=1956 && y<=1963));
    if (/ddr|fdgb|DDR|FDGB/.test(c)) return false;
    return true;
  }
  ((window.FR_ALT&&window.FR_ALT.rows)||[]).forEach(function(r){
    if (bareYear(r.season, r.comp)) fails.push('Saison '+r.season+' '+r.comp);
  });
  ((window.FR_SCHAU&&window.FR_SCHAU.rows)||[]).forEach(function(r){
    if (bareYear(r.season, r.cupName||r.comp)) fails.push('Saison '+r.season+' '+(r.cupName||r.land));
  });
  const jed=clubTitleRows('t095');
  if (!jed.some(function(r){ return r.comp==='Landespokal Niedersachsen' && r.season==='2025/2026'; })) fails.push('Jeddeloh Titel');
  if (!jed.some(function(r){ return r.comp==='Oberliga Niedersachsen' && r.season==='2016/2017'; })) fails.push('Jeddeloh Liga');
  if (clubTitleRows('t126').some(function(r){ return r.comp==='Landespokal Niedersachsen' && r.season==='2025/2026'; })) fails.push('Hansa Pokal');
  const meppen=clubTitleRows('t068');
  if (meppen.some(function(r){ return r.season==='1999'; })) fails.push('Meppen Jahr');
  if (!meppen.some(function(r){ return r.comp==='Landespokal Niedersachsen' && r.season==='1998/1999'; })) fails.push('Meppen Saison');
  if (!clubTitleRows('t403').some(function(r){ return r.comp==='Landespokal Hamburg' && r.season==='2025/2026'; })) fails.push('Hamburg Pokal');
  ((window.FR_SCHAU&&window.FR_SCHAU.rows)||[]).forEach(function(r){
    if (!r || r.assign===false || !r.id || !heldBack(r.original, TEAMS[r.id], r.season, r.id)) return;
    const season=r.season&&/^\d{4}\/\d{2,4}$/.test(String(r.season))?expandSeason(r.season):String(r.season||'');
    if (clubTitleRows(r.id).some(function(x){ return x.comp===(r.cupName||'') && x.season===season; })) fails.push('Gesperrt '+r.original);
  });
  ((window.FR_TITEL&&window.FR_TITEL.rows)||[]).forEach(function(r){
    if (!r || !r.id || !heldBack(r.original, TEAMS[r.id], r.year, r.id)) return;
    const season=titleSeasonLabel(r);
    if (clubTitleRows(r.id).some(function(x){ return x.season===season && x.then===r.original; })) fails.push('Gesperrt '+r.original+' '+season);
  });
  ((window.FR_ALT&&window.FR_ALT.rows)||[]).forEach(function(r){
    if (!r || r.team==='SSV Jeddeloh II') return;
    if ((disputedName(r.team) || legacySplit(r.team, r.season)) && clubTitleRows(resolveClub(r.team)||'').some(function(x){ return x.season.indexOf(String(r.season).slice(0,4))>=0 && x.comp===r.comp; })) fails.push('Gesperrt '+r.team);
  });
  if (clubTitleRows('t226').some(function(r){ return r.comp==='Landespokal Berlin'; })) fails.push('Blau-Weiß zugeordnet');
  if (!clubTitleRows('t070').some(function(r){ return r.comp==='Landespokal Rheinland'; })) fails.push('Trier');
  if (clubTitleRows('t070').some(function(r){ return r.then==='Eintracht Trier'; })) fails.push('Trier Kurzform');
  if (!clubTitleRows('t107').some(function(r){ return r.comp==='Landespokal Südwest'; })) fails.push('Wormatia');
  if (clubTitleRows('t107').some(function(r){ return r.then==='Wormatia Worms' || r.then==='VfR Wormatia Worms'; })) fails.push('Wormatia Kurzform');
  if (!clubTitleRows('t085').some(function(r){ return r.then==='FC Berlin' && r.season==='1991/1992'; })) fails.push('FC Berlin');
  if (!clubTitleRows('t041').some(function(r){ return r.then==='SV Wehen' && r.season==='1996/1997'; })) fails.push('SV Wehen');
  if (!clubTitleRows('t026').some(function(r){ return r.then==='TuS Paderborn-Neuhaus'; })) fails.push('Paderborn Name');
  if (clubTitleRows('t026').some(function(r){ return r.then==='1. FC Paderborn' || r.then==='TuS Schloß Neuhaus'; })) fails.push('Paderborn Fusion');
  if (!clubTitleRows('t064').some(function(r){ return r.then==='LR Ahlen' && r.season==='1997/1998'; })) fails.push('Ahlen');
  if (clubTitleRows('t064').some(function(r){ return r.comp==='Oberliga Westfalen' && r.season==='1995/1996'; })) fails.push('TuS Ahlen');
  if (clubTitleRows('t019').some(function(r){ return r.then==='BC Augsburg'; })) fails.push('Augsburg Fusion');
  if (clubTitleRows('t297').some(function(r){ return r.then==='TuS Rot-Weiß Koblenz'; })) fails.push('Koblenz Neugründung');
  if (clubTitleRows('t085').some(function(r){ return r.then==='Berliner FC Dynamo'; })) fails.push('Dynamo Langform');
  if (!clubTitleRows('t085').some(function(r){ return r.then==='SC Dynamo Berlin'; })) fails.push('Dynamo SC');
  if (clubTitleRows('t089').some(function(r){ return r.comp==='Landespokal Hamburg' && (r.season==='1994/1995' || r.season==='1998/1999'); })) fails.push('Norderstedt');
  if (!clubTitleRows('t089').some(function(r){ return r.comp==='Landespokal Hamburg' && r.season==='2015/2016'; })) fails.push('Eintracht Norderstedt');
  if (clubTitleRows('t164').some(function(r){ return r.season==='2008/2009'; })) fails.push('Weiden');
  if (clubTitleRows('t323').some(function(r){ return r.season==='1998/1999' || r.season==='1962/1963' || r.season==='2000/2001'; })) fails.push('Göttingen');
  if (clubTitleRows('t066').some(function(r){ return r.comp==='Regionalliga Süd' && r.season==='1997/1998'; })) fails.push('Ulm Neugründung');
  if (!clubTitleRows('t066').some(function(r){ return r.comp==='Landespokal Württemberg' && r.season==='2017/2018'; })) fails.push('Ulm Fußball');
  if (clubTitleRows('t223').some(function(r){ return r.season==='1991/1992' || r.season==='1994/1995' || r.season==='1995/1996'; })) fails.push('Lok Stendal');
  if (clubTitleRows('t520').some(function(r){ return r.season==='1945/1946'; })) fails.push('Wilmersdorf');
  if (clubTitleRows('t091').some(function(r){ return r.season==='1995/1996' || r.season==='1999/2000'; })) fails.push('Emden Fusion');
  if (clubTitleRows('t555').some(function(r){ return r.comp==='DDR-Meisterschaft' && r.season==='1951/1952'; })) fails.push('Turbine 1952');
  if (!clubTitleRows('t059').some(function(r){ return r.comp==='Landespokal Sachsen-Anhalt' && r.season==='1993/1994'; })) fails.push('Halle eigener Pokal');
  if (clubTitleRows('t059').some(function(r){ return r.comp==='FDGB-Pokal' && (r.season==='1956' || r.season==='1961/1962'); })) fails.push('Halle vor Gründung');
  if (clubTitleRows('t220').some(function(r){ return seasonStartYear(r.season)<1973; })) fails.push('Tasmania vor Gründung');
  if (clubTitleRows('t126').some(function(r){ return r.comp==='Oberliga Niedersachsen/Bremen' && r.season==='1997/1998'; })) fails.push('Lüneburg vor Gründung');
  if (clubTitleRows('t226').some(function(r){ return seasonStartYear(r.season)<1992; })) fails.push('Blau-Weiß vor Neugründung');
  return fails;
}
function streakGapProof(){
  const keep={seasons:S.seasons, view:S.view, seen:view.seen};
  const fails=[];
  function run(seasons){
    S.seasons=seasons;
    S.view=seasons.length-1;
    view.seen=null;
    return leagueStreaks('BL');
  }
  try{
    const gap=run([
      {name:'2090/91', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
        {h:'t001', a:'t002', hg:1, ag:0, md:1},
        {h:'t002', a:'t001', hg:0, ag:1, md:2},
        {h:'t001', a:'t002', hg:1, ag:0, md:3}
      ]}}},
      {name:'2091/92', status:'done', leagues:{BL:{teams:['t002','t003'], matches:[
        {h:'t002', a:'t003', hg:1, ag:0, md:1}
      ]}}},
      {name:'2092/93', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
        {h:'t001', a:'t002', hg:1, ag:0, md:1},
        {h:'t002', a:'t001', hg:0, ag:1, md:2},
        {h:'t001', a:'t002', hg:1, ag:0, md:3}
      ]}}}
    ]);
    if (!gap.S.length || gap.S[0].len!==3) fails.push('Serie über Lücke '+(gap.S[0]&&gap.S[0].len));
    const stay=run([
      {name:'2090/91', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
        {h:'t001', a:'t002', hg:1, ag:0, md:1},
        {h:'t002', a:'t001', hg:0, ag:1, md:2}
      ]}}},
      {name:'2091/92', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
        {h:'t001', a:'t002', hg:1, ag:0, md:1},
        {h:'t002', a:'t001', hg:0, ag:1, md:2}
      ]}}}
    ]);
    if (!stay.S.length || stay.S[0].len!==4 || stay.S[0].id!=='t001') fails.push('Serie bleibt '+(stay.S[0]&&stay.S[0].len));
  }catch(e){ fails.push(String(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; view.seen=keep.seen;
  return fails;
}
function dfbLinkProof(){
  const fails=[];
  const ids=Object.keys(TEAMS).filter(function(id){ return cupPlayer(id); });
  const bl=ids.slice(0, 20), bl2=ids.slice(20, 40), bl3=ids.slice(40, 60), rg=ids.slice(60, 80);
  const outsider=ids[90];
  const prev={
    tables:{
      BL:bl.map(function(id, i){ return {id:id, pl:i+1}; }),
      BL2:bl2.map(function(id, i){ return {id:id, pl:i+1}; }),
      BL3:bl3.map(function(id, i){ return {id:id, pl:i+1}; })
    },
    cups:{land:{}}
  };
  function finale(w, f){
    return {winner:w, rounds:[{name:'Finale', played:[{h:w, a:f, hg:1, ag:0, winner:w}]}]};
  }
  const states=stateNames();
  prev.cups.land[states[0]]=finale(rg[0], bl[0]);
  prev.cups.land[states[1]]=finale(bl[0], outsider);
  for (let i=2;i<states.length;i++) prev.cups.land[states[i]]=finale(bl[1], bl2[0]);
  const next={BL:bl, BL2:bl2, BL3:bl3, RGN:rg, RGNO:[], RGW:[], RGS:[]};
  const q=dfbQualify(prev, next, prev.cups.land);
  if (q.pro.length!==32||q.amateur.length!==32) fails.push('Verknüpfung Feld '+q.pro.length+'/'+q.amateur.length);
  if (q.pro.join()!==bl.concat(bl2.slice(0, 12)).join()) fails.push('Verknüpfung Profitopf');
  const seen={};
  q.pro.concat(q.amateur).forEach(function(id){
    if (seen[id]) fails.push('Verknüpfung doppelt '+id);
    seen[id]=1;
  });
  const by={};
  q.slots.forEach(function(s){ by[s.bl]=s; });
  const sieg=by[states[0]], fin=by[states[1]];
  if (!sieg||sieg.how!=='land-sieger'||sieg.id!==rg[0]) fails.push('Landessieg '+JSON.stringify(sieg));
  if (!fin||fin.how!=='land-finalist'||fin.id!==outsider) fails.push('Finalist '+JSON.stringify(fin));
  if (!by[states[2]]||by[states[2]].how!=='land-bl3'||by[states[2]].id!==bl3[8]) fails.push('3. Liga '+JSON.stringify(by[states[2]]));
  const rest=q.slots.slice(2);
  if (rest.filter(function(s){ return s.how==='land-bl3'; }).length!==12) fails.push('3. Liga Zahl');
  if (rest.filter(function(s){ return s.how==='land-region'; }).length!==2) fails.push('Region Zahl');
  if (q.reasons[bl2[12]]!=='liga-bl2'||q.reasons[bl3[0]]!=='liga-bl3') fails.push('Liga-Grund');
  const first=dfbQualify(null, next, null);
  if (first.slots.length!==16||first.slots.some(function(s){ return s.how!=='land-bl3'&&s.how!=='land-region'; })) fails.push('Start ohne Pokal');
  if (first.slots.filter(function(s){ return s.how==='land-bl3'; }).length!==12) fails.push('Start 3. Liga');
  if (first.slots.filter(function(s){ return s.how==='land-region'; }).length!==4) fails.push('Start Region');
  return fails;
}
function dfbCarryProof(season){
  const fails=[];
  const idx=(S.seasons||[]).indexOf(season);
  const prev=idx>0?S.seasons[idx-1]:null;
  if (!prev||!prev.cups){ fails.push('Vorsaison fehlt'); return fails; }
  const qual=dfbQualify(prev, seasonLeagues(season), prev.cups.land);
  const dfb=season.cups&&season.cups.dfb;
  if (!dfb||!dfb.pots){ fails.push('DFB Folge fehlt'); return fails; }
  if (dfb.pots.pro.join()!==qual.pro.join()||dfb.pots.amateur.join()!==qual.amateur.join()) fails.push('DFB folgt der Vorsaison nicht');
  if ((dfb.slots||[]).length!==16) fails.push('DFB Länder '+(dfb.slots&&dfb.slots.length));
  (dfb.slots||[]).forEach(function(s){
    const ends=prev.cups.land&&prev.cups.land[s.bl]?cupEnds(prev.cups.land[s.bl]):{winner:'', finalist:''};
    const taken={};
    qual.pro.forEach(function(id){ taken[id]=1; });
    qual.amateur.forEach(function(id){ if (id!==s.id) taken[id]=1; });
    if (s.how==='land-sieger'&&(s.id!==ends.winner||taken[ends.winner])) fails.push('Folge Sieger '+s.bl);
    if (s.how==='land-finalist'&&(s.id!==ends.finalist||!taken[ends.winner])) fails.push('Folge Finalist '+s.bl);
    if (s.how==='land-bl3'&&(season.leagues.BL3.teams.indexOf(s.id)<0||!taken[ends.winner]||!taken[ends.finalist])) fails.push('Folge 3. Liga '+s.bl);
  });
  return fails;
}
function cupRoundProof(){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view};
  const a='t001', b='t002', c='t003', d='t004', e='t005', f='t006';
  try{
    if (landClass('t248')!==5 || landClass('t634')!==6) fails.push('Klasse Augsburg/Luhe');
    const wrong={h:'t248', a:'t634', hg:2, ag:1, ph:4, pa:2, nv:true, winner:'t248'};
    if (landFixHome(cur(), {winner:'', rounds:[{name:'Runde der 128', played:[wrong]}]})!==1 || wrong.h!=='t634' || wrong.a!=='t248' || wrong.hg!==1 || wrong.ag!==2 || wrong.ph!==2 || wrong.pa!==4 || wrong.winner!=='t248') fails.push('Tausch Regionalliga');
    const stay={h:'t634', a:'t248', hg:0, ag:1, winner:'t248'};
    if (landFixHome(cur(), {rounds:[{played:[stay]}]})!==0 || stay.h!=='t634') fails.push('Tausch richtig bleibt');
    let peer='';
    Object.keys(TEAMS).some(function(id){
      if (id!=='t634' && landClass(id)===6){ peer=id; return true; }
    });
    const tied={h:'t634', a:peer, hg:1, ag:0, winner:'t634'};
    if (!peer || landFixHome(cur(), {rounds:[{played:[tied]}]})!==0 || tied.h!=='t634') fails.push('gleiche Klasse');
    S.seasons=[{name:'2026/27', status:'running', unter:[], relegation:{}, cups:null, leagues:{
      BL:{teams:[], matches:[]}, BL2:{teams:[], matches:[]}, BL3:{teams:[a, b], matches:[]},
      L4NO:{teams:[c, d], matches:[]}, L4SW:{teams:[], matches:[]},
      RGN:{teams:[e, f], matches:[]}, RGNO:{teams:[], matches:[]}, RGW:{teams:[], matches:[]}, RGS:{teams:[], matches:[]}
    }}];
    S.view=0;
    let homeLow=0, flipA=0, flipB=0;
    for (let i=0;i<30;i++){
      const cross=landHomePair(a, c);
      if (cross[0]!==c || cross[1]!==a) homeLow++;
      const same=landHomePair(a, b);
      if (same[0]===a) flipA++; else flipB++;
    }
    if (homeLow) fails.push('Heimrecht Klasse');
    if (!flipA||!flipB) fails.push('Heimrecht Los');
    const shell=landShell([a, b, c, d, e, f], {field:6, liga:6, ansehen:0, los:0, all:true});
    if (drawCupRound(S.seasons[0], shell, 'land')<0) fails.push('Los 1');
    if (drawCupRound(S.seasons[0], shell, 'land')>=0) fails.push('Los zu früh');
    const first=shell.rounds[shell.rounds.length-1];
    (first.played||[]).forEach(function(m){
      if (cupLevel(m.h)!==cupLevel(m.a) && cupLevel(m.h)<cupLevel(m.a)) fails.push('Auslosung Heim');
      if (!m.slot||m.slot.dow!=='Sa'||m.slot.time!=='15:00'||!m.slot.date) fails.push('Samstag 15');
    });
    const sample=first.played[0];
    sample.hg=1; sample.ag=1;
    if (cupPhase(sample)!=='ie') fails.push('Gleichstand i.E.');
    sample.hg=2; sample.ag=1; sample.nv=true;
    if (cupPhase(sample)!=='nv' || cupWinnerOf(sample)!==sample.h) fails.push('Sieg n.V.');
    sample.hg=1; sample.ag=1; sample.ph=5; sample.pa=4; sample.nv=true;
    if (cupWinnerOf(sample)!==sample.h || sideCode(sample, sample.h)!=='s' || sideCode(sample, sample.a)!=='n') fails.push('Sieg i.E.');
    (first.played||[]).forEach(function(m){ m.hg=1; m.ag=0; m.nv=false; m.ph=null; m.pa=null; m.winner=m.h; });
    if (!roundComplete(first)) fails.push('Runde offen');
    const secondAt=drawCupRound(S.seasons[0], shell, 'land');
    if (secondAt<0 || !shell.rounds[secondAt].played.length) fails.push('Los 2');
    const pairCup=landShell(['t248','t634'], {field:2, liga:0, ansehen:0, los:0, all:true});
    if (drawCupRound(S.seasons[0], pairCup, 'land')<0) fails.push('Paar Los');
    const fm=pairCup.rounds[0]&&pairCup.rounds[0].played&&pairCup.rounds[0].played[0];
    if (!fm || fm.h!=='t634' || fm.a!=='t248') fails.push('Luhe Heim');
    const text=encodePlayed([{h:'t001', a:'t002', hg:2, ag:1, ph:null, pa:null, winner:'t001', nv:true, slot:{dow:'Sa', time:'15:00', kind:''}}]);
    const back=decodePlayed(text)[0];
    if (!back.nv || back.hg!==2 || back.winner!=='t001' || !back.slot || back.slot.time!=='15:00') fails.push('Speicher n.V.');
    const plain=decodePlayed(encodePlayed([{h:'t001', a:'t002', hg:1, ag:0, ph:null, pa:null, winner:'t001', slot:{dow:'Sa', time:'20:45', kind:'top'}}]))[0];
    if (plain.nv) fails.push('Alt ohne n.V.');
    let oldHtml='';
    try{
      oldHtml=roundsHTML({winner:'t001', entrants:['t001','t002'], rounds:[{name:'Finale', played:[{h:'t001', a:'t002', hg:1, ag:0, winner:'t001', slot:{dow:'Sa', time:'20:45', kind:'top'}}]}]}, 'Alt', 'dfb');
    }catch(err){ fails.push('Altansicht '+err.message); }
    if (oldHtml.indexOf('undefined')>=0 || oldHtml.indexOf('1:0')<0) fails.push('Altansicht');
  }catch(err){ fails.push('Runde '+String(err&&err.message||err)); }
  S.seasons=keep.seasons; S.view=keep.view;
  return fails;
}
function cupProof(season){
  const fails=[];
  dfbLinkProof().forEach(function(msg){ fails.push(msg); });
  if (landLosQuota(128)!==6||landLosQuota(10)!==1||landLosQuota(9)!==0||landLosQuota(30)!==2||landLosQuota(40)!==2) fails.push('Runden '+landLosQuota(128));
  const big=landSeatPlan(20, 200);
  if (big.field!==128||big.liga!==20||big.ansehen!==102||big.los!==6||big.all) fails.push('Plan groß '+JSON.stringify(big));
  const many=landSeatPlan(110, 40);
  if (many.field!==128||many.liga!==110||many.ansehen!==12||many.los!==6) fails.push('Plan Liga '+JSON.stringify(many));
  const small=landSeatPlan(4, 36);
  if (!small.all||small.field!==40||small.los!==2||small.ansehen!==34) fails.push('Plan klein '+JSON.stringify(small));
  const exact=landSeatPlan(0, 128);
  if (!exact.all||exact.field!==128||exact.los!==6||exact.ansehen!==122) fails.push('Plan 128 '+JSON.stringify(exact));
  const capped=landSeatPlan(130, 10);
  if (capped.field!==128||capped.liga!==128||capped.los!==0||capped.all) fails.push('Plan voll');
  const dfb=season.cups&&season.cups.dfb;
  if (!dfb||!dfb.pots||!dfb.reasons){ fails.push('DFB fehlt'); return fails; }
  if (dfb.pots.pro.length!==32||dfb.pots.amateur.length!==32) fails.push('Töpfe '+(dfb.pots.pro.length)+'/'+(dfb.pots.amateur.length));
  const seen={};
  dfb.entrants.forEach(function(id){
    if (seen[id]) fails.push('doppelt '+id);
    seen[id]=1;
    if (!TEAMS[id]||hidden(TEAMS[id])||secondTeam(TEAMS[id].name)||blocked(TEAMS[id].name)||id==='t697') fails.push('unerlaubt '+id);
  });
  if (dfb.entrants.length!==64) fails.push('Feld '+dfb.entrants.length);
  const bl=season.leagues.BL.teams, bl2=season.leagues.BL2.teams;
  if (!dfbSeeded(dfb)) fails.push('Startfeld');
  const listed=((window.FR_DFB_2627&&window.FR_DFB_2627.ids)||[]).filter(cupPlayer);
  listed.forEach(function(id){ if (dfb.entrants.indexOf(id)<0) fails.push('reales Feld '+id); });
  const fills=dfb.entrants.filter(function(id){ return listed.indexOf(id)<0; });
  if (fills.length!==64-listed.length) fails.push('Nachrücker '+fills.length);
  const pool=bl.concat(bl2).filter(function(id){ return listed.indexOf(id)<0 && cupPlayer(id); });
  pool.sort(dfbOrder(null, seasonLeagues(season)));
  fills.forEach(function(id, i){
    if (dfb.reasons[id]!=='nachruecker') fails.push('Grund Nachrücker');
    if (bl.indexOf(id)<0 && bl2.indexOf(id)<0) fails.push('Nachrücker Liga '+id);
    if (id!==pool[i]) fails.push('bester Nachrücker');
  });
  const am={};
  dfb.pots.amateur.forEach(function(id){ am[id]=1; });
  dfb.pots.pro.forEach(function(id){
    if (bl.indexOf(id)<0 && bl2.indexOf(id)<0) fails.push('Profi außerhalb '+id);
  });
  let first=null;
  (dfb.rounds||[]).forEach(function(r){
    if (r.name==='1. Runde') first=r;
    const isFinal=r.name==='Finale';
    (r.played||[]).forEach(function(m){
      const hAm=!!am[m.h], aAm=!!am[m.a];
      if (!isFinal && hAm!==aAm && !hAm) fails.push('Heimrecht '+r.name);
    });
  });
  if (!first||first.played.length!==32) fails.push('1. Runde');
  (first&&first.played||[]).forEach(function(m){
    if (dfb.pots.pro.length===32 && dfb.pots.amateur.length===32 && (!am[m.h]||am[m.a])) fails.push('Auswärts');
    if (!m.slot||!(m.slot.date||cupDateOf(season, dfb, (dfb.rounds||[]).indexOf(first), m, 'dfb'))) fails.push('DFB Datum');
  });
  const states=stateNames();
  if (states.length!==16) fails.push('Länder '+states.length);
  const cupOwner={};
  states.forEach(function(st){
    const cup=season.cups.land[st];
    const pools=statePools(season, st);
    const n=pools.league.length+pools.amateur.length;
    if (!cup){ fails.push('Land fehlt '+st); return; }
    const f=cup.fill||{};
    const local={};
    if (cup.entrants.length>128||cup.entrants.length!==f.field) fails.push(st+' Feld '+cup.entrants.length);
    if ((cup.byes||0)!==nextPow2(cup.entrants.length)-cup.entrants.length) fails.push(st+' Freilos');
    const quota=landLosQuota(f.field);
    const spots=(f.ansehen||0)+(f.los||0);
    if (f.los!==Math.min(quota, spots)||f.liga+spots!==f.field) fails.push(st+' Los '+JSON.stringify(f));
    const ligaSet={};
    ['BL3','L4NO','L4SW','RGN','RGNO','RGW','RGS'].forEach(function(lid){
      ((season.leagues[lid]&&season.leagues[lid].teams)||[]).forEach(function(id){ ligaSet[id]=1; });
    });
    pools.league.forEach(function(id){ if (!ligaSet[id]) fails.push(st+' kein Ligist '+id); });
    if (pools.amateur.length && quota>0 && f.los<1) fails.push(st+' Los fehlt');
    if (n<=128){
      if (!f.all||cup.entrants.length!==n) fails.push(st+' alle '+n+'/'+cup.entrants.length);
    } else if (f.all||f.field!==128) fails.push(st+' Deckel '+f.field);
    const main=pow2(cup.entrants.length)?cup.entrants.length:nextPow2(cup.entrants.length)/2;
    const rounds=cup.rounds||[];
    const open=rounds[rounds.length-1];
    if (!pow2(cup.entrants.length)){
      if (!open||open.name!=='Vorrunde') fails.push(st+' Vorrunde');
      const haupt=rounds[rounds.length-2];
      if (!haupt||haupt.played.length*2!==main||!pow2(main)) fails.push(st+' Hauptrunde');
    } else if (!open||open.name==='Vorrunde'||open.played.length*2!==cup.entrants.length) fails.push(st+' ohne Vorrunde');
    if ((cup.byes||0)>0 && ((open&&open.byes)||[]).length!==cup.byes) fails.push(st+' Freilos Namen '+((open&&open.byes)||[]).length+'/'+cup.byes);
    pools.top.forEach(function(id){ if (cup.entrants.indexOf(id)>=0) fails.push(st+' oben '+id); });
    if (f.liga===pools.league.length) pools.league.forEach(function(id){ if (cup.entrants.indexOf(id)<0) fails.push(st+' Liga '+id); });
    const amSet={};
    pools.amateur.forEach(function(id){ amSet[id]=1; });
    let amN=0;
    cup.entrants.forEach(function(id){
      if (local[id]||cupOwner[id]) fails.push(st+' doppelt '+id);
      local[id]=1; cupOwner[id]=st;
      if (amSet[id]) amN++;
      if (id==='t697'||!TEAMS[id]||hidden(TEAMS[id])||secondTeam(TEAMS[id].name)||blocked(TEAMS[id].name)||TEAMS[id].bl!==st) fails.push(st+' Spieler '+id);
    });
    if (amN!==spots) fails.push(st+' Amateur '+amN+'/'+spots);
    if (!cup.winner) fails.push(st+' Sieger');
  });
  const bayPools=statePools(season, 'Bayern');
  const bay=season.cups.land.Bayern;
  const bayN=bayPools.league.length+bayPools.amateur.length;
  const bayField=Math.min(128, bayN);
  if (!bay||bay.entrants.length!==bayField||bay.fill.los!==Math.min(landLosQuota(bayField), bayField-Math.min(bayPools.league.length, bayField))) fails.push('Bayern '+JSON.stringify(bay&&bay.fill));
  if (bayPools.top.some(function(id){ return bay.entrants.indexOf(id)>=0; })) fails.push('Bayern oben');
  stateNames().forEach(function(st){
    const cup=season.cups.land[st];
    (cup&&cup.rounds||[]).forEach(function(r){
      (r.played||[]).forEach(function(m){
        if (landClass(m.a, season)>landClass(m.h, season)) fails.push(st+' Heimrecht '+r.name);
        if (st==='Bayern' && (!m.slot||m.slot.dow!=='Sa'||m.slot.time!=='15:00')) fails.push('Bayern Samstag');
      });
    });
  });
  cupRoundProof().forEach(function(msg){ fails.push(msg); });
  const host=document.createElement('div');
  host.innerHTML=koLine({h:'t001', a:'t022', hg:1, ag:1, ph:5, pa:6, winner:'t022'}, 'cup|dfb|0|0');
  document.body.appendChild(host);
  const btn=host.querySelector('button[data-cup]');
  if (!btn||btn.textContent.indexOf('5:6 i.E.')<0||getComputedStyle(btn).cursor!=='pointer') fails.push('i.E. Knopf');
  const sel=getComputedStyle(btn||host).userSelect||getComputedStyle(btn||host).webkitUserSelect;
  if (!btn||sel!=='none') fails.push('i.E. Text');
  host.remove();
  const br=season.cups.land.Bremen;
  const brN=statePools(season,'Bremen');
  const brCount=brN.league.length+brN.amateur.length;
  if (!br||brCount>128||!br.fill.all||br.byes!==nextPow2(brCount)-brCount) fails.push('Bremen '+brCount+'/'+(br&&br.byes));
  let jed='';
  Object.keys(TEAMS).forEach(function(id){ if (TEAMS[id].name==='SSV Jeddeloh II') jed=id; });
  const nds=statePools(season,'Niedersachsen');
  if (!jed||(nds.league.indexOf(jed)<0&&nds.amateur.indexOf(jed)<0)) fails.push('Jeddeloh Pokal');
  let fuerth='';
  Object.keys(TEAMS).forEach(function(id){ if (showName(TEAMS[id].name)==='SpVgg Fürth') fuerth=id; });
  const fuerthBit=fuerth?clubBit(fuerth):'';
  if (!fuerth||fuerthBit.indexOf('SpVgg Fürth')<0||fuerthBit.indexOf('Greuther')>=0) fails.push('Fürth Pokal');
  if (expandSeason(season.name).indexOf('/')<0||expandSeason('2026/27')!=='2026/2027') fails.push('Saisonname');
  return fails;
}
function sideSeq(matches, teams){
  const total=maxMd(matches);
  const seq={};
  teams.forEach(function(id){ seq[id]=''; });
  for (let md=1; md<=total; md++){
    matches.forEach(function(m){
      if (m.md!==md) return;
      if (seq[m.h]!=null) seq[m.h]+='H';
      if (seq[m.a]!=null) seq[m.a]+='A';
    });
  }
  return seq;
}
function fixtureRuleFails(matches, teams){
  const fails=[];
  const n=teams.length;
  const total=maxMd(matches);
  const half=total/2;
  if (total!==(n%2?n:n-1)*2) fails.push('Länge');
  const seq=sideSeq(matches, teams);
  let halfSum=0;
  teams.forEach(function(id){
    const s=seq[id]||'';
    let run=1, full=0, hin=0;
    for (let i=1;i<s.length;i++){
      if (s[i]!==s[i-1]){ run=1; continue; }
      full++;
      run++;
      if (run>2) fails.push('Serie '+id);
      if (i<half) hin++;
    }
    halfSum+=hin;
    if (n===16 || n===20 || n===22){
      if (full!==3 || hin!==1) fails.push('Breaks '+id+' '+full+'/'+hin);
      if (s[0]===s[1] || s[half-2]===s[half-1]) fails.push('Rand '+id);
      if (s[half-1]!==s[half]) fails.push('Naht '+id);
    }
  });
  if (n===18 && (halfSum!==16 || teams.some(function(id){
    const s=seq[id]||'';
    let hin=0;
    for (let i=1;i<half;i++) if (s[i]===s[i-1]) hin++;
    return hin>1 || /HHH|AAA/.test(s);
  }))) fails.push('18er '+halfSum);
  for (let md=1; md<=half; md++){
    const a=matches.filter(function(m){ return m.md===md; });
    const b=matches.filter(function(m){ return m.md===md+half; });
    const want={};
    a.forEach(function(m){ want[m.a+'>'+m.h]=1; });
    if (b.length!==a.length || b.some(function(m){ return !want[m.h+'>'+m.a]; })) fails.push('Spiegel '+md);
  }
  return fails;
}
function kickRuleFails(matches, teams, lid){
  const fails=[];
  const total=maxMd(matches);
  const quota=confQuota(total);
  const keys={};
  slotsFor(lid).forEach(function(s){ keys[timeKey(s)]=1; });
  const close=closingSlot(lid);
  keys[timeKey(close)]=1;
  const c=kickTally(matches, teams);
  teams.forEach(function(id){
    Object.keys(keys).forEach(function(k){
      if ((c[id].by[k]||0)<2) fails.push('Zeit '+lid+' '+id+' '+k+' '+(c[id].by[k]||0));
    });
    if (c[id].conf<quota) fails.push('Konferenz '+lid+' '+id+' '+c[id].conf+'/'+quota);
  });
  const closing=matches.filter(function(m){ return isClosingMd(total, m.md); });
  if (!closing.length || closing.some(function(m){
    return !m.when || !m.when.simultaneous || m.when.dow!==close.dow || m.when.time!==close.time || m.when.kind!=='konferenz';
  })) fails.push('Schluss '+lid);
  return fails;
}
function topRuleFails(matches, teams, lid){
  const fails=[];
  const total=maxMd(matches);
  if (!slotsFor(lid).some(function(s){ return s.kind==='top'; })) return fails;
  const on={};
  teams.forEach(function(id){ on[id]={}; });
  (matches||[]).forEach(function(m){
    if (!m.when) return;
    if (isClosingMd(total, m.md) && m.when.kind==='top') fails.push('Schluss-Top '+lid+' '+m.md);
    if (m.when.kind!=='top') return;
    [m.h, m.a].forEach(function(id){ if (on[id]) on[id][m.md]=1; });
  });
  const blocks=termBlocks(total);
  teams.forEach(function(id){
    blocks.forEach(function(b){
      let n=0;
      for (let md=b[0]; md<=b[1]; md++) if (on[id][md]) n++;
      if (n>3) fails.push('Block '+lid+' '+id+' '+b[0]+'-'+b[1]+' '+n);
    });
    let run=0;
    for (let md=1; md<=total; md++){
      if (on[id][md]){ run++; if (run>2) fails.push('Folge '+lid+' '+id+' '+md); }
      else run=0;
    }
  });
  return fails;
}
function slotShapeFails(matches, lid){
  const fails=[];
  const want={};
  slotsFor(lid).forEach(function(s){
    const k=timeKey(s)+'|'+(s.kind||'');
    want[k]=(want[k]||0)+1;
  });
  const total=maxMd(matches);
  const days={};
  (matches||[]).forEach(function(m){
    if (!m.when || isClosingMd(total, m.md)) return;
    const bag=days[m.md]||(days[m.md]={});
    const k=timeKey(m.when)+'|'+(m.when.kind||'');
    bag[k]=(bag[k]||0)+1;
  });
  Object.keys(days).forEach(function(md){
    const got=days[md];
    Object.keys(want).forEach(function(k){
      if (got[k]!==want[k]) fails.push('Raster '+lid+' '+md+' '+k+' '+(got[k]||0)+'/'+want[k]);
    });
  });
  return fails;
}
function sortProof(){
  const fails=[];
  const table=document.createElement('table');
  table.innerHTML='<thead><tr><th>Pl.</th><th class="l">Verein</th><th>Pkt.</th><th>Ansehen</th></tr></thead><tbody>'
    +'<tr><td class="pl z-ab">3</td><td>Aachen</td><td>1</td><td>10,50</td></tr>'
    +'<tr><td class="pl z-meister">1</td><td>Bayern</td><td>9</td><td>2,00</td></tr>'
    +'<tr><td class="pl z-auf">2</td><td>Cottbus</td><td>5</td><td>20,00</td></tr>'
    +'</tbody>';
  document.body.appendChild(table);
  try{
    const heads=table.querySelectorAll('th');
    sortHeader(heads[2]);
    const names=[...table.tBodies[0].rows].map(function(r){ return r.cells[1].textContent; });
    if (names.join()!=='Bayern,Cottbus,Aachen') fails.push('Sort absteigend '+names.join());
    const first=table.tBodies[0].rows[0].cells[0];
    const last=table.tBodies[0].rows[2].cells[0];
    if (first.textContent!=='1' || first.className.indexOf('z-meister')<0) fails.push('Platzfarbe Meister');
    if (last.textContent!=='3' || last.className.indexOf('z-ab')<0) fails.push('Platzfarbe Abstieg');
    if (!heads[2].querySelector('.sort-arrow') || heads[2].querySelector('.sort-arrow').textContent!=='▼') fails.push('Pfeil ab');
    sortHeader(heads[2]);
    const up=[...table.tBodies[0].rows].map(function(r){ return r.cells[1].textContent; });
    if (up.join()!=='Aachen,Cottbus,Bayern') fails.push('Sort aufsteigend '+up.join());
    if (heads[2].querySelector('.sort-arrow').textContent!=='▲') fails.push('Pfeil auf');
    sortHeader(heads[3]);
    const byAn=[...table.tBodies[0].rows].map(function(r){ return r.cells[1].textContent; });
    if (byAn.join()!=='Cottbus,Aachen,Bayern') fails.push('Sort Ansehen '+byAn.join());
    if (getComputedStyle(heads[0]).cursor!=='pointer') fails.push('Klick-Hand');
  }finally{
    table.remove();
  }
  const keep={sheet:view.sheet, anClub:view.anClub};
  view.sheet='liste'; view.anClub=null;
  const rank=ansehenRankHTML();
  view.sheet=keep.sheet; view.anClub=keep.anClub;
  if (rank.indexOf('trend-up')<0 || rank.indexOf('trend-down')<0) fails.push('Ansehen Pfeil');
  const bl=leagueWinnersHTML('BL');
  if (bl.indexOf('sieger-line')<0 || bl.indexOf('1963/1964:')<0) fails.push('Siegerkopf');
  const rec=leagueRecordsHTML('BL');
  if (rec.indexOf('Höchster Sieg')<0 || rec.indexOf('rec-phrase')<0 || rec.indexOf('Spieltag:')<0) fails.push('Rekordkopf');
  return fails;
}
function titleRowOverflow(list, li){
  const edge=list.getBoundingClientRect().top+list.clientTop+list.clientHeight;
  const r=li.getBoundingClientRect();
  if (r.top>=edge-0.5) return 0;
  return Math.max(0, r.bottom-edge);
}
function titleFitProof(){
  const fails=[];
  const host=document.createElement('div');
  host.className='bfv-card';
  host.style.cssText='position:fixed;left:0;top:0;width:1996px;box-sizing:border-box;padding:8px 28px 28px;visibility:hidden;overflow:visible;pointer-events:none';
  host.innerHTML='<div class="title-board">'+titleBoardHTML('t001')+'</div>';
  document.body.appendChild(host);
  const ownFonts=Object.prototype.hasOwnProperty.call(document, 'fonts');
  try{
    if (/RB Leipzig|Rasenballsport|Red Bull/i.test(host.textContent||'')) fails.push('RB Titel');
    const real=[...host.querySelectorAll('.title-years')].find(function(list){
      return [...list.children].some(function(li){
        const t=li.textContent||'';
        return t.indexOf('2015/2016')>=0 && t.indexOf('DFB-Pokal')>=0;
      });
    });
    const row=real&&[...real.children].find(function(li){
      const t=(li.textContent||'').replace(/\s+/g,' ').trim();
      return t.indexOf('2015/2016')===0 && t.indexOf('Bundesliga')>=0 && t.indexOf('DFB-Pokal')>=0;
    });
    if (!real || !row){ fails.push('Bayern 2015/2016'); return fails; }
    let queued=null;
    const fake={status:'loading', ready:{then:function(fn){ queued=fn; return this; }}};
    Object.defineProperty(document, 'fonts', {configurable:true, get:function(){ return fake; }});
    titleFontFitArmed=false;
    refitTitleListsAfterFonts();
    if (typeof queued!=='function') fails.push('Schrift neu messen');
    [...real.children].forEach(function(li){ li.style.lineHeight='18px'; });
    fitTitleLists();
    [...real.children].forEach(function(li){ li.style.lineHeight=''; });
    if (!(titleRowOverflow(real, row)>1)) fails.push('Messung vor Schrift');
    if (queued) queued();
    const late=titleRowOverflow(real, row);
    const placed=row.getBoundingClientRect();
    const edge=real.getBoundingClientRect().top+real.clientTop+real.clientHeight;
    if (late>0.5) fails.push('2015/2016 abgeschnitten '+Math.round(late)+'px');
    else if (placed.top>=edge-0.5) fails.push('2015/2016 fehlt');
    host.querySelectorAll('.title-years').forEach(function(list){
      const limit=list.getBoundingClientRect().top+list.clientTop+list.clientHeight;
      [...list.children].forEach(function(li){
        const r=li.getBoundingClientRect();
        const label=(li.textContent||'').replace(/\s+/g,' ').trim();
        if (r.bottom>limit+0.5 && r.top<limit-0.5) fails.push('Titelliste abgeschnitten '+label.slice(0,48));
        if (li.scrollWidth>li.clientWidth+1) fails.push('Name abgeschnitten '+label.slice(0,48));
      });
      if (list.scrollWidth>list.clientWidth+1) fails.push('Name abgeschnitten');
    });
    host.querySelectorAll('.title-name').forEach(function(el){
      if (el.scrollWidth>el.clientWidth+1) fails.push('Name abgeschnitten '+el.textContent);
    });
    const probe=document.createElement('li');
    probe.className='title-year';
    probe.innerHTML='<span class="title-season">1963/1964</span><span class="title-dot"> · </span><span class="title-comp">Regionalliga Süd (- 11/12)</span><span class="title-dot"> · </span><span class="title-comp">Landespokal Württemberg</span><span class="title-dot"> · </span><span class="title-comp">Oberliga Baden-Württemberg</span>';
    real.appendChild(probe);
    fitTitleLists();
    const probeLabel=(probe.textContent||'').replace(/\s+/g,' ').trim();
    if (probe.scrollWidth>probe.clientWidth+1 || real.scrollWidth>real.clientWidth+1) fails.push('Name abgeschnitten '+probeLabel.slice(0,48));
    const probeEdge=real.getBoundingClientRect().top+real.clientTop+real.clientHeight;
    const probeBox=probe.getBoundingClientRect();
    if (probeBox.bottom>probeEdge+0.5 && probeBox.top<probeEdge-0.5) fails.push('Titelliste abgeschnitten '+probeLabel.slice(0,48));
  }catch(e){
    fails.push(String(e&&e.message||e));
  }finally{
    if (!ownFonts){ try{ delete document.fonts; }catch(err){} }
    titleFontFitArmed=false;
    refitTitleListsAfterFonts();
    host.remove();
  }
  return fails;
}
function promoTieProof(){
  const fails=[];
  const season={tables:{
    BL3:[
      {id:'t001', pl:17},{id:'t007', pl:18},{id:'t022', pl:19},{id:'t005', pl:20}
    ],
    RGN:[
      {id:'t095', pl:1, ppg:2.2, tg:40, sp:30},
      {id:'t186', pl:2, ppg:1.4, tg:22, sp:30}
    ],
    RGNO:[
      {id:'t084', pl:1, ppg:2.2, tg:40, sp:30},
      {id:'t244', pl:2, ppg:1.4, tg:22, sp:30}
    ]
  }};
  try{
    const direct=betterPick({id:'RGN', ppg:1.4, tg:22, pl:2},{id:'RGNO', ppg:1.4, tg:22, pl:2});
    if (typeof direct!=='number' || !isFinite(direct) || direct===0) fails.push('Gleichstand Liga');
    const teams=betterPick({id:'t001', ppg:1, tg:1, pl:1},{id:'t002', ppg:1, tg:1, pl:2});
    if (typeof teams!=='number' || !isFinite(teams)) fails.push('Gleichstand Verein');
    const nord=promoShare(season, 'RGN');
    const ost=promoShare(season, 'RGNO');
    if (nord+ost!==3 || nord===ost) fails.push('Gleichstand Anteil '+nord+'/'+ost);
  }catch(e){ fails.push('Gleichstand '+(e&&e.message||e)); }
  return fails;
}
function recordFormatProof(){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view, book:S.book, seen:view.seen, mode:view.mode, sub:view.sub, sheet:view.sheet};
  const crestKeep=TEAMS.t001&&TEAMS.t001.crest;
  try{
    if (clubLeagueNow('t244')!=='Amateurliga' || clubLeagueNow('t186')!=='Amateurliga') fails.push('Amateurliga Name');
    const pyramid=cur().leagues.BL.teams[0];
    if (!pyramid || clubLeagueNow(pyramid)===('Amateurliga') || shownLeague(L.BL.name)!=='Bundesliga') fails.push('Profiliga');
    if (shownLeague('Regionalliga Nord')!=='Regionalliga Nord' || shownLeague('Sachsenliga')!=='Amateurliga' || shownLeague('Amateurliga Bayern')!=='Amateurliga') fails.push('Liganame');
    ['Regionalliga Bayern','Regionalliga Südwest','Regionalliga Nord, Gruppe Nord','Regionalliga Nord (- 11/12)','Regionalliga Süd (94/95 - 07/08)'].forEach(function(name){
      if (shownLeague(name)!=='Amateurliga') fails.push('reale Staffel '+name);
    });
    if (navHTML().indexOf('Realität')>=0) fails.push('Realität');
    const rank=ansehenRankHTML();
    const row244=(rank.split('data-anclub="t244"')[1]||'').split('</tr>')[0];
    if (row244.indexOf('Amateurliga')<0 || row244.indexOf('Sachsenliga')>=0 || rank.indexOf('Amateurliga Niedersachsen')>=0 || rank.indexOf('Realität')>=0) fails.push('Ansehen Liga');
    const info=infoPageHTML();
    const heads=(info.match(/info-league">([^<]+)/g)||[]).join('|');
    if (heads.indexOf('Amateurliga')<0 || /Sachsenliga|Verbandsliga|Bayernliga|Bezirksliga|Oberliga|Landesliga|NOFV|Hessenliga|Realität/.test(heads)) fails.push('Info Liganame');
    const hist244=infoSeasonHTML('t244');
    if (hist244.indexOf('Sachsenliga (6)')<0 || hist244.indexOf('NOFV-Oberliga Süd (- 07/08) (4)')<0) fails.push('Historie Amateur');
    const hist186=infoSeasonHTML('t186');
    if (hist186.indexOf('Regionalliga Nord (4)')<0 || hist186.indexOf('Landesliga Weser-Ems (6)')<0 || hist186.indexOf('Oberliga Niedersachsen')<0) fails.push('Historie Regionalliga');
    const hist75=infoSeasonHTML('t075');
    if (hist75.indexOf('Bayernliga Nord (5)')<0 || hist75.indexOf('Regionalliga Bayern (4)')<0 || hist75.indexOf('3. Liga (3)')<0 || hist75.indexOf('2. Bundesliga (2)')<0) fails.push('Schweinfurt Historie');
    function chipLabels(html){
      const out=[];
      const re=/class="title-name">([^<]*)</g;
      let m;
      while ((m=re.exec(html))) out.push(m[1]);
      return out;
    }
    const badChip=/Bayernliga|Sachsenliga|Oberliga|Verbandsliga|NOFV|Hessenliga|Landesliga|Bezirksliga|Regionalliga Bayern|Regionalliga Südwest|Regionalliga Süd \(|^Regionalliga Süd$|^Regionalliga Nord$|^Regionalliga West$|^Regionalliga Nordost$/;
    Object.keys(TEAMS).forEach(function(id){
      if (hidden(TEAMS[id])) return;
      chipLabels(titleBagHTML(id)).forEach(function(label){
        if (badChip.test(label)) fails.push('Chip '+id+' '+label);
      });
    });
    const schweiz=titleBagHTML('t075');
    const schAm=(schweiz.match(/class="title-n">(\d+)×<\/span><span class="title-name">Amateurliga/)||[])[1];
    if (chipLabels(schweiz).indexOf('Landespokal Bayern')<0 || schAm!=='5') fails.push('Schweinfurt Chip '+schAm);
    if (schweiz.indexOf('1965/1966')<0 || schweiz.indexOf('2024/2025')<0 || schweiz.indexOf('2012/2013')<0) fails.push('Schweinfurt Jahre');
    const schList=titleYearHTML(clubTitleRows('t075'), false);
    if (/Bayernliga|Regionalliga/.test(schList) || schList.indexOf('Amateurliga')<0 || schList.indexOf('Landespokal Bayern')<0) fails.push('Schweinfurt Liste');
    const jedBag=titleBagHTML('t095');
    if (jedBag.indexOf('Oberliga')>=0 || jedBag.indexOf('Amateurliga')<0 || jedBag.indexOf('Landespokal')<0) fails.push('Jeddeloh Chip');
    const riesa=ansehenDetailHTML('t244');
    if (riesa.indexOf('Sachsenliga')>=0 || riesa.indexOf('NOFV')>=0 || !/Amateurliga \d+\./.test(riesa)) fails.push('Riesa Ansehen');
    const raw=window.FR_AN.info('t244').lines.filter(function(l){ return String(l.label).indexOf('Sachsenliga')===0; })[0];
    const shown=raw?ansehenShownLabel(raw.label):'';
    if (!raw || shown.indexOf('Amateurliga')!==0 || shown===raw.label) fails.push('Riesa Formel');
    if (winnerDepth(null,'BL')!==4 || winnerDepth(null,'BL2')!==3 || winnerDepth(null,'BL3')!==3 || winnerDepth(null,'L4NO')!==2 || winnerDepth(null,'RGN')!==1) fails.push('Aufstiegsplätze');
    if (shownLeague('Regionalliga Nordost')!=='Regionalliga Nordost' || shownLeague('Regionalliga Ost')!=='Regionalliga Ost') fails.push('Ost Name');
    if (shownLeague('5. Liga Nordost')!=='5. Liga Nordost' || shownLeague('4. Bundesliga')!=='4. Bundesliga') fails.push('alte Namen');
    function winnerLine(html, season){
      return (html.split('data-season="'+season+'"')[1]||'').split('sieger-line')[0];
    }
    const blWin=leagueWinnersHTML('BL');
    const y64=winnerLine(blWin, '1963/1964');
    if ((blWin.match(/data-season="1963\/1964"/g)||[]).length!==1 || (y64.match(/sieger-pl/g)||[]).length!==4 || y64.indexOf('sieger-tip">1. FC Köln')<0 || y64.indexOf('rec-name')>=0) fails.push('Siegerzeile');
    const bl2Win=leagueWinnersHTML('BL2');
    const y74=winnerLine(bl2Win, '1974/1975');
    if ((y74.match(/sieger-pl/g)||[]).length!==3 || y74.indexOf('sieger-line')>=0) fails.push('Aufsteigerzeile');
    view.mode='AM';
    view.sub=amateurStates().findIndex(function(g){ return g.name==='Niedersachsen'; });
    view.sheet='all';
    const am=amateurHTML();
    if (am.indexOf('<h1>Amateurliga</h1>')<0 || am.indexOf('Amateurliga Niedersachsen')>=0 || am.indexOf('Sachsenliga')>=0) fails.push('Amateurseite');
    S.book={folded:{}, clubs:{}};
    S.seasons=[
      {name:'2027/28', status:'done', unter:[], leagues:{
        BL2:{teams:['t001','t002'], matches:[
          {h:'t001', a:'t002', hg:4, ag:0, md:1},
          {h:'t002', a:'t001', hg:0, ag:3, md:2},
          {h:'t001', a:'t002', hg:2, ag:0, md:3}
        ]},
        BL:{teams:['t010','t011'], matches:[
          {h:'t010', a:'t011', hg:0, ag:1, md:1},
          {h:'t010', a:'t011', hg:1, ag:0, md:2},
          {h:'t010', a:'t011', hg:2, ag:0, md:3}
        ]}
      }},
      {name:'2028/29', status:'done', unter:[], leagues:{
        BL2:{teams:['t002','t003'], matches:[{h:'t002', a:'t003', hg:1, ag:0, md:1}]},
        BL3:{teams:['t001','t004'], matches:[
          {h:'t001', a:'t004', hg:1, ag:0, md:1},
          {h:'t004', a:'t001', hg:0, ag:1, md:2}
        ]},
        BL:{teams:['t010','t011'], matches:[
          {h:'t010', a:'t011', hg:3, ag:0, md:1},
          {h:'t010', a:'t011', hg:0, ag:1, md:2}
        ]}
      }}
    ];
    S.view=1;
    view.seen=null;
    const home=showName(TEAMS.t001.name), away=showName(TEAMS.t002.name);
    const rec2=leagueRecordsHTML('BL2');
    const iHome=rec2.indexOf(home), iScore=rec2.indexOf('>4:0<'), iAway=rec2.indexOf(away);
    if (!(iHome>=0 && iScore>iHome && iAway>iScore)) fails.push('Sieg Reihenfolge');
    if (rec2.indexOf('2027/2028, 1. Spieltag:')<0 || rec2.indexOf('2027/2028: (9)')<0 || rec2.indexOf('2027/2028: (0)')<0) fails.push('Rekordformat');
    const siege=(rec2.split('Längste Siegesserie')[1]||'').split('rec-label')[0];
    if (siege.indexOf('2027/2028 (3 Spiele), Spieltag 1 → Spieltag 3:')<0 || siege.indexOf('2028/2029')>=0) fails.push('Serie Zeitraum');
    const rec3=leagueRecordsHTML('BL3');
    if (rec3.indexOf('2028/2029 (2 Spiele), Spieltag 1 → Spieltag 2:')<0 || rec3.indexOf('2028/2029, Spieltag 1 → 2028/2029')>=0) fails.push('Serie eine Saison');
    const rec=leagueRecordsHTML('BL');
    if (rec.indexOf('2027/2028 (3 Spiele), Spieltag 2 → 2028/2029, Spieltag 1:')<0) fails.push('Serie über Saison');
    const s2=leagueStreaks('BL2'), s3=leagueStreaks('BL3'), s1=leagueStreaks('BL');
    if (!s2.S.length || s2.S[0].len!==3 || s2.S[0].id!=='t001') fails.push('Serie Liga 2');
    if (!s3.S.length || s3.S[0].len!==2 || s3.S[0].id!=='t001') fails.push('Serie Liga 3');
    const cross=s1.S.filter(function(r){ return r.id==='t010'; })[0];
    if (!cross || cross.len!==3 || cross.fromMd!==2 || cross.toMd!==1 || expandSeason(cross.season)!=='2027/2028' || expandSeason(cross.endSeason)!=='2028/2029') fails.push('Serie ligagebunden');
    TEAMS.t001.crest='';
    const bare=clubBit('t001');
    if (bare.indexOf('<img')>=0 || bare.indexOf(home)<0) fails.push('ohne Wappen');
    const miss=winnerLines([winnerBlock('2027/2028', 2027, [{id:'t001', pl:1}])]);
    if (miss.indexOf('rec-name')<0 || miss.indexOf(home)<0 || miss.indexOf('<img')>=0) fails.push('Sieger ohne Wappen');
  }catch(e){ fails.push(String(e&&e.message||e)); }
  if (TEAMS.t001) TEAMS.t001.crest=crestKeep;
  S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book; view.seen=keep.seen;
  view.mode=keep.mode; view.sub=keep.sub; view.sheet=keep.sheet;
  return fails;
}
function siegerTipClip(tip){
  const r=tip.getBoundingClientRect();
  if (r.height<8 || r.width<8) return 'leer';
  let top=0, bottom=window.innerHeight, left=0, right=window.innerWidth;
  let node=tip.parentElement;
  while (node){
    const style=getComputedStyle(node);
    if (/auto|scroll|hidden|clip/.test(style.overflow+' '+style.overflowX+' '+style.overflowY)){
      const box=node.getBoundingClientRect();
      top=Math.max(top, box.top);
      bottom=Math.min(bottom, box.bottom);
      left=Math.max(left, box.left);
      right=Math.min(right, box.right);
    }
    node=node.parentElement;
  }
  if (r.top<top-0.5 || r.bottom>bottom+0.5 || r.left<left-0.5 || r.right>right+0.5) return 'abgeschnitten '+Math.round(r.top)+'–'+Math.round(r.bottom)+' / '+Math.round(top)+'–'+Math.round(bottom);
  if (tip.scrollWidth>tip.clientWidth+1 || tip.scrollHeight>tip.clientHeight+1) return 'Text';
  return '';
}
function siegerTipProof(){
  const fails=[];
  const fonts=document.fonts;
  if (fonts && fonts.ready && fonts.status==='loading'){
    fails.push('Sieger-Tooltip Schriften');
    return fails;
  }
  const host=document.createElement('div');
  host.className='tab-scroll';
  host.style.cssText='position:fixed;left:0;bottom:0;width:1400px;height:420px;z-index:70;overflow:auto';
  host.innerHTML=leagueWinnersHTML('BL');
  document.body.appendChild(host);
  function pinBottom(el){
    const top=el.getBoundingClientRect().top-host.getBoundingClientRect().top+host.scrollTop;
    host.scrollTop=top-host.clientHeight+el.offsetHeight+1;
  }
  function open(btn){
    btn.dispatchEvent(new MouseEvent('mouseover', {bubbles:true}));
    return document.body.querySelector('.sieger-tip.is-open');
  }
  function check(btn, label){
    if (!btn){ fails.push(label+' fehlt'); return; }
    const tip=open(btn);
    if (!tip || tip.parentNode!==document.body) fails.push(label+' im Scrollbereich');
    else {
      const msg=siegerTipClip(tip);
      if (msg) fails.push(label+' '+msg);
      if ((tip.textContent||'')==='') fails.push(label+' ohne Name');
    }
    closeSiegerTip();
  }
  try{
    const row=host.querySelector('[data-season="1963/1964"]');
    const koeln=row&&[...row.querySelectorAll('.sieger-crest')].find(function(btn){
      return (btn.querySelector('.sieger-tip')||{}).textContent==='1. FC Köln';
    });
    if (!koeln) fails.push('Köln Wappen');
    else { pinBottom(koeln); check(koeln, 'Köln 1963'); }
    host.scrollTop=0;
    const edge=host.getBoundingClientRect().bottom;
    const near=[...host.querySelectorAll('.sieger-crest')].filter(function(btn){
      const box=btn.getBoundingClientRect();
      return box.top<edge && box.bottom<=edge+1 && box.bottom>edge-40;
    });
    if (!near.length) fails.push('unterer Rand');
    near.forEach(function(btn){
      check(btn, 'Rand '+((btn.querySelector('.sieger-tip')||{}).textContent||''));
    });
    const hertha=[...host.querySelectorAll('.sieger-crest')].find(function(btn){
      return (btn.querySelector('.sieger-tip')||{}).textContent==='Hertha BSC';
    });
    if (!hertha) fails.push('Hertha fehlt');
    else { pinBottom(hertha); check(hertha, 'Hertha'); }
  }catch(e){ fails.push('Sieger-Tooltip '+(e&&e.message||e)); }
  closeSiegerTip();
  host.remove();
  return fails;
}
function clubRowHTML(html, season){
  const i=html.indexOf('data-season="'+season+'"');
  if (i<0) return '';
  const j=html.indexOf('</tr>', i);
  return j<0?html.slice(i):html.slice(i, j);
}
function clubInfoProof(){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view, seen:view.seen, clubTab:view.clubTab, opp:view.opp, book:S.book};
  try{
    const parts=ansehenSeasonParts('t001');
    let raw=0;
    parts.rows.forEach(function(r){ r.lines.forEach(function(l){ raw+=l.today||0; }); });
    if (Math.round(raw*100)/100!==parts.info.value) fails.push('Ansehen Summe '+Math.round(raw*100)/100+'/'+parts.info.value);
    if (window.FR_AN.value('t001')!==20684.2) fails.push('Formel '+window.FR_AN.value('t001'));
    view.clubTab='an';
    const anHTML=clubAnsehenHTML('t001');
    if (anHTML.indexOf('data-ansehen="20684.2"')<0 || anHTML.indexOf('20684,20')<0) fails.push('Ansehen Zahl');
    const sample=parts.rows.filter(function(r){ return r.season==='2019/20'; })[0];
    if (!sample || anHTML.indexOf('2019/2020')<0 || anHTML.indexOf(de2(sample.sum))<0) fails.push('Ansehen Saison');
    if (anHTML.indexOf('an-course')<0 || anHTML.indexOf('2025/2026')<0) fails.push('Ansehen Verlauf');
    view.clubTab='ueb';
    const lautern=clubOverviewHTML('t021');
    const ab=clubRowHTML(lautern, '2005/06');
    const ecl=clubRowHTML(lautern, '2001/02');
    if (ab.indexOf('z-ab')<0 || ab.indexOf('>16<')<0) fails.push('Abstieg Farbe');
    if (ecl.indexOf('z-ecl')<0 || ecl.indexOf('>7<')<0) fails.push('Platz 7');
    const heiden=clubRowHTML(clubOverviewHTML('t036'), '2022/23');
    if (heiden.indexOf('z-auf')<0 || heiden.indexOf('>1<')<0) fails.push('Aufstieg Farbe');
    const ueb=clubOverviewHTML('t001');
    const bay=clubRowHTML(ueb, '2025/26');
    if (bay.indexOf('z-meister')<0) fails.push('Meister Farbe');
    if (/Zusatzaufstieg|Zusatzabstieg/.test(ueb)) fails.push('Zusatz Vereinsinfo');
    if (ueb.indexOf('Aufstieg')<0 || ueb.indexOf('Abstieg')<0) fails.push('Aufstieg Abstieg');
    if (legend('RGN').indexOf('Zusatzaufstieg')<0 || legend('RGN').indexOf('Zusatzabstieg')<0) fails.push('Ligalegende');
    if (bay.indexOf('data-src="echt"')<0) fails.push('echte Historie');
    if (clubRowHTML(ueb, cur().name).indexOf('data-src="rechner"')<0 || clubRowHTML(ueb, cur().name).indexOf('data-src="echt"')>=0) fails.push('Rechner-Historie');
    if (clubShownZone('auf-extra')!=='auf' || clubShownZone('ab-extra')!=='ab' || clubShownZone('meister')!=='meister') fails.push('Vereinsfarbe');
    const openPack=cur().leagues&&cur().leagues.BL;
    if (openPack && (openPack.teams||[]).indexOf('t001')>=0 && !playedMatches(openPack.matches||[]).length){
      const openRow=clubRowHTML(clubOverviewHTML('t001'), cur().name);
      if (openRow.indexOf('>–<')<0 || /z-meister|z-cl|z-el|z-ecl|z-auf|z-ab/.test(openRow)) fails.push('Platz vor Spieltag '+openRow.replace(/<[^>]+>/g,' ').trim());
    }
    if (playedPlace(['t001','t002'], [{h:'t001', a:'t002', hg:null, ag:null, md:1}], 't001')!==null) fails.push('Platz ohne Spiel');
    if (playedPlace(['t001','t002'], [{h:'t001', a:'t002', hg:2, ag:0, md:1}], 't001')!==1) fails.push('Platz nach Tor');
    const amateur=clubOverviewHTML('t244');
    if (amateur.indexOf('data-now="Amateurliga"')<0) fails.push('Amateur jetzt');
    if (clubRowHTML(amateur, '2025/26').indexOf('Sachsenliga (6)')<0) fails.push('Riesa 2025');
    if (clubRowHTML(amateur, '2000/01').indexOf('NOFV-Oberliga Süd (- 07/08) (4)')<0) fails.push('Riesa 2000');
    if (clubRowHTML(amateur, '2002/03').indexOf('Sachsenliga 2002/03 (5)')<0) fails.push('Riesa 2002');
    const ksc=clubRowHTML(clubOverviewHTML('t025'), '2000/01');
    if (ksc.indexOf('Regionalliga Süd (94/95 - 07/08) (3)')<0) fails.push('KSC reale Staffel');
    if (displayLiga('NOFV-Oberliga Süd (- 07/08)', '', 4)!=='Amateurliga') fails.push('NOFV Ebene 4');
    if (displayLiga('Regionalliga Süd (94/95 - 07/08)', '', 3)!=='Amateurliga') fails.push('reale Regionalliga');
    if (displayLiga('Regionalliga Nord', '', 6)!=='Regionalliga Nord') fails.push('Regionalliga Nord');
    if (displayLiga('Regionalliga Nordost', '')!=='Regionalliga Nordost') fails.push('Nordost Name');
    if (ligaLabel('Regionalliga Nordost', 4)!=='Regionalliga Nordost (4)') fails.push('Nordost Ebene');
    if (seasonLigaLabel('Regionalliga Nordost', 4, 'echt')!=='Regionalliga Nordost (4)') fails.push('Echt Nordost');
    if (seasonLigaLabel('Bayernliga Nord', 5, 'echt')!=='Bayernliga Nord (5)') fails.push('Echt Bayern');
    if (seasonLigaLabel('Landesliga Bremen', 7, 'echt')!=='Landesliga Bremen (7)') fails.push('Echt Bremen');
    if (seasonLigaLabel('4. Liga Nordost', 4, 'rechner')!=='4. Liga Nordost (4)') fails.push('Rechner 4');
    if (seasonLigaLabel('3. Bundesliga', 3, 'rechner')!=='3. Bundesliga (3)') fails.push('Rechner 3');
    if (seasonLigaLabel('Regionalliga Nord', 5, 'rechner')!=='Regionalliga Nord (5)') fails.push('Rechner Region');
    if (seasonLigaLabel('Amateurliga Bayern', 7, 'rechner')!=='Amateurliga (7)') fails.push('Rechner Pool');
    if (seasonLigaLabel('Sachsenliga', 6, 'rechner')!=='Sachsenliga (6)') fails.push('Rechner Unterbau');
    if (seasonLigaLabel('', 4, 'echt')!=='') fails.push('Liga fehlt');
    if (historyNameGaps().length) fails.push('Historie ohne Namen '+historyNameGaps().length);
    const lokHTML=clubOverviewHTML('t084');
    const lokRow=clubRowHTML(lokHTML, '2019/20');
    if (lokRow.indexOf('Regionalliga Nordost (4)')<0) fails.push('Lok Historie');
    if (clubRowHTML(lokHTML, '2015/16').indexOf('NOFV-Oberliga Süd (5)')<0) fails.push('Lok 2015');
    if (clubRowHTML(lokHTML, '2014/15').indexOf('NOFV-Oberliga Süd (5)')<0) fails.push('Lok 2014');
    if (clubRowHTML(lokHTML, '2007/08').indexOf('Sachsenliga (5)')<0) fails.push('Lok 2007');
    if (clubRowHTML(lokHTML, '2026/27').indexOf('4. Liga Nordost (4)')<0) fails.push('Lok Rechner '+clubRowHTML(lokHTML, '2026/27').replace(/<[^>]+>/g,' ').trim());
    if (clubRowHTML(clubOverviewHTML('t186'), '2026/27').indexOf('Amateurliga (7)')<0) fails.push('Pool Historie');
    if (clubRowHTML(clubOverviewHTML('t160'), '2025/26').indexOf('Bayernliga Süd (5)')<0) fails.push('Ismaning Bayern');
    if (clubRowHTML(clubOverviewHTML('t160'), '2015/16').indexOf('Landesliga Bayern Südost (6)')<0) fails.push('Ismaning Landesliga');
    const lokInfo=infoSeasonHTML('t084');
    if (lokInfo.indexOf('Regionalliga Nordost (4)')<0 || lokInfo.indexOf('NOFV-Oberliga Süd (5)')<0 || lokInfo.indexOf('Sachsenliga (5)')<0) fails.push('Lok Info');
    if (viOver('t084').indexOf('4. Liga Nordost (4)')<0) fails.push('Vereinsinfo Liga');
    if (viOver('t186').indexOf('Amateurliga (7)')<0) fails.push('Vereinsinfo Pool');
    if (ansehenShownLabel('Regionalliga Nordost 1./18')!=='Regionalliga Nordost 1./18') fails.push('Ansehen Nordost');
    if (shownLeague('Amateurliga Sachsen')!=='Amateurliga' || titleCompShown('Regionalliga Nordost')!=='Amateurliga') fails.push('Rechner Amateur');
    if (displayLiga('2. Bundesliga', 'BL2', 2)!=='2. Bundesliga') fails.push('Zweite Liga');
    const listed=infoSeasonHTML('t244');
    if (listed.indexOf('Sachsenliga (6)')<0 || listed.indexOf('NOFV-Oberliga Süd (- 07/08) (4)')<0) fails.push('Info-Liste Amateur');
    const posten=ansehenDetailHTML('t244');
    if (posten.indexOf('NOFV')>=0 || posten.indexOf('Sachsenliga')>=0) fails.push('Ansehen Name');
    if (ansehenShownLabel('Bundesliga 1./18')!=='Bundesliga 1./18') fails.push('Ansehen Bundesliga');
    if (ansehenShownLabel('NOFV-Oberliga Süd (- 07/08) 7./16')!=='Amateurliga 7./16') fails.push('Ansehen NOFV');
    const jedTitles=titleBoardHTML('t095');
    if (/Oberliga|NOFV|Bayernliga|Sachsenliga/.test(jedTitles)) fails.push('Titel Amateurname');
    if (jedTitles.indexOf('Landespokal')<0) fails.push('Titel Pokal bleibt');
    if (titleCompShown('Rechner · Regionalliga Nord')!=='Rechner · Regionalliga Nord') fails.push('Titel Regionalliga');
    if (titleCompShown('Regionalliga Süd (94/95 - 07/08)')!=='Amateurliga') fails.push('Titel reale Staffel');
    if (titleCompShown('Regionalliga Nord', true)!=='Regionalliga Nord') fails.push('Titel gespielt');
    if (recordEntryHTML({kind:'count', season:'2090/91', n:8}).indexOf('2090/2091: (8)')<0) fails.push('Rekord Zahl');
    if (recordEntryHTML({kind:'streak', n:6, fromSeason:'2090/91', fromMd:4, toSeason:'2090/91', toMd:9}).indexOf('2090/2091 (6 Spiele), Spieltag 4 → Spieltag 9:')<0) fails.push('Serie eine Saison');
    const cross=recordEntryHTML({kind:'streak', n:4, fromSeason:'2090/91', fromMd:30, toSeason:'2091/92', toMd:3});
    if (cross.indexOf('2090/2091 (4 Spiele), Spieltag 30 → 2091/2092, Spieltag 3:')<0) fails.push('Serie zwei Saisons');
    if (cross.indexOf('Spieltag 30 → Spieltag 3')>=0) fails.push('Serie ohne zweite Saison');
    S.seasons=[
      {name:'2090/91', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
        {h:'t001', a:'t002', hg:4, ag:0, md:1},
        {h:'t001', a:'t002', hg:3, ag:3, md:2},
        {h:'t001', a:'t002', hg:1, ag:0, md:3}
      ]}}, unter:[], cups:{dfb:{rounds:[{name:'Finale', played:[{h:'t002', a:'t001', hg:2, ag:0}]}]}, land:{}}, tables:{BL:[
        {id:'t001', pl:1, sp:3, s:2, u:1, n:0, tg:8, gt:3, pkt:7},
        {id:'t002', pl:2, sp:3, s:0, u:1, n:2, tg:3, gt:8, pkt:1}
      ]}},
      {name:'2091/92', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
        {h:'t002', a:'t001', hg:0, ag:1, md:1},
        {h:'t001', a:'t002', hg:2, ag:0, md:2}
      ]}}, unter:[], cups:{}, tables:{BL:[
        {id:'t001', pl:1, sp:2, s:2, u:0, n:0, tg:3, gt:0, pkt:6}
      ]}},
      {name:'2092/93', status:'done', leagues:{BL2:{teams:['t001','t002'], matches:[
        {h:'t001', a:'t002', hg:1, ag:0, md:1},
        {h:'t001', a:'t002', hg:1, ag:0, md:2}
      ]}}, unter:[], cups:{}, tables:{BL2:[
        {id:'t001', pl:1, sp:2, s:2, u:0, n:0, tg:2, gt:0, pkt:6}
      ]}}
    ];
    S.view=S.seasons.length-1;
    view.seen=null;
    view.opp='t002';
    view.clubTab='vgl';
    const cmp=clubCompareHTML('t001');
    const g=h2hGroups('t001', 't002');
    if (g.all.sp!==8||g.all.s!==6||g.all.u!==1||g.all.n!==1||g.all.tg!==13||g.all.gt!==5) fails.push('Vergleich gesamt '+JSON.stringify(g.all));
    if (g.liga.sp!==7||g.liga.s!==6||g.liga.u!==1||g.liga.n!==0||g.liga.tg!==13||g.liga.gt!==3) fails.push('Vergleich Liga');
    if (g.pokal.sp!==1||g.pokal.s!==0||g.pokal.n!==1||g.pokal.tg!==0||g.pokal.gt!==2) fails.push('Vergleich Pokal');
    if (cmp.indexOf('data-h2h="liga"')<0||cmp.indexOf('data-h2h="pokal"')<0||cmp.indexOf('data-h2h="gesamt"')<0) fails.push('Vergleich Summen');
    if (cmp.indexOf('2090/2091')<0||cmp.indexOf('DFB-Pokal')<0||cmp.indexOf('>4:0<')<0||cmp.indexOf('>2:0<')<0) fails.push('Vergleich Liste');
    const gamesHead=(cmp.split('h2h-games')[1]||'').split('</thead>')[0];
    if (cmp.indexOf('h2h-line')<0||cmp.indexOf('1. Spieltag')<0||cmp.indexOf('Finale')<0) fails.push('Vergleich Spalte');
    if (gamesHead.indexOf('>Saison<')<0 || gamesHead.indexOf('>Wettbewerb<')<gamesHead.indexOf('>Saison<') || gamesHead.indexOf('Spieltag / Runde')<gamesHead.indexOf('>Wettbewerb<')) fails.push('Vergleich Wettbewerb');
    if (cmp.indexOf('>Bundesliga<')<0 || cmp.indexOf('>DFB-Pokal<')<0) fails.push('Vergleich Namen');
    const home=cmp.split('face-line').filter(function(s){ return s.indexOf('>4:0<')>=0; })[0]||'';
    if (home.indexOf('FC Bayern München')<0||home.indexOf('FC Bayern München')>home.indexOf('>4:0<')||home.indexOf('Borussia Dortmund')<home.indexOf('>4:0<')) fails.push('Heim links');
    const away=cmp.split('face-line').filter(function(s){ return s.indexOf('>2:0<')>=0; })[0]||'';
    if (away.indexOf('Borussia Dortmund')<0||away.indexOf('Borussia Dortmund')>away.indexOf('>2:0<')) fails.push('Pokal Heim');
    if (cmp.indexOf('Greuther')>=0) fails.push('Fürth Vergleich');
    const recHTML=recordSheetHTML(clubRecordRows('t001'), '');
    if (recHTML.indexOf('2090/2091, Spieltag 1:')<0||recHTML.indexOf('>4:0<')<0) fails.push('Höchster Sieg');
    if (recHTML.indexOf('2090/2091, Spieltag 2:')<0||recHTML.indexOf('>3:3<')<0) fails.push('Torreichstes Spiel');
    if (recHTML.indexOf('2090/2091: (8)')<0) fails.push('Meiste Tore');
    if (recHTML.indexOf('2092/2093: (2)')<0) fails.push('Wenigste Tore');
    const serie=(recHTML.split('data-rec="serie-s"')[1]||'').split('</tr>')[0];
    if (serie.indexOf('2090/2091 (3 Spiele), Spieltag 3 → 2091/2092, Spieltag 2:')<0) fails.push('Siegesserie '+serie.replace(/<[^>]+>/g,'').slice(0,120));
    if (serie.indexOf('2092/2093')>=0) fails.push('Serie über Ligawechsel');
    const clubRec=clubRecordsHTML('t001');
    const phrase=clubMatchPhrase({season:'2090/91', league:true, md:1, comp:'Bundesliga', h:'t001', a:'t002', hg:4, ag:0, src:'rechner'});
    if (phrase.indexOf('2090/2091, Bundesliga, 1. Spieltag:')<0 || phrase.indexOf('>4:0<')<0) fails.push('Vereinsrekord Format');
    const echtPhrase=clubMatchPhrase({season:'1966/67', league:false, round:'Finale', comp:'DFB-Pokal', src:'echt', h:'t001', a:'t002', hg:4, ag:0});
    if (echtPhrase.indexOf('1966/1967, DFB-Pokal, Finale:')<0) fails.push('echter Wettbewerbsname');
    if (clubRec.indexOf('rec-phrase')<0 || clubRec.indexOf('Höchste Niederlage')<0) fails.push('Vereinsrekord Format');
    if (clubRec.indexOf('2090/91')>=0 || clubRec.indexOf('2091/92')>=0 || clubRec.indexOf('2092/93')>=0) fails.push('Vereinsrekord kurz');
    const winBlock=(clubRec.split('Höchster Sieg')[1]||'').split('rec-label')[0];
    const nameAt=winBlock.indexOf('rec-name'), scoreAt=winBlock.indexOf('rec-score');
    if ((winBlock.match(/rec-phrase/g)||[]).length!==1 || nameAt<0 || scoreAt<nameAt || winBlock.indexOf('rec-crest')<0) fails.push('Vereinsrekord Wappen');
    const winList=leagueWinnersHTML('BL');
    const oldAt=winList.indexOf('data-season="1963/1964"');
    const newAt=winList.indexOf('data-season="2090/2091"');
    if (oldAt<0 || winList.slice(Math.max(0, oldAt-40), oldAt).indexOf('hist-real')<0) fails.push('Sieger echt');
    if (newAt<0 || winList.slice(Math.max(0, newAt-40), newAt).indexOf('hist-real')>=0) fails.push('Sieger Rechner');
    if (clubRec.indexOf('2090/2091: (8)')<0 || clubRec.indexOf('2092/2093: (2)')<0) fails.push('Vereinsrekord Zahl');
    const clubSerie=(clubRec.split('Längste Siegesserie')[1]||'').split('rec-label')[0];
    if (clubSerie.indexOf('2090/2091 (3 Spiele), Spieltag 3 → 2091/2092, Spieltag 2:')<0) fails.push('Vereinsrekord Serie '+clubSerie.replace(/<[^>]+>/g,'').slice(0,140));
    if (clubSerie.indexOf('Spieltag 3 → Spieltag 2')>=0 || clubSerie.indexOf('2092/2093')>=0) fails.push('Vereinsrekord Serie Grenze');
    const lossRec=leagueRecordHTML([
      {season:'2094/95', h:'t001', a:'t002', hg:0, ag:8, md:1},
      {season:'2094/95', h:'t002', a:'t001', hg:0, ag:2, md:2}
    ], [{id:'t001', season:'2094/95', tg:2, gt:8, pkt:3}], {S:[], U:[], N:[]}, '', 't001');
    const lossWin=(lossRec.split('Höchster Sieg')[1]||'').split('rec-label')[0];
    const dHome=lossWin.indexOf('Borussia Dortmund'), dScore=lossWin.indexOf('>0:2<'), dAway=lossWin.indexOf('FC Bayern München');
    if (!(dHome>=0 && dScore>dHome && dAway>dScore) || lossWin.indexOf('>2:0<')>=0 || lossWin.indexOf('>0:8<')>=0 || lossWin.indexOf('2094/2095, 2. Spieltag:')<0) fails.push('Höchster Sieg nur eigener');
    if (lossRec.indexOf('2094/95')>=0) fails.push('Niederlage Saison kurz');
    const richBlock=(lossRec.split('Torreichstes Spiel')[1]||'').split('rec-label')[0];
    const richHome=richBlock.indexOf('FC Bayern München'), richScore=richBlock.indexOf('>0:8<');
    if (richScore<0 || richHome<0 || richHome>richScore) fails.push('Torreich Heim links');
    S.seasons.push({name:'2093/94', status:'running', leagues:{BL:{teams:['t001','t002'], matches:[
      {h:'t001', a:'t002', hg:null, ag:null, md:1}
    ]}}, unter:[], cups:{}, tables:{}});
    S.view=S.seasons.length-1;
    const blank=clubRowHTML(clubOverviewHTML('t001'), '2093/94');
    if (blank.indexOf('>–<')<0 || blank.indexOf('z-meister')>=0 || />1</.test(blank)) fails.push('neue Saison '+blank.replace(/<[^>]+>/g,' ').trim());
    const big=['t001','t002'];
    Object.keys(TEAMS).forEach(function(id){
      if (big.length>=20 || id==='t001' || id==='t002' || !TEAMS[id] || hidden(TEAMS[id])) return;
      big.push(id);
    });
    S.seasons.push({name:'2095/96', status:'done', leagues:{BL:{teams:big, matches:[
      {h:'t001', a:'t002', hg:3, ag:0, md:1}
    ]}}, unter:[], cups:{}, tables:{}});
    S.view=S.seasons.length-1;
    const keptDone=clubRowHTML(clubOverviewHTML('t001'), '2095/96');
    if (big.length!==20 || keptDone.indexOf('>1<')<0 || keptDone.indexOf('z-meister')<0 || keptDone.indexOf('z-ab')>=0) fails.push('Platz nach Saison '+(keptDone.replace(/<[^>]+>/g,' ').trim()));
    const fresh=S.seasons.filter(function(s){ return s.name==='2093/94'; })[0];
    fresh.leagues.BL.matches[0].hg=1;
    fresh.leagues.BL.matches[0].ag=0;
    const playedRow=clubRowHTML(clubOverviewHTML('t001'), '2093/94');
    if (playedRow.indexOf('>1<')<0 || playedRow.indexOf('>–<')>=0) fails.push('Platz nach Spieltag '+playedRow.replace(/<[^>]+>/g,' ').trim());
    const host=document.createElement('div');
    view.clubTab='ueb';
    host.innerHTML=infoHTML('t001');
    document.body.appendChild(host);
    const page=host.querySelector('.club-page');
    const pane=host.querySelector('.club-body');
    const tab=host.querySelector('[data-clubtab="titel"]');
    const title=host.querySelector('.club-id h1');
    if (!page||!pane||!tab||!title) fails.push('Aufbau');
    else {
      const bodyCss=getComputedStyle(document.body);
      const paneCss=getComputedStyle(pane);
      const tabCss=getComputedStyle(tab);
      const hist=host.querySelector('.hist-scroll');
      const histCss=hist?getComputedStyle(hist):null;
      if (bodyCss.overflowY!=='hidden' && bodyCss.overflow!=='hidden') fails.push('Seite scrollt '+bodyCss.overflow);
      if (!histCss || (histCss.overflowY!=='scroll' && histCss.overflowY!=='auto')) fails.push('Historie '+(histCss&&histCss.overflowY));
      if (paneCss.overflowY==='visible') fails.push('Inhalt '+paneCss.overflowY);
      if (tabCss.cursor!=='pointer') fails.push('Reiter Hand');
      const sel=tabCss.userSelect||tabCss.webkitUserSelect;
      if (sel!=='none') fails.push('Reiter markierbar '+sel);
      const nameCss=getComputedStyle(title);
      if (nameCss.textOverflow==='ellipsis' || nameCss.whiteSpace==='nowrap' || nameCss.overflow==='hidden') fails.push('Name abgeschnitten');
    }
    host.remove();
  }catch(e){ fails.push(String(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book; view.seen=keep.seen; view.clubTab=keep.clubTab; view.opp=keep.opp;
  return fails;
}
function flowProof(){
  const fails=[];
  const bag={NO:[], SW:[], RGN:[], RGNO:[], RGW:[], RGS:[]};
  Object.keys(TEAMS).forEach(function(id){
    if (id==='t697'||hidden(TEAMS[id])||!halfOf(id)) return;
    bag[halfOf(id)].push(id);
    if (bag[regionOf(id)]) bag[regionOf(id)].push(id);
  });
  function table(ids){
    return ids.map(function(id, i){ return {id:id, pl:i+1, ppg:4-i*0.02, tg:60-i, sp:30, pkt:90-i}; });
  }
  const cases=[
    {A:2, kNO:[1,1], kSW:[1,1]},
    {A:2, kNO:[2,0], kSW:[0,2]},
    {A:0, kNO:[1,1], kSW:[4,0]},
    {A:0, kNO:[0,2], kSW:[2,2]},
    {A:4, kNO:[4,0], kSW:[1,1]},
    {A:4, kNO:[1,3], kSW:[0,2]},
    {A:3, kNO:[2,1], kSW:[0,2]},
    {A:3, kNO:[0,3], kSW:[2,0]},
    {A:1, kNO:[0,2], kSW:[3,0]},
    {A:1, kNO:[2,0], kSW:[0,3]}
  ];
  cases.forEach(function(spec){
    const Dno=Math.max(2, spec.A), Dsw=Math.max(2, 4-spec.A);
    if (spec.kNO[0]+spec.kNO[1]!==Dno||spec.kSW[0]+spec.kSW[1]!==Dsw){ fails.push('Plan '+spec.A); return; }
    const used={};
    function take(list, n){
      const out=[];
      list.forEach(function(id){ if (out.length<n && !used[id]){ used[id]=1; out.push(id); } });
      return out;
    }
    const noDown=take(bag.RGN, spec.kNO[0]).concat(take(bag.RGNO, spec.kNO[1]));
    const swDown=take(bag.RGW, spec.kSW[0]).concat(take(bag.RGS, spec.kSW[1]));
    const bl3down=take(bag.NO, spec.A).concat(take(bag.SW, 4-spec.A));
    const l4no=take(bag.NO, 18-noDown.length).concat(noDown);
    const l4sw=take(bag.SW, 18-swDown.length).concat(swDown);
    const regionSquad={
      RGN:take(bag.RGN, 16), RGNO:take(bag.RGNO, 16), RGW:take(bag.RGW, 16), RGS:take(bag.RGS, 16)
    };
    const unter=[];
    ['RGN','RGNO','RGW','RGS'].forEach(function(id){
      const half=L[id].half==='NO'?bag.NO:bag.SW;
      const teams=take(half.filter(function(tid){ return regionOf(tid)===id; }), 6);
      if (teams.length<4){ fails.push('Unterbau '+spec.A+' '+id); return; }
      unter.push({id:'U:'+id, name:'Amateurliga '+id, level:7, parent:id, teams:teams, table:table(teams)});
    });
    const rest=[];
    bag.NO.concat(bag.SW).forEach(function(id){ if (!used[id] && rest.indexOf(id)<0) rest.push(id); });
    function takeRest(n){
      const out=rest.splice(0, n);
      out.forEach(function(id){ used[id]=1; });
      return out;
    }
    const squad={
      BL:takeRest(20), BL2:takeRest(20), BL3:takeRest(16).concat(bl3down),
      L4NO:l4no, L4SW:l4sw,
      RGN:regionSquad.RGN, RGNO:regionSquad.RGNO, RGW:regionSquad.RGW, RGS:regionSquad.RGS
    };
    let short=false;
    PY.forEach(function(l){ if (!squad[l.id]||squad[l.id].length!==l.size){ fails.push('Kader '+spec.A+' '+l.id+' '+(squad[l.id]&&squad[l.id].length)); short=true; } });
    if (short) return;
    const season={tables:{}, unter:unter, leagues:{}};
    PY.forEach(function(l){ season.tables[l.id]=table(squad[l.id]); season.leagues[l.id]={teams:squad[l.id].slice(), matches:[]}; });
    const plan=transition(season);
    const seen={};
    PY.forEach(function(l){
      if (plan.next[l.id].length!==l.size) fails.push('A'+spec.A+' '+l.id+' '+plan.next[l.id].length);
      plan.next[l.id].forEach(function(id){ if (seen[id]) fails.push('doppelt A'+spec.A+' '+id); seen[id]=1; });
    });
    ['RGN','RGNO','RGW','RGS'].forEach(function(id){
      const K=arrivalsFromAbove(season, id);
      const U=promoShare(season, id);
      const expect=U+Math.max(1, K)-K;
      const got=(plan.champs[id]||[]).length;
      if (got!==expect) fails.push('Amateur A'+spec.A+' '+id+' '+got+'/'+expect);
    });
  });
  return fails;
}
function planProof(season){
  const fails=[];
  const nav=navHTML();
  ['4. Liga NO','4. Liga SW','Regionalliga N','Regionalliga O','Regionalliga W','Regionalliga S'].forEach(function(label){
    if (nav.indexOf('>'+label+'<')<0) fails.push('Kurzname '+label);
  });
  if (nav.indexOf('Regionalliga NO')>=0 || nav.indexOf('4. Bundesliga')>=0) fails.push('alte Liga');
  if (/RB Leipzig|Rasenballsport|Red Bull/i.test(nav)) fails.push('RB Navigation');
  const sample=kmBetween('t001','t002');
  if (!(sample>50 && sample<700)) fails.push('Luftlinie '+sample);
  const matches=season.leagues.BL.matches;
  const half=maxMd(matches)/2;
  const rueck=matches.filter(function(m){ return m.md===half+1; })[0];
  const hin=rueck&&matches.filter(function(m){ return m.h===rueck.a && m.a===rueck.h && m.md<=half; })[0];
  if (!rueck||!hin) fails.push('Hinspiel fehlt');
  else {
    const keepHg=hin.hg, keepAg=hin.ag, keepMd=view.md;
    hin.hg=3; hin.ag=1; view.md=rueck.md;
    const html=spieltagHTML('BL', matches);
    hin.hg=keepHg; hin.ag=keepAg; view.md=keepMd;
    if (html.indexOf('class="md-hin">3:1<')<0) fails.push('Hinspiel');
    const want=kmBetween(rueck.h, rueck.a);
    const kmText=knownKm(want)?want+' km':'–';
    if (html.indexOf('title="Luftlinie">'+kmText+'<')<0) fails.push('Luftlinie Zeile '+kmText);
    const home=html.indexOf('md-home'), crest=html.indexOf('md-crest'), score=html.indexOf('md-score');
    const tail=html.slice(Math.max(0, score));
    if (!(home>=0 && home<crest && crest<score && tail.indexOf('md-crest')>=0 && tail.indexOf('md-crest')<tail.indexOf('md-away'))) fails.push('Name Wappen Ergebnis');
    if (/RB Leipzig|Rasenballsport|Red Bull/i.test(html)) fails.push('RB Spielplan');
  }
  const keepMd=view.md;
  view.md=1;
  const hinHtml=spieltagHTML('BL', matches);
  view.md=keepMd;
  if (hinHtml.indexOf('md-hin')>=0) fails.push('Hinspiel in der Hinrunde');
  if (hinHtml.indexOf('md-km')<0) fails.push('Luftlinie Hinrunde');
  if (hinHtml.indexOf('Ersten Spieltag terminieren')>=0) fails.push('Terminieren im Spielplan');
  const keepSheet=view.sheet;
  view.sheet='all';
  const termHost=document.createElement('div');
  termHost.innerHTML=tableHTML('BL');
  view.sheet=keepSheet;
  document.body.appendChild(termHost);
  try{
    const termBtn=termHost.querySelector('.term-btn');
    const head=termHost.querySelector('.league-head');
    const panel=termHost.querySelector('.md-panel');
    const year=head&&head.querySelector('p');
    const bar=termHost.querySelector('.md-head');
    const title=bar&&bar.querySelector('h2');
    if (!termBtn) fails.push('Terminieren Knopf');
    else {
      const cs=getComputedStyle(termBtn);
      if (cs.cursor!=='pointer') fails.push('Terminieren Hand');
      const sel=cs.userSelect||cs.webkitUserSelect;
      if (sel!=='none') fails.push('Terminieren Text');
      if (cs.position!=='absolute') fails.push('Terminieren verschiebt');
      if (termBtn.getBoundingClientRect().width>240) fails.push('Terminieren Balken '+Math.round(termBtn.getBoundingClientRect().width));
      if (head&&head.contains(termBtn)) fails.push('Terminieren neben dem Jahr');
      if (panel&&panel.contains(termBtn)) fails.push('Terminieren im Kasten');
      const br=termBtn.getBoundingClientRect();
      const tr=title&&title.getBoundingClientRect();
      const kr=bar&&bar.getBoundingClientRect();
      if (kr && br.bottom>kr.top+1) fails.push('Terminieren unter der Leiste');
      if (kr && kr.top-br.bottom>6) fails.push('Terminieren zu weit');
      if (tr){
        const mid=function(r){ return (r.left+r.right)/2; };
        if (Math.abs(mid(br)-mid(tr))>2) fails.push('Terminieren nicht mittig '+Math.round(mid(br)-mid(tr)));
      }
      const top=kr?kr.top:0;
      termBtn.remove();
      const next=bar.getBoundingClientRect().top;
      if (Math.abs(next-top)>0.5) fails.push('Leiste springt');
    }
    if (!year || year.textContent!==expandSeason(season.name)) fails.push('Jahr '+((year&&year.textContent)||''));
    if (year && year.scrollWidth>year.clientWidth+1) fails.push('Jahr abgeschnitten');
  }finally{ termHost.remove(); }
  const l4=spieltagHTML('L4NO', season.leagues.L4NO.matches);
  const rg=spieltagHTML('RGNO', season.leagues.RGNO.matches);
  if (l4.indexOf('md-km')<0) fails.push('Luftlinie 4. Liga');
  if (rg.indexOf('md-km')<0 || rg.indexOf('Regionalliga Nordost')>=0) fails.push('Luftlinie Regionalliga Ost');
  const probe=document.createElement('div');
  probe.innerHTML='<button type="button" class="nav-link">4. Liga NO</button><button type="button" class="club-link"><span class="md-name">Borussia Mönchengladbach</span></button><button type="button" class="goal">+</button>';
  document.body.appendChild(probe);
  try{
    ['.nav-link','.club-link','.goal'].forEach(function(sel){
      if (getComputedStyle(probe.querySelector(sel)).cursor!=='pointer') fails.push('Klick-Hand '+sel);
    });
    const cs=getComputedStyle(probe.querySelector('.md-name'));
    if (cs.textOverflow==='ellipsis' || cs.overflowX==='hidden') fails.push('Name abgeschnitten');
  }finally{ probe.remove(); }
  return fails;
}
function layoutProof(){
  const fails=[];
  if (window.innerWidth<2030 || window.innerHeight<1100) return fails;
  const keep=location.hash;
  ['#m/BL/0','#m/BL/0/hin','#m/BL/0/heim','#m/BL/0/ewig','#m/BL/0/karte','#m/BL/0/termin','#m/L4NO/0','#m/L4SW/0','#m/RGN/0/termin','#m/RGNO/0','#m/RGW/0','#m/RGS/0'].forEach(function(hash){
    location.hash=hash;
    render();
    const doc=document.documentElement;
    if (doc.scrollWidth>window.innerWidth+2 || doc.scrollHeight>window.innerHeight+2) fails.push('Seite '+hash+' '+doc.scrollWidth+'x'+doc.scrollHeight);
    document.querySelectorAll('.nav-link,.md-name').forEach(function(el){
      const r=el.getBoundingClientRect();
      if (r.width+1<el.scrollWidth) fails.push('Name '+hash+' '+el.textContent);
      if (el.classList.contains('nav-link') && (r.right>window.innerWidth+1 || r.left<0)) fails.push('Leiste '+el.textContent);
    });
    if (/RB Leipzig|Rasenballsport|Red Bull/i.test(document.getElementById('app').innerText)) fails.push('RB '+hash);
    if (hash.indexOf('/termin')>=0){
      const panes=[].slice.call(document.querySelectorAll('.term-pane .term-scroll'));
      if (panes.length!==1) fails.push('Termin Kästen '+hash+' '+panes.length);
      const fair=document.querySelector('.term-fair .term-scroll');
      const rows=fair?[].slice.call(fair.querySelectorAll('tbody tr')):[];
      if (fair && rows.length>4 && fair.scrollHeight>fair.clientHeight+2){
        const port=fair.getBoundingClientRect();
        rows.forEach(function(row){
          const b=row.getBoundingClientRect();
          const hits=b.bottom>port.top+1 && b.top<port.bottom-1;
          if (!hits) return;
          if (b.top<port.top-1 || b.bottom>port.bottom+1) fails.push('Termin angeschnitten '+hash+' '+(row.querySelector('.term-name')||{}).textContent);
        });
        fair.scrollTop=fair.scrollHeight;
        const last=rows[rows.length-1];
        const b=last.getBoundingClientRect();
        const box=fair.getBoundingClientRect();
        if (b.top<box.top-1 || b.bottom>box.bottom+1) fails.push('Termin letzte Zeile '+hash);
        const name=last.querySelector('.term-name');
        const id=last.getAttribute('data-team');
        if (!name || !id || name.textContent!==showName(TEAMS[id].name)) fails.push('Termin letzter Name '+hash);
        if (name && name.scrollWidth>name.clientWidth+1) fails.push('Termin Name schmal '+name.textContent);
        fair.scrollTop=0;
      }
      if (panes[0]){
        const oy=getComputedStyle(panes[0]).overflowY;
        if (oy!=='auto' && oy!=='scroll') fails.push('Termin Spieltage scrollen nicht '+hash+' '+oy);
      }
    }
  });
  location.hash=keep||'#m/BL/0';
  render();
  return fails;
}
function liveMarkProof(){
  const fails=[];
  const ids=Object.keys(TEAMS).filter(function(id){ return id!=='t697' && !hidden(TEAMS[id]) && halfOf(id); });
  const byHalf={NO:[], SW:[]}, byRg={RGN:[], RGNO:[], RGW:[], RGS:[]};
  ids.forEach(function(id){
    byHalf[halfOf(id)].push(id);
    const rg=regionOf(id);
    if (byRg[rg]) byRg[rg].push(id);
  });
  if (byHalf.NO.length<20||byHalf.SW.length<20) fails.push('Hälften '+byHalf.NO.length+'/'+byHalf.SW.length);
  ['RGN','RGNO','RGW','RGS'].forEach(function(rg){ if (byRg[rg].length<18) fails.push('Kader '+rg+' '+byRg[rg].length); });
  if (fails.length) return fails;
  function take(list, n, skip){
    const seen={}, out=[];
    (skip||[]).forEach(function(id){ seen[id]=1; });
    list.forEach(function(id){ if (!seen[id] && out.length<n){ seen[id]=1; out.push(id); } });
    return out;
  }
  function ranked(list){
    const matches=[];
    for (let i=0;i<list.length;i++){
      for (let j=i+1;j<list.length;j++) matches.push({h:list[i], a:list[j], hg:1, ag:0, md:1});
    }
    return matches;
  }
  function mid(list, bottomN){
    const matches=[];
    const top=list.slice(0, list.length-bottomN);
    const bottom=list.slice(list.length-bottomN);
    top.forEach(function(id, i){
      matches.push({h:id, a:bottom[i%bottomN], hg:2, ag:0, md:1});
    });
    bottom.forEach(function(id, i){
      matches.push({h:id, a:top[i%top.length], hg:null, ag:null, md:2});
    });
    return matches;
  }
  function gap(list, bottomN){
    const top=list.slice(0, list.length-bottomN);
    const bottom=list.slice(list.length-bottomN);
    const matches=[];
    top.forEach(function(h){
      bottom.forEach(function(a){ matches.push({h:h, a:a, hg:1, ag:0, md:1}); });
    });
    if (top.length>1) matches.push({h:top[0], a:top[1], hg:null, ag:null, md:2});
    return matches;
  }
  function pack(spec){
    const season={leagues:{}, tables:{}};
    Object.keys(spec).forEach(function(lid){ season.leagues[lid]={teams:spec[lid].teams.slice(), matches:spec[lid].matches}; });
    return season;
  }
  function bl3Teams(aNO){
    const bottom=byHalf.NO.slice(0, aNO).concat(byHalf.SW.slice(0, 4-aNO));
    const rest=take(byHalf.NO, 8, bottom).concat(take(byHalf.SW, 8, bottom));
    return rest.concat(take(byHalf.NO.concat(byHalf.SW), 16-rest.length, bottom.concat(rest))).concat(bottom);
  }
  function sideTeams(a, b, k, d){
    const bottom=byRg[a].slice(0, k).concat(byRg[b].slice(0, d-k));
    const need=L.L4NO.size-bottom.length;
    const left=Math.ceil(need/2);
    const rest=take(byRg[a], left, bottom).concat(take(byRg[b], need-left, bottom));
    return rest.concat(take(byRg[a].concat(byRg[b]), need-rest.length, bottom.concat(rest))).concat(bottom);
  }
  function assertDown(season, lid, d, open, tag){
    const n=L[lid].size, floor=L[lid].down||0, solid=open?floor:d, reach=Math.max(d, floor);
    for (let p=1;p<=n;p++){
      const z=zone(lid, p, n, season);
      let want='';
      if (p>n-solid) want='ab';
      else if (p>n-reach) want='ab-extra';
      if ((want||z==='ab'||z==='ab-extra') && z!==want) fails.push(tag+' '+lid+' P'+p+' '+z+'/'+want);
    }
  }
  function assertPromo(season, lid, ups, open, tag){
    const n=L[lid].size, solid=open?Math.min(L[lid].up||0, ups):ups, reach=Math.max(solid, ups);
    for (let p=1;p<=reach;p++){
      const want=p<=solid?'auf':'auf-extra';
      const z=zone(lid, p, n, season);
      if (z!==want) fails.push(tag+' '+lid+' P'+p+' '+z+'/'+want);
    }
    if (reach<n){
      const z=zone(lid, reach+1, n, season);
      if (z==='auf'||z==='auf-extra') fails.push(tag+' weit '+lid+' '+(reach+1)+' '+z);
    }
  }
  function assertL4Up(season, lid, tag){
    const n=L[lid].size;
    if (zone(lid,1,n,season)!=='auf'||zone(lid,2,n,season)!=='auf') fails.push(tag+' fest '+lid);
    if (zone(lid,3,n,season)==='auf'||zone(lid,3,n,season)==='auf-extra') fails.push(tag+' dritter '+lid);
  }
  const real=cur();
  if (zone('BL3',1,20,real)!=='auf'||zone('BL3',3,20,real)!=='auf'||zone('BL3',4,20,real)!=='') fails.push('BL3 Aufstieg');
  if (zone('BL3',17,20,real)!=='ab'||zone('BL3',20,20,real)!=='ab'||zone('BL3',16,20,real)!=='') fails.push('BL3 Abstieg');
  ['L4NO','L4SW'].forEach(function(lid){ assertL4Up(real, lid, 'Start'); assertDown(real, lid, downNow(real, lid), !leagueDone(real, L[lid].upTo), 'Start'); });
  ['RGN','RGNO','RGW','RGS'].forEach(function(lid){
    assertPromo(real, lid, promoNow(real, lid), !leagueDone(real, 'BL3'), 'Start');
    assertDown(real, lid, downNow(real, lid), !leagueDone(real, L[lid].upTo), 'Start');
  });
  for (let a=0;a<=4;a++){
    const teams=bl3Teams(a);
    ['Mitte','Ende'].forEach(function(mode){
      const open=mode==='Mitte';
      const season=pack({
        BL3:{teams:teams, matches:open?mid(teams, 4):ranked(teams)},
        L4NO:{teams:take(byRg.RGN.concat(byRg.RGNO), 18), matches:[]},
        L4SW:{teams:take(byRg.RGW.concat(byRg.RGS), 18), matches:[]}
      });
      const tag='BL3 '+mode+' '+a+':'+(4-a);
      if (leagueDone(season, 'BL3')===open) fails.push(tag+' Stand');
      if (arrivalsNow(season, 'L4NO')!==a) fails.push(tag+' NO '+arrivalsNow(season, 'L4NO'));
      if (arrivalsNow(season, 'L4SW')!==4-a) fails.push(tag+' SW '+arrivalsNow(season, 'L4SW'));
      assertDown(season, 'L4NO', Math.max(2, a), open, tag);
      assertDown(season, 'L4SW', Math.max(2, 4-a), open, tag);
      assertL4Up(season, 'L4NO', tag);
      assertL4Up(season, 'L4SW', tag);
    });
  }
  for (let k=0;k<=4;k++){
    const bl3=bl3Teams(4);
    const l4=sideTeams('RGN', 'RGNO', k, 4);
    ['Mitte','Ende'].forEach(function(mode){
      const open=mode==='Mitte';
      const season=pack({
        BL3:{teams:bl3, matches:ranked(bl3)},
        L4NO:{teams:l4, matches:open?mid(l4, 4):ranked(l4)},
        RGN:{teams:take(byRg.RGN, 16), matches:[]},
        RGNO:{teams:take(byRg.RGNO, 16), matches:[]}
      });
      const tag='Ost '+mode+' '+k+':'+(4-k);
      if (arrivalsNow(season, 'RGN')!==k) fails.push(tag+' K '+arrivalsNow(season, 'RGN'));
      if (arrivalsNow(season, 'RGNO')!==4-k) fails.push(tag+' K Ost '+arrivalsNow(season, 'RGNO'));
      assertDown(season, 'RGN', Math.max(1, k), open, tag);
      assertDown(season, 'RGNO', Math.max(1, 4-k), open, tag);
      if (promoNow(season, 'RGN')!==1||promoNow(season, 'RGNO')!==1) fails.push(tag+' Quote');
      assertPromo(season, 'RGN', 1, false, tag);
      assertPromo(season, 'RGNO', 1, false, tag);
    });
  }
  function together(bl3Open, l4Open, tag){
    const bl3=bl3Teams(0);
    const l4=sideTeams('RGN', 'RGNO', 2, 2);
    const season=pack({
      BL3:{teams:bl3, matches:bl3Open?mid(bl3, 4):ranked(bl3)},
      L4NO:{teams:l4, matches:l4Open?mid(l4, 2):ranked(l4)},
      RGN:{teams:take(byRg.RGN, 16), matches:[]},
      RGNO:{teams:take(byRg.RGNO, 16), matches:[]}
    });
    if (arrivalsNow(season, 'L4NO')!==0||arrivalsNow(season, 'RGN')!==2||arrivalsNow(season, 'RGNO')!==0) fails.push(tag+' Zugang');
    if (promoNow(season, 'RGN')!==2||promoNow(season, 'RGNO')!==2) fails.push(tag+' Quote '+promoNow(season, 'RGN')+'/'+promoNow(season, 'RGNO'));
    assertPromo(season, 'RGN', 2, bl3Open, tag);
    assertPromo(season, 'RGNO', 2, bl3Open, tag);
    assertDown(season, 'RGN', 2, l4Open, tag);
    assertDown(season, 'RGNO', 1, l4Open, tag);
  }
  together(true, true, 'beide offen');
  together(false, true, 'nur BL3 fertig');
  together(true, false, 'nur L4 fertig');
  together(false, false, 'beide fertig');
  (function(){
    const bl3=bl3Teams(1);
    const l4=sideTeams('RGW', 'RGS', 3, 3);
    const rgn=take(byRg.RGN, 16), rgno=take(byRg.RGNO, 16);
    const tied=pack({
      BL3:{teams:bl3, matches:mid(bl3, 4)},
      L4NO:{teams:take(byRg.RGN.concat(byRg.RGNO), 18), matches:[]},
      RGN:{teams:rgn, matches:[]},
      RGNO:{teams:rgno, matches:[]}
    });
    if (promoNow(tied, 'RGN')!==1||promoNow(tied, 'RGNO')!==1) fails.push('Gleichstand '+promoNow(tied, 'RGN')+'/'+promoNow(tied, 'RGNO'));
    if (zone('RGN', 1, 16, tied)!=='auf'||zone('RGNO', 1, 16, tied)!=='auf') fails.push('Gleichstand Meister');
    if (zone('RGN', 2, 16, tied)!=='rel-open'||zone('RGNO', 2, 16, tied)!=='rel-open') fails.push('Gleichstand Relegation '+zone('RGN', 2, 16, tied)+'/'+zone('RGNO', 2, 16, tied));
    const flipped=pack({
      BL3:{teams:bl3, matches:mid(bl3, 4)},
      L4NO:{teams:take(byRg.RGN.concat(byRg.RGNO), 18), matches:[]},
      RGN:{teams:rgn, matches:[]},
      RGNO:{teams:rgno, matches:ranked(rgno)}
    });
    if (promoNow(flipped, 'RGNO')!==1||promoNow(flipped, 'RGN')!==1) fails.push('Ost besser '+promoNow(flipped, 'RGN')+'/'+promoNow(flipped, 'RGNO'));
    if (zone('RGNO', 2, 16, flipped)!=='rel-open'||zone('RGN', 2, 16, flipped)!=='rel-open') fails.push('Ost Relegation');
    const west=pack({
      BL3:{teams:bl3, matches:mid(bl3, 4)},
      L4SW:{teams:l4, matches:mid(l4, 3)},
      RGW:{teams:take(byRg.RGW, 16), matches:[]},
      RGS:{teams:take(byRg.RGS, 16), matches:[]}
    });
    if (arrivalsNow(west, 'L4SW')!==3||arrivalsNow(west, 'RGW')!==3||arrivalsNow(west, 'RGS')!==0) fails.push('West Zugang '+arrivalsNow(west, 'L4SW')+'/'+arrivalsNow(west, 'RGW')+'/'+arrivalsNow(west, 'RGS'));
    assertDown(west, 'L4SW', 3, true, 'Südwest');
    assertDown(west, 'RGW', 3, true, 'Südwest');
    assertDown(west, 'RGS', 1, true, 'Südwest');
    if (promoNow(west, 'RGW')!==1||promoNow(west, 'RGS')!==1) fails.push('West Quote');
    assertPromo(west, 'RGW', 1, true, 'Südwest');
    assertPromo(west, 'RGS', 1, true, 'Südwest');
  })();
  (function(){
    const openTeams=bl3Teams(4);
    const open=pack({
      BL3:{teams:openTeams, matches:mid(openTeams, 4)},
      L4NO:{teams:take(byRg.RGN.concat(byRg.RGNO), 18), matches:[]},
      L4SW:{teams:take(byRg.RGW.concat(byRg.RGS), 18), matches:[]}
    });
    if (leagueDone(open, 'BL3')) fails.push('offen fertig');
    if (arrivalsNow(open, 'L4NO')!==4) fails.push('offen A '+arrivalsNow(open, 'L4NO'));
    if (zone('L4NO', 15, 18, open)!=='ab-extra'||zone('L4NO', 16, 18, open)!=='ab-extra') fails.push('offen hell '+zone('L4NO', 15, 18, open)+'/'+zone('L4NO', 16, 18, open));
    if (zone('L4NO', 17, 18, open)!=='ab'||zone('L4NO', 18, 18, open)!=='ab') fails.push('offen fest');
    const fixedTeams=bl3Teams(0);
    const l4=sideTeams('RGN', 'RGNO', 2, 2);
    const fixed=pack({
      BL3:{teams:fixedTeams, matches:gap(fixedTeams, 4)},
      L4NO:{teams:l4, matches:gap(l4, 2)},
      L4SW:{teams:take(byRg.RGW.concat(byRg.RGS), 18), matches:[]},
      RGN:{teams:take(byRg.RGN, 16), matches:[]},
      RGNO:{teams:take(byRg.RGNO, 16), matches:[]}
    });
    if (leagueDone(fixed, 'BL3')||leagueDone(fixed, 'L4NO')) fails.push('fest schon zu');
    if (arrivalsNow(fixed, 'L4SW')!==4||arrivalsNow(fixed, 'L4NO')!==0) fails.push('fest A '+arrivalsNow(fixed, 'L4SW')+'/'+arrivalsNow(fixed, 'L4NO'));
    if (zone('L4SW', 15, 18, fixed)!=='ab'||zone('L4SW', 16, 18, fixed)!=='ab'||zone('L4SW', 17, 18, fixed)!=='ab') fails.push('fest Südwest '+zone('L4SW', 15, 18, fixed)+'/'+zone('L4SW', 16, 18, fixed));
    if (zone('L4NO', 17, 18, fixed)!=='ab'||zone('L4NO', 16, 18, fixed)!=='') fails.push('fest Nordost ohne Zusatz');
    if (arrivalsNow(fixed, 'RGN')!==2) fails.push('fest K '+arrivalsNow(fixed, 'RGN'));
    if (zone('RGN', 2, 16, fixed)!=='auf'||zone('RGN', 1, 16, fixed)!=='auf') fails.push('fest Aufstieg '+zone('RGN', 1, 16, fixed)+'/'+zone('RGN', 2, 16, fixed));
    if (zone('RGN', 15, 16, fixed)!=='ab'||zone('RGN', 16, 16, fixed)!=='ab') fails.push('fest Abstieg '+zone('RGN', 15, 16, fixed)+'/'+zone('RGN', 16, 16, fixed));
    if (zone('RGNO', 2, 16, fixed)!=='auf') fails.push('fest Ost '+zone('RGNO', 2, 16, fixed));
    if (zone('RGNO', 15, 16, fixed)==='ab'||zone('RGNO', 15, 16, fixed)==='ab-extra') fails.push('fest Ost zu weit');
  })();
  return fails;
}
function relegationProof(){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view, seen:view.seen, mode:view.mode, sub:view.sub, sheet:view.sheet};
  try{
    const ids=Object.keys(TEAMS).filter(function(id){ return !hidden(TEAMS[id]) && halfOf(id); });
    const no=ids.filter(function(id){ return halfOf(id)==='NO'; });
    const sw=ids.filter(function(id){ return halfOf(id)==='SW'; });
    const byRg={RGN:[], RGNO:[]};
    ids.forEach(function(id){ const rg=regionOf(id); if (byRg[rg]) byRg[rg].push(id); });
    function take(list, n, skip){
      const seen={};
      (skip||[]).forEach(function(id){ seen[id]=1; });
      const out=[];
      list.forEach(function(id){ if (!seen[id] && out.length<n){ seen[id]=1; out.push(id); } });
      return out;
    }
    function table(list){
      return list.map(function(id, i){ return {id:id, pl:i+1, ppg:3-i*0.01, tg:40-i, sp:30, pkt:90-i}; });
    }
    if (byRg.RGN.length<16||byRg.RGNO.length<16||no.length<20||sw.length<20){ fails.push('Kader Relegation'); return fails; }
    const noDown=take(no, 1), swDown=take(sw, 3);
    const bl3=take(no.concat(sw), 16, noDown.concat(swDown)).concat(noDown, swDown);
    const rgn=take(byRg.RGN, 16), rgno=take(byRg.RGNO, 16);
    const rgnTable=table(rgn), rgnoTable=table(rgno);
    rgnTable[1].ppg=1; rgnTable[1].tg=10;
    rgnoTable[1].ppg=2.5; rgnoTable[1].tg=50;
    const worse=rgnTable[1].id, better=rgnoTable[1].id;
    const tie=blankTie(worse, better);
    tie.legs[0].hg=2; tie.legs[0].ag=0; tie.legs[1].hg=0; tie.legs[1].ag=0;
    tieNormalize(tie);
    if (tie.winner!==worse || tiePhase(tie)!=='agg') fails.push('ungerade Tor '+tie.winner);
    const odd={name:'2090/91', status:'done', relegation:{L4NO:tie, L4SW:null}, unter:[], leagues:{}, tables:{
      BL3:table(bl3), RGN:rgnTable, RGNO:rgnoTable, L4NO:table(take(no, 18)), L4SW:table(take(sw, 18))
    }};
    if (parentNeed(odd, 'L4NO', false)!==3) fails.push('ungerade Zahl '+parentNeed(odd, 'L4NO', false));
    const plan=transition(odd);
    const tagged=plan.moves.filter(function(m){ return m.relegation && m.to==='L4NO'; });
    if (tagged.length!==1 || tagged[0].id!==worse || tagged[0].pl!==2) fails.push('ungerade Sieger '+(tagged[0]&&tagged[0].id));
    if (plan.moves.some(function(m){ return m.id===better && m.type==='auf'; })) fails.push('besserer Zweiter direkt');
    if (!plan.moves.some(function(m){ return m.id===rgnTable[0].id && m.type==='auf' && !m.relegation; })) fails.push('Meister Nord');
    if (!plan.moves.some(function(m){ return m.id===rgnoTable[0].id && m.type==='auf' && !m.relegation; })) fails.push('Meister Ost');
    if (promoShare(odd, 'RGN')!==2 || promoShare(odd, 'RGNO')!==1) fails.push('ungerade Anteil '+promoShare(odd, 'RGN')+'/'+promoShare(odd, 'RGNO'));
    const swFour=take(sw, 4);
    const bl3even=take(no, 16).concat(swFour);
    const even={name:'2090/91', status:'done', relegation:{}, unter:[], leagues:{}, tables:{
      BL3:table(bl3even), RGN:table(rgn), RGNO:table(rgno)
    }};
    if (parentNeed(even, 'L4NO', false)!==4) fails.push('gerade Zahl '+parentNeed(even, 'L4NO', false));
    const evenPlan=transition(even);
    if (evenPlan.moves.some(function(m){ return m.relegation; })) fails.push('gerade Relegation');
    ['RGN','RGNO'].forEach(function(id){
      const up=evenPlan.moves.filter(function(m){ return m.type==='auf' && m.from===id; });
      if (up.length!==2) fails.push('gerade Auf '+id+' '+up.length);
    });
    if (relegationPending(even)) fails.push('gerade offen');
    const offKind=decisionKind({played:true, level:false, nv:false, ph:null, pa:null});
    const onKind=decisionKind({played:true, level:false, nv:true, ph:null, pa:null});
    const ieKind=decisionKind({played:true, level:true, nv:false, ph:null, pa:null});
    const penKind=decisionKind({played:true, level:true, nv:false, ph:5, pa:4});
    if (offKind.label!=='n.V.' || offKind.kind!=='nv-off' || offKind.on) fails.push('n.V. aus');
    if (onKind.label!=='n.V.' || onKind.kind!=='nv-on' || !onKind.on) fails.push('n.V. an');
    if (ieKind.label!=='i.E.' || ieKind.kind!=='ie') fails.push('i.E. Label');
    if (penKind.label!=='5:4' || penKind.kind!=='pen') fails.push('5:4 Label');
    const nv=blankTie(worse, better);
    nv.legs[0].hg=1; nv.legs[0].ag=0; nv.legs[1].hg=0; nv.legs[1].ag=0;
    nv.nv=true;
    tieNormalize(nv);
    if (tiePhase(nv)!=='nv' || nv.winner!==worse) fails.push('n.V. Sieger '+nv.winner);
    const offHtml=decisionHTML({key:'L4NO', live:true, played:true, level:false, nv:false});
    const onHtml=decisionHTML({key:'L4NO', live:true, played:true, level:false, nv:true});
    if (offHtml.indexOf('is-off')<0 || offHtml.indexOf('>n.V.<')<0 || onHtml.indexOf('is-on')<0) fails.push('n.V. Zustand');
    const ieHtml=decisionHTML({key:'L4NO', live:true, played:true, level:true, nv:false, ph:null, pa:null, open:true, homeName:'Heim', awayName:'Gast'});
    if (ieHtml.indexOf('>i.E.<')<0 || ieHtml.indexOf('n.V.')>=0 || ieHtml.indexOf('ko-dialog')<0 || ieHtml.indexOf('Abbrechen')<0) fails.push('i.E. Fenster');
    if ((ieHtml.match(/class="goal"/g)||[]).length!==4) fails.push('Elfmeter Knöpfe');
    if (penStep('', 1)!==1 || penStep('0', -1)!==0 || penStep('3', -1)!==2 || penStep('5', 1)!==6 || penStep('99', 1)!==99) fails.push('Elfmeter Schritt');
    const scored=decisionHTML({key:'L4NO', live:true, played:true, level:true, ph:5, pa:4});
    if (scored.indexOf('>5:4<')<0 || scored.indexOf('i.E.')>=0) fails.push('5:4 Anzeige');
    const draw=blankTie(worse, better);
    draw.legs[0].hg=0; draw.legs[0].ag=0; draw.legs[1].hg=0; draw.legs[1].ag=0;
    if (decisionApply(draw, '4', '4') || decisionApply(draw, '', '') || draw.ph!=null) fails.push('Elfmetergleichstand');
    if (!decisionApply(draw, '5', '4') || draw.winner!==draw.legs[1].h || draw.ph!==5 || draw.pa!==4) fails.push('Elfmeter 5:4');
    draw.legs[1].hg=1;
    tieNormalize(draw);
    if (draw.ph!=null || draw.pa!=null || decisionKind({played:true, level:false, nv:draw.nv, ph:draw.ph, pa:draw.pa}).label!=='n.V.') fails.push('Elfmeter gelöscht');
    const row=relRowHTML(tie, 1, 'L4NO', true);
    const home=showName(TEAMS[better].name), away=showName(TEAMS[worse].name);
    const iHome=row.indexOf(home), iCrest=row.indexOf('md-crest'), iScore=row.indexOf('md-score');
    if (!(iHome>=0 && iHome<iCrest && iCrest<iScore)) fails.push('Name Wappen Ergebnis');
    if (row.indexOf('md-hin')>=0) fails.push('Hinspiel über Rückspiel');
    const legacy=loadSeason(JSON.parse(JSON.stringify(odd)));
    delete legacy.relegation;
    const loaded=loadSeason(legacy);
    if (Object.prototype.hasOwnProperty.call(loaded, 'relegation')) fails.push('Altbestand Feld');
    const old=transition(loaded);
    if (!old.moves.some(function(m){ return m.id===better && m.type==='auf' && m.from==='RGNO'; })) fails.push('Altbestand Vergleich');
    if (old.moves.some(function(m){ return m.id===worse && m.type==='auf' && m.from==='RGN'; })) fails.push('Altbestand schwächer');
    if (old.moves.some(function(m){ return m.relegation; })) fails.push('Altbestand Flagge');
    const blocked=loadSeason(odd);
    blocked.relegation={}; blocked.status='done';
    S.seasons=[blocked]; S.view=0; view.seen=null;
    applyTransition();
    if (S.seasons.length!==1) fails.push('Saison vor Entscheidung');
    (function(){
      const noTen=take(no, 10), swTen=take(sw, 10);
      const squad=noTen.concat(swTen);
      const oneMs=[];
      for (let i=0;i<10;i++) oneMs.push({h:squad[i], a:squad[i+10], hg:1, ag:0, md:1});
      squad.forEach(function(id, i){ oneMs.push({h:id, a:squad[(i+1)%20], hg:null, ag:null, md:2}); });
      const one={relegation:{}, leagues:{
        BL3:{teams:squad, matches:oneMs},
        L4NO:{teams:[], matches:[]},
        RGN:{teams:rgn, matches:[]},
        RGNO:{teams:rgno, matches:[]}
      }, tables:{}};
      const early=playoffMark(one, 'RGN');
      if (early.solid) fails.push('ein Spieltag fest');
      if (early.rank && zone('RGN', 2, 16, one)==='rel') fails.push('ein Spieltag satt');
      if (arrivalsNow(one, 'L4NO')===1 && zone('RGN', 2, 16, one)!=='rel-open') fails.push('ein Spieltag hell');
      const noOne=take(no, 1), swThree=take(sw, 3, noOne);
      const rest=take(no.concat(sw), 16, noOne.concat(swThree));
      const list=rest.concat(noOne, swThree);
      const top=list.slice(0, 16), bottom=list.slice(16);
      const openMs=[];
      top.forEach(function(id, i){ openMs.push({h:id, a:bottom[i%4], hg:2, ag:0, md:1}); });
      bottom.forEach(function(id){ openMs.push({h:id, a:top[0], hg:null, ag:null, md:2}); });
      const openSeason={relegation:{}, leagues:{BL3:{teams:list, matches:openMs}, L4NO:{teams:[], matches:[]}, RGN:{teams:rgn, matches:[]}, RGNO:{teams:rgno, matches:[]}}, tables:{}};
      if (arrivalsNow(openSeason, 'L4NO')!==1) fails.push('offen A '+arrivalsNow(openSeason, 'L4NO'));
      if (playoffMark(openSeason, 'RGN').solid || zone('RGN', 2, 16, openSeason)!=='rel-open') fails.push('offen hell '+zone('RGN', 2, 16, openSeason));
      const gap=[];
      top.forEach(function(h){ bottom.forEach(function(a){ gap.push({h:h, a:a, hg:1, ag:0, md:1}); }); });
      gap.push({h:top[0], a:top[1], hg:null, ag:null, md:2});
      const fixedSeason={relegation:{}, leagues:{BL3:{teams:list, matches:gap}, L4NO:{teams:[], matches:[]}, RGN:{teams:rgn, matches:[]}, RGNO:{teams:rgno, matches:[]}}, tables:{}};
      if (!playoffMark(fixedSeason, 'RGN').solid || zone('RGN', 2, 16, fixedSeason)!=='rel') fails.push('fest satt '+zone('RGN', 2, 16, fixedSeason));
    })();
    const probe=document.createElement('div');
    probe.innerHTML=offHtml+onHtml+ieHtml;
    document.body.appendChild(probe);
    try{
      const off=probe.querySelector('.is-off');
      const on=probe.querySelector('.is-on');
      if (!off || !on) fails.push('n.V. Klassen');
      else {
        const a=getComputedStyle(off), b=getComputedStyle(on);
        if (a.cursor!=='pointer' || b.cursor!=='pointer') fails.push('n.V. Hand');
        const asel=a.userSelect||a.webkitUserSelect, bsel=b.userSelect||b.webkitUserSelect;
        if (asel!=='none' || bsel!=='none') fails.push('n.V. Text');
        if (a.color===b.color && a.fontWeight===b.fontWeight && a.backgroundColor===b.backgroundColor) fails.push('n.V. gleich');
      }
      const bump=probe.querySelector('.ko-dialog .goal');
      if (!bump) fails.push('Elfmeter Knopf');
      else {
        const g=getComputedStyle(bump);
        if (g.cursor!=='pointer') fails.push('Elfmeter Hand');
        const gsel=g.userSelect||g.webkitUserSelect;
        if (gsel!=='none') fails.push('Elfmeter Text '+gsel);
      }
    }finally{ probe.remove(); }
  }catch(e){ fails.push('Relegation '+(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; view.seen=keep.seen; view.mode=keep.mode; view.sub=keep.sub; view.sheet=keep.sheet;
  return fails;
}
function recordTieProof(){
  const fails=[];
  function row(season, md, hg, ag, extra){
    const y=yearOf(season)||0;
    return Object.assign({season:season, md:md, h:'t001', a:'t002', hg:hg, ag:ag, league:true, round:'', src:'rechner', order:y*100000+(md||0)}, extra||{});
  }
  let best=pickMatchRecord([row('2091/92', 2, 5, 0), row('2090/91', 1, 6, 1)], 't001', 'win');
  if (!best || best.hg!==6 || best.ag!==1) fails.push('6:1 vor 5:0');
  best=pickMatchRecord([row('2090/91', 1, 6, 0), row('2091/92', 4, 5, 0)], 't001', 'win');
  if (!best || best.hg!==6) fails.push('6:0 vor 5:0');
  best=pickMatchRecord([row('2092/93', 1, 4, 0), row('2090/91', 3, 4, 0), row('2090/91', 8, 4, 0)], 't001', 'win');
  if (!best || best.season!=='2090/91' || best.md!==3) fails.push('frühester Sieg');
  best=pickMatchRecord([row('2091/92', 1, 0, 5), row('2090/91', 2, 1, 6)], 't001', 'loss');
  if (!best || best.hg!==1 || best.ag!==6) fails.push('Niederlage 1:6 vor 0:5');
  best=pickMatchRecord([row('2092/93', 1, 0, 4), row('2090/91', 4, 0, 4)], 't001', 'loss');
  if (!best || best.season!=='2090/91') fails.push('früheste Niederlage');
  best=pickMatchRecord([row('2091/92', 1, 4, 4), row('2090/91', 2, 5, 3)], 't001', 'goals');
  if (!best || best.hg!==5 || best.ag!==3) fails.push('5:3 vor 4:4');
  best=pickMatchRecord([row('2092/93', 5, 3, 3), row('2090/91', 9, 3, 3)], 't001', 'goals');
  if (!best || best.season!=='2090/91' || best.md!==9) fails.push('frühestes Torfest');
  const cup=row('2090/91', 3, 9, 0, {league:false, round:'Achtelfinale', comp:'DFB-Pokal', order:2090*100000+503});
  const old=row('1971/72', 1, 5, 0, {league:false, round:'Finale', src:'echt', order:1971*100000+900});
  best=pickMatchRecord([old, cup], 't001', 'win');
  if (!best || best.src!=='rechner' || best.round!=='Achtelfinale') fails.push('Rechner schlägt echt');
  const phrase=clubMatchPhrase(best);
  const home=showName(TEAMS.t001.name), away=showName(TEAMS.t002.name);
  if (phrase.indexOf('2090/2091, DFB-Pokal, Achtelfinale:')<0 || phrase.indexOf('>9:0<')<0) fails.push('Runde');
  if (!(phrase.indexOf(home)>=0 && phrase.indexOf(home)<phrase.indexOf('>9:0<') && phrase.indexOf(away)>phrase.indexOf('>9:0<'))) fails.push('Heim links');
  best=pickMatchRecord([cup, old], 't001', 'win');
  if (!best || best.hg!==9) fails.push('Rang vor Herkunft');
  const earlyCup=row('1971/72', 1, 9, 0, {league:false, round:'Finale', src:'echt', order:1971*100000+900});
  best=pickMatchRecord([cup, earlyCup], 't001', 'win');
  if (!best || best.src!=='echt') fails.push('Gleichstand früheres echtes Spiel');
  const keep={seasons:S.seasons, view:S.view, seen:view.seen, opp:view.opp};
  try{
    S.seasons=[{name:'2090/91', status:'done', leagues:{BL:{teams:['t001','t002'], matches:[
      {h:'t001', a:'t002', hg:1, ag:0, md:1}
    ]}}, unter:[], cups:{dfb:{rounds:[{name:'Finale', played:[{h:'t002', a:'t001', hg:3, ag:1}]}]}, land:{}}, relegation:{L4NO:{legs:[
      {h:'t002', a:'t001', hg:1, ag:2},
      {h:'t001', a:'t002', hg:0, ag:0}
    ], winner:'t001'}}, tables:{}}];
    S.view=0;
    view.seen=null;
    const all=clubNotableMatches('t001');
    if (!all.some(function(m){ return m.src==='rechner' && m.league; })) fails.push('Rechner-Liga fehlt');
    if (!all.some(function(m){ return m.src==='rechner' && m.round==='Finale'; })) fails.push('Rechner-Pokal fehlt');
    if (!all.some(function(m){ return m.src==='echt' && m.comp==='DFB-Pokal'; })) fails.push('echtes Endspiel fehlt');
    const rel=all.filter(function(m){ return m.comp==='Relegation'; });
    if (rel.length!==2 || rel[0].round!=='Hinspiel' || rel[1].round!=='Rückspiel') fails.push('Relegation '+rel.map(function(m){ return m.round; }).join('/'));
    const relPhrase=clubMatchPhrase(rel[0]||{});
    if (relPhrase.indexOf('2090/2091, Relegation, Hinspiel:')<0) fails.push('Relegation Name');
    const html=clubRecordsHTML('t001');
    ['Höchster Sieg','Höchste Niederlage','Torreichstes Spiel'].forEach(function(label){
      const block=(html.split(label)[1]||'').split('rec-label')[0];
      if ((block.match(/rec-phrase/g)||[]).length!==1) fails.push('ein '+label);
    });
    const awayWin=clubMatchPhrase({season:'2094/95', league:true, md:2, h:'t002', a:'t001', hg:0, ag:2, src:'rechner'});
    if (awayWin.indexOf(away)<0 || awayWin.indexOf(away)>awayWin.indexOf('>0:2<') || awayWin.indexOf(home)<awayWin.indexOf('>0:2<')) fails.push('Auswärtssieg Heim links');
  }catch(e){ fails.push('Rekorde '+String(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; view.seen=keep.seen; view.opp=keep.opp;
  return fails;
}
function resetProof(){
  const fails=[];
  const btn=document.getElementById('resetBtn');
  const sim=document.getElementById('simBtn');
  if (!btn || btn.textContent!=='Reset') fails.push('Reset Knopf');
  else {
    const css=getComputedStyle(btn);
    if (css.cursor!=='pointer') fails.push('Reset Hand');
    const sel=css.userSelect||css.webkitUserSelect;
    if (sel!=='none') fails.push('Reset markierbar '+sel);
  }
  if (!sim || !btn || sim.nextElementSibling!==btn) fails.push('Reset daneben');
  const keep={seasons:S.seasons, view:S.view, book:S.book, seen:view.seen, hash:location.hash, mode:view.mode, sub:view.sub, sheet:view.sheet, club:view.club, opp:view.opp};
  try{
    S.seasons=[{name:'2090/91', status:'done', leagues:{BL:{teams:['t001'], matches:[]}}, unter:[], cups:{}, tables:{}}];
    S.view=0;
    S.book={folded:{'2090/91':1}, clubs:{t001:{comps:{}}}};
    view.seen=0;
    btn.click();
    const text=(document.getElementById('standText')||{}).textContent||'';
    const box=document.getElementById('standDialog');
    if (!box || box.hidden) fails.push('Reset Dialog');
    if (text.indexOf('Export')<0 || text.indexOf('nicht rückgängig')<0) fails.push('Reset Hinweis');
    importPending={kind:'offen'};
    document.getElementById('standNo').click();
    if (!S.seasons.length || S.seasons[0].name!=='2090/91') fails.push('Reset Abbruch');
    if (importPending) fails.push('Reset Abbruch Import');
    if (!box.hidden) fails.push('Dialog bleibt');
    btn.click();
    document.getElementById('standYes').click();
    if (S.seasons.length!==1 || S.seasons[0].name!=='2026/27' || S.seasons[0].status!=='running') fails.push('Reset Saison '+(S.seasons[0]&&S.seasons[0].name));
    if (playedMatches((S.seasons[0].leagues.BL||{}).matches||[]).length) fails.push('Reset schon gespielt');
    if (S.book && ((S.book.clubs && Object.keys(S.book.clubs).length) || (S.book.folded && Object.keys(S.book.folded).length))) fails.push('Reset Buch');
    PY.forEach(function(l){
      const got=(S.seasons[0].leagues[l.id].teams||[]).join();
      if (got!==bootLeague[l.id]){
        const a=got.split(','), b=bootLeague[l.id].split(',');
        const gone=b.filter(function(id){ return a.indexOf(id)<0; }).slice(0, 3).join('/');
        const extra=a.filter(function(id){ return b.indexOf(id)<0; }).slice(0, 3).join('/');
        fails.push('Reset Kader '+l.id+(gone||extra?(' fehlt '+gone+' extra '+extra):' Reihenfolge'));
      }
    });
    const unterNow=(S.seasons[0].unter||[]).map(function(u){ return u.id+'='+(u.teams||[]).join(','); }).sort().join('|');
    if (unterNow!==bootUnter) fails.push('Reset Unterbau');
    const fresh=exportStand();
    if (validStand(fresh) || fresh.seasons.length!==1 || fresh.seasons[0].name!=='2026/27') fails.push('Reset Export '+(validStand(fresh)||fresh.seasons.length));
    const planted=JSON.parse(JSON.stringify(fresh));
    const extra=JSON.parse(JSON.stringify(planted.seasons[0]));
    extra.name='2027/28';
    extra.status='done';
    planted.seasons.push(extra);
    planted.view=1;
    adoptStand(planted, true);
    if (S.seasons.length!==2 || S.seasons[1].name!=='2027/28') fails.push('Import nach Reset');
    const back=exportStand();
    if (validStand(back) || back.seasons.length!==2) fails.push('Export nach Import');
    resetToFirst();
    if (S.seasons.length!==1 || S.seasons[0].name!=='2026/27' || S.seasons[0].status!=='running') fails.push('zweiter Reset');
  }catch(e){ fails.push('Reset '+String(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book; view.seen=keep.seen;
  view.mode=keep.mode; view.sub=keep.sub; view.sheet=keep.sheet; view.club=keep.club; view.opp=keep.opp;
  pubCache=[];
  publishAnsehen();
  closeDialog();
  dialogMode='';
  importPending=null;
  if (location.hash!==keep.hash) location.hash=keep.hash;
  else render();
  return fails;
}
function penaltyStatProof(){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view, seen:view.seen, opp:view.opp, book:S.book};
  S.seasons=[{
    name:'2094/95', status:'done',
    leagues:{BL:{teams:['t001','t002'], matches:[
      {h:'t001', a:'t002', hg:1, ag:1, md:1}
    ]}},
    unter:[],
    cups:{dfb:{winner:'t001', rounds:[{name:'1. Runde', played:[{h:'t001', a:'t002', hg:1, ag:1, ph:5, pa:4, winner:'t001'}]}]}, land:{}},
    relegation:{L4NO:{
      home:'t001', away:'t002',
      legs:[{h:'t001', a:'t002', hg:0, ag:0},{h:'t002', a:'t001', hg:1, ag:1}],
      nv:true, ph:4, pa:2, winner:'t002'
    }},
    tables:{BL:[
      {id:'t001', pl:1, sp:1, s:0, u:1, n:0, tg:1, gt:1, pkt:1},
      {id:'t002', pl:2, sp:1, s:0, u:1, n:0, tg:1, gt:1, pkt:1}
    ]}
  }];
  S.view=0; view.seen=null; S.book={folded:{}, clubs:{}};
  try{
    const table=tableOf(['t001','t002'], S.seasons[0].leagues.BL.matches);
    const home=table.filter(function(r){ return r.id==='t001'; })[0];
    if (!home || home.s!==0 || home.u!==1 || home.n!==0 || home.pkt!==1) fails.push('Liga bleibt Remis');
    const g=h2hGroups('t001', 't002');
    if (g.liga.s!==0 || g.liga.u!==1 || g.liga.n!==0) fails.push('Vergleich Liga i.E.');
    if (g.pokal.s!==1 || g.pokal.u!==0 || g.pokal.n!==0) fails.push('Vergleich Pokal i.E. '+JSON.stringify(g.pokal));
    const rel=g.comps.filter(function(r){ return r.relegation; })[0];
    if (!rel || rel.s!==0 || rel.u!==1 || rel.n!==1) fails.push('Vergleich Relegation i.E. '+JSON.stringify(rel));
    const sink=clubModel('t001');
    const dfb=Object.keys(sink.comps).map(function(k){ return sink.comps[k]; }).filter(function(r){ return r.name==='DFB-Pokal'; })[0];
    if (!dfb || dfb.s!==1 || dfb.u!==0 || dfb.pkt!==3) fails.push('Übersicht Pokal i.E.');
    const bl=Object.keys(sink.comps).map(function(k){ return sink.comps[k]; }).filter(function(r){ return r.name==='Bundesliga'; })[0];
    if (!bl || bl.u!==1 || bl.s!==0 || bl.pkt!==1) fails.push('Übersicht Liga bleibt Remis');
    const sample=[
      {season:'2094/95', h:'t001', a:'t002', hg:1, ag:1, md:1, league:true, comp:'Bundesliga', order:1},
      {season:'2094/95', h:'t001', a:'t002', hg:1, ag:1, ph:5, pa:4, winner:'t001', league:false, round:'1. Runde', comp:'DFB-Pokal', order:2}
    ];
    const best=pickMatchRecord(sample, 't001', 'win');
    if (!best || best.comp!=='DFB-Pokal' || best.hg!==1 || decidedWinner(best)!=='t001') fails.push('Rekord i.E. Sieg');
    const loss=pickMatchRecord(sample, 't002', 'loss');
    if (!loss || decidedWinner(loss)!=='t001') fails.push('Rekord i.E. Niederlage');
    if (pickMatchRecord(sample, 't001', 'loss')) fails.push('i.E. ist kein Remis');
    const streaks=clubStreakBest(clubLeagueSeasons('t001'), 't001');
    if (!streaks.U || streaks.U.n!==1 || streaks.S) fails.push('Liga-Serie bleibt Remis');
    const round=clubMatchPhrase({season:'2094/95', league:false, round:'1. Runde', comp:'DFB-Pokal', h:'t001', a:'t002', hg:1, ag:1, src:'rechner'});
    if (round.indexOf('1. Runde:')<0) fails.push('Runde Doppelpunkt');
    const hertha=finalLi({y:'1992/93', w:'Bayer 04 Leverkusen', s:'Hertha BSC Amateure', h:1, a:0});
    if (hertha.indexOf('Hertha BSC Amateure')<0 || hertha.indexOf('wappen/t011.webp')<0) fails.push('Hertha Wappen');
    if (hertha.indexOf('>Hertha BSC<')>=0) fails.push('Hertha umbenannt');
  }catch(e){ fails.push('Elfmeterwertung '+(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book; view.seen=keep.seen; view.opp=keep.opp;
  return fails;
}
function pairProof(){
  const fails=[];
  const keepHash=location.hash, keepMd=view.md;
  const season=cur();
  const pack=season.leagues&&season.leagues.BL;
  const snap=pack?pack.matches.map(function(m){ return {hg:m.hg, ag:m.ag}; }):[];
  const tableSnap=season.tables?season.tables.BL:null;
  function show(hash){
    if (location.hash!==hash) history.replaceState(null, '', hash);
    render();
  }
  try{
    view.md=1;
    show('#m/BL/0');
    const board=document.querySelector('.league-board');
    const left=board&&board.querySelector(':scope > .panel');
    const right=board&&board.querySelector('.md-panel');
    if (!board||!left||!right){ fails.push('Paar Brett'); return fails; }
    const edge=function(){
      const lb=left.getBoundingClientRect(), rb=right.getBoundingClientRect();
      return Math.abs(lb.bottom-rb.bottom);
    };
    if (edge()>1) fails.push('Paar Kante');
    const table=board.querySelector('table.stand');
    const widths=[].slice.call(table.rows[1].cells).map(function(td){ return td.getBoundingClientRect().width; });
    const boxH=right.getBoundingClientRect().height;
    let match=null;
    [].slice.call(board.querySelectorAll('.md-row[data-home]')).some(function(row){
      const tr=table.querySelector('tr[data-team="'+row.getAttribute('data-home')+'"]');
      if (tr&&tr.cells[0].textContent!=='1'){ match=row; return true; }
      return false;
    });
    if (!match){ fails.push('Paar Spiel'); return fails; }
    const h=match.getAttribute('data-home'), a=match.getAttribute('data-away');
    const homeTr=table.querySelector('tr[data-team="'+h+'"]');
    const awayTr=table.querySelector('tr[data-team="'+a+'"]');
    const plH=+homeTr.cells[0].textContent, plA=+awayTr.cells[0].textContent;
    const plBg=getComputedStyle(homeTr.querySelector('td.pl')).backgroundColor;
    pairHot={h:h, a:a, via:'pointer'};
    if (!markClubs(h, a)) fails.push('Paar Markierung');
    if (!homeTr.classList.contains('pair')||!awayTr.classList.contains('pair')||table.querySelectorAll('tr.pair').length!==2) fails.push('Paar beide');
    if (getComputedStyle(homeTr.querySelector('td.pl')).backgroundColor!==plBg) fails.push('Platzfarbe');
    const wash=getComputedStyle(homeTr.cells[2]).backgroundColor;
    if (wash===plBg||wash==='rgba(0, 0, 0, 0)'||wash==='transparent') fails.push('Paar unsichtbar');
    [].slice.call(homeTr.cells).forEach(function(td, i){
      if (Math.abs(td.getBoundingClientRect().width-widths[i])>0.5) fails.push('Paar Spalte '+i);
    });
    if (Math.abs(right.getBoundingClientRect().height-boxH)>0.5) fails.push('Paar Spielplan');
    if (edge()>1) fails.push('Paar Kante hover');
    const goal=match.querySelector('.goal[data-side="h"][data-dir="1"]');
    const mi=goal?+goal.getAttribute('data-goal'):-1;
    const fixture=pack.matches[mi];
    if (!fixture||fixture.h!==h){ fails.push('Paar Index'); return fails; }
    fixture.hg=4; fixture.ag=0;
    season.tables.BL=tableOf(pack.teams, playedMatches(pack.matches));
    pairHot={h:h, a:a, via:'pointer'};
    render();
    const table2=document.querySelector('.league-board table.stand');
    const trH=table2.querySelector('tr[data-team="'+h+'"]');
    const trA=table2.querySelector('tr[data-team="'+a+'"]');
    if (!trH.classList.contains('pair')||!trA.classList.contains('pair')) fails.push('Paar folgt');
    if (+trH.cells[0].textContent!==1) fails.push('Paar steigt '+(trH&&trH.cells[0].textContent));
    if (+trH.cells[0].textContent===plH&&+trA.cells[0].textContent===plA) fails.push('Paar steht');
    const movedPl=getComputedStyle(trH.querySelector('td.pl')).backgroundColor;
    pairHot=null;
    markClubs('','');
    const btn=document.querySelector('.league-board .goal[data-goal="'+mi+'"][data-side="h"][data-dir="1"]');
    if (!btn) fails.push('Paar Fokus Knopf');
    else {
      btn.focus({preventScroll:true});
      const again=document.querySelector('.league-board tr[data-team="'+h+'"]');
      if (!again||!again.classList.contains('pair')||!document.querySelector('.league-board tr[data-team="'+a+'"].pair')) fails.push('Paar Fokus');
      if (getComputedStyle(again.querySelector('td.pl')).backgroundColor!==movedPl) fails.push('Paar Fokus Farbe');
    }
    pairHot=null;
    markClubs('','');
    if (document.querySelector('#view tr.pair')) fails.push('Paar bleibt');
    show('#m/RGN/0');
    const colored=document.querySelector('.league-board td.pl.z-auf, .league-board td.pl.z-auf-extra, .league-board td.pl.z-rel, .league-board td.pl.z-rel-open, .league-board td.pl.z-ab, .league-board td.pl.z-ab-extra');
    if (!colored) fails.push('Paar Farbe fehlt');
    else {
      const c1=getComputedStyle(colored).backgroundColor;
      colored.parentNode.classList.add('pair');
      if (getComputedStyle(colored).backgroundColor!==c1) fails.push('Paar deckt '+colored.className);
      colored.parentNode.classList.remove('pair');
    }
    show('#m/RGN/0/relegation');
    const relRow=document.querySelector('.rel-page .md-row[data-home]');
    const relTable=document.querySelector('.rel-page table.stand');
    if (relRow&&!relTable){
      pairHot={h:relRow.getAttribute('data-home'), a:relRow.getAttribute('data-away'), via:'pointer'};
      if (markClubs(pairHot.h, pairHot.a)||document.querySelector('#view tr.pair')) fails.push('Relegation ohne Tabelle');
      pairHot=null;
    }
    if (relRow&&relTable){
      pairHot={h:relRow.getAttribute('data-home'), a:relRow.getAttribute('data-away'), via:'pointer'};
      markClubs(pairHot.h, pairHot.a);
      [pairHot.h, pairHot.a].forEach(function(id){
        const tr=relTable.querySelector('tr[data-team="'+id+'"]');
        if (tr&&!tr.classList.contains('pair')) fails.push('Relegation Paar');
      });
      pairHot=null;
      markClubs('','');
    }
  }finally{
    if (pack) pack.matches.forEach(function(m, i){ m.hg=snap[i].hg; m.ag=snap[i].ag; });
    if (season.tables) season.tables.BL=tableSnap;
    pairHot=null;
    view.md=keepMd;
    window.scrollTo(0, 0);
    if ((location.hash||'')!==(keepHash||'')) history.replaceState(null, '', keepHash||'#m/BL/0');
    render();
  }
  return fails;
}
function showHash(hash){
  if ((location.hash||'')!==hash) history.replaceState(null, '', hash);
  render();
}
function spieltagProof(){
  const fails=[];
  const keepHash=location.hash, keepMd=view.md, keepSheet=view.sheet, keepSeen=view.seen;
  try{
    view.seen=null;
    view.sheet='all';
    view.md=1;
    const season=cur();
    PY.forEach(function(l){
      const matches=(season.leagues[l.id]&&season.leagues[l.id].matches)||[];
      const want=matches.filter(function(m){ return m.md===1; });
      showHash('#m/'+l.id+'/0');
      const body=document.querySelector('.league-board .md-body');
      const rows=document.querySelectorAll('.league-board .md-row');
      if (!want.length || rows.length!==want.length) fails.push('Spieltag '+l.id+' '+rows.length+'/'+want.length);
      const slot=document.querySelector('.league-board .slot-head');
      const open=!want.some(function(m){ return m.when; });
      if (open && (!slot || slot.textContent!=='Noch nicht terminiert')) fails.push('Offen '+l.id+' '+((slot&&slot.textContent)||''));
      const text=body?body.textContent:'';
      want.forEach(function(m){
        const home=TEAMS[m.h]&&showName(TEAMS[m.h].name);
        const away=TEAMS[m.a]&&showName(TEAMS[m.a].name);
        if (!home || text.indexOf(home)<0 || !away || text.indexOf(away)<0) fails.push('Paarung '+l.id+' '+(home||m.h));
      });
    });
  }finally{
    view.md=keepMd;
    view.sheet=keepSheet;
    view.seen=keepSeen;
    window.scrollTo(0, 0);
    showHash(keepHash||'#m/BL/0');
  }
  return fails;
}
function fixtureRepairProof(){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view, book:S.book, seen:view.seen, sheet:view.sheet, md:view.md, hash:location.hash};
  const pending=persistMigrated;
  try{
    const kept={h:'t002', a:'t003', hg:3, ag:1, md:1};
    const small={name:'2026/27', status:'running', leagues:{BL:{teams:['t002','t003'], matches:[kept]}}, tables:{}};
    hydrateSeason(small);
    const ms=small.leagues.BL.matches;
    if (ms[0]!==kept || ms[0].hg!==3 || ms[0].ag!==1 || ms.length!==2) fails.push('Ergebnis bleibt '+(ms[0]&&ms[0].hg));
    const back=ms.filter(function(m){ return m.h==='t003' && m.a==='t002'; })[0];
    if (!back || back.hg!=null || back.md===kept.md) fails.push('Rückspiel');
    const full=leagueFixtures(['t002','t003']);
    const same={name:'2026/27', status:'running', leagues:{BL:{teams:['t002','t003'], matches:full}}, tables:{}};
    hydrateSeason(same);
    if (same.leagues.BL.matches!==full) fails.push('Plan neu');
    const parked={name:'2024/25', status:'done', leagues:{BL:{teams:['t002','t003'], matches:[]}}, tables:{BL:[
      {id:'t002', pl:1, sp:34, s:20, u:4, n:10, tg:60, gt:30, pkt:64},
      {id:'t003', pl:2, sp:34, s:10, u:4, n:20, tg:30, gt:60, pkt:34}
    ]}};
    hydrateSeason(parked);
    if (parked.leagues.BL.matches.length) fails.push('Parken');
    const ids=cur().leagues.BL.teams.slice();
    const blank={name:'2026/27', status:'running', leagues:{BL:{teams:ids, matches:[]}}, tables:{}, unter:[]};
    hydrateSeason(blank);
    const all=blank.leagues.BL.matches;
    const day=all.filter(function(m){ return m.md===1; });
    if (all.length!==ids.length*(ids.length-1) || day.length!==ids.length/2) fails.push('Kader '+(all.length)+'/'+day.length);
    const scored={h:ids[0], a:ids[1], hg:4, ag:0, md:1};
    const partial={name:'2026/27', status:'running', leagues:{BL:{teams:ids.slice(), matches:[scored]}}, tables:{}, unter:[]};
    hydrateSeason(partial);
    const found=partial.leagues.BL.matches.filter(function(m){ return m.h===scored.h && m.a===scored.a; })[0];
    if (found!==scored || found.hg!==4 || found.ag!==0) fails.push('Kader Ergebnis');
    if (partial.leagues.BL.matches.length!==ids.length*(ids.length-1)) fails.push('Kader Rest');
    S={seasons:[blank], view:0, book:{folded:{}, clubs:{}}};
    view.seen=null;
    view.md=1;
    view.sheet='all';
    showHash('#m/BL/0');
    const rows=document.querySelectorAll('.league-board .md-row').length;
    const slot=(document.querySelector('.league-board .slot-head')||{}).textContent||'';
    if (rows!==day.length || slot!=='Noch nicht terminiert') fails.push('Kader Spieltag '+rows+' '+slot);
  }finally{
    S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book;
    view.seen=keep.seen; view.sheet=keep.sheet; view.md=keep.md;
    persistMigrated=pending;
    window.scrollTo(0, 0);
    showHash(keep.hash||'#m/BL/0');
  }
  return fails;
}
function simEditProof(){
  const fails=[];
  const keep={
    seasons:S.seasons, view:S.view, book:S.book,
    seen:view.seen, mode:view.mode, sub:view.sub, sheet:view.sheet, md:view.md,
    hash:location.hash||''
  };
  const kern=window.FR_AN;
  const kernKeep={seasons:kern.S.seasons, chronicle:kern.S.chronicle, pokalRuns:kern.S.pokalRuns, view:kern.S.view};
  try{
    const season=cur();
    view.seen=null; view.mode='BL'; view.sub=0; view.sheet='all'; view.md=1;
    const html=tableHTML('BL');
    if (html.indexOf('Spieltag simulieren')<0 || html.indexOf('data-mdsim')<0) fails.push('Spieltag Knopf');
    if (tableHTML('RGN').indexOf('Spieltag simulieren')<0) fails.push('Spieltag Regionalliga');
    view.mode='AM'; view.sub=0;
    const am=amateurHTML();
    view.mode='BL';
    if (am.indexOf('Spieltag simulieren')>=0) fails.push('Amateur Knopf');
    const host=document.createElement('div');
    host.innerHTML=html;
    document.body.appendChild(host);
    try{
      const b=host.querySelector('.md-sim');
      const term=host.querySelector('.term-btn:not(.md-sim)');
      if (!b || b.textContent!=='Spieltag simulieren') fails.push('Spieltag Beschriftung');
      else {
        const cs=getComputedStyle(b);
        if (cs.cursor!=='pointer') fails.push('Spieltag Hand');
        const sel=cs.userSelect||cs.webkitUserSelect;
        if (sel!=='none') fails.push('Spieltag Text');
        if (cs.position!=='absolute') fails.push('Spieltag verschiebt');
      }
      if (term && b){
        const tr=term.getBoundingClientRect(), sr=b.getBoundingClientRect();
        if (sr.width>240) fails.push('Spieltag Balken '+Math.round(sr.width));
        if (tr.width && sr.left<tr.right-1) fails.push('Spieltag überdeckt Terminieren');
      }
    }finally{ host.remove(); }
    const liveSeasons=S.seasons, liveView=S.view;
    const trial=JSON.parse(JSON.stringify(season));
    S.seasons=[trial]; S.view=0;
    simulateMatchday('BL');
    const day=trial.leagues.BL.matches.filter(function(m){ return m.md===1; });
    if (!day.length || day.some(function(m){ return m.hg==null || m.ag==null || m.hg>8 || m.ag>8 || !m.when; })) fails.push('Spieltag Ergebnis');
    if (trial.leagues.BL.matches.some(function(m){ return m.md===2 && m.hg!=null; })) fails.push('Spieltag zu viel');
    if (!trial.tables.BL || !trial.tables.BL.some(function(r){ return r.sp>0; })) fails.push('Spieltag Tabelle');
    if (view.md!==1) fails.push('Spieltag Ansicht '+view.md);
    S.seasons=liveSeasons; S.view=liveView;
    const copy=JSON.parse(JSON.stringify(season));
    PY.forEach(function(l){
      const ms=copy.leagues[l.id]&&copy.leagues[l.id].matches||[];
      ms.forEach(function(m){ if (m.hg==null || m.ag==null){ m.hg=1; m.ag=0; } });
      copy.tables[l.id]=tableOf(copy.leagues[l.id].teams, ms);
    });
    (copy.unter||[]).forEach(function(u){
      const sim=simLeague(u.teams||[]);
      u.matches=sim.matches;
      u.table=sim.table;
    });
    copy.status='done';
    if (!copy.relegation || typeof copy.relegation!=='object') copy.relegation={};
    S.seasons=[copy]; S.view=0; view.seen=null; view.mode='BL'; view.sheet='all'; view.md=1;
    reviseQuiet++;
    sealSeason(copy);
    const m0=copy.leagues.BL.matches[0];
    const hg0=m0.hg, id0=m0.h;
    const tg0=(copy.tables.BL.filter(function(r){ return r.id===id0; })[0]||{}).tg;
    changeGoal(0, 'h', 1);
    const m1=copy.leagues.BL.matches[0];
    if (!m1 || m1.hg!==hg0+1) fails.push('nach Sim '+(m1&&m1.hg)+'/'+hg0);
    const row=copy.tables.BL.filter(function(r){ return r.id===id0; })[0];
    const live=tableOf(copy.leagues.BL.teams, playedMatches(copy.leagues.BL.matches)).filter(function(r){ return r.id===id0; })[0];
    if (!row || !live || row.tg!==live.tg || row.pkt!==live.pkt) fails.push('Tabelle nach Sim');
    if (!row || row.tg!==tg0+1) fails.push('Tore stehen '+(row&&row.tg)+'/'+tg0);
    if (tableHTML('BL').indexOf('class="goal"')<0) fails.push('Knöpfe nach Sim');
    const mx=copy.leagues.BL.mx;
    if (!mx) fails.push('Versiegeln');
    else {
      const decoded=decodeLeague(mx, copy.name, copy.leagues.BL.mt);
      if (!decoded[0] || decoded[0].hg!==hg0+1) fails.push('Speicher '+(decoded[0]&&decoded[0].hg));
    }
    const home=copy.leagues.RGN&&copy.leagues.RGN.teams&&copy.leagues.RGN.teams[1];
    const away=copy.leagues.RGNO&&copy.leagues.RGNO.teams&&copy.leagues.RGNO.teams[1];
    if (home && away){
      const tie=blankTie(home, away);
      tie.legs[0].hg=1; tie.legs[0].ag=1; tie.legs[1].hg=0; tie.legs[1].ag=0; tie.nv=true;
      tieNormalize(tie);
      copy.relegation.L4NO=tie;
      const rowHtml=relRowHTML(tie, 1, 'L4NO', true);
      if (rowHtml.indexOf('class="goal"')<0 || rowHtml.indexOf('>i.E.<')<0) fails.push('Relegation Knöpfe');
      if (tiePhase(tie)!=='ie') fails.push('Relegation Phase '+tiePhase(tie));
    }
  }catch(e){ fails.push('Spieltag '+(e&&e.message||e)); }
  finally{
    S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book;
    view.seen=keep.seen; view.mode=keep.mode; view.sub=keep.sub; view.sheet=keep.sheet; view.md=keep.md;
    pubCache=[];
    reviseQuiet=0;
    kern.S.seasons=kernKeep.seasons; kern.S.chronicle=kernKeep.chronicle; kern.S.pokalRuns=kernKeep.pokalRuns; kern.S.view=kernKeep.view;
    if (kern.touch) kern.touch();
    if ((location.hash||'')!==keep.hash) history.replaceState(null, '', keep.hash||'#m/BL/0');
  }
  return fails;
}
function selfTest(){
  const fails=[];
  const backup={seasons:S.seasons, view:S.view, book:S.book, seen:view.seen};
  if (!bootLeague && S.seasons[0]){
    bootLeague={};
    PY.forEach(function(l){ bootLeague[l.id]=((S.seasons[0].leagues[l.id]||{}).teams||[]).join(); });
    bootUnter=(S.seasons[0].unter||[]).map(function(u){ return u.id+'='+(u.teams||[]).join(','); }).sort().join('|');
  }
  if (saveTimer){ clearTimeout(saveTimer); saveTimer=0; }
  saveMuted++;
  pubCache=[];
  const simTimes=[];
  function timedSim(){
    const t0=performance.now();
    simulateCurrent();
    simTimes.push(performance.now()-t0);
  }
  view.seen=null;
  const kern0=window.FR_AN;
  const ansehenKeep={seasons:kern0.S.seasons, chronicle:kern0.S.chronicle, pokalRuns:kern0.S.pokalRuns, view:kern0.S.view};
  try{
    titleFitProof().forEach(function(msg){ fails.push(msg); });
    streakGapProof().forEach(function(msg){ fails.push(msg); });
    titleProof().forEach(function(msg){ fails.push(msg); });
    clubInfoProof().forEach(function(msg){ fails.push(msg); });
    penaltyStatProof().forEach(function(msg){ fails.push(msg); });
    recordTieProof().forEach(function(msg){ fails.push(msg); });
    mapProof().forEach(function(msg){ fails.push(msg); });
    siegerTipProof().forEach(function(msg){ fails.push(msg); });
    S={seasons:[], view:0, book:{folded:{}, clubs:{}}};
    ensureSeason();
    simEditProof().forEach(function(msg){ fails.push(msg); });
    const season=cur();
    planProof(season).forEach(function(msg){ fails.push(msg); });
    spieltagProof().forEach(function(msg){ fails.push(msg); });
    pairProof().forEach(function(msg){ fails.push(msg); });
    regelnProof().forEach(function(msg){ fails.push(msg); });
    liveMarkProof().forEach(function(msg){ fails.push(msg); });
    const seen={};
    PY.forEach(function(l){
      const teams=season.leagues[l.id].teams;
      if (teams.length!==l.size) fails.push(l.id+' Start '+teams.length);
      teams.forEach(function(id){
        if (seen[id]) fails.push('doppelt '+id);
        seen[id]=1;
        if (hidden(TEAMS[id])) fails.push('gesperrt '+id);
        if (!TEAMS[id].crest) fails.push('Wappen '+id);
      });
    });
    if (seen.t697) fails.push('t697 hat eine Liga');
    const playing={};
    function markPlay(id){
      playing[id]=(playing[id]||0)+1;
    }
    PY.forEach(function(l){ (season.leagues[l.id].teams||[]).forEach(markPlay); });
    (season.unter||[]).forEach(function(u){ (u.teams||[]).forEach(markPlay); });
    Object.keys(TEAMS).forEach(function(id){
      if (id==='t697'||hidden(TEAMS[id])){
        if (playing[id]) fails.push('spielt zu Unrecht '+id);
        return;
      }
      if (playing[id]!==1) fails.push('Spielbetrieb '+id+' '+(playing[id]||0));
    });
    function inLeague(id, name){
      return (season.unter||[]).some(function(u){ return u.name===name && u.teams.indexOf(id)>=0; });
    }
    [['t186','Amateurliga Niedersachsen'],['t122','Amateurliga Hamburg'],['t266','Amateurliga Baden-Württemberg'],['t293','Amateurliga Nordrhein-Westfalen'],['t818','Amateurliga Hessen']].forEach(function(pair){
      if (!inLeague(pair[0], pair[1])) fails.push(pair[1]+' '+pair[0]);
    });
    [['t244','Sachsenliga'],['t143','Verbandsliga Thüringen'],['t278','Verbandsliga Südbaden']].forEach(function(pair){
      if (!inLeague(pair[0], pair[1])) fails.push(pair[1]+' '+pair[0]);
    });
    promoTieProof().forEach(function(msg){ fails.push(msg); });
    relegationProof().forEach(function(msg){ fails.push(msg); });
    recordFormatProof().forEach(function(msg){ fails.push(msg); });
    const ranked=ansehenRank(Object.keys(TEAMS).filter(function(id){ return id!=='t697' && !hidden(TEAMS[id]); }));
    [['BL',0],['BL2',20],['BL3',40]].forEach(function(pair){
      const got=season.leagues[pair[0]].teams.join();
      const expect=ranked.slice(pair[1], pair[1]+20).join();
      if (got!==expect) fails.push(pair[0]+' Ansehen');
    });
    const levels=realLevel();
    for (let i=1;i<ranked.length;i++){
      const a=ranked[i-1], b=ranked[i];
      const d=ansehenValue(a)-ansehenValue(b);
      if (d<0) fails.push('Ansehen-Reihenfolge '+a);
      if (d!==0) continue;
      const la=levels[a]||99, lb=levels[b]||99;
      if (la>lb) fails.push('Gleichstand Ebene '+b);
      if (la===lb && showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de')>0) fails.push('Gleichstand Name '+b);
    }
    ['t061','t069','t068','t065','t084'].forEach(function(id){
      if (season.leagues.L4NO.teams.indexOf(id)<0) fails.push('4. Liga Nordost '+id);
    });
    ['t062','t064','t063','t066','t071','t067','t073','t070','t072','t076','t055','t074','t077','t101','t078'].forEach(function(id){
      if (season.leagues.L4SW.teams.indexOf(id)<0) fails.push('4. Liga Südwest '+id);
    });
    const ni=(season.unter||[]).filter(function(u){ return u.name==='Amateurliga Niedersachsen'; })[0];
    if (!ni || ni.parent!=='RGN' || ni.teams.length<2) fails.push('Amateurliga Niedersachsen');
    const lands={};
    PY.forEach(function(l){
      (l.states||[]).forEach(function(st){
        if (lands[st]) fails.push('Bundesland doppelt '+st);
        lands[st]=l.id;
      });
      if (!l.states) return;
      (season.leagues[l.id].teams||[]).forEach(function(id){
        if (l.states.indexOf(TEAMS[id].bl)<0) fails.push(l.id+' fremdes Land '+id);
      });
    });
    ['Baden-Württemberg','Bayern','Berlin','Brandenburg','Bremen','Hamburg','Hessen','Mecklenburg-Vorpommern','Niedersachsen','Nordrhein-Westfalen','Rheinland-Pfalz','Saarland','Sachsen','Sachsen-Anhalt','Schleswig-Holstein','Thüringen'].forEach(function(st){
      if (!lands[st]) fails.push('Bundesland ohne Liga '+st);
    });
    if (!Object.keys(TEAMS).some(function(id){ return TEAMS[id].name==='SSV Jeddeloh II' && (seen[id]||(season.unter||[]).some(function(u){ return u.teams.indexOf(id)>=0; })); })) fails.push('Jeddeloh fehlt');
    if (showName(TEAMS.t022.name)!=='SpVgg Fürth') fails.push('Fürth');
    const fx=season.leagues.BL.matches||[];
    const mdn={};
    fx.forEach(function(m){ mdn[m.md]=1; if (m.hg!=null) fails.push('Spiel schon eingetragen'); });
    if (fx.length!==380 || Object.keys(mdn).length!==38) fails.push('Spielplan Bundesliga');
    fx[0].hg=2; fx[0].ag=0;
    const after=tableOf(season.leagues.BL.teams, fx.filter(function(m){ return m.hg!=null; }));
    const home=after.find(function(r){ return r.id===fx[0].h; });
    if (!home || home.pkt!==3 || home.pl!==1) fails.push('Toränderung');
    fx[0].hg=null; fx[0].ag=null;
    const b38=JSON.stringify(termBlocks(38));
    const b34=JSON.stringify(termBlocks(34));
    if (b38!==JSON.stringify([[1,6],[7,10],[11,14],[15,18],[19,19],[20,23],[24,27],[28,31],[32,35],[36,38]])) fails.push('Blöcke 38 '+b38);
    if (b34!==JSON.stringify([[1,6],[7,10],[11,14],[15,17],[18,21],[22,25],[26,29],[30,33],[34,34]])) fails.push('Blöcke 34 '+b34);
    const b30=JSON.stringify(termBlocks(30));
    if (b30!==JSON.stringify([[1,6],[7,10],[11,14],[15,15],[16,19],[20,23],[24,27],[28,30]])) fails.push('Blöcke 30 '+b30);
    [['BL',10],['BL2',10],['BL3',10],['L4NO',9],['RGN',8]].forEach(function(pair){
      if (slotsFor(pair[0]).length!==pair[1]) fails.push('Slots '+pair[0]);
    });
    const blSlots=slotsFor('BL'), l3Slots=slotsFor('BL3'), l4Slots=slotsFor('L4NO'), rgSlots=slotsFor('RGN');
    if (!blSlots.some(function(s){ return s.dow==='So'&&s.time==='15:30'&&s.kind==='regional'; }) || blSlots.filter(function(s){ return s.kind==='regional'; }).length!==2) fails.push('BL Sonntag');
    if (l3Slots.filter(function(s){ return s.dow==='So'&&s.kind==='regional'; }).length!==3 || !l3Slots.some(function(s){ return s.dow==='So'&&s.time==='13:30'&&s.kind==='regional'; })) fails.push('3. Liga Sonntag');
    if (l4Slots.filter(function(s){ return s.dow==='Sa'&&s.time==='14:00'&&s.kind==='konferenz'; }).length!==4 || l4Slots.filter(function(s){ return s.dow==='So'&&s.time==='13:30'&&s.kind==='regional'; }).length!==2 || !l4Slots.some(function(s){ return s.dow==='Sa'&&s.time==='18:00'&&s.kind==='top'; })) fails.push('4. Liga Anstöße');
    if (rgSlots.filter(function(s){ return s.dow==='Fr'&&s.time==='18:00'&&s.kind==='regional'; }).length!==2 || rgSlots.filter(function(s){ return s.dow==='Sa'&&s.time==='13:00'&&s.kind==='konferenz'; }).length!==3 || !rgSlots.some(function(s){ return s.dow==='Sa'&&s.time==='16:00'&&s.kind==='top'; }) || rgSlots.filter(function(s){ return s.dow==='So'&&s.time==='13:00'&&!s.kind; }).length!==2) fails.push('Regionalliga Anstöße');
    const pStart=phaseWeights(38, 0), pLate=phaseWeights(38, 26), pMid=phaseWeights(38, 14), pEnd=phaseWeights(38, 31);
    if (pStart.h!==1 || pStart.s!==0 || Math.abs(pLate.h-0.3)>1e-9 || Math.abs(pLate.s-0.7)>1e-9) fails.push('Phase');
    if (pMid.h!==0.5 || pMid.s!==0.5 || Math.abs(pEnd.h-0.1)>1e-9 || Math.abs(pEnd.s-0.9)>1e-9) fails.push('Phase Mitte');
    if (phaseWeights(34, 0).h!==1 || phaseWeights(30, 0).h!==1) fails.push('Phase kurz');
    const bands38=[];
    for (let md=1; md<=36; md++){
      const w=phaseWeights(38, md-1);
      const key=Math.round(w.h*100)+'/'+Math.round(w.s*100);
      if (!bands38.length || bands38[bands38.length-1].key!==key) bands38.push({md:md, key:key});
    }
    if (bands38.map(function(b){ return b.md+':'+b.key; }).join(',')!=='1:100/0,7:80/20,11:65/35,15:50/50,20:40/60,24:30/70,28:20/80,32:10/90') fails.push('Phase Staffel');
    const openSnap={info:{a:{id:'a', sp:0, ansehen:90, sport:null, sportPlace:null, pkt:0, form:[]}, b:{id:'b', sp:0, ansehen:10, sport:null, sportPlace:null, pkt:0, form:[]}}, total:38, table:[], zones:{n:20, up:0, down:3, meister:1, cl:4, el:6, uecl:7}};
    const openVal=termValue('a', 'b', openSnap, 0);
    if (openVal.sport!==0 || openVal.wh!==1 || openVal.ws!==0 || openVal.lifted || openVal.inPlay) fails.push('Start ohne Tabelle');
    const ladder=[], heat={};
    for (let pl=1; pl<=20; pl++){
      const id='p'+pl, pkt=pl>=17?40-(pl-17)*2:80-pl;
      heat[id]={id:id, sp:34, sportPlace:pl, pkt:pkt, ansehen:50, sport:sportSignal(pkt, 34), form:[]};
      ladder.push({id:id, pl:pl, pkt:pkt, sp:34});
    }
    const lateSnap={info:heat, total:38, table:ladder, zones:{n:20, up:0, down:3, meister:1, cl:4, el:6, uecl:7}};
    const duel=termValue('p18', 'p19', lateSnap, 35);
    const calm=termValue('p9', 'p10', lateSnap, 35);
    const earlyDuel=termValue('p18', 'p19', lateSnap, 3);
    const peak=termValue('p1', 'p2', lateSnap, 20);
    const midtable=termValue('p10', 'p11', lateSnap, 20);
    if (!(duel.sport>calm.sport && duel.note.indexOf('Abstieg')>=0 && duel.sport>earlyDuel.sport)) fails.push('Abstiegsduell '+duel.sport+'/'+calm.sport+'/'+earlyDuel.sport+' '+duel.note);
    if (!(peak.total>midtable.total)) fails.push('Spitzenspiel '+peak.total+'/'+midtable.total);
    const leaderSide=termValue('p1', 'p17', lateSnap, 33);
    const straySide=termValue('p6', 'p20', lateSnap, 33);
    if (!(leaderSide.sport>straySide.sport+8)) fails.push('Spitze gegen Abstieg '+leaderSide.sport+'/'+straySide.sport);
    const gapDays=Math.round((new Date(fridayOf(20, 19)+'T12:00:00Z')-new Date(fridayOf(19, 19)+'T12:00:00Z'))/86400000);
    if (gapDays!==35) fails.push('Kalender '+gapDays);
    if (seasonFriday('2026/27')!=='2026-08-14') fails.push('Freitag 2026 '+seasonFriday('2026/27'));
    if (seasonFriday('2040/41')!=='2040-08-10') fails.push('Freitag 2040 '+seasonFriday('2040/41'));
    const open2040=fridayOf(1, 19, seasonFriday('2040/41'));
    const end2040=fridayOf(38, 19, seasonFriday('2040/41'));
    if (open2040!=='2040-08-10' || end2040.slice(0,4)!=='2041') fails.push('Saisonjahr 2040 '+open2040+'/'+end2040);
    ['BL','BL2','BL3','L4NO','L4SW','RGN','RGNO','RGW','RGS'].forEach(function(lid){
      fixtureRuleFails(season.leagues[lid].matches, season.leagues[lid].teams).forEach(function(msg){ fails.push(lid+' '+msg); });
    });
    scheduleBlock(season, 'BL', termBlocks(38)[0]);
    if (!fx.filter(function(m){ return m.md<=6; }).every(function(m){ return m.when; })) fails.push('Block 1');
    const bl1=fx.filter(function(m){ return m.md===1 && m.when; });
    const blSnap=termSnap(season, 'BL', 1);
    const blScored=bl1.map(function(m){ return {kind:m.when.kind, v:termValue(m.h, m.a, blSnap, 0).total, km:kmBetween(m.h, m.a)}; });
    const valueOrder=blScored.map(function(s){ return s.v; }).sort(function(a, b){ return b-a; });
    const topVals=blScored.filter(function(s){ return s.kind==='top'; }).map(function(s){ return s.v; }).sort(function(a, b){ return b-a; });
    const weaker=topVals.length>1?topVals[1]:-1;
    const km1=bl1.map(function(m){ return kmBetween(m.h, m.a); });
    const placed1=bl1.map(function(m){ return m.when; });
    const preCounts={};
    (season.leagues.BL.teams||[]).forEach(function(id){ preCounts[id]=emptyKick(); });
    const topCtx={counts:preCounts, regularLeft:(38-2)-1+1, quota:confQuota(38), closeKey:timeKey(closingSlot('BL')), closeLeft:2, blockTop:{}, topRun:{}, md:1, total:38};
    function topHeld(i){
      let saw=false, open=false;
      blScored.forEach(function(s, j){
        if (s.kind!=='top' || !(blScored[i].v>s.v+0.2)) return;
        saw=true;
        if (!swapBlock(bl1, i, j, placed1, km1, topCtx).length) open=true;
      });
      return saw && !open;
    }
    const displaced=blScored.filter(function(s, i){
      if (s.kind==='top' || !(s.v>weaker+0.2)) return false;
      if (s.kind==='regional' && knownKm(s.km) && s.km<=300) return false;
      if (topHeld(i)) return false;
      return true;
    });
    if (topVals.length!==2 || displaced.length) fails.push('Topspiel Spieltag 1 '+topVals.join('/')+' gegen '+valueOrder.slice(0, 2).join('/'));
    function meanKm(rows){
      const known=rows.map(function(s){ return s.km; }).filter(knownKm);
      if (!known.length) return null;
      return known.reduce(function(s, v){ return s+v; }, 0)/known.length;
    }
    const regMean=meanKm(blScored.filter(function(s){ return s.kind==='regional'; }));
    const otherMean=meanKm(blScored.filter(function(s){ return s.kind!=='regional' && s.kind!=='top'; }));
    if (regMean!=null && otherMean!=null && regMean>otherMean) fails.push('Regional kürzer '+regMean+'/'+otherMean);
    if (fx.some(function(m){ return m.md===7&&m.when; })) fails.push('Block 2 zu früh');
    fx.forEach(function(m){ if (m.md<=6){ m.hg=1; m.ag=0; } });
    maybeAdvance(season, 'BL');
    if (!fx.filter(function(m){ return m.md>=7&&m.md<=10; }).every(function(m){ return m.when; })) fails.push('Block 2');
    fx.forEach(function(m){ m.hg=null; m.ag=null; m.when=null; });
    Object.keys(TEAMS).forEach(function(id){ if (blocked(TEAMS[id].name) && seen[id]) fails.push('RB'); });
    termProof().forEach(function(msg){ fails.push(msg); });
    timedSim();
    const niSim=(season.unter||[]).filter(function(u){ return u.name==='Amateurliga Niedersachsen'; })[0];
    const bySim=(season.unter||[]).filter(function(u){ return u.name==='Amateurliga Bayern'; })[0];
    if (!niSim||!niSim.table||niSim.table.length!==niSim.teams.length||niSim.table[0].sp<1) fails.push('Niedersachsen spielt');
    if (!bySim||!bySim.table||bySim.table.length!==bySim.teams.length||bySim.table[0].sp<1) fails.push('Bayern spielt');
    const lastDays=season.leagues.BL.matches.filter(function(m){ return m.md>=37; });
    if (!lastDays.length || !lastDays.every(function(m){ return m.when&&m.when.dow==='Sa'&&m.when.time==='15:30'&&m.when.simultaneous; })) fails.push('letzte Spieltage');
    ['BL','BL2','BL3','L4NO','L4SW','RGN','RGNO','RGW','RGS'].forEach(function(lid){
      kickRuleFails(season.leagues[lid].matches, season.leagues[lid].teams, lid).slice(0, 4).forEach(function(msg){ fails.push(msg); });
      topRuleFails(season.leagues[lid].matches, season.leagues[lid].teams, lid).slice(0, 4).forEach(function(msg){ fails.push(msg); });
      slotShapeFails(season.leagues[lid].matches, lid).slice(0, 3).forEach(function(msg){ fails.push(msg); });
    });
    ['BL','BL2','BL3','L4NO','L4SW','RGN','RGNO','RGW','RGS'].forEach(function(lid){
      let bad=0;
      (season.leagues[lid].matches||[]).forEach(function(m){
        if (m.when && (!m.term || m.term.ok===0)) bad++;
      });
      if (bad) fails.push('Sim Gründe '+lid+' '+bad);
    });
    function daySlots(lid, md){
      return season.leagues[lid].matches.filter(function(m){ return m.md===md && m.when; });
    }
    const l41=daySlots('L4NO', 1).map(function(m){ return {kind:m.when.kind, time:m.when.time, km:kmBetween(m.h, m.a)}; });
    const l4Kms=l41.map(function(s){ return s.km; });
    const l4RegAll=l41.filter(function(s){ return s.kind==='regional'; });
    if (!l4RegAll.length) fails.push('4. Liga Regional');
    ['BL','BL2','BL3','L4NO','L4SW','RGN','RGNO','RGW','RGS'].forEach(function(lid){
      const issues=regionalIssues(season, lid);
      if (issues.avoid) fails.push(lid+' vermeidbar über 300');
      if (issues.tierMiss) fails.push(lid+' Stufe');
    });
    if (regionalTier(80)!==1 || regionalTier(100)!==1 || regionalTier(101)!==2 || regionalTier(300)!==2 || regionalTier(301)!==3 || regionalTier(9999)!==3) fails.push('Stufe');
    const l4Reg=meanKm(l41.filter(function(s){ return s.kind==='regional' && s.time!=='13:30'; }));
    const l4Rest=meanKm(l41.filter(function(s){ return s.kind!=='regional' && s.kind!=='top'; }));
    if (l4Reg!=null && l4Rest!=null && l4Reg>l4Rest) fails.push('4. Liga Strecke '+l4Reg+'/'+l4Rest);
    const dfbCup=season.cups&&season.cups.dfb;
    const r1=dfbCup&&(dfbCup.rounds||[]).filter(function(r){ return r.name==='1. Runde'; })[0];
    const cupCount={};
    (r1&&r1.played||[]).forEach(function(m){
      if (!m.slot){ cupCount.missing=(cupCount.missing||0)+1; return; }
      const k=m.slot.dow+' '+m.slot.time+' '+(m.slot.kind||'');
      cupCount[k]=(cupCount[k]||0)+1;
    });
    const cupWant={'Fr 18:00 regional':6,'Sa 13:30 konferenz':8,'Sa 16:30 konferenz':8,'Sa 20:30 top':2,'So 13:30 konferenz':4,'So 16:30 regional':4};
    Object.keys(cupWant).forEach(function(k){ if (cupCount[k]!==cupWant[k]) fails.push('DFB 1. Runde '+k+' '+(cupCount[k]||0)); });
    const dfbFinal=(dfbCup&&dfbCup.rounds||[]).filter(function(r){ return r.name==='Finale'; })[0];
    const finM=dfbFinal&&dfbFinal.played&&dfbFinal.played[0];
    if (!finM||!finM.slot||finM.slot.dow!=='Sa'||finM.slot.time!=='20:45'||finM.slot.kind!=='top') fails.push('DFB Finale');
    const mid=(dfbCup&&dfbCup.rounds||[]).filter(function(r){ return r.name==='2. Runde'; })[0];
    if (!mid||!(mid.played||[]).length||(mid.played||[]).some(function(m){ return !m.slot||(m.slot.dow!=='Mi'&&m.slot.dow!=='Do'); })) fails.push('DFB Mittwoch');
    const landCup=season.cups&&season.cups.land&&season.cups.land['Bayern'];
    const landFinal=landCup&&(landCup.rounds||[]).filter(function(r){ return r.name==='Finale'; })[0];
    const landOther=landCup&&(landCup.rounds||[]).filter(function(r){ return r.name!=='Finale' && r.played && r.played.length; })[0];
    const landRi=(landCup.rounds||[]).indexOf(landFinal);
    const landOtherRi=(landCup.rounds||[]).indexOf(landOther);
    if (!landFinal||!(landFinal.played||[]).every(function(m){ return m.slot&&m.slot.dow==='Sa'&&m.slot.time==='15:00'&&(m.slot.date||cupDateOf(season, landCup, landRi, m, 'land')); })) fails.push('Land Finale');
    if (!landOther||(landOther.played||[]).some(function(m){ return !m.slot||m.slot.dow!=='Sa'||m.slot.time!=='15:00'||!(m.slot.date||cupDateOf(season, landCup, landOtherRi, m, 'land')); })) fails.push('Land Anstoß');
    PY.forEach(function(l){
      const t=season.tables[l.id];
      if (!t || t.length!==l.size) fails.push(l.id+' Tabelle');
      const games={};
      (season.leagues[l.id].matches||[]).forEach(function(m){ games[m.h]=(games[m.h]||0)+1; games[m.a]=(games[m.a]||0)+1; });
      season.leagues[l.id].teams.forEach(function(id){
        if (games[id]!==(l.size-1)*2) fails.push(l.id+' Spiele '+id);
      });
    });
    const plan=transition(season);
    PY.forEach(function(l){
      if (plan.next[l.id].length!==l.size) fails.push(l.id+' danach '+plan.next[l.id].length);
    });
    ['L4NO','L4SW'].forEach(function(id){
      const need=parentNeed(season, id, false);
      const got=plan.moves.filter(function(m){ return m.relegation && m.to===id; });
      if (need%2){
        if (got.length!==1 || !got[0].id) fails.push('Relegation '+id+' '+got.length);
      } else if (got.length) fails.push('Relegation zu viel '+id);
    });
    ['BL','BL2','BL3'].forEach(function(id){
      const down=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; }).map(function(m){ return m.id; }).sort();
      const bottom=season.tables[id].slice(-L[id].down).map(function(r){ return r.id; }).sort();
      if (down.join()!==bottom.join()) fails.push(id+' letzte');
    });
    ['L4NO','L4SW'].forEach(function(id){
      const A=arrivalsFromAbove(season, id);
      const d=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; });
      const up=plan.moves.filter(function(m){ return m.type==='auf'&&m.from===id; });
      if (d.length!==Math.max(2, A)) fails.push(id+' Ab '+d.length+'/'+Math.max(2, A));
      if (up.length!==2) fails.push(id+' Auf '+up.length);
      const child=PY.filter(function(l){ return l.upTo===id; }).map(function(l){ return l.id; });
      season.leagues[id].teams.forEach(function(tid){
        if (child.indexOf(regionOf(tid))<0) fails.push(id+' ohne Gebiet '+tid);
      });
    });
    ['RGN','RGNO','RGW','RGS'].forEach(function(id){
      const K=arrivalsFromAbove(season, id);
      const d=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; });
      const up=plan.moves.filter(function(m){ return m.unter&&m.to===id; });
      const direct=plan.moves.filter(function(m){ return m.type==='auf'&&m.from===id; });
      if (d.length!==Math.max(1, K)) fails.push(id+' Ab '+d.length+'/'+Math.max(1, K));
      if (direct.length!==promoShare(season, id)) fails.push(id+' Direkt '+direct.length);
      if (up.length!==unterNeed(season, id)) fails.push(id+' Unterbau '+up.length+'/'+unterNeed(season, id));
      up.forEach(function(m){
        const src=(season.unter||[]).filter(function(u){ return u.name===m.from && u.parent===id; })[0];
        if (!src) fails.push(id+' Aufsteiger ohne Liga '+m.id);
      });
      const last=season.tables[id][season.tables[id].length-1].id;
      if (!d.some(function(m){ return m.id===last; })) fails.push(id+' fester Letzter');
    });
    ansehenProof().forEach(function(msg){ fails.push(msg); });
    sortProof().forEach(function(msg){ fails.push(msg); });
    clubBookProof().forEach(function(msg){ fails.push(msg); });
    infoProof().forEach(function(msg){ fails.push(msg); });
    const expectPlay=Object.keys(TEAMS).filter(function(id){ return id!=='t697' && !hidden(TEAMS[id]); }).length;
    flowProof().forEach(function(msg){ fails.push(msg); });
    for (let step=0; step<100; step++){
      const now=cur();
      const play={};
      PY.forEach(function(l){ (now.leagues[l.id].teams||[]).forEach(function(id){ play[id]=(play[id]||0)+1; }); });
      (now.unter||[]).forEach(function(u){ (u.teams||[]).forEach(function(id){ play[id]=(play[id]||0)+1; }); });
      let alive=0;
      Object.keys(TEAMS).forEach(function(id){
        if (id==='t697'||hidden(TEAMS[id])){
          if (play[id]) fails.push(now.name+' spielt zu Unrecht '+id);
          return;
        }
        alive++;
        if (play[id]!==1) fails.push(now.name+' Spielbetrieb '+showName(TEAMS[id].name)+' '+(play[id]||0));
      });
      if (alive!==expectPlay) fails.push(now.name+' Anzahl '+alive);
      ['L4NO','L4SW'].forEach(function(id){
        if (now.leagues[id].teams.length!==18) fails.push(now.name+' '+id+' '+now.leagues[id].teams.length);
      });
      ['RGN','RGNO','RGW','RGS'].forEach(function(id){
        if (now.leagues[id].teams.length!==16) fails.push(now.name+' '+id+' '+now.leagues[id].teams.length);
      });
      if (now.status!=='done') timedSim();
      if (step<5){
        ['BL','BL2','BL3','L4NO','L4SW','RGN','RGNO','RGW','RGS'].forEach(function(lid){
          const pack=cur().leagues[lid];
          topRuleFails(pack.matches, pack.teams, lid).slice(0, 3).forEach(function(msg){ fails.push(cur().name+' '+msg); });
          slotShapeFails(pack.matches, lid).slice(0, 2).forEach(function(msg){ fails.push(cur().name+' '+msg); });
        });
      }
      if (step===1) dfbCarryProof(cur()).forEach(function(msg){ fails.push(msg); });
      if (yearOf(now.name)>=2034){
        const y=yearOf(now.name);
        const first=now.leagues.BL.matches.filter(function(m){ return m.md===1 && m.when; })[0];
        const last=now.leagues.BL.matches.filter(function(m){ return m.md===38 && m.when; })[0];
        if (!first || first.when.date.slice(0,4)!==String(y)) fails.push(now.name+' Termin '+(first&&first.when?first.when.date:''));
        if (!last || last.when.date.slice(0,4)!==String(y+1)) fails.push(now.name+' Saisonende '+(last&&last.when?last.when.date:''));
      }
      if (step===0){
        cupProof(cur()).forEach(function(msg){ fails.push(msg); });
        const by=(cur().unter||[]).filter(function(u){ return u.name==='Amateurliga Bayern'; })[0];
        if (!by||!by.pack||!by.pack.length||!by.table||!by.table.some(function(r){ return r.sp; })) fails.push('Amateur Bayern');
        const sheetKeep=view.sheet, subKeep=view.sub, modeKeep=view.mode;
        view.mode='AM';
        view.sub=amateurStates().findIndex(function(g){ return g.name==='Bayern'; });
        view.sheet='all';
        const listHtml=amateurHTML();
        view.sheet='karte';
        const mapHtml=amateurHTML();
        view.sheet=sheetKeep; view.sub=subKeep; view.mode=modeKeep;
        if (listHtml.indexOf('club-grid')<0||listHtml.indexOf('data-sheet="karte"')<0||listHtml.indexOf('data-sheet="rekorde"')<0||listHtml.indexOf('data-sheet="sieger"')<0) fails.push('Amateur Liste');
        if (mapHtml.indexOf('liga-map')<0||mapHtml.indexOf('de-map')<0||mapHtml.indexOf('club-grid')>=0) fails.push('Amateur Karte');
        view.sheet='rekorde';
        const recHtml=amateurHTML();
        view.sheet='sieger';
        const winHtml=amateurHTML();
        view.sheet=sheetKeep;
        if (recHtml.indexOf('Höchster Sieg')<0||recHtml.indexOf('liga-map')>=0) fails.push('Amateur Rekorde');
        if (winHtml.indexOf('Siegerliste')<0||winHtml.indexOf('liga-map')>=0) fails.push('Amateur Sieger');
      }
      const flow=transition(cur());
      ['L4NO','L4SW'].forEach(function(id){
        const ab=flow.moves.filter(function(m){ return m.type==='ab'&&m.from===id; }).length;
        if (ab<2) fails.push(cur().name+' '+id+' Ab '+ab);
      });
      ['RGN','RGNO','RGW','RGS'].forEach(function(id){
        const ab=flow.moves.filter(function(m){ return m.type==='ab'&&m.from===id; }).length;
        const picks=flow.moves.filter(function(m){ return m.unter&&m.to===id; }).length;
        if (ab<1) fails.push(cur().name+' '+id+' Ab '+ab);
        if (picks<1) fails.push(cur().name+' '+id+' Amateur '+picks);
      });
      if (step===0){
        view.sheet='wechsel';
        const wechsel=tableHTML('RGNO');
        view.sheet='all';
        if (wechsel.indexOf('data-amateur-sum')<0||wechsel.indexOf('Amateur-Aufsteiger')<0||wechsel.indexOf('data-amateur="RGNO"')<0) fails.push('Wechsel Anzeige');
      }
      if (step===99) break;
      applyTransition();
    }
    if (yearOf(cur().name)<2125) fails.push('zu kurz '+cur().name);
    standProof(simTimes).forEach(function(msg){ fails.push(msg); });
    resetProof().forEach(function(msg){ fails.push(msg); });
    migrateProof().forEach(function(msg){ fails.push(msg); });
    fixtureRepairProof().forEach(function(msg){ fails.push(msg); });
  }catch(e){ fails.push(String(e&&e.message||e)); }
  S.seasons=backup.seasons; S.view=backup.view; S.book=backup.book; view.seen=backup.seen;
  pubCache=[];
  saveMuted--;
  const kern=window.FR_AN;
  kern.S.seasons=ansehenKeep.seasons; kern.S.chronicle=ansehenKeep.chronicle; kern.S.pokalRuns=ansehenKeep.pokalRuns; kern.S.view=ansehenKeep.view;
  kern.touch();
  if (!S.seasons.length) ensureSeason();
  layoutProof().forEach(function(msg){ fails.push(msg); });
  return {ok:!fails.length, fails:fails};
}
function infoProof(){
  const fails=[];
  const data=infoGroups();
  const span=historySpan();
  const H=window.FR_HISTORY;
  if (!span.length || span[0]!=='2000/01' || span[span.length-1]!==H.seasons[H.seasons.length-1]) fails.push('Historie Spanne');
  if (data.y!==span.length) fails.push('Historie y');
  if (expandSeason('2000/01')!=='2000/2001') fails.push('Saison lang');
  const expect=Object.keys(TEAMS).filter(function(id){ return !hidden(TEAMS[id]); }).length;
  if (data.n!==expect) fails.push('Historie Vereine '+data.n);
  const last=data.groups[data.groups.length-1];
  if (!last || last.name!=='Ohne Liga' || last.level!=null) fails.push('Ohne Liga');
  if (!last || !last.items.some(function(it){ return it.id==='t697' && it.x===0; })) fails.push('Alexandersbad');
  let fuerth=false, jeddeloh=false;
  data.groups.forEach(function(g, gi){
    if (gi && data.groups[gi-1].level!=null && g.level!=null && g.level<data.groups[gi-1].level) fails.push('Ligareihenfolge');
    for (let i=0;i<g.items.length;i++){
      const it=g.items[i];
      if (hidden(TEAMS[it.id]) || blocked(TEAMS[it.id].name)) fails.push('gesperrt '+it.id);
      if (it.x<0 || it.x>data.y) fails.push('x '+it.id);
      if (it.name==='SpVgg Fürth') fuerth=true;
      if (it.name==='SSV Jeddeloh II') jeddeloh=true;
      if (i){
        const prev=g.items[i-1];
        if (prev.x<it.x || (prev.x===it.x && prev.name.localeCompare(it.name, 'de')>0)) fails.push('Sort '+it.name);
      }
    }
  });
  if (!fuerth) fails.push('Fürth Historie');
  if (!jeddeloh) fails.push('Jeddeloh Historie');
  const koeln=historyBySeason('t014')['2025/26'];
  if (!koeln || expandSeason(koeln.season)!=='2025/2026' || !ligaLabel(koeln.liga, koeln.ebene)) fails.push('Köln Zeile');
  ['t026','t050'].forEach(function(id){
    const by=historyBySeason(id);
    if (span.some(function(s){ return !by[s]; })) fails.push('26 Saisons '+id);
  });
  return fails;
}
function ansehenProof(){
  const kern=window.FR_AN;
  const fails=[];
  const saved={seasons:kern.S.seasons, chronicle:kern.S.chronicle, pokalRuns:kern.S.pokalRuns, view:kern.S.view};
  try{
    kern.S.seasons=[{name:'2026/27', status:'running', leagues:{}, cups:{}}];
    kern.S.chronicle=[]; kern.S.pokalRuns=[]; kern.S.view=0; kern.touch();
    const endY=2026;
    for (let age=1; age<=5; age++) if (kern.look.seasonFactor(age, true, endY)!==2) fails.push('Jahr '+age+' ×2');
    for (let age=6; age<=10; age++) if (kern.look.seasonFactor(age, true, endY)!==1.5) fails.push('Jahr '+age+' ×1,5');
    let prevW=kern.look.seasonFactor(10, true, endY);
    for (let age=11; age<=50; age++){
      const w=kern.look.seasonFactor(age, true, endY);
      const drop=Math.round((prevW-w)*100)/100;
      if (!(drop>0 && drop<0.08)) fails.push('Knick '+age+' '+prevW+' '+w);
      if (kern.look.seasonFactor(age, false, endY)!==w) fails.push('Historie Faktor '+age);
      prevW=w;
    }
    if (kern.look.seasonFactor(60, true, endY)!==0.12 || kern.look.seasonFactor(60, false, endY)!==0.12) fails.push('Boden 50');
    const titel=[1,2,3,4,5,6].map(function(level){ return kern.look.A.levels[level].title; });
    if (titel[0]!==180) fails.push('Bundesliga-Titel');
    for (let i=1; i<titel.length; i++){
      if (!(titel[i]>0 && titel[i]<titel[i-1] && titel[i]<=40)) fails.push('Titel Ebene '+(i+1)+' '+titel[i]);
    }
    const band=[kern.look.A.levels[1].midFirst, kern.look.A.levels[2].safeFirst, kern.look.A.levels[3].safeFirst, kern.look.A.levels[4].safeFirst, kern.look.A.levels[5].safeFirst, kern.look.A.levels[6].safeFirst];
    for (let i=1; i<band.length; i++){
      const ratio=band[i-1]/band[i];
      if (!(ratio>=1.6 && ratio<=1.9)) fails.push('Abstufung '+(i)+'/'+(i+1)+' '+ratio.toFixed(2));
    }
    const fuerthTitel=kern.info('t022').lines.filter(function(l){ return l.label==='Meistertitel 2. Bundesliga'; });
    if (!fuerthTitel.length || fuerthTitel[0].original!==40) fails.push('Fürth Meisterbonus');
    const trierTitel=kern.info('t070').lines.filter(function(l){ return l.label==='Meistertitel Regionalliga'; });
    if (!trierTitel.length || trierTitel[0].original!==8) fails.push('Trier Meisterbonus');
    const expect={t001:20684.2, t002:15518.75, t004:12429.69, t007:12911.4, t022:7330.42, t084:2157.18, t095:1082.98, t181:1179.01, t2329:0};
    Object.keys(expect).forEach(function(id){ if (kern.value(id)!==expect[id]) fails.push('Ansehen '+id+' '+kern.value(id)); });
    if (kern.base(2026)!==1) fails.push('Fünferfenster');
    const fin={h:'t010', a:'t099', hg:1, ag:0};
    kern.S.seasons=[{name:'2097/98', status:'done', leagues:{BL:{teams:['t001','t010'], tables:{all:[{id:'t001', pl:1},{id:'t010', pl:8}]}}}, cups:{dfb:{rounds:[{name:'Finale', drawn:true, matches:[fin]}]}}, endData:{downOf:{BL:3}, upOf:{BL:0}}}];
    kern.S.view=0;
    kern.S.chronicle=[
      {season:'2097/98', id:'t001', liga:'Bundesliga', ebene:1, n:20, pl:1, pts:0},
      {season:'2097/98', id:'t010', liga:'Bundesliga', ebene:1, n:20, pl:8, pts:0}
    ];
    kern.S.pokalRuns=[
      {season:'2097/98', id:'t010', comp:'dfb', round:'Finale', won:true},
      {season:'2097/98', id:'t099', comp:'dfb', round:'Finale', won:false}
    ];
    kern.touch();
    const lines=function(id, kind){ return kern.info(id, 2097).lines.filter(function(l){ return l.season==='2097/98' && l.kind===kind; }); };
    const e1=lines('t001','euro'), e8=lines('t010','euro'), dfb=lines('t010','dfb');
    if (!(e1.length===1 && e1[0].label.indexOf('CL')>=0)) fails.push('Europa CL');
    if (!(e8.length===1 && e8[0].label.indexOf('UECL')>=0)) fails.push('Europa UECL');
    if (!(dfb.length===1 && dfb[0].original===170)) fails.push('DFB-Runde');
  }finally{
    kern.S.seasons=saved.seasons; kern.S.chronicle=saved.chronicle; kern.S.pokalRuns=saved.pokalRuns; kern.S.view=saved.view;
    kern.touch();
  }
  return fails;
}
function seasonAudit(n){
  const rows=[];
  saveMuted++;
  pubCache=[];
  S={seasons:[], view:0};
  ensureSeason();
  for (let i=0;i<(n||6);i++){
    simulateCurrent();
    const season=cur();
    const plan=transition(season);
    const row={season:season.name, teams:{}, down:{}};
    PY.forEach(function(l){ row.teams[l.id]=plan.next[l.id].length; });
    ['L4NO','L4SW','RGN','RGNO','RGW','RGS'].forEach(function(id){
      row.down[id]=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; }).length;
    });
    rows.push(row);
    applyTransition();
  }
  saveMuted--;
  return rows;
}
function termFixedMatches(ids){
  const rounds=parsedHalf(ids.length);
  if (!rounds) return [];
  const hin=rounds.map(function(ps){
    return ps.map(function(p){ return {h:ids[p[0]], a:ids[p[1]]}; });
  });
  const all=hin.concat(hin.map(function(ps){ return ps.map(function(m){ return {h:m.a, a:m.h}; }); }));
  const matches=[];
  all.forEach(function(ps, ri){
    ps.forEach(function(m){ matches.push({h:m.h, a:m.a, hg:null, ag:null, md:ri+1}); });
  });
  return matches;
}
function termWhenText(matches){
  return (matches||[]).map(function(m){
    const w=m.when||{};
    return [m.md, m.h, m.a, w.dow||'', w.time||'', w.kind||'', w.date||'', w.simultaneous?1:0].join('|');
  }).join('\n');
}
function termFnv(text){
  let h=2166136261;
  for (let i=0;i<text.length;i++){
    h^=text.charCodeAt(i);
    h=Math.imul(h, 16777619);
  }
  return (h>>>0).toString(16);
}
function termBuild(lid, ids){
  const season={name:'2026/27', tables:{}, leagues:{}};
  season.leagues[lid]={teams:ids.slice(), matches:termFixedMatches(ids)};
  const matches=season.leagues[lid].matches;
  termBlocks(maxMd(matches)).forEach(function(block){
    scheduleBlock(season, lid, block);
    matches.forEach(function(m){
      if (m.md<block[0]||m.md>block[1]) return;
      m.hg=1; m.ag=0;
    });
  });
  return season;
}
function termProof(){
  const fails=[];
  const expect={BL:'8de0994', BL2:'35bec3f5', BL3:'32419c98', L4NO:'314b1029', L4SW:'beb00cdb', RGN:'21d604d3', RGNO:'d8aa1deb', RGW:'b4955bd1', RGS:'50dc2975'};
  const built={};
  const keep={mode:view.mode, sub:view.sub, sheet:view.sheet, termSub:view.termSub, md:view.md};
  try{
    Object.keys(expect).forEach(function(lid){
      const ids=cur().leagues[lid].teams;
      const season=termBuild(lid, ids);
      built[lid]=season;
      const text=termWhenText(season.leagues[lid].matches);
      const hash=termFnv(text);
      if (hash!==expect[lid]) fails.push('Ausgang '+lid+' '+hash);
      topRuleFails(season.leagues[lid].matches, ids, lid).forEach(function(msg){ fails.push(msg); });
      slotShapeFails(season.leagues[lid].matches, lid).slice(0, 4).forEach(function(msg){ fails.push(msg); });
      kickRuleFails(season.leagues[lid].matches, ids, lid).slice(0, 6).forEach(function(msg){ fails.push(msg); });
      if (termFnv(termWhenText(termBuild(lid, ids).leagues[lid].matches))!==hash) fails.push('zweiter Lauf '+lid);
      const total=maxMd(season.leagues[lid].matches);
      termBlocks(total).forEach(function(block){
        const snap=termSnap(season, lid, block[0]);
        season.leagues[lid].matches.forEach(function(m){
          if (m.md<block[0]||m.md>block[1]) return;
          const v=termValue(m.h, m.a, snap, m.md-1);
          if (!m.term||m.term.total!==v.total||m.term.note!==v.note||m.term.sport!==v.sport) fails.push('Wert '+lid+' '+m.md);
        });
      });
      const story=termStory(season, lid);
      let sawTop=false, sawZone=false;
      season.leagues[lid].matches.forEach(function(m){
        if (!m.when||!m.term){ fails.push('ohne Grund '+lid+' '+m.md); return; }
        if (m.term.ok===0) fails.push('Kosten '+lid+' '+m.md+' '+m.h);
        const glance=story[m.md+'|'+m.h+'|'+m.a]||{};
        const text=glance.tag||'';
        if (!text||text.length>42) fails.push('Text '+lid+' '+m.md+' '+text);
        if (m.term.how==='schluss'&&text!=='Schlusskonferenz') fails.push('Schluss '+lid+' '+m.md+' '+text);
        if (m.term.how==='kosten'&&(text==='Schlusskonferenz'||text.indexOf('Spielwert')>=0)) fails.push('Kostenrechnung '+lid+' '+m.md);
        if (text.indexOf('höchstes Ansehen')>=0) sawTop=true;
        if (text.indexOf('Topspiel: Platz')>=0||text.indexOf('Abstiegskampf')>=0||text.indexOf('Meisterschaft')>=0) sawZone=true;
      });
      if (lid==='BL'&&(!sawTop||!sawZone)) fails.push('Termin Gründe');
    });
    [[100,400,250],[100,500,450],[9999,120],[80,90,400]].forEach(function(kms){
      const limit=lateLimit(kms);
      kms.forEach(function(km){
        const allow=lateAllows(kms, km);
        const via=limit==null||!knownKm(km)||km<=limit;
        if (allow!==via) fails.push('Grenze '+km);
      });
    });
    view.termSub='tabelle';
    const html=terminHTML('BL', built.BL);
    const host=document.createElement('div');
    host.innerHTML=html;
    document.body.appendChild(host);
    try{
      const text=host.textContent||'';
      ['rb leipzig','rasenballsport','red bull','zuschauer','spieler'].forEach(function(needle){
        if (text.toLowerCase().indexOf(needle)>=0) fails.push('Termin verboten '+needle);
      });
      if (/\d{4}\/\d{2}(?!\d)/.test(text)) fails.push('Termin Kurzsaison');
      if (text.indexOf('2026/2027')<0) fails.push('Termin Saison');
      if (host.querySelector('.term-why')) fails.push('Termin Fließtext');
      if (host.querySelector('.term-game')||html.indexOf('>Spieltage<')>=0||html.indexOf('Je Spiel Wochentag')>=0) fails.push('Spieltage bleibt');
      [].slice.call(host.querySelectorAll('.term-name')).forEach(function(el){
        const cs=getComputedStyle(el);
        if (cs.textOverflow==='ellipsis'||cs.overflow==='hidden') fails.push('Termin Name schneidet');
      });
      const table=host.querySelector('.term-table');
      if (!table) fails.push('Termin Tabelle');
      else {
        const heads=[].slice.call(table.querySelectorAll('thead th'));
        if (getComputedStyle(heads[0]).cursor!=='pointer') fails.push('Termin Sortierhand');
        const sel=getComputedStyle(heads[0]).userSelect||getComputedStyle(heads[0]).webkitUserSelect;
        if (sel!=='none') fails.push('Termin Sortiertext '+sel);
        const an=heads.filter(function(th){ return th.textContent.indexOf('Ansehen')>=0 && th.textContent.indexOf('Skala')<0; })[0];
        sortHeader(an||heads[2]);
        if (!table.querySelector('.sort-arrow')) fails.push('Termin Pfeil');
        const topCol=heads.findIndex(function(th){ return th.textContent.indexOf('Topspiel')>=0; });
        let topSum=0;
        [].slice.call(table.tBodies[0].rows).forEach(function(row){ topSum+=+row.cells[topCol].getAttribute('data-sort')||0; });
        const games=built.BL.leagues.BL.matches.filter(function(m){ return m.when&&m.when.kind==='top'; }).length;
        if (topSum!==games*2) fails.push('Termin Topzahl '+topSum+'/'+games);
        const seen={};
        [].slice.call(table.tBodies[0].rows).forEach(function(row){
          const id=row.getAttribute('data-team');
          if (!id||seen[id]) fails.push('Termin doppelt '+id);
          seen[id]=1;
          if ((row.textContent||'').indexOf(showName(TEAMS[id].name))<0) fails.push('Termin fehlt '+id);
          if (row.cells[2].textContent!==de2(ansehenValue(id))) fails.push('Termin Ansehen '+id+' '+row.cells[2].textContent);
        });
        if (Object.keys(seen).length!==built.BL.leagues.BL.teams.length) fails.push('Termin Kader');
      }
      const club=host.querySelector('.term-fair .club-link');
      if (!club||getComputedStyle(club).cursor!=='pointer') fails.push('Termin Verein Hand');
      const clubSel=club?getComputedStyle(club).userSelect||getComputedStyle(club).webkitUserSelect:'';
      if (clubSel!=='none') fails.push('Termin Verein Text '+clubSel);
      if (html.indexOf('data-termsub="tabelle"')<0||html.indexOf('>Terminierungstabelle<')<0||html.indexOf('>Begründung<')<0) fails.push('Untertabs');
      if (html.indexOf('term-grund')>=0) fails.push('Begründung im Standard');
      const subBtn=host.querySelector('[data-termsub="tabelle"]');
      if (!subBtn||getComputedStyle(subBtn).cursor!=='pointer') fails.push('Untertab Hand');
      const subSel=subBtn?getComputedStyle(subBtn).userSelect||getComputedStyle(subBtn).webkitUserSelect:'';
      if (subSel!=='none') fails.push('Untertab Text '+subSel);
    }finally{ host.remove(); }
    const rg=terminHTML('RGN', built.RGN);
    if (rg.indexOf('So 13:00')<0||rg.indexOf('ohne Art')<0) fails.push('Termin Regionalliga');
    if (rg.indexOf('Später Sonntag')>=0) fails.push('Termin Regionalliga später Sonntag');
    const bl=terminHTML('BL', built.BL);
    if (bl.indexOf('Später Sonntag')<0||bl.indexOf('Fr 20:30')<0) fails.push('Termin Bundesliga Spalten');
    if (bl.indexOf('ohne Art')>=0) fails.push('Termin Bundesliga ohne Art');
    view.mode='AM'; view.sub=0; view.sheet='all';
    const am=amateurHTML();
    if (am.indexOf('Terminierung')>=0||am.indexOf('term-page')>=0) fails.push('Amateur Terminierung');
    if (am.indexOf('Amateurliga')<0) fails.push('Amateur Name');
    view.mode=keep.mode; view.sub=keep.sub; view.sheet='all';
    const bar=sheetBar();
    const order=['Tabelle','Hin/Rückrunde','Heim/Auswärts','Ewige Tabelle','Karte','Rekorde','Siegerliste','Terminierung'];
    let pos=-1;
    order.forEach(function(name){
      const i=bar.indexOf('>'+name+'<');
      if (i<0||i<=pos) fails.push('Reiter '+name);
      pos=i;
    });
    const tab=tableHTML('BL');
    if (tab.indexOf('term-page')>=0||tab.indexOf('>Terminierung<')<0||tab.indexOf('league-board')<0) fails.push('Tabelle unverändert');
    view.sheet='termin';
    const page=tableHTML('BL');
    if (page.indexOf('data-termin="1"')<0||page.indexOf('class="sheet on" data-sheet="termin"')<0) fails.push('Reiter Terminierung');
    view.termSub='grund';
    view.md=1;
    const grund=terminHTML('BL', built.BL);
    const gHost=document.createElement('div');
    gHost.innerHTML=grund;
    document.body.appendChild(gHost);
    try{
      if (!gHost.querySelector('.term-grund')||!gHost.querySelector('.term-grund-why')) fails.push('Begründung Ansicht');
      if (gHost.querySelector('.term-why')) fails.push('Termin Fließtext');
      const whys=[].slice.call(gHost.querySelectorAll('.term-grund-why'));
      if (!whys.length) fails.push('Begründung leer');
      whys.forEach(function(el){
        const t=(el.textContent||'').replace(/\s+/g,' ').trim();
        if (!t||t==='noch nicht terminiert'||/\n/.test(el.textContent||'')) fails.push('Begründung Zeile '+(t||'leer'));
      });
      const lower=(gHost.textContent||'').toLowerCase();
      ['rb leipzig','rasenballsport','red bull','zuschauer','spieler'].forEach(function(needle){
        if (lower.indexOf(needle)>=0) fails.push('Begründung verboten '+needle);
      });
      [].slice.call(gHost.querySelectorAll('.md-name')).forEach(function(el){
        const cs=getComputedStyle(el);
        if (cs.textOverflow==='ellipsis'||cs.overflow==='hidden') fails.push('Begründung Name schneidet');
      });
      const row=gHost.querySelector('.md-row');
      if (!row) fails.push('Begründung Zeile fehlt');
      else {
        const home=row.querySelector('.md-left .md-name');
        const away=row.querySelector('.md-right .md-name');
        const crests=row.querySelectorAll('.md-crest');
        if (!home||!away||crests.length<2) fails.push('Begründung Format');
      }
      const bare={name:built.BL.name, tables:{}, leagues:{BL:{teams:built.BL.leagues.BL.teams.slice(), matches:built.BL.leagues.BL.matches.map(function(m){
        return {h:m.h, a:m.a, hg:null, ag:null, md:m.md};
      })}}};
      const open=terminHTML('BL', bare);
      if (open.indexOf('noch nicht terminiert')<0) fails.push('Begründung offen');
      const aged={name:built.BL.name, tables:{}, leagues:{BL:{teams:built.BL.leagues.BL.teams.slice(), matches:built.BL.leagues.BL.matches.map(function(m){
        const copy={h:m.h, a:m.a, hg:m.hg, ag:m.ag, md:m.md, when:m.when?{dow:m.when.dow, time:m.when.time, kind:m.when.kind||'', simultaneous:!!m.when.simultaneous, date:m.when.date}:null};
        if (m.term) copy.term={ok:m.term.ok?1:0, how:m.term.how||'', ph:m.term.ph==null?null:m.term.ph, pa:m.term.pa==null?null:m.term.pa, slot:m.term.slot||'', was:m.term.was||''};
        if (m.term&&m.term.fix) copy.term.fix=m.term.fix;
        return copy;
      })}}};
      let old='';
      try{ old=terminHTML('BL', aged); }
      catch(e){ fails.push('Altgrund '+String(e&&e.message||e)); }
      if (old&&old.indexOf('term-grund-why')<0) fails.push('Altgrund leer');
      if (old&&old.toLowerCase().indexOf('rb leipzig')>=0) fails.push('Altgrund Name');
    }finally{ gHost.remove(); }
  }finally{
    view.mode=keep.mode; view.sub=keep.sub; view.sheet=keep.sheet;
    view.termSub=keep.termSub; view.md=keep.md;
  }
  const lock=document.createElement('div');
  lock.className='term-page';
  lock.innerHTML='<div class="term-scroll"></div>';
  document.body.appendChild(lock);
  try{
    const b=getComputedStyle(document.body);
    if (b.overflow!=='hidden'&&b.overflowY!=='hidden') fails.push('Seite scrollt '+b.overflow+'/'+b.overflowY);
    const sc=getComputedStyle(lock.querySelector('.term-scroll'));
    if (sc.overflowY!=='auto'&&sc.overflowY!=='scroll') fails.push('Termin innen '+sc.overflowY);
    const pg=getComputedStyle(lock);
    if (pg.overflow!=='hidden'&&pg.overflowY!=='hidden') fails.push('Termin Kasten '+pg.overflow);
  }finally{ lock.remove(); }
  return fails;
}
let saveMuted=0, saveTimer=0, standReady=false, importPending=null, dialogMode='', saveGen=0, bootLeague=null, bootUnter='';
let standConn=null, standOpening=null, standFrozen=false, persistMigrated=false;
const WHEN_LIST=[], WHEN_KEY=Object.create(null);
let whenReady=false;
function initWhenCodes(){
  if (whenReady) return;
  whenReady=true;
  function add(dow, time, kind, sim){
    const w={dow:dow, time:time, kind:kind||'', simultaneous:!!sim};
    const key=w.dow+'|'+w.time+'|'+w.kind+'|'+(w.simultaneous?1:0);
    if (WHEN_KEY[key]!=null) return;
    WHEN_KEY[key]=WHEN_LIST.length+1;
    WHEN_LIST.push(w);
  }
  function take(list){
    expandSlots(list).forEach(function(s){
      add(s.dow, s.time, s.kind||'', false);
      add(s.dow, s.time, s.kind||'', true);
    });
  }
  Object.keys(TERM_SLOTS).forEach(function(key){ take(TERM_SLOTS[key]); });
  Object.keys(DFB_SLOT_PLANS).forEach(function(name){ take(DFB_SLOT_PLANS[name]); });
  add('Sa','14:30','',false); add('So','14:30','',false); add('Sa','15:00','',false); add('Sa','15:30','',false); add('Sa','20:45','top',false);
}
function whenCode(w){
  initWhenCodes();
  if (!w) return 0;
  const key=w.dow+'|'+w.time+'|'+(w.kind||'')+'|'+(w.simultaneous?1:0);
  return WHEN_KEY[key]||0;
}
function whenFrom(code, seasonName, md, total){
  if (!code) return null;
  const spec=WHEN_LIST[code-1];
  if (!spec) return null;
  const half=total/2;
  const off={Fr:0, Sa:1, So:2, Mi:3, Do:4};
  const fri=fridayOf(md, half, seasonFriday(seasonName));
  return {dow:spec.dow, time:spec.time, kind:spec.kind, simultaneous:spec.simultaneous, date:addDays(fri, off[spec.dow]||0)};
}
function b64e(bytes){
  let s='';
  for (let i=0;i<bytes.length;i+=0x8000){
    const end=Math.min(bytes.length, i+0x8000);
    const slice=[];
    for (let j=i;j<end;j++) slice.push(bytes[j]);
    s+=String.fromCharCode.apply(null, slice);
  }
  return btoa(s);
}
function b64d(text){
  if (!text) return new Uint8Array(0);
  const s=atob(text);
  const out=new Uint8Array(s.length);
  for (let i=0;i<s.length;i++) out[i]=s.charCodeAt(i)&255;
  return out;
}
function idNum(id){
  const n=parseInt(String(id||'').replace(/^t/,''),10);
  if (!n || n<0 || n>65535) throw new Error('Vereinsnummer '+id);
  return n;
}
function numId(n){ return 't'+String(n).padStart(3,'0'); }
function u16(buf, o, n){ buf[o]=n&255; buf[o+1]=(n>>8)&255; }
function r16(buf, o){ return buf[o]|(buf[o+1]<<8); }
function encodeIds(ids){
  const buf=new Uint8Array((ids||[]).length*2);
  (ids||[]).forEach(function(id, i){ u16(buf, i*2, id?idNum(id):0); });
  return b64e(buf);
}
function decodeIds(text){
  const buf=b64d(text);
  const out=[];
  for (let i=0;i+1<buf.length;i+=2){
    const n=r16(buf, i);
    if (n) out.push(numId(n));
  }
  return out;
}
function encodeLeague(list, seasonName){
  const total=maxMd(list);
  const buf=new Uint8Array(list.length*8);
  list.forEach(function(m, i){
    const o=i*8;
    const code=whenCode(m.when);
    if (m.when && !code) throw new Error('Anstoß '+seasonName+' '+(m.when.dow||'')+' '+(m.when.time||'')+' '+(m.when.kind||''));
    u16(buf, o, idNum(m.h));
    u16(buf, o+2, idNum(m.a));
    buf[o+4]=m.hg==null?255:m.hg;
    buf[o+5]=m.ag==null?255:m.ag;
    buf[o+6]=m.md||0;
    buf[o+7]=code;
    if (m.when){
      const back=whenFrom(code, seasonName, m.md||0, total);
      if (!back || back.date!==m.when.date || back.dow!==m.when.dow || back.time!==m.when.time || back.kind!==(m.when.kind||'') || !!back.simultaneous!==!!m.when.simultaneous){
        throw new Error('Termin '+seasonName+' Spieltag '+(m.md||0));
      }
    }
  });
  return {mx:b64e(buf), mt:total};
}
function slotCodeOf(text){
  if (!text) return 0;
  const w=termParse(text);
  if (!w) return 0;
  const code=whenCode({dow:w.dow, time:w.time, kind:w.kind||'', simultaneous:false});
  if (!code) throw new Error('Grundplatz '+text);
  return code;
}
function slotText(code){
  if (!code) return '';
  const s=WHEN_LIST[code-1];
  return s?termCode(s):'';
}
function encodeTerms(list){
  const total=maxMd(list);
  const buf=new Uint8Array(list.length*2);
  const bits=new Uint8Array(Math.ceil(list.length/8));
  let missing=false;
  const was=[], fixes=[], loose=[], bad=[], slots=[];
  list.forEach(function(m, i){
    const t=m.term;
    if (!t){ missing=true; return; }
    bits[i>>3]|=1<<(i&7);
    const ph=t.ph==null?0:(t.ph|0);
    const pa=t.pa==null?0:(t.pa|0);
    if (t.ph!=null && (ph<1||ph>254)) throw new Error('Platzgrund '+t.ph);
    if (t.pa!=null && (pa<1||pa>254)) throw new Error('Platzgrund '+t.pa);
    buf[i*2]=ph;
    buf[i*2+1]=pa;
    const how=isClosingMd(total, m.md||0)?'schluss':'kosten';
    if ((t.how||'')!==how) throw new Error('Terminart '+(t.how||''));
    if (!t.ok) bad.push(i);
    const whenSlot=m.when?termCode(m.when):'';
    let slot=whenSlot;
    if (t.repairs&&t.repairs.length){
      t.repairs.forEach(function(r){
        fixes.push([i, slotCodeOf(termCode(r.from)), slotCodeOf(termCode(r.to)), idNum(r.club), r.need||'']);
      });
      slot=termCode(t.repairs[0].from);
    } else if (t.fix) loose.push([i, t.fix]);
    if ((t.slot||'')!==slot) slots.push([i, slotCodeOf(t.slot)]);
    if (t.was) was.push([i, slotCodeOf(t.was)]);
  });
  return {tt:b64e(buf), tu:missing?b64e(bits):null, tw:was.length?was:null, tf:fixes.length?fixes:null, tb:bad.length?bad:null, ts:slots.length?slots:null, tx:loose.length?loose:null};
}
function applyTerms(matches, pack){
  const tt=pack&&pack.tt;
  const total=maxMd(matches);
  if (!tt){
    matches.forEach(function(m){
      if (!m.when) return;
      m.term={ok:1, how:m.when.simultaneous?'schluss':'kosten', ph:null, pa:null, slot:termCode(m.when), was:''};
    });
    return;
  }
  const buf=b64d(tt);
  const bits=pack.tu?b64d(pack.tu):null;
  const was={}, slots={}, loose={}, reps={}, bad={};
  (pack.tw||[]).forEach(function(r){ was[r[0]]=r[1]; });
  (pack.ts||[]).forEach(function(r){ slots[r[0]]=r[1]; });
  (pack.tx||[]).forEach(function(r){ loose[r[0]]=r[1]; });
  (pack.tb||[]).forEach(function(i){ bad[i]=1; });
  (pack.tf||[]).forEach(function(r){
    if (typeof r[1]==='string'){ loose[r[0]]=loose[r[0]]?loose[r[0]]+'\n'+r[1]:r[1]; return; }
    (reps[r[0]]=reps[r[0]]||[]).push(r);
  });
  matches.forEach(function(m, i){
    const present=!bits || (bits[i>>3]&(1<<(i&7)));
    if (!present) return;
    const o=i*2;
    if (o+1>=buf.length) return;
    const whenSlot=m.when?termCode(m.when):'';
    let slot=whenSlot;
    let fix='';
    const list=reps[i];
    if (list&&list.length){
      slot=slotText(list[0][1]);
      fix=list.map(function(r){
        return termRepairLine(termParse(slotText(r[1])), termParse(slotText(r[2])), numId(r[3]), r[4]);
      }).join('\n');
    }
    if (loose[i]) fix=loose[i];
    if (slots[i]!=null) slot=slotText(slots[i]);
    m.term={
      ok:bad[i]?0:1,
      how:isClosingMd(total, m.md||0)?'schluss':'kosten',
      ph:buf[o]?buf[o]:null,
      pa:buf[o+1]?buf[o+1]:null,
      slot:slot,
      was:was[i]?slotText(was[i]):''
    };
    if (fix) m.term.fix=fix;
  });
}
function sameTerm(a, b){
  if (!a&&!b) return true;
  if (!a||!b) return false;
  return (a.ok?1:0)===(b.ok?1:0) && (a.how||'')===(b.how||'') && a.ph===b.ph && a.pa===b.pa && (a.slot||'')===(b.slot||'') && (a.was||'')===(b.was||'') && (a.fix||'')===(b.fix||'');
}
function decodeLeague(mx, seasonName, total){
  const buf=b64d(mx);
  const out=[];
  for (let i=0;i+7<buf.length;i+=8){
    const md=buf[i+6];
    const code=buf[i+7];
    out.push({
      h:numId(r16(buf, i)),
      a:numId(r16(buf, i+2)),
      hg:buf[i+4]===255?null:buf[i+4],
      ag:buf[i+5]===255?null:buf[i+5],
      md:md,
      when:whenFrom(code, seasonName, md, total)
    });
  }
  return out;
}
function encodeGoals(list){
  const buf=new Uint8Array(list.length);
  list.forEach(function(m, i){
    if (m.hg==null || m.ag==null || m.hg>8 || m.ag>8) throw new Error('Torzahl');
    buf[i]=m.hg*9+m.ag;
  });
  return b64e(buf);
}
function goalsToPack(teams, gs){
  const fx=buildFixtures(teams);
  const buf=b64d(gs);
  if (fx.length!==buf.length) throw new Error('Amateurspiele '+fx.length+'/'+buf.length);
  return fx.map(function(m, i){
    const g=buf[i];
    return [m.h, m.a, (g/9)|0, g%9, m.md];
  });
}
function encodeTable(rows){
  const buf=new Uint8Array(rows.length*16);
  rows.forEach(function(r, i){
    const o=i*16;
    if ((r.pl||0)!==i+1) throw new Error('Platz '+(r.pl)+'/'+(i+1));
    u16(buf, o, idNum(r.id));
    u16(buf, o+2, r.sp||0);
    u16(buf, o+4, r.s||0);
    u16(buf, o+6, r.u||0);
    u16(buf, o+8, r.n||0);
    u16(buf, o+10, r.tg||0);
    u16(buf, o+12, r.gt||0);
    u16(buf, o+14, r.pkt||0);
  });
  return b64e(buf);
}
function decodeTable(text){
  const buf=b64d(text);
  const rows=[];
  for (let i=0;i+15<buf.length;i+=16){
    const sp=r16(buf, i+2);
    const pkt=r16(buf, i+14);
    rows.push({id:numId(r16(buf, i)), sp:sp, s:r16(buf, i+4), u:r16(buf, i+6), n:r16(buf, i+8), tg:r16(buf, i+10), gt:r16(buf, i+12), pkt:pkt, pl:rows.length+1, ppg:sp?pkt/sp:0});
  }
  return rows;
}
function sameSide(a, b){
  return !!a===!!b && (!a || (a.dow===b.dow && a.time===b.time && (a.kind||'')===(b.kind||'')));
}
function encodePlayed(list){
  const buf=new Uint8Array(list.length*9);
  list.forEach(function(m, i){
    const o=i*9;
    const code=whenCode(m.slot?{dow:m.slot.dow, time:m.slot.time, kind:m.slot.kind||'', simultaneous:false}:null);
    if (m.slot && !code) throw new Error('Pokalstoß '+(m.slot.dow||'')+' '+(m.slot.time||'')+' '+(m.slot.kind||''));
    if (code>127) throw new Error('Pokalstoß');
    u16(buf, o, idNum(m.h));
    u16(buf, o+2, idNum(m.a));
    buf[o+4]=m.hg==null?255:m.hg;
    buf[o+5]=m.ag==null?255:m.ag;
    buf[o+6]=m.ph==null?255:m.ph;
    buf[o+7]=m.pa==null?255:m.pa;
    buf[o+8]=code|(m.nv?128:0);
    const back=decodeOnePlayed(buf, o);
    if (back.h!==m.h || back.a!==m.a || back.hg!==m.hg || back.ag!==m.ag || back.ph!==(m.ph==null?null:m.ph) || back.pa!==(m.pa==null?null:m.pa) || back.winner!==m.winner || !!back.nv!==!!m.nv || !sameSide(back.slot, m.slot)){
      throw new Error('Pokalpaar '+m.h+' '+m.a);
    }
  });
  return b64e(buf);
}
function decodeOnePlayed(buf, o){
  const h=numId(r16(buf, o)), a=numId(r16(buf, o+2));
  const hg=buf[o+4]===255?null:buf[o+4], ag=buf[o+5]===255?null:buf[o+5];
  const ph=buf[o+6]===255?null:buf[o+6], pa=buf[o+7]===255?null:buf[o+7];
  let winner='';
  if (hg!=null && ag!=null){
    if (hg>ag) winner=h;
    else if (ag>hg) winner=a;
    else if (ph!=null && pa!=null && ph!==pa) winner=ph>pa?h:a;
  }
  const raw=buf[o+8]||0;
  const nv=!!(raw&128);
  const code=raw&127;
  const spec=code?WHEN_LIST[code-1]:null;
  const slot=spec?{dow:spec.dow, time:spec.time, kind:spec.kind}:null;
  return {h:h, a:a, hg:hg, ag:ag, ph:ph, pa:pa, nv:nv, winner:winner, slot:slot};
}
function decodePlayed(text){
  initWhenCodes();
  const buf=b64d(text);
  const out=[];
  for (let i=0;i+8<buf.length;i+=9) out.push(decodeOnePlayed(buf, i));
  return out;
}
function encodeCup(cup){
  if (!cup) return null;
  const out={w:cup.winner?idNum(cup.winner):0, entrants:encodeIds(cup.entrants||[]), rounds:(cup.rounds||[]).map(function(r){
    const row={n:r.name, p:encodePlayed(r.played||[])};
    if (r.byes&&r.byes.length) row.b=encodeIds(r.byes);
    return row;
  })};
  if (cup.byes!=null) out.byes=cup.byes;
  if (cup.fill) out.fill=JSON.parse(JSON.stringify(cup.fill));
  if (cup.pots) out.pots={pro:encodeIds(cup.pots.pro||[]), amateur:encodeIds(cup.pots.amateur||[])};
  if (cup.slots) out.slots=(cup.slots||[]).map(function(s){ return [s.bl||'', s.id?idNum(s.id):0, s.how||'']; });
  if (cup.reasons) out.why=Object.keys(cup.reasons).map(function(id){ return [idNum(id), cup.reasons[id]]; });
  return out;
}
function decodeCup(raw){
  if (!raw) return null;
  initWhenCodes();
  const cup={winner:raw.w?numId(raw.w):'', rounds:(raw.rounds||[]).map(function(r){ return {name:r.n, played:decodePlayed(r.p), byes:r.b?decodeIds(r.b):[]}; }), entrants:decodeIds(raw.entrants||'')};
  if (raw.byes!=null) cup.byes=raw.byes;
  if (raw.fill) cup.fill=JSON.parse(JSON.stringify(raw.fill));
  if (raw.pots) cup.pots={pro:decodeIds(raw.pots.pro||''), amateur:decodeIds(raw.pots.amateur||'')};
  if (raw.slots) cup.slots=raw.slots.map(function(s){ return {bl:s[0], id:s[1]?numId(s[1]):'', how:s[2]||''}; });
  if (raw.why){
    cup.reasons={};
    raw.why.forEach(function(p){ if (p&&p[1]) cup.reasons[numId(p[0])]=p[1]; });
  }
  return cup;
}
function materializeLeague(pack){
  if (!pack) return [];
  const desc=Object.getOwnPropertyDescriptor(pack, 'matches');
  if (!desc || !desc.get) return pack.matches||(pack.matches=[]);
  const list=desc.get();
  delete pack.mx;
  delete pack.mt;
  delete pack.tt;
  ['tu','tw','tf','tb','ts','tx'].forEach(function(k){ delete pack[k]; });
  delete pack.matches;
  pack.matches=list;
  return list;
}
function refoldBook(){
  const prev=S.book;
  S.book={folded:{}, clubs:{}};
  try{
    (S.seasons||[]).forEach(foldSeason);
  }catch(e){
    S.book=prev;
    throw e;
  }
}
let reviseQuiet=0;
function reviseDone(season){
  if (!season || season.status!=='done') return;
  if (season.relegation && typeof season.relegation==='object'){
    ['L4NO','L4SW'].forEach(function(id){ ensureTie(season, id, false); });
  }
  try{ sealSeason(season); }catch(e){}
  if (reviseQuiet) return;
  try{ refoldBook(); }catch(e){}
  const i=(S.seasons||[]).indexOf(season);
  if (i>=0) pubCache[i]=null;
  try{ publishAnsehen(); }catch(e){}
  noteChange();
}
function touchSeason(){
  const season=cur();
  if (season && season.status==='done') reviseDone(season);
  else noteChange();
}
function defineLeague(pack, seasonName){
  if (!pack || !pack.mx || (Object.getOwnPropertyDescriptor(pack, 'matches')||{}).get) return;
  const mx=pack.mx, mt=pack.mt||0;
  const terms={tt:pack.tt||'', tu:pack.tu||null, tw:pack.tw||null, tf:pack.tf||null, tb:pack.tb||null, ts:pack.ts||null, tx:pack.tx||null};
  Object.defineProperty(pack, 'matches', {configurable:true, enumerable:false, get:function(){
    const list=decodeLeague(mx, seasonName, mt);
    applyTerms(list, terms);
    return list;
  }});
}
function defineUnter(u){
  if (!u) return;
  if (u.tb && !(Object.getOwnPropertyDescriptor(u, 'teams')||{}).get){
    const tb=u.tb;
    Object.defineProperty(u, 'teams', {configurable:true, enumerable:false, get:function(){ return decodeIds(tb); }});
  }
  if (u.tr && !(Object.getOwnPropertyDescriptor(u, 'table')||{}).get){
    const tr=u.tr;
    Object.defineProperty(u, 'table', {configurable:true, enumerable:false, get:function(){ return decodeTable(tr); }});
  }
  if (u.gs && !(Object.getOwnPropertyDescriptor(u, 'pack')||{}).get){
    const gs=u.gs;
    Object.defineProperty(u, 'pack', {configurable:true, enumerable:false, get:function(){ return goalsToPack(decodeIds(u.tb), gs); }});
  }
}
function defineCups(season){
  const holder=season.cups;
  if (!holder || !holder.cx || (Object.getOwnPropertyDescriptor(holder, 'dfb')||{}).get) return;
  const cx=holder.cx;
  let cache=null;
  function all(){
    if (!cache) cache={dfb:decodeCup(cx.dfb), land:{}, fixed:false};
    if (cx.land) Object.keys(cx.land).forEach(function(bl){ if (!cache.land[bl]) cache.land[bl]=decodeCup(cx.land[bl]); });
    if (!cache.fixed){
      Object.keys(cache.land).forEach(function(bl){ landFixHome(season, cache.land[bl]); });
      cache.fixed=true;
    }
    return cache;
  }
  Object.defineProperty(holder, 'dfb', {configurable:true, enumerable:false, get:function(){ return all().dfb; }});
  Object.defineProperty(holder, 'land', {configurable:true, enumerable:false, get:function(){ return all().land; }});
}
function sealSeason(season){
  if (!season || season.status!=='done') return;
  initWhenCodes();
  PY.forEach(function(l){
    const pack=season.leagues&&season.leagues[l.id];
    if (!pack || pack.mx) return;
    const enc=encodeLeague(pack.matches||[], season.name);
    const terms=encodeTerms(pack.matches||[]);
    const back=decodeLeague(enc.mx, season.name, enc.mt);
    applyTerms(back, terms);
    const src=pack.matches||[];
    if (back.length!==src.length) throw new Error('Liga '+l.id);
    for (let i=0;i<src.length;i++){
      const a=src[i], b=back[i];
      if (a.h!==b.h || a.a!==b.a || a.hg!==b.hg || a.ag!==b.ag || (a.md||0)!==(b.md||0)) throw new Error('Paarung '+season.name+' '+l.id);
      if (!!a.when!==!!b.when || (a.when && (a.when.date!==b.when.date || a.when.dow!==b.when.dow || a.when.time!==b.when.time || (a.when.kind||'')!==b.when.kind || !!a.when.simultaneous!==!!b.when.simultaneous))) throw new Error('Ansetzung '+season.name+' '+l.id);
      if (!sameTerm(a.term, b.term)) throw new Error('Terminierung '+season.name+' '+l.id);
    }
    pack.mx=enc.mx; pack.mt=enc.mt; pack.tt=terms.tt;
    ['tu','tw','tf','tb','ts','tx'].forEach(function(k){ if (terms[k]) pack[k]=terms[k]; else delete pack[k]; });
    delete pack.matches;
    defineLeague(pack, season.name);
  });
  (season.unter||[]).forEach(function(u){
    if (u.gs) return;
    const matches=u.matches||[];
    const teams=(u.teams||[]).slice();
    const table=(u.table||[]).slice();
    const gs=encodeGoals(matches);
    const pack=goalsToPack(teams, gs);
    if (pack.length!==matches.length) throw new Error('Amateur '+u.name);
    for (let i=0;i<matches.length;i++){
      const m=matches[i];
      if (pack[i][0]!==m.h || pack[i][1]!==m.a || pack[i][2]!==m.hg || pack[i][3]!==m.ag || pack[i][4]!==(m.md||0)) throw new Error('Amateurpaar '+u.name);
    }
    const tr=encodeTable(table);
    const back=decodeTable(tr);
    if (back.length!==table.length) throw new Error('Tabelle '+u.name);
    for (let i=0;i<table.length;i++){
      const a=table[i], b=back[i];
      if (a.id!==b.id || a.sp!==b.sp || a.s!==b.s || a.u!==b.u || a.n!==b.n || a.tg!==b.tg || a.gt!==b.gt || a.pkt!==b.pkt || a.pl!==b.pl || a.ppg!==b.ppg) throw new Error('Tabellenzeile '+u.name);
    }
    u.gs=gs; u.tr=tr; u.tb=encodeIds(teams);
    delete u.matches; delete u.pack; delete u.table; delete u.teams;
    defineUnter(u);
  });
  if (season.cups && !season.cups.cx){
    const src=season.cups;
    const cx={dfb:encodeCup(src.dfb), land:{}};
    Object.keys(src.land||{}).forEach(function(bl){ cx.land[bl]=encodeCup(src.land[bl]); });
    season.cups={cx:cx};
    defineCups(season);
    const dfb=season.cups.dfb, land=season.cups.land;
    function byeKey(cup){ return (cup&&cup.rounds||[]).map(function(r){ return (r.byes||[]).join(','); }).join('|'); }
    if ((src.dfb&&src.dfb.winner)!==(dfb&&dfb.winner)) throw new Error('DFB-Sieger');
    if (src.dfb && dfb.entrants.join()!==src.dfb.entrants.join()) throw new Error('DFB-Feld');
    if (src.dfb && byeKey(src.dfb)!==byeKey(dfb)) throw new Error('DFB-Freilos');
    Object.keys(src.land||{}).forEach(function(bl){
      if (!land[bl] || land[bl].winner!==src.land[bl].winner || land[bl].entrants.join()!==src.land[bl].entrants.join()) throw new Error('Land '+bl);
      if (byeKey(src.land[bl])!==byeKey(land[bl])) throw new Error('Freilos '+bl);
    });
  }
}
function teamGames(season, lid){
  const rows=season.tables&&season.tables[lid];
  let sp=0;
  (rows||[]).forEach(function(r){ if (r&&r.sp>sp) sp=r.sp; });
  return sp;
}
function playedCount(matches){
  let n=0;
  (matches||[]).forEach(function(m){ if (m&&m.hg!=null&&m.ag!=null) n++; });
  return n;
}
function fixturesCover(teams, matches){
  const n=teams.length;
  const need=n*(n-1);
  if (!matches||matches.length!==need) return false;
  const seen={};
  for (let i=0;i<matches.length;i++){
    const m=matches[i];
    if (!m||!m.h||!m.a||!(m.md>0)) return false;
    const k=m.h+'|'+m.a;
    if (seen[k]) return false;
    seen[k]=1;
  }
  for (let i=0;i<n;i++){
    for (let j=0;j<n;j++){
      if (i!==j && !seen[teams[i]+'|'+teams[j]]) return false;
    }
  }
  return true;
}
function placeOpen(existing, fresh, n){
  const days={};
  function bucket(d){ return days[d]||(days[d]=[]); }
  existing.forEach(function(m){
    if (!m||!(m.md>0)) return;
    bucket(m.md).push(m.h, m.a);
  });
  fresh.forEach(function(m){
    function free(d){
      const list=bucket(d);
      if (list.length>=n) return false;
      return list.indexOf(m.h)<0 && list.indexOf(m.a)<0;
    }
    let md=m.md||0;
    if (!(md>0) || !free(md)){
      md=0;
      for (let d=1;d<=n*2;d++) if (free(d)){ md=d; break; }
      if (!md) md=n*2+1;
    }
    m.md=md;
    bucket(md).push(m.h, m.a);
  });
}
// Ältere Spielstände lassen den Spielplan leer, solange kein Spieltag terminiert ist.
// Fehlende Paarungen kommen aus dem Kader. Gespeicherte Ergebnisse bleiben stehen.
function repairSeasonFixtures(season){
  if (!season||!season.leagues) return false;
  let changed=false;
  PY.forEach(function(l){
    const pack=season.leagues[l.id];
    if (!pack||!pack.teams||pack.teams.length<2) return;
    const desc=Object.getOwnPropertyDescriptor(pack, 'matches');
    if (desc&&desc.get) return;
    const teams=pack.teams;
    const existing=Array.isArray(pack.matches)?pack.matches:[];
    if (fixturesCover(teams, existing)) return;
    if (teamGames(season, l.id)>playedCount(existing)) return;
    const generated=leagueFixtures(teams);
    if (!existing.length){
      pack.matches=generated;
      changed=true;
      return;
    }
    const have={}, byGen={};
    generated.forEach(function(m){ byGen[m.h+'|'+m.a]=m; });
    let touched=false;
    existing.forEach(function(m){
      if (!m||!m.h||!m.a) return;
      have[m.h+'|'+m.a]=1;
      if (!(m.md>0) && byGen[m.h+'|'+m.a]){ m.md=byGen[m.h+'|'+m.a].md; touched=true; }
    });
    const fresh=generated.filter(function(m){ return !have[m.h+'|'+m.a]; });
    if (fresh.length){
      placeOpen(existing, fresh, teams.length);
      pack.matches=existing.concat(fresh);
      touched=true;
    }
    if (touched) changed=true;
  });
  return changed;
}
function hydrateSeason(season){
  if (!season) return season;
  initWhenCodes();
  PY.forEach(function(l){
    const pack=season.leagues&&season.leagues[l.id];
    if (pack) defineLeague(pack, season.name);
  });
  (season.unter||[]).forEach(defineUnter);
  defineCups(season);
  if (season.cups&&season.cups.land&&!season.cups.cx){
    Object.keys(season.cups.land).forEach(function(st){ landFixHome(season, season.cups.land[st]); });
  }
  if (repairSeasonFixtures(season)) persistMigrated=true;
  return season;
}
function packEntry(e, intern){
  if (!e) return null;
  if (e.len!=null) return [e.len|0, e.order|0, e.from|0, e.to|0, intern(e.season), intern(e.comp), intern(e.when||'')];
  return [e.gf|0, e.ga|0, intern(e.opp), intern(e.res), e.md|0, e.order|0, intern(e.season), intern(e.comp), intern(e.when||'')];
}
function unpackEntry(e, str){
  if (!e) return null;
  if (e.length===7) return {len:e[0], order:e[1], from:e[2], to:e[3], season:str(e[4]), comp:str(e[5]), when:str(e[6])};
  return {gf:e[0], ga:e[1], opp:str(e[2]), res:str(e[3]), md:e[4], order:e[5], season:str(e[6]), comp:str(e[7]), when:str(e[8])};
}
function packSink(s, intern){
  const rec=['win','loss','goals','sw','sd','sn'].map(function(k){ return packEntry(s.rec&&s.rec[k], intern); });
  const arch=['win','loss','goals','sw','sd','sn'].map(function(k){ return ((s.arch&&s.arch[k])||[]).map(function(e){ return packEntry(e, intern); }); });
  return [
    Object.keys(s.comps||{}).map(function(k){
      const c=s.comps[k];
      return [intern(k), intern(c.name), c.sort|0, c.sp|0, c.s|0, c.u|0, c.n|0, c.tg|0, c.gt|0, c.pkt|0];
    }),
    Object.keys(s.opps||{}).map(function(k){
      const o=s.opps[k];
      return [intern(k), o.sp|0, o.s|0, o.u|0, o.n|0, o.tg|0, o.gt|0, o.pkt|0];
    }),
    rec, arch
  ];
}
function unpackSink(row, str){
  const comps={}, opps={};
  (row[0]||[]).forEach(function(c){
    comps[str(c[0])]={name:str(c[1]), sort:c[2], sp:c[3], s:c[4], u:c[5], n:c[6], tg:c[7], gt:c[8], pkt:c[9]};
  });
  (row[1]||[]).forEach(function(o){
    opps[str(o[0])]={sp:o[1], s:o[2], u:o[3], n:o[4], tg:o[5], gt:o[6], pkt:o[7]};
  });
  const keys=['win','loss','goals','sw','sd','sn'];
  const rec={}, arch={};
  keys.forEach(function(k, i){ rec[k]=unpackEntry((row[2]||[])[i], str); arch[k]=((row[3]||[])[i]||[]).map(function(e){ return unpackEntry(e, str); }); });
  return {comps:comps, opps:opps, rec:rec, arch:arch};
}
function packStoredBook(book){
  const dict=[], map=Object.create(null);
  function intern(v){
    const s=v==null?'':String(v);
    if (map[s]==null){ map[s]=dict.length; dict.push(s); }
    return map[s];
  }
  const z={};
  Object.keys((book&&book.clubs)||{}).forEach(function(id){ z[id]=packSink(book.clubs[id], intern); });
  const folded={};
  Object.keys((book&&book.folded)||{}).forEach(function(k){ folded[k]=1; });
  return {folded:folded, d:dict, z:z};
}
function unpackStoredBook(raw){
  const dict=(raw&&raw.d)||[];
  function str(n){ return dict[n]!=null?dict[n]:''; }
  const clubs={};
  if (raw && raw.z) Object.keys(raw.z).forEach(function(id){ clubs[id]=unpackSink(raw.z[id], str); });
  else if (raw && raw.clubs) Object.keys(raw.clubs).forEach(function(id){ clubs[id]=raw.clubs[id]; });
  const folded={};
  Object.keys((raw&&raw.folded)||{}).forEach(function(k){ folded[k]=1; });
  return {folded:folded, clubs:clubs};
}
function exportStand(){
  const book=ensureBook();
  const out={kind:'fussballrechner-stand', version:1, seasons:JSON.parse(JSON.stringify(S.seasons||[])), view:S.view||0, book:packStoredBook(book), seen:view.seen==null?null:view.seen, hash:location.hash||''};
  const hist=window.FR_AN&&window.FR_AN.S&&window.FR_AN.S.pokalHistory;
  if (hist&&hist.length) out.pokalHistory=JSON.parse(JSON.stringify(hist));
  return out;
}
function validStand(data){
  if (!data || typeof data!=='object') return 'Die Datei ist kein Spielstand.';
  if (data.kind!=='fussballrechner-stand' || data.version!==1) return 'Die Datei ist kein Spielstand des Fußballrechners.';
  if (!Array.isArray(data.seasons) || !data.seasons.length || data.seasons.length>2000) return 'Der Spielstand enthält keine gültige Saisonliste.';
  for (let i=0;i<data.seasons.length;i++){
    const s=data.seasons[i];
    if (!s || !/^\d{4}\/\d{2}$/.test(String(s.name||''))) return 'Eine Saison hat einen ungültigen Namen.';
    if (!s.leagues || typeof s.leagues!=='object') return 'Einer Saison fehlen die Ligen.';
    if (s.status!=='running' && s.status!=='done') return 'Eine Saison hat einen ungültigen Status.';
  }
  if (data.view!=null && (!isFinite(data.view) || data.view<0 || data.view>=data.seasons.length)) return 'Die angezeigte Saison liegt außerhalb des Spielstands.';
  if (data.book!=null && typeof data.book!=='object') return 'Das Vereinsbuch ist ungültig.';
  if (data.hash!=null && typeof data.hash!=='string') return 'Die Ansicht ist ungültig.';
  return '';
}
function bookIsEmpty(book){
  return !book || !book.clubs || !Object.keys(book.clubs).length;
}
function adoptStand(data, quiet){
  const err=validStand(data);
  if (err) throw new Error(err);
  const seasons=data.seasons.map(function(s){ return hydrateSeason(JSON.parse(JSON.stringify(s))); });
  const book=unpackStoredBook(data.book||{});
  S={seasons:seasons, view:data.view|0, book:book};
  view.seen=data.seen==null?null:data.seen;
  pubCache=[];
  if (data.pokalHistory && window.FR_AN && window.FR_AN.S) window.FR_AN.S.pokalHistory=JSON.parse(JSON.stringify(data.pokalHistory));
  if (bookIsEmpty(S.book)){
    try{
      (S.seasons||[]).forEach(foldSeason);
      if (data.legacyStats) applyLegacyStats(data.legacyStats);
    }catch(e){}
  }
  let filled=false;
  try{ filled=ensureRunningCups(); }catch(e){ filled=false; }
  publishAnsehen();
  if (filled || data.legacyStats) persistMigrated=true;
  if (!quiet){
    if (data.hash && location.hash!==data.hash) location.hash=data.hash;
    else render();
    noteChange();
  }
}
function setSaveStatus(text, bad){
  const el=document.getElementById('saveState');
  if (!el) return;
  el.textContent=text;
  el.className='save-state'+(bad?' bad':'');
  el.title=text;
}
function openDialog(text, yesLabel, mode){
  const box=document.getElementById('standDialog');
  const node=document.getElementById('standText');
  const yes=document.getElementById('standYes');
  if (!box || !node || !yes) return;
  dialogMode=mode||'';
  node.textContent=text;
  yes.hidden=!yesLabel;
  if (yesLabel) yes.textContent=yesLabel;
  const no=document.getElementById('standNo');
  if (no) no.textContent=yesLabel?'Abbrechen':'Schließen';
  box.hidden=false;
}
function closeDialog(){
  const box=document.getElementById('standDialog');
  if (box) box.hidden=true;
}
function resetToFirst(){
  if (saveTimer){ clearTimeout(saveTimer); saveTimer=0; }
  S={seasons:[], view:0, book:{folded:{}, clubs:{}}};
  view.seen=null;
  view.md=1;
  view.club=null;
  view.opp=null;
  view.sheet='all';
  view.vi=null;
  view.clubTab='ueb';
  view.anClub=null;
  view.anGuide='1';
  view.mode='BL';
  view.sub=0;
  pubCache=[];
  const kern=window.FR_AN;
  kern.S.seasons=[{name:'2026/27', status:'running', leagues:{}, cups:{}}];
  kern.S.view=0;
  kern.S.chronicle=[];
  kern.S.pokalRuns=[];
  if (kern.S.pokalHistory) kern.S.pokalHistory=[];
  kern.touch();
  ensureSeason();
  publishAnsehen();
  const hash='#m/BL/0';
  if (location.hash!==hash) location.hash=hash;
  else render();
  if (!saveMuted && !standFrozen && typeof indexedDB!=='undefined' && standReady){
    setSaveStatus('Speichere…', false);
    saveNow();
  }
}
function confirmDialog(){
  const mode=dialogMode;
  dialogMode='';
  if (mode==='reset'){
    closeDialog();
    resetToFirst();
    return;
  }
  confirmImport();
}
function noteChange(){
  if (saveMuted || standFrozen || !standReady || typeof indexedDB==='undefined') return;
  if (saveTimer) clearTimeout(saveTimer);
  setSaveStatus('Speichere…', false);
  saveTimer=setTimeout(function(){ saveTimer=0; saveNow(); }, 200);
}
// Version 1 war zuerst der Speicher „kv“ und später „stand“, ohne Anhebung.
// Jede ältere Fassung legt „stand“ an. Neue Daten bleiben in diesem einen Speicher.
const STAND_DB_NAME='fussballrechner';
const STAND_DB_VERSION=2;
const LEGACY_LEAGUE={L3:'BL3', RLN:'RGN', RLNO:'RGNO', RLW:'RGW', RLS:'RGS'};
const LEGACY_NAME={
  OLN:'Oberliga Nord', OLNIW:'Oberliga Niedersachsen West', OLNIO:'Oberliga Niedersachsen Ost',
  OLNON:'Oberliga Nordost Staffel Nord', OLNOS:'Oberliga Nordost Staffel Süd', OLRH:'Oberliga Rheinland',
  OLWN:'Oberliga Westfalen/Nordhessen', OLSW:'Oberliga Südwest', OLBYN:'Oberliga Bayern Staffel Nord',
  OLBYS:'Oberliga Bayern Staffel Süd', OLBW:'Oberliga Baden-Württemberg'
};
const LEGACY_BY_NAME={
  'Bundesliga':'BL', '2. Bundesliga':'BL2', '3. Liga':'BL3', '3. Bundesliga':'BL3',
  '4. Liga Nordost':'L4NO', '4. Liga Südwest':'L4SW', 'Regionalliga Nord':'RGN',
  'Regionalliga Ost':'RGNO', 'Regionalliga Nordost':'RGNO', 'Regionalliga West':'RGW', 'Regionalliga Süd':'RGS'
};
function legacyCompKey(comp){
  return LEGACY_LEAGUE[comp]||comp;
}
function legacyCompName(comp){
  const key=legacyCompKey(comp);
  if (L[key]) return L[key].name;
  if (key==='dfb') return 'DFB-Pokal';
  if (String(key).indexOf('land:')===0) return 'Landespokal '+key.slice(5);
  return LEGACY_NAME[key]||String(key||'Wettbewerb');
}
function legacyCompSort(comp){
  const key=legacyCompKey(comp);
  if (L[key]) return L[key].level*100;
  if (key==='dfb') return 800;
  if (String(key).indexOf('land:')===0) return 900;
  return 500;
}
function legacyStatRows(stats){
  if (!stats) return [];
  if (Array.isArray(stats.c)) return stats.c.map(function(r){
    return {id:r[0], comp:legacyCompKey(r[1]), sp:r[2]|0, s:r[3]|0, u:r[4]|0, n:r[5]|0, tg:r[6]|0, gt:r[7]|0, pkt:r[8]|0};
  });
  const rows=[];
  Object.keys(stats.c||{}).forEach(function(id){
    Object.keys(stats.c[id]||{}).forEach(function(comp){
      const b=stats.c[id][comp]||{};
      rows.push({id:id, comp:legacyCompKey(comp), sp:b.sp|0, s:b.s|0, u:b.u|0, n:b.n|0, tg:b.tg|0, gt:b.gt|0, pkt:b.pkt|0});
    });
  });
  return rows;
}
function subtractLiveSeason(season, bumped){
  if (!season || season.status==='done' || !bumped) return;
  const events=seasonEvents(season);
  const ids={};
  events.forEach(function(ev){ if (ev.h) ids[ev.h]=1; if (ev.a) ids[ev.a]=1; });
  Object.keys(ids).forEach(function(id){
    if (!TEAMS[id]) return;
    const fake=emptySink();
    applyClub(fake, events, id, season.name);
    const sink=ensureBook().clubs[id];
    if (!sink) return;
    Object.keys(fake.comps).forEach(function(comp){
      if (!bumped[id+'|'+comp]) return;
      const cur=sink.comps[comp], sub=fake.comps[comp];
      if (!cur || !sub) return;
      cur.sp-=sub.sp; cur.s-=sub.s; cur.u-=sub.u; cur.n-=sub.n;
      cur.tg-=sub.tg; cur.gt-=sub.gt; cur.pkt-=sub.pkt;
      if (cur.sp<=0) delete sink.comps[comp];
    });
  });
}
function applyLegacyStats(stats){
  const bumped={};
  legacyStatRows(stats).forEach(function(r){
    if (!r.id || !TEAMS[r.id] || !r.comp) return;
    const sink=clubSink(r.id);
    const cur=sink.comps[r.comp];
    if (cur && cur.sp>=r.sp) return;
    sink.comps[r.comp]={name:legacyCompName(r.comp), sort:legacyCompSort(r.comp), sp:r.sp, s:r.s, u:r.u, n:r.n, tg:r.tg, gt:r.gt, pkt:r.pkt};
    bumped[r.id+'|'+r.comp]=1;
  });
  const live=(S.seasons||[])[(S.seasons||[]).length-1];
  subtractLiveSeason(live, bumped);
}
function unpackChronicle(list){
  return (list||[]).map(function(c){
    if (Array.isArray(c)) return {season:c[0], id:c[1], liga:c[2], ebene:c[3], n:c[4], pl:c[5], pts:c[6]};
    return c;
  }).filter(function(c){ return c && c.season && c.id; });
}
function legacyRows(rows){
  if (!rows || !rows.length) return [];
  if (Array.isArray(rows[0])) return rows.map(function(r){
    return {id:r[0], pl:r[1]||0, sp:r[2]|0, s:r[3]|0, u:r[4]|0, n:r[5]|0, tg:r[6]|0, gt:r[7]|0, pkt:r[8]|0};
  });
  return rows.map(function(r){
    return {id:r.id, pl:r.pl||0, sp:r.sp|0, s:r.s|0, u:r.u|0, n:r.n|0, tg:r.tg|0, gt:r.gt|0, pkt:r.pkt|0};
  });
}
function legacyPlayed(list){
  const out=[];
  (list||[]).forEach(function(m){
    if (!m) return;
    let h, a, hg, ag, ph, pa;
    if (Array.isArray(m)){
      h=m[0]; a=m[1]; hg=m[2]; ag=m[3]; ph=m[5]; pa=m[6];
    } else {
      h=m.h; a=m.a; hg=m.hg; ag=m.ag; ph=m.ph!=null?m.ph:m.peh; pa=m.pa!=null?m.pa:m.pea;
    }
    if (!h || !a || !TEAMS[h] || !TEAMS[a]) return;
    let winner=m.winner||'';
    if (!winner && hg!=null && ag!=null && hg!==''){
      if (+hg>+ag) winner=h;
      else if (+ag>+hg) winner=a;
      else if (ph!=null && pa!=null && +ph!==+pa) winner=+ph>+pa?h:a;
    }
    const row={h:h, a:a, hg:hg==null||hg===''?null:+hg, ag:ag==null||ag===''?null:+ag, winner:winner};
    if (ph!=null && ph!=='') row.ph=+ph;
    if (pa!=null && pa!=='') row.pa=+pa;
    out.push(row);
  });
  return out;
}
function legacyCup(cup){
  if (!cup || typeof cup!=='object') return null;
  const rounds=(cup.rounds||[]).map(function(r){
    const played=legacyPlayed(r.played||r.matches||[]);
    return {name:r.name||r.n||'', played:played};
  }).filter(function(r){ return r.name || r.played.length; });
  let winner=cup.winner||'';
  if (!winner){
    const fin=rounds.filter(function(r){ return r.name==='Finale'; })[0];
    const m=fin && fin.played[0];
    if (m) winner=m.winner||'';
  }
  const entrants=[];
  (cup.entrants||[]).forEach(function(id){ if (TEAMS[id] && entrants.indexOf(id)<0) entrants.push(id); });
  const out={winner:winner, rounds:rounds, entrants:entrants};
  if (cup.byes!=null) out.byes=cup.byes;
  if (cup.fill) out.fill=JSON.parse(JSON.stringify(cup.fill));
  else if (cup.landFill) out.fill=JSON.parse(JSON.stringify(cup.landFill));
  return out;
}
function legacyMatches(teams, lg){
  if (lg && lg.matches && lg.matches.length){
    return lg.matches.map(function(m){
      if (!m || !TEAMS[m.h] || !TEAMS[m.a]) return null;
      const row={h:m.h, a:m.a, hg:m.hg==null?null:m.hg, ag:m.ag==null?null:m.ag, md:m.md||1};
      return row;
    }).filter(Boolean);
  }
  if (!lg || !lg.md) return [];
  const out=[];
  lg.md.forEach(function(day, mi){
    (day||[]).forEach(function(m){
      if (!m) return;
      let h, a, hg, ag;
      if (typeof m[0]==='number' && teams && teams[m[0]]!=null){ h=teams[m[0]]; a=teams[m[1]]; hg=m[2]; ag=m[3]; }
      else if (typeof m[0]==='string'){ h=m[0]; a=m[1]; hg=m[2]; ag=m[3]; }
      else return;
      if (!TEAMS[h] || !TEAMS[a]) return;
      const row={h:h, a:a, md:mi+1};
      if (hg!=null && hg!=='') row.hg=+hg;
      if (ag!=null && ag!=='') row.ag=+ag;
      out.push(row);
    });
  });
  return out;
}
function legacySeason(s, chronicle){
  if (!s || !/^\d{4}\/\d{2}$/.test(String(s.name||''))) return null;
  const status=s.status==='running'?'running':'done';
  const used={};
  const leagues={};
  const unter=[];
  function takeTeams(list){
    const out=[];
    (list||[]).forEach(function(id){
      if (!TEAMS[id] || hidden(TEAMS[id]) || used[id]) return;
      used[id]=1;
      out.push(id);
    });
    return out;
  }
  Object.keys(s.leagues||{}).forEach(function(id){
    const lg=s.leagues[id];
    if (!lg) return;
    const mapped=LEGACY_LEAGUE[id]||id;
    const teams=takeTeams(lg.teams);
    const matches=legacyMatches(lg.teams, lg).filter(function(m){ return teams.indexOf(m.h)>=0 && teams.indexOf(m.a)>=0; });
    if (L[mapped]){
      if (!leagues[mapped]) leagues[mapped]={teams:[], matches:[]};
      teams.forEach(function(tid){ if (leagues[mapped].teams.indexOf(tid)<0) leagues[mapped].teams.push(tid); });
      matches.forEach(function(m){ leagues[mapped].matches.push(m); });
    } else if (teams.length){
      unter.push({id:id, name:LEGACY_NAME[id]||('Amateurliga '+id), level:6, parent:'', teams:teams, matches:matches});
    }
  });
  Object.keys(s.pools||{}).forEach(function(id){
    const teams=takeTeams(s.pools[id]);
    if (teams.length) unter.push({id:id, name:'Amateurliga', level:7, parent:'', teams:teams, matches:[]});
  });
  PY.forEach(function(l){
    if (!leagues[l.id]) leagues[l.id]={teams:[], matches:[]};
  });
  const tables={};
  Object.keys(leagues).forEach(function(id){
    const pack=leagues[id];
    const played=pack.matches.filter(function(m){ return m.hg!=null && m.ag!=null; });
    if (played.length) tables[id]=tableOf(pack.teams, played);
  });
  Object.keys(s.leagues||{}).forEach(function(id){
    const mapped=LEGACY_LEAGUE[id]||id;
    if (!L[mapped] || (tables[mapped] && tables[mapped].length)) return;
    const lg=s.leagues[id];
    const rows=legacyRows(lg && lg.tables && (lg.tables.all||lg.tables)).filter(function(r){ return TEAMS[r.id]; });
    if (rows.length) tables[mapped]=rows;
  });
  (chronicle||[]).forEach(function(c){
    if (!c || c.season!==s.name || !TEAMS[c.id]) return;
    const id=LEGACY_BY_NAME[c.liga];
    if (!id || (tables[id] && tables[id].length)) return;
    const row={id:c.id, pl:c.pl||0, sp:0, s:0, u:0, n:0, tg:0, gt:0, pkt:c.pts||0};
    tables[id]=tables[id]||[];
    tables[id].push(row);
    if (!leagues[id]) leagues[id]={teams:[], matches:[]};
    if (leagues[id].teams.indexOf(c.id)<0) leagues[id].teams.push(c.id);
  });
  Object.keys(tables).forEach(function(id){
    tables[id].sort(function(a, b){ return (a.pl||0)-(b.pl||0); });
  });
  const cups={dfb:null, land:{}};
  if (s.cups){
    cups.dfb=legacyCup(s.cups.dfb);
    Object.keys(s.cups.land||{}).forEach(function(bl){ const cup=legacyCup(s.cups.land[bl]); if (cup) cups.land[bl]=cup; });
  }
  const hasCup=!!(cups.dfb || Object.keys(cups.land).length);
  return {name:s.name, status:status, leagues:leagues, unter:unter, tables:tables, cups:hasCup?cups:null, relegation:{}};
}
function stateFromSplit(entries){
  const meta=entries['frsplit:meta'];
  if (!meta || !(meta.n>0)) return null;
  const seasons=[];
  for (let i=0;i<meta.n;i++) if (entries['frsplit:s:'+i]) seasons.push(entries['frsplit:s:'+i]);
  const chronicle=[];
  (meta.chronKeys||[]).forEach(function(k){ unpackChronicle(entries['frsplit:c:'+k]).forEach(function(c){ chronicle.push(c); }); });
  return {seasons:seasons, view:meta.view|0, chronicle:chronicle, pokalHistory:meta.pokalHistory||[], stats:meta.stats||null};
}
function stateFromPacked(raw){
  let d=raw;
  if (typeof d==='string'){ try{ d=JSON.parse(d); }catch(e){ return null; } }
  if (!d || !d.seasons) return null;
  return {seasons:d.seasons, view:d.view|0, chronicle:unpackChronicle(d.chronicle), pokalHistory:d.pokalHistory||[], stats:d.stats||null};
}
function asStand(value){
  if (value && value.kind==='fussballrechner-stand' && !validStand(value)) return value;
  return null;
}
function legacyToStand(state){
  if (!state) return null;
  const chronicle=state.chronicle||[];
  const seasons=[];
  (state.seasons||[]).forEach(function(s){
    const conv=legacySeason(s, chronicle);
    if (conv) seasons.push(conv);
  });
  if (!seasons.length) return null;
  let view=state.view|0;
  if (view<0 || view>=seasons.length) view=seasons.length-1;
  const doc={kind:'fussballrechner-stand', version:1, seasons:seasons, view:view, book:{folded:{}, d:[], z:{}}, seen:null, hash:''};
  if (state.pokalHistory && state.pokalHistory.length) doc.pokalHistory=JSON.parse(JSON.stringify(state.pokalHistory));
  if (state.stats) doc.legacyStats=state.stats;
  if (validStand(doc)) return null;
  return doc;
}
function legacyStandFromEntries(entries){
  entries=entries||{};
  if (entries['frsplit:meta']){
    const doc=legacyToStand(stateFromSplit(entries));
    if (doc) return doc;
  }
  const keys=Object.keys(entries);
  for (let i=0;i<keys.length;i++){
    const ready=asStand(entries[keys[i]]);
    if (ready) return JSON.parse(JSON.stringify(ready));
  }
  if (entries['fussballrechner_v3']) return legacyToStand(stateFromPacked(entries['fussballrechner_v3']));
  return null;
}
function noteBlocked(){
  setSaveStatus('Anderes Tab', true);
  if (dialogMode && dialogMode!=='blocked') return;
  openDialog('Der Spielstand ist in einem anderen Tab geöffnet. Schließe das andere Tab. Es wird nichts gelöscht.', '', 'blocked');
}
function noteVersionChange(){
  standFrozen=true;
  setSaveStatus('Anderes Tab', true);
  openDialog('Ein anderes Tab aktualisiert den Spielstand. Dieser Tab speichert nicht mehr, damit nichts überschrieben wird. Exportiere die Datei, wenn hier neuere Änderungen sind. Es wird nichts gelöscht.', '');
}
function upgradeGameDB(db, tx){
  if (!db.objectStoreNames.contains('stand')) db.createObjectStore('stand');
  if (!db.objectStoreNames.contains('kv')) return;
  const stand=tx.objectStore('stand');
  const kv=tx.objectStore('kv');
  const bag={};
  let scanned=false, have=false, current;
  function finish(){
    if (!scanned || !have || current!=null) return;
    let doc=null;
    try{ doc=legacyStandFromEntries(bag); }catch(e){ doc=null; }
    if (doc) stand.put(doc, 'aktuell');
    else if (Object.keys(bag).length) stand.put(Object.keys(bag).length, 'legacy-unreadable');
  }
  const got=stand.get('aktuell');
  got.onsuccess=function(){ current=got.result===undefined?null:got.result; have=true; finish(); };
  got.onerror=function(){ current=null; have=true; finish(); };
  const cur=kv.openCursor();
  cur.onsuccess=function(){
    const row=cur.result;
    if (row){ bag[String(row.key)]=row.value; row.continue(); return; }
    scanned=true;
    finish();
  };
}
function openGameDB(name){
  return new Promise(function(resolve, reject){
    let settled=false;
    const req=indexedDB.open(name, STAND_DB_VERSION);
    req.onupgradeneeded=function(ev){
      upgradeGameDB(req.result, ev.target.transaction);
    };
    req.onblocked=function(){
      if (name===STAND_DB_NAME) noteBlocked();
    };
    req.onsuccess=function(){
      const db=req.result;
      db.onversionchange=function(){
        try{ db.close(); }catch(err){}
        if (name!==STAND_DB_NAME) return;
        if (standConn===db) standConn=null;
        noteVersionChange();
      };
      if (settled) return;
      settled=true;
      if (name===STAND_DB_NAME && dialogMode==='blocked'){ dialogMode=''; closeDialog(); }
      resolve(db);
    };
    req.onerror=function(){
      if (settled) return;
      settled=true;
      reject(req.error||new Error('IndexedDB'));
    };
  });
}
function standDB(){
  if (standFrozen) return Promise.reject(new Error('Der Spielstand ist in einem anderen Tab geöffnet. Es wird nichts gelöscht.'));
  if (standConn) return Promise.resolve(standConn);
  if (standOpening) return standOpening;
  standOpening=openGameDB(STAND_DB_NAME).then(function(db){
    standConn=db;
    standOpening=null;
    return db;
  }, function(err){
    standOpening=null;
    throw err;
  });
  return standOpening;
}
function idbStore(db, mode){
  if (!db.objectStoreNames.contains('stand')) throw new Error('Der Speicher stand fehlt.');
  return db.transaction('stand', mode);
}
function idbPut(data){
  return standDB().then(function(db){
    return new Promise(function(resolve, reject){
      let tx;
      try{ tx=idbStore(db, 'readwrite'); }
      catch(e){ reject(e); return; }
      tx.objectStore('stand').put(data, 'aktuell');
      tx.oncomplete=function(){ resolve(); };
      tx.onerror=function(){ reject(tx.error||new Error('Schreiben')); };
      tx.onabort=function(){ reject(tx.error||new Error('Schreiben')); };
    });
  });
}
function idbGetKey(key){
  return standDB().then(function(db){
    return new Promise(function(resolve, reject){
      let tx;
      try{ tx=idbStore(db, 'readonly'); }
      catch(e){ reject(e); return; }
      const req=tx.objectStore('stand').get(key);
      req.onsuccess=function(){ resolve(req.result==null?null:req.result); };
      req.onerror=function(){ reject(req.error||new Error('Lesen')); };
    });
  });
}
function idbGet(){
  return idbGetKey('aktuell');
}
function readLocalLegacy(){
  try{
    const raw=localStorage.getItem('fussballrechner_v3');
    if (!raw) return null;
    const doc=legacyToStand(stateFromPacked(raw));
    return doc && !validStand(doc)?doc:null;
  }catch(e){ return null; }
}
function gzipText(text){
  if (typeof CompressionStream==='undefined') return Promise.resolve(null);
  const stream=new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(stream).arrayBuffer().then(function(buf){ return new Uint8Array(buf); });
}
function ungzipBytes(bytes){
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}
function parseSaved(raw){
  if (!raw) return Promise.resolve(null);
  if (raw.kind) return Promise.resolve(raw);
  const bytes=raw instanceof Uint8Array?raw:(raw instanceof ArrayBuffer?new Uint8Array(raw):null);
  if (bytes && bytes.length>2 && bytes[0]===0x1f && bytes[1]===0x8b) return ungzipBytes(bytes).then(function(text){ return JSON.parse(text); });
  return Promise.reject(new Error('Der gespeicherte Spielstand hat ein unbekanntes Format.'));
}
function saveFail(err){
  setSaveStatus('Speichern fehlgeschlagen', true);
  openDialog('Der Spielstand konnte nicht gespeichert werden. '+String(err&&err.message||err)+' Exportiert die Datei, damit nichts verloren geht.', '');
}
function saveNow(){
  if (saveMuted || standFrozen || typeof indexedDB==='undefined') return;
  const gen=++saveGen;
  let text;
  try{ text=JSON.stringify(exportStand()); }
  catch(e){ saveFail(e); return; }
  gzipText(text).then(function(bytes){
    if (gen!==saveGen) return null;
    return idbPut(bytes||JSON.parse(text));
  }).then(function(wrote){
    if (gen!==saveGen || wrote===null) return;
    setSaveStatus('Gespeichert', false);
  }, function(err){
    if (gen!==saveGen) return;
    saveFail(err);
  });
}
function downloadBlob(blob, name){
  const a=document.createElement('a');
  const url=URL.createObjectURL(blob);
  a.href=url;
  a.download=name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
}
function exportFile(){
  let text;
  try{ text=JSON.stringify(exportStand()); }
  catch(e){ setSaveStatus('Export fehlgeschlagen', true); openDialog('Der Spielstand konnte nicht exportiert werden. '+String(e&&e.message||e), ''); return; }
  gzipText(text).then(function(bytes){
    if (bytes) downloadBlob(new Blob([bytes], {type:'application/gzip'}), 'fussballrechner-spielstand.json.gz');
    else downloadBlob(new Blob([text], {type:'application/json'}), 'fussballrechner-spielstand.json');
  }, function(err){
    setSaveStatus('Export fehlgeschlagen', true);
    openDialog('Der Spielstand konnte nicht exportiert werden. '+String(err&&err.message||err), '');
  });
}
function offerImport(data){
  const err=validStand(data);
  if (err){ setSaveStatus('Import fehlgeschlagen', true); openDialog(err, ''); return; }
  importPending=data;
  const last=data.seasons[data.seasons.length-1];
  openDialog('Dieser Spielstand hat '+data.seasons.length+' '+(data.seasons.length===1?'Saison':'Saisons')+', zuletzt '+expandSeason(last.name)+'. Er ersetzt den aktuellen Spielstand.', 'Ersetzen');
}
function readImport(file){
  if (!file) return;
  const reader=new FileReader();
  reader.onload=function(){
    const buf=new Uint8Array(reader.result);
    const done=function(data){ offerImport(data); };
    const fail=function(){ setSaveStatus('Import fehlgeschlagen', true); openDialog('Die Datei ist kein lesbarer Spielstand.', ''); };
    if (buf.length>2 && buf[0]===0x1f && buf[1]===0x8b){
      ungzipBytes(buf).then(function(text){ done(JSON.parse(text)); }).catch(fail);
      return;
    }
    try{ done(JSON.parse(new TextDecoder().decode(buf))); }
    catch(e){ fail(); }
  };
  reader.onerror=function(){ setSaveStatus('Import fehlgeschlagen', true); openDialog('Die Datei konnte nicht gelesen werden.', ''); };
  reader.readAsArrayBuffer(file);
}
function confirmImport(){
  const data=importPending;
  importPending=null;
  closeDialog();
  if (!data) return;
  try{ adoptStand(data, false); }
  catch(e){ setSaveStatus('Import fehlgeschlagen', true); openDialog(String(e&&e.message||e), ''); }
}
function standProof(simTimes){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view, book:S.book, seen:view.seen, opp:view.opp};
  try{
    const probeBook=packStoredBook(ensureBook());
    const backBook=unpackStoredBook(probeBook);
    if (JSON.stringify(ensureBook().clubs)!==JSON.stringify(backBook.clubs) || JSON.stringify(ensureBook().folded)!==JSON.stringify(backBook.folded)) fails.push('Buchform');
    const exp=exportStand();
    const text=JSON.stringify(exp);
    if (text.length>S.seasons.length*700*1024) fails.push('Speicher '+text.length);
    if (validStand(exp)) fails.push('gültig '+validStand(exp));
    const badKind=JSON.parse(text); badKind.kind='x';
    if (!validStand(badKind)) fails.push('Art');
    const badName=JSON.parse(text); badName.seasons[0].name='nein';
    if (!validStand(badName)) fails.push('Name');
    const copy=JSON.parse(text);
    function sample(){
      const lid=PY[0].id;
      const ids=cur().leagues[lid].teams;
      const id=ids[0], opp=ids[1];
      const state=(amateurStates()[0]||{}).name||'';
      const prev=view.opp;
      view.opp=opp;
      const html=[tableHTML(lid), ewigHTML(lid), leagueRecordsHTML(lid), state?amateurRecordsHTML(state):'', clubCompareHTML(id), String(ansehenValue(id)), JSON.stringify(clubModel(id).rec)].join('\n');
      view.opp=prev;
      return html;
    }
    function termBits(season){
      const bits=[];
      PY.forEach(function(l){
        const pack=season.leagues&&season.leagues[l.id];
        (pack&&pack.matches||[]).forEach(function(m){
          const t=m.term||{};
          bits.push([l.id, m.md, m.h, m.a, t.ok?1:0, t.how||'', t.slot||'', t.was||'', t.ph==null?'':t.ph, t.pa==null?'':t.pa, t.fix||''].join(' '));
        });
      });
      return bits.join('\n');
    }
    function carry(){
      return (S.seasons||[]).map(function(s){
        return s.name+'\n'+JSON.stringify(s.relegation==null?null:s.relegation)+'\n'+termBits(s);
      }).join('\n');
    }
    const carried=carry();
    const lid=(PY.filter(function(l){ return l.share; })[0]||PY[0]).id;
    const termBefore=terminHTML(lid, cur());
    const before=sample();
    adoptStand(copy, true);
    if (sample()!==before) fails.push('Ansicht');
    if (carry()!==carried) fails.push('Relegation');
    if (terminHTML(lid, cur())!==termBefore) fails.push('Terminierung');
    const aged=JSON.parse(text);
    delete aged.seasons[0].relegation;
    PY.forEach(function(l){ if (aged.seasons[0].leagues[l.id]) delete aged.seasons[0].leagues[l.id].tt; });
    if (validStand(aged)) fails.push('Altstand');
    hydrateSeason(aged.seasons[0]);
    const exp2=exportStand();
    if (JSON.stringify(exp2.seasons)!==JSON.stringify(exp.seasons) || JSON.stringify(exp2.book)!==JSON.stringify(exp.book) || exp2.view!==exp.view) fails.push('Rundlauf');
    if (simTimes && simTimes.length>=8){
      function avg(list){ return list.reduce(function(s, n){ return s+n; }, 0)/list.length; }
      const early=avg(simTimes.slice(0, 3)), late=avg(simTimes.slice(-3));
      if (late>early*3+250) fails.push('Zeit '+Math.round(early)+'/'+Math.round(late));
    }
    let planted=null;
    (S.seasons||[]).forEach(function(season){
      if (planted) return;
      ['L4NO','L4SW'].forEach(function(id){
        if (planted || !L[id]) return;
        const spec=playoffRows(season, id, false);
        if (spec&&spec.rows) planted={season:season, id:id, spec:spec};
      });
    });
    if (!planted) fails.push('Relegation Paar');
    else {
      const ends=orderPlayoff(planted.spec.rows);
      const home=ends.home, away=ends.away;
      const clone=JSON.parse(JSON.stringify(planted.season));
      clone.relegation=clone.relegation||{};
      clone.relegation[planted.id]={
        home:home, away:away,
        legs:[{h:home, a:away, hg:1, ag:1},{h:away, a:home, hg:1, ag:1}],
        nv:true, ph:5, pa:4, winner:null
      };
      tieNormalize(clone.relegation[planted.id]);
      const hold={seasons:S.seasons, view:S.view, seen:view.seen};
      S.seasons=[hydrateSeason(clone)];
      S.view=0;
      view.seen=0;
      const relLid=childIds(planted.id)[0];
      const face=relegationHTML(relLid);
      if (face.indexOf('5:4')<0 || face.indexOf('i.E.')<0) fails.push('Elfmeteranzeige');
      adoptStand(JSON.parse(JSON.stringify(exportStand())), true);
      if (relegationHTML(relLid)!==face) fails.push('Relegation i.E.');
      const back=cur().relegation&&cur().relegation[planted.id];
      if (!back || back.nv!==true || back.ph!==5 || back.pa!==4 || back.legs[0].hg!==1 || back.legs[1].ag!==1 || !back.winner) fails.push('Relegation Zahlen');
      S.seasons=hold.seasons; S.view=hold.view; view.seen=hold.seen;
      pubCache=[];
    }
  }catch(e){ fails.push('Stand '+String(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book; view.seen=keep.seen; view.opp=keep.opp;
  pubCache=[];
  return fails;
}
function sampleLegacyEntries(){
  const bayern=Object.keys(TEAMS).filter(function(id){
    return TEAMS[id] && TEAMS[id].bl==='Bayern' && !hidden(TEAMS[id]) && id!=='t002' && id!=='t003';
  }).slice(0, 8);
  const done={
    name:'2025/26', status:'done',
    leagues:{BL:{teams:['t002','t003'], md:[[[0, 1, 5, 0]]]}},
    cups:{
      dfb:{rounds:[{name:'Finale', matches:[{h:'t002', a:'t003', hg:2, ag:0}]}]},
      land:{Bayern:{rounds:[{name:'Finale', matches:[[bayern[0], bayern[1], 1, 0]]}]}}
    }
  };
  const running={
    name:'2026/27', status:'running',
    leagues:{
      BL:{teams:['t002','t003'], md:[[[0, 1, 3, 1]]]},
      RGS:{teams:bayern}
    }
  };
  return {
    bayern:bayern,
    entries:{
      'frsplit:meta':{n:2, view:1, chronKeys:[0], runKeys:[], h2hN:0, pokalHistory:[{season:'2025/26', dfb:'t002'}], stats:{c:[['t002','BL',3,3,0,0,9,1,9]], p:[]}},
      'frsplit:c:0':[['2025/26','t002','Bundesliga',1,2,1,9]],
      'frsplit:s:0':done,
      'frsplit:s:1':running
    }
  };
}
function migrateProof(){
  const fails=[];
  const keep={seasons:S.seasons, view:S.view, book:S.book, seen:view.seen, opp:view.opp, sheet:view.sheet};
  const pending=persistMigrated;
  try{
    S={seasons:[], view:0, book:{folded:{}, clubs:{}}};
    view.seen=null;
    ensureSeason();
    const live=cur();
    const played=live.leagues.BL.matches[0];
    played.hg=4; played.ag=0;
    const home=played.h;
    const sink=emptySink();
    sink.comps.BL={name:'Bundesliga', sort:100, sp:1, s:1, u:0, n:0, tg:4, gt:0, pkt:3};
    ensureBook().clubs[home]=sink;
    const old=exportStand();
    old.seasons[0].cups=null;
    if (validStand(old)) fails.push('Altimport '+validStand(old));
    adoptStand(old, true);
    if (cur().leagues.BL.matches[0].hg!==4 || cur().leagues.BL.matches[0].ag!==0) fails.push('Ergebnis weg');
    const kept=ensureBook().clubs[home];
    if (!kept || !kept.comps.BL || kept.comps.BL.pkt!==3) fails.push('Buch weg');
    if (!cur().cups || !cur().cups.land || !Object.keys(cur().cups.land).length) fails.push('Landespokal fehlt');
    if (!cur().cups.dfb || !(cur().cups.dfb.rounds||[]).length) fails.push('DFB fehlt');
    const winner=cur().cups.dfb.winner;
    const lands=Object.keys(cur().cups.land).sort().join();
    const again=JSON.parse(JSON.stringify(exportStand()));
    if (validStand(again)) fails.push('Rundlauf gültig '+validStand(again));
    adoptStand(again, true);
    if (cur().leagues.BL.matches[0].hg!==4 || cur().leagues.BL.matches[0].h!==home) fails.push('Rundlauf Ergebnis');
    if (!ensureBook().clubs[home] || ensureBook().clubs[home].comps.BL.pkt!==3) fails.push('Rundlauf Buch');
    if (cur().cups.dfb.winner!==winner || Object.keys(cur().cups.land).sort().join()!==lands) fails.push('Rundlauf Pokal');
    const sample=sampleLegacyEntries();
    if (sample.bayern.length<2) fails.push('Bayern zu wenig');
    const legacy=legacyStandFromEntries(sample.entries);
    if (!legacy || validStand(legacy)) fails.push('Altbestand '+(legacy?validStand(legacy):'leer'));
    else {
      adoptStand(legacy, true);
      const past=S.seasons[0];
      const now=S.seasons[1];
      const goal=now && now.leagues.BL && now.leagues.BL.matches && now.leagues.BL.matches[0];
      if (!goal || goal.h!=='t002' || goal.a!=='t003' || goal.hg!==3 || goal.ag!==1) fails.push('Alt Ergebnis');
      if (!past || !past.cups || !past.cups.dfb || past.cups.dfb.winner!=='t002') fails.push('Alt DFB');
      if (!past.cups.land || !past.cups.land.Bayern || past.cups.land.Bayern.winner!==sample.bayern[0]) fails.push('Alt Land');
      const hist=clubPast('t002');
      if (!hist.some(function(r){ return r.season==='2025/26' && r.pl===1; })) fails.push('Historie');
      const book=ensureBook().clubs.t002;
      if (!book || !book.comps.BL || book.comps.BL.sp!==2 || book.comps.BL.pkt!==6) fails.push('Statistik '+(book&&book.comps.BL&&book.comps.BL.sp));
      const liveBook=clubModel('t002');
      const bl=liveBook.comps.BL;
      if (!bl || bl.sp!==3 || bl.pkt!==9) fails.push('Laufend '+(bl&&bl.sp));
      if (!book.rec || !book.rec.win || book.rec.win.gf!==5) fails.push('Rekord');
      if (!now.cups || !now.cups.land || !now.cups.land.Bayern) fails.push('Laufender Landespokal');
      if (!now.cups.dfb || !(now.cups.dfb.rounds||[]).length) fails.push('Laufender DFB');
      const round=JSON.parse(JSON.stringify(exportStand()));
      adoptStand(round, true);
      if (S.seasons[1].leagues.BL.matches[0].hg!==3) fails.push('Alt Rundlauf');
      if (S.seasons[0].cups.land.Bayern.winner!==sample.bayern[0]) fails.push('Alt Pokal Rundlauf');
    }
    const parked=legacySeason({
      name:'2024/25', status:'done',
      leagues:{BL:{teams:['t002','t003'], tables:{all:[
        {id:'t002', pl:1, sp:34, s:20, u:4, n:10, tg:60, gt:30, pkt:64},
        {id:'t003', pl:2, sp:34, s:10, u:4, n:20, tg:30, gt:60, pkt:34}
      ]}}}
    }, []);
    if (!parked || !parked.tables.BL || parked.tables.BL[0].pkt!==64) fails.push('Tabelle alt');
    else {
      const sheet=view.sheet, seen=view.seen;
      view.sheet='all'; view.seen=null;
      S={seasons:[parked], view:0, book:{folded:{}, clubs:{}}};
      const html=tableHTML('BL');
      view.sheet=sheet; view.seen=seen;
      if (html.indexOf('>64<')<0 || html.indexOf('>34<')<0) fails.push('Alte Tabelle');
    }
  }catch(e){ fails.push('Umzug '+String(e&&e.message||e)); }
  S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book; view.seen=keep.seen; view.opp=keep.opp; view.sheet=keep.sheet;
  pubCache=[];
  persistMigrated=pending;
  return fails;
}
function idbDelete(name){
  return new Promise(function(resolve, reject){
    const req=indexedDB.deleteDatabase(name);
    req.onsuccess=function(){ resolve(); };
    req.onerror=function(){ reject(req.error||new Error('Löschen')); };
  });
}
function idbRead(db, store, key){
  return new Promise(function(resolve, reject){
    let tx;
    try{ tx=db.transaction(store, 'readonly'); }
    catch(e){ reject(e); return; }
    const req=tx.objectStore(store).get(key);
    req.onsuccess=function(){ resolve(req.result==null?null:req.result); };
    req.onerror=function(){ reject(req.error||new Error('Lesen')); };
  });
}
function idbOpenV1(name, make){
  return new Promise(function(resolve, reject){
    const req=indexedDB.open(name, 1);
    req.onupgradeneeded=function(){ make(req.result); };
    req.onsuccess=function(){ resolve(req.result); };
    req.onerror=function(){ reject(req.error||new Error('Öffnen')); };
  });
}
function idbWrite(db, store, pairs){
  return new Promise(function(resolve, reject){
    const tx=db.transaction(store, 'readwrite');
    const st=tx.objectStore(store);
    pairs.forEach(function(pair){ st.put(pair[1], pair[0]); });
    tx.oncomplete=function(){ resolve(); };
    tx.onerror=function(){ reject(tx.error||new Error('Schreiben')); };
    tx.onabort=function(){ reject(tx.error||new Error('Schreiben')); };
  });
}
function idbWait(p, ms, label){
  return new Promise(function(resolve, reject){
    const t=setTimeout(function(){ reject(new Error(label||'Zeit')); }, ms);
    p.then(function(v){ clearTimeout(t); resolve(v); }, function(e){ clearTimeout(t); reject(e); });
  });
}
function idbUpgradeProof(){
  const fails=[];
  if (typeof indexedDB==='undefined') return Promise.resolve(['kein IndexedDB']);
  const kvName='fussballrechner-idbproof';
  const standName='fussballrechner-idbstand';
  const bothName='fussballrechner-idbboth';
  const blockName='fussballrechner-idbblock';
  const sample=sampleLegacyEntries();
  const fresh={kind:'fussballrechner-stand', version:1, seasons:[{name:'2026/27', status:'running', leagues:{BL:{teams:['t001','t002'], matches:[{h:'t001', a:'t002', hg:7, ag:1, md:1}]}}, unter:[], cups:null, relegation:{}}], view:0, book:{folded:{}, d:[], z:{}}, seen:null, hash:''};
  function close(db){ try{ if (db) db.close(); }catch(e){} }
  function upgrade(name){
    return openGameDB(name).then(function(db){
      let tx=null;
      try{ tx=db.transaction('stand', 'readonly'); }
      catch(e){ fails.push(name+' Transaktion '+e.message); }
      return idbRead(db, 'stand', 'aktuell').then(function(raw){
        const version=db.version;
        const stores=[];
        for (let i=0;i<db.objectStoreNames.length;i++) stores.push(db.objectStoreNames[i]);
        close(db);
        return {raw:raw, version:version, stores:stores, tx:!!tx};
      });
    });
  }
  return idbDelete(kvName).then(function(){
    return idbOpenV1(kvName, function(db){ db.createObjectStore('kv'); });
  }).then(function(db){
    const pairs=Object.keys(sample.entries).map(function(key){ return [key, sample.entries[key]]; });
    return idbWrite(db, 'kv', pairs).then(function(){ close(db); });
  }).then(function(){ return upgrade(kvName); }).then(function(got){
    if (got.version!==2) fails.push('kv Version '+got.version);
    if (got.stores.indexOf('stand')<0) fails.push('kv stand fehlt');
    if (got.stores.indexOf('kv')<0) fails.push('kv gelöscht');
    if (!got.tx) fails.push('kv Transaktion');
    const goal=got.raw && got.raw.seasons && got.raw.seasons[1] && got.raw.seasons[1].leagues.BL.matches[0];
    if (!goal || goal.hg!==3 || goal.ag!==1) fails.push('kv Upgrade');
    if (!got.raw.seasons[0].cups || got.raw.seasons[0].cups.dfb.winner!=='t002') fails.push('kv DFB');
    if (!got.raw.seasons[0].cups.land.Bayern || got.raw.seasons[0].cups.land.Bayern.winner!==sample.bayern[0]) fails.push('kv Land');
    return idbDelete(standName);
  }).then(function(){
    return idbOpenV1(standName, function(db){ db.createObjectStore('stand'); });
  }).then(function(db){
    return idbWrite(db, 'stand', [['aktuell', fresh]]).then(function(){ close(db); });
  }).then(function(){ return upgrade(standName); }).then(function(got){
    const goal=got.raw && got.raw.seasons && got.raw.seasons[0].leagues.BL.matches[0];
    if (!goal || goal.hg!==7 || goal.ag!==1) fails.push('stand Upgrade');
    if (got.version!==2 || got.stores.indexOf('stand')<0) fails.push('stand Store');
    return idbDelete(bothName);
  }).then(function(){
    return idbOpenV1(bothName, function(db){ db.createObjectStore('stand'); db.createObjectStore('kv'); });
  }).then(function(db){
    return idbWrite(db, 'stand', [['aktuell', fresh]]).then(function(){
      const pairs=Object.keys(sample.entries).map(function(key){ return [key, sample.entries[key]]; });
      return idbWrite(db, 'kv', pairs);
    }).then(function(){ close(db); });
  }).then(function(){ return upgrade(bothName); }).then(function(got){
    const goal=got.raw && got.raw.seasons && got.raw.seasons[0].leagues.BL.matches[0];
    if (!goal || goal.hg!==7) fails.push('stand bleibt');
    if (got.stores.indexOf('kv')<0) fails.push('beide kv weg');
    return idbDelete(blockName);
  }).then(function(){
    return idbOpenV1(blockName, function(db){ db.createObjectStore('stand'); });
  }).then(function(db){
    return idbWrite(db, 'stand', [['aktuell', fresh]]).then(function(){ return db; });
  }).then(function(holder){
    let opened=false;
    const pending=openGameDB(blockName).then(function(db){ opened=true; return db; });
    return new Promise(function(resolve){ setTimeout(resolve, 250); }).then(function(){
      if (opened) fails.push('Block zu früh');
      return idbRead(holder, 'stand', 'aktuell');
    }).then(function(raw){
      const goal=raw && raw.seasons && raw.seasons[0].leagues.BL.matches[0];
      if (!goal || goal.hg!==7) fails.push('Block Daten weg');
      close(holder);
      return idbWait(pending, 5000, 'Block hängt');
    }).then(function(db){
      return idbRead(db, 'stand', 'aktuell').then(function(raw){
        close(db);
        const goal=raw && raw.seasons && raw.seasons[0].leagues.BL.matches[0];
        if (!goal || goal.hg!==7) fails.push('Block nach Upgrade');
        if (db.version!==2) fails.push('Block Version');
      });
    }, function(err){
      close(holder);
      throw err;
    });
  }).then(function(){ return fails; }, function(err){
    fails.push('IDB '+String(err&&err.message||err));
    return fails;
  });
}
function finishSelfTest(r){
  document.title=r.ok?'TEST_OK':'TEST_FAIL';
  const pre=document.createElement('pre');
  pre.id='testOut';
  pre.textContent=JSON.stringify(r);
  document.body.appendChild(pre);
}
function boot(){
  if (!location.hash) location.replace('#m/BL/0');
  ensureSeason();
  render();
  if (/[?&]selftest=1/.test(location.search||'')){
    const run=function(){
      const r=selfTest();
      idbUpgradeProof().then(function(extra){
        (extra||[]).forEach(function(msg){ r.fails.push(msg); });
        r.ok=!r.fails.length;
        finishSelfTest(r);
      }, function(err){
        r.fails.push('IDB '+String(err&&err.message||err));
        r.ok=false;
        finishSelfTest(r);
      });
    };
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then==='function'){
      let ran=false;
      const go=function(){ if (ran) return; ran=true; run(); };
      document.fonts.ready.then(go);
      setTimeout(go, 4000);
    } else run();
    return;
  }
  setSaveStatus('Lade Spielstand…', false);
  if (typeof indexedDB==='undefined'){ setSaveStatus('Bereit', false); standReady=true; return; }
  idbGet().then(function(raw){ return parseSaved(raw); }).then(function(data){
    if (data) return data;
    return idbGetKey('legacy-unreadable').then(function(n){
      if (n) openDialog('Ein älterer Spielstand liegt noch im Browser, konnte aber nicht übernommen werden. Es wurde nichts gelöscht.', '');
      return readLocalLegacy();
    });
  }).then(function(data){
    let loaded=false;
    if (data){
      try{ adoptStand(data, true); render(); loaded=true; }
      catch(e){ setSaveStatus('Laden fehlgeschlagen', true); openDialog('Der gespeicherte Spielstand konnte nicht geladen werden. '+String(e&&e.message||e), ''); persistMigrated=false; }
    }
    standReady=true;
    if (persistMigrated){ persistMigrated=false; saveNow(); }
    else if (loaded) setSaveStatus('Gespeichert', false);
    else {
      const box=document.getElementById('standDialog');
      if (!box || box.hidden) setSaveStatus('Bereit', false);
    }
  }, function(err){
    setSaveStatus('Laden fehlgeschlagen', true);
    openDialog('Der Spielstand konnte nicht gelesen werden. '+String(err&&err.message||err), '');
    standReady=true;
  });
}

function landSnapshot(season){
  season=season||cur();
  return stateNames().map(function(st){
    const cup=season.cups&&season.cups.land&&season.cups.land[st];
    const pools=statePools(season, st);
    const rounds=(cup&&cup.rounds)||[];
    const first=rounds[rounds.length-1];
    const vor=first&&first.name==='Vorrunde'?(first.played||[]).length*2:0;
    return {state:st, field:cup?cup.entrants.length:0, vor:vor, los:cup&&cup.fill?cup.fill.los:0, ansehen:cup&&cup.fill?cup.fill.ansehen:0, liga:cup&&cup.fill?cup.fill.liga:0, top:pools.top.length, byes:cup?(cup.byes||0):0};
  });
}
function dfbSnapshot(season){
  season=season||cur();
  const dfb=season.cups&&season.cups.dfb;
  if (!dfb) return null;
  const why=dfb.reasons||{};
  function row(id){ return {id:id, name:showName(TEAMS[id].name), why:why[id]||''}; }
  return {pro:(dfb.pots.pro||[]).map(row), amateur:(dfb.pots.amateur||[]).map(row)};
}
function termSample(season){
  season=season||cur();
  const lid='BL';
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return null;
  const teams=pack.teams||[];
  const matches=pack.matches||[];
  const ranked=teams.slice().sort(function(a, b){ return ansehenValue(b)-ansehenValue(a)||showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de'); });
  const tally={};
  teams.forEach(function(id){ tally[id]=0; });
  let games=0;
  matches.forEach(function(m){
    if (!m.when||m.when.kind!=='top') return;
    games++;
    tally[m.h]=(tally[m.h]||0)+1;
    tally[m.a]=(tally[m.a]||0)+1;
  });
  function club(id, group){
    return {group:group, name:showName(TEAMS[id].name), ansehen:ansehenValue(id), tops:tally[id]||0, anteil:games?Math.round((tally[id]||0)/games*1000)/10:0};
  }
  const clubs=ranked.map(function(id, i){
    const group=i<5?'oben':i>=ranked.length-5?'unten':'mitte';
    return club(id, group);
  });
  const days=[3, 20, 34].map(function(md){
    const block=termBlocks(maxMd(matches)).filter(function(b){ return md>=b[0]&&md<=b[1]; })[0];
    const snap=block?termSnap(season, lid, block[0]):null;
    const rows=matches.filter(function(m){ return m.md===md && m.when && m.when.kind==='top'; }).map(function(m){
      const v=snap?termValue(m.h, m.a, snap, md-1):{};
      return {kick:(m.when.dow||'')+' '+(m.when.time||''), home:showName(TEAMS[m.h].name), away:showName(TEAMS[m.a].name), plHome:v.ph, plAway:v.pa, ansehenHome:ansehenValue(m.h), ansehenAway:ansehenValue(m.a), wert:v.total, ansehenMix:v.hist, sport:v.sport};
    });
    return {md:md, rows:rows};
  });
  return {season:season.name, tops:games, clubs:clubs, days:days};
}
function regionalIssues(season, lid){
  const pack=season.leagues&&season.leagues[lid];
  if (!pack) return {avoid:0, tierMiss:0, topSwaps:0};
  const matches=pack.matches||[];
  const teams=pack.teams||[];
  const total=maxMd(matches);
  const blockTop={};
  const topRun={};
  const full=kickTally(matches, teams);
  teams.forEach(function(id){ blockTop[id]=0; topRun[id]=0; });
  let avoid=0, tierMiss=0;
  const cases=[];
  const blocks=termBlocks(total);
  for (let md=1; md<=total; md++){
    if (isClosingMd(total, md)){
      matches.forEach(function(m){
        if (m.md!==md || !m.when) return;
        [m.h, m.a].forEach(function(id){ topRun[id]=0; });
      });
      continue;
    }
    const block=blocks.filter(function(b){ return md>=b[0] && md<=b[1]; })[0];
    if (block && md===block[0]) teams.forEach(function(id){ blockTop[id]=0; });
    const day=matches.filter(function(m){ return m.md===md && m.when; });
    if (day.length){
      const km=day.map(function(m){ return kmBetween(m.h, m.a); });
      const placed=day.map(function(m){ return m.when; });
      const ctx={counts:full, regularLeft:(total-2)-md+1, quota:confQuota(total), closeKey:timeKey(closingSlot(lid)), closeLeft:2, blockTop:blockTop, topRun:topRun, final:true, matches:matches, total:total, md:md};
      day.forEach(function(m, i){
        if (m.when.kind!=='regional' || regionalTier(km[i])<3) return;
        const plan=farPlan(day, i, placed, km, null, ctx);
        if (plan.j!=null) avoid++;
        cases.push({md:md, km:knownKm(km[i])?km[i]:null, home:showName(TEAMS[m.h].name), away:showName(TEAMS[m.a].name), why:regionalWhy(day, i, ctx)||'ohne geprüfte Ursache'});
      });
      day.forEach(function(m, i){
        if (m.when.kind==='top' || m.when.kind==='regional' || regionalTier(km[i])!==1) return;
        let can=false;
        day.forEach(function(o, k){
          if (o.when.kind!=='regional' || regionalTier(km[k])<=1) return;
          if (!swapBlock(day, k, i, placed, km, ctx).length) can=true;
        });
        if (can) tierMiss++;
      });
      day.forEach(function(m){
        const top=m.when.kind==='top';
        [m.h, m.a].forEach(function(id){
          if (top){ topRun[id]=(topRun[id]||0)+1; blockTop[id]=(blockTop[id]||0)+1; }
          else topRun[id]=0;
        });
      });
    }
  }
  return {avoid:avoid, tierMiss:tierMiss, topSwaps:pack.regionalTopSet?Object.keys(pack.regionalTopSet).length:(pack.regionalTopSwaps||0), cases:cases};
}
function scheduleAudit(seeds){
  const lids=['BL','BL2','BL3','L4NO','L4SW','RGN','RGNO','RGW','RGS'];
  const report={};
  lids.forEach(function(lid){ report[lid]={seasons:0, zeit:0, konferenz:0, km:0, schluss:0, block:0, folge:0, schlussTop:0, other:0, pflicht:0, offen:0, reg:0, near:0, mid:0, far:0}; });
  function mulberry(seed){
    let a=seed>>>0;
    return function(){
      a=a+0x6D2B79F5|0;
      let t=Math.imul(a^a>>>15, 1|a);
      t=t+Math.imul(t^t>>>7, 61|t)^t;
      return ((t^t>>>14)>>>0)/4294967296;
    };
  }
  const keep={seasons:S.seasons, view:S.view, book:S.book};
  const kern=window.FR_AN;
  const ansehenKeep={seasons:kern.S.seasons, chronicle:kern.S.chronicle, pokalRuns:kern.S.pokalRuns, view:kern.S.view};
  const oldRandom=Math.random;
  const samples=[];
  saveMuted++;
  pubCache=[];
  try{
    (seeds||[1,2,3,4,5]).forEach(function(seed){
      Math.random=mulberry(seed);
      S={seasons:[], view:0, book:{folded:{}, clubs:{}}};
      ensureSeason();
      simulateCurrent();
      const season=cur();
      lids.forEach(function(lid){
        const pack=season.leagues[lid];
        const row=report[lid];
        row.seasons++;
        kickRuleFails(pack.matches, pack.teams, lid).forEach(function(msg){
          if (!row.note) row.note=msg;
          if (msg.indexOf('Konferenz')>=0) row.konferenz++;
          else if (msg.indexOf('Zeit')>=0) row.zeit++;
          else if (msg.indexOf('300')>=0) row.km++;
          else if (msg.indexOf('Schluss')>=0) row.schluss++;
          else row.other++;
        });
        topRuleFails(pack.matches, pack.teams, lid).forEach(function(msg){
          if (msg.indexOf('Block')>=0) row.block++;
          else if (msg.indexOf('Folge')>=0) row.folge++;
          else if (msg.indexOf('Schluss-Top')>=0) row.schlussTop++;
          else row.other++;
        });
        if (slotShapeFails(pack.matches, lid).length) row.other++;
        row.pflicht+=lateForcedTops(season, lid);
        row.offen+=minOpenAt(season, lid, Math.max(1, Math.round(28*maxMd(pack.matches)/38)));
        const buckets=regionalBuckets(pack.matches);
        row.reg+=buckets.n; row.near+=buckets.near; row.mid+=buckets.mid; row.far+=buckets.far;
        row.whyNo=(row.whyNo||0)+buckets.whyNo; row.whyBound=(row.whyBound||0)+buckets.whyBound;
        const issues=regionalIssues(season, lid);
        row.avoid=(row.avoid||0)+issues.avoid;
        row.tierMiss=(row.tierMiss||0)+issues.tierMiss;
        row.topSwaps=(row.topSwaps||0)+issues.topSwaps;
        if (!row.swappedTops) row.swappedTops=[];
        Object.keys(pack.regionalTopSet||{}).forEach(function(k){
          const p=k.split('|');
          const m=(pack.matches||[]).filter(function(x){ return String(x.md)===p[0] && x.h===p[1] && x.a===p[2]; })[0];
          if (m) row.swappedTops.push({seed:seed, md:+p[0], home:showName(TEAMS[m.h].name), away:showName(TEAMS[m.a].name), km:kmBetween(m.h, m.a), kind:m.when&&m.when.kind||''});
        });
        if (!row.farCases) row.farCases=[];
        (issues.cases||[]).forEach(function(item){ row.farCases.push({seed:seed, md:item.md, km:item.km, home:item.home, away:item.away, why:item.why}); });
      });
      samples.push({seed:seed, bl:termSample(season), trace:minTrace(season, 'BL')});
    });
  }finally{
    Math.random=oldRandom;
    S.seasons=keep.seasons; S.view=keep.view; S.book=keep.book;
    kern.S.seasons=ansehenKeep.seasons; kern.S.chronicle=ansehenKeep.chronicle; kern.S.pokalRuns=ansehenKeep.pokalRuns; kern.S.view=ansehenKeep.view;
    if (kern.touch) kern.touch();
    pubCache=[];
    saveMuted--;
  }
  return {report:report, samples:samples};
}
window.FR={teams:TEAMS, leagues:PY, selfTest:selfTest, idbProof:idbUpgradeProof, ansehenValue:ansehenValue, seasonAudit:seasonAudit, landSnapshot:landSnapshot, dfbSnapshot:dfbSnapshot, termSample:termSample, scheduleAudit:scheduleAudit};
window.FR.exportStand=exportStand;
window.FR.validStand=validStand;
window.FR.adoptStand=adoptStand;

boot();
})();
