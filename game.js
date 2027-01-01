'use strict';
(()=>{
const $=id=>document.getElementById(id), root=$('app'), modal=$('dialog');
const titles={quick:'Quick Play',season:'Season',dynasty:'Dynasty'}, modes=Object.keys(titles);
const tiers=['Rookie','Starter','All-Star','Legend'], speeds=['Instant','Fast','Normal','Slow'], rates=[0,1290,2200,3560], teams=League.teams;
const byId=id=>teams.find(t=>t.id===id),MU=byId('marshall');
const key='herd.sideline.1', empty=()=>({app:'Herd Sideline',version:1,slots:{},last:null,prefs:{speed:1,sound:false,assist:true,minutes:2,difficulty:1}});
let data=empty(),raw=null,storageIssue='',slot,mode,g,s,page='',tab='Next up',tempo='normal',setup,anim,filter='',confirmFn,ctx,toaster,guideTab=0;
const seed=()=>Math.floor(Math.random()*2147483646)+1, dateStr=n=>new Date(n).toLocaleDateString('en-US',{month:'short',day:'numeric'});
const pref=()=>data.prefs;
const validate=globalThis.checkHerdSave;
function parse(str){
 if(!str||str.length>4000000||/[<>]/.test(str))throw Error('Invalid backup');
 return validate(JSON.parse(str,(k,v)=>{if(['__proto__','constructor','prototype'].includes(k)||typeof v==='string'&&/[<>"\u0000-\u0008]/.test(v))throw Error('Invalid backup');return v}))
}
function warning(msg){
 storageIssue=msg;$('warning').hidden=!msg;
 $('warning').innerHTML=msg?msg+' <button data-do="export">Back up now</button>':''
}
function load(){
 try{raw=localStorage.getItem(key)}catch{warning('Local storage unavailable.');return}
 if(raw!==null)try{data=parse(raw)}catch{warning('Unreadable save protected. New progress is temporary.')}
}
function save(touch=false,force=false){
 if(touch&&slot){slot.updated=Date.now();data.last=mode;data.slots[mode]=slot}
 if(storageIssue&&!force)return false;
 try{
   if(localStorage.getItem(key)!==raw){warning('Another tab changed the save. Reopen after backing up.');return false}
   const w=JSON.stringify(data);
   localStorage.setItem(key,w);raw=w;warning('');return true
 }catch{warning('Device save failed. Progress is temporary.');return false}
}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)warning('Save changed elsewhere. Reload after backing up.')});
function backup(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='Herd-Sideline-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
$('import').onchange=async ev=>{
 const f=ev.target.files[0];ev.target.value='';if(!f)return;
 try{
  if(f.size>4000000)throw Error();
  const next=parse(await f.text());
  ask('Restore saved games?',summary(next)+'<p>This replaces all three slots and settings in this browser. Export your current games first if you want to keep them.</p>','Restore backup',()=>{
   const old=data;data=next;if(!save(false,true)){data=old;toast('Restore failed. Current games kept.');return}
   home();toast('Games restored')
  })
 }catch{dialog('Cannot restore','<p>Invalid or incompatible backup. No changes made.</p>'+btn('saves','Try again','gold wide'))}
};
function toast(text){clearTimeout(toaster);$('toast').textContent=text;$('toast').classList.add('on');toaster=setTimeout(()=>$('toast').classList.remove('on'),3400)}
function sfx(which){
 if(!pref().sound)return;
 try{
 ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();
 const t=ctx.currentTime,d=which==='cheer'?1.3:which==='tackle'?.24:.07;
 const amp=ctx.createGain(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=which==='cheer'?990:which==='tackle'?180:560;
 const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*d),ctx.sampleRate),a=b.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*2;
 let n=ctx.createBufferSource();n.buffer=b;n.connect(f);f.connect(amp);amp.connect(ctx.destination);
 amp.gain.setValueAtTime(.001,t);amp.gain.linearRampToValueAtTime(which==='tackle'?.66:.19,t+d*.12);amp.gain.exponentialRampToValueAtTime(.001,t+d);n.start()
 }catch{}
}
const icons={
 back:'M15 5l-7 7 7 7M8 12h13',close:'M6 6l12 12M18 6L6 18',next:'M9 5l7 7-7 7',guide:'M3 5q4-2 9 1 5-3 9-1v15q-4-2-9 0-5-2-9 0zM12 6v14',save:'M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-8h9v8',settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4v4h4V4zM13 10v4h4v-4zM7 16v4h4v-4z',sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12',mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',play:'M6 4v16l14-8z',stats:'M4 20V9m8 11V4m8 16v-8',replay:'M4 11a8 8 0 1 1 2 7M4 4v7h7',skip:'M4 5v14l11-7zM19 5v14',star:'M12 2l3 7 7 .5-5.5 5 1.5 7-6-4-6 4 1.5-7-5.5-5L9 9z',clock:'M12 7v6l4 2M12 3a9 9 0 1 0 .1 0z',check:'M4 13l5 5L20 6',home:'M3 11l9-8 9 8v10h-7v-7h-4v7H3z',info:'M12 11v6m0-10v.5M12 3a9 9 0 1 0 .1 0z'
};
const ic=k=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" fill="'+(['star','play','skip'].includes(k)?'currentColor':'none')+'"/></svg>';
const btn=(a,t,c='',attr='')=>'<button class="'+c+'" data-do="'+a+'" '+attr+'>'+t+'</button>';
const iconBtn=(a,i,t)=>btn(a,ic(i),'square','title="'+t+'" aria-label="'+t+'"');
function px(k,color='#009c58'){
 const sprites={
 quick:['.........kkkkk','......kkkrrrrk','....kkroowrrbk','...kroowowrbwk','..krowwworbbwk','.kroowowrbbwk','.kroowrrbbbk..','krwrrrbbbbk...','krbwbbbbkk....','kbbwbbkk......','kbbbkk........','kkkk..........'],
 season:['..kk.....kk..','kkkkkkkkkkkkk','krwwrrrrrwwrk','krrrrrrrrrrrk','kkkkkkkkkkkkk','kwwwwwwwwwwwk','kwggwggwggwwk','kwwwwwwwwwwwk','kwggwggwggwwk','kwwwwwwwwwwwk','ksssssssssssk','kkkkkkkkkkkkk'],
 dynasty:['..kkkkkkkkk..','kkkwwyyyyokkk','kykwyyyyoooky k'.replace(' ',''),'kykwyyyyookyk','koko yyyyokok'.replace(' ',''),'.kkkoyyyokkk.','....koyok....','.....kyk.....','....koyok....','..kkkkkkkkk..','..kbbyyybbk..','..kkkkkkkkk..'],
 helmet:['....kkkkkkk....','..kkgggwgggkk..','.kghhhgwgggggk.','.kghgggwgggggk.','kghggggwggggggk','kggggggwggggggk','kggggggggkkkkkk','kgggggwggk.....','kgggggwggks..s.','.kggggggkssssss','..kkkkkkk.s..s.','...........sss.']
 };
 const pal={k:'#08172a',r:'#c05b22',b:'#7e2e19',w:'#fff9df',s:'#b7ccda',o:'#f69822',y:'#ffda36',g:color,h:'#ffffff88'};
 const a=sprites[k];let out='<svg class="px '+k+'" viewBox="0 0 '+a[0].length+' '+a.length+'" shape-rendering="crispEdges" aria-hidden="true">';
 a.forEach((r,y)=>[...r].forEach((v,x)=>{if(pal[v])out+='<path fill="'+pal[v]+'" d="M'+x+' '+y+'h1v1h-1z"/>'}));return out+'</svg>'
}
function dialog(title,body,style=''){
 modal.className=style;modal.innerHTML='<div class="mhead"><h2 id="modalTitle">'+title+'</h2>'+iconBtn('close','close','Close')+'</div><div class="mbody">'+body+'</div>';
 if(!modal.open)modal.showModal();modal.querySelector('.mbody').scrollTop=0
}
function close(){modal.close()}
function ask(title,desc,ok,fn){confirmFn=fn;dialog(title,desc+'<div class="row buttons">'+btn('close','Cancel','plate')+btn('yes',ok,'gold')+'</div>')}
const setView=(name,html,scroll=true)=>{page=name;root.className=name;root.innerHTML=html;if(scroll)window.scrollTo(0,0)};
const top=(title,back='home')=>'<header>'+iconBtn(back,'back','Back')+'<b>'+title+'</b><aside>'+iconBtn('guide','guide','How to play')+iconBtn('settings','settings','Settings')+'</aside></header>';
const muted=t=>'<p class="muted">'+t+'</p>', cap=t=>'<div class="cap">'+t+'</div>';
const level=i=>tiers[i], record=a=>a.wins+'–'+a.losses;
function details(v){
 const b=v.g,a=v.s;
 if(b&&(!a||b.phase!=='final'))return 'MU '+b.score[0]+' · '+b.teams[1].abbr+' '+b.score[1]+' · '+quarter(b)+(b.q<=4&&b.phase!=='final'?' '+time(b):'');
 return a.year+' · '+a.conf+' · '+record(a)+' · '+({offseason:'Offseason',complete:'Final'}[a.stage]||a.schedule[a.week]?.label)
}
function home(){
 stop();slot=s=g=mode=null;const last=data.last,finished=last==='quick'?data.slots.quick.g.phase==='final':last==='season'&&data.slots.season.s.stage==='complete';
 const welcome='<div class="brand"><div class="place">HUNTINGTON &nbsp; • &nbsp; WEST VIRGINIA</div><h1 aria-label="Herd Sideline"><span>'+letters('Herd',false,'#fffdeb',1.65)+'</span>'+letters('Sideline',true,'url(#sun)',1.65)+'</h1><div class="ribbon">MARSHALL FOOTBALL</div></div>';
 const options=modes.map((m,i)=>btn('choose:'+m,px(m)+'<span>'+titles[m]+'<small>'+(data.slots[m]?'Resume or start new':['One matchup','Chase a title','Build a legacy'][i])+'</small></span>'+ic('next'),(last||i?'plate':'gold')+' mode')).join('');
 setView('home','<div class="cover"><div class="art"></div><div class="hotkeys">'+iconBtn('sound',pref().sound?'sound':'mute',pref().sound?'Mute effects':'Enable effects')+iconBtn('settings','settings','Settings')+'</div>'+welcome+
 '<div class="panel">'+(last?btn('resume:'+last,ic(finished?'stats':'play')+'<span>'+(finished?'Review ':'Continue ')+titles[last]+'<small>'+details(data.slots[last])+'</small></span>','gold continue'):'')+
 '<div class="modes">'+options+'</div><nav>'+btn('guide',ic('guide')+'How to play')+btn('saves',ic('save')+'Saved games')+'</nav></div><div class="dedication">'+ic('star')+' FOR DAD '+ic('star')+'</div></div>')
}

function summary(d){return modes.map(m=>'<div class="line"><b>'+titles[m]+'</b><span>'+(d.slots[m]?details(d.slots[m]):'Empty')+'</span></div>').join('')}
function saves(){
 dialog('Saved games',summary(data)+'<p>One slot per mode. Progress saves after every snap in this browser. Clearing site data or changing browser, phone or home-screen app can leave your saves behind.</p><p>Save a backup file before switching devices, then restore that file on the new device.</p><div class="row buttons">'+btn('export','Save backup','gold')+btn('import','Restore file','plate')+'</div>'+muted((storageIssue||'Autosave is on.')+' · Herd Sideline 1.0.0'))
}
const seg=(a,items,val,cls='')=>'<div class="seg '+cls+'">'+items.map(([x,t])=>btn(a+':'+x,t,''+(val===x?'sel':''),'aria-pressed="'+(val===x)+'"')).join('')+'</div>';
const seq=(a,items,val)=>seg(a,items.map((x,i)=>[i,x]),val);
const difficulty=['More room for mistakes. Good for your first game.','Balanced opponents. Play to your strengths.','Tougher matchups. Mix up your play calls.','Elite opponents punish predictable calls.'];
function settings(){
 dialog('Settings',cap('Play animation')+seq('speed',speeds,pref().speed)+muted('Instant skips the action. Replay still shows the last snap.')+
 cap('Suggested play')+seg('assist',[[1,'Show suggestion'],[0,'Hide']],+pref().assist)+
 cap('Stadium effects')+seg('audio',[[1,'On'],[0,'Off']],+pref().sound)+
 (slot&&(!g||g.phase!=='final'||s)?cap('Difficulty · current save')+seq('tier',tiers,slot.difficulty)+muted(difficulty[slot.difficulty]):'')+
 '<div class="row buttons">'+btn('saves',ic('save')+'Saved games','plate')+btn('close','Done','gold')+'</div>'+muted('Herd Sideline 1.0.0 · Original, unofficial fan game. School names identify matchups. All ratings, players and schedules are fictional.'))
}
function guide(){
 let sections=[
 '<h3>Take the headset</h3><ol><li>Start <b>Quick Play</b>. Pick West Virginia, Rookie and 2-minute quarters to learn against a rival.</li><li>Tap a play to run it. Look for the gold star if you want a suggestion. There’s no timer while you think.</li><li>Marshall moves <b>right</b> on offense. The arrow marks the ball carrier. The blue line is the snap. Reach the yellow line in four downs for another set of downs.</li><li>Watch the result, then call the next play. Tap the field to skip a play in motion. Use Replay to see it again. Tap the speed button next to Replay to cycle through Fast, Normal, Slow and Instant.</li></ol><h3>Win the game</h3><p>Touchdown 6, extra kick 1 or conversion 2, field goal 3, safety 2. Lead after four quarters to win. You also call the defense and special teams.</p>',
 '<h3>Read the situation</h3><p><b>3rd &amp; 4</b> means third down with four yards to go. Short yardage favors Inside zone. Use Jet sweep against a crowded middle. Quick slants and RB screens beat a rush. A Deep post can break a big play, but the quarterback needs time.</p><h3>Finding a call</h3><p>Tap Plays to see what each call does. On offense, Kicks includes punts and field goals when available. Clock has kneels and spikes. Use Sim for a possession or the rest of the game. Simulated results count.</p><h3>When they have the ball</h3><p>Balanced 4–3 is a safe start. Run blitz attacks the middle. Contain edge protects against sweeps. Man blitz pressures the quarterback at the cost of deep coverage. Cover 2 protects short routes and Cover 3 guards long ones.</p><p>Stats charts the latest drive, with earlier drives listed below. Switch to Play log to see both teams’ calls. The computer learns from yours. Avoid leaning on the same play.</p>',
 '<h3>Fourth down</h3><p>Punt to push them back or try a field goal in range. Check the estimated odds first. You can still run or pass, but falling short gives them the ball. After a touchdown, kick for one or run or pass for two.</p><h3>Kicking off</h3><p>Kick deep for field position. A sky kick limits returns. Try an onside kick if you need the ball back late. On the receiving side, Set return looks for open field. Hands team prepares for an onside kick.</p><h3>Clock and overtime</h3><p>Choose Hurry to conserve time or Drain to protect a lead. When the clock is running, a timeout cancels the time shown before the snap. Each half starts with three timeouts per side. Hurry, Normal and Drain use 2, 11 and 24 seconds before the snap when the clock is running. A spike stops the clock at the cost of a down. Kneel to finish with the lead.</p><p>Tied after four? Each side starts at the 25. In the second overtime, touchdowns require a two-point try. From the third, trade two-point attempts.</p>',
 '<h3>Three separate saves</h3><p><b>Quick Play</b> is one matchup. <b>Season</b> runs through a 12-game schedule and any postseason games. <b>Dynasty</b> keeps going. Pick a recruiting plan each winter and track your record in History.</p><h3>Conference race</h3><p>Pick your league, then keep or edit the schedule. Play at least six conference games to qualify for the top-two title game. Standings use league winning percentage, then league wins, overall wins and scoring margin.</p><p>Six wins earn a bowl. A league champion with 10 wins, or any team with 11 regular-season wins, can reach the four-team playoff. These are simplified game rules.</p><h3>Keep your progress</h3><p>Go home at any time and select your mode to resume. In Settings, change speed, sound, suggestions or difficulty. Rookie favors Marshall. Starter gives you a close game against a similar team. All-Star and Legend reward variety as opponents get better at reading your tendencies. Use Saved games to transfer or back up all three slots. Saves stay on this device and browser.</p>'
 ];
 dialog('Coach’s guide',seq('guideTab',['Basics','Playbook','Kicks & time','Modes'],guideTab)+sections[guideTab]+btn(guideTab===3?'close':'guideTab:'+(guideTab+1),guideTab===3?'Got it':'Next chapter '+ic('next'),'gold wide'))
}
function choose(m){
 const v=data.slots[m];
 if(!v)return configure(m);
 dialog(titles[m],cap(dateStr(v.updated)+' · '+level(v.difficulty))+'<h3>'+details(v)+'</h3>'+btn('resume:'+m,ic('play')+((v.g?.phase==='final'&&!v.s)||v.s?.stage==='complete'?'View results':'Continue'),'gold wide')+btn('new:'+m,'New '+titles[m],'plate wide')+muted('The existing save stays in place until you confirm a new start.'))
}
function configure(m){
 setup={mode:m,conf:'Sun Belt',id:'wvu',home:0,seed:seed(),difficulty:pref().difficulty,minutes:pref().minutes};
 if(m!=='quick')resetSchedule();setupView()
}
function resetSchedule(){
 setup.schedule=League.create(setup).schedule;setup.edited=false
}
const opt=(id,label,active,disabled=false)=>'<option value="'+id+'" '+(id===active?'selected ':'')+(disabled?'disabled':'')+'>'+label+'</option>';
const rivals=['wvu','ohio','app','jmu','ecu','vt','osu','bama'];
function teamSelect(id,idx=-1){
 const groups=['Rivals & favorites',...new Set(teams.map(t=>t.conf))],list=teams.filter(t=>t.id!==MU.id).sort((a,b)=>a.name.localeCompare(b.name));
 return '<select aria-label="'+(idx===-1?'Opponent':'Week '+(idx+1)+' opponent')+'" data-op="'+idx+'">'+groups.map((c,i)=>'<optgroup label="'+c+'">'+list.filter(t=>i?t.conf===c:rivals.includes(t.id)).map(t=>opt(t.id,t.name+(idx===-1?' · '+Math.round((t.off+t.def+t.st)/3):''),id)).join('')+'</optgroup>').join('')+'</select>'
}
const matchup=(t,u,where)=>'<div class="matchup"><div>'+px('helmet',t.color)+'<b>'+t.name+'</b></div><div>'+cap(where)+'<strong>VS</strong></div><div>'+px('helmet',u.color)+'<b>'+u.name+'</b></div></div><div class="scout">'+[['off','Offense'],['def','Defense'],['st','Special teams']].map(([k,name])=>'<div class="line"><b class="'+(t[k]>u[k]?'good':'')+'">'+t[k]+'</b>'+name+'<b class="'+(t[k]<u[k]?'good':'')+'">'+u[k]+'</b></div>').join('')+'</div>';
function setupView(scroll=true){
 const v=setup,m=v.mode,q=m==='quick';
 const head=q?cap('Choose opponent')+teamSelect(v.id)+matchup(MU,byId(v.id),v.home?'Away':'Home')+seg('venue',[[0,'Home'],[1,'Away']],v.home):
 cap('Marshall’s conference')+'<select id="conf" aria-label="Conference">'+League.conferences.map(c=>opt(c,c,v.conf)).join('')+'</select><div class="leaguehero">'+px('helmet',MU.color)+'<b>'+v.conf+'</b>'+cap('Marshall · 2026')+'</div>'+
 btn('schedule','Schedule · '+v.schedule.filter(x=>byId(x.id).conf===v.conf).length+' league games '+ic('next'),'plate wide')+
 muted(m==='season'?'One season, from opening week to bowl bids and the playoff.':'Recruit each offseason, improve your team and keep your career record.');
 setView('setup',top(titles[m])+'<section class="sheet setupgrid"><div>'+head+'</div><div>'+cap('Difficulty')+seq('difficulty',tiers,v.difficulty)+muted(difficulty[v.difficulty])+cap('Quarter length')+seg('length',[[2,'2 min'],[4,'4 min'],[6,'6 min']],v.minutes)+muted('About '+({2:'50',4:'95',6:'140'}[v.minutes])+' play calls per game. You can simulate drives at any time.')+
 btn('start',ic('play')+(q?'Kick off':'Start '+titles[m]),'gold wide')+'</div></section>',scroll)
}
function schedule(){
 const v=setup,n=v.schedule.filter(x=>byId(x.id).conf===v.conf).length;
 dialog('Edit schedule',muted('Pick any opponent. Choosing one already listed swaps the two weeks. You need 6 league games to qualify for a conference title.')+'<div class="editlist">'+v.schedule.map((x,i)=>'<label><b>'+(i+1)+'</b><small>'+(x.home?'Home':'Away')+'</small>'+teamSelect(x.id,i)+'</label>').join('')+'</div><footer>'+cap(n+' league games'+(n<6?' · Ineligible for title':''))+'<div class="row">'+btn('shuffle','New schedule','plate')+btn('accept','Done','gold')+'</div></footer>','edit')
}
function start(){
 const v=setup;
 mode=v.mode;slot={difficulty:v.difficulty,minutes:v.minutes,updated:Date.now(),g:null,s:null};pref().difficulty=v.difficulty;pref().minutes=v.minutes;
 if(mode!=='quick'){s=slot.s=League.create({...v,custom:v.edited?v.schedule.map(x=>x.id):[]});g=null;tab='Next up';save(true);hub()}
 else {s=null;newGame(byId(v.id),v.home)}
}
function newGame(t,h){
 g=slot.g=FB.create({teams:[s?s.team:MU,t],difficulty:slot.difficulty,minutes:slot.minutes,seed:seed(),home:h});save(true);tempo='normal';filter='';game()
}
function resume(m){
 mode=m;slot=data.slots[m];s=slot.s;g=slot.g;tempo='normal';filter='';tab='Next up';
 if(s&&(!g||g.phase==='final'))hub();else game()
}
function hub(scroll=true){
 const x=s.schedule[s.week],done=!x,hd=top(titles[mode]+' · '+s.year), tabs=['Next up','Schedule','Standings',...(mode==='dynasty'?['History']:[])];
 let body='';
 if(tab==='Next up'){
   if(!done){
    body=cap(x.label+(x.neutral?'':x.conference?' · '+s.conf:' · Nonconference'))+matchup(s.team,byId(x.id),x.neutral?'Neutral':x.home?'Home':'Away')+
     btn('kickoff',ic('play')+(g&&g.phase!=='final'?'Continue game':'Coach game'),'gold wide')+btn('simweek','Simulate game','plate wide')+
     (s.week?muted('Last game · '+gameResult(s.schedule[s.week-1])):'')
   } else {
    const h=s.history.at(-1);
    body='<div class="finish">'+px('dynasty')+'<h2>'+h.wins+'–'+h.losses+' • Season final</h2><p>'+h.summary+'</p></div>'+
     (mode==='dynasty'?cap('Signing day · '+(s.year+1))+muted('Choose a class to begin next season. Projected ratings include graduations. Current ratings are '+unit(s.team)+'.')+League.options(s).map(o=>btn('recruit:'+o.id,'<span><b>'+o.name+'</b><small>'+o.description+'</small><strong>'+unit(o)+'</strong></span>'+ic('next'),'plate plan')).join(''):btn('new:season','New Season','gold wide'))
   }
 }else if(tab==='Schedule'){
  body=s.schedule.map((x,i)=>'<div class="line sched '+(i===s.week?'mine':'')+'"><span>'+x.label+'</span><b>'+(x.neutral?'vs ':x.home?'vs ':'at ')+byId(x.id).name+(x.conference?' *':'')+'</b><strong>'+(x.score?(x.score[0]>x.score[1]?'W ':'L ')+x.score.join('–'):i===s.week?'Next':'—')+'</strong></div>').join('')+muted('* Conference opponent. Scores list Marshall first.')
 }else if(tab==='Standings'){
   body='<table><thead><tr><th>#</th><th>'+s.conf+'</th><th>League</th><th>Overall</th></tr></thead><tbody>'+League.standings(s).map((t,i)=>'<tr class="'+(t.id==='marshall'?'mine':'')+'"><td>'+(i+1)+'</td><td>'+byId(t.id).name+'</td><td>'+t.cw+'–'+t.cl+'</td><td>'+t.w+'–'+t.l+'</td></tr>').join('')+'</tbody></table>'+muted('Regular season only. Top two eligible teams advance. Minimum 6 league games.')+
    (s.leagueFinal?'<h3>Conference final</h3><p>'+byId(s.leagueFinal.a).name+' '+s.leagueFinal.score.join('–')+' '+byId(s.leagueFinal.b).name+'</p>':'')
 }else{
  body=cap('Completed seasons')+(s.history.length?'<h2>'+s.history.reduce((n,h)=>n+h.wins,0)+'–'+s.history.reduce((n,h)=>n+h.losses,0)+' career</h2>'+s.history.slice().reverse().map(h=>'<article><b>'+h.year+' · '+record(h)+'</b><p>'+h.summary+'</p>'+muted(h.conf+' · '+h.cw+'–'+h.cl+' in league'+(h.plan?' · '+h.plan:''))+'</article>').join(''):muted('Your coaching record will appear here after your first season.'))
 }
 setView('office',hd+'<section class="sheet"><div class="hubhead"><div>'+cap(s.conf+' · '+level(slot.difficulty))+'<h2>Marshall</h2></div><strong>'+record(s)+'</strong></div>'+seg('tab',tabs.map(t=>[t,t]),tab)+'<div class="hubbody">'+body+'</div></section>',scroll)
}
const unit=t=>'OFF '+t.off+' · DEF '+t.def+' · ST '+t.st, gameResult=x=>byId(x.id).name+' · '+(x.score[0]>x.score[1]?'W ':'L ')+x.score.join('–');
function kickOff(){const x=s.schedule[s.week];if(g&&g.phase!=='final')game();else newGame(byId(x.id),x.neutral?2:x.home?0:1)}

function quarter(b){return b.phase==='final'?'Final':b.q<=4?'Q'+b.q:'OT'+(b.q-4)}
const time=b=>b.q>4?'OT '+(b.q-4):Math.floor(b.clock/60)+':'+String(b.clock%60).padStart(2,'0');
const side=b=>b.spot===50?'Midfield':b.teams[b.spot<50?b.poss:1-b.poss].abbr+' '+Math.min(b.spot,100-b.spot);
const down=b=>b.phase==='kickoff'?'Kickoff':b.phase==='try'?'Point after':(['','1st','2nd','3rd','4th'][b.down]+' &amp; '+(b.spot+b.toGo===100?'Goal':b.toGo));
function score(){
 const team=(t,i)=>'<div class="team t'+i+'">'+px('helmet',t.color)+'<div class="teamid"><b>'+t.abbr+'</b><span class="dots" aria-label="'+g.timeouts[i]+' timeouts">'+[0,1,2].map(n=>'<i class="'+(n<g.timeouts[i]?'on':'')+'"></i>').join('')+'</span></div><strong>'+g.score[i]+'</strong></div>';
 return '<div class="score">'+team(g.teams[0],0)+'<div class="time"><b>'+quarter(g)+'</b>'+(g.phase==='final'||g.q>4?'':'<strong>'+time(g)+'</strong>')+'</div>'+team(g.teams[1],1)+'</div>'
}
const callsTitle=()=>g.phase==='kickoff'?g.poss?'Receive kick':'Kick off':g.phase==='try'?g.poss?g.intent==='pat'?'Block extra point':'Stop two points':'Point after':g.intent==='fg'?'Block field goal':g.intent==='punt'?'Return punt':g.poss?'Defense':'Offense';
const lines={dive:'M24 26V16L28 12V3',sweep:'M24 26H13L4 20V6',option:'M24 26L39 19L43 6M24 26L22 5',slants:'M4 20V13L18 3M32 20V13L46 3',flood:'M8 20V8L3 3M23 20L6 12M44 20V6H25',post:'M7 20V11L26 2M42 20V4',screen:'M24 26L39 23L44 14V6',pa:'M7 20L14 11H32L39 3M23 26L16 24',twoPass:'M34 20L45 6',twoRun:'M24 26V3',base:'M4 7L10 14M44 7L38 14M19 11V22M29 11V22',stack:'M13 5L23 24M35 5L27 24M24 5V17',edge:'M14 5L4 13L9 23M34 5L44 13L39 23',man:'M4 8L24 24M44 8L24 24M23 4V16',zone:'M4 14Q10 -3 22 14M26 14Q37 -3 45 14',deep:'M2 12Q8 -4 14 12M18 12Q24 -4 30 12M34 12Q40 -4 46 12',fg:'M13 3V12H35V3M24 12V25',pat:'M13 3V12H35V3M24 12V25',kneel:'M24 15V26H16',spike:'M24 15V26L20 22M24 26L28 22',onside:'M24 23L39 15L44 18',return:'M24 27L16 19L27 3',hands:'M10 10L16 20H32L38 10',block:'M8 6L24 24L40 6',safe:'M24 26V6'};
function diagram(c){
 const def=c.kind==='defense',path=lines[c.id]||'M5 24Q22 -10 44 11';
 const f=(def?[7,14,20,27,34,41]:[5,14,19,24,29,34,43]).map(x=>def?'<path d="M'+(x-1.5)+' 17l3 3m-3 0l3-3" stroke="#c6e7ff" stroke-width="1.6"/>':'<circle cx="'+x+'" cy="20" r="1.7" fill="#bee5ff"/>').join('');
 return '<svg class="diagram" viewBox="0 0 48 30" aria-hidden="true"><path stroke="#7194a6" stroke-dasharray="2 2" d="M0 15H48"/>'+f+'<path d="'+path+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.4" stroke="'+(def?'#70ebff':c.kind==='run'?'#66f1a1':'#ffda58')+'" fill="none"/></svg>'
}
const slim=()=>matchMedia('(max-width:580px),(max-width:760px) and (orientation:portrait),(max-height:550px)').matches;
const cat=c=>c.kind==='kick'?'Kicks':c.kind==='clock'?'Clock':slim()?c.kind==='run'?'Run':'Pass':'Run & pass';
function book(){
 const calls=FB.calls(g),pick=calls.find(c=>c.id===FB.suggest(g))||calls[0],isOff=!g.poss&&g.phase==='scrimmage',groups=[...new Set(calls.map(cat))];
 if(!filter||!groups.includes(filter))filter=cat(pick);
 const plays=isOff?calls.filter(c=>cat(c)===filter):calls;
 const suggest=pref().assist&&calls.length>1;
 const reason=pick.hint;
 const choice=c=>btn('call:'+c.id,diagram(c)+'<span>'+c.label+(c.id==='fg'?'<small>'+Math.round(FB.fgChance(g)*100)+'% chance</small>':'')+'</span>','call '+(suggest&&pick.id===c.id?'pick':''),'title="'+c.hint+'"');
 const extra=FB.runoff(g,tempo);
 return '<div class="bookhead"><h2>'+callsTitle()+'</h2>'+btn('plays',ic('info')+'Plays','tiny')+'</div>'+
 (suggest?btn('call:'+pick.id,ic('star')+'<span><b>'+pick.label+'</b><small>'+reason+'</small></span>'+ic('play'),'suggest'):'')+
 (isOff&&groups.length>1?seg('filter',groups.map(c=>[c,c]),filter):'')+
 '<div class="calls">'+plays.map(choice).join('')+'</div>'+
 (g.phase==='scrimmage'&&!g.ot?'<div class="timing">'+(g.poss?'':seg('tempo',[['hurry','Hurry'],['normal','Normal'],['chew','Drain']],tempo))+'<div class="clockrow">'+btn('timeout','Timeout · '+g.timeouts[0],'tiny',!extra||!g.timeouts[0]?'disabled':'')+'<span class="'+(extra>=g.clock?'danger':'')+'">'+(extra?extra>=g.clock?'Clock will expire':extra+'s before snap':'Clock stopped')+'</span></div></div>':'')
}
function linescore(){
 let previous=[0,0],qs=[[],[]];
 for(const e of g.log){
   e.score.forEach((n,i)=>{const q=Math.min(4,e.q-1);qs[i][q]=(qs[i][q]||0)+n-previous[i]});
   previous=e.score
 }
 const labels=['1','2','3','4',...(g.q>4?['OT']:[])];
 return '<table class="quarters"><thead><tr><th>Team</th>'+labels.map(k=>'<th>'+k+'</th>').join('')+'<th>Total</th></tr></thead><tbody>'+g.teams.map((team,i)=>'<tr><td>'+team.abbr+'</td>'+labels.map((k,j)=>'<td>'+(j>=g.q?'—':qs[i][j]||0)+'</td>').join('')+'<td><b>'+g.score[i]+'</b></td></tr>').join('')+'</tbody></table>'
}
function lastEvent(e){
 if(!e)return '<b>Welcome, Coach</b><span>Choose a play. Tap Plays for help with each call.</span>';
 return '<b>'+e.headline+'</b><span>'+e.text+'</span>'
}
function game(scroll=true){
 stop();if(g.phase==='final')return finalScore();
 const e=g.log.at(-1);
 const html=top((s?s.schedule[s.week].label:'Quick Play')+' · '+level(g.difficulty),s?'hub':'home')+
 '<div class="broadcast"><div class="left">'+score()+
 '<div class="bug"><b>'+down(g)+'</b><span>'+side(g)+'</span><strong>'+(g.poss?'◂ '+g.teams[1].abbr:'MU ▸')+'</strong></div>'+
 '<div class="field"><canvas id="pitch" width="640" height="320" role="img" aria-label="Football field. Marshall plays toward the right."></canvas><div id="live"></div></div>'+
 '<div class="result" aria-live="polite">'+lastEvent(e)+'</div>'+
 '<div class="controls">'+btn('replay',ic('replay')+'Replay','tiny',e?'':'disabled')+btn('cycle',ic('clock')+speeds[pref().speed],'tiny')+btn('stats',ic('stats')+'Stats','tiny')+btn('sim',ic('skip')+'Sim','tiny')+'</div>'+
 '</div><div class="playbook">'+book()+'</div></div>';
 setView('game',html,scroll);Field.draw($('pitch'),g)
}
function stop(){if(anim)cancelAnimationFrame(anim);anim=0}
function advance(id){
 const e=FB.step(g,id,tempo);if(!e)return;
 if(g.phase==='final'&&s)League.record(s,g.score);
 if(e.poss!==g.poss||e.q!==g.q)tempo='normal';
 filter='';save(true);return e
}
function act(id,confirmed=false){
 const delay=FB.runoff(g,tempo);
 if(!confirmed&&id!=='spike'&&delay>0&&delay>=g.clock)return ask('Let the clock expire?',muted('This pace will use the rest of the period before the snap. Cancel to change tempo or use a timeout if available.'),'Run it out',()=>act(id,true));
 const e=advance(id);if(e)animate(e,false)
}
function animate(e,replay){
 const duration=(replay&&pref().speed===0?rates[2]:rates[pref().speed])*(Math.abs(e.yards)>30?1.22:1);
 if(slim())window.scrollTo(0,0);
 if(!duration||e.outcome==='clock')return finishPlay(replay);
 const pitch=$('pitch');$('live').innerHTML=btn('skip',(replay?'Replay':'Live')+' · Skip '+ic('skip'),'tiny');
 root.classList.add('animating');root.querySelectorAll('button:not([data-do="skip"])').forEach(el=>el.disabled=true);
 const result=root.querySelector('.result');if(result)result.innerHTML='<b>'+e.offense+'</b><span>vs '+e.defense+'</span>';
 let start;
 const frame=now=>{
  if(start===undefined)start=now;
  const t=Math.min(1,(now-start)/duration);Field.draw(pitch,g,e,t);
  if(t<1)anim=requestAnimationFrame(frame);else finishPlay(replay)
 };
 anim=requestAnimationFrame(frame)
}
function finishPlay(replay=false){
 stop();let e=g.log.at(-1);if(!replay)sfx(e.td||e.outcome==='good'?'cheer':'tackle');
 game(false)
}
function simulate(full){
 let n=0;const who=g.poss,prev=tempo;tempo='normal';
 while(g.phase!=='final'&&n++<500){
   if(g.running&&g.q===4&&g.clock<=25&&g.score[0]<=g.score[1]&&g.timeouts[0])FB.timeout(g);
   tempo=(g.q===2||g.q===4)&&g.clock<45?'hurry':'normal';
   const e=FB.step(g,FB.suggest(g),tempo);
   if(!e||!full&&(g.poss!==who||e.td||e.safety||e.kind==='fg'||e.kind==='punt'||g.phase==='kickoff'))break
 }
 if(g.phase==='final'&&s)League.record(s,g.score);
 tempo=g.poss===who?prev:'normal';filter='';save(true);game();toast(n+' plays simulated')
}
function drives(){
 const series=[];let d=null;
 for(const e of g.log){
   if(e.phase!=='scrimmage'){d=null;continue}
   if(!d||d.poss!==e.poss||d.q!==e.q&&(e.q===3||e.q>4)){
     d={poss:e.poss,q:e.q,plays:[],start:e.spot,net:0,caption:'In progress'};series.push(d)
   }
   d.q=e.q;
   if(e.outcome!=='clock'&&!['fg','punt'].includes(e.kind)){
     const gain=e.outcome==='interception'?0:e.yards;
     d.plays.push({spot:e.spot,gain});d.net+=gain
   }
   const result=e.kind==='fg'?e.headline:e.kind==='punt'?(e.td?'Punt return TD':'Punt'):e.td||e.safety||['interception','fumble'].includes(e.outcome)?e.headline:e.down===4&&e.yards<e.toGo&&e.outcome!=='clock'?'Turnover on downs':null;
   if(result){d.caption=result;d=null}
   else if(e.q===2&&e.text.includes('Halftime.')){d.caption='Halftime';d=null}
 }
 for(const [i,x] of series.entries())if(x.caption==='In progress'&&(i+1<series.length||g.phase==='final'||g.q!==x.q&&(g.q===3||g.q>4)))x.caption=x.q===2?'Halftime':'End of period';
 return series
}
function driveView(){
 const all=drives();
 if(!all.length)return muted('Your drive chart will appear after a play from scrimmage.');
 const shown=all.at(-1),p=shown.poss,pos=x=>p?330-3*x:30+3*x;
 const diagram=d=>{
  const n=d.plays.length,inc=70/Math.max(1,n);
  let out='<svg class="drive" viewBox="0 0 360 105" aria-hidden="true"><rect width="360" height="105" fill="#177448"/><path stroke="#ffffff80" stroke-width="1" d="M30 0V105M330 0V105"/>';
  for(let i=1;i<10;i++){
    const x=30+i*30;
    out+='<path d="M'+x+' 0V105" stroke="#ffffff65" stroke-width="1"/><text x="'+x+'" y="12" fill="#fff" text-anchor="middle" font-size="10">'+Math.min(i*10,100-i*10)+'</text>';
  }
  for(let i=0;i<2;i++)out+='<rect x="'+(i?331:0)+'" width="29" height="105" fill="'+g.teams[i].color+'"/><text fill="#fff" stroke="#061528" stroke-width="3" paint-order="stroke" font-size="15" font-weight="900" letter-spacing="2" text-anchor="middle" transform="translate('+(i?340:20)+' 53) rotate('+(i?90:-90)+')">'+g.teams[i].abbr+'</text>';
  for(const [i,a] of d.plays.entries()){
    const y=91-i*inc,x=pos(a.spot),end=pos(a.spot+a.gain);
    if(i)out+='<path d="M'+x+' '+y+'v'+inc+'" stroke="white" stroke-width="2"/>';
    out+='<path d="M'+x+' '+y+'H'+end+'" stroke="'+(a.gain<0?'#ff977c':'#fff696')+'" stroke-linecap="round" stroke-width="5"/><circle cx="'+x+'" cy="'+y+'" r="2.2" fill="#fff"/>'
  }
  return out+'<circle cx="'+pos(d.start)+'" cy="91" r="4" fill="white" stroke="#091628" stroke-width="1.5"/><circle cx="'+pos(d.start+d.net)+'" cy="'+(91-Math.max(0,n-1)*inc)+'" r="4.5" stroke="#091628" stroke-width="1.5" fill="#ffc520"/></svg>'
 };
 const title=d=>g.teams[d.poss].abbr+' · '+d.plays.length+(d.plays.length===1?' play':' plays')+' · '+d.net+' yd';
 return '<div class="drivehead"><b>'+title(shown)+'</b><strong>'+shown.caption+'</strong></div>'+diagram(shown)+
 '<small class="legend">White starts the drive. Gold marks the end. Red shows lost yards.</small>'+
 (all.length>1?'<details><summary>Earlier drives ('+(all.length-1)+')</summary>'+all.slice(0,-1).reverse().map(d=>'<div class="line"><b>'+title(d)+'</b><span>'+d.caption+'</span></div>').join('')+'</details>':'')
}
function statsTable(){
 const val=(x,k)=>Array.isArray(k)?x[k[0]]+'/'+x[k[1]]:x[k];
 return driveView()+linescore()+'<table><thead><tr><th>Team stats</th><th>MU</th><th>'+g.teams[1].abbr+'</th></tr></thead><tbody>'+
 [['Total yards','yards'],['Pass yards','pass'],['Rush yards','rush'],['Passes',['comp','att']],['Plays','plays'],['First downs','first'],['3rd downs',['third','thirdAtt']],['Turnovers','turnovers'],['Sacks made','sacks'],['Field goals',['fg','fgAtt']]].map(([label,k])=>'<tr><td>'+label+'</td>'+g.stats.map(x=>'<td>'+val(x,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function stats(log=false){
 dialog('Game report',seq('report',['Box score','Play log'],+log)+(log?(g.log.length?g.log.slice().reverse().map(e=>'<article>'+cap(quarter(e)+' '+(e.q<=4?time(e):'')+' · '+g.teams[e.poss].abbr+' · '+e.score.join('–'))+'<b>'+e.offense+' vs '+e.defense+'</b><p>'+e.headline+' · '+e.text+'</p></article>').join(''):muted('No plays yet.')):statsTable()))
}
function finalScore(){
 const win=g.score[0]>g.score[1],e=g.log.at(-1);
 setView('final',top('Final · '+(g.q>4?'OT '+(g.q-4):titles[mode]),s?'hub':'home')+'<section class="sheet"><div class="endhero">'+px(win?'dynasty':'helmet',g.teams[1].color)+'<h2>'+(win?'Marshall wins!':g.teams[1].name+' wins')+'</h2></div>'+score()+'<div class="result">'+lastEvent(e)+'</div>'+
 '<div class="row buttons">'+btn('report:1',ic('stats')+'Play log','plate')+btn(s?'hub':'rematch',s?'Season hub':'Rematch','gold')+'</div>'+statsTable()+'</section>')
}
function redraw(){if(page==='game')game(false);else if(page==='office')hub(false);else if(page==='home')home()}


document.addEventListener('change',ev=>{
 const el=ev.target;
 if(el.id==='conf'){setup.conf=el.value;resetSchedule();setupView(false)}
 if(el.dataset.op!==undefined){
  const i=+el.dataset.op;
  if(i<0){setup.id=el.value;setupView(false);return}
  const a=setup.schedule,other=a.find(x=>x.id===el.value),y=modal.querySelector('.mbody').scrollTop;
  if(other)other.id=a[i].id;a[i].id=el.value;setup.edited=true;schedule();modal.querySelector('.mbody').scrollTop=y
 }
});
document.addEventListener('click',ev=>{
 if(ev.target.id==='pitch'&&anim){finishPlay();return}
 const button=ev.target.closest('button[data-do]');if(!button||button.disabled)return;
 const [a,x]=button.dataset.do.split(':');
 if(anim&&a!=='skip')return;
 if(a!=='skip')sfx('click');
 switch(a){
  case 'close':close();break;
  case 'yes':close();confirmFn?.();break;
  case 'home':close();home();break;
  case 'choose':choose(x);break;
  case 'new':close();configure(x);break;
  case 'resume':close();resume(x);break;
  case 'guide':guideTab=page==='game'?1:0;guide();break;
  case 'guideTab':guideTab=+x;guide();break;
  case 'saves':saves();break;
  case 'export':backup();break;
  case 'import':$('import').click();break;
  case 'settings':settings();break;
  case 'audio':case 'sound':pref().sound=a==='sound'?!pref().sound:!!+x;save();if(pref().sound)sfx('cheer');redraw();if(a==='audio')settings();break;
  case 'speed':case 'cycle':pref().speed=a==='speed'?+x:(pref().speed+1)%4;save();redraw();if(a==='speed')settings();break;
  case 'assist':pref().assist=!!+x;save();redraw();settings();break;
  case 'tier':slot.difficulty=+x;if(g)g.difficulty=+x;save(true);redraw();settings();break;
  case 'difficulty':setup.difficulty=+x;setupView(false);break;
  case 'length':setup.minutes=+x;setupView(false);break;
  case 'venue':setup.home=+x;setupView(false);break;
  case 'schedule':schedule();break;
  case 'shuffle':setup.seed=seed();resetSchedule();schedule();break;
  case 'accept':close();setupView(false);break;
  case 'start':if(data.slots[setup.mode])ask('Replace '+titles[setup.mode]+'?',muted('You’ll replace '+details(data.slots[setup.mode])+'. Your other two modes are safe.'),'Start new',start);else start();break;
  case 'tab':tab=x;hub(false);break;
  case 'hub':tab='Next up';hub();break;
  case 'kickoff':kickOff();break;
  case 'recruit':{
   const o=League.options(s).find(t=>t.id===x);
   ask('Sign this class?',muted(o.name+' · '+unit(o)+'. Your '+(s.year+1)+' schedule will be generated in the '+s.conf+'.'),'Start '+(s.year+1),()=>{g=slot.g=null;League.advance(s,x);save(true);hub()});break
  }
  case 'call':close();act(x);break;
  case 'skip':finishPlay();break;
  case 'replay':animate(g.log.at(-1),true);break;
  case 'filter':filter=x;game(false);break;
  case 'tempo':tempo=x;game(false);break;
  case 'timeout':if(FB.timeout(g)){save(true);game(false);toast('Marshall timeout. Clock stopped.')};break;
  case 'stats':stats();break;
  case 'report':stats(!!+x);break;
  case 'plays':dialog('Playbook',muted('Tap a play here to call it now.')+FB.calls(g).map(c=>btn('call:'+c.id,diagram(c)+'<span><b>'+c.label+'</b><small>'+c.hint+'</small></span>','plate explain')).join(''));break;
  case 'sim':dialog('Simulate',muted('Your coordinator will call the plays. Results count and save immediately.')+btn('drive','Next possession change','plate wide')+btn('simend','Finish this game','gold wide'));break;
  case 'drive':close();simulate(false);break;
  case 'simweek':case 'simend':ask('Simulate to the final?',muted('All remaining plays will use the suggested calls. The final score will count.'),'Simulate',()=>{if(a==='simweek')kickOff();simulate(true)});break;
  case 'rematch':newGame(g.teams[1],g.home);break
 }
});
modal.addEventListener('close',()=>{if(page==='setup')setupView(false)});
window.addEventListener('orientationchange',()=>{if(page==='game'&&!anim&&!modal.open)requestAnimationFrame(()=>{if(page==='game'&&!anim)game(false)})});
load();home();
})();

