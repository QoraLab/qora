import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

import { EASE, SPRING } from "@/lib/util";

/** Centred sheet with focus trap and Escape (Radix Dialog), animated with motion. */
export const Modal = ({ open, onOpenChange, title, description, children, wide }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; description?: string; children: ReactNode; wide?: boolean }) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <AnimatePresence>
      {open && (
        <Dialog.Portal forceMount>
          <Dialog.Overlay asChild forceMount>
            <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/55 p-6 backdrop-blur-[6px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: EASE }}>
              <Dialog.Content asChild forceMount>
                <motion.div
                  className={`border-line-strong bg-page-raised relative w-full rounded-tile border shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] outline-none ${wide ? "max-w-[40rem]" : "max-w-[28rem]"}`}
                  initial={{ opacity: 0, y: 16, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={SPRING}
                >
                  <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-3">
                    <div>
                      <Dialog.Title className="font-display text-ink text-[1rem] tracking-[0.06em] uppercase">{title}</Dialog.Title>
                      <Dialog.Description className={description ? "text-ink-muted mt-1 text-[0.875rem] leading-[1.5]" : "sr-only"}>{description ?? title}</Dialog.Description>
                    </div>
                    <Dialog.Close className="text-ink-muted hover:text-ink hover:bg-surface-hover -mt-1 -mr-2 grid size-9 place-items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/60" aria-label="Close">
                      <X className="size-4" />
                    </Dialog.Close>
                  </header>
                  <div className="px-6 pb-6">{children}</div>
                </motion.div>
              </Dialog.Content>
            </motion.div>
          </Dialog.Overlay>
        </Dialog.Portal>
      )}
    </AnimatePresence>
  </Dialog.Root>
);
