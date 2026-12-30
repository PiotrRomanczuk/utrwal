import { EmptyState } from "@/components/ui/empty-state";
import { buttonClass } from "@/components/ui/button";
import { listSubscribers } from "@/db/queries/subscribers";
import { SubscriberTable } from "@/features/subscribers/subscriber-table";
import { requireTeacher } from "@/lib/session";

export default async function MailingListPage() {
  await requireTeacher();
  const rows = await listSubscribers();
  const confirmed = rows.filter((row) => row.confirmedAt).length;
  return (
    <main className="flex max-w-[1000px] flex-col gap-7 px-5 pb-14 pt-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">Lista mailowa</h1>
        <p className="text-small text-ink-2">
          Zapisy z wyniku testu poziomu i ze strony głównej. Adres dostaje ściągi dopiero po kliknięciu linku w mailu
          potwierdzającym; niepotwierdzone znikają po 7 dniach. Wypis z linku w mailu usuwa adres.
        </p>
      </div>
      {rows.length ? (
        <>
          <a href="/api/subscribers.csv" className={buttonClass("secondary", "panel", "self-start")} download>
            Pobierz CSV ({rows.length})
          </a>
          <p className="text-small text-ink-2">
            <strong className="text-ink">{confirmed}</strong> potwierdzonych, {rows.length - confirmed} czeka na potwierdzenie.
          </p>
          <SubscriberTable rows={rows} />
        </>
      ) : (
        <EmptyState title="Nikt się jeszcze nie zapisał." text="Formularz jest pod wynikiem testu poziomu i na stronie głównej." />
      )}
    </main>
  );
}
