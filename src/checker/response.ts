import type { Page } from "playwright-core";
import type { Result } from "./check-page.ts";
import type { Finding } from "./types.ts";

const GOOD = 200; // milliseconds, the limit of Interaction to Next Paint

type Watched = Window & { slowestAnswer?: number };

// Starts before the page does, and remembers the slowest answer to a press
export const watchAnswers = (page: Page) =>
  page.addInitScript(() => {
    new PerformanceObserver((list) => {
      const watched = window as Watched;
      for (const { duration } of list.getEntries()) watched.slowestAnswer = Math.max(watched.slowestAnswer ?? 0, duration);
    }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
  });

export const readAnswer = (page: Page) => page.evaluate(() => (window as Watched).slowestAnswer ?? 0);

// A busy computer can be slow once, so it counts only when every width was slow
export function checkAnswer(results: Result[]): Finding[] {
  const fastest = Math.min(...results.map(({ answer }) => answer));
  if (fastest <= GOOD) return [];
  const message = `A press was answered after ${Math.round(fastest)}ms, it should take less than ${GOOD}ms`;
  return [{ level: "warning", rule: "A47", where: "html", message }];
}
