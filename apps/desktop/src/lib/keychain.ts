/**
 * OS keychain bridge. In the Tauri build the encrypted keystore lives in the
 * Windows Credential Manager (Rust `keychain_*` commands). In a plain browser
 * it falls back to localStorage so the Vite dev server still works.
 */
import { invoke } from "@tauri-apps/api/core";

import type { EncryptedKeystore } from "@qora/sdk";

import { inTauri } from "./tauri";

const FALLBACK_KEY = "qora.desktop.keystore";
const ENTRY = "keystore";

export const readKeystore = async (): Promise<EncryptedKeystore | null> => {
  const raw = inTauri() ? await invoke<string | null>("keychain_get", { key: ENTRY }) : window.localStorage.getItem(FALLBACK_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as EncryptedKeystore;
  } catch {
    return null;
  }
};

export const writeKeystore = async (store: EncryptedKeystore): Promise<void> => {
  const raw = JSON.stringify(store);
  if (inTauri()) await invoke("keychain_set", { key: ENTRY, value: raw });
  else window.localStorage.setItem(FALLBACK_KEY, raw);
};

export const clearKeystore = async (): Promise<void> => {
  if (inTauri()) await invoke("keychain_delete", { key: ENTRY });
  else window.localStorage.removeItem(FALLBACK_KEY);
};
