export type Asset = { symbol: string; name: string; amount: number; price: number; budget: number; change: number; spark: number[] };
export type ActivityKind = "deposit" | "withdraw" | "send" | "fund" | "voucher" | "claim" | "rekey" | "recovery" | "create";
export type Activity = { id: string; kind: ActivityKind; title: string; detail: string; amount?: string; key?: number; at: number; hash?: string; offline?: boolean };
export type SignedVoucher = { id: string; symbol: string; amount: number; recipient: string; expires: number; key: number; at: number; code: string; claimed: boolean };
export type Device = { id: string; name: string; kind: "desktop" | "browser"; lastSeen: number; current: boolean; signsVouchers: boolean };
