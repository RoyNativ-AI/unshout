import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  assert.ok(box, "it is not on the screen");
  return box;
}

export const focusedValue = (page: Page, name: string) =>
  page.evaluate((key) => (document.activeElement instanceof HTMLElement ? document.activeElement.dataset[key] : undefined), name);
