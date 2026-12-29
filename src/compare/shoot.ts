import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright-core";
import { open, PHONE_MAX, press } from "../checker/open.ts";
import { inTurn } from "../checker/pool.ts";
import { settle } from "../checker/settle.ts";
import type { Side } from "./options.ts";
import type { Shot } from "./record.ts";

export const DEVICES = { computer: 1440, phone: 375 };
export type Device = keyof typeof DEVICES;
export type Part = "top" | "whole";

// A picture stands for a screen that the script cannot open: a phone app, or a page behind a sign in
export const isPicture = (url: string) => /\.(png|jpe?g|webp)$/i.test(url) && url.startsWith("file:");

export const fileOf = (folder: string, file: string, side: Side, device: Device, part: Part) =>
  join(folder, "shots", `${file}-${side}-${device}-${part}.png`);
export const pictureOf = (folder: string, file: string, side: Side) => join(folder, "shots", `${file}-${side}`);

// Runs in the page. Parts that appear while scrolling would be missing from the picture of the whole page.
async function scrollThrough(limit: number) {
  const end = performance.now() + limit;
  const root = document.documentElement;
  for (let top = 0; top < root.scrollHeight && performance.now() < end; top += innerHeight) {
    scrollTo({ top, behavior: "instant" });
    await new Promise((done) => setTimeout(done, 60));
  }
  scrollTo({ top: 0, behavior: "instant" });
}

type Job = { browser: Browser; folder: string; side: Side; shot: Shot; url: string };

async function shootDevice({ browser, folder, side, shot, url }: Job, device: Device) {
  const { context, page, requests, hasArrived } = await open(browser, { url }, shot.width ?? DEVICES[device]);
  const path = (part: Part) => fileOf(folder, shot.file, side, device, part);
  try {
    if (shot.dark) await page.emulateMedia({ colorScheme: "dark" });
    const isReady = shot.steps.length ? await press(page, requests, shot.steps) : hasArrived;
    await settle(page);
    if (shot.only) {
      await page
        .locator(shot.only)
        .first()
        .screenshot({ path: path("top"), timeout: 5_000 });
      return isReady;
    }
    await page.screenshot({ path: path("top") });
    if (shot.steps.length) return isReady; // scrolling may close an open menu
    await page.evaluate(scrollThrough, 4_000);
    await settle(page);
    await page.screenshot({ path: path("whole"), fullPage: true });
    return isReady;
  } finally {
    await context.close();
  }
}

// A menu button may exist only on a phone, so one device is enough
export async function shoot(job: Job): Promise<{ isReady: boolean; devices: Device[] }> {
  if (isPicture(job.url)) {
    await copyFile(fileURLToPath(job.url), pictureOf(job.folder, job.shot.file, job.side));
    return { isReady: true, devices: [] };
  }
  const { width } = job.shot;
  const own: Device[] | undefined = width === undefined ? undefined : [width <= PHONE_MAX ? "phone" : "computer"];
  const wanted = own ?? (job.shot.devices?.length ? job.shot.devices : (Object.keys(DEVICES) as Device[]));
  const results = await Promise.allSettled(wanted.map((device) => inTurn(() => shootDevice(job, device))));
  const done = results.flatMap((result, index) =>
    result.status === "fulfilled" ? [{ device: wanted[index], isReady: result.value }] : [],
  );
  const failed = results.find((result) => result.status === "rejected");
  const isPart = job.shot.steps.length > 0 || job.shot.only !== undefined;
  if (failed && (!isPart || !done.length)) throw failed.reason;
  return { isReady: done.every(({ isReady }) => isReady), devices: done.map(({ device }) => device) };
}
