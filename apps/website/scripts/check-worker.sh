#!/usr/bin/env bash
# Serves the website's build through its Worker in workerd, as a deploy does,
# and runs `probe-page-markdown.sh` against it: pages, Markdown negotiation,
# Markdown URLs, not-found pages and redirects, then a `_redirects` line and
# `/contentlayer-exit`'s `?repo=`. Build the website first:
# `apps/website/scripts/check-worker.sh`. Exits as the probes do.
set -u
cd "$(dirname "$0")/.." || exit 2
port=8797
scripts/dev-server.sh preview "$port" >/dev/null || exit 2
trap 'scripts/dev-server.sh stop "$port" >/dev/null' EXIT
scripts/probe-page-markdown.sh "http://localhost:$port" || exit 1

# A `_redirects` line, which the probes don't cover.
location=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' \
  "http://localhost:$port/migrate-from-contentlayer")
expected="301 http://localhost:$port/contentlayer-exit"
if [ "$location" != "$expected" ]; then
  echo "FAIL GET /migrate-from-contentlayer -> $location; expected $expected"
  exit 1
fi
echo "ok   GET /migrate-from-contentlayer redirects to /contentlayer-exit"

# `?repo=` renders on the server, and the page without it is the prerendered file.
repo=acme-co/marketing-site
if ! curl -s "http://localhost:$port/contentlayer-exit?repo=$repo" | grep -qF "$repo"; then
  echo "FAIL GET /contentlayer-exit?repo=$repo: the server's HTML lacks the repo"
  exit 1
fi
echo "ok   GET /contentlayer-exit?repo=$repo renders the repo on the server"
if ! curl -s "http://localhost:$port/contentlayer-exit" |
  cmp -s - dist/client/contentlayer-exit/index.html; then
  echo "FAIL GET /contentlayer-exit isn't the prerendered file"
  exit 1
fi
echo "ok   GET /contentlayer-exit is the prerendered file"
