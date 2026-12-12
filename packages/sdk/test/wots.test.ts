import { test } from "node:test";
import assert from "node:assert/strict";

import {
  Action, actionDigest, buildTree, digestDigits, generateMnemonic, masterFromMnemonic,
  signDigest, toHex, validateMnemonic, verifyDigest, voucherDigest, voucherGeneration, useFastKeccak,
  encryptMnemonic, decryptMnemonic,
} from "../src/index.ts";

const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art";
const VAULT = "0x00000000000000000000000000000000000000aa" as const;
const TOKEN = "0x55d398326f99059fF775485246999027B3197955" as const;
const TO = "0x00000000000000000000000000000000000000bb" as const;

const master = masterFromMnemonic(MNEMONIC);
const slowRoot = toHex(buildTree(master, 0).root);
await useFastKeccak();
const t0 = Date.now();
const tree = buildTree(master, 0);
const buildMs = Date.now() - t0;

test("mnemonics", () => {
  assert.ok(validateMnemonic(MNEMONIC));
  const fresh = generateMnemonic();
  assert.equal(fresh.split(" ").length, 24);
  assert.ok(validateMnemonic(fresh));
});

test("checksum digits", () => {
  const digits = digestDigits(new Uint8Array(32)); // all zero digits → checksum 960
  assert.equal(digits.length, 67);
  assert.deepEqual(digits.slice(64), [3, 12, 0]);
});

test("tree is deterministic", () => {
  assert.equal(tree.leaves.length, 1024);
  const again = buildTree(master, 0);
  assert.equal(toHex(again.root), toHex(tree.root));
  assert.equal(slowRoot, toHex(tree.root), "WASM and JS keccak must agree");
  console.log(`  build 1024 keys: ${buildMs} ms, root ${toHex(tree.root)}`);
});

test("sign and verify across leaves", () => {
  for (const leaf of [0, 1, 513, 1023]) {
    const digest = actionDigest({ chainId: 97n, vault: VAULT, generation: 0, leaf, action: Action.Send, token: TOKEN, to: TO, amount: 250n * 10n ** 18n });
    const sig = signDigest(master, tree, leaf, digest);
    assert.equal(sig.wots.length, 67);
    assert.equal(sig.authPath.length, 10);
    assert.ok(verifyDigest(tree.root, tree.pubSeed, 0, leaf, digest, sig));
  }
});

test("rejects tampering", () => {
  const leaf = 7;
  const params = { chainId: 97n, vault: VAULT, generation: 0, leaf, action: Action.Withdraw, token: TOKEN, to: TO, amount: 1000n } as const;
  const sig = signDigest(master, tree, leaf, actionDigest(params));
  assert.equal(verifyDigest(tree.root, tree.pubSeed, 0, leaf, actionDigest({ ...params, amount: 1001n }), sig), false);
  assert.equal(verifyDigest(tree.root, tree.pubSeed, 0, leaf, actionDigest({ ...params, to: VAULT }), sig), false);
  assert.equal(verifyDigest(tree.root, tree.pubSeed, 0, leaf + 1, actionDigest({ ...params, leaf: leaf + 1 }), sig), false);
  assert.equal(verifyDigest(tree.root, tree.pubSeed, 0, leaf, actionDigest({ ...params, chainId: 56n }), sig), false);
  const bad = { ...sig, wots: sig.wots.map((x, i) => (i === 3 ? x.map((b) => b ^ 1) : x)) };
  assert.equal(verifyDigest(tree.root, tree.pubSeed, 0, leaf, actionDigest(params), bad), false);
});

test("voucher tree is separate", () => {
  const gen = voucherGeneration(0);
  const vtree = buildTree(master, gen);
  assert.notEqual(toHex(vtree.root), toHex(tree.root));
  const d = voucherDigest({ chainId: 97n, vault: VAULT, generation: gen, leaf: 3, token: TOKEN, recipient: TO, amount: 5n, expiry: 2000000000n });
  assert.ok(verifyDigest(vtree.root, vtree.pubSeed, gen, 3, d, signDigest(master, vtree, 3, d)));
});

test("keystore round trip", async () => {
  const store = await encryptMnemonic(MNEMONIC, "correct horse");
  assert.equal(await decryptMnemonic(store, "correct horse"), MNEMONIC);
  await assert.rejects(decryptMnemonic(store, "wrong"));
});

test("passkey keystore: PRF secret round-trips, a different secret fails", async () => {
  const { encryptMnemonicWithSecret, decryptMnemonicWithSecret, generateMnemonic } = await import("../src/keystore.ts");
  const words = generateMnemonic();
  const secret = crypto.getRandomValues(new Uint8Array(32));
  const prfSalt = crypto.getRandomValues(new Uint8Array(32));
  const store = await encryptMnemonicWithSecret(words, secret, { credentialId: "abc", prfSalt });
  assert.equal(await decryptMnemonicWithSecret(store, secret), words);
  await assert.rejects(decryptMnemonicWithSecret(store, crypto.getRandomValues(new Uint8Array(32))));
});
