import { QUESTIONS } from "../bank";

/** What the test is and how long it takes; shared by the public page and the student link. */
export function TestIntro({ label, note }: { label: string; note: string }) {
  return (
    <div className="flex flex-col gap-4">
      <span className="label-mono">{label}</span>
      <h1 className="font-display text-display font-extrabold tracking-tight text-balance">Test poziomu angielskiego</h1>
      <p className="max-w-2xl text-ink-2 text-pretty">
        Najwyżej {QUESTIONS.length} pytań, około 3 minut, wynik od A1 do C1. Każde pytanie to jedno kliknięcie: wybierasz
        słowo, które pasuje do zdania. Zaczynasz od najłatwiejszych, a test kończy się sam, gdy robi się za trudno.
      </p>
      <p className="max-w-2xl text-ink-2 text-pretty">Bez słownika i bez zgadywania: jeśli nie wiesz, kliknij „Nie wiem”.</p>
      <p className="text-small text-ink-2">{note}</p>
    </div>
  );
}
