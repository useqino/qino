#!/usr/bin/env bash
# Prints the Cloudflare URL of a pushed commit once its Workers Builds build
# succeeds: `apps/website/scripts/preview-url.sh [ref]`, HEAD by default.
# For a branch, that's the commit's own deployment URL when Cloudflare's comment
# on its PR lists the commit, which it does for the PR's latest one. Otherwise,
# before a PR exists for instance, it's the branch's preview URL, which serves
# the branch's latest build. For a commit on main, such as a PR's merge commit,
# it's production's URL, printed a minute after the deploy so the new version
# has taken over. It reads the build's GitHub check run, so it works before a
# PR exists. Exits 1 when the build doesn't succeed or doesn't finish in time.
set -u
sha=$(git rev-parse "${1:-HEAD}") || exit 2
repo=$(gh repo view --json nameWithOwner -q .nameWithOwner) || exit 2
cd "$(dirname "$0")/.." || exit 2
worker=$(sed -n 's/^  "name": "\(.*\)",$/\1/p' wrangler.jsonc)
# The account's workers.dev subdomain, under Workers & Pages > Account details
# in Cloudflare's dashboard.
subdomain=charly-0a2
tries=45
interval=20

status=
for try in $(seq 1 $tries); do
  IFS=$'\t' read -r status conclusion summary < <(
    gh api "repos/$repo/commits/$sha/check-runs" \
      -q ".check_runs[] | select(.name == \"Workers Builds: $worker\") | [.status, .conclusion // \"\", .output.summary // \"\"] | @tsv" |
      head -1
  )
  if [ "$status" = completed ]; then break; fi
  if [ "$try" = 1 ]; then echo "waiting for Workers Builds' build of $sha…" >&2; fi
  sleep $interval
done
if [ "$status" != completed ]; then
  echo "Workers Builds' build of $sha didn't finish in $((tries * interval / 60)) minutes" >&2
  exit 1
fi
if [ "$conclusion" != success ]; then
  echo "Workers Builds' build of $sha ended ${conclusion:-without a conclusion}: gh api repos/$repo/commits/$sha/check-runs" >&2
  exit 1
fi

# The summary links the build under `/production/builds/` for main, and under
# `/previews/<preview name>/builds/` for a branch.
if [[ $summary == */production/builds/* ]]; then
  # Requests reach the previous version for a few seconds after the deploy.
  echo "$sha deployed production: waiting a minute for the new version to take over…" >&2
  sleep 60
  echo "https://$(sed -n 's/.*"pattern": "\([^"]*\)".*/\1/p' wrangler.jsonc)"
  exit 0
fi
if [[ ! $summary =~ /previews/([a-z0-9-]+)/builds/ ]]; then
  echo "Workers Builds' build of $sha links neither a preview nor production: gh api repos/$repo/commits/$sha/check-runs" >&2
  exit 1
fi
branch_url="https://${BASH_REMATCH[1]}-$worker.$subdomain.workers.dev"

# Cloudflare's PR comment carries its table as base64 JSON: the Worker's name,
# and a row for the PR's latest commit. It can trail the check run by a few
# seconds.
pr=$(gh api "repos/$repo/commits/$sha/pulls" -q '.[0].number // ""')
if [ -n "$pr" ]; then
  for _ in 1 2 3 4 5 6; do
    url=$(gh api "repos/$repo/issues/$pr/comments" -q ".[] | select(.user.login == \"cloudflare-workers-and-pages[bot]\") | .body | capture(\"\\\\[cloudflare-bot-data\\\\]: #(?<data>[A-Za-z0-9+/=]+)\") | .data | @base64d | fromjson | select(.worker_name == \"$worker\") | .rows[] | select(.commit_hash == \"$sha\") | .deployment_urls[0] // empty" 2>/dev/null)
    if [ -n "$url" ]; then
      echo "$url"
      exit 0
    fi
    sleep 5
  done
fi
echo "no deployment URL for $sha in a PR comment: the branch's preview, which serves its latest build" >&2
echo "$branch_url"
