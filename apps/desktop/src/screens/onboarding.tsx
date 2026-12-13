import { Check, Copy, KeyRound, ShieldCheck, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

import { Badge, Button, Field } from "@/components/ui/primitives";
import { bnbBalance } from "@/lib/chain";
import { short, SPRING } from "@/lib/util";
import { useApp } from "@/store/app";

const validAddress = (value: string) => /^0x[0-9a-fA-F]{40}$/.test(value.trim());

/**
 * First run: create the local owner key and the vault mnemonic, then deploy the
 * vault once the owner address holds BNB for gas. The passphrase never leaves
 * this computer; the sealed keystore goes to the OS keychain.
 */
export const Onboarding = () => {
  const { session, account, busy, error, prepare, deploy } = useApp();
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [recovery, setRecovery] = useState("");
  const [balance, setBalance] = useState<bigint>();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!account) return;
    let alive = true;
    const tick = async () => {
      try {
        const value = await bnbBalance(account as `0x${string}`);
        if (alive) setBalance(value);
      } catch {
        // RPC hiccup: keep the last value.
      }
    };
    void tick();
    const timer = window.setInterval(tick, 8_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [account]);

  const passOk = pass.length >= 8 && pass === confirm;
  const canDeploy = validAddress(recovery) && (balance ?? 0n) > 0n;

  const copy = async () => {
    if (!account) return;
    await navigator.clipboard.writeText(account);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <motion.div className="relative flex h-full flex-col items-center justify-center overflow-y-auto px-8 py-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(34rem_22rem_at_50%_105%,rgba(187,252,158,0.07),transparent_70%)]" />

      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="border-line-strong bg-page-raised/70 relative w-full max-w-[30rem] rounded-[1.25rem] border p-8 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-[24px]">
        <div className="flex items-center justify-between">
          <span className="bg-accent/15 text-accent grid size-11 place-items-center rounded-[0.85rem]">
            {session ? <Wallet className="size-5" /> : <KeyRound className="size-5" />}
          </span>
          <Badge tone="accent" dot>{session ? "Step 2 of 2" : "Step 1 of 2"}</Badge>
        </div>

        <h1 className="font-display text-ink mt-5 text-[1.5rem] leading-[1.1] tracking-[0.04em] uppercase">{session ? "Fund and deploy" : "Create your vault"}</h1>
        <p className="text-ink-muted mt-2 text-[0.875rem] leading-[1.6]">
          {session
            ? "Send a little BNB to the owner address below for gas, set a recovery address, then deploy. The vault gets 1,024 one-time keys."
            : "Choose a passphrase. It seals the owner key and 24 words in this computer's keychain; nothing is sent anywhere."}
        </p>

        {!session ? (
          <div className="mt-6 space-y-4">
            <Field label="Passphrase" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" />
            <Field label="Confirm passphrase" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={confirm && pass !== confirm ? "The passphrases do not match" : undefined} autoComplete="new-password" />
            <Button size="lg" className="w-full" disabled={!passOk || busy} onClick={() => void prepare(pass)}>
              <KeyRound className="size-4" /> {busy ? "Generating 1,024 keys…" : "Create keys"}
            </Button>
            <p className="text-ink-quiet text-center text-[0.75rem] leading-[1.5]">Lose the passphrase and the keys are gone. Back up the 24 words after deployment.</p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="border-line bg-code rounded-panel border p-4">
              <p className="text-ink-quiet text-[0.6875rem] tracking-[0.12em] uppercase">Owner address</p>
              <div className="mt-1.5 flex items-center gap-2">
                <p className="text-ink flex-1 font-mono text-[0.9375rem] break-all">{account}</p>
                <button type="button" onClick={() => void copy()} className="text-ink-muted hover:text-ink" aria-label="Copy owner address">
                  {copied ? <Check className="text-accent size-4" /> : <Copy className="size-4" />}
                </button>
              </div>
              <p className="text-ink-muted mt-2 text-[0.8125rem]">
                Balance: <span className="text-ink font-mono">{balance === undefined ? "checking…" : `${Number(balance) / 1e18} BNB`}</span>
              </p>
            </div>
            <Field label="Recovery address" placeholder="0x…" value={recovery} onChange={(e) => setRecovery(e.target.value)} error={recovery && !validAddress(recovery) ? "Not a valid address" : undefined} hint="Receives everything after 180 days of inactivity." />
            <Button size="lg" className="w-full" disabled={!canDeploy || busy} onClick={() => void deploy(recovery)}>
              <ShieldCheck className="size-4" /> {busy ? "Deploying vault…" : canDeploy ? "Deploy vault" : "Waiting for BNB"}
            </Button>
            <p className="text-ink-quiet text-center text-[0.75rem] leading-[1.5]">Vault <span className="font-mono">{short(session.account.address)}</span> · BNB Chain mainnet</p>
          </div>
        )}

        {error && <p className="text-danger mt-4 text-[0.8125rem] leading-[1.5]">{error}</p>}
      </motion.div>
    </motion.div>
  );
};
