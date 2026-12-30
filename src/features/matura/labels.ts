const MONTHS: Record<string, string> = { "05": "maj", "06": "czerwiec", "08": "sierpień", "12": "grudzień" };

/** "2026-05" → "maj 2026". */
export function sheetLabel(sheet: string): string {
  const [year, month] = sheet.split("-");
  return `${MONTHS[month] ?? month} ${year}`;
}

export function sourceLabel(item: { sheet: string | null; number: string | null }): string {
  return item.sheet ? `${sheetLabel(item.sheet)}, zad. ${item.number}` : "bank ćwiczeń";
}

/** 75 → "01:15". */
export const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
