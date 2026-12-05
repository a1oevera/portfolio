// fills in project.html for one project or extra, picked by ?p=<id>. everything comes from js/data.js
(function () {
  "use strict";

  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isTodo = (s) => /^TODO/.test(String(s));
  const todo = (s) => (isTodo(s) ? " todo" : "");
  const real = (href) => href && href !== "#" && !isTodo(href);
  const isVideo = (src) => /\.(mp4|webm)$/i.test(src);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const SITE = window.SITE || { links: {} };
  const TINTS = window.TINTS || ["#ccccff"];
  const LISTS = [["projects", window.PROJECTS || []], ["extras", window.EXTRAS || []]];

  /* ---------- contact links (same as the homepage) ---------- */
  document.querySelectorAll("[data-link]").forEach((a) => {
    const href = SITE.links[a.dataset.link];
    if (!href) return;
    a.href = href;
    if (/^https?:|\.pdf$/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
  });

  /* ---------- find the project, and its card colour (counted across both rows, like the homepage) ---------- */
  const id = new URLSearchParams(location.search).get("p");
  let item = null;
  let section = "projects";
  let list = [];
  let tintAt = 0;
  let before = 0;
  for (const [name, arr] of LISTS) {
    const i = arr.findIndex((x) => x.id === id);
    if (i >= 0) { item = arr[i]; section = name; list = arr; tintAt = before + i; break; }
    before += arr.length;
  }

  const main = $("#pp");
  $("#pp-back").href = `index.html#${section}`;
  if (!item) {
    main.insertAdjacentHTML("beforeend", '<h1 class="pp-title">can’t find that one</h1><p><a href="index.html#projects">see all the projects</a></p>');
    return;
  }

  document.title = `${item.name} · vera hoang`;
  if (!isTodo(item.about)) $('meta[name="description"]').content = item.about;
  main.style.setProperty("--tint", TINTS[tintAt % TINTS.length]);

  /* ---------- the page ---------- */
  const pg = item.page || {};
  const paras = (t) => [].concat(t || []).map((p) => `<p class="${todo(p)}">${esc(p)}</p>`).join("");
  const block = (title, body, cls = "") => body ? `<section class="pp-section ${cls}" data-reveal><h2><span>${title}</span></h2>${body}</section>` : "";
  const media = (src, alt, poster) => isVideo(src)
    ? `<video src="${esc(src)}"${poster ? ` poster="${esc(poster)}"` : ""} muted loop playsinline preload="metadata" ${reduceMotion.matches ? "controls" : "data-hover-play"}></video>` // plays on hover (js/hover-video.js)
    : `<img src="${esc(src)}" alt="${esc(alt || "")}" loading="lazy">`;

  const hero = item.preview
    ? media(item.preview, "", item.poster).replace(/^<(img|video)/, '<$1 class="work-shot"')
    : `<img class="work-drawing" src="${esc(item.drawing)}" alt="">`;
  const tags = (item.tech || item.tools || []).map((t) => `<span class="${todo(t)}">${esc(t)}</span>`).join('<span aria-hidden="true">·</span>');
  const link = (href, label) => real(href)
    ? `<a href="${esc(href)}" target="_blank" rel="noopener">${label} ↗</a>`
    : href === undefined || href === null ? "" : `<span class="todo">${label}: TODO</span>`;
  const links = link(item.github, "github") + link(item.live, section === "extras" ? "view" : "live");
  const when = [pg.when, pg.role].filter(Boolean).map((t) => `<span class="${todo(t)}">${esc(t)}</span>`).join('<span aria-hidden="true">·</span>');

  // columns: how many pictures go across on bigger screens (phones always get one)
  const cols = Math.round(Number(pg.columns)) > 0 ? Math.round(Number(pg.columns)) : 0;
  const shots = (pg.process || []).map((ph) => `<figure class="pp-shot${ph.wide ? " wide" : ""}">
      ${ph.src ? media(ph.src, ph.alt || ph.caption) : '<div class="pp-empty" aria-hidden="true"></div>'}
      <figcaption class="${todo(ph.caption)}">${esc(ph.caption || "")}</figcaption>
    </figure>`).join("");
  const next = list.length > 1 ? list[(list.indexOf(item) + 1) % list.length] : null;

  main.insertAdjacentHTML("beforeend", `
    <header class="pp-head">
      <h1 class="pp-title${todo(item.name)}" data-reveal>${esc(item.name)}</h1>
      <p class="pp-about${todo(item.about)}" data-reveal>${esc(item.about)}</p>
      <p class="work-meta" data-reveal>${tags}</p>
      ${when ? `<p class="pp-when" data-reveal>${when}</p>` : ""}
      ${links ? `<p class="work-links" data-reveal>${links}</p>` : ""}
    </header>
    <div class="work-frame pp-hero" data-reveal>${hero}</div>
    ${block("why i made it", paras(pg.why))}
    ${block("what i made", paras(pg.what))}
    ${block(esc(pg.processTitle || "process"), shots && `<div class="pp-shots${pg.uncropped ? " uncropped" : ""}${cols ? " set-cols" : ""}"${cols ? ` style="--cols: ${cols}"` : ""}>${shots}</div>`, "wide")}
    ${next ? `<p class="pp-next" data-reveal>next: <a href="project.html?p=${encodeURIComponent(next.id)}">${esc(next.name)} →</a></p>` : ""}
  `);
})();
