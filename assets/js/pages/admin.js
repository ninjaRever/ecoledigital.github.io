addEventListener("DOMContentLoaded", async () => {
  const R = $("#ad");
  if (!sb) {
    R.innerHTML =
      '<div class="demo">L’administration nécessite Supabase (indisponible en mode démo).</div>';
    return;
  }
  const me = await getUser();
  if (!me) return needLogin();
  if (!(await sb.rpc("is_admin")).data) {
    R.innerHTML = `<h2>Administration</h2><div class="card"><p>Ce compte n’est pas administrateur.</p><p class="tag">Pour vous nommer administrateur, exécutez dans Supabase (SQL Editor), puis rechargez :</p><pre class="pre">insert into public.admins(user_id) select id from auth.users where email='${esc(me.email)}';</pre></div>`;
    return;
  }
  const cat = await catalog(),
    tbl = (n) => sb.from(n),
    rp = async (n, a) => (await sb.rpc(n, a)).data,
    fmt = (d) =>
      new Date(d).toLocaleString("fr-FR", {
        dateStyle: "short",
        timeStyle: "short",
      }),
    ok = (r) => {
      if (r && r.error) {
        toast("" + (r.error.message || "Erreur"));
        return false;
      }
      return true;
    },
    bks = async () =>
      (await tbl("books").select("*").order("created_at", { ascending: false }))
        .data || [];
  let PS = "pending",
    MA = false,
    QC = "";
  const TABS = [
      ["dash", "", "Accueil"],
      ["pay", "", "Paiements"],
      ["bk", "", "Livres"],
      ["fo", "", "Forum"],
      ["ms", "", "Messages"],
      ["qz", "", "Questions"],
      ["us", "", "Membres"],
    ],
    ab = document.createElement("div");
  R.innerHTML = `<h2>Administration</h2><div class="bar" id="at">${TABS.map(([k, i, t]) => `<button class="chip" data-t="${k}">${t}</button>`).join("")}</div>`;
  ab.id = "ab";
  R.append(ab);
  const V = { dash, pay, bk, fo, ms, qz, us };
  async function show(t) {
    [...$("#at").children].forEach((b) =>
      b.classList.toggle("on", b.dataset.t == t),
    );
    ab.onclick = null;
    ab.innerHTML = "<p>Chargement…</p>";
    try {
      await V[t]();
    } catch (e) {
      ab.innerHTML =
        '<p class="msg er">Erreur : ' + esc(e.message || e) + "</p>";
    }
  }
  $("#at").onclick = (e) => {
    if (e.target.dataset.t) show(e.target.dataset.t);
  };
  async function dash() {
    const s = await rp("admin_stats");
    if (!s) {
      ab.innerHTML = "<p>Accès refusé.</p>";
      return;
    }
    const C = [
      ["", "Membres", s.users, "+" + s.users7 + " cette semaine", "us"],
      ["", "Actifs (7 jours)", s.active7, s.xp_week + " XP gagnés", "us"],
      [
        "",
        "Paiements à valider",
        s.pending,
        s.sales + " ventes au total",
        "pay",
      ],
      ["", "Questions sans réponse", s.unanswered, s.topics + " sujets", "fo"],
      ["", "Messages à traiter", s.messages, "", "ms"],
      ["", "Newsletter", s.newsletter, "inscrits", "ms"],
    ];
    ab.innerHTML = `<div class="stt">${C.map((c) => `<a class="card" href="#" data-g="${c[4]}"><b>${c[2]}</b><span>${c[1]}</span><div class="tag">${c[3]}</div></a>`).join("")}</div>`;
    ab.onclick = (e) => {
      const a = e.target.closest("[data-g]");
      if (a) {
        e.preventDefault();
        show(a.dataset.g);
      }
    };
  }
  async function pay() {
    const [rq, bk, lg] = await Promise.all([
        rp("admin_requests", { p_status: PS }),
        bks(),
        tbl("admin_log")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(15),
      ]),
      T = (id) => (bk.find((b) => b.id == id) || {}).title || id;
    ab.innerHTML = `<div class="bar">${[
      ["pending", "En attente"],
      ["approved", "Validés"],
      ["rejected", "Refusés"],
    ]
      .map(
        ([k, t]) =>
          `<button class="chip ${PS == k ? "on" : ""}" data-s="${k}">${t}</button>`,
      )
      .join(
        "",
      )}</div>${(rq || []).map((r) => `<div class="card" style="margin-bottom:10px"><b>${esc(T(r.book_id))}</b> · <b>${r.amount ? price({ price: r.amount }) : "—"}</b>${r.promo ? ' <span class="badge pa">remise niveau</span>' : ""}<div class="tag">${esc(r.email)} (${esc(r.name || "")}) · transaction <b>${esc(r.wave_txn)}</b> · ${fmt(r.created_at)}</div>${PS == "pending" ? `<p><button class="btn sm" data-d="${r.id}" data-ok="1">Valider</button> <button class="btn o sm" data-d="${r.id}" data-ok="0">Refuser</button></p>` : ""}</div>`).join("") || "<p>Aucune demande.</p>"}
<form id="gf" class="card"><h3>Accorder un livre manuellement</h3><p class="tag">Pour un paiement hors Wave (espèces, Orange Money…).</p><label for="ge">Email de l’étudiant</label><input id="ge" type="email" required><label for="gb">Livre</label><select id="gb">${bk
      .filter((b) => b.price > 0)
      .map((b) => `<option value="${esc(b.id)}">${esc(b.title)}</option>`)
      .join(
        "",
      )}</select><p><button class="btn">Accorder l’accès</button></p></form><details class="v"><summary>Journal des actions (15 dernières)</summary>${(lg.data || []).map((x) => `<div class="tag">${fmt(x.created_at)} · ${esc(x.action)} · ${esc(x.detail || "")}</div>`).join("") || '<p class="tag">Aucune action.</p>'}</details>`;
    ab.onclick = async (e) => {
      const s = e.target.dataset.s,
        d = e.target.dataset.d;
      if (s) {
        PS = s;
        return show("pay");
      }
      if (d) {
        const y = e.target.dataset.ok == "1";
        if (
          !confirm(
            y
              ? "Confirmez-vous avoir reçu le paiement (montant et n° de transaction vérifiés dans Wave Business) ?"
              : "Refuser cette demande ?",
          )
        )
          return;
        if (ok(await sb.rpc("admin_decide", { p_id: +d, p_ok: y }))) {
          toast("Fait");
          show("pay");
        }
      }
    };
    $("#gf").onsubmit = async (e) => {
      e.preventDefault();
      const r = await sb.rpc("admin_grant", {
        p_email: $("#ge").value.trim(),
        p_book: $("#gb").value,
      });
      if (ok(r))
        toast(r.data ? "Accès accordé" : "Aucun compte avec cet email");
    };
  }
  async function bk() {
    const l = await bks();
    ab.innerHTML = `<p><button class="btn" id="nb">Nouveau livre</button></p><div id="bf"></div>${l.map((b) => `<div class="card res" style="margin-bottom:8px"><span class="t">${esc(b.title)}<small>${esc(b.category || "")} · ${price(b)}${b.published ? "" : " · masqué"}</small></span><button class="chip" data-e="${esc(b.id)}">Modifier</button><button class="chip" data-x="${esc(b.id)}" aria-label="Supprimer">Supprimer</button></div>`).join("") || "<p>Aucun livre pour l’instant.</p>"}`;
    const form = (b) => {
      const n = !b;
      b = b || { price: 0, promo_level: 4, published: true };
      $("#bf").innerHTML =
        `<form id="bfm" class="card"><h3>${n ? "Nouveau livre" : "Modifier le livre"}</h3>
<label for="bt">Titre</label><input id="bt" required minlength="2" maxlength="200" value="${esc(b.title || "")}"><label for="bi">Identifiant (lettres minuscules, chiffres, tirets)</label><input id="bi" required pattern="[a-z0-9\\-]{2,60}" value="${esc(b.id || "")}" ${n ? "" : "readonly"}>
<label for="ba">Auteur</label><input id="ba" maxlength="100" value="${esc(b.author || "")}"><label for="bc">Catégorie</label><input id="bc" maxlength="60" value="${esc(b.category || "")}"><label for="bd">Description</label><textarea id="bd" rows="3" maxlength="1000">${esc(b.description || "")}</textarea>
<label for="bp">Prix en FCFA (0 = gratuit)</label><input id="bp" type="number" min="0" step="1" value="${b.price || 0}"><label for="bq">Prix remisé (optionnel)</label><input id="bq" type="number" min="1" step="1" value="${b.price_promo || ""}"><label for="bl">Niveau requis pour la remise</label><input id="bl" type="number" min="1" max="20" value="${b.promo_level || 4}">
<label for="f1">PDF du livre ${n ? "(obligatoire)" : "(laisser vide pour conserver)"}</label><input id="f1" type="file" accept="application/pdf"><label for="f2">Couverture (image, optionnel)</label><input id="f2" type="file" accept="image/*"><label for="f3">Aperçu gratuit (PDF court, optionnel)</label><input id="f3" type="file" accept="application/pdf">
<label style="font-weight:400"><input type="checkbox" id="bu" style="width:auto" ${b.published ? "checked" : ""}> Publié (visible dans la bibliothèque)</label><p><button class="btn" id="bs">Enregistrer</button> <button type="button" class="btn o" id="bx">Annuler</button></p></form>`;
      $("#bx").onclick = () => ($("#bf").innerHTML = "");
      $("#bfm").onsubmit = async (e) => {
        e.preventDefault();
        const id = $("#bi").value.trim(),
          pr = +$("#bp").value || 0,
          fl = $("#f1").files[0],
          cv = $("#f2").files[0],
          pv = $("#f3").files[0],
          old = l.find((x) => x.id == id) || {},
          st = $("#bs");
        const up = async (bu, p, f) => {
          const r = await sb.storage
            .from(bu)
            .upload(p, f, {
              upsert: true,
              contentType: f.type || "application/octet-stream",
            });
          if (r.error) throw r.error;
          return sb.storage.from(bu).getPublicUrl(p).data.publicUrl;
        };
        if (n && old.id) return toast("Cet identifiant existe déjà.");
        st.disabled = true;
        st.textContent = "Envoi en cours…";
        try {
          let file = old.file || null,
            cover = old.cover || null,
            prev = old.preview || null;
          if (pr > 0) {
            if (fl) await up("books", id + ".pdf", fl);
            else if (!old.id || !(old.price > 0))
              throw { message: "Importez le PDF (livre payant)." };
            file = null;
            if (old.id && !(old.price > 0))
              await sb.storage.from("library").remove(["books/" + id + ".pdf"]);
          } else {
            if (fl) file = await up("library", "books/" + id + ".pdf", fl);
            if (!file || (old.price > 0 && !fl))
              throw { message: "Importez le PDF (livre gratuit)." };
          }
          if (cv)
            cover = await up(
              "library",
              "covers/" +
                id +
                "." +
                (cv.name.split(".").pop() || "jpg").toLowerCase(),
              cv,
            );
          if (pv) prev = await up("library", "previews/" + id + ".pdf", pv);
          const r = await tbl("books").upsert({
            id,
            title: $("#bt").value.trim(),
            author: $("#ba").value.trim(),
            category: $("#bc").value.trim(),
            description: $("#bd").value.trim(),
            price: pr,
            price_promo: +$("#bq").value || null,
            promo_level: +$("#bl").value || 4,
            published: $("#bu").checked,
            file,
            cover,
            preview: prev,
          });
          if (ok(r)) {
            toast("Livre enregistré");
            show("bk");
          }
        } catch (x) {
          toast("" + (x.message || x));
        } finally {
          st.disabled = false;
          st.textContent = "Enregistrer";
        }
      };
    };
    ab.onclick = async (e) => {
      const t = e.target;
      if (t.id == "nb") return form();
      if (t.dataset.e) return form(l.find((x) => x.id == t.dataset.e));
      if (t.dataset.x) {
        const id = t.dataset.x;
        if (!confirm("Supprimer ce livre et ses fichiers ?")) return;
        if (ok(await tbl("books").delete().eq("id", id))) {
          await sb.storage.from("books").remove([id + ".pdf"]);
          await sb.storage
            .from("library")
            .remove(["books/" + id + ".pdf", "previews/" + id + ".pdf"]);
          toast("Supprimé");
          show("bk");
        }
      }
    };
  }
  async function fo() {
    const [ts, rs] = await Promise.all([
      tbl("topics")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      tbl("replies")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    ab.innerHTML = `<h3>Sujets récents</h3>${(ts.data || []).map((t) => `<div class="card res" style="margin-bottom:8px"><span class="t"><a href="forum.html?t=${t.id}" target="_blank" rel="noopener">${esc(t.title)}</a><small>${esc(t.author_name)} · ${fmt(t.created_at)}${t.solved ? " · résolu" : ""}</small></span><button class="chip" data-dt="${t.id}">Supprimer</button></div>`).join("") || "<p>Aucun sujet.</p>"}<h3>Réponses récentes</h3>${(rs.data || []).map((r) => `<div class="card res" style="margin-bottom:8px"><span class="t">${esc(r.body.slice(0, 140))}<small>${esc(r.author_name)} · ${fmt(r.created_at)} · <a href="forum.html?t=${r.topic_id}" target="_blank" rel="noopener">voir le sujet</a></small></span><button class="chip" data-dr="${r.id}" aria-label="Supprimer">Supprimer</button></div>`).join("") || "<p>Aucune réponse.</p>"}`;
    ab.onclick = async (e) => {
      const t = e.target.dataset.dt,
        r = e.target.dataset.dr;
      if (!(t || r) || !confirm("Supprimer définitivement ?")) return;
      if (
        ok(
          await tbl(t ? "topics" : "replies")
            .delete()
            .eq("id", t || r),
        )
      )
        show("fo");
    };
  }
  async function ms() {
    const [m, n] = await Promise.all([
        tbl("messages")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        tbl("newsletter").select("*").order("created_at", { ascending: false }),
      ]),
      L = (m.data || []).filter((x) => MA || !x.handled),
      N = (n.data || []).map((x) => x.email);
    ab.innerHTML = `<div class="bar"><button class="chip ${MA ? "" : "on"}" data-f="0">À traiter</button><button class="chip ${MA ? "on" : ""}" data-f="1">Tous</button></div>${L.map((x) => `<div class="card" style="margin-bottom:10px"><b>${esc(x.name)}</b> · <a href="mailto:${encodeURIComponent(x.email).replace("%40", "@")}?subject=${encodeURIComponent("Re: votre message — EcoleDigitale")}">${esc(x.email)}</a><div class="tag">${fmt(x.created_at)}${x.handled ? " · traité" : ""}</div><p class="pre">${esc(x.message)}</p><button class="chip" data-h="${x.id}" data-v="${x.handled ? 0 : 1}">${x.handled ? "Rouvrir" : "Marquer traité"}</button> <button class="chip" data-dm="${x.id}" aria-label="Supprimer">Supprimer</button></div>`).join("") || "<p>Aucun message.</p>"}<h3>Newsletter (${N.length} inscrits)</h3><p><button class="btn o sm" id="nc">Copier les emails</button> <button class="btn o sm" id="nd">Télécharger en CSV</button></p>`;
    ab.onclick = async (e) => {
      const t = e.target,
        d = t.dataset;
      if (d.f !== undefined) {
        MA = d.f == "1";
        return show("ms");
      }
      if (d.h) {
        if (
          ok(
            await tbl("messages")
              .update({ handled: d.v == "1" })
              .eq("id", d.h),
          )
        )
          show("ms");
      }
      if (d.dm && confirm("Supprimer ce message ?")) {
        if (ok(await tbl("messages").delete().eq("id", d.dm))) show("ms");
      }
      if (t.id == "nc") {
        try {
          await navigator.clipboard.writeText(N.join("\n"));
          toast("" + N.length + " emails copiés");
        } catch (x) {
          toast("Copie impossible");
        }
      }
      if (t.id == "nd") {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob(["email\n" + N.join("\n")], { type: "text/csv" }),
        );
        a.download = "newsletter.csv";
        a.click();
      }
    };
  }
  async function qz() {
    const q =
        (await tbl("questions").select("*").order("id", { ascending: false }))
          .data || [],
      L = q.filter((x) => !QC || x.course_id == QC),
      opt = cat.courses
        .map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`)
        .join("");
    ab.innerHTML = `<div class="row"><select id="qf" aria-label="Matière"><option value="">Toutes les matières</option>${opt}</select><button class="btn" id="qn">Nouvelle question</button><button class="btn o" id="qi">Importer (JSON)</button></div><div id="qb"></div>${L.map((x) => `<div class="card" style="margin-bottom:8px"><b>${esc(x.q)}</b><div class="tag">${esc(x.course_id)} · ${x.choices.map((c, i) => (i == x.answer ? "" : "") + esc(c)).join(" | ")}</div><button class="chip" data-qe="${x.id}">Modifier</button> <button class="chip" data-qd="${x.id}" aria-label="Supprimer">Supprimer</button></div>`).join("") || "<p>Aucune question.</p>"}`;
    $("#qf").value = QC;
    const form = (x) => {
      x = x || { choices: ["", ""] };
      $("#qb").innerHTML =
        `<form id="qm" class="card"><h3>${x.id ? "Modifier la" : "Nouvelle"} question</h3><label for="qc">Matière</label><select id="qc">${opt}</select><label for="qq">Question</label><textarea id="qq" rows="2" required maxlength="500">${esc(x.q || "")}</textarea><label for="qa">Réponses possibles (une par ligne, 2 à 6)</label><textarea id="qa" rows="4" required>${esc(x.choices.join("\n"))}</textarea><label for="qk">Numéro de la bonne réponse (1 = première ligne)</label><input id="qk" type="number" min="1" max="6" required value="${(x.answer ?? 0) + 1}"><label for="qe">Explication (affichée après la réponse)</label><textarea id="qe" rows="2" maxlength="500">${esc(x.explain || "")}</textarea><p><button class="btn">Enregistrer</button> <button type="button" class="btn o" id="qx">Annuler</button></p></form>`;
      $("#qc").value = x.course_id || QC || cat.courses[0].id;
      $("#qx").onclick = () => ($("#qb").innerHTML = "");
      $("#qm").onsubmit = async (e) => {
        e.preventDefault();
        const ch = $("#qa")
            .value.split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          a = +$("#qk").value - 1;
        if (ch.length < 2 || ch.length > 6 || a < 0 || a >= ch.length)
          return toast(
            "Vérifiez les réponses et le numéro de la bonne réponse.",
          );
        const row = {
          course_id: $("#qc").value,
          q: $("#qq").value.trim(),
          choices: ch,
          answer: a,
          explain: $("#qe").value.trim(),
        };
        if (
          ok(
            await (x.id
              ? tbl("questions").update(row).eq("id", x.id)
              : tbl("questions").insert(row)),
          )
        ) {
          toast("Enregistré");
          show("qz");
        }
      };
    };
    const imp = () => {
      $("#qb").innerHTML =
        `<form id="qj" class="card"><h3>Importer des questions</h3><p class="tag">Format : [{"course_id":"html","q":"…","choices":["a","b","c"],"answer":0,"explain":"…"}] (answer = numéro de la bonne réponse, à partir de 0). Les doublons sont ignorés.</p><textarea id="qt" rows="8" required></textarea><p><button class="btn">Importer</button></p></form>`;
      $("#qj").onsubmit = async (e) => {
        e.preventDefault();
        let a;
        try {
          a = JSON.parse($("#qt").value);
        } catch (x) {
          return toast("JSON invalide");
        }
        if (
          !Array.isArray(a) ||
          !a.length ||
          a.some(
            (x) =>
              !x.course_id ||
              !x.q ||
              !Array.isArray(x.choices) ||
              x.choices.length < 2 ||
              !Number.isInteger(x.answer) ||
              x.answer < 0 ||
              x.answer >= x.choices.length,
          )
        )
          return toast("Format invalide : vérifiez chaque question.");
        if (
          ok(
            await tbl("questions").upsert(
              a.map((x) => ({
                course_id: x.course_id,
                q: x.q,
                choices: x.choices,
                answer: x.answer,
                explain: x.explain || "",
              })),
              { onConflict: "course_id,q", ignoreDuplicates: true },
            ),
          )
        ) {
          toast("" + a.length + " question(s) traitée(s)");
          show("qz");
        }
      };
    };
    ab.onclick = async (e) => {
      const t = e.target;
      if (t.id == "qn") return form();
      if (t.id == "qi") return imp();
      if (t.dataset.qe) return form(q.find((x) => x.id == t.dataset.qe));
      if (t.dataset.qd && confirm("Supprimer cette question ?")) {
        if (ok(await tbl("questions").delete().eq("id", t.dataset.qd)))
          show("qz");
      }
    };
    $("#qf").onchange = (e) => {
      QC = e.target.value;
      show("qz");
    };
  }
  async function us() {
    const u = (await rp("admin_users")) || [],
      CU = (await curriculum()).cursus;
    ab.innerHTML = `<input id="uf" placeholder="Rechercher (nom, email)" aria-label="Recherche"><div id="ul"></div>`;
    const d = () => {
      const q = $("#uf").value.toLowerCase();
      $("#ul").innerHTML =
        `<p class="tag">${u.length} membres</p>` +
        u
          .filter((x) =>
            [x.name, x.full_name, x.email, x.school, x.city, pathLabel(CU, x)]
              .join(" ")
              .toLowerCase()
              .includes(q),
          )
          .map(
            (x) =>
              `<a class="card rk" href="profil.html?u=${x.id}" target="_blank" rel="noopener"><span style="margin-right:auto"><b>${esc(x.full_name || x.name)}</b>${x.full_name && x.full_name != x.name ? ` <span class="tag">(${esc(x.name)})</span>` : ""}<div class="tag">${esc(x.email)} · ${esc(pathLabel(CU, x) || "parcours non renseigné")}${x.school ? " · " + esc(x.school) : ""}${x.city ? " · " + esc(x.city) : ""} · inscrit ${fmt(x.created_at)}${x.last_sign_in_at ? " · vu " + fmt(x.last_sign_in_at) : ""}</div></span><b>${x.xp} XP · Niv. ${lvl(x.xp)}</b></a>`,
          )
          .join("");
    };
    $("#uf").oninput = d;
    d();
  }
  let idle;
  const bump = () => {
    clearTimeout(idle);
    idle = setTimeout(
      async () => {
        await sb.auth.signOut();
        toast("Session expirée (inactivité)");
        setTimeout(
          () => (location.href = "connexion.html?next=admin.html"),
          1500,
        );
      },
      20 * 60 * 1000,
    );
  };
  ["click", "keydown", "touchstart"].forEach((ev) =>
    addEventListener(ev, bump, { passive: true }),
  );
  bump();
  show("dash");
});
