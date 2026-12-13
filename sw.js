// Fa funzionare l'app anche senza connessione (le notizie vengono salvate dall'app stessa).
const VERSIONE = "rassegna-v5";
const FILE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((x) => x !== VERSIONE).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // GitHub: sempre dalla rete
  // prima la rete (così l'app è sempre aggiornata), se manca la connessione usa la copia salvata
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache" })   // chiede sempre a GitHub se c'è una versione nuova
      .then((r) => { const copia = r.clone(); caches.open(VERSIONE).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});

// Notifica del mattino (silenziosa)
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "📰 La rassegna di oggi è pronta", {
    body: d.body || "Le 20 notizie del giorno",
    icon: "icon-192.png", badge: "icon-192.png",
    tag: "rassegna-mattino", renotify: false, silent: true,
    data: { url: d.url || "./" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((lista) => {
    for (const c of lista) if ("focus" in c) return c.focus();
    return self.clients.openWindow(e.notification.data.url || "./");
  }));
});
