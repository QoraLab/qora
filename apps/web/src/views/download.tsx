import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import type { Metadata } from "next";
import Link from "next/link";

import { DESKTOP_RELEASE } from "@/data/mocks/download";

export const downloadMetadata: Metadata = generateMetadata({
  title: "Download Qora Desktop",
  description: "The Windows app for Qora vaults: local keys in the OS keychain, one-time hash signatures and offline ColdNotes.",
  url: "/download",
});

/** Static, server-rendered download page. The installer and checksum live on GitHub Releases. */
export const DownloadView = () => (
  <div className="bg-page text-foreground-lead min-h-lvh w-full font-sans">
    <header className="mx-auto w-full max-w-[52rem] px-8 pb-8 pt-28 max-tablet:px-6 max-phone:px-4 max-phone:pt-24">
      <Link href="/" className="text-accent underline underline-offset-4 transition-opacity duration-[var(--duration-fast)] hover:opacity-70 focus-visible:opacity-70">
        ← Qora
      </Link>
      <p className="font-display text-accent mt-6 text-label tracking-label uppercase">Desktop</p>
      <h1 className="font-display text-foreground-strong mt-3 text-[2.75rem] leading-none uppercase max-phone:text-[2rem]">Download Qora Desktop</h1>
      <p className="text-foreground-quiet mt-5 max-w-[38rem] text-[1.0625rem] leading-[1.6]">
        A self-custody vault for BEP-20 tokens on BNB Chain. The owner key and the 24 words are sealed with your passphrase and kept in this
        computer&apos;s keychain. Moving tokens out still needs a one-time hash-based signature.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <a
          href={DESKTOP_RELEASE.download}
          className="plate-fill rounded-panel font-display text-label tracking-label text-on-accent flex h-[3.0625rem] items-center px-7 uppercase"
        >
          Download for Windows
        </a>
        <a href={DESKTOP_RELEASE.releasePage} className="text-foreground-quiet underline underline-offset-4 hover:text-foreground-strong">
          Release notes
        </a>
      </div>
      <p className="text-foreground-quiet mt-3 text-[0.8125rem]">
        Version {DESKTOP_RELEASE.version} · {DESKTOP_RELEASE.platform} · unsigned build, Windows SmartScreen may warn
      </p>
    </header>

    <main className="mx-auto w-full max-w-[52rem] px-8 pb-24 max-tablet:px-6 max-phone:px-4">
      <section className="border-rule mt-6 border-t pt-8">
        <h2 className="font-display text-foreground-strong text-[1.5rem] leading-[1.2] uppercase">Files</h2>
        <dl className="mt-5 grid gap-4 text-[0.9375rem] tablet:grid-cols-2">
          <div>
            <dt className="text-foreground-quiet text-[0.75rem] tracking-[0.12em] uppercase">Installer</dt>
            <dd className="mt-1">
              <a href={DESKTOP_RELEASE.download} className="break-all font-mono text-accent underline underline-offset-4">
                {DESKTOP_RELEASE.installer}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-foreground-quiet text-[0.75rem] tracking-[0.12em] uppercase">SHA-256</dt>
            <dd className="mt-1">
              <a href={DESKTOP_RELEASE.checksumFile} className="break-all font-mono text-accent underline underline-offset-4">
                {DESKTOP_RELEASE.checksums}
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-foreground-strong text-[1.5rem] leading-[1.2] uppercase">Verify before you run</h2>
        <p className="mt-3 max-w-[42rem] leading-[1.6]">
          The installer is not code-signed. Compare its hash with the checksum file before running it. In PowerShell:
        </p>
        <pre className="bg-code rounded-panel mt-4 overflow-x-auto p-5 font-mono text-[0.8125rem] leading-[1.6]">
          <code>{`Get-FileHash .\\${DESKTOP_RELEASE.installer} -Algorithm SHA256\nGet-Content .\\${DESKTOP_RELEASE.checksums}`}</code>
        </pre>
        <p className="text-foreground-quiet mt-3 text-[0.875rem] leading-[1.6]">
          The two hashes must match. If they do not, delete the file and download it again from this page.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-foreground-strong text-[1.5rem] leading-[1.2] uppercase">What it does</h2>
        <ul className="mt-4 space-y-3 leading-[1.6]">
          <li>Creates one vault per owner on BNB Chain mainnet and derives 1,024 WOTS+ keys from your 24 words on this device.</li>
          <li>Reads balances and the key reserve straight from the vault contract; every signature is verified locally before it is sent.</li>
          <li>Seals the owner key and the words with PBKDF2-SHA256 + AES-256-GCM and stores them in the Windows Credential Manager.</li>
          <li>Requires BNB in the owner address for gas; the app shows the address and waits for it during setup.</li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-foreground-strong text-[1.5rem] leading-[1.2] uppercase">Limits</h2>
        <p className="mt-3 max-w-[42rem] leading-[1.6]">
          Draft software, unaudited. The owner wallet and the recovery address are still ECDSA; only tokens inside a vault get the hash-based
          second key. ColdNote signing and claiming are not enabled in this desktop build yet — use the web app for those. Do not install this
          build on a computer you do not control.
        </p>
      </section>

      <p className="text-foreground-quiet mt-12 text-[0.8125rem]">
        Source and every release:{" "}
        <a href={DESKTOP_RELEASE.repository} className="text-accent underline underline-offset-4">
          github.com/QoraLab/qora
        </a>
      </p>
    </main>
  </div>
);
