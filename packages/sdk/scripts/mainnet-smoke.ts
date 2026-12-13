/**
 * BNB Smart Chain mainnet smoke test with a tiny real amount:
 * wrap BNB → create vault → deposit → withdraw → send → fund and claim a ColdNote.
 *
 * Uses a freshly generated vault mnemonic (never printed) and a throwaway
 * recipient. The owner key pays gas and must hold a small BNB balance.
 *
 *   BSC_MAINNET_RPC_URL=... E2E_OWNER_PRIVATE_KEY=... npm run mainnet:smoke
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
import { bsc } from "viem/chains";

import {
  Action,
  actionDigestHex,
  buildTree,
  erc20Abi,
  fromHex,
  generateMnemonic,
  masterFromMnemonic,
  qoraFactoryAbi,
  qoraVaultAbi,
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
const factory = (process.env.QORA_FACTORY_56 ?? "0x7095cd9a5472596399194EE01e9F46c99E4C9e21") as Address;
const wbnb = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c" as Address;
const recipient = "0x00000000000000000000000000000000000000bb" as Address;
const recovery = "0x00000000000000000000000000000000000000cc" as Address;
const explorer = "https://bscscan.com";

const wrapAbi = [
  { type: "function", name: "deposit", stateMutability: "payable", inputs: [], outputs: [] },
] as const;

const rpc = process.env.BSC_MAINNET_RPC_URL;
const key = process.env.E2E_OWNER_PRIVATE_KEY;
if (!rpc || !key) throw new Error("Set BSC_MAINNET_RPC_URL and E2E_OWNER_PRIVATE_KEY");

const account = privateKeyToAccount(key as Hex);
const publicClient = createPublicClient({ chain: bsc, transport: http(rpc) });
const walletClient = createWalletClient({ account, chain: bsc, transport: http(rpc) });

const read = async <T>(address: Address, abi: readonly unknown[], functionName: string, args: readonly unknown[] = []): Promise<T> => {
  const result = await publicClient.readContract({ address, abi: abi as never, functionName: functionName as never, args: args as never });
  return result as T;
};

const send = async (
  label: string,
  tx: { address: Address; abi: readonly unknown[]; functionName: string; args?: readonly unknown[]; value?: bigint },
): Promise<Hex> => {
  const hash = await walletClient.writeContract({
    address: tx.address,
    abi: tx.abi as never,
    functionName: tx.functionName as never,
    args: (tx.args ?? []) as never,
    value: tx.value,
    account,
    chain: bsc,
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

  const mnemonic = generateMnemonic();
  const master = masterFromMnemonic(mnemonic);
  const ops = buildTree(master, 0);
  const vouchers = buildTree(master, voucherGeneration(0));

  console.log(`owner ${account.address}`);
  console.log(`factory ${factory}`);
  console.log(`token WBNB ${wbnb}`);

  let vault = await read<Address>(factory, qoraFactoryAbi, "vaultOf", [account.address]);
  if (vault !== zeroAddress) throw new Error(`Owner already has a vault ${vault}; use a fresh owner wallet for the smoke test`);

  await send("wrap BNB", { address: wbnb, abi: wrapAbi, functionName: "deposit", value: 2_000_000_000_000_000n });
  await send("createVault", {
    address: factory,
    abi: qoraFactoryAbi,
    functionName: "createVault",
    args: [toHex(ops.root), toHex(vouchers.root), toHex(ops.pubSeed), toHex(vouchers.pubSeed), account.address],
  });
  vault = await read<Address>(factory, qoraFactoryAbi, "vaultOf", [account.address]);
  if (vault === zeroAddress) throw new Error("Factory did not return a vault");
  console.log(`vault ${vault}`);

  const signAction = (tree: KeyTree, action: ActionCode, generation: number, leaf: number, params: { token?: Address; to?: Address; amount?: bigint; extra?: Hex } = {}) => {
    const digest = actionDigestHex({ chainId, vault, generation, leaf, action, ...params });
    const signature = signDigest(master, tree, leaf, fromHex(digest));
    if (!verifyDigest(tree.root, tree.pubSeed, generation, leaf, fromHex(digest), signature)) throw new Error(`Local verification failed for ${action}`);
    return signaturePayload(signature);
  };

  const current = async () => ({
    generation: Number(await read<number>(vault, qoraVaultAbi, "generation")),
    leaf: Number(await read<number>(vault, qoraVaultAbi, "nextLeaf")),
  });

  const depositAmount = 1_500_000_000_000_000n;
  const withdrawAmount = 300_000_000_000_000n;
  const sendAmount = 200_000_000_000_000n;
  const fundAmount = 400_000_000_000_000n;
  const claimAmount = 100_000_000_000_000n;
  const expiry = BigInt(Math.floor(Date.now() / 1000) + 86_400);
  const expiryWord = `0x${expiry.toString(16).padStart(64, "0")}` as Hex;

  await send("approve", { address: wbnb, abi: erc20Abi, functionName: "approve", args: [vault, depositAmount] });
  await send("deposit", { address: vault, abi: qoraVaultAbi, functionName: "deposit", args: [wbnb, depositAmount] });

  let state = await current();
  await send("withdraw", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "withdraw",
    args: [wbnb, withdrawAmount, signAction(ops, Action.Withdraw, state.generation, state.leaf, { token: wbnb, amount: withdrawAmount })],
  });

  state = await current();
  await send("send", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "send",
    args: [wbnb, recipient, sendAmount, signAction(ops, Action.Send, state.generation, state.leaf, { token: wbnb, to: recipient, amount: sendAmount })],
  });

  state = await current();
  await send("fundColdNote", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "fundVouchers",
    args: [wbnb, fundAmount, expiry, signAction(ops, Action.FundVouchers, state.generation, state.leaf, { token: wbnb, amount: fundAmount, extra: expiryWord })],
  });

  const voucherDigest = voucherDigestHex({ chainId, vault, generation: voucherGeneration(0), leaf: 0, token: wbnb, recipient, amount: claimAmount, expiry });
  const voucherSignature = signDigest(master, vouchers, 0, fromHex(voucherDigest));
  if (!verifyDigest(vouchers.root, vouchers.pubSeed, voucherGeneration(0), 0, fromHex(voucherDigest), voucherSignature)) {
    throw new Error("ColdNote signature does not verify locally");
  }
  await send("claimColdNote", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "claimVoucher",
    args: [{ token: wbnb, recipient, amount: claimAmount, expiry, leaf: 0 }, signaturePayload(voucherSignature)],
  });

  state = await current();
  await send("setRecovery", {
    address: vault,
    abi: qoraVaultAbi,
    functionName: "setRecovery",
    args: [recovery, signAction(ops, Action.SetRecovery, state.generation, state.leaf, { to: recovery })],
  });

  const [vaultBalance, budget, recipientBalance, ownerBalance] = await Promise.all([
    read<bigint>(vault, qoraVaultAbi, "balanceOf", [wbnb]),
    read<bigint>(vault, qoraVaultAbi, "voucherBudget", [wbnb]),
    read<bigint>(wbnb, erc20Abi, "balanceOf", [recipient]),
    read<bigint>(wbnb, erc20Abi, "balanceOf", [account.address]),
  ]);

  console.log("");
  console.log(`generation        ${await read<number>(vault, qoraVaultAbi, "generation")}`);
  console.log(`nextLeaf          ${await read<number>(vault, qoraVaultAbi, "nextLeaf")}`);
  console.log(`vault WBNB        ${vaultBalance}`);
  console.log(`voucher budget    ${budget}`);
  console.log(`recipient WBNB    ${recipientBalance}`);
  console.log(`owner WBNB        ${ownerBalance}`);
  console.log(`vault explorer    ${explorer}/address/${vault}`);
};

await main();
