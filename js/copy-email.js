// email links copy the address instead of opening a mail app (which does nothing for anyone
// without one set up), and a little "copied" sticker pops up. the address is SITE.links.email.
// load this after main.js / project.js, which fill in the links.
(function () {
  "use strict";

  const mailto = (window.SITE && window.SITE.links && window.SITE.links.email) || "";
  const address = mailto.replace(/^mailto:/, "");
  if (!address || address === "#") return;

  // read out "copied" for screen readers too
  const live = document.createElement("p");
  live.className = "sr-only";
  live.setAttribute("aria-live", "polite");
  document.body.appendChild(live);

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    // the old way, for pages opened straight from a file
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error("copy failed"));
  }

  let note = null;
  let timer = 0;
  function showCopied(link) {
    if (!note) {
      note = document.createElement("span");
      note.className = "copied-note";
      note.setAttribute("aria-hidden", "true");
      document.body.appendChild(note);
    }
    note.textContent = `copied ${address}`;
    note.classList.remove("is-on");
    // beside a text link, below an icon, and above it when that's off the bottom of the screen
    // (so it never covers the line of text next to it)
    const rects = link.getClientRects();
    const r = rects[rects.length - 1] || link.getBoundingClientRect(); // the last line, if it wraps
    const w = note.offsetWidth;
    const h = note.offsetHeight;
    const page = document.documentElement.clientWidth;
    let x;
    let y;
    if (link.textContent.trim() && r.right + 14 + w < page - 8) {
      x = r.right + 14;
      y = r.top + r.height / 2 - h / 2;
    } else {
      x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), page - w - 8);
      y = r.bottom + 10 + h < innerHeight - 8 ? r.bottom + 10 : r.top - h - 10;
    }
    note.style.left = `${x + scrollX}px`;
    note.style.top = `${y + scrollY}px`;
    void note.offsetWidth; // restart the pop if it's clicked again
    note.classList.add("is-on");
    live.textContent = `copied ${address}`;
    clearTimeout(timer);
    timer = setTimeout(() => { note.classList.remove("is-on"); live.textContent = ""; }, 1600);
  }

  document.querySelectorAll('a[data-link="email"]').forEach((a) => {
    const label = a.textContent.trim();
    a.title = `copy my email (${address})`;
    a.setAttribute("aria-label", label ? `${label}: copy my email, ${address}` : `copy my email, ${address}`);
    a.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      // if copying is blocked, fall back to opening the mail app
      copy(address).then(() => showCopied(a), () => { location.href = mailto; });
    });
  });
})();
