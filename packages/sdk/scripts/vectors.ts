/**
 * Generates the cross-language test vectors. The TypeScript SDK is the
 * reference: Foundry tests read the same JSON.
 *
 * Run from the repository root:
 *   npm run vectors
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { Address, Hex } from "viem";

import { Action, actionDigestHex, rekeyExtra, voucherDigestHex, type ActionCode } from "../src/digest.ts";
import { fromHex, toHex, useFastKeccak } from "../src/hash.ts";
import {
  buildTree,
  leafHash,
  leafPublicKey,
  masterFromMnemonic,
  rootFromSignature,
  signDigest,
  voucherGeneration,
} from "../src/wots.ts";

const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art";
const CHAIN_ID = 97n;
const VAULT: Address = "0x00000000000000000000000000000000000000aa";
const TOKEN: Address = "0x55d398326f99059fF775485246999027B3197955";
const TO: Address = "0x00000000000000000000000000000000000000bb";
const RECOVERY: Address = "0x00000000000000000000000000000000000000cc";
const ZERO_ADDRESS: Address = "0x0000000000000000000000000000000000000000";
const ZERO32: Hex = `0x${"00".repeat(32)}`;
const AMOUNT = 250n * 10n ** 18n;
const VOUCHER_AMOUNT = 5n * 10n ** 18n;
const EXPIRY = 2_000_000_000n;

type SignatureJson = { wots: Hex[]; authPath: Hex[] };

type ActionParamsJson = {
  chainId: string;
  vault: Address;
  generation: number;
  leaf: number;
  action: number;
  token: Address;
  to: Address;
  amount: string;
  extra: Hex;
};

type ActionVector = {
  name: string;
  action: number;
  leaf: number;
  params: ActionParamsJson;
  digest: Hex;
  signature: SignatureJson;
  rootFromSignature: Hex;
};

type VoucherParamsJson = {
  chainId: string;
  vault: Address;
  generation: number;
  leaf: number;
  token: Address;
  recipient: Address;
  amount: string;
  expiry: string;
};

type VoucherVector = {
  name: string;
  leaf: number;
  params: VoucherParamsJson;
  digest: Hex;
  signature: SignatureJson;
  rootFromSignature: Hex;
};

const signatureJson = (sig: { wots: Uint8Array[]; authPath: Uint8Array[] }): SignatureJson => ({
  wots: sig.wots.map(toHex),
  authPath: sig.authPath.map(toHex),
});

const paramsJson = (p: {
  chainId: bigint;
  vault: Address;
  generation: number;
  leaf: number;
  action: number;
  token?: Address;
  to?: Address;
  amount?: bigint;
  extra?: Hex;
}): ActionParamsJson => ({
  chainId: p.chainId.toString(),
  vault: p.vault,
  generation: p.generation,
  leaf: p.leaf,
  action: p.action,
  token: p.token ?? ZERO_ADDRESS,
  to: p.to ?? ZERO_ADDRESS,
  amount: (p.amount ?? 0n).toString(),
  extra: p.extra ?? ZERO32,
});

const main = async () => {
  await useFastKeccak();

  const master = masterFromMnemonic(MNEMONIC);
  const ops = buildTree(master, 0);
  const vouchers = buildTree(master, voucherGeneration(0));

  const expiryWord = `0x${EXPIRY.toString(16).padStart(64, "0")}` as Hex;
  const rekey = rekeyExtra(
    toHex(ops.root),
    toHex(vouchers.root),
    toHex(ops.pubSeed),
    toHex(vouchers.pubSeed),
  );

  const definitions: {
    name: string;
    action: ActionCode;
    leaf: number;
    token?: Address;
    to?: Address;
    amount?: bigint;
    extra?: Hex;
  }[] = [
    { name: "withdraw", action: Action.Withdraw, leaf: 0, token: TOKEN, amount: AMOUNT },
    { name: "send", action: Action.Send, leaf: 1, token: TOKEN, to: TO, amount: AMOUNT },
    { name: "fundColdNotes", action: Action.FundVouchers, leaf: 2, token: TOKEN, amount: AMOUNT, extra: expiryWord },
    { name: "rekey", action: Action.Rekey, leaf: 3, extra: rekey },
    { name: "setRecovery", action: Action.SetRecovery, leaf: 4, to: RECOVERY },
  ];

  const actions: ActionVector[] = definitions.map((definition) => {
    const p = {
      chainId: CHAIN_ID,
      vault: VAULT,
      generation: ops.generation,
      leaf: definition.leaf,
      action: definition.action,
      token: definition.token,
      to: definition.to,
      amount: definition.amount,
      extra: definition.extra,
    };
    const digest = actionDigestHex(p);
    const signature = signDigest(master, ops, definition.leaf, fromHex(digest));
    const recovered = toHex(rootFromSignature(ops.pubSeed, ops.generation, definition.leaf, fromHex(digest), signature));
    if (recovered !== toHex(ops.root)) throw new Error(`Signature for ${definition.name} does not verify`);

    return {
      name: definition.name,
      action: definition.action,
      leaf: definition.leaf,
      params: paramsJson(p),
      digest,
      signature: signatureJson(signature),
      rootFromSignature: recovered,
    };
  });

  const voucherActions: VoucherVector[] = [0, 1].map((leaf) => {
    const p = {
      chainId: CHAIN_ID,
      vault: VAULT,
      generation: vouchers.generation,
      leaf,
      token: TOKEN,
      recipient: TO,
      amount: VOUCHER_AMOUNT,
      expiry: EXPIRY,
    };
    const digest = voucherDigestHex(p);
    const signature = signDigest(master, vouchers, leaf, fromHex(digest));
    const recovered = toHex(rootFromSignature(vouchers.pubSeed, vouchers.generation, leaf, fromHex(digest), signature));
    if (recovered !== toHex(vouchers.root)) throw new Error(`ColdNote signature ${leaf} does not verify`);

    return {
      name: `coldnote-${leaf}`,
      leaf,
      params: {
        chainId: p.chainId.toString(),
        vault: p.vault,
        generation: p.generation,
        leaf: p.leaf,
        token: p.token,
        recipient: p.recipient,
        amount: p.amount.toString(),
        expiry: p.expiry.toString(),
      },
      digest,
      signature: signatureJson(signature),
      rootFromSignature: recovered,
    };
  });

  const withdraw = actions[0];
  const withdrawParams = {
    chainId: BigInt(withdraw.params.chainId),
    vault: withdraw.params.vault,
    generation: withdraw.params.generation,
    leaf: withdraw.params.leaf,
    action: withdraw.params.action as ActionCode,
    token: withdraw.params.token,
    to: withdraw.params.to,
    amount: BigInt(withdraw.params.amount),
    extra: withdraw.params.extra,
  };
  const tampered = [
    {
      name: "amount changed",
      fromAction: 0,
      leaf: withdraw.leaf,
      digest: actionDigestHex({ ...withdrawParams, amount: withdrawParams.amount + 1n }),
      expected: false,
    },
    {
      name: "chain changed",
      fromAction: 0,
      leaf: withdraw.leaf,
      digest: actionDigestHex({ ...withdrawParams, chainId: 56n }),
      expected: false,
    },
    {
      name: "leaf changed",
      fromAction: 0,
      leaf: withdraw.leaf + 1,
      digest: actionDigestHex({ ...withdrawParams, leaf: withdraw.leaf + 1 }),
      expected: false,
    },
  ];

  const leaves = [0, 1, 1023].map((leaf) => {
    const pubKey = leafPublicKey(master, ops.pubSeed, ops.generation, leaf);
    return {
      leaf,
      pubKey: Array.from({ length: 67 }, (_, i) => toHex(pubKey.slice(i * 32, i * 32 + 32))),
      leafHash: toHex(leafHash(pubKey)),
    };
  });

  const vectors = {
    version: 1,
    mnemonic: MNEMONIC,
    master: toHex(master),
    chainId: CHAIN_ID.toString(),
    vault: VAULT,
    ops: { generation: ops.generation, pubSeed: toHex(ops.pubSeed), root: toHex(ops.root) },
    vouchers: {
      generation: vouchers.generation,
      pubSeed: toHex(vouchers.pubSeed),
      root: toHex(vouchers.root),
    },
    leaves,
    actions,
    voucherSignatures: voucherActions,
    tampered,
  };

  const here = dirname(fileURLToPath(import.meta.url));
  const out = join(here, "..", "test", "vectors", "vectors.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(vectors, null, 2)}\n`);

  console.log(`vectors written to ${out}`);
  console.log(`ops root       ${toHex(ops.root)}`);
  console.log(`coldnote root  ${toHex(vouchers.root)}`);
};

await main();
