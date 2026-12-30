@AGENTS.md

# Utrwal (Lesson Notes)

Read `README.md` first. This repository is public: no student data, no real teaching material, no private addresses. Real content lives in `content/` (gitignored), samples in `examples/`.

- Quality gates before every commit: `npm run lint && npm run typecheck && npm run test && npm run test:e2e`.
- Local Postgres lives in `.pgdata` (port 54329): `npm run db:start`.
- Student-facing queries live in `src/db/queries/student.ts` and must list columns explicitly; never select `teacher_notes_md` there.
- Store only a student's first name. Never commit `.env.local` or real student tokens.
- UI tokens come from the Claude Design project "Lesson Notes"; reuse `src/components/ui/*` and the token classes (`bg-surface`, `text-ink-2`, …).
- E-mails: send only through `src/lib/email/send.ts` (outbox files in dev/E2E, Resend in production). Mail templates in `src/features/newsletter/email/` are the one place with inline CSS (mail clients ignore stylesheets), exempt from the Tailwind-only rule.
- CEFR check of generated plans: `python3 -I scripts/cefr-vocab-check.py [--level B1|B2] <plan.md>` (default B1; the B2 thresholds are not calibrated yet); tests: `python3 -m unittest discover -s scripts/tests`.
