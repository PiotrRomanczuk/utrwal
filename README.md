---
created: 2026-10-01
updated: 2026-12-30
---

# Utrwal

Aplikacja działa pod nazwą „Lesson Notes”.

Notatki z lekcji angielskiego i ćwiczenia dla uczniów. Nauczyciel prowadzi lekcje w panelu (`/teacher`), uczeń wchodzi przez własny tajny link (`/u/<token>`) bez logowania i ćwiczy na słówkach z lekcji.

## Stos

Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS v4, Drizzle ORM + Postgres (`pg`), zod, jose, react-markdown, Vitest, Playwright. Projekt UI: Claude Design, projekt „Lesson Notes” (tokeny w `src/app/globals.css`).

## Uruchomienie lokalne

```bash
cp .env.example .env.local      # uzupełnij SESSION_SECRET i TEACHER_PASSWORD
initdb -D .pgdata -U lesson --auth=trust -E UTF8 --locale=pl_PL.UTF-8   # tylko za pierwszym razem (anonimizacja wymaga polskiego ctype)
npm run db:start                # Postgres na porcie 54329 (dane w .pgdata)
createdb -h localhost -p 54329 -U lesson lesson_notes   # tylko za pierwszym razem
npm run db:migrate
npm run db:seed                 # UWAGA: nadpisuje lekcje przykładowej uczennicy; tylko dev
npm run dev -- -p 3100
```

## Materiały

Prawdziwe materiały i dane uczniów nie są w repozytorium. Aplikacja czyta je z `content/` (poza gitem) albo z katalogu w `CONTENT_DIR`; brakujący plik zastępuje mały przykład z `examples/` (`src/lib/content-file.ts`).

## Produkcja

Usługa systemd użytkownika i Postgres w Dockerze na domowym serwerze; jednostki i skrypt wdrożenia są w `ops/uwh/`, sekrety w pliku env poza repo.

## Komendy

| Komenda | Co robi |
| --- | --- |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run test` | Vitest (logika gier, odpowiedzi, Leitner, schematy) |
| `npm run test:e2e` | Playwright na prawdziwej bazie i serwerze dev |
| `npm run db:generate` / `db:migrate` | migracje Drizzle |
| `npm run import:lesson -- <imię> <plik.json>` | import lekcji z transkryptu jako szkic |
| `npm run check:lesson -- <plik.json> [kontekst.json]` | sprawdzenie JSON-a bez bazy: schemat + co dostaną gry |
| `npm run -s student:context -- <imię>` | JSON z poziomem ucznia, ostatnimi lekcjami i znanymi słówkami |
| `npm run vocab:import -- <plik.jsonl> [--dry-run]` | słownik EN–PL z poziomami CEFR do `vocab_entries` (upsert po haśle i części mowy, nic nie usuwa) |
| `npm run db:seed-programs -- <plik.json>` | stały termin, profil i program uczniów (upsert po imieniu i pozycji; plik z prawdziwymi danymi poza repo, wzór `examples/seed/programs.example.json`) |
| `npm run lesson:prepare -- --brief <brief.json> --out <katalog>` | szkic następnej lekcji z planem 60 min lokalnym modelem, z kontrolami A–D, bez bazy |

## Po lekcji

1. Z transkryptu powstaje plik JSON w formacie `lessonImport` (`src/features/lessons/lesson-schema.ts`, przykład: `examples/seed/student-2-kitchen.json`), w `content/lessons/` (poza gitem). `npm run check:lesson` pokazuje braki.
2. `npm run import:lesson -- Gosia lekcja.json` albo pole „Wklej JSON z transkryptu” w edytorze.
3. Nauczyciel przegląda szkic i klika „Opublikuj”.

## Gry

Fiszki (pudełka Leitnera), Quiz, Dopasowywanie, Memory, Luki i poprawianie błędów, Układanka zdań (zdania z luk i poprawek jako kafelki ze słowami), Transformacje na czas (luki w formacie „Zdanie. SŁOWO → zdanie z ___”, stoper bez limitu, czas zdania w zdarzeniu `item_timed`), Pisownia, Czasowniki nieregularne (wspólna talia `examples/seed/irregular-verbs.json`). Rundy są losowane na serwerze (`src/features/games/build-round.ts`), logika w `src/features/games/logic/`.

## Prywatność

Tylko imię ucznia. Strony `noindex`. Prywatna notatka nauczyciela nie jest wybierana w zapytaniach widoku ucznia (`src/db/queries/student.ts`). Link ucznia można unieważnić w panelu.
