import { motion } from "motion/react";
import { useId, useMemo, useState } from "react";

import { EASE, usd } from "@/lib/util";

const path = (values: number[], w: number, h: number, pad = 4, minSpanRatio = 0) => {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  // A floor on the span keeps a stablecoin's 0.1 % wobble from looking like a crash.
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const span = Math.max(hi - lo, Math.abs(mean) * minSpanRatio) || 1;
  const min = (lo + hi) / 2 - span / 2;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, pad + (1 - (v - min) / span) * (h - pad * 2)] as const);
  // Smooth with a Catmull-Rom → Bézier pass.
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
  }
  return { d, pts };
};

/** Tiny trend line for tables. */
export const Sparkline = ({ values, up, width = 96, height = 28 }: { values: number[]; up: boolean; width?: number; height?: number }) => {
  const { d } = useMemo(() => path(values, width, height, 3, 0.04), [values, width, height]);
  const color = up ? "var(--accent)" : "var(--danger)";
  return (
    <svg width={width} height={height} aria-hidden>
      <motion.path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: EASE }} />
    </svg>
  );
};

/**
 * Value over time with a draw-in line, gradient area and a hover crosshair.
 * Pattern after the dashboard pane of 21st.dev "Sidebar" (wensity).
 */
export const AreaChart = ({ values, labels, height = 200 }: { values: number[]; labels: string[]; height?: number }) => {
  const gid = useId();
  const W = 600;
  const { d, pts } = useMemo(() => path(values, W, height, 12), [values, height]);
  const [hover, setHover] = useState<number | null>(null);
  const i = hover ?? values.length - 1;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        preserveAspectRatio="none"
        className="h-[200px] w-full overflow-visible"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHover(Math.round(((e.clientX - r.left) / r.width) * (values.length - 1)));
        }}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label={`Vault value over ${values.length} days, now ${usd(values[values.length - 1])}`}
      >
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((y) => (
          <line key={y} x1="0" x2={W} y1={height * y} y2={height * y} stroke="var(--line)" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
        ))}
        <motion.path d={`${d} L ${W} ${height} L 0 ${height} Z`} fill={`url(#${gid})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.4 }} />
        <motion.path
          d={d}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: EASE }}
          style={{ filter: "drop-shadow(0 0 8px rgba(187,252,158,0.5))" }}
        />
        <line x1={pts[i][0]} x2={pts[i][0]} y1="0" y2={height} stroke="var(--line-strong)" vectorEffect="non-scaling-stroke" />
      </svg>
      <motion.span
        className="bg-accent pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_4px_rgba(187,252,158,0.2)]"
        animate={{ left: `${(pts[i][0] / W) * 100}%`, top: pts[i][1] * (200 / height) }}
        transition={{ type: "spring", stiffness: 500, damping: 40 }}
      />
      <div className="text-ink-quiet mt-2 flex justify-between font-mono text-[0.6875rem]">
        <span>{labels[0]}</span>
        <span className="text-ink-soft">
          {labels[i]} · {usd(values[i])}
        </span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  );
};
