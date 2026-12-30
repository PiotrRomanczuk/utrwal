"use client";

import { useActionState } from "react";
import { CircleAlert } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { login, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(login, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field id="password" name="password" type="password" label="Hasło" autoComplete="current-password" required autoFocus>
        {state.error ? (
          <span role="alert" className="flex items-center gap-1.5 font-medium text-bad">
            <CircleAlert size={14} aria-hidden />
            {state.error}
          </span>
        ) : null}
      </Field>
      <button type="submit" disabled={isPending} className={buttonClass("primary", "panel")}>
        {isPending ? "Sprawdzam…" : "Zaloguj"}
      </button>
    </form>
  );
}
