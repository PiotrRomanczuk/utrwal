import type { SubscriberRow } from "@/db/queries/subscribers";

const HEADER = ["email", "level", "source", "utm_source", "utm_medium", "utm_campaign", "consent_at", "confirmed_at", "created_at", "unsubscribe_url"];

/** Quotes a cell; a leading = + - @ gets an apostrophe so a spreadsheet never runs it as a formula. */
export function csvCell(value: string | null): string {
  const text = value ?? "";
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function unsubscribeUrl(origin: string, token: string): string {
  return `${origin}/wypisz/${token}`;
}

/** The list for a mailing tool: one row per address, with the link each e-mail must carry. */
export function subscribersCsv(rows: SubscriberRow[], origin: string): string {
  const lines = rows.map((row) =>
    [
      row.email,
      row.level,
      row.source,
      row.utmSource,
      row.utmMedium,
      row.utmCampaign,
      row.consentAt.toISOString(),
      row.confirmedAt?.toISOString() ?? null,
      row.createdAt.toISOString(),
      unsubscribeUrl(origin, row.unsubscribeToken),
    ]
      .map(csvCell)
      .join(","),
  );
  return [HEADER.join(","), ...lines].join("\r\n") + "\r\n";
}
