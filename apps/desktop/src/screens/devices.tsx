import { Globe, Laptop, ShieldAlert, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";

import { PageHeader } from "@/components/ui/page-header";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { ago } from "@/lib/util";
import { useApp } from "@/store/app";

export const Devices = () => {
  const { devices, forgetDevice } = useApp();
  const signers = devices.filter((d) => d.signsVouchers).length;

  return (
    <>
      <PageHeader eyebrow="Devices" title="Where your keys live" lead="Each device keeps its own encrypted copy of the 24-word secret. Only one should sign ColdNotes, so no ColdNote key is ever used twice." />
      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-span-8 max-[1100px]:col-span-12" title="This vault is unlocked on">
          <ul className="divide-line divide-y">
            <AnimatePresence initial={false}>
              {devices.map((d) => (
                <motion.li key={d.id} layout className="flex items-center gap-4 py-4" exit={{ opacity: 0, x: 20, height: 0, paddingTop: 0, paddingBottom: 0 }}>
                  <span className="bg-surface-strong text-ink grid size-11 place-items-center rounded-[0.75rem]">{d.kind === "desktop" ? <Laptop className="size-5" /> : <Globe className="size-5" />}</span>
                  <div className="flex-1">
                    <p className="text-ink flex items-center gap-2 text-[0.9375rem]">{d.name}{d.current && <Badge tone="accent" dot pulse>Current</Badge>}</p>
                    <p className="text-ink-quiet text-[0.75rem]">{d.current ? "Active now" : `Last seen ${ago(d.lastSeen)}`} · {d.signsVouchers ? "Signs ColdNotes" : "Operations only"}</p>
                  </div>
                  {!d.current && (
                    <Button variant="quiet" size="sm" onClick={() => { forgetDevice(d.id); toast("Device removed from this list", { description: "To revoke it for real, re-key: its copy of the old tree stops working." }); }}>
                      <Trash2 className="size-3.5" />Forget
                    </Button>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </Panel>
        <Panel className="col-span-4 max-[1100px]:col-span-12" title="ColdNote signing">
          <p className="font-display text-ink text-[2rem] leading-none">{signers}</p>
          <p className="text-ink-muted mt-1 text-[0.8125rem]">device{signers === 1 ? "" : "s"} allowed to sign ColdNotes</p>
          {signers > 1 && (
            <p className="text-warn mt-4 flex gap-2 text-[0.8125rem]"><ShieldAlert className="mt-0.5 size-4 shrink-0" />Two devices could sign with the same ColdNote key. Keep one.</p>
          )}
          <p className="text-ink-quiet mt-4 text-[0.8125rem] leading-[1.55]">Operation keys are safe on any number of devices: the vault itself refuses a key that was already used.</p>
        </Panel>
      </div>
    </>
  );
};
