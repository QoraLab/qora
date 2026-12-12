import { toast } from "sonner";
import { create } from "zustand";

import { ACTIVITY, ASSETS, DEVICES, USED_KEYS, USED_VOUCHER_KEYS, VAULT, type Activity, type Asset, type Device, type SignedVoucher } from "@/data/mock";

export type Phase = "boot" | "locked" | "app";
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

type State = {
  phase: Phase;
  view: View;
  collapsed: boolean;
  paletteOpen: boolean;
  offline: boolean;
  assets: Asset[];
  activity: Activity[];
  vouchers: SignedVoucher[];
  devices: Device[];
  usedKeys: number;
  usedVoucherKeys: number;
  generation: number;
  lastActivity: number;
  settings: Settings;
  booted: () => void;
  unlock: () => void;
  lock: () => void;
  go: (view: View) => void;
  setCollapsed: (v: boolean) => void;
  setPalette: (v: boolean) => void;
  setOffline: (v: boolean) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  spend: (kind: "withdraw" | "send", symbol: string, amount: number, to?: string) => number;
  signVoucher: (symbol: string, amount: number, recipient: string, days: number, code: string) => SignedVoucher;
  rekey: () => void;
  forgetDevice: (id: string) => void;
};

const id = () => Math.random().toString(36).slice(2, 10);

/** Interface state with preview data. Every action is simulated locally. */
export const useApp = create<State>((set, get) => ({
  phase: "boot",
  view: "overview",
  collapsed: false,
  paletteOpen: false,
  offline: false,
  assets: ASSETS,
  activity: ACTIVITY,
  vouchers: [],
  devices: DEVICES,
  usedKeys: USED_KEYS,
  usedVoucherKeys: USED_VOUCHER_KEYS,
  generation: VAULT.generation,
  lastActivity: VAULT.lastActivity,
  settings: {
    autoLockMinutes: 5,
    requirePassphraseOnSend: true,
    windowsHello: false,
    offlineByDefault: false,
    reduceMotion: false,
    rpc: "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
    hideBalances: false,
  },

  booted: () => set({ phase: "locked" }),
  unlock: () => set((s) => ({ phase: "app", offline: s.offline || s.settings.offlineByDefault })),
  lock: () => set({ phase: "locked", paletteOpen: false }),
  go: (view) => set({ view, paletteOpen: false }),
  setCollapsed: (collapsed) => set({ collapsed }),
  setPalette: (paletteOpen) => set({ paletteOpen }),
  setOffline: (offline) => {
    set({ offline });
    toast(offline ? "Offline mode on" : "Back online", { description: offline ? "Network calls are paused. Signing still works." : "Reconnected to BNB Chain testnet." });
  },
  setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),

  spend: (kind, symbol, amount, to) => {
    const key = get().usedKeys;
    set((s) => ({
      usedKeys: s.usedKeys + 1,
      lastActivity: Date.now(),
      assets: s.assets.map((a) => (a.symbol === symbol ? { ...a, amount: Math.max(0, a.amount - amount) } : a)),
      activity: [
        {
          id: id(),
          kind,
          title: kind === "send" ? "Send" : "Withdraw",
          detail: kind === "send" ? `to ${to?.slice(0, 6)}…${to?.slice(-4)} · key #${key}` : `Key #${key}`,
          amount: `−${amount.toLocaleString("en-US")} ${symbol}`,
          key,
          at: Date.now(),
          hash: `0x${id()}…${id().slice(0, 4)}`,
        },
        ...s.activity,
      ],
    }));
    return key;
  },

  signVoucher: (symbol, amount, recipient, days, code) => {
    const key = get().usedVoucherKeys;
    const v: SignedVoucher = { id: id(), symbol, amount, recipient, expires: Date.now() + days * 86_400_000, key, at: Date.now(), code, claimed: false };
    set((s) => ({
      usedVoucherKeys: s.usedVoucherKeys + 1,
      vouchers: [v, ...s.vouchers],
      assets: s.assets.map((a) => (a.symbol === symbol ? { ...a, budget: Math.max(0, a.budget - amount) } : a)),
      activity: [{ id: id(), kind: "voucher", title: "ColdNote signed", detail: `ColdNote key #${key} · offline`, amount: `${amount} ${symbol}`, at: Date.now(), offline: true }, ...s.activity],
    }));
    return v;
  },

  rekey: () =>
    set((s) => ({
      generation: s.generation + 1,
      usedKeys: 0,
      usedVoucherKeys: 0,
      lastActivity: Date.now(),
      activity: [{ id: id(), kind: "rekey", title: "Re-keyed", detail: `Tree ${s.generation + 1} authorized by key #${s.usedKeys}`, key: s.usedKeys, at: Date.now(), hash: `0x${id()}…` }, ...s.activity],
    })),

  forgetDevice: (deviceId) => set((s) => ({ devices: s.devices.filter((d) => d.id !== deviceId) })),
}));

export const totalUsd = (assets: Asset[]) => assets.reduce((sum, a) => sum + (a.amount + a.budget) * a.price, 0);
