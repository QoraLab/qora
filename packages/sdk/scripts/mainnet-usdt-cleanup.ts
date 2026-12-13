/**
 * Recovers the funds left in a half-finished smoke vault: claims the two
 * remaining ColdNotes, withdraws the free balance, and sweeps USDT + BNB back.
 * Reads the git-ignored key file written by the interrupted run.
 */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, erc20Abi, http, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bsc } from "viem/chains";

import {
  Action,
  actionDigestHex,
  buildTree,
  fromHex,
  masterFromMnemonic,
  qoraVaultAbi,
  signDigest,
  toHex,
  useFastKeccak,
  voucherDigestHex,
  voucherGeneration,
} from "../src/index.ts";

const RPC = process.env.BSC_MAINNET_RPC_URL;
const FUNDER_KEY = process.env.E2E_OWNER_PRIVATE_KEY;
if (!RPC || !FUNDER_KEY) throw new Error("Set BSC_MAINNET_RPC_URL and E2E_OWNER_PRIVATE_KEY");

const USDT = "0x55d398326f99059fF775485246999027B3197955" as Address;
const keys = JSON.parse(readFileSync("../../docs/qa/.mainnet-smoke-keys.json", "utf8")) as {
  ownerPrivateKey: Hex;
  mnemonic: string;
  vault: Address;
};

const funder = privateKeyToAccount(FUNDER_KEY as Hex);
const owner = privateKeyToAccount(keys.ownerPrivateKey);
const vault = keys.vault;
const publicClient = createPublicClient({ chain: bsc, transport: http(RPC) });
const ownerWallet = createWalletClient({ account: owner, chain: bsc, transport: http(RPC) });
const funderWallet = createWalletClient({ account: funder, chain: bsc, transport: http(RPC) });

const read = async <T>(address: Address, abi: readonly unknown[], functionName: string, args: readonly unknown[] = []): Promise<T> =>
  (await publicClient.readContract({ address, abi: abi as never, functionName: functionName as never, args: args as never })) as T;

const send = async (label: string, wallet: typeof ownerWallet, address: Address, abi: readonly unknown[], functionName: string, args: readonly unknown[]) => {
  const hash = await wallet.writeContract({ address, abi: abi as never, functionName: functionName as never, args: args as never, account: wallet.account!, chain: bsc });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${hash}`);
  console.log(`${label.padEnd(16)} ${hash}`);
  return hash;
};

const payload = (signature: { wots: Uint8Array[]; authPath: Uint8Array[] }) => ({
  wots: signature.wots.map(toHex),
  authPath: signature.authPath.map(toHex),
});

const main = async () => {
  await useFastKeccak();
  const master = masterFromMnemonic(keys.mnemonic);
  const ops = buildTree(master, 0);
  const vouchers = buildTree(master, voucherGeneration(0));

  const [generation, nextLeaf, budget, balance] = await Promise.all([
    read<number>(vault, qoraVaultAbi, "generation"),
    read<number>(vault, qoraVaultAbi, "nextLeaf"),
    read<bigint>(vault, qoraVaultAbi, "voucherBudget", [USDT]),
    read<bigint>(vault, qoraVaultAbi, "balanceOf", [USDT]),
  ]);
  console.log({ generation, nextLeaf, budget: budget.toString(), balance: balance.toString() });
  if (Number(generation) !== 0) throw new Error("Only the generation-0 failed vault is handled here");

  const amount = 100_000_000_000_000_000n;
  const expiry = BigInt(Math.floor(Date.now() / 1000) + 86_400);
  for (const leaf of [1, 2]) {
    const digest = voucherDigestHex({ chainId: 56n, vault, generation: voucherGeneration(0), leaf, token: USDT, recipient: funder.address, amount, expiry });
    const signature = signDigest(master, vouchers, leaf, fromHex(digest));
    await send(`claim #${leaf}`, funderWallet as never, vault, qoraVaultAbi, "claimVoucher", [
      { token: USDT, recipient: funder.address, amount, expiry, leaf },
      payload(signature),
    ]);
  }
  console.log("budget left", (await read<bigint>(vault, qoraVaultAbi, "voucherBudget", [USDT])).toString());

  const free = await read<bigint>(vault, qoraVaultAbi, "balanceOf", [USDT]);
  const leaf = Number(await read<number>(vault, qoraVaultAbi, "nextLeaf"));
  const digest = actionDigestHex({ chainId: 56n, vault, generation: 0, leaf, action: Action.Withdraw, token: USDT, amount: free });
  const signature = signDigest(master, ops, leaf, fromHex(digest));
  await send("withdraw rest", ownerWallet, vault, qoraVaultAbi, "withdraw", [USDT, free, payload(signature)]);
  console.log("vault USDT", (await read<bigint>(vault, qoraVaultAbi, "balanceOf", [USDT])).toString());

  const usdt = await read<bigint>(USDT, erc20Abi, "balanceOf", [owner.address]);
  if (usdt > 0n) await send("sweep USDT", ownerWallet, USDT, erc20Abi, "transfer", [funder.address, usdt]);
  const bnb = await publicClient.getBalance({ address: owner.address });
  const fee = 21_000n * (await publicClient.getGasPrice());
  if (bnb > fee) {
    const hash = await ownerWallet.sendTransaction({ to: funder.address, value: bnb - fee, account: owner, chain: bsc });
    await publicClient.waitForTransactionReceipt({ hash });
    console.log("sweep BNB", hash);
  }

  rmSync("../../docs/qa/.mainnet-smoke-keys.json", { force: true });
  writeFileSync("../../docs/qa/mainnet-usdt-cleanup.json", JSON.stringify({ vault, owner: owner.address, date: new Date().toISOString() }, null, 2));
  console.log("cleaned", vault);
};

await main();
