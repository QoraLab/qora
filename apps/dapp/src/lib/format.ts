import { formatUnits, parseUnits, type Address } from "viem";

export const shortAddress = (address?: string) =>
  address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "-";

export const formatAmount = (value: bigint, decimals: number, maxFraction = 4) => {
  const [whole, fraction = ""] = formatUnits(value, decimals).split(".");
  const trimmed = fraction.slice(0, maxFraction).replace(/0+$/, "");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return trimmed ? `${grouped}.${trimmed}` : grouped;
};

export const parseAmount = (input: string, decimals: number): bigint | undefined => {
  const clean = input.trim().replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(clean)) return undefined;
  try {
    const value = parseUnits(clean, decimals);
    return value > 0n ? value : undefined;
  } catch {
    return undefined;
  }
};

export const isAddress = (value: string): value is Address => /^0x[0-9a-fA-F]{40}$/.test(value.trim());

export const timeAgo = (ms: number) => {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};
