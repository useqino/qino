#!/usr/bin/env bash
# Checks that one page of each kind still works once its scripts run, against
# the Worker (`dev-server.sh preview`) or a deploy, given its origin:
# `apps/website/scripts/check-pages-hydrate.sh <origin>`. Not the dev server,
# whose Vite client logs to the console. A page fails when the browser fails,
# when it shows the error screen, logs to the console, has no `<h1>`, or lacks
# its text: a not-found page's message, `?repo=`'s value, or, on a page that
# exists, anything but the not-found text. Prints one line per page, and exits
# 1 when one fails, or 2 on a usage error or when `dump-dom.sh` can't run.
set -u
shopt -s extglob
origin=${1:-}
origin=${origin%%+(/)}
if [ $# -ne 1 ] || [[ ! $origin =~ ^https?://[^/]+$ ]]; then
  echo "usage: check-pages-hydrate.sh <origin>, such as http://localhost:8787" >&2
  exit 2
fi
dump_dom="$(dirname "$0")/dump-dom.sh"

# A path, then the text it must show once its scripts run. No text: a page that
# exists, which must not show the not-found text.
pages=(
  "/|"
  "/docs|"
  "/docs/guide/cli|"
  "/blog|"
  "/blog/hello-qino|"
  "/contentlayer-exit?repo=acme-co/marketing-site|acme-co/marketing-site"
  "/docs/some/missing|This documentation page does not exist."
  "/blog/some-missing|This blog post does not exist."
  "/some/missing|This page does not exist."
)

console=$(mktemp)
trap 'rm -f "$console"' EXIT
failed=0
for page in "${pages[@]}"; do
  path=${page%%|*}
  text=${page#*|}
  dom=$("$dump_dom" "$origin$path" 2>"$console")
  status=$?
  if [ $status -eq 2 ]; then
    cat "$console" >&2
    exit 2
  fi
  # One message per line.
  messages=$(
    awk '
      { record = record (record == "" ? "" : " ") $0 }
      /", source: / { print record; record = "" }
    ' "$console"
  )
  problems=()
  [ $status -ne 0 ] && problems+=("the browser exited $status")
  [[ $dom == *"Unable to load this page"* ]] && problems+=("shows the error screen")
  [ -n "$messages" ] && problems+=("logs to the console: ${messages//$'\n'/ | }")
  [[ $dom != *"<h1"* ]] && problems+=("has no <h1>")
  if [ -n "$text" ]; then
    [[ $dom != *"$text"* ]] && problems+=("lacks \"$text\"")
  else
    [[ $dom == *"does not exist."* ]] && problems+=("shows the not-found text")
  fi
  if [ ${#problems[@]} -gt 0 ]; then
    summary=$(printf '%s; ' "${problems[@]}")
    echo "FAIL $path ${summary%; }" | cut -c1-400
    failed=1
  else
    echo "ok   $path"
  fi
done
exit $failed
