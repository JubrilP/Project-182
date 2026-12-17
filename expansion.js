'use strict';
(()=>{
const cat={Work:'#8bc79c',Study:'#a5b9eb',Training:'#e5bc80',Movement:'#e7a491',Recovery:'#86c9c9',Life:'#c2b5a4',Relationships:'#d2a7d9',Creative:'#c8cf87'};
const categories=Object.keys(cat);
const dayNames=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const defaults=()=>({schedule:{},compass:{},capsules:[],inbox:[],resetLog:[],signalPrefs:{min:15,max:45,start:'08:00',end:'22:00',system:false,reflections:true,blockAlerts:true,nextAt:0,sound:false,preview:true,lastDelivery:0},alerted:[],chat:[]});
function ensure(){let d=defaults();for(let k in d){if(S[k]===undefined||S[k]===null)S[k]=d[k]};for(const [k,v] of Object.entries(d.signalPrefs))if(S.signalPrefs[k]===undefined)S.signalPrefs[k]=v;if(!Array.isArray(S.chat))S.chat=[]}
ensure();
let selected=dateKey(), compassDay=dateKey(), choice=null,step=0;
const dateObj=k=>new Date(k+'T12:00:00'), human=k=>dateObj(k).toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'}), shortDate=k=>dateObj(k).toLocaleDateString([], {month:'short',day:'numeric'}), mins=t=>{const [h,m]=t.split(':').map(Number);return h*60+m}, tm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'), pretty=t=>{let m=mins(t),h=Math.floor(m/60);return (h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?' AM':' PM')}, nowMin=()=>new Date().getHours()*60+new Date().getMinutes(), weekStart=k=>addDays(k,-((dateObj(k).getDay()+6)%7)), inRange=(a,b,c,d)=>mins(a)<mins(d)&&mins(c)<mins(b);
const blocks=k=>Array.isArray(S.schedule[k])?S.schedule[k]:[];
const sortBlocks=k=>blocks(k).slice().sort((a,b)=>a.start.localeCompare(b.start));
function renderSchedule(scroll=false){
 const monday=weekStart(selected);$('weekTitle').textContent=shortDate(monday)+' – '+shortDate(addDays(monday,6));
 $('weekDays').innerHTML=dayNames.map((d,i)=>{let k=addDays(monday,i);return '<button class="week-day '+(k===selected?'selected ':'')+(k===dateKey()?'today':'')+'" data-pick-day="'+k+'"><span>'+d+'</span><b>'+dateObj(k).getDate()+'</b><small>'+blocks(k).length+' block'+(blocks(k).length===1?'':'s')+'</small></button>'}).join('');
 let list=sortBlocks(selected),minutes=list.reduce((n,b)=>n+mins(b.end)-mins(b.start),0);
 $('selectedDate').textContent=human(selected);$('jumpDate').value=selected;$('daySummary').textContent=list.filter(b=>b.done).length+' of '+list.length+' complete · '+Math.floor(minutes/60)+'h '+minutes%60+'m planned';
 let row='';for(let h=0;h<24;h++)row+='<div class="hour-row" role="button" tabindex="0" data-slot="'+tm(h*60)+'" style="top:'+h*48+'px" aria-label="Add block at '+pretty(tm(h*60))+'"><time>'+pretty(tm(h*60))+'</time></div>';
 let items=list.map(b=>{let top=mins(b.start)*.8,h=(mins(b.end)-mins(b.start))*.8;return '<button class="time-block '+(b.done?'done':'')+'" data-edit-block="'+esc(b.id)+'" draggable="true" style="--block:'+(cat[b.category]||cat.Life)+';top:'+top+'px;height:'+Math.max(h,19)+'px;left:0;right:0;" aria-label="'+esc(b.title)+' '+pretty(b.start)+' to '+pretty(b.end)+'"><strong>'+(b.done?'✓ ':'')+esc(b.title)+'</strong>'+(h>30?'<small>'+pretty(b.start)+' – '+pretty(b.end)+'</small>':'')+'</button>'}).join('');
 $('timeline').innerHTML='<div class="timeline-inner">'+row+items+(selected===dateKey()?'<div id="nowLine" class="now-line" style="top:'+nowMin()*.8+'px"></div>':'')+'</div>';
 if(scroll)$('timeline').scrollTop=Math.max(0,((list.length?mins(list[0].start):8*60)-35)*.8);
 $('agenda').innerHTML=list.length?list.map(b=>'<div class="agenda-row"><input type="checkbox" aria-label="Mark '+esc(b.title)+' complete" data-done-block="'+esc(b.id)+'" '+(b.done?'checked':'')+'><div><b>'+esc(b.title)+'</b><br><small>'+pretty(b.start)+' – '+pretty(b.end)+' · '+esc(b.category)+'</small></div><button class="mini" data-edit-block="'+esc(b.id)+'">Edit</button></div>').join(''):'<p>No time blocks yet. Tap any hour on the timeline, or add a block.</p>';
 updateNext();
}
function pickDay(k){if(!/^\d{4}-\d{2}-\d{2}$/.test(k))return;selected=k;renderSchedule(true)}
function editBlock(block=null, time=null){
 let k=selected,b=block||{title:'',category:'Work',start:time||'09:00',end:tm(Math.min(mins(time||'09:00')+60,1439)),done:false};
 show(block?'Edit time block':'Plot a time block','<p>'+human(k)+'</p>'+field('title','Activity',b.title,'text','required maxlength="100"')+sel('category','Category',categories.map(v=>[v,v]),b.category)+field('start','Start',b.start,'time','required')+field('end','End',b.end,'time','required')+ta('note','Intent / details',b.note||'')+sel('repeat','Repeat',[['once','Only this date'],['weekday','Same weekday for the next 4 weeks'],['daily','Every day for the next 7 days']],'once')+(block?'<div class="flex" style="margin-top:15px"><button type="button" id="toggleBlock">'+(b.done?'Mark incomplete':'Mark complete')+'</button><button type="button" id="deleteBlock">Delete block</button></div>':''),'Save block',f=>{
 let start=f.get('start'),end=f.get('end'),title=String(f.get('title')).trim();
 if(!title||mins(end)<=mins(start)){alert('Enter an activity and an end time after the start time.');return false}
 let repeat=f.get('repeat'),keys=repeat==='daily'?Array.from({length:7},(_,i)=>addDays(k,i)):repeat==='weekday'?Array.from({length:5},(_,i)=>addDays(k,i*7)):[k];
 if(keys.some(d=>blocks(d).some(x=>(d!==k||x.id!==b.id)&&inRange(start,end,x.start,x.end)))){alert('One of these dates has an overlapping block. Choose a different time or repeat option.');return false}
 keys.forEach(d=>{let newBlock={id:d===k&&b.id?b.id:id(),title,start,end,category:f.get('category'),note:String(f.get('note')).trim(),done:d===k&&!!b.done};S.schedule[d]=[...blocks(d).filter(x=>d!==k||x.id!==b.id),newBlock]});
 save();notify('Time block saved. '+title,'Project 182','Schedule');renderSchedule();
 });
 if(block){$('toggleBlock').onclick=()=>{block.done=!block.done;save();modal.close();renderSchedule();notify(block.done?'Block completed. That is evidence.':'Block marked incomplete.','Project 182','Schedule')};$('deleteBlock').onclick=()=>{if(confirm('Remove this time block?')){S.schedule[k]=blocks(k).filter(x=>x.id!==block.id);save();modal.close();renderSchedule()}}}
}
function upcoming(){let n=nowMin(),l=sortBlocks(dateKey()).filter(b=>!b.done);let active=l.find(b=>mins(b.start)<=n&&mins(b.end)>n);if(active)return{b:active,k:dateKey(),active:true};let next=l.find(b=>mins(b.start)>n);if(next)return{b:next,k:dateKey(),active:false};for(let i=1;i<=7;i++){let k=addDays(dateKey(),i),b=sortBlocks(k).find(x=>!x.done);if(b)return{b,k,active:false}}return null}
function updateNext(){let u=upcoming();$('nextMove').textContent=u?(u.active?'Now · ':'Next · ')+u.b.title:'Nothing scheduled';$('nextMoveDetail').textContent=u?human(u.k)+' · '+pretty(u.b.start)+' – '+pretty(u.b.end):'Give the next hour a purpose.';$('nextAction').textContent=u?'Open block':'Plan now'}
$('nextAction').onclick=()=>{let u=upcoming();pickDay(u?u.k:dateKey());if(u)editBlock(u.b);else editBlock()};
$('weekPrev').onclick=()=>pickDay(addDays(selected,-7));$('weekNext').onclick=()=>pickDay(addDays(selected,7));$('weekNow').onclick=()=>pickDay(dateKey());$('jumpDate').onchange=e=>pickDay(e.target.value);$('newBlock').onclick=()=>editBlock();$('viewList').onclick=()=>{$('agenda').classList.toggle('show');$('viewList').textContent=$('agenda').classList.contains('show')?'Hide agenda':'View agenda'};
const plan=[['08:00','08:30','Wake · breakfast · intention','Life'],['08:30','09:00','Team preparation / roleplay','Training'],['09:00','11:30','Licensing study or authorized work','Work'],['11:30','12:30','Lunch and reset','Recovery'],['12:30','14:30','Deep work / training','Study'],['14:30','15:30','Run, gym, or walk','Movement'],['15:30','17:30','Focused work block','Work'],['17:30','18:30','Dinner and essentials','Life'],['19:00','20:00','Creative time / Signal and Source','Creative'],['21:30','22:30','Wind down, prepare tomorrow','Recovery']];
$('suggestDay').onclick=()=>{show('Build a realistic day','<p>Use these editable blocks as a starting point. Existing blocks are preserved; overlapping suggestions are skipped. Adjust around sleep, food, health, and your actual responsibilities.</p>'+plan.map(x=>'<div class="log"><span>'+pretty(x[0])+'</span>'+esc(x[2])+'</div>').join(''),'Add suggested blocks',()=>{let added=0;for(let [start,end,title,category] of plan){if(blocks(selected).some(x=>inRange(start,end,x.start,x.end)))continue;S.schedule[selected]=[...blocks(selected),{id:id(),start,end,title,category,note:'',done:false}];added++}save();renderSchedule(true);notify(added+' new blocks added. Adjust them to your day.','Schedule')})};
$('copyDay').onclick=()=>{if(!blocks(selected).length){notify('There are no blocks to copy.','Schedule');return}show('Copy this day',field('date','Copy to date',addDays(selected,1),'date','required')+'<p style="margin-top:12px">Only blocks without overlaps are copied, and completion resets.</p>','Copy blocks',f=>{let dest=f.get('date');if(dest===selected){alert('Choose a different date.');return false}let added=0;for(let b of blocks(selected)){if(blocks(dest).some(x=>inRange(x.start,x.end,b.start,b.end)))continue;S.schedule[dest]=[...blocks(dest),{...b,id:id(),done:false}];added++}save();pickDay(dest);notify(added+' copied. Overlaps were skipped.','Schedule')})};
let dragBlock=null;$('timeline').addEventListener('dragstart',e=>{let b=e.target.closest('[data-edit-block]');if(!b)return;dragBlock=b.dataset.editBlock;e.dataTransfer.setData('text/plain',dragBlock);e.dataTransfer.effectAllowed='move'});$('timeline').addEventListener('dragover',e=>{if(dragBlock)e.preventDefault()});$('timeline').addEventListener('drop',e=>{if(!dragBlock)return;e.preventDefault();let b=blocks(selected).find(x=>x.id===dragBlock);dragBlock=null;if(!b)return;let r=$('timeline').querySelector('.timeline-inner').getBoundingClientRect(),dur=mins(b.end)-mins(b.start),start=Math.max(0,Math.min(1439-dur,Math.round((e.clientY-r.top)/.8/15)*15)),end=start+dur;if(blocks(selected).some(x=>x.id!==b.id&&inRange(tm(start),tm(end),x.start,x.end))){notify('That move overlaps another block.','Schedule');return}b.start=tm(start);b.end=tm(end);save();renderSchedule()});$('timeline').addEventListener('dragend',()=>dragBlock=null);
const pillars=[['craft','Craft','Do one focused block of learning or authorized work.'],['body','Body','Move, nourish and recover.'],['clarity','Clarity','Choose a clear, sober next step.'],['care','Connection','Make time for a genuine human connection.'],['ground','Solid ground','Take one step toward financial stability.'],['source','Meaning','Read, write, reflect, or make something true.']];
function renderCompass(){
 let record=S.compass[compassDay]||{};let count=pillars.filter(([k])=>record[k]).length;$('compassDate').textContent=compassDay===dateKey()?"Today's commitments":human(compassDay);$('compassCount').textContent=count+' tracked commitments · your evidence, not your worth';
 $('pillars').innerHTML=pillars.map(([k,t,d])=>'<label class="pillar '+(record[k]?'marked':'')+'"><input type="checkbox" data-pillar="'+k+'" '+(record[k]?'checked':'')+' '+(compassDay>dateKey()?'disabled':'')+'><div><b>'+t+'</b><p>'+d+'</p></div></label>').join('');
 $('heatmap').innerHTML=Array.from({length:182},(_,i)=>{let k=addDays(S.start,i),n=pillars.filter(([p])=>S.compass[k]?.[p]).length;return '<button data-heat="'+k+'" data-level="'+(n?Math.ceil(n/2):0)+'" class="'+(k===compassDay?'current':'')+'" aria-label="'+esc(human(k)+': '+n+' commitments')+'" title="'+esc(k+': '+n)+'"></button>'}).join('');
 $('heatDetail').textContent=human(compassDay)+' · '+count+' of 6 commitments recorded'+(compassDay>dateKey()?' · Future day':'');
}
$('editCompass').onclick=()=>show('Review a day',field('date','Date',compassDay,'date','required max="'+dateKey()+'"'),'Open day',f=>{compassDay=f.get('date');renderCompass()});
const resets={
 'I’m overwhelmed':['You do not need to carry the entire future at once.','Name the one thing you can influence in the next ten minutes.','Choose a 10-minute task and open only what it needs.'],
 'I want to go out or escape':['Pause before making the decision. You can still choose differently.','Create distance from the situation. Get water, food, or a safe place to sit. Contact somebody you trust if you need support.','Decide what would make the next hour feel grounded. If you have used substances, do not drive or work with clients.'],
 'I’m avoiding the first step':['Readiness is not required to begin.','Make the task smaller until you can start it. Prepare one tab, one question, or one note.','Set a 10-minute timer for the smallest authorized task.'],
 'I missed the plan':['A missed block is not a lost day.','Check the clock and the next realistic commitment. Remove anything no longer possible.','Choose one action that will make tomorrow easier.'],
 'I need rest':['Rest is part of a sustainable plan.','Notice what your body needs: food, water, sleep, or a genuine break.','Make the next block recovery. You can reschedule work without calling it failure.']
};
$('resetChoices').innerHTML=Object.keys(resets).map(x=>'<button data-reset="'+esc(x)+'">'+esc(x)+'</button>').join('');
function renderReset(){document.querySelectorAll('[data-reset]').forEach(b=>b.classList.toggle('chosen',b.dataset.reset===choice));if(!choice){$('resetStage').innerHTML='<h3 class="serif">Begin again.</h3><p>Choose what is happening on the left. The room will guide you through a short interruption and a concrete next move.</p>';return}
 let text=resets[choice][step];$('resetStage').innerHTML='<div class="reset-step">Step '+(step+1)+' of 3</div><h3 class="serif">'+esc(step===0?'Pause.':step===1?'Reorient.':'Choose.')+'</h3><p>'+esc(text)+'</p><div class="flex">'+(step<2?'<button class="primary" id="resetNext">Continue</button>':'<button class="primary" id="resetDone">Record my return</button><button id="resetSchedule">Adjust my schedule</button>')+'<button id="resetCancel">Start over</button></div>';if(step<2)$('resetNext').onclick=()=>{step++;renderReset()};else{$('resetDone').onclick=()=>show('Record your return',ta('action','What is the next small action?'),'Record',f=>{S.resetLog.push({id:id(),date:dateKey(),time:Date.now(),choice,action:String(f.get('action')).trim()});S.notes.push({id:id(),date:dateKey(),text:'Reset room: '+choice+'\nNext move: '+f.get('action')});save();choice=null;renderReset();notify('You chose to return. That matters.','Thea','Reset room')});$('resetSchedule').onclick=()=>{$('schedule').scrollIntoView({behavior:'smooth'});pickDay(dateKey())}}$('resetCancel').onclick=()=>{choice=null;step=0;renderReset()}}
function renderCapsules(){let list=S.capsules.slice().sort((a,b)=>a.unlock.localeCompare(b.unlock));$('capsuleList').innerHTML=list.length?list.map(x=>{let unlocked=x.unlock<=dateKey();return '<article class="capsule-card"><div class="eyebrow">'+(unlocked?'Available to open':'Sealed until '+esc(shortDate(x.unlock)))+'</div><h3>'+esc(x.title)+'</h3><p>Written '+esc(shortDate(x.created))+' · '+esc(x.voice)+'</p><div class="flex"><button class="mini '+(unlocked?'primary':'')+'" data-open-capsule="'+esc(x.id)+'" '+(!unlocked?'disabled':'')+'>'+(unlocked?'Read letter':'Locked')+'</button><button class="mini" data-delete-capsule="'+esc(x.id)+'">Remove</button></div></article>'}).join(''):'<p>No letters yet. Write one to future you, or write from the person you want to become.</p>'}
$('newCapsule').onclick=()=>show('Seal a letter',field('title','Title','','text','required maxlength="100"')+sel('voice','Written as',[['Present self','Present self'],['Future self (imagined)','Future self (imagined)'],['Past self (reflection)','Past self (reflection)']],'Present self')+field('unlock','Unlock date',addDays(dateKey(),30),'date','required min="'+dateKey()+'"')+ta('text','The letter'),'Seal',f=>{let t=String(f.get('text')).trim();if(!t){alert('Write the letter first.');return false}S.capsules.push({id:id(),title:String(f.get('title')).trim(),voice:f.get('voice'),unlock:f.get('unlock'),created:dateKey(),text:t});save();renderCapsules();notify('Letter sealed. Return on '+human(f.get('unlock'))+'.','Project 182','Time capsule')});
const reflections=[
 {sender:'Future self · imagined',text:'I cannot promise the outcome. I can tell you that learning to show up on an ordinary afternoon changes what is possible.'},
 {sender:'Future self · imagined',text:'You were not waiting for certainty. You began with the information you had, and you adjusted. That was enough.'},
 {sender:'Past self · reflection',text:'Remember the kid who loved learning and moving. You do not need to prove that he existed. You can give him a place in today.'},
 {sender:'Past self · reflection',text:'Think about what mattered before other people’s opinions became so loud. Take one step that is yours.'},
 {sender:'Connection · imagined reflection',text:'You can care about someone and still build a life that is yours. You do not need to earn anyone’s affection through productivity.'},
 {sender:'Family · imagined reflection',text:'Taking care of your own stability is worth doing. One honest action counts more than another grand promise.'},
 {sender:'Future self · imagined',text:'Your creative work is still yours. Save a thought, write a sentence, and keep it alive without needing to finish it tonight.'},
 {sender:'Thea · local guide',text:'The structure supports you; it is not a cage. If the plan slips, adjust the next block instead of abandoning the entire day.'},
 {sender:'Thea · local guide',text:'Check the schedule, then put the next real action ahead of the story you are telling yourself about it.'}
];
let swReg=null,wakeLock=null,wakeWanted=false,audioContext=null,deliveryResult='No notification test yet.';
const notificationSupported=()=>('Notification' in window);
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('./sw.js').then(r=>{swReg=r;updateDeviceStatus()}).catch(()=>updateDeviceStatus())}
function scheduleSignal(){let p=S.signalPrefs;let min=Math.max(1,Number(p.min)||15),max=Math.max(min,Number(p.max)||45);p.nextAt=Date.now()+(min+Math.random()*(max-min))*60000;save();updateDeviceStatus()}
function updateDeviceStatus(){
 let p=S.signalPrefs,can=notificationSupported(),permission=can?Notification.permission:'unsupported',running=!document.hidden;
 $('deviceStatus').textContent=running?'Browser active · signal engine running':'Browser hidden · timing may pause';
 let device=p.system&&permission==='granted'?'Device alerts enabled':permission==='denied'?'Device alerts blocked by browser':permission==='unsupported'?'Device alerts unavailable in this browser':'In-page alerts enabled; device permission needed';
 let next=p.nextAt&&S.reminders?' · Next signal '+(withinWindow()?new Date(p.nextAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'during delivery window'):'';
 $('notificationInfo').textContent=device+next+'.';
 $('deliveryStatus').textContent=deliveryResult+(p.lastDelivery?' Last signal: '+new Date(p.lastDelivery).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'.':'');
 $('awakeToggle').textContent=wakeLock?'Screen awake · turn off':wakeWanted?'Screen awake requested':'Keep screen awake';
}
async function enableDevice(){
 if(!notificationSupported()){deliveryResult='Native device notifications are unavailable here. In-page alerts and inbox still work.';updateDeviceStatus();return false}
 try{const permission=await Notification.requestPermission();S.signalPrefs.system=permission==='granted';save();deliveryResult=permission==='granted'?'Permission granted. Test an alert to confirm.':'Notification permission '+permission+'. In-page alerts still work.';updateDeviceStatus();return S.signalPrefs.system}
 catch{deliveryResult='Could not request permission here. On iPhone, open the Home Screen-installed web app.';updateDeviceStatus();return false}
}
async function unlockAudio(){
 try{if(!audioContext)audioContext=new (window.AudioContext||window.webkitAudioContext)();await audioContext.resume();return audioContext.state==='running'}catch{return false}
}
function chime(){if(!S.signalPrefs.sound||!audioContext||audioContext.state!=='running')return;try{let oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),t=audioContext.currentTime;oscillator.type='sine';oscillator.frequency.setValueAtTime(660,t);oscillator.frequency.setValueAtTime(880,t+.12);gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.10,t+.035);gain.gain.exponentialRampToValueAtTime(.001,t+.44);oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(t);oscillator.stop(t+.46)}catch{}}
async function holdAwake(){if(!('wakeLock' in navigator)){deliveryResult='This browser does not support keeping the screen awake.';wakeWanted=false;updateDeviceStatus();return}try{if(document.hidden)return;wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>{wakeLock=null;updateDeviceStatus()});updateDeviceStatus()}catch{deliveryResult='Screen wake lock couldn’t be enabled. Keep this tab in view.';wakeWanted=false;updateDeviceStatus()}}
$('awakeToggle').onclick=async()=>{wakeWanted=!wakeWanted;if(!wakeWanted){if(wakeLock)try{await wakeLock.release()}catch{};wakeLock=null;updateDeviceStatus()}else await holdAwake()};
function signalCandidate(){let u=upcoming(),[a,b]=coach(),opts=[{sender:'Thea · local guide',text:a+' '+b,source:'Context-aware encouragement'}];if(u&&u.k===dateKey())opts.push({sender:'Thea · local guide',text:(u.active?'You planned to do ':'Your next planned step is ')+u.b.title+' at '+pretty(u.b.start)+'. Keep it honest; adjust if circumstances have changed.',source:'Based on your schedule'});if(S.signalPrefs.reflections)opts.push(...reflections.map(x=>({...x,source:'Written by Project 182 · imagined, not live'})));opts.push(...S.messages.map(x=>({sender:x.sender,text:x.text,source:x.kind==='received'?'Saved real message · not live':'Your saved note'})));let old=S.inbox[0];let available=opts.filter(x=>x.text!==old?.text);return (available.length?available:opts)[Math.floor(Math.random()*(available.length||opts.length))]}
async function systemNotify(x,force=false,deliveryId=id()){
 let p=S.signalPrefs;
 if(!force&&!p.system){deliveryResult='Shown in Project 182. Device alerts are off.';updateDeviceStatus();return false}
 if(!notificationSupported()||Notification.permission!=='granted'){deliveryResult='Shown in Project 182. Device permission is not granted.';updateDeviceStatus();return false}
 const title='Project 182 · '+(p.preview?x.sender:'New signal'),options={body:p.preview?x.text:'Open Project 182 to read your signal.',tag:'project182-'+deliveryId,icon:'./icon-192.png',data:{url:'./'}};
 try{
   if(swReg){await swReg.showNotification(title,options)}else{new Notification(title,options)}
   deliveryResult='Notification handed to your device. OS settings decide whether a banner appears.';updateDeviceStatus();return true
 }catch(e){deliveryResult='Device notification failed ('+(e.name||'browser restriction')+'). In-page alerts still work.';updateDeviceStatus();return false}
}
function emitSignal(x,system=false){let deliveryId=id();S.inbox.unshift({...x,id:deliveryId,time:Date.now()});S.inbox=S.inbox.slice(0,80);S.signalPrefs.lastDelivery=Date.now();save();notify(x.text,x.sender,x.source);renderInbox();chime();if(system){systemNotify(x,false,deliveryId);if(window.Project182Push)window.Project182Push.forward(x,deliveryId).catch(()=>{})}else{deliveryResult='Shown in Project 182.';updateDeviceStatus()}}
function renderInbox(){let x=S.inbox[0];if(x){$('signalPreview').textContent=x.text;$('signalBy').textContent=x.sender+' · '+x.source}$('signalInbox').innerHTML=S.inbox.length?S.inbox.map(x=>'<article><b>'+esc(x.sender)+'</b><p>'+esc(x.text)+'</p><small>'+esc(when(x.time))+' · '+esc(x.source)+'</small></article>').join(''):'<p>Your signals will collect here.</p>';let p=S.signalPrefs;$('signalStatus').textContent=S.reminders?'Signals active · '+p.min+'–'+p.max+' min':'Signals paused';updateDeviceStatus();}
$('signalNow').onclick=()=>emitSignal(signalCandidate(),true);$('clearInbox').onclick=()=>{if(confirm('Clear the signal history?')){S.inbox=[];save();$('signalPreview').textContent='Return to the next thing that is yours to do.';$('signalBy').textContent='Thea · Project 182 coach';renderInbox()}};
$('deviceTest').onclick=async()=>{
 let granted=notificationSupported()&&Notification.permission==='granted';if(!granted)granted=await enableDevice();else{S.signalPrefs.system=true;save()}
 if(S.signalPrefs.sound)await unlockAudio();
 emitSignal({sender:'Device test',text:'Project 182 is running. This is a test signal from your own device.',source:'Delivery test'},false);
 if(granted)await systemNotify({sender:'Device test',text:'Project 182 test successful: your active device received a notification request.'},true);
};
$('signalConfig').onclick=()=>{let p=S.signalPrefs;show('Signal settings',
 sel('enabled','Random signals',[['yes','On'],['no','Off']],S.reminders?'yes':'no')+
 field('min','Minimum interval (minutes)',p.min,'number','required min="1" max="240"')+
 field('max','Maximum interval (minutes)',p.max,'number','required min="1" max="480"')+
 field('start','Delivery window starts',p.start,'time','required')+field('end','Delivery window ends (same time = all day)',p.end,'time','required')+
 sel('reflections','Imagined future / past / relationship reflections',[['yes','Include clearly labeled reflections'],['no','Only local coaching and saved real notes']],p.reflections?'yes':'no')+
 sel('blocks','Schedule start reminders',[['yes','On'],['no','Off']],p.blockAlerts?'yes':'no')+
 sel('system','Device notifications',[['yes','On (requires permission)'],['no','Off']],p.system?'yes':'no')+
 sel('preview','Device notification content',[['yes','Show the actual message'],['no','Keep messages private in the app']],p.preview?'yes':'no')+
 sel('sound','In-page chime',[['yes','On (while page is running)'],['no','Off']],p.sound?'yes':'no')+
 '<p style="margin-top:16px">On iPhone, install Project 182 to your Home Screen from Safari, open it, and request permission here. On desktop, allow browser notifications. A suspended or closed page cannot reliably deliver alerts; missed signals are recovered on return.</p><button class="mini" type="button" id="enableSystem" style="margin-top:12px">Enable device notifications</button><p id="permissionStatus" style="font-size:13px;margin-top:8px">'+(notificationSupported()?'Permission: '+Notification.permission:'Device notifications unavailable in this browser')+'</p>',
 'Save settings',f=>{if(+f.get('max')<+f.get('min')){alert('Maximum must be at least the minimum.');return false}S.reminders=f.get('enabled')==='yes';Object.assign(p,{min:+f.get('min'),max:+f.get('max'),start:f.get('start'),end:f.get('end'),reflections:f.get('reflections')==='yes',blockAlerts:f.get('blocks')==='yes',system:f.get('system')==='yes'&&notificationSupported()&&Notification.permission==='granted',preview:f.get('preview')==='yes',sound:f.get('sound')==='yes'});if(p.sound)unlockAudio();scheduleSignal();renderInbox()});
 $('enableSystem').onclick=async()=>{let granted=await enableDevice();$('f_system').value=granted?'yes':'no';$('permissionStatus').textContent=deliveryResult}
};
function withinWindow(){let p=S.signalPrefs,a=mins(p.start),b=mins(p.end),n=nowMin();return a===b?true:a<b?n>=a&&n<b:n>=a||n<b}
let signalBusy=false;
function signalTick(){
 if(signalBusy)return;signalBusy=true;
 try{
 ensure();let p=S.signalPrefs,now=Date.now();
 if(S.reminders&&!p.nextAt)scheduleSignal();
 // Use wall-clock deadlines instead of counting timer ticks; suspended tabs catch up once on return.
 if(S.reminders&&now>=p.nextAt){if(withinWindow()){emitSignal(signalCandidate(),true);scheduleSignal()}else{scheduleSignal()}}
 if(p.blockAlerts&&withinWindow()){
  let k=dateKey(),n=nowMin();
  let due=sortBlocks(k).filter(b=>!b.done&&mins(b.start)<=n&&n<mins(b.end)&&!S.alerted.includes(k+'-'+b.id));
  // If resumed mid-block, deliver the current block rather than flooding missed notifications.
  if(due.length){let b=due[due.length-1];due.forEach(x=>S.alerted.push(k+'-'+x.id));S.alerted=S.alerted.slice(-500);emitSignal({sender:'Schedule',text:'Time for '+b.title+' · '+pretty(b.start)+' – '+pretty(b.end),source:'Your planned time block'},true)}
 }
 let cap=S.capsules.find(c=>c.unlock<=dateKey()&&!c.notified);if(cap&&withinWindow()){cap.notified=true;emitSignal({sender:'Time capsule',text:'Your letter “'+cap.title+'” is ready to open.',source:'Letter from '+cap.created},true)}
 updateNext();let line=$('nowLine');if(line)line.style.top=nowMin()*.8+'px';updateDeviceStatus();
 }finally{signalBusy=false}
}
const assistantWelcome='Welcome back. I can help you structure the next hour, review your progress, build tomorrow’s plan, or return to the work when you feel pulled away. What do you need?';
function renderChat(){$('theaChat').innerHTML='<div class="thea-msg">'+esc(assistantWelcome)+'</div>'+S.chat.slice(-30).map(x=>'<div class="thea-msg '+(x.role==='you'?'you':'')+'">'+esc(x.text)+'</div>').join('');$('theaChat').scrollTop=$('theaChat').scrollHeight}
function navigate(id){$(id).scrollIntoView({behavior:'smooth'});$('theaPanel').hidden=true;$('theaFab').hidden=false}
function answer(q){let t=q.toLowerCase().trim(),u=upcoming(),list=sortBlocks(dateKey()),done=list.filter(x=>x.done).length;if(/plan.*(day|tomorrow|week)|schedule|time block/.test(t)){let k=t.includes('tomorrow')?addDays(dateKey(),1):dateKey();pickDay(k);setTimeout(()=>{navigate('schedule');if(!blocks(k).length)$('suggestDay').click()},200);return 'Let’s give '+(k===dateKey()?'today':'tomorrow')+' a shape. I’m opening the schedule. You can load an editable suggested day or plot your own time blocks.'}
 if(/next|what.*do|right now/.test(t)){return u?(u.active?'Your scheduled block right now is ':'Your next scheduled block is ')+u.b.title+' at '+pretty(u.b.start)+' on '+human(u.k)+'. '+(u.b.note||'Choose one concrete action, then give it your attention.'):'There is no upcoming block in the next seven days. Add one manageable block to the schedule, or begin with a focused 20-minute study session.'}
 if(/progress|hours|review|evidence|how.*doing/.test(t)){let c=S.compass[dateKey()]||{};return fmt(todayWork())+' focused hours today; '+fmt(campaign())+' of '+S.target+' campaign hours. '+done+' of '+list.length+' scheduled blocks complete. '+pillars.filter(([k])=>c[k]).length+' commitments recorded. Those are observations, not a judgment. Pick the next achievable action.'}
 if(/start.*(timer|work)|timer/.test(t)){setTimeout(()=>{navigate('home');if(!S.active)open('start')},200);return S.active?'Your timer is already running. Keep it honest.':'I’m opening the focus timer. Choose the activity before starting.'}
 if(/focus|distract|overwhelm|escape|urge|fail|stuck|reset|tired|rest|anxious/.test(t)){let r=/tired|rest/.test(t)?'I need rest':/overwhelm|anxious/.test(t)?'I’m overwhelmed':/escape|urge/.test(t)?'I want to go out or escape':'I’m avoiding the first step';choice=r;step=0;renderReset();setTimeout(()=>navigate('reset'),250);return 'We can reset instead of abandoning the day. I’m opening the reset room for you. Start small; the plan is allowed to change.'}
 
 if(/letter|future|past|capsule/.test(t)){setTimeout(()=>navigate('capsules'),200);return 'Use a time capsule to write what you want your later self to remember. Write in your own voice, and set a date to open it.'}
 if(/money|rent|financial|debt/.test(t)){setTimeout(()=>navigate('money'),200);return 'The financial ground is about actual recorded progress. I’m taking you to housing and repayment tracking. Prioritize essentials and keep the records honest.'}
 if(/vision|why|meaning|source/.test(t)){setTimeout(()=>navigate('horizon'),200);return 'Remember that the destination is not just income. It is the freedom to live, make things, and connect with others. Keep one space for what matters.'}
 if(/hello|hey|hi\b/.test(t))return 'I’m here. Tell me whether you want to plan, focus, reset, or review your progress.';
 return 'I’m a local planning guide rather than a live language model. Try “What’s next?”, “Plan tomorrow”, “Review progress”, “I’m overwhelmed”, “Start timer”, or “Time capsule”. I can use the data you have recorded here.';
}
function ask(q){if(!q.trim())return;S.chat.push({id:id(),role:'you',text:q.trim()},{id:id(),role:'thea',text:answer(q)});S.chat=S.chat.slice(-40);save();renderChat()}
function showThea(){$('theaPanel').hidden=false;$('theaFab').hidden=true;renderChat();$('theaInput').focus()}
$('theaClose').onclick=()=>{$('theaPanel').hidden=true;$('theaFab').hidden=false};$('theaForm').onsubmit=e=>{e.preventDefault();let q=$('theaInput').value;$('theaInput').value='';ask(q)};
document.addEventListener('click',e=>{let x=e.target.closest('[data-pick-day],[data-slot],[data-edit-block],[data-heat],[data-reset],[data-open-capsule],[data-delete-capsule],[data-jump-assistant],[data-ask]');if(!x)return;if(x.dataset.pickDay)pickDay(x.dataset.pickDay);if(x.dataset.slot)editBlock(null,x.dataset.slot);if(x.dataset.editBlock){let b=blocks(selected).find(b=>b.id===x.dataset.editBlock);if(b)editBlock(b)}if(x.dataset.heat){compassDay=x.dataset.heat;renderCompass()}if(x.dataset.reset){choice=x.dataset.reset;step=0;renderReset()}if(x.dataset.openCapsule){let c=S.capsules.find(c=>c.id===x.dataset.openCapsule);if(c&&c.unlock<=dateKey())show(esc(c.title),'<p>'+esc(c.voice)+' · Written '+esc(c.created)+'</p><p style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:15px;color:var(--ink)">'+esc(c.text)+'</p>')}if(x.dataset.deleteCapsule&&confirm('Remove this letter permanently?')){S.capsules=S.capsules.filter(c=>c.id!==x.dataset.deleteCapsule);save();renderCapsules()}if(x.hasAttribute('data-jump-assistant'))showThea();if(x.dataset.ask)ask(x.dataset.ask)});
document.addEventListener('keydown',e=>{if(e.target.dataset.slot&&(e.key==='Enter'||e.key===' ')){e.preventDefault();editBlock(null,e.target.dataset.slot)}});
document.addEventListener('change',e=>{if(e.target.dataset.doneBlock){let b=blocks(selected).find(b=>b.id===e.target.dataset.doneBlock);if(b){b.done=e.target.checked;save();renderSchedule()}}if(e.target.dataset.pillar&&compassDay<=dateKey()){S.compass[compassDay]={...S.compass[compassDay],[e.target.dataset.pillar]:e.target.checked};save();renderCompass()}});
const oldRender=render;render=function(){ensure();oldRender();renderSchedule();renderCompass();renderInbox();renderCapsules();renderChat()};
renderSchedule(true);renderCompass();renderReset();renderCapsules();renderInbox();renderChat();if(!S.signalPrefs.nextAt)scheduleSignal();setInterval(signalTick,5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(wakeWanted&&!wakeLock)holdAwake();signalTick();renderSchedule()}else updateDeviceStatus()});window.addEventListener('focus',signalTick);window.addEventListener('pageshow',signalTick);window.addEventListener('online',signalTick);document.addEventListener('click',()=>{if(S.signalPrefs.sound&&(!audioContext||audioContext.state!=='running'))unlockAudio()},{passive:true});window.addEventListener('storage',()=>{ensure();renderSchedule();renderInbox();renderCompass();renderCapsules()});
})();
