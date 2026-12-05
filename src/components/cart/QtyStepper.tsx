'use client';

export function QtyStepper({ value, onChange, max = 5, min = 1, label }: { value: number; onChange: (n: number) => void; max?: number; min?: number; label: string }) {
  return (
    <div className="inline-flex h-9 items-center rounded-full border border-line" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" className="grid h-full w-9 place-items-center rounded-l-full text-ink-2 hover:text-ink disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="One fewer">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 6h8" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      <span className="tabular w-6 text-center text-small" aria-live="polite">{value}</span>
      <button type="button" className="grid h-full w-9 place-items-center rounded-r-full text-ink-2 hover:text-ink disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="One more">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 6h8M6 2v8" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
    </div>
  );
}
