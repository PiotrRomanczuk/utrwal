"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordEvent } from "@/features/events/record";
import { clientKey, createThrottle } from "@/lib/login-throttle";
import { createTeacherSession, deleteTeacherSession, isTeacherPassword } from "@/lib/session";

export type LoginState = { error: string | null };

const throttle = createThrottle();
// Local dev and E2E runs log in with wrong passwords on purpose, from one address.
const isThrottled = process.env.NODE_ENV === "production";

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const key = clientKey(await headers());
  if (isThrottled && throttle.isBlocked(key)) {
    return { error: "Za dużo nieudanych prób. Spróbuj ponownie za 15 minut." };
  }
  const password = formData.get("password");
  if (typeof password !== "string" || !isTeacherPassword(password)) {
    throttle.recordFailure(key);
    // Never the attempted password itself: only that a failed login happened.
    await recordEvent({ actor: "teacher", name: "teacher_login_failed" });
    return { error: "Hasło się nie zgadza. Spróbuj jeszcze raz." };
  }
  await createTeacherSession();
  await recordEvent({ actor: "teacher", name: "teacher_login" });
  redirect("/teacher");
}

export async function logout(): Promise<void> {
  await deleteTeacherSession();
  redirect("/teacher/login");
}
