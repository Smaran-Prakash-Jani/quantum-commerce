'use client';

import { bag, bagCount, useBag } from './store';

export function BagButton() {
  const { lines, hydrated } = useBag();
  const n = bagCount(lines);
  return (
    <button
      type="button"
      onClick={() => bag.open()}
      className="flex h-9 items-center gap-2 rounded-full border border-line px-4 font-medium hover:border-ink"
      aria-label={hydrated && n ? `Open bag, ${n} item${n === 1 ? '' : 's'}` : 'Open bag'}
    >
      Bag
      <span
        className={`tabular grid h-5 min-w-5 place-items-center rounded-full px-1 text-caption font-semibold transition-colors ${hydrated && n ? 'bg-signal text-ink' : 'bg-line-soft text-ink-3'}`}
        aria-hidden
      >
        {hydrated ? n : 0}
      </span>
    </button>
  );
}
