"use client";

import { qoraVaultAbi } from "@qora/sdk";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { parseEventLogs, type Address, type Hex, type Log } from "viem";
import { usePublicClient } from "wagmi";

import type { TokenInfo } from "@/config/tokens";
import { formatAmount } from "@/lib/format";
import type { ActivityItem } from "@/lib/storage";

import type { VaultState } from "./use-vault";

/** Public BSC RPCs cap eth_getLogs ranges; 40k blocks is about five hours at 0.45 s blocks. */
const CHUNK = 40_000n;
/** Newest chunks first; older history loads on demand later if ever needed. */
const MAX_CHUNKS = 24;

const short = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "-");

const toItem = (log: ReturnType<typeof parseEventLogs<typeof qoraVaultAbi>>[number], at: number, tokens: TokenInfo[]): ActivityItem | undefined => {
  const args = log.args as { token?: Address };
  const token = args.token ? tokens.find((t) => t.address.toLowerCase() === args.token!.toLowerCase()) : undefined;
  const amt = (v: bigint) => (token ? `${formatAmount(v, token.decimals)} ${token.symbol}` : `${v} units`);
  const base = { id: `${log.transactionHash}-${log.logIndex}`, at, hash: log.transactionHash as Hex, simulated: false };
  switch (log.eventName) {
    case "Deposited":
      return { ...base, kind: "deposit", title: "Deposit", detail: token?.symbol ?? "token", amount: `+${amt(log.args.amount)}` };
    case "Withdrawn":
      return log.args.action === 2
        ? { ...base, kind: "send", title: "Send", detail: `to ${short(log.args.to)} · key #${log.args.leaf}`, amount: `−${amt(log.args.amount)}`, keyIndex: log.args.leaf }
        : { ...base, kind: "withdraw", title: "Withdraw", detail: `Key #${log.args.leaf}`, amount: `−${amt(log.args.amount)}`, keyIndex: log.args.leaf };
    case "VouchersFunded":
      return { ...base, kind: "fund", title: "ColdNote budget", detail: `Key #${log.args.leaf}`, amount: amt(log.args.amount), keyIndex: log.args.leaf };
    case "VoucherClaimed":
      return { ...base, kind: "claim", title: "ColdNote claimed", detail: `to ${short(log.args.recipient)} · ColdNote key #${log.args.leaf}`, amount: amt(log.args.amount) };
    case "Rekeyed":
      return { ...base, kind: "rekey", title: "Re-keyed", detail: `Tree ${log.args.generation} authorized by key #${log.args.leaf}`, keyIndex: log.args.leaf };
    case "RecoverySet":
      return { ...base, kind: "recovery", title: "Recovery address changed", detail: `to ${short(log.args.recovery)} · key #${log.args.leaf}`, keyIndex: log.args.leaf };
    case "Recovered":
      return { ...base, kind: "recovery", title: "Vault recovered", detail: `Sent to ${short(log.args.to)}` };
    default:
      return undefined;
  }
};

/**
 * Live mode: rebuilds the vault's history from its events, starting at the
 * vault's `deployBlock`. Demo mode and offline actions (signing a voucher)
 * stay in the device log; the two lists are merged, chain first by tx hash.
 */
export const useChainActivity = (state: VaultState, local: ActivityItem[]) => {
  const client = usePublicClient({ chainId: state.chainId as 56 | 97 | undefined });
  const live = state.mode === "live" && Boolean(state.vault) && Boolean(client);
  const tokens = useMemo(() => state.balances.map((b) => b.token), [state.balances]);

  const query = useQuery({
    queryKey: ["qora-vault-logs", state.chainId, state.vault, tokens.length],
    enabled: live,
    staleTime: 15_000,
    refetchInterval: 30_000,
    queryFn: async (): Promise<ActivityItem[]> => {
      if (!client || !state.vault) return [];
      const vault = state.vault as Address;
      const [latest, deployed] = await Promise.all([
        client.getBlockNumber(),
        client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "deployBlock" }).catch(() => undefined),
      ]);
      const floor = deployed !== undefined ? BigInt(deployed) : latest > CHUNK * BigInt(MAX_CHUNKS) ? latest - CHUNK * BigInt(MAX_CHUNKS) : 0n;
      const raw: Log[] = [];
      for (let to = latest, n = 0; to >= floor && n < MAX_CHUNKS; n++) {
        const from = to - CHUNK + 1n > floor ? to - CHUNK + 1n : floor;
        raw.push(...(await client.getLogs({ address: vault, fromBlock: from, toBlock: to })));
        if (from === floor) break;
        to = from - 1n;
      }
      const logs = parseEventLogs({ abi: qoraVaultAbi, logs: raw });
      const blocks = [...new Set(logs.map((l) => l.blockNumber))].slice(0, 200);
      const times = new Map<bigint, number>();
      await Promise.all(blocks.map(async (b) => times.set(b, Number((await client.getBlock({ blockNumber: b })).timestamp) * 1000)));
      return logs
        .map((l) => toItem(l, times.get(l.blockNumber) ?? Date.now(), tokens))
        .filter((x): x is ActivityItem => Boolean(x))
        .sort((a, b) => b.at - a.at);
    },
  });

  const items = useMemo(() => {
    if (!live || !query.data) return local;
    const onChain = new Set(query.data.map((i) => i.hash?.toLowerCase()));
    const extra = local.filter((i) => !i.hash || !onChain.has(i.hash.toLowerCase()));
    return [...query.data, ...extra].sort((a, b) => b.at - a.at);
  }, [live, query.data, local]);

  return { items, loading: live && query.isLoading, error: query.error ? "Could not read vault history from BNB Chain." : undefined, live };
};
