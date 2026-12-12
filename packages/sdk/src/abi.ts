/** Draft ABIs matching docs → Contracts. Regenerate from Foundry artifacts once the contracts exist. */
const hashSig = {
  name: "sig",
  type: "tuple",
  components: [
    { name: "wots", type: "bytes32[67]" },
    { name: "authPath", type: "bytes32[]" },
  ],
} as const;

export const qoraFactoryAbi = [
  {
    type: "function", name: "createVault", stateMutability: "nonpayable",
    inputs: [
      { name: "opsRoot", type: "bytes32" }, { name: "voucherRoot", type: "bytes32" },
      { name: "pubSeed", type: "bytes32" }, { name: "voucherPubSeed", type: "bytes32" },
      { name: "recovery", type: "address" },
    ],
    outputs: [{ name: "vault", type: "address" }],
  },
  { type: "function", name: "vaultOf", stateMutability: "view", inputs: [{ name: "owner", type: "address" }], outputs: [{ type: "address" }] },
] as const;

export const qoraVaultAbi = [
  { type: "function", name: "deposit", stateMutability: "nonpayable", inputs: [{ name: "token", type: "address" }, { name: "amount", type: "uint256" }], outputs: [] },
  { type: "function", name: "withdraw", stateMutability: "nonpayable", inputs: [{ name: "token", type: "address" }, { name: "amount", type: "uint256" }, hashSig], outputs: [] },
  { type: "function", name: "send", stateMutability: "nonpayable", inputs: [{ name: "token", type: "address" }, { name: "to", type: "address" }, { name: "amount", type: "uint256" }, hashSig], outputs: [] },
  { type: "function", name: "fundVouchers", stateMutability: "nonpayable", inputs: [{ name: "token", type: "address" }, { name: "amount", type: "uint256" }, { name: "expiry", type: "uint64" }, hashSig], outputs: [] },
  {
    type: "function", name: "claimVoucher", stateMutability: "nonpayable",
    inputs: [
      { name: "v", type: "tuple", components: [
        { name: "token", type: "address" }, { name: "recipient", type: "address" }, { name: "amount", type: "uint256" },
        { name: "expiry", type: "uint64" }, { name: "leaf", type: "uint32" },
      ] },
      hashSig,
    ],
    outputs: [],
  },
  { type: "function", name: "setRecovery", stateMutability: "nonpayable", inputs: [{ name: "recovery", type: "address" }, hashSig], outputs: [] },
  {
    type: "function", name: "rekey", stateMutability: "nonpayable",
    inputs: [
      { name: "opsRoot", type: "bytes32" }, { name: "voucherRoot", type: "bytes32" },
      { name: "pubSeed", type: "bytes32" }, { name: "voucherPubSeed", type: "bytes32" }, hashSig,
    ],
    outputs: [],
  },
  { type: "function", name: "recover", stateMutability: "nonpayable", inputs: [{ name: "tokens", type: "address[]" }], outputs: [] },
  { type: "function", name: "owner", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "nextLeaf", stateMutability: "view", inputs: [], outputs: [{ type: "uint32" }] },
  { type: "function", name: "generation", stateMutability: "view", inputs: [], outputs: [{ type: "uint32" }] },
  { type: "function", name: "opsRoot", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "voucherRoot", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "pubSeed", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "voucherPubSeed", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "voucherGeneration", stateMutability: "view", inputs: [], outputs: [{ type: "uint32" }] },
  { type: "function", name: "recovery", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "lastActivity", stateMutability: "view", inputs: [], outputs: [{ type: "uint64" }] },
  { type: "function", name: "inactivityPeriod", stateMutability: "view", inputs: [], outputs: [{ type: "uint64" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "token", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "voucherBudget", stateMutability: "view", inputs: [{ name: "token", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "deployBlock", stateMutability: "view", inputs: [], outputs: [{ type: "uint64" }] },
  // Events: the app rebuilds vault history from these, with no backend.
  { type: "event", name: "Deposited", inputs: [{ name: "token", type: "address", indexed: true }, { name: "amount", type: "uint256", indexed: false }] },
  {
    type: "event", name: "Withdrawn",
    inputs: [
      { name: "token", type: "address", indexed: true }, { name: "to", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false }, { name: "action", type: "uint8", indexed: false }, { name: "leaf", type: "uint32", indexed: false },
    ],
  },
  {
    type: "event", name: "VouchersFunded",
    inputs: [{ name: "token", type: "address", indexed: true }, { name: "amount", type: "uint256", indexed: false }, { name: "expiry", type: "uint64", indexed: false }, { name: "leaf", type: "uint32", indexed: false }],
  },
  {
    type: "event", name: "VoucherClaimed",
    inputs: [{ name: "token", type: "address", indexed: true }, { name: "recipient", type: "address", indexed: true }, { name: "amount", type: "uint256", indexed: false }, { name: "leaf", type: "uint32", indexed: false }],
  },
  { type: "event", name: "Rekeyed", inputs: [{ name: "generation", type: "uint32", indexed: false }, { name: "leaf", type: "uint32", indexed: false }] },
  { type: "event", name: "RecoverySet", inputs: [{ name: "recovery", type: "address", indexed: true }, { name: "leaf", type: "uint32", indexed: false }] },
  { type: "event", name: "Recovered", inputs: [{ name: "to", type: "address", indexed: true }, { name: "caller", type: "address", indexed: true }] },
] as const;

export const erc20Abi = [
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "allowance", stateMutability: "view", inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "account", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { type: "function", name: "symbol", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
] as const;
