"use client";

import { PrivyProvider } from "@privy-io/react-auth";
import { createConfig as createPrivyWagmiConfig, WagmiProvider as PrivyWagmiProvider } from "@privy-io/wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { bsc, bscTestnet } from "wagmi/chains";

import { PRIVY_APP_ID, SUPPORTED_CHAINS, transports } from "@/config/chains";
import { SITE_URL } from "@/config/contracts";

import { Shell } from "./shell";
import { WalletGateContext } from "./wallet-gate-context";

/**
 * Loaded on demand by the wallet gate, so the auth SDK stays out of the first
 * paint. Privy only ever holds the owner wallet; the vault key stays separate
 * and never touches Privy.
 */
const privyWagmiConfig = createPrivyWagmiConfig({ chains: SUPPORTED_CHAINS, transports, ssr: true });

const READY = { ready: true, loading: false, activate: () => undefined };

export const WalletRoot = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchInterval: 12_000, staleTime: 6_000 } } }));

  return (
    <WalletGateContext.Provider value={READY}>
      <PrivyProvider
        appId={PRIVY_APP_ID}
        config={{
          loginMethods: ["email", "google", "passkey", "wallet"],
          appearance: {
            theme: "#000000",
            accentColor: "#bbfc9e",
            logo: "/assets/logo.svg",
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
    </WalletGateContext.Provider>
  );
};
