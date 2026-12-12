import { Activity, ArrowUpRight, KeyRound, LayoutGrid, MonitorSmartphone, PanelLeftClose, PanelLeftOpen, Settings, ShieldCheck, Ticket, Wallet, type LucideIcon } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import type { ReactNode } from "react";

import { VAULT } from "@/data/mock";
import { cn, EASE, short } from "@/lib/util";
import { useApp, type View } from "@/store/app";

type Item = { view: View; label: string; icon: LucideIcon; badge?: (s: ReturnType<typeof useApp.getState>) => ReactNode };

const SECTIONS: { label: string; items: Item[] }[] = [
  {
    label: "Vault",
    items: [
      { view: "overview", label: "Overview", icon: LayoutGrid },
      { view: "assets", label: "Assets", icon: Wallet },
      { view: "send", label: "Send", icon: ArrowUpRight },
      { view: "vouchers", label: "ColdNotes", icon: Ticket },
    ],
  },
  {
    label: "Security",
    items: [
      { view: "keys", label: "One-time keys", icon: KeyRound, badge: (s) => `${1024 - s.usedKeys}` },
      { view: "activity", label: "Activity", icon: Activity },
      { view: "devices", label: "Devices", icon: MonitorSmartphone, badge: (s) => `${s.devices.length}` },
      { view: "settings", label: "Settings", icon: Settings },
    ],
  },
];

const Fade = ({ show, children, className }: { show: boolean; children: ReactNode; className?: string }) => (
  <AnimatePresence initial={false}>
    {show && (
      <motion.span className={className} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12, ease: EASE }}>
        {children}
      </motion.span>
    )}
  </AnimatePresence>
);

/**
 * Collapsible sidebar that folds to an icon rail, with sections, badges, a
 * gliding active pill and an account footer. Adapted from 21st.dev "Sidebar"
 * (https://21st.dev/@wensity/components/sidebar).
 */
export const Sidebar = () => {
  const state = useApp();
  const { view, go, collapsed, setCollapsed } = state;

  return (
    <nav
      aria-label="Main"
      className="border-line bg-chrome/60 relative flex h-full shrink-0 flex-col border-r backdrop-blur-[20px]"
      style={{ width: collapsed ? 64 : 236, transition: "width 240ms cubic-bezier(0.23,1,0.32,1)" }}
    >
      <div className={cn("flex h-14 items-center", collapsed ? "justify-center" : "justify-between px-4")}>
        <Fade show={!collapsed} className="font-display text-ink-quiet text-[0.625rem] tracking-[0.16em] uppercase">
          Workspace
        </Fade>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="text-ink-muted hover:text-ink hover:bg-surface-hover grid size-8 place-items-center rounded-[0.5rem] transition-colors"
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>
      </div>

      <LayoutGroup id="sidebar">
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-1">
          {SECTIONS.map((section) => (
            <div key={section.label} className="py-1.5" role="group" aria-label={section.label}>
              <div className="flex h-6 items-end px-[1.15rem] pb-1.5">
                <Fade show={!collapsed} className="font-display text-ink-quiet text-[0.625rem] tracking-[0.16em] whitespace-nowrap uppercase">
                  {section.label}
                </Fade>
              </div>
              <div className="flex flex-col gap-px px-2">
                {section.items.map((item) => {
                  const active = view === item.view;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.view}
                      type="button"
                      onClick={() => go(item.view)}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex h-9 w-full items-center gap-3 rounded-[0.625rem] px-3 text-[0.875rem] whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/50",
                        active ? "text-ink" : "text-ink-muted hover:text-ink hover:bg-surface",
                        collapsed && "justify-center px-0",
                      )}
                    >
                      {active && (
                        <motion.span layoutId="active-pill" className="bg-surface-strong absolute inset-0 rounded-[0.625rem] ring-1 ring-white/[0.06]" transition={{ type: "spring", stiffness: 520, damping: 42 }}>
                          <span className="bg-accent absolute top-2 bottom-2 left-0 w-[3px] rounded-full shadow-[0_0_10px_var(--accent)]" />
                        </motion.span>
                      )}
                      <Icon className={cn("relative size-[1.05rem] shrink-0", active ? "text-accent" : "text-ink-quiet group-hover:text-ink-soft")} />
                      <Fade show={!collapsed} className="relative flex-1 truncate text-left">
                        {item.label}
                      </Fade>
                      {item.badge && (
                        <Fade show={!collapsed} className="bg-surface-strong text-ink-muted relative rounded-[0.35rem] px-1.5 py-0.5 font-mono text-[0.625rem] tabular-nums">
                          {item.badge(state)}
                        </Fade>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </LayoutGroup>

      <div className={cn("border-line flex items-center gap-3 border-t py-3", collapsed ? "justify-center" : "px-4")}>
        <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-[conic-gradient(from_200deg,var(--accent),var(--info),var(--accent))]">
          <span className="bg-chrome grid size-[1.6rem] place-items-center rounded-full">
            <ShieldCheck className="text-accent size-3.5" />
          </span>
        </span>
        <Fade show={!collapsed} className="min-w-0 flex-1">
          <span className="text-ink block truncate font-mono text-[0.8125rem]">{short(VAULT.address)}</span>
          <span className="text-ink-quiet block truncate text-[0.6875rem]">Keystore sealed on this device</span>
        </Fade>
      </div>
    </nav>
  );
};
