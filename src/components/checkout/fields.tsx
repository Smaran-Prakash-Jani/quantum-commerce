'use client';

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

export function Field({ label, error, hint, className = '', ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: ReactNode }) {
  const id = input.id ?? input.name;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-small text-ink-2">{label}</label>
      <input
        id={id}
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`mt-1.5 h-12 w-full rounded-[6px] border bg-sheet px-3.5 text-body outline-none transition-colors placeholder:text-ink-3 focus:border-ink ${error ? 'border-bad' : 'border-line'}`}
      />
      {error ? <p id={`${id}-error`} className="mt-1.5 text-small text-bad">{error}</p> : hint ? <p id={`${id}-hint`} className="mt-1.5 text-small text-ink-3">{hint}</p> : null}
    </div>
  );
}

export function Select({ label, error, children, className = '', ...select }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string }) {
  const id = select.id ?? select.name;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-small text-ink-2">{label}</label>
      <select id={id} {...select} aria-invalid={error ? true : undefined} className={`mt-1.5 h-12 w-full rounded-[6px] border bg-sheet px-3 text-body outline-none focus:border-ink ${error ? 'border-bad' : 'border-line'}`}>
        {children}
      </select>
      {error && <p className="mt-1.5 text-small text-bad">{error}</p>}
    </div>
  );
}
