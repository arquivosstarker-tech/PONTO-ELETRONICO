const CACHE='starker-v26';
const ASSETS=["./css/password-toggle.css", "./js/password-toggle.js", "./", "./index.html", "./manifest.json", "./icon.svg", "./assets/starker-logo.png", "./assets/login-background.jpg", "./js/photo-label.js", "./js/install-app.js", "./css/install-app.css", "./js/auth.js", "./js/bank-hours.js", "./js/cadastros.js", "./js/calendar.js", "./js/camera.js", "./js/config.js", "./js/core.js", "./js/crud-actions.js", "./js/daily.js", "./js/employee-status.js", "./js/frequency.js", "./js/jornadas.js", "./js/menu-icons.js", "./js/navigation.js", "./js/offline.js", "./js/pending-store.js", "./js/reports.js", "./js/save-guard.js", "./js/startup.js", "./js/storage.js", "./js/team-locations.js", "./js/workplaces.js", "./css/base.css", "./css/login.css", "./css/menu-icons.css", "./css/theme.css", "./css/workplaces.css", "./css/mobile.css", "./js/mobile.js", "./assets/icon-192.png", "./assets/icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('starker-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
    if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
    e.respondWith(caches.open(CACHE).then(async c=>{
        const hit=await c.match(e.request,{ignoreSearch:true});
        if(hit)return hit;
        try{return await fetch(e.request);}catch(err){if(e.request.mode==='navigate')return c.match('./index.html');throw err;}
    }));
});
