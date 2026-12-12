"use client";

import { Select } from "@/components/ui/field";
import type { TokenBalance } from "@/hooks/use-vault";
import { formatAmount } from "@/lib/format";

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
}) => (
  <Select label="Token" value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
    <option value="" disabled className="bg-page">
      Choose a token
    </option>
    {balances.map(({ token, amount, budget }) => (
      <option key={token.address} value={token.address} className="bg-page">
        {token.symbol}
        {show === "vault" ? ` — ${formatAmount(amount, token.decimals)} in vault` : show === "budget" ? ` — ${formatAmount(budget, token.decimals)} budget` : ""}
      </option>
    ))}
  </Select>
);
