// the tangle jr: 18 curved pieces joined in a loop, drawn in 3d on a <canvas>. each joint turns,
// and turning one makes the others turn a little so the loop stays closed, like the real one.
// js/fidgets.js decides when to twist it (tap a piece) and handles moving it around.
window.Tangle = (function () {
  "use strict";

  const N = 18;
  const TUBE = 0.47; // tube radius, as a fraction of each piece's curve radius
  // pastel rainbow, three times round. each piece's colour
  const COLOURS = ["#8f8cf5", "#ff8fc0", "#ffd25e", "#6fd3a6", "#7db4ff", "#ffa877"];
  const INK = [29, 29, 58];
  // a closed starting shape: each joint's twist in quarter turns (found by searching for loops
  // that close up and don't run into themselves)
  const START = [3, 3, 0, 2, 3, 3, 1, 0, 1, 2, 0, 3, 0, 1, 1, 3, 0, 2];
  const SAMPLES = 12; // lines per piece

  /* ---------- little vector helpers ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.sqrt(dot(a, a));
  const norm = (a) => mul(a, 1 / (len(a) || 1));
  const rotate = (v, axis, ang) => { // rodrigues
    const c = Math.cos(ang), s = Math.sin(ang);
    return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c)));
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const css = (c, a = 1) => `rgba(${c.map((x) => Math.round(x)).join(",")},${a})`;

  const T0 = [1, 0, 0];
  const N0 = [0, 1, 0];
  const B0 = cross(T0, N0);

  // walk round the loop: where each piece starts and which way it's facing
  function walk(phi) {
    const P = [], Ts = [], Ns = [], axes = [], at = [];
    let p = [0, 0, 0], T = T0, Nn = N0;
    for (let i = 0; i < N; i++) {
      P.push(p); Ts.push(T); Ns.push(Nn);
      const c = add(p, Nn);
      p = add(c, T); // a quarter turn
      const T2 = Nn;
      let N2 = mul(T, -1);
      N2 = rotate(N2, T2, phi[i]); // the joint
      T = T2; Nn = N2;
      axes.push(T2); at.push(p);
    }
    return { P, Ts, Ns, axes, at, end: { p, T, N: Nn, B: cross(T, Nn) } };
  }

  // how far the loop is from closing: the gap, and the twist between the two ends
  function gap(w) {
    const e = w.end;
    const rot = mul(add(add(cross(T0, e.T), cross(N0, e.N)), cross(B0, e.B)), 0.5);
    return [...e.p, ...rot];
  }

  // solve a small linear system (6x6) in place
  function solve(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let m = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
      [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
      const d = A[i][i] || 1e-12;
      for (let r = i + 1; r < n; r++) {
        const f = A[r][i] / d;
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
      x[i] = s / (A[i][i] || 1e-12);
    }
    return x;
  }

  // nudge the joints so the loop closes again, changing them as little as possible.
  // weights: how willing each joint is to move (a joint you're twisting won't)
  function close(phi, weights, rounds) {
    let w = walk(phi);
    for (let k = 0; k < rounds; k++) {
      const F = gap(w);
      if (Math.hypot(...F) < 1e-7) break;
      const J = []; // 6 x N
      for (let j = 0; j < N; j++) {
        const a = w.axes[j];
        J.push([...cross(a, sub(w.end.p, w.at[j])), ...a]);
      }
      const A = [...Array(6)].map((_, r) => [...Array(6)].map((__, c) => {
        let s = r === c ? 1e-4 : 0;
        for (let j = 0; j < N; j++) s += J[j][r] * weights[j] * J[j][c];
        return s;
      }));
      const y = solve(A, F.slice());
      for (let j = 0; j < N; j++) {
        let d = 0;
        for (let r = 0; r < 6; r++) d += J[j][r] * y[r];
        phi[j] -= weights[j] * d;
      }
      w = walk(phi);
    }
    return w;
  }

  return function make(canvas, start = START) {
    const ctx = canvas.getContext("2d");
    const phi = start.map((k) => (k * Math.PI) / 2);
    const colours = [...Array(N)].map((_, i) => hex(COLOURS[i % COLOURS.length]));
    let shape = close(phi, phi.map(() => 1), 8);
    let view = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; // rows: screen x, screen y, towards you
    let scale = 0;
    let twists = []; // twists in progress
    let raf = 0;
    let last = 0;
    let drawn = []; // what was drawn where, front last, for working out which piece you touched
    let W = 0, H = 0, dpr = 1;

    function points() {
      const pts = [];
      for (let i = 0; i < N; i++) {
        const c = add(shape.P[i], shape.Ns[i]);
        const row = [];
        for (let s = 0; s <= SAMPLES; s++) {
          const t = (s / SAMPLES) * (Math.PI / 2);
          row.push(add(sub(c, mul(shape.Ns[i], Math.cos(t))), mul(shape.Ts[i], Math.sin(t))));
        }
        pts.push(row);
      }
      return pts;
    }

    // turn the whole thing (slowly) so it faces you, a little from above
    const FACE = norm([0, 0.38, 1]);
    function orient(pts, amount) {
      const all = pts.flat();
      const c = mul(all.reduce(add, [0, 0, 0]), 1 / all.length);
      // the flattest direction through the points (power iteration on trace*I - covariance)
      const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      all.forEach((p) => { const d = sub(p, c); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) C[r][k] += d[r] * d[k]; });
      const tr = C[0][0] + C[1][1] + C[2][2];
      let n = orient.n || [0, 0, 1];
      for (let k = 0; k < 24; k++) {
        n = norm([0, 1, 2].map((r) => tr * n[r] - dot(C[r], n)));
      }
      orient.n = n;
      let m = view.map((row) => dot(row, n)); // that direction, on screen
      if (dot(m, FACE) < 0) m = mul(m, -1);
      const axis = cross(m, FACE);
      const s = len(axis);
      if (s > 1e-5) {
        const ang = Math.asin(Math.min(1, s)) * amount;
        const a = mul(axis, 1 / s);
        // rotate the view by that, in screen space: R * view
        const R = [rotate([1, 0, 0], a, ang), rotate([0, 1, 0], a, ang), rotate([0, 0, 1], a, ang)]; // columns
        view = [0, 1, 2].map((r) => [0, 1, 2].map((k) => R[0][r] * view[0][k] + R[1][r] * view[1][k] + R[2][r] * view[2][k]));
      }
      return { c, settled: s < 0.002 };
    }

    // each piece is drawn as a shaded tube with round ends, furthest first. where one piece meets
    // the next, the nearer one's end shows as the seam of the joint
    function draw(pts, c) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const v = pts.map((row) => row.map((p) => { const d = sub(p, c); return view.map((r) => dot(r, d)); }));
      let reach = 0, zmin = Infinity, zmax = -Infinity;
      v.flat().forEach((q) => { reach = Math.max(reach, Math.hypot(q[0], q[1])); zmin = Math.min(zmin, q[2]); zmax = Math.max(zmax, q[2]); });
      const want = (Math.min(W, H) / 2 - 2) / (reach + TUBE);
      scale = scale ? scale + (want - scale) * 0.15 : want;
      const s = Math.min(scale, want);
      const w = TUBE * 2 * s;
      const scr = v.map((row) => row.map((q) => [W / 2 + q[0] * s, H / 2 - q[1] * s, q[2]]));
      const LT = [-0.6, -0.8]; // towards the light, on screen (up and a bit left)

      const items = [];
      for (let i = 0; i < N; i++) {
        const row = scr[i];
        const info = row.map((q, k) => {
          const a = v[i][Math.max(0, k - 1)], b = v[i][Math.min(SAMPLES, k + 1)];
          const d = sub(b, a);
          const at = Math.abs(d[2]) / (len(d) || 1); // 1 when this bit points straight at you
          let tx = d[0], ty = -d[1];
          const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
          let nx = -ty, ny = tx;
          const f = nx * LT[0] + ny * LT[1];
          if (f < 0) { nx = -nx; ny = -ny; } // the side facing the light
          const k2 = Math.min(1, Math.abs(f) * 2.5) * (1 - at); // centred when the light runs along it
          return { at, lx: nx * k2 + LT[0] * (1 - k2), ly: ny * k2 + LT[1] * (1 - k2) };
        });
        const idx = row.map((_, j) => j);
        const z = row.reduce((sum, q) => sum + q[2], 0) / row.length;
        items.push({ i, idx, z, row, info });
      }
      items.sort((a, b) => a.z - b.z);

      const path = (it, off) => {
        ctx.beginPath();
        const { idx, row, info } = it;
        idx.forEach((j, n) => {
          const x = row[j][0] + info[j].lx * off, y = row[j][1] + info[j].ly * off;
          n ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
      };
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const white = [255, 255, 255];
      items.forEach((it) => {
        const depth = zmax > zmin ? (it.z - zmin) / (zmax - zmin) : 1;
        const base = mix(colours[it.i], [0, 0, 0], 0.18 * (1 - depth));
        const edge = mix(base, INK, 0.6);
        path(it, 0); ctx.lineWidth = w; ctx.strokeStyle = css(edge); ctx.stroke();
        ctx.lineWidth = w * 0.8; ctx.strokeStyle = css(base); ctx.stroke();
        path(it, w * 0.2); ctx.lineWidth = w * 0.34; ctx.strokeStyle = css(mix(base, INK, 0.28), 0.45); ctx.stroke();
        path(it, -w * 0.15); ctx.lineWidth = w * 0.3; ctx.strokeStyle = css(mix(base, white, 0.45)); ctx.stroke();
        path(it, -w * 0.2); ctx.lineWidth = w * 0.09; ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.stroke();
      });
      drawn = items.map((it) => ({ i: it.i, pts: it.row, w }));
    }

    function frame(t) {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      const weights = phi.map(() => 1);
      twists = twists.filter((tw) => {
        const u = Math.min(1, (t - tw.t0) / tw.dur);
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        phi[tw.j] = tw.from + (tw.to - tw.from) * e;
        weights[tw.j] = 1e-4;
        return u < 1;
      });
      shape = close(phi, weights, 6);
      const pts = points();
      const o = orient(pts, 1 - Math.exp(-dt * 5));
      draw(pts, o.c);
      const open = Math.hypot(...gap(shape)) > 1e-5;
      raf = twists.length || open || !o.settled ? requestAnimationFrame(frame) : 0;
    }
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(3, window.devicePixelRatio || 1);
      W = r.width || 150; H = r.height || 150;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const pts = points();
      draw(pts, orient(pts, 0).c);
    }

    function twist(j, dir) {
      const busy = twists.find((tw) => tw.j === j);
      const from = busy ? busy.to : phi[j];
      twists = twists.filter((tw) => tw !== busy);
      twists.push({ j, from: phi[j], to: from + dir * (Math.PI / 2), t0: performance.now(), dur: 260 });
      run();
    }

    // which piece is at (x, y) on the canvas (css pixels), and how far along it
    function pieceAt(x, y) {
      let best = null, bestD = Infinity;
      for (let n = drawn.length - 1; n >= 0; n--) {
        const it = drawn[n];
        for (let m = 0; m < it.pts.length - 1; m++) {
          const a = it.pts[m], b = it.pts[m + 1];
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
          const d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy);
          if (d < it.w / 2) return { i: it.i, m }; // the front-most one under the finger
          if (d < bestD) { bestD = d; best = { i: it.i, m }; }
        }
      }
      return best;
    }

    // start: face the viewer straight away
    resize();
    for (let k = 0; k < 6; k++) orient(points(), 1);
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

    return {
      // twist the joint nearest where you touched. returns false if nothing's there
      twistAt(x, y) {
        const it = pieceAt(x, y);
        if (!it) return false;
        const j = it.m < SAMPLES / 2 ? (it.i + N - 1) % N : it.i; // the joint at that end of the piece
        twist(j, Math.random() < 0.5 ? 1 : -1);
        return true;
      },
      twistAny() { twist(Math.floor(Math.random() * N), Math.random() < 0.5 ? 1 : -1); },
      _gap: () => Math.hypot(...gap(shape)), // for testing: how far the loop is from closed
    };
  };
})();
