#!/usr/bin/env bash
# Serves the built example in workerd with `vite preview`, as a deploy would,
# and checks that each kind of page answers from the content snapshot: a
# prerendered page, a page the Worker renders on request, and a Markdown URL.
# Run `pnpm build` first. Exits 1 when an answer differs from the one expected.
set -u
cd "$(dirname "$0")/.."
port=4319
base=http://localhost:$port
assets=.cloudflare/output/v1/workers/default/assets
body=$(mktemp)
log=$(mktemp)

if [ ! -d "$assets" ]; then
  echo "no build in $assets: run \`pnpm build\` first" >&2
  exit 2
fi

vite preview --port "$port" --strictPort > "$log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null; rm -f "$body" "$log"' EXIT
for _ in $(seq 1 60); do
  curl -s -o /dev/null "$base/" && break
  sleep 0.5
done

failed=0

# probe <path> <content-type prefix> <text the body must hold>
probe() {
  local path=$1 type=$2 text=$3
  local got
  got=$(curl -s -o "$body" -w '%{http_code} %{content_type}' "$base$path")
  if [[ $got != "200 $type"* ]] || ! grep -qF "$text" "$body"; then
    echo "✗ $path: got $got, wanted 200 $type with \"$text\"" >&2
    failed=1
  else
    echo "✓ $path"
  fi
}

# A page the build prerendered: its HTML is among the static assets.
[ -f "$assets/posts/hello-workerd/index.html" ] || {
  echo "✗ /posts/hello-workerd wasn't prerendered" >&2
  failed=1
}
probe /posts/hello-workerd text/html "Its author is a relation to another collection."

# A page left out of the prerender: only the Worker can answer it.
if [ -n "$(find "$assets" -path '*authors*' -name '*.html')" ]; then
  echo "✗ an author page was prerendered" >&2
  failed=1
fi
probe /authors/ada-lovelace text/html "Writes about engines that read their instructions from cards."
probe /authors/ada-lovelace text/html "Rendered on request at"

# A Markdown URL, which the Worker renders from the post's page Markdown.
probe /posts/hello-workerd.md text/markdown "# Hello from workerd"

if [ $failed = 1 ]; then
  echo "--- vite preview output" >&2
  cat "$log" >&2
fi
exit $failed
