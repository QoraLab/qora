"use client";

import { create } from "zustand";

/**
 * In-memory session. The master secret lives here only while unlocked and is
 * never persisted; closing the tab or pressing Lock forgets it.
 */
interface SessionState {
  master?: Uint8Array;
  unlockedFor?: string;
  unlock: (owner: string, master: Uint8Array) => void;
  lock: () => void;
}

export const useSession = create<SessionState>((set) => ({
  master: undefined,
  unlockedFor: undefined,
  unlock: (owner, master) => set({ master, unlockedFor: owner.toLowerCase() }),
  lock: () => set({ master: undefined, unlockedFor: undefined }),
}));
