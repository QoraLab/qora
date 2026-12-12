/**
 * Thin bridge to the Tauri window. In a plain browser (vite dev) every call is
 * a no-op, so the interface can be built and reviewed without the Rust shell.
 */
export const inTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const win = async () => {
  if (!inTauri()) return undefined;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  return getCurrentWindow();
};

export const windowControls = {
  minimize: async () => (await win())?.minimize(),
  toggleMaximize: async () => (await win())?.toggleMaximize(),
  close: async () => (await win())?.close(),
};

export const platform = (): "mac" | "windows" | "linux" => {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Mac/i.test(ua)) return "mac";
  if (/Win/i.test(ua)) return "windows";
  return "linux";
};

export const modKey = () => (platform() === "mac" ? "⌘" : "Ctrl");
