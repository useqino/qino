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
mdx_parser=$(ls -d ../../node_modules/.pnpm/micromark-extension-mdx-jsx@*/node_modules/micromark-extension-mdx-jsx 2>/dev/null | head -1)

assets=.output/public/assets
if ! ls "$assets"/*.js >/dev/null 2>&1; then
  echo "no client scripts: build the website first" >&2
  exit 2
fi

failed=0
# Fails when `$2` no longer contains marker `$1`, which would pass every build,
# or when the client's assets contain it.
check() {
  if [ -z "$2" ] || ! grep -rqF -- "$1" "$2"; then
    echo "$3 no longer contains \"$1\": pick another marker" >&2
    failed=1
  fi
  files=$(grep -rlF -- "$1" "$assets")
  if [ -n "$files" ]; then
    echo "$3 reached the client: \"$1\" in" $files >&2
    failed=1
  fi
}

for marker in "${qino_markers[@]}"; do
  check "$marker" ../../packages/cms/src "@qino/cms"
done
check "$mdx_marker" "$mdx_parser" "The MDX parser"
exit $failed
