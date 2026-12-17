/* Pure sync merge: preserve independent changes; resolve simultaneous edits deterministically. */
((root)=>{
const FIELDS=['version','start','target','days','tone','sessions','active','tasks','checkins','notes','messages','repayments','debtTarget','rent','sale','seen','schedule','compass','capsules','inbox','resetLog','chat'];
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const itemKey=x=>typeof x==='string'?'s:'+x:isObj(x)&&typeof x.id==='string'?'i:'+x.id:'v:'+JSON.stringify(x);
const orderedSets=new Set(['inbox','chat','sessions','notes','messages','repayments','capsules','resetLog','seen']);
function merge(base,local,remote,path=[]){
 if(equal(local,base))return clone(remote);
 if(equal(remote,base)||equal(local,remote))return clone(local);
 // Atomic editor records (replacing the active timer is one operation).
 if(path[0]==='active'||path[0]==='sale')return clone(local);
 if(Array.isArray(local)&&Array.isArray(remote)){
  if(path[0]==='tasks')return clone(local);
  const before=Array.isArray(base)?base:[], bm=new Map(before.map(x=>[itemKey(x),x])),lm=new Map(local.map(x=>[itemKey(x),x])),rm=new Map(remote.map(x=>[itemKey(x),x]));
  const order=[...new Set([...lm.keys(),...rm.keys()])], result=[];
  for(const k of order){let out=merge(bm.get(k),lm.get(k),rm.get(k),path.concat(k));if(out!==undefined)result.push(out)}
  if(path[0]==='inbox')return result.sort((a,b)=>(b.time||0)-(a.time||0)).slice(0,80);
  if(path[0]==='sessions')return result.sort((a,b)=>(a.start||0)-(b.start||0));
  if(path[0]==='chat')return result.slice(-40);
  return result;
 }
 if(isObj(local)&&isObj(remote)){
  const prior=isObj(base)?base:{}, out={};
  for(const k of new Set([...Object.keys(local),...Object.keys(remote)])){
   if(k==='__proto__'||k==='constructor'||k==='prototype')continue;
   const v=merge(prior[k],local[k],remote[k],path.concat(k));if(v!==undefined)out[k]=v;
  }return out;
 }
 // A local intentional deletion or conflicting local update wins; unchanged remote data was handled above.
 return clone(local);
}
function shared(s){const out={};for(const k of FIELDS)if(s[k]!==undefined)out[k]=clone(s[k]);return out}
root.Project182Sync={merge,shared,equal,clone,FIELDS};
})(typeof globalThis==='object'?globalThis:this);
