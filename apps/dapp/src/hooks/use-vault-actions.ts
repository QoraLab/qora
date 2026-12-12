"use client";

import {
  Action,
  actionDigestHex,
  erc20Abi,
  fromHex,
  qoraFactoryAbi,
  qoraVaultAbi,
  rekeyExtra,
  signDigest,
  toHex,
  treeFromLeaves,
  verifyDigest,
  voucherDigestHex,
  type ActionCode,
  type HashSignature,
  type KeyTree,
} from "@qora/sdk";
import { useCallback } from "react";
import { toast } from "sonner";
import type { Address, Hex } from "viem";
import { usePublicClient, useWriteContract } from "wagmi";

import { explorerFor } from "@/config/chains";
import { factoryFor } from "@/config/contracts";
import { addTo, createDemoVault, updateDemo } from "@/lib/demo";
import { formatAmount } from "@/lib/format";
import { storage, unpackLeaves, type ActivityItem, type ActivityKind, type TreeInfo } from "@/lib/storage";
import { useSession } from "@/state/session";

import type { VaultState } from "./use-vault";

export interface PreparedAction {
  action: ActionCode;
  leaf: number;
  generation: number;
  digest: Hex;
  sig: HashSignature;
  verified: boolean;
  token?: Address;
  to?: Address;
  amount?: bigint;
  extra?: Hex;
  gas?: bigint;
  fee?: bigint;
}

export interface SignedVoucher {
  v: 1;
  chainId: number;
  vault: Address;
  generation: number;
  leaf: number;
  token: Address;
  recipient: Address;
  amount: string;
  expiry: number;
  wots: Hex[];
  authPath: Hex[];
}

const sigArg = (sig: HashSignature) => ({ wots: sig.wots.map(toHex), authPath: sig.authPath.map(toHex) });

export const loadTree = (owner: Address, info: TreeInfo): KeyTree => {
  const packed = storage.getLeaves(owner, info.generation);
  if (!packed) throw new Error("Key tree is not on this device. Rebuild it in Settings.");
  return treeFromLeaves(info.generation, fromHex(info.pubSeed), unpackLeaves(packed));
};

export const useVaultActions = (state: VaultState) => {
  const { owner, chainId, vault, profile, mode } = state;
  const master = useSession((s) => (owner && s.unlockedFor === owner.toLowerCase() ? s.master : undefined));
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const demo = mode === "demo";
  const scope = demo ? "demo" : String(chainId ?? 0);

  const log = useCallback(
    (kind: ActivityKind, title: string, detail: string, extra: Partial<ActivityItem> = {}) => {
      if (!owner) return;
      storage.addActivity(owner, scope, {
        id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        kind,
        title,
        detail,
        at: Date.now(),
        simulated: demo,
        ...extra,
      });
      // Live transactions are announced by `send`; demo actions and offline signatures here.
      if (demo || !extra.hash) toast.success(title, { description: [extra.amount, detail, demo && kind !== "voucher" && !/simulated/i.test(detail ?? "") ? "simulated" : undefined].filter(Boolean).join(" · ") });
    },
    [owner, scope, demo],
  );

  /** Sends one transaction and narrates it: wallet prompt → pending on BNB Chain → confirmed or failed. */
  const send = useCallback(
    async (request: Parameters<typeof writeContractAsync>[0], label = "Transaction"): Promise<Hex> => {
      const id = toast.loading(label, { description: "Confirm in your wallet" });
      try {
        const hash = await writeContractAsync(request);
        const view = { label: "BscScan", onClick: () => window.open(`${explorerFor(chainId)}/tx/${hash}`, "_blank", "noopener") };
        toast.loading(label, { id, description: "Waiting for BNB Chain to confirm…", action: view });
        const receipt = await client?.waitForTransactionReceipt({ hash });
        if (receipt && receipt.status !== "success") throw new Error("The transaction reverted");
        toast.success(label, { id, description: "Confirmed on chain", action: view });
        return hash;
      } catch (e) {
        const text = e instanceof Error ? e.message.split("\n")[0] : "Transaction failed";
        toast.error(label, { id, description: /reject|denied/i.test(text) ? "You declined it in your wallet" : text });
        throw e;
      }
    },
    [client, writeContractAsync, chainId],
  );

  /** Builds the contract call for a prepared action, shared by gas estimation and submit. */
  const requestFor = useCallback(
    (p: {
      action: ActionCode;
      token?: Address;
      to?: Address;
      amount?: bigint;
      extra?: Hex;
      sig: HashSignature;
    }) => {
      if (!vault) throw new Error("No vault");
      const sig = sigArg(p.sig);

      if (p.action === Action.Withdraw) {
        return { address: vault, abi: qoraVaultAbi, functionName: "withdraw", args: [p.token!, p.amount!, sig] } as const;
      }
      if (p.action === Action.Send) {
        return { address: vault, abi: qoraVaultAbi, functionName: "send", args: [p.token!, p.to!, p.amount!, sig] } as const;
      }
      if (p.action === Action.FundVouchers) {
        return {
          address: vault,
          abi: qoraVaultAbi,
          functionName: "fundVouchers",
          args: [p.token!, p.amount!, BigInt(p.extra ?? 0), sig],
        } as const;
      }
      return { address: vault, abi: qoraVaultAbi, functionName: "setRecovery", args: [p.to!, sig] } as const;
    },
    [vault],
  );

  /** Signs the next action with the next unused key and verifies it locally. */
  const prepare = useCallback(
    async (params: { action: ActionCode; token?: Address; to?: Address; amount?: bigint; extra?: Hex }): Promise<PreparedAction> => {
      if (!owner || !chainId || !vault) throw new Error("No vault");
      if (!master) throw new Error("Unlock your keys first");
      if (!profile?.ops) throw new Error("No key tree on this device");
      if (profile.ops.generation !== state.generation)
        throw new Error(`This device holds keys for tree ${profile.ops.generation}; the vault uses tree ${state.generation}.`);
      if (state.nextLeaf >= 1024) throw new Error("All 1,024 keys are used. Re-key in Settings.");
      const tree = loadTree(owner, profile.ops);
      const leaf = state.nextLeaf;
      const digest = actionDigestHex({ chainId: BigInt(chainId), vault, generation: tree.generation, leaf, ...params });
      const sig = signDigest(master, tree, leaf, fromHex(digest));
      const verified = verifyDigest(fromHex(profile.ops.root), tree.pubSeed, tree.generation, leaf, fromHex(digest), sig);

      let gas: bigint | undefined;
      let fee: bigint | undefined;
      if (!demo && client && params.action !== Action.Rekey) {
        try {
          const estimate = await client.estimateContractGas({
            ...requestFor({ ...params, sig }),
            account: owner,
          } as never);
          const price = await client.getGasPrice();
          gas = estimate;
          fee = estimate * price;
        } catch {
          // The review still works; the wallet will estimate on submit.
        }
      }

      return { ...params, leaf, generation: tree.generation, digest, sig, verified, gas, fee };
    },
    [owner, chainId, vault, master, profile, state.generation, state.nextLeaf, demo, client, requestFor],
  );

  const createVault = useCallback(
    async (recovery: Address) => {
      if (!owner || !profile?.ops || !profile.vouchers) throw new Error("Build your keys first");
      if (demo) {
        createDemoVault(owner, recovery);
        log("create", "Demo vault created", "Simulated deployment");
        return;
      }
      const factory = factoryFor(chainId);
      if (!factory) throw new Error("Qora is not deployed on this network");
      const hash = await send({
        address: factory,
        abi: qoraFactoryAbi,
        functionName: "createVault",
        args: [profile.ops.root, profile.vouchers.root, profile.ops.pubSeed, profile.vouchers.pubSeed, recovery],
      }, "Deploy vault");
      log("create", "Vault created", "Factory deployment", { hash });
    },
    [owner, profile, demo, chainId, send, log],
  );

  const deposit = useCallback(
    async (token: Address, symbol: string, decimals: number, amount: bigint) => {
      if (!owner || !vault) throw new Error("No vault");
      const label = `${formatAmount(amount, decimals)} ${symbol}`;
      if (demo) {
        updateDemo(owner, (d) => ({ ...d, balances: addTo(d.balances, token, amount) }));
        log("deposit", "Deposit", "Simulated", { amount: `+${label}` });
        return;
      }
      const allowance = await client?.readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [owner, vault] });
      if ((allowance ?? 0n) < amount) {
        await send({ address: token, abi: erc20Abi, functionName: "approve", args: [vault, amount] }, `Approve ${symbol}`);
      }
      const hash = await send({ address: vault, abi: qoraVaultAbi, functionName: "deposit", args: [token, amount] }, `Deposit ${label}`);
      log("deposit", "Deposit", symbol, { amount: `+${label}`, hash });
    },
    [owner, vault, demo, client, send, log],
  );

  /** Submits a prepared outbound action. */
  const execute = useCallback(
    async (p: PreparedAction, meta: { symbol?: string; decimals?: number }) => {
      if (!owner || !vault) throw new Error("No vault");
      if (!p.verified) throw new Error("Local verification failed; nothing was sent");
      const label = p.amount !== undefined && meta.decimals !== undefined ? `${formatAmount(p.amount, meta.decimals)} ${meta.symbol ?? ""}`.trim() : undefined;
      const extra = { keyIndex: p.leaf };

      if (demo) {
        updateDemo(owner, (d) => {
          const next = { ...d, nextLeaf: d.nextLeaf + 1 };
          if (p.action === Action.Withdraw || p.action === Action.Send) next.balances = addTo(d.balances, p.token!, -p.amount!);
          if (p.action === Action.FundVouchers) {
            next.balances = addTo(d.balances, p.token!, -p.amount!);
            next.voucherBudget = addTo(d.voucherBudget, p.token!, p.amount!);
          }
          if (p.action === Action.SetRecovery) next.recovery = p.to!;
          return next;
        });
      } else {
        const request = requestFor({ ...p, sig: p.sig });
        const labelPrefix =
          p.action === Action.SetRecovery
            ? "Change recovery"
            : p.action === Action.FundVouchers
              ? "Fund ColdNotes"
              : p.action === Action.Send
                ? "Send"
                : "Withdraw";
        const hash = await send(
          { ...request, ...(p.gas ? { gas: (p.gas * 11n) / 10n } : {}) } as never,
          `${labelPrefix}${label ? ` ${label}` : ""} · key #${p.leaf}`,
        );
        Object.assign(extra, { hash });
      }

      if (p.action === Action.Withdraw) log("withdraw", "Withdraw", `Key #${p.leaf}`, { ...extra, amount: label && `−${label}` });
      if (p.action === Action.Send) log("send", "Send", `to ${p.to?.slice(0, 6)}…${p.to?.slice(-4)} · key #${p.leaf}`, { ...extra, amount: label && `−${label}` });
      if (p.action === Action.FundVouchers) log("fund", "ColdNote budget", `Key #${p.leaf}`, { ...extra, amount: label });
      if (p.action === Action.SetRecovery) log("recovery", "Recovery address changed", `Key #${p.leaf}`, extra);
    },
    [owner, vault, demo, send, log, requestFor],
  );

  /** Signs an offline voucher with the next voucher key this device has not used. */
  const signVoucher = useCallback(
    (token: Address, recipient: Address, amount: bigint, expiry: number): SignedVoucher => {
      if (!owner || !chainId || !vault) throw new Error("No vault");
      if (!master) throw new Error("Unlock your keys first");
      if (!profile?.vouchers) throw new Error("No ColdNote keys on this device");
      const tree = loadTree(owner, profile.vouchers);
      const leaf = profile.voucherCursor;
      if (leaf >= 1024) throw new Error("All ColdNote keys are used. Re-key in Settings.");
      const digest = voucherDigestHex({ chainId: BigInt(chainId), vault, generation: tree.generation, leaf, token, recipient, amount, expiry: BigInt(expiry) });
      const sig = signDigest(master, tree, leaf, fromHex(digest));
      if (!verifyDigest(fromHex(profile.vouchers.root), tree.pubSeed, tree.generation, leaf, fromHex(digest), sig)) throw new Error("Local verification failed");
      storage.setProfile({ ...profile, voucherCursor: leaf + 1 });
      log("voucher", "ColdNote signed", `ColdNote key #${leaf}, offline`, {});
      return { v: 1, chainId, vault, generation: tree.generation, leaf, token, recipient, amount: amount.toString(), expiry, ...sigArg(sig) };
    },
    [owner, chainId, vault, master, profile, log],
  );

  const claimVoucher = useCallback(
    async (voucher: SignedVoucher, meta: { symbol: string; decimals: number }) => {
      const amount = BigInt(voucher.amount);
      const label = `${formatAmount(amount, meta.decimals)} ${meta.symbol}`;
      if (demo) {
        if (!owner) throw new Error("Connect a wallet");
        updateDemo(owner, (d) => {
          if (d.claimedVoucherLeaves.includes(voucher.leaf)) throw new Error("This ColdNote was already claimed");
          return { ...d, voucherBudget: addTo(d.voucherBudget, voucher.token, -amount), claimedVoucherLeaves: [...d.claimedVoucherLeaves, voucher.leaf] };
        });
        log("claim", "ColdNote claimed", `to ${voucher.recipient.slice(0, 6)}…${voucher.recipient.slice(-4)}`, { amount: label });
        return;
      }
      const hash = await send({
        address: voucher.vault,
        abi: qoraVaultAbi,
        functionName: "claimVoucher",
        args: [
          { token: voucher.token, recipient: voucher.recipient, amount, expiry: BigInt(voucher.expiry), leaf: voucher.leaf },
          { wots: voucher.wots, authPath: voucher.authPath },
        ],
      } as never, `Claim ${label}`);
      log("claim", "ColdNote claimed", meta.symbol, { amount: label, hash });
    },
    [demo, owner, send, log],
  );

  /** Moves the vault to a fresh key tree, authorized by a key of the current one. */
  const rekey = useCallback(
    async (ops: TreeInfo & { leaves: string }, vouchers: TreeInfo & { leaves: string }) => {
      if (!owner || !vault || !profile) throw new Error("No vault");
      const extra = rekeyExtra(ops.root, vouchers.root, ops.pubSeed, vouchers.pubSeed);
      const p = await prepare({ action: Action.Rekey, extra });
      if (!p.verified) throw new Error("Local verification failed; nothing was sent");
      storage.setLeaves(owner, ops.generation, ops.leaves);
      storage.setLeaves(owner, vouchers.generation, vouchers.leaves);
      let hash: Hex | undefined;
      if (demo) {
        updateDemo(owner, (d) => ({ ...d, generation: ops.generation, voucherGeneration: vouchers.generation, nextLeaf: 0, claimedVoucherLeaves: [] }));
      } else {
        hash = await send({
          address: vault,
          abi: qoraVaultAbi,
          functionName: "rekey",
          args: [ops.root, vouchers.root, ops.pubSeed, vouchers.pubSeed, sigArg(p.sig)],
        } as never, `Re-key · key #${p.leaf}`);
      }
      storage.setProfile({
        ...profile,
        ops: { generation: ops.generation, root: ops.root, pubSeed: ops.pubSeed },
        vouchers: { generation: vouchers.generation, root: vouchers.root, pubSeed: vouchers.pubSeed },
        voucherCursor: 0,
      });
      log("rekey", "Re-keyed", `Tree ${ops.generation} authorized by key #${p.leaf}`, { keyIndex: p.leaf, hash });
    },
    [owner, vault, profile, prepare, demo, send, log],
  );

  /**
   * Sweeps an inactive vault to its fixed recovery address. Anyone may call it
   * once the inactivity period has passed; the contract enforces both rules.
   */
  const recover = useCallback(
    async (target: Address, tokens: Address[]) => {
      if (demo) {
        if (!owner || target.toLowerCase() !== vault?.toLowerCase()) throw new Error("In demo mode only your own demo vault can be recovered");
        updateDemo(owner, (d) => ({ ...d, balances: {}, voucherBudget: {} }));
        log("recovery", "Vault recovered", `Everything sent to ${state.recovery?.slice(0, 6)}…${state.recovery?.slice(-4)}`);
        return;
      }
      const hash = await send({ address: target, abi: qoraVaultAbi, functionName: "recover", args: [tokens] } as never, "Trigger recovery");
      log("recovery", "Vault recovered", `${target.slice(0, 6)}…${target.slice(-4)} → recovery address`, { hash });
    },
    [demo, owner, vault, state.recovery, send, log],
  );

  return { master, prepare, execute, createVault, deposit, signVoucher, claimVoucher, rekey, recover, log };
};

/** Checks a voucher against a known voucher root, without any key. */
export const verifyVoucher = (voucher: SignedVoucher, voucherRoot: Hex, voucherPubSeed: Hex): boolean => {
  try {
    const digest = voucherDigestHex({
      chainId: BigInt(voucher.chainId),
      vault: voucher.vault,
      generation: voucher.generation,
      leaf: voucher.leaf,
      token: voucher.token,
      recipient: voucher.recipient,
      amount: BigInt(voucher.amount),
      expiry: BigInt(voucher.expiry),
    });
    return verifyDigest(fromHex(voucherRoot), fromHex(voucherPubSeed), voucher.generation, voucher.leaf, fromHex(digest), {
      wots: voucher.wots.map(fromHex),
      authPath: voucher.authPath.map(fromHex),
    });
  } catch {
    return false;
  }
};
