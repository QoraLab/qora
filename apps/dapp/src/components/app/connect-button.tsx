"use client";

import { Wallet } from "lucide-react";
import dynamic from "next/dynamic";

import { pendingConnect, useWalletGate } from "@/app/wallet-gate-context";
import { Button } from "@/components/ui/button";
import { PRIVY_APP_ID } from "@/config/chains";

const loading = () => <Button disabled><Wallet className="size-4" /> Connect wallet</Button>;

const PrivyConnectButton = dynamic(() => import("./connect-button-privy").then((mod) => mod.PrivyConnectButton), { ssr: false, loading });
const InjectedConnectButton = dynamic(() => import("./connect-button-injected").then((mod) => mod.InjectedConnectButton), { ssr: false, loading });

const ConnectInner = PRIVY_APP_ID ? PrivyConnectButton : InjectedConnectButton;

/**
 * Light entry point: the wallet SDK and its hooks live in an async chunk.
 * The first click loads that chunk and continues straight into a connect.
 */
export const ConnectButton = ({ large = false }: { large?: boolean }) => {
  const { ready, loading: loadingChunk, activate } = useWalletGate();

  if (ready) return <ConnectInner large={large} />;

  return (
    <Button
      onClick={() => {
        pendingConnect.current = true;
        activate();
      }}
      disabled={loadingChunk}
      aria-busy={loadingChunk}
      className={large ? "h-12 px-7" : "max-sm:px-4"}
    >
      <Wallet className="size-4" />
      {loadingChunk ? "Preparing sign-in" : <>Connect<span className="max-sm:hidden"> wallet</span></>}
    </Button>
  );
};
