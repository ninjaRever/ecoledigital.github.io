addEventListener("DOMContentLoaded", async () => {
  const q = new URLSearchParams(location.search),
    bid = q.get("book"),
    box = $("#pages");
  let c, all, i, r;
  if (bid) {
    const b = (await books()).find((x) => x.id == bid),
      u = b && (q.get("preview") && b.preview ? b.preview : await bookUrl(b));
    r = u
      ? {
          id: (q.get("preview") ? "preview-" : "book-") + b.id,
          title: b.title + (q.get("preview") ? " (aperçu)" : ""),
          ch: "Bibliothèque",
          url: u,
        }
      : null;
    all = [r];
    i = 0;
    c = { id: "", title: "Bibliothèque" };
  } else {
    const d = await catalog();
    c = d.courses.find((x) => x.id == q.get("c"));
    all = c
      ? c.chapters.flatMap((h) =>
          h.resources.map((r) => ({ ...r, ch: h.title })),
        )
      : [];
    i = all.findIndex((r) => r.id == q.get("r"));
    r = all[i];
  }
  if (!r) {
    box.innerHTML =
      '<p style="color:#fff;padding:0 16px">Document introuvable ou accès non autorisé. <a href="' +
      (bid ? "bibliotheque" : "catalogue") +
      '.html" style="color:#fff">Retour</a></p>';
    return;
  }
  const me = await getUser();
  if (!me && !guestAllow(r.id)) {
    box.innerHTML = `<div class="card" style="max-width:520px;margin:30px auto;text-align:center;background:var(--card);color:var(--tx)"><h3>Limite des documents gratuits atteinte</h3><p>Vous avez lu ${guestMax()} documents sans compte. Créez un compte gratuit (30 secondes) pour lire sans limite, télécharger les PDF, suivre votre progression et participer au forum.</p><p><a class="btn" href="${signupUrl()}">Créer un compte gratuit</a></p><p><a class="btn o" href="connexion.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}">J’ai déjà un compte</a></p><p><a href="${bid ? "bibliotheque" : "catalogue"}.html">${ic("arrow-left", 16)} Retour</a></p></div>`;
    $(".tb").hidden = true;
    $(".pn").hidden = true;
    return;
  }
  const back = bid
      ? "bibliotheque.html"
      : "cours.html?id=" + encodeURIComponent(c.id),
    go = (j) =>
      !bid && all[j]
        ? `lire.html?c=${encodeURIComponent(c.id)}&r=${encodeURIComponent(all[j].id)}`
        : null;
  document.title = r.title + " — " + c.title;
  $("#bc").innerHTML = bid
    ? `<a href="bibliotheque.html">Bibliothèque</a> › ${esc(r.title)}`
    : `<a href="catalogue.html">Cours</a> › <a href="${back}">${esc(c.title)}</a> › ${esc(r.ch)}`;
  $("#tt").textContent = bid ? r.title : `${r.title} (${i + 1}/${all.length})`;
  $("#bk").href = back;
  $("#bk .lb").textContent = bid ? "Livres" : "Cours";
  $("#dl").href = r.url;
  if (!me) {
    $("#dl").removeAttribute("download");
    $("#dl").href = signupUrl();
    $("#dl").innerHTML = ic("lock", 18);
    $("#dl").title = "Compte requis pour télécharger";
    $("#dn").hidden = true;
    $("#bc").insertAdjacentHTML(
      "afterend",
      `<div class="demo">Mode visiteur : ${G().length}/${guestMax()} documents gratuits utilisés. <a href="${signupUrl()}">Créer un compte gratuit</a></div>`,
    );
  }
  [
    ["pv", i - 1, ""],
    ["nx", i + 1, ""],
  ].forEach(([k, j, t]) => {
    const a = $("#" + k);
    go(j)
      ? (a.href = go(j))
      : (a.classList.add("off"), a.removeAttribute("href"));
  });
  if (!go(i + 1)) {
    $("#nx").textContent = bid
      ? "Retour à la bibliothèque"
      : "Terminer le cours";
    $("#nx").href = back;
    $("#nx").classList.remove("off");
  }
  const done = await getDone();
  const paint = () => {
    const b = $("#dn");
    b.innerHTML =
      ic("check", 16) +
      '<span class="lb">' +
      (done.has(r.id) ? "Terminé" : "Marquer terminé") +
      "</span>";
    b.className = "btn sm" + (done.has(r.id) ? "" : " o");
  };
  paint();
  const mark = async (v) => {
    await setDone(r.id, v);
    v ? done.add(r.id) : done.delete(r.id);
    paint();
    if (v && me && !q.get("preview")) gain("doc", r.id);
  };
  $("#dn").onclick = () => mark(!done.has(r.id));
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const ofb = $("#of");
  if (window.caches && !/supabase/.test(r.url)) {
    const chk = async () => {
      const h = await caches.match(r.url, { cacheName: "ed-docs" });
      ofb.innerHTML =
        (h ? ic("check", 18) : ic("cloud", 18)) +
        '<span class="lb">Hors-ligne</span>';
      ofb.dataset.on = h ? 1 : "";
    };
    chk();
    ofb.onclick = async () => {
      const c = await caches.open("ed-docs");
      if (ofb.dataset.on) await c.delete(r.url);
      else {
        ofb.textContent = "…";
        try {
          await c.add(r.url);
        } catch (e) {}
      }
      chk();
    };
  } else ofb.hidden = true;
  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({
      url: r.url,
      disableRange: true,
      disableStream: true,
    }).promise;
  } catch (e) {
    box.innerHTML = `<p style="color:#fff;padding:0 16px">Impossible d’afficher ce document ici. <a style="color:#fff" href="${esc(r.url)}" target="_blank" rel="noopener">Ouvrir le PDF</a></p>`;
    return;
  }
  const N = pdf.numPages,
    key = "ed_pos_" + r.id;
  let z = 1,
    cur = LS(key) || 1,
    s = 1,
    io;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  async function draw(div) {
    if (div.dataset.ok) return;
    div.dataset.ok = 1;
    const p = await pdf.getPage(+div.dataset.n),
      vp = p.getViewport({ scale: s }),
      cv = document.createElement("canvas");
    cv.width = vp.width * dpr;
    cv.height = vp.height * dpr;
    cv.style.width = vp.width + "px";
    cv.style.height = vp.height + "px";
    div.style.width = vp.width + "px";
    div.style.height = vp.height + "px";
    div.append(cv);
    p.render({
      canvasContext: cv.getContext("2d"),
      viewport: p.getViewport({ scale: s * dpr }),
    });
  }
  async function build() {
    const p1 = await pdf.getPage(1),
      v = p1.getViewport({ scale: 1 });
    s = (Math.min(box.clientWidth - 8, 1400) / v.width) * z;
    box.innerHTML = "";
    io && io.disconnect();
    io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && draw(e.target)),
      { rootMargin: "600px 0px" },
    );
    for (let n = 1; n <= N; n++) {
      const t = document.createElement("div");
      t.className = "p1";
      t.dataset.n = n;
      t.style.width = v.width * s + "px";
      t.style.height = v.height * s + "px";
      box.append(t);
      io.observe(t);
    }
    goto(cur);
  }
  function goto(n) {
    const t = box.children[n - 1];
    t &&
      window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 130 });
  }
  let tk;
  addEventListener(
    "scroll",
    () => {
      if (tk) return;
      tk = requestAnimationFrame(() => {
        tk = 0;
        const m = innerHeight / 2 + 60;
        let b = 1;
        for (const t of box.children) {
          if (t.getBoundingClientRect().top <= m) b = +t.dataset.n;
          else break;
        }
        cur = b;
        $("#pn").textContent = `Page ${b} / ${N}`;
        LS(key, b);
        if (me && b == N && !done.has(r.id)) mark(true);
      });
    },
    { passive: true },
  );
  const Z = (v) => {
    z = Math.max(0.5, Math.min(3, v));
    build();
  };
  $("#zi").onclick = () => Z(z + 0.25);
  $("#zo").onclick = () => Z(z - 0.25);
  $("#zf").onclick = () => Z(1);
  let w = box.clientWidth;
  addEventListener("resize", () => {
    clearTimeout(window._r);
    window._r = setTimeout(() => {
      if (Math.abs(box.clientWidth - w) > 40) {
        w = box.clientWidth;
        build();
      }
    }, 250);
  });
  $("#pn").textContent = `Page ${cur} / ${N}`;
  await build();
});
