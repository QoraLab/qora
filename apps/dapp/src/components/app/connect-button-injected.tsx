"use client";

import { Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "wagmi";

import { pendingConnect } from "@/app/wallet-gate-context";
import { Button } from "@/components/ui/button";
import { SUPPORTED_CHAINS } from "@/config/chains";
import { useMounted } from "@/hooks/use-mounted";
import { shortAddress } from "@/lib/format";

import { AccountModal, WalletModal } from "./wallet-modal";

/** Browser wallets (EIP-6963 or injected), no auth provider involved. */
export const InjectedConnectButton = ({ large = false }: { large?: boolean }) => {
  const mounted = useMounted();
  const { address, isConnected, chainId } = useAccount();
  const [open, setOpen] = useState(false);
  const wasConnected = useRef(isConnected);

  useEffect(() => {
    if (pendingConnect.current) {
      pendingConnect.current = false;
      setOpen(true);
    }
  }, []);

  // Close the picker the moment a wallet connects (its own callbacks die with it on unmount).
  useEffect(() => {
    if (isConnected && !wasConnected.current) setOpen(false);
    wasConnected.current = isConnected;
  }, [isConnected]);

  if (!mounted) return <Button disabled className={large ? "h-12 px-7" : ""}>Connect wallet</Button>;

  const supported = SUPPORTED_CHAINS.some((c) => c.id === chainId);

  return (
    <>
      {isConnected ? (
        <Button variant="ghost" onClick={() => setOpen(true)} className="font-mono tracking-normal! whitespace-nowrap normal-case! max-sm:px-3" aria-label="Wallet and network">
          <span className={`size-2 rounded-full ${supported ? "bg-accent" : "bg-danger"}`} aria-hidden />
          {shortAddress(address)}
        </Button>
      ) : (
        <Button onClick={() => setOpen(true)} className={large ? "h-12 px-7" : "max-sm:px-4"}>
          <Wallet className="size-4" /> Connect<span className="max-sm:hidden"> wallet</span>
        </Button>
      )}
      {isConnected ? <AccountModal open={open} onOpenChange={setOpen} /> : <WalletModal open={open} onOpenChange={setOpen} />}
    </>
  );
};
