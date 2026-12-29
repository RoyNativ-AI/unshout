import type { Page } from "playwright-core";

// Waits for what really happens on the page and not for a fixed time: nothing is added for a moment, and no
// animation is on its way. A page that never rests is read after the limit.
export const settle = (page: Page, { quiet = 150, limit = 1_500 } = {}) =>
  page.evaluate(
    async ({ quiet, limit }) => {
      const end = performance.now() + limit;
      const pause = (time: number) => new Promise((done) => setTimeout(done, time));
      let last = performance.now();
      const watcher = new MutationObserver(() => {
        last = performance.now();
      });
      watcher.observe(document, { childList: true, subtree: true, characterData: true });
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const isMoving = () =>
        document.getAnimations().some((animation) => {
          const { iterations = 1 } = animation.effect?.getTiming() ?? {};
          return (
            animation.playState === "running" && iterations !== Number.POSITIVE_INFINITY && animation.timeline instanceof DocumentTimeline
          );
        });
      while (performance.now() < end && (performance.now() - last < quiet || isMoving())) await pause(25);
      watcher.disconnect();
    },
    { quiet, limit },
  );
