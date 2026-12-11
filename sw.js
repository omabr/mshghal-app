// يخلي التطبيق يفتح بسرعة ويتثبت كتطبيق على الشاشة. البيانات دايماً من الإنترنت.
const C = 'ghurza-v5';
const FILES = ['./', 'index.html', 'styles.css', 'config.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'js/app.js', 'js/core.js', 'js/db.js', 'js/logic.js', 'js/ui.js', 'js/forms.js', 'js/pages-inv.js', 'js/pages-orders.js', 'js/pages-misc.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // الشبكة أولاً، والنسخة المحفوظة لما ينقطع النت
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
