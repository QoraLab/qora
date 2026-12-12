"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";

import { wagmiConfig } from "@/config/chains";

import { Shell } from "./shell";
import { WalletGateContext } from "./wallet-gate-context";

const READY = { ready: true, loading: false, activate: () => undefined };

/** Wallet-only provider tree, loaded on demand by the gate. */
export const WalletRoot = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchInterval: 12_000, staleTime: 6_000 } } }));

  return (
    <WalletGateContext.Provider value={READY}>
      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <Shell>{children}</Shell>
        </QueryClientProvider>
      </WagmiProvider>
    </WalletGateContext.Provider>
  );
};
