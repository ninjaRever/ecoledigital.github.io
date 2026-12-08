addEventListener("DOMContentLoaded", async () => {
  const R = $("#cl"),
    me = await getUser();
  let m = "w";
  R.innerHTML = `<h2>Classement</h2>${sb ? "" : '<div class="demo">Le classement nécessite Supabase (indisponible en mode démo).</div>'}<div class="bar" id="tb2"><button class="chip on" data-m="w">Cette semaine</button><button class="chip" data-m="a">Depuis le début</button></div><div id="lt"></div>`;
  const draw = async () => {
    let l = [];
    if (sb)
      l =
        m == "w"
          ? (await sb.rpc("top_week")).data || []
          : (
              await sb
                .from("profiles")
                .select("id,name,avatar,xp")
                .order("xp", { ascending: false })
                .limit(20)
            ).data || [];
    $("#lt").innerHTML =
      l
        .map(
          (r, i) =>
            `<a class="card rk ${me && me.id == r.id ? "me" : ""}" href="profil.html?u=${r.id}"><b class="rkn r${i + 1}">${i + 1}</b>${av(r.avatar, r.name, 34)}<span style="margin-right:auto">${esc(r.name)}</span><b>${r.xp} XP</b></a>`,
        )
        .join("") || "<p>Pas encore de classement : soyez le premier !</p>";
  };
  $("#tb2").onclick = (e) => {
    if (e.target.dataset.m) {
      m = e.target.dataset.m;
      [...$("#tb2").children].forEach((b) =>
        b.classList.toggle("on", b === e.target),
      );
      draw();
    }
  };
  draw();
});
