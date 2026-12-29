/* SPC 입력앱 서비스워커: 한 번 열면 인터넷 없이도 실행. 새 버전은 다음 실행 때 자동 반영 */
const CACHE = 'spc-input-20261229-1900';
/* 글자인식 엔진(약 17MB)은 처음 사용할 때만 받아 따로 보관 → 앱을 새 버전으로 바꿔도 다시 받지 않음. ocr/ 파일을 교체할 때는 이 이름도 바꿀 것 */
const OCR = 'spc-ocr-1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== OCR).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/ocr/')) {
    e.respondWith(caches.open(OCR).then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r && r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  // 캐시 우선 + 뒤에서 최신본 갱신(stale-while-revalidate)
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
