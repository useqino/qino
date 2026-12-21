#!/usr/bin/env bash
# Fails when @qino/cms or the MDX parser reached the browser's assets, after a
# website build: `apps/website/scripts/check-client-bundle.sh`. The build only
# warns when a client module imports qino, since it externalizes Node
# built-ins for the browser. Each marker is a string that minification keeps.
# qino's are a config key, a primitive's method, and `negotiateMarkdown`'s 404
# body. The parser's is a hint in its syntax errors: pages render MDX trees
# the server parsed, so only the renderer belongs in the browser.
set -u
cd "$(dirname "$0")/.." || exit 2
qino_markers=(contentFolder getPageMarkdown "for the pages that do")
mdx_marker="to create a link in MDX"
# Every installed version of the parser's JSX extension, which holds it.
mdx_parsers=(../../node_modules/.pnpm/micromark-extension-mdx-jsx@*/node_modules/micromark-extension-mdx-jsx)

assets=.output/public/assets
if ! ls "$assets"/*.js >/dev/null 2>&1; then
  echo "no client scripts: build the website first" >&2
  exit 2
fi

failed=0
# `check <label> <marker> <source>...`: fails when a source no longer contains
# the marker, which would pass every build, or when the client's assets do.
check() {
  local label=$1 marker=$2
  shift 2
  for source in "$@"; do
    if ! grep -rqF -- "$marker" "$source" 2>/dev/null; then
      echo "$label no longer contains \"$marker\" in $source: pick another marker" >&2
      failed=1
    fi
  done
  files=$(grep -rlF -- "$marker" "$assets")
  if [ -n "$files" ]; then
    echo "$label reached the client: \"$marker\" in" $files >&2
    failed=1
  fi
}

for marker in "${qino_markers[@]}"; do
  check "@qino/cms" "$marker" ../../packages/cms/src
done
check "The MDX parser" "$mdx_marker" "${mdx_parsers[@]}"
exit $failed
