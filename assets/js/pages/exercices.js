addEventListener("DOMContentLoaded", async () => {
  const R = $("#ex"),
    cat = await catalog(),
    me = await getUser();
  let demo = null;
  const sh = (a) =>
      a
        .map((x) => [Math.random(), x])
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1]),
    day = () => new Date().toISOString().slice(0, 10);
  async function load(c) {
    if (sb)
      return (
        (await sb.rpc("get_quiz", { p_course: c || null, p_n: 5 })).data || []
      );
    demo =
      demo ||
      (await fetch("data/demo-questions.json").then((r) => r.json())).map(
        (x, i) => ({ ...x, id: i + 1 }),
      );
    return sh(demo.filter((x) => !c || x.course_id == c)).slice(0, 5);
  }
  async function check(q, i) {
    if (sb) {
      const r = await sb.rpc("check_answer", { p_id: q.id, p_choice: i });
      return (
        (r.data && r.data[0]) || {
          correct: false,
          answer: -1,
          explain: "",
          xp: 0,
        }
      );
    }
    const ok = q.answer == i;
    return {
      correct: ok,
      answer: q.answer,
      explain: q.explain,
      xp: ok && me ? await gain("quiz", q.id) : 0,
    };
  }
  const home = () => {
    R.innerHTML = `<h2>S’exercer</h2><p class="tag">Chaque bonne réponse rapporte 10 XP (une fois par question). Terminez le défi du jour pour un bonus de 10 XP.</p>${me ? "" : `<div class="demo">Vous pouvez vous entraîner sans compte, mais sans gagner d’XP. <a href="${signupUrl()}">Créer un compte gratuit</a></div>`}<div class="row"><button class="btn" data-c="">Défi du jour · 5 questions</button></div><h3>Par matière</h3><div class="bar">${cat.courses.map((c) => `<button class="chip" data-c="${esc(c.id)}">${esc(c.title)}</button>`).join("")}</div>`;
    R.onclick = (e) => {
      const b = e.target.closest("[data-c]");
      if (b) play(b.dataset.c);
    };
  };
  async function play(c) {
    const qs = await load(c);
    if (!qs.length) {
      R.innerHTML =
        '<p>Pas encore de questions pour cette matière. <a href="exercices.html">Retour</a></p>';
      return;
    }
    let n = 0,
      ok = 0,
      xp = 0;
    const end = async () => {
      R.onclick = null;
      let bn = 0;
      if (!c && me) bn = await gain("challenge", day());
      R.innerHTML = `<div class="card" style="text-align:center"><h2>${ok}/${qs.length}</h2><p class="msg ok">${ok >= qs.length * 0.8 ? "Excellent !" : ok >= qs.length / 2 ? "Bien joué !" : "Courage, continuez !"}</p><p>${me ? `Vous avez gagné <b>${xp + bn} XP</b>.` : "Créez un compte pour gagner des XP et des badges."}</p><p><button class="btn" id="rj">Rejouer</button> <a class="btn o" href="exercices.html">Changer de matière</a> <a class="btn o" href="forum.html">Demander de l’aide</a></p></div>`;
      $("#rj").onclick = () => play(c);
    };
    const show = () => {
      const q = qs[n];
      R.innerHTML = `<p class="tag">Question ${n + 1}/${qs.length}</p><div class="pg"><i style="width:${(100 * n) / qs.length}%"></i></div><h3>${esc(q.q)}</h3>${q.choices.map((t, i) => `<button class="opt" data-i="${i}">${esc(t)}</button>`).join("")}<div id="fb"></div>`;
      delete R.dataset.lock;
      R.onclick = async (e) => {
        const b = e.target.closest(".opt");
        if (!b || R.dataset.lock) return;
        R.dataset.lock = 1;
        const r = await check(q, +b.dataset.i);
        if (r.correct) {
          ok++;
          xp += r.xp || 0;
          if (r.xp && sb) toast("+" + r.xp + " XP");
        }
        R.querySelectorAll(".opt").forEach((o) => {
          o.disabled = true;
          if (+o.dataset.i == r.answer) o.classList.add("ok");
          else if (o === b) o.classList.add("no");
        });
        $("#fb").innerHTML =
          `<p class="msg ${r.correct ? "ok" : "er"}">${r.correct ? ic("check", 18) + " Bravo !" : ic("x", 18) + " Pas tout à fait."}</p><p>${esc(r.explain || "")}</p><button class="btn" id="nx2">${n + 1 < qs.length ? "Suivant " + ic("arrow-right", 16) : "Voir mon résultat"}</button>`;
        $("#nx2").onclick = () => {
          n++;
          n < qs.length ? show() : end();
        };
      };
    };
    show();
  }
  home();
});
