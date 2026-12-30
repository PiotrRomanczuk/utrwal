import { getLastActivity, getOverallAccuracy, type ItemAccuracy } from "@/db/queries/teacher";
import { GAMES } from "@/features/games/catalog";
import { formatActivity } from "@/lib/dates";

const REVIEW_BELOW = 70;
const MAX_ROWS = 15;

/** Overall accuracy, last practice and the words still below the review line (most-missed words live on the next-lesson card). */
export async function ProgressPanel({ studentId, accuracy }: { studentId: string; accuracy: ItemAccuracy[] }) {
  const [last, overall] = await Promise.all([
    getLastActivity(studentId),
    getOverallAccuracy(studentId),
  ]);
  const percent = overall.total ? Math.round((overall.correct / overall.total) * 100) : null;
  const toReview = accuracy.filter((row) => (row.correct / row.total) * 100 < REVIEW_BELOW);
  const gameName = GAMES.find((game) => game.slug === last?.game)?.name ?? last?.game;

  return (
    <section className="flex min-w-0 flex-[2_1_300px] flex-col gap-5">
      <div>
        <h2 className="section-title text-xl">Postęp</h2>
        <div className="grid grid-cols-2 gap-px border-b border-line bg-line">
          <div className="bg-bg py-3 pr-3">
            <div className="label-mono">Trafność</div>
            <div className="font-display text-3xl font-extrabold leading-[1.1]">{percent === null ? "–" : `${percent}%`}</div>
          </div>
          <div className="bg-bg p-3">
            <div className="label-mono">Ostatnio</div>
            <div className="mt-1 font-semibold leading-[1.3]">{last ? formatActivity(last.createdAt) : "jeszcze nie ćwiczył(a)"}</div>
            {last ? <div className="text-[0.8125rem] text-ink-2">{gameName}</div> : null}
          </div>
        </div>
      </div>
      {toReview.length ? (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Słowa do powtórki ({toReview.length}) · poniżej {REVIEW_BELOW}%</summary>
          <div className="mt-2">
            {toReview.slice(0, MAX_ROWS).map((row) => {
              const rowPercent = Math.round((row.correct / row.total) * 100);
              return (
                <div key={row.itemId} className="grid min-h-[30px] grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_64px] items-center gap-2.5 text-sm">
                  <span className="truncate">{row.en}</span>
                  <span className="h-1.5 overflow-hidden rounded-[3px] bg-line">
                    <span className="block h-full bg-rev" style={{ width: `${rowPercent}%` }} />
                  </span>
                  <span className="text-right font-mono text-[0.8125rem]">
                    {row.correct}/{row.total}
                  </span>
                </div>
              );
            })}
          </div>
        </details>
      ) : null}
    </section>
  );
}
