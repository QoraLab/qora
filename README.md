<div align="center">

<img src="https://raw.githubusercontent.com/QoraLab/qora/main/apps/web/public/assets/logo.svg" width="96" alt="Qora" />

# QORA

**The vault that needs two keys. One of them is not a curve.**

<p>
  <a href="https://qora.sh"><img alt="Website" src="https://img.shields.io/badge/Website-qora.sh-C9FCC0?style=for-the-badge&labelColor=0A0A0A" /></a>
  <a href="https://app.qora.sh"><img alt="App" src="https://img.shields.io/badge/Launch-App-C9FCC0?style=for-the-badge&labelColor=0A0A0A" /></a>
  <a href="https://qora.sh/download"><img alt="Desktop" src="https://img.shields.io/badge/Desktop-Windows-C9FCC0?style=for-the-badge&labelColor=0A0A0A" /></a>
  <a href="https://x.com/qoradotsh"><img alt="X" src="https://img.shields.io/badge/X-@qoradotsh-C9FCC0?style=for-the-badge&labelColor=0A0A0A" /></a>
</p>

<p>
  <img alt="Solidity" src="https://img.shields.io/badge/Solidity-0.8.28-363636?style=flat-square&logo=solidity&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=000" />
  <img alt="Tauri" src="https://img.shields.io/badge/Tauri-2-24C8DB?style=flat-square&logo=tauri&logoColor=white" />
  <img alt="BNB Chain" src="https://img.shields.io/badge/BNB%20Smart%20Chain-56-F0B90B?style=flat-square&logo=binance&logoColor=000" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-3DA639?style=flat-square" />
</p>

<p>
  <a href="https://github.com/QoraLab/qora/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/QoraLab/qora/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Tests" src="https://img.shields.io/badge/contract%20tests-25%20passing-2EA44F?style=flat-square" />
  <img alt="Verified" src="https://img.shields.io/badge/source-verified%20on%20BscScan-2EA44F?style=flat-square" />
  <img alt="Audit" src="https://img.shields.io/badge/audit-not%20yet-CA6A00?style=flat-square" />
</p>

</div>

Qora is a self-custody vault for BEP-20 tokens on BNB Smart Chain. Every action that moves tokens out needs **two independent keys**: the owner wallet (ECDSA) and a **one-time WOTS+ signature** verified on chain with keccak256 against a Merkle root. A stolen wallet key, a leaked seed, or a future quantum attack on ECDSA is not enough to drain a vault.

The second key is derived on the user's device from a separate 24-word mnemonic. It never leaves the browser or the desktop app. The verifier uses only hash functions: no elliptic curves, no pairings, no trusted setup.

## Deployed on BNB Smart Chain

Qora is built for and deployed on the **BNB Chain** ecosystem. Contracts, SDK, web app and desktop app target **BNB Smart Chain mainnet (chain ID 56)** and **BNB Smart Chain testnet (chain ID 97)** only. No other chain is configured or supported.

| Network | Chain ID | Gas token | Explorer | Status |
| --- | --- | --- | --- | --- |
| BNB Smart Chain Mainnet | `56` | BNB | [bscscan.com](https://bscscan.com) | Live |
| BNB Smart Chain Testnet | `97` | tBNB | [testnet.bscscan.com](https://testnet.bscscan.com) | Live |

### Mainnet deployments (BSC, chain 56)

| Contract | Address | Verification |
| --- | --- | --- |
| `QoraFactory` | [`0x7095cd9a5472596399194EE01e9F46c99E4C9e21`](https://bscscan.com/address/0x7095cd9a5472596399194EE01e9F46c99E4C9e21#code) | Verified on BscScan, Sourcify match |
| `QoraVault` implementation | [`0x7169D0E1a98b5406755ac409e45d6460E14eddA9`](https://bscscan.com/address/0x7169D0E1a98b5406755ac409e45d6460E14eddA9#code) | Verified on BscScan, Sourcify match |

Deployment transaction: [`0xeebffcb2…54c0a700`](https://bscscan.com/tx/0xeebffcb28f02540682d295b7d546deb8e878a3b989b0d4c80fb1b3e354c0a700). The factory creates one EIP-1167 `QoraVault` clone per owner with CREATE2 (`salt = owner`) and holds no power over existing vaults.

### Testnet deployments (BSC testnet, chain 97)

| Contract | Address | Verification |
| --- | --- | --- |
| `QoraFactory` | [`0x31bB445e596605f2D65c4F7B4395967a2f1C9579`](https://testnet.bscscan.com/address/0x31bB445e596605f2D65c4F7B4395967a2f1C9579#code) | Verified on BscScan |
| `QoraVault` implementation | [`0x2B6afef5ee9B71C9571E0aB6FAB622144022151D`](https://testnet.bscscan.com/address/0x2B6afef5ee9B71C9571E0aB6FAB622144022151D#code) | Verified on BscScan |
| `tUSDT` mock | [`0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99`](https://testnet.bscscan.com/address/0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99#code) | Verified, no value |
| `tUSDC` mock | [`0xEF475adff8B61c3E367172779717F1b1c4518AE1`](https://testnet.bscscan.com/address/0xEF475adff8B61c3E367172779717F1b1c4518AE1#code) | Verified, no value |
| Fee-on-transfer mock (`tFEE`) | [`0xfde1caF84886E070BDdf7239e2AEB6221280e0fc`](https://testnet.bscscan.com/address/0xfde1caF84886E070BDdf7239e2AEB6221280e0fc#code) | Verified, no value |

### BNB Chain configuration evidence

| File | What it configures |
| --- | --- |
| [`bnbconfig.json`](./bnbconfig.json) | Machine-readable BNB Chain config: chain IDs 56 and 97, BSC RPC endpoints, BscScan explorers, BNB/tBNB gas, WBNB, BEP-20 tokens, deployed addresses and deploy scripts |
| [`apps/dapp/src/config/chains.ts`](./apps/dapp/src/config/chains.ts) | `SUPPORTED_CHAINS = [bscTestnet, bsc]` from wagmi, BSC RPC fallbacks (`bnbchain.org`, `publicnode.com`), BscScan explorer per chain |
| [`apps/dapp/src/config/contracts.ts`](./apps/dapp/src/config/contracts.ts) | `QoraFactory` address per chain, keyed by chain ID 56 and 97 |
| [`apps/dapp/src/config/tokens.ts`](./apps/dapp/src/config/tokens.ts) | BEP-20 token list for chain 56 (USDT, USDC, FDUSD, WBNB, BTCB, ETH) and chain 97 mocks |
| [`apps/desktop/src/lib/chain.ts`](./apps/desktop/src/lib/chain.ts) | Desktop reads BNB Smart Chain mainnet through `viem/chains` `bsc`: vault, BEP-20 balances, BNB gas |
| [`apps/desktop/src/lib/vault-actions.ts`](./apps/desktop/src/lib/vault-actions.ts) | Desktop writes signed transactions on `bsc`, gas paid in BNB |
| [`contracts/script/DeployMainnet.s.sol`](./contracts/script/DeployMainnet.s.sol) | Deploys `QoraFactory` on BNB Smart Chain mainnet; expects `BSC_MAINNET_RPC_URL` |
| [`contracts/script/Deploy.s.sol`](./contracts/script/Deploy.s.sol) | Deploys `QoraFactory` and mock BEP-20 tokens on BSC testnet |
| [`packages/sdk/src/abi.ts`](./packages/sdk/src/abi.ts) | Factory, vault and receipt ABI used for BEP-20 deposits, transfers and ColdNotes |

The vault moves **BEP-20 tokens only** (`SafeERC20`, balance-delta accounting). Gas is paid in **BNB**, block exploration uses **BscScan**, and **WBNB** is one of the default BEP-20 tokens. There is no deployment outside BNB Smart Chain.

### Products

| Component | State | Where |
| --- | --- | --- |
| Web app | Live | [app.qora.sh](https://app.qora.sh) |
| Website and docs | Live | [qora.sh](https://qora.sh) |
| Desktop app | Released | [Qora Desktop v0.1.3](https://github.com/QoraLab/qora/releases/tag/desktop-v0.1.3) |
| Whitepaper | Published | [QoraLab/whitepaper](https://github.com/QoraLab/whitepaper) |
| Independent audit | Not yet | Contracts are unaudited |

## Architecture

```mermaid
flowchart LR
  O["Owner wallet<br/>ECDSA"] -->|"deposit / call"| V["QoraVault<br/>EIP-1167 clone"]
  K["One-time key<br/>WOTS+ leaf"] -->|"signature"| V
  F["QoraFactory"] -->|"CREATE2 clone"| V
  V -->|"Merkle root"| W["WotsVerifier<br/>keccak256"]
  V -->|"transfer"| T["BEP-20 token"]
  V -->|"mint / burn"| R["QoraReceipt<br/>non-transferable"]
  C["ColdNote voucher"] -->|"claim by anyone"| V
```

The signature binds the exact action:

```text
keccak256(
  ACTION_TAG, chainId, vault, generation, leaf,
  action, token, to, amount, extra
)
```

`action` is `1 withdraw`, `2 send`, `3 fund ColdNotes`, `4 re-key`, `5 set recovery`. A proof for one vault, chain, amount or recipient cannot be replayed anywhere else.

## The second key

| Parameter | Value |
| --- | --- |
| Scheme | WOTS+ with `w = 16` |
| Hash | keccak256 |
| Message digest | 32 bytes |
| Chains per signature | 67 (64 message + 3 checksum) |
| Merkle tree | height 10, 1,024 one-time leaves |
| Signature size | 2,464 bytes |
| Keys per generation | 1,024 |
| Voucher tree | separate 1,024-leaf tree |

Each leaf signs once. The vault stores `nextLeaf` and rejects any signature below it, so the same key can never authorize two actions. When the reserve runs low, the owner signs a **re-key** that installs a fresh tree from the same 24 words.

## User flow

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant W as Wallet
  participant A as Qora app
  participant V as QoraVault
  participant T as BEP-20

  U->>W: Connect wallet
  U->>A: Write down 24 words, seal them locally
  A->>V: createVault(opsRoot, voucherRoot, seeds, recovery)
  U->>A: Deposit
  A->>T: approve(vault, amount)
  A->>V: deposit(token, amount)
  Note over V: receipt minted to owner
  U->>A: Withdraw or send
  A->>V: read nextLeaf + generation
  A->>A: digest + WOTS+ signature, verify locally
  A->>V: withdraw / send with signature
  V->>T: transfer tokens
```

Desktop follows the same flow with a local owner wallet:

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant D as Qora Desktop
  participant K as OS keychain
  participant V as QoraVault

  U->>D: Create passphrase
  D->>D: owner key + 24 words, build 1,024 keys
  D->>K: sealed keystore (PBKDF2 + AES-GCM)
  U->>D: Fund owner address with BNB
  D->>V: deploy vault
  U->>D: Deposit from the owner wallet
  U->>D: Withdraw / send
  D->>D: sign and verify locally
  D->>V: broadcast
```

## Mainnet proof

A disposable vault was created on BNB Smart Chain mainnet and exercised with real USDT. Vault `0x3f8de4c904d02EEEea5e3a4240039757FF445263`.

| Step | Transaction |
| --- | --- |
| Create vault | [`0xecbadc1e…89b1e61`](https://bscscan.com/tx/0xecbadc1ec2849ee132e3af6c3258ba79f8ce73750c6c233bf569b2a3789b1e61) |
| Approve USDT | [`0x1b4f1477…389342a9`](https://bscscan.com/tx/0x1b4f14771922d81bf9c328a467319c4751886490aab8f5194b5d5e9b389342a9) |
| Deposit 1 USDT | [`0x65293b19…c530d083`](https://bscscan.com/tx/0x65293b1927dc43e9951e5fb11bb5bcaf7bee3182dfb3f18177ed7862c530d083) |
| Withdraw 0.2 USDT | [`0x3efd854f…f8b1e94`](https://bscscan.com/tx/0x3efd854f8d3170b23ee022ceda4e014d7540e4456f46a780cfe53fc26f8b1e94) |
| Send 0.15 USDT | [`0x1303d6a9…0347553a`](https://bscscan.com/tx/0x1303d6a9eb506912e6af7063d83d635255b4853af2e76db2d02524fc0347553a) |
| Fund ColdNotes 0.3 | [`0x75a0a556…888c74aa`](https://bscscan.com/tx/0x75a0a5562e6edff1383dcddc6012879ae914b57bb32495764312d34f888c74aa) |
| Claim ColdNote 0.1 | [`0x8edf370b…fe1ab1f`](https://bscscan.com/tx/0x8edf370b1132ad34448d38053f562556c782b00175bae2a5f3b070e10fe1ab1f) |
| Set recovery | [`0x6cecb876…c8f50a59`](https://bscscan.com/tx/0x6cecb8763e13337921b2366f4409d4a5e5bebe47c52f4eb7fd3fb455c8f50a59) |
| Re-key to generation 1 | [`0xbfb6e7a7…c77a1f0d`](https://bscscan.com/tx/0xbfb6e7a730bf9a961a272cd6a2970ba24887a2c6549b383dc5876ef0c77a1f0d) |
| Withdraw remainder | [`0xffed4a8c…87677681`](https://bscscan.com/tx/0xffed4a8c575f7cfd2c1602ce5ac4e97602f8226bf64bcbe11ea8026f87677681) |

The same run also proved the failure cases: a second vault for the same owner reverts, a reused leaf reverts, an expired ColdNote reverts, and a ColdNote signed for another recipient reverts.

The web app and the Windows desktop app were then driven end to end with real USDT: connect, create, deposit, withdraw, send, fund and claim ColdNotes (web), and deposit, withdraw, send (desktop). See the whitepaper for the full record.

## Stack

| Layer | Choice |
| --- | --- |
| Contracts | Solidity 0.8.28, Foundry, OpenZeppelin v5 |
| Signature | WOTS+ `w=16`, height-10 Merkle tree, keccak256 |
| SDK | TypeScript, viem, `@noble/hashes`, `@scure/bip39` |
| Web app | Next.js 16, React 19, wagmi, Privy (owner wallet only) |
| Desktop | Tauri 2, Rust keychain, React, viem |
| Hosting | Cloudflare Pages, static export |
| Tests | 25 Foundry tests, fuzz + invariant, SDK vectors, mainnet smoke |

## Security model

- **Two keys.** The owner wallet and the vault key are independent. The vault key is never derived from the wallet, a wallet signature, or the sign-in provider.
- **One-time leaves.** The contract enforces `leaf == nextLeaf` and increments it. The client never signs two digests with one leaf.
- **Bound digests.** Chain, vault, generation, leaf, action, token, recipient, amount and extra data are all signed.
- **No arbitrary calls.** The vault only transfers BEP-20 tokens, mints and burns receipts, and fills or claims ColdNotes.
- **No admin over funds.** The factory deploys clones by CREATE2 with the owner as salt; it has no power over an existing vault and no upgrade proxy sits over user funds.
- **Recovery without the vault key.** After 180 days without activity, anyone can trigger recovery to the address fixed at creation.
- **Client-side secrets.** The 24 words and WOTS secrets never reach a server. At rest they are sealed with PBKDF2-SHA256 (600,000 rounds) and AES-256-GCM; the desktop keeps the sealed keystore in the OS keychain.

### Known limits

- The owner wallet and the recovery address are still ECDSA. Tokens outside a vault, and the BNB used for gas, are not protected by the hash-based key.
- BEP-20 token contracts are not quantum-safe.
- The contracts are **not audited**. Treat them as draft software.
- A per-vault deposit cap is not implemented yet.
- ColdNote signing and claiming are not enabled in the desktop build; use the web app.

## Repositories

`QoraLab/qora` is the official source repository of Qora and the primary repository for the BNB Chain ecosystem.

| Repository | What it is |
| --- | --- |
| [qora](https://github.com/QoraLab/qora) | Official monorepo: contracts, SDK, web app, website, desktop app |
| [contracts](https://github.com/QoraLab/contracts) | Standalone Foundry project mirror with ABIs and deployment records |
| [whitepaper](https://github.com/QoraLab/whitepaper) | Protocol and product whitepaper, Markdown and PDF |
| [QoraLab](https://github.com/QoraLab/QoraLab) | Organization profile and the public index |

## Links

- Website and documentation: [qora.sh](https://qora.sh)
- App: [app.qora.sh](https://app.qora.sh)
- Desktop download: [qora.sh/download](https://qora.sh/download)
- X: [@qoradotsh](https://x.com/qoradotsh)
- Whitepaper: [github.com/QoraLab/whitepaper](https://github.com/QoraLab/whitepaper)

---

<div align="center">
  <sub>Draft software, unaudited. Use only what you can afford to lose. MIT licensed.</sub>
</div>
