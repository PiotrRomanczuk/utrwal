"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SegmentState } from "@/components/ui/progress-segments";
import { useTrack } from "@/features/events/tracking";
import { recordAttempt } from "@/features/practice/actions";
import type { GameSlug } from "../catalog";
import type { RoundResult } from "../types";

export type RoundContext = { token: string; game: GameSlug; lessonId?: string; isReview?: boolean };

/** Keeps the results of one round and reports every answer to the server as it happens. */
export function useRound(total: number, { token, game, lessonId, isReview = false }: RoundContext) {
  const [results, setResults] = useState<RoundResult[]>([]);
  const [index, setIndex] = useState(0);
  useRoundTracking({ game, lessonId, isReview, results, isFinished: index >= total });

  const answer = useCallback(
    (result: RoundResult) => {
      setResults((current) => [...current, result]);
      // Fire and forget: a failed save must never block the game.
      void recordAttempt(token, {
        game,
        itemId: result.itemId,
        exerciseId: result.exerciseId,
        isCorrect: result.isCorrect,
        answer: result.given,
        usedHint: result.usedHint,
      }).catch(() => undefined);
    },
    [token, game],
  );

  /** Saves a wrong try that does not end the question (matching), leaving results and segments alone. */
  const logMiss = useCallback(
    (miss: { itemId?: string; exerciseId?: string; given: string }) => {
      void recordAttempt(token, { game, itemId: miss.itemId, exerciseId: miss.exerciseId, isCorrect: false, answer: miss.given }).catch(
        () => undefined,
      );
    },
    [token, game],
  );

  const next = useCallback(() => setIndex((current) => current + 1), []);

  const segments: SegmentState[] = Array.from({ length: total }, (_, position) => {
    const result = results[position];
    if (result) return result.isCorrect ? "done" : "review";
    return position === index ? "current" : "todo";
  });

  return { results, index, answer, logMiss, next, segments, isFinished: index >= total };
}

type TrackingState = { game: GameSlug; lessonId?: string; isReview: boolean; results: RoundResult[]; isFinished: boolean };

/** Start, finish (score and time) and abandonment of a round, reported as activity events. */
function useRoundTracking({ game, lessonId, isReview, results, isFinished }: TrackingState) {
  const track = useTrack();
  const startedAt = useRef<number | null>(null);
  const isFinishReported = useRef(false);
  const latest = useRef({ answered: 0, isFinished: false });

  useEffect(() => {
    latest.current = { answered: results.length, isFinished };
  }, [results.length, isFinished]);

  useEffect(() => {
    if (startedAt.current === null) {
      startedAt.current = Date.now();
      track("game_started", { game, isReview }, lessonId);
    }
    return () => {
      // Leaving mid-round; rounds left before the first answer only show as a start without a finish.
      const { answered, isFinished: isDone } = latest.current;
      if (!isDone && answered > 0) track("round_abandoned", { game, isReview, answered }, lessonId);
    };
  }, [track, game, isReview, lessonId]);

  useEffect(() => {
    // Reported once per mount: "Jeszcze raz" remounts the game with a fresh round.
    if (!isFinished || startedAt.current === null || isFinishReported.current) return;
    isFinishReported.current = true;
    const seconds = Math.min(7200, Math.round((Date.now() - startedAt.current) / 1000));
    const score = results.filter((result) => result.isCorrect).length;
    track("round_finished", { game, isReview, score, total: results.length, seconds }, lessonId);
  }, [isFinished, results, track, game, isReview, lessonId]);
}
