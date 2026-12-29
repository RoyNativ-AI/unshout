import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  assert.ok(box, "it is not on the screen");
  return box;
}

export const focusedValue = (page: Page, name: string) =>
  page.evaluate((key) => (document.activeElement instanceof HTMLElement ? document.activeElement.dataset[key] : undefined), name);

// A menu grows when it opens. A press that is aimed while it grows can land beside it and close it.
export const settled = (page: Page) =>
  page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations === 1)
        .map((animation) => animation.finished),
    ),
  );
