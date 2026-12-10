import { get, rpc } from "../api.js";
import { COPY } from "../copy.js";
import { loadItems, kindTag } from "../items.js";
import { esc, avatar } from "../util.js";

const POLL_MS = 5000;
const ROTATE_MS = 12000;

// Big-screen room: rotating spotlight, totals, leaderboard, most cooked, and a feed of clean new comments.
export async function live(app, signal) {
  app.innerHTML = `
    <section class="lroom"><div class="wrap">
      <div class="lr-head">
        <div><div class="tag"><span class="live"><i></i>Live room</span></div>
          <h1 class="lr-h1">The room is <span>commenting.</span></h1></div>
        <div class="join-big"><div class="tag">join from your phone · no sign-up</div><div class="url">${esc(location.host)}</div></div>
      </div>
      <div class="stats" id="stats"></div>
      <div class="lr-grid">
        <div class="now-wrap">
          <article class="now" id="now"><span class="tag">Loading the room…</span></article>
          <div class="now-ctl"><span class="tag" id="pos"></span><button type="button" class="btn alt" id="skip" aria-label="Show the next item">skip →</button></div>
        </div>
        <div class="lr-side">
          <h2>${COPY.auraTitle}</h2><ol id="top"></ol>
          <aside class="funny" id="funny"></aside>
        </div>
      </div>
      <div class="bar"><h2>Just dropped</h2><span class="tag">updates every few seconds</span></div>
      <div class="feed" id="feed"></div>
    </div></section>`;

  const $ = (id) => app.querySelector(`#${id}`);
  let items = [];
  let spots = new Map();
  let idx = 0;
  const last = {};
  const put = (id, html) => {
    if (last[id] === html) return; // only redraw what changed
    last[id] = html;
    $(id).innerHTML = html;
  };

  function paintNow() {
    if (!items.length) return;
    const it = items[idx % items.length];
    const s = spots.get(it.id) || {};
    const comment = s.comment_id
      ? `${s.is_spotlight ? `<span class="crown inline">${COPY.spotlight}</span>` : `<span class="tag">${COPY.fresh}</span>`}
         <div class="who">${avatar(s.nickname)}<div class="handle">@${esc(s.nickname)}</div></div>
         <blockquote class="now-q">“${esc(s.body)}”</blockquote>
         <div class="now-react">🔥 ${s.fire} · 😂 ${s.lol}</div>`
      : `<blockquote class="now-q dead">${COPY.deadChat} go be the main character.</blockquote>`;
    put("now", `<div class="tag">${kindTag(it)} · ${s.comments ?? 0} comment${s.comments === 1 ? "" : "s"}</div><div class="now-title">${esc(it.title)}</div>${comment}`);
    put("pos", `${(idx % items.length) + 1} / ${items.length}`);
  }

  async function load() {
    try {
      if (!items.length) items = await loadItems();
      const [sp, board, cooked, st, feed] = await Promise.all([
        rpc("spotlights"),
        rpc("leaderboard", { p_limit: 5 }),
        rpc("most_cooked", { p_limit: 1 }),
        rpc("room_stats"),
        get("comment_cards?select=id,item_id,nickname,body,fire,lol&status=eq.ok&masked=is.false&order=created_at.desc&limit=8"),
      ]);
      if (signal.aborted) return;
      spots = new Map(sp.map((s) => [s.item_id, s]));
      const titles = new Map(items.map((i) => [i.id, i.title]));
      const s = st[0] || { comments: 0, commenters: 0, fire: 0, lol: 0 };
      put("stats", [["comments", s.comments], ["commenters", s.commenters], ["🔥 given", s.fire], ["😂 given", s.lol]]
        .map(([k, v]) => `<div class="stat"><b>${v}</b><span class="tag">${k}</span></div>`).join(""));
      put("top", board.length
        ? board.map((r) => `<li><span class="n">${r.rank}</span><span class="handle">@${esc(r.nickname)}</span><span class="pts">+${r.aura}<small> aura</small></span></li>`).join("")
        : `<li class="none"><span class="n">–</span><span class="handle">${COPY.auraEmpty}</span></li>`);
      const c = cooked[0];
      put("funny", c
        ? `<div class="tag">${COPY.cookedTitle}</div><blockquote>“${esc(c.body)}”</blockquote><div class="by">@${esc(c.nickname)} · on ${esc(c.item_title)} · ${c.lol} 😂</div>`
        : `<div class="tag">${COPY.cookedTitle}</div><blockquote>${COPY.cookedEmpty}</blockquote>`);
      put("feed", feed.length
        ? feed.map((f) => `<div class="fitem"><div class="who">${avatar(f.nickname)}<span class="nick">@${esc(f.nickname)}</span><span class="tag">on ${esc(titles.get(f.item_id) || "")}</span></div><p class="cbody">${esc(f.body)}</p></div>`).join("")
        : `<div class="card empty"><p class="quote">${COPY.threadEmpty}</p></div>`);
      paintNow();
    } catch {
      if (!signal.aborted) put("now", `<div class="err">Couldn't load the room. It'll retry in a few seconds.</div>`);
    }
  }

  $("skip").addEventListener("click", () => {
    idx++;
    paintNow();
  });

  await load();
  const poll = setInterval(load, POLL_MS);
  const rotate = setInterval(() => {
    idx++;
    paintNow();
  }, ROTATE_MS);
  signal.addEventListener("abort", () => {
    clearInterval(poll);
    clearInterval(rotate);
  });
}
