"use client";

/**
 * Code-splits the scene: `three` lands in its own chunk that only loads in the
 * browser, so the server never renders it and a crawler - which is served the
 * hero without this component at all - never fetches it (optimize-3d-scene §1).
 */

import dynamic from "next/dynamic";

import type { DandelionCanvasProps } from "@/components/common/scene/dandelion-canvas";
import { markBooted } from "@/lib/loading/boot-progress";

const DandelionCanvas = dynamic(
  () =>
    import("@/components/common/scene/dandelion-canvas").then((mod) => {
      // `three` is down and evaluated. The preloader counts this apart from
      // the scene itself, which is the compile that comes after it.
      markBooted("chunk");
      return mod.DandelionCanvas;
    }),
  { ssr: false },
);

export const LazyDandelionCanvas = (props: DandelionCanvasProps) => (
  <DandelionCanvas {...props} />
);
