import { EVENT_LABEL } from "./events";
import { FUNNEL, rate, type FunnelRow, type StatsReport } from "./report";

const SHARE_LABEL: Record<string, string> = { result: "pod wynikiem testu", parent: "„Wyślij dziecku test”" };

function Row({ row, isTotal = false }: { row: FunnelRow; isTotal?: boolean }) {
  return (
    <tr className={isTotal ? "border-t-2 border-ink font-semibold" : ""}>
      <th scope="row" className="px-4 py-2.5 text-left font-medium">{row.source}</th>
      {FUNNEL.map((event, index) => (
        <td key={event} className="px-4 py-2.5 text-right font-mono">
          {row[event]}
          {index > 1 ? <span className="ml-1.5 text-ink-2">{rate(row[event], row[FUNNEL[index - 1]])}</span> : null}
        </td>
      ))}
    </tr>
  );
}

/** Per source: entries → test started → finished → signed up; % = against the step before. */
export function FunnelTable({ report }: { report: StatsReport }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title text-xl">Lejek według źródła</h2>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full text-small">
          <thead className="label-mono border-b border-line">
            <tr>
              <th className="px-4 py-2.5 text-left">Źródło</th>
              {FUNNEL.map((event) => (
                <th key={event} className="px-4 py-2.5 text-right">{EVENT_LABEL[event]}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {report.funnel.map((row) => (
              <Row key={row.source} row={row} />
            ))}
            <Row row={report.total} isTotal />
          </tbody>
        </table>
      </div>
      <p className="text-small text-ink-2">„Wejścia z kampanii” liczą tylko linki z UTM; wejścia bez oznaczenia są w Cloudflare.</p>
    </section>
  );
}

export function LevelBars({ levels }: { levels: StatsReport["levels"] }) {
  const max = Math.max(1, ...levels.map((entry) => entry.count));
  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title text-xl">Wyniki testu</h2>
      <ul className="flex flex-col gap-2">
        {levels.map((entry) => (
          <li key={entry.level} className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-3 text-small">
            <span className="font-mono">{entry.level === "start" ? "Start" : entry.level}</span>
            <span className="h-3 rounded-sm bg-sunken">
              <span className="block h-3 rounded-sm bg-accent" style={{ width: `${(entry.count / max) * 100}%` }} />
            </span>
            <span className="text-right font-mono">{entry.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ShareList({ shares }: { shares: StatsReport["shares"] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title text-xl">{EVENT_LABEL.share}</h2>
      {shares.length ? (
        <ul className="flex flex-col gap-1.5 text-small">
          {shares.map((entry) => (
            <li key={entry.detail} className="flex justify-between border-b border-line py-1.5">
              <span>{SHARE_LABEL[entry.detail] ?? entry.detail}</span>
              <span className="font-mono">{entry.count}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-small text-ink-2">Na razie nikt nie udostępnił testu.</p>
      )}
    </section>
  );
}
