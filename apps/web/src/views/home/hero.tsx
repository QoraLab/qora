/**
 * Home hero - a Server Component. The only client code it pulls in is the scene
 * leaf, and only when the visitor is not a bot.
 *
 * The section is a **scroll stage**: eleven viewports tall, with the canvas held
 * in a sticky viewport-sized frame inside it. Scrolling the stage drives the
 * camera's fly-through; the height is what decides how much scrolling the
 * flight takes.
 *
 * Over the canvas sits the interface of Figma frame "01 Hero" (4337:5410): the
 * floating header, the left column, the heading and the relay panel, between
 * two scrims that sit the type off the scene. The frame is drawn at 1440 × 800
 * and every measure is a rem against that base, so the adaptive grid scales the
 * composition with the viewport.
 *
 * The screen is always exactly one viewport tall, at every width, and the
 * blocks are hung off its edges rather than off a 800-tall centre: the header
 * and the copy from the top, the heading and the panel from the bottom. A
 * shorter or taller screen then opens and closes around the flower, and the
 * composition never leaves the frame.
 */

import type { HeroContent } from "@/data/mocks/home";
import type { DandelionSceneConfig } from "@/lib/scene/dandelion/dandelion-scene";
import type { BackdropConfig } from "@/lib/scene/backdrop/backdrop-gradient";
import { LazyBackdropCanvas } from "@/components/common/scene/lazy-backdrop-canvas";
import { LazyDandelionCanvas } from "@/components/common/scene/lazy-dandelion-canvas";
import { FluffScreen } from "@/components/common/flight/fluff-screen";
import { MigrationScreen } from "@/components/common/flight/migration-screen";
import { ScreenFade } from "@/components/common/flight/screen-fade";
import { HeroHeadline } from "@/views/home/hero-headline";
import { HeroIntro } from "@/views/home/hero-intro";
import { HeroNav } from "@/views/home/hero-nav";
import { HeroPanel } from "@/views/home/hero-panel";
import { ConnectScreen } from "@/views/home/connect-screen";

export interface HeroProps extends HeroContent {
  scene: DandelionSceneConfig;
  /** The gradient the flower stands on. */
  backdrop: BackdropConfig;
  /** False for crawlers: the backdrop stands in and no WebGL chunk is fetched. */
  withScene: boolean;
}

export const Hero = ({
  headline,
  lead,
  cta,
  nav,
  panel,
  window: heroWindow,
  leak,
  stem,
  fluff,
  integrate,
  connect,
  scene,
  backdrop,
  withScene,
}: HeroProps) => {
  return (
    <section
      aria-labelledby="hero-title"
      className="bg-scene-backdrop text-scene-foreground relative isolate h-[1127svh] w-full"
    >
      {/* `svh`, not `lvh`: the first screen has to be the screen the visitor can
          actually see. On a phone `lvh` is the height with the browser's bars
          retracted, so a frame that tall hides its own bottom edge - the relay
          panel and the heading - behind the toolbar until the page is scrolled.
          The stage is counted in the same unit so the flight keeps its six
          screens. */}
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {/* Two canvases, back to front. The gradient is opaque and the scene is
            composited onto it with `screen`, which is what additive light does:
            the scene's near-black ground leaves the gradient untouched and its
            particles only ever add to it. Alpha on the scene's own canvas would
            not do this - its bloom and tone passes flatten alpha, and straight
            compositing would dim every particle into the field behind it rather
            than adding to it. The section is `isolate`, so the blend never
            reaches the page. */}
        {withScene ? (
          <>
            <LazyBackdropCanvas
              config={backdrop}
              fadeStart={scene.journey.darkenStart}
              fadeEnd={scene.journey.darkenEnd}
            />
            <LazyDandelionCanvas config={scene} />
          </>
        ) : null}

        {/* The header lands first and the screen under it a beat later -
            the same order, and the same 1.5rem, the copy screens arrive on. */}
        <ScreenFade {...heroWindow} scrim="hero" curtain={0} exit="inverse">
          {/* Above the phone frame the heading and the column are two blocks
              hung off two different edges, and the wrapper is not there at all
              - `contents` leaves each to its own absolute place. At 390 the
              design makes them one block, so the wrapper becomes it. */}
          <div className="max-phone:absolute max-phone:top-[7.15625rem] max-phone:left-5 max-phone:flex max-phone:w-[21.875rem] max-phone:flex-col max-phone:gap-8 contents">
            <HeroHeadline id="hero-title" lines={headline} />
            <HeroIntro lead={lead} cta={cta} />
          </div>
          <HeroPanel {...panel} />
        </ScreenFade>

        <ScreenFade {...leak.window} scrim={leak.scrim}>
          <MigrationScreen {...leak} />
        </ScreenFade>

        <ScreenFade {...stem.window} scrim={stem.scrim}>
          <MigrationScreen {...stem} />
        </ScreenFade>

        <ScreenFade
          {...integrate.window}
          scrim={integrate.scrim}
          entry="own"
          exit="own"
        >
          <MigrationScreen {...integrate} />
        </ScreenFade>

        <ScreenFade {...fluff.window} scrim="haze" exit="own">
          <FluffScreen
            left={fluff.left}
            right={fluff.right}
            split={fluff.split}
            run={fluff.run}
            enter={fluff.window.enter}
            leave={fluff.window.leave}
          />
        </ScreenFade>

        <ScreenFade {...connect.window} entry="own">
          <ConnectScreen {...connect} />
        </ScreenFade>

        {/* The header belongs to the flight rather than to any one screen -
            every frame of the design carries it unchanged, until the closing
            one, which hides it. It is drawn last for the same reason the design
            keeps it the top layer of every frame: the screens' scrims are the
            frame's own darkening, and a header under five of them reads as
            something behind the scene rather than the thing in front of it. */}
        <ScreenFade leave={nav.leave} curtain={0}>
          <HeroNav {...nav} />
        </ScreenFade>
      </div>
    </section>
  );
};
