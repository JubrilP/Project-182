'use strict';
(()=>{
const C=window.Project182Sync, BASE='project182.sync.v2';
let bookmark={revision:0,state:null,updatedAt:null};
try{const x=JSON.parse(localStorage.getItem(BASE));if(x&&Number.isSafeInteger(x.revision))bookmark=x}catch{}
let syncing=false,pending=null,applying=false,connected=false,lastError='',lastSuccess=bookmark.updatedAt,requestAgain=false;
const fallback=()=>C.shared({...fresh(),schedule:{},compass:{},capsules:[],inbox:[],resetLog:[],chat:[]});
function status(label,kind,detail){connected=kind==='online';lastError=detail||'';$('syncLabel').textContent=label;$('syncDot').className='sync-dot '+kind}
function remember(next){bookmark=next;try{localStorage.setItem(BASE,JSON.stringify(next))}catch{}}
function current(){return C.shared(S)}
function apply(state){
 if(C.equal(current(),state))return;
 // Device-level notification permissions, intervals and alert history are intentionally local.
 applying=true;try{S={...S,...C.clone(state)};originalSave();render()}finally{applying=false}
}
const originalSave=save;
save=function(){originalSave();if(!applying){if(syncing)requestAgain=true;else if(!bookmark.state||!C.equal(current(),bookmark.state))queue(600)}};
function queue(delay=1000){clearTimeout(pending);pending=setTimeout(run,delay)}
async function request(method,body){
 const r=await fetch('./api/sync',{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)});
 if(r.status===401)throw Error('Sign in with ChatGPT to synchronize.');
 if(r.status===413)throw Error('Local data is too large for automatic sync. Export a backup.');
 let value;try{value=await r.json()}catch{throw Error('Cloud sync unavailable here. Local data is saved.')}
 if(!r.ok&&r.status!==409)throw Error(value.error||'Cloud temporarily unavailable.');
 return {status:r.status,...value};
}
async function run(){
 if(syncing){requestAgain=true;return}
 if(location.protocol==='file:'){status('Local only','waiting','Open the private hosted site to synchronize.');return}
 if(!navigator.onLine){status('Offline','waiting','Your changes are saved locally and will sync when connected.');return}
 syncing=true;requestAgain=false;status('Syncing','waiting','');
 try{
  let remote=await request('GET'), mergeBase=bookmark.state||fallback();
  for(let i=0;i<3;i++){
   let local=current(), base=mergeBase;
   let merged=remote.state?C.merge(base,local,remote.state):local;
   // Avoid rebuilding the interface while a form is being edited; retry after it closes.
   if(modal.open&&!C.equal(local,merged)){status('Pending','waiting','Cloud changes will apply when this dialog closes.');return}
   // Adopt remote and any independent local edits. Preserve the base only after server confirms.
   apply(merged);
   if(remote.state&&C.equal(merged,remote.state)){
    remember({state:remote.state,revision:remote.revision,updatedAt:remote.updatedAt});lastSuccess=Date.now();status('Synced','online','Private cloud up to date.');return;
   }
   const sent=current(),res=await request('PUT',{revision:remote.revision,state:sent});
   if(res.status===409){mergeBase=remote.state||mergeBase;remote=res;continue}
   remember({state:sent,revision:res.revision,updatedAt:res.updatedAt}); lastSuccess=Date.now();status('Synced','online','Private cloud up to date.');return;
  }
  status('Pending','waiting','Another device made changes. Retrying shortly.');requestAgain=true;
 }catch(e){status('Local only','error',e.message||'Cloud temporarily unavailable.')}
 finally{syncing=false;if(requestAgain||bookmark.state&&!C.equal(current(),bookmark.state))queue(connected?700:5000)}
}
$('syncOpen').onclick=()=>{show('Your private cloud','<p>This site syncs your schedule, journal, focus sessions, compass, time capsules, financial tracking and signal inbox when you sign in to the same ChatGPT account. Notification settings and permissions remain on this device.</p><div class="sync-detail"><strong>Status:</strong> '+esc($('syncLabel').textContent)+'<br>'+esc(lastError||'Connecting to your private cloud.')+'<br><strong>Last successful sync:</strong> '+(lastSuccess?esc(new Date(lastSuccess).toLocaleString()):'Not yet')+'</div><div class="flex" style="margin-top:18px"><button type="button" id="syncNow" class="primary">Sync now</button><button type="button" id="syncExport">Export backup</button></div><p class="xhelp">When offline you can keep working. Independent edits are merged; if two devices edit the same item concurrently, the local changed value takes priority during reconciliation.</p>');$('syncNow').onclick=()=>{modal.close();run()};$('syncExport').onclick=()=>{let u=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='project182-backup-'+dateKey()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}};
setInterval(()=>{if(!document.hidden)run()},15000);window.addEventListener('online',run);window.addEventListener('focus',run);document.addEventListener('visibilitychange',()=>{if(!document.hidden)run()});window.addEventListener('storage',e=>{if(e.key===BASE&&e.newValue)try{bookmark=JSON.parse(e.newValue)}catch{}});
queue(0);
})();
