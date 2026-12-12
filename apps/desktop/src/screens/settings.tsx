import { Info } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/ui/page-header";
import { Badge, Button, Field, Panel, Segmented, Switch } from "@/components/ui/primitives";
import { VAULT } from "@/data/mock";
import { inTauri, modKey, platform } from "@/lib/tauri";
import { cn, short } from "@/lib/util";
import { useApp } from "@/store/app";

const Row = ({ title, detail, children }: { title: string; detail?: string; children: ReactNode }) => (
  <div className="border-line flex items-center gap-6 border-b py-4 last:border-0 last:pb-0 first:pt-0">
    <div className="flex-1">
      <p className="text-ink text-[0.9375rem]">{title}</p>
      {detail && <p className="text-ink-quiet mt-0.5 text-[0.8125rem] leading-[1.5]">{detail}</p>}
    </div>
    {children}
  </div>
);

type Tab = "security" | "network" | "appearance" | "about";

export const SettingsScreen = () => {
  const { settings, setSetting } = useApp();
  const [tab, setTab] = useState<Tab>("security");
  const [rpc, setRpc] = useState(settings.rpc);

  return (
    <>
      <PageHeader eyebrow="Settings" title="Make it yours" lead="Everything here is stored on this computer." action={<Segmented label="Section" value={tab} onChange={setTab} options={[{ value: "security", label: "Security" }, { value: "network", label: "Network" }, { value: "appearance", label: "Appearance" }, { value: "about", label: "About" }]} />} />

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="grid max-w-[52rem] gap-3">
        {tab === "security" && (
          <>
            <Panel title="Unlocking">
              <Row title="Auto-lock" detail="Forget the decrypted keys after this much inactivity.">
                <Segmented label="Auto-lock" value={String(settings.autoLockMinutes)} onChange={(v) => setSetting("autoLockMinutes", Number(v))} options={[{ value: "1", label: "1 min" }, { value: "5", label: "5 min" }, { value: "15", label: "15 min" }, { value: "0", label: "Never" }]} />
              </Row>
              <Row title="Passphrase for every send" detail="Ask again before signing an outbound transfer.">
                <Switch label="Passphrase for every send" checked={settings.requirePassphraseOnSend} onChange={(v) => setSetting("requirePassphraseOnSend", v)} />
              </Row>
              <Row title={platform() === "mac" ? "Touch ID" : "Windows Hello"} detail="Keep the keystore key in the OS keychain and unlock with your face or fingerprint.">
                <Switch label="Biometric unlock" checked={settings.windowsHello} onChange={(v) => setSetting("windowsHello", v)} />
              </Row>
              <Row title="Start offline" detail="Open in air-gap mode; go online only when you submit.">
                <Switch label="Start offline" checked={settings.offlineByDefault} onChange={(v) => setSetting("offlineByDefault", v)} />
              </Row>
            </Panel>
            <Panel title="Backup and recovery">
              <Row title="Recovery address" detail={`Receives everything after ${VAULT.inactivityDays} days of inactivity. Changing it uses one key.`}>
                <span className="text-ink font-mono text-[0.875rem]">{short(VAULT.recovery)}</span>
              </Row>
              <Row title="Verify your 24 words" detail="Type four random words from your paper copy to make sure it still matches.">
                <Button variant="ghost" size="sm" onClick={() => toast("Backup check", { description: "Preview: the word check opens here." })}>Start check</Button>
              </Row>
              <Row title="Remove keys from this computer" detail="Deletes the encrypted keystore here. The vault is untouched; import the words again any time.">
                <Button variant="danger" size="sm" onClick={() => toast.error("Not in preview", { description: "Removal is disabled in the interface preview." })}>Remove</Button>
              </Row>
            </Panel>
          </>
        )}

        {tab === "network" && (
          <Panel title="BNB Chain">
            <Row title="Network" detail="Testnet until the audited contracts are live on mainnet.">
              <Badge tone="info" dot>{VAULT.network}</Badge>
            </Row>
            <div className="pt-4">
              <Field label="RPC endpoint" value={rpc} onChange={(e) => setRpc(e.target.value)} hint="Use your own node for privacy" />
              <div className="mt-3 flex gap-2">
                <Button size="sm" disabled={rpc === settings.rpc} onClick={() => { setSetting("rpc", rpc); toast.success("RPC saved"); }}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => toast.success("RPC reachable", { description: "Preview: latency 84 ms" })}>Test</Button>
              </div>
            </div>
          </Panel>
        )}

        {tab === "appearance" && (
          <Panel title="Display">
            <Row title="Reduce motion" detail="Turn off transitions and animated numbers.">
              <Switch label="Reduce motion" checked={settings.reduceMotion} onChange={(v) => setSetting("reduceMotion", v)} />
            </Row>
            <Row title="Hide balances" detail="Show dots instead of amounts, for screen sharing.">
              <Switch label="Hide balances" checked={settings.hideBalances} onChange={(v) => setSetting("hideBalances", v)} />
            </Row>
            <Row title="Keyboard shortcuts" detail="Open anything from the command palette.">
              <div className="text-ink-muted grid grid-cols-2 gap-x-6 gap-y-1 text-[0.8125rem]">
                {[["Palette", "K"], ["Lock", "L"], ["Sidebar", "B"], ["Settings", ","]].map(([k, v]) => (
                  <span key={k} className="flex justify-between gap-4"><span>{k}</span><span className="text-ink font-mono">{modKey()}+{v}</span></span>
                ))}
              </div>
            </Row>
          </Panel>
        )}

        {tab === "about" && (
          <Panel title="Qora desktop">
            <div className="flex items-center gap-4">
              <span className="bg-accent grid size-14 place-items-center rounded-[1rem]"><img src="/logo-glyph.svg" alt="" className="size-8" /></span>
              <div>
                <p className="font-display text-ink text-[1.125rem] tracking-[0.1em] uppercase">Qora</p>
                <p className="text-ink-quiet font-mono text-[0.75rem]">v0.1.0 · {inTauri() ? "Tauri" : "browser preview"} · {platform()}</p>
              </div>
            </div>
            <p className={cn("text-ink-muted mt-5 flex gap-2 text-[0.875rem] leading-[1.55]")}>
              <Info className="text-info mt-0.5 size-4 shrink-0" />
              Interface preview. Balances, keys and history shown here are sample data; the app is not yet connected to contracts. Open source under the MIT license.
            </p>
          </Panel>
        )}
      </motion.div>
    </>
  );
};
