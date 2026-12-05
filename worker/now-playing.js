// a tiny cloudflare worker that asks spotify what i'm listening to, for the "listening to" line on the site
// (js/nowplaying.js calls it). it lives on cloudflare, not github pages, because it needs my spotify login,
// which has to stay secret. the login is stored as three cloudflare secrets, never in this file:
//   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN
// setup and redeploying: see README "listening to".
//
// it answers { song, artist, url, now }: now is true while a song is playing, otherwise it's the last song.
// podcasts are skipped (spotify leaves them out unless asked), so those show the last song instead.

const KEEP = 15 * 1000; // reuse an answer for 15 seconds so lots of visitors don't mean lots of spotify calls

let token = null;
let tokenUntil = 0;
let saved = null;
let savedAt = 0;

async function accessToken(env) {
  if (token && Date.now() < tokenUntil) return token;
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(env.SPOTIFY_CLIENT_ID + ":" + env.SPOTIFY_CLIENT_SECRET),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: env.SPOTIFY_REFRESH_TOKEN }),
  });
  if (!res.ok) throw new Error("spotify login said " + res.status);
  const data = await res.json();
  token = data.access_token;
  tokenUntil = Date.now() + (data.expires_in - 60) * 1000; // swap a minute early
  return token;
}

function song(track, now) {
  return {
    song: track.name,
    artist: (track.artists || []).map((a) => a.name).join(", "),
    url: (track.external_urls && track.external_urls.spotify) || null,
    now,
  };
}

async function ask(env) {
  const headers = { Authorization: "Bearer " + (await accessToken(env)) };
  // the song on right now (204 = nothing on, or a private session)
  const cur = await fetch("https://api.spotify.com/v1/me/player/currently-playing", { headers });
  if (cur.status === 200) {
    const d = await cur.json();
    if (d.item && d.item.type === "track") return song(d.item, !!d.is_playing); // paused counts as the last song
  } else if (cur.status !== 204) {
    throw new Error("spotify said " + cur.status);
  }
  const rec = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", { headers });
  if (!rec.ok) throw new Error("spotify said " + rec.status);
  const d = await rec.json();
  const t = d.items && d.items[0] && d.items[0].track;
  return t ? song(t, false) : null;
}

function reply(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET") return reply({ error: "GET only" }, 405);
    try {
      if (!saved || Date.now() - savedAt > KEEP) {
        saved = await ask(env);
        savedAt = Date.now();
      }
      return saved ? reply(saved, 200) : reply({ error: "no songs yet" }, 404);
    } catch (e) {
      token = null; // in case the login went stale, get a fresh one next time
      return reply({ error: String(e.message || e) }, 502);
    }
  },
};
