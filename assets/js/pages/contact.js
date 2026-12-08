addEventListener("DOMContentLoaded", () => {
  const sj = new URLSearchParams(location.search).get("sujet");
  if (sj && $("#s")) $("#s").value = sj.slice(0, 200) + "\n\n";
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    if (
      await send(
        "messages",
        {
          name: $("#n").value,
          email: e.target.email.value,
          message: e.target.message.value,
        },
        $("#m"),
      )
    )
      e.target.reset();
  };
});
