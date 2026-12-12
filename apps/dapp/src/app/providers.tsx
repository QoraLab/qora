"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";

import { PRIVY_APP_ID, wagmiConfig } from "@/config/chains";

import { PrivyGate } from "./privy-gate";
import { Shell } from "./shell";

/**
 * Without NEXT_PUBLIC_PRIVY_APP_ID the app runs on browser wallets only.
 * With it, `PrivyGate` renders the same app immediately and pulls in Privy on
 * first sign-in, so the auth bundle never blocks the first paint.
 */
export const Providers = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchInterval: 12_000, staleTime: 6_000 } } }));

  if (PRIVY_APP_ID) return <PrivyGate queryClient={queryClient}>{children}</PrivyGate>;

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <Shell>{children}</Shell>
      </QueryClientProvider>
    </WagmiProvider>
  );
};
