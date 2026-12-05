#!/usr/bin/env python3
"""Log in to Spotify once so the now-playing worker can see what you're listening to.

Opens the Spotify "agree" page in your browser, catches the answer on http://127.0.0.1:8888/callback
(that address must be a Redirect URI in your Spotify developer app), and saves the long-lasting login
(the "refresh token") to ~/.spotify-refresh. Nothing secret is printed.

Needs your app's client secret in ~/.spotify-secret first (copy it, then: pbpaste > ~/.spotify-secret).

    python3 scripts/spotify_login.py CLIENT_ID

Only asks for permission to see the song playing now and your recently played songs.
"""
import base64
import http.server
import json
import os
import secrets
import sys
import urllib.parse
import urllib.request
import webbrowser

REDIRECT = "http://127.0.0.1:8888/callback"
SCOPES = "user-read-currently-playing user-read-recently-played"
SECRET_FILE = os.path.expanduser("~/.spotify-secret")
OUT_FILE = os.path.expanduser("~/.spotify-refresh")


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: python3 scripts/spotify_login.py CLIENT_ID")
    client_id = sys.argv[1].strip()
    try:
        client_secret = open(SECRET_FILE).read().strip()
    except OSError:
        sys.exit("no client secret yet: copy it from your spotify app, then run  pbpaste > ~/.spotify-secret")
    if len(client_secret) != 32:
        sys.exit("~/.spotify-secret doesn't look like a client secret (should be 32 letters and numbers)")

    state = secrets.token_urlsafe(16)
    got = {}

    class Catch(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            url = urllib.parse.urlparse(self.path)
            if url.path != "/callback":
                self.send_response(404)
                self.end_headers()
                return
            q = urllib.parse.parse_qs(url.query)
            got.update({k: v[0] for k, v in q.items()})
            ok = "code" in got and got.get("state") == state
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(("<p style='font:20px sans-serif'>" + (
                "done! you can close this tab." if ok else "that didn't work, check the terminal.") + "</p>").encode())

        def log_message(self, *args):
            pass

    class Server(http.server.HTTPServer):
        timeout = 600

        def handle_timeout(self):
            sys.exit("gave up waiting (10 minutes)")

    server = Server(("127.0.0.1", 8888), Catch)
    url = "https://accounts.spotify.com/authorize?" + urllib.parse.urlencode({
        "client_id": client_id, "response_type": "code", "redirect_uri": REDIRECT,
        "scope": SCOPES, "state": state, "show_dialog": "true",
    })
    print("opening spotify in your browser. if it doesn't open, go to:\n" + url, flush=True)
    webbrowser.open(url)
    while "code" not in got and "error" not in got:
        server.handle_request()
    server.server_close()

    if "error" in got:
        sys.exit("spotify said: " + got["error"])
    if got.get("state") != state:
        sys.exit("the answer didn't match this login, try again")

    req = urllib.request.Request(
        "https://accounts.spotify.com/api/token",
        data=urllib.parse.urlencode({"grant_type": "authorization_code", "code": got["code"], "redirect_uri": REDIRECT}).encode(),
        headers={"Authorization": "Basic " + base64.b64encode(f"{client_id}:{client_secret}".encode()).decode(),
                 "Content-Type": "application/x-www-form-urlencoded"},
    )
    with urllib.request.urlopen(req) as res:
        data = json.load(res)
    refresh = data.get("refresh_token")
    if not refresh:
        sys.exit("spotify didn't send a refresh token")
    fd = os.open(OUT_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(refresh + "\n")
    print("logged in. saved to ~/.spotify-refresh (scopes: " + data.get("scope", "") + ")")


if __name__ == "__main__":
    main()
