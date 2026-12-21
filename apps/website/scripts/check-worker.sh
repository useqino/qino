#!/usr/bin/env bash
# Serves the website's build through its Worker in workerd, as a deploy does,
# and runs `probe-page-markdown.sh` against it: pages, Markdown negotiation,
# Markdown URLs, not-found pages and redirects. Build the website first:
# `apps/website/scripts/check-worker.sh`. Exits as the probes do.
set -u
cd "$(dirname "$0")/.." || exit 2
port=8797
scripts/dev-server.sh preview "$port" >/dev/null || exit 2
trap 'scripts/dev-server.sh stop "$port" >/dev/null' EXIT
scripts/probe-page-markdown.sh "http://localhost:$port"
