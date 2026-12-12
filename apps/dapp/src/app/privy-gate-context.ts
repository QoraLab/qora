"use client";

import { createContext, useContext } from "react";

export type PrivyGate = {
  /** True once the Privy provider tree is mounted. */
  ready: boolean;
  /** The Privy chunk is being fetched after a user asked to sign in. */
  loading: boolean;
  /** Fetch and mount Privy, then continue a pending sign-in. */
  activate: () => void;
};

const IDLE: PrivyGate = { ready: false, loading: false, activate: () => undefined };

export const PrivyGateContext = createContext<PrivyGate>(IDLE);

export const usePrivyGate = () => useContext(PrivyGateContext);

/** Set when the user asks to sign in before the Privy chunk has loaded. */
export const pendingSignIn = { current: false };
