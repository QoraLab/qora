"use client";

import { animated, useSpring, useSprings } from "@react-spring/web";
import Image from "next/image";
import { useEffect } from "react";

import { useArrived } from "@/components/common/flight/arrival";
import type { HeroPanelContent } from "@/data/mocks/home";

export type HeroPanelProps = HeroPanelContent;

/**
 * Info panel · v2 — Figma "01 Hero" 4337:5425, and 4382:1002 (1024),
 * 4382:1061 (768), 4382:1123 (390). A glass card resting off the screen's
 * bottom corner, as the design rests it: the last broadcast above the rule,
 * the relay path below it.
 *
 * The card keeps its 140 on every frame and changes only its width — 447, then
 * 313 on both middle frames, then 350 across the phone's own gutters, where it
 * is centred rather than hung off a corner. Everything inside is placed from
 * the card's own corner, as the design draws it, which is why the card's
 * hairline is an inset shadow and not a border.
 *
 * The 313 card is not the 447 one scaled: the design re-set its type a step
 * smaller, drew its padding at 19 rather than 23, dropped the exit arrow off
 * the end of the path and moved the whole lower half down by 2. The phone's
 * 350 goes back to the wide frame's readings and re-places only what its own
 * width moves, so every `max-phone:` here is restoring rather than departing.
 *
 * **The order it builds in.** The network exists before the route does: the
 * accent edge, then the card's readings top to bottom, then the four relays,
 * then the track laid between them, then the stretch the packet has already
 * crossed — and only then do the relays light, one after the next, as it
 * reaches them, with the pulse landing on the one it is standing on. Any
 * other order would be a diagram assembling itself the way the thing it
 * describes could not happen. None of it starts until the opening screen has
 * been reached.
 */

/** Steps of the build, in ms from the screen arriving. */
const READING = 70;
const NODES = 560;
const TRACK = 940;
const RUN = 1220;
const LIGHT = 1320;

const SETTLING = { tension: 190, friction: 28 };
const LAYING = { tension: 120, friction: 26 };

/** How many readings the card carries, in the order they are read. */
const READINGS = 9;

export const HeroPanel = ({
  title,
  status,
  broadcast,
  age,
  hop,
  stats,
}: HeroPanelProps) => {
  const live = useArrived();

  const [edge] = useSpring(
    () => ({ set: live ? 1 : 0, config: SETTLING }),
    [live],
  );
  const [reading, readingApi] = useSprings(READINGS, () => ({
    on: 0,
    config: SETTLING,
  }));
  const [route, routeApi] = useSpring(() => ({
    track: 0,
    run: 0,
    config: LAYING,
  }));
  const [nodes, nodesApi] = useSprings(4, () => ({
    there: 0,
    lit: 0,
    config: SETTLING,
  }));

  useEffect(() => {
    if (!live) return;
    readingApi.start((index) => ({ on: 1, delay: 90 + index * READING }));
    nodesApi.start((index) => ({ there: 1, delay: NODES + index * 90 }));
    routeApi.start({ track: 1, delay: TRACK });
    routeApi.start({ run: 1, delay: RUN });
    /* Only the relays the packet has already crossed. */
    nodesApi.start((index) => ({
      lit: index <= 2 ? 1 : 0,
      delay: LIGHT + index * 170,
    }));
  }, [live, readingApi, nodesApi, routeApi]);

  /** A reading fades in where it stands — it is data, not an object. */
  const read = (step: number) => ({ opacity: reading[step].on });
  /** A relay arrives as a point and grows to its size. */
  const node = (index: number) => ({
    opacity: nodes[index].there,
    transform: nodes[index].there.to((value) => `scale(${0.3 + value * 0.7})`),
  });

  return (
    <aside className="bg-surface-glass shadow-glass backdrop-blur-glass rounded-panel max-laptop:right-8 max-laptop:bottom-8 max-laptop:w-[19.5625rem] max-tablet:right-6 max-tablet:bottom-6 max-phone:right-auto max-phone:bottom-[1.25rem] max-phone:left-1/2 max-phone:w-[21.875rem] max-phone:-translate-x-1/2 absolute right-10 bottom-10 h-[8.75rem] w-[27.9375rem] overflow-clip">
      <animated.span
        aria-hidden
        className="bg-accent absolute inset-y-0 left-0 w-[0.1875rem] origin-top"
        style={{ transform: edge.set.to((value) => `scaleY(${value})`) }}
      />

      <animated.p
        className="font-display text-panel leading-tight tracking-panel text-foreground-panel max-laptop:left-[1.1875rem] max-phone:left-[1.4375rem] absolute top-[1.0625rem] left-[1.4375rem] uppercase"
        style={read(0)}
      >
        {title}
      </animated.p>

      <animated.span style={read(1)}>
        <Image
          src="/assets/hero/live-pulse.svg"
          alt=""
          width={16}
          height={16}
          unoptimized
          className="max-laptop:top-[1.0625rem] max-laptop:left-[15.4375rem] max-phone:top-[1.125rem] max-phone:left-[17.3125rem] absolute top-[1.125rem] left-[22.6875rem]"
        />
      </animated.span>
      <animated.span style={read(1)}>
        <Image
          src="/assets/hero/live-dot.svg"
          alt=""
          width={6}
          height={6}
          unoptimized
          className="max-laptop:top-[1.375rem] max-laptop:left-[15.75rem] max-phone:top-[1.4375rem] max-phone:left-[17.625rem] absolute top-[1.4375rem] left-[23rem]"
        />
      </animated.span>
      <animated.p
        className="font-display text-panel leading-tight tracking-status text-accent max-laptop:left-[16.5625rem] max-phone:left-[18.5rem] absolute top-[1.0625rem] left-[24.5625rem] font-medium uppercase"
        style={read(2)}
      >
        {status}
      </animated.p>

      <animated.p
        className="font-display text-meta leading-tight tracking-status text-foreground-muted max-laptop:left-[1.1875rem] max-phone:left-[1.4375rem] absolute top-[2.6875rem] left-[1.4375rem]"
        style={read(3)}
      >
        {broadcast}
      </animated.p>
      <animated.p
        className="font-display text-meta leading-tight tracking-panel text-foreground-muted max-laptop:left-[15.3125rem] max-phone:left-[17.125rem] absolute top-[2.6875rem] left-[23.1875rem]"
        style={read(4)}
      >
        {age}
      </animated.p>

      <animated.span
        aria-hidden
        className="bg-divider max-laptop:top-[4.5625rem] max-laptop:left-[1.1875rem] max-laptop:w-[17.0625rem] max-phone:top-[4.4375rem] max-phone:left-[1.4375rem] max-phone:w-[18.875rem] absolute top-[4.4375rem] left-[1.4375rem] h-px w-[24.9375rem] origin-left"
        style={{ transform: reading[5].on.to((value) => `scaleX(${value})`) }}
      />

      <animated.p
        className="font-display text-hop leading-tight tracking-hop text-foreground-subtle max-laptop:top-[5.3125rem] max-laptop:left-[1.1875rem] max-phone:top-[5.1875rem] max-phone:left-[1.4375rem] absolute top-[5.1875rem] left-[1.4375rem] font-medium uppercase"
        style={read(6)}
      >
        {hop}
      </animated.p>

      {/* The route. The track is laid between relays that are already there,
          and the lime is only the part already crossed. */}
      <animated.span
        aria-hidden
        className="bg-track max-laptop:top-[5.6875rem] max-laptop:left-[5.1875rem] max-laptop:w-[12.4375rem] max-phone:top-[5.5625rem] max-phone:left-[5.5625rem] max-phone:w-[14rem] absolute top-[5.5625rem] left-[6.8125rem] h-px w-[18.25rem] origin-left"
        style={{ transform: route.track.to((value) => `scaleX(${value})`) }}
      />
      <animated.span
        aria-hidden
        className="bg-track-travelled max-laptop:top-[5.6875rem] max-laptop:left-[5.1875rem] max-laptop:w-[8.1875rem] max-phone:top-[5.5625rem] max-phone:left-[5.5625rem] max-phone:w-[9.25rem] absolute top-[5.5625rem] left-[6.8125rem] h-px w-[12.1875rem] origin-left"
        style={{ transform: route.run.to((value) => `scaleX(${value})`) }}
      />

      <animated.span
        className="max-laptop:top-[5.5625rem] max-laptop:left-[5.0625rem] max-phone:top-[5.4375rem] max-phone:left-[5.4375rem] absolute top-[5.4375rem] left-[6.6875rem]"
        style={node(0)}
      >
        <Image
          src="/assets/hero/hop.svg"
          alt=""
          width={4.5}
          height={4.5}
          unoptimized
        />
      </animated.span>
      <animated.span
        className="max-laptop:top-[5.5625rem] max-laptop:left-[9.1875rem] max-phone:top-[5.4375rem] max-phone:left-[10.0625rem] absolute top-[5.4375rem] left-[12.75rem]"
        style={node(1)}
      >
        <Image
          src="/assets/hero/hop.svg"
          alt=""
          width={4.5}
          height={4.5}
          unoptimized
        />
      </animated.span>

      {/* The relay the packet is standing on: the ring lands last. */}
      <animated.span
        className="max-laptop:top-[5.25rem] max-laptop:left-[13.0625rem] max-phone:top-[5.125rem] max-phone:left-[14.5rem] absolute top-[5.125rem] left-[18.5625rem]"
        style={{
          opacity: nodes[2].lit,
          transform: nodes[2].lit.to((value) => `scale(${0.5 + value * 0.5})`),
        }}
      >
        <Image
          src="/assets/hero/hop-pulse.svg"
          alt=""
          width={14}
          height={14}
          unoptimized
        />
      </animated.span>
      <animated.span
        className="max-laptop:top-[5.5rem] max-laptop:left-[13.25rem] max-phone:top-[5.375rem] max-phone:left-[14.6875rem] absolute top-[5.375rem] left-[18.75rem]"
        style={node(2)}
      >
        <Image
          src="/assets/hero/hop-active.svg"
          alt=""
          width={7}
          height={7}
          unoptimized
        />
      </animated.span>
      <animated.span
        className="max-laptop:top-[5.5625rem] max-laptop:left-[17.5rem] max-phone:top-[5.4375rem] max-phone:left-[19.4375rem] absolute top-[5.4375rem] left-[24.9375rem]"
        style={node(3)}
      >
        <Image
          src="/assets/hero/hop-last.svg"
          alt=""
          width={4.5}
          height={4.5}
          unoptimized
        />
      </animated.span>

      {/* The chevron's stroke reaches past its 5 × 9 slot, as the design
          exports it — the wrapper is the slot, the inset is the overhang. The
          313 card has no room left at the end of the path and the design
          drops it. */}
      <animated.span
        className="max-laptop:hidden max-phone:left-[20.25rem] max-phone:block absolute top-[5.3125rem] left-[26.0625rem] h-[0.5625rem] w-[0.3125rem]"
        style={read(7)}
      >
        <span className="absolute inset-[-7.78%_-20.93%_-7.78%_-14%]">
          <Image
            src="/assets/hero/exit-arrow.svg"
            alt=""
            width={6.7464}
            height={10.4}
            unoptimized
            className="size-full"
          />
        </span>
      </animated.span>

      <animated.p
        className="font-display text-stat leading-tight tracking-status text-foreground-muted max-laptop:top-[6.9375rem] max-laptop:left-[1.1875rem] max-phone:top-[6.8125rem] max-phone:left-[1.4375rem] absolute top-[6.8125rem] left-[1.4375rem] whitespace-pre"
        style={read(8)}
      >
        {stats}
      </animated.p>
    </aside>
  );
};
