// Validate parsed JSON before it can replace a save or reach the UI.
// This is a data-integrity check, not a signature or an anti-cheat system.
(() => {
'use strict';
const MU='marshall', modes=['quick','season','dynasty'], durations=[2,4,6];
const teams=new Map(League.teams.map(t=>[t.id,t]));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const ok=condition=>{ if(!condition)throw new Error('Invalid or incomplete Herd Sideline v1 backup.'); };
const obj=x=>x!==null && typeof x==='object' && !Array.isArray(x) && Object.getPrototypeOf(x)===Object.prototype;
function shape(x,names,optional=''){
  ok(obj(x));
  const required=names?names.split(' '):[], allowed=optional?required.concat(optional.split(' ')):required;
  ok(required.every(k=>own(x,k))&&Object.keys(x).every(k=>allowed.includes(k)));
}
const num=(x,low,high)=>ok(Number.isInteger(x)&&x>=low&&x<=high);
const bool=x=>ok(typeof x==='boolean');
const list=(a,l,h=l)=>{ok(Array.isArray(a));num(a.length,l,h);ok(Object.keys(a).length===a.length);};
const pair=(a,f)=>{list(a,2);f(a[0],0);f(a[1],1);};
const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const score=(a,final=false)=>{ pair(a,x=>num(x,0,9999)); if(final)ok(a[0]!==a[1]); };
const safe=(s,n)=>ok(typeof s==='string'&&s.length>0&&s.length<=n&&/^[A-Za-z0-9 ()!.,:+?&·•–—%-]+$/.test(s));
const seed=x=>num(x,0,4294967295);
const opponent=id=>ok(id!==MU&&teams.has(id));
function team(t,expected){
  shape(t,'id abbr name color conf off def st');
  ok(expected&&t.id===expected.id);
  for(const field of ['name','abbr','color','conf','off','def','st'])ok(t[field]===expected[field]);
}
function spot(x,minutes){
  num(x.poss,0,1); num(x.down,1,4); num(x.spot,1,99);
  num(x.toGo,1,100-x.spot); num(x.q,1,999); num(x.clock,0,minutes*60);
  if(x.q>4)ok(x.clock===0);
  if(x.phase==='try')ok(x.spot===97&&x.down===1&&x.toGo===3);
  if(x.phase==='kickoff')ok([20,35].includes(x.spot)&&x.q<=4&&x.down===1&&x.toGo===10);
  if(own(x,'untimed'))ok(x.untimed===true&&[2,4].includes(x.q)&&!x.clock&&x.phase==='scrimmage');
  else if(x.q<=4&&x.phase!=='try'&&x.phase!=='final')ok(x.clock>0);
}
// Keep the v1 envelope. Past seasons and in-progress games can contain a mix of
// original and expanded calls, including snaps without a tactical adjustment.
const runs=['dive','sweep','option','power','counter','draw','sneak','toss','trap','stretch'];
const passes=['slants','flood','post','screen','pa','mesh','hitch','seam','verts','wheel','corner','boot','bubble','dig','go'];
const offense=[...runs,...passes];
const defense=['base','stack','edge','man','zone','deep','spy','crash','fire','press','robber','quarters','prevent','nickel','bracket','overload'];
const punts=['punt','coffin','hang'];
const returners=['return','wall','reverse','middle'];
const kickoffDefense=[...returners,'hands'], puntDefense=[...returners,'safe','block','sellout'], rush=['block','contain','sellout'];
const logCalls={
  kickoff:['kick','sky','onside','squib','cornerKick'],
  scrimmage:[...offense,'fg',...punts,'fakeRun','fakePass','kneel','spike'],
  try:['pat','twoRun','twoPass','twoBoot','twoOption']
};
const outcomes={
  kickoff:['return','touchback','onside'],punt:['return','touchback'],fg:['good','miss'],pat:['good','miss'],
  run:['run','fumble'], pass:['complete','incomplete','sack','interception','fumble'],spike:['spike'],kneel:['kneel','clock']
};
function validateLog(g) {
  const stats=['yards','plays','rush','pass','att','comp','first','td','turnovers','sacks','fg','fgAtt','third','thirdAtt'];
  const box=[0,1].map(()=>Object.fromEntries(stats.map(k=>[k,0])));
  const board=[0,0];
  let q=1,clock=g.minutes*60;
  list(g.log,0,4000);
  for(let i=0;i<g.log.length;i++){
    const e=g.log[i];
    shape(e,'phase poss spot down toGo q clock kind offId defId offense defense yards returnYards air td safety recovered outcome headline text score','distance cpuTimeout adjust flag untimed');
    ok(typeof e.phase==='string'&&own(logCalls,e.phase)&&logCalls[e.phase].includes(e.offId));
    ok(typeof e.kind==='string'&&own(outcomes,e.kind)&&(outcomes[e.kind].includes(e.outcome)||e.outcome==='noPlay'&&e.flag?.pre===true));
    spot(e,g.minutes);
    if(e.untimed)ok(i>0&&g.log[i-1].flag?.accepted&&!g.log[i-1].flag.pre&&g.log[i-1].q===e.q);
    if(!i)ok(e.phase==='kickoff'&&e.poss===g.firstKicker&&e.q===1&&e.clock===g.minutes*60&&e.spot===35);
    ok((e.q===q&&e.clock<=clock)||e.q===q+1);
    q=e.q;clock=e.clock;
    const action=e.offId;
    // The clock can expire before a called punt, kick or fake. No play
    // stats, adjustments or kicking distance are recorded for that snap.
    if(e.outcome==='clock')ok(e.phase==='scrimmage'&&e.q<=4&&action!=='spike');
    const expected=e.outcome==='clock'?'kneel':e.phase==='kickoff'?'kickoff':
      punts.includes(action)?'punt':
      runs.includes(action)||['twoRun','twoOption','fakeRun'].includes(action)?'run':
      passes.includes(action)||['twoPass','twoBoot','fakePass'].includes(action)?'pass':action;
    ok(e.kind===expected);
    const allowed=e.phase==='kickoff'?kickoffDefense:punts.includes(action)||action==='fakeRun'?puntDefense:
      action==='pat'||action==='fg'||action==='fakePass'?rush:defense;
    ok(allowed.includes(e.defId));
    ok(e.offense===FB.play(action).label&&e.defense===FB.play(e.defId).label);
    if(own(e,'adjust')){
      const user=e.poss?e.defId:e.offId;
      // Marshall sets its defense before the CPU can reveal a kneel or spike.
      ok(e.phase==='scrimmage'&&e.outcome!=='clock'&&defense.includes(e.defId));
      ok((e.poss?['strip','wrap']:['protect','attack']).includes(e.adjust)&&FB.tactics(e,user).includes(e.adjust));
    }
    for(const f of ['offense','defense','headline','text'])safe(e[f],f==='text'?300:90);
    num(e.yards,-e.spot,100-e.spot);num(e.air,-e.spot,100-e.spot);num(e.returnYards,0,100);
    for(const f of ['td','safety','recovered'])bool(e[f]);
    if(own(e,'cpuTimeout'))ok(e.cpuTimeout===true);
    if(e.kind==='fg'||e.kind==='pat')ok(e.distance===117-e.spot);
    else ok(!own(e,'distance'));
    const p=e.poss, other=1-p, a=box[p];
    if(own(e,'flag')){
      const f=e.flag;
      shape(f,'code name team pre spot end yards first kept accepted result');
      bool(f.accepted);safe(f.result,90);
      ok(typeof f.code==='string');
      const check=FB.enforcement(e,f.code);
      ok(check&&Object.keys(check).every(k=>check[k]===f[k]));
      if(f.pre)ok(f.accepted&&!e.yards&&!e.returnYards&&!e.air&&f.result==='No play');
      if(!f.accepted)ok(f.result===e.headline);
      else {
        ok(!e.td&&!e.safety&&!e.recovered&&!e.cpuTimeout);
        if(!f.kept){
          if(f.first)a.first++;
          score(e.score);ok(equal(board,e.score));continue;
        }
        if(e.yards<e.toGo){a.first++;if(e.down===3)a.third++}
      }
    }
    const turnover=['interception','fumble'].includes(e.outcome);
    const returned=turnover||e.kind==='punt'||e.kind==='kickoff';
    if(e.phase==='scrimmage'&&['run','pass','spike','kneel'].includes(e.kind)&&e.outcome!=='clock'){
      const net=e.outcome==='interception'?0:e.yards;
      a.plays++;a.yards+=net;
      if((e.kind==='pass'&&e.outcome!=='sack')||e.kind==='spike'){
        a.att++;a.pass+=net;
        if(e.outcome==='complete'||e.outcome==='fumble')a.comp++;
      }else a.rush+=net;
      if(e.outcome==='sack')box[other].sacks++;
      if(e.down===3)a.thirdAtt++;
      if(turnover)a.turnovers++;
      else if(e.yards>=e.toGo){a.first++;if(e.down===3)a.third++;}
    }
    if(e.kind==='fg'){a.fgAtt++;if(e.outcome==='good'){a.fg++;board[p]+=3;}}
    if(e.kind==='pat'&&e.outcome==='good')board[p]++;
    if(e.phase==='try'&&e.kind!=='pat'&&e.yards===3)board[p]+=2;
    if(e.safety)board[other]+=2;
    if(e.td){const scorer=returned?other:p;board[scorer]+=6;box[scorer].td++;}
    score(e.score);ok(equal(board,e.score));
  }
  ok(equal(board,g.score));
  pair(g.stats,(t,i)=>{
    shape(t,stats.join(' '));
    for(const k of stats)ok(t[k]===box[i][k]);
  });
  ok((g.q===q&&g.clock<=clock)||g.q===q+1);
  if(!g.log.length)ok(g.phase==='kickoff'&&g.q===1&&g.spot===35&&g.clock===g.minutes*60&&g.poss===g.firstKicker);
}
function validateGame(g,v,s){
  shape(g,'teams difficulty minutes home score q clock timeouts stats log seed intent ot reads firstKicker phase poss running spot down toGo','untimed ruling');
  ok(g.minutes===v.minutes&&g.difficulty===v.difficulty);
  list(g.teams,2);
  team(g.teams[0],s?s.team:teams.get(MU));
  const foe=g.teams[1]?.id;
  opponent(foe);team(g.teams[1],teams.get(foe));
  num(g.firstKicker,0,1);seed(g.seed);
  ok(['scrimmage','kickoff','try','final'].includes(g.phase));
  const done=g.phase==='final';
  score(g.score,done);spot(g,g.minutes);
  bool(g.running);if(g.running)ok(g.phase==='scrimmage'&&g.q<=4);
  if(done)ok(g.q>=4&&g.clock===0);
  pair(g.timeouts,x=>num(x,0,g.q<=4?3:0));
  if(g.q<=4)ok(g.ot===null);
  else {
    shape(g.ot,'first turn');num(g.ot.first,0,1);num(g.ot.turn,0,1);
    ok(g.poss===(g.ot.turn?1-g.ot.first:g.ot.first));
    if(g.q>=7)ok(g.phase==='try'||done);
  }
  if(!g.poss||done||g.phase==='kickoff')ok(g.intent===null);
  else if(g.phase==='try')ok(['pat','two'].includes(g.intent));
  else ok([null,'punt','fg'].includes(g.intent));
  pair(g.reads,(r,i)=>{
    shape(r,'',(i?defense:offense).join(' '));
    for(const n of Object.values(r))ok(Number.isFinite(n)&&n>=0&&n<=6);
  });
  num(g.home,-1,2);
  if(s){
    const task=s.schedule[s.week-(done?1:0)];
    ok(task&&task.id===foe&&(task.neutral?[2,-1].includes(g.home):g.home===(task.home?0:1)));
    if(done)ok(equal(g.score,task.score));
  }
  validateLog(g);
  if(g.untimed){
    const last=g.log.at(-1);
    ok(last?.flag?.accepted&&!last.flag.pre&&last.q===g.q&&!g.running);
  }
  if(own(g,'ruling')){
    const r=g.ruling;shape(r,'id tempo adjust');
    ok(!done&&['hurry','normal','chew'].includes(r.tempo)&&typeof r.id==='string'&&typeof r.adjust==='string'&&FB.preview(g,r.id,r.tempo,r.adjust));
  }
  if(!done)ok(FB.calls(g).some(c=>c.id===FB.suggest(g)));
}

const bowls=['','Blue Ridge Bowl','River City Bowl','Piedmont Bowl'];
const win=g=>g.score&&g.score[0]>g.score[1];
function checkHistory(s,ended,members) {
  const school={...teams.get(MU),conf:s.conf};
  list(s.history,s.year-2026+Number(ended));
  for(let i=0;i<s.history.length;i++){
    const h=s.history[i], prior=h?.year<s.year;
    shape(h,'year conf wins losses cw cl rank champion national bowl champId summary'+(prior?' plan':''));
    ok(h.year===2026+i&&h.conf===s.conf);
    num(h.wins,0,15);num(h.losses,0,15);num(h.wins+h.losses,12,15);
    num(h.cw,0,12);num(h.cl,0,12-h.cw);num(h.rank,1,members.length);
    ok(h.cw<=h.wins&&h.cl<=h.losses&&bowls.includes(h.bowl));
    bool(h.champion);bool(h.national);
    ok(members.includes(h.champId)&&h.champion===(h.champId===MU));
    const prefix=h.champion?s.conf+' champions · ':'';
    const result=h.bowl?['Won '+h.bowl,'Lost '+h.bowl]:h.national?['National champions']:
      ['National runners-up','National semifinalists','No bowl berth'];
    ok(result.some(t=>prefix+t===h.summary));
    if(prior){
      const plan=League.options({team:school,wins:h.wins}).find(t=>t.name===h.plan);
      ok(plan);school.off=plan.off;school.def=plan.def;school.st=plan.st;
    } else {
      for(const k of ['wins','losses','rank','champion','national','bowl','champId'])ok(h[k]===s[k]);
      ok(h.cw===s.table[MU].cw&&h.cl===s.table[MU].cl);
    }
  }
  team(s.team,school);
}
function checkTable(s,members){
  shape(s.table,members.join(' '));
  list(s.fixtures,12);
  const total=Math.min(s.week,12), pairs=new Set(), played=new Map(members.map(x=>[x,0]));
  for(let w=0;w<12;w++){
    const games=s.fixtures[w],seen=new Set();
    list(games,1,members.length-1);
    for(const game of [[MU,s.schedule[w].id],...games]){
      list(game,2);
      const [a,b]=game;
      ok(teams.has(a)&&teams.has(b)&&a!==b&&!seen.has(a)&&!seen.has(b));
      seen.add(a);seen.add(b);
      ok(played.has(a)||played.has(b));
      const key=a<b?a+':'+b:b+':'+a;
      ok(!pairs.has(key));pairs.add(key);
      if(w<total&&played.has(a)&&played.has(b)){
        played.set(a,played.get(a)+1);played.set(b,played.get(b)+1);
      }
    }
    ok(members.every(id=>seen.has(id)));
  }
  let diff=0;
  for(const id of members){
    const row=s.table[id];
    shape(row,'id w l cw cl pf pa');ok(row.id===id);
    num(row.w,0,total);num(row.l,0,total);num(row.cw,0,row.w);num(row.cl,0,row.l);
    ok(row.w+row.l===total&&row.cw+row.cl===played.get(id));
    num(row.pf,0,total*9999);num(row.pa,0,total*9999);
    diff+=row.cw-row.cl;
  }
  ok(diff===0);
  const mu=s.table[MU],games=s.schedule.slice(0,total);
  ok(mu.w===games.filter(win).length&&mu.cw===games.filter(g=>g.conference&&win(g)).length);
  ok(mu.pf===games.reduce((n,g)=>n+g.score[0],0)&&mu.pa===games.reduce((n,g)=>n+g.score[1],0));
}
function checkPostseason(s,ended) {
  num(s.regularWins,0,12);bool(s.champion);bool(s.national);ok(bowls.includes(s.bowl));
  if(s.week<12){
    ok(s.stage==='regular'&&s.schedule.length===12&&s.rank===null&&s.regularWins===0);
    ok(!s.champion&&!s.national&&s.champId===null&&s.leagueFinal===null&&!s.bowl&&s.finalist===null);
    return;
  }
  ok(s.regularWins===s.table[MU].w);
  const ranks=League.standings(s),top=ranks.filter(t=>t.cw+t.cl>=6).slice(0,2).map(t=>t.id);
  ok(s.rank===ranks.findIndex(t=>t.id===MU)+1);
  const title=top.includes(MU),post=s.schedule.slice(12);
  if(title)ok(post[0]?.kind==='title'&&top.includes(post[0].id));
  if(title&&s.week===12){
    ok(post.length===1&&s.leagueFinal===null&&s.champId===null&&!s.champion&&!s.national&&!s.bowl&&s.finalist===null);
    return;
  }
  shape(s.leagueFinal,'a b score');
  const {a,b,score:result}=s.leagueFinal;
  score(result,true);ok(top.includes(a)&&top.includes(b)&&a!==b);
  if(title)ok(a===MU&&equal(result,post[0].score));
  ok(s.champId===(result[0]>result[1]?a:b)&&s.champion===(s.champId===MU));
  const wins=s.regularWins+Number(s.champion), rest=post.slice(Number(title));
  const playoff=wins>=10&&s.champion||s.regularWins>=11;
  if(playoff){
    opponent(s.finalist);
    ok(s.bowl===''&&rest[0]?.kind==='semi'&&s.finalist!==rest[0].id);
    if(win(rest[0]))ok(rest.length===2&&rest[1].kind==='final'&&rest[1].id===s.finalist);
    else ok(rest.length===1);
    ok(s.national===!!(ended&&rest[1]&&win(rest[1])));
  }else{
    ok(!s.national&&s.finalist===null);
    if(wins>=6)ok(rest.length===1&&rest[0].kind==='bowl'&&s.bowl!=='');
    else ok(rest.length===0&&s.bowl==='');
  }
}
function validateSeason(s,mode){
  shape(s,'mode conf seed year team history schedule table week wins losses stage champion national champId bowl rank finalist regularWins leagueFinal fixtures');
  ok(s.mode===mode&&League.conferences.includes(s.conf));seed(s.seed);
  num(s.year,2026,mode==='season'?2026:9999);
  const members=[MU,...League.teams.filter(t=>t.id!==MU&&t.conf===s.conf).map(t=>t.id)];
  list(s.schedule,12,15);num(s.week,0,s.schedule.length);
  const ended=s.week===s.schedule.length;
  ok(s.stage===(ended?(mode==='dynasty'?'offseason':'complete'):s.week>=12?'postseason':'regular'));
  const seen=new Set();
  for(let i=0;i<s.schedule.length;i++){
    const g=s.schedule[i];
    shape(g,'id home conference label score'+(i>=12?' neutral kind':''));
    opponent(g.id);bool(g.home);bool(g.conference);
    if(i<s.week)score(g.score,true);else ok(g.score===null);
    if(i<12){
      ok(g.label==='Week '+(i+1)&&g.conference===members.includes(g.id)&&!seen.has(g.id));
    }else{
      const titles={title:s.conf+' Championship',semi:'National Semifinal',final:'National Championship',bowl:s.bowl};
      ok(typeof g.kind==='string'&&own(titles,g.kind)&&g.label===titles[g.kind]);
      ok(g.home&&g.neutral===true&&!g.conference);
      if(g.kind!=='title')ok(!seen.has(g.id)&&!members.includes(g.id));
    }
    seen.add(g.id);
  }
  num(s.wins,0,s.week);num(s.losses,0,s.week);ok(s.wins+s.losses===s.week&&s.wins===s.schedule.filter(win).length);
  checkTable(s,members);
  checkHistory(s,ended,members);
  checkPostseason(s,ended);
}
globalThis.checkHerdSave=d=>{
  shape(d,'app version prefs slots last');
  ok(d.app==='Herd Sideline'&&d.version===1);
  const p=d.prefs;
  shape(p,'speed difficulty minutes sound assist','autoFlags');if(own(p,'autoFlags'))bool(p.autoFlags);
  num(p.speed,0,3);num(p.difficulty,0,3);ok(durations.includes(p.minutes));bool(p.sound);bool(p.assist);
  shape(d.slots,'',modes.join(' '));
  ok(d.last===null||modes.includes(d.last)&&own(d.slots,d.last));
  for(const [mode,v] of Object.entries(d.slots)){
    shape(v,'difficulty minutes updated g s');
    num(v.updated,0,8640000000000000);num(v.difficulty,0,3);ok(durations.includes(v.minutes));
    if(mode==='quick')ok(v.s===null&&v.g!==null);
    else validateSeason(v.s,mode);
    if(v.g!==null)validateGame(v.g,v,v.s);
  }
  return d;
};
})();
