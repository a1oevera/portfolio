#!/usr/bin/env python3
"""Rebuild the search engine bits from seo.json:
  - the tags between <!-- seo:start --> and <!-- seo:end --> in index.html
    (title, description, link previews, favicon, structured data)
  - sitemap.xml, with lastmod = when the site last changed (needs "url" in seo.json)
  - robots.txt
  - a fingerprint on every css/js link in index.html and project.html (css/style.css?v=1a2b3c4d), made
    from the file's contents. browsers keep those files for hours, so a changed file needs a new address
    for visitors to get it; the pages themselves are only kept for 10 minutes

Runs on its own after Claude Code edits a file in this folder (a PostToolUse hook in
~/.claude/settings.json calls it with --hook). Run it by hand after editing files yourself:

    python3 scripts/build_seo.py

Only writes a file when its contents actually change.
"""
import datetime
import hashlib
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GENERATED = {"sitemap.xml", "robots.txt"}
# what counts as "the site" when working out when it last changed
SITE_FILES = ("index.html", "project.html", "seo.json", "favicon.svg")
SITE_DIRS = ("css", "js", "assets", "fonts")


def edited_file_from_hook():
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return None
    tool_input = payload.get("tool_input") or {}
    tool_response = payload.get("tool_response") or {}
    return tool_input.get("file_path") or tool_response.get("filePath")


def last_changed():
    newest = 0.0
    for name in SITE_FILES:
        path = os.path.join(ROOT, name)
        if os.path.exists(path):
            newest = max(newest, os.path.getmtime(path))
    for d in SITE_DIRS:
        for folder, _, files in os.walk(os.path.join(ROOT, d)):
            for f in files:
                if not f.startswith("."):
                    newest = max(newest, os.path.getmtime(os.path.join(folder, f)))
    return datetime.datetime.fromtimestamp(newest).astimezone().replace(microsecond=0)


def real_links():
    """github / linkedin / instagram links from js/data.js, skipping placeholders."""
    try:
        src = open(os.path.join(ROOT, "js", "data.js"), encoding="utf-8").read()
    except OSError:
        return {}
    links = {}
    for key in ("github", "linkedin", "instagram"):
        m = re.search(key + r'\s*:\s*"([^"]*)"', src)
        if m and m.group(1).startswith("http"):
            links[key] = m.group(1)
    return links


def project_ids():
    """the id of every card in PROJECTS and EXTRAS in js/data.js, in order (each has its own project page)."""
    try:
        src = open(os.path.join(ROOT, "js", "data.js"), encoding="utf-8").read()
    except OSError:
        return []
    ids = []
    for name in ("PROJECTS", "EXTRAS"):
        m = re.search(r"window\." + name + r"\s*=\s*\[(.*?)\n\];", src, re.S)
        if m:
            ids += re.findall(r'^    id: "([^"]+)"', m.group(1), re.M)
    return ids


def fingerprint_assets(page):
    """css/x.css -> css/x.css?v=<first 8 of the file's sha1>, for every local css/js link in the page."""
    def stamp(m):
        path = os.path.join(ROOT, m.group(2))
        try:
            digest = hashlib.sha1(open(path, "rb").read()).hexdigest()[:8]
        except OSError:
            return m.group(0)
        return f'{m.group(1)}="{m.group(2)}?v={digest}"'
    return re.sub(r'\b(src|href)="((?:css|js)/[^"?#]+\.(?:css|js))(?:\?v=[^"]*)?"', stamp, page)


def write_if_changed(path, text):
    try:
        if open(path, encoding="utf-8").read() == text:
            return False
    except OSError:
        pass
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return True


def head_block(cfg, url, links):
    a = lambda s: html.escape(str(s), quote=True)
    absolute = lambda p: (url + "/" + p.lstrip("/")) if url else p
    image = absolute(cfg["image"])
    lines = [
        "<!-- seo:start: made by scripts/build_seo.py from seo.json. edit seo.json, not these lines -->",
        f"<title>{a(cfg['title'])}</title>",
        f'<meta name="description" content="{a(cfg["description"])}">',
        '<meta name="robots" content="index, follow, max-image-preview:large">',
        '<meta name="author" content="' + a(cfg["name"]) + '">',
    ]
    if url:
        lines.append(f'<link rel="canonical" href="{a(url)}/">')
    lines += [
        '<meta property="og:type" content="website">',
        f'<meta property="og:site_name" content="{a(cfg["name"].lower())}">',
        f'<meta property="og:title" content="{a(cfg["title"])}">',
        f'<meta property="og:description" content="{a(cfg["description"])}">',
    ]
    if url:
        lines.append(f'<meta property="og:url" content="{a(url)}/">')
    lines += [
        f'<meta property="og:image" content="{a(image)}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{a(cfg["image_alt"])}">',
        f'<meta property="og:locale" content="{a(cfg["locale"])}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{a(cfg["title"])}">',
        f'<meta name="twitter:description" content="{a(cfg["description"])}">',
        f'<meta name="twitter:image" content="{a(image)}">',
        '<link rel="icon" href="favicon.svg?v=2" type="image/svg+xml">',
        '<link rel="icon" href="assets/icons/favicon-32.png?v=2" sizes="32x32" type="image/png">',
        '<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png?v=2">',
    ]

    # structured data: tells search engines this page is about a person
    p = cfg.get("person", {})
    person = {"@type": "Person", "name": cfg["name"], "jobTitle": p.get("jobTitle")}
    if p.get("school"):
        person["affiliation"] = {"@type": "CollegeOrUniversity", "name": p["school"]}
    if p.get("memberOf"):
        person["memberOf"] = {"@type": "Organization", "name": p["memberOf"]}
    if p.get("knowsAbout"):
        person["knowsAbout"] = p["knowsAbout"]
    if links:
        person["sameAs"] = list(links.values())
    website = {"@type": "WebSite", "name": cfg["name"].lower(), "inLanguage": "en"}
    if url:
        person["@id"] = url + "/#vera"
        person["url"] = url + "/"
        website["@id"] = url + "/#website"
        website["url"] = url + "/"
        website["publisher"] = {"@id": url + "/#vera"}
    data = {"@context": "https://schema.org", "@graph": [website, person]}
    lines.append('<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + "</script>")
    lines.append("<!-- seo:end -->")
    return "\n  ".join(lines)


def main():
    if "--hook" in sys.argv:
        edited = edited_file_from_hook()
        if not edited:
            return
        edited = os.path.realpath(edited)
        if not edited.startswith(os.path.realpath(ROOT) + os.sep) or os.path.basename(edited) in GENERATED:
            return

    cfg = json.load(open(os.path.join(ROOT, "seo.json"), encoding="utf-8"))
    url = cfg.get("url", "").strip().rstrip("/")
    links = real_links()
    changed = []

    # 1. tags in index.html
    index_path = os.path.join(ROOT, "index.html")
    page = open(index_path, encoding="utf-8").read()
    new_page, n = re.subn(r"<!-- seo:start.*?<!-- seo:end -->", lambda _: head_block(cfg, url, links), page, flags=re.S)
    new_page = fingerprint_assets(new_page)
    if write_if_changed(index_path, new_page):
        changed.append("index.html")
    project_path = os.path.join(ROOT, "project.html")
    if os.path.exists(project_path):
        page = open(project_path, encoding="utf-8").read()
        if write_if_changed(project_path, fingerprint_assets(page)):
            changed.append("project.html")

    # 2. sitemap.xml (search engines need full addresses, so only once there's a url):
    #    the home page, then every project and extras page
    sitemap_path = os.path.join(ROOT, "sitemap.xml")
    if url:
        lastmod = last_changed().isoformat()
        pages = [url + "/"] + [f"{url}/project.html?p={pid}" for pid in project_ids()]
        sitemap = (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + "".join(f"  <url>\n    <loc>{html.escape(p)}</loc>\n    <lastmod>{lastmod}</lastmod>\n  </url>\n" for p in pages)
            + "</urlset>\n"
        )
        if write_if_changed(sitemap_path, sitemap):
            changed.append("sitemap.xml")
    elif os.path.exists(sitemap_path):
        os.remove(sitemap_path)
        changed.append("sitemap.xml (removed: no url in seo.json)")

    # 3. robots.txt
    robots = "User-agent: *\nAllow: /\n"
    if url:
        robots += f"\nSitemap: {url}/sitemap.xml\n"
    if write_if_changed(os.path.join(ROOT, "robots.txt"), robots):
        changed.append("robots.txt")

    if "--hook" not in sys.argv:
        print("updated: " + ", ".join(changed) if changed else "already up to date")
        if not url:
            print('note: no "url" in seo.json yet, so there is no sitemap.xml and links in previews are relative')


if __name__ == "__main__":
    main()
