self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    let c=cs.find(c=>c.url.startsWith(self.registration.scope));
    return c?c.focus():self.clients.openWindow(self.registration.scope);
  }));
});
