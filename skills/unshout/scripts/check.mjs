// src/shared/errors.ts
var messageOf = (error) => error instanceof Error ? error.message : String(error);
function fail(message) {
  console.error(message);
  process.exit(2);
}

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
var STILL_LOADING = {
  level: "error",
  rule: "LOAD",
  where: "html",
  message: "The page was still loading, so this result is not complete"
};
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
    const count2 = (times.get(address) ?? 0) + 1;
    times.set(address, count2);
    if (count2 > REPEATED) return;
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

// src/checker/before.ts
var FEWER_ROWS = 2 / 3;
var MOST_NAMES = 5;
var count = (number, one) => `${number} ${one}${number === 1 ? "" : "s"}`;
var wordsOf = (name) => name.toLowerCase().match(/\p{L}+|\p{N}+/gu) ?? [];
var isSameAction = (old, now) => {
  const same = old.filter((word) => now.includes(word)).length;
  return same === old.length || same > old.length / 2 || now.length > 0 && now.every((word) => old.includes(word));
};
function compareScreens(old, now) {
  const findings2 = [];
  const add = (level, where, message) => findings2.push({ level, rule: "A70", where, message });
  if (now.photos + Math.max(0, now.logos - old.logos) < old.photos / 2)
    add("error", "photos", `The old screen had ${count(old.photos, "photo")} and this one has ${now.photos || "none"}`);
  if (old.logos && !now.logos) add("error", "logos", `The old screen had ${count(old.logos, "logo")} and this one has none`);
  if (old.colors.length >= 3 && now.colors.length <= 1 || old.colors.length === 2 && !now.colors.length)
    add(
      "error",
      "colors",
      `The old screen told things apart with ${old.colors.join(", ")}, and this one has ${now.colors[0] ?? "only grey"}`
    );
  if (old.cards && !now.cards) add("warning", "groups", `The old screen had ${count(old.cards, "card")} and this one has none`);
  if (now.rows < old.rows * FEWER_ROWS)
    add("warning", "rows", `The first screen showed ${count(old.rows, "row")} and now it shows ${now.rows || "none"}`);
  const known = now.known.map(wordsOf);
  const gone = old.actions.filter((name) => !known.some((words) => isSameAction(wordsOf(name), words)));
  for (const name of gone.slice(0, MOST_NAMES)) add("warning", `"${name}"`, "This action was on the old screen and it is gone");
  if (gone.length > MOST_NAMES)
    add("warning", "more actions", `${gone.length - MOST_NAMES} more are gone: ${gone.slice(MOST_NAMES).join(", ").slice(0, 200)}`);
  return findings2;
}

// src/checker/browser.ts
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
async function loadChromium(folders) {
  for (const folder of [process.cwd(), ...folders, import.meta.dirname]) {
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

// src/checker/check-page.ts
import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join as join2 } from "node:path";

// src/checker/filter.ts
function compareData(before, after) {
  const places = Object.keys(before).filter((place) => place in after);
  const same = places.filter((place) => before[place].value === after[place].value);
  if (Object.keys(before).length && same.length === places.length && places.length === Object.keys(after).length) {
    return [{ level: "error", rule: "A46", where: "body", message: "The filter changed nothing on the page" }];
  }
  return same.map((place) => {
    const { where, value, isChart } = before[place];
    const name = isChart ? "The chart" : `"${value.slice(0, 40)}"`;
    return {
      level: "warning",
      rule: "A46",
      where,
      message: `${name} did not change with the filter. Connect it, or say on the screen that it is not filtered`
    };
  });
}

// src/checker/jobs.ts
var MOST = 6;
var LONG = 8;
async function openLists(page, jobs, readOpenList2) {
  const long = [];
  const start = page.url();
  for (const [index, job] of [...jobs.entries()].filter(([, { canOpen }]) => canOpen).slice(0, MOST)) {
    const button = page.locator(`[data-unshout-job="${index}"]`);
    if (!await button.click({ timeout: 1e3 }).then(
      () => true,
      () => false
    ))
      return long;
    await settle(page);
    if (page.url() !== start) return long;
    const list = await page.evaluate(readOpenList2(index));
    if (list) Object.assign(job, { options: list.options, open: list.look });
    if (list && list.count > LONG && !list.hasSearch) {
      const message = `"${job.name}" opens ${list.count} choices without a search, put one at the top of the list`;
      long.push({ level: "error", rule: "A69", where: job.where, message });
    }
    await page.keyboard.press("Escape");
    await settle(page);
    if (await page.evaluate(readOpenList2(index))) return long;
  }
  return long;
}
var isSame = (one, other) => {
  if (one.type !== other.type) return false;
  if (one.subjects.some((subject) => other.subjects.includes(subject))) return true;
  const shared = one.options.filter((option) => other.options.includes(option)).length;
  return shared >= 3 && shared >= 0.8 * Math.max(one.options.length, other.options.length);
};
function compareJobs(first, other, firstName) {
  return other.jobs.flatMap((job) => {
    const twins = first.jobs.filter((known) => isSame(known, job));
    if (!twins.length) return [];
    const report = (here, there) => [
      {
        level: job.type === "choice" ? "error" : "warning",
        rule: "A45",
        where: job.where,
        message: `"${job.name}" is built again here: ${here}. On ${firstName}: ${there}. Use one part`
      }
    ];
    const alike = twins.filter(({ look }) => look === job.look);
    if (!alike.length) return report(job.look, twins[0].look);
    const { open: open2 } = job;
    if (!open2 || alike.some((twin) => !twin.open || twin.open === open2)) return [];
    return report(`an open list with ${open2}`, alike[0].open ?? "");
  });
}

// src/checker/lost-logos.ts
function findLogos() {
  const MAX = 80;
  const isClipped = (image) => {
    const box = image.getBoundingClientRect();
    for (let parent = image.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === "visible") continue;
      const { left, right, top, bottom } = parent.getBoundingClientRect();
      if (box.left < left || box.right > right || box.top < top || box.bottom > bottom) return true;
    }
    return box.left < 0 || box.right > innerWidth;
  };
  const isShown = (image) => image.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  return [...document.images].flatMap((image) => {
    const { left, top, width, height } = image.getBoundingClientRect();
    const isLogo = image.complete && image.naturalWidth > 0 && width >= 12 && height >= 12 && width <= MAX && height <= MAX;
    if (!isLogo || !isShown(image) || isClipped(image)) return [];
    const file = image.currentSrc.startsWith("data:") ? "" : image.currentSrc.split("/").pop();
    const name = image.alt || file || "without a name";
    return [{ where: `img "${name}"`, x: left + scrollX, y: top + scrollY, width, height }];
  });
}
async function readContrasts({ picture, places }) {
  const image = new Image();
  image.src = picture;
  await image.decode();
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) throw new Error("The browser has no canvas");
  const toLight = (value) => value <= 10 ? value / 3294 : ((value / 255 + 0.055) / 1.055) ** 2.4;
  return places.map(({ x, y, width, height }) => {
    canvas.width = Math.floor(width);
    canvas.height = Math.floor(height);
    pen.drawImage(image, -Math.ceil(x), -Math.ceil(y));
    const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
    let [darkest, lightest] = [1, 0];
    for (let index = 0; index < data.length; index += 4) {
      const light = 0.2126 * toLight(data[index]) + 0.7152 * toLight(data[index + 1]) + 0.0722 * toLight(data[index + 2]);
      darkest = Math.min(darkest, light);
      lightest = Math.max(lightest, light);
    }
    return (lightest + 0.05) / (darkest + 0.05);
  });
}
var LOST = 1.6;
async function findLostLogos(page) {
  const places = await page.evaluate(findLogos);
  if (!places.length) return [];
  const picture = `data:image/png;base64,${(await page.screenshot({ fullPage: true })).toString("base64")}`;
  const empty = await page.context().newPage();
  try {
    const contrasts = await empty.evaluate(readContrasts, { picture, places });
    return places.flatMap(
      ({ where }, index) => contrasts[index] < LOST ? [
        {
          level: "error",
          rule: "A24",
          where,
          message: "The logo disappears into its background, use its other file or a white tile"
        }
      ] : []
    );
  } finally {
    await empty.close();
  }
}

// src/checker/response.ts
var GOOD = 200;
var watchAnswers = (page) => page.addInitScript(() => {
  new PerformanceObserver((list) => {
    const watched = window;
    for (const { duration } of list.getEntries()) watched.slowestAnswer = Math.max(watched.slowestAnswer ?? 0, duration);
  }).observe({ type: "event", durationThreshold: 16 });
});
var readAnswer = (page) => page.evaluate(() => window.slowestAnswer ?? 0);
function checkAnswer(results) {
  const fastest = Math.min(...results.map(({ answer }) => answer));
  if (fastest <= GOOD) return [];
  const message = `A press was answered after ${Math.round(fastest)}ms, it should take less than ${GOOD}ms`;
  return [{ level: "warning", rule: "A47", where: "html", message }];
}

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

// src/checker/check-page.ts
var pageScript = await readFile(new URL("./inspect-page.js", import.meta.url), "utf8");
var inspect = (isPhone) => `(() => { ${pageScript}
return unshout.inspectPage({ isPhone: ${isPhone} }); })()`;
var collect = `(() => { ${pageScript}
return unshout.collectParts(); })()`;
var collectJobs = `(() => { ${pageScript}
return unshout.collectJobs(); })()`;
var readOpenList = (index) => `(() => { ${pageScript}
return unshout.readOpenList(${index}); })()`;
var readScreen = `(() => { ${pageScript}
return unshout.readScreen(); })()`;
var read = (filter) => `(() => { ${pageScript}
return unshout.readData(${JSON.stringify(filter)}); })()`;
var FILTER_WAIT = 1500;
var SAME_IN_BOTH = {
  level: "error",
  rule: "A27",
  where: "html",
  message: "The page looks the same in light and dark mode, it does not follow the device"
};
function readColors() {
  return [...document.querySelectorAll("html, body, body *")].map((element) => getComputedStyle(element)).map(({ color, backgroundColor }) => `${color}${backgroundColor}`).join();
}
async function shoot(page, folder, name, fullPage) {
  if (!folder) return;
  mkdirSync(folder, { recursive: true });
  await page.screenshot({ path: join2(folder, `${name}.png`), fullPage });
}
var SCHEMES = ["light", "dark"];
async function readOld(browser2, options2, target, width) {
  const { context, page, hasArrived } = await open(browser2, target, width);
  try {
    const screens = [];
    for (const scheme of SCHEMES) {
      await page.emulateMedia({ colorScheme: scheme });
      await settle(page, { quiet: 0 });
      await shoot(page, options2.shots, `${target.file}-${width}-${scheme}`, true);
      screens.push(await page.evaluate(readScreen));
    }
    return { hasArrived, screens };
  } finally {
    await context.close();
  }
}
async function checkWidth(browser2, options2, target, width) {
  const prefix = options2.targets.length > 1 ? `${target.file}-` : "";
  const { context, page, requests, isPhone, ...opened } = await open(browser2, target, width);
  let { hasArrived } = opened;
  try {
    if (options2.steps.length) hasArrived = await press(page, requests, options2.steps);
    let unfiltered = [];
    if (options2.filter.length) {
      const before = await page.evaluate(read(options2.filter[0]));
      for (const selector of options2.filter) await page.locator(selector).first().click({ timeout: 5e3 });
      await page.waitForTimeout(FILTER_WAIT);
      unfiltered = compareData(before, await page.evaluate(read(options2.filter[0])));
    }
    const answer = await readAnswer(page);
    const results = [];
    const looks = [];
    for (const scheme of SCHEMES) {
      await page.emulateMedia({ colorScheme: scheme });
      await settle(page, { quiet: 0 });
      await shoot(page, options2.shots, `${prefix}${width}-${scheme}`, options2.steps.length === 0);
      results.push({
        width,
        scheme,
        findings: [...hasArrived ? [] : [STILL_LOADING], ...unfiltered, ...await page.evaluate(inspect(isPhone))],
        parts: await page.evaluate(collect),
        jobs: [],
        screen: await page.evaluate(readScreen),
        answer
      });
      looks.push(await page.evaluate(readColors));
      const isWidest = width === Math.max(...options2.widths);
      if (isWidest && !options2.steps.length) results[results.length - 1].findings.push(...await findLostLogos(page));
    }
    if (!options2.steps.length && !options2.filter.length) {
      const jobs = await page.evaluate(collectJobs);
      if (width === Math.max(...options2.widths)) {
        const long = await openLists(page, jobs, readOpenList);
        for (const { findings: findings2 } of results) findings2.push(...long);
      }
      for (const result of results) result.jobs = jobs;
    }
    if (looks[0] === looks[1]) results[0].findings.push(SAME_IN_BOTH);
    return results;
  } finally {
    await context.close();
  }
}

// src/checker/compare.ts
var byKind = (parts) => Map.groupBy(parts, ({ kind }) => kind);
function comparePages(first, other, firstName) {
  const known = byKind(first.parts);
  return [...byKind(other.parts)].flatMap(([kind, parts]) => {
    const looks = known.get(kind)?.map(({ look: look2 }) => look2);
    if (!looks || parts.some(({ look: look2 }) => looks.includes(look2))) return [];
    const [{ where, look }] = parts;
    return [{ level: "warning", rule: "A45", where, message: `${kind} looks different here: ${look}. On ${firstName}: ${looks[0]}` }];
  });
}

// src/checker/options.ts
import { statSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL as pathToFileURL2 } from "node:url";
import { parseArgs } from "node:util";
var USAGE = 'usage: node check.mjs <url or file.html> [more pages of the same product] [--widths 320,375,768,1200,1440] [--click "<selector>"] [--type "<selector> => <text>"] [--filter "<selector>"] [--before <old url or file.html>] [--fix] [--shots <folder>] [--json]';
function parse() {
  try {
    return parseArgs({
      tokens: true,
      allowPositionals: true,
      options: {
        widths: { type: "string", default: "320,375,768,1200,1440" },
        click: { type: "string", multiple: true, default: [] },
        type: { type: "string", multiple: true, default: [] },
        filter: { type: "string", multiple: true, default: [] },
        before: { type: "string" },
        fix: { type: "boolean", default: false },
        shots: { type: "string" },
        json: { type: "boolean", default: false }
      }
    });
  } catch (error) {
    return fail(`${messageOf(error)}
${USAGE}`);
  }
}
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
    for (let count2 = 2; used.has(result.toLowerCase()); count2++) result = numbered(count2);
    used.add(result.toLowerCase());
    return result;
  };
  return inputs.map(readTarget).map(({ name, url }) => {
    const file = name.replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "home";
    return { url, name: unique(names, name, (count2) => `${name} (${count2})`), file: unique(files, file, (count2) => `${file}-${count2}`) };
  });
}
var readSteps = (tokens) => tokens.filter(({ kind, name }) => kind === "option" && (name === "click" || name === "type")).map(({ name, value = "" }) => {
  if (name === "click") return { selector: value };
  const [selector, text, ...rest] = value.split(" => ");
  if (text === void 0 || rest.length) fail('--type needs "<selector> => <text>"');
  return { selector, text };
});
function readOptions() {
  const parsed = parse();
  if (!parsed.positionals.length) fail(USAGE);
  const targets = readTargets(parsed.positionals);
  const widths = parsed.values.widths.split(",").map(Number);
  if (widths.some((width) => !Number.isInteger(width) || width < 200)) {
    fail("--widths needs whole numbers of at least 200, like 375,1440");
  }
  const steps = readSteps(parsed.tokens);
  if ((steps.length || parsed.values.filter.length) && targets.length > 1)
    fail("--click, --type and --filter work with one page at a time");
  const { before } = parsed.values;
  if (before !== void 0 && (targets.length > 1 || steps.length || parsed.values.filter.length))
    fail("--before compares one new page with one old page, without other pages, --click, --type or --filter");
  const old = before === void 0 ? null : { ...readTarget(before), file: "before" };
  const folders = [...parsed.positionals, before ?? ""].filter(isFile).map((path) => dirname(resolve(path)));
  return { ...parsed.values, steps, widths, targets, old, folders };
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

// src/checker/refresh.ts
var TRIES = 3;
var PHONE = 375;
var ACTION = /\b(log ?out|sign ?out|delete|remove|new|create|add|menu|search|install|buy|pay)\b|יציאה|התנתק|מחיק|חדש|הוספ/i;
function readScreen2() {
  const isSeen = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const textOf = (selector) => [...document.querySelectorAll(selector)].filter(isSeen).slice(0, 4).map((element) => element.innerText.trim() || element.getAttribute("aria-label") || "");
  return [...textOf("nav [aria-current]:not([aria-current='false']), nav [aria-selected='true']"), "|", ...textOf("h1, h2")].join(" ");
}
async function placesOf(page) {
  const places = [];
  for (const place of await page.locator("nav a[href], nav button, nav [role='tab'], aside a[href]").all()) {
    if (places.length === TRIES) break;
    const isPlace = await place.evaluate((element) => {
      if (element.closest("dialog:not([open])") || !element.checkVisibility({ visibilityProperty: true })) return false;
      if (element.matches(
        "[aria-current]:not([aria-current='false']), [aria-selected='true'], [aria-haspopup], [aria-expanded], [popovertarget]"
      ))
        return false;
      if (!(element instanceof HTMLAnchorElement)) return true;
      const { href, target, origin, protocol } = element;
      return element.getAttribute("href") !== "#" && target !== "_blank" && !element.download && /^(https?|file):/.test(protocol) && origin === location.origin && href !== location.href;
    });
    const name = `${await place.innerText()} ${await place.getAttribute("aria-label") ?? ""}`;
    if (isPlace && !ACTION.test(name)) places.push(place);
  }
  return places;
}
async function checkRefresh(browser2, options2, target) {
  const context = await browser2.newContext({ viewport: { width: Math.max(...options2.widths), height: 700 } });
  try {
    const page = await context.newPage();
    const requests = watchRequests(page);
    await page.goto(target.url, { waitUntil: "load", timeout: 3e4 });
    if (!await arrive(page, requests)) return [];
    let places = await placesOf(page);
    if (!places.length) {
      await page.setViewportSize({ width: PHONE, height: 700 });
      await settle(page);
      places = await placesOf(page);
    }
    for (const place of places) {
      const start = await page.evaluate(readScreen2);
      const name = ((await place.innerText()).trim() || await place.getAttribute("aria-label") || "a screen").split("\n")[0].slice(0, 40);
      await page.evaluate(() => Object.assign(window, { isSameDocument: true }));
      if (!await place.click({ timeout: 2e3 }).then(
        () => true,
        () => false
      ))
        continue;
      await page.waitForLoadState("load");
      await arrive(page, requests);
      const chosen = await page.evaluate(readScreen2);
      if (chosen === start) continue;
      const isSameDocument = await page.evaluate(() => "isSameDocument" in window);
      await page.evaluate(() => scrollTo({ top: 400, behavior: "instant" }));
      const answer = await page.reload({ waitUntil: "load", timeout: 3e4 });
      await arrive(page, requests);
      const where = `nav, "${name}"`;
      if (answer && answer.status() >= 400)
        return [{ level: "error", rule: "A68", where, message: `A refresh on this screen answers with ${answer.status()}` }];
      if (await page.evaluate(readScreen2) === start)
        return [
          {
            level: "error",
            rule: "A68",
            where,
            message: "A refresh leaves this screen and goes back to the first one, keep the screen in the address"
          }
        ];
      if (isSameDocument && await page.evaluate(() => scrollY) > 50)
        return [{ level: "warning", rule: "A68", where, message: "A refresh opens this screen in the middle, start at its top" }];
      return [];
    }
    return [];
  } finally {
    await context.close();
  }
}

// src/checker/report.ts
function merge(results) {
  const merged = /* @__PURE__ */ new Map();
  for (const { page, width, scheme, findings: findings2 } of results) {
    for (const finding of findings2) {
      const key = `${page}|${finding.rule}|${finding.where}`;
      const entry = merged.get(key) ?? { page, ...finding, widths: [], schemes: [] };
      merged.set(key, entry);
      if (finding.level === "error") entry.level = "error";
      if (finding.message !== entry.message && !entry.message.includes(" (at ")) entry.message += ` (at ${entry.widths[0]})`;
      if (!entry.widths.includes(width)) entry.widths.push(width);
      if (!entry.schemes.includes(scheme)) entry.schemes.push(scheme);
    }
  }
  const order = results.map(({ page }) => page);
  return [...merged.values()].sort(
    (a, b) => order.indexOf(a.page) - order.indexOf(b.page) || a.level.localeCompare(b.level) || a.rule.localeCompare(b.rule)
  );
}
function print(findings2) {
  const hasPages = new Set(findings2.map(({ page }) => page)).size > 1;
  let current = "";
  for (const { page, level, rule, where, message, widths, schemes } of findings2) {
    if (hasPages && page !== current) console.log(`
${page}`);
    current = page;
    const mode = schemes.length === 1 && rule !== "A27" ? `, ${schemes[0]} mode only` : "";
    console.log(`${level.padEnd(7)} ${rule.padEnd(4)} ${message}
             at ${where} [${widths.join(", ")}${mode}]`);
  }
}

// src/checker/taste.ts
var TASTE = "A7 A9 A10 A11 A13 A21 A23 A28 A29 A30 A56 A71 A72 A73 A74 A75 A76 C21 C33 C34".split(" ");
var ASK = "A26 A27".split(" ");
function splitTaste(findings2) {
  const isTaste = ({ rule, message }) => TASTE.includes(rule) || ASK.includes(rule) || rule === "A43" && message.includes("text sizes on one page");
  return { problems: findings2.filter((finding) => !isTaste(finding)), choices: findings2.filter(isTaste) };
}
function printChoices(choices2) {
  if (!choices2.length) return;
  console.log("\nNot changed in Fix mode. Offer them to the owner, or ask:");
  for (const [rule, all] of Map.groupBy(choices2, (finding) => finding.rule))
    console.log(`        ${rule.padEnd(4)} ${all[0].message}${all.length > 1 ? `, and ${all.length - 1} more` : ""}`);
}

// src/checker/cli.ts
var OLD_LOADING = "The old screen was still loading, so the comparison is not complete";
var options = readOptions();
var browser = await launch(await loadChromium(options.folders)).catch(
  (error) => fail(`Could not start the browser: ${messageOf(error)}`)
);
var findings;
try {
  const pages = [];
  const [first, ...others] = options.targets;
  const check = (target) => Promise.all(options.widths.map((width) => inTurn(() => checkWidth(browser, options, target, width)))).then((all) => all.flat());
  const refresh = async (target) => options.steps.length || options.filter.length ? [] : inTurn(() => checkRefresh(browser, options, target));
  const { old } = options;
  const [firstResults, otherResults, refreshed, before] = await Promise.all([
    check(first),
    Promise.all(others.map(check)),
    Promise.all(options.targets.map(refresh)),
    Promise.all(old ? options.widths.map((width) => inTurn(() => readOld(browser, options, old, width))) : [])
  ]);
  for (const [index, { screens, hasArrived }] of before.entries())
    screens.forEach((screen, mode) => {
      const result = firstResults[index * screens.length + mode];
      result.findings.push(...compareScreens(screen, result.screen));
      if (!hasArrived) result.findings.push({ ...STILL_LOADING, where: "old screen", message: OLD_LOADING });
    });
  const slow = checkAnswer(firstResults);
  pages.push(...firstResults.map((result) => ({ ...result, page: first.name, findings: [...result.findings, ...slow] })));
  for (const [index, target] of others.entries()) {
    otherResults[index].forEach((result, i) => {
      const earlier = [
        { name: first.name, results: firstResults },
        ...others.slice(0, index).map(({ name }, at) => ({ name, results: otherResults[at] }))
      ];
      const rebuilt = earlier.flatMap(({ name, results }) => compareJobs(results[i], result, name)).filter(({ where }, at, all) => all.findIndex((finding) => finding.where === where) === at);
      const isNamed = (where) => rebuilt.some((finding) => finding.where === where);
      const different = [...rebuilt, ...comparePages(firstResults[i], result, first.name).filter(({ where }) => !isNamed(where))];
      pages.push({ ...result, page: target.name, findings: [...result.findings, ...different] });
    });
  }
  const widest = Math.max(...options.widths);
  for (const [index, { name }] of options.targets.entries())
    pages.push({ width: widest, scheme: "light", page: name, findings: refreshed[index] });
  findings = merge(pages);
} catch (error) {
  await browser.close();
  fail(`Could not check the page: ${messageOf(error)}`);
}
await browser.close();
var { problems, choices } = options.fix ? splitTaste(findings) : { problems: findings, choices: [] };
findings = problems;
var errors = findings.filter((finding) => finding.level === "error").length;
if (options.json) {
  console.log(JSON.stringify({ targets: options.targets.map(({ url }) => url), widths: options.widths, findings, choices }, null, 2));
} else {
  print(findings);
  printChoices(choices);
  if (!options.steps.length) console.log("Menus, panels and popups were closed. Check each one with --click.");
  if (options.targets.length === 1 && !options.steps.length)
    console.log("One page was checked. Give all pages in one command, to find parts that were built twice.");
  console.log(`${errors} errors, ${findings.length - errors} warnings`);
}
process.exitCode = errors > 0 ? 1 : 0;
