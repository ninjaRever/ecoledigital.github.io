addEventListener("DOMContentLoaded", async () => {
  const R = $("#pf"),
    me = await getUser(),
    id = new URLSearchParams(location.search).get("u") || (me && me.id);
  if (!id) return needLogin();
  const [g, CU] = await Promise.all([
    gstats(id),
    curriculum().then((x) => x.cursus),
  ]);
  if (!g) {
    R.innerHTML =
      '<p>Profil introuvable. <a href="classement.html">Voir le classement</a></p>';
    return;
  }
  const { p, s } = g,
    own = me && me.id == id,
    L = lvl(p.xp),
    a = lvlStart(L),
    b = lvlStart(L + 1),
    AV = AVC.map((_, i) => "c" + i),
    cur = /^c[0-7]$/.test(p.avatar) ? p.avatar : "c0",
    n = BADGES.filter((x) => x[4](s)).length,
    pl = pathLabel(CU, p),
    since = p.created_at
      ? new Date(p.created_at).toLocaleDateString("fr-FR", {
          month: "long",
          year: "numeric",
        })
      : "";
  document.title = p.name + " — EcoleDigitale";
  let pr = {};
  if (own) {
    if (sb)
      pr =
        (
          await sb
            .from("profile_private")
            .select("*")
            .eq("id", me.id)
            .maybeSingle()
        ).data || {};
    else {
      const u = LS("ed_user") || {};
      pr = { full_name: u.full_name, school: u.school, city: u.city };
    }
  }
  R.innerHTML = `<div class="card prof">${av(p.avatar, p.name, 86)}<div><h2 style="margin:0">${esc(p.name)}</h2><div class="tag">${pl ? esc(pl) + " · " : ""}${titleOf(L)} · Niveau ${L}${since ? " · Membre depuis " + esc(since) : ""}</div><p>${p.bio ? esc(p.bio) : '<span class="tag">Pas encore de bio.</span>'}</p></div></div>
${own && !p.cursus ? '<div class="demo">Complétez votre parcours (cursus, classe) pour retrouver vos cours plus vite. <a href="#ef">Compléter mon profil</a></div>' : ""}
<div class="card"><div class="row"><b>${ic("star", 16)} ${p.xp} XP</b><span>${ic("zap", 16)} Série : ${p.streak} jour${p.streak > 1 ? "s" : ""}</span><span class="tag">Record : ${p.best_streak}</span></div><div class="pg"><i style="width:${Math.round((100 * (p.xp - a)) / (b - a))}%"></i></div><p class="tag">${b - p.xp} XP avant le niveau ${L + 1}${L >= 4 ? "" : " · remises sur la bibliothèque dès le niveau 4"}</p></div>
<div class="stt">${[
    ["book-open", "Documents", s.doc],
    ["target", "Bonnes réponses", s.quiz],
    ["message", "Réponses forum", s.reply],
    ["star", "Meilleures réponses", s.best],
  ]
    .map(
      (x) =>
        `<div class="card"><b>${ic(x[0], 20)} ${x[2] || 0}</b><span class="tag">${x[1]}</span></div>`,
    )
    .join("")}</div>
<h3>Badges (${n}/${BADGES.length})</h3><div class="grid bdg">${BADGES.map((x) => `<div class="card ${x[4](s) ? "" : "lock"}"><div class="be">${ic(x[1], 28)}</div><b>${esc(x[2])}</b><div class="tag">${esc(x[3])}</div></div>`).join("")}</div>
${
  own
    ? `<form id="ef" class="card" style="margin-top:20px"><h3>Modifier mon profil</h3><label>Couleur de l’avatar</label><div class="bar" id="av">${AV.map((x, i) => `<button type="button" class="swt ${x == cur ? "on" : ""}" data-a="${x}" aria-label="Couleur ${i + 1}" style="--c:${AVC[i]}"></button>`).join("")}</div>
<label for="pn">Nom affiché <span class="tag">(public)</span></label><input id="pn" value="${esc(p.name)}" maxlength="40" required><label for="pb">À propos de moi <span class="tag">(public, 160 caractères)</span></label><textarea id="pb" rows="3" maxlength="160">${esc(p.bio)}</textarea>
<h3 class="fs">Mon parcours <span class="tag">(public)</span></h3>${pathHTML("pe")}
<h3 class="fs">Informations privées <span class="tag">(visibles seulement par vous et l’équipe)</span></h3><label for="pfn">Nom complet</label><input id="pfn" value="${esc(pr.full_name || "")}" maxlength="120" autocomplete="name"><div class="two"><div><label for="psc">Établissement</label><input id="psc" value="${esc(pr.school || "")}" maxlength="120"></div><div><label for="pci">Ville</label><input id="pci" value="${esc(pr.city || "")}" maxlength="80"></div></div>
<p><button class="btn" id="ebtn">Enregistrer</button> <button type="button" class="btn o" id="sh">Partager mon profil</button> <a class="btn o" href="compte.html">Paramètres du compte</a></p><div id="em" role="alert"></div></form>`
    : ""
}`;
  if (own) {
    pathBind("pe", CU, p);
    let avs = cur;
    $("#av").onclick = (e) => {
      if (e.target.dataset.a) {
        avs = e.target.dataset.a;
        [...$("#av").children].forEach((x) =>
          x.classList.toggle("on", x === e.target),
        );
      }
    };
    const em = $("#em"),
      say = (t, ok) => {
        em.className = "msg " + (ok ? "ok" : "er");
        em.textContent = t;
      };
    $("#ef").onsubmit = async (e) => {
      e.preventDefault();
      const name = $("#pn").value.trim(),
        pv = pathVal("pe"),
        pe = pathCheck(CU, pv);
      if (!name) return say("Le nom affiché est obligatoire.");
      if (pe) return say(pe);
      const v = {
          name,
          bio: $("#pb").value.trim().slice(0, 160),
          avatar: avs,
          ...pv,
        },
        priv = {
          full_name: $("#pfn").value.trim() || null,
          school: $("#psc").value.trim() || null,
          city: $("#pci").value.trim() || null,
        };
      $("#ebtn").disabled = true;
      say("Enregistrement…", 1);
      try {
        if (sb) {
          const r1 = await sb.from("profiles").update(v).eq("id", me.id),
            r2 = await sb
              .from("profile_private")
              .upsert({ id: me.id, ...priv });
          if (r1.error || r2.error) throw r1.error || r2.error;
          await sb.auth.updateUser({
            data: {
              display_name: name,
              full_name: priv.full_name || "",
              cursus: pv.cursus || "",
              track: pv.track || "",
              level: pv.level || "",
              serie: pv.serie || "",
              school: priv.school || "",
              city: priv.city || "",
            },
          });
        } else {
          LS("ed_user", {
            ...(LS("ed_user") || {}),
            name,
            full_name: priv.full_name,
            school: priv.school,
            city: priv.city,
            ...pv,
          });
          LS("ed_g", {
            ...(LS("ed_g") || { xp: 0, streak: 0, bs: 0, act: {} }),
            bio: v.bio,
            avatar: v.avatar,
          });
        }
        savePath(pv);
        toast("Profil enregistré");
        setTimeout(() => location.reload(), 600);
      } catch (err) {
        say(
          "Enregistrement impossible : " +
            ((err && err.message) || "réessayez dans un instant") +
            ".",
        );
      } finally {
        $("#ebtn").disabled = false;
      }
    };
    $("#sh").onclick = async () => {
      const u = location.origin + location.pathname + "?u=" + me.id;
      try {
        navigator.share
          ? await navigator.share({
              title: p.name + " sur EcoleDigitale",
              url: u,
            })
          : (await navigator.clipboard.writeText(u), toast("Lien copié"));
      } catch (e) {}
    };
  }
});
