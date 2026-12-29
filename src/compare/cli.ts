// Shows the person what changed: photographs the screens before the work, and puts them beside the new ones after it.
// node compare.mjs before <pages> --out <folder>
// node compare.mjs after --out <folder>
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Browser } from "playwright-core";
import { launch, loadChromium } from "../checker/browser.ts";
import { fail, messageOf } from "../shared/errors.ts";
import { draw } from "./draw.ts";
import { type Options, readOptions } from "./options.ts";
import { addShots, findNew, readRecord, type Shot, writeShot } from "./record.ts";
import { isPicture, shoot } from "./shoot.ts";

const LOADING = "The page was still loading, so this picture is not complete";

type Work = { shot: Shot; run: () => Promise<string[]> };

// One page that cannot be opened does not stop the others
async function report(work: Work[]) {
  const results = await Promise.allSettled(work.map(({ run }) => run()));
  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") {
      for (const line of result.value) console.log(line);
      continue;
    }
    console.error(`No picture of ${work[index].shot.file}: ${messageOf(result.reason).split("\n")[0]}`);
    process.exitCode = 2;
  }
}

async function takeBefore(browser: Browser, { out, targets, steps, dark, only, width, again }: Options) {
  const old = await readRecord(out);
  const { kept, added } = addShots(old, targets, { steps, dark, only, width });
  // After the work has started, a new picture would show the new screen as the old one
  if (!again)
    for (const { file } of kept)
      console.log(`Kept: ${file} was already photographed. Use --again to replace it, or a new folder for new work.`);
  const work = [...added, ...(again ? kept : [])].map((shot) => ({
    shot,
    run: async () => {
      const { isReady, devices } = await shoot({
        browser,
        folder: out,
        side: "before",
        shot: { ...shot, devices: undefined },
        url: shot.url,
      });
      await writeShot(out, { ...shot, devices });
      return [`Saved: ${shot.file}`, ...(isReady ? [] : [LOADING])];
    },
  }));
  await report(work);
}

async function takeAfter(browser: Browser, { out, targets, steps, only, labels, picture }: Options) {
  const old = await readRecord(out);
  if (!old.length)
    throw new Error(
      `There are no pictures from before the work in ${out}. Take them first with "before", from the last commit or the live page if the work has started.`,
    );
  const wanted = findNew(old, targets).filter(({ shot }) => !picture || shot.file === picture);
  if (!wanted.length) throw new Error(`There is no picture named ${picture}. These exist: ${old.map(({ file }) => file).join(", ")}`);
  const isRenamed = ({ shot }: { shot: Shot }) =>
    (steps.length > 0 && shot.steps.length > 0) || (only !== undefined && shot.only !== undefined);
  const renamed = wanted.filter(isRenamed).map(({ shot }) => shot.file);
  if (renamed.length > 1) throw new Error(`Say which picture this selector is for with --name: ${renamed.join(", ")}`);
  const work = wanted.map(({ shot, url }) => ({
    shot,
    run: async () => {
      // A new design may have other names for the same button or part. They are kept for the next time.
      const known = shot.after ?? shot;
      const after = { steps: shot.steps.length && steps.length ? steps : known.steps, only: shot.only && (only ?? known.only) };
      const look = { ...shot, ...after };
      const { isReady, devices } = await shoot({ browser, folder: out, side: "after", shot: look, url });
      await writeShot(out, { ...shot, after });
      const isOwnPicture = { before: isPicture(shot.url), after: isPicture(url) };
      const job = {
        folder: out,
        devices: devices.length ? devices : (shot.devices ?? []),
        file: shot.file,
        labels,
        isClose: Boolean(shot.only),
        isOwnPicture,
      };
      const hasWhole = !isOwnPicture.before && !isOwnPicture.after && !shot.steps.length && !shot.only;
      const [top, whole] = await Promise.all([draw(browser, job, "top"), hasWhole ? draw(browser, job, "whole") : null]);
      return [`Show this to the person: ${top}`, ...(whole ? [`The whole page: ${whole}`] : []), ...(isReady ? [] : [LOADING])];
    },
  }));
  await report(work);
}

const options = readOptions();
const folders = existsSync(options.out) ? [...options.folders, options.out] : options.folders;
await mkdir(join(options.out, "shots"), { recursive: true });
const browser = await launch(await loadChromium(folders)).catch((error) => fail(`Could not start the browser: ${messageOf(error)}`));
try {
  await (options.side === "before" ? takeBefore : takeAfter)(browser, options);
} catch (error) {
  console.error(messageOf(error));
  process.exitCode = 2;
} finally {
  await browser.close();
}
