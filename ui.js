const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
});
function tick() {
  document.querySelector("#ist").textContent =
    clock.format(new Date()) + " IST";
}
tick();
setInterval(tick, 10000);
for (const a of document.querySelectorAll("[data-date]")) {
  const days = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(a.dataset.date)) / 86400000),
  );
  a.title =
    "Updated " +
    (days === 0 ? "today" : days + " day" + (days === 1 ? "" : "s") + " ago");
}
document.querySelector("#email")?.addEventListener("click", async (e) => {
  const email = e.currentTarget.dataset.email,
    toast = document.querySelector("#toast");
  try {
    await navigator.clipboard.writeText(email);
    toast.textContent = "Email copied";
  } catch {
    toast.textContent = email;
  }
  setTimeout(() => (toast.textContent = ""), 3500);
});
for (const btn of document.querySelectorAll("[aria-controls]"))
  btn.onclick = () => {
    for (const el of document.querySelectorAll("[aria-controls]")) {
      el.setAttribute("aria-pressed", String(el === btn));
      document.getElementById(el.getAttribute("aria-controls")).hidden =
        el !== btn;
    }
  };
for (const btn of document.querySelectorAll("[data-preview]"))
  btn.onclick = () => {
    const modal = document.querySelector("dialog"),
      img = modal.querySelector("img");
    img.alt =
      btn.closest("article").querySelector("h3").textContent + " preview";
    img.src = btn.dataset.preview;
    modal.showModal();
  };
