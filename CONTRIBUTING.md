# Contributing to Qora

Qora is an open-source vault for BEP-20 tokens on BNB Smart Chain. Every outbound action needs the owner wallet and a one-time WOTS+ signature verified with keccak256. MIT licensed.

## Security

Do not open a public issue for a vulnerability. Follow [SECURITY.md](SECURITY.md). Never commit `.env*` files, private keys, mnemonics or RPC keys.

## Setup

Node 20.19+ (22 recommended), npm workspaces.

```bash
npm install
npm run dev:web       # http://localhost:3100
npm run dev:app       # http://localhost:3101
npm run dev:desktop   # http://localhost:3102
npm run test:sdk
npm run typecheck
npm run lint
npm run build
```

Ports 3100, 3101 and 3102 only.

## Rules

- One concern per pull request. Conventional commits: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- TypeScript strict, no `any`; prefer `type` over `interface` for new code, named exports.
- Solidity `^0.8.28`, Foundry, OpenZeppelin v5. NatSpec on every external function, custom errors, not strings.
- Tests live next to the risk: every external contract function gets unit tests, the verifier gets fuzz tests, vault balances get invariant tests.
- A WOTS+ leaf is one-time. Any change touching leaf handling needs a test proving reuse is rejected.
- Never deploy to mainnet (chain 56) or move real funds. Testnet only.
- Crypto changes: regenerate `packages/sdk/test/vectors/*.json`, run the SDK and Foundry tests, and update the specification in the same pull request.
- Keep claims honest: "quantum-resistant signature" is allowed; "quantum-proof", "unhackable" and "audited" are not.
- User-facing name for offline payments is **ColdNote**. Code, contracts, SDK and crypto identifiers keep `voucher`.
- UI copy is English. Keep the existing visual style and palette.

By contributing you agree that your work is licensed under the MIT license in [LICENSE](LICENSE).
