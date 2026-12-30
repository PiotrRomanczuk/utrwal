"use client";

import { useState } from "react";
import { emptyItem, type ItemRow } from "./draft";
import { AddButton, RemoveButton, SectionHeader } from "./sections";

type Tab = ItemRow["kind"];
const TABS: Array<{ kind: Tab; label: string }> = [
  { kind: "word", label: "Słówka" },
  { kind: "idiom", label: "Wyrażenia" },
  { kind: "irregular_verb", label: "Czasowniki" },
];

/** Third and fourth columns per tab: words get IPA, idioms an example, verbs their past forms. */
const EXTRA: Record<Tab, Array<{ field: "ipa" | "example" | "past" | "pastParticiple"; label: string; aria: string; placeholder: string; className: string }>> = {
  word: [{ field: "ipa", label: "Wymowa (IPA)", aria: "IPA", placeholder: "/…/", className: "text-ink-2" }],
  idiom: [{ field: "example", label: "Przykład", aria: "Przykład", placeholder: "dodaj przykład", className: "italic text-ink-2" }],
  irregular_verb: [
    { field: "past", label: "II forma", aria: "II forma", placeholder: "went", className: "" },
    { field: "pastParticiple", label: "III forma", aria: "III forma", placeholder: "gone", className: "" },
  ],
};

const cell = "min-h-11 w-full bg-transparent px-3 focus:outline-2 focus:-outline-offset-2 focus:outline-focus";
const th = "label-mono border-b border-line-strong px-3 py-2 text-left font-medium";

export function ItemsSection({ rows, onChange }: { rows: ItemRow[]; onChange: (rows: ItemRow[]) => void }) {
  const [tab, setTab] = useState<Tab>("word");
  const visible = rows.filter((row) => row.kind === tab);
  const update = (key: string, patch: Partial<ItemRow>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader title="Słówka, idiomy i czasowniki">
        <div role="tablist" className="flex gap-1 rounded-md border border-line bg-sunken p-[3px]">
          {TABS.map(({ kind, label }) => (
            <button
              key={kind}
              type="button"
              role="tab"
              aria-selected={tab === kind}
              onClick={() => setTab(kind)}
              className={`flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[6px] border-[1.5px] px-3 text-sm font-semibold ${
                tab === kind ? "border-ink bg-surface" : "border-transparent"
              }`}
            >
              {label}
              <span className="font-mono text-xs font-normal text-ink-2">{rows.filter((row) => row.kind === kind && row.en.trim()).length}</span>
            </button>
          ))}
        </div>
      </SectionHeader>
      <div className="overflow-x-auto rounded-[10px] border border-line-strong bg-surface">
        <table className="w-full min-w-[620px] border-collapse">
          <thead>
            <tr className="bg-sunken">
              <th className={`${th} w-[28%]`}>EN</th>
              <th className={`${th} w-[28%] border-l border-l-line`}>PL</th>
              {EXTRA[tab].map((column) => (
                <th key={column.field} className={`${th} border-l border-l-line`}>
                  {column.label}
                </th>
              ))}
              <th className="w-11 border-b border-line-strong" />
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={row.key} className="border-b border-line">
                <td className="p-0">
                  <input aria-label={`EN ${index + 1}`} value={row.en} onChange={(event) => update(row.key, { en: event.target.value })} className={`${cell} font-semibold`} />
                </td>
                <td className="border-l border-line p-0">
                  <input aria-label={`PL ${index + 1}`} value={row.pl} onChange={(event) => update(row.key, { pl: event.target.value })} className={cell} />
                </td>
                {EXTRA[tab].map((column) => (
                  <td key={column.field} className="border-l border-line p-0">
                    <input
                      aria-label={`${column.aria} ${index + 1}`}
                      value={row[column.field]}
                      placeholder={column.placeholder}
                      onChange={(event) => update(row.key, { [column.field]: event.target.value })}
                      className={`${cell} ${column.className}`}
                    />
                  </td>
                ))}
                <td className="p-0">
                  <RemoveButton label={`Usuń wiersz ${index + 1}`} onClick={() => onChange(rows.filter((entry) => entry.key !== row.key))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-3">
          <AddButton label="Dodaj wiersz" onClick={() => onChange([...rows, emptyItem(tab)])} />
        </div>
      </div>
    </section>
  );
}
