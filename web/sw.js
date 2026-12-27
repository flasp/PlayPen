// Keeps the whole app on the device, so it opens offline. tools/website.py fills in the version and the file list.
const VERSION='__VERSION__',FILES=__FILES__,CACHE='playpen-'+VERSION;
// Every file comes from the same version: a new one is only used once all of it has arrived.
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await Promise.all(FILES.map(async f=>{const r=await fetch(f+'?v='+VERSION,{cache:'reload'});if(!r.ok)throw Error(f+' '+r.status);await c.put(f,r)}));
  await self.skipWaiting();   // the page has loaded all its scripts by now, so the next opening gets the new version
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('playpen-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>await(await caches.open(CACHE)).match(r.mode==='navigate'?'index.html':r,{ignoreSearch:true})||fetch(r))());
});
