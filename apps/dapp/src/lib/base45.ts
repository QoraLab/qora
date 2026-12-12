/**
 * Base45 (RFC 9285). Its alphabet is exactly the QR alphanumeric set, so a
 * voucher packed this way fits a single QR code (version 40 holds 4,296).
 */
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

export const encodeBase45 = (bytes: Uint8Array): string => {
  let out = "";
  for (let i = 0; i < bytes.length; i += 2) {
    if (i + 1 < bytes.length) {
      let x = bytes[i] * 256 + bytes[i + 1];
      const e = x % 45; x = (x - e) / 45;
      const d = x % 45; const c = (x - d) / 45;
      out += ALPHABET[e] + ALPHABET[d] + ALPHABET[c];
    } else {
      const x = bytes[i];
      const d = x % 45; const c = (x - d) / 45;
      out += ALPHABET[d] + ALPHABET[c];
    }
  }
  return out;
};

export const decodeBase45 = (text: string): Uint8Array => {
  const values = Array.from(text, (ch) => {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) throw new Error("Invalid ColdNote text");
    return v;
  });
  const out: number[] = [];
  for (let i = 0; i < values.length; i += 3) {
    if (i + 2 < values.length) {
      const x = values[i] + values[i + 1] * 45 + values[i + 2] * 2025;
      if (x > 0xffff) throw new Error("Invalid ColdNote text");
      out.push(x >> 8, x & 0xff);
    } else if (i + 1 < values.length) {
      const x = values[i] + values[i + 1] * 45;
      if (x > 0xff) throw new Error("Invalid ColdNote text");
      out.push(x);
    } else throw new Error("Invalid ColdNote text");
  }
  return Uint8Array.from(out);
};
