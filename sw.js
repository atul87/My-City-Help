const CACHE_NAME = 'kanpur-civic-portal-v8';
const APP_SHELL = [
    '/',
    '/index.html',
    '/manifest.json',
    '/assets/icon-192.png',
    '/assets/icon-512.png',
    '/assets/icon-maskable-512.png',
    '/vendor/leaflet/leaflet.css',
    '/vendor/leaflet/leaflet.js',
    '/vendor/leaflet/images/marker-icon.png',
    '/vendor/leaflet/images/marker-icon-2x.png',
    '/vendor/leaflet/images/marker-shadow.png',
    '/vendor/chart/chart.umd.min.js',
    '/css/style.css',
    '/css/wave1-enhancements.css',
    '/css/wave2-enhancements.css',
    '/css/wave3-ai.css',
    '/css/wave4-gamification.css',
    '/css/wave5-collaboration.css',
    '/css/responsive-fixes.css',
    '/css/hide-nav-button.css',
    '/css/login-button-fix.css',
    '/css/footer.css',
    '/css/runtime-fixes.css',
    '/js/clear-cache.js',
    '/js/error-handler.js',
    '/js/security-manager.js',
    '/js/performance-optimizer.js',
    '/js/config.js',
    '/js/validation.js',
    '/js/search.js',
    '/js/notifications.js',
    '/js/export.js',
    '/js/accessibility.js',
    '/js/performance.js',
    '/js/social-share.js',
    '/js/enhanced-export.js',
    '/js/multi-photo-upload.js',
    '/js/onboarding.js',
    '/js/gamification.js',
    '/js/community-validation.js',
    '/js/volunteer-system.js',
    '/js/ai-chatbot.js',
    '/js/ai-analytics.js',
    '/js/app.js',
    '/404.html',
    '/500.html',
    '/offline.html'
];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(names => Promise.all(names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) return;

    if (url.pathname.startsWith('/api/')) {
        event.respondWith(
            fetch(request)
                .then(response => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(request))
        );
        return;
    }

    event.respondWith(
        caches.match(request).then(cached => cached || fetch(request).then(response => {
            if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
            }
            return response;
        })).catch(() => {
            if (request.destination === 'document') {
                return caches.match('/offline.html').then(offline => offline || caches.match('/index.html'));
            }
            return Response.error();
        })
    );
});

self.addEventListener('message', event => {
    if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil(self.clients.openWindow(event.notification.data?.url || '/'));
});
