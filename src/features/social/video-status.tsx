"use client";

import { useState, useTransition } from "react";
import { inputClass } from "@/components/ui/field";
import { setVideoStatus } from "./actions";

const LABELS = { todo: "do zrobienia", recorded: "nagrane", rendered: "wyrenderowane", ready: "gotowe" } as const;
type Status = keyof typeof LABELS;

/** Where a reel's video stands; render:plan sets "rendered", the rest is set here by hand. */
export function VideoStatus({ postId, status }: { postId: string; status: Status }) {
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  return (
    <label className="flex items-center gap-2 font-mono text-xs text-ink-2">
      wideo:
      <select
        aria-label="Status wideo"
        value={status}
        disabled={isPending}
        onChange={(event) => startTransition(async () => setMessage((await setVideoStatus(postId, event.target.value as Status)).error))}
        className={`${inputClass} h-auto w-auto py-1 text-xs`}
      >
        {Object.entries(LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {message ? <span className="text-bad">{message}</span> : null}
    </label>
  );
}
