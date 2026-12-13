/**
 * The desktop secret bundle: the owner ECDSA key and the vault mnemonic. Both
 * are sealed together with PBKDF2-SHA256 + AES-256-GCM (SDK keystore) before
 * they reach the OS keychain. The plaintext exists only while unlocked.
 */
import { decryptMnemonic, encryptMnemonic, type EncryptedKeystore } from "@qora/sdk";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";

export type Secret = {
  version: 1;
  ownerPrivateKey: `0x${string}`;
  mnemonic: string;
};

export const newSecret = (mnemonic: string): Secret => ({
  version: 1,
  ownerPrivateKey: generatePrivateKey(),
  mnemonic,
});

export const sealSecret = (secret: Secret, passphrase: string): Promise<EncryptedKeystore> =>
  encryptMnemonic(JSON.stringify(secret), passphrase);

export const openSecret = async (store: EncryptedKeystore, passphrase: string): Promise<Secret> => {
  const raw = await decryptMnemonic(store, passphrase);
  const parsed = JSON.parse(raw) as Secret;
  if (parsed.version !== 1 || !parsed.ownerPrivateKey || !parsed.mnemonic) throw new Error("The keystore is damaged");
  return parsed;
};

export const ownerAccount = (secret: Secret): PrivateKeyAccount => privateKeyToAccount(secret.ownerPrivateKey);
