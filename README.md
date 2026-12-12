# Qora

**Quantum-resistant vaults for BEP-20 tokens on BNB Smart Chain.**

Qora is a self-custody vault where every outbound action needs two independent keys:

1. the owner wallet (ECDSA, `msg.sender == owner`), and
2. a one-time **WOTS+** signature verified on chain with keccak256 against a Merkle root stored in the vault.

A stolen wallet key, a leaked wallet seed, or a future quantum attack on ECDSA is not enough to drain a vault. The second key is derived on the user's device from a separate 24-word mnemonic and never leaves the client.

> **Status:** contracts are deployed on BNB Smart Chain testnet and the full create → deposit → withdraw → send → ColdNote → re-key flow passed on chain. They have not been audited and mainnet is not deployed. Do not use with real funds.

## Architecture

```mermaid
flowchart LR
  Owner["Owner wallet<br/>ECDSA"] -->|"approve / call"| Vault["QoraVault<br/>per-user clone"]
  Key["One-time key<br/>WOTS+ leaf"] -->|"signature"| Vault
  Vault -->|"root check"| Verifier["WotsVerifier<br/>keccak256"]
  Vault -->|"transfer"| Token["BEP-20 token"]
  Factory["QoraFactory"] -->|"EIP-1167 clone"| Vault
  Vault -->|"mint / burn"| Receipt["QoraReceipt<br/>non-transferable"]
```

The vault accepts deposits with the wallet alone. Everything that moves tokens out needs both keys, and the signature is bound to the exact action: chain, vault, key generation, leaf, action code, token, recipient, amount and extra data.

### Withdraw or send

```mermaid
sequenceDiagram
  autonumber
  participant U as Owner
  participant A as App + SDK
  participant V as QoraVault
  participant T as BEP-20 token
  U->>A: Unlock vault key
  A->>V: Read nextLeaf and generation
  A->>A: Build action digest and WOTS+ signature
  A->>V: withdraw(token, amount, sig)
  V->>V: Check leaf, signature and Merkle root
  V->>T: Transfer tokens
```

### Vault lifecycle

```mermaid
flowchart TB
  F["QoraFactory"] -->|"CREATE2 + EIP-1167"| V["Vault clone"]
  V --> D["Deposit<br/>receipt minted"]
  V --> X["Withdraw / Send<br/>two-key signature"]
  V --> C["ColdNote<br/>offline vouchers"]
  V --> K["Re-key<br/>fresh WOTS+ tree"]
  V --> R["Recovery<br/>after inactivity"]
```

## Cryptography

| Parameter | Value |
| --- | --- |
| Hash | keccak256, the only hash used |
| WOTS+ | `n = 32`, `w = 16`, `len = 67` chains |
| Merkle tree | height 10, 1,024 one-time keys per tree |
| Signature | 2,144 bytes + 320-byte authentication path |
| Operation trees | generation `0, 1, 2, …` |
| ColdNote trees | generation `0x80000000 + n` |

The action digest binds every field that matters:

```solidity
keccak256(abi.encode(
    keccak256("QORA/ACTION/V1"),
    block.chainid, address(vault), uint32 generation, uint32 leaf,
    uint8 action, address token, address to, uint256 amount, bytes32 extra
))
```

Action codes: `1` withdraw, `2` send, `3` fund ColdNotes, `4` re-key, `5` set recovery.

The Solidity verifier in `contracts/src/WotsVerifier.sol` recomputes the same root. Its Foundry tests read the JSON vectors written by the SDK, so a change to hashing, tags or tree indexing has to keep both sides green.

## Repository

| Path | Package | What |
| --- | --- | --- |
| `apps/web` | `@qora/web` | Website and product documentation |
| `apps/dapp` | `@qora/dapp` | Web app: onboarding, vault, deposit, send, ColdNotes, settings |
| `apps/desktop` | `@qora/desktop` | Desktop app interface on preview data, Tauri v2 shell |
| `packages/sdk` | `@qora/sdk` | WOTS+, Merkle tree, digests, draft ABI, encrypted keystore |
| `contracts/` | — | Foundry project: WOTS+ verifier, vault, factory, receipt; Foundry tests green; deployed on BSC testnet |

## Quick start

Node 20.19+ (22 recommended), npm workspaces. Foundry for the contracts.

```bash
npm install
npm run dev:web       # http://localhost:3100
npm run dev:app       # http://localhost:3101
npm run dev:desktop   # http://localhost:3102
npm run test:sdk
npm run typecheck
npm run lint
npm run build
forge test --root contracts   # WOTS+ verifier against the SDK vectors
```

The dApp runs in **demo mode** when no factory address is configured: real keys and signatures, simulated balances. To connect a chain, copy `apps/dapp/.env.example` to `.env.local` and set the public factory and RPC values.

Never put the Privy App secret in a client environment file. Only `NEXT_PUBLIC_PRIVY_APP_ID` belongs there.

## Deployments

| Network | Chain | QoraFactory | Status |
| --- | --- | --- | --- |
| BNB Smart Chain testnet | 97 | `0x31bB445e596605f2D65c4F7B4395967a2f1C9579` | Deployed, verified, not audited |
| BNB Smart Chain | 56 | — | Not deployed |

The vault implementation is `0x2B6afef5ee9B71C9571E0aB6FAB622144022151D`. Test tokens have no value: `tUSDT` `0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99`, `tUSDC` `0xEF475adff8B61c3E367172779717F1b1c4518AE1`, fee token `0xfde1caF84886E070BDdf7239e2AEB6221280e0fc`.

The full testnet flow was exercised on chain: create, deposit, withdraw, send, fund and claim a ColdNote, change recovery and re-key. The [QoraLab profile](https://github.com/QoraLab) lists every transaction and block.

## Security model

Protected against:

- a stolen wallet key alone;
- a leaked wallet seed alone, without the owner wallet;
- a quantum computer breaking ECDSA, because the vault signature uses only hash functions;
- front-running and replay across chains, vaults, actions or leaves.

Known limits, kept visible on purpose:

- the owner wallet and the recovery address are still ECDSA;
- if both the wallet key and the vault mnemonic leak, funds can move;
- recovery after the inactivity period trusts the address fixed at creation;
- tokens and bridges outside the vault are not protected;
- a malicious BEP-20 token can still misbehave.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Security reports go through [SECURITY.md](SECURITY.md), never a public issue. The project is licensed under [MIT](LICENSE).
