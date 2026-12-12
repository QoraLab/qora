/**
 * Numbered progress for onboarding. Structure from 21st.dev "Steps"
 * (https://21st.dev/@adit-firdaus/components/steps): marker per step,
 * connector that fills as steps complete, status read out for screen readers.
 */
export interface StepItem {
  title: string;
}

const Check = () => (
  <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Steps = ({ items, current }: { items: readonly StepItem[]; current: number }) => (
  <ol aria-label="Progress" className="flex w-full items-start">
    {items.map((item, index) => {
      const status = index < current ? "complete" : index === current ? "current" : "upcoming";
      const last = index === items.length - 1;
      return (
        <li key={item.title} aria-current={status === "current" ? "step" : undefined} className={`relative flex flex-col items-center ${last ? "" : "flex-1"}`}>
          <div className="flex w-full items-center">
            <span
              className={`font-display grid size-8 shrink-0 place-items-center rounded-full text-[0.8125rem] transition-[background-color,color,box-shadow] duration-300 ${
                status === "complete"
                  ? "bg-accent text-on-accent"
                  : status === "current"
                    ? "bg-accent/15 text-accent ring-accent/25 ring-4"
                    : "bg-surface-strong text-ink-quiet"
              }`}
            >
              {status === "complete" ? <Check /> : index + 1}
            </span>
            {!last && (
              <span className="bg-line relative mx-2 h-[0.125rem] flex-1 overflow-hidden rounded-full" aria-hidden>
                <span className="bg-accent absolute inset-y-0 left-0 transition-[width] duration-500" style={{ width: index < current ? "100%" : "0%" }} />
              </span>
            )}
          </div>
          <span className={`font-display mt-2 w-full text-left text-[0.6875rem] tracking-[0.08em] uppercase max-sm:hidden ${status === "upcoming" ? "text-ink-quiet" : "text-ink-soft"}`}>
            {item.title}
          </span>
          <span className="sr-only">{status}</span>
        </li>
      );
    })}
  </ol>
);
