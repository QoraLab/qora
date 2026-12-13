import type { DocGroup, DocPage } from "./types";

/**
 * Qora documentation. Every technical value on these pages (constants, domain
 * tags, encodings) matches `packages/sdk` - change one, change the other.
 */

const overview: DocPage = {
  slug: "overview",
  title: "Qora documentation",
  lead: "Qora is a personal vault for BEP-20 tokens on BNB Smart Chain where every withdrawal needs your wallet signature and a one-time hash-based signature that a quantum computer cannot forge.",
  blocks: [
    { type: "h2", id: "what-it-is", text: "What Qora is" },
    {
      type: "p",
      text: "A Qora vault is a smart contract that belongs to one wallet. Tokens you deposit stay in that contract, and you receive a non-transferable receipt token for them. Moving tokens out needs two things at once: a transaction from your wallet (ECDSA) and a one-time signature made with keys derived from a 24-word secret that only your device holds.",
    },
    {
      type: "p",
      text: "The one-time signatures use WOTS+ in a Merkle tree, verified on chain with `keccak256` alone. Hash functions are only weakened by quantum computers, not broken; ECDSA is expected to be broken outright. That difference is what the vault is built on.",
    },
    { type: "h2", id: "why", text: "Why it exists" },
    {
      type: "list",
      items: [
        "A wallet today has one key. Phishing, malware or a leaked seed phrase hands over everything in one transaction.",
        "Every transaction you send reveals your public key. A large enough quantum computer could work back from it to the private key.",
        "Qora puts a second, independent lock in front of your tokens, and makes that lock hash-based so it holds in both cases.",
      ],
    },
    { type: "h2", id: "start", text: "Where to start" },
    {
      type: "table",
      head: ["If you want to", "Read"],
      rows: [
        ["Understand the idea in five minutes", "[How it works](/docs/how-it-works)"],
        ["Know exactly what is and is not protected", "[Security model](/docs/security) and [Quantum resistance](/docs/quantum)"],
        ["Use the app", "[Using the app](/docs/using-the-app)"],
        ["Build on it or audit it", "[Specification](/docs/specification), [Contracts](/docs/contracts), [SDK](/docs/sdk)"],
        ["Check what is live", "[Status](/docs/status)"],
      ],
    },
    {
      type: "callout",
      tone: "warn",
      title: "Development status",
      text: "Qora contracts are not deployed to mainnet yet and have not been audited. The app runs against BNB Smart Chain testnet and in a demo mode. See [Status](/docs/status) before you deposit anything.",
    },
  ],
};

const howItWorks: DocPage = {
  slug: "how-it-works",
  title: "How it works",
  lead: "Your wallet proves who you are, and a key that burns after one use proves you meant this exact action.",
  blocks: [
    { type: "h2", id: "two-locks", text: "Two locks" },
    {
      type: "table",
      head: ["Lock", "What it is", "Where it lives", "Breaks under"],
      rows: [
        ["Wallet", "Your normal BSC account (ECDSA, secp256k1)", "Your wallet app", "Phishing, malware, a large quantum computer"],
        ["One-time key", "WOTS+ signature in a Merkle tree of 1,024 keys", "Your device, from a 24-word secret", "Hash preimage attacks only"],
      ],
    },
    {
      type: "p",
      text: "The vault only releases tokens when the transaction comes from the owner wallet **and** carries a valid one-time signature for the exact action: token, amount, recipient, network, vault and key number.",
    },
    { type: "h2", id: "lifecycle", text: "Lifecycle of a vault" },
    {
      type: "list",
      ordered: true,
      items: [
        "**Create a secret.** The app generates 24 words on your device and asks you to back them up and confirm four of them.",
        "**Build the key tree.** From the secret the app derives 1,024 one-time keys, hashes each into a leaf and computes the Merkle root. This takes a few seconds and runs on your device.",
        "**Deploy the vault.** One transaction from your wallet creates the vault with the root, a public seed and a recovery address.",
        "**Deposit.** You approve and deposit BEP-20 tokens. Deposits need only your wallet; funds can only come in.",
        "**Withdraw or send.** The app signs the action with the next unused key, you confirm in your wallet, and the contract verifies both.",
        "**Re-key.** When keys run low, the last keys of the current tree authorize a new tree. Your 24 words stay the same.",
      ],
    },
    { type: "h2", id: "seeds", text: "Why each key works once" },
    {
      type: "p",
      text: "A WOTS+ signature reveals part of its key. One signature is safe; two signatures with the same key could let someone combine the revealed parts. The vault therefore counts keys: `nextLeaf` only goes up, and a key that has signed can never sign again. On the website, each dandelion seed that leaves the head is one of these keys.",
    },
    { type: "h2", id: "offline", text: "ColdNotes" },
    {
      type: "p",
      text: "A ColdNote is a payment you sign without internet and hand over as a QR code. You set aside a ColdNote budget once, online; after that, each ColdNote is signed on your device with no network connection. A ColdNote names the token, amount, recipient and expiry. Anyone can broadcast it; the tokens always go to the named recipient. ColdNotes use a separate key tree so they can be claimed in any order.",
    },
    {
      type: "list",
      items: [
        "**Quantum-resistant signature.** Each ColdNote is signed with a one-time WOTS+ key that uses only keccak256 hashing. There is no elliptic-curve key in it for a quantum computer to break. Quantum-resistant here means the security rests on the hash function; it is not a guarantee against every future attack.",
        "**Signs without internet.** Signing needs only the unlocked vault key, so it works in airplane mode or on an air-gapped computer. Claiming needs a network and can be done by anyone.",
        "**Locked to one recipient.** Token, amount, recipient, chain, vault and expiry are all inside the signed digest. Changing any field makes the signature invalid.",
        "**One key, one note.** Each ColdNote burns its own key from a tree of 1,024 ColdNote keys. The contract rejects a key index that was already claimed.",
      ],
    },
    { type: "h2", id: "recovery", text: "Recovery" },
    {
      type: "p",
      text: "If you lose your 24 words, the vault cannot be emptied by your wallet alone. After the inactivity period you set at creation (default 180 days), anyone can trigger recovery, and every token goes to the recovery address you chose. A stolen wallet key cannot change that address.",
    },
  ],
};

const security: DocPage = {
  slug: "security",
  title: "Security model",
  lead: "A stolen or quantum-broken wallet key cannot move a Qora vault; a stolen wallet key and a stolen 24-word secret together can.",
  blocks: [
    { type: "h2", id: "threats", text: "Threats and outcomes" },
    {
      type: "table",
      head: ["Scenario", "Attacker holds", "Outcome"],
      rows: [
        ["Wallet key phished or leaked", "ECDSA key", "Cannot withdraw: no one-time signature"],
        ["ECDSA broken by a quantum computer", "ECDSA key", "Cannot withdraw: same as above"],
        ["Signature copied from the mempool", "ECDSA key + your signature", "Can only run your exact action, to your recipient"],
        ["24-word secret leaked", "Hash secret", "Cannot withdraw: transaction must come from the owner wallet"],
        ["Both leaked", "Everything", "Can withdraw. Keep the two apart."],
        ["You lose the 24 words", "Nothing", "Funds reach your recovery address after the inactivity period"],
      ],
    },
    { type: "h2", id: "design-rules", text: "Design rules" },
    {
      type: "list",
      items: [
        "Every outbound action is bound to its parameters, the vault address, the chain ID and the key index. A signature cannot be replayed or redirected.",
        "No arbitrary calls from the vault. Integrations go through adapters with fixed addresses.",
        "No admin keys, no upgrade proxy, no pause. Vaults are minimal clones of an immutable implementation.",
        "Secrets are generated and kept on the user's device. No server derives, stores or sees them.",
        "Time limits use `block.timestamp`, not block counts, because BSC block times keep changing.",
      ],
    },
    { type: "h2", id: "invariants", text: "Invariants under test" },
    {
      type: "list",
      items: [
        "For every token: receipt supply + ColdNote budget = token balance held by the vault.",
        "`nextLeaf` only increases.",
        "A ColdNote key index can be claimed once.",
        "Recovery pays only the recovery address, and only after the inactivity period.",
      ],
    },
    { type: "h2", id: "audits", text: "Audits" },
    {
      type: "callout",
      tone: "warn",
      title: "Not audited yet",
      text: "No independent audit has been completed. Reports will be linked here and on the [Status](/docs/status) page when they are published.",
    },
    { type: "h2", id: "lineage", text: "Lineage" },
    {
      type: "p",
      text: "Qora's vault and receipt-token pattern builds on the open-source QryptSafe design (MIT). Qora replaces its static OTP chain with bound one-time signatures, removes its server-side key derivation and its arbitrary-call exit, and moves recovery to a pre-set address.",
    },
  ],
};

const quantum: DocPage = {
  slug: "quantum",
  title: "Quantum resistance",
  lead: "Qora's authorization layer rests only on hash functions; the parts that still use elliptic curves are listed here so the claim stays exact.",
  blocks: [
    { type: "h2", id: "why-hashes", text: "Why hashes hold" },
    {
      type: "p",
      text: "Shor's algorithm breaks the discrete-log problem behind ECDSA on a large enough quantum computer. Against hash functions the best known quantum attack is Grover's search, which roughly halves the security level: a 256-bit preimage keeps about 128 bits of quantum security. Hash-based signatures are the family NIST standardized as SLH-DSA (FIPS 205); WOTS+ and Merkle trees are its building blocks.",
    },
    { type: "h2", id: "scope", text: "What is and is not covered" },
    {
      type: "table",
      head: ["Component", "Primitive", "Against quantum"],
      rows: [
        ["Withdraw, send, re-key, recovery address", "WOTS+ / Merkle, keccak256", "Resistant"],
        ["Offline ColdNotes", "WOTS+ / Merkle, keccak256", "Resistant"],
        ["Transaction sender, gas payment", "ECDSA", "Not resistant (still needs the hash signature to move funds)"],
        ["Tokens outside the vault", "ECDSA", "Not resistant"],
        ["Private exit (planned, Railgun)", "zk-SNARK on elliptic curves", "Not resistant; a privacy feature only"],
        ["BNB Smart Chain consensus", "Network's own cryptography", "Outside Qora"],
      ],
    },
    { type: "h2", id: "wording", text: "How we describe it" },
    {
      type: "table",
      head: ["We say", "We do not say"],
      rows: [
        ["Quantum-resistant vaults", "Quantum-proof, unhackable"],
        ["Hash-based signatures, the family NIST standardized as SLH-DSA", "NIST-certified or NIST-approved"],
        ["A stolen or quantum-broken wallet key cannot move your vault", "Your whole wallet is quantum-safe"],
      ],
    },
  ],
};

const specification: DocPage = {
  slug: "specification",
  title: "Specification",
  lead: "Qora signs a 32-byte action digest with WOTS+ (w = 16, n = 32, 67 chains) and proves the key with a height-10 Merkle path; everything is keccak256 with domain tags.",
  blocks: [
    {
      type: "callout",
      tone: "note",
      title: "Draft v1",
      text: "This specification is a draft. It is implemented by `@qora/sdk` and will be frozen when the contracts are audited.",
    },
    { type: "h2", id: "parameters", text: "Parameters" },
    {
      type: "table",
      head: ["Name", "Value", "Meaning"],
      rows: [
        ["n", "32", "Hash output and key length in bytes"],
        ["w", "16", "Winternitz parameter; each chain has 15 steps"],
        ["len1, len2, len", "64, 3, 67", "Message digits, checksum digits, chains"],
        ["h", "10", "Merkle tree height: 1,024 keys per tree"],
        ["H", "keccak256", "The only hash used"],
      ],
    },
    { type: "h2", id: "derivation", text: "Key derivation" },
    {
      type: "p",
      text: "Byte strings are concatenated (‖). Tags are UTF-8 strings. Integers are big-endian: `u32` is 4 bytes, `u16` 2 bytes, `u8` 1 byte. `gen` is the tree generation: `0, 1, 2…` for operation trees and `0x80000000 + n` for ColdNote trees. The flag is added, which equals bitwise OR for every valid `n` below `2^31`.",
    },
    {
      type: "code",
      lang: "text",
      code: `seed     = BIP39(mnemonic, passphrase = "")            // 64 bytes
master   = H("QORA/MASTER" ‖ seed)
pubSeed  = H("QORA/PUBSEED" ‖ master ‖ u32(gen))
sk[i]    = H("QORA/WOTS-SK" ‖ master ‖ u32(gen) ‖ u32(leaf) ‖ u16(i))
step(x, j) = H("QORA/CHAIN" ‖ pubSeed ‖ u32(gen) ‖ u32(leaf) ‖ u16(i) ‖ u8(j) ‖ x)
chain(x, s, k) = apply step for j = s … s+k-1
pk[i]    = chain(sk[i], 0, 15)
leafHash = H("QORA/LEAF" ‖ pk[0] ‖ … ‖ pk[66])
node     = H("QORA/NODE" ‖ left ‖ right)`,
    },
    { type: "h2", id: "digest", text: "Action digest" },
    {
      type: "code",
      lang: "solidity",
      code: `digest = keccak256(abi.encode(
    keccak256("QORA/ACTION/V1"),
    block.chainid, address(vault), uint32 gen, uint32 leaf,
    uint8 action, address token, address to, uint256 amount, bytes32 extra
));
// action: 1 withdraw · 2 send · 3 fund vouchers · 4 re-key · 5 set recovery
// extra:  expiry (fund vouchers), new roots hash (re-key), zero otherwise`,
    },
    {
      type: "code",
      lang: "solidity",
      code: `voucherDigest = keccak256(abi.encode(
    keccak256("QORA/VOUCHER/V1"),
    block.chainid, address(vault), uint32 gen, uint32 leaf,
    address token, address recipient, uint256 amount, uint64 expiry
));`,
    },
    { type: "h2", id: "signing", text: "Signing and verifying" },
    {
      type: "list",
      ordered: true,
      items: [
        "Split the 32-byte digest into 64 base-16 digits, high nibble first: `d[0..63]`.",
        "Checksum `C = Σ (15 − d[i])` (at most 960). Append `d[64] = C >> 8`, `d[65] = (C >> 4) & 15`, `d[66] = C & 15`.",
        "Signature element `sig[i] = chain(sk[i], 0, d[i])`.",
        "The verifier computes `pk[i] = chain(sig[i], d[i], 15 − d[i])`, hashes the leaf, and folds the 10-node auth path to the root, using `leaf` bit by bit (bit 0 set means the current node is the right child).",
      ],
    },
    { type: "h2", id: "sizes", text: "Sizes and cost" },
    {
      type: "table",
      head: ["Item", "Size"],
      rows: [
        ["WOTS+ signature", "67 × 32 = 2,144 bytes"],
        ["Auth path", "10 × 32 = 320 bytes"],
        ["Hashes to verify", "About 500 on average, at most 1,005 chain steps plus 11"],
      ],
    },
    {
      type: "p",
      text: "Gas per verified action will be measured with Foundry on BSC testnet and published on the [Status](/docs/status) page.",
    },
  ],
};

const contracts: DocPage = {
  slug: "contracts",
  title: "Contracts",
  lead: "Four contracts make up Qora: a WOTS+ verifier library, a factory, one vault clone per wallet, and a non-transferable receipt token per deposited asset.",
  blocks: [
    { type: "h2", id: "deployments", text: "Deployments" },
    {
      type: "table",
      head: ["Network", "Chain ID", "Factory", "Status"],
      rows: [
        ["BNB Smart Chain", "56", "0x7095cd9a5472596399194EE01e9F46c99E4C9e21", "Deployed, verified"],
        ["BNB Smart Chain testnet", "97", "0x31bB445e596605f2D65c4F7B4395967a2f1C9579", "Deployed, verified"],
      ],
    },
    {
      type: "p",
      text: "Mainnet vault implementation `0x7169D0E1a98b5406755ac409e45d6460E14eddA9`; testnet implementation `0x2B6afef5ee9B71C9571E0aB6FAB622144022151D`. Test tokens have no value: `tUSDT` `0x294d9E2046cDFa033DB81EDf81DbF007d46Ffe99`, `tUSDC` `0xEF475adff8B61c3E367172779717F1b1c4518AE1`, fee token `0xfde1caF84886E070BDdf7239e2AEB6221280e0fc`.",
    },
    {
      type: "p",
      text: "Mainnet source is verified on [Sourcify](https://sourcify.dev/#/lookup/0x7095cd9a5472596399194EE01e9F46c99E4C9e21/56); BscScan source verification is pending. The contracts are implemented in `contracts/` and covered by Foundry tests that read the same vectors as the SDK. They have not been audited. Only trust addresses listed on this page.",
    },
    { type: "h2", id: "interface", text: "Vault interface (draft)" },
    {
      type: "code",
      lang: "solidity",
      code: `struct HashSig {
    bytes32[67] wots;
    bytes32[] authPath;   // length 10
}

struct Voucher {
    address token;
    address recipient;
    uint256 amount;
    uint64  expiry;
    uint32  leaf;          // index in the voucher tree
}

interface IQoraFactory {
    function createVault(bytes32 opsRoot, bytes32 voucherRoot, bytes32 pubSeed,
                         bytes32 voucherPubSeed, address recovery) external returns (address);
    function vaultOf(address owner) external view returns (address);
    function vaultImplementation() external view returns (address);
    function inactivityPeriod() external view returns (uint64);
}

interface IQoraVault {
    function deposit(address token, uint256 amount) external;                       // owner
    function withdraw(address token, uint256 amount, HashSig calldata sig) external; // owner + sig
    function send(address token, address to, uint256 amount, HashSig calldata sig) external;
    function fundVouchers(address token, uint256 amount, uint64 expiry, HashSig calldata sig) external;
    function claimVoucher(Voucher calldata v, HashSig calldata sig) external;        // anyone
    function rekey(bytes32 opsRoot, bytes32 voucherRoot, bytes32 pubSeed,
                   bytes32 voucherPubSeed, HashSig calldata sig) external;
    function setRecovery(address recovery, HashSig calldata sig) external;
    function recover(address[] calldata tokens) external;                            // anyone, after inactivity

    function owner() external view returns (address);
    function nextLeaf() external view returns (uint32);
    function generation() external view returns (uint32);
    function voucherGeneration() external view returns (uint32);
    function opsRoot() external view returns (bytes32);
    function voucherRoot() external view returns (bytes32);
    function pubSeed() external view returns (bytes32);
    function voucherPubSeed() external view returns (bytes32);
    function recovery() external view returns (address);
    function lastActivity() external view returns (uint64);
    function inactivityPeriod() external view returns (uint64);
    function balanceOf(address token) external view returns (uint256);
    function voucherBudget(address token) external view returns (uint256);
    function receiptOf(address token) external view returns (address);
    function factory() external view returns (address);
    function deployBlock() external view returns (uint64);   // where history starts

    // Every state change emits an event; the app builds history from them.
    event Deposited(address indexed token, uint256 amount);
    event Withdrawn(address indexed token, address indexed to, uint256 amount, uint8 action, uint32 leaf);
    event VouchersFunded(address indexed token, uint256 amount, uint64 expiry, uint32 leaf);
    event VoucherClaimed(address indexed token, address indexed recipient, uint256 amount, uint32 leaf);
    event Rekeyed(uint32 generation, uint32 leaf);
    event RecoverySet(address indexed recovery, uint32 leaf);
    event Recovered(address indexed to, address indexed caller);
}`,
    },
    { type: "h2", id: "receipt", text: "Receipt token" },
    {
      type: "p",
      text: "Each deposited token gets a receipt token named `q` + the token's name, with the same decimals. `transfer`, `transferFrom` and `approve` always revert, so a receipt cannot be moved, sold or approved to another contract.",
    },
    {
      type: "p",
      text: "The full testnet flow passed on chain: create, deposit, withdraw, send, fund and claim a ColdNote, change recovery and re-key. Every transaction and block is listed in the [QoraLab profile](https://github.com/QoraLab).",
    },
  ],
};

const usingTheApp: DocPage = {
  slug: "using-the-app",
  title: "Using the app",
  lead: "The app walks you from a new 24-word secret to a deployed vault in five steps, then signs every withdrawal for you.",
  blocks: [
    { type: "h2", id: "onboarding", text: "Create a vault" },
    {
      type: "list",
      ordered: true,
      items: [
        "Connect a BSC wallet.",
        "Write down the 24 words the app shows. Store them away from your wallet's seed phrase.",
        "Confirm four of the words.",
        "Choose a passkey or a passphrase. A passkey that does not sync is tied to this device, so the 24 words are the only way back if it is lost.",
        "Let the app build your 1,024 keys, choose a recovery address, and deploy the vault.",
      ],
    },
    {
      type: "p",
      text: "Before you confirm a withdrawal, send, ColdNote funding or recovery change, the review screen shows the one-time key, the exact action, and the estimated gas and network fee.",
    },
    { type: "h2", id: "everyday", text: "Every day" },
    {
      type: "table",
      head: ["Action", "Needs", "Uses a key"],
      rows: [
        ["Deposit", "Wallet", "No"],
        ["Withdraw to your wallet", "Wallet + unlocked secret", "Yes"],
        ["Send to another address", "Wallet + unlocked secret", "Yes"],
        ["Fund the ColdNote budget", "Wallet + unlocked secret", "Yes"],
        ["Sign a ColdNote", "Unlocked secret, works offline", "Yes, from the ColdNote tree"],
        ["Claim a ColdNote", "Any wallet", "No"],
      ],
    },
    {
      type: "p",
      text: "Before you confirm, the review screen reads out what the signature authorizes, for example: “Key #213 authorizes: send 250 USDT to 0xAb…91 on BNB Chain.” The app also verifies the signature locally before anything is sent.",
    },
    { type: "h2", id: "mainnet-tokens", text: "Verified mainnet tokens" },
    {
      type: "p",
      text: "These BEP-20 addresses are verified on BscScan. Always confirm the token address before depositing.",
    },
    {
      type: "list",
      items: [
        "USDT - [0x55d398326f99059fF775485246999027B3197955](https://bscscan.com/token/0x55d398326f99059fF775485246999027B3197955)",
        "USDC - [0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d](https://bscscan.com/token/0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d)",
        "FDUSD - [0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409](https://bscscan.com/token/0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409)",
        "WBNB - [0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c](https://bscscan.com/token/0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c)",
        "BTCB - [0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c](https://bscscan.com/token/0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c)",
        "ETH - [0x2170Ed0880ac9A755fd29B2688956BD959F933F8](https://bscscan.com/token/0x2170Ed0880ac9A755fd29B2688956BD959F933F8)",
      ],
    },
    { type: "h2", id: "keys", text: "Watching your keys" },
    {
      type: "p",
      text: "The dashboard shows how many keys are left in the current tree. After 900 keys are used it asks you to re-key, which takes one transaction and keeps your 24 words.",
    },
    { type: "h2", id: "devices", text: "Several devices" },
    {
      type: "p",
      text: "Import the same 24 words on another device. The app reads `nextLeaf` from the vault, so both devices always use the next unused key. ColdNotes are the exception: sign ColdNotes from one device only, so no ColdNote key is used twice.",
    },
    { type: "h2", id: "demo", text: "Demo mode" },
    {
      type: "p",
      text: "When no factory is configured for the network, the app offers a demo vault. Key generation, signing and local verification are real; balances and transactions are simulated and marked as such.",
    },
  ],
};

const sdk: DocPage = {
  slug: "sdk",
  title: "SDK",
  lead: "`@qora/sdk` derives keys, builds trees, signs and verifies actions in TypeScript, with the same encoding the contracts use.",
  blocks: [
    {
      type: "callout",
      tone: "warn",
      title: "Unaudited reference implementation",
      text: "Use it on testnets. The Rust core for the desktop app and the Solidity verifier must produce identical test vectors before mainnet.",
    },
    { type: "h2", id: "example", text: "Sign and verify a withdrawal" },
    {
      type: "code",
      lang: "ts",
      code: `import {
  generateMnemonic, masterFromMnemonic, buildTree,
  actionDigest, signAction, verifyAction, Action,
} from "@qora/sdk";

const mnemonic = generateMnemonic();               // 24 words
const master = masterFromMnemonic(mnemonic);
const tree = buildTree(master, 0);                  // 1,024 leaves, root, pubSeed

const digest = actionDigest({
  chainId: 97n, vault, generation: 0, leaf: 0,
  action: Action.Withdraw, token, to: owner, amount: 250n * 10n ** 18n,
});

const sig = signAction(master, tree, 0, digest);     // { wots, authPath }
verifyAction(tree.root, tree.pubSeed, 0, 0, digest, sig); // true`,
    },
    { type: "h2", id: "api", text: "API" },
    {
      type: "table",
      head: ["Function", "Returns"],
      rows: [
        ["`generateMnemonic()`", "24 BIP39 words"],
        ["`masterFromMnemonic(words)`", "32-byte master secret"],
        ["`buildTree(master, gen, onProgress?)`", "Leaves, root, pubSeed"],
        ["`actionDigest(params)` / `voucherDigest(params)`", "32-byte digest"],
        ["`signAction(master, tree, leaf, digest)`", "WOTS+ signature and auth path"],
        ["`verifyAction(root, pubSeed, gen, leaf, digest, sig)`", "boolean"],
        ["`useFastKeccak()`", "Loads a WebAssembly keccak, about ten times faster for tree building"],
      ],
    },
  ],
};

const token: DocPage = {
  slug: "token",
  title: "$QORA",
  lead: "$QORA is the planned BEP-20 token of the Qora project; the vault works without it.",
  blocks: [
    {
      type: "callout",
      tone: "note",
      title: "Not launched",
      text: "There is no official $QORA contract yet. Other tokens already use the QORA ticker, including on BNB Smart Chain. The official contract address will be published only on this page and on [Status](/docs/status).",
    },
    { type: "h2", id: "role", text: "Planned role" },
    {
      type: "list",
      items: [
        "Fee discounts for the optional relayer that submits transactions on your behalf.",
        "Governance over parameters that are not security-critical, such as supported token lists in the app.",
      ],
    },
    {
      type: "p",
      text: "Nothing on this page is an offer or investment advice, and no return is promised.",
    },
  ],
};

const status: DocPage = {
  slug: "status",
  title: "Status",
  lead: "Qora is in development: the website, documentation, app, SDK and contracts are built; contracts are live on BSC mainnet and testnet and the on-chain flow passed, but they are not audited.",
  blocks: [
    { type: "h2", id: "components", text: "Components" },
    {
      type: "table",
      head: ["Component", "State", "Updated"],
      rows: [
        ["Website and documentation", "Live", "Dec 2026"],
        ["App (web)", "Mainnet and testnet live, demo fallback", "Dec 2026"],
        ["SDK (TypeScript)", "Draft, unaudited", "Dec 2026"],
        ["Contracts", "Mainnet and testnet live, E2E passed, not audited", "Dec 2026"],
        ["Desktop app (Tauri)", "Preview 0.1.0 for Windows, not audited", "Dec 2026"],
        ["Independent audit", "Not started", "-"],
        ["$QORA token", "Not launched", "-"],
      ],
    },
    { type: "h2", id: "channels", text: "Official channels" },
    {
      type: "p",
      text: "Official X, Telegram and GitHub accounts have not been announced yet. Until they are listed here, treat any account claiming to be Qora as unofficial.",
    },
  ],
};

const roadmap: DocPage = {
  slug: "roadmap",
  title: "Roadmap",
  lead: "Qora ships in eight phases, from specification to a mainnet launch with deposit limits.",
  blocks: [
    {
      type: "list",
      ordered: true,
      items: [
        "**Specification and brand.** Signature format, threat model. Done.",
        "**Contracts and crypto core.** Solidity verifier, Rust core, cross-language test vectors, BSC testnet.",
        "**Web app.** Onboarding, dashboard, deposit, send, withdraw, re-key, recovery. Built, running in demo mode.",
        "**Website and docs.** Done.",
        "**Desktop app.** Tauri, OS keychain, offline ColdNote signing.",
        "**ColdNotes and private exit.** ColdNote tree, Railgun adapter on BSC if supported.",
        "**Public testnet and audit.** Open bug bounty and an external audit of contracts and core.",
        "**Mainnet with limits.** Per-vault deposit caps, raised step by step.",
      ],
    },
  ],
};

const faq: DocPage = {
  slug: "faq",
  title: "FAQ",
  lead: "Short answers to the questions people ask first.",
  blocks: [
    { type: "h3", text: "Is my whole wallet quantum-safe?" },
    { type: "p", text: "No. Tokens inside a Qora vault need a hash-based signature to move. Tokens outside the vault and the BNB you pay gas with are protected by your wallet's ECDSA key, like any other account." },
    { type: "h3", text: "What happens if I lose my 24 words?" },
    { type: "p", text: "Your wallet alone cannot withdraw. After the inactivity period, recovery sends every token to the recovery address you set when you created the vault." },
    { type: "h3", text: "What if someone steals my wallet key?" },
    { type: "p", text: "They can deposit into your vault but not take anything out. Move the vault's recovery address to a fresh wallet with a hash signature and keep using the vault." },
    { type: "h3", text: "Why does each withdrawal cost more gas than a transfer?" },
    { type: "p", text: "The contract checks a 2 KB signature with a few hundred hashes. On BNB Smart Chain this remains a small fee." },
    { type: "h3", text: "Can Qora freeze or recover my funds?" },
    { type: "p", text: "No. There are no admin keys and no upgradeable proxy." },
    { type: "h3", text: "Is this related to the QORA tokens already trading?" },
    { type: "p", text: "No. The only official contract addresses are the ones on [Contracts](/docs/contracts) and [Status](/docs/status)." },
  ],
};

export const docPages: readonly DocPage[] = [
  overview,
  howItWorks,
  security,
  quantum,
  specification,
  contracts,
  usingTheApp,
  sdk,
  token,
  status,
  roadmap,
  faq,
];

export const docGroups: readonly DocGroup[] = [
  { title: "Introduction", slugs: ["overview", "how-it-works"] },
  { title: "Security", slugs: ["security", "quantum"] },
  { title: "Build", slugs: ["specification", "contracts", "sdk"] },
  { title: "Use", slugs: ["using-the-app", "token"] },
  { title: "Project", slugs: ["status", "roadmap", "faq"] },
];

export const docHref = (slug: string) => (slug === "overview" ? "/docs" : `/docs/${slug}`);

export const findDoc = (slug: string) => docPages.find((page) => page.slug === slug);
