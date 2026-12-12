"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/app/page-header";
import { VoucherClaim } from "@/components/app/voucher-claim";
import { useVault } from "@/hooks/use-vault";

/** For recipients: no vault needed. A claim link carries the voucher after `#`, so it never reaches a server. */
export default function ClaimPage() {
  const state = useVault();
  const [initial, setInitial] = useState("");

  useEffect(() => {
    const fromHash = () => {
      // Base45 uses "%" and spaces, so links carry the voucher URI-encoded; accept raw text too.
      const raw = window.location.hash.slice(1);
      let hash = raw;
      try {
        hash = decodeURIComponent(raw);
      } catch {
        /* not encoded */
      }
      if (hash.toUpperCase().startsWith("QORA1:")) setInitial(hash);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Claim"
        title="Claim a ColdNote"
        lead="Someone sent you a Qora ColdNote. Check it here, then submit it: the tokens go to the address named inside it."
      />
      <VoucherClaim state={state} initial={initial} />
    </>
  );
}
