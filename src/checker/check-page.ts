import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Browser } from "playwright-core";
import type { Options } from "./options.ts";
import type { Finding } from "./types.ts";

const PHONE_MAX = 767;

export type Scheme = "light" | "dark";
export type Result = { width: number; scheme: Scheme; findings: Finding[] };

// Built from the page folder, beside this script
const pageScript = await readFile(new URL("./inspect-page.js", import.meta.url), "utf8");
const inspect = (isPhone: boolean) => `(() => { ${pageScript}\nreturn unshout.inspectPage({ isPhone: ${isPhone} }); })()`;

const SAME_IN_BOTH: Finding = {
  level: "error",
  rule: "A27",
  where: "html",
  message: "The page looks the same in light and dark mode, it does not follow the device",
};

// Runs in the page. Two modes with the same result means the page has only one design.
function readColors() {
  return [...document.querySelectorAll("html, body, body *")]
    .map((element) => getComputedStyle(element))
    .map(({ color, backgroundColor }) => `${color}${backgroundColor}`)
    .join();
}

export async function checkWidth(browser: Browser, options: Options, width: number): Promise<Result[]> {
  const isPhone = width <= PHONE_MAX;
  const context = await browser.newContext({
    viewport: { width, height: isPhone ? 800 : 900 },
    hasTouch: isPhone,
    isMobile: isPhone,
    colorScheme: "light",
  });
  try {
    const page = await context.newPage();
    await page.goto(options.target, { waitUntil: "load", timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    for (const { selector, text } of options.steps) {
      const element = page.locator(selector).first();
      if (text === undefined) {
        await element.click({ timeout: 5_000 });
      } else {
        await element.fill(text, { timeout: 5_000 });
        await element.blur();
      }
      await page.waitForTimeout(400);
    }
    const results: Result[] = [];
    const looks: string[] = [];
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.waitForTimeout(400);
      if (options.shots) {
        mkdirSync(options.shots, { recursive: true });
        await page.screenshot({ path: join(options.shots, `${width}-${scheme}.png`), fullPage: options.steps.length === 0 });
      }
      results.push({ width, scheme, findings: await page.evaluate<Finding[]>(inspect(isPhone)) });
      looks.push(await page.evaluate(readColors));
    }
    if (looks[0] === looks[1]) results[0].findings.push(SAME_IN_BOTH);
    return results;
  } finally {
    await context.close();
  }
}
