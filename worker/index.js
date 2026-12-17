/* Worker server. The build appends an immutable map of the web assets. */
const MAX_BYTES = 850000;
const keys = ['version','start','target','days','tone','sessions','active','tasks','checkins','notes','messages','repayments','debtTarget','rent','sale','seen','schedule','compass','capsules','inbox','resetLog','chat'];
const own = (o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function json(value,status=200){return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}
function validState(s){
  if(!s||typeof s!=='object'||Array.isArray(s)||s.version!==1)return false;
  if(Object.keys(s).some(k=>!keys.includes(k)))return false;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s.start)||!Number.isFinite(s.target)||s.target<=0||!Number.isInteger(s.days)||s.days<1||s.days>182)return false;
  if(!['sessions','notes','messages','repayments','seen','capsules','inbox','resetLog','chat'].every(k=>Array.isArray(s[k])))return false;
  if(!['tasks','checkins','schedule','compass'].every(k=>s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k])))return false;
  if(s.active!==null&&(!s.active||!Number.isFinite(s.active.start)||typeof s.active.kind!=='string'))return false;
  if(!Number.isFinite(s.debtTarget)||s.debtTarget<=0||typeof s.rent!=='string')return false;
  return true;
}
async function getRecord(db,uid){const r=await db.prepare('SELECT revision, state, updated_at FROM project182_state WHERE user_id = ?').bind(uid).first();return r?{revision:r.revision,state:JSON.parse(r.state),updatedAt:r.updated_at}:{revision:0,state:null,updatedAt:null}}
export async function syncRoute(request,env){
  const uid=request.headers.get('oai-authenticated-user-id');
  if(!uid)return json({error:'Sign in with ChatGPT to sync.'},401);
  if(!env.DB)return json({error:'Cloud storage is unavailable.'},503);
  if(request.method==='GET')return json(await getRecord(env.DB,uid));
  if(request.method!=='PUT')return json({error:'Method not allowed.'},405);
  const origin=request.headers.get('origin'), url=new URL(request.url), site=request.headers.get('sec-fetch-site');
  if((origin&&origin!==url.origin)||(site&&site!=='same-origin'&&site!=='none')||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Same-origin JSON requests only.'},403);
  let raw;try{if(+(request.headers.get('content-length')||0)>MAX_BYTES)return json({error:'Backup exceeds sync limit.'},413);raw=await request.text();if(new TextEncoder().encode(raw).length>MAX_BYTES)return json({error:'Backup exceeds sync limit.'},413)}catch{return json({error:'Invalid request.'},400)}
  let data;try{data=JSON.parse(raw)}catch{return json({error:'Invalid JSON.'},400)}
  if(!data||!Number.isSafeInteger(data.revision)||data.revision<0||!validState(data.state))return json({error:'Invalid sync data.'},400);
  let serialized;try{serialized=JSON.stringify(data.state)}catch{return json({error:'Invalid data.'},400)}
  const next=data.revision+1, now=Date.now();
  let result;
  if(data.revision===0)result=await env.DB.prepare('INSERT OR IGNORE INTO project182_state (user_id, revision, state, updated_at) VALUES (?, ?, ?, ?)').bind(uid,next,serialized,now).run();
  else result=await env.DB.prepare('UPDATE project182_state SET revision = ?, state = ?, updated_at = ? WHERE user_id = ? AND revision = ?').bind(next,serialized,now,uid,data.revision).run();
  if(result.meta?.changes!==1)return json(await getRecord(env.DB,uid),409);
  return json({revision:next,updatedAt:now});
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  try{
    if(url.pathname==='/api/sync')return await syncRoute(request,env);
    if(url.pathname.startsWith('/api/push/'))return await pushRoute(request,env);
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
    const key=url.pathname==='/'?'/index.html':url.pathname;
    if(!own(ASSETS,key))return new Response('Not found',{status:404});
    const asset=ASSETS[key],body=asset.binary?Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)):asset.data;
    return new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':asset.type,'Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
  }catch(e){console.error('Project 182 request failed',e?.message||'unknown');return json({error:'Temporary service failure. Local progress is safe.'},503)}
}};
