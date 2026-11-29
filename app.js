(function(){
'use strict';

const TEAMS={};
(window.FR_TEAMS||[]).forEach(function(row){
  TEAMS[row[0]]={id:row[0], name:row[1], bl:row[2]||'', crest:'wappen/'+row[4]};
});
const COMP={de:'Deutsche Meisterschaft', bl:'Deutsche Meisterschaft', dfb:'DFB-Pokal', ddr:'DDR-Meisterschaft', fdgb:'FDGB-Pokal', land:'Landespokal'};
const PY=[
  {id:'BL', name:'Bundesliga', level:1, size:20, up:0, down:3},
  {id:'BL2', name:'2. Bundesliga', level:2, size:20, up:3, down:3, upTo:'BL'},
  {id:'BL3', name:'3. Bundesliga', level:3, size:20, up:3, down:3, upTo:'BL2'},
  {id:'BL4', name:'4. Bundesliga', level:4, size:20, up:3, down:4, upTo:'BL3'},
  {id:'L5NO', name:'5. Liga Nordost', level:5, size:18, up:2, upTo:'BL4', half:'NO'},
  {id:'L5SW', name:'5. Liga Südwest', level:5, size:18, up:2, upTo:'BL4', half:'SW'},
  {id:'RGNW', name:'Regionalliga Nordwest', level:6, size:18, up:1, upTo:'L5NO', half:'NO', states:['Niedersachsen','Bremen']},
  {id:'RGN', name:'Regionalliga Nord', level:6, size:18, up:1, upTo:'L5NO', half:'NO', states:['Schleswig-Holstein','Hamburg','Mecklenburg-Vorpommern']},
  {id:'RGNO', name:'Regionalliga Nordost', level:6, size:18, up:1, upTo:'L5NO', half:'NO', states:['Berlin','Brandenburg','Sachsen-Anhalt']},
  {id:'RGSO', name:'Regionalliga Südost', level:6, size:18, up:1, upTo:'L5NO', half:'NO', states:['Sachsen','Thüringen']},
  {id:'RGBY', name:'Regionalliga Bayern', level:6, size:18, up:1, upTo:'L5SW', half:'SW', states:['Bayern']},
  {id:'RGBW', name:'Regionalliga Baden-Württemberg', level:6, size:18, up:1, upTo:'L5SW', half:'SW', states:['Baden-Württemberg']},
  {id:'RGSW', name:'Regionalliga Südwest', level:6, size:18, up:1, upTo:'L5SW', half:'SW', states:['Hessen','Rheinland-Pfalz','Saarland']},
  {id:'RGW', name:'Regionalliga Nordrhein-Westfalen', level:6, size:18, up:1, upTo:'L5SW', half:'SW', states:['Nordrhein-Westfalen']}
];
const L={}; PY.forEach(function(l){ L[l.id]=l; });
const STATE_RG={};
PY.filter(function(l){ return l.states; }).forEach(function(l){ l.states.forEach(function(st){ STATE_RG[st]=l.id; }); });
const NAV=[
  {id:'BL', label:'Bundesliga'},
  {id:'BL2', label:'2. Bundesliga'},
  {id:'BL3', label:'3. Bundesliga'},
  {id:'BL4', label:'4. Bundesliga'},
  {id:'L5', label:'5. Liga', ids:['L5NO','L5SW']},
  {id:'RG', label:'Regionalliga', ids:['RGNW','RGN','RGNO','RGSO','RGBY','RGBW','RGSW','RGW']},
  {id:'AM', label:'Amateurliga'},
  {id:'RE', label:'Realität'},
  {id:'VI', label:'Vereinsinfo'}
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
function de2(n){ return (Math.round((+n||0)*100)/100).toFixed(2).replace('.', ','); }
function historyRows(id){
  const H=window.FR_HISTORY;
  if (!H||!H.rows||!H.rows[id]) return [];
  return H.rows[id].map(function(r){
    return {season:H.seasons[r[0]]||'', liga:H.ligas[r[1]]||'', ebene:r[2], n:r[3], pl:r[4]};
  }).filter(function(r){ return r.season&&r.pl!=null; });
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
function byStrength(a, b){
  const la=realLevel()[a]||9, lb=realLevel()[b]||9;
  if (la!==lb) return la-lb;
  const d=ansehenValue(b)-ansehenValue(a);
  if (d) return d;
  return showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name), 'de');
}
function buildWorld(){
  const levels=realLevel();
  const order=Object.keys(TEAMS).filter(function(id){ return id!=='t697' && !hidden(TEAMS[id]) && levels[id]; });
  order.sort(byStrength);
  const leagues={};
  PY.forEach(function(l){ leagues[l.id]=[]; });
  const taken={};
  let i=0;
  ['BL','BL2','BL3','BL4'].forEach(function(id){
    while (leagues[id].length<L[id].size && i<order.length){ leagues[id].push(order[i]); taken[order[i]]=1; i++; }
  });
  function fillHalf(half, l5, rgs){
    const pool=order.filter(function(id){ return !taken[id] && halfOf(id)===half; });
    pool.sort(byStrength);
    pool.slice(0, L[l5].size).forEach(function(id){ leagues[l5].push(id); taken[id]=1; });
    rgs.forEach(function(rg){
      const sub=order.filter(function(id){ return !taken[id] && regionOf(id)===rg; });
      sub.sort(byStrength);
      sub.slice(0, L[rg].size).forEach(function(id){ leagues[rg].push(id); taken[id]=1; });
    });
  }
  fillHalf('NO','L5NO',['RGNW','RGN','RGNO','RGSO']);
  fillHalf('SW','L5SW',['RGBY','RGBW','RGSW','RGW']);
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
function knockout(ids){
  let round=ids.slice();
  const rounds=[];
  while (round.length>1){
    if (round.length%2) round.push(null);
    const played=[], next=[];
    for (let i=0;i<round.length;i+=2){
      const h=round[i], a=round[i+1];
      if (!a){ next.push(h); continue; }
      const m=playMatch(h, a);
      m.winner=m.hg===m.ag?(Math.random()<0.5?h:a):(m.hg>m.ag?h:a);
      played.push(m); next.push(m.winner);
    }
    rounds.push({name:roundLabel(round.filter(Boolean).length), played:played});
    round=next;
  }
  rounds.reverse();
  return {winner:round[0]||'', rounds:rounds};
}

let S={seasons:[], view:0, book:null};
function freshSeason(name, leagues, unter){
  const pack={name:name, status:'running', leagues:{}, unter:unter, tables:{}, cups:null};
  PY.forEach(function(l){ pack.leagues[l.id]={teams:leagues[l.id].slice(), matches:buildFixtures(leagues[l.id])}; });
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

function downCount(season, lid){
  const lg=L[lid];
  if (!lg) return 0;
  if (lg.level<=4) return lg.down;
  const tables=season.tables||{};
  if (lg.level===5){
    const from=(tables.BL4||[]).slice(-L.BL4.down).filter(function(r){ return halfOf(r.id)===lg.half; }).length;
    return from+2;
  }
  const parents=lg.half==='NO'?'L5NO':'L5SW';
  const pd=downCount(season, parents);
  const arrivals=(pd>0?(tables[parents]||[]).slice(-pd):[]).filter(function(r){ return regionOf(r.id)===lid; }).length;
  return 1+arrivals;
}
function betterPick(a, b){
  if (b.ppg!==a.ppg) return b.ppg-a.ppg;
  if ((b.tg||0)!==(a.tg||0)) return (b.tg||0)-(a.tg||0);
  const an=ansehenValue(b.id)-ansehenValue(a.id);
  if (an) return an;
  return showName(TEAMS[a.id].name).localeCompare(showName(TEAMS[b.id].name), 'de');
}
function unterPicks(season){
  const by={};
  (season.unter||[]).forEach(function(u){
    if (!u.parent||!u.table||!u.table.length) return;
    (by[u.parent]||(by[u.parent]=[])).push(u);
  });
  const picks={};
  Object.keys(by).forEach(function(rg){
    const leagues=by[rg];
    const champs=leagues.map(function(u){
      const r=u.table[0];
      return {id:r.id, ppg:r.ppg||0, tg:r.tg||0, pl:1, from:u.name};
    }).sort(betterPick);
    const chosen=champs.slice(0, 2);
    if (chosen.length<2){
      const seconds=[];
      leagues.forEach(function(u){
        const r=u.table[1];
        if (r) seconds.push({id:r.id, ppg:r.ppg||0, tg:r.tg||0, pl:2, from:u.name});
      });
      seconds.sort(betterPick);
      seconds.forEach(function(row){
        if (chosen.length<2 && !chosen.some(function(c){ return c.id===row.id; })) chosen.push(row);
      });
    }
    picks[rg]=chosen;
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
      const key=home&&unterTeams[home.key]?home.key:Object.keys(unterTeams).filter(function(k){
        return (season.unter.find(function(u){ return u.id===k; })||{}).parent===regionOf(id);
      })[0];
      if (key) unterTeams[key].push(id);
    }
  }
  PY.forEach(function(l){
    const table=tables[l.id]||[];
    const d=downCount(season, l.id);
    const downIds={};
    (d>0?table.slice(-d):[]).forEach(function(r){ downIds[r.id]=r.pl; });
    table.forEach(function(r){
      if (l.up && r.pl<=l.up){ next[l.upTo].push(r.id); moves.push({id:r.id, from:l.id, to:l.upTo, type:'auf', pl:r.pl}); }
      else if (downIds[r.id]){
        const to=l.id==='BL'?'BL2':l.id==='BL2'?'BL3':l.id==='BL3'?'BL4':l.id==='BL4'?(halfOf(r.id)==='SW'?'L5SW':'L5NO'):l.level===5?regionOf(r.id):'unter';
        sendDown(r.id, l.id, to, r.pl);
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
const TERM_SLOTS={
  BL:[{dow:'Fr',time:'20:30',kind:'top'},{dow:'Sa',time:'15:30',kind:'konferenz',n:6},{dow:'Sa',time:'18:30',kind:'top'},{dow:'So',time:'15:30',kind:''},{dow:'So',time:'17:30',kind:'regional'}],
  BL2:[{dow:'Fr',time:'18:30',kind:'regional',n:2},{dow:'Sa',time:'13:30',kind:'konferenz',n:4},{dow:'Sa',time:'20:30',kind:'top'},{dow:'So',time:'13:30',kind:'konferenz',n:3}],
  BL3:[{dow:'Fr',time:'19:00',kind:'top'},{dow:'Sa',time:'14:00',kind:'konferenz',n:5},{dow:'Sa',time:'16:30',kind:'top'},{dow:'So',time:'13:30',kind:''},{dow:'So',time:'16:30',kind:'regional'},{dow:'So',time:'19:30',kind:'regional'}],
  L5:[{dow:'Fr',time:'18:30',kind:'regional',n:2},{dow:'Sa',time:'13:30',kind:'konferenz',n:3},{dow:'Sa',time:'17:00',kind:'top'},{dow:'So',time:'13:30',kind:'konferenz',n:3}],
  RG:[{dow:'Fr',time:'19:00',kind:'top'},{dow:'Sa',time:'14:00',kind:'konferenz',n:8}]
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
  if (lid==='BL3'||lid==='BL4') return expandSlots(TERM_SLOTS.BL3);
  if (lg.level===5) return expandSlots(TERM_SLOTS.L5);
  if (lg.level===6) return expandSlots(TERM_SLOTS.RG);
  return [];
}
function blockLen(i, end, prefer){
  const rest=end-i+1;
  if (rest<=prefer) return rest;
  if (rest-prefer<=2) return rest;
  return prefer;
}
function termBlocks(total){
  const blocks=[];
  const half=total/2;
  let i=1;
  blocks.push([i, i+blockLen(i, half, 6)-1]);
  i=blocks[0][1]+1;
  while (i<=half){
    const len=blockLen(i, half, 4);
    blocks.push([i, i+len-1]);
    i+=len;
  }
  const before=total-2;
  while (i<=before){
    const len=blockLen(i, before, 4);
    blocks.push([i, i+len-1]);
    i+=len;
  }
  if (i<=total) blocks.push([i, total]);
  return blocks;
}
function addDays(iso, n){
  const d=new Date(iso+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
function fridayOf(md, half){
  return addDays('2026-08-14', (md-1)*7+(md>half?28:0));
}
function maxMd(matches){
  return (matches||[]).reduce(function(n,m){ return Math.max(n, m.md||0); }, 0);
}
function shuffle(list){
  const a=list.slice();
  for (let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const t=a[i]; a[i]=a[j]; a[j]=t;
  }
  return a;
}
function scheduleBlock(season, lid, block){
  const matches=season.leagues[lid].matches||[];
  const total=maxMd(matches);
  const half=total/2;
  const blocks=termBlocks(total);
  const last=blocks[blocks.length-1];
  const final=block[0]===last[0]&&block[1]===last[1];
  const slots=slotsFor(lid);
  const off={Fr:0, Sa:1, So:2};
  for (let md=block[0]; md<=block[1]; md++){
    const day=matches.filter(function(m){ return m.md===md; });
    const use=final?day.map(function(){ return {dow:'Sa', time:'15:30', kind:'', simultaneous:true}; }):slots;
    shuffle(day).forEach(function(m, i){
      const s=use[i];
      if (!s) return;
      const fri=fridayOf(md, half);
      m.when={dow:s.dow, time:s.time, kind:s.kind||'', simultaneous:!!s.simultaneous, date:addDays(fri, off[s.dow]||0)};
    });
  }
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
function simulateCurrent(){
  const season=cur();
  if (season.status==='done') return;
  season.tables={};
  PY.forEach(function(l){
    let matches=season.leagues[l.id].matches;
    if (!matches||!matches.length||!matches[0].md) matches=buildFixtures(season.leagues[l.id].teams);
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
  const lands={};
  const byState={};
  Object.keys(TEAMS).forEach(function(id){
    if (hidden(TEAMS[id])||id==='t697') return;
    const st=TEAMS[id].bl; if (!st) return;
    let inPlay=false;
    PY.forEach(function(l){ if ((season.leagues[l.id].teams||[]).indexOf(id)>=0) inPlay=true; });
    (season.unter||[]).forEach(function(u){ if (u.teams.indexOf(id)>=0) inPlay=true; });
    if (!inPlay) return;
    (byState[st]||(byState[st]=[])).push(id);
  });
  Object.keys(byState).forEach(function(st){
    const field=byState[st].slice().sort(function(a,b){ return ansehenValue(b)-ansehenValue(a); }).slice(0, 32);
    lands[st]=knockout(field);
  });
  const dfb=PY.filter(function(l){ return l.level<=3; }).reduce(function(acc,l){ return acc.concat(season.leagues[l.id].teams); }, []);
  const fill=season.leagues.BL4.teams.slice().sort(function(a,b){ return ansehenValue(b)-ansehenValue(a); });
  fill.forEach(function(id){ if (dfb.length<64 && dfb.indexOf(id)<0) dfb.push(id); });
  season.cups={dfb:knockout(dfb), land:lands};
  season.status='done';
  foldSeason(season);
  (season.unter||[]).forEach(function(u){ delete u.matches; });
  publishAnsehen();
}
function kernCup(cup){
  if (!cup) return null;
  const rounds=(cup.rounds||[]).map(function(r){
    return {name:r.name, drawn:true, matches:(r.played||[]).map(function(m){
      const draw=m.hg===m.ag;
      return {h:m.h, a:m.a, hg:m.hg, ag:m.ag, peh:draw?(m.winner===m.h?1:0):null, pea:draw?(m.winner===m.a?1:0):null};
    })};
  });
  const entrants=[];
  rounds.forEach(function(r){ r.matches.forEach(function(m){ if (entrants.indexOf(m.h)<0) entrants.push(m.h); if (entrants.indexOf(m.a)<0) entrants.push(m.a); }); });
  return {rounds:rounds, entrants:entrants, roundNames:rounds.map(function(r){ return r.name; })};
}
function cupRuns(season, comp, cup, bl){
  const order=['1. Runde','2. Runde','Achtelfinale','Viertelfinale','Halbfinale','Finale'];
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
function publishAnsehen(){
  const kern=window.FR_AN;
  const chronicle=[], runs=[];
  const seasons=S.seasons.map(function(season){
    if (season.status!=='done') return {name:season.name, status:'running', leagues:{}, cups:{}};
    const leagues={}, downOf={}, upOf={}, tables={};
    const plan=transition(season);
    PY.forEach(function(l){
      const rows=(season.tables[l.id]||[]).map(function(r){ return {id:r.id, pl:r.pl}; });
      leagues[l.id]={teams:season.leagues[l.id].teams.slice(), tables:{all:rows}};
      tables[l.id]=rows;
      downOf[l.id]=downCount(season, l.id);
      upOf[l.id]=l.up||0;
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
    return {name:season.name, status:'done', leagues:leagues, cups:{dfb:kernCup(season.cups&&season.cups.dfb), land:land}, endData:{tables:tables, downOf:downOf, upOf:upOf, moves:moves, picks:picks}};
  });
  kern.S.seasons=seasons;
  kern.S.view=S.view;
  kern.S.chronicle=chronicle;
  kern.S.pokalRuns=runs;
  kern.touch();
}
function applyTransition(){
  const season=cur();
  if (season.status!=='done') return;
  const plan=transition(season);
  const unter=(season.unter||[]).map(function(u){
    return {id:u.id, name:u.name, level:u.level, parent:u.parent, teams:(plan.unterTeams[u.id]||[]).slice()};
  }).filter(function(u){ return u.teams.length>=2; });
  const leagues={};
  PY.forEach(function(l){ leagues[l.id]=plan.next[l.id].slice(); });
  S.seasons.push(freshSeason(nextName(season.name), leagues, unter));
  S.view=S.seasons.length-1;
  publishAnsehen();
}

const view={mode:'BL', sub:0, club:null, md:1, sheet:'all', vi:null, tab:'info'};
function parseHash(){
  const h=(location.hash||'').replace(/^#/,'');
  const info=h.match(/^i(?:\/([A-Za-z0-9]+)(?:\/(info|hist|stat|vgl|rek))?)?$/);
  if (info){ view.mode='VI'; view.vi=info[1]||null; view.tab=info[2]||'info'; view.club=null; return; }
  view.vi=null;
  const club=h.match(/^v\/([A-Za-z0-9]+)$/);
  if (club){ view.club=club[1]; return; }
  view.club=null;
  const m=h.match(/^m\/([^/]+)(?:\/(\d+))?(?:\/(hin|heim|ewig))?$/);
  if (m){ view.mode=m[1]; view.sub=+m[2]||0; view.sheet=m[3]||'all'; }
}
function go(hash){ if (location.hash===hash) render(); else location.hash=hash; }
function zone(lid, pl, n){
  const lg=L[lid];
  if (!lg) return '';
  const season=cur();
  const done=season.status==='done';
  if (lid==='BL'){
    if (pl>n-3) return 'ab';
    if (pl===1) return 'meister';
    if (pl<=4) return 'cl';
    if (pl<=6) return 'el';
    if (pl===7) return 'ecl';
    return '';
  }
  if (lg.up && pl<=lg.up) return 'auf';
  if (lg.level<=4){ if (lg.down && pl>n-lg.down) return 'ab'; return ''; }
  if (!done){
    if (lg.level===5 && pl>n-4) return 'ab';
    if (lg.level===6 && pl===n) return 'ab';
    return '';
  }
  const d=downCount(season, lid);
  if (d && pl>n-d) return 'ab';
  return '';
}
function legend(lid){
  const bits=[];
  const sw=function(z, t){ return '<span><i class="sw-'+z+'"></i>'+t+'</span>'; };
  if (lid==='BL'){
    bits.push(sw('meister','Meister'), sw('cl','Champions League'), sw('el','Europa League'), sw('ecl','Conference League'), sw('ab','Abstieg'));
  } else if (L[lid]){
    bits.push(sw('auf', L[lid].up===1?'Aufstieg':'Aufstieg'));
    bits.push(sw('ab', L[lid].level===6?'Abstieg, der letzte Platz ist fest':'Abstieg'));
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
    const side=function(id, team, home){
      return '<button type="button" class="club-link '+(home?'md-home':'md-away')+'" data-club="'+id+'"><span class="md-name">'+esc(showName(team.name))+'</span><span class="md-bl">'+esc(team.bl||'')+'</span></button>';
    };
    const crest=function(team){ return '<img class="md-crest" src="'+esc(team.crest)+'" alt="" title="'+esc(showName(team.name))+'">'; };
    const bump=function(sideKey, dir, label){
      return '<button type="button" class="goal" data-goal="'+i+'" data-side="'+sideKey+'" data-dir="'+dir+'" aria-label="'+label+'">'+(dir>0?'+':'−')+'</button>';
    };
    const stack=function(sideKey, more, less){ return '<span class="goal-col">'+bump(sideKey,1,more)+bump(sideKey,-1,less)+'</span>'; };
    const mid=stack('h','Heimtor mehr','Heimtor weniger')+'<span class="md-rule"></span><span class="md-score">'+score+'</span><span class="md-rule"></span>'+stack('a','Gasttor mehr','Gasttor weniger');
    return '<div class="md-row"><div class="md-side md-left">'+side(m.h, ht, true)+crest(ht)+'</div><div class="md-mid">'+mid+'</div><div class="md-side md-right">'+crest(at)+side(m.a, at, false)+'</div></div>';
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
    const kind=w&&w.kind==='top'?' · Topspiel':w&&w.kind==='konferenz'?' · Konferenz':w&&w.kind==='regional'?' · Regional':'';
    const sim=w&&w.simultaneous?' · alle gleichzeitig':'';
    const label=w?(dow[w.dow]||w.dow)+' '+w.date.slice(8,10)+'.'+w.date.slice(5,7)+'. · '+w.time+kind+sim:'Noch nicht terminiert';
    return '<div class="slot-head">'+esc(label)+'</div>'+g.items.map(line).join('');
  }).join('');
  const fresh=!scheduledMax(matches);
  const btn=fresh?'<button type="button" class="term-btn" data-term="1">Ersten Spieltag terminieren</button>':'';
  return '<div class="md-head"><button type="button" class="sq" data-md="-1"'+(view.md<=1?' disabled':'')+' aria-label="Vorheriger Spieltag">‹</button><h2>'+view.md+'. Spieltag</h2><button type="button" class="sq" data-md="1"'+(view.md>=days?' disabled':'')+' aria-label="Nächster Spieltag">›</button></div>'+btn+'<div class="md-body">'+body+'</div>';
}
function changeGoal(index, side, dir){
  const lid=currentLid();
  const season=cur();
  const pack=season.leagues[lid];
  if (!pack||!pack.matches||!pack.matches[index]) return;
  const m=pack.matches[index];
  const key=side==='h'?'hg':'ag';
  const other=side==='h'?'ag':'hg';
  let v=m[key]==null?0:m[key];
  v=Math.max(0, v+dir);
  m[key]=v;
  if (m[other]==null) m[other]=0;
  season.tables[lid]=tableOf(pack.teams, playedMatches(pack.matches));
  maybeAdvance(season, lid);
}
function tableHTML(lid){
  const season=cur();
  const lg=L[lid];
  const ids=season.leagues[lid].teams;
  const matches=season.leagues[lid].matches||[];
  const rows=tableOf(ids, playedMatches(matches));
  const last=latestMd(matches);
  const prev=last?placeMap(tableOf(ids, playedMatches(matches).filter(function(m){ return m.md<last; }))):null;
  const body=rows.map(function(r){
    const t=TEAMS[r.id];
    const z=zone(lid, r.pl, rows.length);
    const d=r.tg-r.gt;
    const diffCls=d>0?'diff-pos':d<0?'diff-neg':'';
    return '<tr><td class="pl num'+(z?' z-'+z:'')+'">'+r.pl+'</td><td class="trend">'+trendHTML(r.id, r.pl, prev)+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</button></td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td><td class="num '+diffCls+'">'+(d>0?'+'+d:d)+'</td><td class="formcell">'+formHTML(r.id, matches)+'</td><td class="pkt num">'+r.pkt+'</td></tr>';
  }).join('');
  const sheet=view.sheet||'all';
  const head='<div class="league-head"><h1>'+esc(lg.name)+'</h1><p>'+esc(season.name)+'</p></div>'+sheetBar();
  if (sheet==='hin') return head+twinHTML(lid, 'Hinrunde', splitMatches(matches, 'hin'), 'Rückrunde', splitMatches(matches, 'rueck'));
  if (sheet==='heim') return head+twinHTML(lid, 'Heimtabelle', matches, 'Auswärtstabelle', matches, 'home', 'away');
  if (sheet==='ewig') return head+ewigHTML(lid);
  return head+'<div class="league-board"><section class="panel"><table class="tbl stand"><thead><tr><th>Pl.</th><th class="trend"></th><th class="l">Verein</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="formcell">Letzte 5</th><th class="pkt-h">Pkt.</th></tr></thead><tbody>'+body+'</tbody></table>'+legend(lid)+'</section><section class="panel md-panel">'+spieltagHTML(lid, matches)+'</section></div>';
}
function sheetBar(){
  const sheets=[['all','Tabelle'],['hin','Hin/Rückrunde'],['heim','Heim/Auswärts'],['ewig','Ewige Tabelle']];
  return '<div class="sheets">'+sheets.map(function(s){
    return '<button type="button" class="sheet'+( (view.sheet||'all')===s[0]?' on':'')+'" data-sheet="'+s[0]+'">'+s[1]+'</button>';
  }).join('')+'</div>';
}
function splitMatches(matches, half){
  const days=matches.reduce(function(n,m){ return Math.max(n, m.md||0); }, 0);
  const cut=Math.ceil(days/2);
  return matches.filter(function(m){ return half==='hin' ? m.md<=cut : m.md>cut; });
}
function miniTable(lid, title, matches, mode){
  const ids=cur().leagues[lid].teams;
  const played=playedMatches(matches);
  const rows=tableOf(ids, played, mode);
  const body=rows.map(function(r){
    const t=TEAMS[r.id];
    const z=zone(lid, r.pl, rows.length);
    const d=r.tg-r.gt;
    return '<tr><td class="pl num'+(z?' z-'+z:'')+'">'+r.pl+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</button></td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td><td class="num '+(d>0?'diff-pos':d<0?'diff-neg':'')+'">'+(d>0?'+'+d:d)+'</td><td class="pkt num">'+r.pkt+'</td></tr>';
  }).join('');
  return '<section class="panel"><h2 class="mini-title">'+esc(title)+'</h2><table class="tbl stand mini"><thead><tr><th>Pl.</th><th class="l">Verein</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="pkt-h">Pkt.</th></tr></thead><tbody>'+body+'</tbody></table></section>';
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
  (S.seasons||[]).forEach(function(season){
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
    return '<tr'+(loyal&&loyal[r.id]?' class="loyal"':'')+'><td class="num">'+(i+1)+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</button></td><td class="num">'+(seasons[r.id]||0)+'</td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td><td class="num '+(d>0?'diff-pos':d<0?'diff-neg':'')+'">'+(d>0?'+'+d:d)+'</td><td class="pkt num">'+r.pkt+'</td></tr>';
  }).join('')||'<tr><td class="l" colspan="10">Noch keine gespielten Partien.</td></tr>';
  const note=lid==='BL'?' Hervorgehoben sind Vereine, die seit ihrem Eintritt nie aus der Bundesliga abgestiegen sind. Die Vereine der ersten Saison zählen als nie abgestiegen. Nach dem ersten Abstieg bleibt die Markierung weg.':'';
  return '<section class="panel"><p class="note">Alle Spiele aller Saisons in dieser Liga, auch der laufenden, nach der Drei-Punkte-Regel.'+note+'</p><table class="tbl stand"><thead><tr><th>Pl.</th><th class="l">Verein</th><th>Saisons</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="pkt-h">Pkt.</th></tr></thead><tbody>'+body+'</tbody></table></section>';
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
    return '<select id="staffelSelect" aria-label="Bundesland">'+opts+'</select><span class="staffel-count">'+(here?here.ids.length:0)+' Vereine</span>';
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
    return '<select id="staffelSelect" aria-label="Echte Liga">'+opts+'</select><span class="staffel-count">'+(here?here.ids.length:0)+' Vereine</span>';
  }
  if (view.mode==='VI'){
    const ids=clubList();
    const opts=ids.map(function(id){
      return '<option value="'+id+'"'+(id===view.vi?' selected':'')+'>'+esc(showName(TEAMS[id].name))+'</option>';
    }).join('');
    return '<input id="viSearch" class="vi-search" type="search" placeholder="Verein suchen" aria-label="Verein suchen"><select id="viPick" class="vi-pick" aria-label="Verein"><option value="">Verein wählen</option>'+opts+'</select>';
  }
  if (item&&item.ids){
    const opts=item.ids.map(function(id,i){ return '<option value="'+i+'"'+(i===view.sub?' selected':'')+'>'+esc(L[id].name)+'</option>'; }).join('');
    return '<select id="staffelSelect">'+opts+'</select><span class="staffel-count">'+L[item.ids[view.sub]||item.ids[0]].size+' Vereine</span>';
  }
  return '<span class="staffel-count">'+esc(cur().name)+'</span>';
}
function movesHTML(){
  const season=cur();
  if (season.status!=='done') return '<div class="league-head"><h1>Auf- und Abstieg</h1></div><p class="note">Die Saison ist noch nicht gespielt. Es gibt keine Relegation und keine Entscheidungsspiele.</p>';
  const plan=transition(season);
  const by={};
  plan.moves.forEach(function(m){
    const key=L[m.from]?m.from:m.to;
    (by[key]||(by[key]=[])).push(m);
  });
  const cards=PY.map(function(l){
    const list=by[l.id]||[];
    const up=list.filter(function(m){ return m.type==='auf' && m.from===l.id; });
    const down=list.filter(function(m){ return m.type==='ab' && m.from===l.id; });
    const inn=list.filter(function(m){ return m.to===l.id; });
    return '<article class="py-card"><h3>'+esc(l.name)+'</h3><ul>'+
      up.map(function(m){ return '<li class="up">'+esc(showName(TEAMS[m.id].name))+' ↑</li>'; }).join('')+
      down.map(function(m){ return '<li class="down">'+esc(showName(TEAMS[m.id].name))+' ↓</li>'; }).join('')+
      inn.filter(function(m){ return m.unter; }).map(function(m){ return '<li class="up">'+esc(showName(TEAMS[m.id].name))+' aus dem Unterbau</li>'; }).join('')+
      '</ul></article>';
  }).join('');
  return '<div class="league-head"><h1>Auf- und Abstieg '+esc(season.name)+'</h1></div>'+
    '<p class="note">Keine Relegation, keine Entscheidungsspiele. Die Plätze entscheiden. Jede Regionalliga hat einen festen Absteiger plus so viele weitere, wie aus ihrem Gebiet von der 5. Liga kommen. Damit 18 Teams bleiben, steigen je Regionalliga zwei Vereine aus dem Unterbau auf. Die 5. Liga gibt so viele ab, wie aus der 4. Bundesliga kommen, plus zwei.</p>'+
    '<div class="py"><div class="py-row">'+cards+'</div></div>';
}
function ansehenHTML(){
  const ids=Object.keys(TEAMS).filter(function(id){ return !hidden(TEAMS[id]); });
  ids.sort(function(a,b){ return ansehenValue(b)-ansehenValue(a)||showName(TEAMS[a].name).localeCompare(showName(TEAMS[b].name),'de'); });
  const rows=ids.slice(0, 80).map(function(id, i){
    const p=ansehenBuckets(id), t=TEAMS[id];
    return '<tr><td class="num">'+(i+1)+'</td><td class="l"><button type="button" class="club-link" data-club="'+id+'"><img src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</button></td><td class="num">'+de2(p.sum)+'</td><td class="num">'+de2(p.liga)+'</td><td class="num">'+de2(p.dfb)+'</td><td class="num">'+de2(p.land)+'</td><td class="num">'+de2(p.titel)+'</td><td class="num">'+de2(p.euro)+'</td></tr>';
  }).join('');
  const top=ids[0];
  const lead=ansehenBuckets(top);
  const chart=donutHTML([
    {label:'Liga', value:lead.liga, color:'#1d6b45'},
    {label:'Titel', value:lead.titel, color:'#c4a15a'},
    {label:'DFB-Pokal', value:lead.dfb, color:'#2f6f9f'},
    {label:'Landespokal', value:lead.land, color:'#6d8f78'},
    {label:'Europa', value:lead.euro, color:'#8a5a9a'}
  ]);
  return '<div class="league-head"><h1>Ansehen</h1><p>Stand '+window.FR_AN.end()+'</p></div><section class="panel an-panel"><div class="an-hero"><div><div class="bfv-kicker">'+esc(showName(TEAMS[top].name))+'</div><p class="note">Summe aus Liga, DFB-Pokal, Landespokal, Titeln und Europa. Die fünf jüngsten abgeschlossenen Saisons zählen doppelt, die fünf davor eineinhalb.</p></div>'+chart+'</div></section><table class="tbl stand"><thead><tr><th>Pl.</th><th class="l">Verein</th><th>Gesamt</th><th>Liga</th><th>DFB-Pokal</th><th>Landespokal</th><th>Titel</th><th>Europa</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function pokalHTML(){
  const season=cur();
  if (!season.cups) return '<div class="league-head"><h1>Pokal</h1></div><p class="note">Die Pokale werden mit der Saison ausgespielt.</p>';
  const dfb=season.cups.dfb;
  const fin=dfb.rounds[dfb.rounds.length-1];
  const lands=Object.keys(season.cups.land).sort(function(a,b){ return a.localeCompare(b,'de'); }).map(function(st){
    const w=season.cups.land[st].winner;
    return '<li>'+esc(st)+': '+esc(w&&TEAMS[w]?showName(TEAMS[w].name):'–')+'</li>';
  }).join('');
  return '<div class="league-head"><h1>Pokal '+esc(season.name)+'</h1></div><div class="cup-grid"><article class="cup-card"><h3>DFB-Pokal</h3><p>Sieger: <b>'+esc(dfb.winner&&TEAMS[dfb.winner]?showName(TEAMS[dfb.winner].name):'–')+'</b></p><p class="muted">Teilnehmer sind die drei obersten Ligen und die auffüllenden Vereine der 4. Bundesliga bis 64. Ein Spiel, kein Rückspiel.</p></article><article class="cup-card"><h3>Landespokale</h3><ul>'+lands+'</ul></article></div>';
}
function unterHTML(){
  const u=(cur().unter||[])[view.sub];
  if (!u) return '<p class="empty">Keine Unterbau-Liga.</p>';
  const rows=(cur().status==='done'&&u.table?u.table:u.teams.map(function(id,i){ return {id:id, pl:i+1, sp:0, pkt:0, tg:0, gt:0}; }));
  const body=rows.map(function(r){
    const t=TEAMS[r.id];
    return '<tr><td>'+r.pl+'</td><td class="l"><button type="button" class="club-link" data-club="'+r.id+'"><img src="'+esc(t.crest)+'" alt="">'+esc(showName(t.name))+'</button></td><td>'+(r.sp||0)+'</td><td>'+(r.pkt||0)+'</td></tr>';
  }).join('');
  return '<div class="league-head"><h1>'+esc(u.name)+'</h1><p>'+esc((L[u.parent]&&L[u.parent].name)||'')+'</p></div><table class="tbl stand"><thead><tr><th>Pl.</th><th class="l">Verein</th><th>Sp.</th><th>Pkt.</th></tr></thead><tbody>'+body+'</tbody></table>';
}
function infoHTML(id){
  const t=TEAMS[id];
  if (!t||hidden(t)) return '<p class="empty">Dieser Verein wird nicht angezeigt.</p>';
  const c=coordOf(id);
  const titles=[];
  ((window.FR_TITEL&&window.FR_TITEL.rows)||[]).forEach(function(r){ if (r&&r.id===id) titles.push(r); });
  ((window.FR_SCHAU&&window.FR_SCHAU.rows)||[]).forEach(function(r){ if (r&&r.id===id) titles.push({year:r.year, comp:'land', original:r.original, note:r.cupName||''}); });
  titles.sort(function(a,b){ return (b.year||0)-(a.year||0); });
  const titleTable=titles.length?'<table class="tbl"><thead><tr><th>Jahr</th><th>Wettbewerb</th><th>Damals</th></tr></thead><tbody>'+titles.map(function(r){
    return '<tr><td>'+(r.year||'')+'</td><td>'+esc(COMP[r.comp]||r.note||r.comp||'')+'</td><td>'+esc(r.original&&r.original!==t.name?r.original:'')+'</td></tr>';
  }).join('')+'</tbody></table>':'<p class="muted">Keine gespeicherten Titel.</p>';
  const hist=historyRows(id).sort(function(a,b){ return a.season<b.season?1:-1; });
  const histTable=hist.length?'<table class="tbl"><thead><tr><th>Saison</th><th>Liga</th><th>Platz</th></tr></thead><tbody>'+hist.map(function(r){
    return '<tr><td>'+esc(r.season)+'</td><td>'+esc(r.liga)+'</td><td>'+r.pl+'</td></tr>';
  }).join('')+'</tbody></table>':'<p class="muted">Keine Ligahistorie gespeichert.</p>';
  return '<div class="bfv-page"><header class="bfv-stage"><div class="bfv-stage-row"><img class="bfv-crest" src="'+esc(t.crest)+'" alt=""><div><h2>'+esc(showName(t.name))+'</h2><div class="bfv-meta">'+esc([t.bl, c&&c.stadion].filter(Boolean).join(' · '))+'</div><button type="button" class="bfv-back" data-go="#m/BL/0">Zurück</button></div></div></header><div class="bfv-card"><h3>Titel</h3>'+titleTable+'<h3>Ligahistorie</h3>'+histTable+'</div></div>';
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
    return '<button type="button" class="club-row" data-club="'+id+'"><img class="crest" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'"><span><span class="club-name">'+esc(showName(t.name))+'</span><span class="club-meta">'+esc(t.bl||'–')+'</span></span></button>';
  }).join('')+'</div>';
}
function amateurHTML(){
  const list=amateurStates();
  const here=list[view.sub]||list[0];
  if (!here) return '<p class="empty">Keine Vereine außerhalb der Ligen oberhalb.</p>';
  return peopleHTML(here.name, 'Amateurliga', here.ids);
}
function realHTML(){
  const list=realFlat();
  const here=list[view.sub]||list[0];
  if (!here) return '<p class="empty">Keine reale Zuordnung gespeichert.</p>';
  return peopleHTML(here.name, here.level+' · Saison '+(window.FR_REAL&&window.FR_REAL.season||''), here.ids);
}
const DE_OUT=[[5.9,51.1],[6.1,51.8],[6.8,53.1],[6.7,53.6],[7.1,53.7],[8.1,53.6],[8.6,54.9],[9.4,54.9],[10.0,54.4],[11.1,54.5],[12.1,54.4],[13.2,54.6],[14.2,53.9],[14.4,52.9],[15.0,51.1],[14.6,50.4],[13.8,50.1],[12.2,50.2],[12.1,49.0],[13.0,48.6],[13.0,47.7],[12.2,47.5],[10.2,47.3],[9.5,47.6],[8.6,47.6],[7.6,47.6],[7.5,48.1],[6.4,49.0],[6.1,49.5],[6.4,50.3],[5.9,51.1]];
function mapXY(lat, lon){
  return [12+(lon-5.7)/(15.1-5.7)*196, 12+(55.1-lat)/(55.1-47.2)*256];
}
function mapSVG(lat, lon){
  const pts=DE_OUT.map(function(p){ const xy=mapXY(p[1], p[0]); return xy[0].toFixed(1)+','+xy[1].toFixed(1); }).join(' ');
  let mark='';
  if (lat!=null&&lon!=null){
    const xy=mapXY(lat, lon);
    mark='<circle cx="'+xy[0].toFixed(1)+'" cy="'+xy[1].toFixed(1)+'" r="6" fill="#ff8000" stroke="#111" stroke-width="2"></circle>';
  }
  return '<svg class="vi-map" viewBox="0 0 220 280" role="img" aria-label="Karte"><rect width="220" height="280" fill="#e7edf4"></rect><polygon points="'+pts+'" fill="#fff" stroke="#9aaac2" stroke-width="2"></polygon>'+mark+'</svg>';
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
function clubLeagueNow(id){
  const season=cur();
  let name='';
  PY.forEach(function(l){
    if ((season.leagues[l.id].teams||[]).indexOf(id)>=0) name=l.name;
  });
  if (name) return name;
  (season.unter||[]).forEach(function(u){
    if ((u.teams||[]).indexOf(id)>=0) name=u.name;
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
      ev.push({comp:'u:'+u.name, name:u.name, sort:(u.level||7)*100+1, league:true, md:m.md||0, h:m.h, a:m.a, hg:m.hg, ag:m.ag, when:m.when||null, season:season.name});
    });
  });
  function cupEvents(cup, comp, name, sort){
    (cup&&cup.rounds||[]).forEach(function(r, ri){
      (r.played||[]).forEach(function(m){
        if (m.hg==null||m.ag==null) return;
        ev.push({comp:comp, name:name, sort:sort, league:false, md:ri+1, h:m.h, a:m.a, hg:m.hg, ag:m.ag, when:null, season:season.name});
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
    const res=gf>ga?'s':gf<ga?'n':'u';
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
      if (row) hit={season:season.name, liga:l.name, pl:row.pl, sort:l.level};
    });
    if (!hit) (season.unter||[]).forEach(function(u){
      const row=(u.table||[]).filter(function(r){ return r.id===id; })[0];
      if (row) hit={season:season.name, liga:u.name, pl:row.pl, sort:u.level||7};
    });
    if (hit) rows.push(hit);
  });
  rows.sort(function(a,b){ return a.season<b.season?1:-1; });
  return rows;
}
function numDiff(tg, gt){
  const d=tg-gt;
  return '<td class="num '+(d>0?'diff-pos':d<0?'diff-neg':'')+'">'+(d>0?'+'+d:d)+'</td>';
}
function viHead(id){
  const tabs=[['info','Info'],['hist','Historie'],['stat','Statistik'],['vgl','Direkter Vergleich'],['rek','Rekorde']];
  const bar='<div class="sheets">'+tabs.map(function(t){
    return '<button type="button" class="sheet'+((view.tab||'info')===t[0]?' on':'')+'" data-vi="'+t[0]+'">'+t[1]+'</button>';
  }).join('')+'</div>';
  const title=id&&TEAMS[id]?showName(TEAMS[id].name):'Vereinsinfo';
  return '<div class="league-head"><h1>'+esc(title)+'</h1><p>Vereinsinfo</p></div>'+bar;
}
function viInfo(id){
  const t=TEAMS[id];
  const c=coordOf(id);
  const liga=clubLeagueNow(id);
  return '<div class="vi-info"><div class="panel vi-card"><div class="vi-id"><img class="vi-crest" src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'"><div><h2>'+esc(showName(t.name))+'</h2><dl class="vi-dl"><div><dt>Bundesland</dt><dd>'+esc(t.bl||'')+'</dd></div><div><dt>Stadion</dt><dd>'+esc(c&&c.stadion||'')+'</dd></div><div><dt>Aktuelle Liga</dt><dd>'+esc(liga||'keine Liga')+'</dd></div></dl></div></div><div class="panel vi-card vi-mapbox">'+(c?mapSVG(c.lat, c.lon):'<p class="muted">kein Standort</p>')+'</div></div>';
}
function viHist(id){
  const rows=clubPast(id);
  if (!rows.length) return '<p class="note">Noch keine abgeschlossene Saison.</p>';
  return '<table class="tbl stand vi-table"><thead><tr><th>Saison</th><th class="l">Liga</th><th>Platz</th></tr></thead><tbody>'+rows.map(function(r){
    return '<tr><td class="num">'+esc(r.season)+'</td><td class="l">'+esc(r.liga)+'</td><td class="num">'+r.pl+'</td></tr>';
  }).join('')+'</tbody></table>';
}
function viStat(id){
  const sink=clubModel(id);
  const rows=Object.keys(sink.comps).map(function(k){ return sink.comps[k]; }).sort(function(a,b){
    if (a.sort!==b.sort) return a.sort-b.sort;
    return a.name.localeCompare(b.name, 'de');
  });
  if (!rows.length) return '<p class="note">Noch keine gespielten Wettbewerbe.</p>';
  return '<table class="tbl stand vi-table"><thead><tr><th class="l">Wettbewerb</th><th>Sp.</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff.</th><th class="pkt-h">Pkt.</th></tr></thead><tbody>'+rows.map(function(r){
    return '<tr><td class="l">'+esc(r.name)+'</td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'</td><td class="num">'+r.u+'</td><td class="num">'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td>'+numDiff(r.tg, r.gt)+'<td class="pkt num">'+r.pkt+'</td></tr>';
  }).join('')+'</tbody></table>';
}
function oppLine(r){
  const t=TEAMS[r.id];
  return '<tr><td class="l"><img src="'+esc(t.crest)+'" alt="" title="'+esc(showName(t.name))+'">'+esc(showName(t.name))+'</td><td class="num">'+r.sp+'</td><td class="num">'+r.s+'–'+r.u+'–'+r.n+'</td><td class="num">'+(r.tg+':'+r.gt)+'</td><td class="pkt num">'+r.pkt+'</td></tr>';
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
  const head='<tr><th class="l">Verein</th><th>Sp.</th><th>S–U–N</th><th>Tore</th><th class="pkt-h">Pkt.</th></tr>';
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
    return r.len+' '+word+' · '+esc(r.comp)+' · '+esc(r.season)+' · '+esc(recWhen(r));
  }
  const opp=r.opp&&TEAMS[r.opp]?showName(TEAMS[r.opp].name):'';
  return r.gf+':'+r.ga+(opp?' gegen '+esc(opp):'')+' · '+esc(r.comp)+' · '+esc(r.season)+' · '+esc(recWhen(r));
}
function viRec(id){
  const sink=clubModel(id);
  const kinds=[['win','Höchster Sieg'],['loss','Höchste Niederlage'],['goals','Torreichstes Spiel'],['sw','Längste Siegesserie'],['sd','Längste Unentschiedenserie'],['sn','Längste Niederlagenserie']];
  const cards=kinds.map(function(k){
    return '<article class="panel vi-rec"><h3>'+k[1]+'</h3><p>'+recText(k[0], sink.rec[k[0]])+'</p></article>';
  }).join('');
  const arch=[];
  kinds.forEach(function(k){
    (sink.arch[k[0]]||[]).slice().reverse().forEach(function(r){
      arch.push('<tr><td class="l">'+k[1]+'</td><td class="l">'+recText(k[0], r)+'</td></tr>');
    });
  });
  const archive=arch.length?'<table class="tbl stand vi-table"><thead><tr><th class="l">Rekord</th><th class="l">Eintrag</th></tr></thead><tbody>'+arch.join('')+'</tbody></table>':'<p class="muted">Noch kein älterer Rekord.</p>';
  return '<div class="vi-rekpage"><div class="vi-cols vi-recgrid">'+cards+'</div><section class="panel vi-archbox"><h3 class="mini-title vi-arch">Rekordarchiv</h3>'+archive+'</section></div>';
}
function viHTML(){
  const id=view.vi;
  if (!id||!TEAMS[id]||hidden(TEAMS[id])) return viHead(null)+'<p class="note">Verein suchen oder aus der Liste wählen.</p>';
  const body=view.tab==='hist'?viHist(id):view.tab==='stat'?viStat(id):view.tab==='vgl'?viVs(id):view.tab==='rek'?viRec(id):viInfo(id);
  return viHead(id)+body;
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
  }
  let item=NAV.find(function(n){ return n.id===view.mode; });
  if (!item && !L[view.mode]){ view.mode='BL'; view.sub=0; view.sheet='all'; item=NAV.find(function(n){ return n.id==='BL'; }); }
  if (item&&item.ids && (view.sub<0||view.sub>=item.ids.length)) view.sub=0;
  document.getElementById('leagueNav').innerHTML=navHTML();
  document.getElementById('staffelBar').innerHTML=staffelHTML();
  const btn=document.getElementById('simBtn');
  btn.textContent=cur().status==='done'?'Nächste Saison':'Saison simulieren';
  let html='';
  if (view.club) html=infoHTML(view.club);
  else if (view.mode==='VI') html=viHTML();
  else if (view.mode==='AM') html=amateurHTML();
  else if (view.mode==='RE') html=realHTML();
  else if (item&&item.ids) html=tableHTML(item.ids[view.sub]||item.ids[0]);
  else html=tableHTML(view.mode);
  document.getElementById('view').innerHTML=html;
}
document.addEventListener('click', function(ev){
  const term=ev.target.closest('[data-term]');
  if (term){ scheduleFirst(currentLid()); render(); return; }
  const goal=ev.target.closest('[data-goal]');
  if (goal){
    changeGoal(+goal.getAttribute('data-goal'), goal.getAttribute('data-side'), +goal.getAttribute('data-dir'));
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
  const sheet=ev.target.closest('[data-sheet]');
  if (sheet){
    const name=sheet.getAttribute('data-sheet');
    go('#m/'+view.mode+'/'+view.sub+(name==='all'?'':'/'+name));
    return;
  }
  const vi=ev.target.closest('[data-vi]');
  if (vi && view.vi){ go('#i/'+view.vi+'/'+vi.getAttribute('data-vi')); return; }
  const mode=ev.target.closest('[data-mode]');
  if (mode){ view.sub=0; view.md=1; view.sheet='all'; view.vi=null; const id=mode.getAttribute('data-mode'); go(id==='VI'?'#i':'#m/'+id+'/0'); return; }
  const club=ev.target.closest('[data-club]');
  if (club){ go('#v/'+club.getAttribute('data-club')); return; }
  const back=ev.target.closest('[data-go]');
  if (back){ go(back.getAttribute('data-go')); return; }
  if (ev.target.id==='simBtn'){
    if (cur().status==='done') applyTransition();
    else simulateCurrent();
    render();
  }
});
document.addEventListener('input', function(ev){
  if (ev.target.id!=='viSearch') return;
  const q=ev.target.value.trim().toLowerCase();
  const sel=document.getElementById('viPick');
  if (!sel) return;
  Array.prototype.forEach.call(sel.options, function(o){
    o.hidden=!!q && o.value && o.textContent.toLowerCase().indexOf(q)<0;
  });
});
document.addEventListener('change', function(ev){
  if (ev.target.id==='viPick'){
    const id=ev.target.value;
    if (id) go('#i/'+id+'/'+(view.tab||'info'));
    return;
  }
  if (ev.target.id!=='staffelSelect') return;
  view.md=1;
  go('#m/'+view.mode+'/'+ev.target.value);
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
  }catch(e){ fails.push(String(e&&e.message||e)); }
  S.book=keep;
  return fails;
}
function selfTest(){
  const fails=[];
  const backup={seasons:S.seasons, view:S.view, book:S.book};
  const kern0=window.FR_AN;
  const ansehenKeep={seasons:kern0.S.seasons, chronicle:kern0.S.chronicle, pokalRuns:kern0.S.pokalRuns, view:kern0.S.view};
  try{
    S={seasons:[], view:0, book:{folded:{}, clubs:{}}};
    ensureSeason();
    const season=cur();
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
    if (b38!==JSON.stringify([[1,6],[7,10],[11,14],[15,19],[20,23],[24,27],[28,31],[32,36],[37,38]])) fails.push('Blöcke 38 '+b38);
    if (b34!==JSON.stringify([[1,6],[7,10],[11,14],[15,17],[18,21],[22,25],[26,29],[30,32],[33,34]])) fails.push('Blöcke 34 '+b34);
    [['BL',10],['BL2',10],['BL3',10],['BL4',10],['L5NO',9],['RGNW',9]].forEach(function(pair){
      if (slotsFor(pair[0]).length!==pair[1]) fails.push('Slots '+pair[0]);
    });
    scheduleBlock(season, 'BL', termBlocks(38)[0]);
    if (!fx.filter(function(m){ return m.md<=6; }).every(function(m){ return m.when; })) fails.push('Block 1');
    if (fx.some(function(m){ return m.md===7&&m.when; })) fails.push('Block 2 zu früh');
    fx.forEach(function(m){ if (m.md<=6){ m.hg=1; m.ag=0; } });
    maybeAdvance(season, 'BL');
    if (!fx.filter(function(m){ return m.md>=7&&m.md<=10; }).every(function(m){ return m.when; })) fails.push('Block 2');
    fx.forEach(function(m){ m.hg=null; m.ag=null; m.when=null; });
    Object.keys(TEAMS).forEach(function(id){ if (blocked(TEAMS[id].name) && seen[id]) fails.push('RB'); });
    simulateCurrent();
    const lastDays=season.leagues.BL.matches.filter(function(m){ return m.md>=37; });
    if (!lastDays.length || !lastDays.every(function(m){ return m.when&&m.when.dow==='Sa'&&m.when.time==='15:30'&&m.when.simultaneous; })) fails.push('letzte Spieltage');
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
    const replay=plan.moves.filter(function(m){ return m.relegation||m.decide; });
    if (replay.length) fails.push('Relegation');
    ['BL','BL2','BL3','BL4'].forEach(function(id){
      const down=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; }).map(function(m){ return m.id; }).sort();
      const bottom=season.tables[id].slice(-L[id].down).map(function(r){ return r.id; }).sort();
      if (down.join()!==bottom.join()) fails.push(id+' letzte');
    });
    ['L5NO','L5SW'].forEach(function(id){
      const A=season.tables.BL4.slice(-4).filter(function(r){ return halfOf(r.id)===L[id].half; }).length;
      const d=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; });
      if (d.length!==A+2) fails.push(id+' Ab '+d.length+'/'+(A+2));
    });
    ['RGNW','RGN','RGNO','RGSO','RGBY','RGBW','RGSW','RGW'].forEach(function(id){
      const parent=L[id].upTo;
      const pd=downCount(season, parent);
      const K=(pd>0?season.tables[parent].slice(-pd):[]).filter(function(r){ return regionOf(r.id)===id; }).length;
      const d=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; });
      const up=plan.moves.filter(function(m){ return m.unter&&m.to===id; });
      if (d.length!==1+K) fails.push(id+' Ab '+d.length+'/'+(1+K));
      if (up.length!==2) fails.push(id+' Unterbau '+up.length);
      const last=season.tables[id][season.tables[id].length-1].id;
      if (!d.some(function(m){ return m.id===last; })) fails.push(id+' fester Letzter');
    });
    ansehenProof().forEach(function(msg){ fails.push(msg); });
    clubBookProof().forEach(function(msg){ fails.push(msg); });
  }catch(e){ fails.push(String(e&&e.message||e)); }
  S.seasons=backup.seasons; S.view=backup.view; S.book=backup.book;
  const kern=window.FR_AN;
  kern.S.seasons=ansehenKeep.seasons; kern.S.chronicle=ansehenKeep.chronicle; kern.S.pokalRuns=ansehenKeep.pokalRuns; kern.S.view=ansehenKeep.view;
  kern.touch();
  if (!S.seasons.length) ensureSeason();
  return {ok:!fails.length, fails:fails};
}
function ansehenProof(){
  const kern=window.FR_AN;
  const fails=[];
  const saved={seasons:kern.S.seasons, chronicle:kern.S.chronicle, pokalRuns:kern.S.pokalRuns, view:kern.S.view};
  try{
    kern.S.seasons=[{name:'2026/27', status:'running', leagues:{}, cups:{}}];
    kern.S.chronicle=[]; kern.S.pokalRuns=[]; kern.S.view=0; kern.touch();
    const expect={t001:17189.1, t002:12274.78, t004:9526.98, t007:9966.52, t022:5820.11, t084:1259.9, t095:607.62, t181:465.59, t2329:0};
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
  S={seasons:[], view:0};
  ensureSeason();
  for (let i=0;i<(n||6);i++){
    simulateCurrent();
    const season=cur();
    const plan=transition(season);
    const row={season:season.name, teams:{}, down:{}};
    PY.forEach(function(l){ row.teams[l.id]=plan.next[l.id].length; });
    ['L5NO','L5SW','RGNW','RGN','RGNO','RGSO','RGBY','RGBW','RGSW','RGW'].forEach(function(id){
      row.down[id]=plan.moves.filter(function(m){ return m.type==='ab'&&m.from===id; }).length;
    });
    rows.push(row);
    applyTransition();
  }
  return rows;
}
window.FR={teams:TEAMS, leagues:PY, selfTest:selfTest, ansehenValue:ansehenValue, seasonAudit:seasonAudit};
if (!location.hash) location.replace('#m/BL/0');
render();
})();
