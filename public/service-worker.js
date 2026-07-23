// Service Worker for Web Push Notifications
// Handles background push notifications for Wiki updates

const CACHE_NAME = "wiki-notifications-v7";
const urlsToCache = ["/", "/wiki", "/offline.html"];

// Install Service Worker
self.addEventListener("install", (event) => {
  console.log("[SW] Installing service worker...");
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[SW] Caching app shell");
      return cache.addAll(urlsToCache);
    }),
  );
  self.skipWaiting();
});

// Activate Service Worker
self.addEventListener("activate", (event) => {
  console.log(
    "[SW] Activating service worker v7 - clearing ALL old caches (injects Buffer global)...",
  );
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log("[SW] Removing old cache:", cacheName);
              return caches.delete(cacheName);
            }
          }),
        );
      })
      .then(() => {
        console.log("[SW] All old caches cleared, claiming clients...");
        return self.clients.claim();
      }),
  );
});

// Handle Push Notifications
self.addEventListener("push", (event) => {
  console.log("[SW] Push notification received:", event);

  let notificationData = {
    title: "Thông báo Wiki mới",
    body: "Có tài liệu mới trong Wiki công ty",
    icon: "/logo.png",
    badge: "/badge.png",
    tag: "wiki-notification",
    requireInteraction: false,
    data: {
      url: "/wiki",
    },
  };

  // Parse push data if available
  if (event.data) {
    try {
      const pushData = event.data.json();
      notificationData = {
        title: pushData.title || notificationData.title,
        body: pushData.body || notificationData.body,
        icon: pushData.icon || notificationData.icon,
        badge: pushData.badge || notificationData.badge,
        tag: pushData.tag || "wiki-notification",
        requireInteraction: pushData.is_important || false,
        data: {
          url: pushData.url || "/wiki",
          postId: pushData.postId,
          category: pushData.category,
        },
      };

      // Add visual enhancements for important notifications
      if (pushData.is_important) {
        notificationData.vibrate = [200, 100, 200];
        notificationData.requireInteraction = true;
      }
    } catch (error) {
      console.error("[SW] Error parsing push data:", error);
    }
  }

  const promiseChain = self.registration.showNotification(
    notificationData.title,
    {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: notificationData.badge,
      tag: notificationData.tag,
      requireInteraction: notificationData.requireInteraction,
      vibrate: notificationData.vibrate,
      data: notificationData.data,
      actions: [
        {
          action: "view",
          title: "Xem ngay",
          icon: "/icons/view.png",
        },
        {
          action: "dismiss",
          title: "Đóng",
          icon: "/icons/close.png",
        },
      ],
    },
  );

  event.waitUntil(promiseChain);
});

// Handle Notification Click
self.addEventListener("notificationclick", (event) => {
  console.log("[SW] Notification clicked:", event);
  event.notification.close();

  if (event.action === "dismiss") {
    return;
  }

  // Default action or 'view' action
  const urlToOpen = event.notification.data?.url || "/wiki";

  const promiseChain = clients
    .matchAll({
      type: "window",
      includeUncontrolled: true,
    })
    .then((clientList) => {
      // Check if there's already a window/tab open
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url.includes("/wiki") && "focus" in client) {
          // Focus existing tab and navigate
          return client.focus().then(() => {
            return client.navigate(urlToOpen);
          });
        }
      }

      // No existing window, open new one
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    });

  event.waitUntil(promiseChain);
});

// Fetch event - serve from cache if offline
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip caching for JavaScript files to avoid serving stale code
  if (url.pathname.endsWith(".js") || url.pathname.includes("/assets/")) {
    event.respondWith(fetch(request));
    return;
  }

  event.respondWith(
    caches.match(request).then((response) => {
      // Cache hit - return response
      if (response) {
        return response;
      }
      return fetch(request);
    }),
  );
});

console.log("[SW] Service Worker script loaded");
