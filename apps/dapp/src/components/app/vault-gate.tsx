"use client";

import type { ReactNode } from "react";
import { useSwitchChain } from "wagmi";

import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tile } from "@/components/ui/tile";
import { useMounted } from "@/hooks/use-mounted";
import type { VaultState } from "@/hooks/use-vault";

import { ConnectButton } from "./connect-button";

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <Tile className="mx-auto max-w-[36rem] items-start p-8">
    <h2 className="font-display text-ink text-[1.5rem] leading-[1.15] uppercase">{title}</h2>
    <div className="text-ink-muted mt-3 space-y-4 text-[0.9375rem] leading-[1.6]">{children}</div>
  </Tile>
);

/** Shows children only when there is a vault to act on; otherwise the next step. */
export const VaultGate = ({ state, children }: { state: VaultState; children: ReactNode }) => {
  const mounted = useMounted();
  const { switchChain } = useSwitchChain();
  if (!mounted) return null;

  if (state.mode === "disconnected")
    return (
      <Panel title="Connect a wallet">
        <p>Connect the BSC wallet that will own your vault. It signs transactions; your one-time keys come from a separate 24-word secret.</p>
        <ConnectButton large />
      </Panel>
    );
  if (state.mode === "unsupported")
    return (
      <Panel title="Switch network">
        <p>Qora runs on BNB Smart Chain. Switch to BSC testnet to continue.</p>
        <Button onClick={() => switchChain({ chainId: 97 })}>Switch to BSC testnet</Button>
      </Panel>
    );
  if (!state.profile)
    return (
      <Panel title="No keys on this device">
        <p>Create a 24-word secret and your 1,024 one-time keys, or import an existing secret.</p>
        <ButtonLink href="/onboarding">Set up a vault</ButtonLink>
      </Panel>
    );
  if (!state.exists && state.loading)
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Loading vault">
        {[2, 1, 1, 2, 2].map((span, i) => (
          <Tile key={i} className={span === 2 ? "md:col-span-2" : ""}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-5 h-8 w-2/3" />
            <Skeleton className="mt-3 h-3 w-1/2" />
          </Tile>
        ))}
      </div>
    );
  if (!state.exists)
    return (
      <Panel title="Vault not deployed">
        <p>Your keys are ready on this device, but no vault exists yet for this wallet{state.mode === "demo" ? " in demo mode" : " on this network"}.</p>
        <ButtonLink href="/onboarding?step=deploy">Deploy vault</ButtonLink>
      </Panel>
    );
  return <>{children}</>;
};
