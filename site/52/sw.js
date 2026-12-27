// When you change a file, raise the ?v= number in index.html and NAME below.
// Always tries the network first, so changes show up right away. The saved copy is only for when you're offline.
const NAME="stops52-v6",FILES=["./","app.css","art.js","data.js","app.js","manifest.webmanifest","icon-192.png","fonts/figtree.woff2","fonts/limelight.woff2"];
self.addEventListener("install",e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("stops52-")&&n!=NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!="GET"||u.origin!=location.origin)return;
 e.respondWith(fetch(e.request,e.request.mode=="navigate"?{}:{cache:"no-cache"}).then(r=>{if(r.ok&&r.status==200){const c=r.clone();e.waitUntil(caches.open(NAME).then(k=>k.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode=="navigate"?caches.match("./"):Response.error()))))});
