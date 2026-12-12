"use client";

import { useEffect, useState } from "react";

import { onStorage } from "@/lib/storage";

/** Re-reads a localStorage-backed value whenever the app writes to storage. */
export const useStored = <T,>(read: () => T, deps: readonly unknown[]): T | undefined => {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    setValue(read());
    return onStorage(() => setValue(read()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
};
