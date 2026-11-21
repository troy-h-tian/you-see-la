#!/usr/bin/env bash
set -euo pipefail

die() { printf 'task:start: %s\n' "$*" >&2; exit 1; }
step() { printf 'task:start: %s\n' "$*"; }

[[ $# -eq 2 || ( $# -eq 4 && ${3:-} == --needs ) ]] ||
  die 'Usage: npm run task:start -- <P#> <branch> [--needs <P#,...>]'
prompt=$1
branch=$2
needs=${4:-}
[[ $prompt =~ ^P[0-9]+$ ]] || die "Invalid prompt: $prompt"
[[ $branch != main ]] || die 'Choose a task branch other than main.'
git check-ref-format --branch "$branch" >/dev/null || die "Invalid branch: $branch"
if [[ $# -eq 4 && ! $needs =~ ^P[0-9]+(,P[0-9]+)*$ ]]; then
  die "Invalid prerequisite list: $needs"
fi

cd "$(git rev-parse --show-toplevel)"
step 'Check the working tree'
[[ -z $(git status --porcelain) ]] || die 'Commit or remove local changes first.'

step 'Fetch origin and fast-forward main'
git fetch origin --prune || die 'Fetching origin failed.'
git switch main || die 'Could not switch to main.'
git pull --ff-only origin main || die 'Main could not fast-forward.'
[[ $(git rev-parse HEAD) == "$(git rev-parse origin/main)" ]] ||
  die 'Local main has commits missing from origin/main.'

step 'Check prerequisite prompts'
IFS=, read -r -a prerequisites <<< "$needs"
if [[ -n $needs ]]; then
  subjects=$(git log --format=%s origin/main)
  for prerequisite in "${prerequisites[@]}"; do
    grep -q "^\[${prerequisite}\]" <<< "$subjects" ||
      die "Missing prerequisite on origin/main: $prerequisite"
  done
fi

step 'Install dependencies and check main'
npm ci && npm run check || die 'Main is failing.'
step "Create or update $branch"
if git show-ref --verify --quiet "refs/heads/$branch"; then
  git switch "$branch" || die "Cannot switch to $branch."
  git rebase main || die "Could not rebase $branch onto main. Resolve or abort the rebase."
else
  git switch -c "$branch" main || die "Could not create $branch."
fi
