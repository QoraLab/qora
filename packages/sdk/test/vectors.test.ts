import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import type { Address, Hex } from "viem";

import {
  actionDigestHex,
  buildTree,
  fromHex,
  leafHash,
  leafPublicKey,
  masterFromMnemonic,
  rootFromSignature,
  toHex,
  useFastKeccak,
  verifyDigest,
  voucherDigestHex,
  voucherGeneration,
  type ActionCode,
  type HashSignature,
} from "../src/index.ts";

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

type Vectors = {
  version: number;
  mnemonic: string;
  master: Hex;
  chainId: string;
  vault: Address;
  ops: { generation: number; pubSeed: Hex; root: Hex };
  vouchers: { generation: number; pubSeed: Hex; root: Hex };
  leaves: { leaf: number; pubKey: Hex[]; leafHash: Hex }[];
  actions: {
    name: string;
    action: number;
    leaf: number;
    params: ActionParamsJson;
    digest: Hex;
    signature: SignatureJson;
    rootFromSignature: Hex;
  }[];
  voucherSignatures: {
    name: string;
    leaf: number;
    params: VoucherParamsJson;
    digest: Hex;
    signature: SignatureJson;
    rootFromSignature: Hex;
  }[];
  tampered: { name: string; fromAction: number; leaf: number; digest: Hex; expected: boolean }[];
};

const vectors = JSON.parse(
  readFileSync(new URL("./vectors/vectors.json", import.meta.url), "utf8"),
) as Vectors;

await useFastKeccak();

const master = masterFromMnemonic(vectors.mnemonic);
const ops = buildTree(master, vectors.ops.generation);
const vouchers = buildTree(master, vectors.vouchers.generation);

const signatureOf = (signature: SignatureJson): HashSignature => ({
  wots: signature.wots.map(fromHex),
  authPath: signature.authPath.map(fromHex),
});

const actionParams = (params: ActionParamsJson) => ({
  chainId: BigInt(params.chainId),
  vault: params.vault,
  generation: params.generation,
  leaf: params.leaf,
  action: params.action as ActionCode,
  token: params.token,
  to: params.to,
  amount: BigInt(params.amount),
  extra: params.extra,
});

test("vectors: master and trees", () => {
  assert.equal(vectors.version, 1);
  assert.equal(toHex(master), vectors.master);
  assert.equal(toHex(ops.pubSeed), vectors.ops.pubSeed);
  assert.equal(toHex(ops.root), vectors.ops.root);
  assert.equal(toHex(vouchers.pubSeed), vectors.vouchers.pubSeed);
  assert.equal(toHex(vouchers.root), vectors.vouchers.root);
  assert.equal(vectors.vouchers.generation, voucherGeneration(0));
});

test("vectors: leaf public keys", () => {
  for (const leaf of vectors.leaves) {
    const pubKey = leafPublicKey(master, ops.pubSeed, ops.generation, leaf.leaf);
    assert.equal(leaf.pubKey.length, 67);
    assert.deepEqual(
      leaf.pubKey,
      Array.from({ length: 67 }, (_, i) => toHex(pubKey.slice(i * 32, i * 32 + 32))),
    );
    assert.equal(leaf.leafHash, toHex(leafHash(pubKey)));
  }
});

test("vectors: actions", () => {
  for (const action of vectors.actions) {
    assert.equal(action.params.leaf, action.leaf);
    assert.equal(actionDigestHex(actionParams(action.params)), action.digest);

    const signature = signatureOf(action.signature);
    assert.equal(signature.wots.length, 67);
    assert.equal(signature.authPath.length, 10);

    const digest = fromHex(action.digest);
    const recovered = toHex(
      rootFromSignature(ops.pubSeed, action.params.generation, action.leaf, digest, signature),
    );
    assert.equal(recovered, action.rootFromSignature);
    assert.equal(recovered, vectors.ops.root);
    assert.ok(verifyDigest(ops.root, ops.pubSeed, action.params.generation, action.leaf, digest, signature));
  }
});

test("vectors: ColdNote vouchers", () => {
  for (const voucher of vectors.voucherSignatures) {
    assert.equal(voucher.params.leaf, voucher.leaf);
    assert.equal(
      voucherDigestHex({
        chainId: BigInt(voucher.params.chainId),
        vault: voucher.params.vault,
        generation: voucher.params.generation,
        leaf: voucher.params.leaf,
        token: voucher.params.token,
        recipient: voucher.params.recipient,
        amount: BigInt(voucher.params.amount),
        expiry: BigInt(voucher.params.expiry),
      }),
      voucher.digest,
    );

    const signature = signatureOf(voucher.signature);
    const digest = fromHex(voucher.digest);
    const recovered = toHex(
      rootFromSignature(vouchers.pubSeed, voucher.params.generation, voucher.leaf, digest, signature),
    );
    assert.equal(recovered, voucher.rootFromSignature);
    assert.equal(recovered, vectors.vouchers.root);
    assert.ok(
      verifyDigest(vouchers.root, vouchers.pubSeed, voucher.params.generation, voucher.leaf, digest, signature),
    );
  }
});

test("vectors: tampered cases fail", () => {
  for (const tampered of vectors.tampered) {
    const source = vectors.actions[tampered.fromAction];
    const signature = signatureOf(source.signature);
    assert.notEqual(tampered.digest, source.digest);
    assert.equal(
      verifyDigest(ops.root, ops.pubSeed, ops.generation, tampered.leaf, fromHex(tampered.digest), signature),
      tampered.expected,
    );
  }
});
