"use client";

import { ArrowDownToLine, History, LayoutGrid, Lock, Send, Settings, Ticket, type LucideIcon } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useWalletGate } from "@/app/wallet-gate-context";
import { Tile } from "@/components/ui/tile";
import { SITE_URL } from "@/config/contracts";
import { useSession } from "@/state/session";

import { ConnectButton } from "./connect-button";
import { Welcome } from "./welcome";

const ModeBadge = dynamic(() => import("./mode-badge").then((mod) => mod.ModeBadge), { ssr: false });

const ConnectWall = () => (
  <div className="mx-auto flex min-h-[60dvh] max-w-[34rem] flex-col items-center justify-center">
    <Tile className="w-full text-center">
      <h1 className="font-display text-ink text-[1.5rem] leading-[1.1] uppercase">Connect a wallet</h1>
      <p className="text-ink-muted mx-auto mt-3 max-w-[26rem] text-[0.9375rem] leading-[1.6]">
        The app loads your vault, balances and one-time keys once a wallet is connected. Nothing leaves this device.
      </p>
      <div className="mt-7 flex justify-center">
        <ConnectButton large />
      </div>
    </Tile>
  </div>
);

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV: NavItem[] = [
  { href: "/", label: "Vault", icon: LayoutGrid },
  { href: "/deposit", label: "Deposit", icon: ArrowDownToLine },
  { href: "/send", label: "Send", icon: Send },
  { href: "/coldnotes", label: "ColdNotes", icon: Ticket },
  { href: "/activity", label: "Activity", icon: History },
];

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** Desktop pill nav: the highlight slides between items (21st.dev "Tubelight Navbar" behaviour). */
const DesktopNav = ({ pathname, prefetch }: { pathname: string; prefetch: boolean }) => (
  <LayoutGroup id="desktop-nav">
    <nav aria-label="App" className="border-line bg-surface hidden items-center gap-1 rounded-panel border p-1 lg:flex">
      {[...NAV, { href: "/settings", label: "Settings", icon: Settings }].map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={prefetch}
            aria-current={active ? "page" : undefined}
            className={`font-display relative rounded-[0.25rem] px-4 py-2 text-[0.75rem] tracking-[0.12em] uppercase transition-colors ${active ? "text-on-accent" : "text-ink-muted hover:text-ink"}`}
          >
            {active && <motion.span layoutId="nav-pill" className="bg-accent absolute inset-0 rounded-[0.25rem]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  </LayoutGroup>
);

/**
 * Phone tab bar. Adapted from 21st.dev "Bottom Nav Bar"
 * (https://21st.dev/@arunachalam/components/bottom-nav-bar): pill bar, the
 * active tab grows its label with a spring.
 */
const BottomNav = ({ pathname, prefetch }: { pathname: string; prefetch: boolean }) => (
  <motion.nav
    aria-label="App"
    initial={{ y: 24, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    transition={{ type: "spring", stiffness: 300, damping: 26 }}
    className="border-line-strong bg-page-raised/90 fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-full border p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-[20px] lg:hidden"
  >
    {NAV.map((item) => {
      const active = isActive(pathname, item.href);
      const Icon = item.icon;
      return (
        <Link
          key={item.href}
          href={item.href}
          prefetch={prefetch}
          aria-label={item.label}
          aria-current={active ? "page" : undefined}
          className={`relative flex h-11 min-w-11 items-center justify-center rounded-full px-3 transition-colors ${active ? "text-on-accent" : "text-ink-muted active:bg-surface-hover"}`}
        >
          {active && <motion.span layoutId="tab-pill" className="bg-accent absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
          <Icon className="relative size-[1.2rem]" strokeWidth={2} aria-hidden />
          <motion.span
            initial={false}
            animate={{ width: active ? "auto" : 0, opacity: active ? 1 : 0, marginLeft: active ? 8 : 0 }}
            transition={{ width: { type: "spring", stiffness: 350, damping: 32 }, opacity: { duration: 0.18 } }}
            className="font-display relative overflow-hidden text-[0.6875rem] tracking-[0.1em] whitespace-nowrap uppercase"
          >
            {item.label}
          </motion.span>
        </Link>
      );
    })}
  </motion.nav>
);

export const AppShell = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const { ready } = useWalletGate();
  const unlocked = useSession((s) => Boolean(s.master));
  const lock = useSession((s) => s.lock);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-line bg-page/75 sticky top-0 z-40 border-b backdrop-blur-[1.25rem]">
        <div className="mx-auto flex h-16 max-w-[80rem] items-center gap-6 px-6 max-sm:gap-3 max-sm:px-4">
          <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="Qora app home">
            <span className="bg-accent grid size-8 place-items-center rounded-panel">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/logo-glyph.svg" alt="" className="size-5" />
            </span>
            <span className="font-display text-ink text-[1rem] tracking-[0.08em] uppercase max-[380px]:hidden">Qora</span>
          </Link>

          <DesktopNav pathname={pathname} prefetch={ready} />

          <div className="ml-auto flex items-center gap-2">
            {ready && <ModeBadge />}
            {ready && unlocked && (
              <button
                type="button"
                onClick={lock}
                title="Forget the unlocked keys"
                aria-label="Lock keys"
                className="text-ink-muted hover:text-ink hover:bg-surface-hover grid size-11 place-items-center rounded-panel transition-colors"
              >
                <Lock className="size-4" />
              </button>
            )}
            <Link
              href="/settings"
              prefetch={ready}
              aria-label="Settings"
              aria-current={pathname.startsWith("/settings") ? "page" : undefined}
              className={`grid size-11 place-items-center rounded-panel transition-colors lg:hidden ${pathname.startsWith("/settings") ? "bg-surface-strong text-accent" : "text-ink-muted hover:text-ink"}`}
            >
              <Settings className="size-[1.15rem]" />
            </Link>
            <ConnectButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[80rem] flex-1 px-6 pt-10 pb-24 max-lg:pb-32 max-sm:px-4 max-sm:pt-6">
        {ready ? children : pathname === "/" ? <Welcome /> : <ConnectWall />}
      </main>

      <footer className="border-line border-t max-lg:pb-24">
        <div className="text-ink-quiet mx-auto flex max-w-[80rem] flex-wrap items-center justify-between gap-3 px-6 py-6 text-[0.8125rem] max-sm:px-4">
          <span>Qora · draft software, unaudited. Use only what you can afford to lose.</span>
          <span className="flex flex-wrap gap-5">
            <Link href="/claim" prefetch={ready} className="hover:text-ink">Claim a ColdNote</Link>
            <Link href="/recover" prefetch={ready} className="hover:text-ink">Recovery</Link>
            <a href={`${SITE_URL}/docs/using-the-app`} className="hover:text-ink">Guide</a>
            <a href={`${SITE_URL}/docs/security`} className="hover:text-ink">Security</a>
          </span>
        </div>
      </footer>

      <BottomNav pathname={pathname} prefetch={ready} />
    </div>
  );
};
