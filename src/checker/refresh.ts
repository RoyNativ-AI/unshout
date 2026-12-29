import type { Browser, Locator, Page } from "playwright-core";
import { arrive, watchRequests } from "./arrive.ts";
import type { Options, Target } from "./options.ts";
import { settle } from "./settle.ts";
import type { Finding } from "./types.ts";

const TRIES = 3;
const PHONE = 375;
// These do something instead of going somewhere
const ACTION = /\b(log ?out|sign ?out|delete|remove|new|create|add|menu|search|install|buy|pay)\b|יציאה|התנתק|מחיק|חדש|הוספ/i;

// Runs in the page. What a person would call "the screen I am on".
function readScreen() {
  const isSeen = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const textOf = (selector: string) =>
    [...document.querySelectorAll<HTMLElement>(selector)]
      .filter(isSeen)
      .slice(0, 4)
      .map((element) => element.innerText.trim() || element.getAttribute("aria-label") || "");
  return [...textOf("nav [aria-current]:not([aria-current='false']), nav [aria-selected='true']"), "|", ...textOf("h1, h2")].join(" ");
}

async function placesOf(page: Page) {
  const places: Locator[] = [];
  for (const place of await page.locator("nav a[href], nav button, nav [role='tab'], aside a[href]").all()) {
    if (places.length === TRIES) break;
    const isPlace = await place.evaluate((element) => {
      if (element.closest("dialog:not([open])") || !element.checkVisibility({ visibilityProperty: true })) return false;
      if (
        element.matches(
          "[aria-current]:not([aria-current='false']), [aria-selected='true'], [aria-haspopup], [aria-expanded], [popovertarget]",
        )
      )
        return false;
      if (!(element instanceof HTMLAnchorElement)) return true;
      const { href, target, origin, protocol } = element;
      return (
        element.getAttribute("href") !== "#" &&
        target !== "_blank" &&
        !element.download &&
        /^(https?|file):/.test(protocol) &&
        origin === location.origin &&
        href !== location.href
      );
    });
    const name = `${await place.innerText()} ${(await place.getAttribute("aria-label")) ?? ""}`;
    if (isPlace && !ACTION.test(name)) places.push(place);
  }
  return places;
}

// Goes to another screen from the navigation, refreshes, and looks where the person ends up
export async function checkRefresh(browser: Browser, options: Options, target: Target): Promise<Finding[]> {
  const context = await browser.newContext({ viewport: { width: Math.max(...options.widths), height: 700 } });
  try {
    const page = await context.newPage();
    const requests = watchRequests(page);
    await page.goto(target.url, { waitUntil: "load", timeout: 30_000 });
    if (!(await arrive(page, requests))) return []; // reported by the check of the page itself
    let places = await placesOf(page);
    if (!places.length) {
      await page.setViewportSize({ width: PHONE, height: 700 }); // tabs at the bottom are only on a phone
      await settle(page);
      places = await placesOf(page);
    }
    for (const place of places) {
      const start = await page.evaluate(readScreen);
      const name = ((await place.innerText()).trim() || (await place.getAttribute("aria-label")) || "a screen").split("\n")[0].slice(0, 40);
      await page.evaluate(() => Object.assign(window, { isSameDocument: true }));
      if (
        !(await place.click({ timeout: 2_000 }).then(
          () => true,
          () => false,
        ))
      )
        continue;
      await page.waitForLoadState("load");
      await arrive(page, requests);
      const chosen = await page.evaluate(readScreen);
      if (chosen === start) continue;
      const isSameDocument = await page.evaluate(() => "isSameDocument" in window);
      await page.evaluate(() => scrollTo({ top: 400, behavior: "instant" }));
      const answer = await page.reload({ waitUntil: "load", timeout: 30_000 });
      await arrive(page, requests);
      const where = `nav, "${name}"`;
      if (answer && answer.status() >= 400)
        return [{ level: "error", rule: "A68", where, message: `A refresh on this screen answers with ${answer.status()}` }];
      if ((await page.evaluate(readScreen)) === start)
        return [
          {
            level: "error",
            rule: "A68",
            where,
            message: "A refresh leaves this screen and goes back to the first one, keep the screen in the address",
          },
        ];
      if (isSameDocument && (await page.evaluate(() => scrollY)) > 50)
        return [{ level: "warning", rule: "A68", where, message: "A refresh opens this screen in the middle, start at its top" }];
      return [];
    }
    return [];
  } finally {
    await context.close();
  }
}
