#!/usr/bin/env bash
# Copies the production database (uwh) into the local one, so a lesson can be walked through as the
# student without touching real progress. The copy is ANONYMISED (LR4 of the 2026-11-17 RODO audit:
# the data are a child's name, dyslexia flag, profile, teacher notes, answers and bug-report screenshots).
#
#   ops/local/prod-to-local.sh
#
# What happens, in this order:
#   1. pg_dump runs on uwh and is piped straight into the local database. Nothing is saved on uwh (the old
#      ~/backups/lesson-notes/<date>-<label>.sql.gz step is gone; manual dumps made on uwh by hand have
#      their own retention there) and nothing is written to a file on this Mac.
#   2. ops/local/anonymize.sql runs in ONE transaction: first names → "Uczeń N", profile / teacher notes /
#      answers / dyslexia flag / bug-report text and screenshots / mailing list wiped, first names scrubbed
#      from free text, fresh access tokens (real student links never work against the copy), then a final
#      check that aborts the transaction if anything real survived. See ops/local/README.md.
#   3. vacuum full + checkpoint remove the pre-anonymisation row versions from the tables. Limits: the copy is
#      anonymised in the same run and nothing is written on uwh, but on the Mac the real rows existed in the local
#      cluster for the length of the run; recycled WAL segments and free disk blocks are not wiped (FileVault is
#      the protection there).
#   4. If anything fails after the load started, the local public schema is dropped, so a copy with real
#      data is never left behind.
#
# Needs: ssh alias `uwh`, local Postgres running (`npm run db:start`), DATABASE_URL in .env.local
# pointing at this machine (the script refuses any other host: it drops and recreates tables).
#
# Two guards run before anything is loaded or dropped (review-ln-stos-r1 U1b): the script runs only on macOS
# (uwh hosts production, where "localhost" IS production), and the local Postgres must not be the same cluster
# as production: `system_identifier` (pg_control_system()) is compared with the one on uwh. Equal, unreadable
# or empty → refusal, and the script exits without cleaning up (nothing was loaded, so nothing is dropped).
# Tested without any host by ops/local/test-prod-guard.sh (fake ssh and psql in PATH).
set -euo pipefail

cd "$(dirname "$0")/../.."

database_url="$(grep -o '^DATABASE_URL=.*' .env.local | cut -d= -f2-)"
[ -n "$database_url" ] || { echo "DATABASE_URL missing in .env.local"; exit 1; }
case "$database_url" in
  *@localhost[:/]*|*@127.0.0.1[:/]*|*@\[::1\][:/]*|*host=/*) ;;
  *) echo "DATABASE_URL in .env.local does not point at this machine; refusing to overwrite it"; exit 1 ;;
esac

[ "$(uname)" = Darwin ] || { echo "Not macOS: this script copies production onto a laptop and must not run on a server; refusing"; exit 1; }

sysid_sql="select system_identifier from pg_control_system()"
local_id="$(psql "$database_url" -tAc "$sysid_sql" 2>/dev/null | tr -d '[:space:]')" || local_id=""
[ -n "$local_id" ] || { echo "Cannot read the local Postgres system_identifier (is it running? npm run db:start); refusing"; exit 1; }
remote_id="$(ssh -o BatchMode=yes -o ConnectTimeout=10 uwh "docker exec lesson_notes_db sh -c 'psql -U \$POSTGRES_USER -d \$POSTGRES_DB -tAc \"$sysid_sql\"'" 2>/dev/null | tr -d '[:space:]')" || remote_id=""
[ -n "$remote_id" ] || { echo "Cannot read production's system_identifier over ssh; refusing (cannot prove the local database is not production)"; exit 1; }
[ "$local_id" != "$remote_id" ] || { echo "The local DATABASE_URL points at the production cluster (same system_identifier); refusing, nothing was touched"; exit 1; }

load_started=""
finished=""
load_log="$(mktemp -t lesson-notes-load)"
cleanup() {
  rm -f "$load_log"
  if [ -n "$load_started" ] && [ -z "$finished" ]; then
    echo "Failed after the load started: wiping the local copy so no unanonymised data stays here"
    psql "$database_url" -qc "drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public" || \
      echo "WIPE FAILED: drop the local database by hand (npm run db:stop; remove .pgdata)"
  fi
}
trap cleanup EXIT

echo "Streaming production (pg_dump on uwh) into the local database"
load_started=1
set +e
ssh uwh "docker exec lesson_notes_db sh -c 'pg_dump -U \$POSTGRES_USER --clean --if-exists \$POSTGRES_DB'" \
  | psql "$database_url" -q -v ON_ERROR_STOP=0 > "$load_log" 2>&1
statuses=("${PIPESTATUS[@]}")
set -e
grep -v "does not exist, skipping" "$load_log" || true
[ "${statuses[0]}" -eq 0 ] || { echo "pg_dump over ssh failed (exit ${statuses[0]})"; exit 1; }

echo "Anonymising (one transaction, final check inside)"
psql "$database_url" -q -v ON_ERROR_STOP=1 -f ops/local/anonymize.sql
psql "$database_url" -q -v ON_ERROR_STOP=1 -c "vacuum full" -c "checkpoint"

finished=1
psql "$database_url" -tAc "select 'students: ' || count(*) from students union all select 'lessons: ' || count(*) from lessons"
echo "Done. Local DB = production as of $(date +%Y-%m-%d-%H%M), anonymised, with new tokens. Students are \"Uczeń N\"; ask the teacher panel for their links."
