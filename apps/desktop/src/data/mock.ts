/**
 * Preview data for the interface. Nothing here comes from a chain: the
 * desktop shell is not wired to contracts yet. Replace this module with
 * Tauri commands + chain reads when wiring it up.
 */
export type Asset = { symbol: string; name: string; amount: number; price: number; budget: number; change: number; spark: number[] };
export type ActivityKind = "deposit" | "withdraw" | "send" | "fund" | "voucher" | "claim" | "rekey" | "recovery" | "create";
export type Activity = { id: string; kind: ActivityKind; title: string; detail: string; amount?: string; key?: number; at: number; hash?: string; offline?: boolean };
export type SignedVoucher = { id: string; symbol: string; amount: number; recipient: string; expires: number; key: number; at: number; code: string; claimed: boolean };
export type Device = { id: string; name: string; kind: "desktop" | "browser"; lastSeen: number; current: boolean; signsVouchers: boolean };

const H = 3_600_000;
const D = 24 * H;
const now = Date.now();

const walk = (seed: number, n = 30, drift = 0.002, vol = 0.02) => {
  let x = 1;
  let s = seed;
  return Array.from({ length: n }, () => {
    s = (s * 9301 + 49297) % 233280;
    x *= 1 + drift + (s / 233280 - 0.5) * vol;
    return x;
  });
};

export const VAULT = {
  address: "0x07f0c2b9a4e11d5f8a3c6e2d9b7f41a0c55e3717",
  owner: "0x1111111111111111111111111111111111111111",
  recovery: "0x2222222222222222222222222222222222222222",
  network: "BNB Chain testnet",
  generation: 0,
  inactivityDays: 180,
  lastActivity: now - 3 * D,
};

export const ASSETS: Asset[] = [
  { symbol: "USDT", name: "Tether USD", amount: 1225, price: 1, budget: 90, change: 0.01, spark: walk(3, 30, 0, 0.001) },
  { symbol: "BTCB", name: "Bitcoin BEP20", amount: 0.0412, price: 97_250, budget: 0, change: 2.84, spark: walk(11, 30, 0.003, 0.04) },
  { symbol: "WBNB", name: "Wrapped BNB", amount: 6.5, price: 712.4, budget: 0, change: -1.12, spark: walk(7, 30, -0.001, 0.035) },
  { symbol: "USDC", name: "USD Coin", amount: 420, price: 1, budget: 0, change: 0, spark: walk(5, 30, 0, 0.001) },
  { symbol: "FDUSD", name: "First Digital USD", amount: 3, price: 1, budget: 0, change: 0, spark: walk(2, 30, 0, 0.001) },
];

/** 30 days of total vault value, for the overview chart. */
export const HISTORY: number[] = (() => {
  const w = walk(42, 30, 0.004, 0.03);
  const end = ASSETS.reduce((s, a) => s + a.amount * a.price, 0);
  const k = end / w[w.length - 1];
  return w.map((v) => v * k);
})();

export const ACTIVITY: Activity[] = [
  { id: "a1", kind: "withdraw", title: "Withdraw", detail: "Key #6", amount: "−25 USDT", key: 6, at: now - 3 * D, hash: "0x8f2a…41c0" },
  { id: "a2", kind: "voucher", title: "ColdNote signed", detail: "ColdNote key #1 · offline", amount: "10 USDT", at: now - 4 * D, offline: true },
  { id: "a3", kind: "fund", title: "ColdNote budget", detail: "Key #5", amount: "100 USDT", key: 5, at: now - 4 * D - 2 * H, hash: "0x31bd…9e02" },
  { id: "a4", kind: "send", title: "Send", detail: "to 0x9a4c…7d21 · key #4", amount: "−0.5 WBNB", key: 4, at: now - 6 * D, hash: "0xa7c1…2b8f" },
  { id: "a5", kind: "deposit", title: "Deposit", detail: "BTCB", amount: "+0.0412 BTCB", at: now - 9 * D, hash: "0x5e90…c3aa" },
  { id: "a6", kind: "deposit", title: "Deposit", detail: "WBNB", amount: "+7 WBNB", at: now - 11 * D, hash: "0x0b44…18df" },
  { id: "a7", kind: "recovery", title: "Recovery address set", detail: "to 0x2222…2222 · key #3", key: 3, at: now - 12 * D, hash: "0x77aa…04e1" },
  { id: "a8", kind: "deposit", title: "Deposit", detail: "USDT", amount: "+1,350 USDT", at: now - 14 * D, hash: "0xd103…6f5c" },
  { id: "a9", kind: "create", title: "Vault created", detail: "Factory deployment · tree 0", at: now - 14 * D - H, hash: "0x1c2d…aa90" },
];

export const DEVICES: Device[] = [
  { id: "d1", name: "This computer", kind: "desktop", lastSeen: now, current: true, signsVouchers: true },
  { id: "d2", name: "Chrome · Qora web app", kind: "browser", lastSeen: now - 2 * D, current: false, signsVouchers: false },
];

/** Keys spent so far on the operations tree (leaf indexes). */
export const USED_KEYS = 7;
export const USED_VOUCHER_KEYS = 2;
