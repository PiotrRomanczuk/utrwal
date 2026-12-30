"use server";

import { z } from "zod";
import { deleteSubscriber } from "@/db/queries/subscribers";

export type UnsubscribeState = { status: "idle" | "done" };

/** The button on /wypisz/<token>; an unknown or used link ends the same way, so it reveals nothing. */
export async function unsubscribe(_state: UnsubscribeState, formData: FormData): Promise<UnsubscribeState> {
  const token = z.uuid().safeParse(formData.get("token"));
  if (token.success) await deleteSubscriber(token.data);
  return { status: "done" };
}
