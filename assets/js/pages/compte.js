addEventListener("DOMContentLoaded", async () => {
  const R = $("#a"),
    rec = location.hash.includes("type=recovery");
  let u = await getUser();
  if (!u && rec) {
    await new Promise((r) => setTimeout(r, 900));
    u = await getUser();
  }
  if (!u) return needLogin();
  const pf = (t) =>
    `<form id="pf" class="card"><h3>${t}</h3><label for="n1">Nouveau mot de passe (8 caractères min.)</label><input id="n1" type="password" minlength="8" required autocomplete="new-password"><label for="n2">Confirmer</label><input id="n2" type="password" required autocomplete="new-password"><p><button class="btn">Enregistrer</button></p><div id="pm" role="alert"></div></form>`;
  const bind = () => {
    $("#pf").onsubmit = async (e) => {
      e.preventDefault();
      const m = $("#pm"),
        a = $("#n1").value;
      m.className = "msg er";
      if (a !== $("#n2").value)
        return (m.textContent = "Les mots de passe ne correspondent pas.");
      if (!sb) return (m.textContent = "Indisponible en mode démo.");
      const r = await sb.auth.updateUser({ password: a });
      if (r.error)
        return (m.textContent =
          "Mot de passe refusé : choisissez-en un plus solide.");
      m.className = "msg ok";
      m.textContent = "Mot de passe mis à jour.";
      e.target.reset();
      if (rec) setTimeout(() => (location.href = "compte.html"), 1200);
    };
  };
  if (rec) {
    R.innerHTML =
      '<div class="box">' + pf("Choisissez un nouveau mot de passe") + "</div>";
    bind();
    return;
  }
  const [cat, B, own, rq, done, CU] = await Promise.all([
      catalog(),
      books(),
      owned(),
      reqs(),
      getDone(),
      curriculum().then((x) => x.cursus),
    ]),
    g = await gstats(u.id),
    pl = g ? pathLabel(CU, g.p) : "",
    tot = cat.courses.flatMap((c) =>
      c.chapters.flatMap((h) => h.resources),
    ).length,
    mine = B.filter((b) => own.has(b.id)),
    pd = rq.filter((r) => r.status == "pending");
  R.innerHTML = `<h2>Mon compte</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
<div class="card"><h3>Mon profil</h3><p style="margin:0"><b>${esc(nameOf(u))}</b></p><p class="tag" style="margin:2px 0">${esc(u.email)}</p><p class="tag" style="margin:2px 0 12px">${pl ? esc(pl) : "Parcours non renseigné"}</p><a class="btn sm" href="profil.html#ef">Modifier mon profil</a></div>
<div class="card"><h3>Ma progression</h3><div class="pg"><i style="width:${tot ? Math.round((100 * done.size) / tot) : 0}%"></i></div><p class="tag">${done.size} document${done.size > 1 ? "s" : ""} terminé${done.size > 1 ? "s" : ""} sur ${tot}</p><a class="btn sm" href="catalogue.html">Continuer mes cours</a></div>
<div class="card"><h3>Ma bibliothèque</h3>${mine.map((b) => `<div class="res"><span class="t">${esc(b.title)}</span><a class="btn sm" href="lire.html?book=${esc(b.id)}">Lire</a></div>`).join("") || '<p class="tag">Aucun livre payant débloqué.</p>'}${pd.map((r) => `<div class="res"><span class="t">${esc((B.find((b) => b.id == r.book_id) || {}).title || r.book_id)}</span><span class="badge pa">Paiement en vérification</span></div>`).join("")}</div>
${pf("Changer de mot de passe")}
<div class="card"><h3>Sessions</h3><p class="tag">Vous restez connecté sur cet appareil jusqu’à la déconnexion.</p><p><button class="btn o" id="lo2">Se déconnecter</button></p>${sb ? '<p><button class="btn o" id="lo3">Se déconnecter de tous les appareils</button></p>' : ""}</div>
<div class="card"><h3>Supprimer mon compte</h3><p class="tag">Efface définitivement votre profil, votre progression, vos demandes d’achat et vos messages du forum. Cette action est irréversible.</p><p><button class="btn o" id="del" style="color:#dc2626;border-color:#dc2626">Supprimer mon compte</button></p></div></div>`;
  bind();
  $("#lo2").onclick = logout;
  if (sb)
    $("#lo3").onclick = async () => {
      await sb.auth.signOut({ scope: "global" });
      location.href = "index.html";
    };
  $("#del").onclick = async () => {
    if (
      !confirm(
        "Supprimer définitivement votre compte ? Votre profil, votre progression, vos demandes et vos messages du forum seront effacés. Cette action est irréversible.",
      )
    )
      return;
    if (sb) {
      const r = await sb.rpc("delete_account");
      if (r.error) {
        toast("Suppression impossible : contactez-nous");
        return;
      }
      await sb.auth.signOut({ scope: "local" });
    } else
      ["ed_user", "ed_g", "ed_path"].forEach((k) => localStorage.removeItem(k));
    location.href = "index.html";
  };
});
