import type { Metadata } from "next";
import { z } from "zod";
import { findSubscriberEmail } from "@/db/queries/subscribers";
import { SiteFooter } from "@/features/landing/footer";
import { SiteHeader } from "@/features/landing/header";
import { maskEmail } from "@/features/subscribers/mask";
import { UnsubscribeForm } from "@/features/subscribers/unsubscribe-form";

export const metadata: Metadata = {
  title: "Wypisz się z listy",
  robots: { index: false, follow: false },
};

/** Target of the unsubscribe link in every e-mail; the token is the subscriber's secret. */
export default async function UnsubscribePage({ params }: PageProps<"/wypisz/[token]">) {
  const { token } = await params;
  const id = z.uuid().safeParse(token);
  const email = id.success ? await findSubscriberEmail(id.data) : null;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-12">
        <h1 className="font-display text-h1 font-extrabold tracking-tight">Wypisz się z listy</h1>
        {email && id.success ? (
          <UnsubscribeForm token={id.data} maskedEmail={maskEmail(email)} />
        ) : (
          <p className="rounded-lg border-[1.5px] border-line bg-surface p-5 text-pretty">
            Tego adresu nie ma już na liście, więc nie dostaniesz kolejnych maili. Jeśli jednak przychodzą, napisz do
            mnie, a usunę go ręcznie.
          </p>
        )}
      </main>
      <SiteFooter isTracked={false} />
    </>
  );
}
