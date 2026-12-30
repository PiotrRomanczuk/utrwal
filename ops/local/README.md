---
created: 2026-12-01
updated: 2026-12-18
---

# ops/local — production copy on the Mac, anonymised

`prod-to-local.sh` copies production into the local database so a lesson can be walked through as the
student. The data are a child's: since LR4 (RODO audit 2026-11-17, `~/Obsidian/MainCV-Planner/3-Zasoby/analysis/2026-11-17-ln-sh-rodo.md`)
the copy is anonymised in the same run; nothing is written on uwh. On the Mac the real rows existed in the local cluster for the length of the run: `vacuum full` + `checkpoint` remove them from the tables, but recycled WAL segments and free disk blocks are not wiped (FileVault is the protection there).

| File | What |
| --- | --- |
| `prod-to-local.sh` | `pg_dump` on uwh streamed into the local DB → `anonymize.sql` → on any failure the local `public` schema is dropped. Refuses a `DATABASE_URL` that is not this machine, a host that is not macOS, and a local Postgres whose `system_identifier` equals production's (uwh hosts production on "localhost"); refuses before anything is loaded or dropped. |
| `anonymize.sql` | **Generated** (`npm run -s anonymize:sql > ops/local/anonymize.sql`) from `src/db/anonymize/rules.ts` + `anonymize-verify.sql`. One transaction. |
| `anonymize-verify.sql` | Hand-written final check, independent of the rules; any hit raises and rolls the whole transaction back. |
| `anonymize-fixture.sql`, `test-anonymize.sh` | Docker test (`postgres:16`, port 54399): seed + fictional "real" data → anonymise twice → mutants → inflected names → unlisted column. |
| `test-prod-guard.sh` | Tests the guards of `prod-to-local.sh` with a fake `ssh`, `psql` and `uname` (no Docker, no host). |

## What is anonymised, and why

| Data | Becomes |
| --- | --- |
| `students.first_name` | `Uczeń N` (N = `row_number()` by `created_at, id`) |
| `students.profile`, `banner_text`, `lessons.prep_report`, `tasks.answer_text`, `attempts.answer` | `NULL` |
| `students.has_dyslexia` (health data, art. 9) | `false` |
| `lessons.teacher_notes_md`, `plan_md`, `rationale_md`, `program_steps.notes`, `matura_attempts.answer`, `bug_reports.description`, `user_agent` | `''` |
| `events.props` | `{}` |
| `bug_report_images`, `subscribers`, `newsletter_sends` | rows deleted |
| first name inside lesson text (`title`, `notes_md`, `corrections`, items' examples, exercise prompts, answers, options, explanations, context, task text, program steps) | pseudonym (the word and its Polish inflected forms, any case) |
| `students.access_token` | fresh random token (real links never work against the copy) |

Limits: the name scrub matches the first name, its stems (Gosia → Gosi, Marek → Mark) and the case endings
(Gosią, Gosiu, Markiem, Markowi); a base shorter than 3 characters (e.g. Ola → "Ol") matches only as a whole word,
and a stem equal to an ordinary word ("Mark", "Ani") also scrubs that word: over-scrubbing is the safe side.
A nickname or a diminutive that is not a stem of the first name (Gosia ↔ Małgosia) is not caught. The final check
uses the same function as the scrub, so it cannot see a missing form: `test-anonymize.sh` has an acceptance query
for that. The teaching texts are otherwise kept because the walkthrough needs them. The real names exist only in
a temp table that disappears at `COMMIT`.

## Adding a column

`src/db/anonymize/anonymize.test.ts` (part of `npm test`) fails when a Drizzle column has no entry in
`rules.ts`. Classify it (`keep` only if it is not about a person), then regenerate:
`npm run -s anonymize:sql > ops/local/anonymize.sql` (the test also fails when the committed SQL is stale).
At run time `anonymize.sql` also stops when the database has a column the rules do not list (prod ahead of this repo).

## Manual dumps on uwh

The script no longer writes `~/backups/lesson-notes/*.sql.gz`. Dumps made by hand on uwh have their own
retention there (open point, see the LR4 task); the old files from earlier runs are still on uwh.
