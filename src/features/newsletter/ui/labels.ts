import { formatFullDate } from "@/lib/dates";
import type { IssueProgress } from "@/db/queries/newsletter";

export const STATUS_LABEL = { draft: "Szkic", approved: "Zatwierdzone", sending: "W wysyłce", sent: "Wysłane" } as const;

const time = new Intl.DateTimeFormat("pl-PL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });

export function weekLabel(week: string): string {
  return `Tydzień od ${formatFullDate(week)}`;
}

export function sendLabel(status: keyof typeof STATUS_LABEL, scheduledFor: Date, progress: IssueProgress): string {
  if (status === "draft") return `Wyjdzie ${time.format(scheduledFor)} po zatwierdzeniu`;
  if (status === "approved") return `Wyjdzie ${time.format(scheduledFor)}`;
  const failed = progress.failed ? `, nieudane: ${progress.failed}` : "";
  return `Wysłane: ${progress.sent}, w kolejce: ${progress.waiting}${failed}`;
}
