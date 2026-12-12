import { Activity, ArrowDown, ArrowUp, ArrowUpRight, CornerDownLeft, EyeOff, KeyRound, LayoutGrid, Lock, MonitorSmartphone, PanelLeft, Search, Settings, Ticket, Wallet, WifiOff } from "lucide-react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import { Kbd } from "@/components/ui/primitives";
import { modKey } from "@/lib/tauri";
import { cn } from "@/lib/util";
import { useApp, type View } from "@/store/app";

type Cmd = { id: string; group: string; title: string; subtitle?: string; icon: ReactNode; keywords?: string; shortcut?: string; preview?: [string, string][]; run: () => void };

/** Subsequence match; lower score is better. */
const fuzzy = (text: string, q: string): { idx: number[]; score: number } | null => {
  if (!q) return { idx: [], score: 0 };
  const t = text.toLowerCase();
  const s = q.toLowerCase();
  const at = t.indexOf(s);
  if (at >= 0) return { idx: Array.from({ length: s.length }, (_, i) => at + i), score: at * 0.5 };
  const idx: number[] = [];
  let j = 0;
  for (let i = 0; i < t.length && j < s.length; i++) if (t[i] === s[j]) { idx.push(i); j++; }
  return j < s.length ? null : { idx, score: 20 + idx[idx.length - 1] - idx[0] };
};

const Lit = ({ text, idx }: { text: string; idx: number[] }) => {
  const set = new Set(idx);
  return <>{Array.from(text).map((c, i) => (set.has(i) ? <span key={i} className="text-accent decoration-accent font-semibold underline decoration-2 underline-offset-[3px]">{c}</span> : c))}</>;
};

/**
 * ⌘/Ctrl+K palette with fuzzy search, grouped results, underlined matches and
 * a preview pane. Adapted from 21st.dev "Command Palette"
 * (https://21st.dev/@vovalopuh13/components/command-palette), on Qora tokens.
 */
export const CommandPalette = () => {
  const reduce = useReducedMotion();
  const uid = useId();
  const open = useApp((s) => s.paletteOpen);
  const setOpen = useApp((s) => s.setPalette);
  const go = useApp((s) => s.go);
  const lock = useApp((s) => s.lock);
  const collapsed = useApp((s) => s.collapsed);
  const setCollapsed = useApp((s) => s.setCollapsed);
  const offline = useApp((s) => s.offline);
  const setOffline = useApp((s) => s.setOffline);
  const hide = useApp((s) => s.settings.hideBalances);
  const setSetting = useApp((s) => s.setSetting);
  const usedKeys = useApp((s) => s.usedKeys);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const nav = (view: View) => () => go(view);
  const I = "size-4";
  const items: Cmd[] = useMemo(
    () => [
      { id: "overview", group: "Go to", title: "Overview", subtitle: "Balance, keys and recovery at a glance", icon: <LayoutGrid className={I} />, shortcut: "G O", run: nav("overview") },
      { id: "assets", group: "Go to", title: "Assets", subtitle: "Tokens held in the vault", icon: <Wallet className={I} />, shortcut: "G A", keywords: "tokens balance", run: nav("assets") },
      { id: "send", group: "Go to", title: "Send or withdraw", subtitle: "Signed with the next one-time key", icon: <ArrowUpRight className={I} />, shortcut: "G S", keywords: "transfer pay withdraw", run: nav("send") },
      { id: "vouchers", group: "Go to", title: "ColdNotes", subtitle: "Quantum-resistant payments, signed offline", icon: <Ticket className={I} />, shortcut: "G V", keywords: "qr air gap offline voucher quantum", run: nav("vouchers") },
      { id: "keys", group: "Go to", title: "One-time keys", subtitle: `${1024 - usedKeys} of 1,024 left`, icon: <KeyRound className={I} />, shortcut: "G K", keywords: "wots merkle rekey tree", preview: [["Used", String(usedKeys)], ["Left", String(1024 - usedKeys)], ["Scheme", "WOTS+ · h=10"]], run: nav("keys") },
      { id: "activity", group: "Go to", title: "Activity", subtitle: "Every key, every move", icon: <Activity className={I} />, keywords: "history log", run: nav("activity") },
      { id: "devices", group: "Go to", title: "Devices", subtitle: "Where this vault is unlocked", icon: <MonitorSmartphone className={I} />, run: nav("devices") },
      { id: "settings", group: "Go to", title: "Settings", subtitle: "Security, network, appearance", icon: <Settings className={I} />, shortcut: `${modKey()} ,`, run: nav("settings") },
      { id: "lock", group: "Actions", title: "Lock now", subtitle: "Forget the decrypted keys", icon: <Lock className={I} />, shortcut: `${modKey()} L`, run: lock },
      { id: "offline", group: "Actions", title: offline ? "Go back online" : "Go offline", subtitle: "Pause every network call; signing still works", icon: <WifiOff className={I} />, keywords: "air gap network", run: () => setOffline(!offline) },
      { id: "hide", group: "Actions", title: hide ? "Show balances" : "Hide balances", subtitle: "For screen sharing", icon: <EyeOff className={I} />, keywords: "privacy blur", run: () => setSetting("hideBalances", !hide) },
      { id: "sidebar", group: "Actions", title: collapsed ? "Expand sidebar" : "Collapse sidebar", icon: <PanelLeft className={I} />, shortcut: `${modKey()} B`, run: () => setCollapsed(!collapsed) },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [usedKeys, offline, hide, collapsed],
  );

  const groups = useMemo(() => {
    const scored = items
      .map((it) => {
        const a = fuzzy(it.title, q);
        const b = q ? fuzzy(`${it.subtitle ?? ""} ${it.keywords ?? ""}`, q) : null;
        return a || b ? { it, idx: a?.idx ?? [], score: a ? a.score : 60 + (b?.score ?? 0) } : null;
      })
      .filter((x): x is { it: Cmd; idx: number[]; score: number } => Boolean(x));
    if (q) scored.sort((x, y) => x.score - y.score);
    const out: { name: string; rows: typeof scored }[] = [];
    for (const r of scored) {
      const g = out.find((x) => x.name === r.it.group) ?? (out.push({ name: r.it.group, rows: [] }), out[out.length - 1]);
      g.rows.push(r);
    }
    return out;
  }, [items, q]);
  const flat = groups.flatMap((g) => g.rows);
  const cur = flat[Math.min(active, flat.length - 1)];

  const close = useCallback(() => {
    setOpen(false);
    setQ("");
    setActive(0);
  }, [setOpen]);

  useEffect(() => {
    if (open) window.setTimeout(() => input.current?.focus(), 30);
  }, [open]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const run = (c?: Cmd) => {
    if (!c) return;
    close();
    c.run();
  };

  const onKey = (e: React.KeyboardEvent) => {
    const n = Math.max(1, flat.length);
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % n); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + n) % n); }
    else if (e.key === "Enter") { e.preventDefault(); run(cur?.it); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  };

  const px = useMotionValue(-300);
  const py = useMotionValue(-300);
  const glow = useMotionTemplate`radial-gradient(280px circle at ${px}px ${py}px, rgba(187,252,158,0.08), transparent 70%)`;
  let counter = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] grid justify-items-center pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <div aria-hidden onClick={close} className="absolute inset-0 bg-black/50 backdrop-blur-[6px]" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            onKeyDown={onKey}
            onPointerMove={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              px.set(e.clientX - b.left);
              py.set(e.clientY - b.top);
            }}
            initial={{ opacity: 0, scale: reduce ? 1 : 0.94, y: reduce ? 0 : -18, rotateX: reduce ? 0 : 10 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            style={{ transformPerspective: 1000 }}
            className="border-line-strong bg-page-raised relative h-fit w-full max-w-[44rem] overflow-hidden rounded-[1.1rem] border shadow-[0_50px_100px_-30px_rgba(0,0,0,0.85)]"
          >
            <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: glow }} />
            <div className="border-line relative flex items-center gap-3 border-b px-4">
              <Search className="text-accent size-[1.1rem]" />
              <input
                ref={input}
                autoFocus
                role="combobox"
                aria-expanded="true"
                aria-controls={`${uid}-list`}
                aria-activedescendant={cur ? `${uid}-${cur.it.id}` : undefined}
                aria-label="Search commands"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Type a command or search"
                spellCheck={false}
                className="text-ink placeholder:text-ink-quiet h-14 flex-1 bg-transparent text-[1rem] outline-none"
              />
              <Kbd>Esc</Kbd>
            </div>

            <div className="relative grid grid-cols-[1.2fr_1fr]">
              <ul ref={list} id={`${uid}-list`} role="listbox" aria-label="Results" className="max-h-[22rem] overflow-y-auto p-2">
                {flat.length === 0 && <li className="text-ink-quiet grid h-40 place-items-center text-[0.875rem]">Nothing matches “{q}”.</li>}
                {groups.map((g) => (
                  <li key={g.name} role="presentation">
                    <p className="font-display text-ink-quiet bg-page-raised/90 sticky top-0 z-10 px-3 pt-2 pb-1 text-[0.625rem] tracking-[0.16em] uppercase backdrop-blur">{g.name}</p>
                    <ul role="group" aria-label={g.name}>
                      {g.rows.map(({ it, idx }) => {
                        counter++;
                        const i = counter;
                        const on = i === active;
                        return (
                          <motion.li
                            key={it.id}
                            id={`${uid}-${it.id}`}
                            data-i={i}
                            role="option"
                            aria-selected={on}
                            onMouseMove={() => setActive(i)}
                            onClick={() => run(it)}
                            initial={{ opacity: 0, x: reduce ? 0 : -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ type: "spring", stiffness: 400, damping: 28, delay: Math.min(i, 8) * 0.018 }}
                            className="relative flex h-11 cursor-pointer items-center gap-3 rounded-[0.7rem] px-3 text-[0.875rem]"
                          >
                            {on && <motion.span layoutId={`${uid}-pill`} transition={{ type: "spring", stiffness: 500, damping: 36 }} className="bg-surface-strong absolute inset-0 rounded-[0.7rem] ring-1 ring-white/[0.06]" />}
                            {on && <motion.span layoutId={`${uid}-bar`} transition={{ type: "spring", stiffness: 500, damping: 36 }} className="bg-accent absolute inset-y-2.5 left-0 w-[3px] rounded-full" />}
                            <span className={cn("relative grid size-7 shrink-0 place-items-center rounded-[0.5rem] border transition-colors", on ? "bg-accent text-on-accent border-transparent" : "border-line bg-code text-ink-muted")}>{it.icon}</span>
                            <span className="relative min-w-0 flex-1">
                              <span className="text-ink block truncate"><Lit text={it.title} idx={idx} /></span>
                            </span>
                            {it.shortcut && <span className="text-ink-quiet relative font-mono text-[0.6875rem]">{it.shortcut}</span>}
                          </motion.li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ul>

              <div className="border-line relative border-l p-4">
                <AnimatePresence mode="wait" initial={false}>
                  {cur && (
                    <motion.div key={cur.it.id} initial={{ opacity: 0, y: 10, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                      <div className="relative grid h-24 place-items-center overflow-hidden rounded-tile bg-[linear-gradient(135deg,#d8ffc6,var(--accent)_45%,#6fc24c)] text-on-accent shadow-[0_20px_40px_-18px_rgba(187,252,158,0.5)]">
                        <span aria-hidden className="absolute -top-8 -left-6 size-28 rounded-full bg-white/40 blur-2xl" />
                        <span className="relative scale-[1.8]">{cur.it.icon}</span>
                      </div>
                      <h3 className="font-display text-ink mt-3 text-[0.875rem] tracking-[0.06em] uppercase">{cur.it.title}</h3>
                      <p className="text-ink-muted mt-1 text-[0.8125rem] leading-[1.5]">{cur.it.subtitle ?? "Press Enter to run."}</p>
                      {cur.it.preview && (
                        <dl className="mt-3 space-y-1.5 text-[0.75rem]">
                          {cur.it.preview.map(([k, v]) => (
                            <div key={k} className="border-line flex justify-between gap-3 border-b pb-1.5">
                              <dt className="text-ink-quiet">{k}</dt>
                              <dd className="text-ink font-mono">{v}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="border-line text-ink-quiet relative flex items-center justify-between border-t px-4 py-2.5 text-[0.75rem]">
              <span aria-live="polite">{flat.length} {flat.length === 1 ? "result" : "results"}</span>
              <span className="flex items-center gap-3" aria-hidden>
                <span className="flex items-center gap-1"><Kbd><ArrowUp className="size-3" /></Kbd><Kbd><ArrowDown className="size-3" /></Kbd> move</span>
                <span className="flex items-center gap-1"><Kbd><CornerDownLeft className="size-3" /></Kbd> open</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
