/* Herd Sideline • Original pixel-field renderer. The game owns time and state.
 * Draw a frozen pre-snap formation, or seek through any event without side effects.
 */
(function(){
'use strict';
const W=640,H=320, top=59, bottom=302, mid=180, Y=16, origin=12*Y, ink='#101f2b', snow='#fffdf0', gold='#ffca42';
let ctx, back, pair, kit;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t,
  ramp=(t,a,b)=>clamp((t-a)/(b-a)), ease=t=>t*t*(3-2*t),
  tween=(t,a,b)=>ease(ramp(t,a,b)), int=Math.round;
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(int(x),int(y),int(w),int(h))}
const glyphs={
 '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202',
 '5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e',
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',
 F:'1f10101e101010',G:'0f10101311110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',
 K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',
 P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
 U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 '-':'0000001f000000','&':'0c12140c15120d',"'":'04040800000000'
};
const bits={};
for(const k in glyphs){bits[k]=[];for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(parseInt(glyphs[k].slice(j*2,j*2+2),16)&(16>>i))bits[k].push([i,j])}
function label(word,x,y,s,c,rot=0,pad=0){
 const w=(word.length*6-1)*s,h=7*s, m=rot===2?-1:1,sz=s+pad*2;
 for(let k=0;k<word.length;k++)for(const [i,j] of bits[word[k]]||[]){
   const a=(i+k*6+.5)*s-w/2,b=(j+.5)*s-h/2;
   rect(x+(rot%2?-b*rot:a*m)-sz/2,y+(rot%2?a*rot:b*m)-sz/2,sz,sz,c)
 }
}
function tint(hex,a){return '#'+[1,3,5].map(i=>int(mix(parseInt(hex.slice(i,i+2),16),a<0?0:255,Math.abs(a))).toString(16).padStart(2,'0')).join('')}
function uniform(team,home){
 const c=/^#[a-f\d]{6}$/i.test(team.color)?team.color:'#195486', n=team.abbr.toUpperCase();
 return {c,d:tint(c,-.46),l:tint(c,.28),p:tint(c,.72),n,h:home}
}
function backdrop(teams,home){
 const bw=Y*124;
 back=document.createElement('canvas');back.width=bw;back.height=H;ctx=back.getContext('2d');
 const neutral=home===2, ho=kit[home===1?1:0], visiting=kit[home===1?0:1];
 let seed=9412;
 const rnd=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296*n)|0;
 rect(0,0,bw,H,'#174c3d');
 // Stands, stair aisles, railings and hanging banners
 rect(0,0,bw,38,'#142137');
 for(let j=0;j<5;j++){
   const y=1+j*6;
   rect(0,y+3,bw,1,'#394256');
   for(let i=0;i<bw;i+=6){
    let x=i+(j%2)*3;
    const stair=Math.abs(x%160-80)<6+j;
    if(stair){rect(x-1,y-2,6,4,'#535865');rect(x-1,y-2,6,1,'#84919b');continue}
    const base=(neutral?x%320<160:(x>5*Y*20&&x<6*Y*20))?visiting:ho;
    const fan=[base.c,base.c,base.c,base.l,base.l,base.p,snow,snow,'#b8ced0',gold,ink,'#f06643'][rnd(12)];
    const lift=rnd(2), skin=['#ffcc8b','#d08c59','#a86847','#8b5438'][rnd(4)];
    rect(x,y+lift,4,4,fan);rect(x+1,y-2+lift,2,2,skin);
    rect(x,y-3+lift,3,1,rnd(4)?ink:fan);
    if(rnd(4)===0){rect(x-1,y-1,1,3,skin);rect(x+4,y-2,1,4,skin)}
   }
 }
 for(let x=0;x<bw;x+=32)rect(x,24,2,9,'#c4d0d0');
 rect(0,25,bw,1,'#f5e9d3');rect(0,28,bw,15,'#172a3e');
 for(let x=0;x<bw;x+=160){
   const k=int(x/160),accent=k%2?ho.c:ho.d;
   rect(x+1,29,158,11,accent);rect(x+1,29,158,1,ho.l);
   rect(x,40,160,1,'#eee8ce');
   for(let a of [9,141]){rect(x+a,34,8,1,gold);rect(x+a,35,5,1,snow);rect(x+a,36,3,1,snow)}
   const name=neutral?['COLLEGE FOOTBALL','BOWL GAME','BIG GAME']:home===0?['HUNTINGTON  WV','GO HERD','WE ARE  MARSHALL']:['HOME FIELD','GO  '+ho.n,teams[1].name.toUpperCase().slice(0,18)];
   label(name[[1,0,2,1][k%4]],x+80,35,1,snow)
 }
 rect(0,43,bw,15,'#669175');
 rect(0,43,bw,4,'#38615b');
 for(let x=10;x<bw;x+=100){
    rect(x,47,47,4,'#30444e');rect(x,46,47,3,'#c5d7cb');rect(x,46,47,1,snow);
    rect(x+53,43,8,8,'#ae3f25');rect(x+53,44,8,4,'#ff7c30');rect(x+52,42,10,2,snow)
 }
 for(let n=0;n<2;n++){
   const y=n===0?55:319, tm=n===0?visiting:ho;
   for(let x=origin+18*Y;x<origin+82*Y;x+=8+rnd(13)){
     const h=y-rnd(4);rect(x-3,h-1,8,2,'#315b45');
     const coach=rnd(5)===0;
     rect(x-2,h-5,2,5,ink);rect(x+1,h-5,2,5,ink);
     rect(x-2,h-5,5,2,coach?'#dec077':tm.h?snow:tm.c);
     rect(x-3,h-10,7,6,ink);rect(x-2,h-10,5,5,tm.h?tm.c:snow);
     rect(x,h-9,1,2,tm.h?snow:tm.c);rect(x-2,h-14,5,5,ink);
     rect(x-2,h-13,5,3,coach?'#da9355':tm.h?snow:tm.c);
     rect(x-1,h-14,3,1,coach?tm.c:snow);
     if(!coach)rect(x,h-14,1,3,tm.h?tm.c:snow)
   }
 }
 // Turf, short turf flecks and alternating mowing stripes
 for(let y=-12;y<112;y+=1)rect(origin+y*Y,top,Y,bottom-top,Math.floor(Math.abs(y+100)/5)%2?'#299752':'#228648');
 for(let i=0;i<8500;i++){
   const x=rnd(bw), y=top+rnd(bottom-top);
   rect(x,y,rnd(3)+1,1,rnd(2)?'#ffffff15':'#0033211f');
 }
 const here=origin+50*Y;
 // Painted home wordmark at midfield
 const name=neutral?'BOWL':home===0?'HERD':ho.n.slice(0,5);
 label(name,here,mid+2,5,'#12432780',0,2);
 label(name,here,mid,5,'#effdd5aa',0,2);
 label(name,here,mid,5,ho.d+'cc',0,1);
 label(name,here,mid,5,ho.c+'ff');
 for(let y=0;y<=100;y++){
   const x=origin+y*Y;
   if(y%5===0){rect(x-1,top,2,bottom-top,y%10?'#dffdd2a4':'#eeffe5e5')}
   else for(let line of [top+5,mid-36,mid+33,bottom-10])rect(x-1,line,2,4,'#edffdaaa');
   if(y>0&&y<100&&y%10===0){
     for(let i of [-1,1]){
       const n=String(Math.min(y,100-y)), h=mid+i*75;
       const rot=i===1?0:2;
       label(n,x,h+1,3,'#246c43',rot);label(n,x,h,3,'#e5f6d9',rot);
       if(y!==50)for(let a=0;a<5;a++)rect(x+(y<50?-1:1)*(20+a),h-4+a,1,9-2*a,'#e5f6d9')
     }
   }
 }
 for(let i=0;i<2;i++){
   const tm=kit[i],x=origin+(i===0?-10:100)*Y, sign=i===0?-1:1;
   const word=i===0?'MARSHALL':tm.n.slice(0,6),s=i===0?4:5;
   rect(x,top,10*Y,bottom-top,tm.d);
   rect(x+5,top,10*Y-10,bottom-top,tm.c);
   for(let dx=0;dx<10*Y;dx+=10)rect(x+dx,top,4,bottom-top,'#00000009');
   for(let side of [-1,1])for(let j=0;j<3;j++)rect(x+80+side*(37+j*5),top+8,2,bottom-top-16,tm.p);
   label(word,x+82,mid+2,s,ink,sign,1);label(word,x+80,mid,s,snow,sign);
   for(let d=0;d<2;d++)rect(x+d*10*Y-2,top,4,bottom-top,snow)
 }
 rect(0,top,bw,8,'#00472739');rect(0,top-4,bw,4,snow);rect(0,bottom,bw,4,snow);
 for(let i of [origin,origin+100*Y])for(let y of [top,bottom]){rect(i-2,y-6,4,7,'#db3e10');rect(i-1,y-6,2,5,'#ff9b40')}
}
function shadow(x,y,w=14){rect(x-w+2,y-3,w*2-4,6,'#0533275e');rect(x-w,y-2,2,4,'#0533275e');rect(x+w-2,y-2,2,4,'#0533275e');rect(x-w+4,y-1,w*2-8,3,'#0b37298c')}
function player(x,y,f,team,no,pose,anim,ball,star){
  const u=kit[team],home=u.h,skin=['#da915c','#99533e','#824636','#ffbc7b','#c07b53'][no%5],
   jersey=home?u.c:'#f5faf6',shade=home?u.d:'#9caebd',shine=home?u.l:'#e1edf3',stripe=home?snow:u.c,
   pants=home?'#f1f7ed':u.c,hem=home?'#98b0c6':u.d,helm=home?snow:u.c,hat=home?'#afc3ca':u.d;
  const run=pose==='run', up=pose==='catch', thrower=pose==='throw',kick=pose==='kick',bend=pose==='set'||pose==='block', low=pose==='down';
  const step=run?Math.sin(anim*Math.PI*2):0, bob=int(Math.abs(step)*2), tip=run||bend?2:0;
  x=int(x);y=int(y);
  function p(a,b,w,h,c){
   const x0=int(a*1.3),x1=int((a+w)*1.3),y0=int(b*1.24),y1=int((b+h)*1.24);
   rect(x+(f<0?-x1:x0),y+y0,x1-x0,y1-y0,c)
  }
  if(star){
    p(-10,-5,20,2,gold);p(-10,3,20,2,gold);p(-13,-3,4,2,gold);p(9,-3,4,2,gold);p(-13,1,4,2,gold);p(9,1,4,2,gold);p(-15,-1,3,2,gold);p(12,-1,3,2,gold)
  }
  if(low){
    p(-14,-6,25,7,ink);p(-9,-9,20,7,ink);p(-11,-5,8,4,pants);p(-5,-8,12,6,jersey);
    p(5,-12,11,11,ink);p(7,-11,7,7,helm);p(5,-8,6,5,helm);p(6,-6,9,2,hat);p(6,-9,6,1,snow);p(12,-6,4,2,ink);
    p(-3,-5,7,2,skin);p(4,-4,2,3,snow);return
  }
  const legs=(off,far)=>{
    const foot=kick&&!far?12:off+int((far?-5:5)*step), lift=kick&&!far?9:(run?int(Math.max(0,far?-step:step)*3):0);
    p(foot-3,-4-lift,7,5,ink);p(foot-2,-2-lift,5,1,snow);
    p(foot-2,-7-lift,5,5,ink);p(foot-1,-6-lift,3,3,far?hem:snow);
    const kx=int((foot+off)/2);
    p(kx-3,-10-bob,7,6,ink);p(kx-2,-9-bob,5,4,far?hem:pants);p(kx-1,-9-bob,1,3,home?u.c:snow);
    if(kick&&!far){p(4,-13,8,5,ink);p(5,-12,6,3,pants)}
  };
  legs(3,true);legs(-3,false);
  y+=bend?3:pose==='kneel'?5:-bob;
  // pads and jersey
  p(-6,-18,13,10,ink);p(-4,-17,9,8,shade);p(-4,-16,9,5,jersey);
  p(-5,-18,11,3,shine);p(-4,-10,8,1,hem);p(0,-15,1,4,stripe);p(2,-15,1,4,stripe);
  x+=f*tip;
  if(thrower){p(-11,-23,5,11,ink);p(-10,-22,3,8,skin)}
  else if(up||pose==='block'){p(4,up?-22:-17,7,5,ink);p(5,up?-21:-16,5,3,skin);p(10,up?-23:-17,2,4,snow)}
  else {p(4,-17,5,7,ink);p(5,-16,3,3,jersey);p(5,-13,3,2,skin)}
  // helmet shell, stripe, earhole, visor and faceguard
  p(-5,-29,11,13,ink);p(-7,-27,15,9,ink);p(-6,-27,12,8,hat);
  p(-4,-28,9,8,helm);p(-6,-26,5,5,helm);p(-3,-27,5,1,snow);p(-5,-26,3,1,snow);
  p(2,-28,2,2,stripe===snow?u.c:snow);p(4,-26,2,2,stripe===snow?u.c:snow);
  p(-4,-23,4,3,home?u.c:snow);p(-3,-22,2,1,home?snow:u.c);
  p(2,-24,6,6,ink);p(4,-21,3,3,skin);p(6,-22,1,1,snow);p(1,-22,2,4,hat);
  p(3,-20,7,1,'#cedade');p(8,-20,1,4,'#cedade');p(3,-17,6,1,'#cedade');
  // near shoulder and swinging arm
  p(-8,-18,7,7,ink);p(-7,-17,5,4,jersey);p(-6,-17,3,1,shine);p(-7,-14,5,1,stripe);
  const reach=ball?7:up||pose==='block'?10:run?int(-step*4)+2:1, elbow=up?-17:ball?-12:-11;
  p(-7,elbow-2,reach+8,5,ink);p(-6,elbow-1,reach+6,3,skin);p(reach-2,elbow-2,3,3,snow);
  if(ball)football(x+f*(thrower?-13:8),y+(thrower?-29:-16),false)
}
function football(x,y,trail){
 rect(x-5,y-2,10,5,ink);rect(x-3,y-3,6,7,ink);rect(x-4,y-1,8,3,'#c26029');rect(x-2,y-2,4,5,'#98411f');
 rect(x-2,y-1,4,1,snow);rect(x-3,y,1,2,'#ffcc82');rect(x+3,y,1,2,'#ffcc82');
 if(trail){
   rect(x-6,y-2,12,5,ink);rect(x-4,y-4,8,9,ink);
   rect(x-5,y-1,10,3,'#e77731');rect(x-3,y-3,6,7,'#ab4926');rect(x-2,y-2,4,2,snow);
   rect(x-4,y-1,1,3,gold);rect(x+3,y-1,1,3,gold);
   rect(x-2,y-9,4,2,gold);rect(x-2,y+8,4,2,gold);rect(x-10,y-1,2,3,gold);rect(x+9,y-1,2,3,gold)
 }
}
function post(x){
 if(x<-36||x>W+36)return;
 const b=mid-41;
 rect(x-3,b,6,42,ink);rect(x-2,b,4,40,gold);
 rect(x-7,mid-18,14,18,ink);rect(x-5,mid-18,10,17,'#183955');rect(x-5,mid-18,3,16,'#527097');
 for(let i=-22;i<=22;i++)rect(x+i,b+int(i/4)-3,1,6,ink);
 for(let i=-22;i<=22;i++)rect(x+i,b+int(i/4)-2,1,4,gold);
 for(const i of [-22,22]){
  const x0=x+i, y=b+int(i/4);
  rect(x0-3,y-60,6,63,ink);rect(x0-2,y-59,4,61,gold);rect(x0-2,y-59,1,59,snow);
  rect(x0+2,y-59,7,2,'#ff7044');rect(x0+8,y-58,3,2,'#ff7044')
 }
}
function downBox(x,down){
 if(x<0||x>W)return;
 rect(x-2,top-12,4,15,ink);rect(x-1,top-11,2,12,'#ff5f22');rect(x-7,top-19,14,14,'#ff6d28');rect(x-5,top-17,10,10,ink);label(String(down||1),x,top-12,1,snow)
}
function mark(x,shade,col){
 if(x<0||x>W)return;
 rect(x-2,top,4,bottom-top,shade);rect(x-1,top,2,bottom-top,col);
 for(let z of [0,1])for(let j=0;j<7;j++)rect(x-7+j,z?bottom-1-j:top+j,14-2*j,1,col)
}
const off=[[-4,0],[-7,24],[-.75,-52],[-.5,-26],[0,0],[-.5,26],[-.75,52],[-1,-80],[-3,-53],[-1,102],[-3,72]];
const def=[[9,0],[5,24],[2.25,-42],[2,-14],[2,14],[2.25,42],[5,-20],[5,-79],[11,-56],[5,99],[14,58]];
const ko=[[-5,0],[-1,-9],[-2.6,-29],[-1,-47],[-2.6,-65],[-1,-84],[-2.6,11],[-1,30],[-2.6,50],[-1,70],[-2.6,94]];
const ret=[[60,28],[53,-58],[14,-88],[14,-44],[14,0],[14,44],[14,88],[28,-67],[28,-22],[28,22],[28,67]];
// Geometry is in possession-relative yards along the field and pixels across it.
// Route entries select a receiver, target width, break point and release time.
const routes={
 slants:[9,31,.19,.30],flood:[10,83,.43,.39],post:[10,-14,.42,.44],
 screen:[1,60,.05,.30],pa:[10,46,.34,.46],twoPass:[9,69,.44,.32],
 mesh:[8,41,.14,.34],hitch:[9,68,.74,.34],seam:[10,31,.12,.40],
 verts:[8,-51,.17,.47],wheel:[1,79,.18,.43],corner:[10,86,.42,.40],
 boot:[10,75,.27,.44],bubble:[8,-73,.06,.24],dig:[9,9,.52,.42],
 go:[9,33,.58,.51],fakePass:[10,55,.37,.46],twoBoot:[10,71,.22,.42]
};
const moves={
 // carrier, aiming point, initial cut, time of exchange
 dive:[1,9,6,.25],sweep:[9,-77,9,.29],option:[0,-60,-7,.26],twoRun:[1,11,6,.23],
 power:[1,32,15,.24],counter:[1,-42,24,.32],draw:[1,6,10,.43],
 sneak:[0,5,1,.105],toss:[1,85,38,.29],trap:[1,-13,2,.23],
 stretch:[1,67,24,.25],twoOption:[0,54,-4,.24],fakeRun:[1,4,15,.19]
};
// Depth of linebackers, outside corners and safeties before the break.
const shell={
 spy:[5,5,10],crash:[2.8,3,5],fire:[4,6,12],press:[4,1.7,10],
 robber:[5,3,9],quarters:[7,9,15],prevent:[10,13,18],nickel:[6,4,11],
 bracket:[6,5,12],overload:[3.5,4,11],deep:[6,8,13],zone:[5,3,14],
 stack:[3,4,9],man:[3,2,11],edge:[4,5,11]
};
function passPath(id,side,u,v,p,depth,y,breakAt){
 const lead=tween(p,0,breakAt),cut=tween(p,breakAt,1);
 if(id==='hitch'){
   u=mix(u,depth+2.4,lead)-cut*2.4;
   v=mix(v,y,cut)
 }else if(id==='wheel'){
   u=mix(u,-1.4,lead);u=mix(u,depth,cut);
   v=mix(v,y,lead)
 }else if(id==='dig'||id==='mesh'){
   u=mix(u,depth,lead);v=mix(v,y,cut)
 }else if(id==='corner'||id==='twoPass'){
   u=mix(u,depth,p);v=mix(mix(v,side*44,lead),y,cut)
 }else if(id==='bubble'||id==='screen'){
   u=mix(u,depth,tween(p,.05,.91));v=mix(v,y,tween(p,.15,.85))
 }else{
   u=mix(u,depth,p);v=mix(v,y,cut)
 }
 return [u,v]
}
function draw(canvas,g,e=null,t=0){
 if(!canvas||!g?.teams)return;
 const key=g.teams.map(k=>k.abbr+k.color).join('-')+g.home;
 if(key!==pair){kit=g.teams.map((k,i)=>uniform(k,i===(g.home===1?1:0)));backdrop(g.teams,g.home);pair=key}
 if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
 ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 const s=e||g, att=s.poss,opp=1-att, dir=att===0?1:-1, start=s.spot, phase=s.phase, k=s.kind,id=s.offId;
 const kick=phase==='kickoff'||k==='kickoff', punt=k==='punt',fg=k==='pat'||k==='fg',shot=kick||punt||fg;
 const setPass=k==='pass', sack=s.outcome==='sack', missed=s.outcome==='incomplete',pick=s.outcome==='interception', loose=s.outcome==='fumble';
 const fakeRun=id==='fakeRun',fakePass=id==='fakePass',boot=id==='boot'||id==='twoBoot', sneak=id==='sneak';
 const special=shot||fakeRun||fakePass,defId=s.defId, blocked=s.headline==='Kick blocked'||s.headline==='Blocked punt';
 const thrown=setPass&&!sack, holder=fg||fakePass?-7:punt?Math.max(-11,-start-7.5):kick?0:sneak?-1.4:-4;
 const active=!!(e&&s.outcome!=='clock'), raw=active?clamp(t):0; t=loose?clamp(raw/.72):raw;
 const flip=(s.down===2||s.down===4)?-1:1, run=k==='run';
 const fair=s.headline==='Fair catch', madeTry=phase==='try'&&s.yards===3, gain=s.yards||0,air=fg?(blocked?1:109-start):thrown?(s.air??gain):gain, ry=s.returnYards||0;
 const [slot,width,breakAt,release]=routes[id]||routes.slants;
 // Mirror the eligible receivers with the play, not just the destination.
 const rec=flip===1?slot:({7:9,8:10,9:7,10:8}[slot]||slot);
 const [runner,rail,cut,exchange]=moves[id]||moves.dive, sweep=Math.abs(rail)>47;
 const kickLane=id==='onside'?-55:id==='cornerKick'||id==='coffin'?83*flip:id==='squib'?-29:28;
 const targY=fg?(blocked?19:s.outcome==='miss'?(s.text?.includes('left')?-49:49):0):kick||punt?kickLane:thrown?width*flip:0;
 const endY=run?rail*flip:targY;
 const throwT=shot?.28:release, land=fg?(blocked?.54:.86):shot?(ry>0?id==='hang'?.66:.59:.8):Math.min(.79,throwT+.18+Math.abs(air)*.005);
 const snap=tween(t,0,sneak?.065:.13), early=tween(t,.1,.35),flight=ramp(t,throwT,land),done=shot||thrown?t>=land:t>.9;
 const handoff=tween(t,Math.max(.05,exchange-.17),exchange),finish=thrown||shot?ramp(t,land,.95):ramp(t,exchange,.91);
 const rx=fg||missed||pick||shot?air:gain;
 const reverse=defId==='reverse'&&ry>0&&!fair, wall=defId==='wall';
 const returnLane=defId==='middle'?2:wall?(targY<0?-73:78):reverse?(targY<0?68:-62):targY*.35;
 const finalY=clamp(ry?returnLane:endY+(thrown&&!missed&&Math.abs(gain-air)>4?-flip*17:0),-80,109);
 const targetPos=()=>{
  if(reverse)return [mix(air,air-ry,finish*finish),mix(targY,finalY,tween(finish,.14,.83))];
  return [mix(air,rx-(loose?0:ry),finish),mix(targY,finalY,finish)]
 };
 const meetX=fakeRun?-3.8:sneak?-1.4:id==='draw'?-5.5:id==='toss'?-6.9:-4.4;
 const roll=boot?flip*45*tween(t,.11,throwT):0;
 let bx=0,by=0,z=0,carry=-1,qx=holder,spin=false;
 if(active){
  qx=kick?-5+6*tween(t,.01,.29):shot?holder:k==='kneel'?mix(-4,gain,tween(t,0,.26)):sack?mix(holder,gain,tween(t,.14,.83)):k==='spike'?-1:holder-(setPass?(fakePass?0:boot?.7:1.6):id==='draw'?1.5:0)*early;
  bx=kick?0:qx*snap;by=roll;
  if(t>.1&&!kick)carry=0;
  if(shot||thrown){
    if(t>=throwT){
      bx=mix(kick?0:qx,air,flight);by=mix(roll,targY,flight);
      const arc=blocked?11:id==='squib'?14:id==='onside'?12:id==='hang'?89:fg?44:shot?69:id==='go'?52:id==='bubble'||id==='screen'?9:27;
      z=arc*(id==='squib'?Math.abs(Math.sin(3*Math.PI*flight)):Math.sin(Math.PI*flight))+(fg&&!blocked?64:blocked||missed?-11:1)*flight;
      carry=-1;spin=true;
      if(done){
        const returning=(!fg&&!missed&&(shot||pick));
        [bx,by]=targetPos();spin=false;
        if(returning&&s.outcome!=='touchback')carry=s.recovered?2:reverse&&finish>.4?12:11;
        else if(thrown&&!missed&&!pick)carry=rec;
        if(missed||fg&&blocked){bx+=.5*finish; by+=11*finish;z=-11+Math.sin(Math.PI*finish)*6}
      }
    }
  } else if(run){
    if(fakeRun){bx=meetX*tween(t,0,exchange);by=cut*flip*handoff;carry=t<exchange?-1:runner}
    else{
     bx=mix(bx,meetX,handoff);by=cut*flip*handoff;
     if(id==='toss'&&t>.15&&t<exchange){carry=-1;spin=true;z=8*Math.sin(Math.PI*handoff)}
     else if(t>=exchange)carry=runner;
    }
    bx=mix(bx,gain,finish);
    const path=id==='counter'?tween(finish,.02,.65):sweep?tween(finish,0,.68):finish;
    by=mix(by,endY,path);
    if(id==='counter')bx-=1.65*Math.sin(path*Math.PI);
    if(id==='stretch')bx-=1.6*Math.sin(path*Math.PI);
    if(s.adjust==='attack')by+=Math.sin(finish*Math.PI)*8*flip;
  } else if(k==='spike'&&t>.3){carry=-1;bx=-.5;by=3;z=-12}
  if(loose&&raw>.68){
   const pickup=tween(raw,.68,.77),runback=tween(raw,.77,.985);
   carry=raw>.77?12:-1;spin=raw<=.77;
   bx=gain-ry*runback;by=endY+8*pickup-24*runback;z=-10+Math.sin(pickup*Math.PI)*11;
  }
 }
 // Follow the play in possession-relative yards. Keep both goal lines visible at their ends.
 if(s.td||madeTry)bx+=(carry>=11?-1:1)*1.45*tween(raw,.885,.99);
 if(carry>=0)by=clamp(by,-84,114);
 const world=v=>origin+Y*(att===0?start+v:100-start-v);
 const lead=kick?8:thrown?4.6:3.3;
 const follow=reverse&&done?bx:shot?(air*tween(t,throwT-.07,land+.09)-ry*finish):thrown?(air*tween(t,throwT-.09,land+.05)+(rx-air-ry)*finish):bx*tween(t,.25,.5);
 const pan=world((loose&&raw>.68?bx:follow)+lead*(1-tween(t,.24,.8)))-W/2;
 const camera=int(clamp(clamp(pan,world(bx)-W+46,world(bx)-46),0,back.width-W));
 const project=v=>int(world(v)-camera);
 ctx.drawImage(back,-camera,0);
 // A fixed fascia above the action keeps the entire venue lettering legible in the narrow view.
 ctx.drawImage(back,0,28,W,13,0,28,W,13);
 if(!kick&&phase!=='final'){
  mark(project(0),'#113971ad','#38c6ff');downBox(project(0),s.down);
  if(phase!=='try'&&s.toGo>0&&s.toGo<=100-start)mark(project(s.toGo),'#75551aa8','#fdda36')
 }
 post(origin-9*Y-camera);post(origin+109*Y-camera);
 const actors=[], rush=defId==='man'||defId==='stack'||defId==='fire'||defId==='overload',edge=defId==='edge', coverage=shell[defId];
 const tackle=!madeTry&&!fair&&!s.td&&!missed&&!fg&&s.outcome!=='touchback'&&k!=='spike'&&k!=='kneel';
 const tHit=tween(t,thrown?land-.04:.46,.91), late=tween(t,.43,.90);
 for(let n=0;n<22;n++){
   const attack=n<11,i=n%11;
   const formation=kick?(attack?ko:ret):(attack?off:def);
   let [u,v]=formation[i],f=attack?1:-1,pose='set';
   const line=attack&&i>=2&&i<=6||!attack&&i>=2&&i<=5;
   if(!kick&&!attack){
     if(!line&&coverage) {
       const corner=i===7||i===9, lb=i===1||i===6;
       u=coverage[lb?0:corner?1:2];
       if(i===0)u+=defId==='prevent'?1:-2;
       if(i===0&&defId==='spy')u=4;
       if(i===0&&defId==='robber')u=6;
       if(i===1&&defId==='overload'){u=2;v=-63}
       if(i===6&&defId==='overload'){u=4;v=-45}
       if(defId==='nickel'&&lb)v*=2.6;
       if(defId==='crash')v*=.70;
       if(defId==='bracket'&&i===8){v=-85;u=10}
       if(defId==='bracket'&&i===7)v=-64;
     }
     if(special){
       if(line)u=1.7;
       if(defId==='sellout'&&!line){u=i===0?6:2+(i%2);v*=.79}
       if(defId==='contain'&&!line){u=4+i%4;v*=.91}
       if((punt||fakeRun)&&i===0)u=Math.min(100-start-1,41)
     }
     u=Math.min(u,100-start+3.4);
   }
   if(!kick&&i===0&&attack)u=holder;
   if(!kick&&attack&&special&&i===1){u=fg||fakePass?-10:-3.8;v=fg||fakePass?22:15*flip}
   if(!kick&&attack&&id==='sweep'&&i===9)v=90*flip;
   if(kick&&!attack&&(defId==='hands'||id==='onside')&&i===0){u=15;v=-55}
   if(active){
     pose=t>.035?'run':'set';
     if(kick||punt){
       const onside=id==='onside',end=air-ry,cover=tween(t,.245,.93);
       if(attack){
         if(!i){
          u=qx;if(t>.19&&t<.42)pose='kick';
          if(t>.42){pose='stand';u+=2*tween(t,.55,.93)}
         }else{
          const chaser=i===2||i===6;
          const aim=fair?-3:chaser?(s.td?1.5:-.75):-(i%4)*1.7-2;
          u=mix(u,Math.max(end,air-21)+aim,cover)-Math.max(0,ry-21)*finish;
          v=mix(v,chaser?finalY+(i===2?-6:12):v*.7+finalY*.24,cover);
          if(chaser&&tackle&&t>.94)pose=i===2?'down':'block'
         }
       }else if(i===0){
         if(punt||onside){u=mix(u,air,tween(t,.08,land));v=mix(v,targY,tween(t,.08,land))}
         else {u=mix(u,air,tween(t,.1,land));v=mix(v,targY,tween(t,.04,land))}
         if(t>=land&&s.outcome!=='touchback'){u=bx;v=by}
         if(reverse&&finish>.4){u=air-.16*ry;v=mix(targY,-finalY*.8,finish);pose='block'}
         if(Math.abs(t-land)<.06)pose='catch';
         if(s.outcome==='touchback'){pose='stand';u=Math.min(u,99-start)}
       }else if(reverse&&i===1){
         u=mix(u,air-ry*.16,tween(t,.14,land+.05));
         v=mix(v,mix(targY,finalY,tween(.4,.14,.83)),tween(t,.34,land+.10));
       }else if(punt&&(defId==='sellout'||defId==='block')&&(line||defId==='sellout'&&(i===1||i===6))){
         const penetration=tween(t,.02,.32);
         u=mix(u,-(blocked?1:.76)*(i===2||i===1?10:3+i%3),penetration)+7*late;
         v=mix(v,i===2?-3:i===1?8:v*.4,penetration);
         if(t>.23&&t<.41)pose='catch';
       }else{
         const retreat=tween(t,.05,land);
         u=mix(u,Math.max(10,air-7-(i%5)*3),retreat)-ry*finish;
         const screenY=wall?finalY-(i%2?1:-1)*(i*7):defId==='middle'?(i%2?1:-1)*(12+i*5):[-62,73,36,-30,5,-86,88,57,-5,-45,22][i];
         v=mix(v,screenY,retreat);
         if(t>land&&wall)pose='block'
       }
     }else if(attack){
       if(!i){
         u=qx;v=roll;
         if(fg||fakePass&&t<.22)pose=t>.17?'kneel':'set';
         else if(k==='kneel'&&t>.26)pose='kneel';
         else if(thrown&&t>throwT-.12&&t<=throwT+.06)pose='throw';
         else if(!sack&&t>.35)pose='stand';
         if(sack&&t>.9)pose='down';
         if(fakeRun){u=-10;pose='stand'}
       }else if((fg||fakePass)&&i===1){
         u=mix(-10,-7,tween(t,0,.3));v=mix(22,0,tween(t,0,.3));
         if(fakePass){const followThrough=tween(t,.24,.5);u+=3*followThrough;v-=20*followThrough}
         if(t>.24&&t<.46)pose='kick';else if(t>.46)pose='stand'
       }else if(line){
         const pulling=run&&((id==='power'&&i===(flip>0?3:5))||(id==='counter'&&i===(flip>0?5:3))||(id==='trap'&&i===(flip>0?5:3)));
         if(pulling){
           const pull=tween(t,.03,.50);
           u=mix(u,1.4,pull)-3*Math.sin(Math.PI*pull)+Math.min(3,Math.max(gain,0)*.45)*finish;
           v=mix(v,endY+(endY>0?13:-13),pull);
           if(t>.49)pose='block'
         }else{
           u+=.15*early;
           if(setPass||id==='draw')u-=(s.adjust==='protect'?.7:1.2)*tween(t,.12,.63);
           if(run)u+=Math.min(3,Math.max(gain,0)*.34)*finish;
           if(id==='stretch')v+=28*early*flip;
           v+=((i%2)*2-1)*3*early;
           if(t>.12)pose='block'
         }
       }else if(run&&i===runner){
         const reach=tween(t,.01,exchange);
         u=mix(u,meetX,reach);v=mix(v,cut*flip,reach);
         if(t>=exchange){u=bx;v=by}
       }else if(thrown&&i===rec){
         const path=ramp(t,.025,land);
         [u,v]=passPath(id,flip,u,v,path,air,targY,breakAt);
         if(t>=land&&!missed&&!pick){u=bx;v=by}
         if(Math.abs(t-land)<.065)pose='catch';
         if(t>land&&pick){u=mix(air,bx+.8,finish);v=mix(targY,by-5,finish);f=-1}
         if(t>land&&missed){u+=1.5*finish;pose='stand'}
       }else{
         const path=ramp(t,0,.88);
         const space=setPass?Math.max(12,air):Math.max(4,gain);
         u+=space*(.64+.15*(i%4))*path;
         v+=(i%2?1:-1)*tween(t,.24,.87)*15;
         if(id==='mesh'&&i===(flip>0?10:8)){u=mix(-3,air+2,tween(t,0,.34));v=mix(57*flip,-62*flip,tween(t,.04,land))}
         if(id==='verts'||id==='go'){u=mix(off[i][0],Math.max(12,air)+(i%4)*1.7,tween(t,.01,land));if(id==='go')v=mix(v,targY+(i%3-1)*22,tween(t,.28,.77))}
         if(id==='dig'&&i===(flip>0?10:8))u+=path*11;
         if(id==='bubble'&&i===(flip>0?7:9)){v=targY;u=path*4;pose='block'}
         if(i===1&&setPass){u=-7+5*early;v*=1+early;pose=t>.3?'block':'run';
           if(s.adjust==='protect'){u=-5+2.8*early;v=17;pose='block'}
           if(boot||id==='pa'){u=mix(-7,2,tween(t,.03,.56));v=mix(24,-38*flip,tween(t,.03,.56));pose='run'}
         }
         if(i===1&&run&&runner===0){u=-6+6*early;v=mix(23,-endY,early)}
       }
     }else{
       const close=thrown?(targY>=0?9:7):sweep?(endY>0?9:7):defId==='spy'&&runner===0?0:1;
       if(fg){
         const jump=defId==='sellout'||line&&defId==='block';
         u=mix(u,jump?(blocked&&i===3?-5:-1.6):Math.min(6,u),early);
         v*=1-early*(jump?.5:.08);
         if(jump)pose=t>.23&&t<.48?'catch':'block';
         else if(t>.25)pose='stand'
       }else if((sack&&i===2)||(!sack&&i===close)||(pick&&i===0)){
         const to=sack?.87:thrown?land:.75,motion=tween(t,.1,to);
         const gap=pick||sack?0:missed?2:s.td||madeTry?-1.65:1.1;
         const dx=thrown?air:gain,dy=thrown?targY:endY;
         u=mix(u,dx+gap,motion);v=mix(v,dy+(pick?0:5),motion);
         if(pick&&i===close){u+=4*finish;v-=25*finish;f=-1}
         if(thrown&&t>land&&!pick&&!missed){u=bx+gap;v=by+5}
         if(s.adjust==='strip'&&tHit>.4)pose='catch';
         if(t>.9&&tackle&&!(pick&&i===close))pose='block'
       }else if((line&&!(defId==='fire'&&i===5))||rush&&(i===6||defId==='overload'&&i===1)){
         const advance=run?Math.min(3,Math.max(gain,0)*.34)*finish:setPass?-1.2*tween(t,.12,.63):0;
         u=mix(u,1.6+advance,early);v+=((i%2)*2-1)*4*early;
         if(rush&&(i===6||i===1)){
           const edgePath=defId==='overload';
           u-=(edgePath?6.4:4)*tween(t,.16,.62);
           v=mix(v,i===6?-11:13,tween(t,edgePath?.3:.16,.65))
         }else if(t>.1)pose='block'
       }else{
         const y0=v;
         if(edge&&i===6)v-=38*early;
         if(thrown){
           const tight=defId==='press'||defId==='nickel',deep=defId==='prevent'||defId==='quarters'||defId==='deep';
           u+=Math.max(0,air-5)*ramp(t,.04,land);
           if(i===0||i===8||i===10){u=mix(u,rx+(i===0?3:5.4),tHit);v=mix(y0,targY+(i===0?-22:22),tHit)}
           if(deep)u+=(defId==='prevent'?5:2.5)*early*(1-tHit);
           if(defId==='bracket'&&i===(targY>0?10:8)){u=mix(u,air+1,tHit);v=mix(v,targY-10,tHit)}
           if(defId==='spy'&&i===0){u=mix(4,bx+2,late);v=mix(roll,by,late)}
           if(defId==='robber'&&i===0){u=mix(6,rx+2,late);v=mix(-18,targY,late)}
           if(defId==='fire'&&i===5){u=mix(2,7,early);v=mix(42,31,early)}
           if(tight&&(i===1||i===6))v=mix(v,v*1.7,early);
           f=u<bx?1:-1
         }else if(run){
           u=mix(u,gain+1.8+(i%4),tHit);
           v=mix(v,endY+(i%2?1:-1)*(12+(i%3)*15),tHit);
           f=u<bx?1:-1
         }else u-=2*early
         if(s.adjust==='wrap'&&i===8&&!s.td){u=mix(u,bx+.9,tHit);v=mix(v,by-10,tHit)}
       }
     }
   }
   if(n!==carry&&(s.td||madeTry)&&raw>.65){
     const exit=tween(raw,.65,.99);
     if(run&&attack&&i!==0&&i!==1&&!line)v+=exit*(i%2?1:-1)*22;
     if(!attack&&run){u-=2*exit;v=mix(v,v*.56,exit)}
   }
   if(n===carry){
     u=bx;v=by;
     if(run&&t>.27||done&&!fg&&!missed)pose='run';if(loose&&raw>.77)pose='run';
     if(tackle&&(loose?raw>.975:t>.935))pose='down';if(fair&&done)pose='stand';
     if((s.td||madeTry)&&raw>.945)pose='catch'
   }
   if(loose&&raw>.68&&n!==12){
     if(attack&&(run&&i===runner||thrown&&i===rec)){u=gain;v=endY;pose='down'}
     else if(attack&&i===2){u=mix(u,bx-.8,tween(raw,.72,.98));v=mix(v,by+5,tween(raw,.72,.98))}
   }
   u=clamp(u,-start-7.5,107.5-start);v=clamp(v,-84,114);
   const x=project(u), y=mid+v;
   if(x>-20&&x<W+20)actors.push({x,y,f:f*dir,team:attack?att:opp,n,pose})
 }
 const ballX=project(bx),ballY=int(mid+by),hi=carry>=0;
 actors.sort((a,b)=>a.n===carry?1:b.n===carry?-1:a.y-b.y);
 for(const a of actors)shadow(a.x,a.y);
 if(!hi)shadow(ballX,ballY,6);
 for(const a of actors){
   if(a.pose==='run'&&active&&t>.2&&t<.9&&a.n===carry){
     const p=(t*9)%1;
     for(let j=0;j<3;j++)rect(a.x-a.f*(14+p*7+j*3),a.y-1-j*2,4-p*3,2,'#d9f18ccf')
   }
   player(a.x,a.y,a.f,a.team,a.n,a.pose,t*6+a.n*.19,a.n===carry,a.n===carry);
 }
 if(!hi){
   const y=ballY-(active&&(!kick||t>throwT)?13:3)-z;
   if(spin&&flight>.02&&flight<.99){
     const f=dir*Math.sign(air-holder);
     for(let i=0;i<3;i++)rect(ballX-f*(16+i*6)-2,y+i*2-1,5,2,i===0?'#ffe485':'#fff9ccbe')
   }
   football(ballX,y,spin)
 }
 if(hi){
   const y=Math.max(58,ballY-48+int(2*Math.sin(17*t)));
   for(let i=0;i<6;i++){rect(ballX-7+i,y+i,15-2*i,3,ink);rect(ballX-5+i,y+i,11-2*i,1,gold)}
 }
 if(active&&raw>.89&&tackle){
  for(let i=0;i<8;i++){
   const v=ramp(raw,.89,1),a=i*Math.PI/4;
   rect(ballX+Math.cos(a)*(9+17*v),ballY-9+Math.sin(a)*(5+12*v),4-3*v,4-3*v,i%2?snow:gold)
  }
 }
 if(active&&(s.td||madeTry)&&raw>.78)for(let i=0;i<68;i++){
   const v=ramp(raw,.78,1);
   const x=(i*33+19+Math.sin(i*7+v*8)*6)%W, y=v*(132+(i%8)*15)-(i%3)*42;
   rect(x,y,4,(i%3)+2,i%2?gold:snow)
 }
}
globalThis.Field=Object.freeze({draw})
})();
