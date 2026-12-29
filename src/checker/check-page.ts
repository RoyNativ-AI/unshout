import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Browser, Page } from "playwright-core";
import { arrive, STILL_LOADING, watchRequests } from "./arrive.ts";
import { compareData } from "./filter.ts";
import { openLists } from "./jobs.ts";
import { findLostLogos } from "./lost-logos.ts";
import type { Options, Target } from "./options.ts";
import type { DataSnapshot } from "./page/data.ts";
import { readAnswer, watchAnswers } from "./response.ts";
import { settle } from "./settle.ts";
import type { Finding, Job, Part, Screen } from "./types.ts";

const PHONE_MAX = 767;

export type Scheme = "light" | "dark";
export type Result = { width: number; scheme: Scheme; findings: Finding[]; parts: Part[]; jobs: Job[]; screen: Screen; answer: number };

// Built from the page folder, beside this script
const pageScript = await readFile(new URL("./inspect-page.js", import.meta.url), "utf8");
const inspect = (isPhone: boolean) => `(() => { ${pageScript}\nreturn unshout.inspectPage({ isPhone: ${isPhone} }); })()`;

const collect = `(() => { ${pageScript}\nreturn unshout.collectParts(); })()`;

const collectJobs = `(() => { ${pageScript}\nreturn unshout.collectJobs(); })()`;
const readOpenList = (index: number) => `(() => { ${pageScript}\nreturn unshout.readOpenList(${index}); })()`;

const readScreen = `(() => { ${pageScript}\nreturn unshout.readScreen(); })()`;
const read = (filter: string) => `(() => { ${pageScript}\nreturn unshout.readData(${JSON.stringify(filter)}); })()`;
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

const PICTURE_WAIT = 3_000;

// Runs in the page. Pictures that wait for a scroll would be empty in the screenshot of the whole page.
async function loadPictures(limit: number) {
  const pictures = [...document.querySelectorAll<HTMLImageElement>("img[loading='lazy']")];
  for (const picture of pictures) picture.loading = "eager";
  const all = Promise.allSettled(pictures.map((picture) => picture.decode()));
  await Promise.race([all, new Promise((done) => setTimeout(done, limit))]);
}

// Opens a page in its own window, and waits for its data
async function open(browser: Browser, target: Target, width: number) {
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

async function shoot(page: Page, folder: string | undefined, name: string, fullPage: boolean) {
  if (!folder) return;
  mkdirSync(folder, { recursive: true });
  await page.screenshot({ path: join(folder, `${name}.png`), fullPage });
}

const SCHEMES = ["light", "dark"] as const;

// The old design, seen the same way as the new one
export async function readOld(browser: Browser, options: Options, target: Target, width: number) {
  const { context, page, hasArrived } = await open(browser, target, width);
  try {
    const screens: Screen[] = [];
    for (const scheme of SCHEMES) {
      await page.emulateMedia({ colorScheme: scheme });
      await settle(page, { quiet: 0 });
      await shoot(page, options.shots, `${target.file}-${width}-${scheme}`, true);
      screens.push(await page.evaluate<Screen>(readScreen));
    }
    return { hasArrived, screens };
  } finally {
    await context.close();
  }
}

export async function checkWidth(browser: Browser, options: Options, target: Target, width: number): Promise<Result[]> {
  const prefix = options.targets.length > 1 ? `${target.file}-` : "";
  const { context, page, requests, isPhone, ...opened } = await open(browser, target, width);
  let { hasArrived } = opened;
  try {
    for (const { selector, text } of options.steps) {
      const element = page.locator(selector).first();
      if (text === undefined) {
        await element.click({ timeout: 5_000 });
      } else {
        await element.fill(text, { timeout: 5_000 });
        await element.blur();
      }
      hasArrived = await arrive(page, requests, 0); // a panel opens at once and loads inside
    }
    let unfiltered: Finding[] = [];
    if (options.filter.length) {
      const before = await page.evaluate<DataSnapshot>(read(options.filter[0]));
      for (const selector of options.filter) await page.locator(selector).first().click({ timeout: 5_000 });
      await page.waitForTimeout(FILTER_WAIT);
      unfiltered = compareData(before, await page.evaluate<DataSnapshot>(read(options.filter[0])));
    }
    const answer = await readAnswer(page);
    const results: Result[] = [];
    const looks: string[] = [];
    for (const scheme of SCHEMES) {
      await page.emulateMedia({ colorScheme: scheme });
      await settle(page, { quiet: 0 }); // colors may fade from one mode to the other
      await shoot(page, options.shots, `${prefix}${width}-${scheme}`, options.steps.length === 0);
      results.push({
        width,
        scheme,
        findings: [...(hasArrived ? [] : [STILL_LOADING]), ...unfiltered, ...(await page.evaluate<Finding[]>(inspect(isPhone)))],
        parts: await page.evaluate<Part[]>(collect),
        jobs: [],
        screen: await page.evaluate<Screen>(readScreen),
        answer,
      });
      looks.push(await page.evaluate(readColors));
      const isWidest = width === Math.max(...options.widths);
      if (isWidest && !options.steps.length) results[results.length - 1].findings.push(...(await findLostLogos(page)));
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
