/**
 * BSC testnet end-to-end smoke test: create a vault, deposit, withdraw, send,
 * fund and claim a ColdNote, change recovery, and re-key. Every transaction is
 * confirmed and printed with a BscScan link.
 *
 * Test-only mnemonic and testnet-only wallet. Never use this key or mnemonic
 * with real funds.
 *
 * Run from the repository root after loading the testnet env:
 *   npm run testnet:e2e
 */
import {
  createPublicClient,
  createWalletClient,
  http,
  zeroAddress,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";

import {
  Action,
  actionDigestHex,
  buildTree,
  erc20Abi,
  fromHex,
  masterFromMnemonic,
  qoraFactoryAbi,
  qoraReceiptAbi,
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

const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art";

const chainId = 97n;
const factory = (process.env.QORA_FACTORY_97 ?? "0x31bB445e596605f2D65c4F7B4395967a2f1C9579") as Address;
const token = (process.env.QORA_TUSDT_97 ?? "0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99") as Address;
const recipient = "0x00000000000000000000000000000000000000bb" as Address;
const recovery = "0x00000000000000000000000000000000000000cc" as Address;
const gasPrice = 1_000_000_000n;
const explorer = "https://testnet.bscscan.com";

const rpc = process.env.BSC_TESTNET_RPC_URL;
const key = process.env.E2E_OWNER_PRIVATE_KEY ?? process.env.DEPLOYER_PRIVATE_KEY;
if (!rpc || !key) throw new Error("Set BSC_TESTNET_RPC_URL and E2E_OWNER_PRIVATE_KEY");

const account = privateKeyToAccount(key as Hex);
const publicClient = createPublicClient({ chain: bscTestnet, transport: http(rpc) });
const walletClient = createWalletClient({ account, chain: bscTestnet, transport: http(rpc) });

const read = async <T>(
  address: Address,
  abi: readonly unknown[],
  functionName: string,
  args: readonly unknown[] = [],
): Promise<T> => {
  const result = await publicClient.readContract({
    address,
    abi: abi as never,
    functionName: functionName as never,
    args: args as never,
  });
  return result as T;
};

const send = async (
  label: string,
  tx: { address: Address; abi: readonly unknown[]; functionName: string; args?: readonly unknown[] },
): Promise<Hex> => {
  const hash = await walletClient.writeContract({
    address: tx.address,
    abi: tx.abi as never,
    functionName: tx.functionName as never,
    args: tx.args as never,
    account,
    chain: bscTestnet,
    gasPrice,
  });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${hash}`);

  console.log(`${label.padEnd(16)} ${hash}  ${explorer}/tx/${hash}`);
  return hash;
};

const signaturePayload = (signature: { wots: Uint8Array[]; authPath: Uint8Array[] }) => ({
  wots: signature.wots.map(toHex),
  authPath: signature.authPath.map(toHex),
});

const main = async () => {
  await useFastKeccak();

  const master = masterFromMnemonic(MNEMONIC);
  const ops = buildTree(master, 0);
  const vouchers = buildTree(master, voucherGeneration(0));

  console.log(`owner ${account.address}`);
  console.log(`factory ${factory}`);
  console.log(`token ${token}`);

  let vault = await read<Address>(factory, qoraFactoryAbi, "vaultOf", [account.address]);
  if (vault === zeroAddress) {
    await send("createVault", {
      address: factory,
      abi: qoraFactoryAbi,
      functionName: "createVault",
      args: [toHex(ops.root), toHex(vouchers.root), toHex(ops.pubSeed), toHex(vouchers.pubSeed), account.address],
    });
    vault = await read<Address>(factory, qoraFactoryAbi, "vaultOf", [account.address]);
  }
  if (vault === zeroAddress) throw new Error("Factory did not return a vault");
  console.log(`vault ${vault}`);

  const onchainOpsRoot = await read<Hex>(vault, qoraVaultAbi, "opsRoot");
  if (onchainOpsRoot.toLowerCase() !== toHex(ops.root).toLowerCase()) {
    throw new Error("Vault opsRoot does not match the test mnemonic tree");
  }
  if (Number(await read<number>(vault, qoraVaultAbi, "generation")) !== 0) {
    throw new Error("Vault is not on generation 0; use a fresh E2E wallet");
  }

  const signAction = (
    tree: KeyTree,
    action: ActionCode,
    generation: number,
    leaf: number,
    params: { token?: Address; to?: Address; amount?: bigint; extra?: Hex } = {},
  ) => {
    const digest = actionDigestHex({ chainId, vault, generation, leaf, action, ...params });
    const signature = signDigest(master, tree, leaf, fromHex(digest));
    if (!verifyDigest(tree.root, tree.pubSeed, generation, leaf, fromHex(digest), signature)) {
      throw new Error(`Local verification failed for ${action}`);
    }
    return signaturePayload(signature);
  };

  const current = async () => ({
    generation: Number(await read<number>(vault, qoraVaultAbi, "generation")),
    leaf: Number(await read<number>(vault, qoraVaultAbi, "nextLeaf")),
  });

  const depositAmount = 1_000n * 10n ** 18n;
  const withdrawAmount = 100n * 10n ** 18n;
  const sendAmount = 50n * 10n ** 18n;
  const fundAmount = 200n * 10n ** 18n;
  const claimAmount = 25n * 10n ** 18n;
  const expiry = BigInt(Math.floor(Date.now() / 1000) + 86_400);
  const expiryWord = `0x${expiry.toString(16).padStart(64, "0")}` as Hex;

  await send("approve", {
    address: token,
    abi: erc20Abi,
    functionName: "approve",
    args: [vault, depositAmount],
  });
  await send("deposit", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "deposit",
    args: [token, depositAmount],
  });

  let state = await current();
  await send("withdraw", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "withdraw",
    args: [token, withdrawAmount, signAction(ops, Action.Withdraw, state.generation, state.leaf, { token, amount: withdrawAmount })],
  });

  state = await current();
  await send("send", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "send",
    args: [token, recipient, sendAmount, signAction(ops, Action.Send, state.generation, state.leaf, { token, to: recipient, amount: sendAmount })],
  });

  state = await current();
  await send("fundColdNote", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "fundVouchers",
    args: [token, fundAmount, expiry, signAction(ops, Action.FundVouchers, state.generation, state.leaf, { token, amount: fundAmount, extra: expiryWord })],
  });

  const voucherDigest = voucherDigestHex({
    chainId,
    vault,
    generation: voucherGeneration(0),
    leaf: 0,
    token,
    recipient,
    amount: claimAmount,
    expiry,
  });
  const voucherSignature = signDigest(master, vouchers, 0, fromHex(voucherDigest));
  if (!verifyDigest(vouchers.root, vouchers.pubSeed, voucherGeneration(0), 0, fromHex(voucherDigest), voucherSignature)) {
    throw new Error("ColdNote signature does not verify locally");
  }
  await send("claimColdNote", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "claimVoucher",
    args: [
      { token, recipient, amount: claimAmount, expiry, leaf: 0 },
      signaturePayload(voucherSignature),
    ],
  });

  state = await current();
  await send("setRecovery", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "setRecovery",
    args: [recovery, signAction(ops, Action.SetRecovery, state.generation, state.leaf, { to: recovery })],
  });

  const nextOps = buildTree(master, 1);
  const nextVouchers = buildTree(master, voucherGeneration(1));
  const extra = rekeyExtra(
    toHex(nextOps.root),
    toHex(nextVouchers.root),
    toHex(nextOps.pubSeed),
    toHex(nextVouchers.pubSeed),
  );
  state = await current();
  await send("rekey", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "rekey",
    args: [
      toHex(nextOps.root),
      toHex(nextVouchers.root),
      toHex(nextOps.pubSeed),
      toHex(nextVouchers.pubSeed),
      signAction(ops, Action.Rekey, state.generation, state.leaf, { extra }),
    ],
  });

  const receipt = await read<Address>(vault, qoraVaultAbi, "receiptOf", [token]);
  const [vaultBalance, budget, receiptSupply, ownerBalance, recipientBalance] = await Promise.all([
    read<bigint>(vault, qoraVaultAbi, "balanceOf", [token]),
    read<bigint>(vault, qoraVaultAbi, "voucherBudget", [token]),
    receipt === zeroAddress ? 0n : read<bigint>(receipt, qoraReceiptAbi, "totalSupply"),
    read<bigint>(token, erc20Abi, "balanceOf", [account.address]),
    read<bigint>(token, erc20Abi, "balanceOf", [recipient]),
  ]);

  console.log("");
  console.log(`generation        ${await read<number>(vault, qoraVaultAbi, "generation")}`);
  console.log(`nextLeaf          ${await read<number>(vault, qoraVaultAbi, "nextLeaf")}`);
  console.log(`voucherGeneration ${await read<number>(vault, qoraVaultAbi, "voucherGeneration")}`);
  console.log(`vault balance     ${vaultBalance}`);
  console.log(`voucher budget    ${budget}`);
  console.log(`receipt supply    ${receiptSupply}`);
  console.log(`owner balance     ${ownerBalance}`);
  console.log(`recipient balance ${recipientBalance}`);
  console.log(`vault explorer    ${explorer}/address/${vault}`);
};

await main();
