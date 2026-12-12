"use client";

import type { ReactNode } from "react";

import { WalletGate } from "./wallet-gate";

/**
 * Renders the shell immediately and mounts the wallet stack (wagmi, viem and,
 * when NEXT_PUBLIC_PRIVY_APP_ID is set, Privy) on first sign-in.
 */
export const Providers = ({ children }: { children: ReactNode }) => <WalletGate>{children}</WalletGate>;
