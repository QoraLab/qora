/**
 * BNB Smart Chain mainnet reads for the desktop app. Writes live in
 * `vault-actions.ts`; this module only builds the public client and reads.
 */
import { qoraFactoryAbi, qoraVaultAbi } from "@qora/sdk";
import { createPublicClient, fallback, http, zeroAddress, type Address } from "viem";
import { bsc } from "viem/chains";

export const FACTORY: Address = "0x7095cd9a5472596399194EE01e9F46c99E4C9e21";
export const EXPLORER = "https://bscscan.com";

const rpc = (url: string) => http(url, { timeout: 12_000 });

export const client = createPublicClient({
  chain: bsc,
  transport: fallback([
    rpc("https://bnb-mainnet.g.alchemy.com/v2/alch_nce2j4NzguXewKesHVcwY"),
    rpc("https://bsc-dataseed.bnbchain.org"),
    rpc("https://bsc-rpc.publicnode.com"),
  ]),
});

export type Token = { symbol: string; name: string; address: Address; decimals: number };

export const TOKENS: Token[] = [
  { symbol: "USDT", name: "Tether USD", address: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
  { symbol: "WBNB", name: "Wrapped BNB", address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", decimals: 18 },
  { symbol: "USDC", name: "USD Coin", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
  { symbol: "FDUSD", name: "First Digital USD", address: "0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409", decimals: 18 },
  { symbol: "BTCB", name: "BTCB Token", address: "0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c", decimals: 18 },
  { symbol: "ETH", name: "Ethereum Token", address: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8", decimals: 18 },
];

export type VaultRead = {
  vault: Address;
  nextLeaf: number;
  generation: number;
  recovery: Address;
  lastActivity: number;
  inactivityPeriod: number;
  balances: { token: Token; amount: bigint; budget: bigint }[];
};

export const bnbBalance = (owner: Address) => client.getBalance({ address: owner });

export const vaultOf = async (owner: Address): Promise<Address | undefined> => {
  const vault = await client.readContract({ address: FACTORY, abi: qoraFactoryAbi, functionName: "vaultOf", args: [owner] });
  return vault === zeroAddress ? undefined : vault;
};

export const readVault = async (owner: Address): Promise<VaultRead | undefined> => {
  const vault = await vaultOf(owner);
  if (!vault) return undefined;

  const [nextLeaf, generation, recovery, lastActivity, inactivityPeriod] = await Promise.all([
    client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "nextLeaf" }),
    client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "generation" }),
    client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "recovery" }),
    client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "lastActivity" }),
    client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "inactivityPeriod" }),
  ]);

  const balances = await Promise.all(
    TOKENS.map(async (token) => {
      const [amount, budget] = await Promise.all([
        client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "balanceOf", args: [token.address] }),
        client.readContract({ address: vault, abi: qoraVaultAbi, functionName: "voucherBudget", args: [token.address] }),
      ]);
      return { token, amount, budget };
    }),
  );

  return {
    vault,
    nextLeaf: Number(nextLeaf),
    generation: Number(generation),
    recovery,
    lastActivity: Number(lastActivity) * 1000,
    inactivityPeriod: Number(inactivityPeriod),
    balances,
  };
};
