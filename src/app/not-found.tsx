import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-[1440px] flex-col justify-center px-5 md:px-10">
      <p className="code-mark text-[clamp(5rem,14vw,11rem)]">404</p>
      <h1 className="mt-6 font-semiwide text-title font-semibold">There is nothing at this address.</h1>
      <p className="mt-3 text-body text-ink-2">The link may be old, or the page may have moved.</p>
      <Link href="/" className="mt-8 inline-flex w-fit rounded-full bg-ink px-6 py-3 font-medium text-paper">Go to the store</Link>
    </main>
  );
}
