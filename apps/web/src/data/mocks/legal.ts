/**
 * Copy for the legal pages linked from the footer and the cookie banner.
 *
 * ⚠️ A working draft written for Qora, not legal advice. Have counsel review
 * both documents before launch, and keep `LEGAL_UPDATED` honest.
 */
import type { LegalSection } from "@/views/legal/legal-document";

export const LEGAL_UPDATED = "Last updated 11 December 2026";

export const privacyPolicy: {
  title: string;
  intro: string;
  sections: readonly LegalSection[];
} = {
  title: "Privacy Policy",
  intro:
    "This policy explains what Qora collects when you use this website and the Qora app, why, and the choices you have.",
  sections: [
    {
      heading: "What we collect on this website",
      body: [
        "The website has no accounts and no sign-up forms. If you write to us, we receive the name, email address and message you choose to send.",
        "Our hosting provider records standard technical information with each request: IP address, browser and device type, and the pages requested. It is used to keep the site running and secure.",
      ],
    },
    {
      heading: "What the app keeps on your device",
      body: [
        "The Qora app generates your vault secret (a 24-word recovery phrase) in your browser or desktop app. It is encrypted with a passphrase you choose and stored only on your device. We never receive it, and we cannot recover it for you.",
        "Public key material derived from that secret, such as the Merkle root of your one-time keys, is written to BNB Smart Chain when you create a vault. Anything written to a public blockchain is visible to everyone and cannot be deleted.",
      ],
    },
    {
      heading: "Wallet addresses and transactions",
      body: [
        "When you connect a wallet, the app reads public blockchain data for that address through an RPC provider. Your address and the transactions you send are public by the nature of the network.",
      ],
    },
    {
      heading: "Cookies and analytics",
      body: [
        "The website sets only the cookies needed to remember your cookie choices. Analytics or marketing cookies stay off until you accept them, and you can change your decision at any time through the cookie preferences.",
      ],
    },
    {
      heading: "How we use what we receive",
      body: [
        "We use what you send us to answer you. We do not sell your information, and we do not use it for unrelated marketing without asking first.",
      ],
    },
    {
      heading: "Your rights",
      body: [
        "You can ask us for a copy of what we hold about you, ask us to correct it, or ask us to delete it. Data written to the blockchain is outside our control and cannot be changed by us.",
      ],
    },
  ],
};

export const termsOfUse: {
  title: string;
  intro: string;
  sections: readonly LegalSection[];
} = {
  title: "Terms of Use",
  intro:
    "These terms cover your use of the Qora website, documentation and app. By using them you agree to the terms below.",
  sections: [
    {
      heading: "Software, not a custodian",
      body: [
        "Qora is non-custodial software. Your assets are held by smart contracts you control with your wallet and your vault secret. Nobody at Qora can move, freeze or recover your assets.",
      ],
    },
    {
      heading: "Your responsibility for keys",
      body: [
        "You are responsible for your wallet, your 24-word vault secret and your passphrase. If you lose the vault secret, withdrawals are only possible through the recovery address after the inactivity period configured in your vault.",
      ],
    },
    {
      heading: "Development status and risk",
      body: [
        "Qora is under active development. Contracts, the cryptographic implementation and the app may contain bugs. Until an independent audit has been published, use test networks or amounts you can afford to lose. Status, deployed addresses and audit reports are listed on the Status page of the documentation.",
        "Statements about quantum resistance describe the hash-based authorization layer of the vault. Assets outside the vault, transaction fees and BNB Smart Chain itself rely on ECDSA, as described in the documentation.",
      ],
    },
    {
      heading: "The $QORA token",
      body: [
        "Information about $QORA on this site is not an offer, investment advice or a promise of value. The vault works without the token.",
      ],
    },
    {
      heading: "No warranty",
      body: [
        "The software is provided as is, without warranty of any kind. To the extent permitted by law, Qora is not liable for losses arising from the use of the website, the documentation, the app or the contracts.",
      ],
    },
  ],
};
