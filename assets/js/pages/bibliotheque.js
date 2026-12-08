addEventListener("DOMContentLoaded", async () => {
  const B = await books(),
    own = await owned(),
    u = await getUser(),
    pend = new Set(
      (await reqs()).filter((r) => r.status == "pending").map((r) => r.book_id),
    ),
    gs = u ? await gstats(u.id) : null,
    LV = gs ? lvl(gs.p.xp) : 0;
  let f = "",
    cb = null;
  const pm = (b) => b.price_promo > 0 && LV >= (b.promo_level || 1),
    pp = (b) => (pm(b) ? { ...b, price: b.price_promo } : b),
    cats = [
      "Tous",
      "Gratuits",
      "Payants",
      ...new Set(B.map((b) => b.category).filter(Boolean)),
    ];
  const draw = () => {
    const q = $("#q").value.toLowerCase();
    $("#cf").innerHTML = cats
      .map(
        (c) =>
          `<button class="chip ${(f || "Tous") == c ? "on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`,
      )
      .join("");
    $("#bs").innerHTML =
      B.filter(
        (b) =>
          (!f ||
            f == "Tous" ||
            (f == "Gratuits"
              ? !(b.price > 0)
              : f == "Payants"
                ? b.price > 0
                : b.category == f)) &&
          (b.title + " " + (b.author || "")).toLowerCase().includes(q),
      )
        .map((b) => {
          const free = !(b.price > 0),
            ok = free || own.has(b.id);
          return `<div class="card bk"><div class="cv">${b.cover ? `<img loading="lazy" src="${esc(b.cover)}" alt="">` : ic("book", 40)}</div><h3>${esc(b.title)}</h3><span class="tag">${esc(b.author || "")} · ${esc(b.category || "")}</span><div><span class="badge ${free ? "fr" : "pa"}">${pm(b) ? `<s>${price(b)}</s> ` : ""}${price(pp(b))}</span></div>${b.price_promo > 0 && !pm(b) ? `<div class="tag">${price({ price: b.price_promo })} dès le niveau ${b.promo_level || 1}</div>` : ""}<p class="tag">${esc(b.description || "")}</p>${ok ? `<a class="btn" href="lire.html?book=${esc(b.id)}">Lire</a>` : pend.has(b.id) ? '<span class="badge pa">Paiement en cours de vérification</span>' : `<button class="btn" data-buy="${esc(b.id)}">Acheter · ${price(pp(b))}</button>`}${b.preview && !ok ? `<a class="btn o" href="lire.html?book=${esc(b.id)}&preview=1">Aperçu gratuit</a>` : ""}</div>`;
        })
        .join("") ||
      (B.length
        ? "<p>Aucun livre trouvé.</p>"
        : "<p>La bibliothèque arrive bientôt : les premiers livres seront ajoutés prochainement.</p>");
  };
  $("#q").oninput = draw;
  $("#cf").onclick = (e) => {
    if (e.target.dataset.c) {
      f = e.target.dataset.c;
      draw();
    }
  };
  $("#bs").onclick = (e) => {
    const k = e.target.dataset.buy;
    if (!k) return;
    if (!u) return needLogin();
    cb = B.find((x) => x.id == k);
    const l =
      (pm(cb) && cb.pay_url_promo) || cb.pay_url || waveUrl(pp(cb).price);
    $("#dt").textContent = cb.title;
    $("#da").textContent = price(pp(cb));
    $("#dw").href = l || "#";
    $("#dw").hidden = !l;
    $("#de").value = u.email || "";
    $("#dx").value = "";
    $("#dm").textContent = "";
    const z = $("#dz");
    z.hidden = !C.EMAIL_PAIEMENT;
    if (C.EMAIL_PAIEMENT)
      z.href = `mailto:${C.EMAIL_PAIEMENT}?subject=${encodeURIComponent("Achat : " + cb.title)}&body=${encodeURIComponent("Livre : " + cb.title + "\nN° de transaction Wave : \nMon email : " + (u.email || ""))}`;
    $("#dg").showModal();
  };
  $("#df").onsubmit = async (e) => {
    e.preventDefault();
    const m = $("#dm"),
      r = await add("purchase_requests", {
        book_id: cb.id,
        wave_txn: $("#dx").value.trim(),
        email: $("#de").value.trim(),
        status: "pending",
        promo: pm(cb),
        amount: Math.round(pp(cb).price),
      });
    m.className = "msg " + (r ? "ok" : "er");
    m.textContent = r
      ? "Demande reçue. Vous serez notifié dès validation."
      : "Envoi impossible : vérifiez le n° de transaction (il ne peut servir qu’une seule fois) et réessayez.";
    if (r) {
      pend.add(cb.id);
      draw();
      setTimeout(() => $("#dg").close(), 2200);
    }
  };
  draw();
});
