// the "listening to" line under "currently". it asks for the song you're playing right now, or the
// last one you played, and links it to spotify. set it up in js/data.js (SITE.music). where it asks:
//   1. nowPlayingUrl: my spotify worker (worker/now-playing.js), live to the minute
//   2. if that's not set or doesn't answer: listenbrainz (listenbrainzUser), or last.fm without one.
//      listenbrainz only hears from spotify every hour or two, and never knows what's playing right now
// until one is set up it shows a TODO. if neither can be reached it shows SITE.music.fallback, or else just
// "listening on spotify" and the spotify icon, and keeps checking so the song comes back on its own.
(function () {
  "use strict";

  const el = document.getElementById("now-playing");
  if (!el) return;
  const cfg = (window.SITE && window.SITE.music) || {};
  const isTodo = (s) => !s || /^TODO/.test(String(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const useWorker = !isTodo(cfg.nowPlayingUrl);
  const useListenBrainz = !isTodo(cfg.listenbrainzUser);
  const useLastfm = !isTodo(cfg.lastfmUser) && !isTodo(cfg.lastfmKey);
  const ready = useWorker || useListenBrainz || useLastfm;
  const EVERY = 60 * 1000; // check again once a minute while the page is open
  // a little spotify icon at the end of the line that jumps to your profile (SITE.music.spotify)
  const profile = isTodo(cfg.spotify) ? "" :
    ` <a class="np-spotify" href="${esc(cfg.spotify)}" target="_blank" rel="noopener" aria-label="my spotify" title="my spotify">` +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M7.4 9.6c3.1-1 6.6-.7 9.2.8M8 12.7c2.5-.7 5.2-.5 7.4.7M8.7 15.6c2-.5 4-.3 5.7.6"/></svg></a>';

  function show(song, artist, now, url) {
    const spotify = url || "https://open.spotify.com/search/" + encodeURIComponent(song + " " + artist);
    el.innerHTML =
      (now ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>listening to ' : "last listened to ") +
      `<a href="${esc(spotify)}" target="_blank" rel="noopener">${esc(song)}</a>` +
      (artist ? ` by ${esc(artist)}` : "") + profile;
    el.hidden = false;
  }

  function showFallback() {
    const f = cfg.fallback;
    if (f && !isTodo(f.song)) show(f.song, f.artist || "", false);
    // no song to show, but the spotify link doesn't need last.fm, so keep it on the page
    else if (profile) { el.innerHTML = "listening on spotify" + profile; el.hidden = false; }
    else el.hidden = true;
  }

  async function getJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url.split("/")[2] + " said " + res.status);
    return res.json();
  }

  // my worker: asks spotify itself, so it knows the song that's on right now and links straight to it
  async function fromWorker() {
    const t = await getJSON(cfg.nowPlayingUrl);
    if (!t || !t.song) throw new Error("no song");
    return t;
  }

  // listenbrainz: free, and needs no key. the song playing right now if there is one, or else the last one
  async function fromListenBrainz() {
    const base = "https://api.listenbrainz.org/1/user/" + encodeURIComponent(cfg.listenbrainzUser);
    const first = (data) => data && data.payload && data.payload.listens && data.payload.listens[0];
    let listen = first(await getJSON(base + "/playing-now"));
    const now = !!listen;
    if (!listen) listen = first(await getJSON(base + "/listens?count=1"));
    const m = listen && listen.track_metadata;
    if (!m || !m.track_name) throw new Error("no recent listens");
    return { song: m.track_name, artist: m.artist_name || "", now };
  }

  // last.fm: since late 2026 its api only answers keys whose owner pays for last.fm pro
  async function fromLastfm() {
    const data = await getJSON("https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&format=json&limit=1" +
      "&user=" + encodeURIComponent(cfg.lastfmUser) + "&api_key=" + encodeURIComponent(cfg.lastfmKey));
    // while something is playing, last.fm lists it first and marks it nowplaying
    const t = [].concat((data.recenttracks && data.recenttracks.track) || [])[0];
    if (!t || !t.name) throw new Error("no recent tracks");
    const artist = (t.artist && (t.artist["#text"] || t.artist.name)) || "";
    return { song: t.name, artist, now: !!(t["@attr"] && t["@attr"].nowplaying === "true") };
  }

  async function update() {
    const sources = [];
    if (useWorker) sources.push(fromWorker);
    if (useListenBrainz) sources.push(fromListenBrainz);
    else if (useLastfm) sources.push(fromLastfm);
    for (const source of sources) {
      try {
        const t = await source();
        show(t.song, t.artist, t.now, t.url);
        return;
      } catch (e) { /* try the next one */ }
    }
    if (el.hidden) showFallback(); // keep the last song we showed rather than blanking it
  }

  if (!ready) {
    el.textContent = "listening to TODO: set up SITE.music in js/data.js";
    el.classList.add("todo");
    el.hidden = false;
    return;
  }
  update();
  setInterval(() => { if (!document.hidden) update(); }, EVERY);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
})();
