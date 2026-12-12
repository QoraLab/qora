"use client";

import {
  decryptMnemonic,
  decryptMnemonicWithSecret,
  encryptMnemonic,
  encryptMnemonicWithSecret,
  isPasskeyKeystore,
  validateMnemonic,
  type EncryptedKeystore,
  type Keystore,
} from "@qora/sdk";
import type { Address } from "viem";

import { createPasskey, evaluatePasskey } from "./passkey";

/** How the vault key is sealed on this device. */
export type Seal = { kind: "passkey" } | { kind: "passphrase"; passphrase: string };

export const sealVaultKey = async (mnemonic: string, seal: Seal, owner: Address): Promise<Keystore> => {
  if (seal.kind === "passphrase") return encryptMnemonic(mnemonic, seal.passphrase);
  const label = `Qora vault key · ${owner.slice(0, 6)}…${owner.slice(-4)}`;
  const { credentialId, prfSalt, secret } = await createPasskey(label);
  return encryptMnemonicWithSecret(mnemonic, secret, { credentialId, prfSalt });
};

/** Opens the keystore: passkey prompt, or the passphrase given. */
export const openVaultKey = async (keystore: Keystore, passphrase?: string): Promise<string> => {
  if (isPasskeyKeystore(keystore)) return decryptMnemonicWithSecret(keystore, await evaluatePasskey(keystore.credentialId, keystore.prfSalt));
  if (!passphrase) throw new Error("Enter your passphrase");
  return decryptMnemonic(keystore, passphrase);
};

/** Portable backup: the 24 words encrypted with a passphrase, as a JSON file. */
export interface BackupFile {
  type: "qora-vault-key-backup";
  version: 1;
  owner: Address;
  createdAt: string;
  keystore: EncryptedKeystore;
}

export const makeBackupFile = async (mnemonic: string, passphrase: string, owner: Address): Promise<BackupFile> => ({
  type: "qora-vault-key-backup",
  version: 1,
  owner,
  createdAt: new Date().toISOString(),
  keystore: await encryptMnemonic(mnemonic, passphrase),
});

export const readBackupFile = async (text: string, passphrase: string): Promise<{ mnemonic: string; owner: Address }> => {
  let file: BackupFile;
  try {
    file = JSON.parse(text) as BackupFile;
  } catch {
    throw new Error("That file is not a Qora backup");
  }
  if (file.type !== "qora-vault-key-backup" || file.version !== 1) throw new Error("That file is not a Qora backup");
  const mnemonic = await decryptMnemonic(file.keystore, passphrase);
  if (!validateMnemonic(mnemonic)) throw new Error("The backup is damaged");
  return { mnemonic, owner: file.owner };
};

export const downloadJson = (name: string, data: unknown) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};
