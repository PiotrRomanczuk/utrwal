-- Fictional "real" data for ops/local/test-anonymize.sh: everything anonymize.sql must remove or rewrite,
-- on top of what `db:seed` already gives (a student named Gosia with two lessons). Nothing here is a real person.
update students set
  profile = '{"interests": ["football"], "errors": ["articles"]}'::jsonb,
  has_dyslexia = true,
  banner_text = 'Bravo Gosia!'
 where first_name <> 'Zosia';

insert into students (first_name, grade, access_token, has_dyslexia, profile, created_at)
values ('Łukasz', '3 LO', 'real-token-lukasz-aaaaaaaa', true, '{"notes": "dyslexia, sport"}', now() - interval '1 day');

update lessons set
  title = title || ' (Gosia)',
  notes_md = notes_md || E'\nGosia i Łukasz pracowały razem; gosia dobrze zna czasy.',
  corrections = corrections || array['Gosia: I have went → I have gone'],
  teacher_notes_md = 'Gosia gubi się przy Past Simple, rodzice pytają o postępy.',
  plan_md = 'Plan dla Gosi', rationale_md = 'Bo Gosia popełnia błędy',
  prep_report = '{"checks": ["A"]}'::jsonb
 where student_id = (select id from students where first_name = 'Gosia');

update tasks set answer_text = 'moja prywatna odpowiedź', text = text || ' Gosia, do it.' where position = 0;
update exercises set prompt = prompt || ' (Gosia)', answers = answers || array['Gosia'] where position = 0;
update attempts set answer = 'what the child typed';
insert into attempts (student_id, game, is_correct, answer)
  select id, 'gap', true, 'free text' from students where first_name = 'Gosia';
update events set props = '{"answer": "free text"}'::jsonb;
insert into events (actor, student_id, name, props)
  select 'student', id, 'game_finish', '{"typed": "x"}'::jsonb from students where first_name = 'Gosia';

insert into program_steps (student_id, position, title, theme, output, notes)
  select id, 99, 'Past Simple dla Gosi', 'koń Gosi', 'Gosia opowiada', 'rodzice proszą o więcej mówienia' from students where first_name = 'Gosia';
-- Inflected forms (U1a of review-ln-stos-r1): the whole-word rule alone leaves these behind.
insert into program_steps (student_id, position, title, theme, output)
  select id, 98, 'Rozmowa z Gosią', 'Gosiu, spróbuj jeszcze raz', 'Gosię pochwalono; książka Gosi' from students where first_name = 'Gosia';
insert into students (first_name, grade, access_token, created_at)
values ('Marek', '2 LO', 'real-token-marek-bbbbbbbbb', now() - interval '2 days');
insert into program_steps (student_id, position, title, theme, output)
  select id, 1, 'Lekcja z Markiem', 'Ćwiczenia dla Marka', 'Markowi się udało, Marek wie' from students where first_name = 'Marek';
insert into students (first_name, grade, access_token, created_at)
values ('Łucja', '1 LO', 'real-token-lucja-cccccccccc', now() - interval '3 days');
insert into program_steps (student_id, position, title, theme, output)
  select id, 1, 'Zadanie dla Łucji', 'Łucja czyta', 'Piosenka z Łucją' from students where first_name = 'Łucja';
update exercises set options = options || array['z Gosią', 'Markiem'] where position = 0;

insert into bug_reports (reporter, student_id, description, page_path, user_agent)
  select 'student', id, 'Gosia: nie działa', '/u/x', 'Mozilla/5.0 (iPhone)' from students where first_name = 'Gosia';
insert into bug_report_images (report_id, position, mime, bytes)
  select id, 0, 'image/png', '\x89504e47'::bytea from bug_reports;

insert into subscribers (email, source) values ('rodzic@example.com', 'home');
insert into newsletter_issues (week, subject, preheader, content, scheduled_for)
  values ('2026-11-23', 'Ściąga', 'tydzień', '{}'::jsonb, now());
insert into newsletter_sends (issue_id, subscriber_id) select i.id, s.id from newsletter_issues i, subscribers s;

insert into matura_attempts (student_id, item_id, answer, verdict)
  select s.id, mi.id, 'student answer', 'ok' from students s, matura_items mi where s.first_name = 'Gosia' limit 1;
