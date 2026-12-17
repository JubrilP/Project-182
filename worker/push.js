/* RFC 8291 encrypted Web Push, VAPID ES256 (RFC 8292). No push credentials reach the browser. */
const enc = new TextEncoder();
export function unb64(value){if(typeof value!=='string'||!/^[A-Za-z0-9_-]+$/.test(value))throw Error('Invalid base64url');return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4)),c=>c.charCodeAt(0))}
export function b64(value){let s='';for(const x of new Uint8Array(value))s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export function concat(...arrays){let out=new Uint8Array(arrays.reduce((n,a)=>n+a.length,0)),offset=0;for(const a of arrays){out.set(a,offset);offset+=a.length}return out}
async function hkdf(ikm,salt,info,bits){const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,bits))}
export async function webPushEncrypt(subscription,payload){
 const ua=unb64(subscription.p256dh),auth=unb64(subscription.auth);
 if(ua.length!==65||ua[0]!==4||auth.length!==16)throw Error('Invalid subscription keys');
 const peer=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const ephemeral=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const serverKey=new Uint8Array(await crypto.subtle.exportKey('raw',ephemeral.publicKey));
 const secret=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:peer},ephemeral.privateKey,256));
 const ikm=await hkdf(secret,auth,concat(enc.encode('WebPush: info\0'),ua,serverKey),256),salt=crypto.getRandomValues(new Uint8Array(16));
 const cek=await hkdf(ikm,salt,enc.encode('Content-Encoding: aes128gcm\0'),128),nonce=await hkdf(ikm,salt,enc.encode('Content-Encoding: nonce\0'),96);
 const data=concat(enc.encode(payload),new Uint8Array([2]));if(data.length+16>=4096)throw Error('Push payload too large');
 const aes=await crypto.subtle.importKey('raw',cek,{name:'AES-GCM'},false,['encrypt']);
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,tagLength:128},aes,data));
 const rs=new Uint8Array(4);new DataView(rs.buffer).setUint32(0,4096,false);
 return concat(salt,rs,new Uint8Array([65]),serverKey,encrypted);
}
export function allowedPushEndpoint(value){
 try{const u=new URL(value),h=u.hostname.toLowerCase();return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.href.length<3000&&(h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h.endsWith('.notify.windows.com')||h==='notify.windows.com')}catch{return false}
}
async function vapidAuth(endpoint,keys,subject){
 const u=new URL(endpoint),h=b64(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'}))),p=b64(enc.encode(JSON.stringify({aud:u.origin,exp:Math.floor(Date.now()/1000)+3600,sub:subject})));
 const signing=await crypto.subtle.importKey('jwk',keys.private,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signing,enc.encode(h+'.'+p));return 'vapid t='+h+'.'+p+'.'+b64(sig)+', k='+keys.public;
}
async function sendPush(sub,keys,payload,subject){
 if(!allowedPushEndpoint(sub.endpoint))return {status:400};
 try{
 const body=await webPushEncrypt(sub,JSON.stringify(payload)),authorization=await vapidAuth(sub.endpoint,keys,subject);
 const r=await fetch(sub.endpoint,{method:'POST',redirect:'error',headers:{Authorization:authorization,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'120',Urgency:'normal'},body,signal:AbortSignal.timeout(10000)});
 return {status:r.status,accepted:r.ok};
 }catch{return {status:0,accepted:false}}
}
function pushJson(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}
export async function pushRoute(request,env){
 const uid=request.headers.get('oai-authenticated-user-id');if(!uid)return pushJson({error:'Sign in to Project 182.'},401);
 const url=new URL(request.url);let keys;try{keys=JSON.parse(env.PROJECT182_VAPID);if(unb64(keys.public).length!==65||!keys.private)throw Error()}catch{return pushJson({error:'Cloud notifications are not configured.'},503)}
 if(!env.DB)return pushJson({error:'Cloud storage unavailable.'},503);
 if(request.method==='GET'&&url.pathname==='/api/push/key')return pushJson({publicKey:keys.public});
 if(request.method==='GET'&&url.pathname==='/api/push/status'){const row=await env.DB.prepare('SELECT count(*) AS count FROM project182_push_devices WHERE user_id = ?').bind(uid).first();return pushJson({devices:row?.count||0})}
 if(request.method!=='POST')return pushJson({error:'Method not allowed.'},405);
 const origin=request.headers.get('origin'),site=request.headers.get('sec-fetch-site');if((origin&&origin!==url.origin)||(site&&site!=='same-origin'&&site!=='none')||!request.headers.get('content-type')?.startsWith('application/json'))return pushJson({error:'Same-origin JSON requests only.'},403);
 let input;try{const raw=await request.text();if(raw.length>15000)throw Error();input=JSON.parse(raw)}catch{return pushJson({error:'Invalid request.'},400)}
 if(!input||typeof input.deviceId!=='string'||!/^[a-zA-Z0-9_-]{12,100}$/.test(input.deviceId))return pushJson({error:'Invalid device.'},400);
 const d=input.deviceId,db=env.DB,now=Date.now();
 if(url.pathname==='/api/push/subscribe'){
 const s=input.subscription;
 if(!s||!allowedPushEndpoint(s.endpoint))return pushJson({error:'Unsupported push provider.'},400);
 try{if(unb64(s.keys.p256dh).length!==65||unb64(s.keys.auth).length!==16)throw Error();await crypto.subtle.importKey('raw',unb64(s.keys.p256dh),{name:'ECDH',namedCurve:'P-256'},false,[])}catch{return pushJson({error:'Invalid subscription.'},400)}
 const count=await db.prepare('SELECT count(*) AS count FROM project182_push_devices WHERE user_id = ? AND device_id != ?').bind(uid,d).first();
 if(count.count>=8)return pushJson({error:'Maximum of eight connected devices.'},409);
 // The current authenticated account owns this subscription only.
 await db.prepare('INSERT INTO project182_push_devices (user_id,device_id,endpoint,p256dh,auth,preview,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(user_id,device_id) DO UPDATE SET endpoint=excluded.endpoint,p256dh=excluded.p256dh,auth=excluded.auth,preview=excluded.preview,updated_at=excluded.updated_at').bind(uid,d,s.endpoint,s.keys.p256dh,s.keys.auth,input.preview===true?1:0,now).run();
 return pushJson({ok:true});
 }
 if(url.pathname==='/api/push/unsubscribe'){await db.prepare('DELETE FROM project182_push_devices WHERE user_id = ? AND device_id = ?').bind(uid,d).run();return pushJson({ok:true})}
 if(url.pathname!=='/api/push/send')return pushJson({error:'Not found.'},404);
 if(typeof input.eventId!=='string'||!/^[-a-zA-Z0-9_]{5,100}$/.test(input.eventId)||typeof input.text!=='string'||typeof input.sender!=='string')return pushJson({error:'Invalid notification.'},400);
 const rate=await db.prepare('SELECT count(*) AS count FROM project182_push_events WHERE user_id = ? AND created_at > ?').bind(uid,now-60000).first();
 if(rate.count>=10)return pushJson({error:'Notification rate limit reached.'},429);
 const event=d+'-'+input.eventId;
 const inserted=await db.prepare('INSERT OR IGNORE INTO project182_push_events (user_id,event_id,created_at) VALUES (?,?,?)').bind(uid,event,now).run();
 if(inserted.meta?.changes!==1)return pushJson({accepted:0,duplicate:true});
 await db.prepare('DELETE FROM project182_push_events WHERE user_id = ? AND created_at < ?').bind(uid,now-86400000).run();
 const query=input.includeSelf===true?'SELECT * FROM project182_push_devices WHERE user_id = ?':'SELECT * FROM project182_push_devices WHERE user_id = ? AND device_id != ?';
 const list=(await (input.includeSelf===true?db.prepare(query).bind(uid):db.prepare(query).bind(uid,d)).all()).results||[];
 let accepted=0,failed=0;
 await Promise.all(list.map(async s=>{const content=s.preview?{title:'Project 182 · '+input.sender.slice(0,100),body:input.text.slice(0,500),tag:'p182-'+event}:{title:'Project 182 · New signal',body:'Open the app to read your latest signal.',tag:'p182-'+event};
  const sent=await sendPush(s,keys,content,url.origin);if(sent.accepted)accepted++;else failed++;
  if(sent.status===404||sent.status===410)await db.prepare('DELETE FROM project182_push_devices WHERE user_id = ? AND device_id = ?').bind(uid,s.device_id).run()
 }));
 return pushJson({accepted,failed,targets:list.length});
}
