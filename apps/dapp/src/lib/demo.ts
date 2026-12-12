"use client";

import { keccak256, toHex as viemHex, type Address } from "viem";

import { DEMO_TOKENS } from "@/config/tokens";
import { VOUCHER_GENERATION_FLAG } from "@qora/sdk";

import { storage, type DemoVault } from "./storage";

/** A demo vault address derived from the owner, so it is stable and obviously not a deployment. */
export const demoVaultAddress = (owner: Address): Address =>
  `0x${keccak256(viemHex(`qora-demo:${owner.toLowerCase()}`)).slice(26)}` as Address;

export const createDemoVault = (owner: Address, recovery: Address): DemoVault => {
  const start: Record<string, string> = {};
  const amounts = ["1250", "420", "3", "0"];
  DEMO_TOKENS.forEach((token, i) => {
    start[token.address.toLowerCase()] = (BigInt(amounts[i] ?? "0") * 10n ** BigInt(token.decimals)).toString();
  });
  const demo: DemoVault = {
    version: 1,
    vault: demoVaultAddress(owner),
    generation: 0,
    voucherGeneration: VOUCHER_GENERATION_FLAG,
    nextLeaf: 0,
    recovery,
    lastActivity: Date.now(),
    balances: start,
    voucherBudget: {},
    claimedVoucherLeaves: [],
  };
  storage.setDemo(owner, demo);
  return demo;
};

export const updateDemo = (owner: Address, change: (demo: DemoVault) => DemoVault) => {
  const demo = storage.getDemo(owner);
  if (!demo) throw new Error("No demo vault");
  storage.setDemo(owner, { ...change(demo), lastActivity: Date.now() });
};

export const addTo = (map: Record<string, string>, token: Address, delta: bigint) => {
  const key = token.toLowerCase();
  const next = BigInt(map[key] ?? "0") + delta;
  if (next < 0n) throw new Error("Insufficient balance");
  return { ...map, [key]: next.toString() };
};
