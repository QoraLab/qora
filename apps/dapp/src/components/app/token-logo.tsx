"use client";

import { cn } from "@/lib/cn";

const FILES: Record<string, string> = {
  USDT: "usdt",
  tUSDT: "usdt",
  USDC: "usdc",
  tUSDC: "usdc",
  FDUSD: "fdusd",
  WBNB: "wbnb",
  BTCB: "btcb",
  ETH: "eth",
};

/** Official token artwork, served from /public/tokens. Unknown symbols fall back to a letter. */
export const TokenLogo = ({ symbol, size = 28, className }: { symbol: string; size?: number; className?: string }) => {
  const file = FILES[symbol];
  if (!file) {
    return (
      <span
        aria-hidden
        className={cn("bg-accent/15 text-accent grid shrink-0 place-items-center rounded-full font-mono", className)}
        style={{ width: size, height: size, fontSize: Math.max(9, size * 0.32) }}
      >
        {symbol.slice(0, 1)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/tokens/${file}.png`} alt="" width={size} height={size} loading="lazy" className={cn("shrink-0 rounded-full bg-white/5 object-cover", className)} />
  );
};
