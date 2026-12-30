"use server";

import { z } from "zod";
import { confirmSubscriber } from "@/db/queries/subscribers";

export type ConfirmState = { status: "idle" | "done" | "expired" };

/** The button on /potwierdz/<token>: from now on the address gets the weekly issue. */
export async function confirm(_state: ConfirmState, formData: FormData): Promise<ConfirmState> {
  const token = z.uuid().safeParse(formData.get("token"));
  const isConfirmed = token.success && (await confirmSubscriber(token.data));
  return { status: isConfirmed ? "done" : "expired" };
}
