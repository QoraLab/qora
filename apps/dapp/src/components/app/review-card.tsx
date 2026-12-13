"use client";

import { LEN, TREE_HEIGHT } from "@qora/sdk";
import type { ReactNode } from "react";
import { formatEther } from "viem";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tile } from "@/components/ui/tile";
import type { PreparedAction } from "@/hooks/use-vault-actions";

/**
 * The review screen: reads out exactly what the one-time signature binds, and
 * shows the local verification result before anything is sent.
 */
export const ReviewCard = ({
  prepared,
  sentence,
  simulated,
  busy,
  onConfirm,
  onCancel,
}: {
  prepared: PreparedAction;
  sentence: ReactNode;
  simulated: boolean;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <Tile title="Review signature" action={prepared.verified ? <Badge tone="accent" dot>Verified locally</Badge> : <Badge tone="danger" dot>Failed</Badge>}>
    <p className="text-ink text-[1.125rem] leading-[1.5]">
      <span className="text-accent font-display tracking-[0.04em] uppercase">Key #{prepared.leaf}</span> authorizes: {sentence}
    </p>
    <dl className="border-line mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 text-[0.8125rem] sm:grid-cols-4">
      <div>
        <dt className="text-ink-quiet">Tree</dt>
        <dd className="text-ink font-mono">{prepared.generation}</dd>
      </div>
      <div>
        <dt className="text-ink-quiet">Signature</dt>
        <dd className="text-ink font-mono">{((LEN + TREE_HEIGHT) * 32).toLocaleString()} B</dd>
      </div>
      <div>
        <dt className="text-ink-quiet">Gas</dt>
        <dd className="text-ink font-mono">
          {prepared.gas ? prepared.gas.toLocaleString("en-US") : simulated ? "Simulated" : "-"}
        </dd>
      </div>
      <div>
        <dt className="text-ink-quiet">Est. fee</dt>
        <dd className="text-ink font-mono">
          {prepared.fee ? `${Number(formatEther(prepared.fee)).toFixed(6)} BNB` : simulated ? "Simulated" : "-"}
        </dd>
      </div>
      <div className="col-span-2 sm:col-span-4">
        <dt className="text-ink-quiet">Digest</dt>
        <dd className="text-ink truncate font-mono">{prepared.digest}</dd>
      </div>
    </dl>
    <p className="text-ink-quiet mt-4 text-[0.8125rem] leading-[1.55]">
      {simulated
        ? "Demo vault: the signature is real and was verified on this device; the transfer itself is simulated."
        : "Your wallet will ask you to confirm the transaction. The vault checks this signature with keccak256 before releasing anything."}
    </p>
    <div className="mt-5 flex gap-3">
      <Button onClick={onConfirm} disabled={busy || !prepared.verified} className="flex-1">
        {busy ? "Submitting…" : simulated ? "Confirm (simulated)" : "Confirm in wallet"}
      </Button>
      <Button variant="ghost" onClick={onCancel} disabled={busy}>
        Cancel
      </Button>
    </div>
  </Tile>
);
