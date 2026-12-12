import { fromHex, toHex } from "@qora/sdk";
import { getAddress, type Address, type Hex } from "viem";

import type { SignedVoucher } from "@/hooks/use-vault-actions";

import { decodeBase45, encodeBase45 } from "./base45";

/** Binary layout v1: 2,577 bytes before Base45. */
const PREFIX = "QORA1:";
const SIZE = 1 + 4 + 20 + 4 + 4 + 20 + 20 + 32 + 8 + 67 * 32 + 10 * 32;

const bigTo = (value: bigint, bytes: number) => fromHex(value.toString(16).padStart(bytes * 2, "0"));

export const encodeVoucher = (v: SignedVoucher): string => {
  const out = new Uint8Array(SIZE);
  const view = new DataView(out.buffer);
  let o = 0;
  out[o++] = 1;
  view.setUint32(o, v.chainId); o += 4;
  out.set(fromHex(v.vault), o); o += 20;
  view.setUint32(o, v.generation >>> 0); o += 4;
  view.setUint32(o, v.leaf); o += 4;
  out.set(fromHex(v.token), o); o += 20;
  out.set(fromHex(v.recipient), o); o += 20;
  out.set(bigTo(BigInt(v.amount), 32), o); o += 32;
  out.set(bigTo(BigInt(v.expiry), 8), o); o += 8;
  for (const w of v.wots) { out.set(fromHex(w), o); o += 32; }
  for (const a of v.authPath) { out.set(fromHex(a), o); o += 32; }
  return PREFIX + encodeBase45(out);
};

export const decodeVoucher = (text: string): SignedVoucher => {
  const clean = text.trim().toUpperCase();
  if (!clean.startsWith(PREFIX)) throw new Error("Not a Qora ColdNote");
  const bytes = decodeBase45(clean.slice(PREFIX.length));
  if (bytes.length !== SIZE || bytes[0] !== 1) throw new Error("Unsupported or damaged ColdNote");
  const view = new DataView(bytes.buffer);
  let o = 1;
  const slice = (n: number) => { const s = bytes.slice(o, o + n); o += n; return s; };
  const chainId = view.getUint32(o); o += 4;
  const vault = getAddress(toHex(slice(20))) as Address;
  const generation = view.getUint32(o); o += 4;
  const leaf = view.getUint32(o); o += 4;
  const token = getAddress(toHex(slice(20))) as Address;
  const recipient = getAddress(toHex(slice(20))) as Address;
  const amount = BigInt(toHex(slice(32))).toString();
  const expiry = Number(BigInt(toHex(slice(8))));
  const wots: Hex[] = Array.from({ length: 67 }, () => toHex(slice(32)));
  const authPath: Hex[] = Array.from({ length: 10 }, () => toHex(slice(32)));
  return { v: 1, chainId, vault, generation, leaf, token, recipient, amount, expiry, wots, authPath };
};
