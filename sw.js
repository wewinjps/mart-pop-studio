/* 마트팝 프로 서비스워커 */
const VERSION = 'mps-v2.5.13-0102b';
const SHELL = [
  "./icon-install.js",
  './', 'index.html', 'admin.html', 'funnel-beacon.js', 'styles.css', 'app.js', 'pop.js', 'frames.js', 'flyer.js', 'flyerui.js', 'data.js', 'store.js',
  'ai.js', 'captain-sdk.js', 'admin.js', 'registry.js', 'images.js', 'imageguard.js', 'enhance.js', 'aigen.js', 'captain.js',
  'bulk.js', 'a4.js', 'qrbc.js', 'contacts.js', 'seasons.js', 'web.html', 'webview.js', 'vendor/qrcode.js', 'vendor/xlsx.full.min.js', 'vendor/jszip.min.js', 'data/pop-templates.json', 'data/approved-stores.json', 'data/donation.json',
  'commercial/account.js', 'commercial/i18n.js', 'commercial/terms.html',
  'commercial/workspace.js', 'commercial/samples.js', 'commercial/ai-studio.js', 'commercial/fax.js', 'commercial/entry.js',
  'commercial/kakao-studio.js', 'commercial/poslink.js', 'stickers.js', 'commercial/billing-config.js',
  'commercial/intro.js', 'commercial/legacy-union.js', 'commercial/vip.js', 'commercial/admin-standalone.js', 'commercial/ai-agent.js', 'commercial/blank-ai.js', 'commercial/my-templates.js',
  'assets/vip-showcase/pop-pork.webp', 'assets/vip-showcase/pop-apple.webp', 'assets/vip-showcase/pop-hanwoo.webp',
  'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/favicon-32.png', 'icons/apple-touch-icon-180.png',
];
const PHOTOS = [
  'apple', 'strawberry', 'shine-muscat', 'watermelon', 'tangerine', 'banana',
  'cherry-tomato', 'cucumber', 'green-onion', 'potato', 'onion', 'zucchini',
  'beef', 'pork-belly', 'eggs', 'mackerel',
].map((n) => `photos/${n}.jpg`);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.allSettled([...SHELL, ...PHOTOS].map((u) => c.add(new Request(u, { cache: 'reload' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.indexOf("mps-") === 0 && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

/* 코드는 항상 새 것을 먼저 (수정 배포가 바로 보이도록), 사진·아이콘은 캐시 우선 */
const NETWORK_FIRST = /\/(?:[^/]+\.(?:js|css|html|json))?$/i;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Pollinations 등 외부는 그대로

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        const c = await caches.open(VERSION);
        c.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match(req)) || (await caches.match('index.html')) || Response.error();
      }
    })());
    return;
  }

  const code = NETWORK_FIRST.test(url.pathname);
  if (code) {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        if (fresh && fresh.ok) {
          const c = await caches.open(VERSION);
          c.put(req, fresh.clone());
        }
        return fresh;
      } catch (err) {
        return (await caches.match(req)) || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) {
        const c = await caches.open(VERSION);
        c.put(req, res.clone());
      }
      return res;
    } catch (err) {
      return Response.error();
    }
  })());
});

/* 🔄 새 버전 즉시 반영 (2026-12-15a) — 페이지의 「업데이트 받기」가 SKIP_WAITING 을 보내면
   대기 상태를 건너뛰고 바로 활성화한다. (아이콘은 그대로, 화면만 새 버전으로) */
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
