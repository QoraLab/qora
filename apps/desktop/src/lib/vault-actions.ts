/**
 * Vault writes from the desktop app. Every action signs the exact digest with
 * the next one-time key and verifies it locally before anything is broadcast.
 */
import {
  Action,
  actionDigestHex,
  buildTree,
  fromHex,
  qoraVaultAbi,
  rekeyExtra,
  signDigest,
  toHex,
  verifyDigest,
  voucherDigestHex,
  voucherGeneration,
  type ActionCode,
} from "@qora/sdk";
import { erc20Abi, type Address, type Hex } from "viem";
import { bsc } from "viem/chains";

import { client } from "./chain";
import { walletFor, type Session } from "./vault";

const chainId = 56n;

const payload = (signature: { wots: Uint8Array[]; authPath: Uint8Array[] }) => ({
  wots: signature.wots.map(toHex),
  authPath: signature.authPath.map(toHex),
});

export type ActionParams = { vault?: Address; token?: Address; to?: Address; amount?: bigint; extra?: Hex };

const sign = (session: Session, action: ActionCode, leaf: number, params: ActionParams = {}) => {
  if (!params.vault) throw new Error("vault address is required");
  const digest = actionDigestHex({ chainId, vault: params.vault, generation: session.generation, leaf, action, ...params });
  const signature = signDigest(session.master, session.ops, leaf, fromHex(digest));
  if (!verifyDigest(session.ops.root, session.ops.pubSeed, session.generation, leaf, fromHex(digest), signature)) {
    throw new Error("Local signature verification failed");
  }
  return payload(signature);
};

const write = async (session: Session, address: Address, abi: readonly unknown[], functionName: string, args: readonly unknown[], value?: bigint) => {
  const wallet = walletFor(session.secret);
  const hash = await wallet.writeContract({
    address,
    abi: abi as never,
    functionName: functionName as never,
    args: args as never,
    value,
    account: session.account,
    chain: bsc,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${functionName} reverted`);
  return hash;
};

export const withdraw = async (session: Session, vault: Address, token: Address, amount: bigint, leaf: number) =>
  write(session, vault, qoraVaultAbi, "withdraw", [token, amount, sign(session, Action.Withdraw, leaf, { vault, token, amount })]);

/** Approve the vault and pull tokens from the owner wallet. */
export const deposit = async (session: Session, vault: Address, token: Address, amount: bigint) => {
  await write(session, token, erc20Abi, "approve", [vault, amount]);
  return write(session, vault, qoraVaultAbi, "deposit", [token, amount]);
};

export const send = async (session: Session, vault: Address, token: Address, to: Address, amount: bigint, leaf: number) =>
  write(session, vault, qoraVaultAbi, "send", [token, to, amount, sign(session, Action.Send, leaf, { vault, token, to, amount })]);

export const fundVouchers = async (session: Session, vault: Address, token: Address, amount: bigint, expiry: bigint, leaf: number) => {
  const extra = `0x${expiry.toString(16).padStart(64, "0")}` as Hex;
  return write(session, vault, qoraVaultAbi, "fundVouchers", [token, amount, expiry, sign(session, Action.FundVouchers, leaf, { vault, token, amount, extra })]);
};

export const claimVoucher = async (
  session: Session,
  vault: Address,
  token: Address,
  recipient: Address,
  amount: bigint,
  expiry: bigint,
  voucherLeaf: number,
) => {
  const generation = voucherGeneration(session.generation);
  const digest = voucherDigestHex({ chainId, vault, generation, leaf: voucherLeaf, token, recipient, amount, expiry });
  const signature = signDigest(session.master, session.vouchers, voucherLeaf, fromHex(digest));
  if (!verifyDigest(session.vouchers.root, session.vouchers.pubSeed, generation, voucherLeaf, fromHex(digest), signature)) {
    throw new Error("ColdNote signature does not verify locally");
  }
  return write(session, vault, qoraVaultAbi, "claimVoucher", [{ token, recipient, amount, expiry, leaf: voucherLeaf }, payload(signature)]);
};

export const setRecovery = async (session: Session, vault: Address, recovery: Address, leaf: number) =>
  write(session, vault, qoraVaultAbi, "setRecovery", [recovery, sign(session, Action.SetRecovery, leaf, { vault, to: recovery })]);

/** Re-keys to the next generation and returns the new session. */
export const rekey = async (session: Session, vault: Address, leaf: number): Promise<Session> => {
  const nextGeneration = session.generation + 1;
  const nextOps = buildTree(session.master, nextGeneration);
  const nextVouchers = buildTree(session.master, voucherGeneration(nextGeneration));
  const extra = rekeyExtra(toHex(nextOps.root), toHex(nextVouchers.root), toHex(nextOps.pubSeed), toHex(nextVouchers.pubSeed));
  await write(session, vault, qoraVaultAbi, "rekey", [
    toHex(nextOps.root),
    toHex(nextVouchers.root),
    toHex(nextOps.pubSeed),
    toHex(nextVouchers.pubSeed),
    sign(session, Action.Rekey, leaf, { vault, extra }),
  ]);
  return { ...session, generation: nextGeneration, ops: nextOps, vouchers: nextVouchers };
};
