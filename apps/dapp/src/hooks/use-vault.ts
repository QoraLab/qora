"use client";

import { qoraFactoryAbi, qoraVaultAbi } from "@qora/sdk";
import { useMemo } from "react";
import { zeroAddress, type Address, type Hex } from "viem";
import { useAccount, useReadContract, useReadContracts } from "wagmi";

import { SUPPORTED_CHAINS } from "@/config/chains";
import { INACTIVITY_DAYS, factoryFor } from "@/config/contracts";
import { readCustomTokens, tokensFor, type TokenInfo } from "@/config/tokens";
import { storage, type Profile } from "@/lib/storage";

import { useStored } from "./use-stored";

export type VaultMode = "disconnected" | "unsupported" | "demo" | "live";

export interface TokenBalance {
  token: TokenInfo;
  amount: bigint;
  budget: bigint;
}

export interface VaultState {
  mode: VaultMode;
  owner?: Address;
  chainId?: number;
  /** A factory is configured for this chain. */
  deployed: boolean;
  demoPreferred: boolean;
  profile?: Profile;
  vault?: Address;
  exists: boolean;
  loading: boolean;
  nextLeaf: number;
  generation: number;
  voucherGeneration: number;
  recovery?: Address;
  lastActivity?: number;
  inactivityDays: number;
  opsRoot?: Hex;
  pubSeed?: Hex;
  voucherRoot?: Hex;
  voucherPubSeed?: Hex;
  balances: TokenBalance[];
  claimedVoucherLeaves: number[];
  refetch: () => void;
}

export const useDemoPreference = () => {
  const stored = useStored(() => storage.getDemoMode(), []);
  return stored;
};

export const useVault = (): VaultState => {
  const { address: owner, chainId, isConnected } = useAccount();
  const supported = SUPPORTED_CHAINS.some((c) => c.id === chainId);
  const factory = factoryFor(chainId);
  const deployed = Boolean(factory);
  const demoPref = useDemoPreference();
  const demoPreferred = demoPref ?? !deployed;
  const demo = isConnected && (!deployed || demoPreferred);

  const profile = useStored(() => (owner ? storage.getProfile(owner) : undefined), [owner]);
  const demoVault = useStored(() => (owner ? storage.getDemo(owner) : undefined), [owner]);
  const custom = useStored(() => (chainId && !demo ? readCustomTokens(chainId) : []), [chainId, demo]);
  const tokens = useMemo(() => [...tokensFor(chainId, demo), ...(custom ?? [])], [chainId, demo, custom]);

  const vaultOf = useReadContract({
    address: factory,
    abi: qoraFactoryAbi,
    functionName: "vaultOf",
    args: owner ? [owner] : undefined,
    query: { enabled: Boolean(factory && owner && !demo) },
  });
  const liveVault = vaultOf.data && vaultOf.data !== zeroAddress ? vaultOf.data : undefined;

  const reads = useReadContracts({
    allowFailure: true,
    // Heterogeneous multicall: results are read back with explicit casts below.
    contracts: (liveVault
      ? [
          { address: liveVault, abi: qoraVaultAbi, functionName: "nextLeaf" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "generation" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "voucherGeneration" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "recovery" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "lastActivity" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "inactivityPeriod" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "opsRoot" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "pubSeed" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "voucherRoot" },
          { address: liveVault, abi: qoraVaultAbi, functionName: "voucherPubSeed" },
          ...tokens.flatMap((t) => [
            { address: liveVault, abi: qoraVaultAbi, functionName: "balanceOf", args: [t.address] } as const,
            { address: liveVault, abi: qoraVaultAbi, functionName: "voucherBudget", args: [t.address] } as const,
          ]),
        ]
      : []) as never,
    query: { enabled: Boolean(liveVault && !demo) },
  });

  return useMemo<VaultState>(() => {
    const refetch = () => {
      void vaultOf.refetch();
      void reads.refetch();
    };
    const common = { owner, chainId, deployed, demoPreferred, profile, refetch, inactivityDays: INACTIVITY_DAYS };
    if (!isConnected || !owner) {
      return { ...common, mode: "disconnected", exists: false, loading: false, nextLeaf: 0, generation: 0, voucherGeneration: 0, balances: [], claimedVoucherLeaves: [] };
    }
    if (!supported) {
      return { ...common, mode: "unsupported", exists: false, loading: false, nextLeaf: 0, generation: 0, voucherGeneration: 0, balances: [], claimedVoucherLeaves: [] };
    }
    if (demo) {
      return {
        ...common,
        mode: "demo",
        vault: demoVault?.vault,
        exists: Boolean(demoVault),
        loading: demoVault === undefined && profile === undefined,
        nextLeaf: demoVault?.nextLeaf ?? 0,
        generation: demoVault?.generation ?? 0,
        voucherGeneration: demoVault?.voucherGeneration ?? 0,
        recovery: demoVault?.recovery,
        lastActivity: demoVault?.lastActivity,
        opsRoot: profile?.ops?.root,
        pubSeed: profile?.ops?.pubSeed,
        voucherRoot: profile?.vouchers?.root,
        voucherPubSeed: profile?.vouchers?.pubSeed,
        claimedVoucherLeaves: demoVault?.claimedVoucherLeaves ?? [],
        balances: tokens.map((token) => ({
          token,
          amount: BigInt(demoVault?.balances[token.address.toLowerCase()] ?? "0"),
          budget: BigInt(demoVault?.voucherBudget[token.address.toLowerCase()] ?? "0"),
        })),
      };
    }
    const r = (reads.data ?? []) as readonly { status: string; result?: unknown }[];
    const val = <T,>(i: number) => (r[i]?.status === "success" ? (r[i].result as T) : undefined);
    const period = val<bigint>(5);
    return {
      ...common,
      mode: "live",
      vault: liveVault,
      exists: Boolean(liveVault),
      loading: vaultOf.isLoading || reads.isLoading,
      nextLeaf: Number(val<number>(0) ?? 0),
      generation: Number(val<number>(1) ?? 0),
      voucherGeneration: Number(val<number>(2) ?? 0),
      recovery: val<Address>(3),
      lastActivity: val<bigint>(4) ? Number(val<bigint>(4)) * 1000 : undefined,
      inactivityDays: period ? Number(period) / 86400 : INACTIVITY_DAYS,
      opsRoot: val<Hex>(6),
      pubSeed: val<Hex>(7),
      voucherRoot: val<Hex>(8),
      voucherPubSeed: val<Hex>(9),
      claimedVoucherLeaves: [],
      balances: tokens.map((token, i) => ({
        token,
        amount: val<bigint>(10 + i * 2) ?? 0n,
        budget: val<bigint>(11 + i * 2) ?? 0n,
      })),
    };
  }, [owner, chainId, isConnected, supported, deployed, demoPreferred, demo, profile, demoVault, tokens, liveVault, vaultOf, reads]);
};
