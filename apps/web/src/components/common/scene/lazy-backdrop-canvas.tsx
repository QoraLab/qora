"use client";

/**
 * Code-splits the gradient, for the same reason the scene is split: it is
 * browser-only WebGL, the server has nothing to render of it, and a crawler is
 * served the hero without this component at all (optimize-3d-scene §1).
 */

import dynamic from "next/dynamic";

import type { BackdropCanvasProps } from "@/components/common/scene/backdrop-canvas";

const BackdropCanvas = dynamic(
  () =>
    import("@/components/common/scene/backdrop-canvas").then(
      (mod) => mod.BackdropCanvas,
    ),
  { ssr: false },
);

export const LazyBackdropCanvas = (props: BackdropCanvasProps) => (
  <BackdropCanvas {...props} />
);
