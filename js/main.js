(function () {
  "use strict";

  const $ = (sel, el = document) => el.querySelector(sel);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isTodo = (s) => /^TODO/.test(String(s));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const S = window.SOUND; // noises (js/sound.js)

  const SITE = window.SITE || { links: {} };
  const PROJECTS = window.PROJECTS || [];
  const EXTRAS = window.EXTRAS || [];
  const PHOTOS = window.PHOTOS || [];

  /* ---------- links ---------- */
  document.querySelectorAll("[data-link]").forEach((a) => {
    const href = SITE.links[a.dataset.link];
    if (!href) return;
    a.href = href;
    if (/^https?:|\.pdf$/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
  });

  /* ---------- projects and extras: open rows of cards ---------- */
  const TINTS = window.TINTS || ["#ccccff"];
  const real = (href) => href && href !== "#" && !isTodo(href);
  const isVideo = (src) => /\.(mp4|webm)$/i.test(src);
  const LISTS = { projects: PROJECTS, extras: EXTRAS };
  let tintN = 0; // the colours carry on from one row to the next

  function cardHTML(p, liveLabel) {
    // the picture and the title open the project's own page (project.html)
    const page = `project.html?p=${encodeURIComponent(p.id)}`;
    const media = !p.preview
      ? `<img class="work-drawing" src="${esc(p.drawing)}" alt="" draggable="false">`
      : isVideo(p.preview)
        ? `<video class="work-shot" src="${esc(p.preview)}"${p.poster ? ` poster="${esc(p.poster)}"` : ""} muted loop playsinline preload="metadata" data-hover-play></video>` // plays on hover (js/hover-video.js)
        : `<img class="work-shot" src="${esc(p.preview)}" alt="" loading="lazy" draggable="false">`;
    const title = `<a class="work-link" href="${esc(page)}" draggable="false">${esc(p.name)}</a>`;
    const tech = (p.tech || p.tools || []).map((t) => `<span${isTodo(t) ? ' class="todo"' : ""}>${esc(t)}</span>`).join("<span aria-hidden=\"true\">·</span>");
    const link = (href, label) => real(href)
      ? `<a href="${esc(href)}" target="_blank" rel="noopener" draggable="false">${label} ↗</a>`
      : href === undefined || href === null ? "" : `<span class="todo">${label}: TODO</span>`;
    // hidden from screen readers and the tab key, which get the title link instead
    const frame = `<a class="work-frame" href="${esc(page)}" tabindex="-1" aria-hidden="true" draggable="false">${media}</a>`;
    return `<li class="work-card" data-reveal style="--tint:${TINTS[tintN++ % TINTS.length]}">
      ${frame}
      <div class="work-caption">
        <h3 class="${isTodo(p.name) ? "todo" : ""}">${title}</h3>
        <p class="work-about${isTodo(p.about) ? " todo" : ""}">${esc(p.about)}</p>
        <p class="work-meta">${tech}</p>
        <p class="work-links">${link(p.github, "github")}${link(p.live, liveLabel)}</p>
      </div>
    </li>`;
  }

  document.querySelectorAll(".work-wrap[data-cards]").forEach(setupRow);

  function setupRow(wrap) {
    const list = wrap.dataset.cards;
    const row = $(".work-row", wrap);
    row.innerHTML = (LISTS[list] || []).map((p) => cardHTML(p, list === "extras" ? "view" : "live")).join("");

    // arrows (mouse users), and drag to scroll
    const prevW = $(".work-arrow.prev", wrap);
    const nextW = $(".work-arrow.next", wrap);
    const step = () => ($(".work-card", row) || row).offsetWidth + 28;
    const scrollRow = (dir) => row.scrollBy({ left: dir * step(), behavior: reduceMotion.matches ? "auto" : "smooth" });
    prevW.addEventListener("click", () => scrollRow(-1));
    nextW.addEventListener("click", () => scrollRow(1));
    function syncArrows() {
      prevW.disabled = row.scrollLeft < 4;
      nextW.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 4;
    }
    row.addEventListener("scroll", syncArrows, { passive: true });
    addEventListener("resize", syncArrows);
    syncArrows();

    let drag = null;
    let swallowClickUntil = 0;
    row.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, left: row.scrollLeft, moved: false };
    });
    row.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) {
        drag.moved = true;
        row.setPointerCapture(drag.id);
        row.classList.add("is-dragging");
      }
      if (drag.moved) row.scrollLeft = drag.left - dx;
    });
    const endDrag = (e) => {
      if (!drag) return;
      const moved = drag.moved;
      const dx = e ? e.clientX - drag.x : 0;
      drag = null;
      if (!moved) { row.classList.remove("is-dragging"); return; }
      swallowClickUntil = performance.now() + 80; // a drag isn't a click
      S && S.slide(dx < 0 ? 1 : -1);
      // glide to the next card in the direction of the drag, then turn snapping back on
      // (turning it on first would yank the row back to the card it started on)
      const at = row.scrollLeft / step();
      const target = (dx < 0 ? Math.ceil(at) : Math.floor(at)) * step();
      row.scrollTo({ left: target, behavior: reduceMotion.matches ? "auto" : "smooth" });
      let done = false;
      const unsnap = () => { if (!done) { done = true; row.classList.remove("is-dragging"); } };
      row.addEventListener("scrollend", unsnap, { once: true });
      setTimeout(unsnap, 700);
    };
    row.addEventListener("pointerup", endDrag);
    row.addEventListener("pointercancel", endDrag);
    row.addEventListener("click", (e) => {
      if (performance.now() < swallowClickUntil) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ---------- gallery: an endless canvas of photos that drifts and can be dragged ---------- */
  const canvas = $("#gallery-canvas");
  const plane = $("#gallery-plane");
  const N = PHOTOS.length;
  const rand = (i, salt) => { const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); }; // steady "random"

  let tileW = 0;
  let tileH = 0;
  let ox = 0; // how far the canvas has moved
  let oy = 0;
  let tileHTML = "";
  let copies = { nx: 0, ny: 0 };

  function buildTile() {
    const small = innerWidth <= 720;
    const cellW = small ? 180 : 270;
    const photoW = cellW - (small ? 34 : 50);
    const cellH = Math.round(photoW * 1.25 + (small ? 62 : 84)); // 4:5 photo + frame + gap
    let cols = Math.max(4, Math.ceil(Math.sqrt(N * 1.4)));
    if (cols % 2) cols++; // even, so the brick pattern lines up across copies
    const rows = Math.max(2, Math.ceil(N / cols));
    tileW = cols * cellW;
    tileH = rows * cellH;
    let html = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = r * cols + c;
        // fewer photos than spots: the spare spots repeat photos from the middle of the list, which sit far
        // away (repeating from the start would put the first photo right next to its copy where the tile wraps)
        const i = k < N ? k : (k + Math.floor(N / 2)) % N;
        const ph = PHOTOS[i];
        const x = c * cellW + (rand(k, 1) - 0.5) * 28;
        const y = r * cellH + (c % 2 ? cellH / 2 : 0) + (rand(k, 2) - 0.5) * 36;
        const rot = ((rand(k, 3) - 0.5) * 9).toFixed(1);
        html += `<figure class="g-photo" data-i="${i}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${photoW}px;rotate:${rot}deg">` +
          `<img src="${esc(ph.src)}" alt="" loading="lazy" decoding="async" draggable="false"></figure>`;
      }
    }
    tileHTML = html;
    copies = { nx: 0, ny: 0 };
    placeCopies();
  }

  // enough copies of the tile to cover the canvas, plus one spare on each side for overhang
  function placeCopies() {
    const nx = Math.ceil(canvas.clientWidth / tileW) + 1;
    const ny = Math.ceil(canvas.clientHeight / tileH) + 1;
    if (nx === copies.nx && ny === copies.ny) return;
    copies = { nx, ny };
    let html = "";
    for (let j = -1; j < ny; j++) {
      for (let i = -1; i < nx; i++) html += `<div class="g-tile" style="left:${i * tileW}px;top:${j * tileH}px;width:${tileW}px;height:${tileH}px">${tileHTML}</div>`;
    }
    plane.innerHTML = html;
  }

  function paint() {
    const bx = (((ox % tileW) + tileW) % tileW) - tileW;
    const by = (((oy % tileH) + tileH) % tileH) - tileH;
    plane.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
  }

  // drifting, dragging and coasting
  const DRIFT = { x: -22, y: -9 }; // px per second
  let vel = { ...DRIFT };
  let hovering = false;
  let visible = false;
  let grab = null;
  let last = 0;
  let raf = 0;
  let movedSince = 0;

  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    if (!grab) {
      const k = reduceMotion.matches ? 0 : hovering ? 0.15 : 1;
      const ease = 1 - Math.exp(-dt * 2.2); // coast back towards the gentle drift
      vel.x += (DRIFT.x * k - vel.x) * ease;
      vel.y += (DRIFT.y * k - vel.y) * ease;
      ox += vel.x * dt;
      oy += vel.y * dt;
      paint();
    }
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  const start = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; start(); }).observe(canvas);

  canvas.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hovering = true; });
  canvas.addEventListener("pointerleave", () => { hovering = false; });
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0, touch: e.pointerType !== "mouse" };
    vel = { x: 0, y: 0 };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!grab) return;
    const dx = e.clientX - grab.x;
    const dy = grab.touch ? 0 : e.clientY - grab.y; // on touch, up/down scrolls the page instead
    grab.moved += Math.abs(dx) + Math.abs(dy);
    if (grab.moved > 6 && !canvas.hasPointerCapture(grab.id)) { canvas.setPointerCapture(grab.id); canvas.classList.add("is-dragging"); S && S.grab(); }
    const dt = Math.max(8, e.timeStamp - grab.t) / 1000;
    vel = { x: dx / dt, y: dy / dt };
    if (S && grab.moved > 6) S.drag.set(Math.hypot(vel.x, vel.y));
    ox += dx;
    oy += dy;
    grab.x = e.clientX;
    grab.y = e.clientY;
    grab.t = e.timeStamp;
    paint();
  });
  const letGo = (e) => {
    if (!grab) return;
    if (grab.moved > 6) movedSince = performance.now();
    if (e && e.timeStamp - grab.t > 90) vel = { x: 0, y: 0 }; // held still before letting go
    const cap = 2600;
    vel = { x: Math.max(-cap, Math.min(cap, vel.x)), y: Math.max(-cap, Math.min(cap, vel.y)) };
    grab = null;
    canvas.classList.remove("is-dragging");
    S && S.drag.end();
  };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("wheel", (e) => {
    // only a clearly sideways scroll moves the photos. anything mostly up/down is left alone, so
    // the page scrolls (the browser keeps a whole trackpad swipe on whatever took its first event)
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 2) return;
    e.preventDefault();
    ox -= e.deltaX;
    paint();
  }, { passive: false });
  canvas.addEventListener("click", (e) => {
    if (performance.now() - movedSince < 120) return; // that was a drag
    const fig = e.target.closest(".g-photo");
    if (fig) openPhoto(+fig.dataset.i);
    else S && S.tok();
  });

  /* ---------- lightbox: one photo, bigger, with arrows to the next ---------- */
  const lb = $("#lightbox");
  const lbImg = $("#lb-img");
  let lbIndex = 0;
  let lbReturn = null;

  function showPhoto(i) {
    lbIndex = (i + N) % N;
    const ph = PHOTOS[lbIndex];
    lbImg.src = ph.src;
    lbImg.alt = ph.alt;
    $("#lb-count").textContent = `${lbIndex + 1} / ${N}`;
  }
  function openPhoto(i) {
    S && S.shutter();
    lbReturn = document.activeElement;
    showPhoto(i);
    lb.hidden = false;
    document.documentElement.classList.add("has-lightbox");
    requestAnimationFrame(() => lb.classList.add("is-open"));
    $("#lb-close").focus();
  }
  function closePhoto() {
    S && S.shut();
    lb.classList.remove("is-open");
    document.documentElement.classList.remove("has-lightbox");
    setTimeout(() => { lb.hidden = true; }, reduceMotion.matches ? 0 : 250);
    if (lbReturn && lbReturn.focus) lbReturn.focus();
  }
  $("#lb-close").addEventListener("click", closePhoto);
  const turn = (d) => { S && S.flip(); showPhoto(lbIndex + d); };
  $("#lb-prev").addEventListener("click", () => turn(-1));
  $("#lb-next").addEventListener("click", () => turn(1));
  lb.addEventListener("click", (e) => {
    if (e.target === lb) closePhoto();
    else if (!e.target.closest("button")) S && S.tok();
  });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closePhoto();
    if (e.key === "ArrowLeft") turn(-1);
    if (e.key === "ArrowRight") turn(1);
  });
  $("#gallery-flip").addEventListener("click", () => openPhoto(0));

  /* ---------- start ---------- */
  buildTile();
  paint();
  let resizeFrame = 0;
  addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => { buildTile(); paint(); });
  });

  // ?demo=photo opens the first photo (handy for screenshots)
  if (new URLSearchParams(location.search).get("demo") === "photo") openPhoto(0);
})();
