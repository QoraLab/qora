"use client";

import { qoraVaultAbi } from "@qora/sdk";
import { CircleCheck, CircleX, Clock, ShieldQuestion } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type { Hex } from "viem";
import { useReadContracts, useSwitchChain } from "wagmi";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tile } from "@/components/ui/tile";
import { chainName } from "@/config/chains";
import { TOKENS } from "@/config/tokens";
import type { VaultState } from "@/hooks/use-vault";
import { useVaultActions, verifyVoucher, type SignedVoucher } from "@/hooks/use-vault-actions";
import { formatAmount, shortAddress } from "@/lib/format";
import { SPRING } from "@/lib/motion";
import { decodeVoucher } from "@/lib/voucher-codec";

import { ConnectButton } from "./connect-button";
import { QrInput } from "./qr-input";

type Verdict = "valid" | "invalid" | "expired" | "unknown";

const VERDICT: Record<Verdict, { icon: typeof CircleCheck; tone: "accent" | "danger" | "warn" | "muted"; title: string }> = {
  valid: { icon: CircleCheck, tone: "accent", title: "Signature valid" },
  invalid: { icon: CircleX, tone: "danger", title: "Invalid signature" },
  expired: { icon: Clock, tone: "warn", title: "Expired" },
  unknown: { icon: ShieldQuestion, tone: "muted", title: "Not verified" },
};

/** Reads a voucher (paste, camera or image), checks its WOTS+ signature against the vault's voucher root, and claims it. */
export const VoucherClaim = ({ state, initial = "" }: { state: VaultState; initial?: string }) => {
  const actions = useVaultActions(state);
  const { switchChain } = useSwitchChain();
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string>();

  useEffect(() => {
    if (initial) setText(initial);
  }, [initial]);

  const parsed = useMemo((): { voucher?: SignedVoucher; error?: string } => {
    if (!text.trim()) return {};
    try {
      return { voucher: decodeVoucher(text) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Invalid ColdNote" };
    }
  }, [text]);
  const voucher = parsed.voucher;

  const onChain = useReadContracts({
    contracts: voucher
      ? [
          { address: voucher.vault, abi: qoraVaultAbi, functionName: "voucherRoot", chainId: voucher.chainId as 56 | 97 },
          { address: voucher.vault, abi: qoraVaultAbi, functionName: "voucherPubSeed", chainId: voucher.chainId as 56 | 97 },
        ]
      : [],
    query: { enabled: Boolean(voucher && state.mode === "live") },
  });

  const roots = useMemo((): { root?: Hex; pubSeed?: Hex } => {
    if (!voucher) return {};
    if (state.mode === "demo") {
      const own = state.vault?.toLowerCase() === voucher.vault.toLowerCase() && state.profile?.vouchers?.generation === voucher.generation;
      return own ? { root: state.profile?.vouchers?.root, pubSeed: state.profile?.vouchers?.pubSeed } : {};
    }
    const [r, s] = onChain.data ?? [];
    return { root: r?.result as Hex | undefined, pubSeed: s?.result as Hex | undefined };
  }, [voucher, state, onChain.data]);

  const expired = voucher ? voucher.expiry * 1000 < Date.now() : false;
  const sigOk = voucher && roots.root && roots.pubSeed ? verifyVoucher(voucher, roots.root, roots.pubSeed) : undefined;
  const verdict: Verdict = !voucher ? "unknown" : sigOk === false ? "invalid" : expired ? "expired" : sigOk ? "valid" : "unknown";
  const token = voucher ? [...(TOKENS[voucher.chainId] ?? []), ...state.balances.map((b) => b.token)].find((t) => t.address.toLowerCase() === voucher.token.toLowerCase()) : undefined;
  const wrongChain = Boolean(voucher && state.mode === "live" && voucher.chainId !== state.chainId);
  const amount = voucher ? (token ? `${formatAmount(BigInt(voucher.amount), token.decimals)} ${token.symbol}` : `${voucher.amount} units`) : "";

  const claim = async () => {
    if (!voucher) return;
    setBusy(true);
    try {
      await actions.claimVoucher(voucher, { symbol: token?.symbol ?? "tokens", decimals: token?.decimals ?? 18 });
      setDone(`${amount} sent to ${shortAddress(voucher.recipient)}.`);
      setText("");
    } catch {
      /* the toast already explains it */
    } finally {
      setBusy(false);
    }
  };

  const v = VERDICT[verdict];

  return (
    <div className="grid max-w-[64rem] gap-3 md:grid-cols-2">
      <Tile title="ColdNote">
        <QrInput value={text} onChange={(t) => { setText(t); setDone(undefined); }} />
        {parsed.error && <p className="text-danger mt-3 text-[0.875rem]">{parsed.error}</p>}
      </Tile>

      <Tile title="Details" action={voucher ? <Badge tone={v.tone} dot>{v.title}</Badge> : undefined}>
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING} className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING, delay: 0.1 }} className="bg-accent text-on-accent grid size-16 place-items-center rounded-full">
                <CircleCheck className="size-8" />
              </motion.span>
              <p className="font-display text-ink mt-5 text-[1rem] tracking-[0.06em] uppercase">Claimed</p>
              <p className="text-ink-muted mt-1 text-[0.875rem]">{done}</p>
            </motion.div>
          ) : voucher ? (
            <motion.div key={voucher.leaf + voucher.vault} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col">
              <div className="flex items-center gap-4">
                <motion.span
                  key={verdict}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING}
                  className={`grid size-12 shrink-0 place-items-center rounded-full ${v.tone === "accent" ? "bg-accent/15 text-accent" : v.tone === "danger" ? "bg-danger/15 text-danger" : v.tone === "warn" ? "bg-warn/15 text-warn" : "bg-surface-strong text-ink-muted"}`}
                >
                  <v.icon className="size-6" />
                </motion.span>
                <div>
                  <p className="text-ink font-mono text-[1.5rem] leading-tight">{amount}</p>
                  <p className="text-ink-muted text-[0.8125rem]">to {shortAddress(voucher.recipient)}</p>
                </div>
              </div>
              <dl className="border-line mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 text-[0.875rem]">
                <div><dt className="text-ink-quiet">From vault</dt><dd className="text-ink font-mono">{shortAddress(voucher.vault)}</dd></div>
                <div><dt className="text-ink-quiet">Network</dt><dd className="text-ink">{chainName(voucher.chainId)}</dd></div>
                <div><dt className="text-ink-quiet">Expires</dt><dd className={expired ? "text-danger" : "text-ink"}>{new Date(voucher.expiry * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
                <div><dt className="text-ink-quiet">ColdNote key</dt><dd className="text-ink font-mono">#{voucher.leaf}</dd></div>
              </dl>
              {verdict === "unknown" && state.mode === "demo" && <p className="text-ink-quiet mt-4 text-[0.8125rem]">In demo mode only ColdNotes from this device&apos;s demo vault can be verified.</p>}
              <p className="text-ink-quiet mt-4 text-[0.8125rem] leading-[1.5]">Anyone can submit a ColdNote; the tokens always go to the recipient named in it.</p>
              <div className="mt-auto pt-6">
                {state.mode === "disconnected" ? (
                  <ConnectButton large />
                ) : wrongChain ? (
                  <Button className="w-full" onClick={() => switchChain({ chainId: voucher.chainId as 56 | 97 })}>Switch to {chainName(voucher.chainId)}</Button>
                ) : (
                  <Button className="w-full" onClick={claim} disabled={busy || verdict !== "valid"}>
                    {busy ? "Claiming…" : state.mode === "demo" ? "Claim (simulated)" : "Claim to recipient"}
                  </Button>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <span className="bg-surface-strong text-ink-quiet grid size-12 place-items-center rounded-full">
                <ShieldQuestion className="size-6" />
              </span>
              <p className="text-ink-muted mt-3 max-w-[18rem] text-[0.875rem]">Paste, scan or drop a ColdNote. Its signature is checked here before you pay any gas.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </Tile>
    </div>
  );
};
