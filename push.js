'use strict';
(()=>{
const key='project182.push.local.v1';
let pref={deviceId:crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2),send:true,preview:true,connected:false};try{pref={...pref,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
const write=()=>{try{localStorage.setItem(key,JSON.stringify(pref))}catch{}};
write();$('pushSend').checked=pref.send;$('pushPreview').checked=pref.preview;
const status=t=>{$('pushStatus').textContent=t;$('pushStop').hidden=!pref.connected;$('pushEnable').textContent=pref.connected?'Refresh connection':'Connect this device'};
async function api(route,data){
 let r=await fetch('./api/push/'+route,{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:data?{'Content-Type':'application/json'}:undefined,body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(14000)});
 let v;try{v=await r.json()}catch{throw Error('Open the private hosted app to use cloud alerts.')}
 if(!r.ok)throw Error(v.error||'Cloud alert unavailable');return v
}
function decode(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
async function registration(){
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Web Push is unavailable here. On iPhone, open the app from your Home Screen.');
 let r=await navigator.serviceWorker.register('./sw.js');if(!r.active){r=await Promise.race([navigator.serviceWorker.ready,new Promise((_,rej)=>setTimeout(()=>rej(Error('Notification setup is loading. Try again.')),5000))])}return r
}
async function registerExisting(){
 let reg=await registration(),sub=await reg.pushManager.getSubscription();
 if(!sub)throw Error('No active device subscription. Select Connect this device.');
 await api('subscribe',{deviceId:pref.deviceId,subscription:sub.toJSON(),preview:pref.preview});pref.connected=true;write();status('Device connected. Alerts can arrive when another Project 182 browser sends a signal.');
}
$('pushEnable').onclick=async()=>{
 try{
  if(!('Notification' in window))throw Error('This browser lacks notification access. Install the app to the iPhone Home Screen first.');
  let perm=Notification.permission;if(perm!=='granted')perm=await Notification.requestPermission();
  if(perm!=='granted')throw Error('Allow notifications in your browser or device settings first.');
  S.signalPrefs.system=true;save();
  const reg=await registration(),{publicKey}=await api('key');
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(publicKey)});
  await api('subscribe',{deviceId:pref.deviceId,subscription:sub.toJSON(),preview:pref.preview});pref.connected=true;write();status('Device connected. Test cloud delivery to verify this device can receive an alert.');
 }catch(e){status(e.message||'Could not connect this device.')}
};
$('pushStop').onclick=async()=>{
 try{await api('unsubscribe',{deviceId:pref.deviceId});try{let r=await registration(),s=await r.pushManager.getSubscription();if(s)await s.unsubscribe()}catch{}pref.connected=false;write();status('Device disconnected from cloud delivery.');}catch(e){status(e.message)}
};
$('pushSend').onchange=e=>{pref.send=e.target.checked;write();status(pref.send?'This browser will forward generated signals to connected devices.':'Cross-device forwarding paused on this browser.');};
$('pushPreview').onchange=async e=>{pref.preview=e.target.checked;write();if(pref.connected)try{await registerExisting()}catch(err){status(err.message)}};
$('pushTest').onclick=async()=>{try{let result=await api('send',{deviceId:pref.deviceId,eventId:crypto.randomUUID?crypto.randomUUID():id(),sender:'Cloud test',text:'Your Project 182 cross-device alert is working. Return to the next step.',includeSelf:true});status(result.accepted?'Push provider accepted '+result.accepted+' test alert'+(result.accepted===1?'':'s')+'. Check your connected device(s).':result.targets?'No push provider accepted the test; try reconnecting.':'No connected devices. Connect your iPhone or other device first.')}catch(e){status(e.message)}};
window.Project182Push={async forward(x,eventId){if(!pref.send||!navigator.onLine)return;try{let r=await api('send',{deviceId:pref.deviceId,eventId,sender:x.sender,text:x.text,includeSelf:false});if(r.targets)status('Cross-device request: '+r.accepted+' accepted, '+r.failed+' failed.');}catch(e){status('Cross-device alert not sent: '+e.message)}}};
api('status').then(r=>status(r.devices?r.devices+' connected device'+(r.devices===1?'':'s')+' · '+(pref.connected?'this device connected':'connect this device to receive alerts'):'No connected devices yet. Connect your phone first.')).catch(()=>status('Cloud notification setup unavailable here; active browser notifications still work.'));
if(pref.connected)registerExisting().catch(e=>{status('Reconnect this device: '+e.message)});
})();
