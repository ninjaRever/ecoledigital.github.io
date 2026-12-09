// Incrémentez VERSION à chaque mise à jour du site pour renouveler le cache des visiteurs.
const VERSION = "ed-20261209-1",
  DOCS = "ed-docs",
  CDN = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com"];
const SHELL = [
    "admin.html",
    "apropos.html",
    "confidentialite.html",
    "conditions.html",
    "bibliotheque.html",
    "catalogue.html",
    "classement.html",
    "compte.html",
    "connexion.html",
    "contact.html",
    "cours.html",
    "exercices.html",
    "forum.html",
    "index.html",
    "lire.html",
    "profil.html",
    "offline.html",
    "./",
    "manifest.webmanifest",
    "assets/css/style.css",
    "assets/js/config.js",
    "assets/js/app.js",
    "data/catalog.json",
    "data/curriculum.json",
    "data/books.json",
    "assets/icons/icon-192.png",
    "assets/js/pages/admin.js",
    "assets/js/pages/bibliotheque.js",
    "assets/js/pages/catalogue.js",
    "assets/js/pages/classement.js",
    "assets/js/pages/compte.js",
    "assets/js/pages/connexion.js",
    "assets/js/pages/contact.js",
    "assets/js/pages/cours.js",
    "assets/js/pages/exercices.js",
    "assets/js/pages/forum.js",
    "assets/js/pages/index.js",
    "assets/js/pages/lire.js",
    "assets/js/pages/profil.js",
  ],
  EXT = [
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.111.0/dist/umd/supabase.js",
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  ];
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(VERSION);
      await Promise.allSettled([
        ...SHELL.map((u) => c.add(u)),
        ...EXT.map((u) => c.add(new Request(u, { mode: "cors" }))),
      ]);
      self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k !== VERSION && k !== DOCS) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
const put = (r, x) => {
  if (x.ok) {
    const cp = x.clone();
    caches.open(VERSION).then((c) => c.put(r, cp));
  }
  return x;
};
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || r.headers.has("range")) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin && !CDN.includes(u.host)) return; // Supabase & autres : toujours réseau
  if (u.pathname.endsWith(".pdf"))
    return e.respondWith(
      caches.match(r, { cacheName: DOCS }).then((h) => h || fetch(r)),
    );
  if (r.mode === "navigate")
    return e.respondWith(
      fetch(r).catch(
        async () =>
          (await caches.match(r, { ignoreSearch: true })) ||
          (await caches.match("offline.html")),
      ),
    );
  if (CDN.includes(u.host))
    return e.respondWith(
      caches.match(r).then((h) => h || fetch(r).then((x) => put(r, x))),
    );
  e.respondWith(
    caches.match(r).then((h) => h || fetch(r).then((x) => put(r, x))),
  );
  if (u.pathname.includes("/data/"))
    e.waitUntil(
      fetch(r)
        .then((x) => put(r, x))
        .catch(() => 0),
    );
});
