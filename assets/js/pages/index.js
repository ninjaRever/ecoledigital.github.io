async function dash() {
  const me = await getUser(),
    D = $("#dash");
  if (!me) {
    D.innerHTML = `<div class="card"><h3 style="margin-top:0">Apprenez en jouant</h3><p>Gagnez des XP en lisant et en vous exerçant, montez de niveau, débloquez des badges et des remises sur la bibliothèque.</p><a class="btn" href="connexion.html?mode=signup">Rejoindre gratuitement</a></div>`;
    return;
  }
  const g = await gstats(me.id);
  if (!g) return;
  const x = g.p.xp,
    L = lvl(x),
    a = lvlStart(L),
    b = lvlStart(L + 1),
    [ts, rs] = await Promise.all([rows("topics"), rows("replies")]),
    hr = new Set(rs.map((r) => r.topic_id)),
    op = ts
      .filter((t) => !t.solved && !hr.has(t.id) && t.user_id != me.id)
      .slice(0, 3);
  D.innerHTML = `<div class="card"><h2 style="margin-top:0">Bonjour ${esc(nameOf(me))} </h2><div class="row"><b>${ic("star", 16)} ${x} XP</b><span>${ic("zap", 16)} ${g.p.streak} jour${g.p.streak > 1 ? "s" : ""} de suite</span><span class="tag">Niveau ${L} · ${titleOf(L)}</span></div><div class="pg"><i style="width:${Math.round((100 * (x - a)) / (b - a))}%"></i></div><div class="cta"><a class="btn" href="exercices.html">Défi du jour</a><a class="btn o" href="catalogue.html">Continuer à apprendre</a></div>${op.length ? `<h3>Aidez un camarade (+5 XP)</h3>${op.map((t) => `<a class="card tp" href="forum.html?t=${t.id}"><b>${esc(t.title)}</b></a>`).join("")}` : ""}</div>`;
}
addEventListener("DOMContentLoaded", async () => {
  const d = await catalog();
  dash();
  $("#gm").textContent = guestMax();
  Promise.all([curriculum()]).then(([cu]) => {
    $("#cu").innerHTML = cu.cursus
      .map((y) =>
        cuCard(
          y,
          d.courses.filter((c) => (c.where || []).some((w) => w.cursus == y.id))
            .length,
          false,
        ),
      )
      .join("");
  });
  $("#top").innerHTML = d.courses
    .filter((c) => c.chapters.some((x) => x.resources.length))
    .slice(0, 6)
    .map(card)
    .join("");
  $("#nl").onsubmit = (e) => {
    e.preventDefault();
    send("newsletter", { email: e.target.email.value }, $("#nm"));
  };
});
