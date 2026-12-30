import { site } from "@/features/landing/site";
import { esc } from "./escape";
import { mailLayout } from "./layout";
import { subscriberLinks } from "./links";
import { S } from "./styles";

export type RenderedMail = { subject: string; html: string; text: string };

const SUBJECT = "Potwierdź zapis na Ściągę tygodnia";

/** The double opt-in mail: nothing else is sent until the button on /potwierdz/<token> is pressed. */
export function confirmEmail(base: string, token: string): RenderedMail {
  const { confirm } = subscriberLinks(base, token);
  const body = `<p style="${S.label}">Angielski z Piotrem</p>
<h1 style="${S.h1}">Jeszcze jedno kliknięcie</h1>
<p style="${S.p}">Ktoś (pewnie Ty) zapisał ten adres na Ściągę tygodnia: raz w tygodniu, w niedzielę, jeden typowy błąd Polaków, trzy słówka na Twój poziom i krótki quiz.</p>
<p style="${S.p}"><a href="${esc(confirm)}" style="${S.button}">Potwierdzam zapis</a></p>
<p style="${S.p}${S.muted}">Link działa 7 dni. Jeśli to nie Ty, po prostu zignoruj tego maila: adres zniknie sam.</p>`;
  const footer = `Wysłane przez ${esc(site.teacherName)} (${esc(site.email)}), bo ktoś wpisał ten adres w formularzu na ${esc(site.url.replace("https://", ""))}.`;
  const text = [
    "Jeszcze jedno kliknięcie",
    "",
    "Ktoś (pewnie Ty) zapisał ten adres na Ściągę tygodnia: raz w tygodniu, w niedzielę, jeden typowy błąd Polaków, trzy słówka na Twój poziom i krótki quiz.",
    "",
    `Potwierdź zapis: ${confirm}`,
    "",
    "Link działa 7 dni. Jeśli to nie Ty, zignoruj tego maila: adres zniknie sam.",
    "",
    `${site.teacherName}, ${site.email}`,
  ].join("\n");
  return { subject: SUBJECT, html: mailLayout({ title: SUBJECT, preheader: "Kliknij, a w niedzielę przyjdzie pierwsza ściąga.", body, footer }), text };
}
