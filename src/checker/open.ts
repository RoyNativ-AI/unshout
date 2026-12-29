import type { Browser, Page } from "playwright-core";
import { arrive, type Requests, watchRequests } from "./arrive.ts";
import type { Step, Target } from "./options.ts";
import { watchAnswers } from "./response.ts";

export const PHONE_MAX = 767;

const PICTURE_WAIT = 3_000;

// Runs in the page. Pictures that wait for a scroll would be empty in the screenshot of the whole page.
async function loadPictures(limit: number) {
  const pictures = [...document.querySelectorAll<HTMLImageElement>("img[loading='lazy']")];
  for (const picture of pictures) picture.loading = "eager";
  const all = Promise.allSettled(pictures.map((picture) => picture.decode()));
  await Promise.race([all, new Promise((done) => setTimeout(done, limit))]);
}

// Opens a page in its own window, and waits for its data
export async function open(browser: Browser, target: Pick<Target, "url">, width: number) {
  const isPhone = width <= PHONE_MAX;
  const context = await browser.newContext({
    viewport: { width, height: isPhone ? 800 : 900 },
    hasTouch: isPhone,
    isMobile: isPhone,
    colorScheme: "light",
  });
  try {
    const page = await context.newPage();
    const requests = watchRequests(page);
    await watchAnswers(page);
    await page.goto(target.url, { waitUntil: "load", timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    const hasArrived = await arrive(page, requests);
    await page.evaluate(loadPictures, PICTURE_WAIT);
    return { context, page, requests, isPhone, hasArrived };
  } catch (error) {
    await context.close();
    throw error;
  }
}

// Clicks and typing, in their order. Returns false when the page never came to rest.
export async function press(page: Page, requests: Requests, steps: Step[]) {
  let hasArrived = true;
  for (const { selector, text } of steps) {
    const element = page.locator(selector).first();
    if (text === undefined) {
      await element.click({ timeout: 5_000 });
    } else {
      await element.fill(text, { timeout: 5_000 });
      await element.blur();
    }
    hasArrived = await arrive(page, requests, 0); // a panel opens at once and loads inside
  }
  return hasArrived;
}
