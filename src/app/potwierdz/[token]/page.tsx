import type { Metadata } from "next";
import { z } from "zod";
import { findSubscriberEmail } from "@/db/queries/subscribers";
import { SiteFooter } from "@/features/landing/footer";
import { SiteHeader } from "@/features/landing/header";
import { ConfirmForm, ExpiredNote } from "@/features/subscribers/confirm-form";
import { maskEmail } from "@/features/subscribers/mask";

export const metadata: Metadata = {
  title: "Potwierdź zapis",
  robots: { index: false, follow: false },
};

/** Target of the link in the confirmation mail (double opt-in); the token is the subscriber's secret. */
export default async function ConfirmPage({ params }: PageProps<"/potwierdz/[token]">) {
  const { token } = await params;
  const id = z.uuid().safeParse(token);
  const email = id.success ? await findSubscriberEmail(id.data) : null;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-12">
        <h1 className="font-display text-h1 font-extrabold tracking-tight">Potwierdź zapis</h1>
        {email && id.success ? <ConfirmForm token={id.data} maskedEmail={maskEmail(email)} /> : <ExpiredNote />}
      </main>
      <SiteFooter isTracked={false} />
    </>
  );
}
