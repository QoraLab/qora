"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";

import { PRIVY_APP_ID } from "@/config/chains";

import { Shell } from "./shell";
import { WalletGateContext } from "./wallet-gate-context";

type Root = ComponentType<{ children: ReactNode }>;

/** A returning session should not wait for a click to restore its wallet. */
const hasWalletSession = () => {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith("privy:") || key.startsWith("wc@2:") || key.startsWith("wagmi"));
  } catch {
    return false;
  }
};

/**
 * The wallet SDK (wagmi, viem and, when configured, Privy) is a large chunk
 * that the first screen does not need. Render the shell without it, fetch it
 * on the first connect click or straight away for a returning session, and
 * keep the landing interactive in the meantime.
 */
export const WalletGate = ({ children }: { children: ReactNode }) => {
  const [Root, setRoot] = useState<Root | null>(null);
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  const activate = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setLoading(true);
    const load = PRIVY_APP_ID ? import("./privy-root") : import("./wallet-root");
    void load
      .then((mod) => setRoot(() => mod.WalletRoot))
      .catch(() => {
        started.current = false;
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (hasWalletSession()) activate();
  }, [activate]);

  const value = useMemo(() => ({ ready: false, loading, activate }), [loading, activate]);

  if (Root) return <Root>{children}</Root>;

  return (
    <WalletGateContext.Provider value={value}>
      <Shell>{children}</Shell>
    </WalletGateContext.Provider>
  );
};
