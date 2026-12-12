import type { Address } from "viem";

/**
 * Factory per chain. Empty means "not deployed": the app then runs in demo
 * mode for that network. Only ever set these to addresses published on
 * docs → Contracts.
 */
const read = (value: string | undefined): Address | undefined =>
  value && /^0x[0-9a-fA-F]{40}$/.test(value) ? (value as Address) : undefined;

export const FACTORY: Record<number, Address | undefined> = {
  56: read(process.env.NEXT_PUBLIC_QORA_FACTORY_56),
  97: read(process.env.NEXT_PUBLIC_QORA_FACTORY_97),
};

export const factoryFor = (chainId: number | undefined) => (chainId ? FACTORY[chainId] : undefined);

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100";

/** Inactivity before recovery can be triggered. Mirrors the contract default. */
export const INACTIVITY_DAYS = 180;
