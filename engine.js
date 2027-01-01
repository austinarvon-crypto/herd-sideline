/* Herd Sideline — deterministic play-by-play rules and playbooks. No UI or storage dependencies. */
(function (root) {
'use strict';
const book = {};
function group(kind, rows) {
  for (const [id,label,hint] of rows) book[id] = Object.freeze({id,label,kind,hint});
}
group('run',[
  ['dive','Inside zone','North–south power against a light box.'],
  ['sweep','Jet sweep','Race outside a crowded middle.'],
  ['option','Read option','QB reads the rush. Beware edge contain.'],
  ['twoRun','Power try','Two points on a downhill run.']
]);
group('pass',[
  ['slants','Quick slants','Beat pressure with a fast release.'],
  ['flood','Sideline flood','Stretch the zones. Can stop the clock.'],
  ['post','Deep post','Big play against a blitz. Needs time.'],
  ['screen','RB screen','Invite the rush and slip behind it.'],
  ['pa','Play action','Fake the run to draw in linebackers.'],
  ['twoPass','Fade try','Two points on a corner route.']
]);
group('defense',[
  ['base','Balanced 4–3','Solid against the run and short throws.'],
  ['stack','Run blitz','Clog the middle. Risk a play fake.'],
  ['edge','Contain edge','Seal off sweeps, options and screens.'],
  ['man','Man blitz','Pressure deep throws. Watch for screens.'],
  ['zone','Cover 2','Jump short throws. Susceptible to runs.'],
  ['deep','Cover 3','Take away the deep ball. Allows short gains.']
]);
group('kick',[
  ['fg','Field goal','Kick for three. A miss yields possession.'],
  ['punt','Punt','Trade possession for field position.'],
  ['pat','Extra point','Kick for one after a touchdown.'],
  ['kick','Kick deep','Force a long drive or a return.'],
  ['sky','Sky kick','A short, high kick to limit the return.'],
  ['onside','Onside kick','Risk field position to keep possession.'],
  ['return','Set return','Set up blocks for a runback.'],
  ['hands','Hands team','Protect against an onside kick.'],
  ['block','Kick block','Rush the kicker. Fewer return blockers.'],
  ['safe','Safe return','Secure the kick and protect the ball.']
]);
group('clock',[
  ['kneel','Kneel down','Lose one yard and keep the clock moving.'],
  ['spike','Spike','Stop the clock immediately. Costs a down.']
]);
const offense = ['dive','sweep','option','slants','flood','post','screen','pa'];
const defense = ['base','stack','edge','man','zone','deep'];
const clamp = (x,min,max)=>Math.max(min,Math.min(max,x));
const round = Math.round;
const rand = g => {
  let t = g.seed = (g.seed + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15),t|1);
  t ^= t + Math.imul(t ^ (t >>> 7), t|61);
  return ((t ^ (t >>> 14)) >>> 0)/4294967296;
};
const between = (g,min,max)=>min+Math.floor(rand(g)*(max-min+1));
function weighted(g, ids, weights) {
  let n = rand(g)*weights.reduce((a,b)=>a+b,0);
  for (let i=0;i<ids.length;i++) if ((n-=weights[i])<0) return ids[i];
  return ids[ids.length-1];
}
const stats = ()=>({yards:0,plays:0,rush:0,pass:0,att:0,comp:0,first:0,td:0,turnovers:0,sacks:0,fg:0,fgAtt:0,third:0,thirdAtt:0});
const trail = (g,p=g.poss)=>g.score[1-p]-g.score[p];
const end = g=>g.q===2||g.q===4;
const preference = g=>[5.4,1,-1.55,-4.15][g.difficulty] + (g.home===0?1.1:g.home===1?-1.1:0);
const edge = (g,p,special=false)=>clamp((g.teams[p][special?'st':'off']-g.teams[1-p][special?'st':'def'])*.39 + (p?-1:1)*preference(g),-26,26);
function resetDowns(g, spot) {
  g.spot = spot;
  g.down = 1;
  g.toGo = Math.min(10,100-spot);
}
function setupKick(g,p,spot=35) {
  g.phase='kickoff';
  g.poss=p;
  g.running=false;
  resetDowns(g,spot);
}
function create({teams,difficulty=1,minutes=4,seed=Date.now(),home=0}) {
  const g = {teams,difficulty,minutes,home,score:[0,0],q:1,clock:minutes*60,timeouts:[3,3],stats:[stats(),stats()],log:[],seed:seed>>>0,
    intent:null,ot:null,reads:[{},{}],firstKicker:0};
  g.firstKicker=between(g,0,1);
  setupKick(g,g.firstKicker);
  return g;
}
function fgChance(g) {
  const d = 117-g.spot;
  const touch = (g.teams[g.poss].st-78)*.35 + (g.poss?-1:1)*preference(g)*.24;
  return clamp(1/(1+Math.exp((d-47-touch)/6.1)),.025,.987);
}
function calls(g) {
  let ids=[];
  if (g.phase==='kickoff') ids=g.poss?['return','hands']:['kick','sky','onside'];
  if (g.phase==='try') {
    if (g.poss) ids=g.intent==='pat'?['block']:defense;
    else ids=g.q>=6?['twoRun','twoPass']:['pat','twoRun','twoPass'];
  }
  if (g.phase==='scrimmage') {
    if(g.poss) ids = g.intent==='punt'?['return','safe','block']:g.intent==='fg'?['block']:defense;
    else {
      ids=offense.slice();
      if (g.spot>=52) ids.push('fg');
      if (!g.ot) {
        if (g.spot<75) ids.push('punt');
        if (g.spot>1) ids.push('kneel');
        if (g.running) ids.push('spike');
      }
    }
  }
  return ids.map(key=> key==='fg'?{...book.fg,label:(117-g.spot)+' yd FG',hint:round(fgChance(g)*100)+'% estimate • three points.'}:book[key]);
}
function timeout(g) {
  if (!g.running || !g.timeouts[0] || g.phase!=='scrimmage'||g.ot) return false;
  g.timeouts[0]--; g.running=false;
  return true;
}
function cpuTempo(g) {
  if (end(g) && g.clock<=55 && (g.q===2 || trail(g)>=0)) return 'hurry';
  if (g.q===4 && trail(g)<0 && g.clock<=85) return 'chew';
  return 'normal';
}
function runoff(g,tempo='normal') {
  if (!g.running || g.ot || g.phase!=='scrimmage') return 0;
  if (g.poss) tempo=cpuTempo(g);
  return tempo==='hurry'?2:tempo==='chew'?24:11;
}
function kickPlan(g) {
  const diff=trail(g), last=g.q===4, d=117-g.spot, near=d<=52, short=g.toGo<=2;
  if (g.phase==='try') {
    if (g.q>=6 || (g.ot && g.ot.turn===1 && diff===2)) return 'two';
    if (last && g.clock<=90 && [2,5,-1,-5,-12].includes(diff) && g.clock>0) return 'two';
    if (last && g.clock===0 && diff===2) return 'two';
    return 'pat';
  }
  if (g.phase!=='scrimmage') return null;
  const desperate=(last && g.clock<=76 && diff>0) || (g.ot && g.ot.turn===1 && diff>0);
  if (g.ot && g.ot.turn===1 && diff===0 && d<=31) return 'fg';
  if (end(g) && g.clock-runoff(g)<=7 && !(last && diff<0)) return d<=65 && (!last || diff<=3)?'fg':null;
  if (g.down!==4) return null;
  if (desperate && diff>3) return null;
  if (desperate && d<=57 && (!short || d<46)) return 'fg';
  if (desperate) return null;
  if (short && (g.spot>=96 || (g.spot>=49 && !near))) return null;
  if (near) return 'fg';
  if (g.ot || g.spot>=62) return null;
  return 'punt';
}
function offenseWeights(g) {
  if (g.phase==='try') return [45,0,0,0,55,0,0,0];
  if (end(g) && g.clock-runoff(g)<=7 && (g.q===2||trail(g)>=0) && g.spot<76) return [0,0,0,1,4,85,0,10];
  if (g.toGo<=2 || g.spot>=97) return [38,13,15,15,6,0,4,9];
  if (g.down>=3 && g.toGo>=8) return [3,4,4,7,26,27,5,24];
  if (end(g) && g.clock<=42 && (g.q===2 || trail(g)>=0)) return [4,6,3,19,31,15,6,16];
  if (g.q===4 && trail(g)<0 && g.clock<75) return [29,21,20,12,3,1,7,7];
  if (g.spot>86 || g.down>=3) return [13,13,12,22,14,2,11,13];
  return [17,13,12,16,9,8,12,13];
}
function defenseWeights(g) {
  if (g.toGo<=2 || g.spot>=97 || (g.q===4 && g.clock<=55 && trail(g)<0)) return [25,36,17,10,11,1];
  if (g.down>=3 && g.toGo>=8 || (end(g) && g.clock<=30 && (g.q===2||trail(g)>=0))) return [8,3,5,23,23,38];
  if (g.down>=3 || g.spot>85) return [24,12,13,16,28,7];
  return [27,14,15,17,17,10];
}
function shouldKneel(g) {
  if (g.q!==4 || trail(g)>=0 || g.spot<=4 || g.down===4) return false;
  const left=4-g.down;
  return g.clock<=1+Math.max(0,left-g.timeouts[1-g.poss])*24;
}
function onside(g) {
  return g.q===4 && trail(g)>0 && (g.clock<=44 || (trail(g)>8 && g.clock<=95));
}
function suggest(g) {
  if (g.phase==='final') return null;
  if (g.phase==='kickoff') return g.poss?(onside(g)?'hands':'return'):(onside(g)?'onside':'kick');
  if (g.poss && g.intent==='punt') return 'return';
  if (g.poss && (g.intent==='fg'||g.intent==='pat')) return 'block';
  if (!g.poss && g.phase==='try') return kickPlan(g)==='pat'?'pat':(g.seed%2?'twoRun':'twoPass');
  if (!g.poss && shouldKneel(g)) return 'kneel';
  if (!g.poss && kickPlan(g)) return kickPlan(g);
  const copy={seed:g.seed^0x713d8d04};
  return g.poss?weighted(copy,defense,defenseWeights(g)):weighted(copy,offense,offenseWeights(g));
}
// Tactical advantage by offensive call (rows) vs defensive front (columns).
const match = {
  dive:   [-1,-4, 1,-1, 2, 3],
  sweep:  [ 0, 2,-4, 1, 1, 2],
  option: [ 0,-1,-4, 2, 2, 2],
  slants: [-1, 1, 1, 2,-3, 2],
  flood:  [ 1, 1, 0,-1, 2,-2],
  post:   [ 0, 3, 1,-2, 1,-4],
  screen: [-1, 2,-3, 4,-2, 1],
  pa:     [ 1, 4, 0,-2, 0,-2]
};
function chooseCPU(g) {
  if (g.phase==='kickoff') return g.poss?(onside(g)?'onside':rand(g)<.18?'sky':'kick'):(onside(g)?'hands':'return');
  if (g.poss && g.intent) return g.intent==='two'?(rand(g)<.5?'twoRun':'twoPass'):g.intent;
  if (g.poss && shouldKneel(g)) return 'kneel';
  const ids=g.poss?offense:defense, w=g.poss?offenseWeights(g):defenseWeights(g);
  // Scout the human's past tendencies only. Decay history to let a change of plan work.
  const reads=g.reads[g.poss];
  for (let i=0;i<w.length;i++) {
    let advantage=0;
    for (const [key,count] of Object.entries(reads)) {
      advantage += count * (g.poss?match[ids[i]][defense.indexOf(key)]:-match[key][i]);
    }
    w[i] *= Math.exp(clamp(advantage * [0,.022,.051,.09][g.difficulty],-2.6,2.6));
  }
  return weighted(g,ids,w);
}
function remember(g,id) {
  if (!offense.includes(id) && !defense.includes(id)) return;
  const reads=g.reads[g.poss];
  for (const key in reads) reads[key]*=.83;
  reads[id]=(reads[id]||0)+1;
}

function finish(g) {
  g.phase='final'; g.running=false; g.intent=null;
}
function overtime(g,turn=0) {
  if (turn===0) {
    g.q++;
    g.ot={first:g.ot?1-g.ot.first:between(g,0,1),turn};
    g.timeouts=[0,0];
  }
  g.running=false;
  g.ot.turn=turn;
  g.poss=turn?1-g.ot.first:g.ot.first;
  g.phase=g.q>=7?'try':'scrimmage';
  resetDowns(g,g.q>=7?97:75);
}
function endDrive(g, spot) {
  g.running=false;
  if (g.ot) {
    if (g.ot.turn===0) overtime(g,1);
    else if (g.score[0]===g.score[1]) overtime(g);
    else finish(g);
  } else {
    g.poss=1-g.poss;
    g.phase='scrimmage';
    resetDowns(g,clamp(spot,1,99));
  }
}
function afterScore(g,p,safety=false) {
  if (g.ot) {
    if (p!==g.poss) finish(g);
    else endDrive(g);
  }
  else setupKick(g,safety?1-p:p,safety?20:35);
}
function touchdown(g,e,p,returnTD=false) {
  g.score[p]+=6; g.stats[p].td++;
  e.td=true;
  e.headline=(returnTD?'Return TD':'Touchdown')+' • '+g.teams[p].abbr;
  g.running=false;
  if (g.ot && (p!==g.poss || (g.ot.turn && trail(g,p)<0))) return finish(g);
  if (!g.ot && g.q===4 && g.clock===0 && (trail(g,p)>2 || trail(g,p)<0)) return finish(g);
  g.phase='try'; g.poss=p;
  resetDowns(g,97);
}
function tick(g,n) { if (!g.ot) g.clock=Math.max(0,g.clock-n) }
function nextPeriod(g) {
  if (g.clock>0 || g.ot || g.phase==='try' || g.phase==='final') return;
  g.running=false;
  if (g.q===4) {
    if (trail(g)===0) overtime(g);
    else finish(g);
    return;
  }
  g.q++; g.clock=g.minutes*60;
  if (g.q===3) {
    g.timeouts=[3,3];
    setupKick(g,1-g.firstKicker);
  }
}
function prepare(g,e) {
  nextPeriod(g);
  if (g.running && end(g) && g.timeouts[1] && g.clock<=(g.q===4?50:32)) {
    const wantsBall=g.poss===0 && g.q===4 && (trail(g,1)>0 || (trail(g,1)===0 && g.spot>=62 && g.down===4));
    const attacking=g.poss===1 && (g.q===2 || trail(g,1)>=0) && (g.clock<=16 || g.clock%4===0);
    if (wantsBall || attacking) {
      g.running=false;
      g.timeouts[1]--;
      e.cpuTimeout=true;
      e.text+=' '+g.teams[1].abbr+' timeout.';
    }
  }
  if (g.q!==e.q) e.text+=' '+(g.q===3?'Halftime.':g.ot?'Overtime '+(g.q-4)+'.':'End of Q'+e.q+'.');
  g.intent=g.poss?kickPlan(g):null;
  e.score=g.score.slice();
  Object.freeze(e.score);
  Object.freeze(e);
  g.log.push(e);
  return e;
}
function kickReturn(g,e) {
  const p=g.poss, diff=edge(g,p,true), punt=e.kind==='punt', kick=e.offId;
  if (kick==='onside') {
    e.yards=between(g,10,15); e.outcome='onside';
    e.recovered=rand(g)<clamp((e.defId==='hands'?.048:.22)+diff*.003,.02,.34);
    tick(g,2);
    if (e.recovered) {g.phase='scrimmage'; resetDowns(g,g.spot+e.yards)}
    else endDrive(g,100-g.spot-e.yards);
    e.headline=g.teams[g.poss].abbr+' recovers';
    e.text=e.headline+' the onside kick.';
    return;
  }
  const blocked=punt && rand(g)<(e.defId==='block'?.07:.006);
  const leg=(g.teams[p].st-78)*.18+diff*.11;
  const length=punt?(blocked?between(g,1,9):between(g,33,51)+leg):kick==='sky'?between(g,40,54)+leg:between(g,56,72)+leg;
  e.yards=clamp(round(length),1,100-g.spot);
  const fielded=100-g.spot-e.yards;
  if (fielded===0) {
    const spot=punt?20:25;
    e.outcome='touchback'; e.headline='Touchback';
    e.text='Through the end zone. '+g.teams[1-p].abbr+' starts at the '+spot+'.';
    if(punt)tick(g,5);
    endDrive(g,spot);
    return;
  }
  if (punt && !blocked && (e.defId==='safe' || (fielded<10 && rand(g)<.72))) {
    e.outcome='return'; e.headline='Fair catch';
    e.text=e.yards+'-yard punt. Fair catch at the '+fielded+'.';
    tick(g,5);
    endDrive(g,fielded);
    return;
  }
  const open=e.defId==='return';
  let ret=(punt?between(g,0,14):kick==='sky'?between(g,4,12):between(g,11,28)) - diff*.19;
  if(!open)ret*=.47;
  if (open && rand(g)<.055) ret+=between(g,14,78);
  e.returnYards=clamp(round(ret),0,100-fielded);
  e.outcome='return';
  tick(g,(punt?5:1)+Math.ceil(e.returnYards/6));
  e.headline=blocked?'Blocked punt':e.returnYards+' yd return';
  e.text=(blocked?'Punt deflected. ':e.yards+'-yard '+(punt?'punt':'kick')+'. ')+g.teams[1-p].abbr+' returns it '+e.returnYards+' yards.';
  if(fielded+e.returnYards===100) touchdown(g,e,1-p,true);
  else endDrive(g,fielded+e.returnYards);
}
function placeKick(g,e) {
  const p=g.poss, pat=e.kind==='pat', stat=g.stats[p];
  const good=rand(g)<(pat?clamp(.979+edge(g,p,true)*.001,.94,.995):fgChance(g));
  e.distance=117-g.spot;
  e.outcome=good?'good':'miss';
  e.headline=pat?(good?'Extra point good':'Extra point missed'):(e.distance+' yd FG '+(good?'good':'missed'));
  e.text=g.teams[p].abbr+' • '+(good?'Straight through the uprights.':rand(g)<.5?'Wide left.':'Wide right.');
  if (!pat) {stat.fgAtt++; tick(g,5)}
  if (good) {
    g.score[p]+=pat?1:3;
    if (!pat) stat.fg++;
  }
  if (good||pat) afterScore(g,p);
  else endDrive(g,Math.max(20,100-g.spot));
}
function conversion(g,e) {
  const run=e.offId==='twoRun';
  const adv=match[run?'dive':'flood'][defense.indexOf(e.defId)];
  const good=rand(g)<clamp(.476+adv*.057+edge(g,g.poss)*.012,.15,.85);
  e.outcome=run?'run':good?'complete':'incomplete';
  e.air=run?0:3;
  e.yards=good?3:run?between(g,0,2):0;
  e.headline=good?'Two points!':'Try stopped';
  e.text=run?(good?'HB barrels across the goal line.':'Stuffed just short of the line.'):(good?'WR hauls in the fade.':'The corner breaks up the fade.');
  if(good) g.score[g.poss]+=2;
  afterScore(g,g.poss);
}
const passes={
  slants:[.748,3,8,.036,.019],
  flood: [.64,6,14,.065,.023],
  post:  [.389,17,34,.101,.05],
  screen:[.817,-3,1,.029,.009],
  pa:    [.595,8,19,.077,.03]
};
function execute(g,e) {
  const {offId:o,defId:d,kind}=e, diff=edge(g,g.poss);
  // Repeated identical calls are easier to diagnose. Occasional repeats are free.
  const pattern=g.reads[g.poss][g.poss?d:o]||0;
  const read=Math.max(0,pattern-2.6)*[.16,.76,.92,1.04][g.difficulty];
  const matchup=(match[o]?.[defense.indexOf(d)]||0)+(g.poss?read:-read);
  if (kind==='kneel') {
    e.yards=-1; e.outcome='kneel'; e.text='QB takes a knee.';
  } else if (kind==='spike') {
    e.outcome='spike'; e.text='QB spikes it to stop the clock.';
  } else if (kind==='run') {
    const spread=o==='sweep'?8:o==='option'?7:5;
    let gain=3.9+(rand(g)-rand(g))*spread*1.5+diff*.128+matchup*1.07;
    if(rand(g)<.077+diff*.0015+matchup*.006) gain+=between(g,6,19)+(rand(g)<.21?between(g,10,53):0);
    e.yards=Math.max(-5,round(gain));
    e.outcome=rand(g)<clamp((o==='option'?.019:.011)-diff*.00036,.004,.036)?'fumble':'run';
    e.text=e.yards<=0?'The front closes the gap.':o==='dive'?'HB cuts through the middle.':o==='option'?'QB keeps it off tackle.':'WR turns the corner.';
  } else {
    const [chance,min,max,sack,int]=passes[o];
    const rush=(d==='man'?.053:d==='stack'?.023:d==='deep'?-.021:0);
    const screen=o==='screen';
    const desperation=o==='post' && end(g) && g.clock<=8 && g.spot<66 && (g.q===2||trail(g)>=0);
    e.air=clamp(desperation?between(g,38,58):between(g,min,max),1-g.spot,100-g.spot);
    if (rand(g)<clamp(sack+rush-diff*.0027-matchup*.006,.009,.24)) {
      e.yards=-between(g,2,10);
      e.outcome='sack';e.air=0;e.text='The rush gets home before the throw.';
    } else if (rand(g)<clamp(int-diff*.0009-matchup*.003,.004,.09)) {
      e.air=Math.max(0,e.air);
      e.yards=e.air;e.outcome='interception';e.text='A defensive back undercuts the route.';
    } else if (rand(g)<clamp(chance+diff*.0085+matchup*.046-(desperation?.142:0),.145,.947)) {
      let yac=screen?between(g,1,13):between(g,0,6);
      if (rand(g)<.085) yac+=between(g,6,33);
      e.yards=e.air+Math.max(0,round(yac+matchup*(screen?1.38:.25)+diff*.051));
      e.outcome=rand(g)<.008?'fumble':'complete';
      e.text=screen?'RB slips out behind the line.':o==='pa'?'TE leaks open off the fake.':o==='post'?'WR tracks down the deep ball.':o==='flood'?'WR finds space by the sideline.':'WR catches it in stride.';
    } else {
      e.outcome='incomplete'; e.text=rand(g)<.5?'Broken up at the catch point.':'QB throws just out of reach.';
    }
  }
  e.yards=clamp(e.yards,-g.spot,100-g.spot);
  if(e.outcome==='fumble' && (g.spot+e.yards===100 || g.spot+e.yards===0)) e.outcome=kind==='run'?'run':'complete';
  if(e.outcome==='interception'||e.outcome==='fumble') {
    if(g.spot+e.yards<100) e.returnYards=Math.min(g.spot+e.yards,between(g,0,16)+(rand(g)<.1?between(g,9,74):0));
  }
  const t=kind==='kneel'||kind==='spike'?1:between(g,3,6)+Math.ceil((Math.max(e.yards,e.air,0)+e.returnYards)/10);
  tick(g,t);
}
function scrimmage(g,e) {
  execute(g,e);
  const {kind,outcome,offId:o,yards:y}=e, p=g.poss, s=g.stats[p];
  const lost=outcome==='fumble'||outcome==='interception';
  const endSpot=g.spot+y, net=outcome==='interception'?0:y, pass=kind==='pass'&&outcome!=='sack';
  s.plays++;s.yards+=net;
  if (pass||kind==='spike') {
    s.att++; s.pass+=net;
    if (outcome==='complete'||outcome==='fumble') s.comp++;
  } else s.rush+=net;
  if (outcome==='sack') g.stats[1-p].sacks++;
  if (g.down===3) s.thirdAtt++;
  if (lost) {
    s.turnovers++;
    e.headline=outcome==='fumble'?'Fumble lost':'Intercepted!';
    e.text=(outcome==='fumble'?'Ball punched loose. ':e.text+' ')+g.teams[1-p].abbr+(endSpot===100?' takes a touchback.':' returns it '+e.returnYards+' yards.');
    if(endSpot===e.returnYards) touchdown(g,e,1-p,true);
    else endDrive(g,endSpot===100?20:100-endSpot+e.returnYards);
    return;
  }
  if (endSpot===0) {
    e.safety=true;
    e.headline='Safety • '+g.teams[1-p].abbr;
    e.text='Tackled in the end zone for two points.';
    g.score[1-p]+=2;
    return afterScore(g,1-p,true);
  }
  const first=y>=g.toGo;
  if(first) {s.first++; if(g.down===3)s.third++}
  if(endSpot===100) {
    e.text+=' '+y+'-yard score.';
    return touchdown(g,e,p);
  }
  e.headline=outcome==='incomplete'?'Incomplete':outcome==='spike'?'Clock stopped':(outcome==='sack'?'Sack • ':'')+(y>0?'+':'')+y+' yd'+(first?' • First down':'');
  if (!first && g.down===4) {
    e.headline='Turnover on downs';
    e.text+=' '+g.teams[1-p].abbr+' takes over.';
    return endDrive(g,100-endSpot);
  }
  const out=(outcome==='complete'&&o==='flood'&&rand(g)<.8)||(o==='sweep'&&rand(g)<.36);
  g.running=!(g.ot || outcome==='incomplete' || kind==='spike' || out || (first && end(g) && g.clock<=40));
  if (out && outcome!=='incomplete' && outcome!=='sack')e.text+=' Out of bounds.';
  if (first) resetDowns(g,endSpot);
  else {g.spot=endSpot; g.down++;g.toGo-=y}
}
function step(g,id,tempo='normal') {
  if (!calls(g).some(c=>c.id===id)) return null;
  const {phase,poss,spot,down,toGo,q,clock}=g;
  const cpu=chooseCPU(g);
  let offId=poss?cpu:id;
  const defId=poss?id:offId==='fg'||offId==='pat'?'block':offId==='punt'?'return':cpu;
  let kind=book[offId].kind;
  if (phase==='kickoff') kind='kickoff';
  else if (kind==='kick'||kind==='clock') kind=offId;
  const e={phase,poss,spot,down,toGo,q,clock,kind,offId,defId,offense:book[offId].label,defense:book[defId].label,yards:0,returnYards:0,air:0,td:false,safety:false,recovered:false};
  tick(g,kind==='spike'?0:runoff(g,tempo));
  if (!g.ot && !g.clock && phase==='scrimmage') {
    e.kind='kneel';e.outcome='clock';e.headline='Time expires';e.text='The clock runs out before the snap.';
    return prepare(g,e);
  }
  remember(g,id);
  if(kind==='kickoff'||kind==='punt') kickReturn(g,e);
  else if (kind==='fg'||kind==='pat') placeKick(g,e);
  else if (phase==='try') conversion(g,e);
  else scrimmage(g,e);
  return prepare(g,e);
}
root.FB=Object.freeze({create,calls,suggest,timeout,step,runoff,fgChance});
})(globalThis);
