-- Final check of ops/local/anonymize.sql, written by hand and NOT generated from rules.ts: it is the
-- independent second opinion. Runs inside the same transaction; a single failure raises and rolls the
-- whole anonymisation back, so a copy with real student data is never committed.
do $$
declare
  failures text[] := '{}';
begin
  if (select count(*) from students where first_name !~ '^Uczeń [0-9]+$') > 0 then failures := array_append(failures, 'students.first_name'); end if;
  if (select count(*) from students where profile is not null) > 0 then failures := array_append(failures, 'students.profile'); end if;
  if (select count(*) from students where has_dyslexia or banner_text is not null) > 0 then failures := array_append(failures, 'students.has_dyslexia/banner_text'); end if;
  if (select count(*) from students s join _old_tokens o using (id) where s.access_token = o.access_token) > 0 then failures := array_append(failures, 'students.access_token'); end if;
  if (select count(*) from lessons where teacher_notes_md <> '' or plan_md <> '' or rationale_md <> '' or prep_report is not null) > 0 then failures := array_append(failures, 'lessons.teacher-only'); end if;
  if (select count(*) from tasks where answer_text is not null) > 0 then failures := array_append(failures, 'tasks.answer_text'); end if;
  if (select count(*) from attempts where answer is not null) > 0 then failures := array_append(failures, 'attempts.answer'); end if;
  if (select count(*) from matura_attempts where answer <> '') > 0 then failures := array_append(failures, 'matura_attempts.answer'); end if;
  if (select count(*) from events where props <> '{}'::jsonb) > 0 then failures := array_append(failures, 'events.props'); end if;
  if (select count(*) from program_steps where notes <> '') > 0 then failures := array_append(failures, 'program_steps.notes'); end if;
  if (select count(*) from bug_report_images) > 0 then failures := array_append(failures, 'bug_report_images'); end if;
  if (select count(*) from bug_reports where description <> '' or user_agent <> '') > 0 then failures := array_append(failures, 'bug_reports.description/user_agent'); end if;
  if (select count(*) from subscribers) + (select count(*) from newsletter_sends) > 0 then failures := array_append(failures, 'subscribers'); end if;
  -- Scrubbing is idempotent: any free text it would still change holds a real first name (or a form of it).
  -- Every column the rules mark scrub / scrubArray is listed here.
  if (select count(*) from lessons where notes_md is distinct from pg_temp.scrub(notes_md) or title is distinct from pg_temp.scrub(title)
        or corrections is distinct from pg_temp.scrub_array(corrections)) > 0 then failures := array_append(failures, 'lessons.notes_md/title/corrections (real name left)'); end if;
  if (select count(*) from items where example is distinct from pg_temp.scrub(example)) > 0 then failures := array_append(failures, 'items.example (real name left)'); end if;
  if (select count(*) from exercises where prompt is distinct from pg_temp.scrub(prompt) or explanation is distinct from pg_temp.scrub(explanation)
        or context is distinct from pg_temp.scrub(context) or answers is distinct from pg_temp.scrub_array(answers)
        or options is distinct from pg_temp.scrub_array(options)) > 0 then failures := array_append(failures, 'exercises.prompt/explanation/context/answers/options (real name left)'); end if;
  if (select count(*) from tasks where text is distinct from pg_temp.scrub(text)) > 0 then failures := array_append(failures, 'tasks.text (real name left)'); end if;
  if (select count(*) from program_steps where title is distinct from pg_temp.scrub(title) or theme is distinct from pg_temp.scrub(theme)
        or output is distinct from pg_temp.scrub(output)) > 0 then failures := array_append(failures, 'program_steps.title/theme/output (real name left)'); end if;
  if cardinality(failures) > 0 then
    raise exception 'anonymize: final check failed, transaction aborted: %', array_to_string(failures, ', ');
  end if;
end $$;
