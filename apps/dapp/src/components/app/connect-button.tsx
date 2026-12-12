"use client";

import { usePrivy, useWallets } from "@privy-io/react-auth";
import { ArrowRight, Check, Copy, ExternalLink, KeyRound, LogOut, Mail, QrCode, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useAccount, useConnect, useDisconnect, useSwitchChain, type Connector } from "wagmi";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { PRIVY_APP_ID, SUPPORTED_CHAINS, chainName, explorerFor } from "@/config/chains";
import { SITE_URL } from "@/config/contracts";
import { useMounted } from "@/hooks/use-mounted";
import { shortAddress } from "@/lib/format";
import { fadeUp, stagger } from "@/lib/motion";
import { pendingSignIn, usePrivyGate } from "@/app/privy-gate-context";

const ConnectorIcon = ({ connector }: { connector: Connector }) =>
  connector.icon ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={connector.icon} alt="" className="size-8 rounded-[0.5rem]" />
  ) : (
    <span className="bg-surface-strong text-ink grid size-8 place-items-center rounded-[0.5rem]">
      {connector.type === "walletConnect" ? <QrCode className="size-4" /> : <Wallet className="size-4" />}
    </span>
  );

const row =
  "group text-ink hover:bg-surface-hover focus-visible:bg-surface-hover flex w-full items-center justify-between gap-4 rounded-[0.75rem] px-4 py-3 text-left text-[0.9375rem] outline-none transition-colors";

/** Wallet picker. List and entrance follow 21st.dev "Connect Wallet Modal". */
const WalletModal = ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
  const { connectors, connect, isPending, variables, error } = useConnect();
  // Prefer wallets announced through EIP-6963; the generic injected connector is the fallback.
  const announced = connectors.filter((c) => c.id !== "injected");
  const wallets = announced.length > 0 ? announced : connectors;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Connect a wallet"
      description="This wallet owns your vault and pays gas. Withdrawals also need your one-time keys."
      footer={
        <p className="text-ink-quiet text-center text-[0.75rem] leading-[1.5]">
          By connecting you accept the{" "}
          <a href={`${SITE_URL}/terms-of-use`} className="hover:text-ink underline">Terms</a> and{" "}
          <a href={`${SITE_URL}/privacy-policy`} className="hover:text-ink underline">Privacy policy</a>.
        </p>
      }
    >
      {wallets.length === 0 ? (
        <p className="text-ink-muted px-4 py-6 text-center text-[0.9375rem]">No browser wallet found. Install MetaMask, Rabby, OKX or Binance Wallet, then reload.</p>
      ) : (
        <motion.ul initial="hidden" animate="show" variants={stagger(0.06, 0.05)}>
          {wallets.map((connector) => {
            const pending = isPending && variables?.connector && "uid" in variables.connector && variables.connector.uid === connector.uid;
            return (
              <motion.li key={connector.uid} variants={fadeUp}>
                <button
                  type="button"
                  className={row}
                  disabled={isPending}
                  onClick={() => connect({ connector })}
                >
                  <span className="flex items-center gap-4">
                    <ConnectorIcon connector={connector} />
                    <span>
                      {connector.type === "walletConnect" ? "WalletConnect" : connector.name}
                      {connector.type === "walletConnect" && <span className="text-ink-quiet block text-[0.75rem]">Scan with a phone wallet</span>}
                    </span>
                  </span>
                  {pending ? (
                    <span className="border-accent/30 border-t-accent size-4 animate-spin rounded-full border-2" aria-label="Connecting" />
                  ) : (
                    <ArrowRight className="text-ink-muted size-4 -translate-x-1 opacity-0 transition-[opacity,transform] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
                  )}
                </button>
              </motion.li>
            );
          })}
        </motion.ul>
      )}
      {error && <p className="text-danger px-4 pb-3 text-[0.8125rem]">{error.message.split("\n")[0]}</p>}
    </Modal>
  );
};

const AccountModal = ({
  open,
  onOpenChange,
  identity,
  embedded,
  onExport,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  identity?: string;
  embedded?: boolean;
  onExport?: () => void;
  onSignOut?: () => void;
}) => {
  const { address, chainId, connector } = useAccount();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending } = useSwitchChain();
  const [copied, setCopied] = useState(false);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Wallet" description={`${embedded ? "Qora embedded wallet" : connector?.name ?? "Wallet"} · ${chainName(chainId)}`}>
      <div className="px-4 pt-3 pb-2">
        {identity && (
          <p className="text-ink-muted mb-2 flex items-center gap-2 text-[0.8125rem]">
            <Mail className="size-3.5" /> Signed in as <span className="text-ink">{identity}</span>
          </p>
        )}
        <p className="text-ink font-mono text-[1.25rem] break-all">{shortAddress(address)}</p>
        <div className="mt-3 flex gap-2">
          <Button
            variant="ghost"
            className="h-9 flex-1 px-3 text-[0.6875rem]"
            onClick={async () => {
              if (!address) return;
              await navigator.clipboard.writeText(address);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            }}
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Copy"}
          </Button>
          <a href={`${explorerFor(chainId)}/address/${address}`} target="_blank" rel="noreferrer" className="border-line-strong bg-surface-strong text-ink hover:bg-surface-hover font-display inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-panel border px-3 text-[0.6875rem] tracking-[0.1em] uppercase transition-colors">
            <ExternalLink className="size-3.5" /> BscScan
          </a>
        </div>
      </div>
      <p className="font-display text-ink-quiet px-4 pt-4 pb-1 text-[0.6875rem] tracking-[0.14em] uppercase">Network</p>
      <div role="radiogroup" aria-label="Network">
        {SUPPORTED_CHAINS.map((c) => {
          const active = c.id === chainId;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={active} disabled={isPending} className={row} onClick={() => switchChain({ chainId: c.id })}>
              <span className="flex items-center gap-3">
                <span className={`size-2 rounded-full ${active ? "bg-accent" : "bg-line-strong"}`} />
                {chainName(c.id)}
              </span>
              {active && <Check className="text-accent size-4" />}
            </button>
          );
        })}
      </div>
      <div className="border-line mt-2 border-t pt-2">
        {embedded && onExport && (
          <button type="button" className={row} onClick={onExport}>
            <span className="flex items-center gap-3"><KeyRound className="size-4" /> Export wallet private key</span>
          </button>
        )}
        <button type="button" className={`${row} text-danger`} onClick={() => { if (onSignOut) onSignOut(); else disconnect(); onOpenChange(false); }}>
          <span className="flex items-center gap-3"><LogOut className="size-4" /> {onSignOut ? "Sign out" : "Disconnect"}</span>
        </button>
      </div>
    </Modal>
  );
};

const InjectedConnectButton = ({ large = false }: { large?: boolean }) => {
  const mounted = useMounted();
  const { address, isConnected, chainId } = useAccount();
  const [open, setOpen] = useState(false);
  const wasConnected = useRef(isConnected);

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

/** Privy: one button opens Privy's sign-in (email, Google, passkey or an existing wallet). */
const PrivyConnectButton = ({ large = false }: { large?: boolean }) => {
  const mounted = useMounted();
  const { ready, authenticated, login, logout, user, exportWallet } = usePrivy();
  const { wallets } = useWallets();
  const { address, isConnected, chainId } = useAccount();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready || !mounted || !pendingSignIn.current) return;
    pendingSignIn.current = false;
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

/**
 * Before Privy's chunk arrives the gate renders a plain button; the first
 * click loads the SDK and continues straight into sign-in.
 */
const GatedPrivyConnectButton = ({ large = false }: { large?: boolean }) => {
  const { ready, loading, activate } = usePrivyGate();

  if (ready) return <PrivyConnectButton large={large} />;

  return (
    <Button
      onClick={() => {
        pendingSignIn.current = true;
        activate();
      }}
      disabled={loading}
      aria-busy={loading}
      className={large ? "h-12 px-7" : "max-sm:px-4"}
    >
      <Wallet className="size-4" />
      {loading ? "Preparing sign-in" : <>Connect<span className="max-sm:hidden"> wallet</span></>}
    </Button>
  );
};

export const ConnectButton = PRIVY_APP_ID ? GatedPrivyConnectButton : InjectedConnectButton;
