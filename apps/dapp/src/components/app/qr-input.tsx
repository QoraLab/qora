"use client";

import jsQR from "jsqr";
import { Camera, ClipboardPaste, ImageUp, ScanLine } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { Pills } from "@/components/ui/pills";
import { EASE } from "@/lib/motion";

type Source = "paste" | "camera" | "image";

/** Reads a QR from pixels. Dense voucher codes need the full resolution, so images are only scaled down past 2,000 px. */
const decodeBitmap = (source: CanvasImageSource, width: number, height: number, max = 2000): string | undefined => {
  const scale = Math.min(1, max / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return undefined;
  ctx.drawImage(source, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  return jsQR(data.data, w, h, { inversionAttempts: "attemptBoth" })?.data;
};

const Corners = () => (
  <span aria-hidden className="pointer-events-none absolute inset-[12%]">
    {["top-0 left-0 border-t-2 border-l-2 rounded-tl-xl", "top-0 right-0 border-t-2 border-r-2 rounded-tr-xl", "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-xl", "right-0 bottom-0 border-r-2 border-b-2 rounded-br-xl"].map((c) => (
      <span key={c} className={`border-accent absolute size-8 ${c}`} />
    ))}
    <span className="bg-accent/80 absolute inset-x-2 h-0.5 animate-[scan_2.4s_ease-in-out_infinite] rounded-full shadow-[0_0_12px_var(--accent)]" />
  </span>
);

const CameraScanner = ({ onResult }: { onResult: (text: string) => void }) => {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"idle" | "starting" | "scanning" | "error">("idle");
  const [error, setError] = useState<string>();
  const stream = useRef<MediaStream | null>(null);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const start = async () => {
    setStatus("starting");
    setError(undefined);
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      stream.current = media;
      if (video.current) {
        video.current.srcObject = media;
        await video.current.play();
      }
      setStatus("scanning");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error && e.name === "NotAllowedError" ? "Camera access was blocked. Allow it in the browser, or use Image or Paste." : "No camera available here. Use Image or Paste.");
    }
  };

  useEffect(() => {
    if (status !== "scanning") return;
    let stopped = false;
    const timer = window.setInterval(() => {
      const v = video.current;
      if (stopped || !v || v.readyState < 2) return;
      const text = decodeBitmap(v, v.videoWidth, v.videoHeight, 1280);
      if (text) {
        stopped = true;
        stop();
        setStatus("idle");
        onResult(text);
      }
    }, 180);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [status, onResult, stop]);

  return (
    <div className="bg-code border-line relative grid aspect-square w-full place-items-center overflow-hidden rounded-tile border sm:aspect-[4/3]">
      <video ref={video} muted playsInline className={`absolute inset-0 h-full w-full object-cover ${status === "scanning" ? "opacity-100" : "opacity-0"}`} />
      {status === "scanning" ? (
        <>
          <Corners />
          <button type="button" onClick={() => { stop(); setStatus("idle"); }} className="font-display bg-page/80 text-ink absolute bottom-3 rounded-full px-4 py-2 text-[0.6875rem] tracking-[0.12em] uppercase backdrop-blur">
            Stop camera
          </button>
        </>
      ) : (
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <span className="bg-accent/15 text-accent grid size-14 place-items-center rounded-full">
            <ScanLine className="size-6" />
          </span>
          <p className="text-ink-muted max-w-[18rem] text-[0.875rem]">Point the camera at the ColdNote QR. Hold it steady and fill the frame: ColdNote codes are dense.</p>
          <Button onClick={start} disabled={status === "starting"}>
            <Camera className="size-4" />
            {status === "starting" ? "Starting…" : "Start camera"}
          </Button>
          {error && <p className="text-danger text-[0.8125rem]">{error}</p>}
        </div>
      )}
    </div>
  );
};

/** Drop zone after 21st.dev "QR Code Reader" (https://21st.dev/@algorizetech/components/avara-qr-code-reader). */
const ImageReader = ({ onResult }: { onResult: (text: string) => void }) => {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });

  const read = useCallback(
    async (file: File | undefined) => {
      if (!file || !file.type.startsWith("image/")) return setState({ busy: false, error: "That is not an image." });
      setState({ busy: true });
      try {
        const bitmap = await createImageBitmap(file);
        const text = decodeBitmap(bitmap, bitmap.width, bitmap.height);
        bitmap.close();
        if (!text) return setState({ busy: false, error: "No QR code found. Try a sharper image, or crop closer to the code." });
        setState({ busy: false });
        onResult(text);
      } catch {
        setState({ busy: false, error: "Could not read that image." });
      }
    },
    [onResult],
  );

  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        void read(file);
      }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [read]);

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void read(e.dataTransfer.files[0]);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`bg-code relative flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-tile border border-dashed p-6 text-center transition-colors sm:aspect-[4/3] ${over ? "border-accent bg-accent/[0.06]" : "border-line-strong"}`}
    >
      <motion.span animate={over ? { scale: 1.1, y: -4 } : { scale: 1, y: 0 }} className="bg-accent/15 text-accent grid size-14 place-items-center rounded-full">
        <ImageUp className="size-6" />
      </motion.span>
      <p className="text-ink-muted max-w-[18rem] text-[0.875rem]">Drop a screenshot or photo of the QR here, or paste one with Ctrl+V.</p>
      <Button variant="ghost" onClick={() => input.current?.click()} disabled={state.busy}>
        {state.busy ? "Reading…" : "Choose image"}
      </Button>
      <input ref={input} type="file" accept="image/*" className="sr-only" onChange={(e) => void read(e.target.files?.[0])} />
      {state.error && <p className="text-danger text-[0.8125rem]">{state.error}</p>}
    </div>
  );
};

/** One input for voucher text: paste it, scan it with the camera, or read it from an image. */
export const QrInput = ({ value, onChange }: { value: string; onChange: (text: string) => void }) => {
  const [source, setSource] = useState<Source>("paste");
  const found = useCallback(
    (text: string) => {
      onChange(text);
      setSource("paste");
    },
    [onChange],
  );

  return (
    <div>
      <Pills
        label="ColdNote source"
        value={source}
        onChange={setSource}
        options={[
          { value: "paste", label: "Paste" },
          { value: "camera", label: "Camera" },
          { value: "image", label: "Image" },
        ]}
      />
      <div className="mt-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={source} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2, ease: EASE }}>
            {source === "paste" && (
              <>
                <textarea
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  aria-label="ColdNote text"
                  placeholder="QORA1:…"
                  className="border-line bg-code text-ink placeholder:text-ink-quiet focus:border-accent/70 w-full rounded-tile border p-3 font-mono text-[0.75rem] break-all outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      onChange(await navigator.clipboard.readText());
                    } catch {
                      /* clipboard read blocked: the textarea still accepts Ctrl+V */
                    }
                  }}
                  className="font-display text-ink-muted hover:text-accent mt-2 inline-flex items-center gap-1.5 text-[0.6875rem] tracking-[0.12em] uppercase transition-colors"
                >
                  <ClipboardPaste className="size-3.5" /> Paste from clipboard
                </button>
              </>
            )}
            {source === "camera" && <CameraScanner onResult={found} />}
            {source === "image" && <ImageReader onResult={found} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
