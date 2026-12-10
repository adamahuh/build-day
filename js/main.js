import { SAY_HI_EMAIL } from "./config.js";
import { post } from "./api.js";
import { wall } from "./views/wall.js";
import { soon } from "./views/soon.js";

const app = document.getElementById("app");

const routes = {
  "": () => wall(app),
  "/live": () => soon(app, { tag: "Live room", title: "Doors open soon.", line: "The room goes live when sign-ups do. Hold your hot takes.", pink: true }),
  "/join": () => soon(app, { tag: "Join", title: "Pick a handle. Get loud.", line: "Sign-up lands next. For now, look around." }),
};

function render() {
  const raw = location.hash.replace(/^#/, "");
  // "#wall" is an in-page anchor on the home view, not a route.
  const path = raw in routes ? raw : "";
  (routes[path] || routes[""])();
  document.querySelectorAll("[data-nav]").forEach((a) =>
    a.dataset.nav === path ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")
  );
  if (raw !== "wall") window.scrollTo(0, 0);
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 2800);
}

// Logo strip: log the tap, and give the Supabase one a wink. Navigation itself is a normal link.
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-logo]");
  if (!a) return;
  post("logo_clicks", { logo: a.dataset.logo });
  if (a.dataset.logo === "supabase") toast("Psst. This one goes to @cognoscene.");
});

// "Say hi": email draft with the question pre-filled, once an address is set in config.js.
if (SAY_HI_EMAIL) {
  const hi = document.getElementById("say-hi");
  hi.href = `mailto:${SAY_HI_EMAIL}?subject=${encodeURIComponent("Hello from Build Day")}&body=${encodeURIComponent("What's your start-up?\n\n")}`;
  hi.removeAttribute("target");
  hi.removeAttribute("data-logo");
}

window.addEventListener("hashchange", render);
render();
