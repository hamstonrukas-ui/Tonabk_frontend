// Notifications push : chargé par le service worker de l'application (importScripts)
self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { titre: "TonaBk", message: event.data ? event.data.text() : "" }; }
  event.waitUntil(
    self.registration.showNotification(d.titre || "TonaBk", {
      body: d.message || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url: d.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((fenetres) => {
      for (const w of fenetres) {
        if (w.url.startsWith(self.location.origin) && "focus" in w) {
          if ("navigate" in w) w.navigate(url);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
