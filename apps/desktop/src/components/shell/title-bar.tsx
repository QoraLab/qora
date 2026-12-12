import { Lock, Minus, Search, Square, Wifi, WifiOff, X } from "lucide-react";
import { motion } from "motion/react";

import { Kbd } from "@/components/ui/primitives";
import { VAULT } from "@/data/mock";
import { modKey, platform, windowControls } from "@/lib/tauri";
import { cn } from "@/lib/util";
import { useApp } from "@/store/app";

const WinButton = ({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) => (
  <button type="button" aria-label={label} onClick={onClick} className={cn("text-ink-muted grid h-full w-11 place-items-center transition-colors", danger ? "hover:bg-[#e81123] hover:text-white" : "hover:bg-surface-hover hover:text-ink")}>
    {children}
  </button>
);

/** Frameless window chrome: drag region, search, network state, lock and window buttons. */
export const TitleBar = () => {
  const setPalette = useApp((s) => s.setPalette);
  const lock = useApp((s) => s.lock);
  const offline = useApp((s) => s.offline);
  const setOffline = useApp((s) => s.setOffline);
  const mac = platform() === "mac";

  return (
    <header data-tauri-drag-region className="border-line bg-chrome/80 relative z-30 flex h-11 shrink-0 items-center border-b backdrop-blur-[20px]">
      {mac && <div className="w-20" data-tauri-drag-region />}
      <div data-tauri-drag-region className="flex items-center gap-2.5 pl-4">
        <span className="bg-accent grid size-5 place-items-center rounded-[0.3rem]">
          <img src="/logo-glyph.svg" alt="" className="size-3.5" />
        </span>
        <span className="font-display text-ink text-[0.75rem] tracking-[0.2em] uppercase">Qora</span>
      </div>

      <div data-tauri-drag-region className="absolute left-1/2 -translate-x-1/2">
        <button
          type="button"
          onClick={() => setPalette(true)}
          className="border-line bg-surface hover:border-line-strong hover:bg-surface-strong text-ink-quiet flex h-7 w-[22rem] items-center gap-2 rounded-full border px-3 text-[0.8125rem] transition-colors max-[900px]:w-56"
        >
          <Search className="size-3.5" />
          <span className="flex-1 text-left">Search or jump to…</span>
          <span className="flex gap-1">
            <Kbd>{modKey()}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>

      <div className="ml-auto flex h-full items-center gap-1 pr-1">
        <button
          type="button"
          onClick={() => setOffline(!offline)}
          title={offline ? "Offline: signing works, network calls are paused" : "Online · BNB Chain testnet"}
          className="hover:bg-surface-hover mr-1 flex h-7 items-center gap-2 rounded-full px-2.5 transition-colors"
        >
          {offline ? <WifiOff className="text-warn size-3.5" /> : <Wifi className="text-accent size-3.5" />}
          <span className="font-display text-ink-muted text-[0.625rem] tracking-[0.12em] uppercase">{offline ? "Offline" : VAULT.network}</span>
          {!offline && (
            <span className="relative flex size-1.5">
              <motion.span className="bg-accent absolute inset-0 rounded-full" animate={{ scale: [1, 2.2], opacity: [0.6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />
              <span className="bg-accent relative size-1.5 rounded-full" />
            </span>
          )}
        </button>
        <button type="button" onClick={lock} aria-label="Lock" title={`Lock (${modKey()}+L)`} className="text-ink-muted hover:text-ink hover:bg-surface-hover grid size-8 place-items-center rounded-full transition-colors">
          <Lock className="size-3.5" />
        </button>
        {!mac && (
          <div className="ml-2 flex h-full">
            <WinButton label="Minimize" onClick={() => void windowControls.minimize()}><Minus className="size-4" strokeWidth={1.5} /></WinButton>
            <WinButton label="Maximize" onClick={() => void windowControls.toggleMaximize()}><Square className="size-3" strokeWidth={1.5} /></WinButton>
            <WinButton label="Close" danger onClick={() => void windowControls.close()}><X className="size-4" strokeWidth={1.5} /></WinButton>
          </div>
        )}
      </div>
    </header>
  );
};
