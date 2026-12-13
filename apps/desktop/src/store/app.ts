import { formatUnits } from "viem";
import { toast } from "sonner";
import { create } from "zustand";

import type { Activity, Asset, Device, SignedVoucher } from "@/types";
import { TOKENS, readVault, vaultOf } from "@/lib/chain";
import { clearKeystore, readKeystore, writeKeystore } from "@/lib/keychain";
import { openSecret, sealSecret } from "@/lib/secret";
import { ensureVault, newDesktopSecret, openSession, type Session } from "@/lib/vault";
import { deposit as depositAction, rekey as rekeyAction, send as sendAction, withdraw } from "@/lib/vault-actions";

export type Phase = "boot" | "onboarding" | "locked" | "app";
export type View = "overview" | "assets" | "send" | "vouchers" | "keys" | "activity" | "devices" | "settings";

export type Settings = {
  autoLockMinutes: number;
  requirePassphraseOnSend: boolean;
  windowsHello: boolean;
  offlineByDefault: boolean;
  reduceMotion: boolean;
  rpc: string;
  hideBalances: boolean;
};

const id = () => Math.random().toString(36).slice(2, 10);

const emptyAsset = (symbol: string, name: string): Asset => ({ symbol, name, amount: 0, price: 0, budget: 0, change: 0, spark: [] });

type State = {
  phase: Phase;
  view: View;
  collapsed: boolean;
  paletteOpen: boolean;
  offline: boolean;
  live: boolean;
  busy: boolean;
  error?: string;
  hasKeystore: boolean;
  account?: string;
  vault?: string;
  recovery?: string;
  inactivityDays: number;
  assets: Asset[];
  activity: Activity[];
  vouchers: SignedVoucher[];
  devices: Device[];
  usedKeys: number;
  usedVoucherKeys: number;
  generation: number;
  lastActivity: number;
  session?: Session;
  settings: Settings;
  init: () => Promise<void>;
  booted: () => void;
  prepare: (passphrase: string) => Promise<void>;
  deploy: (recovery: string) => Promise<void>;
  unlock: (passphrase: string) => Promise<boolean>;
  refresh: () => Promise<void>;
  lock: () => void;
  forget: () => Promise<void>;
  go: (view: View) => void;
  setCollapsed: (v: boolean) => void;
  setPalette: (v: boolean) => void;
  setOffline: (v: boolean) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  spend: (kind: "withdraw" | "send", symbol: string, amount: number, to?: string) => Promise<number>;
  deposit: (symbol: string, amount: number) => Promise<void>;
  signVoucher: (symbol: string, amount: number, recipient: string, days: number, code: string) => SignedVoucher;
  rekey: () => Promise<void>;
  forgetDevice: (id: string) => void;
};

/** Interface state. Every value is read from the vault contract after unlock. */
export const useApp = create<State>((set, get) => ({
  phase: "boot",
  view: "overview",
  collapsed: false,
  paletteOpen: false,
  offline: false,
  live: false,
  busy: false,
  hasKeystore: false,
  inactivityDays: 180,
  assets: TOKENS.map((t) => emptyAsset(t.symbol, t.name)),
  activity: [],
  vouchers: [],
  devices: [{ id: "this", name: "This computer", kind: "desktop", lastSeen: Date.now(), current: true, signsVouchers: true }],
  usedKeys: 0,
  usedVoucherKeys: 0,
  generation: 0,
  lastActivity: Date.now(),
  settings: {
    autoLockMinutes: 5,
    requirePassphraseOnSend: false,
    windowsHello: false,
    offlineByDefault: false,
    reduceMotion: false,
    rpc: "https://bnb-mainnet.g.alchemy.com/v2/…",
    hideBalances: false,
  },

  init: async () => {
    try {
      const store = await readKeystore();
      set({ hasKeystore: Boolean(store) });
    } catch {
      set({ hasKeystore: false });
    }
  },

  booted: () => set({ phase: get().hasKeystore ? "locked" : "onboarding" }),

  prepare: async (passphrase) => {
    set({ busy: true, error: undefined });
    try {
      const secret = newDesktopSecret();
      await writeKeystore(await sealSecret(secret, passphrase));
      const session = await openSession(secret);
      set({ session, account: session.account.address, hasKeystore: true, busy: false });
    } catch (error) {
      set({ busy: false, error: error instanceof Error ? error.message : "Could not create the keys" });
    }
  },

  deploy: async (recovery) => {
    const session = get().session;
    if (!session) {
      set({ error: "Unlock or create the keys first" });
      return;
    }
    set({ busy: true, error: undefined });
    try {
      const vault = await ensureVault(session, recovery as `0x${string}`);
      await loadVault(set, session, vault);
      set({ phase: "app", busy: false });
      toast.success("Vault deployed", { description: shortVault(vault) });
    } catch (error) {
      set({ busy: false, error: error instanceof Error ? error.message : "Could not deploy the vault" });
    }
  },

  unlock: async (passphrase) => {
    set({ busy: true, error: undefined });
    try {
      const store = await readKeystore();
      if (!store) throw new Error("No keystore on this computer");
      const secret = await openSecret(store, passphrase);
      const session = await openSession(secret);
      const vault = await vaultOf(session.account.address);
      if (!vault) {
        set({ session, account: session.account.address, phase: "onboarding", busy: false });
        return true;
      }
      await loadVault(set, session, vault);
      set({ phase: "app", busy: false });
      return true;
    } catch (error) {
      set({ busy: false, error: error instanceof Error ? error.message : "Could not unlock" });
      return false;
    }
  },

  refresh: async () => {
    const { account } = get();
    if (!account) return;
    try {
      const read = await readVault(account as `0x${string}`);
      if (!read) return;
      set({
        vault: read.vault,
        usedKeys: read.nextLeaf,
        generation: read.generation,
        recovery: read.recovery,
        lastActivity: read.lastActivity,
        inactivityDays: Math.round(read.inactivityPeriod / 86_400),
        assets: TOKENS.map((token) => {
          const row = read.balances.find((b) => b.token.address === token.address);
          return {
            symbol: token.symbol,
            name: token.name,
            amount: row ? Number(formatUnits(row.amount, token.decimals)) : 0,
            price: 0,
            budget: row ? Number(formatUnits(row.budget, token.decimals)) : 0,
            change: 0,
            spark: [],
          };
        }),
      });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Chain read failed" });
    }
  },

  lock: () => set({ phase: "locked", paletteOpen: false, session: undefined, live: false }),

  forget: async () => {
    await clearKeystore();
    set({
      phase: "onboarding",
      session: undefined,
      account: undefined,
      vault: undefined,
      recovery: undefined,
      hasKeystore: false,
      live: false,
      usedKeys: 0,
      usedVoucherKeys: 0,
      generation: 0,
      activity: [],
      vouchers: [],
      assets: TOKENS.map((t) => emptyAsset(t.symbol, t.name)),
      error: undefined,
    });
    toast.success("Keys removed", { description: "The encrypted keystore was deleted from this computer." });
  },

  go: (view) => set({ view, paletteOpen: false }),
  setCollapsed: (collapsed) => set({ collapsed }),
  setPalette: (paletteOpen) => set({ paletteOpen }),
  setOffline: (offline) => {
    set({ offline });
    toast(offline ? "Offline mode on" : "Back online", { description: offline ? "Network calls are paused. Signing still works." : "Reconnected to BNB Chain." });
  },
  setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),

  deposit: async (symbol, amount) => {
    const state = get();
    if (!state.session || !state.vault) throw new Error("Unlock the vault first");
    const token = TOKENS.find((t) => t.symbol === symbol);
    if (!token) throw new Error("Unknown token");
    const value = BigInt(Math.round(amount * 10 ** token.decimals));
    await depositAction(state.session, state.vault as `0x${string}`, token.address, value);
    set((s) => ({
      assets: s.assets.map((a) => (a.symbol === symbol ? { ...a, amount: a.amount + amount } : a)),
      lastActivity: Date.now(),
      activity: [{ id: id(), kind: "deposit", title: "Deposit", detail: symbol, amount: `+${amount.toLocaleString("en-US")} ${symbol}`, at: Date.now() }, ...s.activity],
    }));
    toast.success("Deposited", { description: `${amount} ${symbol} from this wallet` });
    void get().refresh();
  },

  spend: async (kind, symbol, amount, to) => {
    const state = get();
    if (!state.session || !state.vault) throw new Error("Unlock the vault first");
    const token = TOKENS.find((t) => t.symbol === symbol);
    if (!token) throw new Error("Unknown token");
    const leaf = state.usedKeys;
    const value = BigInt(Math.round(amount * 10 ** token.decimals));
    const hash = kind === "withdraw"
      ? await withdraw(state.session, state.vault as `0x${string}`, token.address, value, leaf)
      : await sendAction(state.session, state.vault as `0x${string}`, token.address, to as `0x${string}`, value, leaf);
    set((s) => ({
      usedKeys: s.usedKeys + 1,
      lastActivity: Date.now(),
      assets: s.assets.map((a) => (a.symbol === symbol ? { ...a, amount: Math.max(0, a.amount - amount) } : a)),
      activity: [
        {
          id: id(),
          kind,
          title: kind === "send" ? "Send" : "Withdraw",
          detail: kind === "send" ? `to ${to?.slice(0, 6)}…${to?.slice(-4)} · key #${leaf}` : `Key #${leaf}`,
          amount: `−${amount.toLocaleString("en-US")} ${symbol}`,
          key: leaf,
          at: Date.now(),
          hash: `${hash.slice(0, 6)}…${hash.slice(-4)}`,
        },
        ...s.activity,
      ],
    }));
    void get().refresh();
    return leaf;
  },

  signVoucher: (symbol, amount, recipient, days, code) => {
    const v: SignedVoucher = { id: id(), symbol, amount, recipient, expires: Date.now() + days * 86_400_000, key: get().usedVoucherKeys, at: Date.now(), code, claimed: false };
    set((s) => ({
      usedVoucherKeys: s.usedVoucherKeys + 1,
      vouchers: [v, ...s.vouchers],
      activity: [{ id: id(), kind: "voucher", title: "ColdNote signed", detail: `ColdNote key #${v.key} · offline`, amount: `${amount} ${symbol}`, at: Date.now(), offline: true }, ...s.activity],
    }));
    return v;
  },

  rekey: async () => {
    const state = get();
    if (!state.session || !state.vault) throw new Error("Unlock the vault first");
    const next = await rekeyAction(state.session, state.vault as `0x${string}`, state.usedKeys);
    set((s) => ({
      session: next,
      generation: next.generation,
      usedKeys: 0,
      usedVoucherKeys: 0,
      lastActivity: Date.now(),
      activity: [{ id: id(), kind: "rekey", title: "Re-keyed", detail: `Tree ${next.generation} authorized by key #${s.usedKeys}`, at: Date.now() }, ...s.activity],
    }));
    toast.success("Re-keyed", { description: `Tree ${next.generation} is live with 1,024 fresh keys` });
    void get().refresh();
  },
  forgetDevice: (deviceId) => set((s) => ({ devices: s.devices.filter((d) => d.id !== deviceId) })),
}));

const loadVault = async (
  set: (partial: Partial<State>) => void,
  session: Session,
  vault: `0x${string}`,
) => {
  const read = await readVault(session.account.address);
  set({
    session,
    account: session.account.address,
    vault,
    recovery: read?.recovery,
    usedKeys: read?.nextLeaf ?? 0,
    generation: read?.generation ?? 0,
    lastActivity: read?.lastActivity ?? Date.now(),
    inactivityDays: read ? Math.round(read.inactivityPeriod / 86_400) : 180,
    live: true,
    assets: TOKENS.map((token) => {
      const row = read?.balances.find((b) => b.token.address === token.address);
      return {
        symbol: token.symbol,
        name: token.name,
        amount: row ? Number(formatUnits(row.amount, token.decimals)) : 0,
        price: 0,
        budget: row ? Number(formatUnits(row.budget, token.decimals)) : 0,
        change: 0,
        spark: [],
      };
    }),
  });
};

const shortVault = (vault: string) => `${vault.slice(0, 6)}…${vault.slice(-4)}`;

export const totalUsd = (assets: Asset[]) => assets.reduce((sum, a) => sum + (a.amount + a.budget) * a.price, 0);
