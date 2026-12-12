import { keccak_256 } from "@noble/hashes/sha3";

type Keccak = (data: Uint8Array) => Uint8Array;

/** The active keccak256. Pure JS by default; `useFastKeccak()` swaps in WASM. */
let keccakImpl: Keccak = (data) => keccak_256(data);

export const keccak = (data: Uint8Array): Uint8Array => keccakImpl(data);

/**
 * Loads a WebAssembly keccak (hash-wasm), about ten times faster for building
 * a key tree. Same output; falls back silently if WASM is unavailable.
 */
export const useFastKeccak = async (): Promise<boolean> => {
  try {
    const { createKeccak } = await import("hash-wasm");
    const hasher = await createKeccak(256);
    keccakImpl = (data) => {
      hasher.init();
      hasher.update(data);
      return hasher.digest("binary");
    };
    return true;
  } catch {
    return false;
  }
};

/** keccak256 over the concatenation of its parts. */
export const H = (...parts: Uint8Array[]): Uint8Array => {
  let length = 0;
  for (const part of parts) length += part.length;
  const joined = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return keccak(joined);
};

const encoder = new TextEncoder();
export const tag = (text: string): Uint8Array => encoder.encode(text);

export const u32 = (value: number): Uint8Array => {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, false);
  return out;
};

export const u16 = (value: number): Uint8Array => {
  const out = new Uint8Array(2);
  new DataView(out.buffer).setUint16(0, value, false);
  return out;
};

export const u8 = (value: number): Uint8Array => Uint8Array.of(value & 0xff);

export const toHex = (bytes: Uint8Array): `0x${string}` =>
  `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;

export const fromHex = (hex: string): Uint8Array => {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0 || /[^0-9a-f]/i.test(clean)) throw new Error("Invalid hex");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
};

export const equalBytes = (a: Uint8Array, b: Uint8Array): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
};
