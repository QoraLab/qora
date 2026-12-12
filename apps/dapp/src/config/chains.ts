import { createConfig as createPrivyWagmiConfig } from "@privy-io/wagmi";
import { createConfig, http, type CreateConnectorFn } from "wagmi";
import { bsc, bscTestnet } from "wagmi/chains";
import { injected, walletConnect } from "wagmi/connectors";

export const SUPPORTED_CHAINS = [bscTestnet, bsc] as const;
export type SupportedChainId = (typeof SUPPORTED_CHAINS)[number]["id"];

/** WalletConnect turns on only when a Reown project id is configured. */
export const WALLETCONNECT_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "";

const connectors: CreateConnectorFn[] = [injected({ shimDisconnect: true })];
if (WALLETCONNECT_ID) {
  connectors.push(
    walletConnect({
      projectId: WALLETCONNECT_ID,
      showQrModal: true,
      metadata: {
        name: "Qora",
        description: "Quantum-resistant vaults for BEP-20 tokens",
        url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3101",
        icons: [],
      },
    }),
  );
}

/** Privy handles login (email, Google, passkey, external wallets) when an App ID is set. */
export const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || "";

const transports = {
  [bscTestnet.id]: http(process.env.NEXT_PUBLIC_RPC_97 || undefined),
  [bsc.id]: http(process.env.NEXT_PUBLIC_RPC_56 || undefined),
};

/** wagmi config used under Privy: Privy supplies the connectors. */
export const privyWagmiConfig = createPrivyWagmiConfig({ chains: SUPPORTED_CHAINS, transports, ssr: true });

export const wagmiConfig = createConfig({
  chains: SUPPORTED_CHAINS,
  connectors,
  multiInjectedProviderDiscovery: true,
  ssr: true,
  transports,
});

export const chainName = (id: number | undefined) =>
  id === bsc.id ? "BNB Chain" : id === bscTestnet.id ? "BNB Chain testnet" : "Unsupported network";

export const explorerFor = (id: number | undefined) =>
  id === bsc.id ? "https://bscscan.com" : "https://testnet.bscscan.com";

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
