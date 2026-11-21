#!/usr/bin/env bash
set -euo pipefail

die() { printf 'task:finish: %s\n' "$*" >&2; exit 1; }
step() { printf 'task:finish: %s\n' "$*"; }
clean() { [[ -z $(git status --porcelain) ]] || die 'Working tree must be clean.'; }

[[ $# -eq 1 && $1 =~ ^P[0-9]+$ ]] || die 'Usage: npm run task:finish -- <P#>'
prompt=$1
cd "$(git rev-parse --show-toplevel)"
branch=$(git symbolic-ref --quiet --short HEAD) || die 'Check out your task branch.'
[[ $branch != main ]] || die 'Run from your task branch.'
command -v gh >/dev/null || die 'GitHub CLI is required.'

step 'Check the task branch and working tree'
npm run check || die 'The task branch failed checks.'
clean

while :; do
  step 'Fetch and rebase onto origin/main'
  git fetch origin || die 'Fetching origin failed.'
  base=$(git rev-parse origin/main)
  remote_head=$(git ls-remote --heads origin "refs/heads/$branch") ||
    die 'Could not read the remote task branch.'
  remote_head=${remote_head%%[[:space:]]*}
  if [[ -n $remote_head ]] && ! git merge-base --is-ancestor "$remote_head" HEAD; then
    die 'The remote branch contains work missing locally.'
  fi

  if ! git rebase origin/main; then
    while [[ -n $(git diff --name-only --diff-filter=U) ]]; do
      step 'Merge independent JSON key changes'
      lock_conflict=false
      while IFS= read -r -d '' conflict; do
        case "$conflict" in
          package-lock.json)
            lock_conflict=true
            git checkout --ours -- "$conflict" || die 'Could not restore main’s lockfile.'
            ;;
          *.json)
            if ! node scripts/git/merge-json.cjs "$conflict"; then
              git rebase --abort || die 'Could not abort the rebase.'
              die "Resolve the overlapping changes in $conflict and rerun task:finish."
            fi
            git add -- "$conflict" || die "Could not stage $conflict."
            ;;
          *)
            git rebase --abort || die 'Could not abort the rebase.'
            die "Resolve the conflict in $conflict and rerun task:finish."
            ;;
        esac
      done < <(git diff --name-only --diff-filter=U -z)
      if "$lock_conflict"; then
        step 'Regenerate the lockfile starting from main’s version'
        npm install || die 'Could not regenerate the lockfile. Finish or abort the rebase.'
        git add -- package-lock.json || die 'Could not stage the regenerated lockfile.'
      fi
      GIT_EDITOR=true git rebase --continue && break
    done
    [[ ! -d $(git rev-parse --git-path rebase-merge) && ! -d $(git rev-parse --git-path rebase-apply) ]] ||
      die 'Rebase stopped. Resolve or abort it before rerunning.'
  fi

  step 'Install locked dependencies and check the rebased branch'
  npm ci && npm run check || die 'The rebased task branch failed checks.'
  clean
  head=$(git rev-parse HEAD)
  [[ $head != "$base" ]] || die 'The branch has no changes to merge.'
  title=$(git log -1 --format=%s)
  [[ $title == "[$prompt] "* ]] || die "The last commit subject must start with [$prompt]."

  step "Push $branch with a lease"
  git push --force-with-lease="refs/heads/$branch:$remote_head" -u origin "$branch" ||
    die 'Push failed. Check authentication and whether the task branch changed.'

  step 'Open or update the pull request'
  number=$(gh pr list --base main --head "$branch" --state open --json number --jq '.[0].number // empty') ||
    die 'Could not read the GitHub pull requests.'
  if [[ -z $number ]]; then
    body=$(git log -1 --format=%b)
    gh pr create --base main --head "$branch" --title "$title" --body "$body" ||
      die 'Could not create the pull request.'
    number=$(gh pr view "$branch" --json number --jq .number) || die 'Could not identify the new pull request.'
  else
    gh pr edit "$number" --title "$title" || die 'Could not update the pull request.'
  fi

  step 'Wait for GitHub CI and verify the tested commit'
  registered_check=
  for attempt in {1..30}; do
    registered_check=$(gh pr checks "$number" --json name --jq '.[] | select(.name == "check") | .name' 2>/dev/null) || true
    [[ $registered_check == check ]] && break
    sleep 2
  done
  [[ $registered_check == check ]] || die 'GitHub did not register the check job. Rerun task:finish after checking Actions.'
  gh pr checks "$number" --watch --required || {
    # GitHub Free private repositories can lack required checks.
    gh pr checks "$number" --watch || die 'CI failed. Fix, commit and rerun task:finish.'
  }
  passing_check=$(gh pr checks "$number" --json name,state --jq '.[] | select(.name == "check" and .state == "SUCCESS") | .name') ||
    die 'Could not verify CI status.'
  [[ $passing_check == check ]] || die 'The check job did not succeed.'
  [[ $(gh pr view "$number" --json headRefOid --jq .headRefOid) == "$head" ]] ||
    die 'The pull request head changed during CI.'

  step 'Confirm main is current and merge the tested commit'
  git fetch origin || die 'Could not recheck main.'
  if [[ $(git rev-parse origin/main) != "$base" ]]; then
    step 'Main moved. Rebase and recheck.'
    continue
  fi
  if gh pr merge "$number" --squash --delete-branch --match-head-commit "$head"; then
    break
  fi
  git fetch origin || die 'Could not diagnose the merge failure.'
  [[ $(git rev-parse origin/main) != "$base" ]] || die 'GitHub refused the merge.'
done

step 'Fast-forward local main and check the merge'
git switch main && git pull --ff-only origin main || die 'Could not fast-forward local main.'
if ! npm ci || ! npm run check; then
  git switch -c "fix/$prompt-post-merge" || die "Merged main failed. Could not create fix/$prompt-post-merge."
  die "Merged main failed. Fix it on fix/$prompt-post-merge and run task:finish again."
fi

if [[ -n ${TASK_TAG:-} ]]; then
  step "Tag the verified main commit as $TASK_TAG"
  git tag "$TASK_TAG" && git push origin "refs/tags/$TASK_TAG" || die 'Could not create and push the requested tag.'
fi
