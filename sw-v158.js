const CACHE_NAME = 'matrix-app-shell-v158';
const APP_SHELL = ['./', './index.html', './about.html', './faq.html', './guide.html', './privacy.html', './matrix-app.js', './manifest.webmanifest', './config.js', './matrix-exam-studio-v21.js', './matrix-modern.css', './matrix-agency-redesign.css', './matrix-faith-companion.js', './matrix-faith-companion.css', './matrix-faith-premium.css', './matrix-home-premium.css', './matrix-study-planner.js', './matrix-study-planner.css', './matrix-daily-quests.js', './matrix-daily-quests.css', './matrix-exam-id.js', './matrix-ios-live.css', './matrix-ios-live.js', './icons/matrix-icon.svg'];
const APP_SHELL_PATHS = new Set(APP_SHELL.map((asset) => new URL(asset, self.location.href).pathname));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL.map((asset) => new Request(new URL(asset, self.location.href), { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('matrix-app-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

function matrixReconnectPage() {
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#09090c"><title>MATRIX · جاري استعادة الاتصال</title><style>
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 38%,#300b12 0%,#101014 48%,#070709 100%);color:#f7f7f8;font-family:system-ui,-apple-system,Segoe UI,sans-serif;text-align:center}.card{width:min(420px,100%);padding:34px 24px;border:1px solid #76232b;border-radius:24px;background:#111114ef;box-shadow:0 22px 70px #0009}.brand{font-size:2rem;font-weight:950;letter-spacing:.22em;color:#fff;direction:ltr}.brand span{color:#ed102b}.loop{width:112px;height:72px;margin:25px auto 18px;filter:drop-shadow(0 0 12px #ed102b80)}.loop path{fill:none;stroke:#ed102b;stroke-width:7;stroke-linecap:round;stroke-dasharray:12 9;animation:flow 1.8s linear infinite}.loop path:nth-child(2){stroke:#ff8790;stroke-width:2.5;stroke-dasharray:none;opacity:.8}.title{font-size:1.05rem;font-weight:850}.copy{margin:10px 0 0;color:#b8b8c1;font-size:.9rem;line-height:1.9}.retry{margin-top:22px;padding:12px 24px;border:0;border-radius:12px;background:#ed102b;color:#fff;font:inherit;font-weight:800;cursor:pointer}.retry:focus-visible{outline:3px solid #fff;outline-offset:3px}.dots{display:inline-flex;gap:5px;margin-top:20px}.dots i{width:6px;height:6px;border-radius:50%;background:#ed102b;animation:pulse 1s ease-in-out infinite}.dots i:nth-child(2){animation-delay:.16s}.dots i:nth-child(3){animation-delay:.32s}@keyframes flow{to{stroke-dashoffset:-84}}@keyframes pulse{0%,80%,100%{opacity:.3;transform:scale(.7)}40%{opacity:1;transform:scale(1.15)}}@media(prefers-reduced-motion:reduce){.loop path,.dots i{animation:none}}
  </style></head><body><main class="card" aria-labelledby="offlineTitle"><div class="brand">MAT<span>R</span>IX</div><svg class="loop" viewBox="0 0 120 70" aria-hidden="true"><path d="M60 35C44 10 18 8 12 25C4 48 34 66 60 35C86 4 116 22 108 45C100 66 76 60 60 35Z"/><path d="M60 35C44 10 18 8 12 25C4 48 34 66 60 35C86 4 116 22 108 45C100 66 76 60 60 35Z"/></svg><div class="title" id="offlineTitle">تعذّر الاتصال بـ MATRIX</div><p class="copy" role="status" aria-live="polite">يبدو أن اتصال الإنترنت انقطع. افحص الاتصال، ثم حاول إعادة فتح المنصة. سنحاول الاتصال تلقائيًا أيضًا.</p><button class="retry" type="button" onclick="location.reload()">حاول مرة أخرى</button><div class="dots" aria-hidden="true"><i></i><i></i><i></i></div></main><script>const retry=()=>location.reload();window.addEventListener('online',retry,{once:true});</script></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}


self.addEventListener('notificationclick', (event) => {
  const fallbackTarget = new URL('./?faith=1', self.location.href);
  let target = fallbackTarget;
  try {
    const candidate = new URL((event.notification.data && event.notification.data.url) || fallbackTarget.href, self.location.href);
    const scopePath = new URL('./', self.location.href).pathname;
    if (
      candidate.origin === self.location.origin &&
      !candidate.username &&
      !candidate.password &&
      candidate.pathname.startsWith(scopePath)
    ) {
      target = candidate;
    }
  } catch (_) {
    target = fallbackTarget;
  }

  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => new URL(client.url).origin === self.location.origin);
      if (existing) {
        const navigation = typeof existing.navigate === 'function' && existing.url !== target.href
          ? existing.navigate(target.href)
          : Promise.resolve(existing);
        return navigation
          .then((client) => (client || existing).focus())
          .then(() => existing.postMessage({ type: 'MATRIX_FAITH_OPEN' }));
      }
      return self.clients.openWindow(target.href);
    })
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Never cache API, authentication, or user-generated data endpoints.
  if (url.pathname.includes('/api/') || url.pathname.includes('/auth/') || url.pathname.includes('/rest/') || url.pathname.includes('/storage/')) return;

  if (request.mode === 'navigate') {
    const pageUrl = new URL(request.url);
    pageUrl.search = '';
    pageUrl.hash = '';
    const pageKey = pageUrl.href;
    const networkResponse = fetch(request);
    const cacheWrite = networkResponse.then((response) => {
      if (!response || response.status !== 200 || !response.ok) return;
      const contentType = response.headers.get('content-type') || '';
      const cacheControl = response.headers.get('cache-control') || '';
      if (!contentType.toLowerCase().includes('text/html')) return;
      const isAppShellDocument = pageUrl.pathname === new URL('./index.html', self.location.href).pathname;
      if (!isAppShellDocument && /(?:no-store|private)/i.test(cacheControl)) return;
      return caches.open(CACHE_NAME).then((cache) => cache.put(pageKey, response.clone()));
    });
    // Keep each successful public document cache write alive after navigation returns.
    event.waitUntil(cacheWrite.catch(() => {}));
    event.respondWith(networkResponse.catch(async () =>
      (await caches.match(pageKey)) ||
      (await caches.match('./index.html')) ||
      (await caches.match('./')) ||
      matrixReconnectPage()
    ));
    return;
  }

  if (/\.(?:js|css)$/.test(url.pathname)) {
    // Network-first: published updates show on next open, cache is offline fallback only.
    event.respondWith(
      fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      }).catch(() => caches.match(request, { ignoreSearch: true }))
    );
    return;
  }

  if (APP_SHELL_PATHS.has(url.pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
    return;
  }

  if (url.pathname.endsWith('/manifest.webmanifest') || url.pathname.includes('/icons/')) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
  }
});

/* Batch 91: app session persistence, no app intro (cache refresh) */
