# Qora contracts

Foundry project for the Qora vault. Solidity `^0.8.28`, OpenZeppelin v5.1.0.
Targets BNB Smart Chain mainnet (chain 56) and BSC testnet (chain 97).

Not audited. Live on BNB Smart Chain mainnet and testnet; see Deployments below.

## Layout

| File | What |
| --- | --- |
| `src/WotsVerifier.sol` | WOTS+ verification: 67 chains, checksum, leaf hash, Merkle path |
| `src/QoraVault.sol` | Per-owner vault: deposits, two-key withdrawals, ColdNotes, recovery, re-key |
| `src/QoraFactory.sol` | One deterministic EIP-1167 clone per owner (`CREATE2`, salt = owner) |
| `src/QoraReceipt.sol` | Non-transferable receipt per token per vault |
| `test/` | Unit, vector, fuzz, invariant and reentrancy tests |

## Build and test

```bash
forge build
forge test
```

The tests read `../packages/sdk/test/vectors/vectors.json`, the same file the
TypeScript SDK verifies. A change to hashing, tags or tree indexing has to keep
both sides green; regenerate with `npm run vectors` from the repository root.

`forge test` includes an invariant suite that deposits into a vault 128,000
times and checks `balance >= receipt supply + voucher budget`.

## Coverage

```bash
forge coverage --match-contract "QoraVaultTest|QoraFactoryTest|QoraReceiptTest|WotsVerifierTest" --report summary
```

Lines: `QoraVault` 99.31%, `WotsVerifier` 100%, `QoraFactory` 100%,
`QoraReceipt` 100%. The total report includes OpenZeppelin and test mocks.

## Gas

The verifier costs about **155,000 gas** on a vector action, below the 350,000
target. `contracts/.gas-snapshot` records the current baseline.

## Static analysis

Slither 0.11.6 reports no high or medium findings. The remaining low findings
are intentional:

- `block.timestamp` checks are the ColdNote expiry and the recovery inactivity window.
- `recover` makes external calls in a loop over the caller-supplied token list; it is `nonReentrant`.

Informational findings are inline assembly for gas and a false-positive dead-code
report on the receipt helpers.

## Deployments

All protocol contracts are verified on BscScan.

BNB Smart Chain mainnet (chain 56):

| Contract | Address |
| --- | --- |
| `QoraFactory` | [`0x7095cd9a5472596399194EE01e9F46c99E4C9e21`](https://bscscan.com/address/0x7095cd9a5472596399194EE01e9F46c99E4C9e21#code) |
| `QoraVault` implementation | [`0x7169D0E1a98b5406755ac409e45d6460E14eddA9`](https://bscscan.com/address/0x7169D0E1a98b5406755ac409e45d6460E14eddA9#code) |

Deployment transaction: [`0xeebffcb2…54c0a700`](https://bscscan.com/tx/0xeebffcb28f02540682d295b7d546deb8e878a3b989b0d4c80fb1b3e354c0a700).

BSC testnet (chain 97):

| Contract | Address |
| --- | --- |
| `QoraFactory` | [`0x31bB445e596605f2D65c4F7B4395967a2f1C9579`](https://testnet.bscscan.com/address/0x31bB445e596605f2D65c4F7B4395967a2f1C9579#code) |
| `QoraVault` implementation | [`0x2B6afef5ee9B71C9571E0aB6FAB622144022151D`](https://testnet.bscscan.com/address/0x2B6afef5ee9B71C9571E0aB6FAB622144022151D#code) |
| `tUSDT` mock | [`0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99`](https://testnet.bscscan.com/address/0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99#code) |
| `tUSDC` mock | [`0xEF475adff8B61c3E367172779717F1b1c4518AE1`](https://testnet.bscscan.com/address/0xEF475adff8B61c3E367172779717F1b1c4518AE1#code) |
| Fee-on-transfer mock | [`0xfde1caF84886E070BDdf7239e2AEB6221280e0fc`](https://testnet.bscscan.com/address/0xfde1caF84886E070BDdf7239e2AEB6221280e0fc#code) |

Test tokens have no value. Machine-readable network config is in [`../bnbconfig.json`](../bnbconfig.json).

Deploy. Never commit the private key:

```bash
# BSC testnet (deploys the factory and mock BEP-20 tokens)
export DEPLOYER_PRIVATE_KEY=0x...
export BSC_TESTNET_RPC_URL=https://...
forge script script/Deploy.s.sol:Deploy --rpc-url "$BSC_TESTNET_RPC_URL" --broadcast --non-interactive --start-fresh --legacy

# BNB Smart Chain mainnet (deploys the factory; the vault implementation is created in its constructor)
export BSC_MAINNET_RPC_URL=https://...
forge script script/DeployMainnet.s.sol:DeployMainnet --rpc-url "$BSC_MAINNET_RPC_URL" --broadcast --non-interactive
```

The testnet script sets a 1 gwei gas price because some testnet RPCs return a near-zero estimate.
