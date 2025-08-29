
self.addEventListener('install',e=>{
  e.waitUntil(caches.open('vnoobs-v1').then(c=>c.addAll([
    './','./index.html','./styles.css','./app.js','./icon-192.png','./icon-512.png','./favicon.png','./apple-touch-icon.png'
  ])));
});
self.addEventListener('fetch',e=>{
  e.respondWith(caches.match(e.request).then(r=>r || fetch(e.request)));
});
