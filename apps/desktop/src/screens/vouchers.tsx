import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/primitives";

/**
 * ColdNotes are signed with the voucher tree, which this build does not expose
 * yet. The screen stays honest: it explains the feature and points at the web
 * app instead of emitting codes that would not verify on chain.
 */
export const Vouchers = () => (
  <>
    <PageHeader eyebrow="Offline payments" title="ColdNotes" lead="Quantum-resistant payments signed on this computer, even with the network off." />
    <Panel title="ColdNote signing is not enabled in this desktop build">
      <p className="text-ink-muted text-[0.875rem] leading-[1.6]">
        Fund a ColdNote budget and sign vouchers in the web app at <span className="text-accent">qora.sh</span>. The desktop build reads the same
        vault and verifies every signature locally, but it does not emit claimable ColdNote codes yet.
      </p>
    </Panel>
  </>
);
