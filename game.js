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
 if(which==='whistle'){
   const tone=ctx.createOscillator(),env=ctx.createGain(),now=ctx.currentTime;
   tone.frequency.setValueAtTime(2180,now);tone.frequency.linearRampToValueAtTime(2590,now+.06);
   tone.frequency.linearRampToValueAtTime(2310,now+.23);
   env.gain.setValueAtTime(.001,now);env.gain.linearRampToValueAtTime(.034,now+.02);
   env.gain.exponentialRampToValueAtTime(.001,now+.25);
   tone.connect(env);env.connect(ctx.destination);tone.start();tone.stop(now+.27);return
 }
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
 modal.className=style;modal.innerHTML='<div class="mhead"><h2 id="modalTitle">'+title+'</h2>'+(style==='ruling'?'':iconBtn('close','close','Close'))+'</div><div class="mbody">'+body+'</div>';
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
 dialog('Saved games',summary(data)+'<p>One slot per mode. Progress saves after every snap in this browser. Clearing site data or changing browser, phone or home-screen app can leave your saves behind.</p><p>Save a backup file before switching devices, then restore that file on the new device.</p><div class="row buttons">'+btn('export','Save backup','gold')+btn('import','Restore file','plate')+'</div>'+muted((storageIssue||'Autosave is on.')+' · Herd Sideline 1.2.0'))
}
const seg=(a,items,val,cls='')=>'<div class="seg '+cls+'">'+items.map(([x,t])=>btn(a+':'+x,t,''+(val===x?'sel':''),'aria-pressed="'+(val===x)+'"')).join('')+'</div>';
const seq=(a,items,val)=>seg(a,items.map((x,i)=>[i,x]),val);
const difficulty=['More room for mistakes. Good for your first game.','Balanced opponents. Play to your strengths.','Tougher matchups. Mix up your play calls.','Elite opponents punish predictable calls.'];
function settings(){
 dialog('Settings',cap('Play animation')+seq('speed',speeds,pref().speed)+muted('Instant skips the action. Replay still shows the last snap.')+
 cap('Suggested play')+seg('assist',[[1,'Show suggestion'],[0,'Hide']],+pref().assist)+
 cap('Penalty decisions')+seg('flags',[[0,'Coach decides'],[1,'Automatic']],+!!pref().autoFlags)+
 muted('Choose whether to accept live fouls by the other team.')+
 cap('Stadium effects')+seg('audio',[[1,'On'],[0,'Off']],+pref().sound)+
 (slot&&(!g||g.phase!=='final'||s)?cap('Difficulty · current save')+seq('tier',tiers,slot.difficulty)+muted(difficulty[slot.difficulty]):'')+
 '<div class="row buttons">'+btn('saves',ic('save')+'Saved games','plate')+btn('close','Done','gold')+'</div>'+muted('Herd Sideline 1.2.0 · Original, unofficial fan game. School names identify matchups. All ratings, players and schedules are fictional.'))
}
function guide(){
 let sections=[
 '<h3>Take the headset</h3><ol><li>Start <b>Quick Play</b>. Pick West Virginia, Rookie and 2-minute quarters to learn against a rival.</li><li>Tap a play to run it. Look for the gold star if you want a suggestion. There’s no timer while you think.</li><li>Marshall moves <b>right</b> on offense. The arrow marks the ball carrier. The blue line is the snap. Reach the yellow line in four downs for another set of downs.</li><li>Watch the result, then call the next play. Tap the field to skip a play in motion. Use Replay to see it again. Tap the speed button next to Replay to cycle through Fast, Normal, Slow and Instant.</li></ol><h3>Win the game</h3><p>Touchdown 6, extra kick 1 or conversion 2, field goal 3, safety 2. Lead after four quarters to win. You also call the defense and special teams.</p>',
 '<h3>Make the call</h3><p><b>3rd &amp; 4</b> means third down with four yards to go. Tap the gold suggestion to run it immediately, or browse the tabs. <b>Plays</b> explains the routes and tradeoffs. Tapping a play there also starts the snap.</p><h3>With the ball</h3><p><b>Run</b> inside with Power O for tough yards or outside with Jet sweep against a crowded middle. Try QB sneak when you need just one yard. On long downs, HB draw can catch a defense backing up.</p><p><b>Pass</b> short with Mesh against man coverage or RB screen against a blitz. Try Smash against two deep safeties. Four verts sends four receivers deep but needs time. Mix up your calls as the computer learns your habits.</p><h3>On defense</h3><p><b>Front</b> controls the run. Try Balanced 4-3 to start or QB spy against Read option. <b>Blitz</b> sends extra pressure but can leave a receiver open. <b>Man</b> assigns defenders to receivers. Press man disrupts quick throws. <b>Zone</b> guards areas. Cover 2 challenges short routes and Quarters protects deep.</p><h3>Read and adjust</h3><p>Tap <b>Adjust</b> to scout up to eight of their latest plays on that side of the ball. Six passes in eight snaps? Consider Nickel match. The counts show past calls, so check the current down and distance too.</p><p>Choose <b>Protect</b> to lower turnover risk or <b>Attack</b> to chase bigger gains. On defense, <b>Wrap up</b> limits big plays and <b>Strip ball</b> risks extra yards for a takeaway. The adjustment applies to one regular snap, even if you take the gold suggestion. It then resets. To cancel before the snap, tap the green button and pick Standard.</p><p><b>Stats</b> shows drives and the Play log with both calls and your adjustments. <b>Sim</b> hands a possession or the rest of the game to your coordinator. Results count.</p>',
 '<h3>Fourth down</h3><p>Open <b>Kicks</b> when available. Check the field goal distance and estimated chance of scoring three. Punt from deep in your own territory. Choose <b>Coffin punt</b> near midfield to pin them close to their goal or <b>Hang punt</b> for extra coverage time.</p><p>On fourth down you can also run or pass for the first down. With a short distance to go, try <b>Fake punt run</b> or <b>Fake FG pass</b> when that kick is available. Fall short and they get the ball. The computer can fake a kick too. On defense, <b>Safe return</b> watches for a fake punt and <b>Safe rush</b> guards a fake field goal. An All-out block leaves you exposed.</p><h3>Kickoffs and returns</h3><p>Kick deep for field position. Sky kick limits returns, Corner kick aims for the sideline and Squib kick can burn time. Try an onside kick when you need the ball back. Use <b>Hands team</b> if you expect one.</p><p>Set return looks for open space. Middle return takes the direct lane, Wall return seals a sideline and Reverse return risks lost yards for a breakaway.</p><h3>After a touchdown</h3><p>Kick for one or try for two. Choose Power inside, Option outside, Fade to the corner or Bootleg to the tight end. Your opponent can also go for two, so choose a defense that fits the matchup.</p><h3>Clock and overtime</h3><p>Choose Hurry to conserve time or Drain to protect a lead. When the clock is running, a timeout cancels the time shown before the snap. Each half starts with three timeouts per side. Hurry, Normal and Drain use 2, 11 and 24 seconds before the snap when the clock is running. A spike stops the clock at the cost of a down. Kneel to finish with the lead.</p><p>Tied after four? Each side starts at the 25. In the second overtime, touchdowns require a two-point try. From the third, trade two-point attempts.</p>',
 '<h3>Three separate saves</h3><p><b>Quick Play</b> is one matchup. <b>Season</b> runs through a 12-game schedule and any postseason games. <b>Dynasty</b> keeps going. Pick a recruiting plan each winter and track your record in History.</p><h3>Conference race</h3><p>Pick your league, then keep or edit the schedule. Play at least six conference games to qualify for the top-two title game. Standings use league winning percentage, then league wins, overall wins and scoring margin.</p><p>Six wins earn a bowl. A league champion with 10 wins, or any team with 11 regular-season wins, can reach the four-team playoff. These are simplified game rules.</p><h3>Keep your progress</h3><p>Go home at any time and select your mode to resume. In Settings, change speed, sound, suggestions or difficulty. Rookie favors Marshall. Starter gives you a close game against a similar team. All-Star and Legend reward variety as opponents get better at reading your tendencies. Use Saved games to transfer or back up all three slots. Saves stay on this device and browser.</p>'
 ];
 sections.push('<h3>When the flag flies</h3><p>Watch the white hat signal the foul. If your opponent fouls during a play, compare both outcomes. <b>Accept</b> enforces the penalty. <b>Decline</b> keeps the play, including scores and takeaways. The gold badge marks the suggested choice. The other sideline decides on your fouls.</p><p><b>Settings → Penalty decisions</b> lets your coordinator handle the calls. Sim always does this. Your choice is saved if you leave mid-decision. View the referee’s report under <b>Stats → Flags</b>.</p><h3>Before the snap</h3><p>False start and delay of game cost five yards. Offside with contact gives the offense five. The whistle kills the play and the crew enforces the foul automatically. Delay is a simulated huddle mistake. Take as long as you like to pick a play.</p><h3>During the play</h3><p><b>5 yards</b> · Offside, illegal shift, illegal motion or running into the kicker. Repeat the down unless the ball reaches the line to gain.</p><p><b>10 yards</b> · Offensive holding at the line or offensive pass interference. Defensive holding gives 10 and a first down.</p><p><b>Pass interference on defense</b> · First down at the foul, up to 15 yards, with special placement near the goal line.</p><p><b>15 yards and a first down</b> · Roughing the passer or kicker, or pulling the facemask. A retained gain can count before the extra yards.</p><h3>Coach for discipline</h3><p>Hurry risks mistakes. Protect reduces blocking and motion fouls. Tight man coverage risks contact. Wrap up reduces facemasks. All-out blocks put the kicker at risk.</p><p>Most penalties shorten to half the distance near the goal. Yardage uses whole yards. An accepted live foul at 0:00 in the second or fourth quarter gives an untimed down.</p><p>This condensed rule set covers one flag per scrimmage down, including punts and field goals. Kickoffs, tries, spikes and kneels stay flag-free. No replay challenges, ejections or ten-second runoffs.</p>');
 dialog('Coach’s guide',seq('guideTab',['Basics','Playbook','Kicks & time','Modes','Flags'],guideTab)+sections[guideTab]+btn(guideTab===4?'close':'guideTab:'+(guideTab+1),guideTab===4?'Got it':'Next chapter '+ic('next'),'gold wide'))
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
 g=slot.g=FB.create({teams:[s?s.team:MU,t],difficulty:slot.difficulty,minutes:slot.minutes,seed:seed(),home:h});save(true);tempo='normal';resetPlan();game()
}
function resume(m){
 mode=m;slot=data.slots[m];s=slot.s;g=slot.g;tempo='normal';resetPlan();tab='Next up';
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
const callsTitle=()=>g.phase==='kickoff'?g.poss?'Receive kick':'Kick off':g.phase==='try'?g.poss?g.intent==='pat'?'PAT defense':'Stop two points':'Point after':g.intent==='fg'?'FG defense':g.intent==='punt'?'Punt defense':g.poss?'Defense':'Offense';
const lines={dive:'M24 26V16L28 12V3',sweep:'M24 26H13L4 20V6',option:'M24 26L39 19L43 6M24 26L22 5',slants:'M4 20V13L18 3M32 20V13L46 3',flood:'M8 20V8L3 3M23 20L6 12M44 20V6H25',post:'M7 20V11L26 2M42 20V4',screen:'M24 26L39 23L44 14V6',pa:'M7 20L14 11H32L39 3M23 26L16 24',twoPass:'M34 20L45 6',twoRun:'M24 26V3',base:'M4 7L10 14M44 7L38 14M19 11V22M29 11V22',stack:'M13 5L23 24M35 5L27 24M24 5V17',edge:'M14 5L4 13L9 23M34 5L44 13L39 23',man:'M4 8L24 24M44 8L24 24M23 4V16',zone:'M4 14Q10 -3 22 14M26 14Q37 -3 45 14',deep:'M2 12Q8 -4 14 12M18 12Q24 -4 30 12M34 12Q40 -4 46 12',fg:'M13 3V12H35V3M24 12V25',pat:'M13 3V12H35V3M24 12V25',kneel:'M24 15V26H16',spike:'M24 15V26L20 22M24 26L28 22',onside:'M24 23L39 15L44 18',return:'M24 27L16 19L27 3',hands:'M10 10L16 20H32L38 10',block:'M8 6L24 24L40 6',safe:'M24 26V6'};
// Miniature play cards use the same route and coverage colors on every screen.
Object.assign(lines,{
 power:'M23 27V20L32 13V3M17 20Q20 12 29 11',
 counter:'M23 27L29 23L15 14V3',
 draw:'M23 23V27L28 27L24 18V5',
 sneak:'M24 23V10M20 14L24 9L28 14',
 toss:'M23 26L7 23L3 17V5',
 trap:'M25 27L18 16L23 4M34 20L18 13',
 stretch:'M24 26L42 16L45 5',
 mesh:'M6 20V12L36 8M42 20V10L12 16',
 hitch:'M6 20V5L11 9M28 20L43 12',
 seam:'M30 20L26 12V2M9 20V11L3 6',
 verts:'M5 20V3M17 20L15 3M31 20L33 3M43 20V3',
 wheel:'M23 26Q43 26 43 15V3M38 19L23 4',
 corner:'M6 20V10L12 14M16 20V11L4 2',
 boot:'M23 25Q37 28 41 18M30 20L27 11L43 6',
 bubble:'M33 19Q35 28 44 24L45 16',
 dig:'M41 20V9H15M30 20L26 3',
 go:'M5 20L20 3M42 20L28 3M24 25V4',
 spy:'M24 5V13M16 11Q24 20 32 11',
 crash:'M5 12H43M13 12V20M24 12V20M35 12V20',
 fire:'M8 7L14 24M40 7L34 24M16 11Q24 1 32 11',
 press:'M5 14V22M14 14V22M34 14V22M43 14V22',
 robber:'M5 8L12 19M43 8L36 19M24 4V12L17 15',
 quarters:'M2 12Q7 -2 12 12M13 12Q18 -2 23 12M25 12Q30 -2 35 12M36 12Q41 -2 46 12',
 prevent:'M2 6Q8 0 14 6M17 6Q24 0 31 6M34 6Q40 0 46 6M10 12H38',
 nickel:'M4 5L7 16M43 6L41 16M14 13Q24 1 34 13',
 bracket:'M3 8L10 19L20 7M34 7L42 17',
 overload:'M4 7L9 20L21 25M11 4L16 19L23 22M19 8V15',
 kick:'M24 26V3M20 7L24 3L28 7',
 sky:'M7 25Q21 -9 37 15L37 10',
 squib:'M6 24L14 16L20 19L31 11L35 14L43 8',
 cornerKick:'M24 26Q34 8 45 3H39',
 punt:'M24 27Q13 8 32 3L29 8',
 coffin:'M23 27Q17 10 3 6L6 11',
 hang:'M5 25Q22 -17 42 22L37 19',
 fakeRun:'M24 27L39 20L41 11L37 4',
 fakePass:'M23 27L28 24M10 20L14 9L30 6M31 20L43 10',
 wall:'M24 27L36 15V3M28 15V4M20 15V4',
 reverse:'M20 26L37 21L5 14V4',
 middle:'M24 26V3M20 10L15 5M28 10L33 5',
 contain:'M8 4L4 16L11 21M40 4L44 16L37 21',
 sellout:'M5 6L23 24M16 6L23 24M43 6L25 24M32 6L25 24',
 twoBoot:'M24 27L40 23L43 17M29 20L37 8H45',
 twoOption:'M24 26L16 16L5 13V6M16 16V4'
});
function diagram(c){
 const d=c.kind==='defense'||['block','contain','sellout'].includes(c.id);
 const color=d?'#70ebff':c.kind==='run'?'#66f1a1':c.id.startsWith('fake')?'#ff9f6b':'#ffda58';
 const markers=(d?[5,12,20,28,36,43]:[5,14,19,24,29,34,43]).map(x=>d?'<path d="M'+(x-1.5)+' 14l3 3m-3 0l3-3" stroke="#c6e7ff" stroke-width="1.6"/>':'<circle cx="'+x+'" cy="20" r="1.7" fill="#bee5ff"/>').join('');
 return '<svg class="diagram" viewBox="0 0 48 30" aria-hidden="true"><path stroke="#7194a6" stroke-dasharray="2 2" d="M0 15H48"/>'+markers+'<path d="'+lines[c.id]+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2" stroke="'+color+'" fill="none"/></svg>'
}
const slim=()=>matchMedia('(max-width:580px),(max-width:760px) and (orientation:portrait),(max-height:550px)').matches;
// Sort the legal calls for this snap into small groups on any screen.
const families=[
 ['Run',[
   ['Inside',['dive','power','counter','trap','draw','sneak']],
   ['Outside',['sweep','option','stretch','toss']]]],
 ['Pass',[
   ['Quick',['slants','screen','mesh','hitch','bubble']],
   ['Medium',['flood','pa','corner','dig','boot']],
   ['Deep',['post','seam','verts','wheel','go']]]],
 ['Kicks',[['Kicks',['fg','punt','coffin','hang','fakeRun','fakePass']]]],
 ['Clock',[['Clock',['kneel','spike']]]],
 ['Front',[['Front',['base','edge','spy','crash']]]],
 ['Blitz',[['Blitz',['stack','man','fire','overload']]]],
 ['Man',[['Man',['press','robber','nickel','bracket']]]],
 ['Zone',[['Zone',['zone','deep','quarters','prevent']]]]
];
const defGroup=new Map(families.slice(4).flatMap(([name,pages])=>pages[0][1].map(k=>[k,name])));
const cues={
 base:['Standard','Play the call as drawn.'],
 protect:['Protect','Protect the QB and secure the ball. Fewer big plays, fewer mistakes.'],
 attack:['Attack','Push for extra yards. More chances for a big gain, with more risk of a sack or turnover.'],
 wrap:['Wrap up','Make the tackle first. Limit big gains at the cost of fewer takeaways.'],
 strip:['Strip ball','Go for a takeaway. A missed tackle can give up extra yards.']
};
const adjName=e=>e.adjust?' · '+cues[e.adjust][0]:'';
let adjustment='base',section='';
function resetPlan(){adjustment='base';section='';filter=''}
function menuState(){
 const calls=FB.calls(g),rec=FB.suggest(g),pick=calls.find(c=>c.id===rec)||calls[0];
 const cards=new Map(calls.map(c=>[c.id,c]));
 const normal=g.phase==='scrimmage'&&(!g.poss||!g.intent)||g.phase==='try'&&g.poss&&g.intent==='two';
 const groups=normal?families.map(([name,pages])=>[name,pages.map(([title,ids])=>[title,ids.map(id=>cards.get(id)).filter(Boolean)]).filter(p=>p[1].length)]).filter(f=>f[1].length):[];
 const listed=new Set(groups.flatMap(f=>f[1].flatMap(p=>p[1])));
 const other=calls.filter(c=>!listed.has(c));
 if(other.length)groups.push(['Special',[['Special',other]]]);
 const recommended=pref().assist?pick:calls[0];
 const group=groups.find(f=>f[0]===filter)||groups.find(f=>f[1].some(p=>p[1].includes(recommended)))||groups[0];
 const sub=group[1].find(p=>p[0]===section)||group[1].find(p=>p[1].includes(recommended))||group[1][0];
 filter=group[0];section=sub[0];
 const canAdjust=calls.some(c=>FB.tactics(g,c.id).length>1);
 return {calls,pick,groups,group,sub,canAdjust}
}
function navMenu(m,action){
 const {group,groups,sub}=m;
 return (groups.length>1?seg(action,groups.map(f=>[f[0],f[0]]),group[0],'family'):'')+
 (group[1].length>1?seg(action+'Sub',group[1].map(p=>[p[0],p[0]]),sub[0],'subgroup'):'')
}
function readOpponent(){
 const defending=Boolean(g.poss),opp=g.teams[1].abbr;
 const recent=g.log.filter(e=>e.poss===g.poss&&e.phase==='scrimmage'&&!e.flag?.pre&&['run','pass'].includes(e.kind)&&defGroup.has(e.defId)).slice(-8);
 if(!recent.length)return '<div class="oppscout">'+cap(opp+' tendencies')+'<p>No '+(defending?'offensive':'defensive')+' snaps to scout yet. Check back after their first play.</p></div>';
 const names=defending?['Run','Pass']:['Front','Blitz','Man','Zone'];
 const pattern=recent.map(e=>defending?e.kind==='run'?'Run':'Pass':defGroup.get(e.defId));
 const tally=names.map(n=>pattern.filter(k=>k===n).length);
 const best=Math.max(...tally),lead=names[tally.indexOf(best)];
 const advice={Run:'Try Run blitz inside or Contain edge outside.',Pass:'Cover 2 challenges short routes. Quarters guards deeper throws.',Blitz:'Try a screen or Quick slants to beat pressure.',Front:'Try Play action to draw the linebackers forward.',Zone:'Try Sideline flood or Smash to stretch their coverage.',Man:'Try Mesh to get separation on crossing routes.'};
 const tip=best>=3&&best>recent.length/2?advice[lead]:recent.length<3?'A short sample. Watch for a pattern.':'They are mixing calls. Check the down and distance.';
 return '<div class="oppscout">'+cap(opp+' · Last '+(recent.length===1?'':recent.length+' ')+(defending?'offensive':'defensive')+(recent.length===1?' snap':' snaps'))+
 '<div class="reads">'+names.map((n,i)=>'<span><b>'+tally[i]+'</b> '+n+'</span>').join('')+'</div><p>'+tip+'</p></div>'
}
function adjustPanel(){
 const ids=g.poss?['base','wrap','strip']:['base','protect','attack'];
 dialog('Adjust this snap',readOpponent()+cap(g.poss?'Tackling':'Risk level')+
 ids.map(k=>btn('adjust:'+k,'<span><b>'+cues[k][0]+'</b><small>'+cues[k][1]+'</small></span>'+(k===adjustment?ic('check'):''),
 'plate tactic'+(k===adjustment?' active':''),'aria-pressed="'+(k===adjustment)+'"')).join('')+
 muted('Choose an approach, then call a play. It resets after the snap. Kicks, fakes and clock plays use their own rules.'),'tactics')
}
function openBook(){
 const m=menuState();
 dialog('Playbook','<div class="booknav">'+navMenu(m,'catalog')+'</div>'+
 '<p class="booknote">Tap any play to run it now.'+(adjustment==='base'?'':m.sub[1].some(c=>FB.tactics(g,c.id).includes(adjustment))?' '+cues[adjustment][0]+' is on.':' Adjustments do not apply here.')+'</p>'+
 m.sub[1].map(c=>btn('call:'+c.id,diagram(c)+'<span><b>'+c.label+'</b><small>'+c.hint+'</small></span>','plate explain')).join('')+
 (m.canAdjust?readOpponent():'')+
 '<div class="row buttons">'+btn('close','Back to field','plate')+(m.canAdjust?btn('adjustPanel','Adjust','plate'):'')+'</div>','catalog')
}
function book(){
 const m=menuState(),{pick,calls,sub,canAdjust}=m;
 const suggest=pref().assist&&calls.length>1;
 const choice=c=>btn('call:'+c.id,diagram(c)+'<span>'+c.label+(c.id==='fg'?'<small>'+Math.round(FB.fgChance(g)*100)+'% chance</small>':'')+'</span>','call '+(suggest&&pick.id===c.id?'pick':''),'title="'+c.hint+'"');
 const extra=FB.runoff(g,tempo),armed=adjustment!=='base';
 const adjust=canAdjust?btn('adjustPanel',ic('settings')+(armed?cues[adjustment][0]:'Adjust'),'tiny adjust'+(armed?' active':''),'title="Scout the opponent and adjust the next snap"'):'';
 return '<div class="bookhead"><h2>'+callsTitle()+'</h2><div>'+adjust+btn('plays',ic('info')+'Plays','tiny')+'</div></div>'+
 (suggest?btn('call:'+pick.id,ic('star')+'<span><b>'+pick.label+'</b><small>'+pick.hint+'</small></span>'+ic('play'),'suggest'):'')+
 navMenu(m,'filter')+
 '<div class="calls">'+sub[1].map(choice).join('')+'</div>'+
 (g.untimed?'<div class="freeDown">Untimed down · The period is extended</div>':g.phase==='scrimmage'&&!g.ot?'<div class="timing">'+(g.poss?'':seg('tempo',[['hurry','Hurry'],['normal','Normal'],['chew','Drain']],tempo))+'<div class="clockrow">'+btn('timeout','Timeout · '+g.timeouts[0],'tiny',!extra||!g.timeouts[0]?'disabled':'')+'<span class="'+(extra>=g.clock?'danger':'')+'">'+(extra?extra>=g.clock?'Clock will expire':extra+'s before snap':'Clock stopped')+'</span></div></div>':'')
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
 return (e.flag?'<b class="flagCall">':'<b>')+e.headline+'</b><span>'+e.text+'</span>'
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
 setView('game',html,scroll);Field.draw($('pitch'),g);if(g.ruling)rulingPanel()
}
function stop(){if(anim)cancelAnimationFrame(anim);anim=0}
function advance(id,choice='auto',pace=tempo,adj=adjustment){
 const e=FB.step(g,id,pace,FB.tactics(g,id).includes(adj)?adj:'base',choice);if(!e)return;
 if(g.phase==='final'&&s)League.record(s,g.score);
 if(e.poss!==g.poss||e.q!==g.q)tempo='normal';
 resetPlan();save(true);return e
}
const foulTip={
 falseStart:'An offensive player jumped before the snap.',
 delay:'The offense ran out of play clock in the huddle.',
 unabated:'A defender crossed early and made contact.',
 offside:'A defender was across the line at the snap.',
 hold:'A blocker grabbed a defender at the line.',
 illegalShift:'The offense never reset for a full second.',
 illegalMotion:'A player moved toward the line at the snap.',
 defHold:'A defender held a receiver on the route.',
 dpi:'Early contact took away a chance to catch the ball.',
 opi:'A receiver pushed off to get open.',
 roughPasser:'A late hit on the quarterback after the throw.',
 faceMask:'A defender pulled the runner’s facemask.',
 runKicker:'Contact knocked the kicker off balance.',
 roughKicker:'A dangerous hit on the unprotected kicker.'
};
function rulingPanel(){
 const r=g.ruling;
 const {event:e,accept:a,decline:d,recommend}=FB.preview(g,r.id,r.tempo,r.adjust),f=e.flag;
 const next=b=>{
   const score=b.score.join('–');
   if(b.phase==='final')return 'Final · MU '+score+' '+g.teams[1].abbr;
   const state=b.teams[b.poss].abbr+' · '+down(b)+(b.phase==='scrimmage'?' at '+side(b):'');
   const context=b.untimed?'Untimed down':b.q!==e.q?quarter(b):b.q<=4?time(b):'';
   return state+'<small>'+[context,'MU '+score+' '+g.teams[1].abbr].filter(Boolean).join(' · ')+'</small>';
 };
 const choice=(yes,b)=>btn('rule:'+(yes?'accept':'decline'),
   '<b>'+(yes?'Accept · '+f.yards+' yd':'Decline · Keep play')+'</b>'+
   (recommend===yes?'<em>Suggested</em>':'')+'<span>'+next(b)+'</span>',
   'rulingOption'+(recommend===yes?' pick':''));
 const explanation=e.td||e.safety||e.outcome==='good'?'Declining keeps the points on the board.':
   f.kept?'Accept to add the penalty to the gain.':
   ['interception','fumble'].includes(e.outcome)?'Accept to erase the turnover.':
   f.code==='dpi'?'Accept for a first down at the foul, up to 15 yards.':
   f.first?'Accept for a first down.':'Accept to move the ball and repeat the down.';
 dialog('Flag on the play','<div class="foulHeader">'+cap('On '+g.teams[1].abbr+' · '+(e.poss?'Offense':'Defense'))+
   '<h3>'+f.name+'</h3><p>'+foulTip[f.code]+'</p></div>'+
   '<div class="rawPlay"><b>Play result · '+e.headline+'</b><p>'+explanation+'</p></div>'+
   choice(true,a)+choice(false,d)+muted('No rush. The clock is stopped while you decide.'),'ruling')
}
function resolveFlag(choice){
 if(!g.ruling||!['accept','decline'].includes(choice))return;
 const r=g.ruling;delete g.ruling;
 const e=advance(r.id,choice,r.tempo,r.adjust);
 if(!e){g.ruling=r;return}
 close();game(false);
 if(e.td||e.outcome==='good'&&!e.flag.accepted)sfx('cheer')
}
function act(id,confirmed=false){
 if(g.ruling)return rulingPanel();
 const delay=FB.runoff(g,tempo);
 if(!confirmed&&id!=='spike'&&delay>0&&delay>=g.clock)return ask('Let the clock expire?',muted('This pace will use the rest of the period before the snap. Cancel to change tempo or use a timeout if available.'),'Run it out',()=>act(id,true));
 const adjust=FB.tactics(g,id).includes(adjustment)?adjustment:'base';
 const review=!pref().autoFlags&&FB.preview(g,id,tempo,adjust);
 if(review){
   // Save the call with the original seed. No score or record changes until
   // the coach rules. A page reload reopens precisely the same two choices.
   g.ruling={id,tempo,adjust};save(true);animate(review.event,false);return
 }
 const e=advance(id);if(e)animate(e,false)
}
function animate(e,replay){
 const duration=(replay&&pref().speed===0?rates[2]:rates[pref().speed])*(e.flag?.pre ? .45 : Math.abs(e.yards)>30?1.22:1);
 if(slim())window.scrollTo(0,0);
 if(!duration||e.outcome==='clock')return finishPlay(replay);
 const pitch=$('pitch');$('live').innerHTML=btn('skip',(replay?'Replay':'Live')+' · Skip '+ic('skip'),'tiny');
 root.classList.add('animating');root.querySelectorAll('button:not([data-do="skip"])').forEach(el=>el.disabled=true);
 const result=root.querySelector('.result');if(result)result.innerHTML='<b>'+e.offense+'</b><span>vs '+e.defense+adjName(e)+'</span>';
 let start,thrown=false;
 const hold=e.flag?950:e.td||['incomplete','good','miss'].includes(e.outcome)?460:250;
 const frame=now=>{
  if(start===undefined)start=now;
  const elapsed=now-start,t=Math.min(1,elapsed/duration);
  Field.draw(pitch,g,e,t,Math.max(0,Math.min(1,(elapsed-duration)/hold)));
  if(e.flag&&t>=(e.flag.pre?.22:.74)&&!thrown){
    thrown=true;
    if(result)result.innerHTML='<b class="flagCall">Flag on the play</b><span>The referee is signaling the call.</span>';
  }
  if(elapsed<duration+hold)anim=requestAnimationFrame(frame);else finishPlay(replay)
 };
 anim=requestAnimationFrame(frame)
}
function finishPlay(replay=false){
 stop();
 if(g.ruling){sfx('whistle');rulingPanel();return}
 let e=g.log.at(-1);if(!replay)sfx(e.flag?'whistle':e.td||e.outcome==='good'?'cheer':'tackle');
 game(false)
}
function simulate(full){
 let n=0;const who=g.poss,prev=tempo;tempo='normal';
 while(g.phase!=='final'&&n++<500){
   if(g.running&&g.q===4&&g.clock<=25&&g.score[0]<=g.score[1]&&g.timeouts[0])FB.timeout(g);
   tempo=(g.q===2||g.q===4)&&g.clock<45?'hurry':'normal';
   const e=FB.step(g,FB.suggest(g),tempo);
   if(!e||!full&&(g.poss!==who||e.td||e.safety||!e.flag?.accepted&&(e.kind==='fg'||e.kind==='punt')||g.phase==='kickoff'))break
 }
 if(g.phase==='final'&&s)League.record(s,g.score);
 tempo=g.poss===who?prev:'normal';resetPlan();save(true);game();toast(n+' plays simulated')
}
function drives(){
 const series=[];let d=null;
 for(const e of g.log){
   if(e.phase!=='scrimmage'){d=null;continue}
   if(!d||d.poss!==e.poss||d.q!==e.q&&(e.q===3||e.q>4)){
     d={poss:e.poss,q:e.q,plays:[],start:e.spot,net:0,caption:'In progress'};series.push(d)
   }
   d.q=e.q;
   if(e.flag?.accepted){
     const gain=e.flag.end-e.spot;
     d.plays.push({spot:e.spot,gain,flag:true,noPlay:!e.flag.kept});d.net+=gain;
     continue;
   }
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
 const title=d=>{
   const n=d.plays.filter(x=>!x.noPlay).length;
   return g.teams[d.poss].abbr+' · '+n+(n===1?' play':' plays')+' · '+d.net+' yd'
 };
 return '<div class="drivehead"><b>'+title(shown)+'</b><strong>'+shown.caption+'</strong></div>'+diagram(shown)+
 '<small class="legend">White starts the drive. Gold marks the end. Red shows lost yards.</small>'+
 (all.length>1?'<details><summary>Earlier drives ('+(all.length-1)+')</summary>'+all.slice(0,-1).reverse().map(d=>'<div class="line"><b>'+title(d)+'</b><span>'+d.caption+'</span></div>').join('')+'</details>':'')
}
function statsTable(){
 const val=(x,k)=>k==='flags'?flagLine(g.stats.indexOf(x)):Array.isArray(k)?x[k[0]]+'/'+x[k[1]]:x[k];
 return driveView()+linescore()+'<table><thead><tr><th>Team stats</th><th>MU</th><th>'+g.teams[1].abbr+'</th></tr></thead><tbody>'+
 [['Total yards','yards'],['Pass yards','pass'],['Rush yards','rush'],['Passes',['comp','att']],['Plays','plays'],['First downs','first'],['3rd downs',['third','thirdAtt']],['Penalties / yards','flags'],['Turnovers','turnovers'],['Sacks made','sacks'],['Field goals',['fg','fgAtt']]].map(([label,k])=>'<tr><td>'+label+'</td>'+g.stats.map(x=>'<td>'+val(x,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function flagLine(p){
 const calls=g.log.filter(e=>e.flag?.accepted&&e.flag.team===p);
 return calls.length+' / '+calls.reduce((n,e)=>n+e.flag.yards,0)
}
function flagBook(){
 const events=g.log.filter(e=>e.flag).reverse();
 const summary='<div class="foulTotals">'+g.teams.map((team,p)=>'<b>'+team.abbr+'<span>'+flagLine(p)+'</span></b>').join('')+'</div>';
 return summary+muted('Accepted penalties / yards. Declined flags don’t count toward either total.')+
 (events.length?events.map(e=>{
   const f=e.flag;
   return '<article>'+cap(quarter(e)+(e.q<=4?' · '+time(e):'')+' · '+g.teams[f.team].abbr)+
     '<b class="flagCall">'+f.name+'</b><p>'+foulTip[f.code]+'</p><p><b>'+
     (f.accepted?'Ball at '+side({...e,teams:g.teams,spot:f.end}):'Declined')+'</b> · '+
     (f.accepted?e.text:'Play stands · '+f.result)+'</p></article>'
 }).join(''):muted('No flags yet.'))+btn('guideFlags','How penalties work','plate wide')
}
function stats(log=0){
 dialog('Game report',seq('report',['Box score','Play log','Flags'],+log)+(log===2?flagBook():log?(g.log.length?g.log.slice().reverse().map(e=>'<article>'+cap(quarter(e)+' '+(e.q<=4?time(e):'')+' · '+g.teams[e.poss].abbr+' · '+e.score.join('–'))+'<b'+(e.flag?' class="flagCall"':'')+'>'+e.offense+' vs '+e.defense+adjName(e)+'</b><p>'+e.headline+' · '+e.text+'</p></article>').join(''):muted('No plays yet.')):statsTable()))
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
  case 'hub':resetPlan();tab='Next up';hub();break;
  case 'kickoff':kickOff();break;
  case 'recruit':{
   const o=League.options(s).find(t=>t.id===x);
   ask('Sign this class?',muted(o.name+' · '+unit(o)+'. Your '+(s.year+1)+' schedule will be generated in the '+s.conf+'.'),'Start '+(s.year+1),()=>{g=slot.g=null;League.advance(s,x);save(true);hub()});break
  }
  case 'call':close();act(x);break;
  case 'skip':finishPlay();break;
  case 'replay':animate(g.log.at(-1),true);break;
  case 'filter':case 'filterSub':case 'catalog':case 'catalogSub':
   if(a.endsWith('Sub'))section=x;else{filter=x;section=''}
   game(false);if(a.startsWith('catalog'))openBook();break;
  case 'adjustPanel':adjustPanel();break;
  case 'adjust':adjustment=x;close();game(false);break;
  case 'tempo':tempo=x;game(false);break;
  case 'timeout':if(FB.timeout(g)){save(true);game(false);toast('Marshall timeout. Clock stopped.')};break;
  case 'stats':stats();break;
  case 'report':stats(+x);break;
  case 'guideFlags':guideTab=4;guide();break;
  case 'flags':pref().autoFlags=!!+x;save();settings();break;
  case 'rule':resolveFlag(x);break;
  case 'plays':openBook();break;
  case 'sim':dialog('Simulate',muted('Your coordinator will call the plays and decide on penalties. Results count and save immediately.')+btn('drive','Next possession change','plate wide')+btn('simend','Finish this game','gold wide'));break;
  case 'drive':close();simulate(false);break;
  case 'simweek':case 'simend':ask('Simulate to the final?',muted('All remaining plays will use the suggested calls. The final score will count.'),'Simulate',()=>{if(a==='simweek')kickOff();simulate(true)});break;
  case 'rematch':newGame(g.teams[1],g.home);break
 }
});
modal.addEventListener('cancel',ev=>{if(modal.className==='ruling'&&g?.ruling)ev.preventDefault()});
modal.addEventListener('close',()=>{if(page==='setup')setupView(false)});
window.addEventListener('orientationchange',()=>{if(page==='game'&&!anim&&!modal.open)requestAnimationFrame(()=>{if(page==='game'&&!anim)game(false)})});
// Recheck the public shell only at safe points. Never interrupt an active
// game, a pending call, a restore or a save that failed to reach storage.
let lastCheck=0;
async function checkRelease(){
 if(typeof fetch!=='function'||page!=='home'||modal.open||storageIssue||document.hidden||Date.now()-lastCheck<120000)return;
 lastCheck=Date.now();
 try{
   const response=await fetch('./index.html?check='+lastCheck,{cache:'no-store'});
   if(!response.ok)return;
   const parts=(await response.text()).match(/<meta name="version" content="(\d+)\.(\d+)\.(\d+)">/);
   if(!parts||Number(parts[1])*1000000+Number(parts[2])*1000+Number(parts[3])<=1002000)return;
   if(page==='home'&&!modal.open&&!storageIssue&&localStorage.getItem(key)===raw){
     const url=new URL(location.href);url.searchParams.set('v',parts.slice(1).join('.'));
     if(url.href!==location.href)location.replace(url.href)
   }
 }catch{}
}
document.addEventListener('visibilitychange',checkRelease);
window.addEventListener('pageshow',checkRelease);
load();home();
})();

