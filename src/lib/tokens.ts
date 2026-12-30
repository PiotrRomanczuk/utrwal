import { randomBytes } from "node:crypto";

/** 144 bits of randomness, URL-safe: the student's secret link. */
export function createAccessToken(): string {
  return randomBytes(18).toString("base64url");
}
