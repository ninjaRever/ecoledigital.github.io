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
  const say = (t, ok) => {
      m.className = "msg " + (ok ? "ok" : "er");
      m.textContent = t;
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
    $("#nw").hidden = $("#cw").hidden = !up;
    $("#fw").hidden = up;
    $("#n").required = $("#p2").required = up;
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
      up = mode == "up",
      nm = $("#n").value.trim();
    if (up && pw !== $("#p2").value)
      return say("Les mots de passe ne correspondent pas.");
    $("#b").disabled = true;
    try {
      if (!sb) {
        LS("ed_user", { email: em, id: em, name: nm || em.split("@")[0] });
      } else {
        const r = up
          ? await sb.auth.signUp({
              email: em,
              password: pw,
              options: {
                data: { full_name: nm },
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
      }
      location.href = next || "index.html";
    } finally {
      $("#b").disabled = false;
    }
  };
});
