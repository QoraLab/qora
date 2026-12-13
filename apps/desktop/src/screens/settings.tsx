import { Info } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Button, Field, Panel, Segmented, Switch } from "@/components/ui/primitives";
import { client } from "@/lib/chain";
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
  const { settings, setSetting, recovery, inactivityDays, session, forget } = useApp();
  const [tab, setTab] = useState<Tab>("security");
  const [rpc, setRpc] = useState(settings.rpc);
  const [words, setWords] = useState(false);
  const [removeArmed, setRemoveArmed] = useState(false);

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
              <Row title="Recovery address" detail={`Receives everything after ${inactivityDays} days of inactivity. Changing it uses one key.`}>
                <span className="text-ink font-mono text-[0.875rem]">{short(recovery)}</span>
              </Row>
              <Row title="Back up the 24 words" detail="Write them down or store them offline. They rebuild the one-time keys on any computer.">
                <Button variant="ghost" size="sm" onClick={() => { if (session) setWords(true); else toast.error("Unlock the vault first"); }}>Show 24 words</Button>
              </Row>
              <Row title="Remove keys from this computer" detail="Deletes the encrypted keystore here. The vault is untouched; the 24 words restore it.">
                <Button variant="danger" size="sm" onClick={async () => { if (!removeArmed) { setRemoveArmed(true); toast("Click again to remove the keys"); return; } setRemoveArmed(false); await forget(); }}>
                  {removeArmed ? "Confirm remove" : "Remove"}
                </Button>
              </Row>
            </Panel>
          </>
        )}

        {tab === "network" && (
          <Panel title="BNB Chain">
            <Row title="Network" detail="BNB Smart Chain mainnet. Contracts are unaudited.">
              <Badge tone="info" dot>BNB Chain</Badge>
            </Row>
            <div className="pt-4">
              <Field label="RPC endpoint" value={rpc} onChange={(e) => setRpc(e.target.value)} hint="Use your own node for privacy" />
              <div className="mt-3 flex gap-2">
                <Button size="sm" disabled={rpc === settings.rpc} onClick={() => { setSetting("rpc", rpc); toast.success("RPC saved"); }}>Save</Button>
                <Button size="sm" variant="ghost" onClick={async () => { const t0 = performance.now(); try { await client.getBlockNumber(); toast.success("RPC reachable", { description: `${Math.round(performance.now() - t0)} ms` }); } catch { toast.error("RPC did not answer"); } }}>Test</Button>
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
                <p className="text-ink-quiet font-mono text-[0.75rem]">v0.1.2 · {inTauri() ? "Tauri" : "browser"} · {platform()}</p>
              </div>
            </div>
            <p className={cn("text-ink-muted mt-5 flex gap-2 text-[0.875rem] leading-[1.55]")}>
              <Info className="text-info mt-0.5 size-4 shrink-0" />
              Balances, key reserve and recovery are read from your vault contract on BNB Chain. Keys stay on this computer. Draft software, unaudited. Open source under the MIT license.
            </p>
          </Panel>
        )}
      </motion.div>

      <Modal open={words} onOpenChange={setWords} title="Your 24 words" description="Anyone with these words can rebuild the vault keys. Write them down offline; never paste them into a website or chat.">
        <div className="px-5 pb-5">
          <ol className="grid grid-cols-4 gap-2 max-sm:grid-cols-3">
            {session?.secret.mnemonic.split(" ").map((word, i) => (
              <li key={`${word}-${i}`} className="border-line bg-code rounded-panel flex items-center gap-2 border px-2 py-1.5 text-[0.8125rem]">
                <span className="text-ink-quiet font-mono text-[0.6875rem]">{i + 1}</span>
                <span className="text-ink font-mono">{word}</span>
              </li>
            ))}
          </ol>
          <p className="text-danger mt-4 text-[0.8125rem] leading-[1.5]">If you lose both the words and this computer, the vault can only be recovered by the recovery address after 180 days.</p>
        </div>
      </Modal>
    </>
  );
};
