// draw mode: doodle anywhere on the page. strokes live in an svg layer under everything on the
// page (so the ink goes beneath the cards, photos and text) and scroll with it. while drawing, a
// clear pad over the page catches the pen. nothing is saved; a reload clears them.
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const COLOURS = [
    { name: "ink", value: "var(--ink)" },
    { name: "periwinkle", value: "#ccccff" },
    { name: "blue", value: "var(--pen-blue)" }, // its own blue: the link colour goes lavender in dark mode
    { name: "pink", value: "#ff8cc6" },
    { name: "orange", value: "#ffa94d" },
    { name: "green", value: "#4fc28a" },
  ];
  const SIZES = [{ name: "thin", value: 3 }, { name: "thick", value: 10 }];

  const S = window.SOUND || null; // noises (js/sound.js)
  const toggle = document.getElementById("draw-toggle");
  const layer = document.createElementNS(NS, "svg");
  layer.id = "doodles";
  layer.setAttribute("aria-hidden", "true");
  layer.dataset.sfx = "own";
  document.body.appendChild(layer);
  const pad = document.createElement("div"); // catches the pen while drawing (the ink layer is underneath)
  pad.id = "doodle-pad";
  pad.setAttribute("aria-hidden", "true");
  pad.dataset.sfx = "own";
  document.body.appendChild(pad);

  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const palette = document.createElement("div");
  palette.className = "draw-palette";
  palette.setAttribute("role", "toolbar");
  palette.dataset.sfx = "own";
  palette.setAttribute("aria-label", "drawing tools");
  palette.hidden = true;
  palette.innerHTML =
    '<div class="draw-row">' +
    COLOURS.map((c, i) =>
      `<button type="button" class="dot" data-colour="${i}" aria-label="${c.name}" title="${c.name}" style="--c:${c.value}"></button>`).join("") +
    '<span class="sep"></span>' +
    SIZES.map((s, i) =>
      `<button type="button" class="size" data-size="${i}" aria-label="${s.name} marker" title="${s.name}"><i style="--s:${s.value}px"></i></button>`).join("") +
    `<button type="button" class="tool-btn" data-tool="eraser" aria-label="eraser" title="eraser">${icon('<path d="M4 16.5l8.5-8.5 6 6-5 5H8z"/><path d="M9.5 11l6 6M8 19.5h12"/>')}</button>` +
    `<button type="button" class="tool-btn" data-act="undo" aria-label="undo" title="undo">${icon('<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/>')}</button>` +
    '<button type="button" class="text-btn" data-act="clear">clear</button>' +
    '<button type="button" class="text-btn done" data-act="done">done</button>' +
    "</div>" +
    '<div class="draw-type">' +
    '<p class="draw-type-note">this font is made by me! try writing in my handwriting?</p>' +
    '<div class="draw-type-row">' +
    '<input class="draw-type-input" type="text" maxlength="80" placeholder="type something…" aria-label="text to write on the page in vera’s handwriting">' +
    '<button type="button" class="tool-btn type-btn" data-tool="text" aria-label="place text on the page" title="place text">Aa</button>' +
    "</div>" +
    "</div>";
  document.body.appendChild(palette);

  let on = false;
  let colour = COLOURS[0];
  let size = SIZES[0];
  let tool = "pen"; // pen | eraser | text
  const typeInput = palette.querySelector(".draw-type-input");
  const TEXT_SIZE = { thin: 34, thick: 64 };
  let stroke = null; // { el, pts, d }
  let rubbing = false;
  const history = [];

  function sync() {
    palette.querySelectorAll(".dot").forEach((b) => b.setAttribute("aria-pressed", String(tool !== "eraser" && COLOURS[+b.dataset.colour] === colour)));
    palette.querySelectorAll(".size").forEach((b) => b.setAttribute("aria-pressed", String(tool !== "eraser" && SIZES[+b.dataset.size] === size)));
    palette.querySelector('[data-tool="eraser"]').setAttribute("aria-pressed", String(tool === "eraser"));
    palette.querySelector('[data-tool="text"]').setAttribute("aria-pressed", String(tool === "text"));
    document.body.classList.toggle("is-erasing", tool === "eraser");
    document.body.classList.toggle("is-texting", tool === "text");
    typeInput.style.color = colour.value;
  }

  function setOn(v) {
    on = v;
    document.body.classList.toggle("is-drawing", on);
    toggle.setAttribute("aria-pressed", String(on));
    palette.hidden = !on;
    if (on) palette.querySelector(".dot").focus({ preventScroll: true });
    sync();
  }

  toggle.addEventListener("click", () => { setOn(!on); S && S.cap(on); });

  palette.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.colour) { colour = COLOURS[+b.dataset.colour]; if (tool === "eraser") tool = "pen"; S && S.tap(+b.dataset.colour); }
    if (b.dataset.size) { size = SIZES[+b.dataset.size]; if (tool === "eraser") tool = "pen"; S && S.tap(b.dataset.size === "0" ? 4 : 0); }
    if (b.dataset.tool === "eraser") { tool = tool === "eraser" ? "pen" : "eraser"; S && S.tap(1); }
    if (b.dataset.tool === "text") { tool = tool === "text" ? "pen" : "text"; if (tool === "text") typeInput.focus(); S && S.tap(3); }
    if (b.dataset.act === "undo") undo();
    if (b.dataset.act === "clear") clear();
    if (b.dataset.act === "done") { setOn(false); toggle.focus(); S && S.cap(false); }
    sync();
  });

  document.addEventListener("keydown", (e) => {
    if (!on) return;
    if (e.key === "Escape") { setOn(false); toggle.focus(); S && S.cap(false); }
    if (e.target === typeInput) return; // let the text box handle its own keys
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
  });

  /* ---------- writing in vera's font ---------- */
  typeInput.addEventListener("input", () => { if (typeInput.value.trim()) { tool = "text"; sync(); } });
  typeInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    // keyboard: drop it in the middle of the screen, a little off-centre each time
    const box = layer.getBoundingClientRect();
    const jitter = () => (Math.random() - 0.5) * 120;
    placeText({ x: r1(innerWidth / 2 - 120 + jitter() - box.left), y: r1(innerHeight / 2 + jitter() - box.top) });
  });
  function placeText(p) {
    const words = typeInput.value.trim();
    if (!words) { typeInput.focus(); return; }
    const px = size === SIZES[0] ? TEXT_SIZE.thin : TEXT_SIZE.thick;
    const el = document.createElementNS(NS, "text");
    el.setAttribute("class", "doodle doodle-text");
    el.setAttribute("x", p.x);
    el.setAttribute("y", r1(p.y + px * 0.35)); // the click lands on the middle of the line
    el.style.fill = colour.value;
    el.style.fontSize = px + "px";
    el.textContent = words;
    layer.appendChild(el);
    history.push({ type: "add", el });
    S && S.stamp();
  }

  /* ---------- strokes ---------- */
  const r1 = (n) => Math.round(n * 10) / 10;
  function at(e) {
    const box = layer.getBoundingClientRect();
    return { x: r1(e.clientX - box.left), y: r1(e.clientY - box.top) };
  }
  // smooth the line by curving through the midpoints between samples
  function extend(s, p) {
    const prev = s.pts[s.pts.length - 1];
    if (Math.hypot(p.x - prev.x, p.y - prev.y) < 1.5) return;
    s.pts.push(p);
    const mid = { x: r1((prev.x + p.x) / 2), y: r1((prev.y + p.y) / 2) };
    s.d += s.pts.length === 2 ? ` L${mid.x} ${mid.y}` : ` Q${prev.x} ${prev.y} ${mid.x} ${mid.y}`;
    s.el.setAttribute("d", `${s.d} L${p.x} ${p.y}`);
  }
  function begin(p, c, w) {
    const el = document.createElementNS(NS, "path");
    el.setAttribute("class", "doodle");
    el.style.stroke = c;
    el.style.strokeWidth = w;
    const s = { el, pts: [p], d: `M${p.x} ${p.y}` };
    el.setAttribute("d", `${s.d} L${p.x} ${p.y}`); // a single tap leaves a dot
    layer.appendChild(el);
    return s;
  }

  function rubAt(e) {
    // check a small cross of points so thin lines are easy to hit
    for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) {
      document.elementsFromPoint(e.clientX + dx, e.clientY + dy).forEach((el) => {
        if (el.classList && el.classList.contains("doodle") && el.parentNode === layer) {
          history.push({ type: "erase", el, next: el.nextSibling });
          el.remove();
        }
      });
    }
  }

  let lastMove = null; // for how fast the pen is going
  function penSpeed(e) {
    const now = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    const prev = lastMove;
    lastMove = now;
    if (!prev || now.t <= prev.t) return 0;
    return (Math.hypot(now.x - prev.x, now.y - prev.y) / (now.t - prev.t)) * 1000;
  }

  pad.addEventListener("pointerdown", (e) => {
    if (!on || e.button > 0) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    lastMove = null;
    penSpeed(e);
    if (tool === "eraser") { rubbing = true; rubAt(e); return; }
    if (tool === "text") { placeText(at(e)); return; }
    stroke = begin(at(e), colour.value, size.value);
    S && S.penDown();
  });
  pad.addEventListener("pointermove", (e) => {
    if (rubbing) { rubAt(e); S && S.rub.set(penSpeed(e)); return; }
    if (!stroke) return;
    S && S.scribble.set(penSpeed(e));
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    (evs.length ? evs : [e]).forEach((ev) => extend(stroke, at(ev)));
  });
  const finish = () => {
    if (S) { S.scribble.end(); S.rub.end(); }
    rubbing = false;
    if (!stroke) return;
    history.push({ type: "add", el: stroke.el });
    stroke = null;
  };
  pad.addEventListener("pointerup", finish);
  pad.addEventListener("pointercancel", finish);

  function undo() {
    const h = history.pop();
    if (!h) return;
    S && S.undo();
    if (h.type === "add") h.el.remove();
    if (h.type === "erase") layer.insertBefore(h.el, h.next && h.next.parentNode === layer ? h.next : null);
    if (h.type === "clear") h.els.forEach((el) => layer.appendChild(el));
  }
  function clear() {
    const els = [...layer.querySelectorAll(".doodle")];
    if (!els.length) return;
    S && S.crumple();
    els.forEach((el) => el.remove());
    history.push({ type: "clear", els });
  }

  sync();

  // ?demo=draw: draw mode on with a couple of sample doodles, for screenshots
  if (new URLSearchParams(location.search).get("demo") === "draw") {
    setOn(true);
    const doodle = (pts, c, w) => {
      const s = begin(pts[0], c, w);
      pts.slice(1).forEach((p) => extend(s, p));
      history.push({ type: "add", el: s.el });
    };
    const heart = [];
    for (let t = 0; t <= Math.PI * 2 + 0.01; t += 0.12) {
      heart.push({ x: r1(860 + 3 * 16 * Math.sin(t) ** 3), y: r1(190 - 3 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) });
    }
    doodle(heart, "#ff8cc6", 10);
    const squiggle = [];
    for (let x = 180; x <= 520; x += 6) squiggle.push({ x, y: r1(500 + 9 * Math.sin(x / 14)) });
    doodle(squiggle, "#ccccff", 10);
    const star = [];
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 14 : 34;
      star.push({ x: r1(940 + r * Math.cos(a)), y: r1(360 + r * Math.sin(a)) });
    }
    doodle(star, "var(--ink)", 3);
  }
})();
