addEventListener("DOMContentLoaded", async () => {
  const u = await getUser(),
    cat = await catalog(),
    T = new URLSearchParams(location.search).get("t"),
    R = $("#f"),
    cn = (id) => (cat.courses.find((c) => c.id == id) || {}).title || "Général",
    opt = cat.courses
      .map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`)
      .join(""),
    dm = sb
      ? ""
      : '<div class="demo">Mode démo : les discussions ne sont visibles que sur cet appareil.</div>';
  T ? await topic() : await list();
  async function list() {
    const [ts, rs] = await Promise.all([rows("topics"), rows("replies")]),
      n = {};
    rs.forEach((r) => (n[r.topic_id] = (n[r.topic_id] || 0) + 1));
    let fc = "",
      fs = "";
    R.innerHTML = `${dm}<h2>Forum d’entraide</h2><div class="row"><button class="btn" id="nw">${ic("plus", 16)} Poser une question</button><select id="fc" aria-label="Cours"><option value="">Tous les cours</option><option value="general">Général</option>${opt}</select><span id="fs"></span></div>
<form id="nf" class="card" hidden><label for="nt">Titre de votre question</label><input id="nt" required minlength="5" maxlength="150"><label for="nc">Cours concerné</label><select id="nc"><option value="general">Général</option>${opt}</select><label for="nb">Détails</label><textarea id="nb" rows="5" required minlength="5" maxlength="5000"></textarea><p><button class="btn">Publier</button> <button type="button" class="btn o" id="cx">Annuler</button></p></form><div id="ls"></div>`;
    const draw = () => {
      $("#fs").innerHTML = [
        ["", "Toutes"],
        ["0", "Sans réponse"],
        ["1", "Résolues"],
      ]
        .map(
          ([v, t]) =>
            `<button class="chip ${fs == v ? "on" : ""}" data-s="${v}">${t}</button>`,
        )
        .join("");
      const l = ts.filter(
        (t) =>
          (!fc || t.course_id == fc) &&
          (fs === "" || (fs == "1" ? t.solved : !t.solved && !n[t.id])),
      );
      $("#ls").innerHTML =
        l
          .map(
            (t) =>
              `<a class="card tp" href="forum.html?t=${t.id}"><h3>${esc(t.title)}</h3><span class="tag">${esc(cn(t.course_id))} · ${esc(t.author_name)} · ${ago(t.created_at)} · ${ic("message", 14)} ${n[t.id] || 0} ${t.solved ? '<span class="badge ok">Résolu</span>' : ""}</span></a>`,
          )
          .join("") ||
        "<p>Aucune question pour l’instant. Soyez le premier !</p>";
    };
    draw();
    $("#fs").onclick = (e) => {
      if (e.target.dataset.s !== undefined) {
        fs = e.target.dataset.s;
        draw();
      }
    };
    $("#fc").onchange = (e) => {
      fc = e.target.value;
      draw();
    };
    $("#nw").onclick = () => {
      if (!u) return needLogin();
      $("#nf").hidden = false;
      $("#nt").focus();
    };
    $("#cx").onclick = () => ($("#nf").hidden = true);
    $("#nf").onsubmit = async (e) => {
      e.preventDefault();
      const t = await add("topics", {
        title: $("#nt").value.trim(),
        body: $("#nb").value.trim(),
        course_id: $("#nc").value,
      });
      t
        ? (location.href = "forum.html?t=" + t.id)
        : alert("Publication impossible, réessayez.");
    };
  }
  async function topic() {
    const t = (await rows("topics", { id: T }))[0];
    if (!t) {
      R.innerHTML =
        '<p>Sujet introuvable. <a href="forum.html">Retour au forum</a></p>';
      return;
    }
    const rs = (await rows("replies", { topic_id: t.id })).sort(
        (a, b) =>
          !!b.is_answer - !!a.is_answer ||
          String(a.created_at).localeCompare(b.created_at),
      ),
      own = u && t.user_id == u.id;
    document.title = t.title + " — EcoleDigitale";
    R.innerHTML = `${dm}<div class="bc"><a href="forum.html">Forum</a> › ${esc(cn(t.course_id))}</div><h2>${esc(t.title)} ${t.solved ? '<span class="badge ok">Résolu</span>' : ""}</h2><p class="tag"><a href="profil.html?u=${t.user_id}">${esc(t.author_name)}</a> · ${ago(t.created_at)}</p><div class="card pre">${esc(t.body)}</div><h3>${rs.length} réponse${rs.length > 1 ? "s" : ""}</h3>
${rs.map((r) => `<div class="rp ${r.is_answer ? "best" : ""}"><div class="tag"><a href="profil.html?u=${r.user_id}">${esc(r.author_name)}</a> · ${ago(r.created_at)} ${r.is_answer ? `<span class="badge ok">${ic("check", 14)} Meilleure réponse</span>` : ""}</div><div class="pre">${esc(r.body)}</div>${own && !r.is_answer ? `<button class="chip" data-b="${r.id}">${ic("check", 14)} C’est la bonne réponse</button>` : ""}</div>`).join("")}
${u ? `<form id="rf"><label for="rb">Votre réponse</label><textarea id="rb" rows="4" required minlength="2" maxlength="5000"></textarea><p><button class="btn">Répondre</button></p></form>` : '<p><a class="btn" href="connexion.html?next=${encodeURIComponent(location.pathname.split(' / ').pop()+location.search)}">Se connecter pour répondre</a></p>'}`;
    R.onclick = async (e) => {
      const b = e.target.dataset.b;
      if (b) {
        await upd("replies", b, { is_answer: true });
        await upd("topics", t.id, { solved: true });
        topic();
      }
    };
    if (u)
      $("#rf").onsubmit = async (e) => {
        e.preventDefault();
        await add("replies", { topic_id: t.id, body: $("#rb").value.trim() });
        topic();
      };
  }
});
