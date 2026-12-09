// Mémoria : permet d'installer le site comme une appli et de l'ouvrir même sans réseau.
// Le site passe toujours par internet d'abord (pour avoir la dernière version) ; la copie gardée ne sert qu'hors ligne.
const CACHE = "memoria-v3";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./favicon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // comptes, PDF, polices : directement sur internet
  // la page elle-même : toujours la version en ligne, sans passer par le cache du navigateur (sinon l'appli installée garde une vieille version)
  const net = req.mode === "navigate" ? fetch(req.url, { cache: "no-store", credentials: "same-origin" }) : fetch(req);
  e.respondWith(net.then(res => {
    if (res.ok && (req.mode === "navigate" || FILES.some(f => url.pathname.endsWith(f.replace("./", "/"))))) {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.mode === "navigate" ? "./index.html" : req, copy));
    }
    return res;
  }).catch(() => caches.match(req.mode === "navigate" ? "./index.html" : req).then(r => r || caches.match("./index.html"))));
});
