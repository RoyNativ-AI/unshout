// src/shared/errors.ts
var messageOf = (error) => error instanceof Error ? error.message : String(error);
function fail(message) {
  console.error(message);
  process.exit(2);
}

// src/checker/browser.ts
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
async function loadChromium() {
  const fromProject = createRequire(join(process.cwd(), "package.json"));
  for (const name of ["playwright", "playwright-core"]) {
    try {
      return (await import(pathToFileURL(fromProject.resolve(name)).href)).default.chromium;
    } catch (error) {
      if (error.code !== "MODULE_NOT_FOUND") throw error;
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
    const { open } = job;
    if (!open || alike.some((twin) => !twin.open || twin.open === open)) return [];
    return report(`an open list with ${open}`, alike[0].open ?? "");
  });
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

// src/checker/check-page.ts
var PHONE_MAX = 767;
var pageScript = await readFile(new URL("./inspect-page.js", import.meta.url), "utf8");
var inspect = (isPhone) => `(() => { ${pageScript}
return unshout.inspectPage({ isPhone: ${isPhone} }); })()`;
var collect = `(() => { ${pageScript}
return unshout.collectParts(); })()`;
var collectJobs = `(() => { ${pageScript}
return unshout.collectJobs(); })()`;
var readOpenList = (index) => `(() => { ${pageScript}
return unshout.readOpenList(${index}); })()`;
var read = `(() => { ${pageScript}
return unshout.readData(); })()`;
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
async function checkWidth(browser2, options2, target, width) {
  const prefix = options2.targets.length > 1 ? `${target.name.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "home"}-` : "";
  const isPhone = width <= PHONE_MAX;
  const context = await browser2.newContext({
    viewport: { width, height: isPhone ? 800 : 900 },
    hasTouch: isPhone,
    isMobile: isPhone,
    colorScheme: "light"
  });
  try {
    const page = await context.newPage();
    await watchAnswers(page);
    await page.goto(target.url, { waitUntil: "load", timeout: 3e4 });
    await page.evaluate(() => document.fonts.ready);
    await settle(page);
    for (const { selector, text } of options2.steps) {
      const element = page.locator(selector).first();
      if (text === void 0) {
        await element.click({ timeout: 5e3 });
      } else {
        await element.fill(text, { timeout: 5e3 });
        await element.blur();
      }
      await settle(page);
    }
    let unfiltered = [];
    if (options2.filter.length) {
      const before = await page.evaluate(read);
      for (const selector of options2.filter) await page.locator(selector).first().click({ timeout: 5e3 });
      await page.waitForTimeout(FILTER_WAIT);
      unfiltered = compareData(before, await page.evaluate(read));
    }
    const answer = await readAnswer(page);
    const results = [];
    const looks = [];
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await settle(page, { quiet: 0 });
      if (options2.shots) {
        mkdirSync(options2.shots, { recursive: true });
        await page.screenshot({ path: join2(options2.shots, `${prefix}${width}-${scheme}.png`), fullPage: options2.steps.length === 0 });
      }
      results.push({
        width,
        scheme,
        findings: [...unfiltered, ...await page.evaluate(inspect(isPhone))],
        parts: await page.evaluate(collect),
        jobs: [],
        answer
      });
      looks.push(await page.evaluate(readColors));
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
import { basename, resolve } from "node:path";
import { pathToFileURL as pathToFileURL2 } from "node:url";
import { parseArgs } from "node:util";
var USAGE = 'usage: node check.mjs <url or file.html> [more pages of the same product] [--widths 320,375,768,1440] [--click "<selector>"] [--type "<selector> => <text>"] [--filter "<selector>"] [--shots <folder>] [--json]';
function parse() {
  try {
    return parseArgs({
      tokens: true,
      allowPositionals: true,
      options: {
        widths: { type: "string", default: "320,375,768,1440" },
        click: { type: "string", multiple: true, default: [] },
        type: { type: "string", multiple: true, default: [] },
        filter: { type: "string", multiple: true, default: [] },
        shots: { type: "string" },
        json: { type: "boolean", default: false }
      }
    });
  } catch (error) {
    return fail(`${messageOf(error)}
${USAGE}`);
  }
}
function readTarget(input) {
  if (statSync(input, { throwIfNoEntry: false })?.isFile()) return { name: basename(input), url: pathToFileURL2(resolve(input)).href };
  if (!URL.canParse(input) || !/^https?:/i.test(input)) fail(`"${input}" is not a file or an http(s) URL`);
  const { pathname, search } = new URL(input);
  return { name: pathname + search, url: input };
}
function readOptions() {
  const parsed = parse();
  if (!parsed.positionals.length) fail(USAGE);
  const targets = parsed.positionals.map(readTarget);
  const widths = parsed.values.widths.split(",").map(Number);
  if (widths.some((width) => !Number.isInteger(width) || width < 200)) {
    fail("--widths needs whole numbers of at least 200, like 375,1440");
  }
  const steps = parsed.tokens.filter((token) => token.kind === "option").filter(({ name }) => name === "click" || name === "type").map(({ name, value = "" }) => {
    if (name === "click") return { selector: value };
    const [selector, text, ...rest] = value.split(" => ");
    if (text === void 0 || rest.length) fail('--type needs "<selector> => <text>"');
    return { selector, text };
  });
  if ((steps.length || parsed.values.filter.length) && targets.length > 1)
    fail("--click, --type and --filter work with one page at a time");
  return { ...parsed.values, steps, widths, targets };
}

// src/checker/pool.ts
import { availableParallelism } from "node:os";
var LIMIT = Math.min(Math.max(availableParallelism() - 2, 2), 8);
var waiting = [];
var running = 0;
async function inTurn(work) {
  if (running >= LIMIT) await new Promise((next) => waiting.push(next));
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
function readScreen() {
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
    await page.goto(target.url, { waitUntil: "load", timeout: 3e4 });
    await settle(page);
    let places = await placesOf(page);
    if (!places.length) {
      await page.setViewportSize({ width: PHONE, height: 700 });
      await settle(page);
      places = await placesOf(page);
    }
    for (const place of places) {
      const start = await page.evaluate(readScreen);
      const name = ((await place.innerText()).trim() || await place.getAttribute("aria-label") || "a screen").split("\n")[0].slice(0, 40);
      await page.evaluate(() => Object.assign(window, { isSameDocument: true }));
      if (!await place.click({ timeout: 2e3 }).then(
        () => true,
        () => false
      ))
        continue;
      await page.waitForLoadState("load");
      await settle(page);
      const chosen = await page.evaluate(readScreen);
      if (chosen === start) continue;
      const isSameDocument = await page.evaluate(() => "isSameDocument" in window);
      await page.evaluate(() => scrollTo({ top: 400, behavior: "instant" }));
      const answer = await page.reload({ waitUntil: "load", timeout: 3e4 });
      await settle(page);
      const where = `nav, "${name}"`;
      if (answer && answer.status() >= 400)
        return [{ level: "error", rule: "A68", where, message: `A refresh on this screen answers with ${answer.status()}` }];
      if (await page.evaluate(readScreen) === start)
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

// src/checker/cli.ts
var options = readOptions();
var browser = await launch(await loadChromium()).catch((error) => fail(`Could not start the browser: ${messageOf(error)}`));
var findings;
try {
  const pages = [];
  const [first, ...others] = options.targets;
  const check = (target) => Promise.all(options.widths.map((width) => inTurn(() => checkWidth(browser, options, target, width)))).then((all) => all.flat());
  const refresh = async (target) => options.steps.length || options.filter.length ? [] : inTurn(() => checkRefresh(browser, options, target));
  const [firstResults, otherResults, refreshed] = await Promise.all([
    check(first),
    Promise.all(others.map(check)),
    Promise.all(options.targets.map(refresh))
  ]);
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
var errors = findings.filter((finding) => finding.level === "error").length;
if (options.json) {
  console.log(JSON.stringify({ targets: options.targets.map(({ url }) => url), widths: options.widths, findings }, null, 2));
} else {
  print(findings);
  if (options.targets.length === 1 && !options.steps.length)
    console.log("One page was checked. Give all pages in one command, to find parts that were built twice.");
  console.log(`${errors} errors, ${findings.length - errors} warnings`);
}
process.exitCode = errors > 0 ? 1 : 0;
