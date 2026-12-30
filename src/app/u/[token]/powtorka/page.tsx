import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { getPracticeStreak, getStudentByToken } from "@/db/queries/student";
import { gameFor } from "@/features/games/subject";
import { ENGLISH } from "@/features/games/subjects/english";
import { GameRunner } from "@/features/games/ui/game-runner";
import { TrackOnMount } from "@/features/events/tracking";
import { ReviewDone } from "@/features/review/review-done";
import { buildReviewStage, REVIEW_STAGES } from "@/features/review/stages";
import { todayIso } from "@/lib/dates";

/** Daily review: `?etap=N` plays stage N; past the last stage it shows the finish screen. */
export default async function DailyReviewPage({ params, searchParams }: PageProps<"/u/[token]/powtorka">) {
  const { token } = await params;
  const { etap } = await searchParams;
  const student = await getStudentByToken(token);
  if (!student) notFound();

  const home = `/u/${token}`;
  const picker = `/u/${token}/cwiczenia`;
  const stage = await buildReviewStage(student.id, Number(etap) || 0);
  if (!stage) {
    return (
      <>
        <TrackOnMount name="review_completed" props={{}} />
        <ReviewDone home={home} picker={picker} streak={await getPracticeStreak(student.id, todayIso())} />
      </>
    );
  }

  const { game } = REVIEW_STAGES[stage.index];
  const following = REVIEW_STAGES[stage.index + 1];
  return (
    <GameRunner
      subject={ENGLISH}
      round={stage.round}
      roundKey={randomUUID()}
      ctx={{ token, game, isReview: true }}
      hasDyslexia={student.hasDyslexia}
      exitHref={home}
      summary={{
        title: `Powtórka dnia · ${stage.index + 1}/${REVIEW_STAGES.length} · ${gameFor(ENGLISH, game).name}`,
        pickerHref: picker,
        backHref: home,
        backLabel: "Strona główna",
        next: {
          href: `${home}/powtorka?etap=${stage.index + 1}`,
          label: following ? `Dalej: ${gameFor(ENGLISH, following.game).name}` : "Zakończ powtórkę",
        },
      }}
    />
  );
}
