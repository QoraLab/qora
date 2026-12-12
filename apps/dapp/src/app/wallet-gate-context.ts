"use client";

import { createContext, useContext } from "react";

export type WalletGate = {
  /** True once the wallet provider tree is mounted. */
  ready: boolean;
  /** The wallet SDK chunk is being fetched after the user asked to connect. */
  loading: boolean;
  /** Fetch and mount the wallet tree, then continue a pending connect. */
  activate: () => void;
};

const IDLE: WalletGate = { ready: false, loading: false, activate: () => undefined };

export const WalletGateContext = createContext<WalletGate>(IDLE);

export const useWalletGate = () => useContext(WalletGateContext);

/** Set when the user clicks the plain connect button before the SDK has loaded. */
export const pendingConnect = { current: false };
