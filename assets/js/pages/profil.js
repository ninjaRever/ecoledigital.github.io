addEventListener("DOMContentLoaded", async () => {
  const R = $("#pf"),
    me = await getUser(),
    id = new URLSearchParams(location.search).get("u") || (me && me.id);
  if (!id) return needLogin();
  const g = await gstats(id);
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
    n = BADGES.filter((x) => x[4](s)).length;
  document.title = p.name + " — EcoleDigitale";
  R.innerHTML = `<div class="card prof">${av(p.avatar, p.name, 86)}<div><h2 style="margin:0">${esc(p.name)}</h2><div class="tag">${titleOf(L)} · Niveau ${L}</div><p>${p.bio ? esc(p.bio) : '<span class="tag">Pas encore de bio.</span>'}</p></div></div>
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
${own ? `<form id="ef" class="card" style="margin-top:20px"><h3>Modifier mon profil</h3><label>Couleur de l’avatar</label><div class="bar" id="av">${AV.map((x, i) => `<button type="button" class="swt ${x == cur ? "on" : ""}" data-a="${x}" aria-label="Couleur ${i + 1}" style="--c:${AVC[i]}"></button>`).join("")}</div><label for="pn">Nom affiché</label><input id="pn" value="${esc(p.name)}" maxlength="40" required><label for="pb">À propos de moi (160 caractères)</label><textarea id="pb" rows="3" maxlength="160">${esc(p.bio)}</textarea><p><button class="btn">Enregistrer</button> <button type="button" class="btn o" id="sh">Partager mon profil</button> <a class="btn o" href="compte.html">Paramètres</a></p></form>` : ""}`;
  if (own) {
    let avs = cur;
    $("#av").onclick = (e) => {
      if (e.target.dataset.a) {
        avs = e.target.dataset.a;
        [...$("#av").children].forEach((x) =>
          x.classList.toggle("on", x === e.target),
        );
      }
    };
    $("#ef").onsubmit = async (e) => {
      e.preventDefault();
      const v = {
        name: $("#pn").value.trim() || p.name,
        bio: $("#pb").value.trim().slice(0, 160),
        avatar: avs,
      };
      if (sb) {
        await sb.from("profiles").update(v).eq("id", me.id);
        await sb.auth.updateUser({ data: { full_name: v.name } });
      } else {
        LS("ed_user", { ...me, name: v.name });
        LS("ed_g", {
          ...(LS("ed_g") || { xp: 0, streak: 0, bs: 0, act: {} }),
          bio: v.bio,
          avatar: v.avatar,
        });
      }
      toast("Profil enregistré");
      setTimeout(() => location.reload(), 700);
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
