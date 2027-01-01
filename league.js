// Herd Sideline • fictional schedules, unit ratings and playoff format.
// Football membership reference: official 2026 conference standings at
// sunbeltsports.org, bigten.org, big12sports.com, secsports.com and theacc.com.
// No official rosters, rankings, performance data or logos are used.
(() => {
'use strict';
const teams=[], conferences=['Sun Belt','Big Ten','Big 12','SEC','ACC'];
function add(conf,data) {
  for (const line of data.trim().split('\n')) {
    const [id,abbr,hex,o,d,k,...parts]=line.trim().split(' ');
    teams.push({id,abbr,color:'#'+hex,off:+o,def:+d,st:+k,name:parts.join(' '),conf});
  }
}
add('Sun Belt',`
marshall MU 009444 79 78 77 Marshall
app APP 292933 78 75 77 Appalachian State
jmu JMU 562882 81 82 79 James Madison
gs GAS 15365A 78 72 75 Georgia Southern
ccu CCU 007C83 77 71 76 Coastal Carolina
gsu GSU 1855B6 69 68 75 Georgia State
odu ODU 185886 74 77 76 Old Dominion
lt LT 1449A4 74 76 72 Louisiana Tech
ula LA BD1834 78 76 78 Louisiana
usa USA 163C69 75 74 78 South Alabama
arst ARST 980F2D 73 71 72 Arkansas State
usm USM 282522 75 70 73 Southern Miss
troy TRY 982444 75 80 79 Troy
ulm ULM 862442 68 69 72 Louisiana Monroe`);
add('Big Ten',`
osu OSU C31930 93 95 89 Ohio State
iu IND A81233 91 91 86 Indiana
ore ORE 126246 94 90 88 Oregon
mich MICH 18385D 87 91 86 Michigan
psu PSU 1E3458 86 90 88 Penn State
usc USC 9F1523 90 83 83 USC
iowa IOWA 2D2B30 78 88 92 Iowa
ucla UCLA 286EAC 82 78 82 UCLA
wisc WIS C81731 80 86 84 Wisconsin
wash WASH 443071 86 83 84 Washington
neb NEB D32D2F 84 82 86 Nebraska
nw NU 592982 76 81 82 Northwestern
ill ILL 193563 82 83 84 Illinois
minn MIN 8A183F 80 82 82 Minnesota
md MD BF1E41 82 77 79 Maryland
msu MSU 14624C 79 81 81 Michigan State
purdue PUR 39312B 76 73 79 Purdue
rut RU C71B38 79 80 80 Rutgers`);
add('Big 12',`
wvu WVU 153E67 82 78 80 West Virginia
cincy CIN C51538 80 79 81 Cincinnati
utah UTAH C8173A 85 90 87 Utah
ttu TTU BF2332 89 90 84 Texas Tech
byu BYU 163F69 85 86 84 BYU
az ARIZ 1F375A 83 80 81 Arizona
hou HOU CD173D 81 83 81 Houston
okst OKST D15015 83 79 82 Oklahoma State
ucf UCF 252732 81 78 81 UCF
bay BAY 166344 85 78 80 Baylor
isu ISU AE1737 83 85 84 Iowa State
asu ASU 9D2746 85 83 81 Arizona State
colo CU 24232C 83 77 81 Colorado
tcu TCU 532287 86 81 84 TCU
ku KU 2153A6 83 79 80 Kansas
ksu KSU 5B3388 82 84 86 Kansas State`);
add('SEC',`
bama BAMA A82843 93 93 88 Alabama
uga UGA C31B3C 91 96 88 Georgia
tex TEX BD541D 94 92 90 Texas
tenn TENN DB620B 92 86 85 Tennessee
ok OU A42032 85 91 87 Oklahoma
aub AUB 193958 82 88 87 Auburn
miss MISS BB1E42 92 86 84 Ole Miss
uf FLA 1548B6 86 86 85 Florida
uk UK 1454B3 78 83 84 Kentucky
lsu LSU 562F8F 89 87 86 LSU
miz MIZ 28252B 84 85 83 Missouri
scar SC 801F39 82 86 84 South Carolina
msst MSST 772433 82 76 80 Mississippi State
ark ARK C3123A 81 79 83 Arkansas
tamu A&M 742638 89 92 85 Texas A&M
vandy VAN 29262C 83 81 83 Vanderbilt`);
add('ACC',`
vt VT 801E42 81 82 84 Virginia Tech
miami MIA 166844 91 90 85 Miami
wake WAKE 322C29 82 80 82 Wake Forest
lou LOU C6123A 85 86 84 Louisville
clem CLEM DB5D21 89 90 84 Clemson
stan STAN A1252B 78 77 81 Stanford
smu SMU 1A50A1 87 82 85 SMU
uva UVA 1C3759 82 79 81 Virginia
duke DUKE 1748AE 81 84 80 Duke
fsu FSU 812344 85 84 86 Florida State
unc UNC 4989BA 83 79 80 North Carolina
bc BC 8A1C2B 77 79 79 Boston College
cal CAL 173F6C 80 80 79 California
pitt PITT 1651AE 82 83 82 Pitt
syr SYR E05E12 80 78 79 Syracuse
ncst NCSU D31C37 82 82 84 NC State
gt GT 927230 86 78 80 Georgia Tech`);
add('MAC',`
ohio OHIO 166343 75 76 76 Ohio
mu M-OH C11E34 73 77 75 Miami (Ohio)
tol TOL 18375E 75 78 79 Toledo
akron AKR 253960 66 67 68 Akron
kent KENT 19498D 65 66 71 Kent State`);
add('American',`
ecu ECU 662F97 77 75 79 East Carolina
mem MEM 245CBA 83 77 78 Memphis
navy NAVY 18355A 79 76 80 Navy
army ARMY 36302C 75 78 76 Army
clt CLT 136447 68 70 72 Charlotte
tulane TUL 147156 80 79 80 Tulane`);
add('Independent','nd ND 183457 90 93 88 Notre Dame');
const MU='marshall', lookup=new Map(teams.map(t=>[t.id,t]));
const tally=id=>({id,w:0,l:0,cw:0,cl:0,pf:0,pa:0});
function roll(s) {
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;
  return s.seed/4294967296;
}
function shuffle(s,arr) {
  const list=arr.slice();
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(roll(s)*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
const ids=list=>list.map(t=>t.id);
const outside=s=>ids(teams.filter(t=>t.conf!==s.conf && t.id!==MU));
function slate(s,peers) {
  const inLeague=shuffle(s,peers);
  const rival=['wvu','app','osu','vt','uk'].find(id=>peers.includes(id));
  const league=[...inLeague.filter(x=>x!==rival).slice(0,7),rival];
  const pool=outside(s);
  const open=shuffle(s,['ohio','ecu','vt','wvu','app','jmu','cincy','uk'].filter(x=>pool.includes(x)));
  const opener=shuffle(s,['akron','clt','kent','mu','tol'])[0];
  const local=pool.includes('wvu')?'wvu':open[0];
  const other=open.find(id=>id!==local);
  const guest=shuffle(s,pool.filter(x=>![opener,local,other].includes(x)))[0];
  return [opener,local,guest,league[0],league[1],other,...league.slice(2)];
}

// Eight circle-method rounds, then remap the seats to honor any user schedule.
// For an odd pool of rivals, Marshall fills the bye. For an even pool, a
// displaced pairing gives Marshall two opponents (one in a spare week).
function fixtures(s,peers) {
  const odd=peers.length%2;
  const wheel=peers.map((_,i)=>i);
  if(odd)wheel.unshift(-1);
  const slots=s.schedule.map((g,i)=>g.conference?i:-1).filter(x=>x>=0);
  const non=s.schedule.map((g,i)=>!g.conference?i:-1).filter(x=>x>=0);
  const k=slots.length;
  const need=odd?Math.min(8,k):Math.max(k-4,Math.ceil(k/2));
  const weeks=Array.from({length:12},()=>[]), seats=new Map(), cut=new Set();
  const bind=(i,w)=>seats.set(i,s.schedule[w].id);
  for(let r=0;r<8;r++){
    const week=r<need?slots[r]:non[r-need];
    const pairs=weeks[week];
    for(let i=0;i<wheel.length/2;i++)pairs.push([wheel[i],wheel[wheel.length-i-1]]);
    wheel.splice(1,0,wheel.pop());
    if(odd) {
      const [,bye]=pairs.shift();
      if(r<need)bind(bye,week);
    } else if(r<need) {
      let j=pairs.findIndex(p=>p.every(x=>!cut.has(x)));
      if(j===-1)j=pairs.findIndex(p=>p.some(x=>!cut.has(x)) && p.every(x=>!cut.has(x)||seats.has(x)));
      let [a,b]=pairs.splice(j,1)[0];
      if(cut.has(a))[a,b]=[b,a];
      bind(a,week);
      if(r+need<k)bind(b,slots[r+need]);
      cut.add(a);cut.add(b);

    }
  }
  if(odd)for(let r=8;r<k;r++)bind(peers.findIndex((_,i)=>!seats.has(i)),slots[r]);
  const reserved=new Set(seats.values());
  const pool=shuffle(s,peers.filter(id=>!reserved.has(id)));
  const order=peers.map((_,i)=>seats.get(i)||pool.pop());
  const guests=outside(s), previous=new Map(peers.map(id=>[id,new Set()]));
  return weeks.map((pairs,w)=>{
    const occupied=new Set([s.schedule[w].id]);
    const matchups=pairs.map(([a,b])=>{
      occupied.add(order[a]);occupied.add(order[b]);
      return roll(s)<0.5?[order[a],order[b]]:[order[b],order[a]];
    });
    for(const id of peers){
      if(occupied.has(id))continue;
      const visits=previous.get(id);
      const opp=shuffle(s,guests).find(x=>!occupied.has(x)&&!visits.has(x));
      visits.add(opp);occupied.add(opp);
      matchups.push(roll(s)<0.5?[id,opp]:[opp,id]);
    }
    return matchups;
  });
}
function reset(s,custom) {
  const peers=ids(teams.filter(t=>t.conf===s.conf&&t.id!==MU));
  const games=custom?.length?custom:slate(s,peers);
  if(games.length!==12||new Set(games).size!==12||games.some(id=>!lookup.has(id)||id===MU))
    throw new Error('Choose 12 different opponents.');
  const schedule=games.map((id,i)=>({
    id,home:[0,2,3,6,8,11].includes(i)!==(s.year%2===1),
    conference:peers.includes(id),label:'Week '+(i+1),score:null
  }));
  const table=Object.fromEntries([MU,...peers].map(id=>[id,tally(id)]));
  Object.assign(s,{schedule,table,week:0,wins:0,losses:0,stage:'regular',champion:false,national:false,
    champId:null,bowl:'',rank:null,finalist:null,regularWins:0,leagueFinal:null});
  s.fixtures=fixtures(s,peers);
  return s;
}
function create({mode='season',conf='Sun Belt',seed=Date.now(),custom=[]}={}) {
  if(!conferences.includes(conf))throw new Error('Unknown conference');
  if(!['season','dynasty'].includes(mode))throw new Error('Choose Season or Dynasty.');
  return reset({mode,conf,seed:seed>>>0,year:2026,team:{...lookup.get(MU),conf},history:[]},custom);
}
const pct=t=>t.cw/Math.max(1,t.cw+t.cl);
function standings(s) {
  return Object.values(s.table).sort((a,b)=>
    pct(b)-pct(a)||b.cw-a.cw||b.w-a.w||(b.pf-b.pa)-(a.pf-a.pa)||a.id.localeCompare(b.id));
}
function teamScore(s,a,b,advantage) {
  const noise=(roll(s)+roll(s)+roll(s)+roll(s)-2)*16;
  const expected=26+advantage+(a.off-b.def)*0.58+(a.st-b.st)*0.10;
  const raw=Math.round(expected+noise);
  if(raw<2)return 0;
  const realistic=[3,3,6,6,7,7,9,10,10,12,13,14,14,16,17,17,18,20,21,21,22,23,24,25,27,27,28,29,30,31,31,33,34,35,35,37,38,38,40,41,42,42];
  return realistic[raw-2]??raw;
}
function simulate(s,a,b,neutral=false) {
  const ta=lookup.get(a),tb=lookup.get(b);
  const score=[teamScore(s,ta,tb,neutral?0:1.5),teamScore(s,tb,ta,neutral?0:-1.5)];
  if(score[0]===score[1])score[roll(s)<0.5?0:1]+=roll(s)<0.4?3:7;
  return score;
}
function credit(s,a,b,[x,y]) {
  const A=s.table[a],B=s.table[b];
  if(A){ A[x>y?'w':'l']++; A.pf+=x; A.pa+=y; }
  if(B){ B[y>x?'w':'l']++; B.pf+=y; B.pa+=x; }
  if(A&&B){A[x>y?'cw':'cl']++;B[y>x?'cw':'cl']++;}
}
function postseason(s,id,label,kind) {
  s.stage='postseason';
  s.schedule.push({id,home:true,neutral:true,conference:false,label,kind,score:null});
}
function titleGame(s) {
  s.regularWins=s.wins;
  const order=standings(s);
  s.rank=order.findIndex(t=>t.id===MU)+1;
  const [a,b]=order.filter(t=>t.cw+t.cl>=6).map(t=>t.id);
  if([a,b].includes(MU))return postseason(s,a===MU?b:a,s.conf+' Championship','title');
  const score=simulate(s,a,b,true);
  s.champId=score[0]>score[1]?a:b;
  s.leagueFinal={a,b,score};
  return invite(s);
}
function invite(s) {
  const played=new Set(s.schedule.map(g=>g.id));
  const pool=shuffle(s,outside(s).filter(id=>!played.has(id)));
  const power=id=>{const t=lookup.get(id);return (t.off+t.def)*0.45+t.st*0.1;};
  if(s.regularWins>=11 || (s.champion && s.wins>=10)) {
    const [semi,a,b]=shuffle(s,pool.sort((a,b)=>power(b)-power(a)).slice(0,8));
    const [x,y]=simulate(s,a,b,true);
    s.finalist=x>y?a:b;
    return postseason(s,semi,'National Semifinal','semi');
  }
  if(s.wins<6)return finish(s);
  const rating=76+Math.min(5,s.wins-6)*2;
  const candidates=pool.filter(id=>Math.abs(power(id)-rating)<5);
  s.bowl=s.wins>=9?'Blue Ridge Bowl':s.wins>=8?'River City Bowl':'Piedmont Bowl';
  return postseason(s,candidates[0]||pool[0],s.bowl,'bowl');
}
function finish(s) {
  const {year,conf,wins,losses,rank,champion,national,bowl,champId}=s;
  const {cw,cl}=s.table[MU];
  const last=s.schedule.at(-1);
  const outcome=last.kind==='bowl'?(last.score[0]>last.score[1]?'Won ':'Lost ')+bowl:
    national?'National champions':last.kind==='final'?'National runners-up':last.kind==='semi'?'National semifinalists':'No bowl berth';
  const summary=(champion?conf+' champions · ':'')+outcome;
  s.history.push({year,conf,wins,losses,cw,cl,rank,champion,national,bowl,champId,summary});
  s.stage=s.mode==='dynasty'?'offseason':'complete';
}
function record(s,score) {
  const game=s.schedule[s.week];
  if(!game||game.score||!['regular','postseason'].includes(s.stage))throw new Error('No game pending.');
  if(!Array.isArray(score)||score.length!==2||!score.every(x=>Number.isInteger(x)&&x>=0)||score[0]===score[1])
    throw new Error('A game needs a winner.');
  const won=score[0]>score[1];
  game.score=score.slice();
  s[won?'wins':'losses']++;
  const w=s.week++;
  if(w<12) {
    credit(s,MU,game.id,score);
    for(const [a,b] of s.fixtures[w])credit(s,a,b,simulate(s,a,b));
    if(s.week===12)titleGame(s);
  } else if(game.kind==='title'){
    s.champion=won;
    s.champId=won?MU:game.id;
    s.leagueFinal={a:MU,b:game.id,score:game.score};
    invite(s);
  } else if(game.kind==='semi'&&won) {
    postseason(s,s.finalist,'National Championship','final');
  } else {
    s.national=game.kind==='final'&&won;
    finish(s);
  }
  return s;
}
function options(s) {
  // Graduations have a bigger impact at very high ratings. Wins attract
  // stronger recruits. All three projected values apply at opening kickoff.
  const base=s.team;
  const pull=s.wins>=10?2:s.wins>=6?1:0;
  const project=(x,add)=>Math.max(65,Math.min(97,x+add+pull-1-Math.max(0,Math.floor((x-76)/5))));
  return [
    ['pass','Open up the offense','Sign a quarterback, a left tackle and two wideouts.',5,-1,0],
    ['stop','Build the defense','Recruit edge rushers and lock down the secondary.',-1,5,0],
    ['kick','Win field position','Land a kicker, punter and return specialist.',0,0,7],
    ['depth','Build depth','Develop young linemen on both sides and retain a returner.',2,2,1]
  ].map(([id,name,description,a,b,c])=>({id,name,description,
    off:project(base.off,a),def:project(base.def,b),st:project(base.st,c)}));
}
function advance(s,choice) {
  if(s.stage!=='offseason')throw new Error('Finish your dynasty season first.');
  const plan=options(s).find(x=>x.id===choice);
  if(!plan)throw new Error('Select a recruiting plan.');
  const {off,def,st}=plan;
  s.team={...s.team,off,def,st};
  s.history.at(-1).plan=plan.name;
  s.year++;
  return reset(s);
}
globalThis.League={teams,conferences,create,record,advance,standings,options};
})();


