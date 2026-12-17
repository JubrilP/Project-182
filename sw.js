self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    let c=cs.find(c=>c.url.startsWith(self.registration.scope));
    return c?c.focus():self.clients.openWindow(self.registration.scope);
  }));
});
self.addEventListener('push',e=>{
  let p;try{p=e.data.json()}catch{p={title:'Project 182',body:'Open Project 182 to read a new signal.'}}
  e.waitUntil(self.registration.showNotification(String(p.title||'Project 182').slice(0,140),{body:String(p.body||'').slice(0,800),tag:String(p.tag||'project182-signal').slice(0,150),icon:'./icon-192.png',data:{url:'./'}}))
});
