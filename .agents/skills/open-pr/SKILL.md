---
name: open-pr
description: Open a pull request for finished, reviewed work. Use when a change is ready for a PR, or when asked to open a PR.
metadata:
  internal: true
---

# Open PR

Open the PR when the checks from AGENTS.md are green. If the change touches a published package in a way users notice, add a changeset first with the `changeset` skill.

## 1. Branch

Work on a feature branch. If you're on `main`, create one named after the main change, in kebab case. Branching from `HEAD` keeps any commits you made on `main`:

```sh
git switch -c <type>/<short-slug>   # e.g. feat/tree-get-entries-ancestors
```

If you're on a branch whose PR has merged (`gh pr list --head <branch> --state merged --json number,headRefOid`), start from the latest `main` instead. When `git rev-parse HEAD` isn't the PR's `headRefOid`, the commits after it are follow-up work the merge left out: carry them over.

```sh
git fetch origin main
git switch -c <type>/<short-slug> --no-track origin/main
git cherry-pick <headRefOid>..<merged branch>   # only when HEAD isn't the PR's head
```

In a **ticket stack** (one PR per ticket of a spec), each ticket gets its own branch, created from the previous ticket's branch (`git switch -c <branch>` while on it), or from `main` once that branch's PR has merged.

PRs are squash-merged, so a merge leaves the next branch carrying the previous ticket's original commits. Once the previous PR merges, move the next branch onto `main`:

```sh
git fetch origin main
git rebase --onto origin/main <previous ticket's branch> <branch>
```

When you open a PR off `main` while a ticket stack is open, test it against the stack before telling the user how the two interact: merge it into the stack's last branch on a throwaway branch and run `pnpm check`, since a merge without conflicts can still break a rebased branch. Tell the user what the rebase will need, then delete the throwaway branch.

When the stack needs that PR before its own PRs merge, merge `main` down the stack instead, with `.claude/skills/open-pr/merge-down-stack.sh main <first branch> … <last branch>`. Then push each branch (step 4).

## 2. Commit

Make atomic commits. A typical split:

1. The core change in `packages/*`, with its tests and changeset
2. Docs in `apps/website`
3. Usage in `examples/*`

A small change is one commit. Commits already on the branch, such as those from `/implement`, stay as they are; commit what's left. Stage by path (`git add <paths>`). You're done when `git status` shows nothing from the task.

Subjects are Conventional Commits with a scope, like the history:

```
feat(cms): add getEntries and getAncestors to trees
fix(cms): return the anchor node for a nested folder's first child
docs(website): document getEntries
feat(examples): breadcrumbs on doc pages
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`. Scopes: `cms`, `tooling`, `website`, `examples`. Breaking changes take `!`, as in `feat(cms)!: …`. Imperative, lowercase, no trailing period. Add a body only when the why isn't obvious from the subject.

Commit messages and PRs carry no `Co-Authored-By` trailers or "Generated with Claude Code" lines.

## 3. Review

`code-review` reads committed work, so review after committing, against the base (step 5). Alongside it, run `codex exec review --base <base> -o <scratchpad>/codex-verdict.md > /dev/null` in the background, and read its verdict from that file. Give `code-review`'s spec reviewer the scratchpad directory's path, and have it probe edge cases by running the code and name the probes it ran. A probe that has to sit in the repo to run is named `zz-probe-*`, which git ignores, and deleted afterwards. When the change reads or rewrites Markdown or MDX bodies, such as page Markdown, the table of contents or stats, or parses an `Accept` header, have the spec reviewer also run the probes in `docs/agents/markdown-probes.md`. When the spec or ticket says a published output doesn't change, have the spec reviewer run the same inputs through a `git worktree` of the base and through `HEAD`, report every difference, and remove the worktree afterwards. When the change alters how the website answers Markdown or HTML requests, have the spec reviewer also build the website and run `apps/website/scripts/probe-page-markdown.sh` against the Worker from `apps/website/scripts/dev-server.sh preview`, then `--dev` against a dev server from `dev-server.sh start`, and add a probe there for each case the change adds. Have it name the open issue each remaining failure belongs to. When the change alters what a page shows once its scripts run, such as on hydration, from a query string or on a not-found page, have the spec reviewer build the website and run `apps/website/scripts/check-pages-hydrate.sh` against the Worker from `dev-server.sh preview`, adding a page there for each kind the change adds, and inspect anything else with `dump-dom.sh`. When the change alters an app in `examples/*`, have the spec reviewer also check that its page under `apps/website/content/docs/examples/` still lists what the app covers. Give the spec reviewer the decisions the user took for this change, and the ticket's section of the "Decisions while implementing" comment, and have it name the spec and ticket lines they contradict.

Review whatever `/implement`'s review didn't cover: the whole change for a bug fix, or the commits made after it other than the fixes for its findings, such as retro improvements. Skip this step when nothing is left.

Fix each finding or skip it with a reason, get the checks green again, and commit the fixes. If a finding you can't resolve is still open, stop and report it to the user.

## 4. Push

Before pushing to a branch whose PR is already open, check that it still is: `gh pr view <number> --json state`. Commits pushed after a merge never reach `main`, so put them on a new branch, such as the next ticket's.

```sh
git push -u origin <branch>
```

Push without `--force`. The one exception is a ticket-stack branch you just moved onto `main` (step 1): push it with `--force-with-lease`. If a push is rejected, stop and tell the user.

## 5. Open the PR

```sh
gh pr create --base <base> --title "<title>" --body-file - <<'EOF'
<body>
EOF
```

The quoted heredoc keeps backticks in the body from running as shell commands.

**Base:** `main`. In a ticket stack, it's the previous ticket's branch while that branch's PR is unmerged. Once it merges, move the branch onto `main` (step 1) and retarget an open PR with `gh pr edit <number> --base main`.

**Title:** a Conventional Commit subject for the whole PR. PRs are squash-merged, so it becomes the commit on `main`.

**Body:** write it with the `pr` skill, naming the public APIs in backticks. Below the template, add:

- `Closes #<n>` for each spec and ticket issue the PR resolves.
- A one-line "Review" note when a review changed something worth knowing, or a finding was skipped that a reviewer might raise again.

**Landing a stack:** when the user asks to land a ticket stack as one PR, squash-merge its PRs from the last to the first, each into its base, so the first PR holds the whole stack. Closing keywords fire only on merges into `main`, so that PR's body closes every spec and ticket issue in the stack. Retitle it and rewrite its body to describe what the stack built, including any rename or reshape a later PR made.

## 6. Report

When the PR changes how the website answers Markdown or HTML requests, or what a page shows once its scripts run, probe its Cloudflare preview first: `dev-server.sh preview` runs the Worker on your build, and only the preview runs it on the build Workers Builds made, on Cloudflare's network:

1. Run `apps/website/scripts/preview-url.sh`, which waits for the pushed commit's Workers Builds build and prints its preview URL.
2. Run `apps/website/scripts/probe-page-markdown.sh <url>` and `apps/website/scripts/check-pages-hydrate.sh <url>`. When the ticket names scanner checks, also run `node apps/website/scripts/scan-agent-readiness.mjs <url> [path...]`.
3. Fix the failures the change causes. Each one left belongs to an open issue; name it.

Then report the PR URL, the list of commits, the branch name, and the preview's probe, page and scanner results.

Once the user merges such a PR, run the same checks on production: `preview-url.sh <merge commit>` waits for the production deploy and prints production's URL.
