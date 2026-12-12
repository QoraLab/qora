# Security Policy

Qora is unaudited, pre-release software. Do not use it with real funds.

## Reporting a vulnerability

Please do not open a public issue for security problems. Report privately via
GitHub Security Advisories ("Report a vulnerability" on the repository's
Security tab). Include steps to reproduce and the affected commit.

We aim to acknowledge reports within 72 hours. A bug bounty will be announced
before the public testnet; until then, scope and rewards are not defined.

## Scope

- `contracts/` (vault, factory, verifier, receipt token)
- `packages/sdk` (key derivation, WOTS+ signing, digests, keystore)
- `apps/dapp` (key handling in the browser)
