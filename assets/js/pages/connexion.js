addEventListener("DOMContentLoaded", async () => {
  const P = new URLSearchParams(location.search),
    next = safeNext(P.get("next")),
    m = $("#m");
  let mode = P.get("mode") == "signup" ? "up" : "in";
  if (await getUser()) {
    location.href = next || "index.html";
    return;
  }
  if (!sb)
    $("#dm").innerHTML =
      '<div class="demo">Mode démo : compte local, sans vérification du mot de passe.</div>';
  const CU = (await curriculum()).cursus;
  $("#pp").innerHTML = pathHTML("pa");
  pathBind("pa", CU);
  const say = (t, ok) => {
      m.className = "msg " + (ok ? "ok" : "er");
      m.textContent = t;
      if (!ok) m.scrollIntoView({ block: "nearest" });
    },
    fr = (e) => {
      const t = (e.message || "") + (e.code || "");
      return /Invalid login/i.test(t)
        ? "Email ou mot de passe incorrect."
        : /already registered|user_already/i.test(t)
          ? "Un compte existe déjà avec cet email."
          : /not confirmed/i.test(t)
            ? "Confirmez d’abord votre email (lien reçu par mail)."
            : /rate|limit/i.test(t)
              ? "Trop de tentatives, patientez un instant."
              : /weak|at least|short/i.test(t)
                ? "Mot de passe trop faible (8 caractères minimum)."
                : "Une erreur est survenue, réessayez.";
    };
  const set = () => {
    const up = mode == "up";
    [...$("#tb").children].forEach((b) =>
      b.classList.toggle("on", b.dataset.m == mode),
    );
    $("#sg").hidden =
      $("#sg2").hidden =
      $("#cw").hidden =
      $("#ph").hidden =
        !up;
    $("#fw").hidden = up;
    $("#bx").classList.toggle("wide", up);
    $("#b").textContent = up ? "Créer mon compte" : "Se connecter";
    $("#p").autocomplete = up ? "new-password" : "current-password";
    m.textContent = "";
  };
  set();
  $("#tb").onclick = (e) => {
    if (e.target.dataset.m) {
      mode = e.target.dataset.m;
      set();
    }
  };
  $("#sh").onchange = (e) =>
    ($("#p").type = $("#p2").type = e.target.checked ? "text" : "password");
  let touched = false;
  const sug = () => {
    if (touched) return;
    const f = $("#fn").value.trim(),
      l = $("#ln").value.trim();
    $("#dn").value = (f + (l ? " " + l[0].toUpperCase() + "." : "")).slice(
      0,
      40,
    );
  };
  $("#dn").oninput = () => (touched = true);
  $("#fn").oninput = sug;
  $("#ln").oninput = sug;
  $("#fg").onclick = async (e) => {
    e.preventDefault();
    const em = $("#e").value.trim();
    if (!em) return say("Saisissez votre email ci-dessus.");
    if (!sb) return say("Indisponible en mode démo.");
    await sb.auth.resetPasswordForEmail(em, {
      redirectTo: new URL("compte.html", location.href).href,
    });
    say(
      "Si un compte existe, un email de réinitialisation vient d’être envoyé.",
      1,
    );
  };
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    if (PROD && !sb)
      return say("Service momentanément indisponible, réessayez.");
    const em = $("#e").value.trim(),
      pw = $("#p").value,
      up = mode == "up";
    let fn = "",
      ln = "",
      dn = "",
      pv = {},
      sc = "",
      ct = "",
      fullname = "";
    if (up) {
      fn = $("#fn").value.trim();
      ln = $("#ln").value.trim();
      dn = $("#dn").value.trim();
      pv = pathVal("pa");
      sc = $("#sch").value.trim();
      ct = $("#cty").value.trim();
      fullname = (fn + " " + ln).trim();
      if (!fn || !ln) return say("Indiquez votre prénom et votre nom.");
      if (!dn) return say("Choisissez un nom affiché.");
      if (pw !== $("#p2").value)
        return say("Les mots de passe ne correspondent pas.");
      const pe = pathCheck(CU, pv);
      if (pe) return say(pe);
      if (!$("#ok").checked)
        return say(
          "Vous devez accepter les conditions d’utilisation et la politique de confidentialité.",
        );
    }
    $("#b").disabled = true;
    try {
      if (!sb) {
        LS("ed_user", {
          email: em,
          id: em,
          name: dn || em.split("@")[0],
          full_name: fullname,
          ...pv,
          school: sc,
          city: ct,
          created_at: new Date().toISOString(),
        });
        if (up) savePath(pv);
      } else {
        const r = up
          ? await sb.auth.signUp({
              email: em,
              password: pw,
              options: {
                data: {
                  full_name: fullname,
                  display_name: dn,
                  cursus: pv.cursus || "",
                  track: pv.track || "",
                  level: pv.level || "",
                  serie: pv.serie || "",
                  school: sc,
                  city: ct,
                  consent: "1",
                },
                emailRedirectTo: new URL("connexion.html", location.href).href,
              },
            })
          : await sb.auth.signInWithPassword({ email: em, password: pw });
        if (r.error) {
          say(fr(r.error));
          return;
        }
        if (up && !r.data.session) {
          m.className = "msg ok";
          m.innerHTML =
            'Compte créé ! Cliquez sur le lien envoyé par email pour l’activer. <a href="#" id="rs">Renvoyer l’email</a>';
          $("#rs").onclick = async (x) => {
            x.preventDefault();
            await sb.auth.resend({ type: "signup", email: em });
            say("Email renvoyé.", 1);
          };
          return;
        }
        if (up) savePath(pv);
      }
      location.href = next || "index.html";
    } finally {
      $("#b").disabled = false;
    }
  };
});
