import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, signSessionToken, verifySessionToken } from "./session-token";

export { SESSION_COOKIE, verifySessionToken };

const SESSION_DAYS = 30;

export function isTeacherPassword(candidate: string): boolean {
  const expected = process.env.TEACHER_PASSWORD;
  if (!expected) return false;
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function createTeacherSession(): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const token = await signSessionToken(expiresAt);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function deleteTeacherSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Authoritative check for every teacher page and Server Action. */
export const requireTeacher = cache(async (): Promise<void> => {
  const cookieStore = await cookies();
  const isValid = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!isValid) redirect("/teacher/login");
});
