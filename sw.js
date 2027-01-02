// Hält die App offline verfügbar. Bei Änderungen an der App die Nummer erhöhen.
const CACHE = 'modellgarage-18';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// Texterkennung: groß und unverändert, bleibt deshalb über neue Fassungen hinweg gespeichert.
const OCR = 'mg-ocr-1';
const OCR_FILES = ['tesseract.min.js', 'worker.min.js', 'tesseract-core-simd-lstm.wasm.js', 'eng.traineddata.gz'];
// Zusatzangaben des Webservers (Vary) dürfen das Wiederfinden nicht verhindern.
const LOOSE = { ignoreSearch: true, ignoreVary: true };
const here = f => new URL(f, self.registration.scope).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('modellgarage-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Startseite: immer aus dem Speicher, sonst aus dem Netz, sonst ein verständlicher Hinweis.
async function page(request) {
  try {
    const hit = await caches.match(here('index.html'), LOOSE) || await caches.match(here('./'), LOOSE);
    if (hit) return hit;
  } catch (err) { console.warn(err); }
  try { return await fetch(request); } catch (err) {
    return new Response('<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Modellgarage</title><body style="font:18px/1.5 system-ui;margin:32px"><h1>Offline nicht verfügbar</h1><p>Die App ist auf diesem Gerät gerade nicht gespeichert. Öffne sie einmal mit Internet, danach startet sie wieder ohne. Deine Sammlung ist davon nicht betroffen.</p><p>Gespeichert: ' + (await caches.keys().catch(() => ['nicht lesbar'])).join(', ') + '</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}
async function file(e, name) {
  const hit = await caches.match(e.request, LOOSE).catch(() => null);
  if (hit) return hit;
  const res = await fetch(e.request);
  if (OCR_FILES.includes(name) && res.ok) {
    const copy = res.clone();
    e.waitUntil(caches.open(OCR).then(c => c.put(e.request, copy)));
  }
  return res;
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(e.request.mode === 'navigate' ? page(e.request) : file(e, url.pathname.split('/').pop()));
});
