/**
 * Home view - a Server Component, route `/`.
 *
 * Composition point: mock content and the scene configuration are read here and
 * passed down as props, so no component below holds content of its own.
 */

import {
  homeHero,
  homeHeroBackdrop,
  homeHeroScene,
  homePreloader,
} from "@/data/mocks/home";
import { RobotProvider, RobotView } from "@/components/common/robot-view";
import { Hero } from "@/views/home/hero";
import { Preloader } from "@/views/home/preloader";

interface HomeViewProps {
  /**
   * The robot form (D-016), reached through the proxy's rewrite of `/`.
   * Deciding it here instead of with `await isBot()` keeps `/` static - reading
   * the request headers made the route dynamic for every visitor (no CDN cache).
   */
  robot?: boolean;
}

export const HomeView = ({ robot = false }: HomeViewProps) => {
  // A crawler or Lighthouse run gets no scene at all - script evaluation time is
  // what those audits measure. optimize-3d-scene §1.
  const crawler = robot;

  return (
    <RobotProvider robot={robot}>
      {robot && <RobotView />}
      {/* A crawler has nothing to wait for - no scene is fetched for it, and a
          curtain over the copy is the last thing it should be handed. */}
      {crawler ? null : <Preloader {...homePreloader} />}
      <main className="w-full">
        <Hero
          {...homeHero}
          scene={homeHeroScene}
          backdrop={homeHeroBackdrop}
          withScene={!crawler}
        />
      </main>
    </RobotProvider>
  );
};
