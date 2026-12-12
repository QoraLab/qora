import { encodeAbiParameters, keccak256, stringToHex, type Address, type Hex } from "viem";

import { fromHex } from "./hash.ts";

export const Action = {
  Withdraw: 1,
  Send: 2,
  FundVouchers: 3,
  Rekey: 4,
  SetRecovery: 5,
} as const;
export type ActionCode = (typeof Action)[keyof typeof Action];

export const ACTION_TAG = keccak256(stringToHex("QORA/ACTION/V1"));
export const VOUCHER_TAG = keccak256(stringToHex("QORA/VOUCHER/V1"));
const ZERO32 = `0x${"00".repeat(32)}` as Hex;
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;

export interface ActionParams {
  chainId: bigint;
  vault: Address;
  generation: number;
  leaf: number;
  action: ActionCode;
  token?: Address;
  to?: Address;
  amount?: bigint;
  extra?: Hex;
}

export const actionDigestHex = (p: ActionParams): Hex =>
  keccak256(
    encodeAbiParameters(
      [
        { type: "bytes32" }, { type: "uint256" }, { type: "address" }, { type: "uint32" }, { type: "uint32" },
        { type: "uint8" }, { type: "address" }, { type: "address" }, { type: "uint256" }, { type: "bytes32" },
      ],
      [
        ACTION_TAG, p.chainId, p.vault, p.generation, p.leaf,
        p.action, p.token ?? ZERO_ADDRESS, p.to ?? ZERO_ADDRESS, p.amount ?? 0n, p.extra ?? ZERO32,
      ],
    ),
  );

export const actionDigest = (p: ActionParams): Uint8Array => fromHex(actionDigestHex(p));

export interface VoucherParams {
  chainId: bigint;
  vault: Address;
  generation: number;
  leaf: number;
  token: Address;
  recipient: Address;
  amount: bigint;
  expiry: bigint;
}

export const voucherDigestHex = (p: VoucherParams): Hex =>
  keccak256(
    encodeAbiParameters(
      [
        { type: "bytes32" }, { type: "uint256" }, { type: "address" }, { type: "uint32" }, { type: "uint32" },
        { type: "address" }, { type: "address" }, { type: "uint256" }, { type: "uint64" },
      ],
      [VOUCHER_TAG, p.chainId, p.vault, p.generation, p.leaf, p.token, p.recipient, p.amount, p.expiry],
    ),
  );

export const voucherDigest = (p: VoucherParams): Uint8Array => fromHex(voucherDigestHex(p));

/** The `extra` word for a re-key: binds the signature to the new tree. */
export const rekeyExtra = (opsRoot: Hex, voucherRoot: Hex, pubSeed: Hex, voucherPubSeed: Hex): Hex =>
  keccak256(
    encodeAbiParameters(
      [{ type: "bytes32" }, { type: "bytes32" }, { type: "bytes32" }, { type: "bytes32" }],
      [opsRoot, voucherRoot, pubSeed, voucherPubSeed],
    ),
  );
