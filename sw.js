// Hält die App offline verfügbar. Bei Änderungen an der App die Nummer erhöhen.
const CACHE = 'modellgarage-10';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// Texterkennung: groß und unverändert, bleibt deshalb über neue Fassungen hinweg gespeichert.
const OCR = 'mg-ocr-1';
const OCR_FILES = ['tesseract.min.js', 'worker.min.js', 'tesseract-core-simd-lstm.wasm.js', 'eng.traineddata.gz'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('modellgarage-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const ocr = OCR_FILES.includes(url.pathname.split('/').pop());
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (ocr && res.ok) { const copy = res.clone(); e.waitUntil(caches.open(OCR).then(c => c.put(e.request, copy))); }
    return res;
  })));
});
