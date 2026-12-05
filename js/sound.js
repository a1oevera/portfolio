// every noise on the site, made with the web audio api (no sound files): the fidgets, the
// clicks and hovers (js/sfx.js picks which), the gallery, and draw mode.
// the audio only starts after someone clicks something, so nothing plays on page load.
window.SOUND = (function () {
  "use strict";

  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let out = null;
  let noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem("sound") === "off"; } catch (e) { /* storage blocked */ }

  function audio() {
    if (muted || !AC) return null;
    if (!ctx) {
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = 0.5;
      const comp = ctx.createDynamicsCompressor(); // keeps overlapping pops from clipping
      out.connect(comp);
      comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // for hovers: only once a click has already started the audio (browsers block it before that)
  function live() {
    return !muted && ctx && ctx.state === "running" ? ctx : null;
  }

  function noise(c) {
    const s = c.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    return s;
  }

  function envelope(c, t, attack, peak, decay) {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }

  // a pitched blip that slides from f0 to f1
  function tone(c, type, f0, f1, t, attack, peak, decay) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
    const g = envelope(c, t, attack, peak, decay);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + attack + decay + 0.02);
  }

  // a filtered noise burst (clicks, squishes, air)
  function burst(c, type, f0, f1, q, t, attack, peak, decay) {
    const s = noise(c);
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
    const g = envelope(c, t, attack, peak, decay);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + attack + decay + 0.05);
    return { src: s, filter: f, gain: g };
  }

  // wobble a filter's frequency quickly, which makes noise sound wet and squelchy
  function wobble(c, filter, rate, depth, t, dur) {
    const lfo = c.createOscillator();
    lfo.frequency.value = rate;
    const g = c.createGain();
    g.gain.value = depth;
    lfo.connect(g);
    g.connect(filter.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.05);
  }

  /* ---------- the spinner's whir (continuous, follows the speed) ---------- */
  let whir = null;
  function spin(speed) { // degrees per second
    if (!whir) {
      if (speed < 30) return;
      const c = audio();
      if (!c) return;
      const hum = c.createOscillator();
      hum.type = "triangle";
      const hiss = noise(c);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 0.8;
      const hissVol = c.createGain();
      hissVol.gain.value = 0.35;
      const pulse = c.createGain(); // pulses once per arm going past
      pulse.gain.value = 0.6;
      const lfo = c.createOscillator();
      const lfoDepth = c.createGain();
      lfoDepth.gain.value = 0.4;
      const vol = c.createGain();
      vol.gain.value = 0;
      hum.connect(pulse);
      hiss.connect(bp); bp.connect(hissVol); hissVol.connect(pulse);
      lfo.connect(lfoDepth); lfoDepth.connect(pulse.gain);
      pulse.connect(vol); vol.connect(out);
      hum.start(); hiss.start(); lfo.start();
      whir = { c, hum, hiss, lfo, bp, vol, stopAt: 0 };
    }
    const { c, hum, lfo, bp, vol } = whir;
    const t = c.currentTime;
    hum.frequency.setTargetAtTime(70 + speed * 0.11, t, 0.05);
    lfo.frequency.setTargetAtTime(Math.max(0.5, (speed / 360) * 3), t, 0.05);
    bp.frequency.setTargetAtTime(1200 + speed * 0.8, t, 0.05);
    vol.gain.setTargetAtTime(Math.min(1, speed / 2200) * 0.16, t, 0.08);
    if (speed < 30) {
      const w = whir;
      whir = null;
      w.vol.gain.setTargetAtTime(0, t, 0.06);
      [w.hum, w.hiss, w.lfo].forEach((n) => n.stop(t + 0.4));
    }
  }

  /* ---------- noises that follow how fast something moves ----------
     a marker on paper, the eraser, the gallery being dragged. call set(speed) on every move
     (pixels per second): it goes quiet by itself when the moving stops, and end() lets it go */
  const VOICES = {
    rub: { type: "bandpass", f: 700, fPer: 0.35, q: 1.1, max: 0.32, per: 1 / 1200 },
    drag: { type: "lowpass", f: 420, fPer: 0.4, q: 0.8, max: 0.16, per: 1 / 2200 },
    glass: { type: "bandpass", f: 2200, fPer: 0.6, q: 0.9, max: 0.12, per: 1 / 1400 }, // glass running in wooden grooves
  };
  function voice(name) {
    const cfg = VOICES[name];
    let v = null;
    return {
      set(speed) {
        if (!v) {
          if (speed < 20) return;
          const c = audio();
          if (!c) return;
          const s = noise(c);
          const f = c.createBiquadFilter();
          f.type = cfg.type;
          f.Q.value = cfg.q;
          const g = c.createGain();
          g.gain.value = 0;
          s.connect(f); f.connect(g); g.connect(out);
          s.start();
          v = { c, s, f, g };
        }
        const t = v.c.currentTime;
        v.f.frequency.setTargetAtTime(cfg.f + Math.min(speed, 3000) * cfg.fPer, t, 0.03);
        v.g.gain.cancelScheduledValues(t);
        v.g.gain.setTargetAtTime(Math.min(1, speed * cfg.per) * cfg.max, t, 0.02);
        v.g.gain.setTargetAtTime(0, t + 0.07, 0.05); // fades if no more moves come in
      },
      end() {
        if (!v) return;
        const w = v;
        v = null;
        const t = w.c.currentTime;
        w.g.gain.cancelScheduledValues(t);
        w.g.gain.setTargetAtTime(0, t, 0.04);
        w.s.stop(t + 0.3);
      },
    };
  }

  // the pen in draw mode: a ballpoint on paper. a thin, light scratch from the ball, a grainy
  // unevenness as it rolls (faster when you draw faster), and a faint knock of the paper underneath
  function ballpoint() {
    let v = null;
    return {
      set(speed) {
        if (!v) {
          if (speed < 20) return;
          const c = audio();
          if (!c) return;
          const src = noise(c);
          const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1800;
          const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.6;
          const scratch = c.createGain(); scratch.gain.value = 0.6;
          const body = c.createBiquadFilter(); body.type = "bandpass"; body.frequency.value = 420; body.Q.value = 0.9;
          const bodyVol = c.createGain(); bodyVol.gain.value = 0.25;
          // the roll: slow random wobble on the scratch's loudness
          const grain = noise(c);
          const grainLp = c.createBiquadFilter(); grainLp.type = "lowpass"; grainLp.Q.value = 0.7;
          const grainDepth = c.createGain(); grainDepth.gain.value = 0.9;
          const vol = c.createGain(); vol.gain.value = 0;
          src.connect(hp); hp.connect(bp); bp.connect(scratch); scratch.connect(vol);
          src.connect(body); body.connect(bodyVol); bodyVol.connect(vol);
          grain.connect(grainLp); grainLp.connect(grainDepth); grainDepth.connect(scratch.gain);
          vol.connect(out);
          src.start(); grain.start(0, Math.random() * 0.5);
          v = { c, src, grain, bp, grainLp, vol };
        }
        const t = v.c.currentTime;
        const s = Math.min(speed, 2500);
        v.bp.frequency.setTargetAtTime(3000 + s * 0.7, t, 0.03);
        v.grainLp.frequency.setTargetAtTime(30 + s * 0.04, t, 0.05);
        v.vol.gain.cancelScheduledValues(t);
        v.vol.gain.setTargetAtTime(Math.min(1, speed / 1300) * 0.2, t, 0.02);
        v.vol.gain.setTargetAtTime(0, t + 0.07, 0.04); // fades if no more moves come in
      },
      end() {
        if (!v) return;
        const w = v;
        v = null;
        const t = w.c.currentTime;
        w.vol.gain.cancelScheduledValues(t);
        w.vol.gain.setTargetAtTime(0, t, 0.03);
        w.src.stop(t + 0.3); w.grain.stop(t + 0.3);
      },
    };
  }

  const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2]; // so a row of buttons plays a little tune

  return {
    isMuted: () => muted,
    setMuted(m) {
      muted = m;
      try { localStorage.setItem("sound", m ? "off" : "on"); } catch (e) { /* storage blocked */ }
      if (ctx) (m ? ctx.suspend() : ctx.resume());
    },

    pop(i = 0) { // bubble popping in
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const k = 1 + ((i * 7) % 5) * 0.07;
      tone(c, "sine", 760 * k, 170 * k, t, 0.003, 0.55, 0.08);
      burst(c, "bandpass", 2600 * k, 2600 * k, 1.2, t, 0.001, 0.25, 0.03);
    },
    unpop(i = 0) { // bubble pushed back out (lower, softer)
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const k = 1 + ((i * 7) % 5) * 0.05;
      tone(c, "sine", 380 * k, 130 * k, t, 0.004, 0.35, 0.07);
      burst(c, "bandpass", 1300, 1300, 1, t, 0.001, 0.15, 0.03);
    },
    bigpop() { // every bubble on the pop-it springing back up at once: one big deep pop
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      tone(c, "sine", 420, 70, t, 0.004, 0.75, 0.2);
      tone(c, "triangle", 900, 160, t, 0.002, 0.25, 0.09);
      burst(c, "lowpass", 2400, 500, 0.9, t, 0.001, 0.45, 0.08);
      for (let i = 0; i < 7; i++) { // the bubbles, all at nearly the same moment
        const k = 1 + ((i * 7) % 5) * 0.05;
        tone(c, "sine", 520 * k, 150 * k, t + 0.012 + i * 0.008, 0.003, 0.12, 0.06);
      }
    },
    squish(dur = 0.35) { // squeezing a nee doh
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const b = burst(c, "bandpass", 950, 220, 4, t, 0.02, 0.45, dur);
      wobble(c, b.filter, 22, 260, t, dur);
      tone(c, "sine", 150, 70, t, 0.01, 0.25, dur * 0.8);
    },
    squelch() { // letting go of a nee doh
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const b = burst(c, "bandpass", 300, 1500, 5, t, 0.01, 0.35, 0.2);
      wobble(c, b.filter, 30, 180, t, 0.2);
    },
    press() { // soft press into the butter
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const b = burst(c, "lowpass", 1400, 300, 1.5, t, 0.03, 0.3, 0.3);
      wobble(c, b.filter, 14, 200, t, 0.3);
    },
    rise(dur = 4) { // a slow airy breath while the butter rises. returns a stop()
      const c = audio(); if (!c) return { stop() {} };
      const t = c.currentTime;
      const s = noise(c);
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 2;
      f.frequency.setValueAtTime(180, t);
      f.frequency.exponentialRampToValueAtTime(1000, t + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out);
      s.start(t);
      s.stop(t + dur + 0.05);
      return {
        stop() {
          const now = c.currentTime;
          g.gain.cancelScheduledValues(now);
          g.gain.setTargetAtTime(0.0001, now, 0.04);
          s.stop(now + 0.2);
        },
      };
    },
    clack() { // keycap going down
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 1900, 1900, 1.5, t, 0.001, 0.55, 0.025);
      tone(c, "triangle", 440, 160, t, 0.002, 0.3, 0.05);
    },
    click() { // keycap coming back up, and the toolbar buttons
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "highpass", 3600, 3600, 0.7, t, 0.001, 0.4, 0.012);
      tone(c, "square", 2600, 2600, t, 0.001, 0.05, 0.015);
    },
    twist() { // a tangle joint turning: a quick run of plastic clicks
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const n = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        const at = t + i * (0.045 + Math.random() * 0.02);
        const f = 2300 + Math.random() * 900;
        burst(c, "bandpass", f, f, 2.2, at, 0.001, 0.32 - i * 0.04, 0.016);
        tone(c, "triangle", 900 + Math.random() * 200, 500, at, 0.001, 0.07, 0.025);
      }
    },
    pickup() { // picking a fidget up off the page
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 500, 1400, 0.9, t, 0.01, 0.14, 0.07);
      tone(c, "sine", 260, 420, t, 0.004, 0.08, 0.06);
    },
    drop(hard = 0.5) { // setting it back down: a soft thud, louder the faster it was going
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const v = 0.12 + Math.min(1, hard) * 0.28;
      tone(c, "sine", 150, 60, t, 0.003, v, 0.1);
      burst(c, "lowpass", 1100, 400, 0.8, t, 0.001, v * 0.6, 0.05);
    },
    glassShut() { // the glass lid slides home against the end of its grooves: a wooden tap and a bright ring
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      tone(c, "triangle", 420, 330, t, 0.002, 0.16, 0.06);
      burst(c, "bandpass", 1600, 900, 1.4, t, 0.001, 0.1, 0.03);
      tone(c, "sine", 2350, 2330, t, 0.002, 0.05, 0.35);
      tone(c, "sine", 3720, 3700, t, 0.002, 0.03, 0.22);
    },
    glassOff() { // slid all the way off: it comes to rest on the end of the box
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      tone(c, "triangle", 360, 300, t, 0.002, 0.08, 0.05);
      tone(c, "sine", 2600, 2580, t, 0.002, 0.025, 0.2);
    },
    glassTap(hard = 0.5) { // a toy set down on the glass
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const v = 0.05 + Math.min(1, hard) * 0.1;
      tone(c, "sine", 2900, 2860, t, 0.001, v, 0.16);
      tone(c, "sine", 4300, 4250, t, 0.001, v * 0.6, 0.1);
      burst(c, "highpass", 3000, 3000, 0.9, t, 0.001, v * 0.5, 0.015);
    },
    stow() { // put back in the toy box: a hollow wooden knock, then it settles
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      tone(c, "triangle", 330, 250, t, 0.002, 0.22, 0.12);
      tone(c, "sine", 780, 690, t, 0.001, 0.07, 0.05);
      burst(c, "bandpass", 900, 500, 1.2, t, 0.001, 0.16, 0.04);
      tone(c, "triangle", 290, 240, t + 0.08, 0.002, 0.09, 0.08);
    },
    spin,

    /* ---------- clicks and hovers (js/sfx.js decides which one plays) ---------- */
    tick() { // hovering or tabbing onto something you can click
      const c = live(); if (!c) return;
      const t = c.currentTime;
      tone(c, "sine", 2300 + Math.random() * 400, 1900, t, 0.001, 0.045, 0.03);
    },
    lift() { // hovering a card, which lifts up
      const c = live(); if (!c) return;
      const t = c.currentTime;
      tone(c, "sine", 520, 820, t, 0.012, 0.07, 0.1);
    },
    tap(i = 0) { // buttons. i steps up a scale, so neighbouring buttons sound different
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const k = SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length];
      tone(c, "sine", 880 * k, 640 * k, t, 0.002, 0.24, 0.06);
      burst(c, "highpass", 3000, 3000, 0.7, t, 0.001, 0.12, 0.01);
    },
    tok() { // a click anywhere else: a soft wooden tok
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      tone(c, "sine", 320 + Math.random() * 50, 230, t, 0.002, 0.2, 0.06);
      burst(c, "bandpass", 1200, 1200, 2, t, 0.001, 0.08, 0.015);
    },
    page() { // opening a page on this site: a page turning
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 700, 3800, 1.2, t, 0.02, 0.32, 0.15);
      tone(c, "sine", 520, 880, t + 0.04, 0.005, 0.12, 0.1);
    },
    out() { // a link that opens in a new tab: boop-bip
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      tone(c, "triangle", 660, 660, t, 0.004, 0.2, 0.07);
      tone(c, "triangle", 990, 990, t + 0.07, 0.004, 0.2, 0.1);
    },
    mail() { // the email link: a paper plane taking off, then a ding
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 400, 3200, 1.5, t, 0.05, 0.26, 0.22);
      tone(c, "sine", 1320, 1320, t + 0.2, 0.004, 0.16, 0.3);
    },
    peel() { // the resume sticker peeling up
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const b = burst(c, "bandpass", 1500, 5200, 3, t, 0.01, 0.3, 0.17);
      wobble(c, b.filter, 70, 700, t, 0.17);
    },
    flick(dark) { // the dark mode switch: a light switch, lower going dark
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 2600, 2600, 2, t, 0.001, 0.5, 0.012);
      tone(c, "triangle", dark ? 190 : 300, dark ? 90 : 170, t, 0.002, 0.28, 0.08);
      burst(c, "bandpass", 3400, 3400, 2, t + 0.035, 0.001, 0.22, 0.01);
    },
    chime() { // sound switched on
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      [660, 880, 1320].forEach((f, i) => tone(c, "sine", f, f, t + i * 0.08, 0.005, 0.16, 0.22));
    },
    slide(dir = 1) { // the card rows moving along
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", dir > 0 ? 600 : 1900, dir > 0 ? 1900 : 600, 0.8, t, 0.04, 0.2, 0.2);
    },

    /* ---------- the gallery ---------- */
    grab() { // picking the photos up to drag them
      const c = audio(); if (!c) return;
      burst(c, "lowpass", 900, 300, 1, c.currentTime, 0.01, 0.22, 0.08);
    },
    shutter() { // opening a photo: a camera shutter
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 3000, 3000, 1, t, 0.001, 0.45, 0.02);
      tone(c, "sine", 150, 90, t, 0.002, 0.2, 0.05);
      burst(c, "bandpass", 1800, 1800, 1, t + 0.07, 0.001, 0.35, 0.03);
    },
    flip() { // the next photo
      const c = audio(); if (!c) return;
      burst(c, "bandpass", 1200, 3200, 1.2, c.currentTime, 0.01, 0.24, 0.09);
    },
    shut() { // closing the photo
      const c = audio(); if (!c) return;
      burst(c, "bandpass", 2400, 500, 0.9, c.currentTime, 0.02, 0.22, 0.15);
    },

    /* ---------- draw mode ---------- */
    cap(on) { // the marker: cap pops off going in, clicks back on going out
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      if (on) tone(c, "sine", 300, 950, t, 0.004, 0.35, 0.05);
      else { burst(c, "highpass", 3000, 3000, 0.7, t, 0.001, 0.35, 0.012); tone(c, "sine", 750, 480, t, 0.002, 0.2, 0.05); }
    },
    key() { // typing
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 1700 + Math.random() * 1000, 1700, 3, t, 0.001, 0.3, 0.018);
      tone(c, "triangle", 300 + Math.random() * 60, 200, t, 0.002, 0.08, 0.03);
    },
    stamp() { // putting your words on the page
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      tone(c, "sine", 170, 70, t, 0.003, 0.4, 0.12);
      burst(c, "lowpass", 900, 900, 0.8, t, 0.001, 0.25, 0.05);
    },
    undo() { // a little rewind
      const c = audio(); if (!c) return;
      tone(c, "sine", 760, 360, c.currentTime, 0.004, 0.2, 0.12);
    },
    crumple() { // clearing the page: scrunching up paper
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      for (let i = 0; i < 9; i++) {
        const f = 900 + Math.random() * 3200;
        burst(c, "bandpass", f, f, 1.5, t + i * 0.035 + Math.random() * 0.02, 0.002, 0.18 + Math.random() * 0.12, 0.03);
      }
    },
    penDown() { // the ballpoint touching the paper
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      burst(c, "bandpass", 3200, 2400, 2, t, 0.001, 0.16, 0.012);
      tone(c, "sine", 700, 380, t, 0.001, 0.05, 0.02);
    },
    scribble: ballpoint(),
    rub: voice("rub"),
    drag: voice("drag"),
    glassSlide: voice("glass"), // the toy box's glass lid running in its grooves
  };
})();
