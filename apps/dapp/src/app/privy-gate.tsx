"use client";

import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";

import { wagmiConfig } from "@/config/chains";

import { PrivyGateContext, pendingSignIn } from "./privy-gate-context";
import { Shell } from "./shell";

type Root = ComponentType<{ queryClient: QueryClient; children: ReactNode }>;

const hasPrivySession = () => {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith("privy:"));
  } catch {
    return false;
  }
};

/**
 * With a Privy App ID the auth SDK is a large chunk. Render the app on the
 * wallet-only tree first, keep the page interactive, and fetch Privy the first
 * time someone asks to sign in (or right away for a returning session).
 */
export const PrivyGate = ({ queryClient, children }: { queryClient: QueryClient; children: ReactNode }) => {
  const [Root, setRoot] = useState<Root | null>(null);
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  const activate = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setLoading(true);
    void import("./privy-root")
      .then((mod) => setRoot(() => mod.PrivyRoot))
      .catch(() => {
        started.current = false;
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (hasPrivySession()) {
      pendingSignIn.current = false;
      activate();
    }
  }, [activate]);

  const value = useMemo(() => ({ ready: false, loading, activate }), [loading, activate]);

  if (Root) return <Root queryClient={queryClient}>{children}</Root>;

  return (
    <PrivyGateContext.Provider value={value}>
      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <Shell>{children}</Shell>
        </QueryClientProvider>
      </WagmiProvider>
    </PrivyGateContext.Provider>
  );
};
