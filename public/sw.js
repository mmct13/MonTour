self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.titre || "Mon Tour", {
    body: d.texte, tag: d.lien, renotify: true, requireInteraction: !!d.appel, icon: "/icone-192.png",
    vibrate: d.appel ? [400, 150, 400, 150, 800] : [200], data: { lien: d.lien }, lang: "fr",
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const lien = new URL(e.notification.data?.lien || "/", self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => {
    const deja = l.find((c) => c.url === lien);
    return deja ? deja.focus() : clients.openWindow(lien);
  }));
});
