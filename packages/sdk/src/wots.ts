/**
 * WOTS+ one-time signatures and the Merkle tree that holds them.
 * Spec: apps/web/src/data/docs/pages.ts → "specification". Draft, unaudited.
 */
import { mnemonicToSeedSync } from "@scure/bip39";

import { H, equalBytes, keccak, tag, u16, u32 } from "./hash.ts";

export const N = 32;
export const W = 16;
export const LEN1 = 64;
export const LEN2 = 3;
export const LEN = LEN1 + LEN2; // 67
export const TREE_HEIGHT = 10;
export const TREE_SIZE = 1 << TREE_HEIGHT; // 1024
export const VOUCHER_GENERATION_FLAG = 0x80000000;

/** Generation number of the n-th voucher tree (unsigned; `|` would go negative in JS). */
export const voucherGeneration = (n: number): number => VOUCHER_GENERATION_FLAG + n;

const TAG_MASTER = tag("QORA/MASTER");
const TAG_PUBSEED = tag("QORA/PUBSEED");
const TAG_SK = tag("QORA/WOTS-SK");
const TAG_CHAIN = tag("QORA/CHAIN");
const TAG_LEAF = tag("QORA/LEAF");
const TAG_NODE = tag("QORA/NODE");

export const masterFromMnemonic = (mnemonic: string): Uint8Array =>
  H(TAG_MASTER, mnemonicToSeedSync(mnemonic.trim().toLowerCase().split(/\s+/).join(" "), ""));

export const pubSeedFor = (master: Uint8Array, generation: number): Uint8Array =>
  H(TAG_PUBSEED, master, u32(generation));

export const secretElement = (master: Uint8Array, generation: number, leaf: number, i: number): Uint8Array =>
  H(TAG_SK, master, u32(generation), u32(leaf), u16(i));

/**
 * A reusable chain hasher for one (generation, leaf, i) position. The 52-byte
 * prefix is fixed; only the step index and the running value change.
 */
const chainHasher = (pubSeed: Uint8Array, generation: number, leaf: number, i: number) => {
  const buf = new Uint8Array(TAG_CHAIN.length + 32 + 4 + 4 + 2 + 1 + 32);
  let o = 0;
  buf.set(TAG_CHAIN, o); o += TAG_CHAIN.length;
  buf.set(pubSeed, o); o += 32;
  buf.set(u32(generation), o); o += 4;
  buf.set(u32(leaf), o); o += 4;
  buf.set(u16(i), o); o += 2;
  const stepAt = o;
  const valueAt = o + 1;
  return (x: Uint8Array, start: number, steps: number): Uint8Array => {
    let value = x;
    for (let j = start; j < start + steps; j++) {
      buf[stepAt] = j;
      buf.set(value, valueAt);
      value = keccak(buf);
    }
    return value;
  };
};

/** Base-16 digits of the digest followed by the 3-digit checksum. */
export const digestDigits = (digest: Uint8Array): number[] => {
  if (digest.length !== 32) throw new Error("Digest must be 32 bytes");
  const digits: number[] = [];
  for (const byte of digest) digits.push(byte >> 4, byte & 15);
  const checksum = digits.reduce((sum, d) => sum + (W - 1 - d), 0);
  digits.push((checksum >> 8) & 15, (checksum >> 4) & 15, checksum & 15);
  return digits;
};

export const leafPublicKey = (master: Uint8Array, pubSeed: Uint8Array, generation: number, leaf: number): Uint8Array => {
  const pk = new Uint8Array(LEN * 32);
  for (let i = 0; i < LEN; i++) {
    const chain = chainHasher(pubSeed, generation, leaf, i);
    pk.set(chain(secretElement(master, generation, leaf, i), 0, W - 1), i * 32);
  }
  return pk;
};

export const leafHash = (pk: Uint8Array): Uint8Array => H(TAG_LEAF, pk);
export const nodeHash = (left: Uint8Array, right: Uint8Array): Uint8Array => H(TAG_NODE, left, right);

export interface KeyTree {
  generation: number;
  pubSeed: Uint8Array;
  /** 1,024 leaf hashes. Public data: safe to cache. */
  leaves: Uint8Array[];
  root: Uint8Array;
}

/** Builds every layer from the leaves. layers[0] = leaves, last = [root]. */
export const merkleLayers = (leaves: Uint8Array[]): Uint8Array[][] => {
  const layers: Uint8Array[][] = [leaves];
  while (layers[layers.length - 1].length > 1) {
    const prev = layers[layers.length - 1];
    const next: Uint8Array[] = [];
    for (let k = 0; k < prev.length; k += 2) next.push(nodeHash(prev[k], prev[k + 1]));
    layers.push(next);
  }
  return layers;
};

export const treeFromLeaves = (generation: number, pubSeed: Uint8Array, leaves: Uint8Array[]): KeyTree => {
  if (leaves.length !== TREE_SIZE) throw new Error(`Expected ${TREE_SIZE} leaves`);
  const layers = merkleLayers(leaves);
  return { generation, pubSeed, leaves, root: layers[layers.length - 1][0] };
};

export const buildTree = (
  master: Uint8Array,
  generation: number,
  onProgress?: (done: number, total: number) => void,
): KeyTree => {
  const pubSeed = pubSeedFor(master, generation);
  const leaves: Uint8Array[] = [];
  for (let leaf = 0; leaf < TREE_SIZE; leaf++) {
    leaves.push(leafHash(leafPublicKey(master, pubSeed, generation, leaf)));
    if (onProgress && (leaf % 16 === 15 || leaf === TREE_SIZE - 1)) onProgress(leaf + 1, TREE_SIZE);
  }
  return treeFromLeaves(generation, pubSeed, leaves);
};

export const authPath = (leaves: Uint8Array[], leaf: number): Uint8Array[] => {
  const layers = merkleLayers(leaves);
  const path: Uint8Array[] = [];
  let index = leaf;
  for (let level = 0; level < TREE_HEIGHT; level++) {
    path.push(layers[level][index ^ 1]);
    index >>= 1;
  }
  return path;
};

export interface HashSignature {
  wots: Uint8Array[]; // 67 × 32 bytes
  authPath: Uint8Array[]; // 10 × 32 bytes
}

export const signDigest = (master: Uint8Array, tree: KeyTree, leaf: number, digest: Uint8Array): HashSignature => {
  if (leaf < 0 || leaf >= TREE_SIZE) throw new Error("Leaf out of range");
  const digits = digestDigits(digest);
  const wots = digits.map((d, i) =>
    chainHasher(tree.pubSeed, tree.generation, leaf, i)(secretElement(master, tree.generation, leaf, i), 0, d),
  );
  return { wots, authPath: authPath(tree.leaves, leaf) };
};

/** Recomputes the root the signature claims. Mirrors the on-chain verifier. */
export const rootFromSignature = (
  pubSeed: Uint8Array,
  generation: number,
  leaf: number,
  digest: Uint8Array,
  sig: HashSignature,
): Uint8Array => {
  if (sig.wots.length !== LEN || sig.authPath.length !== TREE_HEIGHT) throw new Error("Malformed signature");
  const digits = digestDigits(digest);
  const pk = new Uint8Array(LEN * 32);
  digits.forEach((d, i) => {
    pk.set(chainHasher(pubSeed, generation, leaf, i)(sig.wots[i], d, W - 1 - d), i * 32);
  });
  let node = leafHash(pk);
  let index = leaf;
  for (const sibling of sig.authPath) {
    node = index & 1 ? nodeHash(sibling, node) : nodeHash(node, sibling);
    index >>= 1;
  }
  return node;
};

export const verifyDigest = (
  root: Uint8Array,
  pubSeed: Uint8Array,
  generation: number,
  leaf: number,
  digest: Uint8Array,
  sig: HashSignature,
): boolean => equalBytes(rootFromSignature(pubSeed, generation, leaf, digest, sig), root);
