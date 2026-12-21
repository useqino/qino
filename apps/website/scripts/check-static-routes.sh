#!/usr/bin/env bash
# Fails when a static route has nothing to serve it on Cloudflare, after a
# website build: `apps/website/scripts/check-static-routes.sh`. The Worker
# answers a path without a file with a not-found page, so each path in the route
# tree without a `$` needs a prerendered file in the build's public output, or a
# `_redirects` line, or it answers 404.
set -u
cd "$(dirname "$0")/.." || exit 2
public=dist/client
if [ ! -f "$public/index.html" ]; then
  echo "no prerendered pages: build the website first" >&2
  exit 2
fi

# The route tree's `to:` union lists each route's path once, without the
# trailing-slash forms.
paths=$(sed -n "/^  to:$/,/^  [a-z]/s/^ *| '\([^']*\)'$/\1/p" src/routeTree.gen.ts)
if [ -z "$paths" ]; then
  echo "no paths read from src/routeTree.gen.ts: has its format changed?" >&2
  exit 2
fi

failed=0
while IFS= read -r path; do
  case $path in *'$'*) continue ;; esac
  if [ "$path" = / ]; then
    files=("$public/index.html")
  elif [[ $path == *.md ]]; then
    files=("$public$path")
  else
    files=("$public$path/index.html" "$public$path.html")
  fi
  found=0
  for file in "${files[@]}"; do
    if [ -f "$file" ]; then found=1; fi
  done
  # A `_redirects` line's first field is the path it redirects, compared as is.
  if [ $found = 0 ] && ! awk -v path="$path" '$1 == path { found = 1 } END { exit !found }' "$public/_redirects" 2>/dev/null; then
    echo "$path has no prerendered file and no _redirects line: it needs a server" >&2
    failed=1
  fi
done <<<"$paths"
exit $failed
