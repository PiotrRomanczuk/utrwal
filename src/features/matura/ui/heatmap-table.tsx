import { cellKey, FORMAT_LABELS, type HeatCell } from "../diagnosis";

type Row = { id: string; title: string };

/** Colour by score, with the number and the difference to Poland always written out. */
function Cell({ cell, standard }: { cell: HeatCell | undefined; standard: boolean }) {
  if (!cell) return <td className="border border-line bg-sunken px-2 py-2 text-[0.75rem] text-ink-2">—</td>;
  const own = standard ? cell.ownStandard : cell.own;
  const diff = cell.national !== null ? own - cell.national : null;
  const tone = own >= 80 ? "bg-ok-soft" : own >= 50 ? "bg-accent-soft" : "bg-bad-soft";
  return (
    <td className={`border border-line px-2 py-2 ${tone}`}>
      <div className="flex items-baseline justify-between gap-2">
        <strong className="font-mono">{own}%</strong>
        {diff !== null ? (
          <span className="font-mono text-[0.75rem]">
            {diff >= 0 ? "▲" : "▼"} {diff >= 0 ? "+" : ""}
            {diff}
          </span>
        ) : null}
      </div>
      <div className="text-[0.6875rem] text-ink-2">{cell.attempts} odp.</div>
    </td>
  );
}

export function HeatmapTable({ rows, cells, standard }: { rows: Row[]; cells: Map<string, HeatCell>; standard: boolean }) {
  const formats = Object.keys(FORMAT_LABELS);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[880px] border-collapse text-[0.875rem]">
        <thead>
          <tr>
            <th className="w-[200px] px-2 py-2 text-left font-semibold">Dział</th>
            {formats.map((format) => (
              <th key={format} className="px-2 py-2 text-left font-semibold">
                {FORMAT_LABELS[format]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="border border-line bg-surface px-2 py-2 text-left font-normal">
                <span className="font-mono text-[0.8125rem]">{row.id}</span> {row.title}
              </th>
              {formats.map((format) => (
                <Cell key={format} cell={cells.get(cellKey(row.id, format))} standard={standard} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[0.8125rem] text-ink-2">W komórce: wynik ucznia i różnica do średniej krajowej tych samych zadań (▲ powyżej, ▼ poniżej). Kreska: format nie był ćwiczony.</p>
    </div>
  );
}
