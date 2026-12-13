"use client";

import { Badge } from "@/components/ui/badge";
import { useMounted } from "@/hooks/use-mounted";
import { useVault } from "@/hooks/use-vault";
import { storage } from "@/lib/storage";

/** Says out loud whether the vault on screen is real. */
export const ModeBadge = () => {
  const mounted = useMounted();
  const { mode, deployed, demoPreferred } = useVault();
  if (!mounted || mode === "disconnected" || mode === "unsupported") return null;
  if (!deployed)
    return (
      <span title="Qora contracts are not deployed on this network: demo mode">
        <Badge tone="warn" dot>Demo<span className="max-sm:hidden"> · not deployed</span></Badge>
      </span>
    );
  if (!demoPreferred)
    return (
      <span title="Live vault on BNB Chain">
        <Badge tone="accent" dot>Live</Badge>
      </span>
    );
  return (
    <button type="button" onClick={() => storage.setDemoMode(false)} title="Leave demo mode and use the live vault">
      <Badge tone="warn" dot>Demo</Badge>
    </button>
  );
};
