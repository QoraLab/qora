import type { Address } from "viem";

export interface TokenInfo {
  symbol: string;
  name: string;
  address: Address;
  decimals: number;
}

/**
 * Default BEP-20 list. Every mainnet address and its name/symbol/decimals was
 * verified on BscScan in December 2026; the token page is linked next to each
 * entry. Testnet tokens are the mocks from the current deployment.
 */
export const TOKENS: Record<number, TokenInfo[]> = {
  56: [
    // https://bscscan.com/token/0x55d398326f99059fF775485246999027B3197955
    { symbol: "USDT", name: "Tether USD", address: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
    // https://bscscan.com/token/0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d
    { symbol: "USDC", name: "USD Coin", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
    // https://bscscan.com/token/0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409
    { symbol: "FDUSD", name: "First Digital USD", address: "0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409", decimals: 18 },
    // https://bscscan.com/token/0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c
    { symbol: "WBNB", name: "Wrapped BNB", address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", decimals: 18 },
    // https://bscscan.com/token/0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c
    { symbol: "BTCB", name: "BTCB Token", address: "0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c", decimals: 18 },
    // https://bscscan.com/token/0x2170Ed0880ac9A755fd29B2688956BD959F933F8
    { symbol: "ETH", name: "Ethereum Token", address: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8", decimals: 18 },
  ],
  97: [
    // Testnet mocks from the current deployment. No value; verify on BscScan.
    { symbol: "tUSDT", name: "Test Tether USD", address: "0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99", decimals: 18 },
    { symbol: "tUSDC", name: "Test USD Coin", address: "0xEF475adff8B61c3E367172779717F1b1c4518AE1", decimals: 18 },
    { symbol: "tFEE", name: "Fee Token", address: "0xfde1caF84886E070BDdf7239e2AEB6221280e0fc", decimals: 18 },
  ],
};

/** Tokens the demo vault starts with - simulated, never on chain. */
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
