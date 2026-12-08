addEventListener("DOMContentLoaded", async () => {
  const [d, cu] = await Promise.all([catalog(), curriculum()]),
    id = new URLSearchParams(location.search).get("id"),
    c = d.courses.find((x) => x.id == id);
  if (!c) {
    $("#c").innerHTML =
      '<p>Cours introuvable. <a href="catalogue.html">Retour au catalogue</a></p>';
    return;
  }
  document.title = c.title + " — EcoleDigitale";
  const me = await getUser(),
    done = await getDone(),
    all = c.chapters.flatMap((x) => x.resources),
    n = all.filter((r) => done.has(r.id)).length,
    pc = all.length ? Math.round((100 * n) / all.length) : 0,
    nx = all.find((r) => !done.has(r.id)) || all[0],
    w = (c.where || [])[0] || {},
    x = cu.cursus.find((y) => y.id == w.cursus),
    lb = (a, i) => ((a || []).find((y) => y.id == i) || {}).label;
  const L = (r) => `lire.html?c=${esc(c.id)}&r=${esc(r.id)}`,
    yt = (u) => {
      const m = u.match(/(?:youtu\.be\/|v=)([\w-]{11})/);
      return m
        ? `<iframe loading="lazy" allowfullscreen src="https://www.youtube-nocookie.com/embed/${m[1]}" title="Vidéo"></iframe>`
        : `<a class="card" href="${esc(u)}" target="_blank" rel="noopener">Ouvrir la vidéo</a>`;
    },
    vids = (a, t) =>
      a && a.length
        ? `<details class="v"><summary>${t} (${a.length})</summary><div class="vd">${a.map((v) => yt(v.url)).join("")}</div></details>`
        : "";
  const crumb = `<a href="index.html">Accueil</a> › <a href="catalogue.html">Cours</a>${x ? ` › <a href="catalogue.html?c=${esc(x.id)}${w.track ? "&t=" + esc(w.track) : ""}">${esc([x.label, lb(x.tracks, w.track)].filter(Boolean).join(" › "))}</a>` : ""} › ${esc(c.title)}`;
  $("#c").innerHTML =
    `<div class="bc">${crumb}</div><h1>${esc(c.title)}</h1><p class="tag">${all.length} document${all.length > 1 ? "s" : ""}${nVid(c) ? " · " + nVid(c) + " vidéo" + (nVid(c) > 1 ? "s" : "") : ""}</p>${me ? `<div class="pg"><i style="width:${pc}%"></i></div><p class="tag">${n}/${all.length} terminés (${pc} %)</p>` : `<div class="demo">Mode visiteur : ${guestLeft()} document${guestLeft() > 1 ? "s" : ""} gratuit${guestLeft() > 1 ? "s" : ""} restant${guestLeft() > 1 ? "s" : ""} sur ${guestMax()}. <a href="${signupUrl()}">Créez un compte gratuit</a> pour lire sans limite, télécharger et suivre votre progression.</div>`}` +
    (nx
      ? `<div class="cta"><a class="btn" href="${L(nx)}">${n ? "Continuer la lecture" : "Commencer"} ${ic("arrow-right", 16)}</a><span class="tag">${esc(nx.title)}</span></div>`
      : "") +
    c.chapters
      .filter((h) => h.resources.length || (h.videos || []).length)
      .map(
        (ch) =>
          `<div class="card" style="margin-bottom:14px"><h3>${esc(ch.title)}</h3>${ch.resources.map((r) => `<div class="res"><span class="st ${done.has(r.id) ? "d" : ""}" title="${done.has(r.id) ? "Terminé" : "À lire"}">${done.has(r.id) ? ic("check", 14) : ""}</span><span class="t">${esc(r.title)}</span><a class="btn sm" href="${L(r)}">Lire</a>${me ? `<a class="ic" href="${esc(r.url)}" download title="Télécharger le PDF" aria-label="Télécharger">${ic("download", 18)}</a>` : `<a class="ic" href="${signupUrl()}" title="Compte requis pour télécharger" aria-label="Compte requis">${ic("lock", 18)}</a>`}</div>`).join("")}${vids(ch.videos, "Vidéo" + ((ch.videos || []).length > 1 ? "s" : "") + " du chapitre")}</div>`,
      )
      .join("") +
    vids(c.videos, "Vidéos complémentaires");
});
