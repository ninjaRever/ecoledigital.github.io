const $ = (s, r = document) => r.querySelector(s),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
const C = window.CONFIG || {},
  sb =
    C.SUPABASE_URL && window.supabase
      ? supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY)
      : null;
const LS = (k, v) => {
  try {
    return v === undefined
      ? JSON.parse(localStorage.getItem(k))
      : localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    return null;
  }
};
const PROD = !!C.SUPABASE_URL;
const getUser = async () =>
  sb
    ? (await sb.auth.getSession()).data.session?.user || null
    : PROD
      ? null
      : LS("ed_user");
const nameOf = (u) =>
  u
    ? u.user_metadata?.display_name ||
      u.user_metadata?.full_name ||
      u.name ||
      (u.email || "").split("@")[0]
    : "";
const safeNext = (n) =>
  /^[\w-]+\.html(\?[\w=&%.\-]*)?$/.test(n || "") ? n : "";
const needLogin = () => {
  location.href =
    "connexion.html?next=" +
    encodeURIComponent(
      (location.pathname.split("/").pop() || "index.html") + location.search,
    );
};
sb &&
  sb.auth.onAuthStateChange((ev) => {
    if (ev == "SIGNED_OUT" && /compte\.html/.test(location.pathname))
      location.href = "index.html";
  });
const logout = async () => {
  sb ? await sb.auth.signOut() : localStorage.removeItem("ed_user");
  location.href = "index.html";
};
// --- icônes : jeu minimal, style trait (à utiliser avec ic('nom',taille)) ---
const IC = {
  "book-open":
    '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  target:
    '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  message:
    '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  "arrow-left":
    '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  "arrow-right":
    '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  download:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  cloud:
    '<polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  award:
    '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  pencil:
    '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  compass:
    '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  cap: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
};
const ic = (n, s = 18) =>
  `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC[n] || ""}</svg>`;
const hydrate = (r = document) =>
  r.querySelectorAll("[data-i]").forEach((e) => {
    e.outerHTML = ic(e.dataset.i, +e.dataset.s || 18);
  });
const curriculum = () => fetch("data/curriculum.json").then((r) => r.json());
const nDocs = (c) => c.chapters.reduce((n, x) => n + x.resources.length, 0),
  nVid = (c) =>
    c.chapters.reduce((n, x) => n + (x.videos || []).length, 0) +
    (c.videos || []).length;
const cuCard = (x, n, on) =>
  `<a class="card cu ${on ? "on" : ""}" href="catalogue.html?c=${x.id}" data-c="${x.id}">${ic(x.icon, 26)}<b>${esc(x.label)}</b><span class="tag">${esc(x.sub)}</span><span class="cnt ${n ? "" : "none"}">${n ? n + " cours" : "Bientôt"}</span></a>`;
const catalog = () => fetch("data/catalog.json").then((r) => r.json());
// progression : table Supabase "progress" ou localStorage en mode démo
async function getDone() {
  const u = await getUser();
  if (!u) return new Set();
  if (sb) {
    const { data } = await sb
      .from("progress")
      .select("resource_id")
      .eq("done", true);
    return new Set((data || []).map((x) => x.resource_id));
  }
  return new Set(LS("ed_done_" + u.email) || []);
}
async function setDone(id, v) {
  const u = await getUser();
  if (!u) return needLogin();
  if (sb)
    return sb
      .from("progress")
      .upsert({ user_id: u.id, resource_id: id, done: v });
  const s = new Set(LS("ed_done_" + u.email) || []);
  v ? s.add(id) : s.delete(id);
  LS("ed_done_" + u.email, [...s]);
}
async function layout() {
  const p = location.pathname.split("/").pop() || "index.html",
    u = await getUser();
  const A = (h, c = "") =>
      `<a href="${h[0]}" class="${c} ${p == h[0] ? "on" : ""}">${h[1]}</a>`,
    L1 = [
      ["catalogue.html", "Cours"],
      ["exercices.html", "S’exercer"],
      ["forum.html", "Forum"],
      ["bibliotheque.html", "Bibliothèque"],
    ],
    nx = encodeURIComponent(p + location.search);
  $("#hdr").innerHTML =
    `<div class="w"><a class="logo" href="index.html"><img src="image/logo.jpg" alt=""><span>EcoleDigitale</span></a><a id="chip" class="chip" href="profil.html" hidden></a><span class="thw"><button id="th" class="ic" aria-label="Changer de thème" aria-haspopup="true" aria-expanded="false">${ic("sun", 18)}</button><div id="thm" class="pop" hidden role="menu"></div></span><button id="bg" class="ic" aria-label="Menu" aria-expanded="false" aria-controls="mm">${ic("menu", 20)}</button><nav id="nv" aria-label="Navigation">${A(["index.html", "Accueil"])}${L1.map((h) => A(h)).join("")}${u ? `<a href="profil.html" class="ac ${p == "profil.html" ? "on" : ""}">${ic("user", 16)}<span>${esc(nameOf(u))}</span></a>` : `<a class="btn sm" href="connexion.html?next=${nx}">Se connecter</a>`}</nav></div><div id="mm" hidden>${[
      ["index.html", "Accueil"],
      ["catalogue.html", "Cours"],
      ["exercices.html", "S’exercer"],
      ["forum.html", "Forum"],
      ["bibliotheque.html", "Bibliothèque"],
    ]
      .map((h) => A(h, "pr"))
      .join(
        "",
      )}${A(["classement.html", "Classement"])}${A(["apropos.html", "ℹ À propos"])}${A(["contact.html", "Contact"])}<hr>${u ? `${A(["profil.html", "Mon profil"])}${A(["compte.html", "Paramètres"])}<a href="#" id="lo">Déconnexion</a>` : `<a href="connexion.html?next=${nx}">Se connecter</a><a href="connexion.html?mode=signup">Créer un compte</a>`}</div>`;
  const bg = $("#bg"),
    mm = $("#mm"),
    cl = () => {
      mm.hidden = true;
      bg.setAttribute("aria-expanded", "false");
    };
  bg.onclick = (e) => {
    e.stopPropagation();
    mm.hidden = !mm.hidden;
    bg.setAttribute("aria-expanded", String(!mm.hidden));
  };
  mm.onclick = (e) => {
    if (e.target.closest("a")) cl();
  };
  document.addEventListener("click", (e) => {
    if (!mm.contains(e.target)) cl();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key == "Escape") cl();
  });
  themeUI();
  if (u)
    $("#lo").onclick = (e) => {
      e.preventDefault();
      logout();
    };
  const soc = [
    ["facebook", "Facebook"],
    ["instagram", "Instagram"],
    ["tiktok", "TikTok"],
    ["youtube", "YouTube"],
    ["x", "X"],
  ]
    .filter(([k]) => /^https:\/\//.test((C.SOCIAL || {})[k] || ""))
    .map(
      ([k, n]) =>
        `<a href="${esc(C.SOCIAL[k])}" target="_blank" rel="noopener noreferrer">${n}</a>`,
    )
    .join("");
  $("#ftr").innerHTML =
    `<div class="w fg"><div class="fb"><a class="logo" href="index.html"><img src="image/logo.jpg" alt=""><span>EcoleDigitale</span></a><p class="tag">Cours, exercices, entraide et bibliothèque pour les étudiants.</p>${soc ? `<div class="soc">${soc}</div>` : ""}<p><button class="chip" id="inst" hidden>Installer l’application</button><span class="tag" id="ios" hidden>Pour installer : bouton Partager, puis « Sur l’écran d’accueil ».</span></p></div><div><h4>Apprendre</h4><a href="catalogue.html">Cours</a><a href="exercices.html">S’exercer</a><a href="forum.html">Forum</a><a href="bibliotheque.html">Bibliothèque</a><a href="classement.html">Classement</a></div><div><h4>EcoleDigitale</h4><a href="apropos.html">À propos</a><a href="contact.html">Contact</a><a href="confidentialite.html">Confidentialité</a><a href="conditions.html">Conditions d’utilisation</a>${u ? '<a href="profil.html">Mon profil</a>' : '<a href="connexion.html?mode=signup">Créer un compte</a>'}<span id="fa"></span></div></div><div class="w fl">© ${new Date().getFullYear()} EcoleDigitale — Tous droits réservés.</div>`;
  const TB = [
    ["catalogue.html", "book-open", "Cours"],
    ["exercices.html", "target", "S’exercer"],
    ["forum.html", "message", "Forum"],
    ["bibliotheque.html", "book", "Livres"],
    [u ? "profil.html" : "connexion.html", "user", u ? "Profil" : "Connexion"],
  ];
  $("#tabs").innerHTML = TB.map(
    ([h, i, t]) =>
      `<a href="${h}" class="${p == h ? "on" : ""}">${ic(i, 22)}<span>${t}</span></a>`,
  ).join("");
  const ib = $("#inst");
  if (window._dip) ib.hidden = false;
  ib.onclick = async () => {
    const e = window._dip;
    if (!e) return;
    e.prompt();
    await e.userChoice;
    window._dip = null;
    ib.hidden = true;
  };
  if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone)
    $("#ios").hidden = false;
  net();
  hydrate();
  await gamHeader(u);
}
// envoi d'un formulaire : table Supabase si configuré, sinon Formspree
async function send(table, row, el) {
  if (document.getElementById("hp")?.value || performance.now() < 1500) {
    el.className = "msg ok";
    el.textContent = "Merci, c’est envoyé !";
    return true;
  }
  el.className = "msg";
  el.textContent = "Envoi…";
  try {
    let ok;
    if (sb) {
      const r = await sb.from(table).insert(row);
      ok = !r.error || r.error.code == "23505";
    } else
      ok = !C.FORMSPREE
        ? false
        : (
            await fetch(C.FORMSPREE, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              body: JSON.stringify(row),
            })
          ).ok;
    el.className = "msg " + (ok ? "ok" : "er");
    el.textContent = ok
      ? "Merci, c’est envoyé !"
      : "Une erreur est survenue, réessayez.";
    return ok;
  } catch (e) {
    el.className = "msg er";
    el.textContent = "Pas de connexion, réessayez.";
  }
}
const card = (c) =>
  `<a class="card" href="cours.html?id=${esc(c.id)}">${c.image ? `<img loading="lazy" src="${esc(c.image)}" alt="">` : ""}<h3>${esc(c.title)}</h3><span class="tag">${nDocs(c)} documents${nVid(c) ? " · " + nVid(c) + " vidéos" : ""}</span></a>`;
document.addEventListener("DOMContentLoaded", layout);

// --- données (Supabase, ou localStorage en mode démo) ---
const LK = (t) => "ed_db_" + t;
async function rows(t, f = {}) {
  if (sb) {
    let q = sb.from(t).select("*");
    for (const k in f) q = q.eq(k, f[k]);
    return (await q.order("created_at", { ascending: false })).data || [];
  }
  return (LS(LK(t)) || [])
    .filter((x) => Object.keys(f).every((k) => x[k] == f[k]))
    .reverse();
}
async function add(t, row) {
  const u = await getUser();
  row = { ...row, author_name: pseudo(u) };
  if (sb) {
    row.user_id = u.id;
    const { data, error } = await sb.from(t).insert(row).select().single();
    if (!error && K[t]) toast("+" + XPS[K[t]] + " XP");
    return error ? null : data;
  }
  const a = LS(LK(t)) || [];
  row = {
    ...row,
    id: Date.now(),
    user_id: u.id,
    created_at: new Date().toISOString(),
  };
  a.push(row);
  LS(LK(t), a);
  if (K[t]) gain(K[t], row.id);
  return row;
}
async function upd(t, id, p) {
  if (sb) return sb.from(t).update(p).eq("id", id);
  LS(
    LK(t),
    (LS(LK(t)) || []).map((x) => (x.id == id ? { ...x, ...p } : x)),
  );
}
const ago = (d) => {
  const m = (Date.now() - new Date(d)) / 6e4;
  return m < 1
    ? "à l’instant"
    : m < 60
      ? `il y a ${~~m} min`
      : m < 1440
        ? `il y a ${~~(m / 60)} h`
        : `il y a ${~~(m / 1440)} j`;
};
const books = async () =>
  sb
    ? (
        await sb
          .from("books")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false })
      ).data || []
    : fetch("data/books.json")
        .then((r) => r.json())
        .catch(() => []);
const price = (b) =>
  b.price > 0 ? b.price.toLocaleString("fr-FR") + " FCFA" : "Gratuit";
async function owned() {
  if (!sb || !(await getUser())) return new Set();
  return new Set(
    ((await sb.from("purchases").select("book_id")).data || []).map(
      (x) => x.book_id,
    ),
  );
}
async function bookUrl(b, own) {
  if (!(b.price > 0)) return b.file;
  if (!sb || !(own || (await owned())).has(b.id)) return null;
  return (
    (await sb.storage.from("books").createSignedUrl(b.id + ".pdf", 3600)).data
      ?.signedUrl || null
  );
}

// Nom public : pseudo choisi, sinon « Étudiant-XXXX ». L'email n'est JAMAIS affiché ni stocké dans le forum.
const tag = (s) => {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h.toString(36).toUpperCase().slice(-4);
};
const pseudo = (u) =>
  (u.user_metadata?.pseudo || u.pseudo || "").trim().slice(0, 20) ||
  "Étudiant-" + tag(u.id || u.email);

const reqs = async () => ((await getUser()) ? rows("purchase_requests") : []);

// --- accès visiteur (sans compte) : limité à GUEST_MAX_DOCS documents différents, lecture en ligne seulement ---
const guestMax = () => C.GUEST_MAX_DOCS ?? 3,
  G = () => LS("ed_guest") || [];
const guestAllow = (id) => {
  const g = G();
  if (g.includes(id)) return true;
  if (g.length >= guestMax()) return false;
  g.push(id);
  LS("ed_guest", g);
  return true;
};
const guestLeft = () => Math.max(0, guestMax() - G().length);
const signupUrl = () =>
  "connexion.html?mode=signup&next=" +
  encodeURIComponent(
    (location.pathname.split("/").pop() || "index.html") + location.search,
  );

// --- gamification : XP, niveaux, séries, badges (le serveur fait foi, voir supabase/gamification.sql) ---
const XPS = {
    doc: 10,
    daily: 2,
    quiz: 10,
    question: 3,
    reply: 5,
    best: 15,
    challenge: 10,
  },
  K = { topics: "question", replies: "reply" };
const lvl = (x) => Math.floor(Math.sqrt(x / 50)) + 1,
  lvlStart = (n) => 50 * (n - 1) ** 2,
  TITLES = [
    "Débutant",
    "Curieux",
    "Studieux",
    "Appliqué",
    "Expert",
    "Maître",
    "Légende",
  ],
  titleOf = (n) => TITLES[Math.min(n - 1, TITLES.length - 1)];
const BADGES = [
  [
    "first",
    "book-open",
    "Premier pas",
    "Terminer un document",
    (s) => s.doc >= 1,
  ],
  [
    "doc10",
    "book-open",
    "Lecteur assidu",
    "10 documents terminés",
    (s) => s.doc >= 10,
  ],
  [
    "doc50",
    "award",
    "Bibliophile",
    "50 documents terminés",
    (s) => s.doc >= 50,
  ],
  [
    "quiz10",
    "target",
    "Bonne cible",
    "10 bonnes réponses aux exercices",
    (s) => s.quiz >= 10,
  ],
  [
    "quiz50",
    "target",
    "Cerveau en feu",
    "50 bonnes réponses",
    (s) => s.quiz >= 50,
  ],
  ["s3", "zap", "Série de 3", "3 jours d’affilée", (s) => s.bs >= 3],
  ["s7", "zap", "Série de 7", "7 jours d’affilée", (s) => s.bs >= 7],
  ["s30", "zap", "Série de 30", "30 jours d’affilée", (s) => s.bs >= 30],
  ["help5", "message", "Entraide", "5 réponses au forum", (s) => s.reply >= 5],
  [
    "best1",
    "star",
    "Utile",
    "1 réponse choisie comme meilleure",
    (s) => s.best >= 1,
  ],
  ["best5", "star", "Mentor", "5 meilleures réponses", (s) => s.best >= 5],
  ["xp500", "award", "500 XP", "Atteindre 500 XP", (s) => s.xp >= 500],
];
function toast(t) {
  let b = document.getElementById("toast");
  if (!b) {
    b = document.createElement("div");
    b.id = "toast";
    b.setAttribute("role", "status");
    document.body.append(b);
  }
  b.textContent = t;
  b.className = "show";
  clearTimeout(b._t);
  b._t = setTimeout(() => (b.className = ""), 2600);
}
async function gstats(uid) {
  if (sb) {
    const [a, c] = await Promise.all([
        sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
        sb.rpc("user_stats", { p_user: uid }),
      ]),
      p = a.data;
    return p
      ? { p, s: { ...(c.data || {}), xp: p.xp, bs: p.best_streak } }
      : null;
  }
  const g = LS("ed_g") || { xp: 0, streak: 0, bs: 0, act: {} },
    n = {},
    u = LS("ed_user") || {};
  Object.keys(g.act).forEach((k) => {
    const t = k.split(":")[0];
    n[t] = (n[t] || 0) + 1;
  });
  return {
    p: {
      id: uid,
      name: u.name || "Moi",
      bio: g.bio || "",
      avatar: g.avatar || "c0",
      xp: g.xp,
      streak: g.streak,
      best_streak: g.bs,
      cursus: u.cursus || null,
      track: u.track || null,
      level: u.level || null,
      serie: u.serie || null,
      created_at: u.created_at || null,
    },
    s: { ...n, xp: g.xp, bs: g.bs },
  };
}
async function gain(kind, ref) {
  let x = 0;
  if (sb) {
    x = (await sb.rpc("award", { p_kind: kind, p_ref: String(ref) })).data || 0;
  } else if (LS("ed_user")) {
    const g = LS("ed_g") || { xp: 0, streak: 0, bs: 0, act: {} },
      k = kind + ":" + ref,
      d = new Date().toISOString().slice(0, 10),
      y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    if (!g.act[k]) {
      g.act[k] = 1;
      x = XPS[kind] || 0;
      g.xp += x;
      g.streak = g.last == d ? g.streak : g.last == y ? g.streak + 1 : 1;
      g.last = d;
      g.bs = Math.max(g.bs, g.streak);
      LS("ed_g", g);
    }
  }
  if (x) toast("+" + x + " XP");
  return x;
}
async function gamHeader(u) {
  if (PROD && !sb) {
    const n = document.getElementById("net");
    if (n) {
      n.textContent = "Service momentanément indisponible : rechargez la page.";
      n.style.display = "block";
    }
    return;
  }
  if (!u) return;
  if (sb) {
    let m = null;
    try {
      m = JSON.parse(sessionStorage.getItem("ed_adm_" + u.id));
    } catch (e) {}
    if (!m || Date.now() - m.t > 3e5) {
      m = { v: !!(await sb.rpc("is_admin")).data, t: Date.now() };
      try {
        sessionStorage.setItem("ed_adm_" + u.id, JSON.stringify(m));
      } catch (e) {}
    }
    if (m.v)
      $("#fa").insertAdjacentHTML(
        "beforeend",
        '<a href="admin.html">Administration</a>',
      );
  }
  const d = new Date().toISOString().slice(0, 10);
  if (LS("ed_daily_" + u.id) != d) {
    LS("ed_daily_" + u.id, d);
    await gain("daily", d);
  }
  const g = await gstats(u.id);
  if (!g) return;
  if (g.p.cursus && !localStorage.getItem("ed_path")) savePath(g.p);
  const c = $("#chip");
  if (c) {
    c.hidden = false;
    c.innerHTML = `<span><span class="cx">${ic("zap", 14)} ${g.p.streak} · </span>${ic("star", 14)} ${g.p.xp} XP<span class="cx"> · Niv. ${lvl(g.p.xp)}</span></span>`;
  }
  const ids = BADGES.filter((b) => b[4](g.s)).map((b) => b[0]),
    k = "ed_bdg_" + u.id,
    old = LS(k);
  if (old)
    ids
      .filter((i) => !old.includes(i))
      .forEach((i, n) =>
        setTimeout(
          () => toast("Nouveau badge : " + BADGES.find((b) => b[0] == i)[2]),
          1500 + n * 2700,
        ),
      );
  LS(k, ids);
}

// --- thèmes : Clair (défaut), Sombre, Océan, Forêt, Auto (réglage du téléphone) ---
const THEMES = [
  ["light", "#f8fafc", "Clair"],
  ["dark", "#0b1020", "Sombre"],
  ["ocean", "#0369a1", "Océan"],
  ["forest", "#15803d", "Forêt"],
  ["auto", "linear-gradient(90deg,#f8fafc 50%,#0b1020 50%)", "Auto"],
];
const curTheme = () => {
  try {
    return localStorage.getItem("ed_theme") || "light";
  } catch (e) {
    return "light";
  }
};
function applyTheme(t) {
  const r =
      t == "auto"
        ? matchMedia("(prefers-color-scheme:dark)").matches
          ? "dark"
          : "light"
        : t,
    h = document.documentElement;
  h.dataset.theme = r;
  const m = document.querySelector("meta[name=theme-color]");
  if (m)
    m.content =
      getComputedStyle(h).getPropertyValue("--card").trim() || "#ffffff";
}
function themeUI() {
  const b = $("#th"),
    m = $("#thm");
  if (!b) return;
  const draw = () => {
    m.innerHTML = THEMES.map(
      ([k, i, n]) =>
        `<button role="menuitem" data-t="${k}" class="${curTheme() == k ? "on" : ""}"><span class="dot" style="background:${i}"></span>${n}</button>`,
    ).join("");
  };
  draw();
  const close = () => {
    m.hidden = true;
    b.setAttribute("aria-expanded", "false");
  };
  b.onclick = (e) => {
    e.stopPropagation();
    m.hidden = !m.hidden;
    b.setAttribute("aria-expanded", String(!m.hidden));
  };
  m.onclick = (e) => {
    const t = e.target.closest("[data-t]");
    if (!t) return;
    try {
      localStorage.setItem("ed_theme", t.dataset.t);
    } catch (x) {}
    applyTheme(t.dataset.t);
    draw();
    close();
  };
  document.addEventListener("click", close);
  document.addEventListener("keydown", (e) => {
    if (e.key == "Escape") close();
  });
  applyTheme(curTheme());
}
matchMedia("(prefers-color-scheme:dark)").addEventListener?.("change", () => {
  if (curTheme() == "auto") applyTheme("auto");
});

// lien de paiement Wave marchand : le montant est ajouté dynamiquement (?amount=)
const waveUrl = (a) => {
  if (!C.WAVE_LINK) return "";
  try {
    const u = new URL(C.WAVE_LINK);
    u.searchParams.set("amount", String(Math.round(a)));
    return u.href;
  } catch (e) {
    return C.WAVE_LINK;
  }
};

// --- PWA : service worker, installation, état de connexion ---
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  window._dip = e;
  const b = document.getElementById("inst");
  if (b) b.hidden = false;
});
addEventListener("appinstalled", () => {
  const b = document.getElementById("inst");
  if (b) b.hidden = true;
});
const net = () => {
  const n = document.getElementById("net");
  if (n) n.style.display = navigator.onLine ? "none" : "block";
};
addEventListener("online", net);
addEventListener("offline", net);
if ("serviceWorker" in navigator)
  addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => {}),
  );

// --- avatar : initiale sur fond de couleur (8 couleurs au choix) ---
const AVC = [
  "#4f46e5",
  "#0369a1",
  "#15803d",
  "#b45309",
  "#be185d",
  "#7c3aed",
  "#0f766e",
  "#475569",
];
const av = (a, n, s = 40) => {
  const i = /^c[0-7]$/.test(a || "") ? +a[1] : 0;
  return `<span class="avt" style="--c:${AVC[i]};width:${s}px;height:${s}px;font-size:${Math.round(s * 0.42)}px" aria-hidden="true">${esc((n || "?").trim().charAt(0).toUpperCase())}</span>`;
};

// --- sélecteur de parcours partagé (inscription + profil) : cursus > filière > classe > série ---
const pathHTML = (p) =>
  `<label for="${p}c">Cursus</label><select id="${p}c"></select><div id="${p}tw" hidden><label for="${p}t">Filière</label><select id="${p}t"></select></div><div id="${p}lw" hidden><label for="${p}l">Classe / année</label><select id="${p}l"></select></div><div id="${p}sw" hidden><label for="${p}s">Série <span class="tag">(facultatif)</span></label><select id="${p}s"></select></div>`;
function pathBind(p, C, v = {}) {
  const g = (k) => document.getElementById(p + k),
    opt = (a, ph) =>
      `<option value="">${ph}</option>` +
      a
        .map((x) => `<option value="${esc(x.id)}">${esc(x.label)}</option>`)
        .join(""),
    cu = () => C.find((x) => x.id == g("c").value);
  g("c").innerHTML =
    opt(C, "Choisir…") +
    '<option value="autre">Autre / hors système scolaire</option>';
  const upd = () => {
    const x = cu(),
      tr = x && x.tracks,
      lv = x && x.levels;
    g("tw").hidden = !tr;
    g("lw").hidden = !lv;
    if (tr) {
      const k = g("t").value;
      g("t").innerHTML = opt(x.tracks, "Choisir…");
      g("t").value = x.tracks.some((t) => t.id == k)
        ? k
        : x.tracks.length == 1
          ? x.tracks[0].id
          : "";
    }
    if (lv) {
      const k = g("l").value;
      g("l").innerHTML = opt(x.levels, "Choisir…");
      g("l").value = x.levels.some((l) => l.id == k) ? k : "";
    }
    const l = lv && x.levels.find((l) => l.id == g("l").value);
    g("sw").hidden = !(l && l.series);
    if (l && l.series) {
      const k = g("s").value;
      g("s").innerHTML = opt(x.series, "Je ne sais pas / toutes");
      g("s").value = x.series.some((s) => s.id == k) ? k : "";
    } else g("s").value = "";
  };
  g("c").onchange = () => {
    g("t").value = "";
    g("l").value = "";
    upd();
  };
  g("l").onchange = upd;
  g("c").value = v.cursus || "";
  upd();
  if (v.track) g("t").value = v.track;
  if (v.level) {
    g("l").value = v.level;
    upd();
  }
  if (v.serie) g("s").value = v.serie;
}
const pathVal = (p) => {
  const g = (k) => document.getElementById(p + k);
  return {
    cursus: g("c").value || null,
    track: g("tw").hidden ? null : g("t").value || null,
    level: g("lw").hidden ? null : g("l").value || null,
    serie: g("sw").hidden ? null : g("s").value || null,
  };
};
const pathCheck = (C, v) => {
  const x = C.find((c) => c.id == v.cursus);
  if (!v.cursus) return "Choisissez votre cursus.";
  if (x && x.tracks && !v.track) return "Choisissez votre filière.";
  if (x && x.levels && !v.level)
    return "Choisissez votre classe ou votre année.";
  return "";
};
const pathLabel = (C, v) => {
  const x = C.find((y) => y.id == (v && v.cursus));
  if (!x) return v && v.cursus == "autre" ? "Autre" : "";
  const lb = (a, i) => ((a || []).find((y) => y.id == i) || {}).label;
  return [
    x.label,
    lb(x.tracks, v.track),
    lb(x.levels, v.level),
    lb(x.series, v.serie),
  ]
    .filter(Boolean)
    .join(" › ");
};
const savePath = (v) => {
  try {
    if (v && v.cursus && v.cursus != "autre")
      localStorage.setItem(
        "ed_path",
        JSON.stringify({
          c: v.cursus,
          t: v.track || "",
          l: v.level || "",
          s: v.serie || "",
        }),
      );
  } catch (e) {}
};
