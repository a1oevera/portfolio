// the video previews (the scrolling website recordings) sit still on their first frame and only
// play while you hover them, or tab to them. they go back to the top when you move away.
// phones and tablets can't hover, so there a video plays while it's on the screen instead.
// load this after main.js / project.js, which make the videos.
(function () {
  "use strict";

  const videos = [...document.querySelectorAll("video[data-hover-play]")];
  if (!videos.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const play = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  const stop = (v) => { v.pause(); v.currentTime = 0; };
  // hovering anywhere on the card counts, not just the picture
  const area = (v) => v.closest(".work-card, .pp-shot, .pp-hero") || v;

  if (matchMedia("(hover: hover)").matches) {
    videos.forEach((v) => {
      const el = area(v);
      el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") play(v); });
      el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !el.contains(document.activeElement)) stop(v); });
      el.addEventListener("focusin", () => play(v));
      el.addEventListener("focusout", (e) => { if (!el.contains(e.relatedTarget) && !el.matches(":hover")) stop(v); });
    });
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => (en.intersectionRatio >= 0.6 ? play(en.target) : en.target.pause()));
  }, { threshold: [0, 0.6] });
  videos.forEach((v) => io.observe(v));
})();
