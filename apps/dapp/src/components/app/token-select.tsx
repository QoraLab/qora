"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import type { TokenBalance } from "@/hooks/use-vault";
import { cn } from "@/lib/cn";
import { formatAmount } from "@/lib/format";

import { TokenLogo } from "./token-logo";

/**
 * Token picker: a searchable list with official logos, names and the balance
 * that matters for the current action. Keyboard: Enter/Space opens, Escape
 * closes, Tab moves through the rows.
 */
export const TokenSelect = ({
  balances,
  value,
  onChange,
  show = "vault",
}: {
  balances: TokenBalance[];
  value?: string;
  onChange: (address: string) => void;
  show?: "vault" | "budget" | "none";
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const onPointer = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selected = balances.find((entry) => entry.token.address === value);
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return balances;
    return balances.filter(({ token }) => `${token.symbol} ${token.name}`.toLowerCase().includes(needle));
  }, [balances, query]);

  const amountFor = (entry: TokenBalance) =>
    show === "vault"
      ? `${formatAmount(entry.amount, entry.token.decimals)} in vault`
      : show === "budget"
        ? `${formatAmount(entry.budget, entry.token.decimals)} budget`
        : "";

  return (
    <div ref={box} className="relative">
      <p className="font-display text-ink-muted mb-2 text-[0.6875rem] tracking-[0.14em] uppercase">Token</p>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="border-line bg-code hover:border-line-strong focus-visible:border-accent/70 flex h-14 w-full items-center gap-3 rounded-panel border px-3 text-left outline-none transition-colors"
      >
        {selected ? (
          <>
            <TokenLogo symbol={selected.token.symbol} size={28} />
            <span className="text-ink text-[0.9375rem]">{selected.token.symbol}</span>
            <span className="text-ink-quiet truncate text-[0.8125rem] max-sm:hidden">{selected.token.name}</span>
            <span className="text-ink-muted ml-auto font-mono text-[0.8125rem]">{amountFor(selected)}</span>
          </>
        ) : (
          <span className="text-ink-muted text-[0.9375rem]">Choose a token</span>
        )}
        <ChevronDown className={cn("text-ink-quiet size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="border-line bg-page-raised absolute inset-x-0 z-50 mt-2 overflow-hidden rounded-panel border shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
          <label className="border-line bg-code focus-within:border-accent/60 m-2 flex h-10 items-center gap-2 rounded-panel border px-3">
            <Search className="text-ink-quiet size-3.5" />
            <input
              ref={search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tokens"
              aria-label="Search tokens"
              className="text-ink placeholder:text-ink-quiet h-full w-full bg-transparent text-[0.8125rem] outline-none"
            />
          </label>
          <ul role="listbox" aria-label="Tokens" className="max-h-72 overflow-y-auto p-1">
            {rows.map(({ token, amount, budget }) => {
              const active = token.address === value;
              return (
                <li key={token.address} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(token.address);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={cn(
                      "hover:bg-surface-hover focus-visible:bg-surface-hover flex w-full items-center gap-3 rounded-panel px-2.5 py-2.5 text-left outline-none transition-colors",
                      active && "bg-surface",
                    )}
                  >
                    <TokenLogo symbol={token.symbol} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="text-ink block text-[0.9375rem]">{token.symbol}</span>
                      <span className="text-ink-quiet block truncate text-[0.75rem]">{token.name}</span>
                    </span>
                    <span className="text-ink-muted font-mono text-[0.75rem]">
                      {show === "budget" ? formatAmount(budget, token.decimals) : formatAmount(amount, token.decimals)}
                    </span>
                    {active && <Check className="text-accent size-4 shrink-0" />}
                  </button>
                </li>
              );
            })}
            {rows.length === 0 && <li className="text-ink-quiet px-3 py-6 text-center text-[0.8125rem]">No token matches.</li>}
          </ul>
        </div>
      )}
    </div>
  );
};
