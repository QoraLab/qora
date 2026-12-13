/**
 * Full BNB Chain mainnet smoke test with a tiny real USDT amount.
 *
 * Fresh owner + fresh vault mnemonic → create → approve → deposit → withdraw →
 * send → fund ColdNotes → three claims by a relayer → setRecovery → re-key →
 * final withdraw → sweep. Also simulates the failure cases that must revert:
 * second vault, reused leaf, expired voucher, voucher with the wrong recipient.
 *
 * Secrets are written to a git-ignored file only while the run is in progress
 * and deleted on success, so a mid-run failure can still be recovered.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import {
  createPublicClient,
  createWalletClient,
  erc20Abi,
  http,
  parseUnits,
  zeroAddress,
  type Address,
  type Hex,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { bsc } from "viem/chains";

import {
  Action,
  actionDigestHex,
  buildTree,
  fromHex,
  generateMnemonic,
  masterFromMnemonic,
  qoraFactoryAbi,
  qoraVaultAbi,
  rekeyExtra,
  signDigest,
  toHex,
  useFastKeccak,
  verifyDigest,
  voucherDigestHex,
  voucherGeneration,
  type ActionCode,
  type KeyTree,
} from "../src/index.ts";

const chainId = 56n;
const FACTORY = (process.env.QORA_FACTORY_56 ?? "0x7095cd9a5472596399194EE01e9F46c99E4C9e21") as Address;
const USDT = "0x55d398326f99059fF775485246999027B3197955" as Address;
const RPC = process.env.BSC_MAINNET_RPC_URL;
const KEY = process.env.E2E_OWNER_PRIVATE_KEY;
if (!RPC || !KEY) throw new Error("Set BSC_MAINNET_RPC_URL and E2E_OWNER_PRIVATE_KEY");

const funder = privateKeyToAccount(KEY as Hex);
const freshKey = generatePrivateKey();
const fresh = privateKeyToAccount(freshKey);
const mnemonic = generateMnemonic();
const recovery = "0x00000000000000000000000000000000000000cc" as Address;
const recipient = funder.address;

const publicClient = createPublicClient({ chain: bsc, transport: http(RPC) });
const funderWallet = createWalletClient({ account: funder, chain: bsc, transport: http(RPC) });
const freshWallet = createWalletClient({ account: fresh, chain: bsc, transport: http(RPC) });

const txs: { label: string; hash: Hex; gasUsed: string; gasPrice: string }[] = [];
const checks: { name: string; ok: boolean; detail: string }[] = [];
const failures: string[] = [];

const check = (name: string, ok: boolean, detail = "") => {
  checks.push({ name, ok, detail });
  if (!ok) failures.push(`${name}: ${detail}`);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` · ${detail}` : ""}`);
};

const simulate = (config: unknown) => publicClient.simulateContract(config as never);

const read = async <T>(address: Address, abi: readonly unknown[], functionName: string, args: readonly unknown[] = []): Promise<T> => {
  const result = await publicClient.readContract({ address, abi: abi as never, functionName: functionName as never, args: args as never });
  return result as T;
};

const send = async (
  label: string,
  wallet: typeof funderWallet,
  tx: { address: Address; abi: readonly unknown[]; functionName: string; args?: readonly unknown[]; value?: bigint },
): Promise<Hex> => {
  const hash = await wallet.writeContract({
    address: tx.address,
    abi: tx.abi as never,
    functionName: tx.functionName as never,
    args: (tx.args ?? []) as never,
    value: tx.value,
    account: wallet.account!,
    chain: bsc,
  });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${hash}`);
  txs.push({ label, hash, gasUsed: receipt.gasUsed.toString(), gasPrice: receipt.effectiveGasPrice.toString() });
  console.log(`${label.padEnd(18)} ${hash}  https://bscscan.com/tx/${hash}`);
  return hash;
};

const signaturePayload = (signature: { wots: Uint8Array[]; authPath: Uint8Array[] }) => ({
  wots: signature.wots.map(toHex),
  authPath: signature.authPath.map(toHex),
});

const main = async () => {
  mkdirSync("../../docs/qa", { recursive: true });
  const keyFile = "../../docs/qa/.mainnet-smoke-keys.json";
  writeFileSync(keyFile, JSON.stringify({ ownerPrivateKey: freshKey, mnemonic, vault: null }, null, 2));

  await useFastKeccak();
  const master = masterFromMnemonic(mnemonic);
  const ops = buildTree(master, 0);
  const vouchers = buildTree(master, voucherGeneration(0));

  console.log(`funder ${funder.address}`);
  console.log(`fresh  ${fresh.address}`);

  // Fund the fresh owner with gas and 2 USDT.
  const fundBnb = await funderWallet.sendTransaction({ to: fresh.address, value: parseUnits("0.002", 18), account: funder, chain: bsc });
  await publicClient.waitForTransactionReceipt({ hash: fundBnb });
  txs.push({ label: "fund BNB", hash: fundBnb, gasUsed: "21000", gasPrice: "0" });
  await send("fund USDT", funderWallet, { address: USDT, abi: erc20Abi, functionName: "transfer", args: [fresh.address, parseUnits("2", 18)] });
  check("fresh owner funded", (await read<bigint>(USDT, erc20Abi, "balanceOf", [fresh.address])) === parseUnits("2", 18));

  // Create.
  await send("createVault", freshWallet, {
    address: FACTORY,
    abi: qoraFactoryAbi,
    functionName: "createVault",
    args: [toHex(ops.root), toHex(vouchers.root), toHex(ops.pubSeed), toHex(vouchers.pubSeed), recovery],
  });
  const vault = await read<Address>(FACTORY, qoraFactoryAbi, "vaultOf", [fresh.address]);
  writeFileSync(keyFile, JSON.stringify({ ownerPrivateKey: freshKey, mnemonic, vault }, null, 2));
  check("vault created", vault !== zeroAddress, vault);
  check("generation 0", Number(await read(vault, qoraVaultAbi, "generation")) === 0);
  check("nextLeaf 0", Number(await read(vault, qoraVaultAbi, "nextLeaf")) === 0);

  const sign = (tree: KeyTree, action: ActionCode, generation: number, leaf: number, params: { token?: Address; to?: Address; amount?: bigint; extra?: Hex } = {}) => {
    const digest = actionDigestHex({ chainId, vault, generation, leaf, action, ...params });
    const signature = signDigest(master, tree, leaf, fromHex(digest));
    if (!verifyDigest(tree.root, tree.pubSeed, generation, leaf, fromHex(digest), signature)) throw new Error(`local verify failed for ${action}`);
    return signaturePayload(signature);
  };

  const depositAmount = parseUnits("1", 18);
  const withdrawAmount = parseUnits("0.2", 18);
  const sendAmount = parseUnits("0.15", 18);
  const fundAmount = parseUnits("0.3", 18);
  const claimAmount = parseUnits("0.1", 18);
  const expiry = BigInt(Math.floor(Date.now() / 1000) + 86_400);
  const expiryWord = `0x${expiry.toString(16).padStart(64, "0")}` as Hex;

  // Deposit.
  await send("approve", freshWallet, { address: USDT, abi: erc20Abi, functionName: "approve", args: [vault, depositAmount] });
  await send("deposit", freshWallet, { address: vault, abi: qoraVaultAbi, functionName: "deposit", args: [USDT, depositAmount] });
  check("vault holds 1 USDT", (await read<bigint>(vault, qoraVaultAbi, "balanceOf", [USDT])) === depositAmount);
  const receiptToken = await read<Address>(vault, qoraVaultAbi, "receiptOf", [USDT]);
  check("receipt minted 1", (await read<bigint>(receiptToken, erc20Abi, "balanceOf", [fresh.address])) === depositAmount, receiptToken);

  // Withdraw.
  await send("withdraw", freshWallet, {
    address: vault, abi: qoraVaultAbi, functionName: "withdraw",
    args: [USDT, withdrawAmount, sign(ops, Action.Withdraw, 0, 0, { token: USDT, amount: withdrawAmount })],
  });
  check("withdraw left 0.8 in vault", (await read<bigint>(vault, qoraVaultAbi, "balanceOf", [USDT])) === parseUnits("0.8", 18));
  check("nextLeaf 1", Number(await read(vault, qoraVaultAbi, "nextLeaf")) === 1);

  // Send.
  await send("send", freshWallet, {
    address: vault, abi: qoraVaultAbi, functionName: "send",
    args: [USDT, recipient, sendAmount, sign(ops, Action.Send, 0, 1, { token: USDT, to: recipient, amount: sendAmount })],
  });
  check("recipient received 0.15", (await read<bigint>(USDT, erc20Abi, "balanceOf", [recipient])) >= sendAmount);
  check("nextLeaf 2", Number(await read(vault, qoraVaultAbi, "nextLeaf")) === 2);

  // Fund ColdNotes.
  await send("fundColdNotes", freshWallet, {
    address: vault, abi: qoraVaultAbi, functionName: "fundVouchers",
    args: [USDT, fundAmount, expiry, sign(ops, Action.FundVouchers, 0, 2, { token: USDT, amount: fundAmount, extra: expiryWord })],
  });
  check("voucher budget 0.3", (await read<bigint>(vault, qoraVaultAbi, "voucherBudget", [USDT])) === fundAmount);

  // Three claims by the funder (a different address than the owner), each 0.1.
  for (let leaf = 0; leaf < 3; leaf++) {
    const digest = voucherDigestHex({ chainId, vault, generation: voucherGeneration(0), leaf, token: USDT, recipient, amount: claimAmount, expiry });
    const signature = signDigest(master, vouchers, leaf, fromHex(digest));
    await send(`claim #${leaf}`, funderWallet, {
      address: vault, abi: qoraVaultAbi, functionName: "claimVoucher",
      args: [{ token: USDT, recipient, amount: claimAmount, expiry, leaf }, signaturePayload(signature)],
    });
  }
  check("voucher budget empty", (await read<bigint>(vault, qoraVaultAbi, "voucherBudget", [USDT])) === 0n);

  // setRecovery.
  await send("setRecovery", freshWallet, {
    address: vault, abi: qoraVaultAbi, functionName: "setRecovery",
    args: [recipient, sign(ops, Action.SetRecovery, 0, 3, { to: recipient })],
  });
  check("recovery updated", (await read<Address>(vault, qoraVaultAbi, "recovery")) === recipient);

  // Failure cases: each must revert; nothing is broadcast.
  const mustRevert = async (name: string, run: () => Promise<unknown>, expected: string) => {
    try {
      await run();
      check(name, false, "did not revert");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      check(name, message.toLowerCase().includes(expected.toLowerCase()), message.split("\n")[0].slice(0, 120));
    }
  };

  await mustRevert("second vault rejected", () => simulate({
    address: FACTORY, abi: qoraFactoryAbi, functionName: "createVault",
    args: [toHex(ops.root), toHex(vouchers.root), toHex(ops.pubSeed), toHex(vouchers.pubSeed), recovery], account: fresh,
  }), "VaultExists");

  await mustRevert("reused leaf rejected", () => simulate({
    address: vault, abi: qoraVaultAbi, functionName: "withdraw",
    args: [USDT, withdrawAmount, sign(ops, Action.Withdraw, 0, 0, { token: USDT, amount: withdrawAmount })], account: fresh,
  }), "Signature");

  await mustRevert("expired voucher rejected", () => {
    const digest = voucherDigestHex({ chainId, vault, generation: voucherGeneration(0), leaf: 4, token: USDT, recipient, amount: claimAmount, expiry: BigInt(Math.floor(Date.now() / 1000) - 60) });
    const signature = signDigest(master, vouchers, 4, fromHex(digest));
    return simulate({
      address: vault, abi: qoraVaultAbi, functionName: "claimVoucher",
      args: [{ token: USDT, recipient, amount: claimAmount, expiry: BigInt(Math.floor(Date.now() / 1000) - 60), leaf: 4 }, signaturePayload(signature)], account: funder,
    });
  }, "VoucherExpired");

  await mustRevert("wrong recipient rejected", () => {
    const digest = voucherDigestHex({ chainId, vault, generation: voucherGeneration(0), leaf: 5, token: USDT, recipient, amount: claimAmount, expiry });
    const signature = signDigest(master, vouchers, 5, fromHex(digest));
    return simulate({
      address: vault, abi: qoraVaultAbi, functionName: "claimVoucher",
      args: [{ token: USDT, recipient: fresh.address, amount: claimAmount, expiry, leaf: 5 }, signaturePayload(signature)], account: funder,
    });
  }, "Signature");

  // Re-key to generation 1.
  const nextOps = buildTree(master, 1);
  const nextVouchers = buildTree(master, voucherGeneration(1));
  const extra = rekeyExtra(toHex(nextOps.root), toHex(nextVouchers.root), toHex(nextOps.pubSeed), toHex(nextVouchers.pubSeed));
  await send("rekey", freshWallet, {
    address: vault, abi: qoraVaultAbi, functionName: "rekey",
    args: [toHex(nextOps.root), toHex(nextVouchers.root), toHex(nextOps.pubSeed), toHex(nextVouchers.pubSeed), sign(ops, Action.Rekey, 0, 4, { extra })],
  });
  check("generation 1", Number(await read(vault, qoraVaultAbi, "generation")) === 1);
  check("nextLeaf reset", Number(await read(vault, qoraVaultAbi, "nextLeaf")) === 0);
  check("ops root changed", (await read<Hex>(vault, qoraVaultAbi, "opsRoot")) === toHex(nextOps.root));

  // Withdraw the remainder with the new tree.
  const rest = await read<bigint>(vault, qoraVaultAbi, "balanceOf", [USDT]);
  check("vault holds 0.35 before final withdraw", rest === parseUnits("0.35", 18), rest.toString());
  await send("withdraw rest", freshWallet, {
    address: vault, abi: qoraVaultAbi, functionName: "withdraw",
    args: [USDT, rest, sign(nextOps, Action.Withdraw, 1, 0, { token: USDT, amount: rest })],
  });
  check("vault empty", (await read<bigint>(vault, qoraVaultAbi, "balanceOf", [USDT])) === 0n);

  // Sweep USDT and BNB back to the funder.
  const usdtLeft = await read<bigint>(USDT, erc20Abi, "balanceOf", [fresh.address]);
  if (usdtLeft > 0n) {
    await send("sweep USDT", freshWallet, { address: USDT, abi: erc20Abi, functionName: "transfer", args: [funder.address, usdtLeft] });
  }
  const bnbLeft = await publicClient.getBalance({ address: fresh.address });
  const reserve = parseUnits("0.0002", 18);
  if (bnbLeft > reserve) {
    try {
      const hash = await freshWallet.sendTransaction({ to: funder.address, value: bnbLeft - reserve, account: fresh, chain: bsc });
      await publicClient.waitForTransactionReceipt({ hash });
      txs.push({ label: "sweep BNB", hash, gasUsed: "21000", gasPrice: "0" });
    } catch (error) {
      check("sweep BNB", false, error instanceof Error ? error.message.split("\n")[0] : String(error));
    }
  }
  check("fresh owner USDT swept", (await read<bigint>(USDT, erc20Abi, "balanceOf", [fresh.address])) === 0n);

  rmSync(keyFile, { force: true });

  const report = {
    date: new Date().toISOString(),
    chainId: 56,
    factory: FACTORY,
    vault,
    freshOwner: fresh.address,
    recipient,
    txs,
    checks,
    failures,
  };
  writeFileSync("../../docs/qa/mainnet-usdt-smoke.json", JSON.stringify(report, null, 2));
  console.log("");
  console.log(`transactions ${txs.length}`);
  console.log(`checks       ${checks.length - failures.length}/${checks.length}`);
  console.log(`failures     ${failures.length}`);
  if (failures.length) {
    for (const failure of failures) console.log(`- ${failure}`);
    process.exitCode = 1;
  }
};

await main();
