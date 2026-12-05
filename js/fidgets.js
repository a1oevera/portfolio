// desk toys in a box at the top of the page, under a glass lid (the keycap lives in the footer). drag the
// glass sideways, or press it, to slide it off. each toy works with mouse, touch and keyboard (space /
// enter), and they can all be picked up: drag one out of the box to carry it anywhere on the page, let go
// while moving to throw it (it bounces off the edges), and drop it back over the box to put it away (onto
// the glass, if it's on, it just rests there). arrow keys move the one you've tabbed to.
//   spinner   flick an arm to spin it, drag it by the middle to move it
//   pop-it    press a bubble (or swipe across them) to pop, drag the rim to move it
//   nee doh   press to squash it flat (it stays flat), press again to push it back round, drag to move it
//   butter    press it flat and let go, drag to move it
//   tangle    tap a piece to twist it, drag to move it (js/tangle.js draws it)
//   keycap    press to click, drag to move it
(function () {
  "use strict";

  const S = window.SOUND;
  const $ = (sel, el = document) => el.querySelector(sel);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const PICK_UP = 8; // how far you drag (px) before a press turns into picking it up

  /* ---------- picking a toy up, carrying it, sliding it ---------- */
  const moved = []; // every toy that's been moved, to keep them on the page when it resizes
  function movable(el, hooks = {}) {
    const box = el.closest(".toy-box"); // none for the keycap
    const off = { x: 0, y: 0 }; // how far it is from its spot
    let at = null; // the pointer, while carrying
    let samples = [];
    let raf = 0;
    let pageH = 0;
    let settle = 0;

    const show = () => { el.style.translate = `${off.x.toFixed(1)}px ${off.y.toFixed(1)}px`; };
    // where it is once it gets where it's going (while it animates, the live position lags behind)
    function rect() {
      const r = el.getBoundingClientRect();
      const [tx = 0, ty = 0] = (getComputedStyle(el).translate.match(/-?[\d.]+/g) || []).map(Number);
      const dx = off.x - tx, dy = off.y - ty;
      return { left: r.left + dx, right: r.right + dx, top: r.top + dy + scrollY, height: r.height };
    }
    // keep it on the page. returns which edges it hit
    function keepOn() {
      show();
      const r = rect();
      const pageW = document.documentElement.clientWidth;
      const hit = { x: false, y: false };
      if (r.left < 0) { off.x -= r.left; hit.x = true; }
      else if (r.right > pageW) { off.x -= r.right - pageW; hit.x = true; }
      if (r.top < 0) { off.y -= r.top; hit.y = true; }
      else if (r.top + r.height > pageH) { off.y -= r.top + r.height - pageH; hit.y = true; }
      show();
      return hit;
    }
    // where its middle is: "box" (over the open part of the box), "glass" (over the box, on the glass) or null
    function over() {
      const r = rect();
      const x = (r.left + r.right) / 2, y = r.top - scrollY + r.height / 2;
      const b = box.getBoundingClientRect();
      if (x < b.left || x > b.right || y < b.top || y > b.bottom) return null;
      const g = box.querySelector(".box-glass").getBoundingClientRect();
      const edge = g.width * 0.04; // the pane sits a little inside its picture
      return x > g.left + edge && x < g.right - edge ? "glass" : "box";
    }
    // back in the box: it slides into its spot on the felt
    function putAway() {
      el.classList.remove("is-out");
      el.style.transition = "translate .45s cubic-bezier(.3, 1.25, .5, 1), filter .15s, scale .15s";
      off.x = 0; off.y = 0;
      show();
      S.stow();
      settle = setTimeout(() => { el.style.transition = ""; }, 480);
    }
    function lift() {
      cancelAnimationFrame(raf); raf = 0;
      clearTimeout(settle);
      pageH = document.documentElement.scrollHeight;
      el.style.transition = "filter .15s, scale .15s"; // quick, and the moving itself not animated at all
      el.classList.add("is-carried");
      if (!moved.includes(el)) moved.push(el);
    }
    function land(speed) {
      el.classList.remove("is-carried");
      const where = box && over();
      if (where === "box") putAway();
      else {
        if (box) el.classList.add("is-out");
        where === "glass" ? S.glassTap(speed / 1500) : S.drop(speed / 1500); // resting on the glass
        settle = setTimeout(() => { el.style.transition = ""; }, 160);
      }
      hooks.drop && hooks.drop();
    }

    return {
      start(x, y) {
        lift();
        at = { x, y };
        samples = [];
        S.pickup();
        hooks.pick && hooks.pick();
      },
      move(e) {
        if (!at) return;
        off.x += e.clientX - at.x;
        off.y += e.clientY - at.y;
        at = { x: e.clientX, y: e.clientY };
        samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
        if (samples.length > 12) samples.shift();
        keepOn();
        if (hooks.move && samples.length > 1) {
          const a = samples[Math.max(0, samples.length - 4)], b = samples[samples.length - 1];
          const dt = Math.max(8, b.t - a.t) / 1000;
          hooks.move((b.x - a.x) / dt, (b.y - a.y) / dt);
        }
      },
      end(e) {
        if (!at) return;
        at = null;
        // let go while moving and it slides, slowing down, bouncing off the edges
        const now = e ? e.timeStamp : performance.now();
        const recent = samples.filter((s) => now - s.t < 90);
        let vx = 0, vy = 0;
        if (recent.length > 1) {
          const a = recent[0], b = recent[recent.length - 1];
          const dt = Math.max(16, b.t - a.t) / 1000;
          vx = (b.x - a.x) / dt; vy = (b.y - a.y) / dt;
        }
        const top = Math.min(2600, Math.hypot(vx, vy));
        if (reduceMotion.matches || top < 80) { land(0); return; }
        const k = top / Math.hypot(vx, vy);
        vx *= k; vy *= k;
        let last = performance.now();
        const slide = (t) => {
          const dt = Math.min(0.05, (t - last) / 1000);
          last = t;
          off.x += vx * dt; off.y += vy * dt;
          const f = Math.exp(-4.5 * dt);
          vx *= f; vy *= f;
          const hit = keepOn();
          if (hit.x) { vx *= -0.45; S.drop(Math.abs(vx) / 1500); }
          if (hit.y) { vy *= -0.45; S.drop(Math.abs(vy) / 1500); }
          if (Math.hypot(vx, vy) < 30) { raf = 0; land(top * 0.4); return; }
          raf = requestAnimationFrame(slide);
        };
        raf = requestAnimationFrame(slide);
      },
      nudge(dx, dy) { // arrow keys
        const wasOut = el.classList.contains("is-out");
        lift();
        el.classList.remove("is-carried");
        el.style.transition = "translate .12s ease-out";
        off.x += dx; off.y += dy;
        keepOn();
        const where = box && over();
        if (box && where !== "box") el.classList.add("is-out");
        else if (box && wasOut) { putAway(); return; } // moved back over the open box: put it away
        S.tick();
        settle = setTimeout(() => { el.style.transition = ""; }, 140);
      },
      keepOn() { pageH = document.documentElement.scrollHeight; keepOn(); },
    };
  }
  addEventListener("resize", () => moved.forEach((el) => el._carry && el._carry.keepOn()));

  // press / drag / release, for pointer and keyboard. each toy says what a press does (down, move,
  // up), whether it uses dragging itself (drags), and where you have to grab it to pick it up
  // (grabAt: "carry" there, "toy" anywhere else). without grabAt, a press that drags far enough
  // stops being a press (cancel) and picks it up instead
  function pressable(el, { down, move, up, cancel, tap, drags, grabAt, carry: hooks }) {
    const carry = (el._carry = movable(el, hooks));
    let mode = null; // "toy" | "wait" (grabbed somewhere it can be carried from) | "carry"
    let from = null;
    el.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || mode) return;
      e.preventDefault(); // no text selection or image drag
      el.setPointerCapture(e.pointerId);
      from = { x: e.clientX, y: e.clientY };
      if (grabAt && grabAt(e) === "carry") { mode = "wait"; return; }
      mode = "toy";
      down && down(e);
    });
    el.addEventListener("pointermove", (e) => {
      if (!mode) return;
      const far = Math.hypot(e.clientX - from.x, e.clientY - from.y) > PICK_UP;
      if (mode === "carry") carry.move(e);
      else if (mode === "wait" || (!drags && !grabAt)) {
        if (!far) return;
        if (mode === "toy") cancel && cancel();
        mode = "carry";
        carry.start(from.x, from.y);
        carry.move(e);
      } else if (move) move(e);
    });
    const end = (e) => {
      const was = mode;
      mode = null;
      if (was === "toy") up && up(e);
      else if (was === "carry") carry.end(e);
      else if (was === "wait") tap && tap();
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", (e) => { if (mode) end(e); });
    let keyDown = false;
    const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    el.addEventListener("keydown", (e) => {
      if (ARROWS[e.key]) {
        e.preventDefault();
        const step = e.shiftKey ? 96 : 24;
        carry.nudge(ARROWS[e.key][0] * step, ARROWS[e.key][1] * step);
        return;
      }
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      if (e.repeat || keyDown || mode) return;
      keyDown = true;
      down && down(null);
    });
    el.addEventListener("keyup", (e) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      if (!keyDown) return;
      keyDown = false;
      up && up(null);
    });
    el.addEventListener("click", (e) => e.preventDefault());
  }

  /* ---------- the toy box: slide the glass lid off, and back on ---------- */
  const box = $(".toy-box");
  if (box) {
    const glass = $(".box-glass", box);
    const toys = [...box.querySelectorAll(".fidget")];
    const TRAVEL = 0.92; // slid all the way off, its left edge rests on the box's right end
    let pos = 0; // 0 on, 1 off
    let anim = 0;
    let grab = null;
    const width = () => box.getBoundingClientRect().width * TRAVEL;
    const show = () => { glass.style.transform = `translateX(${(pos * TRAVEL * 100).toFixed(2)}%)`; };
    // under the glass, the toys can be seen but not picked up or tabbed to
    const lock = () => toys.forEach((t) => { t.inert = pos === 0 && !t.classList.contains("is-out"); });
    function rest() {
      const open = pos === 1;
      glass.setAttribute("aria-expanded", String(open));
      glass.setAttribute("aria-label", open ? "slide the glass lid back on" : "slide the glass lid off the toy box");
      lock();
    }
    // a press, or letting go of it: it glides the rest of the way, hissing along the grooves
    function slideTo(to) {
      cancelAnimationFrame(anim);
      const from = pos;
      const dur = 180 + Math.abs(to - from) * 340;
      const t0 = performance.now();
      let last = t0;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const before = pos;
        pos = from + (to - from) * (1 - Math.pow(1 - k, 3));
        show();
        S.glassSlide.set((Math.abs(pos - before) * width()) / Math.max(0.008, (now - last) / 1000));
        last = now;
        if (k < 1) { anim = requestAnimationFrame(step); return; }
        anim = 0;
        pos = to;
        S.glassSlide.end();
        if (Math.abs(to - from) > 0.02) to === 0 ? S.glassShut() : S.glassOff();
        rest();
      };
      anim = requestAnimationFrame(step);
      if (to > 0) toys.forEach((t) => { t.inert = false; });
    }

    glass.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      glass.setPointerCapture(e.pointerId);
      cancelAnimationFrame(anim); anim = 0;
      grab = { x: e.clientX, from: pos, far: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
    });
    glass.addEventListener("pointermove", (e) => {
      if (!grab) return;
      const dx = e.clientX - grab.x;
      if (!grab.far && Math.abs(dx) < 6) return;
      grab.far = true;
      const before = pos;
      pos = Math.max(0, Math.min(1, grab.from + dx / width()));
      show();
      grab.samples.push({ x: e.clientX, t: e.timeStamp });
      if (grab.samples.length > 8) grab.samples.shift();
      const a = grab.samples[0], b = grab.samples[grab.samples.length - 1];
      if (pos !== before) S.glassSlide.set(Math.abs(b.x - a.x) / Math.max(0.016, (b.t - a.t) / 1000));
      if (pos > 0) toys.forEach((t) => { t.inert = false; });
    });
    const letGo = (e) => {
      if (!grab) return;
      const g = grab;
      grab = null;
      S.glassSlide.end();
      if (!g.far) { slideTo(pos < 0.5 ? 1 : 0); return; } // a press: all the way off, or back on
      // flicked: it keeps going that way. let go slowly: it goes to whichever end is nearer
      const now = e ? e.timeStamp : performance.now();
      const recent = g.samples.filter((s) => now - s.t < 100);
      const v = recent.length > 1 ? (recent[recent.length - 1].x - recent[0].x) / Math.max(0.016, (recent[recent.length - 1].t - recent[0].t) / 1000) : 0;
      slideTo(Math.abs(v) > 350 ? (v > 0 ? 1 : 0) : pos > 0.5 ? 1 : 0);
    };
    glass.addEventListener("pointerup", letGo);
    glass.addEventListener("pointercancel", letGo);
    glass.addEventListener("lostpointercapture", () => { if (grab) letGo(null); });
    // the keyboard (enter / space) clicks it; a pointer press is handled above
    glass.addEventListener("click", (e) => { if (e.detail === 0) slideTo(pos < 0.5 ? 1 : 0); });
    // how far it is from the box to the right edge of the screen: the glass's track reaches that far
    const reach = () => box.style.setProperty("--reach", Math.max(0, document.documentElement.clientWidth - box.getBoundingClientRect().right) + "px");
    addEventListener("resize", reach);
    reach();
    rest();
  }

  /* ---------- fidget spinner: flick it, drag it, or tap it ---------- */
  const spinner = $('[data-fidget="spinner"]');
  if (spinner) {
    const rotor = $(".spin-rotor", spinner);
    let angle = 0;
    let vel = 0; // degrees per second
    let raf = 0;
    let last = 0;
    let grab = null;

    const centre = () => {
      const r = spinner.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
    };
    const angleTo = (e, c) => (Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180) / Math.PI;

    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      if (!grab) {
        angle += vel * dt;
        vel *= Math.exp(-0.35 * dt); // air drag
        const f = 40 * dt; // bearing friction
        vel = Math.abs(vel) <= f ? 0 : vel - Math.sign(vel) * f;
      }
      if (grab && t - grab.t > 80) grab.speed = 0; // held still
      rotor.style.rotate = (angle % 360).toFixed(2) + "deg";
      S.spin(grab ? Math.abs(grab.speed) : Math.abs(vel));
      raf = vel !== 0 || grab ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    pressable(spinner, {
      drags: true,
      // the middle is where you hold a spinner: grab it there to move it
      grabAt(e) { const c = centre(); return Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.size * 0.17 ? "carry" : "toy"; },
      tap() { vel += 1100; run(); }, // a tap on the middle: give it a push
      down(e) {
        if (!e) { vel += 900; run(); return; } // keyboard: give it a push
        const c = centre();
        grab = { c, a: angleTo(e, c), t: e.timeStamp, moved: 0, speed: 0, samples: [] };
        vel = 0; // grabbing it stops it
        run();
      },
      move(e) {
        const a = angleTo(e, grab.c);
        let delta = a - grab.a;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        const dt = Math.max(1, e.timeStamp - grab.t) / 1000;
        angle += delta;
        grab.a = a;
        grab.t = e.timeStamp;
        grab.moved += Math.abs(delta);
        grab.speed = delta / dt;
        grab.samples.push({ v: delta / dt, t: e.timeStamp });
      },
      up(e) {
        if (!grab) return;
        const now = e ? e.timeStamp : performance.now();
        const recent = grab.samples.filter((s) => now - s.t < 90);
        let v = recent.length ? recent.reduce((sum, s) => sum + s.v, 0) / recent.length : 0;
        if (grab.moved < 6) v = 1100; // a plain tap
        vel = Math.max(-3200, Math.min(3200, v));
        grab = null;
        run();
      },
    });
  }

  /* ---------- pop-it ball: pop bubbles, swipe across them. pop them all and it does one big pop
     and every bubble springs back up ---------- */
  const popit = $('[data-fidget="popit"]');
  if (popit) {
    // bubble centres as % of the ball drawing
    const BUBBLES = [[50, 50], [77, 50], [63.5, 73.4], [36.5, 73.4], [23, 50], [36.5, 26.6], [63.5, 26.6]];
    const body = $(".popit-body", popit);
    const bubbles = BUBBLES.map(([x, y], i) => {
      const b = document.createElement("span");
      b.className = "bubble";
      b.style.left = x + "%";
      b.style.top = y + "%";
      b.dataset.i = i;
      b.innerHTML =
        '<img class="b-up" src="assets/fidgets/popit-bubble.svg" alt="" draggable="false">' +
        '<img class="b-down" src="assets/fidgets/popit-bubble-popped.svg" alt="" draggable="false">';
      body.appendChild(b);
      return b;
    });
    let resetting = false;
    let touched = new Set();

    const toggle = (b) => {
      if (resetting) return;
      const i = +b.dataset.i;
      const popped = b.classList.toggle("is-popped");
      b.classList.remove("bump");
      void b.offsetWidth; // restart the little bump animation
      b.classList.add("bump");
      popped ? S.pop(i) : S.unpop(i);
      if (bubbles.every((x) => x.classList.contains("is-popped"))) {
        resetting = true;
        setTimeout(() => {
          popit.classList.add("is-bigpop"); // squeezes in, then bursts out
          setTimeout(() => {
            S.bigpop();
            bubbles.forEach((x) => {
              x.classList.remove("is-popped", "bump");
              void x.offsetWidth;
              x.classList.add("bump");
            });
          }, 170);
          setTimeout(() => { popit.classList.remove("is-bigpop"); resetting = false; }, 620);
        }, 300);
      }
    };
    const bubbleAt = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      return el && el.closest && el.closest(".bubble");
    };

    pressable(popit, {
      drags: true,
      grabAt: (e) => (bubbleAt(e) ? "toy" : "carry"), // the rim between the bubbles
      down(e) {
        if (!e) { // keyboard: pop the next one
          toggle(bubbles.find((b) => !b.classList.contains("is-popped")) || bubbles[0]);
          return;
        }
        touched = new Set();
        const b = bubbleAt(e);
        if (b) { touched.add(b); toggle(b); }
      },
      move(e) { // swipe to pop a row
        const b = bubbleAt(e);
        if (b && !touched.has(b)) { touched.add(b); toggle(b); }
      },
    });
  }

  /* ---------- nee doh: it's dough, so it holds its shape. press it and it squashes flat and stays
     that way; press it again and it slowly pushes back round. no springing back, no bounce. it
     still stretches out behind it as you drag it around, then settles into whatever shape it was ---------- */
  const needoh = $('[data-fidget="needoh"]');
  if (needoh) {
    const blob = $(".squish", needoh);
    const FLAT = "scale(1.28, .72)";
    let flat = false;
    const shape = () => (flat ? FLAT : "");
    const settle = (secs) => {
      blob.style.transition = `transform ${secs}s cubic-bezier(.3, .7, .4, 1)`; // eases in, never overshoots
      blob.style.transform = shape();
    };
    pressable(needoh, {
      down() {
        flat = !flat;
        if (flat) {
          blob.style.transition = "transform .2s cubic-bezier(.2, .8, .3, 1)";
          blob.style.transform = FLAT;
          S.squish(0.35);
        } else {
          settle(0.9); // pushing dough back into a ball takes a moment
          S.squelch();
        }
      },
      cancel() { flat = !flat; settle(0.2); }, // it was picked up, not pressed: take the press back
      carry: {
        move(vx, vy) { // stretch along the way it's going, more the faster it goes
          const speed = Math.hypot(vx, vy);
          const s = Math.min(speed / 3000, 0.4);
          const a = (Math.atan2(vy, vx) * 180) / Math.PI;
          blob.style.transition = "transform .1s ease-out";
          blob.style.transform = `rotate(${a.toFixed(1)}deg) scale(${(1 + s).toFixed(3)}, ${(1 - s * 0.55).toFixed(3)}) rotate(${(-a).toFixed(1)}deg) ${shape()}`;
        },
        drop() { settle(0.5); },
      },
    });
  }

  /* ---------- butter slow rise: press it flat, let go, it takes its time coming back ---------- */
  const butter = $('[data-fidget="butter"]');
  if (butter) {
    const pat = $(".squish", butter);
    let breath = null;
    pressable(butter, {
      down() {
        if (breath) breath.stop();
        pat.style.transition = "transform .25s cubic-bezier(.2, .9, .3, 1)";
        pat.style.transform = "scale(1.14, .52)";
        S.press();
      },
      up() {
        pat.style.transition = "transform 4.5s cubic-bezier(.15, .55, .25, 1)";
        pat.style.transform = "";
        breath = S.rise(4.5);
      },
      cancel() { // picked up instead: it puffs back up as you lift it
        pat.style.transition = "transform 1.2s cubic-bezier(.15, .55, .25, 1)";
        pat.style.transform = "";
      },
    });
  }

  /* ---------- tangle: tap a piece and that joint twists ---------- */
  const tangle = $('[data-fidget="tangle"]');
  if (tangle && window.Tangle) {
    const canvas = $("canvas", tangle);
    const loop = window.Tangle(canvas);
    pressable(tangle, {
      down(e) {
        if (!e) { loop.twistAny(); S.twist(); return; } // keyboard: twist one
        const r = canvas.getBoundingClientRect();
        if (loop.twistAt(e.clientX - r.left, e.clientY - r.top)) S.twist();
      },
    });
  }

  /* ---------- clicky keycap ---------- */
  const clicker = $('[data-fidget="clicker"]');
  if (clicker) {
    pressable(clicker, {
      down() { clicker.classList.add("is-down"); S.clack(); },
      up() { clicker.classList.remove("is-down"); S.click(); },
      cancel() { clicker.classList.remove("is-down"); S.click(); },
    });
  }

  // ?demo=fidgets: some bubbles popped and the spinner at an angle, for screenshots
  if (new URLSearchParams(location.search).get("demo") === "fidgets" && popit) {
    popit.querySelectorAll(".bubble").forEach((b, i) => { if (i % 2 === 0) b.classList.add("is-popped"); });
    if (spinner) $(".spin-rotor", spinner).style.rotate = "35deg";
  }
})();
