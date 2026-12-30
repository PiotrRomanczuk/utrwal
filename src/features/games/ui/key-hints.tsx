/** `keys` as printed on the keyboard, `label` what they do. */
export type KeyHint = { keys: string; label: string };

/** Games with a typed answer. */
export const ENTER_HINT: readonly KeyHint[] = [{ keys: "Enter", label: "sprawdź, potem dalej" }];

/** Says which keys play this game. */
export function KeyHints({ hints }: { hints: readonly KeyHint[] }) {
  return (
    <ul aria-label="Klawisze" className="hidden flex-wrap gap-x-5 gap-y-2 text-[0.8125rem] text-ink-2 [@media(pointer:fine)_and_(min-width:64rem)]:flex xl:flex-col">
      {hints.map(({ keys, label }) => (
        <li key={keys} className="flex items-center gap-1.5">
          <kbd className="rounded-[5px] border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-xs text-ink">{keys}</kbd>
          {label}
        </li>
      ))}
    </ul>
  );
}
