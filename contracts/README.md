# Qora contracts

Foundry project for the Qora vault. Solidity `^0.8.28`, OpenZeppelin v5.1.0.

Not audited, not deployed. Testnet only when it is deployed; never use it with real funds before an audit.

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

BSC testnet (chain 97), verified on BscScan:

| Contract | Address |
| --- | --- |
| `QoraFactory` | `0x31bB445e596605f2D65c4F7B4395967a2f1C9579` |
| `QoraVault` implementation | `0x2B6afef5ee9B71C9571E0aB6FAB622144022151D` |
| `tUSDT` mock | `0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99` |
| `tUSDC` mock | `0xEF475adff8B61c3E367172779717F1b1c4518AE1` |
| Fee-on-transfer mock | `0xfde1caF84886E070BDdf7239e2AEB6221280e0fc` |

No mainnet deployment. Test tokens have no value.

Deploy with a testnet-only key in the environment; never commit it:

```bash
export DEPLOYER_PRIVATE_KEY=0x...
export BSC_TESTNET_RPC_URL=https://...
forge script script/Deploy.s.sol:Deploy --rpc-url "$BSC_TESTNET_RPC_URL" --broadcast --non-interactive --start-fresh --legacy
```

The script sets a 1 gwei gas price because some testnet RPCs return a near-zero estimate.
