"use client";

import { Action } from "@qora/sdk";
import { QRCodeSVG } from "qrcode.react";
import { motion } from "motion/react";
import { useState } from "react";
import { pad, toHex as viemHex, type Address, type Hex } from "viem";

import { ColdNoteFacts } from "@/components/app/coldnote-facts";
import { PageHeader } from "@/components/app/page-header";
import { ReviewCard } from "@/components/app/review-card";
import { TokenSelect } from "@/components/app/token-select";
import { UnlockPanel } from "@/components/app/unlock-panel";
import { VaultGate } from "@/components/app/vault-gate";
import { VoucherClaim } from "@/components/app/voucher-claim";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy";
import { Input } from "@/components/ui/field";
import { Pills } from "@/components/ui/pills";
import { Tile } from "@/components/ui/tile";
import { useVault } from "@/hooks/use-vault";
import { useVaultActions, type PreparedAction } from "@/hooks/use-vault-actions";
import { formatAmount, isAddress, parseAmount, shortAddress } from "@/lib/format";
import { SPRING } from "@/lib/motion";
import { encodeVoucher } from "@/lib/voucher-codec";

type Tab = "create" | "claim";
const DAY = 86_400;

export default function VouchersPage() {
  const state = useVault();
  const actions = useVaultActions(state);
  const [tab, setTab] = useState<Tab>("create");

  return (
    <>
      <PageHeader
        eyebrow="Offline payments"
        title="ColdNotes"
        lead="Quantum-resistant payments you sign without internet. Set aside a budget, sign a ColdNote offline, and hand it over as a QR code."
        action={<Pills label="Mode" value={tab} onChange={setTab} options={[{ value: "create", label: "Create" }, { value: "claim", label: "Claim" }]} />}
      />
      <ColdNoteFacts />
      {tab === "create" ? (
        <VaultGate state={state}>
          <CreateVouchers state={state} actions={actions} />
        </VaultGate>
      ) : (
        <VoucherClaim state={state} />
      )}
    </>
  );
}

type Props = { state: ReturnType<typeof useVault>; actions: ReturnType<typeof useVaultActions> };

const CreateVouchers = ({ state, actions }: Props) => {
  const [fundToken, setFundToken] = useState<string>();
  const [fundInput, setFundInput] = useState("");
  const [prepared, setPrepared] = useState<PreparedAction>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const [vToken, setVToken] = useState<string>();
  const [vInput, setVInput] = useState("");
  const [vTo, setVTo] = useState("");
  const [vDays, setVDays] = useState("30");
  const [voucher, setVoucher] = useState<string>();

  const fundSel = state.balances.find((b) => b.token.address === fundToken);
  const fundAmount = fundSel ? parseAmount(fundInput, fundSel.token.decimals) : undefined;
  const vSel = state.balances.find((b) => b.token.address === vToken);
  const vAmount = vSel ? parseAmount(vInput, vSel.token.decimals) : undefined;
  const days = Number(vDays);

  if (!actions.master && state.owner && state.profile) return <UnlockPanel owner={state.owner} profile={state.profile} />;

  const fund = async () => {
    setMessage(undefined);
    try {
      if (!fundSel || !fundAmount) return;
      const expiry = BigInt(Math.floor(Date.now() / 1000) + 365 * DAY);
      setPrepared(await actions.prepare({ action: Action.FundVouchers, token: fundSel.token.address, amount: fundAmount, extra: pad(viemHex(expiry), { size: 32 }) as Hex }));
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not sign" });
    }
  };

  const confirmFund = async () => {
    if (!prepared || !fundSel) return;
    setBusy(true);
    try {
      await actions.execute(prepared, { symbol: fundSel.token.symbol, decimals: fundSel.token.decimals });
      setMessage({ ok: true, text: "ColdNote budget funded." });
      setPrepared(undefined);
      setFundInput("");
      state.refetch();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message.split("\n")[0] : "Transaction failed" });
    } finally {
      setBusy(false);
    }
  };

  const sign = () => {
    setMessage(undefined);
    try {
      if (!vSel || !vAmount || !isAddress(vTo)) return;
      const signed = actions.signVoucher(vSel.token.address, vTo.trim() as Address, vAmount, Math.floor(Date.now() / 1000) + days * DAY);
      setVoucher(encodeVoucher(signed));
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not sign" });
    }
  };

  return (
    <div className="grid max-w-[64rem] gap-3 md:grid-cols-2">
      <Tile title="1 · ColdNote budget">
        <ul className="divide-line mb-5 divide-y">
          {state.balances.map(({ token, budget }) => (
            <li key={token.address} className="flex justify-between py-2 text-[0.875rem]">
              <span className="text-ink-soft">{token.symbol}</span>
              <span className="text-ink font-mono tabular-nums">{formatAmount(budget, token.decimals)}</span>
            </li>
          ))}
        </ul>
        {prepared && fundSel ? (
          <ReviewCard
            prepared={prepared}
            simulated={state.mode === "demo"}
            busy={busy}
            onCancel={() => setPrepared(undefined)}
            onConfirm={confirmFund}
            sentence={<>move <span className="text-ink font-mono">{formatAmount(prepared.amount!, fundSel.token.decimals)} {fundSel.token.symbol}</span> into the ColdNote budget.</>}
          />
        ) : (
          <div className="space-y-4">
            <TokenSelect balances={state.balances} value={fundToken} onChange={setFundToken} />
            <Input label="Amount" inputMode="decimal" placeholder="0.0" value={fundInput} onChange={(e) => setFundInput(e.target.value)} error={fundInput && !fundAmount ? "Enter a positive amount" : fundSel && fundAmount && fundAmount > fundSel.amount ? "More than the vault holds" : undefined} />
            <Button className="w-full" onClick={fund} disabled={!fundAmount || (fundSel ? fundAmount > fundSel.amount : true)}>
              Fund with key #{state.nextLeaf}
            </Button>
          </div>
        )}
      </Tile>

      <Tile title="2 · Sign a ColdNote" action={<Badge tone="info">Works offline</Badge>}>
        {voucher ? (
          <div className="flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.85, rotate: -2, filter: "blur(8px)" }}
              animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
              transition={SPRING}
              className="w-full max-w-[18rem] rounded-panel bg-white p-3"
            >
              <QRCodeSVG value={voucher} size={280} level="L" className="h-auto w-full" />
            </motion.div>
            <p className="text-ink-muted mt-4 text-center text-[0.8125rem]">
              {vSel && vAmount ? `${formatAmount(vAmount, vSel.token.decimals)} ${vSel.token.symbol} to ${shortAddress(vTo)}` : ""} · expires in {days} days
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2">
              <CopyButton value={voucher} label="Copy ColdNote" />
              <CopyButton value={`${typeof window === "undefined" ? "" : window.location.origin}/claim#${encodeURIComponent(voucher)}`} label="Copy claim link" />
              <button type="button" onClick={() => setVoucher(undefined)} className="font-display text-ink-muted hover:text-accent text-[0.6875rem] tracking-[0.12em] uppercase">
                New ColdNote
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <TokenSelect balances={state.balances} value={vToken} onChange={setVToken} show="budget" />
            <Input label="Amount" inputMode="decimal" placeholder="0.0" value={vInput} onChange={(e) => setVInput(e.target.value)} error={vSel && vAmount && vAmount > vSel.budget ? "More than the ColdNote budget" : undefined} />
            <Input label="Recipient" placeholder="0x…" value={vTo} onChange={(e) => setVTo(e.target.value)} error={vTo && !isAddress(vTo) ? "Not a valid address" : undefined} />
            <Input label="Valid for (days)" inputMode="numeric" value={vDays} onChange={(e) => setVDays(e.target.value.replace(/\D/g, ""))} />
            <Button className="w-full" onClick={sign} disabled={!vAmount || !isAddress(vTo) || !days || (vSel ? vAmount > vSel.budget : true)}>
              Sign with ColdNote key #{state.profile?.voucherCursor ?? 0}
            </Button>
            <p className="text-ink-quiet text-[0.8125rem]">Sign ColdNotes from one device only, so no ColdNote key is ever used twice.</p>
          </div>
        )}
        {message && <p className={`mt-3 text-[0.875rem] ${message.ok ? "text-accent" : "text-danger"}`}>{message.text}</p>}
      </Tile>
    </div>
  );
};
