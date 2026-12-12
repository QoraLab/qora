/// <reference lib="webworker" />
/**
 * Builds a 1,024-key tree off the main thread. Receives the master secret (same
 * origin, never leaves the device) and returns only public data: leaves,
 * root and public seed.
 */
import { buildTree, fromHex, toHex, useFastKeccak } from "@qora/sdk";

import { packLeaves } from "../lib/storage";

export type TreeWorkerRequest = { master: `0x${string}`; generation: number };
export type TreeWorkerResponse =
  | { type: "progress"; generation: number; done: number; total: number }
  | { type: "done"; generation: number; root: `0x${string}`; pubSeed: `0x${string}`; leaves: string }
  | { type: "error"; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent<TreeWorkerRequest>) => {
  try {
    const { generation } = event.data;
    await useFastKeccak();
    const master = fromHex(event.data.master);
    const tree = buildTree(master, generation, (done, total) =>
      ctx.postMessage({ type: "progress", generation, done, total } satisfies TreeWorkerResponse),
    );
    ctx.postMessage({
      type: "done",
      generation,
      root: toHex(tree.root),
      pubSeed: toHex(tree.pubSeed),
      leaves: packLeaves(tree.leaves),
    } satisfies TreeWorkerResponse);
  } catch (error) {
    ctx.postMessage({ type: "error", message: error instanceof Error ? error.message : "Key build failed" } satisfies TreeWorkerResponse);
  }
};
