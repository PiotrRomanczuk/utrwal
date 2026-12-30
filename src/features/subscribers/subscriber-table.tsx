import type { SubscriberRow } from "@/db/queries/subscribers";

const SOURCE_LABEL: Record<string, string> = { placement: "wynik testu", home: "strona główna" };

const date = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Warsaw" });

function campaign(row: SubscriberRow): string {
  return [row.utmSource, row.utmMedium, row.utmCampaign].filter(Boolean).join(" / ") || "—";
}

/** Counts per source and campaign first, then every address. */
export function SubscriberTable({ rows }: { rows: SubscriberRow[] }) {
  const bySource = new Map<string, number>();
  for (const row of rows) bySource.set(row.utmSource ?? "bez kampanii", (bySource.get(row.utmSource ?? "bez kampanii") ?? 0) + 1);
  return (
    <div className="flex flex-col gap-5">
      <dl className="flex flex-wrap gap-2">
        {[...bySource].map(([name, count]) => (
          <div key={name} className="flex items-baseline gap-2 rounded-md border border-line bg-surface px-3 py-2">
            <dt className="label-mono">{name}</dt>
            <dd className="font-display font-bold">{count}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full text-left text-small">
          <thead className="label-mono border-b border-line">
            <tr>
              <th className="px-4 py-2.5">E-mail</th>
              <th className="px-4 py-2.5">Poziom</th>
              <th className="px-4 py-2.5">Formularz</th>
              <th className="px-4 py-2.5">Kampania</th>
              <th className="px-4 py-2.5">Zapis</th>
              <th className="px-4 py-2.5">Potwierdzenie</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.email}>
                <td className="px-4 py-2.5 font-medium">{row.email}</td>
                <td className="px-4 py-2.5 font-mono">{row.level ?? "—"}</td>
                <td className="px-4 py-2.5">{SOURCE_LABEL[row.source] ?? row.source}</td>
                <td className="px-4 py-2.5 text-ink-2">{campaign(row)}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-2">{date.format(row.createdAt)}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-2">{row.confirmedAt ? date.format(row.confirmedAt) : "czeka"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
