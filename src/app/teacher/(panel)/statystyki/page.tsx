import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { sumStatsSince } from "@/db/queries/stats";
import { rangeStart } from "@/features/stats/events";
import { buildReport } from "@/features/stats/report";
import { FunnelTable, LevelBars, ShareList } from "@/features/stats/report-view";
import { requireTeacher } from "@/lib/session";

const RANGES = [7, 30, 90] as const;

export default async function StatsPage({ searchParams }: PageProps<"/teacher/statystyki">) {
  await requireTeacher();
  const asked = Number((await searchParams).dni);
  const days = RANGES.find((range) => range === asked) ?? 30;
  const report = buildReport(await sumStatsSince(rangeStart(days)));
  return (
    <main className="flex max-w-[1000px] flex-col gap-7 px-5 pb-14 pt-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">Statystyki</h1>
        <p className="text-small text-ink-2">
          Anonimowe liczniki stron publicznych, bez cookies i bez danych osób. Kampania = <code>utm_source</code> strony, na
          której coś się stało (link z bio prowadzi prosto do testu). Zwykłe odwiedziny i źródła ruchu: Cloudflare Web Analytics.
        </p>
        <nav aria-label="Zakres" className="flex gap-2">
          {RANGES.map((range) => (
            <Link
              key={range}
              href={`/teacher/statystyki?dni=${range}`}
              aria-current={range === days ? "page" : undefined}
              className={`rounded-md border px-3 py-1.5 text-small font-semibold ${range === days ? "border-ink bg-ink text-bg" : "border-line bg-surface"}`}
            >
              {range} dni
            </Link>
          ))}
        </nav>
      </div>
      {report.funnel.length ? (
        <>
          <FunnelTable report={report} />
          <div className="grid gap-6 md:grid-cols-2">
            <LevelBars levels={report.levels} />
            <ShareList shares={report.shares} />
          </div>
        </>
      ) : (
        <EmptyState title="Jeszcze nic nie policzone." text="Liczniki ruszają przy pierwszym teście, zapisie albo wejściu z linku z kampanią." />
      )}
    </main>
  );
}
