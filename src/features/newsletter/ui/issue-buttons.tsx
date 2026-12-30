"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { createDraftNow, retryFailed, sendTest, setIssueStatus, type IssueActionState } from "../actions";

type Props = { issueId: string; status: "draft" | "approved" | "sending" | "sent"; failed: number; recipients: number };

/** The next step for an issue; every button waits for the server and shows its answer. */
export function IssueButtons({ issueId, status, failed, recipients }: Props) {
  const [state, setState] = useState<IssueActionState>({ message: null, isError: false });
  const [isPending, startTransition] = useTransition();
  const run = (action: () => Promise<IssueActionState>) => startTransition(async () => setState(await action()));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={isPending} onClick={() => run(() => sendTest(issueId))} className={buttonClass("secondary")}>
          Wyślij test do mnie
        </button>
        {status === "draft" ? (
          <button type="button" disabled={isPending} onClick={() => run(() => setIssueStatus(issueId, "approve"))} className={buttonClass("primary")}>
            Zatwierdź
          </button>
        ) : null}
        {status === "approved" ? (
          <>
            <button type="button" disabled={isPending} onClick={() => run(() => setIssueStatus(issueId, "sendNow"))} className={buttonClass("primary")}>
              Wyślij teraz do {recipients}
            </button>
            <button type="button" disabled={isPending} onClick={() => run(() => setIssueStatus(issueId, "unapprove"))} className={buttonClass("secondary")}>
              Cofnij do szkicu
            </button>
          </>
        ) : null}
        {failed > 0 ? (
          <button type="button" disabled={isPending} onClick={() => run(() => retryFailed(issueId))} className={buttonClass("secondary")}>
            Ponów nieudane ({failed})
          </button>
        ) : null}
      </div>
      {state.message ? (
        <p role={state.isError ? "alert" : "status"} className={`text-small ${state.isError ? "text-bad" : "text-ink-2"}`}>
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

export function CreateDraftButton() {
  const [state, setState] = useState<IssueActionState>({ message: null, isError: false });
  const [isPending, startTransition] = useTransition();
  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" disabled={isPending} onClick={() => startTransition(async () => setState(await createDraftNow()))} className={buttonClass("secondary")}>
        Utwórz szkic na ten tydzień
      </button>
      {state.message ? <p role={state.isError ? "alert" : "status"} className="text-small text-ink-2">{state.message}</p> : null}
    </div>
  );
}
