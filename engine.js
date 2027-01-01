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
  ['power','Power O','Follow a pulling guard. Good for tough yards.'],
  ['counter','Counter','Show one way and cut back against pursuit.'],
  ['draw','HB draw','Show pass, then run underneath a deep shell.'],
  ['sneak','QB sneak','Surge behind the center. Best for one yard.'],
  ['toss','Toss','Race for the sideline. Risk losing yards.'],
  ['trap','Trap','Let a lineman rush, then seal him inside.'],
  ['stretch','Wide zone','Stretch the front and find a cutback lane.'],
  ['twoOption','Option try','QB keeps outside against an inside rush.'],
  ['twoRun','Power try','Two points on a downhill run.']
]);
group('pass',[
  ['slants','Quick slants','Beat pressure with a fast release.'],
  ['flood','Sideline flood','Stretch the zones. Can stop the clock.'],
  ['post','Deep post','Attack a run blitz or press coverage. Needs time.'],
  ['screen','RB screen','Invite the rush and slip behind it.'],
  ['pa','Play action','Fake the run to draw in linebackers.'],
  ['mesh','Mesh','Cross two short routes to shake man coverage.'],
  ['hitch','Curl flats','Quick outside reads against soft cushions.'],
  ['seam','TE seam','Split two high safeties up the middle.'],
  ['verts','Four verts','Four deep routes. Needs time in the pocket.'],
  ['wheel','RB wheel','Isolate a back on a linebacker up the sideline.'],
  ['corner','Smash','High and low reads against two deep safeties.'],
  ['boot','Bootleg','Roll away from pressure. Beware contain.'],
  ['bubble','Bubble screen','Fast perimeter throw against a soft corner.'],
  ['dig','Dagger','Clear space for a deep crossing route.'],
  ['go','Hail Mary','Last-chance heave. High interception risk.'],
  ['twoBoot','Bootleg try','Roll out and find the tight end in the flat.'],
  ['twoPass','Fade try','Two points on a corner route.']
]);
group('defense',[
  ['base','Balanced 4–3','Solid against the run and short throws.'],
  ['stack','Run blitz','Clog the middle. Watch for play action.'],
  ['edge','Contain edge','Seal off sweeps, options and screens.'],
  ['man','Man blitz','Pressure deep throws. Watch for screens.'],
  ['zone','Cover 2','Jump short throws. Susceptible to runs.'],
  ['spy','QB spy','Shadow a mobile QB. Leaves fewer deep defenders.'],
  ['crash','Goal line','Pack the interior. Vulnerable to play action.'],
  ['fire','Zone blitz','Pressure with zone help. Vulnerable in the flats.'],
  ['press','Press man','Jam quick routes. Risk getting beaten deep.'],
  ['robber','Cover 1 robber','Jump inside routes. Leaves outside receivers alone.'],
  ['quarters','Quarters','Four deep defenders. Concede the underneath.'],
  ['prevent','Prevent','Keep the ball in front. Gives up short gains.'],
  ['nickel','Nickel match','Match slot receivers with an extra defensive back.'],
  ['bracket','Double wide','Double the outside threat. Watch backs and tight ends.'],
  ['overload','Edge blitz','Force a quick throw. Susceptible to screens.'],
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
  ['safe','Safe return','Fair catch and keep defenders home for a fake.'],
  ['squib','Squib kick','Keep it low to burn time. Shorter field for them.'],
  ['cornerKick','Corner kick','Pin the returner near the sideline. Risk a short kick.'],
  ['coffin','Coffin punt','Aim inside the 10. Limited distance from deep.'],
  ['hang','Hang punt','Trade distance for extra coverage time.'],
  ['fakeRun','Fake punt run','Upback takes the snap. Best on fourth and short.'],
  ['fakePass','Fake FG pass','Holder looks for a tight end. Failure gives up the ball.'],
  ['wall','Wall return','Seal a sideline. Better against a corner kick.'],
  ['reverse','Reverse return','Change direction for a big play. Risk losing ground.'],
  ['middle','Middle return','Take the direct lane. Reliable but fewer breakaways.'],
  ['contain','Safe rush','Guard the holder and tight end against a fake.'],
  ['sellout','All-out block','Maximum rush. A fake or return can break free.']
]);
group('clock',[
  ['kneel','Kneel down','Lose one yard and keep the clock moving.'],
  ['spike','Spike','Stop the clock immediately. Costs a down.']
]);
const offense = ['dive','sweep','option','power','counter','draw','sneak','toss','trap','stretch',
  'slants','flood','post','screen','pa','mesh','hitch','seam','verts','wheel','corner','boot','bubble','dig','go'];
const defense = ['base','stack','edge','man','zone','deep','spy','crash','fire','press','robber','quarters','prevent','nickel','bracket','overload'];
const tries=['twoRun','twoPass','twoBoot','twoOption'];
const placeDefense=['block','contain','sellout'];
const returns=['return','wall','reverse','middle'];
const puntDefense=[...returns,'safe','block','sellout'];
const isPunt=id=>id==='punt'||id==='coffin'||id==='hang';
const play=id=>Object.prototype.hasOwnProperty.call(book,id)?book[id]:undefined;
function tactics(g,id) {
  if (g.phase==='scrimmage') {
    if (!g.poss&&offense.includes(id)) return ['base','protect','attack'];
    if (g.poss&&!g.intent&&defense.includes(id)) return ['base','strip','wrap'];
  }
  return ['base'];
}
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
function placeWeights(g,pat) {
  return [56,pat?3:g.toGo<=4?33:10,19];
}
const blockOdds={block:.021,contain:.003,sellout:.072};
function fgChance(g) {
  const weights=placeWeights(g,false);
  const blocks=placeDefense.reduce((sum,id,i)=>sum+weights[i]*blockOdds[id],0);
  return unblockedChance(g)*(1-blocks/weights.reduce((sum,w)=>sum+w,0));
}
function unblockedChance(g) {
  const d = 117-g.spot;
  const touch = (g.teams[g.poss].st-78)*.35 + (g.poss?-1:1)*preference(g)*.24;
  return clamp(1/(1+Math.exp((d-47-touch)/6.1)),.025,.987);
}
function calls(g) {
  let ids=[];
  if (g.phase==='kickoff') ids=g.poss?[...returns,'hands']:['kick','sky','squib','cornerKick','onside'];
  if (g.phase==='try') {
    if (g.poss) ids=g.intent==='pat'?placeDefense:defense;
    else ids=g.q>=6?tries:['pat',...tries];
  }
  if (g.phase==='scrimmage') {
    if(g.poss) ids = g.intent==='punt'?puntDefense:g.intent==='fg'?placeDefense:defense;
    else {
      ids=offense.slice();
      if (g.spot>=52) {
        ids.push('fg');
        if(g.down===4)ids.push('fakePass');
      }
      if (!g.ot) {
        if (g.spot<75) {
          ids.push('punt','coffin','hang');
          if(g.down===4)ids.push('fakeRun');
        }
        if (g.spot>1) ids.push('kneel');
        if (g.running) ids.push('spike');
      }
    }
  }
  return ids.map(key=> key==='fg'?{...book.fg,label:(117-g.spot)+' yd FG',hint:round(fgChance(g)*100)+'% estimate • three points.'}:book[key]);
}
function timeout(g) {
  if (g.ruling || !g.running || !g.timeouts[0] || g.phase!=='scrimmage'||g.ot) return false;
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
// The same situation weights drive suggested calls and the opposing coordinator.
// Keep these in offense/defense order; uncovered situations use the base mix.
function offenseWeights(g) {
  const left=g.clock-runoff(g), late=end(g)&&left<=7&&(g.q===2||trail(g)>=0), dist=100-g.spot;
  if(late&&dist>35)return [0,0,0,0,0,0,0,0,0,0, 0,2,16,0,3,0,0,2,12,0,0,0,0,6,59];
  if(late&&dist>10)return [0,0,0,0,0,0,0,0,0,0, 0,12,28,0,8,0,0,9,19,6,9,0,0,9,0];
  if(g.toGo<=2||g.spot>=97)return [16,5,8,17,5,1,g.toGo===1?18:3,5,6,6, 7,2,0,2,6,4,1,1,0,1,2,6,3,0,0];
  if(g.down>=3&&g.toGo>=8)return [1,1,2,1,2,3,0,1,1,1, 4,13,12,5,6,4,2,8,9,5,6,4,2,13,0];
  if(end(g)&&g.clock<=42&&(g.q===2||trail(g)>=0))return [1,2,2,0,0,1,0,3,0,1, 5,20,11,3,5,5,8,4,4,6,10,4,2,7,0];
  if(g.q===4&&trail(g)<0&&g.clock<75)return [17,7,10,18,11,6,0,5,12,9, 4,1,0,2,3,1,0,0,0,0,0,1,1,0,0];
  if(g.spot>86||g.down>=3)return [8,4,6,7,4,2,0,4,4,5, 9,9,1,6,6,9,7,4,0,3,6,7,4,2,0];
  return [9,6,7,6,6,4,0,5,4,6, 7,6,5,5,6,5,5,4,3,4,4,5,4,4,0];
}
function defenseWeights(g) {
  if (g.phase==='try'||g.toGo<=2||g.spot>=97)return [14,18,11,6,6,0,6,22,4,7,5,0,0,2,0,3];
  if (end(g)&&g.clock<=8&&(g.q===2||trail(g)>=0)&&g.spot<67)return [0,0,0,2,0,15,0,0,1,0,0,23,49,0,8,2];
  if (g.q===4 && g.clock<=55 && trail(g)<0)return [18,18,14,7,6,3,6,7,5,5,4,1,0,3,0,5];
  if (g.down>=3&&g.toGo>=8||end(g)&&g.clock<=30&&(g.q===2||trail(g)>=0))return [6,1,3,10,10,18,2,0,10,3,5,14,g.toGo>15?8:1,10,7,7];
  if (g.down>=3||g.spot>85)return [14,8,10,8,12,4,6,3,8,8,7,3,0,8,4,6];
  return [18,8,9,8,10,9,5,1,7,6,5,5,0,8,4,5];
}
function shouldKneel(g) {
  if (g.q!==4 || trail(g)>=0 || g.spot<=4 || g.down===4) return false;
  const left=4-g.down;
  return g.clock<=1+Math.max(0,left-g.timeouts[1-g.poss])*24;
}
function onside(g) {
  return g.q===4 && trail(g)>0 && (g.clock<=44 || (trail(g)>8 && g.clock<=95));
}
function choosePunt(g) {
  return g.spot>=47?'coffin':g.spot>35&&g.seed%3===0?'hang':'punt';
}
function suggest(g) {
  if (g.phase==='final') return null;
  if (g.phase==='kickoff') {
    if(g.poss)return onside(g)?'hands':g.seed%5===0?'middle':'return';
    if(onside(g))return 'onside';
    if(g.q===4&&trail(g)<0&&g.clock<8)return 'squib';
    return g.seed%6===0?'cornerKick':'kick';
  }
  if (g.poss && g.intent==='punt') return g.toGo<=3?'safe':'return';
  if (g.poss && (g.intent==='fg'||g.intent==='pat')) return g.toGo<=3&&g.intent==='fg'&&g.down===4?'contain':'block';
  if (!g.poss && g.phase==='try') return kickPlan(g)==='pat'?'pat':tries[g.seed%4];
  if (!g.poss && shouldKneel(g)) return 'kneel';
  if (!g.poss) {
    const plan=kickPlan(g);
    if(plan)return plan==='punt'?choosePunt(g):plan;
  }
  const copy={seed:g.seed^0x713d8d04};
  return g.poss?weighted(copy,defense,defenseWeights(g)):weighted(copy,offense,offenseWeights(g));
}
// Relative leverage by offense row versus defense column. Positive favors the offense.
// The CPU reads this table only with historical tendencies, never the current human call.
const match = {
  //        base stack edge man C2 C3 spy goal fire press robber qtrs prevent nickel double overload
  dive:   [-1,-4, 1,-1, 2, 3,  0,-5,-1, 1, 0, 3, 5, 2, 2, 1],
  sweep:  [ 0, 2,-4, 1, 1, 2, -1, 1, 1,-2, 1, 1, 4,-1, 1,-3],
  option: [ 0,-1,-4, 2, 2, 2, -5,-2, 1, 1, 0, 2, 4, 2, 2, 1],
  power:  [-1,-3, 2,-1, 1, 2,  0,-5,-2, 1,-1, 3, 5, 2, 1, 2],
  counter:[-1, 2, 0, 1, 1, 1, -1,-2, 1,-1, 0, 2, 4, 1, 0,-3],
  draw:   [ 0,-4, 1, 0, 1, 3, -2,-5,-3, 1,-1, 3, 5, 2, 1, 1],
  sneak:  [ 0,-3, 2, 0, 2, 3, -2,-5,-1, 1, 0, 3, 4, 1, 2, 2],
  toss:   [ 0, 2,-4, 0, 0, 1, -1, 2, 0,-2, 1, 2, 4,-1, 2,-4],
  trap:   [-1, 1, 2, 0, 0, 1, -1,-4, 3, 0,-1, 1, 4, 1, 1,-2],
  stretch:[-1, 1,-3, 0, 0, 2,  0, 1, 1,-1, 1, 2, 4,-2, 1,-3],
  slants: [-1, 1, 1, 2,-3, 2, -1, 2, 0,-3,-4, 2, 4,-2, 0, 3],
  flood:  [ 1, 1, 0,-1, 2,-2,  0, 2, 0,-1, 2, 0, 2,-2,-2,-1],
  post:   [ 0, 3, 1,-2, 1,-4,  1, 4, 0, 3,-1,-4,-5, 0,-4,-2],
  screen: [-1, 2,-3, 4,-2, 1, -1, 1, 2,-1, 0, 1, 3,-2, 2, 4],
  pa:     [ 1, 4, 0,-2, 0,-2,  1, 4,-2, 2,-1,-2,-1, 0, 2,-3],
  mesh:   [ 0, 1, 1, 3,-2, 0, -1, 1,-2, 3,-3, 1, 3,-3, 0, 1],
  hitch:  [-1, 0, 1, 1,-3, 2,  0, 1, 1,-3, 2, 2, 4,-2,-2, 2],
  seam:   [ 0, 2, 1,-1, 3,-2,  1, 3,-1, 1,-3,-3,-4,-1, 3,-2],
  verts:  [ 0, 3, 1,-2, 2, 0,  1, 4,-1, 2, 1,-5,-5,-1,-1,-3],
  wheel:  [ 1, 2,-1, 1,-2, 0,  1, 1, 1, 1, 2,-3,-3,-3, 3,-2],
  corner: [ 0, 2, 1,-1, 3,-2,  1, 2, 1,-2, 1, 0,-2,-2,-3,-1],
  boot:   [ 0, 3,-4, 1, 0, 1, -3, 3, 1, 1,-2, 0, 1,-1, 1,-3],
  bubble: [-1, 1,-3, 2,-1, 2,  1, 1, 3,-4, 1, 1, 3,-2, 0, 4],
  dig:    [ 0, 2, 1,-2, 0, 3,  2, 3,-2, 0,-3, 0,-2,-2, 2,-2],
  go:     [ 0, 3, 1,-1, 0,-3,  2, 4,-1, 2, 1,-4,-6,-1,-2,-2]
};
function chooseCPU(g) {
  if (g.phase==='kickoff') {
    if (onside(g))return g.poss?'onside':'hands';
    if(g.poss&&g.q===4&&g.clock<8&&trail(g)<0)return 'squib';
    return g.poss?weighted(g,['kick','sky','squib','cornerKick'],[54,16,8,22]):weighted(g,returns,[54,16,9,21]);
  }
  if (g.poss && g.intent) {
    if(g.intent==='two')return weighted(g,tries,[32,27,22,19]);
    // Fake only on manageable fourth downs with time to use a conversion.
    if(g.down===4&&g.toGo<=5&&g.spot>=25&&(!end(g)||g.clock-runoff(g)>20)&&!g.ot) {
      if(g.intent==='punt'&&rand(g)<.135)return 'fakeRun';
      if(g.intent==='fg'&&g.spot<=90&&rand(g)<.085)return 'fakePass';
    }
    return g.intent==='punt'?choosePunt(g):g.intent;
  }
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
  if (g.untimed || g.clock>0 || g.ot || g.phase==='try' || g.phase==='final') return;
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
  const blocked=punt && rand(g)<(e.defId==='sellout'?.13:e.defId==='block'?.06:.006);
  const leg=(g.teams[p].st-78)*.18+diff*.11;
  let length;
  if (blocked) length=between(g,1,9);
  else if(kick==='coffin')length=Math.min(between(g,31,46)+leg,100-g.spot-between(g,-3,14));
  else if(kick==='hang')length=between(g,30,43)+leg;
  else if(punt)length=between(g,33,51)+leg;
  else if(kick==='sky')length=between(g,40,54)+leg;
  else if(kick==='squib') length=between(g,34,48)+leg;
  else if(kick==='cornerKick') length=between(g,rand(g)<.16?34:52,64)+leg;
  else length=between(g,56,72)+leg;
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
  const route=e.defId, open=returns.includes(route);
  let ret=(punt?between(g,0,14):kick==='squib'?between(g,0,8):kick==='sky'?between(g,4,12):kick==='cornerKick'?between(g,8,20):between(g,11,28))-diff*.19;
  if(!open)ret*=route==='sellout'?.19:.47;
  if(route==='wall')ret+=(kick==='cornerKick'?6:kick==='squib'?-3:-1);
  if(route==='middle')ret=(ret+(punt?8:kick==='squib'?8:22))/2;
  if(route==='reverse')ret-=kick==='squib'?9:5;
  const long=route==='middle'?.015:route==='reverse'?.145:route==='wall'?.073:.055;
  if(open&&rand(g)<long*(kick==='squib'?.03:kick==='sky'||kick==='hang'?.35:1))ret+=between(g,14,78);
  if(kick==='hang'||kick==='coffin')ret*=kick==='hang'?.28:.55;
  if(blocked)ret=0;
  e.returnYards=clamp(round(ret),0,100-fielded);
  e.outcome='return';
  tick(g,(punt?(kick==='hang'?6:5):kick==='squib'?4:1)+Math.ceil(e.returnYards/6));
  e.headline=blocked?'Blocked punt':e.returnYards+' yd return';
  e.text=(blocked?'Punt deflected. ':e.yards+'-yard '+(punt?'punt':'kick')+'. ')+g.teams[1-p].abbr+' returns it '+e.returnYards+' yards.';
  if(fielded+e.returnYards===100) touchdown(g,e,1-p,true);
  else endDrive(g,fielded+e.returnYards);
}
function placeKick(g,e) {
  const p=g.poss, pat=e.kind==='pat', stat=g.stats[p];
  // Block has a small chance to close the kicking lane. Going all-in exposes fakes.
  const blocked=rand(g)<blockOdds[e.defId]*(pat?.6:1);
  const good=!blocked&&rand(g)<(pat?clamp(.99+edge(g,p,true)*.001,.95,.997):unblockedChance(g));
  e.distance=117-g.spot;
  e.outcome=good?'good':'miss';
  e.headline=pat?(good?'Extra point good':'Extra point missed'):(e.distance+' yd FG '+(good?'good':'missed'));
  e.text=g.teams[p].abbr+' • '+(good?'Straight through the uprights.':rand(g)<.5?'Wide left.':'Wide right.');
  if(blocked){e.headline='Kick blocked';e.text=g.teams[1-p].abbr+' gets a hand on the kick.'}
  if (!pat) {stat.fgAtt++; tick(g,5)}
  if (good) {
    g.score[p]+=pat?1:3;
    if (!pat) stat.fg++;
  }
  if (good||pat) afterScore(g,p);
  else endDrive(g,Math.max(20,100-g.spot));
}
function conversion(g,e) {
  const run=book[e.offId].kind==='run';
  const concept={twoRun:'dive',twoPass:'flood',twoBoot:'boot',twoOption:'option'}[e.offId];
  const adv=match[concept][defense.indexOf(e.defId)];
  const good=rand(g)<clamp(.476+adv*.057+edge(g,g.poss)*.012,.15,.85);
  e.outcome=run?'run':good?'complete':'incomplete';
  e.air=run?0:3;
  e.yards=good?3:run?between(g,0,2):0;
  e.headline=good?'Two points!':'Try stopped';
  e.text=run?(good?'HB barrels across the goal line.':'Stuffed just short of the line.'):(good?'WR hauls in the fade.':'The corner breaks up the fade.');
  if(concept==='boot')e.text=good?'TE catches it in the flat.':'Defense seals the rollout.';
  if(concept==='option')e.text=good?'QB keeps it around the edge.':'QB is wrapped up short.';
  if(good) g.score[g.poss]+=2;
  afterScore(g,g.poss);
}
const passes={
  slants:[.748,3,8,.036,.019],
  flood: [.64,6,14,.065,.023],
  post:  [.389,17,34,.101,.05],
  screen:[.817,-3,1,.029,.009],
  pa:    [.595,8,19,.077,.03],
  mesh:   [.747,2,6,.038,.018],
  hitch:  [.724,3,7,.038,.02],
  seam:   [.555,9,18,.072,.034],
  verts:  [.373,18,35,.116,.058],
  wheel:  [.509,9,20,.092,.037],
  corner: [.613,6,12,.063,.029],
  boot:   [.691,3,10,.054,.02],
  bubble: [.836,-3,0,.021,.014],
  dig:    [.535,10,19,.083,.033],
  go:     [.165,36,57,.151,.146],
  fakePass:[.475,2,8,.117,.062]
};
const completions={
  slants:'WR cuts inside for the catch.',flood:'WR finds space by the sideline.',post:'WR tracks down the deep ball.',
  screen:'RB slips out behind the line.',pa:'TE leaks open off the fake.',mesh:'WR clears the traffic on the crossing route.',
  hitch:'WR comes back to the ball.',seam:'TE splits the safeties.',verts:'WR breaks free downfield.',wheel:'RB turns up the sideline.',
  corner:'WR settles in behind the corner.',boot:'QB rolls out and finds the tight end.',bubble:'Slot receiver slips behind a block.',
  dig:'WR cuts across the middle.',go:'WR brings down the jump ball!',fakePass:'The holder finds the tight end!'
};
const runSpec={
  dive:[4.0,5,'HB cuts through the middle.'],sweep:[3.8,8,'WR turns the corner.'],option:[3.8,7,'QB keeps it off tackle.'],
  power:[4.2,5,'HB follows the pulling guard.'],counter:[3.9,7,'HB cuts back against pursuit.'],
  draw:[3.8,6,'HB waits for the rush to clear.'],sneak:[1.6,1,'QB pushes behind the center.'],
  toss:[3.5,9,'HB races for the corner.'],trap:[4.1,4,'Guard seals off the rusher.'],stretch:[3.9,6,'HB finds a cutback lane.'],
  fakeRun:[3.2,6,'Upback takes the direct snap.']
};
const fakeLook=(o,d)=>o==='fakeRun'?(d==='safe'?-4:d==='sellout'?3:d==='block'?-1:1):(d==='contain'?-5:d==='sellout'?4:0);
function execute(g,e) {
  const {offId:o,defId:d,kind}=e, diff=edge(g,g.poss);
  // Repeated identical calls are easier to diagnose. Occasional repeats are free.
  const pattern=g.reads[g.poss][g.poss?d:o]||0;
  const read=Math.max(0,pattern-2.6)*[.16,.76,.92,1.04][g.difficulty];
  const fake=o==='fakeRun'||o==='fakePass';
  const matchup=fake?fakeLook(o,d):(match[o]?.[defense.indexOf(d)]||0)+(g.poss?read:-read);
  const attack=e.adjust==='attack', protect=e.adjust==='protect', strip=e.adjust==='strip', wrap=e.adjust==='wrap';
  const risk=attack?1.85:protect?.39:strip?2.65:wrap?.4:1;
  const burst=attack?1.85:protect?.35:strip?1.62:wrap?.38:1;
  if (kind==='kneel') {
    e.yards=-1; e.outcome='kneel'; e.text='QB takes a knee.';
  } else if (kind==='spike') {
    e.outcome='spike'; e.text='QB spikes it to stop the clock.';
  } else if (kind==='run') {
    const [avg,spread,description]=runSpec[o],short=o==='sneak';
    let gain=avg+(rand(g)-rand(g))*spread*1.5*(attack?1.25:protect?.8:1)+diff*(short?.051:.128)
      +matchup*(short?.32:1.07)+(attack?-.68:protect?-.53:wrap?.31:strip?.15:0);
    if(!short&&rand(g)<(.077+diff*.0015+matchup*.006)*burst)gain+=between(g,6,19)+(rand(g)<.21?between(g,10,53):0);
    e.yards=clamp(round(gain),-5,short?4:95);
    e.outcome=rand(g)<clamp(((o==='option'||o==='toss'||fake?.019:.011)-diff*.00036-matchup*.0003)*risk,.001,.09)?'fumble':'run';
    e.text=e.yards<=0?'The front closes the gap.':description;
  } else {
    const [chance,min,max,sack,int]=passes[o];
    const rush=(d==='man'||d==='overload'?.053:d==='stack'||d==='fire'?.028:d==='deep'||d==='prevent'?-.021:0);
    const screen=o==='screen'||o==='bubble';
    const desperation=o==='post' && end(g) && g.clock<=8 && g.spot<66 && (g.q===2||trail(g)>=0);
    e.air=clamp(desperation?between(g,38,58):between(g,min,max),1-g.spot,100-g.spot);
    if (!screen)e.air=clamp(e.air+(attack?3:protect?-2:0),1-g.spot,100-g.spot);
    if (rand(g)<clamp((sack+rush-diff*.0027-matchup*.006)*(attack?1.4:protect?.6:1),.009,.26)) {
      e.yards=-between(g,2,10);
      e.outcome='sack';e.air=0;e.text='The rush gets home before the throw.';
    } else if (rand(g)<clamp((int-diff*.0009-matchup*.003)*(attack?1.8:protect?.44:strip?1.19:wrap?.68:1),.004,.225)) {
      e.air=Math.max(0,e.air);
      e.yards=e.air;e.outcome='interception';e.text='A defensive back undercuts the route.';
    } else if (rand(g)<clamp(chance+diff*.0085+matchup*.046-(desperation?.142:0)+(attack?-.073:protect?.042:0),.06,.947)) {
      let yac=screen?between(g,1,13):between(g,0,6);
      if (rand(g)<.085*burst) yac+=between(g,6,33);
      yac+=protect?-1:wrap?-.35:strip?.21:0;
      e.yards=e.air+Math.max(0,round(yac+matchup*(screen?1.38:.25)+diff*.051));
      e.outcome=rand(g)<.008*risk?'fumble':'complete';
      e.text=completions[o];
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
  const out=(outcome==='complete'&&['flood','corner','wheel','hitch'].includes(o)&&rand(g)<(o==='flood'?.8:.37))||(['sweep','stretch','toss'].includes(o)&&rand(g)<.36);
  g.running=!(g.ot || outcome==='incomplete' || kind==='spike' || out || (first && end(g) && g.clock<=40));
  if (out && outcome!=='incomplete' && outcome!=='sack')e.text+=' Out of bounds.';
  if (first) resetDowns(g,endSpot);
  else {g.spot=endSpot; g.down++;g.toGo-=y}
}
// One flag per down. The spot and the line to gain always use the original
// offense's coordinates, even after a return or a change of possession in OT.
const rules={
  falseStart:['False start',-5,'pre'],delay:['Delay of game',-5,'pre'],
  unabated:['Offside with contact',5,'pre'],offside:['Offside',5],
  hold:['Offensive holding',-10],illegalShift:['Illegal shift',-5],illegalMotion:['Illegal motion',-5],
  defHold:['Defensive holding',10,'auto'],dpi:['Defensive pass interference',15,'auto'],
  opi:['Offensive pass interference',-10],roughPasser:['Roughing the passer',15,'auto'],
  faceMask:['Facemask',15,'auto'],runKicker:['Running into the kicker',5],
  roughKicker:['Roughing the kicker',15,'auto']
};
function copyDown(g){
  const b={...g,score:g.score.slice(),timeouts:g.timeouts.slice(),stats:g.stats.map(x=>({...x})),
    reads:g.reads.map(x=>({...x})),ot:g.ot&&{...g.ot},log:[]};
  delete b.ruling;
  return b;
}
function enforcement(e,code){
  if(!Object.hasOwn(rules,code)||e.phase!=='scrimmage'||!['run','pass','fg','punt'].includes(e.kind)||e.outcome==='clock')return null;
  const [name,n,mode]=rules[code],pre=mode==='pre',def=n>0;
  if(pre!== (e.outcome==='noPlay')||pre&&e.untimed)return null;
  const kick=e.kind==='fg'||e.kind==='punt',pass=e.kind==='pass',throwMade=pass&&e.outcome!=='sack';
  const hit=code==='roughKicker'||code==='runKicker';
  if(!pre&&kick!==hit)return null;
  if(hit&&(e.headline==='Blocked punt'||e.headline==='Kick blocked'||e.outcome==='good'&&code==='roughKicker'))return null;
  if(['opi','dpi'].includes(code)&&(!throwMade||e.air<=0||['bubble','screen'].includes(e.offId)))return null;
  if(code==='defHold'&&!pass||code==='roughPasser'&&(!throwMade||e.outcome==='fumble'||e.spot+e.yards===100&&e.outcome==='complete'))return null;
  if(code==='faceMask'&&(!['run','complete'].includes(e.outcome)||e.yards<0||e.spot+e.yards>=100))return null;
  // Holds modeled at the line. Contact after a retained gain adds to it.
  const kept=code==='faceMask'||code==='roughPasser'&&e.outcome==='complete'&&e.yards>0;
  const base=e.spot+(kept?e.yards:0);
  let spot=code==='dpi'||code==='opi'?Math.min(99,e.spot+e.air):code==='faceMask'?base:
      code==='roughPasser'||hit?Math.max(1,e.spot-(hit?7:4)):e.spot;
  let yards=Math.min(Math.abs(n),Math.floor((def?100-base:base)/2));
  if(code==='dpi'&&base<98)yards=Math.min(15,e.air,98-base);
  if(!yards)return null; // no sub-yard spots on this field
  const end=base+(def?yards:-yards),first=mode==='auto'||end>=e.spot+e.toGo;
  return {code,name,team:def?1-e.poss:e.poss,pre,spot,end,yards,first,kept};
}
function beforeSnap(g,e,tempo){
  // No play-clock pressure on the person browsing the playbook. Avoid
  // dead-ball fouls requiring a coach's ten-second runoff election.
  if(e.untimed||g.running&&end(g)&&g.clock<=120)return null;
  const fast=(g.poss?cpuTempo(g):tempo)==='hurry';
  const roll=rand(g);
  if(roll<.008)return 'unabated';
  if(roll<(fast?.038:.024))return 'falseStart';
  if(!g.running&&roll<(fast?.04:.029))return 'delay';
  return null;
}
function liveCall(g,e,tempo){
  const {kind,adjust,defId:d}=e, blitz=['crash','fire','overload','man'].includes(d);
  let r=rand(g);
  if(kind==='fg'||kind==='punt'){
    if(!['sellout','block'].includes(d))return null;
    r/=d==='sellout'?2.5:1;
    return r<.013?'roughKicker':r<.038?'runKicker':null;
  }
  const fast=(e.poss?cpuTempo(g):tempo)==='hurry';
  const o=adjust==='protect'?.65:adjust==='attack'?1.38:1;
  const press=['man','press','bracket'].includes(d);
  const chance=p=>(r-=p)<0;
  if(chance(blitz?.023:.012))return 'offside';
  if(chance((blitz?.045:.033)*o))return 'hold';
  if(chance(fast?.01:.004))return 'illegalShift';
  if(chance((['sweep','option','wheel','boot','toss'].includes(e.offId)?.014:.004)*o))return 'illegalMotion';
  if(chance(adjust==='strip'?.036:adjust==='wrap'?.002:.009))return 'faceMask';
  if(kind!=='pass')return null;
  if(chance(press?.023:.01))return 'defHold';
  if(chance(blitz?.021:.009))return 'roughPasser';
  if(chance((press?.042:.022)*(e.air>=15?1.4:1)))return 'dpi';
  if(chance(.009*o))return 'opi';
  return null;
}
function acceptFlag(b,g,e,f){
  const a=copyDown(b), stat=a.stats[e.poss];
  a.seed=g.seed;a.clock=g.clock;a.running=false;
  if(!f.pre)a.reads=g.reads;
  if(f.kept){
    // Even a short fourth-down gain survives a tackler's personal foul.
    // Rebuild the series from the old possession, never the turnover spot.
    a.stats=g.stats.map(x=>({...x}));
    if(e.yards<e.toGo){a.stats[e.poss].first++;if(e.down===3)a.stats[e.poss].third++}
  }else if(f.first)stat.first++;
  if(f.first)resetDowns(a,f.end);
  else {a.spot=f.end;a.toGo=e.spot+e.toGo-f.end}
  if(!a.ot&&!a.clock&&end(a)&&!f.pre)a.untimed=true;
  return a;
}
function preferPenalty(a,d,e,f){
  if(f.pre)return true;
  const coach=1-f.team;
  // Compare points, possession, then field position and the downs remaining.
  if(d.score[coach]!==a.score[coach]||d.score[f.team]!==a.score[f.team])return trail(a,coach)<trail(d,coach);
  if(a.untimed)return coach===e.poss&&(e.q===2||trail(a,coach)>=0);
  if(f.kept)return true;
  if(d.ot&&(d.ot.turn!==a.ot.turn||d.q!==a.q||d.phase==='final'))return coach===e.poss;
  if(d.poss!==a.poss){
    if(e.kind==='punt'&&!f.first&&e.down===4)return false;
    return coach===a.poss;
  }
  if(f.first&&d.down!==1)return true;
  if(coach!==e.poss&&d.down===1&&e.yards>=e.toGo)return true;
  if(d.down===1&&a.down!==1)return coach!==e.poss;
  const value=x=>x.spot-(x.down-1)*3-Math.max(0,x.toGo-10)*.25;
  return coach===e.poss?value(a)>value(d):value(a)<value(d);
}
function adjudicate(g,e,b,f,decision){
  const a=acceptFlag(b,g,e,f),best=preferPenalty(a,g,e,f);
  const accepted=f.pre||decision==='accept'||decision!=='decline'&&best;
  const team=g.teams[f.team].abbr;
  e.flag=Object.freeze({...f,accepted,result:e.headline});
  if(accepted){
    Object.assign(g,a,{log:g.log});
    e.td=false;e.safety=false;
    const wiped=f.pre?'No snap':f.kept?(e.yards?e.yards+'-yard gain stands':'Run stands'):
      e.flag.result.startsWith('Touchdown')||e.flag.result.startsWith('Return TD')?'Touchdown erased':
      e.outcome==='interception'?'Interception erased':e.outcome==='fumble'?'Fumble erased':
      e.flag.result==='Turnover on downs'?'Drive stays alive':e.flag.result.startsWith('Safety')?'Safety erased':
      e.kind==='punt'?'Punt erased':e.kind==='fg'?'Kick erased':e.outcome==='sack'?'Sack erased':
      e.yards>0?e.yards+'-yard gain erased':'Play nullified';
    const ruling=f.first?'First down':'Repeat '+['','1st','2nd','3rd','4th'][e.down]+' down';
    e.headline=f.name+' • '+team;
    const half=f.yards<Math.abs(rules[f.code][1])&&(f.code!=='dpi'||e.spot===98);
    e.text=wiped+'. '+f.yards+' yd accepted'+(half?' (half the distance)':'')+'. '+ruling+'.'+(g.untimed?' Untimed down.':'');
  }else e.text+=' '+f.name+' on '+team+' declined.';
  return prepare(g,e);
}
function preview(g,id,tempo='normal',adjust='base'){
  const accept=copyDown(g),event=step(accept,id,tempo,adjust,'accept');
  if(!event?.flag||event.flag.team!==1||event.flag.pre)return null;
  const decline=copyDown(g),raw=step(decline,id,tempo,adjust,'decline');
  const auto=step(copyDown(g),id,tempo,adjust);
  return {event:raw,accept,decline,recommend:auto.flag.accepted};
}
function step(g,id,tempo='normal',adjust='base',decision='auto') {
  if(g.ruling)return null;
  if (!calls(g).some(c=>c.id===id)||!tactics(g,id).includes(adjust)) return null;
  const {phase,poss,spot,down,toGo,q,clock}=g;
  const cpu=chooseCPU(g);
  let offId=poss?cpu:id;
  let defId=poss?id:cpu;
  if(!poss&&(offId==='fg'||offId==='pat'||offId==='fakePass'))defId=weighted(g,placeDefense,placeWeights(g,offId==='pat'));
  if(!poss&&(isPunt(offId)||offId==='fakeRun'))defId=weighted(g,puntDefense,[27,10,11,8,g.toGo<=4?30:12,6,12]);
  let kind=book[offId].kind;
  if (phase==='kickoff') kind='kickoff';
  else if (isPunt(offId)) kind='punt';
  else if (offId==='fakeRun'||offId==='fakePass') kind=offId==='fakeRun'?'run':'pass';
  else if (kind==='kick'||kind==='clock') kind=offId;
  const e={phase,poss,spot,down,toGo,q,clock,kind,offId,defId,offense:book[offId].label,defense:book[defId].label,yards:0,returnYards:0,air:0,td:false,safety:false,recovered:false};
  tick(g,kind==='spike'?0:runoff(g,tempo));
  if(g.untimed){e.untimed=true;delete g.untimed}
  if (!e.untimed && !g.ot && !g.clock && phase==='scrimmage') {
    e.kind='kneel';e.outcome='clock';e.headline='Time expires';e.text='The clock runs out before the snap.';
    return prepare(g,e);
  }
  if(adjust!=='base')e.adjust=adjust;
  const b=phase==='scrimmage'&&['run','pass','fg','punt'].includes(kind)?copyDown(g):null;
  const dead=b&&beforeSnap(g,e,tempo);
  if(dead){
    const f=enforcement({...e,outcome:'noPlay'},dead);
    if(f){
      e.outcome='noPlay';e.headline='No play';
      if(kind==='fg')e.distance=117-spot;
      return adjudicate(g,e,b,f,'accept');
    }
  }
  remember(g,id);
  if(kind==='kickoff'||kind==='punt') kickReturn(g,e);
  else if (kind==='fg'||kind==='pat') placeKick(g,e);
  else if (phase==='try') conversion(g,e);
  else scrimmage(g,e);
  const live=b&&liveCall(g,e,tempo),flag=live&&enforcement(e,live);
  if(flag)return adjudicate(g,e,b,flag,flag.team===1?decision:'auto');
  return prepare(g,e);
}
root.FB=Object.freeze({create,calls,suggest,timeout,step,preview,enforcement,runoff,fgChance,tactics,play});
})(globalThis);
