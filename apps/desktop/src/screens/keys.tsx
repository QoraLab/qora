import { KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { CountUp } from "@/components/ui/animated-number";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Button, Panel, Segmented } from "@/components/ui/primitives";
import { cn, EASE } from "@/lib/util";
import { useApp } from "@/store/app";

const N = 1024;
const COLS = 32;

/** A believable leaf hash for the hover card (display only). */
const fakeHash = (gen: number, leaf: number) => {
  let x = (Math.imul(gen + 1, 0x9e3779b1) ^ Math.imul(leaf + 1, 0x85ebca6b)) >>> 0;
  let out = "0x";
  for (let i = 0; i < 16; i++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    out += ((x >>> 16) & 15).toString(16);
  }
  return `${out}…`;
};

/**
 * All 1,024 one-time keys of the current tree as a 32 × 32 map. Spent keys
 * dim, the next key pulses, hover shows the leaf. Re-keying rebuilds the map.
 */
export const Keys = () => {
  const { usedKeys, usedVoucherKeys, generation, rekey } = useApp();
  const [tree, setTree] = useState<"ops" | "vouchers">("ops");
  const [hover, setHover] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [building, setBuilding] = useState(0);
  const used = tree === "ops" ? usedKeys : usedVoucherKeys;
  const cells = useMemo(() => Array.from({ length: N }, (_, i) => i), []);

  const startRekey = () => {
    setConfirm(false);
    setBuilding(0.0001);
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 2200);
      setBuilding(p);
      if (p < 1) requestAnimationFrame(tick);
      else {
        rekey();
        setBuilding(0);
        toast.success("Re-keyed", { description: `Tree ${generation + 1} is live with 1,024 fresh keys · preview` });
      }
    };
    requestAnimationFrame(tick);
  };

  return (
    <>
      <PageHeader
        eyebrow="One-time keys"
        title="1,024 keys, each used once"
        lead="Every outbound action burns the next WOTS+ key. The vault stores only the Merkle root of this tree."
        action={<Button variant="ghost" onClick={() => setConfirm(true)} disabled={building > 0}><RefreshCw className="size-4" />Re-key</Button>}
      />

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-span-8 max-[1100px]:col-span-12" title={`Tree ${tree === "ops" ? generation : `voucher · ${generation}`}`} action={<Segmented label="Tree" value={tree} onChange={setTree} options={[{ value: "ops", label: "Operations" }, { value: "vouchers", label: "ColdNotes" }]} />}>
          <div className="relative">
            <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }} onMouseLeave={() => setHover(null)}>
              {cells.map((i) => {
                const spent = i < used;
                const next = i === used;
                const built = building > 0 && i / N < building;
                return (
                  <motion.button
                    key={`${tree}-${generation}-${i}`}
                    type="button"
                    aria-label={`Key ${i}${spent ? ", spent" : next ? ", next" : ""}`}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: (Math.floor(i / COLS) + (i % COLS)) * 0.008, duration: 0.25, ease: EASE }}
                    className={cn(
                      "relative aspect-square rounded-[2px] outline-none transition-colors focus-visible:ring-1 focus-visible:ring-accent",
                      built ? "bg-info/70" : spent ? "bg-white/[0.06]" : next ? "bg-accent" : "bg-accent/25 hover:bg-accent/60",
                      hover === i && "ring-accent ring-1",
                    )}
                  >
                    {next && !built && <motion.span className="bg-accent absolute inset-0 rounded-[2px]" animate={{ scale: [1, 2.4], opacity: [0.7, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />}
                  </motion.button>
                );
              })}
            </div>
            <AnimatePresence>
              {building > 0 && (
                <motion.div className="bg-page/60 absolute inset-0 grid place-items-center rounded-panel backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="text-center">
                    <p className="font-display text-ink text-[0.875rem] tracking-[0.1em] uppercase">Building tree {generation + 1}</p>
                    <p className="text-ink-muted mt-1 font-mono text-[0.8125rem]">{Math.round(building * N * 2).toLocaleString("en-US")} / 2,048 keys</p>
                    <div className="bg-line mx-auto mt-3 h-1 w-48 overflow-hidden rounded-full">
                      <div className="bg-info h-full rounded-full" style={{ width: `${building * 100}%` }} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="text-ink-quiet mt-4 flex flex-wrap gap-5 text-[0.75rem]">
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-[2px] bg-white/[0.06]" />Spent</span>
            <span className="flex items-center gap-2"><span className="bg-accent size-2.5 rounded-[2px]" />Next</span>
            <span className="flex items-center gap-2"><span className="bg-accent/25 size-2.5 rounded-[2px]" />Unused</span>
          </div>
        </Panel>

        <div className="col-span-4 grid content-start gap-3 max-[1100px]:col-span-12 max-[1100px]:grid-cols-2">
          <Panel title="Leaf">
            <AnimatePresence mode="wait">
              <motion.div key={hover ?? "none"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                {hover === null ? (
                  <p className="text-ink-quiet text-[0.875rem]">Hover a key to inspect it.</p>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="bg-accent/15 text-accent grid size-10 place-items-center rounded-[0.6rem]"><KeyRound className="size-5" /></span>
                      <div>
                        <p className="font-display text-ink text-[1.25rem]">#{hover}</p>
                        <Badge tone={hover < used ? "muted" : hover === used ? "accent" : "info"}>{hover < used ? "Spent" : hover === used ? "Next" : "Unused"}</Badge>
                      </div>
                    </div>
                    <dl className="mt-4 space-y-2 text-[0.8125rem]">
                      <div className="flex justify-between"><dt className="text-ink-quiet">Leaf hash</dt><dd className="text-ink font-mono">{fakeHash(generation, hover)}</dd></div>
                      <div className="flex justify-between"><dt className="text-ink-quiet">Chains</dt><dd className="text-ink font-mono">67 × 15 steps</dd></div>
                      <div className="flex justify-between"><dt className="text-ink-quiet">Auth path</dt><dd className="text-ink font-mono">10 nodes</dd></div>
                      <div className="flex justify-between"><dt className="text-ink-quiet">Signature</dt><dd className="text-ink font-mono">2,464 B</dd></div>
                    </dl>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </Panel>
          <Panel title="Reserve">
            <p className="text-ink font-display text-[2rem] leading-none"><CountUp value={N - used} /></p>
            <p className="text-ink-muted mt-1 text-[0.8125rem]">keys left in this tree</p>
            <p className="text-ink-quiet mt-4 text-[0.8125rem] leading-[1.5]">Re-key when about 900 are used. It builds a fresh tree from the same 24 words and authorizes it with your next key.</p>
          </Panel>
          <Panel title="Why hash-based">
            <div className="flex gap-3">
              <ShieldCheck className="text-accent mt-0.5 size-4 shrink-0" />
              <p className="text-ink-muted text-[0.8125rem] leading-[1.55]">These signatures use only keccak256. Quantum computers are not known to break hash functions the way they break ECDSA wallet keys.</p>
            </div>
          </Panel>
        </div>
      </div>

      <Modal open={confirm} onOpenChange={setConfirm} title="Re-key the vault" description={`Builds tree ${generation + 1} (2,048 keys) on this computer, then signs the switch with key #${usedKeys}. Old keys stop working.`}>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={startRekey}><RefreshCw className="size-4" />Build and switch</Button>
          <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
        </div>
      </Modal>
    </>
  );
};
