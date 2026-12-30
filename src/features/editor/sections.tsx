"use client";

import type { ReactNode } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { inputClass } from "@/components/ui/field";
import { Note } from "@/components/ui/markdown";
import { emptyText, type TextRow } from "./draft";

export function SectionHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="section-title flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl">{title}</h2>
      {children}
    </div>
  );
}

export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-11 flex-none cursor-pointer place-items-center text-ink-2">
      <Trash2 size={16} aria-hidden />
    </button>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold text-accent">
      <Plus size={16} strokeWidth={2.5} aria-hidden />
      {label}
    </button>
  );
}

export function NoteSection({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeader title="Notatka">
        <span className="font-mono text-xs font-normal text-ink-2">Markdown · podgląd na żywo</span>
      </SectionHeader>
      <div className="flex flex-wrap gap-3">
        <textarea
          id="notes-md"
          aria-label="Notatka (Markdown)"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={12}
          className="min-w-0 flex-[1_1_380px] resize-y rounded-[10px] border-[1.5px] border-line-strong bg-surface p-3.5 font-mono text-[0.84rem] leading-[1.6]"
        />
        <div className="relative min-w-0 flex-[1_1_380px] rounded-[10px] border border-line bg-surface py-3.5 pl-10 pr-4">
          <div aria-hidden className="absolute bottom-0 left-6 top-0 w-[1.5px] bg-margin" />
          {value.trim() ? <Note markdown={value} /> : <span className="text-ink-2">Podgląd notatki pojawi się tutaj.</span>}
        </div>
      </div>
      <div className="text-[0.8125rem] text-ink-2">
        <code className="rounded-sm bg-sunken px-1.5 py-px font-mono">==fraza==</code> zaznacza zakreślaczem.
      </div>
    </section>
  );
}

type TextListProps = { title: string; rows: TextRow[]; addLabel: string; placeholder: string; onChange: (rows: TextRow[]) => void };

/** Numbered list of one-line entries: homework tasks and corrections. */
export function TextListSection({ title, rows, addLabel, placeholder, onChange }: TextListProps) {
  const update = (key: string, text: string) => onChange(rows.map((row) => (row.key === key ? { ...row, text } : row)));
  return (
    <section className="min-w-0 flex-[1_1_380px]">
      <SectionHeader title={title} />
      {rows.map((row, index) => (
        <div key={row.key} className="flex items-center gap-2 border-b border-line">
          <span className="w-5 font-mono text-[0.8125rem] text-ink-2">{index + 1}</span>
          <input
            aria-label={`${title} ${index + 1}`}
            value={row.text}
            placeholder={placeholder}
            onChange={(event) => update(row.key, event.target.value)}
            className="min-h-12 min-w-0 flex-1 bg-transparent px-1"
          />
          <RemoveButton label={`Usuń: ${title} ${index + 1}`} onClick={() => onChange(rows.filter((entry) => entry.key !== row.key))} />
        </div>
      ))}
      <AddButton label={addLabel} onClick={() => onChange([...rows, emptyText()])} />
    </section>
  );
}

export function PrivateNoteSection({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5 rounded-[10px] border-[1.5px] border-line-strong bg-[repeating-linear-gradient(-45deg,var(--sunken)_0_8px,var(--surface)_8px_16px)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Lock size={18} aria-hidden />
          Prywatna notatka
        </h2>
        <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-bg">Niewidoczna dla ucznia i rodzica</span>
      </div>
      <textarea
        id="teacher-notes"
        aria-label="Prywatna notatka"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        className={`${inputClass} resize-y py-2.5`}
      />
    </section>
  );
}
