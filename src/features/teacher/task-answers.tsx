import Link from "next/link";
import type { TaskAnswerRow } from "@/db/queries/teacher";
import { formatActivity } from "@/lib/dates";

/** Written homework answers the student has handed in, each linked to its lesson. */
export function TaskAnswers({ answers }: { answers: TaskAnswerRow[] }) {
  if (answers.length === 0) return null;
  return (
    <section>
      <h2 className="section-title text-xl">Odpowiedzi do zadań</h2>
      <ul className="flex flex-col">
        {answers.map((answer) => (
          <li key={answer.id} className="flex flex-col gap-1.5 border-b border-line py-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-small text-ink-2">
              <Link href={`/teacher/lessons/${answer.lessonId}`} className="font-semibold underline-offset-2 hover:underline">
                {answer.taskText}
              </Link>
              <span className="font-mono text-[0.8125rem]">{formatActivity(answer.answeredAt)}</span>
            </div>
            <p className="whitespace-pre-wrap leading-[1.55]">{answer.answerText}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
