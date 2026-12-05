// a noise for every click, hover and key on the page. the noises themselves are in js/sound.js.
// things with their own noises (the fidgets, the gallery, draw mode, the toolbar buttons) are
// marked data-sfx="own" and skipped here.
(function () {
  "use strict";

  const S = window.SOUND;
  if (!S) return;

  const CLICKABLE = 'a[href], button, input, label, select, textarea, summary, [role="button"]';
  const own = (el) => el.closest('[data-sfx="own"], .fidget');

  // a link to another page of this site, opened in this tab by a plain click
  function samePageNav(a, e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.target === "_blank" || a.hasAttribute("download")) return false;
    if (a.protocol !== location.protocol || a.host !== location.host) return false;
    const raw = a.getAttribute("href") || "";
    return !raw.startsWith("#") && a.pathname + a.search !== location.pathname + location.search;
  }

  /* ---------- clicks ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t || own(t)) return;
    const el = t.closest(CLICKABLE);

    if (!el) { S.tok(); return; } // anywhere that isn't a button or link
    if (el.matches(".work-arrow")) { S.slide(el.classList.contains("prev") ? -1 : 1); return; }
    if (el.matches("a")) {
      const href = el.getAttribute("href") || "";
      if (el.dataset.link === "resume") S.peel();
      else if (href.startsWith("mailto:")) S.mail();
      else if (el.target === "_blank") S.out();
      else if (href.startsWith("#")) S.tap();
      else S.page();
      // give the page-turn a moment to play before this page goes away
      if (samePageNav(el, e) && !S.isMuted()) {
        e.preventDefault();
        setTimeout(() => { location.href = el.href; }, 140);
      }
      return;
    }
    if (el.matches("input, textarea, select")) return; // typing makes the noise instead
    S.tap();
  });

  /* ---------- typing ---------- */
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (!(t instanceof Element) || !t.matches('input:not([type="checkbox"]):not([type="radio"]), textarea')) return;
    if (e.key.length === 1 || e.key === "Backspace" || e.key === "Delete") S.key();
  });

  /* ---------- hovering and tabbing: a soft tick ---------- */
  let lastEl = null;
  let lastAt = 0;
  function hoverSound(el) {
    if (el === lastEl) return;
    lastEl = el;
    const now = performance.now();
    if (!el || now - lastAt < 40) return;
    lastAt = now;
    el.matches(".work-card") ? S.lift() : S.tick();
  }
  const hoverTarget = (t) => t.closest(".work-card") || t.closest(`${CLICKABLE}, .fidget, .g-photo`);
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
    if (document.body.classList.contains("is-drawing") && e.target.closest("#doodle-pad")) return;
    hoverSound(hoverTarget(e.target));
  });
  document.addEventListener("focusin", (e) => {
    const t = e.target;
    if (t instanceof Element && t.matches(":focus-visible")) hoverSound(hoverTarget(t) || t);
  });
})();
