// src/compare/cli.ts
import { existsSync as existsSync2 } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join as join5 } from "node:path";

// src/checker/browser.ts
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// src/shared/errors.ts
var messageOf = (error) => error instanceof Error ? error.message : String(error);
function fail(message) {
  console.error(message);
  process.exit(2);
}

// src/checker/browser.ts
async function loadChromium(folders2) {
  for (const folder of [process.cwd(), ...folders2, import.meta.dirname]) {
    const from = createRequire(join(folder, "package.json"));
    for (const name of ["playwright", "playwright-core"]) {
      try {
        return (await import(pathToFileURL(from.resolve(name)).href)).default.chromium;
      } catch (error) {
        if (error.code !== "MODULE_NOT_FOUND") throw error;
      }
    }
  }
  return fail("Playwright was not found in this project. Install it with: npm install -D playwright-core");
}
async function launch(chromium) {
  const custom = process.env.CHROME_PATH;
  if (custom && !existsSync(custom)) fail(`CHROME_PATH does not exist: ${custom}`);
  const start = () => chromium.launch(custom ? { executablePath: custom } : { channel: "chrome" });
  return start().catch(async () => {
    await new Promise((done) => setTimeout(done, 1e3));
    return start();
  });
}

// src/compare/draw.ts
import { readFile } from "node:fs/promises";
import { join as join3 } from "node:path";

// src/compare/shoot.ts
import { copyFile } from "node:fs/promises";
import { join as join2 } from "node:path";
import { fileURLToPath } from "node:url";

// src/checker/settle.ts
var settle = (page, { quiet = 150, limit = 1500 } = {}) => page.evaluate(
  async ({ quiet: quiet2, limit: limit2 }) => {
    const end = performance.now() + limit2;
    const pause = (time) => new Promise((done) => setTimeout(done, time));
    let last = performance.now();
    const watcher = new MutationObserver(() => {
      last = performance.now();
    });
    watcher.observe(document, { childList: true, subtree: true, characterData: true });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const isMoving = () => document.getAnimations().some((animation) => {
      const { iterations = 1 } = animation.effect?.getTiming() ?? {};
      return animation.playState === "running" && iterations !== Number.POSITIVE_INFINITY && animation.timeline instanceof DocumentTimeline;
    });
    while (performance.now() < end && (performance.now() - last < quiet2 || isMoving())) await pause(25);
    watcher.disconnect();
  },
  { quiet, limit }
);

// src/checker/arrive.ts
var LIMIT = 1e4;
var STUCK = 1e3;
var REPEATED = 3;
function watchRequests(page) {
  const requests = { open: /* @__PURE__ */ new Map(), last: Date.now() };
  const times = /* @__PURE__ */ new Map();
  const end = (request) => {
    if (requests.open.delete(request)) requests.last = Date.now();
  };
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      requests.open.clear();
      times.clear();
    }
    if (!["fetch", "xhr"].includes(request.resourceType())) return;
    const address = `${request.method()} ${request.url().split("?")[0]} ${request.postData() ?? ""}`;
    const count = (times.get(address) ?? 0) + 1;
    times.set(address, count);
    if (count > REPEATED) return;
    requests.open.set(request, Date.now());
    requests.last = Date.now();
  });
  page.on("response", (response) => {
    if (response.headers()["content-type"]?.startsWith("text/event-stream")) end(response.request());
  });
  page.on("requestfinished", end);
  page.on("requestfailed", end);
  return requests;
}
function isOnlyLoading() {
  const isSeen = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const SIGN = "[aria-busy='true'], [role='progressbar']:not([aria-valuenow]), [class*='skeleton' i], [class*='spinner' i], [class*='shimmer' i]";
  const root = document.querySelector("main") ?? document.body;
  const words = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    if (parent && isSeen(parent) && !parent.closest("nav, header, footer, h1, script, style"))
      words.push(walker.currentNode.textContent?.trim() ?? "");
  }
  const text = words.join(" ").trim();
  if (/^(loading|please wait|טוען|טעינה)[\s\S]{0,30}$/i.test(text)) return true;
  return text.length < 20 && [...root.querySelectorAll(SIGN)].some(isSeen);
}
async function arrive(page, requests, quiet = 500) {
  const end = Date.now() + LIMIT;
  await settle(page);
  while (Date.now() < end) {
    if (!requests.open.size && Date.now() - requests.last >= quiet && !await page.evaluate(isOnlyLoading)) {
      const { last } = requests;
      await settle(page);
      if (requests.last === last) return true;
      continue;
    }
    await page.waitForTimeout(50);
  }
  const isStuck = [...requests.open.values()].some((start) => Date.now() - start > STUCK);
  return !isStuck && !await page.evaluate(isOnlyLoading);
}

// src/checker/response.ts
var watchAnswers = (page) => page.addInitScript(() => {
  new PerformanceObserver((list) => {
    const watched = window;
    for (const { duration } of list.getEntries()) watched.slowestAnswer = Math.max(watched.slowestAnswer ?? 0, duration);
  }).observe({ type: "event", durationThreshold: 16 });
});

// src/checker/open.ts
var PHONE_MAX = 767;
var PICTURE_WAIT = 3e3;
async function loadPictures(limit) {
  const pictures = [...document.querySelectorAll("img[loading='lazy']")];
  for (const picture of pictures) picture.loading = "eager";
  const all = Promise.allSettled(pictures.map((picture) => picture.decode()));
  await Promise.race([all, new Promise((done) => setTimeout(done, limit))]);
}
async function open(browser2, target, width) {
  const isPhone = width <= PHONE_MAX;
  const context = await browser2.newContext({
    viewport: { width, height: isPhone ? 800 : 900 },
    hasTouch: isPhone,
    isMobile: isPhone,
    colorScheme: "light"
  });
  try {
    const page = await context.newPage();
    const requests = watchRequests(page);
    await watchAnswers(page);
    await page.goto(target.url, { waitUntil: "load", timeout: 3e4 });
    await page.evaluate(() => document.fonts.ready);
    const hasArrived = await arrive(page, requests);
    await page.evaluate(loadPictures, PICTURE_WAIT);
    return { context, page, requests, isPhone, hasArrived };
  } catch (error) {
    await context.close();
    throw error;
  }
}
async function press(page, requests, steps) {
  let hasArrived = true;
  for (const { selector, text } of steps) {
    const element = page.locator(selector).first();
    if (text === void 0) {
      await element.click({ timeout: 5e3 });
    } else {
      await element.fill(text, { timeout: 5e3 });
      await element.blur();
    }
    hasArrived = await arrive(page, requests, 0);
  }
  return hasArrived;
}

// src/checker/pool.ts
import { availableParallelism } from "node:os";
var LIMIT2 = Math.min(Math.max(availableParallelism() - 2, 2), 8);
var waiting = [];
var running = 0;
async function inTurn(work) {
  if (running >= LIMIT2) await new Promise((next) => waiting.push(next));
  else running++;
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

// src/compare/shoot.ts
var DEVICES = { computer: 1440, phone: 375 };
var isPicture = (url) => /\.(png|jpe?g|webp)$/i.test(url) && url.startsWith("file:");
var fileOf = (folder, file, side, device, part) => join2(folder, "shots", `${file}-${side}-${device}-${part}.png`);
var pictureOf = (folder, file, side) => join2(folder, "shots", `${file}-${side}`);
async function scrollThrough(limit) {
  const end = performance.now() + limit;
  const root = document.documentElement;
  for (let top = 0; top < root.scrollHeight && performance.now() < end; top += innerHeight) {
    scrollTo({ top, behavior: "instant" });
    await new Promise((done) => setTimeout(done, 60));
  }
  scrollTo({ top: 0, behavior: "instant" });
}
async function shootDevice({ browser: browser2, folder, side, shot, url }, device) {
  const { context, page, requests, hasArrived } = await open(browser2, { url }, shot.width ?? DEVICES[device]);
  const path = (part) => fileOf(folder, shot.file, side, device, part);
  try {
    if (shot.dark) await page.emulateMedia({ colorScheme: "dark" });
    const isReady = shot.steps.length ? await press(page, requests, shot.steps) : hasArrived;
    await settle(page);
    if (shot.only) {
      await page.locator(shot.only).first().screenshot({ path: path("top"), timeout: 5e3 });
      return isReady;
    }
    await page.screenshot({ path: path("top") });
    if (shot.steps.length) return isReady;
    await page.evaluate(scrollThrough, 4e3);
    await settle(page);
    await page.screenshot({ path: path("whole"), fullPage: true });
    return isReady;
  } finally {
    await context.close();
  }
}
async function shoot(job) {
  if (isPicture(job.url)) {
    await copyFile(fileURLToPath(job.url), pictureOf(job.folder, job.shot.file, job.side));
    return { isReady: true, devices: [] };
  }
  const { width } = job.shot;
  const own = width === void 0 ? void 0 : [width <= PHONE_MAX ? "phone" : "computer"];
  const wanted = own ?? (job.shot.devices?.length ? job.shot.devices : Object.keys(DEVICES));
  const results = await Promise.allSettled(wanted.map((device) => inTurn(() => shootDevice(job, device))));
  const done = results.flatMap(
    (result, index) => result.status === "fulfilled" ? [{ device: wanted[index], isReady: result.value }] : []
  );
  const failed = results.find((result) => result.status === "rejected");
  const isPart = job.shot.steps.length > 0 || job.shot.only !== void 0;
  if (failed && (!isPart || !done.length)) throw failed.reason;
  return { isReady: done.every(({ isReady }) => isReady), devices: done.map(({ device }) => device) };
}

// src/compare/draw.ts
var SIDES = ["before", "after"];
var WIDTHS = { computer: 880, phone: 256 };
var MAX_HEIGHT = 8e3;
var STYLE = `
  body { margin: 0; padding: 40px; width: max-content; display: flex; gap: 48px; background: #e9e9ec; color: #111; font: 600 44px/1.2 system-ui, sans-serif; }
  h1 { margin: 0 0 24px; font: inherit; text-align: center; }
  div { display: flex; gap: 16px; align-items: flex-start; justify-content: center; }
  img { display: block; border-radius: 12px; outline: 1px solid #0002; }
  .close { max-width: 880px; }
  .own { max-width: 1152px; max-height: 1200px; }`;
var toImage = async (path, attributes) => `<img ${attributes} src="data:image/png;base64,${(await readFile(path)).toString("base64")}">`;
var clean = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
async function draw(browser2, { folder, file, labels, devices, isClose, isOwnPicture }, part) {
  const sideOf = async (side) => {
    if (isOwnPicture[side]) return toImage(pictureOf(folder, file, side), 'class="own"');
    return (await Promise.all(
      devices.map((device) => toImage(fileOf(folder, file, side, device, part), isClose ? 'class="close"' : `width="${WIDTHS[device]}"`))
    )).join("");
  };
  const images = await Promise.all(SIDES.map(sideOf));
  const sections = images.map((image, index) => `<section><h1 dir="auto">${clean(labels[index])}</h1><div>${image}</div></section>`);
  const tab = await browser2.newPage({ viewport: { width: 2432, height: 700 } });
  try {
    await tab.setContent(`<!doctype html><meta charset="utf-8"><style>${STYLE}</style>${sections.join("")}`);
    await tab.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
    const { width, height } = await tab.evaluate(() => {
      const box = document.body.getBoundingClientRect();
      return { width: box.width, height: box.height };
    });
    const path = join3(folder, part === "top" ? `${file}.png` : `${file}-whole-page.png`);
    await tab.screenshot({ path, fullPage: true, clip: { x: 0, y: 0, width, height: Math.min(height, MAX_HEIGHT) } });
    return path;
  } finally {
    await tab.close();
  }
}

// src/compare/options.ts
import { resolve as resolve2 } from "node:path";
import { parseArgs } from "node:util";

// src/checker/options.ts
import { statSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL as pathToFileURL2 } from "node:url";
var isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
function readTarget(input) {
  const at = isFile(input) ? -1 : input.indexOf("#");
  const [path, place] = at < 0 ? [input, ""] : [input.slice(0, at), input.slice(at)];
  if (isFile(path)) return { name: basename(path) + place, url: pathToFileURL2(resolve(path)).href + place };
  if (!URL.canParse(input) || !/^https?:/i.test(input)) fail(`"${input}" is not a file or an http(s) URL`);
  const { pathname, search, hash } = new URL(input);
  return { name: pathname + search + hash, url: input };
}
function readTargets(inputs) {
  const names = /* @__PURE__ */ new Set();
  const files = /* @__PURE__ */ new Set();
  const unique = (used, text, numbered) => {
    let result = text;
    for (let count = 2; used.has(result.toLowerCase()); count++) result = numbered(count);
    used.add(result.toLowerCase());
    return result;
  };
  return inputs.map(readTarget).map(({ name, url }) => {
    const file = name.replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "home";
    return { url, name: unique(names, name, (count) => `${name} (${count})`), file: unique(files, file, (count) => `${file}-${count}`) };
  });
}
var readSteps = (tokens) => tokens.filter(({ kind, name }) => kind === "option" && (name === "click" || name === "type")).map(({ name, value = "" }) => {
  if (name === "click") return { selector: value };
  const [selector, text, ...rest] = value.split(" => ");
  if (text === void 0 || rest.length) fail('--type needs "<selector> => <text>"');
  return { selector, text };
});

// src/compare/options.ts
var USAGE = `usage: node compare.mjs before <url, file.html or picture.png> [more pages] --out <folder> [--only "<selector>"] [--width 320]
       node compare.mjs after [the new pages, when they moved] --out <folder> [--labels "Before,After"] [--name <picture>]
Both take --click "<selector>" and --type "<selector> => <text>" with one page, and --dark. --only shows one part of the page from close, and --width one width instead of a computer and a phone. --again replaces the pictures of "before".
--name redoes one picture, such as orders-menu, with a new --only or --click when that part has another name now.`;
function parse() {
  try {
    return parseArgs({
      tokens: true,
      allowPositionals: true,
      options: {
        out: { type: "string" },
        labels: { type: "string", default: "Before,After" },
        click: { type: "string", multiple: true, default: [] },
        type: { type: "string", multiple: true, default: [] },
        only: { type: "string" },
        name: { type: "string" },
        width: { type: "string" },
        dark: { type: "boolean", default: false },
        again: { type: "boolean", default: false }
      }
    });
  } catch (error) {
    return fail(`${messageOf(error)}
${USAGE}`);
  }
}
var isSide = (word) => word === "before" || word === "after";
function readOptions() {
  const { values, positionals, tokens } = parse();
  const [side, ...inputs] = positionals;
  const { out, dark, again, only } = values;
  if (!isSide(side) || !out || side === "before" && !inputs.length) return fail(USAGE);
  const labels = values.labels.split(",").map((label) => label.trim());
  if (labels.length !== 2 || labels.some((label) => !label)) fail('--labels needs two words, like "Before,After"');
  const width = values.width === void 0 ? void 0 : Number(values.width);
  if (width !== void 0 && (!Number.isInteger(width) || width < 200)) fail("--width needs a whole number of at least 200, like 320");
  const steps = readSteps(tokens);
  if (steps.length && inputs.length > 1) fail("--click and --type work with one page at a time");
  const folders2 = inputs.filter(isFile).map((path) => resolve2(path, ".."));
  return { side, out: resolve2(out), dark, again, labels, steps, only, width, picture: values.name, folders: folders2, targets: readTargets(inputs) };
}

// src/compare/record.ts
import { readdir, readFile as readFile2, writeFile } from "node:fs/promises";
import { join as join4 } from "node:path";
var folderIn = (out) => join4(out, "shots");
async function readRecord(out) {
  const names = (await readdir(folderIn(out))).filter((name) => name.endsWith(".json"));
  const shots = await Promise.all(names.map(async (name) => JSON.parse(await readFile2(join4(folderIn(out), name), "utf8"))));
  return shots.sort((a, b) => a.order - b.order);
}
var writeShot = (out, shot) => writeFile(join4(folderIn(out), `${shot.file}.json`), `${JSON.stringify(shot, null, 2)}
`);
var keyOf = ({ url, steps, dark, only, width }) => JSON.stringify([url, steps, dark, only ?? null, width ?? null]);
function addShots(old, targets, look) {
  const kept = [];
  const added = [];
  const used = new Set(old.map(({ file }) => file));
  const extra = [look.only, ...look.steps.map(({ selector }) => selector), look.width, look.dark && "dark"].filter(Boolean).join(" ");
  for (const { name, url, file } of targets) {
    const known = old.find((shot) => keyOf(shot) === keyOf({ ...look, url }));
    if (known) {
      kept.push(known);
      continue;
    }
    const base = `${file} ${extra}`.replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/-+$/, "").slice(0, 80);
    let unique = base;
    for (let count = 2; used.has(unique); count++) unique = `${base}-${count}`;
    used.add(unique);
    added.push({ ...look, name, url, file: unique, order: Date.now() + added.length });
  }
  return { kept, added };
}
function findNew(old, targets) {
  if (!targets.length) return old.map((shot) => ({ shot, url: shot.url }));
  const pages = [...new Map(old.map(({ url, name }) => [url, name]))];
  const isSameCount = targets.length === pages.length;
  const addressOf = (target, index) => pages.find(([url]) => url === target.url)?.[0] ?? (isSameCount ? pages[index][0] : pages.filter(([, name]) => name === target.name).map(([url]) => url)[0]);
  return targets.flatMap((target, index) => {
    const address = addressOf(target, index);
    if (!address)
      throw new Error(
        `${target.name} has no picture from before. Give all ${pages.length} pages in this order: ${pages.map(([, name]) => name).join(", ")}`
      );
    return old.filter(({ url }) => url === address).map((shot) => ({ shot, url: target.url }));
  });
}

// src/compare/cli.ts
var LOADING = "The page was still loading, so this picture is not complete";
async function report(work) {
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
async function takeBefore(browser2, { out, targets, steps, dark, only, width, again }) {
  const old = await readRecord(out);
  const { kept, added } = addShots(old, targets, { steps, dark, only, width });
  if (!again)
    for (const { file } of kept)
      console.log(`Kept: ${file} was already photographed. Use --again to replace it, or a new folder for new work.`);
  const work = [...added, ...again ? kept : []].map((shot) => ({
    shot,
    run: async () => {
      const { isReady, devices } = await shoot({
        browser: browser2,
        folder: out,
        side: "before",
        shot: { ...shot, devices: void 0 },
        url: shot.url
      });
      await writeShot(out, { ...shot, devices });
      return [`Saved: ${shot.file}`, ...isReady ? [] : [LOADING]];
    }
  }));
  await report(work);
}
async function takeAfter(browser2, { out, targets, steps, only, labels, picture }) {
  const old = await readRecord(out);
  if (!old.length)
    throw new Error(
      `There are no pictures from before the work in ${out}. Take them first with "before", from the last commit or the live page if the work has started.`
    );
  const wanted = findNew(old, targets).filter(({ shot }) => !picture || shot.file === picture);
  if (!wanted.length) throw new Error(`There is no picture named ${picture}. These exist: ${old.map(({ file }) => file).join(", ")}`);
  const isRenamed = ({ shot }) => steps.length > 0 && shot.steps.length > 0 || only !== void 0 && shot.only !== void 0;
  const renamed = wanted.filter(isRenamed).map(({ shot }) => shot.file);
  if (renamed.length > 1) throw new Error(`Say which picture this selector is for with --name: ${renamed.join(", ")}`);
  const work = wanted.map(({ shot, url }) => ({
    shot,
    run: async () => {
      const known = shot.after ?? shot;
      const after = { steps: shot.steps.length && steps.length ? steps : known.steps, only: shot.only && (only ?? known.only) };
      const look = { ...shot, ...after };
      const { isReady, devices } = await shoot({ browser: browser2, folder: out, side: "after", shot: look, url });
      await writeShot(out, { ...shot, after });
      const isOwnPicture = { before: isPicture(shot.url), after: isPicture(url) };
      const job = {
        folder: out,
        devices: devices.length ? devices : shot.devices ?? [],
        file: shot.file,
        labels,
        isClose: Boolean(shot.only),
        isOwnPicture
      };
      const hasWhole = !isOwnPicture.before && !isOwnPicture.after && !shot.steps.length && !shot.only;
      const [top, whole] = await Promise.all([draw(browser2, job, "top"), hasWhole ? draw(browser2, job, "whole") : null]);
      return [`Show this to the person: ${top}`, ...whole ? [`The whole page: ${whole}`] : [], ...isReady ? [] : [LOADING]];
    }
  }));
  await report(work);
}
var options = readOptions();
var folders = existsSync2(options.out) ? [...options.folders, options.out] : options.folders;
await mkdir(join5(options.out, "shots"), { recursive: true });
var browser = await launch(await loadChromium(folders)).catch((error) => fail(`Could not start the browser: ${messageOf(error)}`));
try {
  await (options.side === "before" ? takeBefore : takeAfter)(browser, options);
} catch (error) {
  console.error(messageOf(error));
  process.exitCode = 2;
} finally {
  await browser.close();
}
