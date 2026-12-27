/* Wolfsweg Service Worker: App offline, Audiodateien beim ersten Abspielen speichern */
const V = 'wolfsweg-v21';
const CORE = ['./', 'index.html', 'app.css', 'manifest.json', 'js/core.js', 'js/sync.js', 'data/config.js', 'js/coach.js', 'js/s_main.js', 'js/s_words.js', 'js/s_story.js', 'js/s_speak.js', 'js/s_job.js',
  'data/words.js', 'data/topics.js', 'data/emoji.js', 'data/phrases.js', 'data/stories.js', 'data/days.js', 'data/interview.js', 'data/content.js', 'data/scenes.js', 'audio/index.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== 'wolfsweg-audio').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/audio/') && u.pathname.endsWith('.mp3')) { e.respondWith(caches.open('wolfsweg-audio').then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) { const cl = n.clone(); c.put(e.request, cl); } return n; })))); return; }
  e.respondWith(fetch(e.request).then(n => { if (n.ok) { const cl = n.clone(); caches.open(V).then(c => c.put(e.request, cl)); } return n; }).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())))); });
