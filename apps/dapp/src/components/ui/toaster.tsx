"use client";

import { Toaster as Sonner } from "sonner";

/**
 * Toasts for transaction progress (pending → confirmed / failed).
 * Pattern from 21st.dev "Promise Toast" (https://21st.dev/@cnippet-dev/components/promise-toast),
 * rendered with Sonner and Qora tokens.
 */
export const Toaster = () => (
  <Sonner
    theme="dark"
    position="bottom-right"
    offset={24}
    mobileOffset={{ bottom: 104, left: 16, right: 16 }}
    gap={10}
    visibleToasts={4}
    toastOptions={{
      classNames: {
        toast:
          "bg-page-raised! border! border-line-strong! rounded-tile! shadow-2xl! text-ink! font-sans! backdrop-blur-[20px]! gap-3! p-4!",
        title: "font-display! text-[0.8125rem]! tracking-[0.08em]! uppercase! text-ink!",
        description: "text-ink-muted! text-[0.8125rem]! leading-[1.45]!",
        actionButton: "bg-accent! text-on-accent! font-display! text-[0.6875rem]! tracking-[0.1em]! uppercase! rounded-panel!",
        cancelButton: "bg-surface-strong! text-ink!",
        success: "[&_[data-icon]]:text-accent!",
        error: "[&_[data-icon]]:text-danger!",
        loading: "[&_[data-icon]]:text-info!",
      },
    }}
  />
);
