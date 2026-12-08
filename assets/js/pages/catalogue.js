addEventListener("DOMContentLoaded", async () => {
  const [d, cu] = await Promise.all([catalog(), curriculum()]),
    C = cu.cursus,
    P = new URLSearchParams(location.search),
    K = "ed_path";
  let sel = {
    c: P.get("c") || P.get("niveau") || "",
    t: P.get("t") || "",
    l: P.get("l") || "",
    s: P.get("s") || "",
  };
  if (![...P.keys()].length) {
    try {
      sel = { ...sel, ...JSON.parse(localStorage.getItem(K) || "{}") };
    } catch (e) {}
  }
  const cur = () => C.find((x) => x.id == sel.c),
    norm = (s) =>
      (s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase(),
    lab = (a, id) => ((a || []).find((x) => x.id == id) || {}).label || "";
  const inCu = (x) =>
    d.courses.filter((c) => (c.where || []).some((w) => w.cursus == x.id))
      .length;
  function match(c) {
    let b = null;
    for (const w of c.where || []) {
      if (w.cursus != sel.c) continue;
      if (sel.t && w.track && w.track != sel.t) continue;
      if (sel.l && w.level && w.level != sel.l) continue;
      if (sel.s && w.serie && w.serie != sel.s) continue;
      const x = (sel.l && w.level == sel.l) || (sel.s && w.serie == sel.s);
      if (!b || x) b = x ? "x" : "c";
    }
    return b;
  }
  const pathLabel = () => {
    const x = cur();
    if (!x) return "";
    return [
      x.label,
      lab(x.tracks, sel.t),
      lab(x.levels, sel.l),
      lab(x.series, sel.s),
    ]
      .filter(Boolean)
      .join(" › ");
  };
  function norm2() {
    const x = cur();
    if (!x) {
      sel.t = sel.l = sel.s = "";
      return;
    }
    if (x.tracks && !x.tracks.some((t) => t.id == sel.t))
      sel.t = x.tracks.length == 1 ? x.tracks[0].id : "";
    if (!x.tracks) sel.t = "";
    if (!x.levels || !x.levels.some((l) => l.id == sel.l)) sel.l = "";
    const lv = (x.levels || []).find((l) => l.id == sel.l);
    if (!lv || !lv.series || !(x.series || []).some((s) => s.id == sel.s))
      sel.s = "";
  }
  function save() {
    const q = new URLSearchParams(Object.entries(sel).filter(([, v]) => v));
    history.replaceState(
      null,
      "",
      location.pathname + (q.toString() ? "?" + q : ""),
    );
    try {
      localStorage.setItem(K, JSON.stringify(sel));
    } catch (e) {}
  }
  const chips = (k, items, all) =>
    `<div class="bar" role="group">${all ? `<button class="chip ${sel[k] ? "" : "on"}" data-k="${k}" data-v="">${all}</button>` : ""}${items.map((i) => `<button class="chip ${sel[k] == i.id ? "on" : ""}" data-k="${k}" data-v="${esc(i.id)}">${esc(i.label)}</button>`).join("")}</div>`;
  function draw() {
    norm2();
    const x = cur();
    $("#cs").innerHTML = C.map((y) => cuCard(y, inCu(y), y.id == sel.c)).join(
      "",
    );
    let h = "";
    if (x) {
      h += `<h2 class="stl">2. ${x.tracks ? "Ma filière" : "Ma classe"}</h2>`;
      if (x.tracks && x.tracks.length > 1) h += chips("t", x.tracks);
      else if (x.tracks) h += `<p class="tag">${esc(x.tracks[0].label)}</p>`;
      if (x.levels && (!x.tracks || sel.t))
        h +=
          (x.tracks
            ? '<p class="tag" style="margin:6px 0 0">Année (facultatif)</p>'
            : "") +
          chips(
            "l",
            x.levels,
            x.tracks ? "Toutes les années" : "Toutes les classes",
          );
      const lv = (x.levels || []).find((l) => l.id == sel.l);
      if (lv && lv.series)
        h +=
          '<p class="tag" style="margin:6px 0 0">Série (facultatif)</p>' +
          chips("s", x.series, "Toutes les séries");
    }
    $("#st").innerHTML = h;
    let r = "";
    if (!x)
      r =
        '<div class="card hint">Choisissez un cursus ci-dessus pour afficher vos cours.</div>';
    else if (x.tracks && !sel.t)
      r =
        '<div class="card hint">Choisissez votre filière pour afficher les cours.</div>';
    else {
      const L = d.courses.map((c) => [c, match(c)]).filter(([, m]) => m),
        ex = L.filter(([, m]) => m == "x").map(([c]) => c),
        co = L.filter(([, m]) => m == "c").map(([c]) => c),
        lv = (x.levels || []).find((l) => l.id == sel.l),
        pl = (lv && lv.planned) || [];
      r = `<h2 class="stl">3. Mes cours <span class="tag">${esc(pathLabel())}</span></h2>`;
      if (ex.length)
        r += `<h3 class="gt">Pour ${esc(lab(x.series, sel.s) || lab(x.levels, sel.l))}</h3><div class="grid">${ex.map(card).join("")}</div>`;
      if (co.length)
        r += `${sel.l || sel.s ? `<h3 class="gt">Communs à ${sel.l || sel.s ? "toutes les années" : ""}</h3>` : ""}<div class="grid">${co.map(card).join("")}</div>`;
      if (pl.length)
        r += `<h3 class="gt">Matières prévues</h3><div class="grid">${pl.map((n) => `<div class="card soon"><h3>${esc(n)}</h3><span class="tag">Bientôt</span></div>`).join("")}</div>`;
      if (!ex.length && !co.length)
        r += `<div class="card hint"><h3 style="margin-top:0">Les cours arrivent bientôt</h3><p class="tag">Nous ajoutons les cours étape par étape. Dites-nous ce dont vous avez besoin : cela nous aide à choisir les prochains cours à publier.</p><a class="btn" href="contact.html?sujet=${encodeURIComponent("Demande de cours : " + pathLabel())}">Demander ce cours ${ic("arrow-right", 16)}</a></div>`;
      else if (sel.l && !ex.length)
        r += `<p class="tag" style="margin-top:14px">Pas encore de cours spécifiques à ${esc(lab(x.levels, sel.l))}. <a href="contact.html?sujet=${encodeURIComponent("Demande de cours : " + pathLabel())}">Demander un cours</a></p>`;
    }
    $("#rs").innerHTML = r;
    save();
  }
  $("#cs").onclick = (e) => {
    const a = e.target.closest("[data-c]");
    if (!a) return;
    e.preventDefault();
    sel = { c: a.dataset.c, t: "", l: "", s: "" };
    draw();
    $("#st").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  $("#st").onclick = (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    sel[b.dataset.k] = b.dataset.v;
    if (b.dataset.k == "t") {
      sel.l = "";
      sel.s = "";
    }
    if (b.dataset.k == "l") sel.s = "";
    draw();
  };
  $("#q").oninput = () => {
    const q = norm($("#q").value.trim());
    $("#sr").hidden = q.length < 2;
    $("#stp").hidden = q.length >= 2;
    if (q.length < 2) return;
    const L = d.courses.filter(
      (c) =>
        norm(c.title).includes(q) ||
        c.chapters.some((h) => norm(h.title).includes(q)),
    );
    $("#sr").innerHTML =
      `<p class="tag">${L.length} résultat${L.length > 1 ? "s" : ""}</p><div class="grid">${
        L.map((c) => {
          const w = (c.where || [])[0] || {},
            x = C.find((y) => y.id == w.cursus);
          return card(c).replace(
            "</span></a>",
            ` · ${esc([x && x.label, x && lab(x.tracks, w.track)].filter(Boolean).join(" › "))}</span></a>`,
          );
        }).join("") ||
        '<div class="card hint">Aucun cours trouvé. Essayez un autre mot, ou parcourez les cursus.</div>'
      }</div>`;
  };
  draw();
});
