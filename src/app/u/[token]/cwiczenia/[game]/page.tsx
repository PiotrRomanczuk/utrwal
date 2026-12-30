import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { getPublishedLessons, getRecentlyMissedIds, getStudentByToken } from "@/db/queries/student";
import { buildRound, RETRYABLE_GAMES } from "@/features/games/build-round";
import { isGameSlug } from "@/features/games/catalog";
import { roundLength } from "@/features/games/rounds";
import { gameFor } from "@/features/games/subject";
import { ENGLISH } from "@/features/games/subjects/english";
import { parseOnlyIds, RETRY_LOCK_HOURS, unlockedIds } from "@/features/games/retry";
import { ALL_SCOPE, resolvePracticeScope } from "@/features/practice/scope";
import { GameRunner } from "@/features/games/ui/game-runner";
import { formatDayMonth } from "@/lib/dates";

/** `?tylko=` minus the ids still locked after a recent mistake; null when every one of them is locked. */
async function retryIds(studentId: string, requested: Set<string> | undefined): Promise<Set<string> | undefined | null> {
  if (!requested) return undefined;
  const missed = await getRecentlyMissedIds(studentId, RETRY_LOCK_HOURS);
  return unlockedIds(requested, missed, new Date()) ?? null;
}

export default async function GamePage({ params, searchParams }: PageProps<"/u/[token]/cwiczenia/[game]">) {
  const { token, game } = await params;
  const { lekcja, zakres, tylko } = await searchParams;
  const student = await getStudentByToken(token);
  if (!student || !isGameSlug(game)) notFound();

  const lessons = await getPublishedLessons(student.id);
  const chosen = resolvePracticeScope(lessons, { lekcja, zakres });
  const onlyIds = await retryIds(student.id, parseOnlyIds(tylko));
  const fallbackQuery = chosen.lesson ? `?lekcja=${chosen.lesson.id}` : lessons.length ? `?zakres=${ALL_SCOPE}` : "";
  if (onlyIds === null) redirect(`/u/${token}/cwiczenia${fallbackQuery}`);
  let round = await buildRound(game, student.id, chosen.lesson?.id, { onlyIds });
  // The default (newest lesson) may have nothing for this game; then the whole catalogue is used.
  const lesson = roundLength(round) === 0 && !chosen.isExplicit ? undefined : chosen.lesson;
  if (roundLength(round) === 0 && !chosen.isExplicit) round = await buildRound(game, student.id, undefined, { onlyIds });
  const query = lesson ? `?lekcja=${lesson.id}` : lessons.length ? `?zakres=${ALL_SCOPE}` : "";
  const pickerHref = `/u/${token}/cwiczenia${query}`;
  if (roundLength(round) === 0) redirect(pickerHref);

  const scope = [lesson ? `lekcja ${formatDayMonth(lesson.lessonDate)}` : "wszystko", onlyIds ? "błędne" : null].filter(Boolean).join(" · ");
  const gameHref = `/u/${token}/cwiczenia/${game}${query}`;
  return (
    <GameRunner
      subject={ENGLISH}
      round={round}
      roundKey={randomUUID()}
      ctx={{ token, game, lessonId: lesson?.id }}
      hasDyslexia={student.hasDyslexia}
      exitHref={pickerHref}
      summary={{
        title: `${gameFor(ENGLISH, game).name} · ${scope}`,
        pickerHref,
        backHref: lesson ? `/u/${token}/lekcje/${lesson.id}` : `/u/${token}`,
        backLabel: lesson ? "Wróć do lekcji" : "Strona główna",
        retryHref: RETRYABLE_GAMES.includes(game) ? gameHref : undefined,
      }}
    />
  );
}
