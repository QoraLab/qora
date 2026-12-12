"use client";

import { usePrivy, useWallets } from "@privy-io/react-auth";
import { Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";

import { pendingConnect } from "@/app/wallet-gate-context";
import { Button } from "@/components/ui/button";
import { SUPPORTED_CHAINS } from "@/config/chains";
import { useMounted } from "@/hooks/use-mounted";
import { shortAddress } from "@/lib/format";

import { AccountModal } from "./wallet-modal";

/** Privy: one button opens sign-in (email, Google, passkey or an existing wallet). */
export const PrivyConnectButton = ({ large = false }: { large?: boolean }) => {
  const mounted = useMounted();
  const { ready, authenticated, login, logout, user, exportWallet } = usePrivy();
  const { wallets } = useWallets();
  const { address, isConnected, chainId } = useAccount();
  const [open, setOpen] = useState(false);

  // The first click happened before this chunk existed; finish it now that it does.
  useEffect(() => {
    if (!ready || !mounted || !pendingConnect.current) return;
    pendingConnect.current = false;
    if (!authenticated) login();
  }, [ready, mounted, authenticated, login]);

  if (!mounted || !ready) return <Button disabled className={large ? "h-12 px-7" : ""}>Connect wallet</Button>;

  const supported = SUPPORTED_CHAINS.some((c) => c.id === chainId);
  const active = wallets.find((w) => w.address.toLowerCase() === address?.toLowerCase());
  const embedded = active?.walletClientType === "privy";
  const identity = user?.email?.address ?? user?.google?.email ?? undefined;

  if (!authenticated || !isConnected) {
    return (
      <Button onClick={() => login()} className={large ? "h-12 px-7" : "max-sm:px-4"} disabled={authenticated && !isConnected}>
        <Wallet className="size-4" /> {authenticated ? "Preparing wallet" : <>Connect<span className="max-sm:hidden"> wallet</span></>}
      </Button>
    );
  }

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)} className="font-mono tracking-normal! whitespace-nowrap normal-case! max-sm:px-3" aria-label="Wallet and network">
        <span className={`size-2 rounded-full ${supported ? "bg-accent" : "bg-danger"}`} aria-hidden />
        {shortAddress(address)}
      </Button>
      <AccountModal
        open={open}
        onOpenChange={setOpen}
        identity={identity}
        embedded={embedded}
        onExport={() => void exportWallet({ address: address! })}
        onSignOut={() => void logout()}
      />
    </>
  );
};
