import type { Address } from "viem";

export interface TokenInfo {
  symbol: string;
  name: string;
  address: Address;
  decimals: number;
}

/**
 * Default BEP-20 list. Verify every address on BscScan before a mainnet
 * release; testnet has no canonical stablecoins, so tokens are added by address.
 */
export const TOKENS: Record<number, TokenInfo[]> = {
  56: [
    { symbol: "USDT", name: "Tether USD", address: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
    { symbol: "USDC", name: "USD Coin", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
    { symbol: "FDUSD", name: "First Digital USD", address: "0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409", decimals: 18 },
    { symbol: "WBNB", name: "Wrapped BNB", address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", decimals: 18 },
    { symbol: "BTCB", name: "Bitcoin BEP2", address: "0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c", decimals: 18 },
    { symbol: "ETH", name: "Ethereum Token", address: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8", decimals: 18 },
  ],
  97: [],
};

/** Tokens the demo vault starts with — simulated, never on chain. */
export const DEMO_TOKENS: TokenInfo[] = TOKENS[56].slice(0, 4);

export const tokensFor = (chainId: number | undefined, demo: boolean): TokenInfo[] =>
  demo ? DEMO_TOKENS : chainId ? TOKENS[chainId] ?? [] : [];

const customKey = (chainId: number) => `qora:tokens:${chainId}`;

export const readCustomTokens = (chainId: number): TokenInfo[] => {
  try {
    return JSON.parse(window.localStorage.getItem(customKey(chainId)) ?? "[]") as TokenInfo[];
  } catch {
    return [];
  }
};

export const writeCustomTokens = (chainId: number, tokens: TokenInfo[]) => {
  window.localStorage.setItem(customKey(chainId), JSON.stringify(tokens));
  window.dispatchEvent(new CustomEvent("qora-storage"));
};
