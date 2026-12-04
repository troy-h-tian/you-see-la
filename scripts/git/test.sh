#!/usr/bin/env bash
set -euo pipefail

scripts=$(cd "$(dirname "$0")" && pwd)
sandbox=$(mktemp -d)
trap 'rm -rf "$sandbox"' EXIT
export GIT_AUTHOR_NAME='Git workflow test' GIT_COMMITTER_NAME='Git workflow test'
export GIT_AUTHOR_EMAIL='git-fixture@example.invalid' GIT_COMMITTER_EMAIL='git-fixture@example.invalid'
export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
export WORKFLOW_TEST_LOG="$sandbox/commands"
mkdir "$sandbox/bin"

# Keep real Git operations. Stub package checks and GitHub PRs.
cat > "$sandbox/bin/npm" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
case "$*" in
  ci|'run check') ;;
  *) exit 1 ;;
esac
printf 'npm %s | %s | %s\n' "$*" "$(git branch --show-current)" "$(git rev-parse HEAD)" >> "$WORKFLOW_TEST_LOG"
node -e 'for (const p of ["package.json", "src/i18n/locales/en.json"]) JSON.parse(require("fs").readFileSync(p))'
MOCK
cat > "$sandbox/bin/gh" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ $1 == pr ]]
case "$2" in
  list) ;;
  create) printf 'PR created\n' ;;
  view)
    if [[ $* == *headRefOid* ]]; then
      git rev-parse "@{upstream}"
    else
      printf '1\n'
    fi
    ;;
  checks)
    if [[ $* == *'--json name --jq'* ]]; then
      head=$(git rev-parse "@{upstream}")
      if ! grep -Fxq "registration $head" "$WORKFLOW_TEST_LOG"; then
        printf 'registration %s\n' "$head" >> "$WORKFLOW_TEST_LOG"
        exit 1
      fi
    fi
    if [[ $* == *--json* ]]; then
      printf 'check\n'
    else
      head=$(git rev-parse "@{upstream}")
      grep -Fq "npm run check | $(git branch --show-current) | $head" "$WORKFLOW_TEST_LOG"
      printf 'ci %s\n' "$head" >> "$WORKFLOW_TEST_LOG"
    fi
    ;;
  merge)
    [[ $4 == --squash && $5 == --delete-branch && $6 == --match-head-commit ]]
    head=$(git rev-parse "@{upstream}")
    [[ $7 == "$head" ]]
    grep -Fxq "ci $head" "$WORKFLOW_TEST_LOG"
    git merge-base --is-ancestor origin/main "$head"
    branch=$(git branch --show-current)
    # Simulate the server squash with main as the only parent.
    merged=$(git show -s --format=%B "$head" | git commit-tree "$head^{tree}" -p origin/main)
    git push origin "$merged:refs/heads/main" ":refs/heads/$branch"
    ;;
  *) exit 1 ;;
esac
MOCK
chmod +x "$sandbox/bin/npm" "$sandbox/bin/gh"
export PATH="$sandbox/bin:$PATH"

git init -q --bare --initial-branch=main "$sandbox/origin.git"
git clone -q "$sandbox/origin.git" "$sandbox/first"
cd "$sandbox/first"
mkdir -p scripts/git src/i18n/locales
cp "$scripts/start.sh" "$scripts/finish.sh" "$scripts/merge-json.cjs" scripts/git/
printf '{"name":"git-workflow-test"}\n' > package.json
printf '{}\n' > src/i18n/locales/en.json
git add scripts/git/start.sh scripts/git/finish.sh scripts/git/merge-json.cjs package.json src/i18n/locales/en.json
git commit -qm '[P0] Establish workflow fixture'
git push -q -u origin main

git clone -q "$sandbox/origin.git" "$sandbox/second"
bash scripts/git/start.sh P1 task/package --needs P0
printf '{"name":"git-workflow-test","version":"1.0.0"}\n' > package.json
printf '{"language":"English"}\n' > src/i18n/locales/en.json
git add package.json src/i18n/locales/en.json
git commit -qm '[P1] Add package version'

cd "$sandbox/second"
bash scripts/git/start.sh P2 task/locale --needs P0
printf '{"welcome":"Welcome"}\n' > src/i18n/locales/en.json
git add src/i18n/locales/en.json
git commit -qm '[P2] Add locale key'
before_rebase=$(git rev-parse HEAD)

[[ ! -s "$WORKFLOW_TEST_LOG" ]] || { printf 'FAIL: task:start ran npm.\n' >&2; exit 1; }

(cd "$sandbox/first" && bash scripts/git/finish.sh P1)
bash scripts/git/finish.sh P2

[[ $(git branch --show-current) == main ]]
[[ -z $(git status --porcelain) ]]
git log -1 --format=%s | grep -Fxq '[P2] Add locale key'
git log -1 --format=%s HEAD^ | grep -Fxq '[P1] Add package version'
grep -Fq '"version":"1.0.0"' package.json
node -e 'const data = require("./src/i18n/locales/en.json"); if (data.welcome !== "Welcome" || data.language !== "English") process.exit(1)'
last_locale_check=$(grep '^npm run check | task/locale | ' "$WORKFLOW_TEST_LOG" | tail -n 1)
rebased=${last_locale_check##* }
[[ $rebased != "$before_rebase" ]]
grep -Fxq "npm ci | task/locale | $rebased" "$WORKFLOW_TEST_LOG"
grep -Fxq "ci $rebased" "$WORKFLOW_TEST_LOG"
grep -Fxq "npm run check | main | $(git rev-parse HEAD)" "$WORKFLOW_TEST_LOG"
printf 'PASS: both tasks retried check registration and merged. The second task rebased and CI verified its new SHA.\n'
