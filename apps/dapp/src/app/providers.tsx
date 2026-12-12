"use client";

import { PrivyProvider } from "@privy-io/react-auth";
import { WagmiProvider as PrivyWagmiProvider } from "@privy-io/wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { bsc, bscTestnet } from "wagmi/chains";

import { Toaster } from "@/components/ui/toaster";
import { PRIVY_APP_ID, privyWagmiConfig, wagmiConfig } from "@/config/chains";
import { SITE_URL } from "@/config/contracts";

const Shell = ({ children }: { children: ReactNode }) => (
  // Honour the OS "reduce motion" setting everywhere.
  <MotionConfig reducedMotion="user">
    {children}
    <Toaster />
  </MotionConfig>
);

/**
 * With NEXT_PUBLIC_PRIVY_APP_ID: Privy login (email, Google, passkey or an
 * existing wallet) and an embedded wallet for users who have none. Without it:
 * browser wallets only. Privy only ever holds the owner wallet; the vault key
 * stays separate and never touches Privy.
 */
export const Providers = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchInterval: 12_000, staleTime: 6_000 } } }));

  if (!PRIVY_APP_ID) {
    return (
      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <Shell>{children}</Shell>
        </QueryClientProvider>
      </WagmiProvider>
    );
  }

  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ["email", "google", "passkey", "wallet"],
        appearance: {
          theme: "#000000",
          accentColor: "#bbfc9e",
          logo: "/assets/logo-glyph.svg",
          landingHeader: "Sign in to Qora",
          loginMessage: "Your wallet owns the vault. Your vault key stays separate, on this device.",
          showWalletLoginFirst: false,
          walletChainType: "ethereum-only",
        },
        embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
        defaultChain: bscTestnet,
        supportedChains: [bscTestnet, bsc],
        legal: { termsAndConditionsUrl: `${SITE_URL}/terms-of-use`, privacyPolicyUrl: `${SITE_URL}/privacy-policy` },
      }}
    >
      <QueryClientProvider client={queryClient}>
        <PrivyWagmiProvider config={privyWagmiConfig}>
          <Shell>{children}</Shell>
        </PrivyWagmiProvider>
      </QueryClientProvider>
    </PrivyProvider>
  );
};
