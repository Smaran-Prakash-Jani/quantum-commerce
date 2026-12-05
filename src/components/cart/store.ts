'use client';

// The bag lives in the browser (localStorage) so adding is instant. Each line keeps a snapshot
// of what was shown when it was added; the server re-prices everything at checkout.
import { useSyncExternalStore } from 'react';

export type BagLine = {
  variantId: number;
  quantity: number;
  slug: string;
  code: string;
  name: string;
  variantTitle: string;
  image: string;
  unitCents: number;
};

type State = { lines: BagLine[]; open: boolean; hydrated: boolean };

const KEY = 'qc.bag.v1';
const MAX_QTY = 5;
let state: State = { lines: [], open: false, hydrated: false };
const listeners = new Set<() => void>();
const SERVER: State = { lines: [], open: false, hydrated: false };

function emit() {
  for (const l of listeners) l();
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state.lines)); } catch {}
}

function hydrate() {
  if (state.hydrated || typeof window === 'undefined') return;
  let lines: BagLine[] = [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(raw)) lines = raw.filter((l) => l && Number.isInteger(l.variantId) && l.quantity > 0);
  } catch {}
  state = { ...state, lines, hydrated: true };
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    try { state = { ...state, lines: JSON.parse(e.newValue ?? '[]') }; emit(); } catch {}
  });
}

function set(next: Partial<State>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  emit();
}

export const bag = {
  subscribe(fn: () => void) {
    hydrate();
    listeners.add(fn);
    if (state.hydrated) queueMicrotask(fn);
    return () => listeners.delete(fn);
  },
  get: () => state,
  add(line: Omit<BagLine, 'quantity'>, quantity = 1, open = true) {
    hydrate();
    const existing = state.lines.find((l) => l.variantId === line.variantId);
    const lines = existing
      ? state.lines.map((l) => (l.variantId === line.variantId ? { ...l, ...line, quantity: Math.min(MAX_QTY, l.quantity + quantity) } : l))
      : [...state.lines, { ...line, quantity: Math.min(MAX_QTY, quantity) }];
    set({ lines, open });
  },
  setQuantity(variantId: number, quantity: number) {
    const lines = quantity <= 0
      ? state.lines.filter((l) => l.variantId !== variantId)
      : state.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l));
    set({ lines });
  },
  remove(variantId: number) {
    set({ lines: state.lines.filter((l) => l.variantId !== variantId) });
  },
  clear() {
    set({ lines: [], open: false });
  },
  open() { set({ open: true }, false); },
  close() { set({ open: false }, false); },
};

export const MAX_LINE_QTY = MAX_QTY;

export function useBag() {
  return useSyncExternalStore(bag.subscribe, bag.get, () => SERVER);
}

export const bagCount = (lines: BagLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const bagSubtotal = (lines: BagLine[]) => lines.reduce((n, l) => n + l.unitCents * l.quantity, 0);
