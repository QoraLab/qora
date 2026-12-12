"use client";

import type { TreeWorkerRequest, TreeWorkerResponse } from "@/workers/tree.worker";

export interface BuiltTree {
  generation: number;
  root: `0x${string}`;
  pubSeed: `0x${string}`;
  leaves: string;
}

/** Runs the tree worker once and resolves with the public tree data. */
export const buildTreeInWorker = (
  request: TreeWorkerRequest,
  onProgress: (done: number, total: number) => void,
): Promise<BuiltTree> =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../workers/tree.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<TreeWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === "progress") onProgress(msg.done, msg.total);
      else if (msg.type === "done") {
        worker.terminate();
        resolve({ generation: msg.generation, root: msg.root, pubSeed: msg.pubSeed, leaves: msg.leaves });
      } else {
        worker.terminate();
        reject(new Error(msg.message));
      }
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || "Key build failed"));
    };
    worker.postMessage(request);
  });
