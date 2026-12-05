# vera's portfolio (first draft)

Plain HTML, CSS and JS with no build step. Double-click `index.html` to open it, or serve the folder:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

## where things live

| what | file |
| --- | --- |
| links, projects, extras and gallery photos | `js/data.js` (search for `TODO`) |
| page text (hero, "currently") and the contact icons | `index.html` |
| the song in "currently" | `js/nowplaying.js`, set up in `js/data.js` (`SITE.music`, see "currently" below) |
| what's on each project page | `page` on each card in `js/data.js` (see "project pages" below) |
| the project page layout | `project.html`, `js/project.js`, `css/project.css` |
| colours, sizes, motion | `css/style.css` (tokens at the top) |
| project and extras cards, gallery and photo lightbox | `js/main.js` |
| fade in and out as you scroll | `js/reveal.js` (add `data-reveal` to anything in `index.html` to fade it) |
| fidget behaviour, the toy box's sliding glass lid, taking toys out and putting them back | `js/fidgets.js`, `css/play.css` (`.toy-box`) |
| the tangle (drawn in 3d, twists while staying a closed loop) | `js/tangle.js` |
| video previews play only while hovered (or while on screen, on phones) | `js/hover-video.js` |
| email links copy the address (with a "copied" sticker) instead of opening a mail app | `js/copy-email.js` (the address is `SITE.links.email` in `js/data.js`) |
| sounds (every click, hover and fidget) | `js/sound.js` (the noises) and `js/sfx.js` (which one plays when) |
| draw mode (the ink goes under everything on the page, beneath cards, photos and text) | `js/draw.js`, `#doodles` in `css/play.css` |
| dark mode and sound buttons | `js/toolbar.js` (dark colours at the top of `css/style.css`) |
| search + link previews (title, description, domain) | `seo.json` (see "search and link previews" below) |
| drawings | `assets/drawings/` |
| web-sized photos | `assets/photos/` (made by `scripts/prep_photos.py`) |

## swapping in your drawings

Every drawing in `assets/drawings/` is a placeholder. Save yours with the same filename and it shows up:
`item-book.svg`, `item-eraser.svg`, `item-sticker.svg`, `item-camera.svg`, `item-site.svg`,
`item-notion-counter.svg`, `item-jersey.svg`, `item-grad-cap.svg` and `item-font.svg`.

- The `item-*` drawings sit in the project and extras cards until one has a real `preview` (a screenshot, gif or short `.mp4`/`.webm`, set in `js/data.js`). Draw them on a square canvas.
- The contact icons (resume, email, github, linkedin, instagram) are small inline drawings in `index.html`. Their links are `SITE.links` in `js/data.js`. They use `currentColor`, so they follow light and dark mode.

### fidgets

The fidgets are 3d renders in `assets/fidgets/`, lit from the top left, and they keep their colours in dark mode. Their shading is crisp, with no soft gradients or blur: each colour has a flat lit tone and a hard-edged darker crescent on the side away from the light, with a thin rim of bounced light inside it and a sharp highlight; the steel on the spinner is hard bands of reflection. Keep to that if you redraw one. Five of them lie in a wooden box lined with periwinkle felt, seen from straight above, at the top of the page beside the info (under it on screens about 1200px wide and narrower). A glass lid covers them: you can see the toys but not pick them up until you slide the glass off, by dragging it sideways or pressing it (or tabbing to it and pressing enter). It runs in a track that reaches to the edge of the screen and cuts it off there, so sliding it off never makes the page wider. With the glass off, visitors can drag any toy out and anywhere on the page (the spinner by its middle, the pop-it by its rim, the rest from anywhere), throw it so it bounces off the edges, or move it with the arrow keys. Dropping one over the open box puts it back in its spot with a wooden knock; dropped on the glass, it just rests there. The box is `box-base.svg` (frame and felt) and `box-glass.svg` (the lid), on the same 400×300 canvas. Where each toy lies is in `css/play.css` under the toy box, as a share of the box's size. The clicky keycap stays in the footer. Everything goes back to where it started when the page reloads. Each toy is its own colour from the site's palette (the same colours as the tangle): a pink spinner, a blue nee doh, a mint pop-it, the yellow butter, and the periwinkle keycap. Their shadows come from `.fidget` in `css/play.css`, not the pictures: the toy's own shape thrown down and to the right with barely any blur, plus a dark sliver where it touches the surface, and further and softer while it's picked up. The older flat drawings are still in `assets/drawings/fidget-*.svg`: to go back to them (or to your own drawings), point the `<img>` tags in `index.html` and the bubble images in `js/fidgets.js` at those files.

| fidget | files | how it moves, so draw it like this |
| --- | --- | --- |
| spinner | `spinner.svg` | rotates around the centre of the canvas, so centre the bearing |
| pop-it ball | `popit-ball.svg`, `popit-bubble.svg`, `popit-bubble-popped.svg` | the ball without bubbles, plus one raised and one pushed-in bubble. the site places 7 copies (positions are `BUBBLES` in `js/fidgets.js`). pop all 7 and it does one big pop and they all spring back up |
| nee doh | `needoh.svg` | squashes and stretches from the bottom centre |
| butter | `butter.svg` | a stick of salted butter. squashes from the bottom centre, then slowly rises |
| tangle | none: `js/tangle.js` draws it on a `<canvas>` | 18 curved pieces in a loop. tapping one twists that joint. the colours and starting shape are at the top of `js/tangle.js` |
| clicky keycap | `clicker-cap.svg`, `clicker-base.svg` | same canvas for both. the cap slides down behind the base when pressed |

### sounds

Every click, hover, key and drag makes a noise, all generated in `js/sound.js` (no audio files). `js/sfx.js` picks the noise for clicks, hovers and typing anywhere on the page. The fidgets, the gallery and draw mode play their own noises and are marked `data-sfx="own"` so they don't get two. Hovers stay silent until the first click, because browsers block sound before that. The speaker button mutes everything, and it remembers.

### dark mode

You don't need dark versions of the drawings. Draw them with a white `#ffffff` paper, `#1d1d1f` ink and `#ccccff` periwinkle, and in dark mode the site recolours them to match the page: paper turns black, ink turns white, `#ccccff` turns a rich periwinkle. If a drawing should keep its real colours (like the yellow butter), give its `<img>` `class="keep-colours"` and it gets a light outline instead.

## project pages

Clicking a card's picture or title opens `project.html?p=<id>`, one page per card, all built from the card's `page` in `js/data.js`:

| field | what to write |
| --- | --- |
| `when` | when you made it, e.g. `"fall 2026"` |
| `role` | solo, or who with and which part was yours |
| `why` | 2–3 sentences: the problem, and who it's for |
| `what` | 2–3 sentences: what you made and how it works |
| `process` | a few pictures with a one-line caption each. put them in `assets/projects/<id>/` and set `src`. `src: null` shows an empty dashed frame. a picture can also have `alt` (a fuller description for screen readers) and `wide: true` (it takes a whole row) |
| `processTitle` | optional: a different heading for the pictures, e.g. `"pieces"` for an art page |
| `uncropped` | optional: `true` shows each picture at its own shape instead of cropping them all to 4:3 |
| `columns` | optional: how many pictures go across on bigger screens, e.g. `2` to show them in pairs. phones always show one |

`why` and `what` can be a list for more than one paragraph. Anything starting with `TODO` shows in grey. The page also shows the card's name, one-liner, status, tech or tools, links and preview, and links to the next card in the same row.

## currently

The "currently" list sits in the hero in `index.html`. Edit the frisbee and fruitbox lines there.

The song line fills itself in: `listening to <song>` (with little bouncing bars) while you're playing something on spotify, or `last listened to <song>` when you're not. The song links straight to it on spotify, a little spotify icon after it opens your profile (`SITE.music.spotify`), and the line checks again every minute.

It asks your own little server first: a Cloudflare Worker (`worker/now-playing.js`) that asks spotify what's on, so it's live to the minute from any device. Its address is `nowPlayingUrl` in `SITE.music` in `js/data.js`. It runs on your free Cloudflare account, and your spotify login is stored there as secrets, never in the site's files. Your side of it:

- the spotify developer app "verahoang.ca now playing" at https://developer.spotify.com/dashboard (Web API, redirect URI `http://127.0.0.1:8888/callback`)
- `~/.spotify-secret` (the app's client secret) and `~/.spotify-refresh` (your spotify login) on your mac, outside the site folder so they're never published
- node in `~/.local/node`, for the `wrangler` tool that sends the worker to Cloudflare

If the line ever gets stuck on an old song (say you changed your spotify password or removed the app's access), log in again and send the new login to Cloudflare:

```sh
cd ~/Documents/projects/portfolio
python3 scripts/spotify_login.py 14c31e5b607f409ba92e30eb6c9399d6
cd worker && export PATH="$HOME/.local/node/bin:$PATH"
npx wrangler@4 secret put SPOTIFY_REFRESH_TOKEN < ~/.spotify-refresh
```

After editing `worker/now-playing.js`, send it with `npx wrangler@4 deploy` from the `worker` folder.

If the worker doesn't answer, the line falls back to [ListenBrainz](https://listenbrainz.org) (`listenbrainzUser`), which logs your spotify plays. It's slower: it only hears from spotify every hour or two, and never knows what's playing right now, so it can only say "last listened to". last.fm still works too (`lastfmUser` and `lastfmKey`, used when there's no ListenBrainz username), but since late 2026 its api only answers if the key's owner pays for last.fm pro.

Until one of them is set up the line shows a grey TODO. If none answer, it shows `SITE.music.fallback` if you set one, or else "listening on spotify" with the spotify icon, and the song comes back by itself once one answers again.

## photos

The gallery is an endless canvas: it tiles every photo in `PHOTOS` (`js/data.js`) in all directions, drifts slowly, and can be dragged. Add as many photos as you like and the tile grows to fit. Clicking one opens it bigger, with arrows to flip through the rest. There are no captions: each photo's `alt` is read out by screen readers, and its `place`, `date` and `note` are kept in `js/data.js` but not shown.

`scripts/prep_photos.py` resizes the originals in `photos/` to 1400 px WebP, fixes rotation and strips all metadata (camera, GPS). To add photos, add them to `PICKS` in that script and to `PHOTOS` in `js/data.js`, then run:

```sh
python3 -m pip install pillow
python3 scripts/prep_photos.py
```

## search and link previews

`seo.json` is the one place for the page title, description, share image and (once you have one) your domain. `scripts/build_seo.py` turns it into:

- the tags at the top of `index.html` between `<!-- seo:start -->` and `<!-- seo:end -->`: title, description, link previews for LinkedIn/iMessage/Slack, favicon, and structured data that tells Google the page is about you (school, team, and your github/linkedin once they're set in `js/data.js`)
- `sitemap.xml`, with the date and time the site last changed
- `robots.txt`, which points search engines at the sitemap
- a fingerprint on every css/js link in `index.html` and `project.html` (`css/style.css?v=03c9bfa8`), made from the file's contents. Browsers keep css and js for 4 hours, so without it visitors could see old code for that long after a change. With it they get the new version within 10 minutes

**It updates itself:** a hook in Claude Code (`~/.claude/settings.json`, PostToolUse on Edit|Write) runs the script after every file Claude changes in this folder, so the sitemap date is always current. It ignores files outside this folder. If you edit files yourself, run `python3 scripts/build_seo.py` afterwards. To turn the hook off, open `/hooks` in Claude Code.

**Live at https://verahoang.ca** (`"url"` in `seo.json`). The sitemap at `https://verahoang.ca/sitemap.xml` lists the home page and every project page (one per card in `js/data.js`) and rebuilds itself when the site changes. Submit it once in Google Search Console so Google finds every page.

**Share image:** `assets/og-image.png` (1200×630) is a screenshot of `scripts/og-image.html`. Edit that file, then remake the image:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --allow-file-access-from-files \
  --window-size=1200,630 --screenshot="$PWD/assets/og-image.png" "file://$PWD/scripts/og-image.html"
```

## fonts

Titles (h1, section headings, project and photo titles) use Space Grotesk Bold. Everything else uses VeraFont. Both are set at the top of `css/style.css` (`--title`, `--body`, `--hand`).

`css/font-title.css` embeds `fonts/SpaceGrotesk-Bold.woff2` (latin only, SIL Open Font License, see `fonts/SpaceGrotesk-OFL.txt`).

`css/font.css` embeds `fonts/VeraFont-Regular.woff2` as base64. Chrome blocks normal font files on pages opened straight from disk, so the embed keeps it working. After updating the font (for example, adding `# / ( ) ©`), regenerate it:

```sh
python3 -m pip install fonttools brotli
python3 -c "from fontTools.ttLib import TTFont; f=TTFont('VeraFont-Regular.ttf'); f.flavor='woff2'; f.save('fonts/VeraFont-Regular.woff2')"
{ printf '@font-face {\n  font-family: "VeraFont";\n  src: url("data:font/woff2;base64,'; base64 -i fonts/VeraFont-Regular.woff2 | tr -d '\n'; printf '") format("woff2");\n  font-display: swap;\n}\n'; } > css/font.css
```

## testing states

Add `?demo=photo`, `?demo=draw` or `?demo=fidgets` to the URL to jump straight to that state. Open `project.html?p=site` (or any card's `id`) to see a project page. Add `&theme=dark` or `&theme=light` to force a theme.

