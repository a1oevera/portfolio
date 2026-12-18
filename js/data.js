// everything you'll edit lives here. anything marked TODO is a placeholder.
// (plain script, not a module, so index.html still works when double-clicked)

window.SITE = {
  links: {
    resume: "assets/vera-hoang-resume.pdf", // the web copy of ~/Documents/jay oh bee/vera_hoang_resume.tex, built without the phone number. rebuild it the same way when the resume changes
    email: "mailto:v3hoang@uwaterloo.ca",
    github: "https://github.com/a1oevera",
    linkedin: "https://www.linkedin.com/in/vera-hoang-2232b2357/",
    instagram: "https://www.instagram.com/a1oe.vera/",
  },
  // the "listening to" line under "currently" (js/nowplaying.js). it reads what you're playing,
  // or the last thing you played, from listenbrainz (free) or last.fm. last.fm's api now only
  // works if you pay for last.fm pro, so listenbrainz is the free way. to set it up:
  //   1. make an account at https://listenbrainz.org (log in with a musicbrainz account)
  //   2. in its settings, under "connect services", connect spotify and turn on recording listens
  //   3. put your listenbrainz username below. it's used instead of last.fm once it's set
  music: {
    nowPlayingUrl: "https://now-playing.a1oevera.workers.dev", // my spotify worker (worker/now-playing.js); listenbrainz is the backup
    listenbrainzUser: "a1oevera", // your listenbrainz username
    lastfmUser: "a1oevera", // your last.fm username (only used if listenbrainzUser isn't set)
    lastfmKey: "cb71b4e2d40a6f9258ad108516931fda", // your last.fm api key
    fallback: null, // shown if the song can't be fetched, e.g. { song: "song name", artist: "artist" }
    spotify: "https://open.spotify.com/user/veraprincesshoang", // the little spotify icon at the end of the line
  },
};

// card colours, in order. the extras row carries on where the projects stop
window.TINTS = ["#ccccff", "#ffd6e7", "#fff0b3", "#cdeedd", "#d6e4ff", "#ffdcc2"];

// order = order of the cards, strongest first. status ("shipped" | "in progress" | "tbd") is kept here but not shown on the site
// preview: a screenshot, gif or short .mp4/.webm for the card (until then it shows the drawing)
// poster: for a video preview, a still shown before it plays (and instead of it for reduced motion)
//
// page: what's on the page you get by clicking a card (project.html?p=<id>)
//   when     when you made it, e.g. "fall 2026"
//   role     solo, or who with and which part was yours
//   why      2–3 sentences: the problem, and who it's for
//   what     2–3 sentences: what you made and how it works
//            (why and what can also be a list of paragraphs: ["first", "second"])
//   process  a few pictures (sketches, early versions, screenshots), each with a one-line caption.
//            put them in assets/projects/<id>/. src: null shows an empty frame until then
//   processTitle  a different heading for the pictures (default "process")
//   uncropped     true = show each picture at its own shape instead of cropping them to match
//   columns       how many pictures go across on bigger screens (default: as many as fit)
//   (a picture can also have alt: a fuller description for screen readers than its caption,
//    and wide: true to take a whole row to itself)
window.PROJECTS = [
  {
    id: "book",
    name: "burman books",
    preview: "assets/previews/burman-preview.mp4",
    poster: "assets/projects/book/homepage.webp",
    drawing: "assets/drawings/item-book.svg",
    about: "a full stack website redesign for a local publishing house",
    tech: ["react", "express", "postgresql", "figma", "auth"],
    status: "shipped",
    github: null, // the repo (a1oevera/burman-books) is private
    live: "https://burmanbooks.com/",
    page: {
      when: "2026",
      role: "local publishing house · full stack redesign",
      why: "burman books media corp is a toronto publisher. its old site was static and updated by hand, so every new book meant someone editing code.",
      what: [
        "i redesigned it as a dynamic react site with a self-serve admin area, so the client manages his own catalogue (books, authors and categories) without touching code.",
        "v1 was vanilla html, css and javascript. v2 is the whole stack, hand-built.",
      ],
      process: [
        { src: "assets/projects/book/homepage.webp", caption: "the new homepage" },
        { src: "assets/projects/book/admin.webp", caption: "admin side", // your signed-in email is painted out of the screenshot
          alt: "the burman books admin page: a list of books, each with edit and delete, under tabs for books, authors, categories and an assistant" },
      ],
    },
  },
  {
    id: "notion-counter",
    name: "notion word counter",
    // made by running the real content.js on a stand-in page (your readme as the text). swap in a recording on real notion if you make one
    preview: "assets/previews/notion-counter-preview.mp4",
    poster: "assets/projects/notion-counter/poster.webp",
    drawing: "assets/drawings/item-notion-counter.svg",
    about: "the always-on word count from google docs, for notion",
    tech: ["javascript", "chrome extension", "manifest v3"],
    status: "shipped",
    github: "https://github.com/a1oevera/notion-word-counter",
    live: "https://chromewebstore.google.com/detail/word-counter-for-notion/diknjakcinncalhokckponofbmeibpjg",
    page: {
      when: "nov 2026",
      role: "solo",
      why: "notion only shows a page's total word count from a menu. google docs keeps a counter on screen that changes when you highlight a section, and i wanted that in notion.",
      what: [
        "a chrome extension that keeps a small counter in the corner of every notion page. highlight some text or select a few blocks and it switches to “56 of 1,234 words”. click it for the full breakdown: pages, words, characters with and without spaces, paragraphs, sentences, and reading and speaking time.",
        "when two pages are open side by side, in a peek or in chrome's split view, it counts the one you're working in.",
      ],
      process: [], // no pictures for now, so the page has no process section
    },
  },
  {
    id: "bg-remover",
    name: "figma background remover",
    // made with the real plugin ui.html and the real server.py (isnet-general-use) on the frisbee 33 photo.
    // a stand-in page plays figma's part. swap in a recording in figma if you make one
    preview: "assets/previews/bg-remover-preview.mp4",
    poster: "assets/projects/bg-remover/poster.webp",
    drawing: "assets/drawings/item-eraser.svg",
    about: "a figma plugin that removes backgrounds on my own computer, for free",
    tech: ["python", "javascript", "figma api", "open-source ml"],
    status: "shipped",
    github: "https://github.com/a1oevera/figma-bg-remove",
    live: null,
    page: {
      when: "2025", // the repo says "this was last year" (it went up in july 2026)
      role: "local plugin · my own tool",
      why: "the background remover plugins for figma were slow, left jagged edges, and stopped after a free trial, so i built my own.",
      what: [
        "a figma plugin that cuts the background out of an image with an open-source segmentation model, running on my own computer instead of a paid server.",
        "the plugin talks to a small api i set up to serve the model, opened up through ngrok. getting the two to talk meant fixing cors errors between figma's plugin sandbox and the local api.",
      ],
      process: [], // no pictures for now, so the page has no process section
    },
  },
  {
    id: "sixhearts",
    name: "sixhearts foundation",
    preview: "assets/previews/sixhearts-preview.mp4",
    poster: "assets/projects/sixhearts/homepage.webp",
    drawing: "assets/drawings/item-sticker.svg",
    about: "decluttering for a good cause",
    tech: ["html", "css", "javascript", "cloudflare"],
    status: "shipped",
    github: "https://github.com/a1oevera/six-hearts-foundation",
    live: "https://sixheartsfoundation.com",
    page: {
      when: "2026",
      role: "real client · non-profit site",
      why: "sixhearts foundation resells donated goods and gives the proceeds to a rotating roster of charities. it needed a site that explains how that works.",
      what: "the site covers the mission, how to donate, and the current and upcoming causes, and it's built to be easy for the founder to keep updated. it's plain html, css and javascript on cloudflare, with a custom domain.",
      process: [
        { src: "assets/projects/sixhearts/homepage.webp", caption: "the homepage" },
      ],
    },
  },
  {
    id: "site",
    name: "this site",
    preview: "assets/projects/site/preview.webp", // a screenshot of the top of the home page (a recording of the fidgets would work too)
    drawing: "assets/drawings/item-site.svg",
    about: "the page you're on: hand-drawn, with fidgets to play with and a pen to draw on it",
    tech: ["html", "css", "javascript", "web audio"],
    status: "in progress",
    github: null, // no public repo for this site yet (a1oevera/portfolio is the old verahoang.ca)
    live: null,
    page: {
      when: "nov 2026",
      role: "designed and drawn by me",
      why: "my old portfolio was one plain page. i wanted this one to feel like me: drawn by hand, written in my own handwriting, and with toys to play with, so it's fun to stay on for a minute.",
      what: "one page in plain html, css and javascript, with no framework or build step. the fidget sounds are made in the browser with the web audio api, so there are no sound files. the gallery is an endless canvas that tiles the photos in every direction, and draw mode lets you write on the page in my handwriting.",
      uncropped: true, // the sketch and the screenshot keep their own shapes
      process: [
        { src: "assets/projects/site/sketch.webp", wide: true, caption: "the first sketch, from august: a home page, a project page, and pages for art and photos",
          alt: "a pencil wireframe of four pages: a home page with a cat in headphones, an about section, project cards and links to art and photos; a burman books project page; a page of art; and a photos page listing the google pixel, nikon coolpix and fujifilm xt2" },
        { src: "assets/projects/site/home-dark.webp", caption: "how the home page turned out, in dark mode",
          alt: "the home page in dark mode: hello, i'm vera, three lines about vera, and a wooden toy box of fidgets under a glass lid" },
      ],
    },
  },
  {
    id: "camera",
    name: "polaroid camera",
    preview: "assets/projects/camera/preview.webp", // cropped from print.webp
    drawing: "assets/drawings/item-camera.svg",
    about: "say cheese",
    tech: ["python", "raspberry pi zero", "pi camera", "thermal receipt printer"],
    status: "in progress",
    github: "https://github.com/a1oevera/pi-instant-camera",
    live: null,
    page: {
      when: "sep 2026",
      role: "with my friend simone tam!",
      why: "me and my roommate wanted to follow the trend of “everyone who comes into our dorm takes a polaroid” except we built the polaroid ourselves!",
      what: [
        "a raspberry pi zero with a camera module, a little screen as the viewfinder, a shutter button and a thermal receipt printer, all wired up by hand. press the button and a few seconds later the photo prints on receipt paper in black and white, with the date and time across the top.",
        "we will design and 3d print a case later trust",
      ],
      uncropped: true, // the photos are tall, so they keep their shape instead of being cut to 4:3
      // in the order they were taken
      process: [
        { src: "assets/projects/camera/unboxed.webp", caption: "simone crashing out",
          alt: "simone with her head in her hands at a table covered in parts: a raspberry pi zero, a camera module, a small screen, a receipt printer, wires and a soldering iron" },
        { src: "assets/projects/camera/soldering.webp", caption: "soldering pins onto the pi, at the stove",
          alt: "soldering header pins onto a raspberry pi zero on the kitchen stovetop" },
        { src: "assets/projects/camera/screen.webp", caption: "the screen lit up, wired to the pi",
          alt: "a hand holding a small screen glowing blue, wired to the raspberry pi behind it" },
        { src: "assets/projects/camera/printer-wiring.webp", caption: "the pi wired to the receipt printer, with lever connectors joining the wires",
          alt: "a raspberry pi zero wired to a white receipt printer through orange lever connectors" },
        { src: "assets/projects/camera/print.webp", caption: "a photo it took and printed, stamped with the date and time",
          alt: "a grainy black and white photo of two people on receipt paper, coming out of the printer under the timestamp 20260903-163923" },
        { src: "assets/projects/camera/button.webp", caption: "the button that takes the picture",
          alt: "a small push button on two jumper wires, held on a fingertip" },
      ],
    },
  },
];

// the extras row, under the projects. same fields, except:
// tools: what you made it with (e.g. "procreate", "illustrator")
// live: a link to see the full piece (figma, behance, instagram…), shown as "view ↗". null = no link
window.EXTRAS = [
  {
    id: "jersey",
    name: "jersey design showcase",
    preview: "assets/projects/jersey/preview.webp", // the two 3d mockups side by side
    drawing: "assets/drawings/item-jersey.svg",
    about: "jersey kit for toro 2025",
    tools: ["adobe fresco", "photoshop"],
    status: "shipped",
    live: "https://www.instagram.com/torogirls/",
    page: {
      when: "2025",
      role: "solo",
      why: "i volunteered to design my ultimate frisbee team jerseys for 2025!",
      what: "with the dark, i took inspiration from the taurus constellation, complete with a bull overlay and a starry background. for the light, my coach had an idea for a graffiti/city inspired design so i took those words and ran with the idea.",
      uncropped: true, // the sketch is wide, the sheets and mockups aren't, so none of them get cut to 4:3
      columns: 2, // two across, so each light jersey sits next to its dark one
      // in the order it happened: the rough painting, the spec sheets for the maker, the 3d mockups,
      // then the team wearing them
      process: [
        { src: "assets/projects/jersey/sketch.webp", wide: true, caption: "the first go, painted on my ipad in my hotel room on vacation: a dark jersey and a light one, front and back, with shorts to match",
          alt: "rough painted mockups of a black toro jersey with a bull constellation and a white one with graffiti lettering and a red toronto skyline, each with black shorts" },
        { src: "assets/projects/jersey/sheet-white.webp", caption: "the light jersey on be ultimate's template, with the number sizes, the red and the font filled in",
          alt: "be ultimate design sheet for the white toro jersey: front, back, sleeves and the size, colour and font details" },
        { src: "assets/projects/jersey/sheet-black.webp", caption: "the dark one on the same template",
          alt: "be ultimate design sheet for the black toro jersey: front, back, sleeves and the size, colour and font details" },
        { src: "assets/projects/jersey/mockup-white.webp", caption: "the 3d mockup of the light jersey",
          alt: "3d mockup of the white toro jersey with graffiti lettering, a crown, a bull and a red toronto skyline" },
        { src: "assets/projects/jersey/mockup-black.webp", caption: "and the dark one",
          alt: "3d mockup of the black toro jersey with red horns on the o and a bull constellation" },
        { src: "assets/projects/jersey/team-light.webp", caption: "the team in the light ones, medals in our teeth",
          alt: "the toro team in the white jerseys, kneeling and lying on the grass, biting their medals" },
        { src: "assets/projects/jersey/team-dark.webp", caption: "and in the dark ones, horns up. photo by ed kung",
          alt: "the toro team in the black jerseys sitting on the grass, holding their fingers up on their heads like horns" },
      ],
    },
  },
  {
    id: "grad-cap",
    name: "graduation cap painting",
    preview: "assets/projects/grad-cap/preview.webp", // cropped from finished.webp
    drawing: "assets/drawings/item-grad-cap.svg",
    about: "a grad cap honouring my vietnamese heritage",
    tools: ["acrylic paint", "paper", "pencil crayon"],
    status: "shipped",
    live: null,
    page: {
      when: "june 2026",
      role: "solo",
      why: "i wanted to dedicate my graduation cap to my background and family, so i decided to paint lotuses, not only a significant symbol in vietnamese culture but also a flower i always saw around my grandma's house growing up.",
      what: [
        "i have one lotus representing each member of my family: two matured flowers for both of my parents, two buds for my little brothers, and one in between for me.",
        "i drew the lotuses and leaves on paper first, cut them out and moved them around on the cap until the layout worked. then i traced them on in white pencil, painted every shape in white, and painted the colour over that in acrylic.",
      ],
      uncropped: true, // the photos are tall and the last one is wide, so each keeps its own shape
      // in the order they were taken
      process: [
        { src: "assets/projects/grad-cap/cutouts.webp", caption: "the plan: flowers and leaves drawn on paper, cut out and laid out on the cap",
          alt: "paper cutouts of lotus flowers and leaves sketched in green pencil, arranged on a black graduation cap beside a tin of coloured pencils" },
        { src: "assets/projects/grad-cap/outlines.webp", caption: "the outlines traced on in white pencil, and the first bit of paint",
          alt: "a black graduation cap with lotus outlines in white pencil and one flower started in white paint" },
        { src: "assets/projects/grad-cap/first-whites.webp", caption: "blocking in the flowers in white",
          alt: "three lotus flowers painted solid white on the black cap, with the rest still in pencil" },
        { src: "assets/projects/grad-cap/underpainting.webp", caption: "every flower and leaf in white, ready for colour",
          alt: "the black cap with every lotus flower, bud, leaf and stem painted white" },
        { src: "assets/projects/grad-cap/finished.webp", caption: "finished, with the tassel on",
          alt: "the finished cap: pink lotus flowers and buds among green lotus leaves on black, with a maroon tassel" },
      ],
    },
  },
  {
    id: "verafont",
    name: "verafont",
    preview: "assets/projects/verafont/preview.webp", // typed in the font itself
    drawing: "assets/drawings/item-font.svg",
    about: "my handwriting, turned into the font this whole site is written in",
    tools: ["calligraphr"], // the font file says "created with calligraphr.com", 15 nov 2026
    status: "shipped",
    live: null,
    page: {
      when: "nov 2026",
      role: "solo",
      why: "i wanted this site to be written in my own handwriting, so it reads like a page from my notebook instead of a template.",
      what: [
        "every letter and number, plus some punctuation, drawn by hand. it's the body text on this site, and draw mode lets visitors type in it.",
        "each character went into calligraphr, which turned the set into the font file this site loads.",
      ],
      uncropped: true, // both pictures are wide, so they keep their shape
      // both drawn straight from fonts/VeraFont-Regular.ttf. a screenshot of the calligraphr sheet would work too
      process: [
        { src: "assets/projects/verafont/glyphs.webp", caption: "every character in the font",
          alt: "a grid of 74 handwritten characters: punctuation, the numbers 0 to 9, and the alphabet in capitals and lowercase" },
        { src: "assets/projects/verafont/sample.webp", caption: "a few sentences typed in it",
          alt: "hello, i'm vera! the quick brown fox jumps over the lazy dog. pack my box with five dozen liquor jugs? 0123456789 & @, written in vera's handwriting font" },
      ],
    },
  },
  {
    id: "fruitbox",
    name: "fruitbox high score",
    preview: "assets/projects/fruitbox/preview.webp", // cropped from high-score.webp
    drawing: null,
    about: "my best fruitbox run: 153",
    tools: ["ipad"],
    status: "shipped",
    live: "https://en.gamesaien.com/game/fruit_box/",
    page: {
      when: "mar 2026",
      what: "fruitbox is a puzzle game: drag a box around apples that add up to 10 and they disappear, and you race the clock to clear as many as you can. my best score is 153.",
      uncropped: true,
      process: [
        { src: "assets/projects/fruitbox/high-score.webp", caption: "proof, march 10",
          alt: "a screenshot of fruitbox on an ipad: a big red apple reading score 153, with a few numbered apples left on the green board" },
      ],
    },
  },
];

// the gallery. add as many as you like: the canvas tiles them in every direction.
// web-size new photos with scripts/prep_photos.py first. place, date and note aren't shown anywhere
// (the captions were taken off), they're only kept in case you want them back. alt is read out by screen readers.
// the order here is where they land on the canvas (8 across, row by row, then it repeats), mixed so
// photos that look alike (the same beach, the harbour at dusk, the creeks...) never sit next to each other.
// a new photo can go anywhere; ask claude to re-mix the order if two look-alikes end up side by side.
window.PHOTOS = [
  { src: "assets/photos/raccoon.webp", alt: "a raccoon in the ferns", place: "vancouver?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/toronto-rooftop.webp", alt: "posing on a rooftop in a black puffer and beanie, with the cn tower and the toronto skyline behind", place: "toronto", date: "nov 2026", note: "" },
  { src: "assets/photos/forest-trail.webp", alt: "someone on a dirt trail among tall cedar trees", place: "vancouver", date: "aug 2026", note: "" },
  { src: "assets/photos/shop-mirror.webp", alt: "two friends taking a mirror selfie in a clothing store", place: "", date: "aug 2026", note: "" },
  { src: "assets/photos/seattle-cranes.webp", alt: "red shipping cranes over a pier on the water at dusk", place: "seattle", date: "aug 2026", note: "" },
  { src: "assets/photos/frisbee-33.webp", alt: "vera in the number 33 jersey on a frisbee field", place: "TODO: where?", date: "sep 2025", note: "TODO: a short note" },
  { src: "assets/photos/suspension-bridge.webp", alt: "a suspension bridge over a forest canyon", place: "vancouver?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/waterfront-wheel.webp", alt: "a city waterfront at golden hour, with a ferris wheel and towers across the water", place: "seattle", date: "aug 2026", note: "" },
  { src: "assets/photos/unionville.webp", alt: "players in unionville jerseys on a sunny field", place: "", date: "jun 2026", note: "" },
  { src: "assets/photos/yellow-elephant.webp", alt: "crouching beside a shiny yellow elephant statue in a courtyard, with a camera on a strap", place: "", date: "aug 2026", note: "" },
  { src: "assets/photos/trophy.webp", alt: "a gold trophy cup reflecting the team", place: "TODO: where?", date: "jul 2026", note: "TODO: a short note" },
  { src: "assets/photos/creek-selfie.webp", alt: "a selfie of two people in caps on a bridge above a forest creek", place: "vancouver", date: "aug 2026", note: "" },
  { src: "assets/photos/bridge.webp", alt: "vera at a railing with a bridge and mountains behind", place: "vancouver?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/dock-sunset.webp", alt: "eight friends on a wooden dock at sunset, under a pink and orange sky reflected in the lake", place: "", date: "sep 2026", note: "" },
  { src: "assets/photos/dress-selfie.webp", alt: "two friends in dresses taking a selfie under the trees", place: "", date: "jun 2026", note: "" },
  { src: "assets/photos/bridge-beach.webp", alt: "a rocky beach looking across the water to a suspension bridge and mountains", place: "vancouver", date: "aug 2026", note: "" },
  { src: "assets/photos/mirror-group.webp", alt: "seven friends crowded into a mirror, one holding up a camera", place: "", date: "may 2026", note: "" },
  { src: "assets/photos/rock-stack.webp", alt: "a little stack of stones balanced on a boulder in a clear creek", place: "vancouver", date: "aug 2026", note: "" },
  { src: "assets/photos/night-skyline.webp", alt: "vera at night with a city skyline behind", place: "seattle?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/grad.webp", alt: "vera in a graduation gown holding flowers at dusk", place: "TODO: where?", date: "jun 2026", note: "TODO: a short note" },
  { src: "assets/photos/aloe-vera.webp", alt: "grinning and holding up a bottle of aloe vera drink in a hotel room", place: "", date: "feb 2026", note: "" },
  { src: "assets/photos/waterloo-ultimate.webp", alt: "five waterloo ultimate players in black and gold jerseys making finger hearts", place: "", date: "oct 2026", note: "" },
  { src: "assets/photos/neon-seafood.webp", alt: "neon seafood sign inside a market hall", place: "pike place, seattle?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/creek.webp", alt: "a green pool under a rock face", place: "vancouver?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/sunset.webp", alt: "pink sunset over the water and hills", place: "seattle?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/layout.webp", alt: "a toro player stretching out to throw a frisbee past a defender", place: "", date: "sep 2025", note: "" },
  { src: "assets/photos/market-sign.webp", alt: "public market sign against a cloudy sky", place: "pike place, seattle?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/space-needle.webp", alt: "the space needle above a wooded hill, with a white boat on the water in front", place: "seattle", date: "aug 2026", note: "" },
  { src: "assets/photos/river-trees.webp", alt: "a rocky riverbed under tall green trees", place: "vancouver", date: "aug 2026", note: "" },
  { src: "assets/photos/shirt-wall.webp", alt: "two friends browsing a wall of printed t-shirts in a shop", place: "", date: "jun 2025", note: "" },
  { src: "assets/photos/harbour-cap.webp", alt: "a portrait in a grey cap by the water at dusk, with harbour cranes blurred behind", place: "seattle", date: "aug 2026", note: "" },
  { src: "assets/photos/toro-medal.webp", alt: "vera in her number 33 toro jersey with a medal round her neck, next to a man in a toro shirt on a tournament field", place: "", date: "aug 2026", note: "" },
  { src: "assets/photos/beach.webp", alt: "two friends on a beach, one piggybacking on the other, with blue sky and the lake behind", place: "", date: "jun 2026", note: "" },
  { src: "assets/photos/station-lineup.webp", alt: "six friends lined up in jeans outside a station", place: "", date: "may 2026", note: "" },
  { src: "assets/photos/arms-up.webp", alt: "vera with arms up on a beach in front of mountains", place: "vancouver?", date: "aug 2026", note: "TODO: a short note" },
  { src: "assets/photos/field-sunset.webp", alt: "six friends on a field at sunset, with city towers behind", place: "", date: "sep 2025", note: "" },
  { src: "assets/photos/bus-nap.webp", alt: "a teammate asleep on a school bus in white headphones", place: "", date: "aug 2026", note: "" },
  { src: "assets/photos/fish-market.webp", alt: "crab legs, lobster tails and oysters on ice at a pike place fish counter, with handwritten price signs", place: "pike place, seattle", date: "aug 2026", note: "" },
  { src: "assets/photos/dinner.webp", alt: "four friends at a restaurant table full of water glasses", place: "", date: "jul 2026", note: "" },
];
