import { get } from "../api.js";
import { SHOW_SAMPLE_WHEN_EMPTY } from "../config.js";
import { SAMPLE } from "../sample.js";
import { esc, avatar } from "../util.js";

const EMPTY_LINE = "Nobody's been crowned yet. Go say something.";

export async function wall(app) {
  // Real champions arrive with the scoring batch (B6). None exist yet.
  const real = [];
  const useSample = SHOW_SAMPLE_WHEN_EMPTY && real.length === 0;
  let win = "week";
  let arenas = [];
  let failed = false;
  let loaded = false;

  app.innerHTML = `
    ${useSample ? `<div class="banner">Sample data · nobody's been crowned yet</div>` : ""}
    <section class="hero"><div class="wrap">
      <div class="tag">Build Day · Live now</div>
      <h1>The comment section<br>is the <span>main stage.</span></h1>
      <p class="sub">Post it. Comment on it. Get 🔥'd. Crown the top commenluencer on every platform, and find out who's actually funniest at Build Day.</p>
      <div class="cta"><a class="btn" href="#/join">Join the room</a><a class="btn alt" href="#wall">See the wall</a></div>
    </div></section>
    <div class="wrap" id="wall">
      <div class="bar"><h2>The Spotlight Wall</h2>
        <div class="seg" role="group" aria-label="Time window">
          <button type="button" data-win="week" aria-pressed="true">This week</button>
          <button type="button" data-win="all" aria-pressed="false">All-time</button>
        </div></div>
      <div class="grid" id="grid" aria-live="polite"><div class="card empty"><span class="tag">Loading</span></div></div>
      <div class="bar"><h2>Overall top 10</h2><span class="tag">Updated live</span></div>
      <div class="two"><ol id="top"></ol><aside class="funny" id="funny"></aside></div>
    </div>`;

  const grid = app.querySelector("#grid");
  const top = app.querySelector("#top");
  const funny = app.querySelector("#funny");

  function paint() {
    if (failed) {
      grid.innerHTML = `<div class="err">Couldn't load the wall. Refresh and try again.</div>`;
      return;
    }
    if (!loaded) {
      grid.innerHTML = `<div class="card empty"><span class="tag">Loading the wall…</span></div>`;
    } else {
    const cards = arenas.map((a) => ({ a, c: useSample ? SAMPLE.champions[a.slug] : null }));
    cards.sort((x, y) => Number(!!y.c) - Number(!!x.c));
    grid.innerHTML = cards
      .map(({ a, c }) => {
        const label = a.kind === "niche" ? `#${esc(a.slug)}` : esc(a.name);
        if (!c) {
          return `<article class="card empty"><div class="plat"><span class="tag">${label}</span></div>
            <div class="handle">Unclaimed</div><p class="quote">${EMPTY_LINE}</p></article>`;
        }
        return `<article class="card"><span class="crown">CHAMP</span>
          <div class="plat"><span class="tag">${label}</span><span class="tag">${c.creations} creations</span></div>
          <div class="who">${avatar(c.handle)}<div class="handle">@${esc(c.handle)}</div></div>
          <div class="score">${c[win]}<small>🔥 pts</small></div>
          <p class="quote">“${esc(c.quote)}”</p></article>`;
      })
      .join("");
    }

    top.innerHTML = useSample
      ? SAMPLE.top.map((r, i) => `<li><span class="n">${i + 1}</span><span class="handle">@${esc(r.handle)}</span><span class="pts">${r[win]}</span></li>`).join("")
      : `<li><span class="n">–</span><span class="handle">${EMPTY_LINE}</span><span></span></li>`;

    const f = SAMPLE.funniest;
    funny.innerHTML = useSample
      ? `<div class="tag">😂 Funniest of the day</div><blockquote>“${esc(f.quote)}”</blockquote><div class="by">@${esc(f.handle)} · #${esc(f.arena)} · ${f.lol} 😂</div>`
      : `<div class="tag">😂 Funniest of the day</div><blockquote>Nobody's been funny yet. Fix that.</blockquote>`;
  }

  app.querySelectorAll("[data-win]").forEach((b) =>
    b.addEventListener("click", () => {
      win = b.dataset.win;
      app.querySelectorAll("[data-win]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      paint();
    })
  );

  paint();
  try {
    arenas = await get("arenas?select=slug,name,kind,sort&order=sort");
  } catch {
    failed = true;
  }
  loaded = true;
  paint();
}
