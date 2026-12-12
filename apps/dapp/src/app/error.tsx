"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center py-24 text-center">
      <p className="font-display text-danger text-[0.75rem] tracking-[0.16em] uppercase">Something broke</p>
      <h1 className="font-display text-ink mt-3 text-[2.25rem] leading-[1.05] uppercase">This screen failed to load</h1>
      <p className="text-ink-muted mt-3 max-w-[28rem]">Nothing was signed or sent. Your keys and vault are unaffected. Try again, or reload the page.</p>
      <Button className="mt-8" onClick={reset}>Try again</Button>
    </div>
  );
}
