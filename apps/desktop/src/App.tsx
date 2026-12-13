import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";

import { CommandPalette } from "@/components/shell/command-palette";
import { Sidebar } from "@/components/shell/sidebar";
import { TitleBar } from "@/components/shell/title-bar";
import { Toaster } from "@/components/ui/toaster";
import { EASE, stagger } from "@/lib/util";
import { Activity } from "@/screens/activity";
import { Assets } from "@/screens/assets";
import { Boot } from "@/screens/boot";
import { Devices } from "@/screens/devices";
import { Keys } from "@/screens/keys";
import { Lock } from "@/screens/lock";
import { Onboarding } from "@/screens/onboarding";
import { Overview } from "@/screens/overview";
import { Send } from "@/screens/send";
import { SettingsScreen } from "@/screens/settings";
import { Vouchers } from "@/screens/vouchers";
import { useApp, type View } from "@/store/app";

const SCREENS: Record<View, () => ReactNode> = {
  overview: Overview,
  assets: Assets,
  send: Send,
  vouchers: Vouchers,
  keys: Keys,
  activity: Activity,
  devices: Devices,
  settings: SettingsScreen,
};

/** Keyboard shortcuts and the auto-lock timer. */
const useShortcuts = () => {
  const phase = useApp((s) => s.phase);
  const minutes = useApp((s) => s.settings.autoLockMinutes);

  useEffect(() => {
    if (phase !== "app") return;
    const s = useApp.getState;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "k") { e.preventDefault(); s().setPalette(!s().paletteOpen); }
      else if (k === "l") { e.preventDefault(); s().lock(); }
      else if (k === "b") { e.preventDefault(); s().setCollapsed(!s().collapsed); }
      else if (k === ",") { e.preventDefault(); s().go("settings"); }
    };
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      if (minutes > 0) timer = window.setTimeout(() => s().lock(), minutes * 60_000);
    };
    arm();
    window.addEventListener("keydown", onKey);
    ["pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, arm));
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      ["pointerdown", "keydown"].forEach((ev) => window.removeEventListener(ev, arm));
    };
  }, [phase, minutes]);
};

const Shell = () => {
  const view = useApp((s) => s.view);
  const Screen = SCREENS[view];
  return (
    <motion.div className="flex h-full flex-col" initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <TitleBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div key={view} className="relative mx-auto w-full max-w-[76rem] px-8 pt-8 pb-12" initial="hidden" animate="show" exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }} variants={stagger(0.05)}>
              <Screen />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <CommandPalette />
    </motion.div>
  );
};

export const App = () => {
  const phase = useApp((s) => s.phase);
  const booted = useApp((s) => s.booted);
  const init = useApp((s) => s.init);
  const reduce = useApp((s) => s.settings.reduceMotion);
  useShortcuts();

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <MotionConfig reducedMotion={reduce ? "always" : "user"}>
      <AnimatePresence mode="wait">
        {phase === "boot" && <Boot key="boot" onDone={booted} />}
        {phase === "onboarding" && <Onboarding key="onboarding" />}
        {phase === "locked" && <Lock key="lock" />}
        {phase === "app" && <Shell key="app" />}
      </AnimatePresence>
      <Toaster />
    </MotionConfig>
  );
};
