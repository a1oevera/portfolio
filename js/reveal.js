// fade on scroll: anything with data-reveal fades up into place when it scrolls onto the screen
// and fades back out when it scrolls off the top or bottom, so it happens every time you scroll
// past, in both directions. things that come into view together go one after another. project
// cards fade with their whole row, only as it scrolls up or down the screen: scrolling the row
// sideways never hides them, so the cards past the end of the row are already showing and you
// can see there's more to scroll to. with reduced motion everything just shows (see <head>).
(function () {
  "use strict";

  window.__revealReady = true;
  const root = document.documentElement;
  if (!root.classList.contains("js-reveal") || !("IntersectionObserver" in window)) {
    root.classList.remove("js-reveal");
    return;
  }

  const STAGGER = 60; // ms between things that appear together
  const MAX_DELAY = 300; // so the sixth thing onwards comes in together
  // bands along the top and bottom of the screen: something fades out once it's
  // entirely inside one of them (on its way off the screen)
  const TOP_BAND = 0.08;
  const BOTTOM_BAND = 0.06;

  function hide(el, above) {
    el.classList.toggle("is-above", above); // which way it drifts as it fades
    el.classList.remove("is-in");
  }

  // the project rows are watched instead of their cards (the row runs the full width of the
  // screen, so how much of it is showing only changes as it moves up or down). the cards are too
  // tall to fit in those bands, so they'd only fade once they were already off the screen: they
  // go out when less than CARD_OUT of the row is showing, and back in at CARD_IN. the gap
  // between the two keeps the 12px drift from flickering the cards at the edge
  const CARD_OUT = 0.3;
  const CARD_IN = 0.45;
  const rowCards = new Map(); // row -> its cards
  document.querySelectorAll(".work-row").forEach((row) => {
    const cards = [...row.querySelectorAll(".work-card[data-reveal]")];
    if (cards.length) rowCards.set(row, cards);
  });

  const io = new IntersectionObserver((entries) => {
    const showing = [];
    entries.forEach((en) => {
      const el = en.target;
      const r = en.boundingClientRect;
      const top = en.rootBounds ? en.rootBounds.top : innerHeight * TOP_BAND;
      const bottom = en.rootBounds ? en.rootBounds.bottom : innerHeight * (1 - BOTTOM_BAND);
      const cards = rowCards.get(el);
      if (cards) {
        const shown = en.isIntersecting ? en.intersectionRatio : 0;
        if (shown >= CARD_IN) cards.forEach((c) => { if (!c.classList.contains("is-in")) showing.push(c); });
        else if (shown < CARD_OUT) {
          // leaving through the top drifts up, the bottom drifts down
          const above = (r.top + r.bottom) / 2 < top + (bottom - top) / 2 && r.top < top;
          cards.forEach((c) => { if (c.classList.contains("is-in")) hide(c, above); });
        }
        return;
      }
      if (en.isIntersecting) {
        // in once a tenth of it is showing. a sliver isn't enough, so nothing flickers at the edge
        if (en.intersectionRatio >= 0.1 && !el.classList.contains("is-in")) showing.push(el);
        return;
      }
      // out when it has gone off the top or bottom
      if (r.bottom <= top) hide(el, true);
      else if (r.top >= bottom) hide(el, false);
    });
    showing
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .forEach((el, i) => {
        el.style.setProperty("--reveal-delay", Math.min(i * STAGGER, MAX_DELAY) + "ms");
        el.classList.add("is-in");
      });
  }, {
    rootMargin: `-${TOP_BAND * 100}% 0px -${BOTTOM_BAND * 100}% 0px`,
    threshold: [0, 0.1, 0.2, CARD_OUT, CARD_IN, 0.6],
  });

  document.querySelectorAll("[data-reveal]").forEach((el) => { if (!el.closest(".work-row")) io.observe(el); });
  rowCards.forEach((cards, row) => io.observe(row));
})();
