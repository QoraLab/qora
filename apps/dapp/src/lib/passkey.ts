"use client";

/**
 * Passkey ceremonies for sealing the vault key (WebAuthn PRF extension).
 * The passkey never leaves the authenticator; the app only receives a 32-byte
 * PRF output for a fixed salt, which keys AES-GCM through HKDF (@qora/sdk).
 */
import { fromHex, toHex } from "@qora/sdk";

export class PasskeyUnsupported extends Error {
  constructor() {
    super("This browser or passkey provider cannot derive an encryption key from a passkey (WebAuthn PRF). Use a passphrase instead.");
  }
}

type PrfResults = { enabled?: boolean; results?: { first?: BufferSource } };
type Ext = { prf?: PrfResults };

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const bytes = (b: BufferSource) => (b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength));
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

/** Best guess before trying: false when the browser says PRF is unavailable. */
export const passkeySupport = async (): Promise<"yes" | "no" | "unknown"> => {
  if (typeof window === "undefined" || !window.PublicKeyCredential || !navigator.credentials) return "no";
  const getCaps = (PublicKeyCredential as unknown as { getClientCapabilities?: () => Promise<Record<string, boolean>> }).getClientCapabilities;
  if (getCaps) {
    try {
      const caps = await getCaps.call(PublicKeyCredential);
      if ("extension:prf" in caps) return caps["extension:prf"] ? "yes" : "no";
    } catch {
      /* fall through */
    }
  }
  return "unknown";
};

/** Asks the authenticator for the PRF output of an existing passkey. */
export const evaluatePasskey = async (credentialId: string, prfSaltHex: string): Promise<Uint8Array> => {
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: random(32),
      allowCredentials: [{ type: "public-key", id: fromB64url(credentialId) }],
      userVerification: "required",
      timeout: 120_000,
      extensions: { prf: { eval: { first: fromHex(prfSaltHex) } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  const out = (assertion?.getClientExtensionResults() as Ext | undefined)?.prf?.results?.first;
  if (!out) throw new PasskeyUnsupported();
  return bytes(out);
};

/**
 * Creates a passkey for this vault key and returns its PRF secret. Some
 * authenticators return the PRF output at creation, others only on use; both
 * are handled.
 */
export const createPasskey = async (label: string): Promise<{ credentialId: string; prfSalt: Uint8Array; secret: Uint8Array }> => {
  const prfSalt = random(32);
  const cred = (await navigator.credentials.create({
    publicKey: {
      rp: { name: "Qora", id: window.location.hostname },
      user: { id: random(16), name: label, displayName: label },
      challenge: random(32),
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
      timeout: 120_000,
      extensions: { prf: { eval: { first: prfSalt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error("Passkey creation was cancelled");
  const ext = (cred.getClientExtensionResults() as Ext).prf;
  if (ext && ext.enabled === false) throw new PasskeyUnsupported();
  const credentialId = b64url(new Uint8Array(cred.rawId));
  const first = ext?.results?.first;
  const secret = first ? bytes(first) : await evaluatePasskey(credentialId, toHex(prfSalt));
  return { credentialId, prfSalt, secret };
};
