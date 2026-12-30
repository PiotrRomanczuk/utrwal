import { buttonClass } from "@/components/ui/button";
import { site } from "./site";

const MAIL_BODY = [
  "Dzień dobry,",
  "",
  "chciałbym/chciałabym zapisać dziecko na lekcje angielskiego.",
  "Klasa:",
  "Cel (szkoła na bieżąco / egzamin ósmoklasisty / konkurs):",
  "Pasujące dni i godziny:",
].join("\n");

const SIGNUP_MAIL = `mailto:${site.email}?subject=${encodeURIComponent("Zapis na lekcje angielskiego")}&body=${encodeURIComponent(MAIL_BODY)}`;
const SMS_HREF = `sms:${site.phoneHref.replace("tel:", "")}`;

export function Signup() {
  const hasCal = site.calLink !== "";
  return (
    <section
      id="zapis"
      className="flex scroll-mt-24 flex-col gap-4 rounded-lg border-[1.5px] border-ink bg-hl px-6 py-7 text-hl-ink"
    >
      <h2 className="font-display text-h2 font-bold">Zapisz się na pierwszą lekcję</h2>
      <p className="max-w-2xl text-pretty">
        Napisz albo zadzwoń: podaj klasę, cel i pasujące godziny. Odpowiadam zwykle tego samego dnia i proponuję
        termin pierwszej lekcji.
      </p>
      <div className="flex flex-wrap gap-3">
        {hasCal ? (
          <a className={buttonClass("primary", "student")} href={`https://cal.com/${site.calLink}`}>
            Wybierz termin w kalendarzu
          </a>
        ) : null}
        <a className={buttonClass(hasCal ? "secondary" : "primary", "student")} href={site.phoneHref}>
          Zadzwoń: {site.phoneDisplay}
        </a>
        <a className={buttonClass("secondary", "student")} href={SMS_HREF}>
          Napisz SMS
        </a>
        <a className={buttonClass("secondary", "student")} href={SIGNUP_MAIL}>
          Napisz maila
        </a>
      </div>
      <p className="text-small">
        Mail: <span className="font-semibold">{site.email}</span>
      </p>
    </section>
  );
}
