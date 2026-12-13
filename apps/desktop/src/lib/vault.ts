/**
 * Desktop vault session. The owner key signs transactions locally; the vault
 * mnemonic derives the same WOTS+ trees as the web app and the SDK.
 */
import {
  buildTree,
  generateMnemonic,
  masterFromMnemonic,
  qoraFactoryAbi,
  toHex,
  useFastKeccak,
  voucherGeneration,
  type KeyTree,
} from "@qora/sdk";
import { createWalletClient, http, zeroAddress, type Address, type Hex } from "viem";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { bsc } from "viem/chains";

import { FACTORY, client, vaultOf } from "./chain";
import { newSecret, type Secret } from "./secret";

export type Session = {
  secret: Secret;
  account: PrivateKeyAccount;
  master: Uint8Array;
  generation: number;
  ops: KeyTree;
  vouchers: KeyTree;
};

const RPC = "https://bnb-mainnet.g.alchemy.com/v2/alch_nce2j4NzguXewKesHVcwY";

export const walletFor = (secret: Secret) =>
  createWalletClient({ account: privateKeyToAccount(secret.ownerPrivateKey), chain: bsc, transport: http(RPC) });

export const openSession = async (secret: Secret, generation = 0): Promise<Session> => {
  await useFastKeccak();
  const master = masterFromMnemonic(secret.mnemonic);
  return {
    secret,
    account: privateKeyToAccount(secret.ownerPrivateKey),
    master,
    generation,
    ops: buildTree(master, generation),
    vouchers: buildTree(master, voucherGeneration(generation)),
  };
};

export const createMnemonic = () => generateMnemonic();

/** Creates the deterministic vault for this session if the owner has none. */
export const ensureVault = async (session: Session, recovery: Address): Promise<Address> => {
  const existing = await vaultOf(session.account.address);
  if (existing) return existing;

  const wallet = walletFor(session.secret);
  const hash = await wallet.writeContract({
    address: FACTORY,
    abi: qoraFactoryAbi,
    functionName: "createVault",
    args: [toHex(session.ops.root), toHex(session.vouchers.root), toHex(session.ops.pubSeed), toHex(session.vouchers.pubSeed), recovery],
    account: session.account,
    chain: bsc,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error("Vault deployment reverted");

  const vault = await vaultOf(session.account.address);
  if (!vault || vault === zeroAddress) throw new Error("Factory did not return a vault");
  return vault;
};

export const newDesktopSecret = () => newSecret(generateMnemonic());

export type { Secret } from "./secret";
export type Tree = KeyTree;
export type Hex32 = Hex;
