"use client";

/**
 * The official Qora mark: a seed head cut out of a black canopy, with the stem
 * running down. The mark arrives with a short spring and turns slightly under
 * the pointer.
 *
 * Drawn here rather than loaded as a file so the header can animate it.
 */

import { animated, useSpring } from "@react-spring/web";

import { useArrived } from "@/components/common/flight/arrival";

/** The official mark, cropped to its bounds. */
const MARK =
  "M544 344 A108 108 0 0 1 710 344 A105 105 0 0 1 843 436 A103 103 0 0 1 897 594 A104 104 0 0 1 849 753 A104 104 0 0 1 708 848 Q686 871 663 880 V960 A36 36 0 0 1 591 960 V880 Q568 871 546 848 A104 104 0 0 1 405 753 A104 104 0 0 1 357 594 A103 103 0 0 1 411 436 A105 105 0 0 1 544 344ZM802 580 A16 16 0 0 1 802 612 L665.6274 612L761.3503 707.7229 A16 16 0 0 1 738.7229 730.3503 L643 634.6274L643 771 A16 16 0 0 1 611 771 L611 634.6274L515.2771 730.3503 A16 16 0 0 1 492.6497 707.7229 L588.3726 612L452 612 A16 16 0 0 1 452 580 L588.3726 580L492.6497 484.2771 A16 16 0 0 1 515.2771 461.6497 L611 557.3726L611 421 A16 16 0 0 1 643 421 L643 557.3726L738.7229 461.6497 A16 16 0 0 1 761.3503 484.2771 L665.6274 580Z";

export const LogoGlyph = ({ className = "" }: { className?: string }) => {
  const live = useArrived();

  const [style] = useSpring(
    () => ({ shown: live ? 1 : 0, config: { tension: 260, friction: 22 } }),
    [live],
  );

  return (
    <svg viewBox="307 332 640 640" aria-hidden className={className}>
      <g className="origin-center transition-transform duration-[var(--duration-normal)] ease-[var(--ease-entrance)] group-hover:rotate-12">
        <animated.path
          d={MARK}
          fill="#000"
          fillRule="evenodd"
          style={{
            opacity: style.shown,
            transform: style.shown.to((value) => `scale(${0.88 + value * 0.12})`),
            transformOrigin: "627px 652px",
          }}
        />
      </g>
    </svg>
  );
};
