import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <p className="font-display text-accent text-[0.75rem] tracking-[0.16em] uppercase">404</p>
      <h1 className="font-display text-ink mt-3 text-[2.25rem] leading-[1.05] uppercase">Nothing behind this door</h1>
      <p className="text-ink-muted mt-3 max-w-[26rem]">This page does not exist. Your vault is where you left it.</p>
      <Link href="/" className="font-display bg-accent text-on-accent mt-8 inline-flex h-11 items-center rounded-panel px-5 text-[0.8125rem] tracking-[0.1em] uppercase">
        Back to the vault
      </Link>
    </div>
  );
}
