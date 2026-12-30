#!/usr/bin/env bash
# Tests the production guards of ops/local/prod-to-local.sh WITHOUT any host: `ssh`, `psql` and `uname` are fakes
# in a throwaway PATH directory, the script runs from a copy in a temp tree. No Docker, no network, no ssh to uwh.
#
#   ops/local/test-prod-guard.sh [script-to-test]    (default: ops/local/prod-to-local.sh next to this file)
#
# Cases: same system_identifier → refuses, no `drop`, no load, no -f anonymize.sql; ssh fails / empty answer /
# not Darwin → refuses the same way; different identifiers → goes on (the fake psql logs the anonymize.sql run).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
script="${1:-$here/prod-to-local.sh}"
work="$(mktemp -d -t ln-prod-guard)"
trap 'rm -rf "$work"' EXIT
fail() { echo "FAIL: $*"; exit 1; }

mkdir -p "$work/tree/ops/local" "$work/bin"
cp "$script" "$work/tree/ops/local/prod-to-local.sh"
echo "-- fake" > "$work/tree/ops/local/anonymize.sql"
echo "DATABASE_URL=postgres://lesson:x@127.0.0.1:54329/lesson_notes" > "$work/tree/.env.local"

# Fakes. FAKE_* env vars steer them; every call is appended to $FAKE_LOG.
cat > "$work/bin/psql" <<'FAKE'
#!/usr/bin/env bash
echo "psql $*" >> "$FAKE_LOG"
case "$*" in *system_identifier*) printf ' %s \n' "$FAKE_LOCAL_ID"; exit 0 ;; esac
case "$*" in *" -f "*|*" -tAc "*|*" -c "*) ;; *) cat > /dev/null ;; esac   # only the piped dump has stdin
case "$*" in *"select 'students: '"*) echo "students: 1"; echo "lessons: 1" ;; esac
exit 0
FAKE
cat > "$work/bin/ssh" <<'FAKE'
#!/usr/bin/env bash
echo "ssh $*" >> "$FAKE_LOG"
[ "${FAKE_SSH_FAIL:-}" != 1 ] || exit 255
case "$*" in *system_identifier*) printf '%s\n' "$FAKE_REMOTE_ID"; exit 0 ;; esac
echo "-- fake dump"
FAKE
cat > "$work/bin/uname" <<'FAKE'
#!/usr/bin/env bash
echo "${FAKE_UNAME:-Darwin}"
FAKE
chmod +x "$work/bin/"*

run() { # env assignments as arguments; sets $out and $status
  : > "$work/log"
  set +e
  out="$(cd "$work/tree" && env PATH="$work/bin:$PATH" FAKE_LOG="$work/log" "$@" bash ops/local/prod-to-local.sh 2>&1)"
  status=$?
  set -e
}
refused() { # case name; the run must have refused without touching the database
  [ "$status" -ne 0 ] || fail "$1: the script went on (exit 0)"
  ! grep -qi 'drop' "$work/log" || fail "$1: a drop reached psql: $(grep -i drop "$work/log")"
  ! grep -q -- ' -f ops/local/anonymize.sql' "$work/log" || fail "$1: anonymize.sql ran"
  ! grep -q 'pg_dump' "$work/log" || fail "$1: the production dump was started"
  echo "ok  $1 → refused, no drop, nothing loaded"
}

run FAKE_LOCAL_ID=7000000000000000001 FAKE_REMOTE_ID=7000000000000000001
echo "$out" | grep -q 'same system_identifier' || fail "same identifier: refusal message missing: $out"
refused "same system_identifier (local DATABASE_URL = production)"

run FAKE_LOCAL_ID=7000000000000000001 FAKE_REMOTE_ID=7000000000000000001 FAKE_UNAME=Linux
echo "$out" | grep -q 'Not macOS' || fail "Linux: refusal message missing: $out"
refused "not Darwin"

run FAKE_LOCAL_ID=7000000000000000001 FAKE_REMOTE_ID=7000000000000000002 FAKE_SSH_FAIL=1
refused "ssh to uwh fails (cannot prove it is not production)"

run FAKE_LOCAL_ID=7000000000000000001 FAKE_REMOTE_ID=
refused "empty answer from production"

run FAKE_LOCAL_ID= FAKE_REMOTE_ID=7000000000000000002
refused "local Postgres unreadable"

run FAKE_LOCAL_ID=7000000000000000001 FAKE_REMOTE_ID=7000000000000000002
[ "$status" -eq 0 ] || fail "different identifiers: the script stopped (exit $status): $out"
grep -q 'pg_dump' "$work/log" || fail "different identifiers: the dump did not start"
grep -q -- ' -f ops/local/anonymize.sql' "$work/log" || fail "different identifiers: anonymize.sql did not run"
echo "ok  different system_identifier → goes on to the load and the anonymisation"
anon_line="$(grep -n -- ' -f ops/local/anonymize.sql' "$work/log" | head -1 | cut -d: -f1)"
vac_line="$(grep -n 'vacuum full' "$work/log" | head -1 | cut -d: -f1)"
[ -n "$vac_line" ] && [ "$vac_line" -gt "$anon_line" ] || fail "vacuum full did not run after anonymize.sql"
echo "ok  vacuum full + checkpoint run after the anonymisation"
! grep -q 'vacuum[^|]*;' "$work/log" || fail "vacuum and checkpoint are joined by a semicolon (one implicit transaction): $(grep 'vacuum' "$work/log")"
grep -q -- '-c vacuum full -c checkpoint' "$work/log" || fail "vacuum full and checkpoint are not separate -c commands"
echo "ok  vacuum full and checkpoint are separate psql commands"
echo "All prod-guard checks passed."
