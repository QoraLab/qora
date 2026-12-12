"use client";

/**
 * Everything the app keeps on this device, in localStorage. Only the
 * keystore is secret, and it is encrypted. Leaves and roots are public data.
 */
import type { Keystore } from "@qora/sdk";
import type { Address, Hex } from "viem";

export interface TreeInfo {
  generation: number;
  root: Hex;
  pubSeed: Hex;
}

export interface Profile {
  version: 1;
  owner: Address;
  /** The 24 words, sealed by a passkey or a passphrase. */
  keystore: Keystore;
  ops?: TreeInfo;
  vouchers?: TreeInfo;
  /** Next voucher leaf this device will sign with. Never reused. */
  voucherCursor: number;
  recovery?: Address;
  createdAt: number;
  /** When the user wrote down the words or saved an encrypted backup file. */
  backedUpAt?: number;
}

export type ActivityKind = "deposit" | "withdraw" | "send" | "fund" | "voucher" | "claim" | "rekey" | "recovery" | "create";

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  amount?: string;
  keyIndex?: number;
  at: number;
  hash?: Hex;
  simulated: boolean;
}

export interface DemoVault {
  version: 1;
  vault: Address;
  generation: number;
  voucherGeneration: number;
  nextLeaf: number;
  recovery: Address;
  lastActivity: number;
  balances: Record<string, string>; // token → bigint string
  voucherBudget: Record<string, string>;
  claimedVoucherLeaves: number[];
}

const EVENT = "qora-storage";
const k = {
  profile: (owner: string) => `qora:profile:${owner.toLowerCase()}`,
  leaves: (owner: string, gen: number) => `qora:leaves:${owner.toLowerCase()}:${gen}`,
  demo: (owner: string) => `qora:demo:${owner.toLowerCase()}`,
  activity: (owner: string, scope: string) => `qora:activity:${scope}:${owner.toLowerCase()}`,
  demoMode: "qora:demo-mode",
};

const read = <T>(key: string): T | undefined => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
};

const write = (key: string, value: unknown) => {
  try {
    if (value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } finally {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
  }
};

export const onStorage = (listener: () => void) => {
  const handler = () => listener();
  window.addEventListener(EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener("storage", handler);
  };
};

export const storage = {
  getProfile: (owner: string) => read<Profile>(k.profile(owner)),
  setProfile: (profile: Profile) => write(k.profile(profile.owner), profile),
  removeProfile: (owner: string) => {
    const profile = read<Profile>(k.profile(owner));
    if (profile?.ops) write(k.leaves(owner, profile.ops.generation), undefined);
    if (profile?.vouchers) write(k.leaves(owner, profile.vouchers.generation), undefined);
    write(k.profile(owner), undefined);
  },

  getLeaves: (owner: string, gen: number) => read<string>(k.leaves(owner, gen)),
  setLeaves: (owner: string, gen: number, packed: string) => write(k.leaves(owner, gen), packed),

  getDemo: (owner: string) => read<DemoVault>(k.demo(owner)),
  setDemo: (owner: string, demo: DemoVault | undefined) => write(k.demo(owner), demo),

  getActivity: (owner: string, scope: string) => read<ActivityItem[]>(k.activity(owner, scope)) ?? [],
  addActivity: (owner: string, scope: string, item: ActivityItem) =>
    write(k.activity(owner, scope), [item, ...(read<ActivityItem[]>(k.activity(owner, scope)) ?? [])].slice(0, 100)),

  getDemoMode: () => read<boolean>(k.demoMode),
  setDemoMode: (on: boolean) => write(k.demoMode, on),
};

/** 1,024 leaves packed as one hex string (no 0x), 64 chars each. */
export const packLeaves = (leaves: Uint8Array[]) =>
  leaves.map((leaf) => Array.from(leaf, (b) => b.toString(16).padStart(2, "0")).join("")).join("");

export const unpackLeaves = (packed: string): Uint8Array[] => {
  const out: Uint8Array[] = [];
  for (let i = 0; i < packed.length; i += 64) {
    const leaf = new Uint8Array(32);
    for (let j = 0; j < 32; j++) leaf[j] = Number.parseInt(packed.slice(i + j * 2, i + j * 2 + 2), 16);
    out.push(leaf);
  }
  return out;
};
