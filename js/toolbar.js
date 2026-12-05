// dark mode and sound buttons (top right). the theme is first set by the small script in <head>.
(function () {
  "use strict";

  const root = document.documentElement;
  const S = window.SOUND;

  /* ---------- dark mode ---------- */
  const themeBtn = document.getElementById("theme-toggle");
  const meta = document.querySelector('meta[name="theme-color"]');
  const saved = () => { try { return localStorage.getItem("theme"); } catch (e) { return null; } };

  function applyTheme(t, remember) {
    root.dataset.theme = t;
    const label = t === "dark" ? "switch to light mode" : "switch to dark mode";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.title = label;
    if (meta) meta.content = t === "dark" ? "#121214" : "#ffffff";
    if (remember) { try { localStorage.setItem("theme", t); } catch (e) { /* storage blocked */ } }
  }
  applyTheme(root.dataset.theme === "dark" ? "dark" : "light", false);

  themeBtn.addEventListener("click", () => {
    applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    S && S.flick(root.dataset.theme === "dark");
  });

  // follow the system setting until the visitor picks one
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!saved()) applyTheme(e.matches ? "dark" : "light", false);
  });

  /* ---------- sound ---------- */
  const soundBtn = document.getElementById("sound-toggle");
  if (!soundBtn || !S) return;
  function syncSound() {
    const on = !S.isMuted();
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.title = on ? "sound is on" : "sound is off";
  }
  soundBtn.addEventListener("click", () => {
    S.setMuted(!S.isMuted());
    syncSound();
    S.chime(); // silent when muted
  });
  syncSound();
})();
