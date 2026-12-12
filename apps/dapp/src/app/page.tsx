"use client";

import dynamic from "next/dynamic";

import { Welcome } from "@/components/app/welcome";

import { useWalletGate } from "./wallet-gate-context";

const VaultHome = dynamic(() => import("./vault-home").then((mod) => mod.VaultHome), { ssr: false, loading: () => null });

/**
 * The landing is server-rendered without the wallet SDK. The dashboard chunk
 * (chain reads, vault state) is fetched only after the wallet tree is up.
 */
export default function VaultPage() {
  const { ready } = useWalletGate();

  if (!ready) return <Welcome />;

  return <VaultHome />;
}
