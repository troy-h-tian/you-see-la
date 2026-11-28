#!/usr/bin/env bash
# npm run db:test: applies supabase/migrations to a throwaway local Postgres, runs the pgTAP tests in
# supabase/tests/database, then seeds the fixture shops and checks the app reads the same shops
# from the database as from the bundled JSON, and plays an owner end to end through the owner
# page's client and the app's own repository (tests/ownerLinks.e2e.test.ts), and checks the
# pilot's events and unpublishing (tests/pilot.e2e.test.ts).
#
# With the Supabase CLI and Docker, `supabase test db` runs the same pgTAP files. This script is
# for machines without Docker: it needs Postgres 15 or later (initdb, pg_ctl, psql) and pgTAP.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
bin="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$bin/initdb" ] || bin="$(dirname "$(command -v initdb || echo /missing/initdb)")"
[ -x "$bin/initdb" ] || { echo "db:test: initdb not found; install Postgres or set PG_BIN" >&2; exit 1; }

work="$(mktemp -d)"
port="${PG_PORT:-54329}"
run=()
if [ "$(id -u)" = 0 ]; then
  chown postgres "$work"
  run=(runuser -u postgres --)
fi
cleanup() {
  "${run[@]}" "$bin/pg_ctl" -D "$work/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

"${run[@]}" "$bin/initdb" -D "$work/data" -U postgres -A trust >/dev/null
"${run[@]}" "$bin/pg_ctl" -D "$work/data" -o "-p $port -k $work -c listen_addresses=''" -l "$work/log" -w start >/dev/null
psql=("$bin/psql" -X -q -v ON_ERROR_STOP=1 -h "$work" -p "$port" -U postgres -d postgres)

"${psql[@]}" -f "$root/scripts/db/bootstrap.sql" >/dev/null
for migration in "$root"/supabase/migrations/*.sql; do
  "${psql[@]}" -f "$migration" >/dev/null
done
echo "db:test: applied $(ls "$root"/supabase/migrations/*.sql | wc -l) migration(s)"

failed=0
for test in "$root"/supabase/tests/database/*.sql; do
  output="$("${psql[@]}" -t -A -f "$test" 2>&1)" || failed=1
  if grep -qE '^not ok|^# Looks like|ERROR' <<<"$output"; then failed=1; fi
  echo "$output" | grep -E '^(ok|not ok|#|psql|ERROR)' | sed "s|^|$(basename "$test"): |"
done
[ "$failed" = 0 ] || { echo "db:test: pgTAP tests failed" >&2; exit 1; }

"${psql[@]}" -f "$root/supabase/seed.sql" >/dev/null
seeded="$("${psql[@]}" -t -A -c "select count(*) from public.public_shops")"
expected="$(node -e "console.log(require(process.argv[1]).length)" "$root/supabase/seed/shops.json")"
[ "$seeded" = "$expected" ] || { echo "db:test: public_shops has $seeded shops, supabase/seed/shops.json has $expected" >&2; exit 1; }
echo "db:test: supabase/seed.sql loads, $seeded shops in public_shops"
# The comparison and end-to-end tests below run on the fixture shops alone.
"${psql[@]}" -c "delete from public.shops" >/dev/null
seed="$work/seed.sql"
npx tsx "$root/scripts/seed/build-seed.ts" --shops "$root/supabase/tests/fixtures/shops.json" --out "$seed" >/dev/null
"${psql[@]}" -f "$seed" >/dev/null
rows="$work/public_shops.json"
"${psql[@]}" -t -A -c "set role anon; select coalesce(json_agg(p order by p.id), '[]') from public.public_shops p" >"$rows"
npx tsx "$root/scripts/db/compare.ts" "$rows" "$root/src/data/__fixtures__/shops.json"
e2e=0
e2e_output="$(OWNER_E2E_PSQL="${psql[*]}" npx jest --runInBand --verbose "$root/tests/ownerLinks.e2e.test.ts" "$root/tests/pilot.e2e.test.ts" 2>&1)" || e2e=1
grep -E "✓|✕|Tests:" <<<"$e2e_output" | sed 's|^ *|db:test: e2e: |'
[ "$e2e" = 0 ] || { echo "$e2e_output" | tail -40; echo "db:test: an end-to-end test failed" >&2; exit 1; }
echo "db:test: passed"
