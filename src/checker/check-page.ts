import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Browser } from "playwright-core";
import { compareData } from "./filter.ts";
import { openLists } from "./jobs.ts";
import type { Options, Target } from "./options.ts";
import type { DataSnapshot } from "./page/data.ts";
import { readAnswer, watchAnswers } from "./response.ts";
import { settle } from "./settle.ts";
import type { Finding, Job, Part } from "./types.ts";

const PHONE_MAX = 767;

export type Scheme = "light" | "dark";
export type Result = { width: number; scheme: Scheme; findings: Finding[]; parts: Part[]; jobs: Job[]; answer: number };

// Built from the page folder, beside this script
const pageScript = await readFile(new URL("./inspect-page.js", import.meta.url), "utf8");
const inspect = (isPhone: boolean) => `(() => { ${pageScript}\nreturn unshout.inspectPage({ isPhone: ${isPhone} }); })()`;

const collect = `(() => { ${pageScript}\nreturn unshout.collectParts(); })()`;

const collectJobs = `(() => { ${pageScript}\nreturn unshout.collectJobs(); })()`;
const readOpenList = (index: number) => `(() => { ${pageScript}\nreturn unshout.readOpenList(${index}); })()`;

const read = `(() => { ${pageScript}\nreturn unshout.readData(); })()`;
const FILTER_WAIT = 1_500; // numbers may count, and data may load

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

export async function checkWidth(browser: Browser, options: Options, target: Target, width: number): Promise<Result[]> {
  const prefix = options.targets.length > 1 ? `${target.name.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "home"}-` : "";
  const isPhone = width <= PHONE_MAX;
  const context = await browser.newContext({
    viewport: { width, height: isPhone ? 800 : 900 },
    hasTouch: isPhone,
    isMobile: isPhone,
    colorScheme: "light",
  });
  try {
    const page = await context.newPage();
    await watchAnswers(page);
    await page.goto(target.url, { waitUntil: "load", timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    await settle(page);
    for (const { selector, text } of options.steps) {
      const element = page.locator(selector).first();
      if (text === undefined) {
        await element.click({ timeout: 5_000 });
      } else {
        await element.fill(text, { timeout: 5_000 });
        await element.blur();
      }
      await settle(page);
    }
    let unfiltered: Finding[] = [];
    if (options.filter.length) {
      const before = await page.evaluate<DataSnapshot>(read);
      for (const selector of options.filter) await page.locator(selector).first().click({ timeout: 5_000 });
      await page.waitForTimeout(FILTER_WAIT);
      unfiltered = compareData(before, await page.evaluate<DataSnapshot>(read));
    }
    const answer = await readAnswer(page);
    const results: Result[] = [];
    const looks: string[] = [];
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settle(page, { quiet: 0 }); // colors may fade from one mode to the other
      if (options.shots) {
        mkdirSync(options.shots, { recursive: true });
        await page.screenshot({ path: join(options.shots, `${prefix}${width}-${scheme}.png`), fullPage: options.steps.length === 0 });
      }
      results.push({
        width,
        scheme,
        findings: [...unfiltered, ...(await page.evaluate<Finding[]>(inspect(isPhone)))],
        parts: await page.evaluate<Part[]>(collect),
        jobs: [],
        answer,
      });
      looks.push(await page.evaluate(readColors));
    }
    if (!options.steps.length && !options.filter.length) {
      const jobs = await page.evaluate<Job[]>(collectJobs);
      if (width === Math.max(...options.widths)) {
        const long = await openLists(page, jobs, readOpenList);
        for (const { findings } of results) findings.push(...long);
      }
      for (const result of results) result.jobs = jobs;
    }
    if (looks[0] === looks[1]) results[0].findings.push(SAME_IN_BOTH);
    return results;
  } finally {
    await context.close();
  }
}
