#!/usr/bin/env bash
# Tests ops/local/anonymize.sql against a throwaway postgres:16 container (Docker only, no production, no ssh):
# migrations + db:seed + db:seed-demo + db:seed-matura + ops/local/anonymize-fixture.sql, then
#   1. anonymize → the two acceptance queries from LR4 return 0, nothing personal is left;
#   2. a second run passes too (idempotent);
#   3. mutants (one rule removed) → the final check aborts the transaction and nothing is changed;
#   4. a column the rules do not list → the run stops before touching data;
#   5. inflected first names ("z Gosią", "Gosiu", "dla Gosi", "Markiem") are scrubbed too; a mutant without the
#      name stems anonymises "successfully" (the final check uses the same scrub) and ONLY the acceptance query catches it;
#   6. a database with locale 'C' (\m does not stand before "Ł", the final check cannot see it) → refused up front, nothing changed.
#
#   ops/local/test-anonymize.sh        (needs: docker, node_modules; port 54399, override with ANONYMIZE_TEST_PORT)
set -euo pipefail

cd "$(dirname "$0")/../.."
name="ln-anonymize-test-$$"
port="${ANONYMIZE_TEST_PORT:-54399}"
sql="ops/local/anonymize.sql"
work="$(mktemp -d -t ln-anonymize)"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$work"' EXIT

psql_in() { local db="$1"; shift; docker exec -i "$name" psql -U lesson -d "$db" -v ON_ERROR_STOP=1 -qtA "$@"; }
fail() { echo "FAIL: $*"; exit 1; }
count() { psql_in "$1" -c "$2"; }

docker run -d --rm --name "$name" -e POSTGRES_USER=lesson -e POSTGRES_PASSWORD=test -e POSTGRES_DB=lesson_notes \
  -p "127.0.0.1:${port}:5432" postgres:16 >/dev/null
until docker exec "$name" pg_isready -U lesson -d lesson_notes >/dev/null 2>&1; do sleep 1; done
sleep 2

export DATABASE_URL="postgres://lesson:test@127.0.0.1:${port}/lesson_notes"
for step in db:migrate db:seed db:seed-demo db:seed-matura; do npm run -s "$step" >/dev/null; done
psql_in lesson_notes < ops/local/anonymize-fixture.sql
psql_in postgres -c "create database pristine template lesson_notes" >/dev/null
fresh() { psql_in postgres -c "create database $1 template pristine" >/dev/null; }

# Rows of the scrub/scrubArray columns that still hold a form of Gosia, Marek or Łucja (stems "gosi", "mark", "łucj").
inflections_left() {
  count "$1" "select (select count(*) from program_steps where concat_ws(' ', title, theme, output) ~* '\\m(gosi|mark|łucj)')
    + (select count(*) from lessons where concat_ws(' ', title, notes_md, array_to_string(corrections, ' ')) ~* '\\m(gosi|mark|łucj)')
    + (select count(*) from exercises where concat_ws(' ', prompt, explanation, context, array_to_string(answers, ' '), array_to_string(options, ' ')) ~* '\\m(gosi|mark|łucj)')"
}

acceptance() {
  [ "$(count "$1" "select count(*) from students where first_name !~ '^Uczeń [0-9]+\$'")" = 0 ] || fail "$1: a real first name is left"
  [ "$(count "$1" "select count(*) from students where profile is not null")" = 0 ] || fail "$1: a profile is left"
  [ "$(count "$1" "select count(*) from bug_report_images")" = 0 ] || fail "$1: bug report images are left"
  [ "$(count "$1" "select count(*) from program_steps where title ~ 'Gosi' or theme ~ 'Gosi'")" = 0 ] || fail "$1: an inflected name is left in program_steps.title/theme"
  [ "$(inflections_left "$1")" = 0 ] || fail "$1: an inflected first name is left in a scrubbed column"
}

fresh run
[ "$(count run "select count(*) from students where first_name = 'Gosia'")" = 1 ] || fail "fixture has no real-looking data"
psql_in run < "$sql" || fail "anonymize.sql failed"
acceptance run
echo "ok  anonymised: acceptance queries = 0"
# Same call as ops/local/prod-to-local.sh: VACUUM cannot run inside a transaction block, so separate -c commands.
psql_in run -c "vacuum full" -c "checkpoint" || fail "vacuum full / checkpoint failed after anonymisation"
echo "ok  vacuum full + checkpoint run after the anonymisation"
psql_in run < "$sql" || fail "second run failed"
acceptance run
echo "ok  idempotent: second run passes"

# Mutant: replace one rule by a no-op, the final check must abort and roll back.
mutant() {
  local label="$1" from="$2" to="$3" db="mutant_$4" out
  fresh "$db"
  local body; body="$(<"$sql")"
  [[ "$body" == *"$from"* ]] || fail "mutant '$label': pattern not found in $sql"
  printf '%s\n' "${body//"$from"/$to}" > "$work/$db.sql"
  if out="$(psql_in "$db" < "$work/$db.sql" 2>&1)"; then fail "mutant '$label' was NOT stopped"; fi
  echo "$out" | grep -q "final check failed" || fail "mutant '$label' failed for another reason: $out"
  [ "$(count "$db" "select count(*) from students where first_name = 'Gosia'")" = 1 ] || fail "mutant '$label' left a half-done change"
  echo "ok  mutant '$label' → final check aborted the transaction, data untouched"
}
mutant "first_name rule removed" '"first_name" = n.new' '"first_name" = t."first_name"' 1
mutant "profile rule removed" '"profile" = null' '"profile" = t."profile"' 2
mutant "bug_report_images rule removed" 'delete from "bug_report_images";' 'select 1;' 3
mutant "real name left in notes" '"notes_md" = pg_temp.scrub(t."notes_md")' '"notes_md" = t."notes_md"' 4

# Mutant: name stems removed (only the exact word and its endings). The final check uses the same scrub, so the run
# passes; the acceptance query is the only thing that notices, and it must.
fresh mutant_stems
body="$(<"$sql")"
from="where length(b) >= 3;"
to="where length(b) >= 3 and b = old;"
[[ "$body" == *"$from"* ]] || fail "mutant 'no stems': pattern not found in $sql"
printf '%s\n' "${body//"$from"/$to}" > "$work/stems.sql"
psql_in mutant_stems < "$work/stems.sql" || fail "mutant 'no stems' should pass its own final check"
[ "$(inflections_left mutant_stems)" != 0 ] || fail "mutant 'no stems' was NOT caught by the acceptance query"
[ "$(count mutant_stems "select count(*) from program_steps where title ~ 'Gosi' or theme ~ 'Gosi'")" != 0 ] || fail "mutant 'no stems' left no 'Gosi' in program_steps"
echo "ok  mutant 'no stems' → only the acceptance query catches the leftover inflected names"

# Locale 'C' database: Polish letters are not word characters, so the scrub would skip "Łucji" and leave "Uczeń 1ą".
psql_in postgres -c "create database cloc template template0 locale 'C' encoding 'UTF8'" >/dev/null
docker exec "$name" pg_dump -U lesson pristine | psql_in cloc >/dev/null
[ "$(count cloc "select datctype from pg_database where datname = 'cloc'")" = "C" ] || fail "cloc is not a C-locale database"
if out="$(psql_in cloc < "$sql" 2>&1)"; then fail "a C-locale database was NOT refused"; fi
echo "$out" | grep -q "does not treat Polish letters as word characters" || fail "C-locale refusal has another reason: $out"
echo "$out" | grep -q "datctype\|ctype C" || fail "C-locale refusal does not name the ctype: $out"
[ "$(count cloc "select count(*) from students where first_name in ('Gosia', 'Marek', 'Łucja')")" = 3 ] || fail "C-locale refusal left a half-done change"
[ "$(count cloc "select count(*) from students where first_name ~ '^Uczeń'")" = 0 ] || fail "C-locale refusal changed students"
echo "ok  locale 'C' database → refused up front, nothing changed"

fresh unknown
psql_in unknown -c "alter table students add column surname text"
if out="$(psql_in unknown < "$sql" 2>&1)"; then fail "an unlisted column was not caught"; fi
echo "$out" | grep -q "students.surname" || fail "unlisted column error does not name the column: $out"
echo "ok  unlisted column students.surname → stopped before any change"
echo "All anonymisation checks passed."
