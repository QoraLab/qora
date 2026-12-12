/**
 * Encrypts the mnemonic with a passphrase for storage on the user's device.
 * WebCrypto only: PBKDF2-SHA256 (600,000 rounds) → AES-256-GCM.
 */
import { generateMnemonic as bip39Generate, validateMnemonic as bip39Validate } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english";

import { fromHex, toHex } from "./hash.ts";

export const generateMnemonic = (): string => bip39Generate(wordlist, 256);
export const validateMnemonic = (mnemonic: string): boolean =>
  bip39Validate(mnemonic.trim().toLowerCase().split(/\s+/).join(" "), wordlist);
export const isMnemonicWord = (word: string): boolean => wordlist.includes(word.trim().toLowerCase());

export interface EncryptedKeystore {
  version: 1;
  kdf: "pbkdf2-sha256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

const ITERATIONS = 600_000;
const enc = new TextEncoder();
const dec = new TextDecoder();
const buf = (bytes: Uint8Array): ArrayBuffer => bytes.slice().buffer as ArrayBuffer;

const deriveKey = async (passphrase: string, salt: Uint8Array, iterations: number) => {
  const base = await crypto.subtle.importKey("raw", buf(enc.encode(passphrase)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: buf(salt), iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
};

export const encryptMnemonic = async (mnemonic: string, passphrase: string): Promise<EncryptedKeystore> => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, ITERATIONS);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: buf(iv) }, key, buf(enc.encode(mnemonic))));
  return { version: 1, kdf: "pbkdf2-sha256", iterations: ITERATIONS, salt: toHex(salt), iv: toHex(iv), ciphertext: toHex(ct) };
};

export const decryptMnemonic = async (store: EncryptedKeystore, passphrase: string): Promise<string> => {
  const key = await deriveKey(passphrase, fromHex(store.salt), store.iterations);
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf(fromHex(store.iv)) }, key, buf(fromHex(store.ciphertext)));
    return dec.decode(plain);
  } catch {
    throw new Error("Wrong passphrase");
  }
};

/**
 * Keystore sealed by a passkey. The WebAuthn PRF extension yields a 32-byte
 * secret bound to one passkey credential; HKDF-SHA256 turns it into an
 * AES-256-GCM key. The passkey ceremony itself runs in the app, not here.
 */
export interface PasskeyKeystore {
  version: 1;
  kdf: "webauthn-prf-hkdf";
  /** base64url credential id of the passkey. */
  credentialId: string;
  /** PRF input (hex). Also the HKDF salt. */
  prfSalt: string;
  iv: string;
  ciphertext: string;
}

export type Keystore = EncryptedKeystore | PasskeyKeystore;

export const isPasskeyKeystore = (k: Keystore): k is PasskeyKeystore => k.kdf === "webauthn-prf-hkdf";

const HKDF_INFO = enc.encode("QORA/KEYSTORE/PRF/V1");

const keyFromSecret = async (secret: Uint8Array, salt: Uint8Array) => {
  const base = await crypto.subtle.importKey("raw", buf(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: buf(salt), info: buf(HKDF_INFO) },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
};

export const encryptMnemonicWithSecret = async (
  mnemonic: string,
  secret: Uint8Array,
  meta: { credentialId: string; prfSalt: Uint8Array },
): Promise<PasskeyKeystore> => {
  if (secret.length < 32) throw new Error("PRF secret too short");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFromSecret(secret, meta.prfSalt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: buf(iv) }, key, buf(enc.encode(mnemonic))));
  return { version: 1, kdf: "webauthn-prf-hkdf", credentialId: meta.credentialId, prfSalt: toHex(meta.prfSalt), iv: toHex(iv), ciphertext: toHex(ct) };
};

export const decryptMnemonicWithSecret = async (store: PasskeyKeystore, secret: Uint8Array): Promise<string> => {
  const key = await keyFromSecret(secret, fromHex(store.prfSalt));
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf(fromHex(store.iv)) }, key, buf(fromHex(store.ciphertext)));
    return dec.decode(plain);
  } catch {
    throw new Error("This passkey does not open this vault key");
  }
};
