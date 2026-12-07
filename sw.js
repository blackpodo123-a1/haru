/* 하루 수첩 service worker: 앱 파일을 저장해 두고 인터넷 없이도 열리게 한다.
   앱을 고칠 때마다 VERSION을 올리면 새 버전이 깔린다. */
const VERSION = 'haru-v51';
const SHELL = [
  './',
  './index.html',
  './config.js',
  './manifest.webmanifest',
  './vendor/supabase.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png'
];
const FONT_CACHE = 'haru-fonts';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 글꼴: 한 번 받으면 계속 저장해 둔 것을 쓴다.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }
      catch (err) { return hit || Response.error(); }
    }));
    return;
  }

  // 서버(Supabase) 요청은 건드리지 않는다.
  if (url.origin !== self.location.origin) return;

  // 일정 공유 페이지는 늘 인터넷에서 바로 연다.
  if (url.pathname.endsWith('/share.html')) return;

  // 화면 이동은 저장된 index.html로 바로 열고, 뒤에서 새 파일을 받아 둔다.
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match('./index.html');
      const net = fetch(req).then(res => { if (res && res.ok) c.put('./index.html', res.clone()); return res; }).catch(() => null);
      return hit || (await net) || Response.error();
    }));
    return;
  }

  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || Response.error();
  }));
});

// 알림 받기: 서버가 보낸 내용을 폰 알림으로 띄운다.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  // 폰이 절전 중이라 늦게 받은 알림이면 그렇다고 적는다 (제목에 원래 시각이 있다)
  if (d.due) {
    const late = Date.now() - d.due;
    if (d.kind === 'event' && late > 5 * 60000) d.body = '이미 시작했어요 · 알림이 늦게 왔어요';
    else if (d.kind !== 'event' && late > 20 * 60000) d.body = (d.body ? d.body + '\n' : '') + '알림이 늦게 왔어요';
  }
  e.waitUntil((async () => {
    // 앱이 열려 있으면 앱 안에도 한 줄 띄운다 (폰이 열린 앱 위로는 배너를 안 내려줄 수 있어서)
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    all.forEach(c => c.postMessage({ type: 'haru-push', title: d.title || '', body: d.body || '', url: d.url || '' }));
    await self.registration.showNotification(d.title || '하루 수첩', {
      body: d.body || '',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: d.tag || undefined,
      data: { url: d.url || './' }
    });
  })());
});

// 알림을 누르면 앱을 열고, 그날 화면으로 간다.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope)) {
        try { await c.focus(); } catch (err) {}
        try { if ('navigate' in c) await c.navigate(target); } catch (err) {}
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
