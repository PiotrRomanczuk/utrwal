type Props = { parts: string[]; lang: string; separator?: string };

/** The answer built from tiles: each new letter or word lands in place. A screen reader gets it whole, not letter by letter. */
export function PlacedTiles({ parts, lang, separator = "" }: Props) {
  return (
    <>
      <span lang={lang} className="sr-only">
        {parts.join(separator)}
      </span>
      <span aria-hidden>
        {/* Keyed by position, so only the tile that was just added mounts and moves. */}
        {parts.map((part, position) => (
          <span key={position}>
            {position > 0 ? separator : null}
            <span className="inline-block animate-land">{part}</span>
          </span>
        ))}
      </span>
    </>
  );
}
