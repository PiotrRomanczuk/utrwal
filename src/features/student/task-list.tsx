"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { findGame, type GameSlug } from "@/features/games/catalog";
import { toggleTask } from "@/features/practice/actions";
import { submitTaskAnswer } from "@/features/practice/task-answer-actions";
import { TaskAnswerBox } from "./task-answer-box";
import { isDemoToken } from "@/lib/demo";
import { TaskText } from "./task-text";

export type Task = { id: string; lessonId: string; text: string; game: GameSlug | null; isDone: boolean; answer: string | null };

/** isPreview: the teacher's draft preview; ticks stay in the tab and game links become plain labels. */
type Props = { token: string; tasks: Task[]; title?: string; isPreview?: boolean };

export function TaskList({ token, tasks, title = "Do zrobienia przed następną lekcją", isPreview = false }: Props) {
  const [, startTransition] = useTransition();
  const [optimistic, setDone] = useOptimistic(tasks, (current, change: Partial<Task> & { id: string }) =>
    current.map((task) => (task.id === change.id ? { ...task, ...change } : task)),
  );
  // The demo and the teacher preview save nothing, so their ticks live only in this tab.
  const isDemo = isDemoToken(token) || isPreview;
  const [demoTasks, setDemoTasks] = useState(tasks);
  const shown = isDemo ? demoTasks : optimistic;
  const doneCount = shown.filter((task) => task.isDone).length;

  function toggle(task: Task) {
    if (isDemo) {
      setDemoTasks((current) => current.map((entry) => (entry.id === task.id ? { ...entry, isDone: !entry.isDone } : entry)));
      return;
    }
    startTransition(async () => {
      setDone({ id: task.id, isDone: !task.isDone });
      await toggleTask(token, task.id, !task.isDone);
    });
  }

  function sendAnswer(task: Task, text: string) {
    if (isDemo) {
      setDemoTasks((current) => current.map((entry) => (entry.id === task.id ? { ...entry, isDone: true, answer: text } : entry)));
      return;
    }
    startTransition(async () => {
      setDone({ id: task.id, isDone: true, answer: text });
      await submitTaskAnswer(token, task.id, text);
    });
  }

  return (
    <section>
      <div className="section-title flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-h2 text-balance">{title}</h2>
        <span className="font-mono text-[0.8125rem] font-normal text-ink-2">
          {doneCount} z {shown.length} zrobione
        </span>
      </div>
      <ul className="flex flex-col">
        {shown.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center gap-x-3 border-b border-line">
            <label className="flex min-h-14 min-w-0 flex-[1_1_240px] cursor-pointer items-start gap-3.5 py-3.5">
              <input type="checkbox" className="peer sr-only" checked={task.isDone} onChange={() => toggle(task)} />
              {task.isDone ? (
                <span className="mt-px grid size-6 flex-none place-items-center rounded-[5px] bg-accent text-accent-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
                  <Check size={16} strokeWidth={3} aria-hidden />
                </span>
              ) : (
                <span className="mt-px size-6 flex-none rounded-[5px] border-2 border-line-strong bg-surface peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus" aria-hidden />
              )}
              <span className={task.isDone ? "text-ink-2 line-through" : ""}><TaskText text={task.text} /></span>
            </label>
            {task.game && isPreview ? (
              <span className="mb-3 ml-9.5 flex min-h-11 items-center gap-1.5 rounded-md bg-accent-soft px-3 text-small font-semibold text-accent sm:mb-0 sm:ml-0">
                Zagraj: {findGame(task.game).name}
              </span>
            ) : null}
            {task.game && !isPreview ? (
              <Link
                href={`/u/${token}/cwiczenia/${task.game}?lekcja=${task.lessonId}`}
                className="mb-3 ml-9.5 flex min-h-11 items-center gap-1.5 rounded-md bg-accent-soft px-3 text-small font-semibold text-accent sm:mb-0 sm:ml-0"
              >
                Zagraj: {findGame(task.game).name}
                <ArrowRight size={16} aria-hidden />
              </Link>
            ) : null}
            {task.game ? null : <TaskAnswerBox key={task.answer ?? ""} answer={task.answer} onSend={(text) => sendAnswer(task, text)} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
