"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

import { EASE, SPRING } from "@/lib/motion";

/**
 * Accessible modal: focus trap, Escape, scroll lock (Radix Dialog), animated
 * with motion. A bottom sheet on phones, a centred card from `sm` up.
 * Shell follows 21st.dev "Connect Wallet Modal"
 * (https://21st.dev/@ravikatiyar162/components/connect-wallet-modal).
 */
export const Modal = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <AnimatePresence>
      {open && (
        <Dialog.Portal forceMount>
          <Dialog.Overlay asChild forceMount>
            <motion.div
              className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-[6px] sm:items-center sm:p-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              <Dialog.Content asChild forceMount>
                <motion.div
                  className="border-line-strong bg-page-raised relative w-full overflow-hidden rounded-t-[1.25rem] border shadow-2xl outline-none sm:max-w-[26rem] sm:rounded-tile"
                  initial={{ opacity: 0, y: 40, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 24, scale: 0.98 }}
                  transition={SPRING}
                >
                  <div className="bg-line-strong mx-auto mt-3 h-1 w-10 rounded-full sm:hidden" aria-hidden />
                  <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
                    <div>
                      <Dialog.Title className="font-display text-ink text-[1.125rem] tracking-[0.04em] uppercase">{title}</Dialog.Title>
                      {description ? (
                        <Dialog.Description className="text-ink-muted mt-1 text-[0.875rem] leading-[1.5]">{description}</Dialog.Description>
                      ) : (
                        <Dialog.Description className="sr-only">{title}</Dialog.Description>
                      )}
                    </div>
                    <Dialog.Close className="text-ink-muted hover:text-ink hover:bg-surface-hover focus-visible:ring-accent/60 -mt-1 -mr-2 grid size-10 place-items-center rounded-full transition-colors outline-none focus-visible:ring-2" aria-label="Close">
                      <X className="size-4" />
                    </Dialog.Close>
                  </header>
                  <div className="border-line border-t px-2 py-2">{children}</div>
                  {footer && <div className="border-line bg-surface border-t px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
                </motion.div>
              </Dialog.Content>
            </motion.div>
          </Dialog.Overlay>
        </Dialog.Portal>
      )}
    </AnimatePresence>
  </Dialog.Root>
);
